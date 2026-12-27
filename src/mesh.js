'use strict'
const T=THREE

const colours=new Map()
function color(c){
  if(!colours.has(c))colours.set(c,srgb(c))
  return colours.get(c)
}
// Group geometry by surface with metre-scaled planar UVs and a second UV
// channel for ambient occlusion. Winding on legacy shapes is double-sided.
class Batch {
  constructor(kind='plastic'){this.parts=new Map();this.root=new T.Group();this.use(kind)}
  use(kind){this.kind=kind;return this}
  tri(a,b,c,ink,light=1){
    const kind=this.kind
    if(!this.parts.has(kind))this.parts.set(kind,{p:[],c:[],uv:[]})
    const out=this.parts.get(kind),rgb=color(ink),scale=surfaces[kind][0]
    const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],u=c[0]-a[0],v=c[1]-a[1],w=c[2]-a[2]
    const nx=Math.abs(y*w-z*v),ny=Math.abs(z*u-x*w),nz=Math.abs(x*v-y*u)
    if(nx+ny+nz<1e-11)return
    const first=nx>ny&&nx>nz?2:0,second=ny>=nx&&ny>nz?2:1
    for(const pt of [a,b,c]){
      out.p.push(...pt)
      out.c.push(rgb.r,rgb.g,rgb.b)
      out.uv.push(pt[first]/scale,pt[second]/scale)
    }
  }
  quad(a,b,c,d,ink,light=1){this.tri(a,b,c,ink,light);this.tri(a,c,d,ink,light)}
  box(x,y,z,w,h,l,c,rz=0,rx=0,ry=0){
    const a=w/2,b=h/2,d=l/2
    let p=[[-a,-b,-d],[a,-b,-d],[a,b,-d],[-a,b,-d],[-a,-b,d],[a,-b,d],[a,b,d],[-a,b,d]]
    if(rx||ry||rz){
      const matrix=new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz))
      p=p.map(v=>new T.Vector3(...v).applyMatrix4(matrix).toArray())
    }
    for(const v of p){v[0]+=x;v[1]+=y;v[2]+=z}
    this.quad(p[0],p[1],p[2],p[3],c,.99)
    this.quad(p[4],p[5],p[6],p[7],c,.77)
    this.quad(p[0],p[4],p[7],p[3],c,.84)
    this.quad(p[1],p[5],p[6],p[2],c,.63)
    this.quad(p[2],p[3],p[7],p[6],c,1.12)
    this.quad(p[0],p[1],p[5],p[4],c,.51)
  }
  // A labelled face in the signwriting atlas. Corners are supplied as
  // seen from the outside, starting at the top left.
  decal(topLeft,bottomLeft,bottomRight,topRight,rect,tint=0xffffff,page='signwriting'){
    const [u,v,r,b]=rect.map(n=>n/(page==='signwriting'?2048:1024))
    const prior=this.kind
    this.use(page)
    this.quad(topLeft,bottomLeft,bottomRight,topRight,tint)
    const uv=this.parts.get(this.kind).uv
    uv.splice(-12,12,u,1-v,u,1-b,r,1-b,u,1-v,r,1-b,r,1-v)
    this.kind=prior
  }
  plaque(x,y,z,w,h,rect,side=1,tint){
    const a=w*.5*side,b=h*.5
    this.decal([x-a,y+b,z],[x-a,y-b,z],[x+a,y-b,z],[x+a,y+b,z],rect,tint)
  }
  // Tapered circular bars between arbitrary points. Use for mirror stays,
  // wiper arms, handles and tubular guard rails.
  bar(a,b,r,ink,sides=7,r2=r){
    const axis=new T.Vector3().fromArray(b).sub(new T.Vector3().fromArray(a)).normalize()
    const u=new T.Vector3().crossVectors(axis,Math.abs(axis.x)<.8?new T.Vector3(1,0,0):new T.Vector3(0,0,1)).normalize()
    const v=new T.Vector3().crossVectors(axis,u)
    let last,prior
    for(let j=0;j<=sides;j++){
      const t=j/sides*2*Math.PI
      const dir=u.clone().multiplyScalar(Math.cos(t)).addScaledVector(v,Math.sin(t))
      const p=new T.Vector3().fromArray(a).addScaledVector(dir,r).toArray()
      const q=new T.Vector3().fromArray(b).addScaledVector(dir,r2).toArray()
      if(j)this.quad(prior,p,q,last,ink)
      prior=p;last=q
    }
  }
  // A chamfered bezel, looking along the Z axis.
  bevel(x,y,z,w,h,d,r,ink){
    r=Math.min(r,w*.45,h*.45)
    const edge=Math.min(r*.46,d*.27)
    const lo=z-d*.5,hi=lo+d
    const start=this.parts.get(this.kind)?.p.length||0
    this.loft([[lo,w*.5-edge,y-h*.5+edge,y+h*.5-edge,r*.75],
               [lo+edge,w*.5,y-h*.5,y+h*.5,r],
               [hi-edge,w*.5,y-h*.5,y+h*.5,r],
               [hi,w*.5-edge,y-h*.5+edge,y+h*.5-edge,r*.75]],ink)
    const p=this.parts.get(this.kind).p
    for(let i=start;i<p.length;i+=3)p[i]+=x
  }
  // Smooth only adjacent faces of the same stamping. Keeping panel returns
  // and butt joints separate leaves a crisp break in specular highlights.
  patch(a,b,c,d,ink,n1,n2,n3,n4){
    const start=this.parts.get(this.kind)?.p.length||0
    this.quad(a,b,c,d,ink)
    const part=this.parts.get(this.kind)
    if(part.p.length-start!==18)return
    if(!part.normals)part.normals=[]
    part.normals.push([start,[...n1,...n2,...n3,...n1,...n3,...n4]])
  }
  // Cross-sections of a cab pressing. Each entry is [height, half width,
  // front, back, corner radius]. Smooth the corner arcs and roof transition.
  pressing(rows,ink,x=0,n=5){
    const rings=rows.map(([y,w,z,rear,r])=>{
      const section=[]
      for(let side=0;side<4;side++){
        const cx=side<2?w-r:r-w,cz=(side===0||side===3)?z+r:rear-r
        for(let j=0;j<=n;j++){
          const a=(side-1+j/n)*Math.PI*.5,u=Math.cos(a),v=Math.sin(a)
          section.push({p:[x+cx+r*u,y,cz+r*v],u,v})
        }
      }
      return section
    })
    const count=rings[0].length
    for(const [j,ring] of rings.entries())for(let i=0;i<count;i++){
      const point=ring[i],{p,u,v}=point
      function slope(q){
        return Math.atan(((q[0]-p[0])*u+(q[2]-p[2])*v)/(p[1]-q[1]))
      }
      const prev=rings[j-1]?.[i].p,next=rings[j+1]?.[i].p
      const a=(slope(prev||next)+slope(next||prev))*.5
      point.normal=[u*Math.cos(a),Math.sin(a),v*Math.cos(a)]
    }
    for(let j=1;j<rings.length;j++)for(let i=0;i<count;i++){
      const k=(i+1)%count
      const a=rings[j-1][i],b=rings[j][i],c=rings[j][k],d=rings[j-1][k]
      this.patch(a.p,b.p,c.p,d.p,ink,a.normal,b.normal,c.normal,d.normal)
    }
    for(let i=1;i<count-1;i++){
      const a=rings[0],b=rings.at(-1)
      this.tri(a[0].p,a[i].p,a[i+1].p,ink)
      this.tri(b[0].p,b[i+1].p,b[i].p,ink)
    }
  }
  // Revolve an X/radius profile around a rolling axle. Use developed UVs
  // so the rubber tread stays continuous around the circumference.
  turning(rows,ink,steps=36){
    const at=([x,r],u)=>[x,Math.cos(u)*r,Math.sin(u)*r]
    for(let j=1;j<rows.length;j++){
      const lo=rows[j-1],hi=rows[j]
      const tilt=Math.atan2(hi[1]-lo[1],hi[0]-lo[0])
      const normal=a=>[-Math.sin(tilt),Math.cos(a)*Math.cos(tilt),Math.sin(a)*Math.cos(tilt)]
      for(let i=0;i<steps;i++){
        const a=i*2*Math.PI/steps,b=(i+1)*2*Math.PI/steps
        this.patch(at(lo,a),at(lo,b),at(hi,b),at(hi,a),ink,normal(a),normal(b),normal(b),normal(a))
        if(this.kind==='tyre'){
          const x=lo[0]/.456+.5,y=hi[0]/.456+.5,u=8*i/steps,v=8*(i+1)/steps
          this.parts.get(this.kind).uv.splice(-12,12,x,u,x,v,y,v,x,u,y,v,y,u)
        }
      }
    }
  }
  // Join elliptical rings. Axis 0 is useful for wheel hubs and tyres.
  rings(x,y,z,rings,ink,n=10,axis=1){
    const point=(i,[offset,r,d=r])=>{
      const a=(i+.5)*2*Math.PI/n,u=Math.cos(a)*r,v=Math.sin(a)*d
      return axis===0?[x+offset,y+u,z+v]:axis===1?[x+u,y+offset,z+v]:[x+u,y+v,z+offset]
    }
    for(let j=1;j<rings.length;j++){
      const lo=rings[j-1],hi=rings[j]
      for(let i=0;i<n;i++){
        const a=(i+1)*2*Math.PI/n
        const glow=axis===1?.89-.18*Math.sin(a)-.09*Math.cos(a):.85+.21*Math.cos(a)
        this.quad(point(i,lo),point(i+1,lo),point(i+1,hi),point(i,hi),ink,glow*(1+.14*Math.sign(lo[1]-hi[1])))
      }
    }
  }
  disc(x,y,z,r,h,c,axis=1,n=16){
    this.rings(x,y,z,[[-h/2,0],[-h/2,r],[h/2,r],[h/2,0]],c,n,axis)
  }
  oval(x,y,z,w,h,d,c,n=7){this.rings(x,y,z,[[-h,0],[-h*.32,w*.94,d*.94],[h*.36,w,d],[h,.36*w,.36*d],[h*1.03,0]],c,n)}
  label(text,x,y,z,w,h,fg,bg,ry=Math.PI,italic=false){
    const cv=document.createElement('canvas')
    cv.width=w/h<2.4?128:512;cv.height=128
    const ctx=cv.getContext('2d')
    if(bg){ctx.fillStyle=bg;ctx.fillRect(0,0,512,128)}
    ctx.fillStyle=fg;ctx.textAlign='center';ctx.textBaseline='middle'
    ctx.font=(italic?'italic ':'')+'900 98px sans-serif'
    ctx.fillText(text,cv.width/2,68,cv.width*.93)
    const map=new T.CanvasTexture(cv)
    map.encoding=T.sRGBEncoding;map.anisotropy=lighting.aniso
    const mesh=new T.Mesh(new T.PlaneBufferGeometry(w,h),new T.MeshBasicMaterial({map,transparent:!bg,depthWrite:!!bg}))
    mesh.position.set(x,y,z);mesh.rotation.y=ry
    this.root.add(mesh)
    return mesh
  }
  // Chamfer a rectangular section, then loft it through successive sections
  // along Z. Sections are [z, half width, bottom, top, corner].
  loft(rows,ink){
    const points=rows.map(([z,w,y,t,r])=>[[-w+r,y],[w-r,y],[w,y+r],[w,t-r],[w-r,t],[-w+r,t],[-w,t-r],[-w,y+r]].map(([x,h])=>[x,h,z]))
    for(let j=1;j<points.length;j++)for(let i=0;i<8;i++){
      const a=points[j-1],b=points[j],k=(i+1)%8
      this.quad(a[i],a[k],b[k],b[i],ink)
    }
    for(const row of [points[0],points.at(-1)])for(let i=1;i<7;i++)this.tri(row[0],row[i],row[i+1],ink)
  }
  build(){
    for(const [kind,part] of this.parts){
      const geom=new T.BufferGeometry()
      geom.addAttribute('position',new T.Float32BufferAttribute(part.p,3))
      geom.addAttribute('color',new T.Float32BufferAttribute(part.c,3))
      geom.addAttribute('uv',new T.Float32BufferAttribute(part.uv,2))
      geom.addAttribute('uv2',geom.attributes.uv)
      geom.computeVertexNormals()
      if(part.normals)for(const [at,data] of part.normals)geom.attributes.normal.array.set(data,at)
      const m=new T.Mesh(geom,finish(kind))
      m.castShadow=!['window','windscreen','asphalt','grass','gravel','mark','lamp'].includes(kind)
      m.receiveShadow=kind!=='window'
      this.root.add(m)
    }
    this.parts.clear()
    return this.root
  }
}
function dispose(group){
  group.traverse(obj=>{
    if(obj.geometry)obj.geometry.dispose()
    if(obj.material&&!obj.material.userData.shared){
      if(obj.material.userData.site)obj.material.userData.site.dispose()
      else if(obj.material.map)obj.material.map.dispose()
      obj.material.dispose()
    }
  })
  if(group.parent)group.parent.remove(group)
}
const dark=0x172339, glass=0x224861, steel=0x9fb6be, cream=0xfff6dd
let aoTexture
function shadow(w,l,y,z){
  if(!aoTexture){
    const a=new Uint8Array(64*64*4)
    for(let i=0;i<4096;i++){
      const d=Math.max(Math.abs(i%64-31.5),Math.abs(Math.floor(i/64)-31.5))
      a.set([255,255,255,Math.round(clamp((31.5-d)/11,0,1)*255)],i*4)
    }
    aoTexture=texData(a,64,64,false)
  }
  const mesh=new T.Mesh(new T.PlaneBufferGeometry(w*1.19,l*1.08),new T.MeshBasicMaterial({map:aoTexture,color:0x020407,opacity:.58,transparent:true,depthWrite:false}))
  mesh.material.userData.shared=true
  mesh.rotation.x=-Math.PI/2;mesh.position.set(0,y,z)
  return mesh
}
