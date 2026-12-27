'use strict'
// Keep interpolation separate from simulation state. No extrapolation across
// an explicit recovery or a traffic streaming boundary.
function fixedClock(){
  const dt=1/60
  let elapsed=0,source=null,resetId
  const fields=['s','x','cx','cs','heading','rotation','steer','pitch','roll','bounce','v','time','rpm']
  const prev=[]
  function advance(state,seconds,step){
    if(state!==source||state.reset!==resetId){
      elapsed=0;source=state;resetId=state.reset;prev.length=0
    }
    const bodies=state.bodies||[state]
    elapsed=Math.min(elapsed+seconds,dt*9)
    while(elapsed+1e-9>=dt){
      bodies.forEach((b,i)=>{
        const p=prev[i]||(prev[i]={})
        for(const key of fields)p[key]=b[key]
        p.reset=b.reset
      })
      step(dt)
      elapsed-=dt
    }
    function mix(b,i){
      const p=prev[i]
      if(!p||Math.abs(b.cs-p.cs)>50)return b
      const out=Object.create(b)
      for(const key of fields)if(typeof b[key]==='number')out[key]=p[key]+(b[key]-p[key])*elapsed/dt
      return out
    }
    const frame=mix(state,0)
    if(state.traffic&&frame!==state)frame.traffic=state.traffic.map((b,i)=>mix(b,i+1))
    return frame
  }
  return advance
}
if(typeof module!=='undefined')module.exports=fixedClock
