'use strict'
const presets=[
  {pixel:1,shadow:512,mirror:64,hz:6,range:150,ao:.4,aa:false},
  {pixel:1.35,shadow:1024,mirror:128,hz:13,range:231,ao:.83,aa:true},
  {pixel:1.8,shadow:2048,mirror:256,hz:24,range:315,ao:1,aa:true}
]
const settings={blur:!matchMedia('(prefers-reduced-motion: reduce)').matches,quality:1,fov:76,sensitivity:1,motion:!matchMedia('(prefers-reduced-motion: reduce)').matches,lights:true}
try{Object.assign(settings,JSON.parse(localStorage.getItem('dale-view-2')||'{}'))}catch{}
function controlsForView(){
  const surface=document.querySelector('#scene')
  const look={x:0,y:0}
  const active=()=>mode==='driving'&&view===0
  const locked=()=>document.pointerLockElement===surface
  const reset=()=>{look.x=0;look.y=0}
  let drag=null
  function release(){
    drag=null
    if(locked())document.exitPointerLock()
  }
  function lock(){
    if(!active())return
    if(locked())return release()
    const fail=()=>announce(g,'Drag on the windscreen to look around')
    if(!surface.requestPointerLock)return fail()
    try{surface.requestPointerLock()?.catch(fail)}catch{fail()}
  }
  function pan(dx,dy){
    const rate=.0028*settings.sensitivity
    look.x=clamp(look.x-dx*rate,-1.86,1.86)
    look.y=clamp(look.y-dy*rate,-1.03,.82)
  }
  surface.addEventListener('pointerdown',e=>{
    if(!active()||locked())return
    surface.setPointerCapture(e.pointerId);drag=e
  })
  surface.addEventListener('pointermove',e=>{
    if(!active()||locked()||!drag||drag.pointerId!==e.pointerId)return
    pan(e.clientX-drag.clientX,e.clientY-drag.clientY);drag=e
  })
  surface.addEventListener('lostpointercapture',()=>{drag=null})
  surface.addEventListener('dblclick',reset)
  document.addEventListener('mousemove',e=>{if(active()&&locked())pan(e.movementX,e.movementY)})
  document.addEventListener('pointerlockerror',()=>announce(g,'Mouse capture unavailable · Drag to look'))
  addEventListener('keydown',e=>{
    if(e.repeat||mode!=='driving')return
    if(e.code==='KeyM')lock()
    if(e.code==='KeyH')reset()
    if(e.code==='KeyL'){settings.lights=!settings.lights;announce(g,settings.lights?'Headlights on':'Headlights off')}
  })
  for(const k of ['quality','motion','blur','sensitivity','fov','mirrors']){
    const el=$(k)
    if(k==='motion'||k==='blur')el.checked=settings[k]
    else el.value=settings[k]??'auto'
    el.oninput=()=>{
      settings[k]=(k==='motion'||k==='blur')?el.checked:el.value==='auto'?'auto':+el.value
      try{localStorage.setItem('dale-view-2',JSON.stringify(settings))}catch{}
      dirty=true
    }
  }
  return {look,release,reset}
}
