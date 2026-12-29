'use strict';
const $=id=>document.getElementById(id), {titles,bank}=DATA;
const key='buaa.na.1',empty=()=>({records:{},stars:{},done:{},history:[],pos:{},page:1,filters:{},last:'自测'});
let state=empty(),fail=false;
try{state=JSON.parse(localStorage.getItem(key))||state}catch{}
function save(){try{localStorage.setItem(key,JSON.stringify(state))}catch{if(!fail)alert('浏览器禁止本地存储，请在关闭前导出记录。');fail=true}}
const tabs=[];
const daily=['自测','专题','补编','习题课','日常合练','综合刷题'],papers=['2025秋','2024秋','2022秋','2020春','2019春','2010A','2009级B','2009','2008','2006','2003','2002','2001','跨卷练习','旧题'],docs=[];
const labels={'自测':'章节自测','专题':'专题例题','补编':'补编练习','习题课':'习题课','日常合练':'自测、专题、补编与习题课','综合刷题':'全部题库（含试卷）','旧题':'旧卷与习题课','2010A':'2010 年 1 月 A 卷','2009级B':'2009 级 B 卷','2008':'2008 卷（含异文）'};
const examOf=x=>x.term||((x.src.endsWith('秋'))?x.src:x.src==='旧题'&&x.paper!=='习题课'?x.paper.replace('异文',''):'');
const matches=(x,t)=>t==='综合刷题'||(t==='日常合练'?!examOf(x):t==='跨卷练习'?!!examOf(x):t==='旧题'?x.src==='旧题':t===examOf(x)||t===x.src||t===x.paper);
tabs.push(...daily,...papers);
if(!state.twoModes){state.last='自测';state.twoModes=true}
let tab=state.last,group,list,q,order=[],visible=false,redo=false;
const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const math=x=>x.split('$').map((v,i)=>{
 if(!(i%2))return esc(v);
 const block=/\\begin\{(?:[pbv]?matrix|array|cases|aligned)\}/.test(v)||v.length>61;
 const inner=katex.renderToString(v.replace(/\\sum(?![A-Za-z])(?!\s*\\(?:no)?limits)/g,'\\sum\\limits'),{throwOnError:true,strict:false,output:'html',displayMode:false});
 return '<span class="eq'+(block?' wide':'')+'" aria-label="'+esc(v)+'">'+inner+'</span>';
}).join('');
function solution(x){
 const proof=/证明|试证|求证/.test(x.q)&&!/求解|计算/.test(x.q);
 const head=proof?'证明':'解';
 const lines=x.a.split(/\n+/).flatMap(row=>row.split(/(?<=。)(?![）】])/u)).map(s=>s.trim()).filter(Boolean);
 return '<div class="work"><b>'+head+'</b>'+lines.map((s,i)=>{
 const formula=s.startsWith('$')&&s.endsWith('$')&&s.split('$').length===3;
 return '<div class="'+(formula?'calc':'reason')+(i===lines.length-1&&i>0?' result':'')+'">'+math(s)+'</div>'}).join('')+'</div>'
}
function fitMath(){
 const card=$('card');if(!card)return;
 const els=[...card.querySelectorAll('.eq')].filter(e=>e.getClientRects().length);
 for(const e of els){e.style.zoom='';e.classList.remove('own')}
 const measures=els.map(e=>{
  let par=e.parentElement;while(par!==card&&getComputedStyle(par).display==='inline')par=par.parentElement;
  const css=getComputedStyle(par),max=par.clientWidth-parseFloat(css.paddingLeft)-parseFloat(css.paddingRight)-5;
  return [e,max,e.firstElementChild.getBoundingClientRect().width];
 });
 for(const [e,max,w] of measures)if(w>max&&max>0)e.classList.add('own');
 for(const [e,max,w] of measures)if(w>max&&max>0){
  const chunks=[...e.querySelectorAll('.katex-html > .base')];
  const longest=chunks.length?Math.max(...chunks.map(v=>v.getBoundingClientRect().width)):w;
  if(longest>max)e.style.zoom=String(Math.min(1,max/(longest+4)));
 }
}
let fitId;
function typeset(){cancelAnimationFrame(fitId);fitId=requestAnimationFrame(fitMath)}
window.addEventListener('resize',typeset);
document.fonts.addEventListener('loadingdone',typeset);


