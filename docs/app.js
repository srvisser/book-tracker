'use strict';
const KEY='mybooks';                      // never rename: it holds the saved lists
const $=i=>document.getElementById(i);
const esc=t=>String(t??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';');
const norm=t=>String(t??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/&/g,' and ').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const LISTS={reading:'Reading now',want:'Want to read',done:'Finished',idea:'Ideas'};
const STORES=['amazon.de','amazon.nl','amazon.com','amazon.co.uk','amazon.com.be','amazon.fr','amazon.es','amazon.it','amazon.ie','amazon.pl','amazon.se','amazon.ca','amazon.com.au'];
const today=()=>{const d=new Date();return new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10)};

/* ---- saved state ---- */
let S={v:1,store:'amazon.de',seeds:[],books:{}},undo=null,canSave=true;
const str=(v,n=200)=>typeof v==='string'||typeof v==='number'?String(v).trim().slice(0,n):'';
function cleanBook(b){
  if(!b||typeof b!=='object'||!str(b.title))return null;
  return{title:str(b.title),author:str(b.author),series:str(b.series),num:str(b.num,8),
    status:Object.hasOwn(LISTS,b.status)?b.status:'want',rating:Math.min(5,Math.max(0,Math.round(+b.rating)||0)),
    done:/^\d{4}-\d\d-\d\d$/.test(b.done)?b.done:'',notes:str(b.notes,4000),cover:Number.isInteger(b.cover)&&b.cover>0?b.cover:0,
    year:Number.isInteger(b.year)?b.year:0,at:+b.at||0,unsure:!!b.unsure,
    lists:Array.isArray(b.lists)?b.lists.slice(0,20).map(l=>({list:str(l?.list,40),tier:str(l?.tier,40),score:+l?.score||0})):[]};
}
function clean(d){
  if(!d||typeof d!=='object'||!d.books||typeof d.books!=='object')return null;
  const books={};
  for(const[k,b]of Object.entries(d.books)){const c=cleanBook(b);if(c&&k!=='__proto__')books[k]=c}
  return{v:1,store:STORES.includes(d.store)?d.store:'amazon.de',seeds:Array.isArray(d.seeds)?d.seeds.map(String):[],books};
}
let damaged=false;
function load(){
  let raw=null;
  try{raw=localStorage.getItem(KEY)}catch{canSave=false}
  if(raw){let c=null;try{c=clean(JSON.parse(raw))}catch{}
    if(c)S=c;else{damaged=true;try{localStorage.setItem(KEY+'-damaged',raw)}catch{}}}
}
function save(){
  try{localStorage.setItem(KEY,JSON.stringify(S));canSave=true}
  catch{canSave=false;toast('This change could not be saved on this device.')}
}
const idFor=b=>{let k=(norm(b.title)+' '+(norm(b.author).split(' ').pop()||'')).trim().replace(/ /g,'-').slice(0,90)||'book',i=k,n=2;while(Object.hasOwn(S.books,i))i=k+'-'+n++;return i};
const last=a=>norm(String(a).split(/,| and /)[0]).split(' ').pop();
const short=t=>norm(t).replace(/^(the|a|an) /,'');
function owned(b){                        // the saved book that a search result is, if any
  const t=short(b.title),a=last(b.author);
  return Object.keys(S.books).find(k=>{const x=S.books[k];
    if(last(x.author)!==a&&!norm(b.author).includes(last(x.author)||'\0'))return false;
    return short(x.title)===t||(b.series&&b.num&&norm(b.series)===norm(x.series)&&b.num===x.num)});
}

