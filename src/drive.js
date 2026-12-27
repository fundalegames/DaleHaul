'use strict'
const routes=[
  {name:'Valley Freight', code:'DH12',sky:0,stops:['Mill Farm','Charman Motors','Dale Depot'],markers:[490,1150,2010],limits:[[0,40],[620,50],[1340,55],[1780,35]],cargo:'Daletris blocks'},
  {name:'The Amber Run',code:'DH25',sky:1,stops:['Westmere','Port Bracken','Amberley'],markers:[820,1780,3040],limits:[[0,50],[980,40],[1990,60],[2750,40]],cargo:'Dale Dice sets'},
  {name:'Highland Haul',code:'DH43',sky:2,stops:['Dale Fell','Stonebridge','Northwick','Dale Green'],markers:[680,1600,2570,3810],limits:[[0,45],[810,55],[1770,40],[2660,60],[3550,30]],cargo:'Squishy Dale toys'}
]
const dynamics=typeof require==='function'?require('./physics.js'):Physics
const rail=false, clamp=(v,min,max)=>Math.max(min,Math.min(max,v))
function create(route){
  return Object.assign(dynamics.init(route),{time:0,step:0,loss:0,points:0,reverse:false,
    done:false,doors:0,notice:'',timer:0,results:[]})
}
function limit(g){return g.route.limits.filter(([s])=>s<=g.s).at(-1)?.[1]||g.route.limits[0][1]}
function distance(g){return g.route.markers[g.step]-g.s}
function announce(g,text,seconds=2.5){g.notice=text;g.timer=seconds}
function inBay(g){return Math.abs(distance(g))<=8 && Math.abs(g.x+6.5)<=1.52}
function action(g,key){
  if(g.done || g.doors)return
  if(key==='KeyQ'||key==='KeyF'){
    const side=key==='KeyQ'?-1:1
    g.signal=g.signal===side?0:side
  }
  if(key==='KeyR'){
    if(g.v)return announce(g,'Stop to change gear')
    g.reverse=!g.reverse
    g.timer=0
  }
  if(key==='KeyE'){
    if(g.v)return announce(g,'Brake to a full stop')
    if(!inBay(g))return announce(g,'Park inside the marked bay')
    g.doors=3
    g.timer=0
    g.reverse=false
  }
  if(key==='KeyX'){
    const target=Math.min(g.s,g.route.markers[g.step]-50)
    for(let s=target;s>target-300;s-=12){
      if(g.traffic.some(c=>Math.abs(c.cs-s)<18))continue
      dynamics.position(g,dynamics.road(s,g.route.sky)-2.15,s,dynamics.direction(s,g.route.sky))
      dynamics.project(g)
      g.loss+=75
      g.reverse=false
      g.gear=1
      g.reset=(g.reset||0)+1
      return announce(g,'Returned to road  ·  −75')
    }
  }
}
const roadX=dynamics.road,roadHeading=dynamics.direction
function tick(g,dt,keys={}){
  if(g.done)return
  g.timer-=dt
  g.time+=dt
  dynamics.step(g,dt,keys)
  if(g.doors&&!inBay(g)){g.doors=0;announce(g,'Bay exit · Unloading cancelled')}
  if(g.doors){
    g.doors=Math.max(0,g.doors-dt)
    if(!g.doors){
      const error=Math.hypot(distance(g),g.x+6.5)
      const pts=Math.max(0,1000-Math.round(error*29+g.loss))
      g.points+=pts
      g.results.push({name:g.route.stops[g.step],pts,detail:error.toFixed(1)+' m off centre'})
      g.step++
      g.loss=0
      g.done=g.step===g.route.stops.length
      announce(g,'Delivered  ·  +'+pts)
    }
    return
  }
  const verge=dynamics.surface(g.cx,g.cs,g.route)<.8
  const speed=Math.abs(g.v)
  g.loss+=(Math.max(0,speed*2.237-limit(g)-.5)*2+(verge&&speed>3?5:0))*dt
}
function advice(g){
  if(g.doors)return 'Unloading  ·  '+Math.ceil(g.doors)+' s'
  if(inBay(g))return g.v?'S  ·  Brake to a full stop':'E  ·  Unload cargo'
  if(distance(g)<-8&&!g.reverse)return g.v?'S  ·  Stop to reverse':'R  ·  Select reverse'
  if(g.timer>0)return g.notice
  if(g.reverse)return 'Reverse  ·  W to move, R at rest for drive'
  if(distance(g)<36){
    if(g.x>-4.98)return 'A  ·  Steer into the bay on the left'
    if(g.x< -8.02)return 'D  ·  Move right slightly'
    return 'Line up with the centre stripe'
  }
  if(distance(g)<g.v*g.v/7+g.v*2+40)return 'Slow down  ·  Bay on the left'
  if(g.v*2.237>limit(g))return 'Overspeed  ·  Ease off'
  if(g.traffic.some(c=>c.dir>0&&c.cs>g.s&&c.cs-g.s<g.v*2.3&&g.v>c.v&&Math.abs(c.cx-g.cx)<3))return 'Traffic ahead  ·  Brake or pass when clear'
  if(g.x>0)return 'Keep left  ·  Oncoming traffic'
  return g.v?'A / D  ·  Steer     S  ·  Brake':'W  ·  Accelerate'
}
if(typeof module!=='undefined')module.exports={routes,create,tick,action,limit,advice,distance,inBay}
