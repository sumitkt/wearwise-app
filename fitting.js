let detector,session,layers=[],selected=0
async function pose(img){
 if(!detector)detector=(async()=>{
 const {PoseLandmarker}=await import('./assets/vision.mjs')
 return PoseLandmarker.createFromOptions({wasmLoaderPath:'assets/vision_wasm_internal.js',wasmBinaryPath:'assets/vision_wasm_internal.wasm'},{baseOptions:{modelAssetPath:'assets/pose.task'},runningMode:'IMAGE',numPoses:1})
 })()
 return (await detector).detect(img).landmarks[0]
}
function uploadPhoto(){
 pop('Photo try-on','<div class="samplePair"><div><img src="assets/look6.webp" alt="Example with a black T-shirt"><small>Sample photo</small></div><div><img src="assets/example.webp" alt="AI render in a pink top"><small>AI try-on example</small></div></div><button type="button" class="text" style="margin:0 auto 14px;display:flex" data-do="compareDemo">Compare saved example</button><button data-do="photo" class="drop">'+ic('camera',27)+'Choose a full-body photo<small>JPG, PNG or WebP</small></button><p>Stand facing the camera in good light with your arms slightly apart. You can review the garment and choose AI or local preview next.</p><small>No photo is sent until you approve a generation.</small>'+btn('demo','Use a sample photo','outline full'))
}
async function demoPhoto(){
 let i=look.id===6?5:6
 photo=new Image();photo.src=edits[i].img;await photo.decode();render();trySetup()
}
async function fitPhoto(){
 const original=photo,canvasId=Symbol();session=canvasId
 pop('Local preview','<div class="mirror"><canvas id="mirror" aria-label="Try-on preview. Drag the selected piece to position it."></canvas><div class="adjust"><div class="fitItems"></div><div id="sliders"></div><div class="row">'+btn('resetFit',ic('rotate-ccw',17)+'Reset','text')+btn('photo','Change photo','text')+'</div>'+btn('download',ic('download')+'Save image','primary full')+(look.ids.some(id=>![2,3].includes(item(id).cat))?btn('try','AI photo try-on','text full'):'')+'</div></div><p id="status">Finding your shoulders, hips and ankles…</p><small>2D preview only. Your photo stays in this tab.</small>','wide')
 layers=[];$('.adjust').hidden=true
 const canvas=$('#mirror'),w=canvas.width=original.width,h=canvas.height=original.height
 canvas.getContext('2d').drawImage(original,0,0)
 let pts
 try{pts=await pose(original)}catch{}
 if(session!==canvasId||!canvas.isConnected)return
 const anchor=(a,b,u,v)=>{
 const l=pts?.[a],r=pts?.[b]
 if(!l||!r||l.visibility<.35||r.visibility<.35)return [u*w,v*h,0]
 return [(l.x+r.x)*w/2,(l.y+r.y)*h/2,Math.abs(l.x-r.x)*w]
 }
 let [sx,sy,sw]=anchor(11,12,.5,.23),[hx,hy,hw]=anchor(23,24,.5,.52),[fx,fy,fw]=anchor(27,28,.5,.895)
 if(fy-hy<h*.12||hy-sy<h*.1){pts=null;sx=hx=fx=w/2;sy=.23*h;hy=.52*h;fy=.9*h;sw=hw=fw=0}
 let unit=fy-sy,shoulder=Math.max(sw,.246*unit),waist=hy-unit*.075
 let assets=await Promise.all(look.ids.map(async id=>{
 let obj=item(id),im=new Image();im.src=obj.url;await im.decode()
 let x=sx,y=sy-unit*.048,width=shoulder*1.66,height=hy-y+unit*.043,z=2,visible=true
 switch(obj.cat){
 case 0:if(obj.style===1){height+=unit*.305;width=shoulder*1.89};break
 case 1:x=(hx+fx)/2;y=waist;width=Math.max(hw*2.2,shoulder*1.34,fw+unit*.17);height=fy-y+.055*unit;z=1;break
 case 2:x=fx;y=fy+.008*unit;width=Math.max(fw+.16*unit,unit*.24);height=.125*unit;z=3;break
 case 3:x=hx+shoulder*.92;y=hy-.02*unit;width=.19*unit;height=width*im.height/im.width;z=4;visible=/bag|tote|clutch/i.test(obj.name);break
 case 4:case 5:height=fy-y;width=shoulder*1.5;break
 case 6:height=unit*.23;z=1;break
 }
 return {im,obj,z,base:{x,y:y+height/2,width,height,angle:0,visible}}
 }))
 if(session!==canvasId||!canvas.isConnected)return
 $('.adjust').hidden=false;layers=assets;resetFit()
 $('#status').textContent=(pts?'Pose detected. ':'Manual alignment. ')+'Select a piece and drag it into place. Use the eye to show or hide it.'
 let drag=null
 canvas.onpointerdown=e=>{
 let r=canvas.getBoundingClientRect(),l=layers[selected]
 drag=[e.clientX,e.clientY,l.x,l.y,w/r.width,h/r.height];canvas.setPointerCapture(e.pointerId)
 }
 canvas.onpointermove=e=>{if(drag){let l=layers[selected];l.x=drag[2]+(e.clientX-drag[0])*drag[4];l.y=drag[3]+(e.clientY-drag[1])*drag[5];draw()}}
 canvas.onpointerup=canvas.onpointercancel=()=>drag=null
}
function draw(){
 const c=$('#mirror'),ctx=c.getContext('2d')
 ctx.clearRect(0,0,c.width,c.height);ctx.drawImage(photo,0,0)
 for(let l of layers.slice().sort((a,b)=>a.z-b.z)){
 if(!l.visible)continue
 ctx.save();ctx.translate(l.x,l.y);ctx.rotate(l.angle*Math.PI/180)
 ctx.drawImage(l.im,-l.width/2,-l.height/2,l.width,l.height);ctx.restore()
 }
}
function resetFit(){if(!$('#sliders')||!layers.length)return;layers.forEach(l=>Object.assign(l,l.base));selectLayer(0);draw()}
function selectLayer(i){
 selected=i
 $('.fitItems').innerHTML=layers.map((v,k)=>'<div class="row '+(k===i?'current':'')+'">'+btn('layer:'+k,img(v.obj)+'<span>'+esc(v.obj.name)+'</span>')+btn('visibility:'+k,ic(v.visible?'eye':'eye-off',17),'','Toggle '+v.obj.name)+'</div>').join('')
 let l=layers[i]
 $('#sliders').innerHTML=['width','height','angle'].map((name,k)=>'<label>'+['Width','Height','Rotate'][k]+'<input type="range" id="'+name+'" value="'+Math.round(k===2?l.angle:l[name]/l.base[name]*100)+'" min="'+(k===2?-90:20)+'" max="'+(k===2?90:250)+'"></label>').join('')
 $('#sliders').oninput=e=>{let key=e.target.id;l[key]=key==='angle'?+e.target.value:l.base[key]*e.target.value/100;draw()}
}
function toggleLayer(i){layers[i].visible=!layers[i].visible;selectLayer(i);draw()}
function download(){
 const a=document.createElement('a');a.download='WearWise-preview.jpg';a.href=$('#mirror').toDataURL('image/jpeg',.93);a.click()
}
dialog.addEventListener('close',()=>{if(!dialog.open){session=null;layers=[];if($('#mirror'))$('dialog section').replaceChildren()}})
