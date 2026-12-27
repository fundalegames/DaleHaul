'use strict'
// All dimensions are relative to the corresponding Physics house footprint.
// The two main elevations face the lane and the back garden respectively.
function cottage(b,x,z,h,ground){
  const side=Math.sign(x-bend(-z)),lot=Math.round((-z-5)/42)
  const rand=seed(31823+lot*7351+side*5163+variant*391)
  const style=Math.floor(rand()*4)
  const fabric=variant===2?['stone','plaster','stone','plaster'][style]:
    ['brick','plaster','stone','brick'][style]
  const tints={brick:[0xfff8ef,0xffefdd,0xe7dacf],plaster:[0xfffcde,0xfffefa,0xffead4],stone:[0xffffff,0xf6efe6,0xefead8]}
  const facade=tints[fabric][Math.floor(rand()*3)]
  const rise=2.12+rand()*.83
  const w=4.4,l=3.55
  const fascia=style===2?0xb0aca0:0xeee7d6,roof=variant===1&&style===3?0xd57c5a:0x969fab
  const drain=0x333333,base=ground+.038
  const stone=fabric==='stone'?0xb2a796:0xada793
  const sash=Math.floor(rand()*8)
  const door=Math.floor(rand()*4)
  const block=(a,y,d,w,h,l,c,rz=0,rx=0)=>b.box(x+a,base+y,z+d,w,h,l,c,rz,rx)
  // Sloping ground can fall away from a raised foundation on the uphill side.
  b.use('stone')
  block(0,-.506,0,8.816,1.63,7.123,0xc1b9ae)
  function elevation(nx,nz,front){
    const gable=nz!==0,extent=gable?w:l,depth=gable?l:w
    const world=(u,y,q=0)=>[x+nz*u+nx*(depth+q),base+y,z-nx*u+nz*(depth+q)]
    function panel(left,bottom,right,top,d,ink){
      if(left>=right||bottom>=top)return
      b.quad(world(left,bottom,d),world(right,bottom,d),world(right,top,d),world(left,top,d),ink)
    }
    function moulding(u,y,d,width,height,span,ink){
      b.box(...world(u,y,d),gable?width:span,height,gable?span:width,ink)
    }
    function opening(u,y,width,height,entry,id){
      const a=u-width*.5,c=u+width*.5,top=y+height
      const recess=entry?-.16:-.094
      const rim=entry?.104:.072
      b.use(fabric)
      for(const d of [a,c])b.quad(world(d,y),world(d,top),world(d,top,recess),world(d,y,recess),facade)
      b.quad(world(a,top),world(c,top),world(c,top,recess),world(a,top,recess),facade)
      // Painted joinery and small panes share the same local atlas with
      // different interiors. Only the glass reflects the outside sky.
      const u0=id%4*(entry?128:256),v0=entry?512:(id>>2)*256
      const rect=[u0+1,v0+1,u0+(entry?126:254),v0+254]
      b.decal(world(a,top,recess),world(a,y,recess),world(c,y,recess),world(c,top,recess),rect,
              0xffffff,'fixtures')
      b.use('concrete')
      if(!entry){
        moulding(u,y-.042,.017,width+.19,.088,.289,fascia)
        moulding(u,y-.097,.015,width+.122,.032,.145,stone)
      }else{
        moulding(u,.075,.236,1.63,.153,.539,stone)
        moulding(u,.003,.461,1.841,.114,.551,stone)
      }
      if(fabric==='stone'||entry){
        for(const pos of [a-rim*.51,c+rim*.51])moulding(pos,y+height*.5,.012,rim,height,.078,stone)
      }
      moulding(u,top+.064,.017,width+.28,.128,.144,fabric==='brick'?0xbd8e71:stone)
    }
    const split=.5*h+.04
    for(let story=0;story<2;story++){
      const lo=story?split:.265,hi=story?h:split
      const columns=gable?[-2.41,2.41]:[-2.255,0,2.255]
      let start=-extent
      for(const u of columns){
        const entry=!gable&&story===0&&!u
        if(!u&&!entry&&(style===0||style===2))continue
        const width=entry?1.109:!u?.943:style===3?1.528:1.22
        const height=entry?2.103:story?1.287:1.431
        const y=entry?.163:story?h-1.735:.805
        b.use(fabric)
        panel(start,lo,u-width*.5,hi,0,facade)
        panel(u-width*.5,lo,u+width*.5,y,0,facade)
        panel(u-width*.5,y+height,u+width*.5,hi,0,facade)
        opening(u,y,width,height,entry,entry?door:(sash+(story&&sash%2?1:0))%8)
        start=u+width*.5
      }
      b.use(fabric)
      panel(start,lo,extent,hi,0,facade)
    }
    if(gable){
      b.tri(world(-w,h),world(w,h),world(0,h+rise),facade)
      if(style===1||style===2){
        b.use('concrete').disc(...world(0,h+.872,.011),.244,.086,stone,2,10)
        b.use('plastic').disc(...world(0,h+.872,.066),.169,.049,drain,2,10)
      }
    }else{
      // Integral stone lintel and a canopied doorstep on the road side.
      if(front){
        const run=style===3?.981:.681
        b.use('timber')
        for(const k of [-1,1]){
          b.bar(world(k*.746,2.126,.043),world(k*.746,2.422,run*.78),.047,0x936644,4)
          b.bar(world(k*.746,2.412,.012),world(k*.746,2.398,run),.059,0xb9977c,4)
        }
        b.use('slate')
        b.box(...world(0,2.529,run*.51),run+.109,.123,1.96,roof,-nx*.19)
        b.use('concrete')
        moulding(0,2.412,run,1.994,.119,.091,fascia)
      }
      b.use('metal')
      for(const k of [-1,1]){
        const u=k*(l-.215)
        b.bar(world(u,-.062,.093),world(u,h-.165,.093),.064,drain,6)
        b.bar(world(u,h-.165,.093),world(u,h-.085,.294),.066,drain,6)
      }
    }
  }
  elevation(-side,0,true)
  elevation(side,0,false)
  elevation(0,-1,false)
  elevation(0,1,false)
  const pitch=Math.atan2(rise,w),span=(w+.292)/Math.cos(pitch)
  const ridge=h+rise+.103
  for(const k of [-1,1]){
    // Slate courses run parallel to the ridge, independent of world axes.
    const top=(u,d,q=0)=>[x+k*u*Math.cos(pitch),base+ridge-u*Math.sin(pitch)+q,z+d]
    const end=l+.234
    b.use('slate')
    b.quad(top(0,-end),top(0,end),top(span,end),top(span,-end),roof)
    const st=b.parts.get('slate').uv,repeat=surfaces.slate[0],a=end*2/repeat,f=span/repeat
    st.splice(-12,12,0,f,a,f,a,0,0,f,a,0,0,0)
    b.use('concrete')
    for(const d of [-end,end]){
      block(k*(w+.292)/2,ridge-.073-span*.5*Math.sin(pitch),d,span+.062,.164,.116,fascia,-k*pitch)
    }
    block(k*(w+.157),h-.09,0,.282,.166,2*end,fascia)
    b.use('metal')
    b.bar(top(span,-end,-.099),top(span,end,-.099),.087,drain,7)
  }
  b.use('slate').bar([x,base+ridge,z-l-.263],[x,base+ridge,z+l+.263],.137,roof,8)
  // A stepped stack with flashing, flaunching and terracotta pots.
  const chimneys=style===1||style===2?2:1
  for(let i=0;i<chimneys;i++){
    const at=i?2.86:-2.913,top=ridge+.943+rand()*.303
    b.use(fabric==='stone'?'stone':'brick')
    block(0,top-.961,at,.718,1.943,.957,0xf2ebe5)
    b.use('metal')
    block(0,ridge-.111,at,.824,.281,1.068,0x646263)
    b.use('concrete')
    block(0,top-.231,at,.854,.117,1.051,stone)
    block(0,top,at,.841,.141,1.041,stone)
    for(const dz of [-.205,.205]){
      b.rings(x,base+top,z+at+dz,[[.045,.153],[.453,.112],[.478,.145],[.536,.136]],0x9f5738,8)
    }
    if(settings.quality>0&&i===0&&rand()<[.36,.72,.89][variant])
      addSmoke(b.root,x,base+top+.519,z+at+.205)
  }
}
