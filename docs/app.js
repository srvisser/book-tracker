'use strict';
const KEY='mybooks';                      // never rename: it holds the saved lists
const $=i=>document.getElementById(i);
const esc=t=>String(t??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';');
const norm=t=>String(t??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/&/g,' and ').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const LISTS={reading:'Reading now',want:'Want to read',done:'Finished',idea:'Ideas'};
const STORES=['amazon.de','amazon.nl','amazon.com','amazon.co.uk','amazon.com.be','amazon.fr','amazon.es','amazon.it','amazon.ie','amazon.pl','amazon.se','amazon.ca','amazon.com.au'];
const find=b=>encodeURIComponent((b.title+' '+b.author.split(' and ')[0]).trim());
const SHOPS=[                             // ids are saved with the prices: never rename them
  {id:'eurobuch',name:'Eurobuch',note:'Compares many shops, new and used',url:b=>'https://www.eurobuch.de/search_results.php?title='+encodeURIComponent(b.title)+'&author='+encodeURIComponent(last(b.author))+(S.ebooks?'':'&doEbooks=0')+(S.audio?'':'&doAudiobooks=0')+({en:'&land=2',de:'&land=1'}[S.lang]||'')},
  {id:'amazon',name:'Amazon',note:'New and used',url:b=>`https://www.${S.store}/s?k=${find(b)}${S.ebooks?'':'&i=stripbooks'}`},
  {id:'thalia',name:'Thalia',note:'New',url:b=>'https://www.thalia.de/suche?sq='+find(b)},
  {id:'hugendubel',name:'Hugendubel',note:'New',url:b=>'https://www.hugendubel.de/de/search?q='+find(b)},
  {id:'genialokal',name:'genialokal',note:'New, through local bookshops',url:b=>'https://www.genialokal.de/Suche/?q='+find(b)},
  {id:'medimops',name:'medimops',note:'Used',url:b=>'https://www.medimops.de/produkte-C0/?fcIsSearch=1&searchparam='+find(b)},
  {id:'booklooker',name:'booklooker',note:'Used, private sellers and shops',url:b=>'https://www.booklooker.de/B%C3%BCcher/Angebote/autor='+encodeURIComponent(last(b.author))+'&titel='+encodeURIComponent(b.title)}];
const LOOKS={                             // name, status bar colour, then header, tabs and page colours for the preview
  shop:['Bookshop','#d12f1c','#d12f1c','#ffd23f','#fff'],covers:['Cover wall','#472a5c','#472a5c','#ff8fab','#1d1326'],
  paper:['Paper','#111111','#fff','#111','#f3f3f3'],arcade:['Arcade','#111111','#ffe600','#ff2e88','#0c0b12']};
function dress(){
  document.documentElement.dataset.look=S.look;document.querySelector('meta[name=theme-color]').content=LOOKS[S.look][1];
  $('looks').innerHTML=Object.entries(LOOKS).map(([k,[n,,h,t,p]])=>`<button type="button" data-a="look" data-l="${k}" aria-pressed="${k===S.look}"><i><span style="background:${h}"></span><span style="background:${t}"></span><span style="background:${p}"></span></i>${n}</button>`).join('');
  $('store').value=S.store;$('ebooks').checked=S.ebooks;$('audio').checked=S.audio;$('lang').value=S.lang;$('browser').value=S.browser;$('langs').innerHTML=langs();
}
const LANGS={en:['English','eng'],de:['German','ger'],nl:['Dutch','dut'],all:['All','']};
const langs=()=>Object.entries(LANGS).map(([k,[n]])=>`<button type="button" class="tog" data-a="lang" data-l="${k}" aria-pressed="${k===S.lang}">${n}</button>`).join('');
const inLang=k=>S.lang==='all'||S.lang===k;
/* From the iPhone Home Screen, iOS opens outside links in a window inside the app. A web app can't ask for "the default browser",
   only for one by name, through the address forms below. Apple doesn't document x-safari-; it needs iOS 17. */
const BROWSERS={chrome:['Chrome',u=>u.replace(/^https:/,'googlechromes:')],safari:['Safari',u=>'x-safari-'+u],
  firefox:['Firefox',u=>'firefox://open-url?url='+encodeURIComponent(u)],edge:['Edge',u=>'microsoft-edge-'+u],app:['Inside this app',null]};
const today=()=>{const d=new Date();return new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10)};

const pool=new Map();                      // cover address -> the picture already loaded
new MutationObserver(l=>{for(const m of l)for(const n of m.addedNodes)if(n.querySelectorAll)for(const i of n.matches('img')?[n]:n.querySelectorAll('.cv img')){
  const h=pool.get(i.src);if(h===i||!i.isConnected)continue;
  if(h&&h.complete&&h.naturalWidth){if(!h.isConnected||!h.offsetParent)i.replaceWith(h)}else pool.set(i.src,i);
}}).observe(document.body,{childList:true,subtree:true});

