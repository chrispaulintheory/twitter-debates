import fs from 'node:fs';
import assert from 'node:assert/strict';
import { wave } from './src/wave.mjs';

const read = path => fs.readFileSync(path, 'utf8');
const write = (path, html) => fs.writeFileSync(path, html);
const esc = text => text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const dates = new Intl.DateTimeFormat('en-US', {
  timeZone:'America/Denver', year:'numeric', month:'short', day:'numeric'
});
const template = read('src/template.html');
const css = read('src/style.css');
const js = read('src/app.js');
const render = (source, fields) => source.replace(/\{\{([A-Z]+)\}\}/g, (_, key) => {
  assert(Object.hasOwn(fields, key), 'Missing field '+key);
  return fields[key];
});

function build(slug) {
  assert(/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug));
  const dir = 'debates/'+slug;
  const meta = JSON.parse(read(dir+'/debate.json'));
  const posts = JSON.parse(read(dir+'/posts.json'));
  const images = {};
  function image(key) {
    assert(/^[a-zA-Z0-9_-]+$/.test(key));
    if(!Object.hasOwn(images,key)) {
      const path=dir+'/images/'+key;
      const ext=['png','jpg','jpeg'].find(ext=>fs.existsSync(path+'.'+ext));
      assert(ext,'Missing image '+path);
      images[key]='data:image/'+(ext==='png'?'png':'jpeg')+';base64,'+fs.readFileSync(path+'.'+ext).toString('base64');
    }
    return images[key];
  }
  const authors=Object.entries(meta.participants);
  assert.equal(authors.length,2);
  const portraits=authors.map(([handle,p])=>{
    assert(/^\w+$/.test(handle));
    return `<span><img alt="" src="${image(p.avatar)}">${esc(p.name)}</span>`;
  }).join('<b>×</b>');
  const first=posts[0], last=posts.at(-1);
  assert.equal(posts.length,meta.count);
  assert.equal(first.id,meta.first);
  assert.equal(last.id,meta.last);
  const seen=new Set(), roots=[];
  for(const [i,p] of posts.entries()) {
    assert(Object.hasOwn(meta.participants,p.author));
    assert(/^\d+$/.test(p.id) && (!i || BigInt(p.id)>BigInt(posts[i-1].id)));
    const time = Number(BigInt(p.id)>>22n)+1288834974657;
    assert.equal(Math.floor(time/1000),Date.parse(p.time)/1000);
    for(const key of ['replyTo','quote']) if(p[key]) assert(seen.has(p[key]),'Missing parent or quote for '+p.id);
    if(!p.replyTo) roots.push(String(i+1));
    if(p.image) { image(p.image); assert(meta.alt[p.image]); }
    if(p.earlierQuote) {
      assert(/^\d+$/.test(p.earlierQuote.id));
      assert(Object.hasOwn(meta.participants,p.earlierQuote.author||p.author));
    }
    if(p.article) assert.equal(new URL(p.article.url).protocol,'https:');
    if(p.note!==undefined) assert(typeof p.note==='string' && p.note.trim().length>0,'Invalid note for '+p.id);
    assert(p.text || p.quote || p.externalQuote || p.image || p.earlierQuote || p.article);
    assert.equal(p.url,'https://x.com/'+p.author+'/status/'+p.id);
    seen.add(p.id);
  }
  assert.deepEqual(roots,Object.keys(meta.threads),'Thread labels must match the opening post numbers');
  const date=dates.formatRange(new Date(first.time),new Date(last.time)).replace(/[\u2009\u202f]/g,'');
  const minutes=Math.floor((Date.parse(last.time)-Date.parse(first.time))/60000);
  const duration=(minutes>=60?Math.floor(minutes/60)+'h ':'')+(minutes%60)+'m';
  const data=JSON.stringify({posts,images,meta,slug}).replaceAll('<','\\u003c');
  const title=esc(meta.title);
  const html=render(template,{
    TITLE:title, HEADING:title.replace('&amp;','<em>&amp;</em>'), WAVE:wave(),
    STATS:`${date} <i></i> ${duration} <i></i> ${posts.length} posts`
  }).replace('/*STYLE*/',()=>css).replace('/*SCRIPT*/',()=>js).replace('/*DATA*/',()=>data);
  fs.mkdirSync('docs/'+slug,{recursive:true});
  write('docs/'+slug+'/index.html',html);
  console.log(`${slug} · ${posts.length} posts · ${roots.length} threads`);
  return {start:first.time,card:`
    <a class="entry" href="./${slug}/">
      <div class="info"><div class="summary">${date} <i></i> ${posts.length} posts <i></i> ${roots.length} threads</div>
        <h2>${title}</h2><p>${esc(meta.summary)}</p>
        <div class="portraits">${portraits}</div>
      </div>
      <span class="save">Read debate</span>
    </a>`};
}
const entries=fs.readdirSync('debates',{withFileTypes:true})
  .filter(file=>file.isDirectory()).map(file=>build(file.name))
  .sort((a,b)=>b.start.localeCompare(a.start));
const logo=template.match(/<a class="brand"[^>]*>(<svg.*?<\/svg>)/)[1];
write('docs/index.html',render(read('src/home.html'),{
  LOGO:logo,WAVE:wave(),ENTRIES:entries.map(e=>e.card).join('\n')
}));
write('docs/.nojekyll','');
