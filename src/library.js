'use strict'
// Script archives work from file:// as well as HTTP. Decode before building
// the first frame, so a newly selected route never flashes placeholder maps.
const library=new Map()
function prepareMaps(archives){
  if(typeof Image==='undefined')return // The scene-graph tests have no image decoder.
  const pending=[]
  for(const archive of archives)for(const [key,data] of Object.entries(archive)){
    if(Array.isArray(data)&&typeof data[0]==='string'){
      for(const [i,bytes] of data.entries())register(key+i,bytes)
    }else register(key,data)
  }
  function register(key,bytes){
    if(typeof bytes!=='string')return
    const img=new Image()
    library.set(key,img)
    pending.push(new Promise((ok,fail)=>{
      img.onload=ok
      img.onerror=()=>fail(new Error('Cannot decode '+key))
      img.src='data:image/webp;base64,'+bytes
    }))
  }
  return Promise.all(pending)
}
const decodedMaps=prepareMaps([skylight,landMaps,cutouts,signwriting,joinery])
const mapCache=new Map()
function bakedMap(key,srgb=false,repeat=true){
  if(mapCache.has(key))return mapCache.get(key)
  const image=library.get(key)
  if(!image&&typeof Image!=='undefined')throw new Error('Unknown map '+key)
  const t=new T.Texture(image)
  t.name=key
  if(srgb)t.encoding=T.sRGBEncoding
  if(repeat){
    t.wrapS=t.wrapT=T.RepeatWrapping
    t.anisotropy=lighting.aniso
  }else{
    t.minFilter=T.LinearFilter
    t.generateMipmaps=false
  }
  t.needsUpdate=true
  mapCache.set(key,t)
  return t
}

function leafAtlas(name){
  const t=bakedMap(name+'0',true,false)
  if(!t.mipmaps.length&&library.has(name+'0')){
    for(let i=0;library.has(name+i);i++)t.mipmaps.push(library.get(name+i))
    t.minFilter=T.LinearMipMapLinearFilter
    t.anisotropy=Math.min(4,lighting.aniso)
  }
  return t
}
