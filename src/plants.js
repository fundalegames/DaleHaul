'use strict'
// Every blade, flower and leafy tip is rooted at a world-space location.
// A travelling gust bends the same way in the eye and the shadow camera.
const plantWind=`
uniform float windTime;
vec3 bendPlant(vec3 p,vec2 st){
  float tip=fract(st.y*4.);
  vec2 phase=p.xz*vec2(.256,.133);
  float gust=.53*sin(dot(phase,vec2(1.,1.))+windTime*1.64)
            +.32*sin(phase.x*.6-phase.y*.9+windTime*.73);
  float flutter=sin(phase.x*7.+phase.y*6.+windTime*4.5);
  #ifdef MEADOW
    float displacement=tip*tip*(.068*gust+.015*flutter);
  #elif defined(DISTANT)
    float displacement=0.;
  #else
    float displacement=tip*(.078*gust+.024*flutter);
  #endif
  return p+vec3(displacement,-.14*abs(displacement),.32*displacement);
}`
const plantVertex=`
  #include <common>
  #include <shadowmap_pars_vertex>
  varying vec2 st;
  varying vec3 pigment,leafNormal,offsetEye;
  attribute vec3 color;
  ${plantWind}
  void main(){
    st=uv;
    leafNormal=normal;
    pigment=color;
    vec4 worldPosition=modelMatrix*vec4(bendPlant(position,uv),1.);
    offsetEye=worldPosition.xyz-cameraPosition;
    #include <shadowmap_vertex>
    gl_Position=projectionMatrix*viewMatrix*worldPosition;
  }`
const plantFragment=`
  #include <common>
  #include <packing>
  #include <bsdfs>
  #include <lights_pars_begin>
  #include <shadowmap_pars_fragment>
  ${airShader}
  uniform sampler2D atlas;
  uniform vec3 skylightColour;
  uniform float cutoff;
  varying vec2 st;
  varying vec3 pigment,leafNormal,offsetEye;
  float visibility(){
    #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHTS > 0
      vec3 p=vDirectionalShadowCoord[0].xyz;
      float edge=max(abs(p.x-.5),abs(p.y-.5));
      float shade=1.;
      if(edge<.5)shade=texture2DShadowLerp(directionalShadowMap[0],directionalLights[0].shadowMapSize,p.xy,p.z+directionalLights[0].shadowBias*4.);
      float mid=1.;
      #if NUM_DIR_LIGHTS > 1
        if(edge>.42){
          vec3 q=vDirectionalShadowCoord[1].xyz;
          float farEdge=max(abs(q.x-.5),abs(q.y-.5));
          float lit=texture2DCompare(directionalShadowMap[1],q.xy,q.z+directionalLights[1].shadowBias*4.);
          mid=mix(lit,1.,smoothstep(.42,.497,farEdge));
        }
      #endif
      return mix(shade,mid,smoothstep(.42,.499,edge));
    #else
      return 1.;
    #endif
  }
  void main(){
    vec4 sampleLeaf=texture2D(atlas,st);
    float dist=length(offsetEye);
    #ifdef MEADOW
      sampleLeaf.a*=1.-smoothstep(42.,68.,dist);
    #endif
    float alpha=smoothstep(.21,.61,sampleLeaf.a);
    #if defined(HAS_DERIVATIVES) && !defined(DISTANT)
      vec3 axis=cross(dFdx(offsetEye),dFdy(offsetEye));
      float face=abs(dot(normalize(axis),offsetEye))/max(.001,dist);
      alpha*=smoothstep(.055,.31,face);
    #endif
    if(alpha<.26)discard;
    vec3 ray=offsetEye/max(.001,dist);
    vec3 n=normalize(leafNormal);
    float mu=dot(n,sunlight);
    float sky=.68+.32*n.y;
    float key=max(0.,.34+.66*mu);
    float scatter=.145*max(0.,-mu);
    float glint=pow(max(dot(sunlight,ray),0.),5.);
    #ifdef MEADOW
      sky=.91;
      key=.68*max(.0,mu)+.35*sunlight.y;
      scatter=.11;
    #endif
    vec3 sunTerm=directionalLights[0].color*
       (key+vec3(1.1,1.,.61)*(scatter+glint*(.23+.26*max(-mu,0.))));
    vec3 albedo=sampleLeaf.rgb*sampleLeaf.rgb*pigment;
    vec3 outgoing=albedo*(skylightColour*sky+sunTerm*visibility());
    float tau=opticalDepth(ray,dist);
    float end=smoothstep(cutoff*.64,cutoff,dist);
    float scatterFog=1.-exp(-tau);
    #ifdef DISTANT
      scatterFog=mix(scatterFog,.72,smoothstep(90.,450.,dist));
      end=smoothstep(cutoff*.66,cutoff,dist)*(1.-smoothstep(23.,82.,abs(offsetEye.x)));
    #endif
    float haze=mix(scatterFog,1.,end);
    outgoing=mix(outgoing,airColour(ray),haze);
    gl_FragColor=vec4(outgoing,alpha);
    ${displayLight}
  }`