/* ---- drawing ---- */
const INKS=[['#ffd23f','#22110e'],['#16324f','#ffe9c9'],['#f28c9c','#3b0d18'],['#0f6e6b','#fff3d6'],['#f5ede1','#a11f10'],['#5a2a6b','#ffd9ec'],['#ff8a3d','#2a1204'],['#2b2b33','#ffd23f'],['#9cc9e8','#10263b'],['#7d1a2b','#ffe3d3']];
const hue=t=>{let h=0;for(const c of t)h=(h*31+c.codePointAt())>>>0;return INKS[h%INKS.length]};
function cover(b,size='M'){
  const[c,i]=hue(b.series||b.title);
  return`<div class="cv" style="background:${c};color:${i}" aria-hidden="true"><b>${esc(b.title)}</b><i>${esc(b.author)}</i>${b.cover?`<img loading="lazy" alt="" src="https://covers.openlibrary.org/b/id/${b.cover}-${size}.jpg?default=false">`:''}</div>`;
}
const buy=b=>`<a class="buy" target="_blank" rel="noopener" href="https://www.${S.store}/s?k=${encodeURIComponent((b.title+' '+b.author).trim())}">Amazon</a>`;
const by=b=>(b.author?`<button class="l" data-a="by" data-kind="author" data-q="${esc(b.author)}">${esc(b.author)}</button>`:'')+
  (b.series?`<p><button class="l" data-a="by" data-kind="series" data-q="${esc(b.series)}">${esc(b.series)}</button>${b.num?' book '+esc(b.num):''}</p>`:'');
const stars=n=>n?`<span class="st" role="img" aria-label="${n} of 5 stars">${'★'.repeat(n)+'☆'.repeat(5-n)}</span>`:'';
const btn=(to,label,cls='')=>`<button class="${cls}" data-a="move" data-to="${to}">${label}</button>`;
const nice=d=>new Date(d+'T12:00').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});
function row(id,showList){
  const b=S.books[id],s=b.status;
  const act=s==='idea'?btn('want','Want to read','go')+btn('done','Finished it'):s==='want'?btn('reading','Start reading','go')+btn('done','Finished it'):s==='reading'?btn('done','Finished','go'):'';
  const info=[showList?LISTS[s]:'',s==='done'&&b.done?'Finished '+nice(b.done):''].filter(Boolean).join(', ');
  return`<li class="r" data-id="${esc(id)}">${cover(b)}<div><button class="t" data-a="open">${esc(b.title)}</button><br>${by(b)}`+
   (info?`<p>${esc(info)}</p>`:'')+(b.rating?stars(b.rating):'')+
   (b.lists.length&&s!=='done'?`<p class="tier">${esc(b.lists.map(l=>l.list+': '+l.tier).join(' · '))}</p>`:'')+
   (b.unsure?'<p class="tier">The cover was hard to read, so check this title.</p>':'')+
   `<div class="acts">${act}${s==='done'?'':buy(b)}${s==='idea'?'<button data-a="drop">Not for me</button>':''}</div></div></li>`;
}
const SORTS={
  best:['Best tiers',(a,b)=>b.lists.length-a.lists.length||avg(b)-avg(a)||cmp(a.title,b.title)],
  recent:['Newest first',(a,b)=>(b.done||'').localeCompare(a.done||'')||b.at-a.at||cmp(a.title,b.title)],
  title:['Title',(a,b)=>cmp(short(a.title),short(b.title))],
  author:['Author',(a,b)=>cmp(last(a.author),last(b.author))||cmp(a.series,b.series)||(+a.num||99)-(+b.num||99)||cmp(a.title,b.title)],
  series:['Series',(a,b)=>!a.series-!b.series||cmp(a.series,b.series)||(+a.num||99)-(+b.num||99)||cmp(a.title,b.title)]};
const cmp=(a,b)=>a.localeCompare(b,'en',{sensitivity:'base',numeric:true}),avg=b=>b.lists.length?b.lists.reduce((n,l)=>n+l.score,0)/b.lists.length:0;
const matches=(b,q,kind='all')=>{const t=norm(kind==='all'?[b.title,b.author,b.series].join(' '):b[kind]);return norm(q).split(' ').every(w=>t.includes(w))};
let tab='want',sorts={want:'recent',done:'recent',idea:'best'},results=[],found=null;
const TABS=['want','done','idea','find'],HASH={want:'want',done:'finished',idea:'ideas',find:'find'};
const ids=s=>Object.keys(S.books).filter(k=>S.books[k].status===s);

