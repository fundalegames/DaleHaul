'use strict'
// Ground, grass, gates and hedgerows use the same survey. The country
// properties are spaced by the physics layout, with different approaches.
function boundary(s,side){
  return 8.38+1.84*Terrain.noise(s*.043,13*side)+.31*Terrain.noise(s*.235,side)
}
// Locate a gap beside each existing property, avoiding the game's fixed
// trees, rocks, logs, junctions, signs, stopping bays and crash barriers.
// Evaluate the whole swept gravel strip, including the approach to the gate.
const driveways=new Map()
function farmEntrance(lot,side,route=routes[variant]){
  const key=lot*8+route.sky*2+(side>0?1:0)
  if(driveways.has(key))return driveways.get(key)
  const s=lot*42+5
  let best=Infinity,entry=Infinity
  if(Math.abs(s-Physics.crossAt(s))>=11){
    const tile=Math.floor(lot/2),obstacles=[]
    let end
    for(let i=tile-1;i<=tile+1;i++)for(const o of Physics.scenery(i,route)){
      if(Math.abs(o.cs-s)>23||(o.cx-bend(o.cs))*side<0)continue
      if(o.type==='house'){end=o.cx-side*4.4;continue}
      const c=Math.cos(o.heading),a=Math.sin(o.heading)
      obstacles.push({x:o.cx,z:o.cs,w:o.w,l:o.l,c,a})
    }
    const desired=8*(Terrain.noise(lot*1.5,side*33.3)-.5)
    for(let j=-15;j<=15;j++){
      const u=s+j
      if(layby(u,side,route)||Math.abs(u-Physics.crossAt(u))<12||end==null)continue
      const start=bend(u)+side*boundary(u,side)
      let cost=.035*Math.abs(j-desired)+.003*j*j
      for(const o of obstacles){
        if(cost>=best)break
        let clearance=Infinity
        for(let k=-5;k<=24;k++){
          const t=k/24
          const dx=(k<0?start+k*side:start+(end-start)*t)-o.x
          const dz=(k<0?u:u-j*t*t*(3-2*t))-o.z
          const w=Math.max(0,Math.abs(o.c*dx-o.a*dz)-o.w)
          const h=Math.max(0,Math.abs(o.a*dx+o.c*dz)-o.l)
          clearance=Math.min(clearance,w*w+h*h)
        }
        cost+=Math.max(0,5.44-clearance)*3
      }
      if(cost<best){best=cost;entry=u}
    }
  }
  // Some stretches have continuous railings. No curb cut there.
  if(best>6)entry=Infinity
  driveways.set(key,entry)
  return entry
}
function approachTo(s,side,route=routes[variant]){
  const lot=Math.round((s-5)/42)
  return Math.abs(s-farmEntrance(lot,side,route))
}
function layby(s,side,route){
  return side<0&&route.markers.some(t=>Math.abs(t-s)<40)
}
function fieldEdge(s,side,route){
  return Math.abs(Physics.crossAt(s)-s)>9&&!layby(s,side,route)&&approachTo(s,side,route)>2.4
}
// Per-tile occlusion and track masks. Include the neighbours so contacts
// under a crown, beside an eave, etc. cannot end at a streaming boundary.
function siteTexture(index,route,objects){
  const n=256,step=84/n,from=index*84
  const data=new Uint8Array(n*n*4),centres=[]
  for(let j=0;j<n;j++){
    const s=from+(j+.5)*step
    centres.push(bend(s))
    for(const side of [-1,1]){
      const growth=vergeGrowth(s,side,route)
      const apron=approachTo(s,side,route),access=layby(s,side,route)
      const limit=boundary(s,side)
      const hedge=fieldEdge(s,side,route)
      const mower=clamp((apron-1.8)*1.36,0,1)
      for(let i=0;i<126;i++){
        const offset=(j*n+(side<0?n/2-1-i:n/2+i))*4
        const d=step*(i+.5)
        const groundCover=clamp(1-(d-6.38)**2*.19,0,1)*growth
        const margin=hedge?clamp(1-Math.abs(d-limit)/1.46,0,1):0
        data[offset]=255*(1-.47*margin-.19*groundCover)
        const tracks=clamp((Math.abs(apron-.79)-.19)*2.4,0,1)
        data[offset+1]=!access&&d<limit?255*(1-mower)*(1-.21*tracks):0
        data[offset+2]=255*clamp(groundCover+.6*margin,0,1)
        data[offset+3]=0
      }
    }
    for(const i of [0,1,254,255])data[(j*n+i)*4]=255
  }
  function stamp(x,s,rx,ry,base,wide,intensity,soil){
    const min=Math.max(0,Math.floor((s-ry-wide-from)/step))
    const max=Math.min(n,Math.ceil((s+ry+wide-from)/step))
    for(let j=min;j<max;j++){
      const z=from+(j+.5)*step
      const centre=x-centres[j]
      const dy=Math.max(0,Math.abs(z-s)-ry)
      const lo=Math.max(0,Math.floor((centre-rx-wide+42)/step))
      const hi=Math.min(n,Math.ceil((centre+rx+wide+42)/step))
      for(let i=lo;i<hi;i++){
        const dx=Math.max(0,Math.abs((i+.5)*step-42-centre)-rx)
        const q=Math.sqrt(dx*dx+dy*dy)
        const shade=clamp(1-q/wide,0,1)
        const footprint=clamp(1-q/base,0,1)
        const k=(j*n+i)*4
        data[k]*=1-Math.min(.94,intensity*shade*shade+.28*footprint)
        data[k+3]=Math.max(data[k+3],soil*footprint)
      }
    }
  }
  for(const o of [...Physics.scenery(index-1,route),...objects,...Physics.scenery(index+1,route)]){
    const {cx:x,cs:s,type}=o
    if(s<from-22||s>from+106)continue
    if(type==='tree')stamp(x,s,.13,.13,1.7,5.3,.69,240)
    if(type==='rock'||type==='log'||type==='crate')stamp(x,s,o.w*.76,o.l*.78,.62,1.1,.73,208)
    if(type==='house'){
      stamp(x,s,4.36,3.56,1.1,4.4,.7,203)
      const side=Math.sign(x-bend(s)),lot=Math.round((s-5)/42)
      const entry=farmEntrance(lot,side,route)
      if(!Number.isFinite(entry)||layby(entry,side,route))continue
      // Gravel twin track bending to the cottage door.
      const u=boundary(entry,side)
      for(let k=0;k<56;k++){
        const t=k/55
        const cx=(bend(entry)+u*side)*(1-t)+(x-side*4.4)*t
        const z=entry+(s-entry)*t*t*(3-2*t)
        const a=Math.floor((z-from)/step)
        for(let j=Math.max(0,a-6);j<=Math.min(n-1,a+6);j++){
          const b=Math.floor((cx-centres[j]+42)/step)
          for(let i=Math.max(0,b-6);i<=Math.min(n-1,b+6);i++){
            const r=Math.hypot((i+.5)*step-42+centres[j]-cx,(j+.5)*step+from-z)
            const m=clamp((1.78-r)*2.28,0,1)
            const off=(j*n+i)*4+1
            data[off]=Math.max(data[off],Math.floor(m*255))
          }
        }
      }
    }
  }
  return texData(data,n,n,false)
}

