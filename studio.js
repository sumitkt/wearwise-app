let activeRun,generated,tryOnBase,previousPiece
const typeNames=['Top','Bottom','Dress or full outfit']
const typeCodes=['tops','bottoms','one-pieces']
function clearRender(){
 activeRun?.abort();activeRun=null
 if(generated)URL.revokeObjectURL(generated)
 generated=null;tryOnBase=null;previousPiece=null
}
dialog.addEventListener('close',()=>{if(!dialog.open){clearRender();stopScan();$('dialog section').replaceChildren()}})
function trySetup(preferred){
 const garments=look.ids.map(item).filter(x=>![2,3].includes(x.cat))
 if(!garments.length){fitPhoto();return}
 if(!tryOnBase)tryOnBase=photo.src
 const set=garments.length===2&&garments[0].cat===0&&garments[1].cat===1
 const choices=garments.map(v=>({items:[v],title:v.name,type:v.cat===1?1:[4,5].includes(v.cat)?2:0}))
 if(set)choices.push({items:garments,title:'Both pieces',type:2})
 const index=preferred??(set&&garments[0].style===1?2:0)
 pop('Photo try-on','<div class="fitGrid"><div class="fitInputs"><div><img id="subject" src="'+tryOnBase+'" alt="Selected person">'+btn('photo','Change photo','text')+'</div><div><div id="fabric"></div><small>Garment reference</small></div></div><div><label>Try on<select id="pieceChoice">'+choices.map((x,i)=>'<option value="'+i+'" '+(index===i?'selected':'')+'>'+esc(x.title)+'</option>').join('')+'</select></label><div id="reference"></div></div></div><small>AI try-on covers clothing. For shoes and accessories, use the local preview.</small>'+
 '<div class="consent"><label class="check"><input id="agreeFit" type="checkbox">Send these images to FASHN’s public Hugging Face Space for this try-on.</label><small>The service processes photos outside WearWise. Files may be temporarily accessible by link. Use photos you have permission to share. Free GPU time is limited.</small></div>'+
 '<div id="runStatus" role="status"></div><div class="actions">'+btn('makeFit',ic('sparkles',18)+'Generate photo','primary')+btn('localFit','Local preview','outline')+'</div>','wide fitPanel')
 const button=$('[data-do=makeFit]')
 button.disabled=true
 $('#agreeFit').onchange=e=>button.disabled=!e.target.checked
 const update=()=>{
 const option=choices[+$('#pieceChoice').value]
 $('#fabric').innerHTML=option.items.map(img).join('')
 $('#reference').innerHTML='<label>Fit as'+select(typeNames,'fitAs',option.type)+'</label>'+(option.items.length===1?'<label>Clothing photo'+select(['Garment alone','Worn by a model'],'sourceType',0)+'</label>':'<small>Both pieces are combined as a single outfit. Results can vary around the waist and hem.</small>')
 $('#agreeFit').checked=false;button.disabled=true
 }
 $('#pieceChoice').onchange=update;update()
 button.onclick=async()=>{
 if(activeRun||!$('#agreeFit').checked)return
 const opt=choices[+$('#pieceChoice').value],type=typeCodes[+$('#fitAs').value],source=+$('#sourceType')?.value?'model':'flat-lay'
 const status=$('#runStatus'),controller=new AbortController()
 activeRun=controller
 const timer=setTimeout(()=>controller.abort(),210000)
 const lock=v=>document.querySelectorAll('dialog select,dialog input,dialog .actions button,dialog .fitInputs button').forEach(el=>el.disabled=v)
 lock(true)
 const progress=message=>{status.textContent=message;status.className='busy'}
 try{
 progress('Preparing images…')
 const [{generateFit},person,garment]=await Promise.all([import('./render.mjs'),makeJpeg([tryOnBase]),makeJpeg(opt.items.map(x=>x.url))])
 const result=await generateFit(person,garment,type,source,controller.signal,progress)
 if(activeRun!==controller||!status.isConnected)return
 const src=URL.createObjectURL(result),preview=new Image();preview.src=src
 try{await preview.decode()}catch{URL.revokeObjectURL(src);throw Error('decode')}
 if(activeRun!==controller||!status.isConnected){URL.revokeObjectURL(src);return}
 if(generated)URL.revokeObjectURL(generated)
 generated=src;previousPiece=+$('#pieceChoice').value
 resultScreen(garments.length)
 }catch(e){
 if(status.isConnected&&activeRun===controller){
 status.className='issue'
 status.textContent=e.message==='limit'?'The free GPU quota has run out. Try later or use the local preview.':controller.signal.aborted?'The free queue timed out. You can retry or use the local preview.':e.message==='queue'?'The free queue returned no image. It may be busy or out of free GPU time. Try later or use Local preview.':'The free renderer is busy or unreachable. Try again later, or use the local preview.'
 lock(false);button.textContent='Retry';$('#agreeFit').checked=false;button.disabled=true
 }
 }finally{clearTimeout(timer);if(activeRun===controller)activeRun=null}
 }
}
async function makeJpeg(sources){
 const pictures=await Promise.all(sources.map(async src=>{const im=new Image();im.src=src;await im.decode();return im}))
 const canvas=document.createElement('canvas'),first=pictures[0],k=Math.min(1,1280/Math.max(first.width,first.height))
 canvas.width=pictures.length===2?720:Math.round(first.width*k)
 canvas.height=pictures.length===2?1050:Math.round(first.height*k)
 let c=canvas.getContext('2d')
 c.fillStyle='white';c.fillRect(0,0,canvas.width,canvas.height)
 if(pictures.length===1)c.drawImage(first,0,0,canvas.width,canvas.height)
 else{
 const [top,bottom]=pictures
 const bh=615,bw=Math.min(442,bh*bottom.width/bottom.height)
 const th=top.height/top.width>1.38?762:493,tw=Math.min(570,th*top.width/top.height)
 c.drawImage(bottom,(720-bw)/2,404,bw,bh)
 c.drawImage(top,(720-tw)/2,24,tw,th)
 }
 return new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('encode')),'image/jpeg',.94))
}
function resultScreen(n){
 pop('Your try-on','<div class="comparison"><img src="'+generated+'" alt="Generated outfit preview"><div>'+btn('original','Original')+btn('result','AI try-on','picked')+'</div></div><small>AI illustration. Details, proportions and fit may differ from the real garment.</small><div class="actions">'+btn('saveImage',ic('download',17)+'Save image','primary')+btn('again','Try again','outline')+'</div>'+(n>1?btn('continueFit','Layer another piece','text full'):''),'wide')
 const compare=before=>{
 $('.comparison img').src=before?photo.src:generated
 $('[data-do=original]').classList.toggle('picked',before)
 $('[data-do=result]').classList.toggle('picked',!before)
 }
 $('[data-do=original]').onclick=()=>compare(true);$('[data-do=result]').onclick=()=>compare(false)
 $('[data-do=saveImage]').onclick=()=>{let a=document.createElement('a');a.href=generated;a.download='WearWise-try-on';a.click()}
 $('[data-do=again]').onclick=()=>{tryOnBase=photo.src;trySetup(previousPiece)}
 if(n>1)$('[data-do=continueFit]').onclick=()=>{tryOnBase=generated;trySetup(previousPiece===0?1:0)}
}

function examplePair(){
 pop('Saved example','<div class="comparison"><img src="assets/example.webp" alt="Sample try-on"><div>'+btn('showBefore','Original')+btn('showAfter','AI try-on','picked')+'</div></div><p>Rose &amp; Ivory on the sample model. This saved FASHN render shows the kurta and palazzos together.</p>'+btn('photo',ic('camera')+'Choose my photo','primary full'),'wide')
 const view=before=>{
 $('.comparison img').src='assets/'+(before?'look6':'example')+'.webp'
 $('[data-do=showBefore]').classList.toggle('picked',before)
 $('[data-do=showAfter]').classList.toggle('picked',!before)
 }
 $('[data-do=showBefore]').onclick=()=>view(true)
 $('[data-do=showAfter]').onclick=()=>view(false)
}
