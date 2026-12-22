'use strict';
const D=window.DATA;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const topicById=new Map(D.topics.map(t=>[t.id,t]));
let activeView='focus';
let done={};
try{const v=JSON.parse(localStorage.getItem('snowflake-done-v1')||'{}');if(v&&typeof v==='object'&&!Array.isArray(v))done=v}catch(e){}
const $=s=>document.querySelector(s);
const evidenceName={official:'Snowflake 官方 prep guide（HR 发的）',team:'组内专项（按 JD / recruiter 信息整理，不是面经）',community:'Hello Interview 社区报告（Snowflake 标签，带最近日期）',recent:'近一年一手面经',historical:'历史一手面经（窗口外，标注日期）',catalog:'仅题库收录，无一手面经',unknown:'有一手报告，但题目未披露'};
const isLocal=u=>/^http:\/\/localhost/.test(u);
function sourceLinks(t){
  if(!t.sources.length)return '';
  const rows=t.sources.map(s=>`<a class="source" href="${esc(s.url)}" target="_blank" rel="noopener noreferrer" title="${esc(s.title)}">${esc(s.date)} · ${esc(s.stage)} · ${esc(s.track)} · ${s.kind==='1p3a'?'#'+esc(s.id):esc(s.kind)} ↗</a>`).join('');
  return `<details class="source-details"><summary>证据 / 原帖 · ${t.sources.length} 篇</summary><p>${rows}</p><small>日期是原帖发布日期（1p3a 以帖子本身为准，不是最后回复时间）。</small></details>`;
}
let folded={};
try{const v=JSON.parse(localStorage.getItem('snowflake-fold-v1')||'{}');if(v&&typeof v==='object')folded=v}catch(e){}
const isFolded=id=>id in folded?folded[id]:!!done[id];
function saveFold(){try{localStorage.setItem('snowflake-fold-v1',JSON.stringify(folded))}catch(e){}}
function card(t,item){
 const origin=item?`<span class="origin">#${item.number} · ${esc(item.originLabel)}</span>`:'';
 const links=t.links.map(l=>`<a class="link${isLocal(l.url)?' local':''}" href="${esc(l.url)}" target="_blank" rel="noopener noreferrer">${esc(l.title)} ↗<small>${esc(l.note)}</small></a>`).join('');
 const body=`<div class="patterns">${t.patterns.map(p=>`<span>${esc(p)}</span>`).join('')}</div><p class="evidence ${t.evidence}">${esc(evidenceName[t.evidence])}${t.sources.length?` · ${t.sources.length} 篇`:''}${t.latest?` · 最近 ${esc(t.latest)}`:''}</p><p>${esc(t.summary)}</p><div class="links">${links||'<p class="muted">没有可靠的同题练习链接，按原帖题意自己练。</p>'}</div>${t.ask?`<div class="ask"><b>开头 10 分钟先问：</b><ul>${t.ask.map(a=>`<li>${esc(a)}</li>`).join('')}</ul></div>`:''}${t.drill?`<p><b>怎么练：</b>${esc(t.drill)}</p>`:''}${t.follow?`<p class="follow"><b>追问 / 变体：</b>${esc(t.follow)}</p>`:''}${sourceLinks(t)}`;
 return `<article id="${t.id}" data-topic="${t.id}" class="card ${done[t.id]?'done':''} ${isFolded(t.id)?'folded':''}">${origin}<div class="top"><div class="fold-toggle" data-fold="${t.id}" role="button" tabindex="0" title="点击折叠 / 展开"><span class="tag">${esc(t.round)} · ${esc(t.stage)}</span><span class="level">${esc(t.match)}</span><h2><span class="chev"></span> ${esc(t.title)}</h2></div><label class="check"><input type="checkbox" data-done="${t.id}" ${done[t.id]?'checked':''}> 已练习</label></div><div class="body">${body}</div></article>`;
}
function setView(v){activeView=v;document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===v)));render()}
function clearFilters(){ $('#query').value='';$('#round').value='';$('#evidence').value='';$('#only').checked=false }
const help={
 focus:'CX 组接下来是标准的 SD + BQ。顺序：①和 CX 组相关的题和知识（组在做什么 → 遥测管道 → S3 加载 → DAG 编排 → HealthCheck → 指标聚合 → 队列 → Blueprints → Snowpark 背景）；②官方要求和答题框架；③Snowflake 通用 SD 高频题（按近一年一手篇数）；④BQ。其余折叠在下面。',
 phone:'全部 SD：组内专项在最前，然后按近一年一手篇数排序；只有题库收录的放最后。',
 onsite:'HM 聊天、BQ 和流程。',
 all:'全部主题，含 coding（这次大概率不考）。',
 sources:'1Point3Acres Snowflake 标签近一年读过的帖子 + 其他来源，按发布日期倒序。灰色的是没有采用的帖子。'};
