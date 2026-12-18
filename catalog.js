const occasions=['All looks','Casual','Work','Festive','Evening']
const genders=['All styles','Feminine','Masculine']
const categories=['Top','Bottom','Footwear','Accessory','One-piece','Saree','Blouse']
const styles=['Western','Indian','Versatile']
const colors=['Ivory','White','Black','Tan','Brown','Pink','Blue','Navy','Beige','Green','Gold','Burgundy','Red','Orange','Purple','Yellow','Grey','Silver','Other']
const sample=[
['Chikankari kurta',0,'Pink',1,1,'123'],
['Ivory palazzos',1,'Ivory',2,1,'1234'],
['Kolhapuri sandals',2,'Tan',1,0,'134'],
['Tan handbag',3,'Tan',2,1,'124'],
['Sage kurta',0,'Green',1,2,'134'],
['Cream churidar',1,'Ivory',1,2,'134'],
['Leather juttis',2,'Brown',1,2,'34'],
['Classic watch',3,'Brown',2,0,'1234'],
['Oxford shirt',0,'Blue',0,0,'12'],
['Navy trousers',1,'Navy',0,0,'124'],
['Black loafers',2,'Black',0,0,'124'],
['Leather tote',3,'Black',2,1,'12'],
['Forest polo',0,'Green',0,2,'12'],
['Sand chinos',1,'Beige',0,0,'12'],
['White sneakers',2,'White',2,0,'12'],
['Sunglasses',3,'Black',2,0,'1'],
['Wine silk saree',5,'Burgundy',1,1,'34'],
['Silk blouse',6,'Burgundy',1,1,'34'],
['Gold heels',2,'Gold',2,1,'34'],
['Gold clutch',3,'Gold',2,1,'34'],
['Black T-shirt',0,'Black',0,0,'14'],
['Straight jeans',1,'Blue',2,0,'14'],
['Suede loafers',2,'Brown',0,0,'124',1499],
['Gold hoops',3,'Gold',2,1,'1234'],
['Linen shirt',0,'Ivory',0,0,'124'],
['Black trousers',1,'Black',0,0,'124'],
['Floral kurti',0,'White',1,1,'12'],
['Gold jhumkas',3,'Gold',1,1,'34'],
['Indigo kurta',0,'Navy',1,2,'34'],
['Pleated skirt',1,'Ivory',2,1,'134',999],
['White tank',0,'White',0,0,'14',449],
['Black sandals',2,'Black',2,0,'134',799]
].map(([name,cat,color,style,fit,occ,price],id)=>({id,name,cat,color,style,fit,occ,price,url:'assets/i'+id+'.webp'}))
const edits=[
['Rose & Ivory',[0,1,2,3],1,1,'Soft pink embroidery, airy palazzos and warm tan leather.'],
['Sage Ceremony',[4,5,6,7],3,2,'Soft sage and cream keep this festive pairing relaxed.'],
['Blue Hour',[8,9,10,11],2,1,'Crisp shirting and navy tailoring meet polished black leather.'],
['Weekend Greens',[12,13,14,15],1,2,'Deep green and sand with clean white sneakers for easy weekends.'],
['Silk & Gold',[16,17,18,19],4,1,'Gold details pick up the border of this wine silk saree.'],
['Linen Lines',[24,25,10,7],2,2,'Relaxed linen balances the sharp cut of black trousers.'],
['Off Duty',[20,21,14,23],1,1,'A simple black tee and denim with a touch of gold.'],
['Midnight Indigo',[28,5,6,7],4,2,'An indigo kurta and cream churidar for an evening gathering.'],
['Indigo Bloom',[26,21,2,3],1,1,'Tiny blue florals and classic denim tied together with tan leather.']
].map(([name,ids,occ,fit,desc],id)=>({id,name,ids,occ,fit,desc,img:'assets/look'+id+'.webp'}))
function compatible(list,fit=0){
 const fits=new Set(list.filter(Boolean).map(i=>i.fit).concat(fit).filter(Boolean))
 if(fits.size>1)return false
 const [top,bottom,shoe]=list
 if(!top||!shoe)return false
 if(top.cat===5)return bottom?.cat===6&&(bottom.color===top.color||['Gold','Black','Ivory'].includes(bottom.color))&&shoe.style!==0
 if(bottom&&bottom.cat!==1)return false
 if(top.style===1&&bottom?.style===0&&bottom.color==='Black'&&shoe.style===0)return false
 if(top.style===0&&bottom?.style===1)return false
 if(top.style===1&&shoe.style===0&&bottom?.style===1)return false
 if(top.color===bottom?.color&&!['White','Ivory','Black','Navy'].includes(top.color))return false
 let strong=list.filter(Boolean).filter(x=>!['Black','White','Grey','Brown','Beige','Tan','Gold','Silver','Ivory','Navy','Blue'].includes(x.color))
 return new Set(strong.map(x=>x.color)).size<2
}
function matches(items,fit=0,required=null,occ=0){
 let category=n=>items.filter(x=>x.cat===n&&(!fit||!x.fit||x.fit===fit)),results=[]
 let tops=[...category(0),...category(4),...category(5)],pants=category(1),blouses=category(6),shoes=category(2)
 for(let t of tops)for(let b of t.cat===4?[null]:t.cat===5?blouses:pants)for(let s of shoes){
  let pieces=[t,b,s].filter(Boolean)
  if(required&&required.cat===3)pieces.push(required)
  if(required&&!pieces.includes(required)||!compatible([t,b,s,...(required?.cat===3?[required]:[])],fit))continue
  let shared=[...t.occ].filter(n=>(!occ||+n===occ)&&pieces.every(p=>p.occ.includes(n)))
  if(!shared.length)continue
  let score=shared.length*2+(s.style===t.style?3:0)+(b?.style===t.style?2:0)+(pieces.some(p=>p.id>100)?4:0)
  results.push({pieces,score,occ:+shared[0]})
 }
 return results.sort((a,b)=>b.score-a.score)
}
