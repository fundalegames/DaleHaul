const {test}=require('node:test')
const assert=require('node:assert/strict')
const {routes,create,tick,action,limit,distance,inBay}=require('../src/drive.js')
const dt=1/60
const P=require('../src/physics.js')
const fixedClock=require('../src/step.js')
for(const r of routes)test('Manual driving, traffic and parking on '+r.name,()=>{
 const g=create(r)
 let keys={}
 for(let i=0;i<60*620&&!g.done;i++){
   if(i%3===0){
    const d=distance(g)
    keys={}
    const targetX=-2.15-4.35*Math.max(0,Math.min(1,(48-d)/25))
    const aim=P.road(g.s+11,r.sky)+targetX
    const delta=Math.atan2(aim-g.cx,11+4.6)-g.heading-.18*g.steer
    if(delta>.007)keys.KeyD=true
    if(delta<-.007)keys.KeyA=true
    const target=Math.min(9.7,Math.sqrt(Math.max(0,d-.7)*6))
    if(g.v<target)keys.KeyW=true
    if(g.v>target+.2||d<1.2)keys.KeyS=true
    if(!g.v&&inBay(g))action(g,'KeyE')
   }
   tick(g,1/60,keys)
 }
 assert.ok(g.done)
 for(const stop of g.results)assert.ok(stop.pts>850,JSON.stringify(stop))
})
function isolated(){
  const g=create(routes[0])
  g.traffic=[];g.bodies=[g]
  return g
}
function run(g,t,keys={}){
  for(let i=0;i<Math.round(t*60);i++)tick(g,dt,keys)
}
test('Stopped wheels, straight release, lane change and speed-dependent steering',()=>{
  const g=isolated()
  run(g,2,{KeyD:true})
  assert.equal(g.heading,0);assert.equal(g.s,0)
  const lock=g.steer
  run(g,1)
  run(g,6.5,{KeyW:true})
  assert.equal(g.heading,0)
  assert.ok(g.x< -4,'straight heading leaves the bend')
  const f=isolated()
  f.v=f.vs=22
  run(f,.45,{KeyD:true})
  assert.ok(f.steer<lock/2)
  run(f,.8)
  assert.ok(f.cx>0)
  const heading=f.heading
  run(f,.2)
  assert.ok(Math.abs(heading-f.heading)<.0001)
})
test('Crossroad, U-turn, unrestricted missed bay, reverse, unload and recovery',()=>{
  const g=isolated(),x=P.road(145,0)
  P.position(g,x,145,Math.PI/2);P.project(g)
  run(g,5,{KeyW:true})
  assert.ok(g.cx>x+12)
  run(g,3,{KeyS:true})
  P.position(g,95,145,Math.PI/2)
  run(g,12,{KeyW:true,KeyD:true})
  assert.ok(g.heading>Math.PI)
  P.position(g,P.road(550,0),550,0);P.project(g)
  tick(g,dt);assert.ok(distance(g)< -42)
  action(g,'KeyX')
  assert.ok(Math.abs(g.x+2.15)<1e-5)
  assert.ok(g.loss>=75)
  P.position(g,P.road(490,0)-6.5,503,0);P.project(g)
  action(g,'KeyR');run(g,3.4,{KeyW:true});action(g,'KeyE')
  assert.equal(g.doors,0)
  run(g,1.5,{KeyS:true})
  assert.ok(inBay(g))
  action(g,'KeyE');run(g,3.1)
  assert.equal(g.step,1)
})
for(const speed of [0,-14])test('Persistent impact at '+speed+' m/s and sustained contact',()=>{
  const g=create(routes[0]),car=g.traffic[0]
  Object.assign(car,{cx:-1.62,cs:7.5,heading:Math.PI,v:-speed,vx:0,vs:speed,disabled:speed===0})
  g.v=g.vs=25
  let spin=0
  for(let n=0;n<20;n++){tick(g,dt);if(car.damage)spin=Math.max(spin,Math.abs(car.omega))}
  assert.ok(car.damage>0&&g.v<25)
  assert.ok(spin>.01)
  assert.ok((P.contact(g,car)?.depth||0)<.06)
  const points=g.loss
  run(g,.3,{KeyS:true})
  assert.ok(g.loss-points<15)
  run(g,3,{KeyS:true})
  assert.ok(g.traffic.includes(car)&&car.disabled&&Math.abs(car.cs)<150)
})
test('Cars queue for a disabled car and accelerate again when clear',()=>{
  const g=create(routes[0]),a=g.traffic[0],b=g.traffic[1]
  a.disabled=true;a.v=a.vx=a.vs=0
  run(g,18)
  assert.ok(b.cs>a.cs+4&&b.v<1&&b.damage===0)
  a.disabled=false
  run(g,4)
  assert.ok(b.v>1)
})
test('Same inputs at 30, 60 and 120 Hz produce identical motion and braking',()=>{
  const replay=fps=>{
    const advance=fixedClock(),g=isolated()
    for(let i=0;i<fps*7;i++){
      const keys={KeyW:i<fps*4,KeyD:i>=fps*2&&i<fps*2.5,KeyS:i>=fps*4}
      advance(g,1/fps,h=>tick(g,h,keys))
    }
    assert.equal(g.v,0)
    return [g.cx,g.cs,g.heading,g.rotation]
  }
  assert.deepEqual(replay(30),replay(60))
  assert.deepEqual(replay(60),replay(120))
})
test('Recovery at 120 Hz resumes after two half steps',()=>{
  const g=isolated(),advance=fixedClock()
  action(g,'KeyX')
  for(let i=0;i<2;i++)advance(g,1/120,h=>tick(g,h,{KeyW:true}))
  assert.ok(g.v>0)
})