function draw(){
  const now=ids('reading').sort((a,b)=>S.books[b].at-S.books[a].at);
  $('now').innerHTML=now.map(id=>{const b=S.books[id];return`<div class="cur" data-id="${esc(id)}">${cover(b,'L')}<div><p>Reading now</p><h2><button class="t" style="font:inherit" data-a="open">${esc(b.title)}</button></h2>${by(b)}<div class="acts">${btn('done','Finished','sun')}${buy(b)}</div></div></div>`}).join('')||'<p>No book on the go. Press Start reading on one from your list.</p>';
  $('tabs').innerHTML=TABS.map(t=>`<button data-a="tab" data-t="${t}" ${t===tab?'aria-current="page"':''}>${{want:'To read',done:'Finished',idea:'Ideas',find:'Search'}[t]}${t==='find'?'':` <small>${ids(t).length}</small>`}</button>`).join('');
  $('lib').hidden=tab==='find';$('find').hidden=tab!=='find';
  if(tab==='find')return drawFind();
  const q=$('filter').value,all=ids(tab),s=sorts[tab];
  $('sort').innerHTML=Object.keys(SORTS).filter(k=>k!=='best'||tab!=='done').map(k=>`<option value="${k}" ${k===s?'selected':''}>${SORTS[k][0]}</option>`).join('');
  const hit=all.filter(k=>matches(S.books[k],q)).sort((a,b)=>SORTS[s][1](S.books[a],S.books[b]));
  document.querySelector('.bar').hidden=!all.length;
  const y=today().slice(0,4),n=all.filter(k=>S.books[k].done.startsWith(y)).length;
  $('libnote').textContent=!all.length?'':q&&!hit.length?'Nothing in this list matches. Try the Search tab.':tab==='idea'?'From the tier lists you saved. The tiers are other people’s opinions.':tab==='done'?`${n} finished in ${y}.`:'';
  let group=null;
  $('list').innerHTML=hit.map(k=>{const b=S.books[k],g=b.series||'Not in a series';let h='';if(s==='series'&&g!==group){group=g;h=`<li class="h">${esc(g)}</li>`}return h+row(k)}).join('')||
   (all.length?'':`<li class="empty">${{want:'<h2>Nothing here yet</h2>Pick something from Ideas, or search for a book you have in mind.',done:'<h2>No finished books yet</h2>Books you mark as finished end up here, with your rating and notes.',idea:'<h2>You’ve been through all the ideas</h2>Search for something new.'}[tab]}</li>`);
}
function drawFind(){
  const q=$('q').value.trim(),kind=document.forms.sf.kind.value;
  const m=q.length>1?Object.keys(S.books).filter(k=>matches(S.books[k],q,kind)).sort((a,b)=>SORTS.author[1](S.books[a],S.books[b])).slice(0,40):[];
  $('mine').hidden=!m.length;$('minel').innerHTML=m.map(k=>row(k,true)).join('');
  $('web').hidden=!found;if(!found)return;
  $('webnote').textContent=found.note;$('more').hidden=!found.more;
  $('webl').innerHTML=results.map((b,i)=>{const o=owned(b);return`<li class="r" data-i="${i}">${cover(b)}<div><b class="t">${esc(b.title)}</b><br>${by(b)}${b.year?`<p>First published ${b.year}</p>`:''}<div class="acts">${o?`<button data-a="open" data-id="${esc(o)}">On your list: ${LISTS[S.books[o].status]}</button>`:btn('want','Want to read','go')+btn('reading','Reading')+btn('done','Finished')}${buy(b)}</div></div></li>`}).join('');
}

