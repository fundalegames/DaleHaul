'use strict'
// Three roof lines on the same wheelbase and 4.24 m collision shell.
// The coarse and full versions share their beltline, screen rake and lights.
let carRim
function roadWheel(){
  if(carRim)return carRim.clone()
  const wheel=new Batch('plastic')
  wheel.turning([[-.111,.183],[-.105,.292],[-.081,.319],[.079,.319],
    [.104,.303],[.113,.253],[.11,.187]],0x202124,20)
  wheel.turning([[.111,.212],[.119,.208],[.119,.19],[.089,.178]],0xcacac3,20)
  wheel.disc(.081,0,0,.19,.044,0x282d31,0,16)
  wheel.disc(.118,0,0,.053,.025,0x95958e,0,10)
  for(let i=0;i<7;i++){
    const a=i*2*Math.PI/7
    const p=(r,d)=>[.125-r*.05,r*Math.cos(a+d),r*Math.sin(a+d)]
    wheel.quad(p(.04,-.37),p(.2,-.16),p(.2,.07),p(.04,.37),0xc5c7c7)
  }
  carRim=wheel.build()
  carRim.children.forEach(o=>{o.castShadow=false})
  return carRim
}

function trafficCar(i){
  const b=new Batch('paint'),box=b.box.bind(b)
  const body=[0xb53524,0x235074,0xd2d3cd,0xb89968,0x2b333a,0x798994,0x4e6156][i%7]
  const type=i%3
  const top=[1.475,1.59,1.451][type],bonnet=type===1?.979:.893
  const brow=type===1?-.589:-.434,rear=[1.209,1.563,.848][type],end=[1.896,1.948,1.686][type]
  const black=0x1c2123,trim=0x515659,nickel=0xbdbdb9
  const rows=[[-2.105,.682,.236,.635,.097],[-1.958,.858,.209,bonnet-.189,.124],
    [-1.615,.89,.229,bonnet-.075,.108],[-1.133,.905,.224,bonnet-.013,.093],
    [-.331,.909,.222,bonnet+.031,.102],[.821,.908,.229,1.004,.106],
    [1.406,.909,.237,1.022,.134],[1.884,.881,.261,1.008,.141],
    [2.08,.737,.291,.923,.083]]
  const cabin=[[-1.181,.823,bonnet-.162,bonnet,.047],[brow,.731,bonnet-.013,top-.067,.086],
    [.225,.722,.929,top-.017,.072],[rear,.736,.958,top-.068,.098],[end,.835,.943,1.026,.038]]
  // Smooth the transitions where the bonnet and shoulders roll down, while
  // keeping the shut lines and the door character line crisp.
  const bands=rows.map(([z,w,y,h,r])=>[
    [-w+.068,y,z],[w-.068,y,z],[w,y+.093,z],[w,h-r,z],
    [w-.026,h-r*.37,z],[w-r,h,z],[0,h+.027,z],[-w+r,h,z],
    [-w+.026,h-r*.37,z],[-w,h-r,z],[-w,y+.093,z]])
  const normals=bands.map((ring,j)=>ring.map((pt,k)=>{
    const a=bands[Math.max(0,j-1)][k],d=bands[Math.min(j+1,bands.length-1)][k]
    const prev=ring[(k+ring.length-1)%ring.length],next=ring[(k+1)%ring.length]
    const tangent=new T.Vector3().fromArray(next).sub(new T.Vector3().fromArray(prev))
    return tangent.cross(new T.Vector3().fromArray(d).sub(new T.Vector3().fromArray(a))).normalize().toArray()
  }))
  for(let j=1;j<bands.length;j++){
    const p=bands[j-1],q=bands[j],n=normals[j-1],m=normals[j]
    for(let k=0;k<p.length;k++){
      const l=(k+1)%p.length
      b.patch(p[k],p[l],q[l],q[k],body,n[k],n[l],m[l],m[k])
    }
  }
  for(const ring of [bands[0],bands.at(-1)])for(let k=1;k<ring.length-1;k++)
    b.tri(ring[0],ring[k],ring[k+1],body)
  b.use('glass').loft(cabin,0x1b303a)
  b.use('paint').loft([[brow-.025,.639,top-.089,top-.039,.02],
    [.164,.676,top-.036,top,.017],[rear+.041,.62,top-.092,top-.037,.02]],body)
  const hubs=[]
  for(const k of [-1,1]){
    const bottom=(x)=>x<0?bonnet+.013:.977
    b.use('plastic').bar([k*.822,bonnet,-1.117],[k*.831,1.015,end-.058],.018,black,4)
    b.bar([k*.81,bonnet+.009,-1.086],[k*.813,1.035,end-.019],.009,nickel,4)
    b.bar([k*.806,bottom(.16),.163],[k*.691,top-.041,.191],.052,black,4)
    b.use('paint')
    b.bar([k*.766,bonnet,-1.147],[k*.63,top-.04,brow],.047,body,5)
    b.bar([k*.642,top-.073,rear],[k*.739,1.017,end],type===2?.089:.078,body,5,.126)
    if(type===1)b.bar([k*.51,top+.042,-.287],[k*.51,top+.032,1.39],.031,black,5)
    b.bar([k*.803,bonnet+.073,-.751],[k*.96,bonnet+.096,-.78],.028,black,5)
    b.bevel(k*.988,bonnet+.13,-.771,.192,.101,.173,.041,body)
    for(const a of [-.784,.275,1.156]){
      const y=a<0?bonnet-.085:.876
      b.use('plastic').box(k*.91,(y+.315)*.5,a,.01,y-.315,.008,trim,0,.103)
      if(a>0)box(k*.92,y-.06,a-.151,.024,.029,.159,nickel)
    }
    box(k*.884,.231,.022,.088,.107,1.989,black)
    for(const z of [-1.342,1.342]){
      const arch=(a,r,d)=>[k*d,.319+r*Math.cos(a),z+r*Math.sin(a)]
      for(let j=-6;j<6;j++){
        const a=j*Math.PI/12,c=(j+1)*Math.PI/12
        b.quad(arch(a,.304,.918),arch(c,.304,.918),arch(c,.368,.935),arch(a,.368,.935),black)
        b.quad(arch(a,.369,.936),arch(c,.369,.936),arch(c,.383,.891),arch(a,.383,.891),body)
      }
      const hub=roadWheel()
      hub.scale.x=k
      hub.position.set(.824*k,.317,z)
      hubs.push(hub);b.root.add(hub)
    }
    b.use('plastic')
    b.bar([k*.392,.61,-2.107],[k*.763,bonnet-.198,-1.99],.073,black,6)
    b.use('lamp')
    b.bar([k*.436,.622,-2.149],[k*.762,bonnet-.184,-2.039],.036,0xf3eed9,6,.041)
    b.use('paint')
    b.bar([k*.442,.803,2.103],[k*.803,.848,2.047],.081,0x993120,6)
    b.bar([k*.609,.794,2.113],[k*.782,.835,2.055],.032,0xcd2917,6)
  }
  b.use('plastic')
  b.bevel(0,.393,-2.092,1.275,.214,.082,.084,black)
  b.bevel(0,.597,-2.088,.765,.16,.088,.048,black)
  box(0,.643,-2.14,.722,.016,.018,nickel)
  b.disc(0,.617,-2.15,.049,.021,nickel,2,10)
  for(const y of [.347,.396,.44])box(0,y,-2.143,1.076,.014,.017,trim)
  b.bevel(0,.316,2.056,1.471,.139,.111,.053,black)
  b.bar([0,top+.049,.764],[0,top-.012,.651],.021,black,4)
  box(0,.909,2.073,.934,.014,.029,nickel)
  const plate=7+type*335
  for(const k of [-1,1]){
    const x=k*.244,y=k>0?.721:.475,z=k>0?2.112:-2.171,v=k>0?974:921
    b.decal([-x,y+.058,z],[-x,y-.058,z],[x,y-.058,z],[x,y+.058,z],[plate,v,plate+317,v+46],0xffffff,'fixtures')
  }
  const car=new T.Group(),close=b.build()
  const far=new Batch('paint')
  far.loft([rows[0],rows[2],rows[5],rows.at(-2),rows.at(-1)],body)
  far.use('glass').loft(cabin,0x1e3138)
  far.use('plastic').box(0,.399,-2.097,.944,.191,.07,black)
  for(const k of [-1,1]){
    far.use('lamp').box(k*.571,.639,-2.093,.319,.089,.062,cream)
    far.use('paint').box(k*.589,.802,2.09,.332,.107,.067,0xb33625)
    far.use('plastic').disc(0,.32,k*1.339,.319,1.874,black,0,10)
  }
  const distant=far.build(),brakes=new Batch('red')
  for(const k of [-1,1])brakes.box(k*.585,.817,2.155,.269,.067,.046,0xff2721)
  const lit=brakes.build()
  car.add(close,distant,lit,shadow(2.01,4.32,-.001,0))
  car.userData={close,distant,brakes:lit,hubs}
  signals({root:car},.739,.713,-2.111,2.159)
  return car
}
