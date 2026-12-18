let pending
function add(category=0){
 pending=''
 pop('Add to wardrobe','<form><button type="button" class="drop" data-do="pick">'+ic('image-plus',30)+'Choose a clothing photo<small>Auto-identify one item on a plain background</small></button><button type="button" data-do="testScan" class="text" id="testScan">Scan a sample saree</button><div id="recognition" role="status"></div>'+
 '<label>Item name<input required maxlength="45" id="name" placeholder="e.g. Blue cotton kurta"></label>'+
 '<div class="fields">'+[['Category',categories,category],['Colour',colors,0],['Style',styles,2],['Fit',genders,0]].map(([id,opts,val])=>'<label>'+id+select(opts,id,val)+'</label>').join('')+'</div><label>Occasions</label><div class="checks">'+occasions.slice(1).map((s,i)=>'<label class="check"><input type="checkbox" name="events" value="'+(i+1)+'" checked>'+s+'</label>').join('')+'</div><button class="primary full">Add to wardrobe</button></form>')
 $('form').onsubmit=e=>{
 e.preventDefault()
 let occ=[...document.querySelectorAll('[name=events]:checked')].map(o=>o.value).join(''),name=$('#name').value.trim()
 if(!pending||!occ||!name){notify('Choose a photo, a name and at least one occasion.');return}
 let x={name,occ,url:pending,cat:+$('#Category').value,color:colors[$('#Colour').value],style:+$('#Style').value,fit:+$('#Fit').value,id:Date.now()}
 state.user.unshift(x);cat=0;search='';persist();pending='';openPage(1);detail(x)
 }
}
function pick(person){
 let input=$('#upload');input.value=''
 input.onchange=async()=>{
 let file=input.files[0];if(!file)return;input.value=""
 try{
 const openedPanel=$('dialog .head');const image=new Image();image.src=URL.createObjectURL(file)
 try{await image.decode()}finally{URL.revokeObjectURL(image.src)}
 const canvas=document.createElement('canvas'),scale=Math.min(1,(person?1500:600)/Math.max(image.width,image.height))
 canvas.width=image.width*scale;canvas.height=image.height*scale
 const ctx=canvas.getContext('2d');ctx.drawImage(image,0,0,canvas.width,canvas.height)
 if(!dialog.open||openedPanel!==$('dialog .head'))return
 if(person){
 clearRender();photo=new Image();photo.src=canvas.toDataURL('image/jpeg',.93);await photo.decode();render();trySetup()
 }else{
 if(!$('.drop'))return;$('#testScan')?.remove(); if(pending){$('form').reset();$('#name').value=''}
 const orig=canvas.toDataURL('image/webp',.9)
 removeBackdrop(ctx,canvas.width,canvas.height)
 const pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data
 let solid=0;for(let j=3;j<pixels.length;j+=4)if(pixels[j]>80)solid++
 if(solid<canvas.width*canvas.height*.065)ctx.drawImage(image,0,0,canvas.width,canvas.height)
 const cut=canvas.toDataURL('image/webp',.93)
 pending=cut
 const show=()=>$('.drop').innerHTML='<img alt="New item" src="'+pending+'">Change photo'
 show()
 if(!$('#bg'))$('.drop').insertAdjacentHTML('afterend','<label class="check"><input type="checkbox" id="bg" checked> Remove plain background</label>')
 $('#bg').checked=true;$('#bg').onchange=e=>{pending=e.target.checked?cut:orig;show()}
 autoTag(canvas,primaryColour(ctx,canvas.width,canvas.height))
 }
 }catch(e){notify('Try a different JPEG, PNG or WebP image.')}
 input.value=''
 }
 input.click()
}
function removeBackdrop(ctx,w,h){
 const im=ctx.getImageData(0,0,w,h),d=im.data,seen=new Uint8Array(w*h),stack=[0,w-1,w*h-1,w*h-w],refs=stack.map(k=>d.slice(k*4,k*4+3))
 while(stack.length){
 let p=stack.pop(),j=p*4
 if(p<0||p>=w*h||seen[p])continue
 seen[p]=1
 if(!refs.some(c=>Math.hypot(d[j]-c[0],d[j+1]-c[1],d[j+2]-c[2])<45))continue
 d[j+3]=0;stack.push(p-w,p+w);if(p%w)stack.push(p-1);if(p%w<w-1)stack.push(p+1)
 }
 ctx.putImageData(im,0,0)
}
document.addEventListener('click',e=>{
 let b=e.target.closest('[data-do]');if(!b)return
 let [action,k]=b.dataset.do.split(':'),i=+k||0,x=item(i)
 switch(action){
 case 'page':openPage(i);break
 case 'close':close();break
 case 'add':add(i);break
 case 'pick':pick(false);break
 case 'testScan':sampleScan();break
 case 'compareDemo':examplePair();break
 case 'profile':preferences();break
 case 'models':preferences(true);break
 case 'prefs':state.fit=+$('#preference').value;if($('#samples'))state.samples=$('#samples').checked;persist();reset();openPage(0);break
 case 'forget':photo=null;close();render();notify('Photo removed');break
 case 'cat':cat=i;wardrobe();$('.controls .chosen').scrollIntoView({block:'nearest',inline:'center'});break
 case 'filter':filter=i;customSet=[];look=gallery()[0];studio();break
 case 'jump':look=(customSet.length?customSet:gallery())[i];studio();break
 case 'step':step(i);break
 case 'shuffle':step(1+Math.floor(Math.random()*Math.max(1,(customSet.length||gallery().length)-1)));break
 case 'all':pop('More looks',galleryCards(related),'wide');break
 case 'choose':look=related[i];openPage(0);break
 case 'save':case 'unsave':{
 let l=action==='save'?look:state.saved[i],had=saved(l)
 state.saved=had?state.saved.filter(v=>key(v)!==key(l)):[l,...state.saved];render();notify(had?'Removed from saved looks':'Look saved');persist();break}
 case 'restore':customSet=[];filter=0;look=state.saved[i];openPage(0);break
 case 'expand':pop(esc(look.name),'<div class="enlarged">'+cover(look)+'</div>','wide');break
 case 'swap':swap(i);break
 case 'replace':{
 let ids=look.ids.slice();ids[slot]=i
 look=edits.find(l=>key(l)===ids.join('-'))||{name:item(ids[0]).color+' edit',ids,desc:'Your own mix. Try it on your photo or swap another piece.',occ:look.occ}
 close();studio();if(innerWidth<=720)window.scrollTo(0,0);break}
 case 'piece':detail(x);break
 case 'style':stylePiece(x);break
 case 'delete':pop('Delete item?','<p>This removes the item and its saved looks from this browser.</p>'+btn('confirm:'+i,'Delete item','primary full'));break
 case 'confirm':state.user=state.user.filter(v=>v.id!==i);state.saved=state.saved.filter(l=>!l.ids.includes(i));persist();reset();openPage(1);break
 case 'examples':{let options=matches([...inventory(),x],state.fit,x);pop(esc(x.name),'<p>'+options.length+' new combinations with your wardrobe</p><div class="gallery">'+options.slice(0,12).map(r=>'<article><div class="cover">'+collage(createLook(r))+'</div><small>'+r.pieces.map(p=>esc(p.name)).join(' · ')+'</small></article>').join('')+'</div>'+btn('buy:'+i,'I own this','primary full'),'wide');break}
 case 'buy':close();state.owned.push(i);persist();planner();notify(x.name+' added to wardrobe');break
 case 'undo':{let last=state.owned.pop();reset();persist();planner();break}
 case 'try':if(photo)trySetup();else uploadPhoto();break
 case 'localFit':fitPhoto();break
 case 'photo':pick(true);break
 case 'demo':demoPhoto();break
 case 'layer':selectLayer(i);break
 case 'visibility':toggleLayer(i);break
 case 'resetFit':resetFit();break
 case 'download':download();break
 }
})
init()