const plantMaterials=new Map()
function plants(kind){
  if(plantMaterials.has(kind))return plantMaterials.get(kind)
  const image=leafAtlas(kind)
  const defines=kind==='herb'?{MEADOW:1}:kind==='copse'?{DISTANT:1}:{}
  if(lighting.normals)defines.HAS_DERIVATIVES=1
  const material=new T.ShaderMaterial({
    defines,side:T.DoubleSide,lights:true,
    uniforms:{...T.UniformsUtils.clone(T.UniformsLib.lights),...atmosphere,
      atlas:{value:image},skylightColour:lighting.foliage},
    vertexShader:plantVertex,fragmentShader:plantFragment
  })
  material.extensions.derivatives=lighting.normals
  material.name=kind
  material.userData.shared=true
  const shadow=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:image,
                                        alphaTest:.43,side:T.DoubleSide})
  shadow.defines=defines
  shadow.onBeforeCompile=shader=>{
    shader.uniforms.windTime=atmosphere.windTime
    shader.vertexShader=plantWind+'\n'+shader.vertexShader.replace('#include <begin_vertex>',
      'vec3 transformed=bendPlant(position,uv);')
  }
  const pair={material,shadow}
  plantMaterials.set(kind,pair)
  return pair
}
// Only MSAA framebuffers use alpha-to-coverage. On single-sample targets
// (including the mirrors), use a regular depth-writing foliage cutout.
function coverLeaves(renderer){
  if(!lighting.coverage||renderer.getRenderTarget())return
  const gl=renderer.getContext()
  gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE)
}
function restoreCoverage(renderer){
  if(!lighting.coverage||renderer.getRenderTarget())return
  const gl=renderer.getContext()
  gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE)
}
class Sprigs {
  constructor(){
    this.p=[];this.c=[];this.n=[];this.st=[];this.idx=[]
  }
  // One sprig, width axis u, growth vector v, with its pivot at the stem.
  grow(id,x,y,z,ux,uy,uz,vx,vy,vz,nx,ny,nz,r,g,b,base,round){
    const i=this.p.length/3
    const a=id%4*.25+.002,h=.75-Math.floor(id/4)*.25+.002,w=.246
    this.st.push(a,h,a+w,h,a+w,h+w,a,h+w)
    this.idx.push(i,i+1,i+2,i,i+2,i+3)
    for(let k=0;k<4;k++){
      const t=k<2?0:1,s=k===1||k===2?.5:-.5
      this.p.push(x+s*ux+t*vx,y+s*uy+t*vy,z+s*uz+t*vz)
      const f=t?1:base
      this.c.push(f*r,f*g,f*b)
      this.n.push(nx+round*(s*ux+(t-.5)*vx),ny+round*(s*uy+(t-.5)*vy),nz+round*(s*uz+(t-.5)*vz))
    }
  }
  build(parent,kind,name,shade=true){
    if(!this.idx.length)return
    const geo=new T.BufferGeometry()
    geo.addAttribute('position',new T.Float32BufferAttribute(this.p,3))
    geo.addAttribute('color',new T.Float32BufferAttribute(this.c,3))
    geo.addAttribute('normal',new T.Float32BufferAttribute(this.n,3))
    geo.addAttribute('uv',new T.Float32BufferAttribute(this.st,2))
    geo.setIndex(this.idx)
    const {material,shadow}=plants(kind)
    const mesh=new T.Mesh(geo,material)
    mesh.name=name
    mesh.customDepthMaterial=shadow
    mesh.castShadow=shade
    mesh.receiveShadow=true
    mesh.onBeforeRender=coverLeaves
    mesh.onAfterRender=restoreCoverage
    mesh.renderOrder=3
    parent.add(mesh)
  }
}

function vergeGrowth(s,side,route){
  if(Math.abs(Physics.crossAt(s)-s)<4.45||side<0&&route.markers.some(t=>Math.abs(t-s)<39))return 0
  if(approachTo(s,side,route)<2.23)return 0
  return .53+.51*Terrain.noise(s*.18,side*5)-.17*Terrain.noise(s*.31,4*side)
}
function meadow(parent,index,route,height){
  const rand=seed(index*3113+651),patch=new Sprigs()
  const density=[.55,1,1.32][settings.quality]
  for(const side of [-1,1]){
    for(let i=0;i<Math.floor(84*23*density);i++){
      const s=index*84+rand()*84,growth=vergeGrowth(s,side,route)
      const gap=rand()
      if(!growth||gap>growth*1.63)continue
      const d=4.76+Math.pow(rand(),1.18)*2.85
      const x=bend(s)+side*d
      const high=clamp(.48+(d-4.86)*1.32,.44,1.26)
      const size=(.29+rand()*.33)*(.52+.91*growth)*high
      const lush=Terrain.noise(s*.33,d*side)
      const meadow=route.sky===1||lush<.34
      let tile=meadow?4+(i%4):i%2
      if(i%17===2||lush>.81)tile=i%2?3:15
      if(lush>.58&&i%9===0)tile=route.sky===2?11:8+i%3
      const a=rand()*Math.PI,sx=Math.cos(a),cz=Math.sin(a)
      const lit=(.68+rand()*.61)*(.71+.46*lush)
      const warm=route.sky===1
      const w=(.85+rand()*.56)*Math.max(.66,size)
      const y=d<5.17?-.126:-.151
      patch.grow(tile,x,y,-s,w*sx,0,w*cz,.13*size,size,.073*size,
        cz*.27,1,-sx*.27,lit*(warm?1.39:1.15),lit*(warm?.77:1.07),lit*(warm?.77:1.07),.57,.39)
    }
    // Isolated clumps beyond the mown bank, rooted on the ground triangles.
    for(let i=0;i<42*density;i++){
      const s=index*84+rand()*84
      if(!vergeGrowth(s,side,route))continue
      const x=bend(s)+side*(8+rand()*11),y=height(x,s)-.11
      const n=Terrain.noise(s*.25,x*.19)
      if(n<.55)continue
      for(let j=0;j<3;j++){
        const a=rand()*3.14,w=.71+rand()*.68
        patch.grow(j===2?14:12+i%4,x+rand()*.64,y,-s+rand()*.64,w*Math.cos(a),0,w*Math.sin(a),
                  .05,n*.68,.11,.1,1,-.15,.81,route.sky===1?.6:.89,.76,.28,.35)
      }
    }
  }
  patch.build(parent,'herb','detail',false)
}
