'use strict'
// Positions stay on the collision ribbons. UVs here are (crossfall, chainage)
// in metres. The paint and wheel paths follow a bend without shearing sideways.
function carriageway(parent,from,to,route,kind='main'){
  const pos=[],uv=[],tint=[],indices=[]
  const junction=kind==='cross',bay=kind==='bay'
  const samples=junction?[-3.96,-3.6,3.6,3.96]:bay?[-8.8,-8.55,-4.37]:
    [-5.47,-4.75,-4.46,-4.25,4.25,4.46,4.75,5.47]
  const levels=junction?[-.099,-.017,-.017,-.099]:bay?[-.071,-.029,-.029]:
    [-.101,-.07,-.042,-.009,-.009,-.042,-.07,-.101]
  const step=junction?5:1.5, count=Math.ceil((to-from)/step),stride=samples.length
  for(let j=0;j<=count;j++){
    const s=from+(to-from)*j/count
    const edge=route.markers.some(t=>Math.abs(t-s)<38)
    for(let i=0;i<stride;i++){
      const d=samples[i],y=levels[i]
      if(junction)pos.push(s,y,-Physics.crossAt(parent.userData.centre)-d)
      else pos.push(...point(s,d,y))
      uv.push(d,s)
      tint.push(junction?0:bay?.5:1,edge?0:1,1)
      const k=j*stride+i
      if(j<count&&i<stride-1){
        if(junction)indices.push(k,k+stride,k+1,k+stride,k+1+stride,k+1)
        else indices.push(k,k+1,k+stride,k+stride,k+1,k+1+stride)
      }
    }
  }
  const geo=new T.BufferGeometry()
  geo.addAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.addAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.addAttribute('color',new T.Float32BufferAttribute(tint,3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  const mesh=new T.Mesh(geo,finish('asphalt'))
  mesh.name='carriageway'
  mesh.receiveShadow=true
  parent.add(mesh)
}

const pavingMaterial=`
  vec2 road=vUv;
  float s=road.y;
  float lateral=abs(road.x);
  float mainRoad=step(.8,vColor.r);
  float sideRoad=1.-step(.2,vColor.r);
  float inBay=1.-mainRoad-sideRoad;
  // The central pavement stretches continuously across side road openings.
  float opening=1.-smoothstep(3.3,4.2,abs(mod(s-145.+210.,420.)-210.));
  float kerb=mix(vColor.g,1.,step(0.,road.x));
  float verge=mainRoad*(1.-opening)*kerb;
  vec3 broad=texture2D(roughnessMap,road/30.).rgb-.5;
  vec3 repair=texture2D(roughnessMap,road*vec2(.068,.026)+vec2(.32,.1)).rgb-.5;
  // Fractures and wear are selected in patches, independent of the fine stone repeat.
  surfaceUV=road/4.04;
  vec3 grains=texture2D(map,surfaceUV).rgb-.5;
  float chip=texture2D(map,road*.631+vec2(.045,.065)).r-.5;
  float fissure=texture2D(map,road*.121+repair.gb*.039).g-.5;
  float stain=smoothstep(-.14,.24,broad.z+.33*repair.x);
  float crack=min(0.,fissure+.096)*stain;
  float grit=grains.x+chip*.37;
  float edgeNoise=.37*broad.g+.16*repair.b+.12*grit;
  float shoulder=smoothstep(4.32,4.58,lateral+edgeNoise)*verge;
  shoulder+=sideRoad*smoothstep(3.48,3.71,lateral+edgeNoise);
  float wearLine=abs(lateral-2.16+.095*repair.g+.035*broad.z)-.91;
  float track=exp(-wearLine*wearLine*11.)*mainRoad;
  float trackRim=exp(-wearLine*wearLine*3.1)*mainRoad;
  float centre=abs(road.x+.045*repair.b+.015*grit);
  float joint=(1.-smoothstep(.008,.057,centre))*(.7+repair.r)*mainRoad;
  float roughEdge=verge*smoothstep(3.68,4.5,lateral+edgeNoise);
  float dirt=clamp(.62+1.25*broad.y+.46*repair.y,0.,1.);
  float path=1.-(.154+.14*repair.z)*track-.081*trackRim;
  float tar=clamp(1.+grit*.73+crack*1.35+broad.r*.49+broad.g*.25+repair.g*.18,.36,1.67);
  float old=step(.31,repair.b+grains.x*.032)*smoothstep(.09,.24,repair.y);
  vec3 asphalt=vec3(.106,.106,.105)*tar*path*(1.-.36*joint-.26*old+.12*inBay);
  asphalt*=mix(vec3(1.),vec3(1.35,1.18,.98),roughEdge*dirt);
  vec3 stone=vec3(.21,.173,.124)*(.99+grains.b*1.55+broad.g*.83+chip*.47);
  vec3 aggregate=mix(asphalt,stone,shoulder);
  // A crumbling outer lip in place of a sharp double line at the grass.
  float lip=verge*smoothstep(4.72,5.39,lateral+1.85*edgeNoise+.3*grains.b);
  aggregate=mix(aggregate,vec3(.078,.086,.027)*(.98+1.6*grains.g+.69*repair.y),lip);
  // Derivative widths keep the narrow road paint legible at the vanishing point.
  #ifdef USE_NORMALMAP
    float dx=clamp(fwidth(road.x)*.59,.001,.32);
    float dy=clamp(fwidth(road.y)*.59,.002,1.4);
  #else
    float dx=clamp(.00085*length(vViewPosition),.002,.24);
    float dy=min(1.,dx*5.);
  #endif
  float bias=grit*.039+broad.g*.014+crack*.21;
  float dash=1.-smoothstep(1.445-dy,1.445+dy,abs(mod(s+1.55,6.)-3.)-bias);
  float dashWidth=.068+bias;
  float stripe=(1.-smoothstep(dashWidth-dx,dashWidth+dx,lateral))*dash;
  float lineWidth=.062+bias;
  float rim=(1.-smoothstep(lineWidth-dx,lineWidth+dx,abs(lateral-4.19)))*kerb;
  float gap=smoothstep(4.,5.,abs(mod(s-145.+210.,420.)-210.));
  float paint=clamp(stripe+rim,0.,1.)*mainRoad*gap;
  float fade=clamp(.88+.57*grit+.18*repair.b+crack*2.-.19*old,.12,.99);
  aggregate=mix(aggregate,vec3(.67,.656,.596),paint*fade);
  // Fine pores remain dark and rough. A continuous film forms further down,
  // with specular pools where tyre grooves and road depressions coincide.
  float hollow=broad.y*.74+repair.g*.61+repair.x*.35+trackRim*.082-.15*grains.g;
  float water=wetness*(1.-shoulder);
  float pond=smoothstep(.11,.23,hollow)*water;
  float sheen=smoothstep(-.29,.18,hollow)*water;
  diffuseColor.rgb*=aggregate*(1.-.27*water-.28*sheen);
  #ifdef USE_NORMALMAP
    vec3 slope=texture2D(normalMap,surfaceUV).rgb;
    float stoneRough=slope.b;
  #else
    float stoneRough=.76;
  #endif
  float roughnessFactor=clamp(stoneRough+.21*shoulder-.165*track-.11*paint-.18*water-.35*sheen-.13*pond,.085,.97);
  float metalnessFactor=0.;
`
const pavingReflection=`
  if(wetness>0. && capture<.5 && level>.5 && dist<84.){
    vec3 point=cameraPosition+rayDir*dist;
    vec4 projected=poolMatrix*vec4(point,1.);
    vec2 coord=projected.xy/max(.0001,projected.w)*.5+.5;
    float visible=(1.-smoothstep(46.,84.,dist))*
      (1.-smoothstep(.436,.499,max(abs(coord.x-.5),abs(coord.y-.5))));
    vec3 reflected=texture2D(poolMap,coord+vec2(grit,grains.b)*(.012-.01*pond)).rgb;
    float film=clamp(.17*water+.43*sheen+.48*pond,0.,1.);
    outgoingLight=mix(outgoingLight,unpackRadiance(reflected),visible*film*(.073+.86*fresnel));
  }
`
function pavingShader(src){
  return src.replace('#include <map_fragment>',pavingMaterial)
    .replace('#include <color_fragment>','')
    .replace('#include <roughnessmap_fragment>','')
    .replace('#include <metalnessmap_fragment>','')
    .replace('#include <normal_fragment_maps>',`
#ifdef USE_NORMALMAP
    vec3 detail=perturbNormal2Arb(-vViewPosition,normal);
    normal=normalize(mix(normal,detail,(.55+.63*shoulder-.18*track)*(1.-.84*pond)));
#endif`)
}