const rec=x=>state.records[x.id]||{}, marked=x=>typeof rec(x).ok==='boolean';
function menu(name,values){return '<select id="'+name+'" aria-label="'+values[0]+'">'+values.map((v,i)=>'<option value="'+(i?esc(v):'')+'">'+esc(v)+'</option>').join('')+'</select>'}
function start(t,reset=false){
 $('view').className='';tab=t;state.last=t;order=[];if(reset)state.filters[t]={};save();
 const exam=papers.includes(t),doc=docs.includes(t);
 if(!doc){if(exam)state.exam=t;else state.daily=t;save()}
 $('nav').innerHTML='<button aria-pressed="'+(!exam&&!doc)+'">综合刷题</button><button aria-pressed="'+exam+'">试卷刷题</button>';
 $('nav').children[0].onclick=()=>start(state.daily||'自测');
 $('nav').children[1].onclick=()=>start(state.exam||'2025秋');
 group=bank.filter(x=>matches(x,t));
 if(t==='跨卷练习')group.sort((x,y)=>papers.indexOf(examOf(x))-papers.indexOf(examOf(y)));
 const pool=exam?papers:daily, single=exam&&!['跨卷练习','旧题'].includes(t);
 const cap='<div class="cap"><select id="choose" aria-label="'+(exam?'选择历年试卷':'选择练习来源')+'">'+pool.map(v=>'<option value="'+v+'">'+(labels[v]||v)+'　·　'+bank.filter(x=>matches(x,v)).length+' 题</option>').join('')+'</select><span id="info"></span><button id="all">'+(single?'返回整卷':exam?'回到 2025 秋':'回到自测')+'</button></div>';

 $('view').innerHTML=cap+'<div class="toolbar">'+menu('chapter',['全部章节',...titles.slice(1).map((n,i)=>(i+1)+' · '+n)])+menu('scope',['全部状态','未做','错题','收藏','已答对'])+menu('type',['全部题型','单选','判断','填数','解答'])+menu('topic',['全部知识点',...new Set(group.map(x=>x.t))])+menu('level',['全部相关度','90% 及以上','80% 及以上','低于 80%',...Object.keys(DATA.levels).reverse().map(s=>s+'%')])+menu('paperName',['全部卷别',...new Set(group.map(x=>x.paper).filter(Boolean))])+'<input id="search"  type="search" placeholder="题号、题干或考点" aria-label="搜索"><button id="shuffle">随机练习</button><button id="reset">重置筛选</button></div><div class="paper" id="paper"></div><div class="layout"><article id="card"></article><aside><div class="row"><h2>练习进度</h2><span class="push" id="count"></span></div><progress id="bar"></progress><div id="stats"></div><div id="score"></div><div class="row"><h2>答题卡</h2><button id="retry" class="push subtle">重刷本组</button></div><div id="grid"></div><div class="legend"><span>未做</span><span>答对</span><span>答错</span></div></aside></div>';
 $('choose').value=t;$('choose').onchange=e=>start(e.target.value);
 $('all').onclick=()=>start(single?t:exam?'2025秋':'自测',true);
 $('info').textContent=single?'按题序练习 · 原题改编':exam?'可按状态筛选跨卷错题和收藏':'按章节、知识点、相关度筛选';
 $('paperName').hidden=!['综合刷题','旧题'].includes(t);
 const f=state.filters[t]??={};
 for(const n of ['chapter','scope','type','topic','level','paperName','search']){$(n).value=f[n]||'';$(n).oninput=()=>{f[n]=$(n).value;order=[];refresh()}}
 $('reset').onclick=()=>start(t,true);
 $('shuffle').onclick=()=>{refresh();order=list.slice();for(let j=order.length-1;j>0;j--){let k=Math.floor(Math.random()*(j+1));[order[j],order[k]]=[order[k],order[j]]}list=order;show(list[0])};
 $('retry').onclick=()=>{if(list.length&&confirm('重置当前组的最新评分与草稿？各入口共用同一题的进度，历史和收藏保留。')){for(const x of list)delete state.records[x.id];show(list[0])}};
 $('paper').textContent=DATA.extra[t]?DATA.extra[t].name+' · 依题面标注学期，部分题目与模拟题重合 · 满分 '+DATA.extra[t].total+' 分':t.endsWith('秋')?'正卷 100 分 · 附加 10 分 · 整题自评':single?'按卷内顺序练习 · 整题自评':'作答与收藏自动保存在当前浏览器 · 方向键切题';
 layoutDesk(exam,single);refresh(state.pos[t]);
}
function refresh(id){
 const f=state.filters[tab],s=(f.search||'').trim().toLowerCase();
 list=group.filter(x=>(!f.paperName||x.paper===f.paperName)&&(!f.level||(f.level.startsWith('低于')?x.pct<80:f.level.includes('以上')?x.pct>=parseInt(f.level):x.pct===parseInt(f.level)))&&(!f.chapter||parseInt(f.chapter)===x.c)&&(!f.type||x.typ===f.type)&&(!f.topic||x.t===f.topic)&&(!f.scope||({'未做':!marked(x),'错题':rec(x).ok===false,'收藏':state.stars[x.id],'已答对':rec(x).ok})[f.scope])&&[x.id,x.t,x.q,x.paper,x.basis,x.term?x.term+x.eno:'',...x.opt].join(' ').toLowerCase().includes(s));
 show(list.find(x=>x.id===id)||list[0])
}
function grid(){
 const a=list.filter(marked).length,c=list.filter(x=>rec(x).ok).length;
 $('count').textContent=a+' / '+list.length;$('bar').max=list.length||1;$('bar').value=a;
 $('stats').textContent='答对 '+c+' · 错题 '+(a-c)+' · 未做 '+(list.length-a);
 if(DATA.extra[tab])$('score').textContent='整卷 '+group.reduce((s,x)=>s+(rec(x).ok?x.points:0),0)+' / '+DATA.extra[tab].total;
 else if(tab.endsWith('秋'))$('score').textContent='整卷 '+group.reduce((n,x)=>n+(x.n!=='附加'&&rec(x).ok?x.pts:0),0)+' / 100 · 附加 '+(rec(group.at(-1)).ok?10:0)+' / 10';
 $('grid').innerHTML=list.map((x,i)=>'<button title="'+x.id+' '+x.t+'" class="'+(x===q?'here ':'')+(marked(x)?rec(x).ok?'ok':'bad':'')+'">'+(['综合刷题','日常合练','跨卷练习'].includes(tab)?i+1:x.term===tab?x.eno:x.n) +'<small>'+x.pct+'%</small>'+(state.stars[x.id]?'<b>★</b>':'')+'</button>').join('');
 Array.from($('grid').children).forEach((el,i)=>el.onclick=()=>show(list[i],true));
 updateDesk(a,c);const h=$('grid').querySelector('.here');if(h){let g=$('grid'),delta=h.getBoundingClientRect().top-g.getBoundingClientRect().top;if(delta<0||delta>g.clientHeight-36)g.scrollTop+=delta-90}
}
function step(i){const next=list[list.indexOf(q)+i];if(next)show(next,true)}
function score(ok){const r=state.records[q.id];r.ok=ok;r.time=Date.now();state.history.unshift({id:q.id,time:r.time,ok});save();show(q)}
function jump(id){let x=bank.find(y=>y.id===id);const dest=examOf(x)||(x.paper==='习题课'?'习题课':x.src);state.pos[dest]=id;start(dest,true);window.scrollTo(0,0)}
function show(x,up=false,reveal=false,again=false){
 q=x;save();grid();if(!x){$('card').innerHTML='<h2>本组没有匹配的题目</h2><p>换一个条件或重置筛选即可继续。</p>';return}
 state.pos[tab]=q.id;const r=state.records[q.id]??={};save();redo=again;visible=reveal||(!again&&marked(q));
 const choice=q.opt.length>0,manual=!q.key,locked=marked(q)&&!again;
 $('card').innerHTML='<div class="row"><b id="tag">'+(q.term===tab?q.term+q.eno:q.id)+' · '+q.typ+(q.term===tab?' · '+q.points+' 分':q.pts?' · '+q.pts+' 分':'')+'</b><button id="fav" class="push subtle"></button></div><div id="meta" class="hint">第 '+q.c+' 章　/　'+q.t+(q.paper?'　·　'+q.paper:'')+(q.term?'　·　'+(tab===q.term?q.id:q.term+q.eno):'')+'</div>'+relevance(q)+'<div id="stem">'+math(q.q)+'</div><div id="opts"></div>'+
 (choice?'':manual?'<textarea id="answer" placeholder="记录思路或答案，自动保存。也可以在纸上演算。" aria-label="草稿"></textarea>':'<input id="answer" aria-label="数字答案" placeholder="填写数值，可用分数">')+
 '<div class="row actions"><button id="prev">上一题</button><button class="primary" id="go">'+(locked?'重做本题':manual?'核对解答':'提交答案')+'</button><button id="next">下一题</button></div><div class="row alt"><button id="read">'+(visible?'收起解析':'直接看解析')+'</button><span class="hint push">'+(1+list.indexOf(q))+' / '+list.length+'</span></div><div id="explain" hidden></div><div class="links" id="links"></div><div class="links" id="related"></div>';
 dressQuestion(locked);if(up)$('card').scrollIntoView({block:'start'});
 function star(){$('fav').textContent=state.stars[q.id]?'★ 已收藏':'☆ 收藏';$('fav').setAttribute('aria-pressed',!!state.stars[q.id])}
 star();$('fav').onclick=()=>{state.stars[q.id]=!state.stars[q.id];save();star();grid()};
 $('prev').disabled=q===list[0];$('next').disabled=q===list.at(-1);$('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1);
 const val=i=>q.typ==='判断'?q.opt[i]:String.fromCharCode(65+i);
 function choices(){$('go').disabled=!locked&&!r.draft;$('opts').innerHTML=q.opt.map((s,i)=>'<button '+(locked?'disabled ':'')+'class="'+(r.draft===val(i)?'on ':'')+(visible?(q.key===val(i)?'ok':r.draft===val(i)?'bad':''):'')+'"><i>'+String.fromCharCode(65+i)+'</i><span>'+math(s)+'</span></button>').join('');Array.from($('opts').children).forEach((btn,i)=>btn.onclick=()=>{r.draft=val(i);save();choices();typeset();grid()})}
 if(choice)choices();else{$('answer').value=r.draft||'';$('answer').readOnly=locked;$('answer').oninput=()=>{r.draft=$('answer').value;save();$('grid').querySelector('.here')?.classList.toggle('draft',!!r.draft)}}
 function explain(){
 typeset();
 $('explain').hidden=!visible;$('read').textContent=visible?'收起解析':'直接看解析';if(choice)choices();if(!visible)return;
 $('explain').innerHTML='<h2>'+(locked?(r.ok?'回答正确':'需要复习'):'参考解答')+(q.key?' · '+q.key:'')+'</h2>'+solution(q)+(manual?'<div class="row"><button id="good" class="ok">自评答对</button><button class="bad" id="wrong">加入错题</button></div>':'');
 if(manual){$('good').onclick=()=>score(true);$('wrong').onclick=()=>score(false)}}
 explain();$('read').onclick=()=>{visible=!visible;explain()};
 $('go').onclick=()=>{
 if(locked){delete r.ok;r.draft='';return show(q,false,false,true)}
 if(manual){visible=true;explain();$('explain').scrollIntoView({block:'nearest'});return}
 let v=(r.draft||'').trim();if(!v)return alert('请先选择或填写答案。');
 if(choice)return score(v===q.key);
 if(!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+|\/\d+)?$/.test(v))return alert('请输入数字或分数。');
 let [a,b=1]=v.split('/');if(+b===0)return alert('分母不能为零。');score(Math.abs(a/b-Number(q.key))<1e-9)};
 const rel=bank.filter(y=>y!==q&&y.t===q.t).slice(0,5);
 if(rel.length){$('related').innerHTML='同考点 '+rel.map(y=>'<button>'+y.id+'</button>').join('');$('related').querySelectorAll('button').forEach((btn,i)=>btn.onclick=()=>jump(rel[i].id))}
}
$('record').onclick=()=>{
 const history=state.history.filter(h=>bank.some(x=>x.id===h.id));
 $('history').innerHTML='<p>已评分 '+bank.filter(marked).length+' / '+bank.length+' · 最近作答</p>'+history.slice(0,80).map(h=>'<button>'+esc(h.id)+'　'+(h.ok?'正确':'待复习')+'　'+new Date(h.time).toLocaleString()+'</button>').join('');
 $('history').querySelectorAll('button').forEach((btn,i)=>btn.onclick=()=>{$('panel').close();jump(history[i].id)});
 $('panel').showModal()
};
$('close').onclick=()=>$('panel').close();
$('backup').onclick=()=>{let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({key,state})],{type:'application/json'}));a.download='数值分析练习记录.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)};
$('restore').onclick=()=>$('file').click();
$('file').onchange=async()=>{try{let v=JSON.parse(await $('file').files[0].text());if(v.key!==key||!tabs.includes(v.state.last)||!Array.isArray(v.state.history)||!Number.isInteger(v.state.page)||Object.keys(empty()).some(k=>v.state[k]==null||typeof v.state[k]!==typeof empty()[k]))throw Error();if(confirm('用备份替换当前记录？')){state=v.state;save();location.reload()}}catch{alert('请选择本题库导出的有效记录。')}$('file').value=''};
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='answer'&&e.target.tagName==='INPUT')$('go').click()});document.onkeydown=e=>{if($('panel').open||e.target.matches('textarea,input,select')||e.altKey||e.ctrlKey||e.metaKey||!$('go'))return;if(e.key==='ArrowLeft')step(-1);if(e.key==='ArrowRight')step(1);if(e.key==='Enter'&&(!e.target.matches('button')||e.target.closest('#opts'))){e.preventDefault();$('go').click()}if(/^[A-D1-4]$/i.test(e.key))$('opts').children[parseInt(e.key)-1|| (e.key==='1'?0:e.key.toUpperCase().charCodeAt(0)-65)]?.click()};
function relevance(x){
 return '<details class="scope-fit" data-tier="'+(x.pct>=90?'high':x.pct>=65?'mid':'low')+'"><summary><strong>考试范围相关度 '+x.pct+'%</strong>'+({100:'直接覆盖',90:'直接应用',80:'紧密相关',65:'部分覆盖',45:'间接相关',25:'拓展专题',10:'低相关'})[x.pct]+'</summary><section><b>'+x.t+'</b> · '+x.basis+'<br>'+DATA.levels[x.pct]+'。'+(x.pct===100?'':x.why)+'<br>'+'2026 教学大纲'+' · 人工对照，百分比不表示命题概率。<br>'+Object.entries(DATA.levels).reverse().map(([k,v])=>k+'%　'+v).join('<br>')+'</section></details>'
}
if(!tabs.includes(tab))tab='自测';