/* ---- searching Open Library ---- */
let ctl=null;
const quote=q=>'"'+q.replace(/["\\]/g,' ').trim()+'"';
async function search(page=1){
  const q=$('q').value.trim(),kind=document.forms.sf.kind.value;
  if(!q){$('q').focus();return}
  ctl?.abort();const me=ctl=new AbortController();
  if(page===1)results=[];
  found={note:'Searching…',more:false,page};drawFind();
  const p=new URLSearchParams({fields:'key,title,author_name,first_publish_year,cover_i,series_name,series_position',limit:20,page});
  if(kind==='all')p.set('q',q);else if(kind==='series')p.set('q','series:'+quote(q.replace(/^the /i,'').replace(/ (saga|series|trilogy|quartet)$/i,'')));else p.set(kind,q);
  const slow=setTimeout(()=>me.abort(),20000);
  try{
    const r=await fetch('https://openlibrary.org/search.json?'+p,{signal:me.signal});
    if(!r.ok)throw Error(r.status);
    const d=await r.json();if(me!==ctl)return;
    const got=(Array.isArray(d.docs)?d.docs:[]).map(fromOL).filter(Boolean);
    if(kind==='series')got.sort((a,b)=>(+a.num||999)-(+b.num||999));
    results.push(...got);
    const total=+(d.numFound??d.num_found)||0;
    found={page,more:page*20<total&&got.length>0,note:results.length?`Showing ${results.length} of ${total}, from Open Library.`:kind==='series'?'No series with that name. Try All, or search by author.':'Nothing found. Check the spelling, or add the book by hand.'};
  }catch(e){
    if(me!==ctl)return;
    found={page,more:false,note:navigator.onLine===false?'You’re offline. Your own lists still work.':'The search service didn’t answer. Try again in a moment.'};
  }finally{clearTimeout(slow)}
  drawFind();
}
function fromOL(d){
  const one=v=>Array.isArray(v)?v[0]:v;
  return cleanBook({title:d.title,author:(Array.isArray(d.author_name)?d.author_name:[]).slice(0,2).join(' and '),series:one(d.series_name),num:one(d.series_position),cover:d.cover_i,year:d.first_publish_year,status:'want'});
}

/* ---- changing things ---- */
let tt;
function toast(text,u=null){undo=u;$('toast').hidden=false;$('toast').firstChild.textContent=text;$('toast').lastChild.hidden=!u;clearTimeout(tt);tt=setTimeout(()=>$('toast').hidden=true,6000)}
function change(id,next,text){
  const old=S.books[id]?structuredClone(S.books[id]):null;
  if(next)S.books[id]=next;else delete S.books[id];
  save();draw();if(text&&canSave)toast(text,()=>{if(old)S.books[id]=old;else delete S.books[id];save();draw()});
}
function move(id,b,to){
  const n={...b,status:to,at:Date.now()};
  if(to==='done'&&!n.done)n.done=today();
  change(id,n,{want:'Added to Want to read',reading:'Enjoy the book',done:'Finished. Tap the title to rate it'}[to]);
}
function go(t){tab=t;$('filter').value='';history.replaceState(null,'','#'+HASH[t]);draw();const n=document.querySelector('nav');if(scrollY>n.offsetTop)scrollTo(0,document.querySelector('header').offsetHeight)}
let editing=null;
function openBook(id){
  editing=id;const b=id?S.books[id]:{title:$('q').value.trim(),author:'',series:'',num:'',status:'want',rating:0,done:'',notes:'',lists:[]};
  $('dh').textContent=id?'Edit book':'Add a book';$('d-del').hidden=!id;
  $('dl').textContent=b.lists.map(l=>`${l.list}: ${l.tier}`).join(' · ');
  $('d-status').innerHTML=Object.entries(LISTS).map(([k,v])=>`<option value="${k}">${v}</option>`).join('');
  for(const f of['title','author','series','num','status','rating','done','notes'])$('d-'+f).value=b[f];
  $('dlg').showModal();
}
$('df').addEventListener('submit',e=>{
  e.preventDefault();const v={};for(const f of['title','author','series','num','status','rating','done','notes'])v[f]=$('d-'+f).value;
  const old=editing?S.books[editing]:null,b=cleanBook({...old,...v,at:old&&old.status===v.status?old.at:Date.now(),unsure:false});
  if(!b)return;
  if(b.status==='done'&&!b.done&&old?.status!=='done')b.done=today();
  $('dlg').close();
  if(!old){const o=owned(b);if(o){toast('That book is already on your list.');return}}
  change(editing||idFor(b),b,old?'Saved':'Added to '+LISTS[b.status]);
});
$('d-status').addEventListener('change',e=>{if(e.target.value==='done'&&!$('d-done').value)$('d-done').value=today()});
document.addEventListener('click',e=>{
  const el=e.target.closest('[data-a]');if(!el)return;
  const id=el.dataset.id||el.closest('[data-id]')?.dataset.id,i=el.closest('[data-i]')?.dataset.i,a=el.dataset.a;
  if(a==='tab')go(el.dataset.t);
  else if(a==='move'){if(i!==undefined&&!id){const b=results[i];move(idFor(b),b,el.dataset.to)}else move(id,S.books[id],el.dataset.to)}
  else if(a==='open')openBook(id);
  else if(a==='new')openBook(null);
  else if(a==='close')$('dlg').close();
  else if(a==='del'){$('dlg').close();change(editing,null,'Removed')}
  else if(a==='drop')change(id,null,'Removed from Ideas');
  else if(a==='undo'){$('toast').hidden=true;undo?.()}
  else if(a==='more')search(found.page+1);
  else if(a==='by'){$('q').value=el.dataset.q;document.forms.sf.kind.value=el.dataset.kind;go('find');search()}
  else if(a==='export')backup();
  else if(a==='import')$('file').click();
});
document.addEventListener('error',e=>{if(e.target.matches?.('.cv img'))e.target.remove()},true);
$('filter').addEventListener('input',draw);
$('sort').addEventListener('change',e=>{sorts[tab]=e.target.value;draw()});
$('sf').addEventListener('submit',e=>{e.preventDefault();$('q').blur();search()});
$('sf').addEventListener('input',()=>{ctl?.abort();ctl=null;found=null;results=[];drawFind()});
$('store').innerHTML=STORES.map(s=>`<option>${s}</option>`).join('');
$('store').addEventListener('change',e=>{S.store=e.target.value;save();draw()});
async function backup(){
  const f=new File([JSON.stringify(S,null,1)],`my-books-${today()}.json`,{type:'application/json'});
  if(navigator.canShare?.({files:[f]})&&/iPhone|iPad|Android/.test(navigator.userAgent)){try{await navigator.share({files:[f]});return}catch(e){if(e.name==='AbortError')return}}
  const l=document.createElement('a');l.href=URL.createObjectURL(f);l.download=f.name;l.click();setTimeout(()=>URL.revokeObjectURL(l.href),1e4);
}
$('file').addEventListener('change',async e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return;
  let c=null;try{c=clean(JSON.parse(await f.text()))}catch{}
  if(!c)return toast('That file isn’t a copy of your books.');
  const old=S;S=c;save();$('store').value=S.store;draw();
  if(canSave)toast(`Loaded ${Object.keys(c.books).length} books`,()=>{S=old;save();$('store').value=S.store;draw()});
});
addEventListener('storage',e=>{if(e.key===KEY){load();draw()}});
const route=()=>{tab=TABS.find(t=>'#'+HASH[t]===location.hash)||'want';draw()};
addEventListener('hashchange',route);

/* ---- start ---- */
load();$('store').value=S.store;
if(!location.hash&&!ids('want').length)history.replaceState(null,'','#ideas');
route();
if(damaged)toast('Your saved lists could not be read. Load your last backup.');
fetch('starter-books.json').then(r=>r.ok?r.json():Promise.reject()).then(seed=>{   // each starter book is offered once
  let n=0;const seen=new Set(S.seeds);
  for(const[k,b]of Object.entries(seed)){if(seen.has(k))continue;const c=cleanBook(b);if(c&&!Object.hasOwn(S.books,k)&&!owned(c)){S.books[k]=c;n++}S.seeds.push(k)}
  if(n){save();route()}
}).catch(()=>{});
navigator.storage?.persist?.();
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