/* ---- saved state ---- */
let S={v:1,store:'amazon.de',look:'shop',ebooks:false,audio:false,lang:'en',browser:'chrome',seeds:[],hidden:[],books:{}},undo=null,canSave=true;
const str=(v,n=200)=>typeof v==='string'||typeof v==='number'?String(v).trim().slice(0,n):'';
function cleanBook(b){
  if(!b||typeof b!=='object'||!str(b.title))return null;
  return{title:str(b.title),author:str(b.author),series:str(b.series),num:str(b.num,8),
    status:Object.hasOwn(LISTS,b.status)?b.status:'want',rating:Math.min(5,Math.max(0,Math.round(+b.rating)||0)),
    done:/^\d{4}-\d\d-\d\d$/.test(b.done)?b.done:'',notes:str(b.notes,4000),cover:Number.isInteger(b.cover)&&b.cover>0?b.cover:0,
    year:Number.isInteger(b.year)?b.year:0,at:+b.at||0,unsure:!!b.unsure,
    ol:/^OL\d+W$/.test(b.ol)?b.ol:'',prices:cleanPrices(b.prices),
    lists:Array.isArray(b.lists)?b.lists.slice(0,20).map(l=>({list:str(l?.list,40),tier:str(l?.tier,40),score:+l?.score||0})):[]};
}
function cleanPrices(p){
  const o={};
  if(p&&typeof p==='object')for(const s of SHOPS){const v=p[s.id];if(v&&+v.p>0&&+v.p<1e5)o[s.id]={p:+v.p,at:+v.at||0}}
  return o;
}
function clean(d){
  if(!d||typeof d!=='object'||!d.books||typeof d.books!=='object')return null;
  const books={};
  for(const[k,b]of Object.entries(d.books)){const c=cleanBook(b);if(c&&k!=='__proto__')books[k]=c}
  return{v:1,store:STORES.includes(d.store)?d.store:'amazon.de',look:Object.hasOwn(LOOKS,d.look)?d.look:'shop',ebooks:d.ebooks===true,audio:d.audio===true,lang:Object.hasOwn(LANGS,d.lang)?d.lang:'en',browser:Object.hasOwn(BROWSERS,d.browser)?d.browser:'chrome',seeds:Array.isArray(d.seeds)?d.seeds.map(String):[],hidden:Array.isArray(d.hidden)?d.hidden.map(String).slice(0,2000):[],books};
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
const coverUrl=(id,size='M')=>`https://covers.openlibrary.org/b/id/${id}-${size}.jpg?default=false`;
function cover(b,size='M'){
  const[c,i]=hue(b.series||b.title);
  return`<div class="cv" style="background:${c};color:${i}" aria-hidden="true"><b>${esc(b.title)}</b><i>${esc(b.author)}</i>${b.cover?`<img loading="lazy" alt="" src="${coverUrl(b.cover,size)}">`:''}</div>`;
}
const by=b=>(b.author?`<button class="l" data-a="by" data-kind="author" data-q="${esc(b.author)}">${esc(b.author)}</button>`:'')+
  (b.series?`<p><button class="l" data-a="by" data-kind="series" data-q="${esc(b.series)}">${esc(b.series)}</button>${b.num?' book '+esc(b.num):''}</p>`:'');
const stars=n=>n?`<span class="st" role="img" aria-label="${n} of 5 stars">${'★'.repeat(n)+'☆'.repeat(5-n)}</span>`:'';
const btn=(to,label,cls='')=>`<button class="${cls}" data-a="move" data-to="${to}">${label}</button>`;
const avg=b=>{const l=b.lists.filter(x=>x.score>0);return l.length?l.reduce((n,x)=>n+x.score,0)/l.length:0};
const online=b=>b.ol&&Object.hasOwn(R,b.ol)?R[b.ol]:null;
function rates(b){
  const o=online(b),t=avg(b),p=[];
  if(t)p.push(`Tier lists <b>${t.toFixed(1)}</b> (${b.lists.filter(x=>x.score>0).length})`);
  if(o?.c)p.push(`Open Library <b>${o.a.toFixed(1)}</b> (${o.c.toLocaleString('en-GB')})`);
  return p.length?`<p class="rt">${p.join(' · ')}</p>`:'';
}
const nice=d=>new Date(d+'T12:00').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});
function row(id,showList){
  const b=S.books[id],s=b.status;
  const act=s==='idea'?btn('want','Want to read','go')+btn('done','Finished it'):s==='want'?btn('reading','Start reading','go')+btn('done','Finished it'):s==='reading'?btn('done','Finished','go'):'';
  const info=[showList?LISTS[s]:'',s==='done'&&b.done?'Finished '+nice(b.done):''].filter(Boolean).join(', ');
  return`<li class="r" data-id="${esc(id)}">${cover(b)}<div><button class="t" data-a="open">${esc(b.title)}</button><br>${by(b)}`+
   (info?`<p>${esc(info)}</p>`:'')+(b.rating?stars(b.rating):'')+
   (s==='done'?'':rates(b))+
   (b.unsure?'<p class="tier">The cover was hard to read, so check this title.</p>':'')+
   `<div class="acts">${act}${s==='idea'?'<button data-a="drop">Not for me</button>':''}</div></div></li>`;
}
const SORTS={
  best:['Best tiers',(a,b)=>b.lists.length-a.lists.length||avg(b)-avg(a)||cmp(a.title,b.title)],
  online:['Online rating',(a,b)=>fair(b)-fair(a)||cmp(a.title,b.title)],
  recent:['Newest first',(a,b)=>(b.done||'').localeCompare(a.done||'')||b.at-a.at||cmp(a.title,b.title)],
  title:['Title',(a,b)=>cmp(short(a.title),short(b.title))],
  author:['Author',(a,b)=>cmp(last(a.author),last(b.author))||cmp(a.series,b.series)||(+a.num||99)-(+b.num||99)||cmp(a.title,b.title)],
  series:['Series',(a,b)=>!a.series-!b.series||cmp(a.series,b.series)||(+a.num||99)-(+b.num||99)||cmp(a.title,b.title)]};
const cmp=(a,b)=>a.localeCompare(b,'en',{sensitivity:'base',numeric:true});
const fair=b=>{const o=online(b);return o?.c?(o.a*o.c+3.7*20)/(o.c+20):0};   // few votes count for less
const matches=(b,q,kind='all')=>{const t=norm(kind==='all'?[b.title,b.author,b.series].join(' '):b[kind]);return norm(q).split(' ').every(w=>t.includes(w))};
let tab='want',sorts={want:'recent',done:'recent',idea:'best'},results=[],found=null;
const TABS=['want','done','idea','find'],HASH={want:'want',done:'finished',idea:'ideas',find:'find'};
const ids=s=>Object.keys(S.books).filter(k=>S.books[k].status===s);


