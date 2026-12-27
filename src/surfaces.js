'use strict'
// Original, tileable material recipes. Scale in metres per repeat, perceptual
// roughness, metal fraction, relief and albedo variation. ORM is packed RGB.
const surfaces={
  fixtures:[1,.55,.013,0,0],
  signwriting:[1,.43,.031,0,0],
  red:[1,.26,0,0,0],amber:[1,.24,0,0,0],
  stone:[2.5,.89,0,.91,.33],timber:[.62,.81,0,.45,.27],plaster:[2,.89,0,.46,.22],
  asphalt:[4.04,.86,0,.92,.32], gravel:[2.46,.86,0,.72,.5],rail:[1.1,.31,.94,.09,.22],
  concrete:[2.3,.86,0,.19,.19],grass:[4,.97,0,.37,.46],bark:[1.4,.92,0,.42,.38],
  wood:[1.45,.93,0,.75,.27],twig:[1,.85,0,0,0],spray:[1,.94,0,0,0],leaf:[1.2,.87,0,.2,.33],slate:[3,.79,0,.74,.25],brick:[2.5,.87,0,.31,.25],metal:[1.1,.37,.82,.06,.12],
  paint:[1.4,.32,.08,.022,.05],tyre:[.45,.84,0,.58,.45],plastic:[.36,.69,0,.085,.07],
  leather:[.19,.65,0,.19,.16],fabric:[.25,.94,0,.22,.26],window:[1,.06,0,0,0],
  windscreen:[1,.091,0,0,0],glass:[1,.14,0,0,0],lamp:[1,.22,.06,0,0],mark:[1,.73,0,.18,.25]
}
const materials=new Map(),tiles=new Map()
const lighting={foliage:{value:new T.Color()},probe:{value:null},aniso:2,ao:1,normals:true,instancing:false}
function srgb(c){return new T.Color(c).convertGammaToLinear(2.2)}
function texData(data,w,h,repeat=true){
  const t=new T.DataTexture(data,w,h,T.RGBAFormat)
  t.magFilter=T.LinearFilter
  t.minFilter=repeat?T.LinearMipMapLinearFilter:T.LinearFilter
  t.generateMipmaps=repeat
  if(repeat){t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=lighting.aniso}
  t.needsUpdate=true
  return t
}
function noiseTile(u,v,n){
  const x=u*n,y=v*n,i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j
  const hash=(i,j)=>{let v=Math.imul((i%n)*313+(j%n)*2179,25779059);v=Math.imul(v^(v>>>15),0x85ebca6b);return ((v^(v>>>13))>>>0)/4294967296}
  return (1-b)*((1-a)*hash(i,j)+a*hash(i+1,j))+b*((1-a)*hash(i,j+1)+a*hash(i+1,j+1))
}
// RGB bytes are embedded so file:// launches never need an image fetch.
function scanMap(key){
  const w=128,h=key==='leaves'?256:128,data=new Uint8Array(w*h*4)
  const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
  const raw=scans[key]
  for(let i=0;i<raw.length;i+=4){
    const n=alphabet.indexOf(raw[i])*262144+alphabet.indexOf(raw[i+1])*4096+
      alphabet.indexOf(raw[i+2])*64+alphabet.indexOf(raw[i+3])
    const g=(n>>8)&255
    data.set([n>>16,g,n&255,key==='leaves'?clamp((g-12)*9,0,255):255],i)
  }
  const map=texData(data,w,h)
  if(key!=='grain')map.encoding=T.sRGBEncoding
  return map
}
function maps(kind){
  if(tiles.has(kind))return tiles.get(kind)
  if(kind==='grass'){
    const set={map:bakedMap('turf'),roughnessMap:bakedMap('moor')}
    if(lighting.normals)set.normalMap=bakedMap('sward')
    return set
  }
  if(kind==='asphalt'){
    const set={map:bakedMap('aggregate'),roughnessMap:bakedMap('patches')}
    if(lighting.normals)set.normalMap=bakedMap('bitumen')
    return set
  }
  const asset={stone:'fieldstone',timber:'sawn',plaster:'render',brick:'masonry',wood:'oak',gravel:'ballast',slate:'slate'}[kind]
  if(asset){
    const packed=bakedMap(asset+'Data')
    const set={map:bakedMap(asset,true),roughnessMap:packed,aoMap:packed,metalnessMap:packed}
    if(lighting.normals)set.normalMap=bakedMap(asset+'Normal')
    tiles.set(kind,set)
    return set
  }
  const [,rough,metal,relief,wear]=surfaces[kind],n=['asphalt','gravel','grass'].includes(kind)?256:128
  const size=n*n,heights=new Float32Array(size),diffuse=new Uint8Array(size*4),normal=new Uint8Array(size*4),orm=new Uint8Array(size*4)
  let state=1397
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const u=i/n,v=j/n,t=j*n+i
    state=(Math.imul(state,1664525)+1013904223)>>>0
    const grit=state/4294967296
    let a=.49*grit+.31*noiseTile(u,v,12)+.2*noiseTile(u,v,4)
    if(kind==='gravel')a=.74*noiseTile(u,v,39)+.26*grit
    if(kind==='metal'||kind==='rail')a=.39*a+.61*noiseTile(u,v*.06,64)
    if(kind==='fabric')a=.5*a+.25*((i%4<2)^(j%4<2))+.15
    if(kind==='bark'||kind==='grass')a=.6*a+.4*noiseTile(u,v*.25,64)
    if(kind==='brick'&&(j%8===0||(i+8*(Math.floor(j/8)%2))%16===0))a=.07
    if(kind==='tyre'){
      const du=Math.abs(u-.5),groove=du<.362&&Math.abs(((du+.003*Math.sin(18.85*v))/.145)%1-.5)<.114
      const siping=du<.365&&((v*9+du*3)%1)<.103
      a=groove?.018:siping?.17:.36+.5*a
    }
    heights[t]=a
    const value=clamp(Math.floor(255*(1-wear*(1-a))),0,255)
    diffuse.set([value,value,value,255],4*t)
    orm.set([Math.round(255*(1-Math.max(0,.59-a)*wear)),Math.min(255,Math.round(255*(rough+.16*(a-.5)))),Math.round(255*metal),Math.round(a*255)],4*t)
  }
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const at=(x,y)=>heights[((y+n)%n)*n+(x+n)%n]
    const x=at(i-1,j)-at(i+1,j),y=at(i,j-1)-at(i,j+1),r=127/Math.hypot(x,y,1)
    // Local horizon estimate in four directions adds cavity shading to
    // mortar joints, tyre grooves and the gaps between ballast stones.
    const cavity=Math.max(0,(at(i-2,j)+at(i+2,j)+at(i,j-2)+at(i,j+2))*.25-at(i,j))
    orm[(j*n+i)*4]*=1-Math.min(.61,cavity*relief*1.75)
    normal.set([128+x*r,128+y*r,128+r,255],(j*n+i)*4)
  }
  const map=texData(diffuse,n,n),packed=texData(orm,n,n)
  map.encoding=T.sRGBEncoding
  const set={map,roughnessMap:packed,aoMap:packed,metalnessMap:packed}
  if(lighting.normals)set.normalMap=texData(normal,n,n)
  if(kind==='wood'){
    set.map=scanMap('wood')
    if(lighting.normals)set.normalMap=scanMap('grain')
  }
  tiles.set(kind,set)
  return set
}
// r94 predates scene.environment. Sample our prefiltered radiance atlas
// inside Three's indirect lighting stage, before its standard GGX BRDF.
const probeShader=`
uniform sampler2D valleyProbe;
vec2 skyUv(vec3 d){
  return vec2(atan(d.z,d.x)*.15915494+.5,asin(clamp(d.y,-1.,1.))*.31830989+.5);
}
vec3 unpackRadiance(vec3 v){
  vec3 q=v*v;
  return 1.4*q/max(vec3(.045),1.-q);
}
vec3 radianceAt(vec2 uv,float row){
  vec3 e=texture2D(valleyProbe,vec2(uv.x,(clamp(uv.y,.004,.996)+row)/6.)).rgb;
  return unpackRadiance(e);
}
vec3 filteredSky(vec3 d,float r){
  float y=clamp(r*5.,0.,4.999);
  vec2 uv=skyUv(d);
  return mix(radianceAt(uv,floor(y)),radianceAt(uv,floor(y)+1.),fract(y));
}
`
function ibl(shader){
  shader.uniforms.valleyProbe=lighting.probe
  shadeWorld(shader,this.name)
  shader.fragmentShader=probeShader+shader.fragmentShader.replace('#include <lights_fragment_maps>',`
    #include <lights_fragment_maps>
    vec3 skyDir=inverseTransformDirection(reflect(-geometry.viewDir,geometry.normal),viewMatrix);
    radiance+=filteredSky(skyDir,material.specularRoughness)*.79;
    irradiance+=radianceAt(skyUv(inverseTransformDirection(geometry.normal,viewMatrix)),5.)*skyPower;
    #ifndef STANDARD
      clearCoatRadiance+=filteredSky(skyDir,material.clearCoatRoughness);
    #endif
  `)
}
// Transparent spaces between twigs break up the canopy silhouette. A cutout
// (depth-writing) texture avoids sorting thousands of transparent surfaces.
function leafSpray(){
  const n=128,pixels=new Uint8Array(4*n*n)
  let state=34483
  const random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
  for(let i=0;i<880;i++){
    const angle=random()*6.283,rad=Math.sqrt(random())*(51+Math.sin(angle*9)*7)
    const x=64+Math.sin(angle)*rad,y=64+Math.cos(angle)*rad
    const size=1+random()*2.55,value=Math.floor(97+random()*142)
    for(let v=Math.floor(y-size);v<y+size;v++)for(let u=Math.floor(x-size);u<x+size;u++){
      if((u-x)**2+.9*(v-y)**2<size*size)pixels.set([value,value,Math.floor(value*.84),255],4*(v*n+u))
    }
  }
  const t=texData(pixels,n,n)
  t.encoding=T.sRGBEncoding
  return t
}
function finish(kind,tint){
  const key=kind+'/'+tint
  if(materials.has(key))return materials.get(key)
  const [,rough,metal,relief]=surfaces[kind]
  const physical=['paint','window','glass','windscreen'].includes(kind)
  const props={color:tint==null?0xffffff:srgb(tint),side:T.DoubleSide,
    vertexColors:tint==null?T.VertexColors:T.NoColors,roughness:rough,metalness:metal}
  if(relief)Object.assign(props,maps(kind),{roughness:1,metalness:1,aoMapIntensity:lighting.ao,normalScale:new T.Vector2(relief,relief)})
  if(physical)Object.assign(props,{clearCoat:kind==='paint'?.48:.81,clearCoatRoughness:.16})
  if(kind==='fixtures')props.map=bakedMap('fixtures',true)
  if(kind==='signwriting')props.map=bakedMap('coach',true)
  if(kind==='twig')Object.assign(props,{map:scanMap('leaves'),alphaTest:.45})
  if(kind==='spray')Object.assign(props,{map:leafSpray(),alphaTest:.42})
  if(kind==='windscreen')Object.assign(props,{opacity:.63,transparent:true,depthWrite:false})
  if(kind==='window')Object.assign(props,{opacity:.048,transparent:true,depthWrite:false})
  if(kind==='lamp')Object.assign(props,{emissive:0xffedcc,emissiveIntensity:2})
  if(kind==='red'||kind==='amber')Object.assign(props,{emissive:kind==='red'?0xff0901:0xff5500,emissiveIntensity:2.1})
  const m=physical?new T.MeshPhysicalMaterial(props):new T.MeshStandardMaterial(props)
  // r94 caches by defines and callback source, even across material names.
  const mode={fixtures:'JOINERY',twig:'BRANCH',leaf:'FOLIAGE',spray:'FOLIAGE',paint:'COATED',glass:'GLAZED',windscreen:'GLAZED',window:'GLAZED',gravel:'RELIEF',brick:'RELIEF',asphalt:'PAVEMENT',rail:'RAILHEAD'}[kind]
  if(mode)m.defines[mode]=1
  if(kind==='windscreen')m.defines.TINTED=1
  m.onBeforeCompile=ibl
  m.name=kind;m.userData.shared=true
  materials.set(key,m)
  return m
}
