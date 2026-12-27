'use strict'
// WebGL 1 instancing, with the same transform applied to the depth pass.
// Each instance is a translation, yaw and uniform scale. Without ANGLE the
// vertices are baked into one buffer per material instead.
// Keep a small set of CPU-side templates. Each streamed tile owns and
// disposes its actual GPU attributes independently.
const templates=new Map()
function template(key,build){
  if(!templates.has(key))templates.set(key,build().build())
  return templates.get(key)
}
const instanceMaterials=new Map()
function instancedShader(shader){
  shader.vertexShader='attribute vec3 offset;attribute vec2 turn;attribute float sizeFactor;\n'+shader.vertexShader
    .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nobjectNormal.xz=mat2(turn.x,-turn.y,turn.y,turn.x)*objectNormal.xz;')
    .replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.xz=mat2(turn.x,-turn.y,turn.y,turn.x)*transformed.xz; transformed=transformed*sizeFactor+offset;')
}
const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide})
depth.onBeforeCompile=instancedShader
function copies(parent,batch,instances,detail=false,lod=''){
  if(!instances.length)return
  const shell=batch.isGroup?batch:batch.build()
  const positions=[],rotations=[],scales=[]
  for(const [x,y,z,angle=0,size=1] of instances){
    positions.push(x,y,z);rotations.push(Math.cos(angle),Math.sin(angle));scales.push(size)
  }
  for(const model of shell.children){
    const src=model.geometry
    let geom,mat=model.material
    if(lighting.instancing){
      geom=new T.InstancedBufferGeometry().copy(src)
      geom.maxInstancedCount=instances.length
      geom.addAttribute('offset',new T.InstancedBufferAttribute(new Float32Array(positions),3))
      geom.addAttribute('turn',new T.InstancedBufferAttribute(new Float32Array(rotations),2))
      geom.addAttribute('sizeFactor',new T.InstancedBufferAttribute(new Float32Array(scales),1))
      if(!instanceMaterials.has(mat)){
        const unique=mat.clone()
        unique.defines={...mat.defines}
        unique.onBeforeCompile=shader=>{ibl.call(unique,shader);instancedShader(shader)}
        unique.userData.shared=true
        instanceMaterials.set(mat,unique)
      }
      mat=instanceMaterials.get(mat)
    }else{
      geom=new T.BufferGeometry()
      for(const [key,attr] of Object.entries(src.attributes)){
        const a=attr.array,target=new Float32Array(a.length*instances.length)
        instances.forEach((pt,j)=>{
          const off=j*a.length
          target.set(a,off)
          if(key!=='position'&&key!=='normal')return
          const c=rotations[2*j],s=rotations[2*j+1],isPos=key==='position',k=isPos?scales[j]:1
          for(let i=0;i<a.length;i+=3){
            target[off+i]=(isPos?pt[0]:0)+k*(a[i]*c+a[i+2]*s)
            target[off+i+1]=(isPos?pt[1]:0)+k*a[i+1]
            target[off+i+2]=(isPos?pt[2]:0)+k*(-a[i]*s+a[i+2]*c)
          }
        })
        geom.addAttribute(key,new T.BufferAttribute(target,attr.itemSize))
      }
    }
    src.computeBoundingSphere()
    const bounds=new T.Box3().setFromArray(positions).expandByScalar((src.boundingSphere.radius+src.boundingSphere.center.length())*Math.max(...scales))
    geom.boundingSphere=bounds.getBoundingSphere(new T.Sphere())
    geom.boundingBox=bounds
    const mesh=new T.Mesh(geom,mat)
    mesh.receiveShadow=true;mesh.castShadow=!detail&&lod!=='roots'
    if(lod)mesh.name=lod

    if(detail)mesh.name='detail'
    if(lighting.instancing)mesh.customDepthMaterial=depth
    parent.add(mesh)
    if(!batch.isGroup)src.dispose()
  }
}
function hillside(parent,from,route,row,objects){
  const geom=new T.BufferGeometry(),pos=[],norm=[],tint=[],uv=[],indices=[]
  const stride=211,rows=Array.from({length:24},(_,i)=>row(from+(i-1)*4))
  const grid=rows.map(h=>Float32Array.from({length:stride+2},(_,i)=>h(i*4-424)))
  for(let j=0;j<=21;j++){
    const s=from+j*4,h=grid[j+1]
    for(let i=0;i<stride;i++){
      const x=i*4-420,y=h[i+1]
      pos.push(x,y,-s)
      const dx=h[i]-h[i+2],dz=grid[j+2][i+1]-grid[j][i+1],l=Math.hypot(dx,8,dz)
      norm.push(dx/l,8/l,dz/l)
      tint.push(x-bend(s),y,j/21)
      uv.push(x,s)
      const k=j*stride+i
      if(i<stride-1&&j<21)indices.push(k,k+1,k+1+stride,k,k+1+stride,k+stride)
    }
  }
  for(const [name,arr] of Object.entries({position:pos,normal:norm,color:tint,uv}))
    geom.addAttribute(name,new T.Float32BufferAttribute(arr,name==='uv'?2:3))
  geom.addAttribute('uv2',geom.attributes.uv)
  geom.setIndex(indices)
  const patch=new T.Mesh(geom,fieldMaterial(from/84,route,objects))
  patch.receiveShadow=true
  parent.add(patch)
}
function scan(batch,name,scale=1){
  const [xyz,rgb,faces]=scans[name]
  const pt=k=>[xyz[3*k],xyz[3*k+1],xyz[3*k+2]].map(t=>t*scale*.001)
  for(let i=0;i<faces.length;i+=3){
    const part=batch.parts.get(batch.kind),n=part?part.c.length:0
    batch.tri(pt(faces[i]),pt(faces[i+1]),pt(faces[i+2]),0xffffff)
    const output=batch.parts.get(batch.kind)
    if(!output||output.c.length===n)continue
    for(let t=0;t<9;t++)output.c[n+t]=(rgb[faces[i+Math.floor(t/3)]*3+t%3]/255)**2.2
  }
  return batch
}
function landscape(b,index,route,objects){
  const from=index*84,to=from+84,p=climates[route.sky],rand=seed(index*535+118)
  const trees=[],rails=[]
  const row=rail?s=>{
    const centre=bend(s)
    return x=>Terrain.elevation(x,s,centre,Infinity,route.sky)
  }:s=>Physics.terrainRow(s,route.sky)
  const height=(x,s)=>Terrain.sample(x,s,row)
  hillside(b.root,from,route,row,objects)
  const rocks=[],logs=[]
  for(const o of objects){
    const {type,cx:x,cs:s,h}=o
    if(type==='tree')trees.push([x,height(x,s)-.03,-s,rand()*6,h/10])
    if(type==='house')cottage(b,x,-s,h,height(x,s)+.102)
    if(type==='barrier')rails.push([x,0,-s,-o.heading,o.l/3])
    if(type==='crate'){
      b.use('bark').box(x,.497,-s,1.18,1.2,1.2,0xab7c52)
      for(const dz of [-.46,.46])b.use('metal').box(x,.5,-s,1.196,1.218,.049,0x8f9b9b)
    }
    if(type==='post')b.use('metal').box(x,2.4,-s,.18,5,.18,0x445460)
  }
  for(let side of [-1,1]){
    if((index+side)%4===1){
      const x=bend(from+46)+side*48
      windmill(b.use('concrete'),x,-from-46,height(x,from+46))
    }
    for(let i=0;i<5+settings.quality*3;i++){
      const s=from+rand()*84
      if(!rail&&Math.abs(s-Physics.crossAt(s))<8)continue
      const x=bend(s)+side*(43+rand()*22)
      trees.push([x,height(x,s)-.13,-s,rand()*6,.65+rand()*.71])
    }
  }
  meadow(b.root,index,route,height)
  for(const {x,s,log,angle,scale} of Terrain.outcrops(index,bend,rail?null:Physics.crossAt)){
    const group=log?logs:rocks
    group.push([x,height(x,s)-(log?0:.13),-s,angle,scale])
  }
  copies(b.root,template('rock',()=>scan(new Batch('gravel'),'boulder_01')),rocks,false,'outcrop')
  copies(b.root,template('log',()=>scan(new Batch('wood'),'dead_tree_trunk_02')),logs,false,'outcrop')
  const guard=new Batch('metal')
  guard.box(0,.639,0,.115,.263,6.03,steel)
  for(const y of [.55,.731])guard.box(0,y,0,.161,.048,6.04,0xb2bcbc)
  for(const z of [-1.5,1.5])guard.box(0,.31,z,.097,.88,.13,0x849394)
  copies(b.root,guard,rails)
  if(settings.quality>0&&lighting.instancing){
    const bases=trees.filter(([x,y,z])=>Math.abs(x-bend(-z))<29)
    copies(b.root,template('roots',()=>scan(new Batch('bark'),'tree_stump_01',1.28)),bases,false,'roots')
  }
  boundaries(b,index,route,objects,height)
  woodland(b.root,index,route,trees,height)
}
