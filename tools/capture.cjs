#!/usr/bin/env node
// Run with playwright-core and a local Chrome build. The page still loads via file://.
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url')
const {chromium}=require('playwright-core')
const env=process.env
const dest=process.argv[2], tasks=process.argv.slice(3)
const width=+(env.WIDTH||1440),height=+(env.HEIGHT||Math.round(width*9/16)),quality=+(env.QUALITY||1)
const views={
  chase:{},bend:{s:52},depth:{s:125},grazing:{s:26,custom:[3.78,.36,-6,3.69,.47,12,62]},
  menu:{menu:true},cab:{view:0,s:28},overhead:{view:2,s:37},
  dusk:{route:1,s:82},wet:{route:2,s:61},bay:{s:469},park:{s:490,x:-6.5,view:2},
  side:{s:34,custom:[-6.31,1.55,3,0,1.77,-5,56]},junction:{s:141},nightcab:{route:1,view:0,s:34},
  way:{s:70},reverse:{s:397,view:0,rev:true},close:{s:65,custom:[-.7,1.3,-14,-2,2,-8,55]},
  ...JSON.parse(env.VIEWS||'{}')
}
if(!tasks.length)tasks.push('chase','grazing','depth','bend','menu','cab','overhead','bay','dusk','wet')
fs.mkdirSync(dest,{recursive:true})
const log={width,height,quality,errors:[],views:{}}
function save(){fs.writeFileSync(path.join(dest,'report.json'),JSON.stringify(log,null,2))}
;(async()=>{
  const browser=await chromium.launch({executablePath:env.BROWSER||'/usr/bin/google-chrome-stable',headless:true,
    args:['--disable-dev-shm-usage','--enable-webgl','--no-first-run','--disable-background-timer-throttling',
          ...(!env.NATIVE?['--use-angle=swiftshader','--enable-unsafe-swiftshader']:[])]})
  try{
    const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:+(env.DPR||1)})
    page.on('pageerror',e=>{log.errors.push(e.stack); console.error(e.stack)})
    page.on('console',m=>{
      if(m.type()==='error')log.errors.push(m.text())
      if(!m.text().includes('ReadPixels'))console.log(m.type(),m.text().slice(0,3000))
    })
    page.on('requestfailed',r=>{log.errors.push(r.url());console.error(r.url().slice(0,200))})
    await page.addInitScript(({quality,extra})=>{
      const raf=window.requestAnimationFrame
      window.requestAnimationFrame=fn=>fn.name==='frame'?0:raf.call(window,fn)
      localStorage.setItem('dale-view-2',JSON.stringify({quality,...extra}))
      window.startLoad=performance.now()
    },{quality,extra:JSON.parse(env.SETTINGS||'{}')})
    const href=pathToFileURL(path.resolve(env.ROOT||'.','index.html')).href
    await page.goto(href,{timeout:120000,waitUntil:'load'})
    log.launch=await page.evaluate(async()=>{
      await document.fonts.ready
      if(window.renderReady)await window.renderReady
      if(!world)throw Error('Renderer failed to initialise.')
      const canvas=document.querySelector('canvas'),gl=canvas.getContext('webgl')||canvas.getContext('webgl2')
      const ext=gl.getExtension('WEBGL_debug_renderer_info'),pixel=new Uint8Array(4)
      window.readback=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
      readback()
      const ms=performance.now()-startLoad
      const aim=world.camera.lookAt
      world.camera.lookAt=function(...args){
        if(!window.target)return aim.apply(this,args)
        const [x,y,s,tx,ty,ts,fov]=target
        this.position.set(...point(g.s+s,x,y))
        this.fov=fov
        this.updateProjectionMatrix()
        return aim.call(this,new T.Vector3(...point(g.s+ts,tx,ty)))
      }
      window.stage=({route=0,x=-2.15,view:v=1,s=0,menu:m=false,custom=null,rev=false,time=4,heading,gear,lights,traffic}={})=>{
        selected=route
        if(m)menu()
        else start()
        view=v
        if(lights!=null)settings.lights=lights
        Physics.position(g,roadX(s,route)+x,s,heading??roadHeading(s,route))
        Physics.project(g)
        g.time=time
        g.rotation=s/.55
        g.reverse=rev
        if(gear)g.gear=gear
        if(traffic)Object.assign(g.traffic[0],traffic)
        updateHud()
        window.target=custom
        window.renderShot=()=>world.draw(g,m,view,g.time)
      }
      window.gl=gl
      return {ms,gpu:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),browser:navigator.userAgent,settings,stats:world.stats(),size:[canvas.width,canvas.height],antialias:gl.getContextAttributes().antialias}
    })
    console.log('launch',log.launch)
    save()
    if(env.EVAL)console.log(await page.evaluate(env.EVAL))
    for(const task of tasks){
      if(task==='bench'||task==='motion'){
        const frames=+(env.FRAMES||(task==='bench'?32:72))
        const report=await page.evaluate(({moving,frames,route,startAt})=>{
          const samples=[]
          stage({s:startAt,route,time:4})
          const r=g.route.sky
          for(let i=-4;i<frames;i++){
            const t=i/24,s=startAt+t*15
            Physics.position(g,roadX(s,r)-2.15,s,roadHeading(s,r))
            Physics.project(g)
            g.time=4+t; g.rotation=s/.55;g.v=15
            for(const b of g.traffic){
              const q=(b.original??=b.cs)+t*b.dir*b.cruise
              b.cs=q;b.cx=roadX(q,r)-2.15*b.dir;b.heading=roadHeading(q,r)+(b.dir<0?Math.PI:0)
            }
            const t0=performance.now()
            renderShot()
            const issued=performance.now()-t0
            readback()
            const elapsed=performance.now()-t0
            if(i>=0)samples.push({elapsed,issued,...world.stats(),url:moving?gl.canvas.toDataURL('image/jpeg',.95):undefined})
          }
          return {samples,error:gl.getError(),heap:performance.memory?.usedJSHeapSize}
        },{moving:task==='motion',frames,route:+(env.ROUTE||0),startAt:+(env.FROM||67)})
        if(task==='motion')report.samples.forEach((item,j)=>{
          fs.writeFileSync(path.join(dest,'move'+String(j).padStart(3,'0')+'.jpg'),Buffer.from(item.url.split(',')[1],'base64'));delete item.url
        })
        for(const key of ['elapsed','issued','calls','triangles']){
          const a=report.samples.map(v=>v[key]).sort((a,b)=>a-b)
          report[key]={median:(a[(a.length-1)>>1]+a[a.length>>1])/2,p90:a[Math.ceil(.9*a.length)-1],min:a[0],max:a.at(-1)}
        }
        log[task]=report
        console.log(task,report.elapsed,report.issued,report.calls,report.triangles,report.error)
      }else{
        if(!views[task])throw Error('Unknown view '+task)
        const report=await page.evaluate(({v,evalCode,n})=>{
          stage(v)
          if(evalCode)(0,eval)(evalCode)
          for(let j=1;j<n;j++)renderShot()
          renderShot()
          for(const a of document.getAnimations())a.finish()
          const cam=world.camera
          return {stats:world.stats(),matrix:cam.matrixWorld.elements,fov:cam.fov,time:g.time,s:g.s,mode,view,error:gl.getError(),url:gl.canvas.toDataURL()}
        },{v:views[task],evalCode:env.PER_VIEW,n:+(env.PASSES||2)})
        fs.writeFileSync(path.join(dest,task+'.png'),Buffer.from(report.url.split(',')[1],'base64'))
        if(env.HUD||task==='chase'||task==='menu')await page.screenshot({path:path.join(dest,task+'-ui.png'),timeout:90000})
        delete report.url
        log.views[task]=report
        console.log(task,JSON.stringify(report.stats),report.error)
      }
      save()
    }
    if(log.errors.length||Object.values(log.views).some(v=>v.error))process.exitCode=1
  }finally{await browser.close()}
})().catch(e=>{console.error(e);save();process.exitCode=1})