const numberOf=x=>String(x.term===tab?x.eno:x.n),pointsOf=x=>Number(x.term===tab?x.points:x.pts)||0;
function layoutDesk(exam,single){
 const view=$('view'),bar=view.querySelector('.toolbar'),cap=view.querySelector('.cap'),side=view.querySelector('aside');
 view.className=exam?'exam':'mix';
 view.classList.toggle('whole',single);
 for(const [sel,name] of Object.entries({'.layout':'split','article':'sheet','aside':'side','.toolbar':'tools','.actions':'controls','#grid':'tiles','.cap':'line'}))view.querySelector(sel)?.classList.add(name);
 $('all').hidden=true;
 const total=DATA.extra[tab]?.total||(tab.endsWith('秋')?100:0);
 const starred=document.createElement('button');starred.id='starFilter';
 starred.onclick=()=>{$('scope').value=$('scope').value==='收藏'?'':'收藏';$('scope').oninput()};
 $('search').placeholder='题干、知识点或年份';
 for(const o of $('choose').options){
  const t=o.value;
  o.textContent=({'综合刷题':'全部来源','日常合练':'日常合练','2025秋':'2025 秋 · 2025–2026 学年期末','2024秋':'2024 秋 · 2024–2025 学年期末'})[t]||labels[t]||t;
 }
 $('reset').className='reset';
 if(!exam){
  cap.hidden=true;
  bar.append(starred,$('topic'),$('level'),$('choose'),$('type'),$('scope'),$('search'),$('shuffle'),$('chapter'),$('paperName'),$('reset'));
 }else{
  if(!$('info').querySelector('a'))$('info').textContent='';
  $('info').prepend(group.length+' 题'+(total?' · '+total+' 分':'')+(tab.endsWith('秋')?' + 附加 10 分':'')+'　');
  cap.insertAdjacentHTML('beforeend','<small class="end">进度仅保存在本浏览器</small>');
  $('scope').options[0].textContent=single?'本卷全部':'全部状态';
  bar.prepend($('scope'),$('topic'),$('level'));
  const more=document.createElement('details');
  more.innerHTML='<summary>更多筛选</summary><div class="tools"></div>';
  bar.after(more);more.lastChild.append($('chapter'),$('type'),$('paperName'),$('search'),$('shuffle'),$('reset'),$('all'));
  $('all').hidden=single;
  if(['chapter','type','paperName','search'].some(k=>$(k).value))more.open=true;
  more.className='more';
  bar.insertAdjacentHTML('beforeend','<small id="filtered"></small>');
  if(single)$('paper').textContent=['判断','单选','填数','解答'].map(k=>[k,group.filter(x=>x.typ===k).length]).filter(pair=>pair[1]).map(([k,n])=>k+' '+n+' 题').join('，')+'。'+(group.some(x=>x.key)?'客观题自动判分，解答题对照解析自评。':'对照解析逐题自评。');
 }
 side.querySelector('h2').textContent=total?'本卷得分':exam?'试卷进度':'综合进度';
 $('bar').before($('score'));$('score').hidden=!total;
 const row=$('retry').parentElement;
 row.removeChild(row.firstElementChild);side.append(row);
 $('grid').after(Object.assign(document.createElement('button'),{id:'pending',textContent:'下一道未完成题',onclick:()=>{const i=list.indexOf(q)+1,x=list.slice(i).concat(list.slice(0,i)).find(y=>!marked(y));if(x)show(x,true)}}));
 side.querySelector('.legend').textContent='绿色为答对，红色为答错，黄色为草稿。各入口共用作答记录和收藏。';
 $('retry').className='reset';
}
function updateDesk(a,c){
 const exam=papers.includes(tab),single=$('view').classList.contains('whole'),stars=group.filter(x=>state.stars[x.id]).length;
 if(!exam){
  $('starFilter').textContent='☆ 只看收藏 · '+stars;
  $('starFilter').setAttribute('aria-pressed',$('scope').value==='收藏');
  $('paper').innerHTML='<strong>共 '+list.length+' 题</strong>　<small>自测 '+list.filter(x=>x.src==='自测').length+' 题　其他练习 '+list.filter(x=>x.src!=='自测'&&!examOf(x)).length+' 题　历年卷 '+list.filter(examOf).length+' 题</small>';
 }else $('filtered').textContent=list.length+' 题 · 已收藏 '+stars+' 题';
 $('pending').disabled=a===list.length;
 $('stats').textContent='答对 '+c+'　答错 '+(a-c)+'　正确率 '+(a?Math.round(c/a*100)+'%':'—');
 if(!$('score').hidden){
  const base=group.filter(x=>x.n!=='附加'),extra=group.find(x=>x.n==='附加');
  const sum=arr=>arr.reduce((s,x)=>s+(rec(x).ok?pointsOf(x):0),0);
  $('score').innerHTML='<strong class="big">'+sum(base)+'</strong> / '+(DATA.extra[tab]?.total||100)+' 分'+(extra?'　附加 '+sum([extra])+' / '+pointsOf(extra):'');
  $('count').textContent='已评 '+group.filter(marked).length+' / '+group.length;
  $('bar').max=group.length;$('bar').value=group.filter(marked).length;
 }
 let last='';
 const section=x=>numberOf(x).match(/^([一二三四五六七八九十]+)\d+$/)?.[1]||(x.n==='附加'?'附加':'解答');
 Array.from($('grid').children).forEach((b,i)=>{
  const x=list[i],n=numberOf(x);
  b.firstChild.textContent=single?n.replace(/^[一二三四五六七八九十]+(?=\d)/,''):i+1;
  b.classList.toggle('draft',!marked(x)&&!!rec(x).draft);
  if(single&&!order.length&&list.length===group.length){
   const k=section(x);
   if(last!==k){
    const g=group.filter(y=>section(y)===k),pts=g.reduce((s,y)=>s+pointsOf(y),0);
    const label=k==='解答'||k==='附加'?k+'题':k+' '+(g.every(y=>y.typ==='判断')?'判断题':g.some(y=>y.typ==='填数')?'填空题':'小题');
    b.before(Object.assign(document.createElement('div'),{className:'group',textContent:label+(pts?' · '+pts+' 分':'')}));last=k;
   }
  }
 });
}
function dressQuestion(locked){
 const single=$('view').classList.contains('whole'),n=numberOf(q),p=pointsOf(q);
 const title=single?(n.match(/^([一二三四五六七八九十]+)(\d+)$/)?n.replace(/^(\D+)(\d+)$/,'$1 '+q.typ+'题 · 第 $2 题'):n+' · '+q.typ+'题'):(labels[q.src]||q.src)+' · '+q.typ;
 $('tag').innerHTML=esc(title)+' <small>'+(single&&p?p+' 分　':'')+(list.indexOf(q)+1)+' / '+list.length+'</small>';
 $('meta').hidden=single;
 $('meta').prepend(q.id+' · ');
 $('card').querySelector('.alt span').textContent='查看解析不计分';
 $('card').querySelector('.actions').classList.add('controls','line');
 $('card').querySelector('.alt').classList.add('divider','line');
 $('fav').className='push';
 $('opts').className=q.typ==='判断'?'answers':'answers mx-options';
 if(q.typ==='判断'&&!locked)$('go').textContent='提交判断';
 $('go').classList.add('solid');
}



start(tab);

