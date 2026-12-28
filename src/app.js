'use strict';
const $ = id=>document.getElementById(id);
const {posts,images,meta,slug}=JSON.parse($('archive').textContent);
const home=document.querySelector('.brand');
if(location.protocol==='file:')home.href='#top';
const standalone='<!doctype html>\n'+document.documentElement.outerHTML;
const people=Object.fromEntries(Object.entries(meta.participants).map(([key,p],i)=>[
  key,{name:p.name,img:images[p.avatar],color:i?'var(--red)':'var(--blue)'}
]));
const {threads:titles,alt}=meta;
const byId=new Map();
const groups=new Map();
const idx=posts.map((p,i)=>{
  let parent=byId.get(p.replyTo);
  const r={...p,n:i+1,group:parent?.group||i+1,children:[]};
  byId.set(r.id,r);
  if(parent)parent.children.push(i+1);
  if(!groups.has(r.group))groups.set(r.group,[]);
  groups.get(r.group).push(r);
  return r;
});
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const fmt=opt=>new Intl.DateTimeFormat('en-US',{timeZone:'America/Denver',...opt});
const date=fmt({weekday:'long',month:'short',day:'numeric'});
const shortDay=fmt({month:'short',day:'numeric'});
const clock=fmt({hour:'numeric',minute:'2-digit'});
const precise=fmt({dateStyle:'medium',timeStyle:'long'});
let speaker='',thread=0,query='',grouped=false,reverse=false,showNotes=true;
const hasNotes=idx.some(r=>r.note);
if(hasNotes){document.body.classList.add('has-notes');$('notes').hidden=false;}
const num=r=>'#'+String(r.n).padStart(2,'0');
const svg=path=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`;
const xIcon=svg('M18.9 2H22l-7.3 8.4L23 22h-6.6l-5.2-7.1L5 22H1.9l7.8-8.9L1.6 2h6.8l4.7 6.3L18.9 2zm-1.1 18h1.8L7.4 3.9H5.5z');
const replyIcon=svg('M9 5 3 11l6 6M3 11h11q7 0 7 8');
const external='target="_blank" rel="noopener noreferrer"';
function draw(){
  $('people').innerHTML=Object.entries(people).map(([author,p])=>`<a class="person" ${external} href="https://x.com/${author}"><img src="${p.img}" alt="">${p.name}</a>`).join('<span>×</span>');
}
function filters(){
  $('authors').innerHTML=Object.entries(people).map(([key,p])=>`<button class="filter" aria-pressed="${speaker===key}" data-author="${key}"><i class="dot" style="--accent:${p.color}"></i>${p.name}<b>${idx.filter(r=>r.author===key).length}</b></button>`).join('');
  $('threads').innerHTML=[[0,idx],...groups.entries()].map(([g,arr])=>`<button class="filter" aria-pressed="${thread===g}" data-thread="${g}">${titles[g]||'All posts'}<b>${arr.length}</b></button>`).join('');
  $('toggle').textContent='Filters'+(thread||speaker?' ('+(Number(!!thread)+Number(!!speaker))+')':'');
}
function highlight(text){
  if(!query)return esc(text);
  let start=0,at,str='',low=text.toLowerCase();
  while((at=low.indexOf(query,start))!==-1){
    str+=esc(text.slice(start,at))+'<mark>'+esc(text.slice(at,at+query.length))+'</mark>';start=at+query.length;
  }
  return str+esc(text.slice(start));
}
function quote(r){
  const source=byId.get(r.quote);
  if(source)return `<button class="quote" style="--accent:${people[source.author].color}" data-go="${source.n}"><b>Quoted · ${people[source.author].name} ${num(source)}</b>${highlight(source.text)}${source.image?' · View image':''}</button>`;
  if(r.earlierQuote)return `<a class="quote" ${external} href="https://x.com/${r.earlierQuote.author||r.author}/status/${r.earlierQuote.id}"><b>Quoted · ${people[r.earlierQuote.author||r.author].name} · Before this exchange</b>${highlight(r.earlierQuote.text)}</a>`;
  if(r.externalQuote)return `<a class="quote" ${external} href="${r.url}">This reply quotes another account without comment. View on X</a>`;
  return '';
}
function renderPost(r){
  const p=people[r.author],parent=byId.get(r.replyTo),dt=new Date(r.time);
  const parentLink=parent?`<button class="parent" data-go="${parent.n}" title="${esc(parent.text)}">${replyIcon} Reply to ${num(parent)} · ${people[parent.author].name}</button>`:'';
  const next=r.children.filter(n=>n!==r.n+1||r.children.length>1);
  return `<article id="post-${r.n}" tabindex="-1" style="--accent:${p.color}">
    <img class="avatar" src="${p.img}" alt="">
    <div class="post-body">
    <div class="meta"><a class="name" ${external} href="https://x.com/${r.author}">${p.name}</a><span class="handle">@${r.author}</span>
    <time datetime="${r.time}" title="${precise.format(dt)}">${clock.format(dt)}${grouped?' · '+shortDay.format(dt):''}</time>
    <a class="original" ${external} href="${r.url}" title="Open ${num(r)} on X" aria-label="Open post ${r.n} on X"><span class="number">${num(r)}</span>${xIcon}</a></div>
    ${parentLink}
    ${r.text?`<div class="text">${highlight(r.text)}</div>`:''}
    ${quote(r)}
    ${r.image?`<button class="attach" data-image="${r.image}" aria-label="Enlarge attachment"><img src="${images[r.image]}" alt="${alt[r.image]}"></button>`:''}
    ${r.article?`<a class="quote" ${external} href="${r.article.url}"><b>${esc(r.article.publisher||'Linked article')}</b>${highlight(r.article.title)}</a>`:''}
    ${next.map(n=>`<button class="children" data-go="${n}">View reply ${num(idx[n-1])}</button>`).join('')}
    </div>
    ${r.note?`<div class="note" role="note"><b>Author’s note</b>${highlight(r.note)}</div>`:''}
  </article>`;
}
function render(){
  $('time').setAttribute('aria-pressed',!grouped);
  $('tree').setAttribute('aria-pressed',grouped);
  if(hasNotes){
    $('notes').setAttribute('aria-pressed',showNotes);
    document.body.classList.toggle('notes-hidden',!showNotes);
  }
  $('sort').textContent=reverse?'Newest first':'Oldest first';
  $('sort').classList.toggle('rev',reverse);
  const rows=idx.filter(r=>(!thread||r.group===thread)&&(!speaker||speaker===r.author)&&
    [r.text,showNotes?r.note:'',r.article?.title,r.earlierQuote?.text,byId.get(r.quote)?.text,people[r.author].name,r.author].filter(Boolean).join(' ').toLowerCase().includes(query));
  if(reverse)rows.reverse();
  const label=[titles[thread],people[speaker]?.name,rows.length+' post'+(rows.length===1?'':'s')].filter(Boolean).join(' · ');
  $('status').innerHTML=thread||speaker||query?`<div class="bar"><span>${label}</span><button id="clear">Clear filters</button></div>`:'';
  if(!rows.length){$('posts').innerHTML='<p>No matching posts. Try a different phrase or clear the filters.</p>';return}
  if(grouped){
    const order=[...new Set(rows.map(r=>r.group))];
    $('posts').innerHTML=order.map(g=>`<h3>${titles[g]}</h3>`+rows.filter(r=>r.group===g).map(renderPost).join('')).join('');
  }else{
    let prev='';
    $('posts').innerHTML=rows.map(r=>{
      const day=date.format(new Date(r.time));
      const divider=day===prev?'':`<div class="day">${day} <small>MT</small></div>`;prev=day;
      return divider+renderPost(r);
    }).join('');
  }
}
function reset(){
  thread=0;speaker=query=$('search').value='';filters();render();
}
function focusPost(n){
  let el=$('post-'+n);
  if(!el){reset();el=$('post-'+n)}
  el.focus({preventScroll:true});el.scrollIntoView({block:'center'});
  el.classList.remove('flash');void el.offsetWidth;el.classList.add('flash');
}
function jump(n){
  if(!idx[n-1])return;
  history.pushState(null,'','#post-'+n);focusPost(n);
}
function closeFilters(){
  $('filters').classList.remove('open');$('toggle').setAttribute('aria-expanded',false);
}
function topOfFeed(){
  closeFilters();
  if($('reader').getBoundingClientRect().top<0||matchMedia('(max-width:760px)').matches)$('reader').scrollIntoView();
}
$('toggle').onclick=()=>$('toggle').setAttribute('aria-expanded',$('filters').classList.toggle('open'));
$('filters').onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.author)speaker=speaker===b.dataset.author?'':b.dataset.author;
  else thread=Number(b.dataset.thread);
  filters();render();topOfFeed();
};
$('search').oninput=e=>{query=e.target.value.toLowerCase().trim();render();if($('reader').getBoundingClientRect().top<0)topOfFeed()};
$('time').onclick=()=>{grouped=false;render();topOfFeed()};
$('tree').onclick=()=>{grouped=true;render();topOfFeed()};
$('notes').onclick=()=>{showNotes=!showNotes;render()};
$('sort').onclick=()=>{reverse=!reverse;render();topOfFeed()};
$('status').onclick=e=>{if(e.target.id==='clear'){reset();topOfFeed()}};
$('posts').onclick=e=>{
  let b=e.target.closest('button');if(!b)return;
  if(b.dataset.go)jump(Number(b.dataset.go));
  if(b.dataset.image)panel(`<img alt="${alt[b.dataset.image]}" src="${images[b.dataset.image]}">`,true);
};
function panel(html,photo=false){
  $('panel').classList.toggle('photo',photo);$('content').innerHTML=html;$('panel').showModal();
}
$('panel').onclick=e=>{if(e.target===$('panel')||e.target.closest('.close'))$('panel').close()};
$('about').onclick=()=>panel(`<h2>About this archive</h2>
<p>${esc(meta.summary)} This record starts with <button data-first>post #01</button> and ends with <button data-last>post ${num(idx.at(-1))}</button>.</p>
<p>It includes direct exchanges, their follow-ups and the posts that started their side conversations. Other authors’ posts are omitted. Earlier quotes appear only inside the posts that cite them.</p>
<p>The threads follow reply links between the two accounts. Titles are editorial guides. Post numbers stay in time order in both views. Times use Mountain Time (Denver).</p>
${hasNotes?'<p>Margin notes beside Chris Paul’s posts are author commentary explaining his reasoning during the exchange. Use the Notes button in the toolbar to show or hide them.</p>':''}
<p>Captured from visible X conversations and both profiles on ${esc(meta.captured)}. Deleted, hidden or unavailable posts may be missing. Select the X beside any entry to see its original.</p>`);
$('content').onclick=e=>{
  const b=e.target.closest('button');if(b){$('panel').close();jump(b.hasAttribute('data-first')?1:idx.length)}
};
const fileURL=(data,type)=>URL.createObjectURL(new Blob([data],{type}));
let downloads;
$('download').onclick=()=>{
  downloads??=[fileURL(standalone,'text/html;charset=utf-8'),fileURL(JSON.stringify(posts,null,2),'application/json')];
  panel(`<h2>Download the archive</h2><div class="row"><a href="${downloads[0]}" download="${slug}.html">Offline website (.html)</a><small>All ${posts.length} posts, images, search and thread navigation in a single file.</small></div><div class="row"><a href="${downloads[1]}" download="posts.json">Post data (.json)</a><small>Text, timestamps, reply relationships and original links.</small></div>`);
};
function followHash(){const n=Number(location.hash.match(/^#post-(\d+)$/)?.[1]);if(idx[n-1])focusPost(n)}
window.addEventListener('hashchange',followHash);
draw();filters();render();followHash();