/* ---- suggestions: books in none of the lists ---- */
const SUBJECT={LitRPG:['litrpg',1],Fantasy:['fantasy fiction',40],'Science fiction':['science fiction',60],Horror:['horror',30],Thriller:['thrillers',30],Cosy:['cozy fantasy',3],Classics:['classic literature',30]};
let SUG=[],src='lists',cat='All',live={};   // live: category -> {books, page, note, more}
const tag=b=>norm(b.title)+'|'+last(b.author);
const fresh=b=>!owned(b)&&!S.hidden.includes(tag(b));
function taste(){                         // what you like, by series, author and title
  const t=new Map();
  for(const b of Object.values(S.books)){
    const w=b.status==='reading'?4:b.status==='want'?2:b.status==='done'?[2,-4,-2,1,4,6][b.rating]:0;
    if(w)for(const k of new Set([b.series,b.author,b.title].filter(Boolean).map(norm))){const o=t.get(k);if(!o||Math.abs(w)>Math.abs(o.w))t.set(k,{w,b})}
  }
  return t;
}
function suggestions(){
  const t=taste(),seen=new Set(),q=$('filter').value;
  const out=SUG.filter(b=>(cat==='All'||b.cats.includes(cat))&&fresh(b)&&matches(b,q)).map(b=>{
    const hits=[...b.like,b.author,b.series].map(k=>t.get(norm(k))).filter(Boolean),best=hits.filter(h=>h.w>0).sort((x,y)=>y.w-x.w)[0];
    return{b,n:hits.reduce((n,h)=>n+h.w,0),why:b.why+'.',because:best?`Because ${{reading:'you’re reading',want:'you want to read',done:'you finished'}[best.b.status]} ${best.b.title}`:''};
  }).sort((x,y)=>y.n-x.n||fair(y.b)-fair(x.b)||cmp(x.b.title,y.b.title));
  out.forEach(x=>seen.add(tag(x.b)));
  for(const b of live[cat]?.books||[])if(!seen.has(tag(b))&&fresh(b)&&matches(b,q)){seen.add(tag(b));out.push({b,n:0,why:'Well rated by Open Library readers.',because:''})}
  return out;
}
let shown=[];
function drawNew(){
  shown=suggestions();
  $('cats').innerHTML=['All','LitRPG','Fantasy','Science fiction','Horror','Funny','Thriller','Cosy','Classics'].map(c=>`<button data-a="cat" data-c="${c}" aria-pressed="${c===cat}">${c}</button>`).join('');
  const L=live[cat];
  $('libnote').textContent=L?.note||'Books in none of your lists. The order follows what you read, save and rate.';
  $('list').innerHTML=shown.map((x,i)=>{const b=x.b;return`<li class="r" data-s="${i}">${cover(b)}<div><button class="t" data-a="peeks">${esc(b.title)}</button><br>${by(b)}<p class="why">${esc(x.why)}</p>${x.because?`<p class="tier">${esc(x.because)}</p>`:''}${rates(b)}<div class="acts">${btn('want','Want to read','go')}${btn('done','Finished it')}<button data-a="hide">Not for me</button></div></div></li>`}).join('')||`<li class="empty">Nothing left here. Try another category${SUBJECT[cat]?' or find more below':''}.</li>`;
  $('live').hidden=!SUBJECT[cat]||L?.more===false;$('live').disabled=!!L?.busy;$('live').textContent=L?.busy?'Searching…':`Find more ${cat==='LitRPG'?cat:cat.toLowerCase()} books`;
}
async function findLive(){
  const c=cat,L=live[c]??={books:[],page:0,note:'',more:true};if(L.busy)return;
  L.busy=true;L.note='';drawNew();const[s,min]=SUBJECT[c];
  try{
    const have=new Set([...SUG,...L.books].map(tag));let got=0;
    for(let n=0;n<3&&got<8&&L.more;n++){      // skip pages where you already have nearly everything
      const d=await getJSON('https://openlibrary.org/search.json?'+new URLSearchParams({q:`subject:"${s}" ratings_count:[${min} TO *]${S.lang==='all'?'':' language:'+LANGS[S.lang][1]}`,sort:'rating',limit:30,page:L.page+1,fields:FIELDS}));
      L.page++;L.more=L.page*30<(+d.numFound||0);
      for(const b of(d.docs||[]).map(fromOL))if(b&&/\p{Script=Latin}|\d/u.test(b.title)&&fresh(b)&&!have.has(tag(b))){have.add(tag(b));L.books.push(b);got++}
    }
    if(!got)L.note='No more well rated books found in this category.';
    keepRates();
  }catch{L.note='The search service didn’t answer. Try again in a moment.'}
  L.busy=false;if(tab==='idea'&&src==='new')draw();
}

function draw(){
  const now=ids('reading').sort((a,b)=>S.books[b].at-S.books[a].at);
  $('now').innerHTML=now.map(id=>{const b=S.books[id];return`<div class="cur" data-id="${esc(id)}">${cover(b)}<div><p>Reading now</p><h2><button class="t" style="font:inherit" data-a="open">${esc(b.title)}</button></h2><div class="by">${esc(b.author)}</div></div>${btn('done','Finished','sun')}</div>`}).join('')||'<p>No book on the go. Press Start reading on one from your list.</p>';
  $('tabs').innerHTML=TABS.map(t=>`<button data-a="tab" data-t="${t}" ${t===tab?'aria-current="page"':''}>${{want:'To read',done:'Finished',idea:'Ideas',find:'Search'}[t]}${t==='find'?'':` <small>${ids(t).length}</small>`}</button>`).join('');
  $('lib').hidden=tab==='find';$('find').hidden=tab!=='find';
  if(tab==='find')return drawFind();
  const isNew=tab==='idea'&&src==='new';
  $('src').hidden=tab!=='idea';$('cats').hidden=!isNew;$('live').hidden=true;$('sort').hidden=isNew;
  for(const e of $('src').children)e.setAttribute('aria-pressed',e.dataset.s===src);
  if(isNew){document.querySelector('.bar').hidden=false;return drawNew()}
  const q=$('filter').value,all=ids(tab),s=sorts[tab];
  $('sort').innerHTML=Object.keys(SORTS).filter(k=>k!=='best'||tab!=='done').map(k=>`<option value="${k}" ${k===s?'selected':''}>${SORTS[k][0]}</option>`).join('');
  const hit=all.filter(k=>matches(S.books[k],q)).sort((a,b)=>SORTS[s][1](S.books[a],S.books[b]));
  document.querySelector('.bar').hidden=!all.length;
  const y=today().slice(0,4),n=all.filter(k=>S.books[k].done.startsWith(y)).length;
  $('libnote').textContent=!all.length?'':q&&!hit.length?'Nothing in this list matches. Try the Search tab.':tab==='idea'?'Ratings are out of 5, with the number of lists or votes behind them. Tap a title for prices and the library.':tab==='done'?`${n} finished in ${y}.`:'';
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
  $('webl').innerHTML=results.map((b,i)=>{const o=owned(b);return`<li class="r" data-i="${i}">${cover(b)}<div><button class="t" data-a="peek">${esc(b.title)}</button><br>${b.local?`<p>${LANGS[S.lang][0]}: ${esc(b.local)}</p>`:''}${by(b)}${b.year?`<p>First published ${b.year}</p>`:''}${rates(b)}<div class="acts">${o?`<button data-a="open" data-id="${esc(o)}">On your list: ${LISTS[S.books[o].status]}</button>`:btn('want','Want to read','go')+btn('reading','Reading')+btn('done','Finished')}</div></div></li>`}).join('');
}

