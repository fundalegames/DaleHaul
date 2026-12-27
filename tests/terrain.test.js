const {test}=require('node:test')
const assert=require('node:assert/strict')
const terrain=require('../src/terrain.js')
const {routes}=require('../src/drive.js')
const vm=require('node:vm')
const fs=require('node:fs')
const path=require('node:path')

test('Scan buffers, indices, RGB tiles and source dimensions are valid',()=>{
  const scans=vm.runInNewContext(fs.readFileSync(path.resolve(__dirname,'../assets/scans.js'),'utf8')+';scans')
  for(const name of ['tree_stump_01','boulder_01','dead_tree_trunk_02']){
    const [p,c,f]=scans[name]
    assert.equal(p.length,c.length)
    assert.equal(f.length%3,0)
    assert.ok(f.length>900 && f.every(i=>i>=0&&3*i<p.length))
    assert.ok(p.every(x=>Number.isFinite(x)&&Math.abs(x)<3000))
    assert.ok(c.every(x=>Number.isInteger(x)&&x>=0&&x<=255))
  }
  for(const key of ['wood','grain','leaves']){
    assert.equal(Buffer.from(scans[key],'base64').length,3*128*(key==='leaves'?256:128))
  }
})
test('World lattice remains continuous at tile seams and flat along the route',()=>{
  for(const {sky} of routes){
    const row=s=>x=>terrain.elevation(x,s,0,Infinity,sky)
    let peak=0
    for(let i=-4;i<50;i++){
      const s=i*84
      for(let x=-210;x<210;x+=7.4){
        const y=terrain.sample(x,s,row)
        peak=Math.max(peak,y)
        assert.ok(Math.abs(y-terrain.sample(x,s-.00001,row))<.0001)
        if(Math.abs(x)<9)assert.ok(Math.abs(y+.102)<1e-6)
      }
    }
    assert.ok(peak>20)
  }
})
test('Road, side roads, contacts and outcrop colliders use the same tile data',()=>{
  const P=require('../src/physics.js')
  for(const r of routes)for(let i=-2;i<50;i++){
    const sites=terrain.outcrops(i,s=>P.road(s,r.sky),P.crossAt)
    const colliders=P.scenery(i,r).filter(o=>o.type==='rock'||o.type==='log')
    assert.equal(colliders.length,sites.length)
    sites.forEach(({x,s,angle},j)=>{
      const o=colliders[j]
      assert.ok(o.cx===x&&o.cs===s&&o.heading===-angle)
      assert.ok(Math.abs(s-P.crossAt(s))>9)
      assert.equal(P.ground(x,s,r),P.height(x,s,r.sky))
    })
    const s=i*84
    for(const x of [-8.85,0,5])assert.ok(Math.abs(P.height(P.road(s,r.sky)+x,s,r.sky)+.102)<1e-6)
    assert.ok(Math.abs(P.height(-183,P.crossAt(s),r.sky)+.102)<1e-6)
  }
})
