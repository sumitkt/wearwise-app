// Public Gradio API. Only the two JPEGs explicitly chosen in the try-on panel are submitted.
const host='https://fashn-ai-fashn-vton-1-5.hf.space'
export async function generateFit(person,garment,category,kind,signal,status){
 const api=host+'/gradio_api'
 async function request(url,opts={}){
   const res=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',signal,...opts})
   if(!res.ok)throw Error(res.status===429?'limit':'service '+res.status)
   return res
 }
 status('Sending the two selected images…')
 const form=new FormData()
 form.append('files',person,'person.jpg')
 form.append('files',garment,'piece.jpg')
 const files=await (await request(api+'/upload',{method:'POST',body:form})).json()
 if(!Array.isArray(files)||files.length!==2)throw Error('upload')
 const data=files.map(path=>({path,meta:{_type:'gradio.FileData'}}))
 data.push(category,kind,40,1.5,42,true)
 status('Joining the free GPU queue…')
 const {event_id}=await (await request(api+'/call/try_on',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({data})})).json()
 if(!event_id)throw Error('queue')
 status('Rendering your outfit. The shared queue may take a few minutes…')
 const stream=await request(api+'/call/try_on/'+encodeURIComponent(event_id))
 const text=await stream.text()
 if(/quota|rate.limit|gpu.time/i.test(text))throw Error('limit')
 const complete=text.match(/event: complete\s+data: (.+)/)
 if(!complete)throw Error('queue')
 const [file]=JSON.parse(complete[1])
 const url=new URL(file?.url||api+'/file='+file.path,host)
 if(url.origin!==host||!url.pathname.startsWith('/gradio_api/file='))throw Error('output')
 const result=await (await request(url,{redirect:'error'})).blob()
 if(!/^image\/(png|webp|jpeg)$/i.test(result.type)||!result.size)throw Error('format')
 return result
}
