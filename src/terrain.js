'use strict'
// Shared world lattice. No chunk-relative seeds, so neighbouring tiles have
// identical edge positions, gradients and colour even on negative coordinates.
const Terrain=(()=>{
  function hash(x,z){
    let a=Math.imul(x,374761393)+Math.imul(z,668265263)
    a=Math.imul(a^(a>>>13),1274126177)
    return ((a^(a>>>16))>>>0)/4294967296
  }
  const ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
  function noise(x,z){
    const i=Math.floor(x),j=Math.floor(z),u=ease(x-i),v=ease(z-j)
    return (1-v)*(hash(i,j)*(1-u)+hash(i+1,j)*u)+v*(hash(i,j+1)*(1-u)+hash(i+1,j+1)*u)
  }
  function elevation(x,s,centre,cross,sky){
    const d=Math.abs(x-centre)-13
    if(d<=0||cross<9)return -.102
    const u=x+sky*817,v=s*.87-x*.21
    const ridge=1-Math.abs(2*noise(u/97,v/109)-1)
    const hills=6+noise(u/170,v/143)*23+ridge*ridge*17+noise(u/39,v/38)*6
    const ripple=1.5*noise(u/19,v/23)+.53*noise(u/9,v/10)-.67
    return -.102+ease((cross-9)/82)*(ease(d/29)*ripple+
      ease((d-23)/102)*hills*(sky===2?1.48:.88))
  }
  // Same split as the index buffer. Contact points and props follow triangles.
  function sample(x,s,row){
    const i=Math.floor(x/4)*4,j=Math.floor(s/4)*4,u=(x-i)/4,v=(s-j)/4
    const a=row(j),b=row(j+4)
    return (1-Math.max(u,v))*a(i)+Math.min(u,v)*b(i+4)+
      (u>v?(u-v)*a(i+4):(v-u)*b(i))
  }
  // Deterministic prop placement for both visual instances and contacts.
  function outcrops(index,centre,cross){
    let state=index*721+19
    const random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296)
    const sites=[]
    for(let k=0;k<11;k++){
      const s=index*84+random()*84
      if(cross&&Math.abs(s-cross(s))<10)continue
      const x=centre(s)+(k%2?1:-1)*(k<4?12+random()*5:44+random()*23)
      const log=k===1||k===5
      const angle=random()*6,scale=log?.78:k<4?.53+random()*.7:1.3+random()*2
      sites.push({x,s,log,angle,scale})
    }
    return sites
  }
  return {sample,noise,elevation,outcrops}
})()
if(typeof module!=='undefined')module.exports=Terrain
