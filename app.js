const $=q=>document.querySelector(q), main=$('main'), dialog=$('dialog')
const esc=s=>String(s).replace(/[&<>"']/g,v=>'&#'+v.charCodeAt(0)+';')
const ic=(n,w=20)=>'<svg width="'+w+'" height="'+w+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[n]+'</svg>'
const btn=(action,body,cls='',title='')=>'<button type="button" data-do="'+action+'" class="'+cls+'" '+(title?'aria-label="'+esc(title)+'" title="'+esc(title)+'"':'')+'>'+body+'</button>'
const select=(values,id,selected)=>'<select id="'+id+'" aria-label="'+id+'">'+values.map((v,i)=>'<option value="'+i+'" '+(i===selected?'selected':'')+'>'+v+'</option>').join('')+'</select>'
const img=x=>'<img alt="'+esc(x.name)+'" src="'+x.url+'">'
const tabs=(set,action,active,names=[])=>'<div class="tabs">'+set.map((n,i)=>btn(action+':'+i,(names[i]?ic(names[i],17):'')+n,i===active?'chosen':'')).join('')+'</div>'
const rupees=n=>'₹'+n.toLocaleString('en-IN')
let state={user:[],owned:[],saved:[],fit:0,samples:true,budget:1500}, page=0, filter=0, audience=0, cat=0, search='', look=edits[0],customSet=[], timer,photo=null,db
const item=id=>sample[id]||state.user.find(x=>x.id===id)
const inventory=()=>[...state.user,...sample.filter(i=>i.price?state.owned.includes(i.id):state.samples)]
const fits=x=>!state.fit||!x.fit||x.fit===state.fit
const key=x=>x.ids.join('-')
const saved=x=>state.saved.some(v=>key(v)===key(x))
function notify(t){clearTimeout(timer);const toast=dialog.open?$('dialog section'):document.body;toast.append($('aside'));$('aside').textContent=t;timer=setTimeout(()=>$('aside').textContent='',3300)}
function close(){document.body.append($('aside'));dialog.close()}
function pop(title,content,wide=''){
 document.body.append($('aside'))
 dialog.className=wide
 $('dialog section').innerHTML='<div class="row head"><h2>'+title+'</h2>'+btn('close',ic('x'),'round','Close')+'</div>'+content
 if(!dialog.open)dialog.showModal()
 dialog.scrollTop=0
}
dialog.addEventListener('click',e=>{if(e.target===dialog)close()})
dialog.addEventListener('cancel',close)
function persist(){
 if(!db){notify('Storage unavailable. Changes will last for this session.');return}
 try{const tx=db.transaction('records','readwrite');tx.objectStore('records').put(state,'wardrobe');tx.onabort=()=>notify('Storage full. Changes are temporary.')}catch{notify('Could not save on this device.')}
}
function init(){
 try{
 const req=indexedDB.open('wearwise-v1',1)
 req.onupgradeneeded=()=>req.result.createObjectStore('records')
 req.onsuccess=()=>{db=req.result;let r=db.transaction('records').objectStore('records').get('wardrobe')
 r.onsuccess=()=>{if(r.result)Object.assign(state,r.result);reset();render()}}
 req.onerror=()=>render()
 }catch{render()}
}
function gallery(){
 let set=edits.filter(x=>state.samples&&fits(x)&&(!filter||x.occ===filter||(filter===3&&[4,7].includes(x.id))))
 if(state.user.length||state.owned.length||!state.samples){
 const userSets=matches(inventory(),state.fit,null,filter).filter(r=>r.pieces.some(p=>p.id>100||p.price)).slice(0,12).map(createLook)
 set=[...set,...userSets]
 }
 return set
}
function createLook({pieces,occ}){
 const ids=pieces.map(p=>p.id)
 return edits.find(e=>key(e)===ids.join('-'))||{name:pieces[0].color+' '+['edit','casual','at work','festive','evening'][occ],occ,ids,desc:'A '+occasions[occ].toLowerCase()+' combination from your wardrobe.'}
}
function reset(){filter=0;customSet=[];look=gallery()[0]}
const pages=['Stylist','Wardrobe','Saved looks','Smart buys']
function render(){
 $('nav').innerHTML=pages.map((label,i)=>btn('page:'+i,ic(['sparkles','shirt','heart','shopping-bag'][i],19)+'<span>'+label+'</span>',page===i?'active':'')).join('')
 $('.add').innerHTML=ic('plus',19)+'Add item'
 $('.avatar').innerHTML=photo?'<img src="'+photo.src+'" alt="">':state.fit===2?ic('user',23):'<img src="assets/profile.webp" alt="">'
 ;[studio,wardrobe,saves,planner][page]()
}
function openPage(i){close();page=i;render();window.scrollTo(0,0)}
const collage=x=>'<div class="collage">'+x.ids.map(id=>img(item(id))).join('')+'</div>'
const cover=x=>x.img?'<img class="model" src="'+x.img+'" alt="'+esc(x.name)+'">':collage(x)
function galleryCards(list,action='choose'){
 return '<div class="gallery">'+list.map((x,i)=>'<article>'+btn(action+':'+i,'<div class="cover">'+cover(x)+'</div><b>'+esc(x.name)+'</b>','lookCard')+(action==='restore'?btn('unsave:'+i,ic('heart'),'round liked','Unsave look'):'')+'</article>').join('')+'</div>'
}
function empty(title,copy,action,label){return '<div class="empty">'+ic('shirt',34)+'<h2>'+title+'</h2><p>'+copy+'</p>'+btn(action,label,'primary')+'</div>'}
let related=[]
function studio(){
 const set=customSet.length?customSet:gallery()
 const pos=set.findIndex(x=>look&&key(x)===key(look))
 const title='<div class="heading row"><h1>Style studio</h1>'+tabs(occasions,'filter',filter,['sparkles','coffee','briefcase-business','flower-2','moon-star'])+'</div>'
 if(!look){main.innerHTML=title+empty('Build your first look','Add a top, bottom and footwear for the same occasion, or a one-piece with footwear.','add','Add a piece')+btn('profile','Wardrobe settings','text');return}
 const liked=saved(look),a=item(look.ids[0])
 related=set.filter(v=>key(v)!==key(look))
 const count=set.length>1&&pos>=0
 main.innerHTML=title+'<section class="stage"><div class="preview">'+cover(look)+
 '<div class="topbar">'+btn('models',ic('user',16)+'<span>'+(look.img?'Model view':'Flat lay')+'</span>'+ic('chevron-down',16),'pill')+btn('expand',ic('maximize',18),'round','Full view')+'</div>'+
 (count?btn('step:-1',ic('chevron-left',23),'round prev','Previous look')+btn('step:1',ic('chevron-right',23),'round next','Next look')+'<div class="counter">'+(pos+1)+' / '+set.length+'</div>':'')+
 '</div><div class="details"><div><div class="row"><div class="tag">'+ic('sparkles',16)+(look.img?'Stylist’s pick':'Your combination')+'</div>'+btn('save',ic('heart',23),'round favorite '+(liked?'liked':''),liked?'Unsave look':'Save look')+'</div>'+
 '<h2>'+esc(look.name)+'</h2><p>'+esc(look.desc)+'</p></div>'+
 '<div class="items">'+look.ids.map((id,i)=>{const v=item(id);return btn('swap:'+i,'<div class="product">'+img(v)+'<span class="swap">'+ic('repeat-2',17)+'</span></div><b>'+esc(v.name)+'</b>','piece','Swap '+v.name)}).join('')+'</div>'+
 '<div class="actions">'+btn('try',ic('camera',21)+'Try on me','primary')+btn('shuffle',ic('shuffle',19)+'Shuffle look','outline')+'</div></div></section>'+
 (related.length?'<div class="row sub"><h2>More looks for you</h2>'+btn('all','View all','text')+'</div>'+galleryCards(related.slice(0,5)):'')
 let focusTab=$('.heading .chosen');if(focusTab)focusTab.parentNode.scrollLeft=focusTab.offsetLeft-focusTab.parentNode.offsetLeft-(focusTab.parentNode.clientWidth-focusTab.clientWidth)/2
 let start
 $('.preview').ontouchstart=e=>start=e.touches[0].clientX
 $('.preview').ontouchend=e=>{let dx=e.changedTouches[0].clientX-start;if(count&&Math.abs(dx)>55)step(dx<0?1:-1)}
}
function step(n){
 let set=customSet.length?customSet:gallery(),i=set.findIndex(x=>key(x)===key(look))
 if(set.length<2){let sets=matches(inventory(),state.fit,null,filter).map(createLook);if(sets.length<2){notify('Add more pieces to unlock another look.');return}customSet=sets.slice(0,20);return step(n)}
 look=set[i===-1?0:(i+n+set.length)%set.length];studio()
}
function productGrid(list,action){
 return '<div class="products">'+list.map(x=>btn(action+':'+x.id,'<div class="product">'+img(x)+'</div><b>'+esc(x.name)+'</b><small>'+categories[x.cat]+(x.id>100?' · Uploaded':'')+'</small>','piece')).join('')+'</div>'
}
function wardrobe(){
 main.innerHTML='<div class="heading row"><h1>My wardrobe</h1>'+btn('profile',ic('sliders-horizontal',18)+'Preferences','outline')+'</div><div class="row controls">'+tabs(['All items',...categories],'cat',cat)+'<label class="search">'+ic('search',19)+'<input placeholder="Search wardrobe" aria-label="Search wardrobe" value="'+esc(search)+'"></label></div><div id="results"></div>'
 $('.search input').oninput=e=>{search=e.target.value;results()};results()
}
function results(){
 let list=inventory().filter(v=>(!cat||v.cat===cat-1)&&[v.name,v.color,styles[v.style]].join(' ').toLowerCase().includes(search.trim().toLowerCase()))
 $('#results').innerHTML=list.length?productGrid(list,'piece'):empty('No items here','Try another category or add a wardrobe photo.','add','Add item')
}
function saves(){main.innerHTML='<div class="heading row"><h1>Saved looks</h1></div>'+(state.saved.length?galleryCards(state.saved,'restore'):empty('Keep the looks you love','Tap the heart on any outfit to find it here.','page:0','Explore looks'))}
function stylePiece(v){
 const sets=matches(inventory(),v.fit||state.fit,v).slice(0,20).map(createLook)
 const curated=edits.filter(e=>e.ids.includes(v.id)&&fits(e)&&state.samples)
 customSet=curated.concat(sets)
 if(!customSet.length)customSet=[{ids:[v.id],name:v.name,occ:0,desc:'Try this piece on its own. Add matching pieces for a complete look.'}]
 filter=0;look=customSet[0];openPage(0)
}
function preferences(model=false){
 pop(model?'Choose your view':'Preferences',
 (model?btn('try',ic('camera')+'Try on my photo','primary full'):'')+
 '<label>Styling preference'+select(genders,'preference',state.fit)+'</label><p>Browse looks on different models. Your wardrobe is always open to all styles.</p>'+
 (!model?'<label class="check"><input type="checkbox" id="samples" '+(state.samples?'checked':'')+'> Include sample wardrobe</label><p>Turn this off to style only your own wardrobe. Saved looks remain available.</p>':'')+
 '<p>Clothes and saved looks stay in this browser. Photo try-on sends selected images to a public AI service only with your approval. Local photos clear on reload.</p>'+
 (photo?btn('forget','Remove my photo','text full'):'')+btn('prefs','Apply preferences','primary full'))
}
let slot=0
function swap(index){
 slot=index;let old=item(look.ids[index]),pool=inventory().filter(x=>x.cat===old.cat&&x.id!==old.id)
 pop('Swap '+categories[old.cat].toLowerCase(),'<p>Replace '+esc(old.name)+' with another piece.</p>'+productGrid(pool,'replace')+btn('add:'+old.cat,ic('plus')+'Add item','outline full'),'wide')
}
function detail(x){
 pop(esc(x.name),'<div class="product large">'+img(x)+'</div><p>'+x.color+' · '+styles[x.style]+' · '+categories[x.cat]+'</p><p>'+[...x.occ].map(v=>occasions[v]).join(' · ')+'</p>'+btn('style:'+x.id,ic('sparkles')+'Style this item','primary full')+(x.id>100?btn('delete:'+x.id,'Delete item','text full'):''))
}
const moneyList=()=>sample.filter(x=>x.price&&fits(x)&&!state.owned.includes(x.id))
function planner(){
 const choices=moneyList(),base=matches(inventory(),state.fit).length
 let plans=[]
 for(let mask=1;mask<2**choices.length;mask++){
 let list=choices.filter((_,i)=>mask&(1<<i)),cost=list.reduce((n,v)=>n+v.price,0)
 let gain=matches([...inventory(),...list],state.fit).length-base
 if(gain&&inventory().some(v=>v.cat!==3))plans.push({list,cost,gain})
 }
 let best=plans.filter(p=>p.cost<=state.budget).sort((a,b)=>b.gain-a.gain||a.cost-b.cost)[0]
 let cheapest=plans.sort((a,b)=>a.cost-b.cost)[0]
 const msg=p=>'<h2>'+rupees(p.cost)+' for '+p.gain+' new looks</h2><p>'+p.list.map(x=>x.name).join(' + ')+'</p>'
 main.innerHTML='<div class="heading row"><h1>Smart buys</h1></div><div class="plan"><label>My budget <strong>'+rupees(state.budget)+'</strong><input aria-label="Budget in rupees" type="range" id="budget" min="0" max="4000" step="50" value="'+state.budget+'"></label><div><div class="tag">'+ic('sparkles')+'Most looks in budget</div>'+(best?msg(best):'<p>No new combinations in this budget.</p>')+'</div><div><div class="tag">Lowest spend</div>'+(cheapest?msg(cheapest):'<p>Add more items for new suggestions.</p>')+'</div></div><p>Your wardrobe makes '+base+' combinations. Estimates count distinct outfits with compatible colours, styles, footwear and occasions. Accessories are optional. Prices are illustrative.</p><div class="buys">'+choices.map(x=>{let g=plans.find(p=>p.list.length===1&&p.list[0]===x);return '<article><div class="product">'+img(x)+'</div><h3>'+x.name+'</h3><p>'+rupees(x.price)+' · '+(g?'+'+g.gain:'0')+' looks</p>'+(g?btn('examples:'+x.id,'See outfits','text full'):'')+btn('buy:'+x.id,'I own this','outline full')+'</article>'}).join('')+'</div>'+ (state.owned.length?btn('undo','Undo last addition','text'):'')
 $('#budget').oninput=e=>{state.budget=+e.target.value;$('.plan strong').textContent=rupees(state.budget)}
 $('#budget').onchange=()=>{persist();planner();$('#budget').focus({preventScroll:true})}
}
