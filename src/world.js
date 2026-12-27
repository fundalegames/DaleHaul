'use strict'
const climates=[
  {fog:0xfceacb,grass:0x779258,field:0xeaca6d,hill:0x566f48,leaf:[0x385b31,0x5d742e,0x526b32],sky:'#418ed3',haze:'#ffefd2'},
  {fog:0xffbe93,grass:0xc49b4f,field:0xe8b358,hill:0x987651,leaf:[0x824a40,0xcb6734,0xe49737],sky:'#7958a0',haze:'#ffbe8c'},
  {fog:0xc8e3e5,grass:0x6f9e71,field:0xb4bc82,hill:0x517d79,leaf:[0x25665b,0x44876c,0x719e75],sky:'#467caa',haze:'#d6eff2'}
]
function seed(n){return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296}}
let variant=0
function bend(s){return roadX(s,variant)}
function yaw(s){return -roadHeading(s,variant)}
function point(s,x,y){return [bend(s)+x,y,-s]}
function place(obj,s,x,y=0){obj.position.set(...point(s,x,y));obj.rotation.y=yaw(s)}
function ribbon(b,from,to,x,w,y,c){
  for(let i=from;i<to;i+=3){
    const j=Math.min(to,i+3)
    b.quad(point(i,x-w/2,y),point(i,x+w/2,y),point(j,x+w/2,y),point(j,x-w/2,y),c)
  }
}
function windmill(b,x,z,y){
  b.rings(x,y,z,[[-.5,.88],[22,.36]],cream)
  b.disc(x,22+y,z,.84,2.45,cream,2)
  const blades=new Batch()
  for(let i=0;i<3;i++){
    const a=i*2.094+.39
    blades.box(-6*Math.sin(a),6*Math.cos(a),0,.59,11.7,.22,cream,a)
  }
  const rotor=blades.build()
  rotor.position.set(x,22+y,z-1.35)
  rotor.name='rotor'
  b.root.add(rotor)
}
function chunk(index,route){
  const b=new Batch(),from=index*84,to=from+84,p=climates[route.sky],rand=seed(index*1579+route.sky*113+350)
  landscape(b,index,route,Physics.scenery(index,route))
  pools(b.root,from)
  infrastructure(b,from,to,index,route)
  return b.build()
}
function createView(){
  const renderer=new T.WebGLRenderer({antialias:presets[settings.quality].aa})
  document.querySelector('#scene').append(renderer.domElement)
  const scene=new T.Scene(),climate=weather(scene,renderer)
  const camera=new T.PerspectiveCamera(56,1,.045,470)
  const cab=makeCab(),chunks=new Map(),vehicles=vehicle(),moving=trafficModels()
  for(const model of [...vehicles,...moving,cab.root])scene.add(model)
  let width,height,previous,quality=-1,index=0,lastMirror=-1,lastView=-1
  let ratio=1,perf={},prevClock=0
  const look=controlsForView()
  const reflect=reflections(scene,renderer),blur=objectBlur(renderer,scene)
  const frameStats=renderer.info
  frameStats.autoReset=false
  function resize(){
    width=innerWidth;height=innerHeight
    ratio=Math.min(devicePixelRatio,presets[settings.quality].pixel,Math.sqrt(2800000/width/height))
    renderer.setPixelRatio(ratio);renderer.setSize(width,height)
    camera.aspect=width/height
  }
  addEventListener('resize',resize)
  function mirrors(g,reset){
    const p=presets[settings.mirrors==='auto'||settings.mirrors==null?settings.quality:settings.mirrors]
    if(!reset&&g.time>=lastMirror&&g.time-lastMirror<.5/p.hz)return
    const both=reset||!cab.mirrors[0].target||cab.mirrors[0].target.width!==p.mirror
    lastMirror=g.time
    // Omit the glass panes and interior during the two rearward passes.
    cab.interior.visible=false
    vehicles[0].visible=true
    renderer.shadowMap.autoUpdate=false
    for(let i=0;i<cab.mirrors.length;i++){
      const m=cab.mirrors[i]
      if(m.reverse?!g.reverse:(!both&&i!==index))continue
      const w=m.reverse?p.mirror*2:p.mirror
      if(!m.target||m.target.width!==w){
        m.target?.dispose()
        m.target=new T.WebGLRenderTarget(w,m.reverse?p.mirror:p.mirror*2,{minFilter:T.LinearFilter,generateMipmaps:false})
        m.pane.material.map=m.target.texture
        m.pane.material.needsUpdate=true
      }
      m.cam.far=m.reverse?65:Math.min(p.range,175);m.cam.updateProjectionMatrix()
      renderer.render(scene,m.cam,m.target,true)
    }
    renderer.shadowMap.autoUpdate=true
    vehicles[0].visible=false
    cab.interior.visible=true
    index=1-index
  }
  function draw(g,menu,view,clock){
    const route=g.route,p=presets[settings.quality]
    frameStats.reset()
    const s=g.s,i=Math.floor(s/84),first=!menu&&view===0
    const changed=previous!==route||quality!==settings.quality
    if(changed){
      for(const m of chunks.values())dispose(m)
      chunks.clear()
      quality=settings.quality
      lighting.ao=p.ao
      for(const m of materials.values())m.aoMapIntensity=p.ao
      for(const m of instanceMaterials.values())m.aoMapIntensity=p.ao
      resize()
      previous=route;variant=route.sky
      scene.fog=new T.Fog([0xcedbea,0xf9bc8c,0xb8cbd5][variant],p.range*.72,p.range+36)
    }
    const span=Math.ceil((p.range+65)/84)
    for(const [id,m] of chunks)if(Math.abs(i-id)>span){dispose(m);chunks.delete(id)}
    for(let id=i-span;id<=i+span;id++)if(!chunks.has(id)){
      const m=chunk(id,route)
      scene.add(m);chunks.set(id,m)
    }
    for(const [id,m] of chunks){
      const dist=Math.abs(id*84+42-s)
      m.visible=dist<p.range+110
      for(const child of m.children){
        if(child.name==='rotor')child.rotation.z=(menu?clock:g.time)*.46
        const close=dist<[81,125,154][settings.quality]
        if(child.name==='near')child.visible=close
        if(child.name==='far')child.visible=!close
        if(child.name==='scrub')child.visible=dist<167+settings.quality*36
        if(child.name==='plume')child.visible=dist<108
        if(child.name==='roots')child.visible=dist<72
        if(child.name==='outcrop')child.visible=dist<118
        if(child.name==='detail')child.visible=dist<77+settings.quality*30
      }
    }
    vehicles.forEach((m,j)=>{
      m.visible=!(first&&j===0)
      positionVehicle(m,j,g)
    })
    moveTraffic(moving,g,menu)
    const pose=vehicles[0]
    cab.root.position.copy(pose.position);cab.root.quaternion.copy(pose.quaternion)
    cab.root.visible=first
    atmosphere.truckPivot.value.set(pose.position.x,pose.position.z,Math.sin(pose.rotation.y),Math.cos(pose.rotation.y))
    climate(g,pose,p,settings.lights)
    const t=menu?clock:g.time
    atmosphere.clockSeconds.value=t
    atmosphere.windTime.value=settings.motion?t:0
    atmosphere.cutoff.value=p.range+36
    const switching=lastView!==(menu?-1:view)
    if(switching){
      look.release();look.reset()
      if(!menu&&lastView>=0&&settings.motion)renderer.domElement.animate?.([{opacity:.45},{opacity:1}],{duration:210})
    }
    lastView=menu?-1:view
    if(camera.parent)camera.parent.remove(camera)
    camera.near=first ? .027 : .095
    if(first){
      cab.update(g,settings.motion)
      cab.eyes.rotation.set(-.228+look.look.y,look.look.x,0,'YXZ')
      cab.eyes.add(camera)
      camera.position.set(0,0,0);camera.rotation.set(0,0,0)
      camera.fov=settings.fov
      camera.updateProjectionMatrix()
      mirrors(g,switching||changed)
    }else if(menu){
      const narrow=width/height<.94,x=g.x||0,sway=Math.sin(clock*.24)*.55
      camera.fov=narrow?Math.min(87,51/Math.pow(camera.aspect,.68)):Math.max(31,44/Math.pow(camera.aspect,.54))
      camera.position.set(x-7.64+sway,2.45+Math.cos(clock*.27)*.26,-7.65-sway)
      camera.lookAt(new T.Vector3(x,1.76,rail?1.92:2.35))
      camera.updateProjectionMatrix()
      camera.projectionMatrix.elements[8]=narrow ? .025 : -.39
      camera.projectionMatrix.elements[9]=narrow ? .075 : -.058
    }else{
      camera.fov=56;camera.updateProjectionMatrix()
      const behind=view===1
      const local=(x,y,z)=>new T.Vector3(x,y,z).applyAxisAngle(new T.Vector3(0,1,0),pose.rotation.y).add(pose.position)
      camera.position.copy(behind?local(rail?5.3:0,rail?6.81:7.39,rail?15:19):local(4.3,11.5,7))
      camera.lookAt(behind?local(0,.32,-10):local(0,0,-2))
    }
    reflect(camera,pose,cab,chunks,t,switching||changed)
    const movers=[...vehicles,...moving]
    if(settings.quality===2)for(const chunk of chunks.values())for(const child of chunk.children)
      if(child.name==='rotor')movers.push(child)
    if(!blur(camera,movers,t,switching||changed))renderer.render(scene,camera)
    const ms=(clock-prevClock)*1000
    prevClock=clock
    perf={ms,calls:frameStats.render.calls,triangles:frameStats.render.triangles,...frameStats.memory,ratio}
    if(!menu&&ms>0&&ms<180){
      mean+=.045*(ms-mean)
      if(++count>=120){
        count=0
        const max=Math.min(devicePixelRatio,p.pixel,Math.sqrt(2800000/width/height))
        const target=Math.min(max,mean>24?Math.max(.72,ratio-.14):mean<17.1?ratio+.07:ratio)
        if(Math.abs(target-ratio)>.01){ratio=target;renderer.setPixelRatio(ratio)}
      }
    }
  }
  let mean=17,count=0
  return {draw,look,stats:()=>perf,cab,camera,vehicles,moving}
}
