'use strict'
// Batched variable-radius tubes. Use the same joint orientation on
// adjacent rings for continuous bark, including through a leaning fork.
class Boles {
  constructor(){
    this.p=[];this.n=[];this.c=[];this.st=[];this.idx=[]
  }
  stem(points,origin,turn,scale,value,sides){
    const [x,y,z]=origin,[c,s]=turn
    const base=this.p.length/3
    const axial=new T.Vector3(),right=new T.Vector3(1,0,0),back=new T.Vector3()
    let length=0
    for(let j=0;j<points.length;j++){
      const [a,b,d,r]=points[j]
      const p=points[Math.max(0,j-1)],q=points[Math.min(points.length-1,j+1)]
      if(j)length+=Math.hypot(a-p[0],b-p[1],d-p[2])
      axial.set(q[0]-p[0],q[1]-p[1],q[2]-p[2]).normalize()
      back.crossVectors(right,axial).normalize()
      right.crossVectors(axial,back).normalize()
      const shade=value*clamp(.69+.28*b,.55,1)*clamp(1.3-b*.089,.51,1)
      for(let i=0;i<=sides;i++){
        const t=i/sides,dx=Math.cos(t*6.2831853),dz=Math.sin(t*6.2831853)
        const nx=right.x*dx+back.x*dz,ny=right.y*dx+back.y*dz,nz=right.z*dx+back.z*dz
        const wx=a+nx*r,wz=d+nz*r
        this.p.push(x+(wx*c+wz*s)*scale,y+(b+ny*r)*scale,z+(wz*c-wx*s)*scale)
        this.c.push(shade,shade,shade)
        this.n.push(nx*c+nz*s,ny,nz*c-nx*s)
        this.st.push(t*(sides>5?1.36:.48),length*.58)
        if(j&&i<sides){
          const v=base+j*(sides+1)+i,l=v-sides-1
          this.idx.push(v,l+1,l,v,v+1,l+1)
        }
      }
    }
  }
  build(parent){
    if(!this.idx.length)return
    const geo=new T.BufferGeometry()
    geo.addAttribute('position',new T.Float32BufferAttribute(this.p,3))
    geo.addAttribute('normal',new T.Float32BufferAttribute(this.n,3))
    geo.addAttribute('color',new T.Float32BufferAttribute(this.c,3))
    geo.addAttribute('uv',new T.Float32BufferAttribute(this.st,2))
    geo.addAttribute('uv2',geo.attributes.uv)
    geo.setIndex(this.idx)
    const mesh=new T.Mesh(geo,finish('wood'))
    mesh.name='near'
    mesh.castShadow=mesh.receiveShadow=true
    parent.add(mesh)
  }
}
function treeTint(i,species,rand){
  const v=.72+rand()*.45
  if(species>=6)return [.39*v,.54*v,.73*v]
  if(i===1){
    const v1=rand()
    if(v1<.16)return [.91*v,.72*v,.61*v]
    return [(1.35+v1*1.11)*v,(.35+rand()*.44)*v,.37*v]
  }
  if(i===2)return [.58*v,.78*v,.81*v]
  return [v*(.71+rand()*.43),v*(.82+rand()*.22),v*(.8+rand()*.18)]
}
function treeType(sky,r){
  if(sky===2&&r<.57)return r<.34?6:7
  return Math.floor((sky===2?r-.57:r)*(sky===2?13.94:5.99))
}
function crownCards(out,origin,species,turn,scale,tint){
  const [x,y,z]=origin,[c,s]=turn
  const [r,g,b]=tint
  for(const [id,a,h,d,u,v,w,i,j,k,value] of cutouts.trees[species].sprigs){
    // Crown normals follow the canopy volume, not the card boundaries.
    const nx=(a+i*.5)*.44,nz=(d+k*.5)*.44
    const ny=species>=6?.31:(h+j*.5-5.94)*.42
    const occlusion=Math.min(1,.35+.31*(nx*nx+ny*ny+nz*nz))
    const lit=value*occlusion
    out.grow(id,x+(c*a+s*d)*scale,y+h*scale,z+(c*d-s*a)*scale,
      (c*u+s*w)*scale,v*scale,(c*w-s*u)*scale,
      (c*i+s*k)*scale,j*scale,(c*k-s*i)*scale,
      c*nx+s*nz,ny,c*nz-s*nx,
      r*lit,g*lit,b*lit,.65,.52/scale)
  }
}
function treeElevation(out,x,y,z,species,angle,scale,tint){
  for(let i=0;i<2;i++){
    const r=angle+i*1.570796,dx=Math.cos(r),dz=-Math.sin(r)
    const w=12*scale
    out.grow(species+8*i,x,y-.35*scale,z,dx*w,0,dz*w,0,w,0,
             .09,.49,.07,tint[0],tint[1],tint[2],.45,.29/scale)
  }
}
function woodland(parent,index,route,trees,height){
  const rand=seed(index*733+77)
  const near=new Sprigs(),far=new Sprigs(),fringe=new Sprigs(),wood=new Boles()
  const sky=route.sky
  for(const site of trees){
    const [x,y,z,a,k]=site
    const species=treeType(sky,rand())
    const tint=treeTint(sky,species,rand)
    // Trees in the physics registry use their true trunk centre and height.
    if(Math.abs(x-bend(-z))<41){
      const turn=[Math.cos(a),Math.sin(a)]
      cutouts.trees[species].stems.forEach((line,i)=>
        wood.stem(line,site,turn,k,species===5?1.31:.82,i?4:8))
      crownCards(near,site,species,turn,k,tint)
      treeElevation(far,x,y,z,species,a,k,tint)
    }else treeElevation(fringe,x,y,z,species,a,k,tint)
  }
  // Break up the skyline with shelter belts following the actual terrain.
  for(const side of [-1,1]){
    for(let n=0;n<231;n++){
      const s=(index+rand())*84
      if(Math.abs(s-Physics.crossAt(s))<9)continue
      const d=53+rand()*167,x=bend(s)+side*d
      const gather=Terrain.noise(x*.027,s*.021)
      const ridge=Terrain.noise(x*.01+.38,s*.013)
      if(gather+ridge*.44+rand()*.28<.99)continue
      const y=height(x,s)
      const species=treeType(sky,rand())
      const tint=treeTint(sky,species,rand)
      treeElevation(fringe,x,y-.52,-s,species,rand()*6.28,.63+rand()*.88,
                    tint.map(c=>c*.7))
    }
  }
  near.build(parent,'bough','near')
  wood.build(parent)
  far.build(parent,'copse','far')
  fringe.build(parent,'copse','forest',false)
}
