// Headless integration check. Load the actual scripts in HTML order. Stub only the
// DOM and the WebGL output so real Three.js buffers, cameras and transforms run.
const {test}=require('node:test')
const assert=require('node:assert/strict')
const vm=require('node:vm')
const fs=require('node:fs')
const path=require('node:path')
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8')
class Element {
  constructor(){
    this.style={setProperty(){}}
    this.dataset={}
    this.classList={toggle(){},add(){},remove(){}}
    this.children=[]
  }
  append(el){this.children.push(el)}
  addEventListener(name,cb){this[name]=cb}
  getContext(){return {fillText(){},fillRect(){}}}
  showModal(){this.open=true}
  scrollTop=0
  close(){this.open=false}
  blur(){}
  setPointerCapture(){}
}
test('Shift selection, driving, cameras, focus, scoring and replay',()=>{
  const html=read('index.html')
  const els=Object.fromEntries([...html.matchAll(/ id="(.*?)"/g)].map(([,id])=>[id,new Element()]))
  const events={},saved=new Map(),page=new Element()
  let poolWidth=0,renders=0,time=0,nextFrame,mirrorPasses=0
  const context=vm.createContext({
    innerWidth:1200,innerHeight:700,devicePixelRatio:1,console,
    document:{body:page,activeElement:page,createElement:()=>new Element(),getElementById:id=>els[id],
      addEventListener:(k,cb)=>events[k]=cb,querySelector:()=>els.scene,querySelectorAll:()=>[]},
    addEventListener:(k,cb)=>{const old=events[k];events[k]=e=>{old?.(e);cb(e)}},matchMedia:()=>({matches:false}),
    localStorage:{setItem:(k,v)=>saved.set(k,v),getItem:k=>saved.get(k)},
    requestAnimationFrame:fn=>{nextFrame=fn}
  })
  const run=code=>vm.runInContext(code,context)
  for(const [,file] of html.matchAll(/<script src="(.*?)"/g)){
    run(read(file))
    if(file==='assets/three.js')context.THREE.WebGLRenderer=class{
      domElement=new Element()
      shadowMap={}
      info={reset(){},memory:{},render:{}}
      extensions={get:()=>true}
      capabilities={getMaxAnisotropy:()=>4}
      setSize(){}setPixelRatio(){}
      getDrawingBufferSize(){return {width:640,height:360}}
      render(scene,camera,target){
        if(target)mirrorPasses++
        if(target&&!target.isWebGLRenderTargetCube&&target.width===target.height*2)poolWidth=target.width
        scene.updateMatrixWorld(true)
        camera.updateMatrixWorld(true)
        assert.ok(camera.projectionMatrix.elements.every(Number.isFinite))
        scene.traverseVisible(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite)))
        renders++
      }
    }
  }
  els.scene.requestPointerLock=()=>{context.document.pointerLockElement=els.scene}
  context.document.exitPointerLock=()=>{context.document.pointerLockElement=null}
  const key=code=>events.keydown({code,preventDefault(){}})
  const draw=()=>nextFrame(time+=100)
  for(let i=0;i<3;i++){els.next.onclick();draw()}
  els.controls.onclick()
  assert.equal(page.dataset.mode,'help')
  els.ok.onclick()
  els.start.onclick()
  assert.equal(page.dataset.mode,'driving')
  events.keydown({code:'KeyW',preventDefault(){}})
  draw()
  events.keyup({code:'KeyW'})
  assert.ok(run('g.v')>0)
  for(let i=0;i<3;i++){els.camera.onclick();draw()}
  run('view=0')
  draw()
  assert.ok(mirrorPasses>=2)
  assert.ok(run('world.cab.mirrors.slice(0,2).every(m=>m.pane.material.map===m.target.texture)'))
  assert.equal(run('world.camera.parent===world.cab.eyes'),true)
  const startHeading=run('g.heading')
  els.scene.pointerdown({pointerId:5,clientX:0,clientY:0})
  els.scene.pointermove({pointerId:5,clientX:1600,clientY:850})
  assert.equal(run('world.look.look.x'),-1.86)
  assert.equal(run('world.look.look.y'),-1.03)
  assert.equal(run('g.heading'),startHeading)
  els.scene.lostpointercapture()
  key('KeyH')
  assert.equal(run('world.look.look.x'),0)
  const initial=run('world.cab.screen.material.map.version')
  key('KeyM')
  events.mousemove({movementX:15,movementY:20})
  key('KeyW');key('KeyD')
  for(let n=0;n<12;n++)draw()
  assert.ok(run('world.cab.screen.material.map.version')>initial)
  assert.ok(run('world.look.look.x')<0)
  if(!run('rail')){
    assert.ok(run('world.cab.wheel.rotation.z')<0)
    assert.ok(run('world.vehicles[0].userData.hubs[0].rotation.y')<0)
    assert.ok(run('world.vehicles[0].userData.hubs[2].rotation.y')===0)
  }
  events.keyup({code:'KeyW'});events.keyup({code:'KeyD'})
  key('KeyS');draw()
  key('Escape')
  assert.equal(context.document.pointerLockElement,null)
  assert.equal(page.dataset.mode,'paused')
  els.fov.value=65;els.fov.oninput()
  els.mirrors.value=0;els.mirrors.oninput()
  els.ok.onclick()
  draw()
  assert.equal(run('world.camera.fov'),65)
  assert.equal(run('world.cab.mirrors[0].target.width'),64)
  events.blur()
  assert.equal(page.dataset.mode,'paused')
  const pos=run('g.s')
  draw()
  assert.equal(run('g.s'),pos)
  els.ok.onclick()
  els.pause.onclick()
  els.retry.onclick()
  assert.equal(run('g.s'),0)
  context.innerWidth=390
  context.innerHeight=844
  events.resize()
  const button=els.keys.children[0].children[0]
  button.pointerdown({preventDefault(){},pointerId:42})
  button.lostpointercapture({pointerId:42})
  assert.equal(run('Object.keys(keys).length'),0)
  if(!run('rail')){
    run('Object.assign(g.traffic[0],{cs:7.5,cx:-1.55,disabled:true,v:0,vs:0,vx:0});g.v=g.vs=22')
    for(let i=0;i<5;i++)draw()
    assert.ok(run('world.moving[0].visible&&g.traffic[0].damage>0'))
    assert.ok(run('Math.abs(world.moving[0].position.z+g.traffic[0].cs)<1'))
    els.pause.onclick();els.retry.onclick()
  }
  for(let i=0;i<run('g.route.stops.length');i++){
    run('g.s=g.route.markers[g.step];if(rail)g.time=g.route.times[g.step];else {Physics.position(g,roadX(g.s,g.route.sky)-6.5,g.s,roadHeading(g.s,g.route.sky));Physics.project(g)};press("KeyE");release("KeyE")')
    draw()
    run('g.doors=.02')
    draw()
  }
  assert.equal(page.dataset.mode,'finished')
  assert.ok(saved.size>=1)
  els.ok.onclick()
  assert.equal(run('g.points'),0)
  els.pause.onclick()
  els.home.onclick()
  assert.equal(page.dataset.mode,'menu')
  assert.ok(els.best.textContent)
  assert.ok(renders>=12)
  // Cycle all tiers and check that auxiliary passes leave the view intact.
  els.quality.value='2'
  els.quality.oninput()
  run('settings.blur=true')
  for(let i=0;i<7;i++)run('g.time+=.05;world.draw(g,false,1,g.time)')
  assert.ok(run('atmosphere.poolMatrix.value.elements.every(Number.isFinite)'))
  assert.ok(run('atmosphere.localSky.value?.isTexture && atmosphere.poolMap.value?.isTexture'))
  assert.equal(poolWidth,512)
  assert.ok(run('atmosphere.capture.value===0 && world.vehicles[0].visible'))
  assert.ok(run('world.vehicles[0].parent.children.filter(c=>c.isDirectionalLight && c.visible && c.castShadow).length===2'))
  els.quality.value='0'
  els.quality.oninput()
  run('world.draw(g,false,0,g.time)')
  assert.ok(run('!atmosphere.localSky.value && !atmosphere.poolMap.value && world.cab.root.visible'))
  assert.ok(run('world.vehicles[0].parent.children.filter(c=>c.isDirectionalLight && c.visible && c.castShadow).length===1'))
})
