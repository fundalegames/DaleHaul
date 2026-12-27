'use strict'
// Horizontal rigid bodies. X points east, S north (-Z in Three.js), positive
// heading turns right. All impulses are applied about the centre of mass.
const Physics=(()=>{
  const terrain=typeof module!=='undefined'?require('./terrain.js'):Terrain
  const cap=(x,a,b)=>Math.min(b,Math.max(a,x))
  const approach=(x,target,k)=>x+cap(target-x,-k,k)
  const road=(s,i)=>[1,-1,1.1][i]*(15*(1-Math.cos(s/(81+i*6)))+6*(1-Math.cos(s/(49-i*3))))
  const direction=(s,i)=>Math.atan(road(s+.5,i)-road(s-.5,i))
  const crossAt=s=>Math.round((s-145)/420)*420+145
  function terrainRow(s,sky){
    const centre=road(s,sky),cross=Math.abs(s-crossAt(s))
    return x=>terrain.elevation(x,s,centre,cross,sky)
  }
  function height(x,s,sky=0){
    return terrain.sample(x,s,z=>terrainRow(z,sky))
  }
  function ground(x,s,r){
    const grip=surface(x,s,r)
    if(grip<.6)return height(x,s,r.sky)
    if(grip<.9)return -.069
    if(Math.abs(x-road(s,r.sky))>4.5&&! (Math.abs(s-crossAt(s))<3.6))return -.029
    return -.009
  }
  function surface(x,s,r){
    const lateral=x-road(s,r.sky)
    if(Math.abs(lateral)<4.47 || Math.abs(s-crossAt(s))<3.6 ||
      (lateral<0&&lateral>-8.85&&r.markers.some(t=>Math.abs(t-s)<38)))return 1
    return Math.abs(lateral)<5?.72:.42
  }
  const spec={lorry:[26000,1.29,4.73],car:[1480,.919,2.12]}
  function body(id,type,cx,cs,heading){
    const [mass,w,l]=spec[type]
    return {id,type,cx,cs,heading,w,l,im:1/mass,ii:3/(mass*(w*w+l*l)),vx:0,vs:0,
      v:0,omega:0,steer:0,rotation:0,damage:0,stunned:0,disabled:false,braking:false,signal:0}
  }
  function position(b,x,s,a){
    b.heading=a
    b.cx=x-4.6*Math.sin(a);b.cs=s-4.6*Math.cos(a)
    b.vx=b.vs=b.v=b.omega=b.steer=0
  }
  function project(g){
    g.s=g.cs+4.6*Math.cos(g.heading)
    g.x=g.cx+4.6*Math.sin(g.heading)-road(g.s,g.route.sky)
  }
  function seed(n){return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296}}
  // Identical obstacle list for rendering and contacts, including side-road openings.
  function scenery(index,r){
    const list=[],from=index*84,rand=seed(index*1579+r.sky*113+350)
    function add(type,x,s,w,l,a=0,h=1){
      list.push({type,id:index+':'+list.length,cx:x,cs:s,w,l,h,heading:a,im:0,ii:0,vx:0,vs:0,omega:0})
    }
    for(const side of [-1,1]){
      for(let k=0;k<8;k++){
        const s=from+5+k*10.5
        if(Math.abs(s-crossAt(s))<11)continue
        const x=road(s,r.sky)
        if(k%4===0)add('house',x+side*(24+rand()*14),s,4.4,3.55,0,4.9+rand()*1.3)
        else add('tree',x+side*(17+rand()*18),s,.26,.26,0,7+rand()*7)
        if(k%2&&Math.abs(s)>18)add('tree',x+side*(11.7+rand()*2),s,.22,.22,0,5+rand()*5)
      }
      for(let s=from+3;s<from+84;s+=6){
        if(Math.abs(s-crossAt(s))<17||Math.abs(s)<25||Math.floor(s/42)%3!==1)continue
        if(side<0&&r.markers.some(t=>Math.abs(s-t)<46))continue
        add('barrier',road(s,r.sky)+side*5.6,s,.13,Math.hypot(6,road(s+3,r.sky)-road(s-3,r.sky))/2,direction(s,r.sky))
      }
    }
    for(const [s] of r.limits)if(s>=from&&s<from+84)add('sign',road(s+16,r.sky)-5.33,s+16,.051,.051)
    const j=crossAt(from+42)
    if(j>=from&&j<from+84)for(const side of [-1,1])add('sign',road(j,r.sky)+side*7,j+side*4.75,.065,.065)
    for(const m of r.markers)if(m>=from&&m<from+84){
      add('sign',road(m-60,r.sky)-6.42,m-60,.065,.065)
      for(const d of [-22,-12,-2,8])add('crate',road(m+d,r.sky)-9.6,m+d,.6,.6)
      for(const x of [-9.46])add('post',road(m+13,r.sky)+x,m+13,.09,.09)
    }
    for(const {x,s,log,angle,scale} of terrain.outcrops(index,s=>road(s,r.sky),crossAt)){
      add(log?'log':'rock',x,s,(log?1.93:.63)*scale,(log?.34:.88)*scale,-angle)
    }
    return list
  }
  function activeObstacles(g){
    const centre=Math.floor(g.cs/84)
    if(g.area===centre)return
    g.area=centre
    g.obstacles=[]
    for(let i=centre-4;i<=centre+4;i++)g.obstacles.push(...scenery(i,g.route))
  }
  const ratios=[12.7,9.4,6.9,5.05,3.72,2.74,2.03,1.51,1.13,.86]
  function powertrain(g,keys,h,grip){
    const speed=Math.abs(g.v),shaft=speed*3.42*60/(.55*2*Math.PI)
    const input=Number(!!keys.KeyD)-Number(!!keys.KeyA)
    const max=.59/(1+.0105*speed*speed)
    g.steer=approach(g.steer,input*max,h*(input?.65:.94)/(1+speed*.072))
    g.shift=Math.max(0,g.shift-h)
    if(!g.reverse&&!g.shift){
      const rpm=shaft*ratios[g.gear-1]
      if(rpm>1850&&g.gear<ratios.length){g.gear++;g.shift=.22}
      else if(rpm<930&&g.gear>1){g.gear--;g.shift=.15}
    }
    const ratio=(g.reverse?11.8:ratios[g.gear-1])
    g.braking=!!(keys.Space||keys.KeyS||g.doors)
    g.throttle=keys.KeyW&&!g.braking&&!g.shift?1:0
    g.rpm=Math.max(g.throttle?1020:620,shaft*ratio)
    const torque=1940*cap(1-Math.max(0,g.rpm-1450)/1120,.12,1)
    const drive=g.throttle*torque*3.42*ratio*.91/.55*g.im*(g.reverse?-1:1)
    const brake=keys.Space?7.1:g.braking?5.35:0
    const drag=.078+.00017*speed*speed+(1-grip)*1.36+(g.throttle?0:.12)
    const push=(g.reverse?speed<4.8:speed<27.9)?drive:0
    return approach(g.v+cap(push,-2.1*grip,2.1*grip)*h,0,(drag+Math.min(brake,grip*7.4))*h)
  }
  // Bicycle wheel constraint with a friction-limited slip and yaw response.
  // No reference to road direction here. External impulse velocity decays via tyre grip.
  function move(b,h,v,grip){
    const truck=b.type==='lorry',base=truck?6.14:2.66
    const sin=Math.sin(b.heading),cos=Math.cos(b.heading)
    const side=b.vx*cos-b.vs*sin
    const target=v*Math.tan(b.steer)/base
    const lateral=(truck?5.9:8)*grip
    const yawLimit=lateral/Math.max(Math.abs(v),1)
    const rate=cap(target,-yawLimit,yawLimit)
    b.omega=approach(b.omega,rate,h*(truck?1.55:3.5)*grip)
    const slip=approach(side,b.omega*(truck?2.93:1.33),lateral*h)
    b.heading+=b.omega*h
    b.vx=v*Math.sin(b.heading)+slip*Math.cos(b.heading)
    b.vs=v*Math.cos(b.heading)-slip*Math.sin(b.heading)
    b.cx+=b.vx*h;b.cs+=b.vs*h
    b.rotation+=v*h/(truck?.55:.319)
    b.v=v
  }
  function autopilot(b,g,h){
    b.stunned=Math.max(0,b.stunned-h)
    const dir=b.dir
    const speed=Math.max(0,b.v)
    const look=7+.72*speed
    const ahead=b.cs+dir*look
    const off=road(ahead,g.route.sky)-2.15*dir-b.cx
    const desired=Math.atan2(off,dir*look)
    const err=Math.atan2(Math.sin(desired-b.heading),Math.cos(desired-b.heading))
    let target=b.cruise
    for(const o of g.bodies){
      if(o===b)continue
      const gap=(o.cs-b.cs)*dir-b.l-o.l
      if(gap< -2||gap>65)continue
      const dx=o.cx-road(o.cs,g.route.sky)+2.15*dir
      if(Math.abs(dx)>o.w+1.14)continue
      const allow=Math.max(0,gap-4-speed*.8)
      target=Math.min(target,Math.max(0,Math.min(Math.sqrt(7*allow),allow*.65+Math.max(0,o.vs*dir))))
    }
    const halt=b.stunned>0||b.disabled||Math.abs(err)>1.5
    if(halt)target=0
    b.steer=approach(b.steer,halt?0:cap(Math.atan2(5.32*Math.sin(err),look),-.49,.49),1.65*h)
    b.braking=b.v>target+.35||halt
    b.signal=b.damage>0?2:0
    move(b,h,approach(b.v,target,(b.braking?5.5:halt?3:2)*h),surface(b.cx,b.cs,g.route))
  }
  function axes(b){
    const s=Math.sin(b.heading),c=Math.cos(b.heading)
    return [[c,-s,b.w],[s,c,b.l]]
  }
  const radius=(ax,x,y)=>Math.abs(ax[0][0]*x+ax[0][1]*y)*ax[0][2]+Math.abs(ax[1][0]*x+ax[1][1]*y)*ax[1][2]
  // Separating axes of the two oriented boxes. Intersect the supporting
  // features along the contact tangent for a stable face/edge contact.
  function contact(a,b){
    const dx=b.cx-a.cx,ds=b.cs-a.cs
    if(Math.abs(dx)>a.l+b.l+1||Math.abs(ds)>a.l+b.l+1)return
    const A=axes(a),B=axes(b)
    let depth=Infinity,nx,ny
    for(const [x,y] of [...A,...B]){
      const d=x*dx+y*ds
      const overlap=radius(A,x,y)+radius(B,x,y)-Math.abs(d)
      if(overlap<=0)return
      if(overlap<depth){depth=overlap;nx=d<0?-x:x;ny=d<0?-y:y}
    }
    const range=(ax,sign,start)=>{
      let mid=start,extent=0
      for(const [u,v,r] of ax){
        const dot=u*nx+v*ny,t=(v*nx-u*ny)*r
        if(Math.abs(dot)<.035)extent+=Math.abs(t)
        else mid+=Math.sign(dot)*sign*t
      }
      return [mid-extent,mid+extent]
    }
    const ra=range(A,1,0),rb=range(B,-1,ds*nx-dx*ny)
    const t=(Math.max(ra[0],rb[0])+Math.min(ra[1],rb[1]))*.5
    const k=radius(A,nx,ny)-depth*.5
    return {depth,nx,ny,x:a.cx+k*nx-t*ny,s:a.cs+k*ny+t*nx}
  }
  function resolve(g,a,b,c,now){
    const {depth,nx,ny,x,s}=c
    const sum=a.im+b.im
    const shift=Math.max(0,depth-.002)*.78/sum
    const ax=x-a.cx,ay=s-a.cs,bx=x-b.cx,by=s-b.cs
    a.cx-=nx*shift*a.im;a.cs-=ny*shift*a.im
    if(b.im){b.cx+=nx*shift*b.im;b.cs+=ny*shift*b.im}
    function impulse(u,v,max){
      const armA=ay*u-ax*v,armB=by*u-bx*v
      const relative=(b.vx-a.vx)*u+(b.vs-a.vs)*v+b.omega*armB-a.omega*armA
      const j=-relative/(sum+armA*armA*a.ii+armB*armB*b.ii)
      const amount=max===undefined?Math.max(0,j)*(relative< -1?1.065:1):cap(j,-max,max)
      a.vx-=amount*u*a.im;a.vs-=amount*v*a.im
      a.omega=cap(a.omega-amount*armA*a.ii,-3,3)
      if(b.im){
        b.vx+=amount*u*b.im;b.vs+=amount*v*b.im
        b.omega=cap(b.omega+amount*armB*b.ii,-4,4)
      }
      return amount
    }
    const j=impulse(nx,ny)
    if(j)impulse(-ny,nx,.51*j)
    const key=a.id+'/'+b.id
    const impact=j*sum
    if(impact>.45&&(!now.has(key))&&!(g.contacts.get(key)>g.time)){
      for(const o of [a,b])if(o.im){
        o.damage=cap(o.damage+Math.min(1,j*o.im*.112),0,1)
        o.stunned=2.7
        if(o.type==='car'&&o.damage>.32)o.disabled=true
      }
      if(a===g){
        const cost=Math.min(300,Math.round(26+impact*14))
        g.loss+=cost;g.notice='Collision  ·  −'+cost;g.timer=2.3
      }
    }
    now.add(key)
  }
  function simulate(g,h,keys){
    activeObstacles(g)
    const grip=surface(g.cx,g.cs,g.route)
    const old=g.v
    move(g,h,powertrain(g,keys,h,grip),grip)
    for(const b of g.traffic)autopilot(b,g,h)
    const nearby=g.bodies.filter(b=>Math.abs(b.cs-g.cs)<360||b.damage)
    const pairs=[]
    for(let i=0;i<nearby.length;i++){
      const a=nearby[i]
      for(let k=i+1;k<nearby.length;k++)if(Math.abs(a.cs-nearby[k].cs)<12)pairs.push([a,nearby[k]])
      for(const o of g.obstacles)if(Math.abs(o.cs-a.cs)<11&&Math.abs(o.cx-a.cx)<12)pairs.push([a,o])
    }
    const now=new Set()
    for(let n=0;n<4;n++){
      let active=false
      for(const [a,b] of pairs){
        const c=contact(a,b)
        if(c){resolve(g,a,b,c,now);active=true}
      }
      if(!active)break
    }
    for(const k of now)g.contacts.set(k,g.time+.8)
    for(const [k,end] of g.contacts)if(end<g.time)g.contacts.delete(k)
    for(const b of nearby)b.v=b.vx*Math.sin(b.heading)+b.vs*Math.cos(b.heading)
    if(Math.abs(g.v)<.002)g.v=0
    project(g)
    const accel=cap((g.v-old)/h,-8,5)
    g.accel+=(accel-g.accel)*(1-Math.exp(-h*6))
    // Damped sprung body around the six contact patches.
    const sin=Math.sin(g.heading),cos=Math.cos(g.heading)
    const patch=(x,z)=>ground(g.cx+x*cos-z*sin,g.cs-x*sin-z*cos,g.route)
    const front=patch(0,-3.21),rear=patch(0,2.93)
    const rough=(1-grip)*.044*Math.sin(g.rotation*1.61)
    const ride=(front+rear)*.5+.009+rough
    const gradient=(front-rear)/6.14
    const bank=(patch(1.08,0)-patch(-1.08,0))/2.16
    for(const [k,target] of [['bounce',ride],['pitch',gradient+g.accel*.004],['roll',bank+g.omega*g.v*.008]]){
      const vel=k+'Speed'
      g[vel]+=((target-g[k])*93-g[vel]*14)*h
      g[k]+=g[vel]*h
    }
  }
  function step(g,dt,keys){
    // Conservative motion subdivision for swept contacts. Combined linear
    // and angular travel stays below 16 cm, even at closing speed.
    const fastest=Math.max(...g.bodies.map(b=>Math.hypot(b.vx,b.vs)+Math.abs(b.omega)*b.l))
    const n=Math.max(1,Math.ceil(2*fastest*dt/.16))
    for(let i=0;i<n;i++)simulate(g,dt/n,keys)
    // Only undamaged cars outside the longest view may recycle.
    for(const b of g.traffic)if(!b.damage&&(b.cs-g.cs)*b.dir>470){
      const s=g.cs-b.dir*(800+Math.abs(b.id)*137)
      if(g.traffic.some(c=>c!==b&&Math.abs(c.cs-s)<25))continue
      spawn(b,s,g.route)
    }
  }
  function spawn(b,s,r){
    b.cs=s;b.cx=road(s,r.sky)-2.15*b.dir
    b.heading=direction(s,r.sky)+(b.dir<0?Math.PI:0)
    b.omega=b.steer=0;b.v=b.cruise
    b.vx=b.v*Math.sin(b.heading);b.vs=b.v*Math.cos(b.heading)
  }
  function init(route){
    const g=Object.assign(body(0,'lorry',0,0,0),{route,gear:1,shift:0,rpm:620,throttle:0,accel:0,
      pitch:0,roll:0,bounce:0,pitchSpeed:0,rollSpeed:0,bounceSpeed:0,contacts:new Map()})
    position(g,-2.15,0,0);project(g)
    g.traffic=Array.from({length:16},(_,i)=>{
      const b=body(i+1,'car',0,0,0)
      b.dir=i<12?-1:1;b.cruise=i<12?15+i%4:10+i%4
      spawn(b,i<12?120+i*163:180+(i-12)*650,route)
      return b
    })
    g.bodies=[g,...g.traffic]
    return g
  }
  return {init,height,terrainRow,ground,position,project,road,direction,contact,step,scenery,crossAt,surface}
})()
if(typeof module!=='undefined')module.exports=Physics
