const $=id=>document.getElementById(id);
let data={title:"",items:[],card:"",holder:"",people:[],photos:[]};
let doc=null,edit=false,dirty=false,saving=false,timer,loaded=false;
const fmt=k=>(k/100).toLocaleString("uk-UA",{maximumFractionDigits:2})+" грн";
const say=t=>$("status").textContent=t;
function shares(){
  const total=data.items.reduce((t,x)=>t+Math.round((+x.sum||0)*100),0);
  const fixed=data.people.reduce((s,p)=>s+(p.amt!==""?Math.round(p.amt*100):0),0);
  const free=data.people.filter(p=>p.amt==="").length;
  const rest=Math.max(total-fixed,0),base=free?Math.floor(rest/free):0;
  let extra=free?rest-base*free:0;
  return {total,base,free,fixed,list:data.people.map(p=>p.amt!==""?Math.round(p.amt*100):base+(extra-->0?1:0))};
}
function calc(){
  const s=shares();
  const parts=data.items.map(x=>fmt(Math.round((+x.sum||0)*100)));
  $("total").textContent=parts.length>1?parts.join(" + ")+" = "+fmt(s.total):"Разом: "+fmt(s.total);
  $("each").textContent=s.free?fmt(s.base)+" з людини":"";
  const paid=s.list.reduce((a,v,i)=>a+(data.people[i].paid?v:0),0);
  let t=data.people.length?"Сплачено "+fmt(paid)+", залишилось "+fmt(Math.max(s.total-paid,0)):"Впишіть суму та кількість людей.";
  if(s.fixed>s.total)t+=". Увага: вписані суми більші за загальну";
  else if(data.people.length&&!s.free&&s.fixed<s.total)t+=". Не розподілено "+fmt(s.total-s.fixed);
  $("sum").textContent=t;
  [...$("people").children].forEach((r,i)=>{
    r.classList.toggle("paid",!!data.people[i].paid);
    r.children[2].placeholder=(s.list[i]/100).toFixed(2).replace(".00","");
  });
}
function el(tag,props){return Object.assign(document.createElement(tag),props)}
function render(){
  for(const k of["title","card","holder"]){$(k).value=data[k];$(k).readOnly=!edit}
  $("count").value=data.people.length||"";$("count").readOnly=!edit;
  document.querySelectorAll(".edit").forEach(e=>e.hidden=!edit);
  $("items").replaceChildren(...data.items.map((it,i)=>{
    const row=el("div",{className:"item"});
    const n=el("input",{value:it.name,placeholder:"Сума "+(i+1),ariaLabel:"За що"});
    n.oninput=()=>{it.name=n.value;changed()};
    const v=el("input",{type:"number",min:0,inputMode:"decimal",value:it.sum,ariaLabel:"Сума, грн"});
    v.oninput=()=>{it.sum=Math.max(+v.value||0,0);changed()};
    const x=el("button",{textContent:"✕",ariaLabel:"Прибрати суму"});
    x.onclick=()=>{data.items.splice(i,1);render();changed()};
    row.append(n,v,x);return row;
  }));
  $("people").replaceChildren(...data.people.map((p,i)=>{
    const row=el("div",{className:"row"});
    const c=el("input",{type:"checkbox",checked:p.paid,disabled:!edit,title:"Сплачено",ariaLabel:"Сплачено"});
    c.onchange=()=>{p.paid=c.checked;changed()};
    const n=el("input",{value:p.name,placeholder:"Людина "+(i+1),readOnly:!edit,ariaLabel:"Ім’я"});
    n.oninput=()=>{p.name=n.value;changed()};
    const a=el("input",{type:"number",min:0,inputMode:"decimal",value:p.amt,readOnly:!edit,ariaLabel:"Сума боргу"});
    a.oninput=()=>{p.amt=a.value===""?"":Math.max(+a.value,0);changed()};
    const x=el("button",{textContent:"✕",ariaLabel:"Прибрати людину",hidden:!edit});
    x.onclick=()=>{data.people.splice(i,1);render();changed()};
    row.append(c,n,a,x);return row;
  }));
  $("photos").replaceChildren(...data.photos.map((id,i)=>{
    const f=el("figure",{}),img=el("img",{src:id,alt:"Чек "+(i+1)});
    img.onclick=()=>{$("zoom").firstElementChild.src=img.src;$("zoom").hidden=false};
    const x=el("button",{textContent:"Видалити",hidden:!edit});
    x.onclick=async()=>{
      if(x.textContent!=="Точно?"){x.textContent="Точно?";return}
      data.photos=data.photos.filter(v=>v!==id);render();changed();
      try{await assets.delete(id)}catch(e){}
    };
    f.append(img,x);return f;
  }));
  if(!edit&&!data.photos.length)$("photos").textContent="Чеків ще немає.";
  calc();
}
function changed(){calc();if(!edit)return;dirty=true;say("Зберігаю…");clearTimeout(timer);timer=setTimeout(save,600)}
async function save(){
  if(saving||!doc)return;
  saving=true;dirty=false;
  try{await doc.set(JSON.parse(JSON.stringify(data)));if(!dirty)say("Збережено")}
  catch(e){say("Не вдалося зберегти: можливо, забагато фото. Видаліть зайві.")}
  saving=false;if(dirty)save();
}
for(const k of["title","card","holder"])$(k).oninput=()=>{data[k]=$(k).value;changed()};
const person=()=>({name:"",amt:"",paid:false});
function addSum(){
  const v=+$("amount").value;
  if(!(v>0))return say("Впишіть суму більшу за нуль.");
  data.items.push({name:$("note").value.trim(),sum:v});
  $("amount").value=$("note").value="";render();changed();
}
$("addsum").onclick=addSum;
$("amount").onkeydown=e=>{if(e.key==="Enter")addSum()};
$("add").onclick=()=>{data.people.push(person());render();changed()};
$("count").onchange=()=>{
  const n=Math.min(Math.max(parseInt($("count").value)||0,0),100);
  while(data.people.length<n)data.people.push(person());
  for(let i=data.people.length-1;i>=0&&data.people.length>n;i--){const p=data.people[i];if(!p.name&&p.amt===""&&!p.paid)data.people.splice(i,1)}
  render();changed();
};
$("copy").onclick=async()=>{
  const v=data.card.replace(/\s/g,"");if(!v)return say("Номер картки ще не вписано.");
  let ok=false;
  try{await navigator.clipboard.writeText(v);ok=true}catch(e){$("card").select();ok=document.execCommand("copy")}
  $("copy").textContent=ok?"Скопійовано":"Виділіть і скопіюйте вручну";
  setTimeout(()=>$("copy").textContent="Скопіювати номер",2000);
};
$("zoom").onclick=()=>$("zoom").hidden=true;
$("file").onchange=async e=>{
  for(const f of[...e.target.files]){
    say("Завантажую фото…");
    try{
      const bmp=await createImageBitmap(f),k=Math.min(1,1600/Math.max(bmp.width,bmp.height));
      const cv=el("canvas",{width:bmp.width*k,height:bmp.height*k});
      cv.getContext("2d").drawImage(bmp,0,0,cv.width,cv.height);
      const blob=await new Promise(r=>cv.toBlob(r,"image/jpeg",.82));
      const up=await assets.upload(blob);
      data.photos.push(up.id);render();changed();
    }catch(err){say("Фото не завантажилось. Спробуйте JPG або PNG.")}
  }
  e.target.value="";
};
render();
const assets={upload:uploadPhoto,delete:deletePhoto};
(async()=>{
  try{
    const saved=await loadBill();
    if(saved)data=Object.assign(data,saved);
    if(saved&&saved.total&&!saved.items)data.items=[{name:"",sum:+saved.total}];
    delete data.total;
    edit=true;doc={set:saveBill};render();say("");
  }catch(e){say("Не вдалося завантажити дані. Оновіть сторінку.")}
})();
