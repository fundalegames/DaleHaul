'use strict'
const $=id=>document.getElementById(id)
const modal=$('modal')
const page=document.body
const keys={},pointers=new Map()
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
let selected=0,g,world,view=1,mode='menu',last=0,dirty=true
const gameName='Dale Haul'
const storageKey=()=>gameName+'.'+routes[selected].code+'-manual'
const readBest=()=>{try{return Number(localStorage.getItem(storageKey()))||0}catch{return 0}}
const clockText=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0')
const units='drops'
function resetInputs(){
  for(const k in keys)delete keys[k]
  for(const el of document.querySelectorAll('.held'))el.classList.remove('held')
  pointers.clear()
}
function show(state){
  world?.look.release()
  resetInputs()
  mode=page.dataset.mode=state
  $('menu').hidden=state!=='menu'&&state!=='help'
  $('hud').hidden=state!=='driving'
  dirty=true
  if(modal.open)modal.close()
  document.activeElement?.blur()
}
function choose(change=0){
  selected=(selected+change+routes.length)%routes.length
  const r=routes[selected]
  g=create(r)
  $('route').textContent=r.name
  $('facts').textContent=(r.markers.at(-1)/1000).toFixed(2)+' km  ·  '+r.stops.length+' '+units+'  ·  '+['Day','Dusk','Hills'][r.sky]
  $('best').textContent=readBest()?'Best  ·  '+readBest()+' / '+r.stops.length*1000:''
  dirty=true
}
function start(){
  choose()
  view=1
  show('driving')
  updateHud()
}
function menu(){show('menu');choose()}
function cycle(){
  view=(view+1)%3
  announce(g,['Cab view','Chase view','Overhead view'][view],1.25)
  updateHud()
}
function row(label,text){return '<div>'+label+'<span>'+text+'</span></div>'}
const controls=[
  ['W / S','Accelerate / brake'],['A / D','Steer left / right'],['Space','Handbrake'],['Q / F','Left / right indicator'],['R','Drive / reverse at rest'],['E','Unload in bay'],['X','Recover to road (−75)']
]
function dialog(kind){
  show(kind)
  const result=kind==='finished',pause=kind==='paused'
  const r=g.route
  $('category').textContent=gameName+'   /   '+r.code+'   ·   '+r.name
  $('heading').textContent=result?'Shift complete':pause?'Shift paused':'Driving controls'
  $('preferences').hidden=result
  $('home').hidden=kind==='help'
  $('retry').hidden=!pause
  if(result){
    const record=readBest()
    let saved=false
    if(g.points>record){
      try{localStorage.setItem(storageKey(),g.points);saved=true}catch{}
    }
    $('detail').innerHTML=g.results.map(item=>row(item.name,item.detail+'  ·  '+item.pts+' pts')).join('')+
      row('Total',g.points+' / '+r.stops.length*1000)+row('Time',clockText(g.time))+
      (saved?'<p>New personal best!</p>':'')
    $('ok').textContent='Drive again'
  }else{
    const tip='Steer through bends with short taps. '+'Keep left and steer around traffic. Park the front of the cab within 8 m of the centre line in each green bay, then unload. Speeding, collisions and leaving the road cost points.'
    $('detail').innerHTML=controls.concat([['C','Cycle camera'],['Drag / M','Cab look / capture mouse'],['H / L','Centre view / headlights'],['Esc / P','Release / pause or resume']]).map(pair=>row(...pair)).join('')+
      '<p>'+tip+'</p><small>'+r.stops.join('  →  ')+'</small>'
    $('ok').textContent=pause?'Resume':'Got it'
  }
  modal.showModal()
  modal.scrollTop=0
}
function closeDialog(){
  if(mode==='paused')show('driving')
  else if(mode==='finished')start()
  else menu()
}
function togglePause(){
  if(mode==='driving')dialog('paused')
  else if(mode==='paused')show('driving')
  else if(mode==='help'||mode==='finished')menu()
}
function updateHud(){
  const r=g.route,d=distance(g),speed=Math.abs(g.v*2.237),top=limit(g)
  page.dataset.cab=view===0?'yes':'no'
  const previous=r.markers[g.step-1]||0
  $('call').textContent=r.code+'  /  '+'Drop '+(g.step+1)+' of '+r.stops.length
  $('target').textContent=r.stops[g.step]
  $('distance').textContent=d>999?(d/1000).toFixed(2)+' km':Math.round(d)+' m'
  $('progress').style.width=clamp((g.s-previous)/(r.markers[g.step]-previous)*100,0,100)+'%'
  $('extra').textContent=r.cargo
  $('points').textContent=g.points+' pts'
  $('speed').textContent=Math.round(speed)
  $('limit').textContent=top
  $('needle').style.width=Math.min(100,speed/top*100)+'%'
  $('meter').classList.toggle('over',speed>top+.5)
  $('gear').textContent=(g.reverse?'R  ·  Reverse':'D'+g.gear+'  ·  '+(keys.Space?'Handbrake':keys.KeyS?'Braking':'Automatic'))
  updateGuide(d)
  $('prompt').textContent=advice(g)
  $('camera').title=['Cab','Chase','Overhead'][view]+' · Change view (C)'
}
$('start').onclick=start
$('home').onclick=menu
$('prev').onclick=()=>choose(-1)
$('next').onclick=()=>choose(1)
$('controls').onclick=()=>dialog('help')
$('pause').onclick=togglePause
$('camera').onclick=cycle
$('ok').onclick=closeDialog
$('retry').onclick=start
modal.addEventListener('cancel',e=>{e.preventDefault();togglePause()})
if(!document.fullscreenEnabled)$('fullscreen').hidden=true
$('fullscreen').onclick=async()=>{
  try{
    if(document.fullscreenElement)await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  }catch{$('fullscreen').hidden=true}
}
function press(key){
  if(mode!=='driving'||keys[key])return
  keys[key]=true
  action(g,key)

}
function release(key){
  delete keys[key]
}
const alias={ArrowUp:'KeyW',ArrowDown:'KeyS',ArrowLeft:'KeyA',ArrowRight:'KeyD'}
addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey||e.repeat)return
  const key=alias[e.code]||e.code
  if(e.code==='Escape'&&modal.open)return
  if(key==='Escape'||key==='KeyP'){e.preventDefault();togglePause();return}
  if(modal.open)return
  if(mode==='menu'){
    if(key==='KeyA')choose(-1)
    if(key==='KeyD')choose(1)
    if(key==='Enter'&&document.activeElement===page)start()
    return
  }
  if(key==='KeyC'){world?.look.release();cycle()}
  if(['KeyQ','KeyF','Space','KeyW','KeyS','KeyD','KeyA','KeyE','KeyR','KeyX'].includes(key)){
    e.preventDefault()
    press(key)
  }
})
addEventListener('keyup',e=>release(alias[e.code]||e.code))
function loseFocus(){if(mode==='driving')dialog('paused')}
addEventListener('blur',loseFocus)
document.addEventListener('visibilitychange',()=>{if(document.hidden)loseFocus()})
const pad=[[['A','←'],['D','→'],['R','D/R'],['X','Reset']],[['E','Drop'],['S','Brake'],['W','Go']]]
for(const group of pad){
  const div=document.createElement('div')
  for(const [name,label] of group){
    const key=name==='Space'?name:'Key'+name
    const btn=document.createElement('button')
    btn.textContent=label
    btn.dataset.key=name
    btn.title=name+' · '+label
    btn.addEventListener('pointerdown',e=>{
      e.preventDefault()
      btn.setPointerCapture(e.pointerId)
      pointers.set(e.pointerId,key)
      btn.classList.add('held')
      press(key)
    })
    btn.addEventListener('lostpointercapture',e=>{
      pointers.delete(e.pointerId)
      if(![...pointers.values()].includes(key)){
        btn.classList.remove('held')
        release(key)
      }
    })
    btn.addEventListener('click',e=>{
      if(e.detail===0){press(key);release(key)}
    })
    btn.oncontextmenu=e=>e.preventDefault()
    div.append(btn)
  }
  $('keys').append(div)
}
const advance=fixedClock()
function frame(t){
  let display=g
  const dt=Math.min((t-last)/1000,.15)
  last=t
  if(mode==='driving'){
    display=advance(g,dt,h=>{
      tick(g,h,keys)
    })
    if(g.done)dialog('finished')
    else updateHud()
  }
  if(dirty||mode==='driving'||(mode==='menu'&&!reduced)){
    world.draw(display,mode==='menu'||mode==='help',view,reduced?0:t/1000)
    dirty=false
  }
  requestAnimationFrame(frame)
}
addEventListener('resize',()=>{dirty=true})
function launch(){
  world=createView()
  frame(0)
}
function failed(error){
  $('error').hidden=false
  console.error(error)
}

choose()
if(decodedMaps)window.renderReady=decodedMaps.then(launch).catch(failed)
else launch()

function updateGuide(d){

  $('guide').hidden=d>85||!!g.doors
  const offset=g.x+6.5
  $('guideTitle').textContent='Bay alignment'
  $('marker').style.left=clamp(50+offset*50/7.6,0,98)+'%'
  $('guideValue').textContent=Math.abs(offset)<.2?'Centred':Math.abs(offset).toFixed(1)+' m '+(offset>0?'right of centre':'left of centre')
}
