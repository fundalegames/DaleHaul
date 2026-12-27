'use strict'
function indicators(m,b,time){
  const blink=Math.floor(time*2.5)%2===0
  m.userData.signals.forEach((o,i)=>{o.visible=blink&&(b.signal===2||b.signal===2*i-1)})
}
function positionVehicle(m,j,g){
  m.position.set(g.cx+4.6*Math.sin(g.heading),g.bounce+4.6*g.pitch,-g.cs-4.6*Math.cos(g.heading))
  m.rotation.set(g.pitch,-g.heading,g.roll,'YXZ')
  m.userData.brakes.visible=g.braking
  m.userData.lamps.visible=settings.lights
  indicators(m,g,g.time)
  for(const hub of m.userData.hubs){
    const {x,z}=hub.position
    const angle=z<2?Math.atan(6.14*Math.tan(g.steer)/(6.14-x*Math.tan(g.steer))):0
    hub.rotation.set(-g.rotation,-angle,0,'YXZ')
    // Counter the sprung body at each contact, keeping tyres on the ground.
    const sin=Math.sin(g.heading),cos=Math.cos(g.heading)
    const wx=g.cx+x*cos+(4.6-z)*sin,ws=g.cs-x*sin+(4.6-z)*cos
    const ground=Physics.ground(wx,ws,g.route)
    hub.position.y=.554+ground-g.bounce-g.roll*x+g.pitch*(z-4.6)
  }
}
function trafficModels(){return Array.from({length:16},(_,i)=>trafficCar(i))}
function moveTraffic(cars,g,menu){
  cars.forEach((m,j)=>{
    const c=g.traffic[j]
    m.visible=!menu&&Math.abs(c.cs-g.cs)<presets[settings.quality].range+8
    m.position.set(c.cx,0,-c.cs)
    m.rotation.y=-c.heading
    const detailed=Math.abs(c.cs-g.cs)<[27,46,65][settings.quality]
    m.userData.close.visible=detailed
    m.userData.distant.visible=!detailed
    if(detailed)for(const hub of m.userData.hubs)
      hub.rotation.set(-c.rotation,hub.position.z<0?-c.steer:0,0,'YXZ')
    m.userData.brakes.visible=c.braking
    indicators(m,c,g.time)
  })
}
function infrastructure(b,from,to,index,route){
  const box=b.box.bind(b)
  carriageway(b.root,from,to,route)
  const junction=Physics.crossAt(from+42)
  if(junction>=from&&junction<to){
    const x=bend(junction)
    b.root.userData.centre=junction
    carriageway(b.root,-410,410,route,'cross')
    b.use('mark')
    for(const side of [-1,1]){
      for(let d=7;d<200;d+=6)box(x+side*d,.002,-junction,2.95,.01,.118,cream)
      for(let i=0;i<5;i++)box(x+side*5.25,.003,-junction+side*(.37+i*.699),.29,.011,.446,cream)
      box(x+side*7,1.164,-junction-side*4.75,.127,2.61,.127,steel)
      b.label('GIVE WAY',x+side*7,2.265,-junction-side*4.75,1.51,.55,'white','#a51e1c',side*Math.PI/2)
    }
  }
  const posts=new Batch('plastic'),sites=[]
  posts.box(0,.36,0,.115,.962,.124,cream)
  posts.box(0,.66,0,.121,.21,.14,dark)
  posts.box(0,.66,.081,.105,.09,.028,0xff7341)
  b.use('mark')
  for(let s=from;s<to;s+=6){
    if(Math.abs(s+3-Physics.crossAt(s+3))<6)continue
    for(const k of [-1,1]){
      if(s!==0&&s%24===0&&(k>0||!route.markers.some(t=>Math.abs(t-s)<40))){
        sites.push([...point(s,k*4.96,0),yaw(s)])
      }
    }
  }
  copies(b.root,posts,sites)
  b.use('metal')
  for(const [s,v] of route.limits){
    if(s<from||s>=to)continue
    box(...point(s+16,-5.33,1),.09,2.35,.1,steel)
    b.disc(...point(s+16,-5.33,2.1),.59,.12,0xd23331,2)
    b.disc(...point(s+15.92,-5.33,2.1),.46,.13,cream,2)
    b.label(String(v),...point(s+15.81,-5.33,2.1),.66,.56,'#16212b','#fff6dd',0)
  }
  route.markers.forEach((s,i)=>{
    if(s<from||s>=to)return
    carriageway(b.root,s-38,s+38,route,'bay')
    b.use('mark')
    ribbon(b,s-17,s+8,-6.48,4.15,-.007,0x418b7d)
    for(const x of [-8.54,-4.42])ribbon(b,s-17,s+8,x,.16,0,0x91ffcd)
    for(const d of [-17,0,8])ribbon(b,s+d,s+d+.3,-6.48,4.24,.001,0xa2ffcd)
    b.use('metal')
    box(...point(s+13,-6.75,4.68),5.68,.18,.14,steel)
    b.label(route.stops[i],...point(s+12.88,-6.78,4.68),5.66,1.08,'white','#12675a',0)
    b.label('UNLOAD',...point(s+12.88,-6.78,3.78),3.15,.63,'#193348','#ffca50',0)
    box(...point(s-60,-6.42,1.24),.13,2.78,.13,dark)
    b.label('BAY  60 m',...point(s-60,-6.42,2.51),3.25,.9,'white','#226752',0)
    b.use('concrete')
    for(let t=s-37;t<s+37;t+=2)box(...point(t+1,-8.91,.025),.16,.25,2.12,0xafaea6,0,0,yaw(t+1))
  })
}
