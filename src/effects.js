'use strict'
// r94 has no ACES enum. Use the linear tone mapping entry point to install
// an ACES fitted display transform before r94's single output gamma stage.
function installFilmic(){
  T.ShaderChunk.tonemapping_pars_fragment=T.ShaderChunk.tonemapping_pars_fragment.replace(
    'return toneMappingExposure * color;',`
    vec3 v=mat3(.59719,.076,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*max(color*toneMappingExposure,vec3(0.));
    vec3 a=v*(v+.0245786)-.000090537;
    vec3 b=v*(.983729*v+.432951)+.238081;
    return saturate(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(a/b));`)
}
const atmosphere={
  truckPivot:{value:new T.Vector4()},probeOrigin:{value:new T.Vector3()},
  grassTone:{value:new T.Vector3()},
  normalOffset:{value:new T.Vector2()},
  windTime:{value:0},cutoff:{value:265},
  horizon:{value:new T.Color()},skyPower:{value:1},
  sunlight:{value:new T.Vector3()},sunTint:{value:new T.Color()},
  level:{value:1},mist:{value:.003},clockSeconds:{value:0},
  capture:{value:0},localSky:{value:null},skyMix:{value:0},
  wetness:{value:0},poolMap:{value:null},poolMatrix:{value:new T.Matrix4()},rain:{value:0}
}
// Blend two overlapping, nested orthographic projections inside the same
// directional BRDF. The outer light only supplies a shadow map.
// A separable quadratic reconstruction over the closest nine packed depth
// texels. r94's PCF-Soft path performs 36 reads for this footprint.
const shadowFilter=`
#if defined(USE_SHADOWMAP) && NUM_DIR_LIGHTS > 0
  float softSun(sampler2D shadowMap,vec2 size,float bias,vec4 coord){
    vec2 texel=coord.xy*size;
    vec2 origin=floor(texel)+.5;
    vec2 f=texel-origin;
    vec2 a=.5*(.5-f)*(.5-f);
    vec2 b=.75-f*f;
    vec2 c=.5*(.5+f)*(.5+f);
    float z=coord.z+bias;
    vec2 stepUV=1./size;
    vec2 uv=origin*stepUV;
    vec2 x=vec2(stepUV.x,0.);
    vec2 y=vec2(0.,stepUV.y);
    vec3 wx=vec3(a.x,b.x,c.x);
    vec3 north=vec3(texture2DCompare(shadowMap,uv-y-x,z),texture2DCompare(shadowMap,uv-y,z),texture2DCompare(shadowMap,uv-y+x,z));
    vec3 centre=vec3(texture2DCompare(shadowMap,uv-x,z),texture2DCompare(shadowMap,uv,z),texture2DCompare(shadowMap,uv+x,z));
    vec3 south=vec3(texture2DCompare(shadowMap,uv+y-x,z),texture2DCompare(shadowMap,uv+y,z),texture2DCompare(shadowMap,uv+y+x,z));
    return dot(wx,a.y*north+b.y*centre+c.y*south);
  }
#endif
`
// Offset the lookup along the geometric normal on grazing faces. A large
// constant bias here detaches vertical tyre and post contacts from the road.
const biasShadow=`
  #include <shadowmap_vertex>
  #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHTS > 0
    vec3 wn=normalize(mat3(modelMatrix)*objectNormal);
    float incidence=dot(wn,sunlight);
    vec3 margin=wn*sign(incidence)*sqrt(max(0.,1.-incidence*incidence));
    vDirectionalShadowCoord[0]+=directionalShadowMatrix[0]*vec4(margin*normalOffset.x,0.);
    #if NUM_DIR_LIGHTS > 1
      vDirectionalShadowCoord[1]+=directionalShadowMatrix[1]*vec4(margin*normalOffset.y,0.);
    #endif
  #endif
`
const sunlightCode=`
#if NUM_DIR_LIGHTS > 0 && defined(RE_Direct)
  DirectionalLight key=directionalLights[0];
  getDirectionalDirectLightIrradiance(key,geometry,directLight);
  #ifdef USE_SHADOWMAP
    vec3 coord=vDirectionalShadowCoord[0].xyz;
    float edge=max(abs(coord.x-.5),abs(coord.y-.5));
    float nearMask=1.-smoothstep(.392,.495,edge);
    float lit=1.;
    if(nearMask>0.)lit=softSun(directionalShadowMap[0],key.shadowMapSize,key.shadowBias,vDirectionalShadowCoord[0]);
    float outer=1.;
    #if NUM_DIR_LIGHTS > 1
      if(nearMask<1.){
        DirectionalLight farKey=directionalLights[1];
        vec2 q=abs(vDirectionalShadowCoord[1].xy-.5);
        outer=mix(texture2DShadowLerp(directionalShadowMap[1],farKey.shadowMapSize,vDirectionalShadowCoord[1].xy,vDirectionalShadowCoord[1].z+farKey.shadowBias),1.,smoothstep(.43,.497,max(q.x,q.y)));
      }
    #endif
    directLight.color*=mix(outer,lit,nearMask);
  #endif
  RE_Direct(directLight,geometry,material,reflectedLight);
  #if defined(FOLIAGE) || defined(BRANCH)
    // Thin leaf approximation. Transmit warm light across the leaf even
    // when the visible surface faces away from the light.
    float through=max(dot(-geometry.normal,directLight.direction),0.);
    float forwardLobe=pow(max(dot(-geometry.viewDir,directLight.direction),0.),4.);
    reflectedLight.directDiffuse+=directLight.color*material.diffuseColor*vec3(1.2,1.,.55)*(.07+.58*through)*(.32+forwardLobe);
  #endif
#endif
`
const directChunk=T.ShaderChunk.lights_fragment_begin.replace(/#if \( NUM_DIR_LIGHTS[\s\S]*?(?=#if \( NUM_RECT_AREA_LIGHTS)/,sunlightCode)
const parallax=`
#if (defined(RELIEF) || defined(PAVEMENT)) && defined(USE_NORMALMAP)
  // Trace through the alpha channel of the packed ORM tile in tangent space.
  vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition);
  vec2 ux=dFdx(vUv),uy=dFdy(vUv);
  float flipUV=sign(ux.x*uy.y-uy.x*ux.y);
  vec3 tx=normalize(px*uy.y-py*ux.y)*flipUV;
  vec3 ty=normalize(py*ux.x-px*uy.x)*flipUV;
  float falloff=1.-smoothstep(4.,24.,length(vViewPosition));
  if(level>.5 && capture<.5 && falloff>0.){
    vec3 eye=normalize(vViewPosition);
    float slope=max(.22,abs(dot(eye,cross(tx,ty))));
    #ifdef RELIEF
      float heightScale=.013;
    #else
      float heightScale=.0027;
    #endif
    vec2 strideUV=vec2(dot(tx,eye),dot(ty,eye))*heightScale*falloff/(slope*9.);
    float prevDiff=1.;
    for(int k=0;k<10;k++){
      float delta=1.-texture2D(roughnessMap,surfaceUV).a-float(k)/9.;
      if(delta<=0.){
        surfaceUV+=strideUV*(-delta)/max(.0001,prevDiff-delta);
        break;
      }
      prevDiff=delta;
      surfaceUV-=strideUV;
    }
  }
#endif
`
// Optical depth through an exponentially stratified medium. Shadow tests
// along the eye ray integrate visible sunlight in the first 45 metres.
const airShader=`
uniform vec3 sunlight,sunTint,horizon;
uniform float skyPower;
vec3 airColour(vec3 ray){
  float mu=max(0.,dot(ray,sunlight));
  return horizon+sunTint*(.13*pow(mu,5.)+.61*pow(mu,24.));
}
uniform float level,mist,capture;
float opticalDepth(vec3 ray,float dist){
  float h=ray.y*dist*.053;
  return mist*dist*exp(-max(cameraPosition.y,-3.)*.053)*(abs(h)<.001?1.:(1.-exp(-max(h,-2.)))/h);
}
float shafts(vec3 ray,float dist,sampler2D depthMap,mat4 lightMatrix){
  float cosSun=max(0.,dot(ray,sunlight));
  if(capture>.5||level<.5||cosSun<.66||dist<2.)return 0.;
  float extent=min(dist,45.);
  vec3 start=(lightMatrix*vec4(cameraPosition,1.)).xyz;
  vec3 stepRay=(lightMatrix*vec4(ray*(extent/10.),0.)).xyz;
  float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00583))));
  float sum=0.;
  for(int j=0;j<10;j++){
    vec3 q=start+stepRay*(float(j)+jitter);
    vec2 edge=abs(q.xy-.5);
    float mask=1.-smoothstep(.425,.5,max(edge.x,edge.y));
    float visibility=step(q.z-.0006,unpackRGBAToDepth(texture2D(depthMap,q.xy)));
    sum+=mix(.55,visibility,mask);
  }
  return smoothstep(.38,.75,cosSun)*smoothstep(2.,7.,dist)*(.19+pow(cosSun,7.))*sum*.1*(1.-exp(-extent*mist*1.8));
}
`
// The cube and water passes store scene-referred light, packed just like
// the sky archive. Only the final camera (or a mirror feed) applies ACES.
const displayLight=`
  if(capture>.5){
    vec3 c=clamp(gl_FragColor.rgb,vec3(0.),vec3(32.));
    gl_FragColor.rgb=sqrt(c/(1.4+c));
  }else{
    #include <tonemapping_fragment>
    #include <encodings_fragment>
  }`
// A small, ground-locked analytic visibility term. Project the long chassis,
// each tyre pair and their soft shoulders into truck coordinates. This works
// across the grass/road seam and under a leaning, sprung vehicle.
const vehicleContact=`
  if(capture<.5){
    vec2 delta=(cameraPosition-inverseTransformDirection(geometry.viewDir,viewMatrix)*length(vViewPosition)).xz-truckPivot.xy;
    vec2 p=mat2(truckPivot.w,truckPivot.z,-truckPivot.z,truckPivot.w)*delta;
    p.x=abs(p.x);
    if(p.x<2.8 && p.y> -1.55 && p.y<10.7){
      vec2 d=max(vec2(0.),abs(p-vec2(0.,4.61))-vec2(.78,4.1));
      float floorShade=1.-smoothstep(.0,1.38,length(d));
      float axleDist=min(abs(p.y-1.39),abs(abs(p.y-7.53)-.66));
      vec2 contact=vec2(p.x-1.04,axleDist);
      float tyreShade=1.-smoothstep(.09,.57,length(contact*vec2(1.,.85)));
      float visible=(1.-.77*floorShade)*(1.-.97*tyreShade);
      reflectedLight.indirectDiffuse*=visible;
      reflectedLight.indirectSpecular*=visible;
      reflectedLight.directDiffuse*=1.-.39*tyreShade;
    }
  }`
const finishLight=`
vec3 rayDir=inverseTransformDirection(-geometry.viewDir,viewMatrix);
float dist=length(vViewPosition);
float fresnel=pow(1.-clamp(dot(geometry.normal,geometry.viewDir),0.,1.),4.);
#if defined(COATED) || defined(GLAZED)
  vec3 reflected=filteredSky(skyDir,.068);
  #if defined(TINTED) || defined(COATED)
    vec3 fragment=cameraPosition+rayDir*dist;
    float local=skyMix*(1.-smoothstep(4.,11.,distance(fragment,probeOrigin)));
    if(local>0. && capture<.5){
      vec3 parallaxRay=normalize(skyDir+(fragment-probeOrigin)*.062);
      vec3 sampleRGB=textureCube(localSky,parallaxRay).rgb;
      reflected=mix(reflected,unpackRadiance(sampleRGB),local);
    }
  #endif
  #ifdef TINTED
    // Reflection from two laminated surfaces. Retain a transmitted image
    // of the seats and dash at normal incidence.
    float incidence=.08+.65*fresnel;
    diffuseColor.a=.68+.3*fresnel;
    outgoingLight=vec3(.013,.025,.026)+reflected*vec3(.96,1.,1.08)*incidence/diffuseColor.a+reflectedLight.directSpecular;
  #elif defined(GLAZED)
    outgoingLight+=reflected*(.056+.38*fresnel);
  #else
    outgoingLight+=reflected*(.032+.31*fresnel);
    float glint=pow(max(dot(skyDir,sunlight),0.),44.);
    float flake=texture2D(roughnessMap,vUv*3.13).a;
    outgoingLight+=sunTint*glint*smoothstep(.65,.85,flake)*.76*(1.-smoothstep(2.,13.,dist));
  #endif
#endif
#ifdef JOINERY
  float glazed=smoothstep(.05,.61,1.-diffuseColor.a);
  vec3 sky=filteredSky(skyDir,.189);
  outgoingLight+=glazed*(.089+.27*fresnel)*sky;
  // Warm room light behind a subset of bay windows at sunset.
  if(sunTint.g<.6&&diffuseColor.a<.25)
    outgoingLight+=vec3(.89,.388,.098)*(.14+2.9*diffuseColor.r);
  diffuseColor.a=1.;
#endif
#ifdef PAVEMENT
  ${pavingReflection}
#endif
#ifdef BRANCH
  outgoingLight*=3.2;
#endif
#ifdef USE_FOG
  float tau=opticalDepth(rayDir,dist);
  float haze=1.-exp(-tau);
  vec3 air=airColour(rayDir);
  #ifdef PASTURE
    float longRange=smoothstep(90.,450.,dist);
    haze=mix(haze,.72,longRange);
    haze=mix(haze,1.,smoothstep(fogNear,fogFar,dist)*(1.-smoothstep(18.,85.,abs(vColor.r))));
    outgoingLight=mix(outgoingLight,air,haze);
  #else
    outgoingLight=mix(outgoingLight,air,mix(haze,1.,smoothstep(fogNear,fogFar,dist)));
  #endif
  #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHTS > 0
    outgoingLight+=sunTint*shafts(rayDir,dist,directionalShadowMap[0],directionalShadowMatrix[0]);
  #endif
#endif
`
function shadeWorld(shader,kind){
  Object.assign(shader.uniforms,atmosphere)
  const chunks=T.ShaderChunk
  shader.vertexShader='uniform vec2 normalOffset;uniform vec3 sunlight;\n'+shader.vertexShader
    .replace('#include <shadowmap_vertex>',biasShadow)
  let src=shader.fragmentShader
    .replace('#include <shadowmap_pars_fragment>','#include <shadowmap_pars_fragment>\n'+shadowFilter)
    .replace('#include <packing>','#include <packing>\n'+airShader+`
      #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHTS > 0
        uniform mat4 directionalShadowMatrix[NUM_DIR_LIGHTS];
      #endif
      #ifdef PAVEMENT
        uniform float wetness;
        uniform sampler2D poolMap;
        uniform mat4 poolMatrix;
      #endif
      #if defined(PAVEMENT) || defined(PASTURE)
        uniform vec4 truckPivot;
      #endif
      #if defined(COATED) || defined(TINTED)
        uniform vec3 probeOrigin;
        uniform samplerCube localSky;
        uniform float skyMix;
      #endif
      #ifdef USE_MAP
        vec2 surfaceUV=vec2(0.);
      #endif`)
    .replace('#include <lights_fragment_begin>',directChunk)
    .replace('#include <fog_fragment>','')
    .replace('gl_FragColor = vec4( outgoingLight',finishLight+'\n gl_FragColor = vec4( outgoingLight')
  if(kind==='asphalt')src=pavingShader(src)
  if(kind==='grass')src=pastureShader(src)
  for(const part of ['normalmap_pars_fragment','map_fragment','roughnessmap_fragment','metalnessmap_fragment','aomap_fragment']){
    let body=chunks[part].replace(/\bvUv2?\b/g,'surfaceUV').replace(/\b(aoMap|metalnessMap)\b/g,'roughnessMap')
    if(kind==='asphalt'&&part==='normalmap_pars_fragment')
      body=body.replace('mapN.xy *= normalScale;','mapN.xy *= normalScale; mapN.z=sqrt(max(.1,1.-dot(mapN.xy,mapN.xy)));')
    src=src.replace('#include <'+part+'>',part==='map_fragment'?'#ifdef USE_MAP\n surfaceUV=vUv;\n'+parallax+'\n#endif\n'+body:body)
  }
  if(kind==='asphalt'||kind==='grass')
    src=src.replace('vec3 outgoingLight =',vehicleContact+'\n vec3 outgoingLight =')
  shader.fragmentShader=src.replace(/#include <tonemapping_fragment>\s*#include <encodings_fragment>/,displayLight)
}
// Small ray-marched chimney plumes. Integrate density inside a local box,
// scrolling the turbulence upward while wind bends the centre line.
let plumeMaterial
function addSmoke(parent,x,y,z){
  if(!plumeMaterial){
    const noise=new Uint8Array(128*128*4)
    for(let i=0;i<128*128;i++)noise[i*4]=Terrain.noise(i%128,i>>7)*255
    plumeMaterial=new T.ShaderMaterial({
      uniforms:{time:atmosphere.clockSeconds,vapour:{value:texData(noise,128,128)},sunTint:atmosphere.sunTint},
      side:T.BackSide,transparent:true,depthWrite:false,
      vertexShader:`varying vec3 point,eye;
      void main(){
        point=position;
        eye=cameraPosition-modelMatrix[3].xyz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(point,1.);
      }`,
      fragmentShader:`varying vec3 point,eye;
      uniform sampler2D vapour;
      uniform vec3 sunTint;
      uniform float time;
      float cloudNoise(vec3 q){
        vec2 tile=q.xy+floor(q.z)*vec2(29.,47.);
        float f=fract(q.z);
        return mix(texture2D(vapour,tile/128.).r,texture2D(vapour,(tile+vec2(29.,47.))/128.).r,f*f*(3.-2.*f));
      }
      void main(){
        vec3 d=normalize(point-eye);
        vec3 bound=vec3(2.4,3.,1.5);
        vec3 k=(-sign(d)*bound-eye)/(d+.000001);
        float start=max(max(k.x,k.y),max(0.,k.z));
        float stride=max(0.,length(point-eye)-start)/14.;
        float density=0.;
        for(int i=0;i<14;i++){
          vec3 p=eye+d*(start+(float(i)+.5)*stride);
          float h=p.y+3.;
          vec3 q=p*2.3-vec3(.51,1.45,.18)*time;
          float n=cloudNoise(q)*.68+cloudNoise(q*2.9)*.32;
          p.x+=1.-.31*h-.064*h*sin(h-time);
          float r=length(p.xz)/(.18+h*.21);
          density+=max(0.,n+.19-r*.62)*(1.-smoothstep(1.,5.8,h))*stride;
        }
        gl_FragColor=vec4(sunTint*.63+vec3(.09),1.-exp(-.62*density));
        #include <tonemapping_fragment>
        #include <encodings_fragment>
      }`
    })
    plumeMaterial.userData.shared=true
  }
  const volume=new T.Mesh(new T.BoxBufferGeometry(4.8,6,3),plumeMaterial)
  volume.name='plume'
  volume.position.set(x+1,y+3,z)
  parent.add(volume)
}
// Water patches on the verges share one horizontal reflection plane. Project
// from the last captured matrix, so throttled updates stay attached to the ground.
let poolMaterial
const waterY=-.087
function pools(parent,from){
  if(!settings.quality||variant!==2)return
  if(!poolMaterial){
    poolMaterial=new T.ShaderMaterial({
      uniforms:atmosphere,depthWrite:false,transparent:true,side:T.DoubleSide,
      vertexShader:`varying vec4 mirrorPoint;
        varying vec3 eye;
        varying vec2 st;
        uniform mat4 poolMatrix;
        void main(){
          vec4 w=modelMatrix*vec4(position,1.);
          mirrorPoint=poolMatrix*w;
          st=uv*2.-1.;
          eye=cameraPosition-w.xyz;
          gl_Position=projectionMatrix*viewMatrix*w;
        }`,
      fragmentShader:`varying vec4 mirrorPoint;
        varying vec3 eye;
        varying vec2 st;
        uniform sampler2D poolMap;
        uniform float rain,clockSeconds;
        void main(){
          vec2 q=mirrorPoint.xy/max(.0001,mirrorPoint.w)*.5+.5;
          float edge=length(st)+.08*sin(12.*st.y+st.x*5.)+.054*sin(24.*st.x+10.*st.y);
          float opacity=(1.-smoothstep(.81,1.,edge))*rain*(1.-smoothstep(31.,73.,length(eye)));
          vec2 a=abs(q-.5);
          opacity*=1.-smoothstep(.46,.5,max(a.x,a.y));
          q.y+=.0017*sin(st.x*45.+st.y*38.+clockSeconds*1.8);
          vec3 image=texture2D(poolMap,q).rgb;
          float f=pow(1.-abs(normalize(eye).y),3.);
          gl_FragColor=vec4(mix(vec3(.2,.22,.19),image,.16+.75*f),opacity);
        }`
    })
    poolMaterial.userData.shared=true
  }
  for(let i=0;i<3;i++){
    const s=from+11+i*26
    if(!rail&&(Math.abs(Physics.crossAt(s)-s)<10))continue
    const x=rail?-4.82:6.38
    const m=new T.Mesh(new T.PlaneBufferGeometry(1.93,3.5+1.3*i),poolMaterial)
    m.name='pool'
    m.position.set(bend(s)+x,waterY,-s)
    m.rotation.set(-Math.PI/2,yaw(s),0,'YXZ')
    parent.add(m)
  }
}
function reflections(scene,renderer){
  const mirror=new T.PerspectiveCamera(),cube=new T.CubeCamera(.35,94,64)
  const fx=atmosphere,focus=new T.Vector3(),up=new T.Vector3()
  // r94 skips the bind for a null cube (it has no image faces), leaving
  // the previous frame's target live on that sampler. Bind a real 1px cube.
  const black=texData(new Uint8Array([0,0,0,255]),1,1,false)
  const neutral=new T.CubeTexture(Array(6).fill(black))
  neutral.needsUpdate=true
  let plane,last=-1,lastCube=-1,face=0
  return (camera,pose,cab,chunks,t,reset)=>{
    const q=settings.quality
    if(reset||last>t){
      last=lastCube=-1;face=0;fx.skyMix.value=0
      fx.localSky.value=fx.poolMap.value=null
      plane?.dispose();plane=null
    }
    fx.rain.value=q===0?0:1
    if(!q)return
    const poolDue=(fx.wetness.value>0||q===2)&&(last<0||t-last>1/(q===2?23:12))
    const lookZ=(camera.position.z-pose.position.z)*Math.cos(pose.rotation.y)+
                (camera.position.x-pose.position.x)*Math.sin(pose.rotation.y)
    const cubed=q===2||(!cab.root.visible&&lookZ<4.45)
    const origin=fx.probeOrigin.value
    const offset=Math.hypot(origin.x-pose.position.x,origin.z-pose.position.z)
    const renew=lastCube<0||offset>14
    const cubeDue=cubed&&(renew||((q===2||offset>.25||face!==0)&&t-lastCube>(q===2?.022:.038)))
    if(!cubed)fx.skyMix.value=0
    if(!poolDue&&!cubeDue)return
    scene.updateMatrixWorld(true)
    camera.updateMatrixWorld(true)
    const hidden=[],shown=[]
    for(const [id,chunk] of chunks){
      if(!chunk.visible)continue
      if(Math.abs(id*84+42+pose.position.z)>149){
        chunk.visible=false;hidden.push(chunk);continue
      }
      for(const child of chunk.children){
        if(child.visible&&['pool','plume','detail','near','roots','outcrop','scrub'].includes(child.name)){
          hidden.push(child);child.visible=false
        }else if(!child.visible&&child.name==='far'){
          shown.push(child);child.visible=true
        }
      }
    }
    const inside=cab.root.visible,body=pose.visible
    cab.root.visible=false
    renderer.shadowMap.autoUpdate=false
    fx.capture.value=1
    const oldSky=fx.localSky.value,oldPool=fx.poolMap.value
    // Never bind a sampler to the active framebuffer, even behind a branch.
    fx.poolMap.value=null
    try{
      if(poolDue){
        const w=q===2?512:256
        if(!plane)plane=new T.WebGLRenderTarget(w,w/2,{minFilter:T.LinearFilter,generateMipmaps:false})
        mirror.position.setFromMatrixPosition(camera.matrixWorld)
        mirror.position.y=2*waterY-mirror.position.y
        camera.getWorldDirection(focus);focus.y*=-1
        up.set(0,1,0).transformDirection(camera.matrixWorld);up.y*=-1
        mirror.up.copy(up);mirror.lookAt(focus.add(mirror.position))
        mirror.updateMatrixWorld(true)
        mirror.projectionMatrix.copy(camera.projectionMatrix)
        // Oblique near plane rejects terrain below the reflecting surface.
        const clip=new T.Plane(new T.Vector3(0,1,0),-waterY).applyMatrix4(mirror.matrixWorldInverse)
        const v=new T.Vector4(...clip.normal.toArray(),clip.constant)
        const m=mirror.projectionMatrix.elements
        const corner=new T.Vector4((Math.sign(v.x)+m[8])/m[0],(Math.sign(v.y)+m[9])/m[5],-1,(1+m[10])/m[14])
        v.multiplyScalar(2/v.dot(corner))
        m[2]=v.x;m[6]=v.y;m[10]=v.z+1;m[14]=v.w
        pose.visible=true
        renderer.render(scene,mirror,plane,true)
        fx.poolMap.value=plane.texture
        fx.poolMatrix.value.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse)
        last=t
      }
      if(cubeDue){
        pose.visible=false
        fx.localSky.value=neutral
        if(renew||!face)origin.copy(pose.position).add(new T.Vector3(0,2.38,0))
        cube.position.copy(origin)
        cube.updateMatrixWorld(true)
        cube.renderTarget.texture.generateMipmaps=false
        cube.renderTarget.texture.minFilter=T.LinearFilter
        // A complete cube on first sight of the cab. Stream a face at a
        // time thereafter, skipping the stationary, unoccupied menu.
        for(let j=0;j<(renew?6:1);j++){
          cube.renderTarget.activeCubeFace=face
          renderer.render(scene,cube.children[face],cube.renderTarget,true)
          face=(face+1)%6
        }
        fx.skyMix.value=.95
        lastCube=t
      }
    }finally{
      fx.localSky.value=fx.skyMix.value?cube.renderTarget.texture:oldSky
      fx.poolMap.value=poolDue?plane.texture:oldPool
      for(const child of shown)child.visible=false
      fx.capture.value=0
      renderer.shadowMap.autoUpdate=true
      pose.visible=body;cab.root.visible=inside
      for(const child of hidden)child.visible=true
    }
  }
}
// Only moving meshes write velocity. The cab, road, labels and HUD stay sharp.
// Compare against the main pass depth to reject objects hidden behind scenery.
function objectBlur(renderer,scene){
  if(!renderer.extensions.get('WEBGL_depth_texture'))return ()=>false
  const mask=new T.Scene(),screen=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const uniforms={depth:{value:null},colour:{value:null},flow:{value:null},
    resolution:{value:new T.Vector2()},previous:{value:new T.Matrix4()},shutter:{value:0}}
  const motion=new T.ShaderMaterial({
    uniforms,side:T.DoubleSide,
    vertexShader:`uniform mat4 previous;
      varying vec4 current,old;
      void main(){
        current=projectionMatrix*modelViewMatrix*vec4(position,1.);
        old=previous*vec4(position,1.);
        gl_Position=current;
      }`,
    fragmentShader:`uniform sampler2D depth;
      uniform vec2 resolution;
      uniform float shutter;
      varying vec4 current,old;
      void main(){
        if(old.w<=0.||gl_FragCoord.z>texture2D(depth,gl_FragCoord.xy/resolution).x+.000001)discard;
        vec2 offset=(current.xy/current.w-old.xy/old.w)*.5*resolution;
        if(length(offset)>resolution.x*.22)discard;
        gl_FragColor=vec4(.5+clamp(offset*shutter/24.,vec2(-.5),vec2(.5)),1.,1.);
      }`
  })
  const resolve=new T.ShaderMaterial({
    uniforms,depthTest:false,depthWrite:false,
    vertexShader:`varying vec2 coord;
      void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`varying vec2 coord;
      uniform sampler2D flow,colour;
      uniform vec2 resolution;
      void main(){
        vec3 v=texture2D(flow,coord).rgb;
        vec2 velocity=(v.xy-.5)*24.;
        vec3 c=texture2D(colour,coord).rgb;
        if(v.z>.5&&length(velocity)>.65){
          vec3 sum=c*c;
          float weight=1.;
          for(int i=1;i<=6;i++){
            vec2 uv=coord+velocity/resolution*(float(i)/7.-.5);
            vec3 next=texture2D(flow,uv).rgb;
            float w=next.z*(1.-smoothstep(.04,.18,length(next.xy-v.xy)));
            vec3 rgb=texture2D(colour,uv).rgb;
            sum+=rgb*rgb*w;weight+=w;
          }
          c=sqrt(sum/weight);
        }
        gl_FragColor=vec4(c,1.);
      }`
  })
  screen.add(new T.Mesh(new T.PlaneBufferGeometry(2,2),resolve))
  let colour,flow,last=-1
  const proxies=new Map(),vp=new T.Matrix4()
  function disposeTargets(){
    colour?.dispose();flow?.dispose()
    colour=flow=uniforms.colour.value=uniforms.flow.value=uniforms.depth.value=null
  }
  return (camera,models,t,reset)=>{
    if(settings.quality<2||!settings.blur||!renderer.getDrawingBufferSize){
      if(colour)disposeTargets()
      last=-1;proxies.clear();return false
    }
    const size=renderer.getDrawingBufferSize(),w=Math.floor(size.width),h=Math.floor(size.height)
    if(!colour||colour.width!==w||colour.height!==h){
      disposeTargets()
      const options={stencilBuffer:false,minFilter:T.LinearFilter,generateMipmaps:false}
      colour=new T.WebGLRenderTarget(w,h,options)
      colour.depthTexture=new T.DepthTexture(w,h)
      flow=new T.WebGLRenderTarget(w,h,{...options,minFilter:T.NearestFilter,magFilter:T.NearestFilter})
      uniforms.colour.value=colour.texture;uniforms.flow.value=flow.texture
      uniforms.resolution.value.set(w,h);uniforms.depth.value=colour.depthTexture
      reset=true
    }
    const elapsed=t-last
    if(reset||elapsed<=0||elapsed>.12)proxies.clear()
    last=t
    renderer.render(scene,camera,colour,true)
    vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    const next=new Map()
    for(const root of models)root.traverseVisible(o=>{
      if(!o.isMesh||o.material.transparent)return
      const prior=proxies.get(o)
      const proxy=prior||new T.Mesh(o.geometry,motion)
      if(!prior){
        proxy.matrixAutoUpdate=false
        proxy.userData.mvp=new T.Matrix4()
        proxy.onBeforeRender=()=>{
          uniforms.previous.value=proxy.userData.mvp
          motion.uniformsNeedUpdate=true
        }
      }else{
        proxy.matrix.copy(o.matrixWorld)
        proxy.matrixWorldNeedsUpdate=true
        mask.add(proxy)
      }
      next.set(o,proxy)
    })
    uniforms.shutter.value=clamp(.008/elapsed,.06,1)
    renderer.render(mask,camera,flow,true)
    while(mask.children.length)mask.remove(mask.children.at(-1))
    proxies.clear()
    for(const [o,proxy] of next){
      proxy.userData.mvp.multiplyMatrices(vp,o.matrixWorld)
      proxies.set(o,proxy)
    }
    renderer.render(screen,ortho)
    return true
  }
}