function render(){
 const q=$('#query').value.trim().toLowerCase(),round=$('#round').value,ev=$('#evidence').value,only=$('#only').checked;
 $('#view-help').textContent=help[activeView];
 if(activeView==='sources'){
  const sources=D.sources.filter(s=>!q||JSON.stringify(s).toLowerCase().includes(q));
  $('#status').textContent=`${sources.length} / ${D.sources.length} 篇原始来源 · 范围内 ${D.meta.in_scope_count} · 近一年 ${D.meta.recent_count}`;
  $('#cards').innerHTML=sources.map(s=>`<article class="card src ${s.inScope?'':'out'}"><span class="tag">${esc(s.date)} · ${esc(s.stage)} · ${esc(s.track)}</span><h2><a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.title)} ↗</a></h2><p class="muted small">${esc(s.kind==='1p3a'?'1Point3Acres #'+s.id:s.kind)}${s.note?' · '+esc(s.note):''}${s.topics.length?' · 主题：'+s.topics.map(id=>`<a href="#${id}">${esc(topicById.get(id).title)}</a>`).join(' / '):''}</p></article>`).join('');
  return;
 }
 const entries=(activeView==='focus'||activeView==='phone'||activeView==='onsite')?D.checklist.filter(x=>x.view===activeView).map(x=>({topic:topicById.get(x.topic),item:x})):D.topics.map(t=>({topic:t,item:null}));
 const shown=entries.filter(({topic:t,item})=>(!q||JSON.stringify({t,item}).toLowerCase().includes(q))&&(!round||t.round===round)&&(!ev||t.evidence===ev)&&(!only||!done[t.id]));
 const completed=entries.filter(e=>done[e.topic.id]).length;
 $('#status').textContent=`显示 ${shown.length} / ${entries.length} 项 · 本视图 ${completed} 已练习`;
 let htmlOut=shown.map(({topic,item})=>card(topic,item)).join('')||'<p class="empty">没有匹配项目，试试清除筛选。</p>';
 if(activeView==='focus'){
  const fset=new Set(entries.map(e=>e.topic.id));
  const rest=D.topics.filter(t=>!fset.has(t.id));
  htmlOut+=`<details class="rest"><summary>其余 ${rest.length} 个主题（可选，点开展开）</summary>${rest.map(t=>card(t,null)).join('')}</details>`;
 }
 $('#cards').innerHTML=htmlOut;
 document.querySelectorAll('[data-fold]').forEach(e=>{const f=()=>{const id=e.dataset.fold;const art=document.getElementById(id);folded[id]=!art.classList.contains('folded');art.classList.toggle('folded',folded[id]);saveFold()};e.onclick=f;e.onkeydown=ev=>{if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();f()}}});
 document.querySelectorAll('[data-done]').forEach(e=>e.onchange=()=>{done[e.dataset.done]=e.checked;folded[e.dataset.done]=e.checked;saveFold();if(window.WN_mark)window.WN_mark(e.dataset.done,e.checked);else try{localStorage.setItem('snowflake-done-v1',JSON.stringify(done))}catch(x){}render()});
}
function openHash(){const id=decodeURIComponent(location.hash.slice(1));if(!topicById.has(id))return;clearFilters();setView(D.checklist.some(x=>x.topic===id&&x.view==='focus')?'focus':D.checklist.some(x=>x.topic===id&&x.view==='phone')?'phone':D.checklist.some(x=>x.topic===id&&x.view==='onsite')?'onsite':'all');const el=document.getElementById(id);if(el){el.classList.remove('folded');folded[id]=false;saveFold();el.scrollIntoView({block:'start'})}}
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{clearFilters();setView(b.dataset.view)});
$('#query').oninput=render;$('#round').onchange=render;$('#evidence').onchange=render;$('#only').onchange=render;$('#clear').onclick=()=>{clearFilters();render()};
(function(){const bar=document.querySelector('.toolbar');if(!bar)return;const mk=(label,val)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=()=>{document.querySelectorAll('#cards article.card[data-topic]').forEach(a=>{folded[a.dataset.topic]=val;a.classList.toggle('folded',val)});saveFold()};return b};bar.insertBefore(mk('全部展开',false),document.getElementById('sync-btn'));bar.insertBefore(mk('全部收起',true),document.getElementById('sync-btn'))})();
window.addEventListener('hashchange',openHash);render();openHash();
window.WN_setDone=function(d){const y=window.scrollY;done=d;render();window.scrollTo(0,y)};
