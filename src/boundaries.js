'use strict'
// Decorative stock fences, drystone boundaries and clipped thorn. Their
// openings use the same plan as the gravel tracks and grass density masks.
function lineKind(s,side,route){
  const n=Terrain.noise((s+side*27)*.013,9.31*side+route.sky*17)
  if(route.sky===2)return n>.17?'wall':'rails'
  if(side<0)return n<.19?'rails':'thorn'
  return n>.65?'thorn':'rails'
}
function edgePoint(s,side,dx=0){return bend(s)+side*(boundary(s,side)+dx)}
function paling(b,s,t,side,rand,last){
  const x=edgePoint(s,side),z=edgePoint(t,side)
  const angle=-Math.atan2(z-x,t-s)
  const width=Math.hypot(t-s,z-x)
  const lift=.96+.055*Terrain.noise(s*.1,side)
  const colour=rand()<.48?0xe0dbcf:0xf8e4cc
  b.use('timber')
  b.box(x,lift/2-.112,-s,.128,lift+.16,.134,colour,(rand()-.5)*.045,0,angle)
  if(last)b.box(z,lift/2-.112,-t,.128,lift+.16,.134,colour,0,0,angle)
  for(let j=0;j<3;j++){
    b.box((x+z)/2-side*.084,lift-.23-j*.284,-(s+t)/2,.053,.113,width+.05,colour,0,0,angle)
  }
}
function wall(b,s,t,side,rand){
  const x=edgePoint(s,side),z=edgePoint(t,side)
  const angle=-Math.atan2(z-x,t-s),length=Math.hypot(z-x,t-s)
  const top=.81+Terrain.noise(s/8,side)*.137
  b.use('stone')
  b.box((x+z)/2,top*.5-.12,-(s+t)*.5,.51,top+.18,length+.135,0xb7b8b5,0,0,angle)
  for(let j=0;j<6;j++){
    const f=(j+.5)/6
    b.box(x+(z-x)*f,top-.026,-(s+(t-s)*f),.52+rand()*.06,.114+rand()*.14,length/6+.014,
          rand()<.7?0xbebfae:0xd1c8b8,rand()*.11-.055,rand()*.24-.12,angle)
  }
}
function fiveBar(b,s,side,hinge){
  // Paired gate posts and an open, diagonal-braced wooden gate folded
  // towards the house. Keep the entrance and the carriageway clear.
  const ink=0xcbbdaa
  for(const k of [-1,1]){
    const z=s+k*2.25,x=edgePoint(z,side)
    b.use('timber').box(x,.51,-z,.215,1.35,.215,ink)
    b.box(x,1.18,-z,.23,.065,.23,0xd8ccbc)
    if(k!==hinge)continue
    for(let j=0;j<5;j++)b.box(x+side*1.86,.14+j*.204,-z-.096,3.61,.091,.047,ink)
    for(const a of [.15,1.88,3.63])b.box(x+side*a,.564,-z-.141,.12,1.09,.052,ink)
    b.box(x+side*1.88,.57,-z-.15,3.67,.11,.038,ink,-side*.233)
    b.use('metal')
    for(const h of [.15,.943])b.box(x+side*.22,h,-z-.185,.54,.062,.032,steel)
  }
}
function bush(sprigs,rand,x,y,z,h,spread,colour,stems){
  const [r,g,b]=colour
  for(let i=0;i<stems;i++){
    const a=i*2.4+rand()*.47,lift=rand(),amount=h*(.56+.51*lift)
    const dx=Math.sin(a),dz=Math.cos(a)
    const w=spread*(.71+rand()*.66),push=spread*(.71-.45*lift)
    const light=.57+.49*rand()
    sprigs.grow(8+i%4,x+dx*w*.053,y,z+dz*w*.053,dz*w,0,-dx*w,dx*push,amount,dz*push,
                dx*.83,.1+lift*.4,dz*.83,light*r,light*g,light*b,.24,.69)
  }
}
function boundaries(b,index,route,objects,height){
  const patch=new Sprigs(),start=index*84
  const rand=seed(13959+index*731)
  const tone=route.sky===1?[1.24,.57,.44]:route.sky===2?[.58,.62,.63]:[.73,.77,.8]
  for(const side of [-1,1]){
    // A metre-and-a-half pitch keeps the mesh continuous at tile edges.
    for(let j=0;j<56;j++){
      const s=start+j*1.5,t=s+1.5,mid=s+.75
      if(!fieldEdge(mid,side,route))continue
      const kind=lineKind(mid,side,route)
      const end=!fieldEdge(t+.75,side,route)||lineKind(t+.75,side,route)!==kind
      const heads=Terrain.noise(s*.088,3.7*side)
      const shade=.71+.44*Terrain.noise(s*.171,side*4.3)
      if(kind==='rails')paling(b,s,t,side,rand,end)
      if(kind==='wall')wall(b,s,t,side,rand)
      const thorn=kind==='thorn'
      if(!thorn&&heads<.61)continue
      for(let n=0;n<(thorn?3:2);n++){
        const f=s+n*(thorn?.5:.75)+.24
        const x=edgePoint(f,side,thorn?.37*rand()-.19:1.09+rand()*.71)
        const h=thorn?.91+1.46*heads+.34*rand():.41+1.43*rand()
        bush(patch,rand,x,-.128,-f,h,thorn?1.28:h*.98,tone.map(c=>c*shade),thorn?7:5)
      }
    }
    for(let lot=index*2-1;lot<=index*2+2;lot++){
      const s=farmEntrance(lot,side,route)
      if(s>=start&&s<start+84&&!layby(s,side,route))fiveBar(b,s,side,Math.sign(s-42*lot-5)||side)
    }
  }
  for(const o of objects){
    const {cx:x,cs:s}=o
    if(o.type==='house'){
      const side=Math.sign(x-bend(s))
      // Cottage gardens, with breaks for the steps and the gravel path.
      const north=rand()>.5?1:-1
      for(const k of [-1,1]){
        for(let j=0;j<5;j++){
          const t=s+k*(1.72+.55*j),u=x-side*(5.28+.53*rand())
          bush(patch,rand,u,height(u,t)-.09,-t,.69+rand()*.88,1.27,[.85,.76,.62],6)
        }
      }
      for(let j=0;j<17;j++){
        const u=x+(j-9)*.95,t=s+north*(6.3+rand()*.74)
        bush(patch,rand,u,height(u,t)-.1,-t,1.06+rand()*1.14,1.63,tone,6)
      }
    }else if(o.type==='tree'||o.type==='log'||o.type==='rock'){
      // Undergrowth shelters at the edge of tree stands and outcrops.
      const strength=Terrain.noise(x/21,s/31)
      if(strength<.35)continue
      for(let j=0;j<Math.floor(4.4*strength);j++){
        const u=x+(rand()-.5)*3.77,t=s+(rand()-.5)*3.5
        if(Math.abs(u-bend(t))<10.1||approachTo(t,Math.sign(u-bend(t)),route)<2.26)continue
        bush(patch,rand,u,height(u,t)-.16,-t,.7+rand()*1.91,1.29+rand(),tone,6)
      }
    }
  }
  patch.build(b.root,'bough','scrub')
}
