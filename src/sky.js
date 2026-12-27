'use strict'
// The HDR sun elevation and azimuth come directly from each panorama.
// The final probe lobe integrates skylight. Keep the direct solar disc out
// of that integral and supply its energy through the shadow-casting key.
const conditions=[
  {sun:[1,.907,.773],power:1.81,sky:2.03,mist:.00165,air:[.55,.69,.89]},
  {sun:[1,.437,.161],power:2.92,sky:1.41,mist:.00265,air:[.82,.48,.29]},
  {sun:[1,.946,.862],power:.62,sky:2.37,mist:.0031,air:[.61,.74,.83]}
]
function snapLight(light,aim,axis,distance){
  // Snap in the actual raster axes of this orthographic light. Snapping
  // the camera's XZ position instead drags diagonal shadows across texels.
  const cam=light.shadow.camera
  const right=new T.Vector3(axis.z,0,-axis.x).normalize()
  const up=new T.Vector3().crossVectors(axis,right)
  const pos=light.target.position.copy(aim)
  const snap=(v,size)=>{
    const d=v.dot(aim)
    pos.addScaledVector(v,Math.round(d/size)*size-d)
  }
  snap(right,(cam.right-cam.left)/light.shadow.mapSize.x)
  snap(up,(cam.top-cam.bottom)/light.shadow.mapSize.y)
  light.position.copy(pos).addScaledVector(axis,distance)
}
function weather(scene,renderer){
  renderer.gammaOutput=true
  renderer.gammaFactor=2.2
  installFilmic()
  renderer.toneMapping=T.LinearToneMapping
  renderer.toneMappingExposure=1.13
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  lighting.aniso=Math.min(8,renderer.capabilities.getMaxAnisotropy()||1)
  lighting.coverage=!!renderer.getContext?.().getContextAttributes().antialias
  lighting.normals=!!renderer.extensions.get('OES_standard_derivatives')
  lighting.instancing=!!renderer.extensions.get('ANGLE_instanced_arrays')
  const sun=new T.DirectionalLight()
  const vector=atmosphere.sunlight.value
  const outer=new T.DirectionalLight(0xffffff,0)
  scene.add(sun,sun.target,outer,outer.target)
  outer.castShadow=sun.castShadow=true
  const wide=outer.shadow.camera,cam=sun.shadow.camera
  Object.assign(wide,{left:-92,right:92,bottom:-79,top:79,near:1,far:370})
  Object.assign(cam,{left:-23,right:23,bottom:-21,top:21,near:1,far:150})
  wide.updateProjectionMatrix()
  cam.updateProjectionMatrix()
  const shaftDepth={value:null}
  const panorama={value:null}
  const material=new T.ShaderMaterial({
    uniforms:{...atmosphere,shaftDepth,lightSpace:{value:sun.shadow.matrix},panorama},
    side:T.BackSide,depthWrite:false,
    vertexShader:`varying vec3 dir;
      void main(){
        dir=position;
        vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
        gl_Position=p.xyww;
      }`,
    fragmentShader:probeShader+'\n#include <packing>\n'+airShader+`
      uniform sampler2D shaftDepth,panorama;
      uniform mat4 lightSpace;
      varying vec3 dir;
      void main(){
        vec3 d=normalize(dir);
        vec2 st=skyUv(d);
        vec3 sky=unpackRadiance(texture2D(panorama,vec2(st.x,max(.0005,2.*st.y-1.))).rgb);
        sky=mix(airColour(d),sky,smoothstep(-.016,.045,d.y));
        sky+=sunTint*shafts(d,75.,shaftDepth,lightSpace);
        gl_FragColor=vec4(sky,1.);
        ${displayLight}
      }`
  })
  const dome=new T.Mesh(new T.BoxBufferGeometry(2,2,2),material)
  dome.renderOrder=20;dome.frustumCulled=false
  dome.onBeforeRender=()=>{shaftDepth.value=sun.shadow.map?.texture||null}
  scene.add(dome)
  const lamps=[-1,1].map(sign=>{
    const lamp=new T.SpotLight(0xffefd8,1,48,.36,.56,1.6)
    scene.add(lamp,lamp.target)
    return {lamp,sign}
  })
  function shadowSize(light,size,bias){
    const s=light.shadow
    if(s.mapSize.x!==size){
      s.map?.dispose()
      s.map=null
      s.mapSize.set(size,size)
    }
    s.bias=bias/size
  }
  let last=-1
  return (g,pose,preset,headlights)=>{
    const i=g.route.sky,climate=conditions[i]
    if(i!==last){
      vector.fromArray(skylight['sun'+i]).normalize()
      atmosphere.sunTint.value.fromArray(climate.sun)
      atmosphere.skyPower.value=climate.sky
      atmosphere.grassTone.value.fromArray([[.89,.91,1.28],[1.32,.82,.91],[.73,.79,1.43]][i])
      lighting.foliage.value.fromArray([[.317,.361,.442],[.339,.188,.105],[.527,.627,.771]][i])
      atmosphere.horizon.value.fromArray(climate.air)
      atmosphere.mist.value=climate.mist
      sun.color.fromArray(climate.sun);sun.intensity=climate.power
      lighting.probe.value=bakedMap('light'+i,false,false)
      const hdr=bakedMap('dome'+i,false,false)
      hdr.wrapS=T.RepeatWrapping
      panorama.value=hdr
      last=i
    }
    const rich=settings.quality>0 && !(renderer.capabilities.maxVaryings<10||renderer.capabilities.maxTextures<9)
    outer.visible=rich
    atmosphere.level.value=settings.quality
    atmosphere.wetness.value=i===2?1:0
    if(!rich&&outer.shadow.map){outer.shadow.map.dispose();outer.shadow.map=null}
    shadowSize(outer,Math.min(preset.shadow,1024),-.21)
    shadowSize(sun,preset.shadow,-.145)
    atmosphere.normalOffset.value.set(1.55*46/preset.shadow,1.13*184/outer.shadow.mapSize.x)
    const a=pose.rotation.y
    const forward=new T.Vector3(-Math.sin(a),0,-Math.cos(a))
    const aim=pose.position.clone().addScaledVector(forward,5)
    aim.y=1
    snapLight(sun,aim,vector,78)
    snapLight(outer,aim.addScaledVector(forward,40),vector,186)
    for(const {lamp,sign} of lamps){
      lamp.intensity=headlights?(i===1?4.6:1.6):0
      lamp.position.set(sign,rail?1.51:.79,-.74).applyQuaternion(pose.quaternion).add(pose.position)
      lamp.target.position.set(sign*1.43,-.58,-18).applyQuaternion(pose.quaternion).add(pose.position)
    }
  }
}