/* ---- searching Open Library ---- */
const FIELDS='key,title,author_name,first_publish_year,cover_i,series_name,series_position,ratings_average,ratings_count';
let ctl=null;
const quote=q=>'"'+q.replace(/["\\]/g,' ').trim()+'"';
async function search(page=1){
  const q=$('q').value.trim(),kind=document.forms.sf.kind.value;
  if(!q){$('q').focus();return}
  ctl?.abort();const me=ctl=new AbortController();
  if(page===1)results=[];
  found={note:'Searching…',more:false,page};drawFind();
  const p=new URLSearchParams({fields:FIELDS,limit:20,page});
  if(kind==='all')p.set('q',q);else if(kind==='series')p.set('q','series:'+quote(q.replace(/^the /i,'').replace(/ (saga|series|trilogy|quartet)$/i,'')));else p.set(kind,q);
  const L=LANGS[S.lang][1];
  if(L){p.set('q',((p.get('q')||'')+' language:'+L).trim());p.set('fields',FIELDS+',editions,editions.title');p.set('lang',S.lang)}
  const slow=setTimeout(()=>me.abort(),20000);
  try{
    const ask=async()=>{const r=await fetch('https://openlibrary.org/search.json?'+p,{signal:me.signal});if(!r.ok)throw Error(r.status);return r.json()};
    const d=await ask().catch(async e=>{if(me.signal.aborted)throw e;await new Promise(r=>setTimeout(r,1200));return ask()});   // it now and then drops a request
    if(me!==ctl)return;
    const got=(Array.isArray(d.docs)?d.docs:[]).map(x=>{const b=fromOL(x),t=str(x.editions?.docs?.[0]?.title);if(b&&L&&t&&short(t)!==short(b.title)){if(S.lang!=='en')b.local=t;else if(!/\p{Script=Latin}/u.test(b.title))b.title=t}return b}).filter(Boolean);
    if(kind==='series')got.sort((a,b)=>(+a.num||999)-(+b.num||999));
    results.push(...got);
    const total=+(d.numFound??d.num_found)||0;
    found={page,more:page*20<total&&got.length>0,note:results.length?`Showing ${results.length} of ${total}, from Open Library.${L?` Only books listed in ${LANGS[S.lang][0]}. Some books have no language noted: choose All to see those too.`:''}`:L?`Nothing found in ${LANGS[S.lang][0]}. Choose All to search every language.`:kind==='series'?'No series with that name. Try All, or search by author.':'Nothing found. Check the spelling, or add the book by hand.'};
  }catch(e){
    if(me!==ctl)return;
    found={page,more:false,note:navigator.onLine===false?'You’re offline. Your own lists still work.':'The search service didn’t answer. Try again in a moment.'};
  }finally{clearTimeout(slow)}
  drawFind();
}
function fromOL(d){
  const one=v=>Array.isArray(v)?v[0]:v;
  const ol=String(d.key||'').split('/').pop();
  rate(ol,d);
  return cleanBook({ol,title:d.title,author:(Array.isArray(d.author_name)?d.author_name:[]).slice(0,2).join(' and '),series:one(d.series_name),num:one(d.series_position),cover:d.cover_i,year:d.first_publish_year,status:'want'});
}

/* ---- ratings from Open Library, kept for a week ---- */
let R={};const RKEY='mybooks-ratings',WEEK=6048e5;
try{for(const[k,v]of Object.entries(JSON.parse(localStorage.getItem(RKEY))||{}))if(/^OL\d+W$/.test(k)&&v&&Number.isFinite(v.a)&&Number.isFinite(v.c))R[k]={a:v.a,c:v.c,t:+v.t||0}}catch{}
function rate(ol,d){if(/^OL\d+W$/.test(ol))R[ol]={a:Math.min(5,Math.max(0,+d.ratings_average||0)),c:Math.max(0,Math.round(+d.ratings_count)||0),t:Date.now()}}
const keepRates=()=>{try{localStorage.setItem(RKEY,JSON.stringify(R))}catch{}};
async function getJSON(u,ms=20000){
  const c=new AbortController(),t=setTimeout(()=>c.abort(),ms);
  try{const r=await fetch(u,{signal:c.signal});if(!r.ok)throw Error(r.status);return await r.json()}finally{clearTimeout(t)}
}
let rating=false,again=false;
async function freshRates(){
  if(rating){again=true;return}
  const old=[...Object.values(S.books),...SUG].map(b=>b.ol).filter(k=>k&&!(Object.hasOwn(R,k)&&Date.now()-R[k].t<WEEK));
  if(!old.length)return;
  rating=true;
  try{
    for(let i=0;i<old.length;i+=50){
      const part=old.slice(i,i+50);
      const d=await getJSON('https://openlibrary.org/search.json?'+new URLSearchParams({q:`key:(${part.map(k=>`"/works/${k}"`).join(' OR ')})`,fields:'key,ratings_average,ratings_count',limit:100}));
      for(const k of part)rate(k,{});                       // not returned: no rating
      for(const x of d.docs||[])rate(String(x.key).split('/').pop(),x);
      keepRates();if(tab!=='find')draw();
    }
  }catch{}                                                  // the tier lists still show; it tries again next time
  rating=false;if(again){again=false;freshRates()}
}

/* ---- details page ---- */
let view=null,looked=new Map();
const viewed=()=>view&&(view.id?S.books[view.id]:view.b);
const money=n=>n.toLocaleString('de-DE',{style:'currency',currency:'EUR'});
const same=(b,title,by)=>{const t=short(b.title),x=short(title),a=last(b.author);return(x===t||x.startsWith(t+' ')&&/[:(–-]/.test(String(title).slice(b.title.length-2)))&&(!a||norm(by).split(' ').includes(a))};
function show(v){view=v;drawDetail();if(!$('det').open)$('det').showModal();$('det').scrollTop=0;lookUp(viewed())}
function drawDetail(){
  const b=viewed();if(!b){$('det').close();return}
  const id=view.id,s=b.status,o=online(b),L=looked.get(keyOf(b))||{};
  const acts=!id?btn('want','Want to read','go')+btn('reading','Reading')+btn('done','Finished'):
    s==='reading'?btn('done','Finished','go')+btn('want','Back to To read'):s==='done'?btn('reading','Read again'):btn('want','Want to read',s==='idea'?'go':'')+btn('reading','Start reading',s==='want'?'go':'')+btn('done','Finished it')+(s==='idea'?'<button data-a="drop">Not for me</button>':'');
  const no=!id&&view.sug?'<button data-a="hide">Not for me</button>':'';
  const jot=view.jot||Object.keys(b.prices).length>0,best=Math.min(...Object.values(b.prices).map(x=>x.p));
  $('dt').innerHTML=`<div class="top"><div class="bk"><button data-a="shut">Close</button>${id?'<button data-a="edit">Edit</button>':''}</div>
  <div class="hd">${cover(b,'L')}<div><h2 id="dt-h">${esc(b.title)}</h2>${by(b)}${id?`<p>${LISTS[s]}${s==='done'&&b.done?', '+nice(b.done):''}</p>`:''}</div></div></div>
  <div class="in"><div class="acts">${s==='want'&&id?acts.replace(/<button class="" data-a="move" data-to="want">.*?<\/button>/,''):acts}${no}</div>
  ${b.rating||b.notes?`<h3>Your notes</h3>${stars(b.rating)}<p style="white-space:pre-wrap;margin:4px 0">${esc(b.notes)}</p>`:''}
  <h3>Ratings</h3>
  ${o?.c?`<div class="o"><div><a target="_blank" rel="noopener" href="https://openlibrary.org/works/${b.ol}">Open Library</a><p>${o.c.toLocaleString('en-GB')} votes</p></div><strong>${o.a.toFixed(1)} / 5</strong></div>`:''}
  ${(L.apple||[]).filter(x=>x.votes).slice(0,1).map(x=>`<div class="o"><div><a target="_blank" rel="noopener" href="${esc(x.url)}">Apple Books</a><p>${x.votes.toLocaleString('en-GB')} votes in Germany</p></div><strong>${x.stars.toFixed(1)} / 5</strong></div>`).join('')}
  ${b.lists.map(l=>`<div class="o"><div>${esc(l.list==='mike'?'mike’s tier list':l.list+' tier list')}<p>Tier: ${esc(l.tier)}</p></div>${l.score>0?`<strong>${l.score.toFixed(1)} / 5</strong>`:''}</div>`).join('')}
  <div class="o"><div><a target="_blank" rel="noopener" href="https://www.goodreads.com/search?q=${find(b)}">Goodreads</a><p>Opens the ratings and reviews there</p></div></div>
  ${b.lists.length?'<p class="note">Tiers without a printed score are turned into one: the top tier is 5.</p>':''}
  <h3>Language</h3><div class="acts" style="margin-top:10px">${langs()}</div>
  <h3>Borrow in Berlin</h3>
  <div class="o"><div><a target="_blank" rel="noopener" data-a="voebb" href="https://www.voebb.de/aDISWeb/app?service=direct/0/Home/$DirectLink&amp;sp=SPROD00">Printed book, VÖBB catalogue</a><p>Copies the title, so you can paste it into the search there</p></div></div>
  <div class="acts">${[['audio','Audiobooks'],['ebooks','E-books']].map(([k,n])=>`<button class="tog" data-a="kind" data-k="${k}" aria-pressed="${S[k]}">${n}</button>`).join('')}</div>
  ${!S.audio&&!S.ebooks?'<p class="note">Printed books only. Switch these on to see what the library has to download.</p>':L.lib?L.lib.filter(x=>(x.audio?S.audio:S.ebooks)&&inLang(x.code)).slice(0,6).map(x=>`<div class="o"><div><a target="_blank" rel="noopener" href="https://voebb.overdrive.com/media/${x.id}">${esc(x.kind)}, ${esc(x.lang)}</a><p>${esc(x.copies)}</p></div><strong>${x.now?'Available':x.wait?'~'+x.wait+' days':'On loan'}</strong></div>`).join('')||`<p class="note">No ${S.lang==='all'?'':LANGS[S.lang][0]+' '}${kinds('or')} in the library’s Libby app.</p>`:`<p class="note">${L.libFail?'The library’s Libby service didn’t answer.':`Checking for ${kinds('and')}…`}</p>`}
  <h3>Buy</h3>
  ${(S.ebooks&&inLang('en')?L.apple||[]:[]).slice(0,3).map(x=>`<div class="o"><div><a target="_blank" rel="noopener" href="${esc(x.url)}">Apple Books e-book</a><p>${esc(x.title)}, price just now</p></div><strong>${esc(x.price)}</strong></div>`).join('')}
  ${inLang('de')?`<h4>New in German</h4>
  ${L.de?L.de.map(x=>`<div class="o"><div><a target="_blank" rel="noopener" href="${isbnUrl(x.isbn)}">${esc(x.title)}</a><p>${esc([x.form,x.pub].filter(Boolean).join(', '))}. ${x.year>YEAR?'Announced for '+x.year:x.year>=YEAR-2?'Published '+x.year:'Price from '+x.year+', may be higher or sold out now'}</p></div><strong>${money(x.p)}</strong></div>`).join('')||'<p class="note">No German printed edition with a price found.</p>':`<p class="note">${L.deFail?'The German National Library didn’t answer.':'Looking up prices…'}</p>`}
  ${L.de?.length?'<p class="note">The publisher’s price for a new copy, from the German National Library. New German books cost the same in every shop. Tap one for used copies.</p>':''}`:''}
  ${(L.en||[]).some(x=>inLang(x.l))?'<h4>Compare one edition</h4>':''}
  ${(L.en||[]).filter(x=>inLang(x.l)).map(x=>`<div class="o"><div><a target="_blank" rel="noopener" href="${isbnUrl(x.isbn)}">${esc(x.form)}, compare shops</a><p>${esc([x.title,x.pub,x.year].filter(Boolean).join(', '))}</p></div></div>`).join('')}
  <h4>Shops</h4>
  ${SHOPS.map(x=>{const p=b.prices[x.id];return`<div class="o"><div><a target="_blank" rel="noopener" href="${esc(x.url(b))}">${x.name}</a>${p&&p.p===best&&Object.keys(b.prices).length>1?'<span class="low">Cheapest noted</span>':''}<p>${x.note}${p?'. You noted this on '+nice(day(p.at)):''}</p></div>${id&&(jot||p)?`<input id="p-${x.id}" data-shop="${x.id}" inputmode="decimal" maxlength="9" placeholder="€" aria-label="Price at ${x.name} in euros" value="${p?p.p.toFixed(2).replace('.',','):''}">`:''}</div>`}).join('')}
  ${id&&!jot?'<div class="acts"><button data-a="jot">Write down a price</button></div>':''}
  <p class="note">These shops don’t let other apps read their prices, so tap one to see it there.</p></div>`;
}
const YEAR=new Date().getFullYear();
const kinds=w=>[S.audio&&'audiobooks',S.ebooks&&'e-books'].filter(Boolean).join(` ${w} `);
const isbnUrl=i=>`https://www.eurobuch.de/buch/isbn/${i}.html`;
/* ---- printed editions: German prices from the National Library, English ones from Open Library ---- */
const dnb=q=>dnbOnce(q).catch(()=>new Promise(r=>setTimeout(r,1500)).then(()=>dnbOnce(q)));   // it now and then drops a request
async function dnbOnce(query){
  const c=new AbortController(),t=setTimeout(()=>c.abort(),20000);
  try{
    const r=await fetch('https://services.dnb.de/sru/dnb?'+new URLSearchParams({version:'1.1',operation:'searchRetrieve',recordSchema:'MARC21-xml',maximumRecords:30,query}),{signal:c.signal});
    if(!r.ok)throw Error(r.status);
    const x=new DOMParser().parseFromString(await r.text(),'text/xml'),all=(n,t)=>[...n.getElementsByTagNameNS('*',t)];
    if(!all(x,'numberOfRecords').length)throw Error('no answer');
    return all(x,'record').filter(n=>n.namespaceURI.includes('MARC21')).map(n=>{
      const f=all(n,'datafield'),g=(tag,code)=>f.filter(e=>e.getAttribute('tag')===tag).flatMap(e=>all(e,'subfield').filter(s=>s.getAttribute('code')===code).map(s=>s.textContent.replace(/[\x98\x9c]/g,'').trim()));
      const price=g('020','c').find(v=>/EUR/.test(v))||'',m=price.match(/EUR ([\d.]+) \(DE\)/)||price.match(/EUR ([\d.]+)(?! \()/),how=price.split(' : ')[0];
      return{title:(g('245','p').pop()||g('245','a')[0]||'').split(' : ')[0],orig:g('240','a')[0]||'',paper:g('338','b').includes('nc'),p:m?+m[1]:0,isbn:g('020','a').find(v=>/^97[89]\d{10}$/.test(v)),
        year:+(g('264','c').join(' ').match(/\d{4}/)||[0])[0],pub:str(g('264','b')[0],40),lang:g('041','a')[0],form:/brosch|kart|^tb/i.test(how)?'Paperback':/fest|^gb|^pp|gewebe|geb/i.test(how)?'Hardcover':''}});
  }finally{clearTimeout(t)}
}
async function german(b){
  const who=last(b.author),q=t=>t.replace(/["\\*?]/g,' ').trim(),and=(who?` and per="${who}"`:'')+' and mat=books',want=short(b.title);
  const good=(l,names)=>l.filter(x=>x.paper&&x.p&&x.isbn&&x.lang==='ger'&&(names.has(short(x.orig))||names.has(short(x.title)))),one=new Set([want]);
  let l=good(await dnb(`tst="${q(b.title)}"${and}`),one);
  if(!l.length)l=good(await dnb(`tit="${q(b.title)}"${and}`),one);
  const names=[...new Set(l.map(x=>x.title))].filter(t=>short(t)!==want).slice(0,3);
  if(names.length)l.push(...good(await dnb(`(${names.map(t=>`tit="${q(t)}"`).join(' or ')})${and}`).catch(()=>[]),new Set(names.map(short))));
  const seen=new Set();
  return l.filter(x=>x.year>=YEAR-15&&!seen.has(x.isbn)&&seen.add(x.isbn)).sort((x,y)=>y.year-x.year||x.p-y.p).slice(0,4);
}
async function editionsOf(ol){                              // the newest paperback and hardcover in English and in Dutch
  const d=await getJSON(`https://openlibrary.org/works/${ol}/editions.json?limit=100`),got={};
  for(const e of d.entries||[]){
    const f=str(e.physical_format).toLowerCase(),form=/library|audio|electronic|e-?book|kindle|large/.test(f)?'':/paper|softcover/.test(f)?'paperback':/hard/.test(f)?'hardcover':'';
    const isbn=(e.isbn_13||[]).map(v=>String(v).replace(/-/g,'')).find(v=>/^97[89]\d{10}$/.test(v)),year=+(String(e.publish_date).match(/\d{4}/)||[0])[0];
    const l=['en','nl'].find(k=>(k==='en'?/^978[01]/:/^9789[04]/).test(isbn)&&(e.languages||[]).some(x=>x.key==='/languages/'+LANGS[k][1])),k=l+form;
    if(!form||!isbn||!l||got[k]?.year>=year)continue;
    got[k]={l,form:LANGS[l][0]+' '+form,isbn,year,title:str(e.title,80),pub:str(e.publishers?.[0],40)};
  }
  return['enpaperback','enhardcover','nlpaperback','nlhardcover'].map(k=>got[k]).filter(Boolean);
}
function askGerman(b){                                      // only when German books are shown
  const L=looked.get(keyOf(b));if(!inLang('de')||!L||L.de||L.deBusy)return;
  L.deBusy=true;L.deFail=false;
  german(b).then(de=>patch(b,{de,deBusy:false})).catch(()=>patch(b,{deFail:true,deBusy:false}));
}
const day=t=>{const d=new Date(t);return new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10)};
const keyOf=b=>norm(b.title)+'|'+norm(b.author);
const patch=(b,o)=>{const k=keyOf(b);looked.set(k,{...looked.get(k),...o});const v=viewed();if(v&&keyOf(v)===k&&$('det').open&&!document.activeElement?.dataset?.shop)drawDetail()};
function lookUp(b){
  const had=looked.get(keyOf(b));
  if(had&&Date.now()-had.t<6e5&&!had.libFail){askGerman(b);return}
  looked.set(keyOf(b),{t:Date.now()});askGerman(b);drawDetail();
  const known=b.ol,editions=ol=>editionsOf(ol).then(en=>patch(b,{en})).catch(()=>{});if(b.ol)editions(b.ol);
  getJSON('https://thunder.api.overdrive.com/v2/libraries/voebb/media?perPage=24&query='+find(b)).then(d=>{
    const lib=(d.items||[]).filter(i=>/^\d+$/.test(i.id)&&same(b,i.title,i.firstCreatorName)).map(i=>({id:i.id,audio:i.type?.id==='audiobook',kind:i.type?.id==='audiobook'?'Audiobook':str(i.type?.name,30)||'E-book',lang:str(i.languages?.[0]?.name,30).split(';')[0]||'unknown language',code:i.languages?.[0]?.id,
      now:!!i.isAvailable,wait:Math.max(0,Math.round(+i.estimatedWaitDays)||0),copies:`${+i.ownedCopies||0} ${+i.ownedCopies===1?'copy':'copies'}, ${+i.holdsCount||0} waiting`}));
    const rank={en:0,de:1,nl:2};lib.sort((x,y)=>(rank[x.code]??9)-(rank[y.code]??9)||y.now-x.now||x.wait-y.wait);
    patch(b,{lib});
  }).catch(()=>patch(b,{libFail:true}));
  getJSON('https://itunes.apple.com/search?media=ebook&country=de&limit=15&term='+find(b)).then(d=>{
    patch(b,{apple:(d.results||[]).filter(i=>same(b,i.trackName,i.artistName)&&/^https:\/\/books\.apple\.com\//.test(i.trackViewUrl)&&Number.isFinite(i.price)).sort((x,y)=>x.price-y.price)
      .map(i=>({title:str(i.trackName),url:i.trackViewUrl,price:i.currency==='EUR'?money(i.price):str(i.formattedPrice,20),stars:+i.averageUserRating||0,votes:+i.userRatingCount||0}))});
  }).catch(()=>{});                                         // no price then; the shop links still work
  if(!b.ol||!online(b)){
    const p=b.ol?{q:`key:"/works/${b.ol}"`}:{title:b.title,...(b.author&&{author:last(b.author)})};
    getJSON('https://openlibrary.org/search.json?'+new URLSearchParams({...p,limit:5,fields:'key,title,author_name,cover_i,ratings_average,ratings_count'})).then(d=>{
      const x=(d.docs||[]).filter(x=>b.ol||same(b,x.title,(x.author_name||[]).join(' '))).sort((x,y)=>(y.ratings_count||0)-(x.ratings_count||0))[0];if(!x)return;
      const ol=String(x.key).split('/').pop();rate(ol,x);keepRates();
      const id=Object.keys(S.books).find(k=>keyOf(S.books[k])===keyOf(b)),t=id?S.books[id]:b;
      if(!t.ol){t.ol=ol;if(!t.cover&&x.cover_i>0)t.cover=x.cover_i;if(id){save();draw()}}
      patch(b,{});if(!known)editions(ol);
    }).catch(()=>{});
  }
}
$('dt').addEventListener('change',e=>{
  const s=e.target.dataset.shop,b=viewed();if(!s||!view.id)return;
  let t=e.target.value.replace(/[^\d.,]/g,'');
  if(/,\d{1,2}$/.test(t))t=t.replace(/\./g,'').replace(',','.');else t=t.replace(/,/g,'');
  const n=Math.round(+t*100)/100;
  if(n>0&&n<1e5)b.prices[s]={p:n,at:Date.now()};else delete b.prices[s];
  save();
});
$('dt').addEventListener('focusout',e=>{if(e.target.dataset.shop)setTimeout(()=>{if(view&&!document.activeElement?.dataset?.shop)drawDetail()},150)});   // show what arrived while typing
$('det').addEventListener('close',()=>{view=null;draw()});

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
  change(id,n,{want:'Added to Want to read',reading:'Enjoy the book',done:'Finished. Tap Edit in its details to rate it'}[to]);
  if(view){view={id};drawDetail()}
}
function go(t){tab=t;$('filter').value='';history.replaceState(null,'','#'+HASH[t]);draw();if(t!=='find')freshRates();const n=document.querySelector('nav');if(scrollY>n.offsetTop)scrollTo(0,document.querySelector('header').offsetHeight)}
let editing=null;
function openBook(id){
  editing=id;const b=id?S.books[id]:{title:$('q').value.trim(),author:'',series:'',num:'',status:'want',rating:0,done:'',notes:'',lists:[],prices:{}};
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
  change(editing||idFor(b),b,old?'Saved':'Added to '+LISTS[b.status]);if(view)drawDetail();
});
$('d-status').addEventListener('change',e=>{if(e.target.value==='done'&&!$('d-done').value)$('d-done').value=today()});
document.addEventListener('click',e=>{
  const el=e.target.closest('[data-a]');if(!el)return;
  const id=el.dataset.id||el.closest('[data-id]')?.dataset.id,i=el.closest('[data-i]')?.dataset.i,a=el.dataset.a;
  if(a==='shut')$('det').close();
  else if(a==='edit')openBook(view.id);
  else if(a==='peek'){const o=owned(results[i]);show(o?{id:o}:{b:results[i]})}
  else if(a==='peeks')show({sug:true,b:shown[+el.closest('[data-s]').dataset.s].b});
  else if(a==='src'){src=el.dataset.s;$('filter').value='';draw()}
  else if(a==='cat'){cat=el.dataset.c;const x=$('cats').scrollLeft;draw();$('cats').scrollLeft=x}
  else if(a==='live')findLive();
  else if(a==='hide'){const k=tag(view?view.b:shown[+el.closest('[data-s]').dataset.s].b);if(view)$('det').close();S.hidden.push(k);save();draw();toast('It won’t be suggested again',()=>{S.hidden=S.hidden.filter(x=>x!==k);save();draw()})}
  else if(a==='voebb')navigator.clipboard?.writeText(viewed().title).catch(()=>{});
  else if(a==='tab')go(el.dataset.t);
  else if(a==='move'){if(el.closest('#det')){const b=viewed();move(view.id||idFor(b),view.id?b:cleanBook(b),el.dataset.to)}
    else if(el.closest('[data-s]')){const b=cleanBook(shown[+el.closest('[data-s]').dataset.s].b);move(idFor(b),b,el.dataset.to)}
    else if(i!==undefined&&!id){const b=results[i];move(idFor(b),b,el.dataset.to)}else move(id,S.books[id],el.dataset.to)}
  else if(a==='open')show({id});
  else if(a==='new')openBook(null);
  else if(a==='close')$('dlg').close();
  else if(a==='del'){$('dlg').close();$('det').close();change(editing,null,'Removed')}
  else if(a==='drop'){const k=id||view.id;$('det').close();change(k,null,'Removed from Ideas')}
  else if(a==='set'){dress();$('set').showModal()}
  else if(a==='look'){S.look=el.dataset.l;save();dress();document.querySelector(`[data-l=${S.look}]`).focus()}
  else if(a==='kind'){S[el.dataset.k]=!S[el.dataset.k];save();drawDetail();document.querySelector(`#dt [data-k=${el.dataset.k}]`).focus()}
  else if(a==='lang'){setLang(el.dataset.l);(view?$('dt'):$('langs')).querySelector(`[data-l=${S.lang}]`).focus()}
  else if(a==='jot'){view.jot=true;drawDetail();$('p-'+SHOPS[0].id).focus()}
  else if(a==='undo'){$('toast').hidden=true;undo?.()}
  else if(a==='more')search(found.page+1);
  else if(a==='by'){$('det').close();$('q').value=el.dataset.q;document.forms.sf.kind.value=el.dataset.kind;go('find');search()}
  else if(a==='export')backup();
  else if(a==='import')$('file').click();
});
document.addEventListener('error',e=>{const t=e.target;if(t.matches?.('.cv img')){pool.delete(t.src);globalThis.caches?.open('covers-1').then(c=>c.delete(t.src)).catch(()=>{});t.remove()}},true);
$('filter').addEventListener('input',draw);
$('sort').addEventListener('change',e=>{sorts[tab]=e.target.value;draw()});
$('sf').addEventListener('submit',e=>{e.preventDefault();$('q').blur();search()});
$('sf').addEventListener('input',()=>{ctl?.abort();ctl=null;found=null;results=[];drawFind()});
$('store').innerHTML=STORES.map(s=>`<option>${s}</option>`).join('');
function setLang(k){
  S.lang=k;for(const c in live)delete live[c];save();dress();
  if(view){askGerman(viewed());drawDetail()}
  if(found)search();else draw();
}
$('lang').innerHTML=Object.entries(LANGS).map(([k,[n]])=>`<option value="${k}">${n}</option>`).join('');
$('lang').addEventListener('change',e=>setLang(e.target.value));
for(const k of['ebooks','audio'])$(k).addEventListener('change',e=>{S[k]=e.target.checked;save()});
$('browser').innerHTML=Object.entries(BROWSERS).map(([k,[n]])=>`<option value="${k}">${n}</option>`).join('');
$('browser').addEventListener('change',e=>{S.browser=e.target.value;save()});
$('browserl').hidden=navigator.standalone!==true;
document.addEventListener('click',e=>{
  const l=e.target.closest?.('a[target=_blank]'),to=BROWSERS[S.browser][1];
  if(!l||!to||navigator.standalone!==true||!l.href.startsWith('https://'))return;
  if(S.browser==='safari'&&+(navigator.userAgent.match(/OS (\d+)_/)||[0,99])[1]<17)return;
  e.preventDefault();const go=()=>{location.href=to(l.href)};
  if(l.dataset.a==='voebb')setTimeout(go,250);else go();       // the title is copied first
});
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
  const old=S;S=c;save();dress();draw();
  if(canSave)toast(`Loaded ${Object.keys(c.books).length} books`,()=>{S=old;save();dress();draw()});
});
addEventListener('storage',e=>{if(e.key===KEY){load();dress();draw()}});
const route=()=>{tab=TABS.find(t=>'#'+HASH[t]===location.hash)||'want';draw()};
addEventListener('hashchange',route);

/* ---- start ---- */
load();dress();
if(!location.hash&&!ids('want').length)history.replaceState(null,'','#ideas');
route();
if(damaged)toast('Your saved lists could not be read. Load your last backup.');
fetch('starter-books.json').then(r=>r.ok?r.json():Promise.reject()).then(seed=>{   // each starter book is offered once
  let n=0;
  for(const[k,s]of Object.entries(seed)){               // newer facts for books already saved; what you entered stays
    const b=S.books[k],c=cleanBook(s);if(!b||!c)continue;
    if(JSON.stringify(b.lists)!==JSON.stringify(c.lists)){b.lists=c.lists;n++}
    if(!b.ol&&c.ol){b.ol=c.ol;n++}if(!b.cover&&c.cover){b.cover=c.cover;n++}
  }
  const seen=new Set(S.seeds);
  for(const[k,b]of Object.entries(seed)){if(seen.has(k))continue;const c=cleanBook(b);if(c&&!Object.hasOwn(S.books,k)&&!owned(c)){S.books[k]=c;n++}S.seeds.push(k)}
  if(n){save();route()}
}).catch(()=>{}).finally(freshRates);
fetch('suggestions.json').then(r=>r.ok?r.json():Promise.reject()).then(d=>{
  SUG=d.map(x=>{const b=cleanBook({...x,status:'want'});return b&&{...b,cats:x.cats.map(String),like:x.like.map(String),why:str(x.why)}}).filter(Boolean);
  if(tab==='idea')draw();freshRates();
}).catch(()=>{});
navigator.storage?.persist?.();
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(()=>navigator.serviceWorker.ready).then(()=>setTimeout(warm,4000)).catch(()=>{});

/* ---- covers: a picture already on screen once is put back as it was, and the rest are fetched ahead ---- */
async function warm(){
  if(!navigator.serviceWorker.controller||navigator.connection?.saveData)return;
  const c=await caches.open('covers-1'),have=new Set((await c.keys()).map(r=>r.url));
  const order={reading:0,want:1,done:2,idea:3},all=[...Object.values(S.books).sort((a,b)=>order[a.status]-order[b.status]),...SUG];
  const todo=[...new Set(all.filter(b=>b.cover).map(b=>coverUrl(b.cover)))].filter(u=>!have.has(u));
  await Promise.all([1,2,3].map(async()=>{let bad=0;while(todo.length&&bad<5)try{await fetch(todo.shift(),{mode:'no-cors'})}catch{bad++}}));
}

/* ---- new versions: a Home Screen app can stay open for days, so look when it comes back into view ---- */
const VER=document.querySelector('script[src^="app.js"]').getAttribute('src');
$('ver').textContent='Version '+VER.split('=')[1];
let checked=0;
async function newer(){
  if(document.visibilityState!=='visible'||Date.now()-checked<3e4)return;
  checked=Date.now();
  try{
    const r=await fetch('./',{cache:'no-store'}),v=r.ok&&(await r.text()).match(/app\.js\?v=\d+/)?.[0];
    if(!v||v===VER||sessionStorage.getItem('tried')===v)return;
    if(document.querySelector('dialog[open]')||$('q').value||$('filter').value){checked=0;return}   // busy: next time
    sessionStorage.setItem('tried',v);location.reload();
  }catch{}
}
document.addEventListener('visibilitychange',newer);addEventListener('pageshow',newer);