const pastureGL=`
  vec2 ground=vUv;
  float across=vColor.r;
  vec4 site=texture2D(siteMap,vec2(.5+across/84.,vColor.b));
  vec3 zone=texture2D(roughnessMap,ground*.0128).rgb-.5;
  vec3 lay=texture2D(roughnessMap,ground/15.).rgb-.5;
  // A local mat of short blades and a rotated, coarser layer of hay.
  surfaceUV=ground/1.66;
  vec3 blade=texture2D(map,surfaceUV).rgb;
  vec3 turf=texture2D(map,mat2(.83,.56,-.56,.83)*ground*.174).rgb;
  vec3 field=mix(blade,turf,.42);
  vec2 plot=ground+vec2(7.6*zone.y,4.*zone.x);
  float farPlot=smoothstep(18.,43.,abs(across));
  float planting=sin(plot.x*.041+plot.y*.029)+.6*sin(plot.y*.076-.036*plot.x);
  float gold=smoothstep(.18,.37,planting+zone.b*.32);
  float stripe=sin((ground.x+.61*ground.y)*1.74+zone.r*.81);
  float bank=site.b;
  float wood=clamp(.017*vColor.g+zone.z*.73+lay.z*.21,0.,1.);
  vec3 green=field*field;
  vec3 slopes=mix(vec3(1.),vec3(.41,.6,.65),wood);
  vec3 grain=mix(vec3(.89,.93,1.),vec3(1.59,1.11,1.5),smoothstep(-.16,.36,zone.y+lay.z*.59));
  grain=mix(grain,vec3(1.77,1.14,1.35),gold*farPlot*.7);
  float change=clamp(1.+.49*lay.x+.41*lay.y+.36*zone.x+(.017+.024*gold)*stripe*farPlot*(1.-smoothstep(83.,148.,abs(across))),.54,1.58);
  green*=grassTone*slopes*grain*change*(1.-.39*bank);
  float path=smoothstep(.14,.82,site.g+lay.y*.62+blade.r*.19-.05);
  float mulch=smoothstep(.12,.94,site.a+.39*lay.g+.18*turf.b);
  green=mix(green,vec3(.091,.064,.036)*(.3+turf.r*1.37+lay.y),mulch);
  green=mix(green,vec3(.18,.141,.095)*(.27+turf.r+blade.r+.49*lay.y),path);
  diffuseColor.rgb*=green*(.41+.59*site.r);
  float roughnessFactor=.965-.11*path;
  float metalnessFactor=0.;
`
function pastureShader(src){
  return 'uniform sampler2D siteMap;uniform vec3 grassTone;\n'+src
    .replace('#include <map_fragment>',pastureGL)
    .replace('#include <color_fragment>','')
    .replace('#include <roughnessmap_fragment>','')
    .replace('#include <metalnessmap_fragment>','')
    .replace('#include <aomap_fragment>',`
      reflectedLight.indirectDiffuse*=site.r;
      reflectedLight.indirectSpecular*=.38*site.r;`)
}
function fieldMaterial(index,route,objects){
  const m=finish('grass').clone()
  m.userData.shared=false
  m.defines={...m.defines,PASTURE:1}
  m.name='grass'
  const tile=siteTexture(index,route,objects)
  m.userData.site=tile
  m.onBeforeCompile=shader=>{
    shader.uniforms.siteMap={value:tile}
    ibl.call(m,shader)
  }
  return m
}
