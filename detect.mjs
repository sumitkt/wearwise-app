import * as ort from './assets/ort.wasm.min.mjs'
ort.env.wasm.numThreads=1
ort.env.wasm.wasmPaths=new URL('./assets/',import.meta.url).href
ort.env.wasm.proxy=false
let ready,latest
const assets=async name=>{
 const url=new URL('assets/'+name,import.meta.url)
 let cache
 try{cache=await caches.open('wearwise-recognition-1')
 const hit=await cache.match(url);if(hit)return hit}catch{}
 const response=await fetch(url)
 if(!response.ok)throw Error('model unavailable')
 if(cache&&name.endsWith('.bin'))try{await cache.put(url,response.clone())}catch{}
 return response
}
async function loadDetector(){
 const bytes=new Uint8Array(89117001)
 const labels=await (await assets('labels.json')).json()
 const refs=await (await assets('references.json')).json()
 let completed=0
 async function part(i){
 const chunk=new Uint8Array(await (await assets('vision-v1-'+i+'.bin')).arrayBuffer())
 if(chunk.length!==Math.min(18000000,bytes.length-i*18000000))throw Error('Incomplete model')
 bytes.set(chunk,i*18000000)
 postMessage({id:latest,progress:++completed*18})
 }
 await Promise.all([part(0),part(1),part(2)])
 await Promise.all([part(3),part(4)])
 const session=await ort.InferenceSession.create(bytes,{executionProviders:['wasm']})
 return {session,labels,refs}
}
const dot=(v,u)=>v.reduce((s,n,i)=>s+n*u[i],0)
self.onmessage=async({data:{id,pixels,aspect}})=>{
 latest=id
 try{
 const {session,labels,refs}=await (ready??=loadDetector())
 if(id!==latest)return
 postMessage({id,progress:96})
 const input=new Float32Array(224*224*3)
 for(let i=0;i<224*224;i++)for(let c=0;c<3;c++)input[c*224*224+i]=(pixels[4*i+c]/255-[.48145466,.4578275,.40821073][c])/[.26862954,.26130258,.27577711][c]
 const {image_embeds:{data}}=await session.run({pixel_values:new ort.Tensor('float32',input,[1,3,224,224])})
 const norm=Math.hypot(...data),vector=data.map(x=>x/norm)
 const scores=labels.map(({vec,...fields},n)=>{
 let score=dot(vec,vector),reference=0
 for(let ref of refs)if(ref.label===n)reference=Math.max(reference,dot(ref.vec,vector))
 score+=Math.max(0,reference-.78)*.16
 if(n===37&&aspect<.94)score-=.04
 if(n===36&&aspect<.8)score+=.008
 return {...fields,score}
 }).sort((a,b)=>b.score-a.score)
 postMessage({id,items:scores.slice(0,3)})
 }catch(e){ready=null;postMessage({id,failed:true})}
}
