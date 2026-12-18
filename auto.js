let visionWorker,scanId=0,releaseModel
function primaryColour(ctx,w,h){
 const data=ctx.getImageData(0,0,w,h).data
 const bins=new Map()
 for(let k=0;k<data.length;k+=4){
 if(data[k+3]<180)continue
 const a=data[k],b=data[k+1],c=data[k+2],code=(a>>5)*64+(b>>5)*8+(c>>5)
 const v=bins.get(code)||[0,0,0,0]
 v[0]++;v[1]+=a;v[2]+=b;v[3]+=c;bins.set(code,v)
 }
 let [count,r,g,b]=[...bins.values()].sort((a,b)=>b[0]-a[0])[0]||[1,255,255,255]
 r/=count;g/=count;b/=count
 const high=Math.max(r,g,b),low=Math.min(r,g,b),d=high-low
 const hue=((high===r?(g-b)/d:high===g?2+(b-r)/d:4+(r-g)/d)*60+360)%360
 if(high<46)return b>r+12?'Navy':'Black'
 if(high>214&&d<29)return r>b+8?'Ivory':'White'
 if(d<16)return high<65?'Black':'Grey'
 if(hue>=165&&hue<250)return high<105?'Navy':'Blue'
 if(hue>=65&&hue<165)return 'Green'
 if(hue>=250&&hue<315)return 'Purple'
 if(hue<14||hue>=315){
 if(high<142)return b>g||hue>=315?'Burgundy':'Brown'
 if(g>98||hue>=315)return 'Pink'
 return 'Red'
 }
 if(high<150)return 'Brown'
 if(d<70&&high>179)return 'Beige'
 if(hue<35)return high>214&&d>130?'Orange':'Tan'
 return high<220?'Gold':'Yellow'
}
function stopScan(){scanId++;clearTimeout(releaseModel);releaseModel=setTimeout(()=>{visionWorker?.terminate();visionWorker=null},90000)}
function autoTag(canvas,colour){
 stopScan();clearTimeout(releaseModel)
 const form=$('dialog form'),info=$('#recognition'),id=scanId
 const touched=new Set()
 form.oninput=e=>{touched.add(e.target.name||e.target.id)}
 const set=(key,v)=>{if(!touched.has(key))$('#'+key).value=v}
 const fallback=()=>{info.textContent='Colour detected. Choose the garment type manually if the local model is unavailable.'}
 const paint=label=>{
 if(!form.isConnected||id!==scanId)return
 set('Colour',colors.indexOf(colour))
 set('Category',label.cat);set('Style',label.style)
 set('name',colour+' '+label.name)
 if(!touched.has('events'))form.querySelectorAll('[name=events]').forEach(e=>e.checked=label.occ.includes(e.value))
 }
 set('Colour',colors.indexOf(colour))
 const showProgress=n=>info.innerHTML='<span>'+ic('sparkles',17)+(n>=90?'Identifying your piece…':'Loading the on-device stylist…')+'</span><progress max="100" value="'+n+'"></progress><small>First use downloads about 100 MB. The photo stays here.</small>'
 showProgress(3)
 const tile=document.createElement('canvas');tile.width=tile.height=224
 const ctx=tile.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,224,224)
 const k=202/Math.max(canvas.width,canvas.height),w=canvas.width*k,h=canvas.height*k
 ctx.imageSmoothingQuality='high';ctx.drawImage(canvas,(224-w)/2,(224-h)/2,w,h)
 try{
 visionWorker??=new Worker('detect.mjs',{type:'module'})
 visionWorker.onerror=()=>{if(id===scanId)fallback();visionWorker?.terminate();visionWorker=null}
 visionWorker.onmessage=({data})=>{
 if(data.id!==id||!form.isConnected||id!==scanId)return
 if(data.progress){showProgress(data.progress);return}
 releaseModel=setTimeout(()=>{visionWorker?.terminate();visionWorker=null},90000)
 if(!data.items){fallback();return}
 const choices=data.items
 const choose=index=>{
 paint(choices[index])
 info.innerHTML='<span>'+ic('sparkles',17)+'Suggested tags · '+colour+'</span><div class="choices">'+choices.map((o,i)=>'<button type="button" class="'+(i===index?'picked':'')+'" aria-pressed="'+(i===index)+'">'+esc(o.name)+'</button>').join('')+'</div><small>Choose a match or edit the fields below.</small>'
 info.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>choose(i))
 }
 choose(0)
 }
 const pixels=ctx.getImageData(0,0,224,224).data
 visionWorker.postMessage({pixels,id,aspect:w/h},[pixels.buffer])
 }catch{fallback()}
}

async function sampleScan(){
 const b=$('#testScan');b.disabled=true
 const im=new Image();im.src='assets/i16.webp'
 try{await im.decode()}catch{b.disabled=false;notify('Sample unavailable');return}
 if(!b.isConnected)return
 const c=document.createElement('canvas');c.width=im.width;c.height=im.height
 const ctx=c.getContext('2d');ctx.drawImage(im,0,0)
 pending=c.toDataURL('image/webp',.94)
 $('.drop').innerHTML='<img alt="Sample garment" src="'+pending+'">Change photo'
 b.remove();autoTag(c,primaryColour(ctx,c.width,c.height))
}
