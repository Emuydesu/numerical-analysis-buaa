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
if(!state.twoModes){state.last='日常合练';state.twoModes=true}
let tab=state.last,group,list,q,order=[],visible=false,redo=false;
const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const math=x=>x.split('$').map((v,i,parts)=>{
 if(!(i%2))return esc(v);
 const block=/\\begin\{(?:[pbv]?matrix|array|cases|aligned)\}/.test(v)||v.length>61;
 let inner=katex.renderToString(v.replace(/\\sum(?![A-Za-z])(?!\s*\\(?:no)?limits)/g,'\\sum\\limits'),{throwOnError:true,strict:false,output:'html',displayMode:false});
 const tail=(parts[i+1]||'').match(/^[ \t]*([。，、；：！？）】」』”’]+|[,.!?;:](?!\d))/u);
 if(tail){
  const temp=document.createElement('template');temp.innerHTML=inner;
  const last=[...temp.content.querySelectorAll('.katex-html > .base')].at(-1);
  if(last){
   const mark=document.createElement('span');mark.className='math-end';mark.textContent=tail[1];last.append(mark);
   inner=temp.innerHTML;parts[i+1]=parts[i+1].slice(tail[0].length);
  }
 }
 return '<span class="eq'+(block?' wide':'')+'" aria-label="'+esc(v)+'">'+inner+'</span>';
}).join('');
function solution(x){
 const proof=/证明|试证|求证/.test(x.q)&&!/求解|计算/.test(x.q);
 const head=proof?'证明':'解';
 const lines=x.a.split(/\n+/).flatMap(row=>row.split(/(?<=。)(?![）】])/u)).map(s=>s.trim()).filter(Boolean);
 return '<div class="work"><b>'+head+'</b>'+lines.map((s,i)=>{
 if(/^方法[一二]　/.test(s))return '<div style="clear:both;font-weight:700;padding:.45em 0">'+esc(s)+'</div>';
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


const rec=x=>storeForMode()[x.id]||{}, marked=x=>typeof rec(x).ok==='boolean';
function menu(name,values){return '<select id="'+name+'" aria-label="'+values[0]+'">'+values.map((v,i)=>'<option value="'+(i?esc(v):'')+'">'+esc(v)+'</option>').join('')+'</select>'}
function start(t,reset=false){
 $('view').className='';tab=t;state.last=t;order=[];if(reset)state.filters[t]={};save();
 const exam=papers.includes(t),doc=docs.includes(t);
 $('app').classList.remove('everyday');
 if(!doc){if(exam)state.exam=t;else if(!mixed())state.daily=t;save()}
 $('nav').innerHTML='<button aria-pressed="'+(!exam&&!doc&&!mixed())+'">日常练习</button><button aria-pressed="'+mixed()+'">综合刷题</button><button aria-pressed="'+exam+'">历年试卷</button>';
 $('nav').children[0].onclick=()=>start(state.daily&&state.daily!=='综合刷题'?state.daily:'日常合练');
 $('nav').children[1].onclick=()=>start('综合刷题');$('nav').children[2].onclick=()=>start(state.exam||'2025秋');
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
 $('retry').onclick=()=>{if(list.length&&confirm('重置当前组的最新评分与草稿？各入口共用同一题的进度，历史和收藏保留。')){for(const x of list)delete storeForMode()[x.id];show(list[0])}};
 $('paper').textContent=DATA.extra[t]?DATA.extra[t].name+' · 依题面标注学期，部分题目与模拟题重合 · 满分 '+DATA.extra[t].total+' 分':t.endsWith('秋')?'正卷 100 分 · 附加 10 分 · 整题自评':single?'按卷内顺序练习 · 整题自评':'作答与收藏自动保存在当前浏览器 · 方向键切题';
 layoutDesk(exam,single);prepareMode(exam,single);refresh(state.pos[t]);
}
function refresh(id){
 const f=state.filters[tab],s=(f.search||'').trim().toLowerCase();
 list=group.filter(x=>(!mixed()||sourceMatch(x,f.from)&&(!f.onlyStars||state.stars[x.id]))&&(!f.paperName||x.paper===f.paperName)&&(!f.level||(f.level.startsWith('低于')?x.pct<80:f.level.includes('以上')?x.pct>=parseInt(f.level):x.pct===parseInt(f.level)))&&(!f.chapter||parseInt(f.chapter)===x.c)&&(!f.type||x.typ===f.type)&&(!f.topic||x.t===f.topic)&&(!f.scope||({'未做':!marked(x),'错题':rec(x).ok===false,'收藏':state.stars[x.id],'已答对':rec(x).ok})[f.scope])&&[x.id,x.t,x.q,examOf(x),x.paper,x.basis,x.term?x.term+x.eno:'',...x.opt].join(' ').toLowerCase().includes(s));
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
 updateDesk(a,c);modeStats(a,c);const h=$('grid').querySelector('.here');if(h){let g=$('grid'),delta=h.getBoundingClientRect().top-g.getBoundingClientRect().top;if(delta<0||delta>g.clientHeight-36)g.scrollTop+=delta-90}
}
function step(i){const next=list[list.indexOf(q)+i];if(next)show(next,true)}
function score(ok,partial=0){const r=storeForMode()[q.id];r.partial=partial;r.ok=ok;r.time=Date.now();state.history.unshift({id:q.id,time:r.time,ok,mode:modeName(),partial});save();show(q)}
function jump(id,inMixed=false){let x=bank.find(y=>y.id===id);const dest=inMixed?'综合刷题':examOf(x)||(x.paper==='习题课'?'习题课':x.src);state.pos[dest]=id;start(dest,true);window.scrollTo(0,0)}
function show(x,up=false,reveal=false,again=false){
 q=x;save();grid();if(!x){$('card').innerHTML='<h2>本组没有匹配的题目</h2><p>换一个条件或重置筛选即可继续。</p>';return}
 state.pos[tab]=q.id;const r=storeForMode()[q.id]??={};save();redo=again;visible=reveal||(!again&&marked(q));
 const choice=q.opt.length>0,manual=!q.key,locked=marked(q)&&!again;
 $('card').innerHTML='<div class="row"><b id="tag">'+(q.term===tab?q.term+q.eno:q.id)+' · '+q.typ+(q.term===tab?' · '+q.points+' 分':q.pts?' · '+q.pts+' 分':'')+'</b><button id="fav" class="push subtle"></button></div><div id="meta" class="hint">第 '+q.c+' 章　/　'+q.t+(q.paper?'　·　'+q.paper:'')+(q.term?'　·　'+(tab===q.term?q.id:q.term+q.eno):'')+'</div>'+relevance(q)+'<div id="stem">'+math(q.q)+'</div><div id="opts"></div>'+
 (choice?'':manual?'<textarea id="answer" placeholder="记录思路或答案，自动保存。也可以在纸上演算。" aria-label="草稿"></textarea>':'<input id="answer" aria-label="数字答案" placeholder="填写数值，可用分数">')+
 '<div class="row actions"><button id="prev">上一题</button><button class="primary" id="go">'+(locked?'重做本题':manual?'核对解答':'提交答案')+'</button><button id="next">下一题</button></div><div class="row alt"><button id="read">'+(visible?'收起解析':'直接看解析')+'</button><span class="hint push">'+(1+list.indexOf(q))+' / '+list.length+'</span></div><div id="explain" hidden></div><div class="links" id="links"></div><div class="links" id="related"></div>';
 dressQuestion(locked);addKnowledge(q);if(up)$('card').scrollIntoView({block:'start'});
 function star(){$('fav').textContent=state.stars[q.id]?'★ 已收藏':'☆ 收藏';$('fav').setAttribute('aria-pressed',!!state.stars[q.id])}
 markHigh();star();$('fav').onclick=()=>{state.stars[q.id]=!state.stars[q.id];save();star();grid()};
 $('prev').disabled=q===list[0];$('next').disabled=q===list.at(-1);$('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1);
 let shift=r.rotation||0;const val=i=>q.typ==='判断'?q.opt[i]:String.fromCharCode(65+i);
 function choices(){$('go').disabled=!locked&&!r.draft;$('opts').innerHTML=q.opt.map((_,j)=>{let i=(j+shift)%q.opt.length,s=q.opt[i];return '<button '+(locked?'disabled ':'')+'class="'+(r.draft===val(i)?'on ':'')+(visible?(q.key===val(i)?'ok':r.draft===val(i)?'bad':''):'')+'"><i>'+String.fromCharCode(65+i)+'</i><span>'+math(s)+'</span></button>'}).join('');Array.from($('opts').children).forEach((btn,i)=>btn.onclick=()=>{r.draft=val((i+shift)%q.opt.length);save();choices();typeset();grid()})}
 if(q.typ==='单选'&&!locked&&!mixed()&&!papers.includes(tab)){
 $('read').insertAdjacentHTML('afterend','<button id="version">换选项顺序</button>');
 $('version').onclick=()=>{shift=(shift+1)%q.opt.length;r.rotation=shift;save();choices();typeset()};
 }
 if(choice)choices();else{$('answer').value=r.draft||'';$('answer').readOnly=locked;$('answer').oninput=()=>{r.draft=$('answer').value;save();$('grid').querySelector('.here')?.classList.toggle('draft',!!r.draft)}}
 function explain(){
 typeset();
 $('backToAnswer')?.remove();
 if(visible&&!locked){
  $('read').insertAdjacentHTML('afterend','<button id="backToAnswer">返回作答</button>');
  $('backToAnswer').onclick=()=>{visible=false;explain();$('stem').scrollIntoView({block:'center'})};
 }
 $('explain').hidden=!visible;$('read').textContent=visible?'收起解析':'直接看解析';if(choice)choices();if(!visible)return;
 $('explain').innerHTML='<h2>'+(locked?(r.ok?'回答正确':'需要复习'):'参考解答')+(q.key?' · '+q.key:'')+'</h2>'+solution(q)+(manual?'<div class="row"><button id="good" class="ok">自评答对</button><button class="bad" id="wrong">加入错题</button></div>':'');
 $('explain').insertAdjacentHTML('beforeend','<button id="reviewConcept">回看知识点分析 ↑</button>');
 $('reviewConcept').onclick=()=>{const el=$('card').querySelector('.knowledge');el.open=true;fitMath();el.scrollIntoView({block:'start'});el.querySelector('summary').focus({preventScroll:true})};
 addMarking(manual,locked,r);if(manual){$('good').onclick=()=>score(true);$('wrong').onclick=()=>score(false)}}
 explain();$('read').onclick=()=>{visible=!visible;explain()};
 $('go').onclick=()=>{
 if(locked){delete r.ok;delete r.partial;r.draft='';return show(q,false,false,true)}
 if(manual){visible=true;explain();$('explain').scrollIntoView({block:'nearest'});return}
 let v=(r.draft||'').trim();if(!v)return alert('请先选择或填写答案。');
 if(choice)return score(v===q.key);
 if(!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+|\/\d+)?$/.test(v))return alert('请输入数字或分数。');
 let [a,b=1]=v.split('/');if(+b===0)return alert('分母不能为零。');score(Math.abs(a/b-Number(q.key))<1e-9)};
 const rel=bank.filter(y=>y!==q&&y.t===q.t).slice(0,5);
 if(rel.length){$('related').innerHTML='同考点 '+rel.map(y=>'<button>'+y.id+'</button>').join('');$('related').querySelectorAll('button').forEach((btn,i)=>btn.onclick=()=>jump(rel[i].id,mixed()))}
}
$('record').onclick=logPanel;
$('close').onclick=()=>$('panel').close();
$('backup').onclick=()=>{let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({key,state})],{type:'application/json'}));a.download='数值分析练习记录.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)};
$('restore').onclick=()=>$('file').click();
$('file').onchange=async()=>{try{let v=JSON.parse(await $('file').files[0].text());if(v.key!==key||!tabs.includes(v.state.last)||!Array.isArray(v.state.history)||!Number.isInteger(v.state.page)||Object.keys(empty()).some(k=>v.state[k]==null||typeof v.state[k]!==typeof empty()[k]))throw Error();if(confirm('用备份替换当前记录？')){state=v.state;save();location.reload()}}catch{alert('请选择本题库导出的有效记录。')}$('file').value=''};
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='answer'&&e.target.tagName==='INPUT')$('go').click()});document.onkeydown=e=>{if($('panel').open||e.target.matches('textarea,input,select')||e.altKey||e.ctrlKey||e.metaKey||!$('go'))return;if(e.key==='ArrowLeft')step(-1);if(e.key==='ArrowRight')step(1);if(e.key==='Enter'&&(!e.target.matches('button')||e.target.closest('#opts'))){e.preventDefault();$('go').click()}if(/^[A-D1-4]$/i.test(e.key)){const btns=[...$('opts').children];(Number(e.key)?btns[Number(e.key)-1]:btns.find(b=>b.querySelector('i').textContent===e.key.toUpperCase()))?.click()}};
function relevance(x){
 return '<details class="scope-fit" data-tier="'+(x.pct>=90?'high':x.pct>=65?'mid':'low')+'"><summary><strong>考试范围相关度 '+x.pct+'%</strong>'+({100:'直接覆盖',90:'直接应用',80:'紧密相关',65:'部分覆盖',45:'间接相关',25:'拓展专题',10:'低相关'})[x.pct]+'</summary><section><b>'+x.t+'</b> · '+x.basis+'<br>'+DATA.levels[x.pct]+'。'+(x.pct===100?'':x.why)+'<br>'+'2026 教学大纲'+' · 人工对照，百分比不表示命题概率。<br>'+Object.entries(DATA.levels).reverse().map(([k,v])=>k+'%　'+v).join('<br>')+'</section></details>'
}
if(!tabs.includes(tab))tab='日常合练';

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
  const sum=arr=>arr.reduce((s,x)=>s+earned(x),0);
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
 if(!mixed()&&!papers.includes(tab)){
 $('tag').textContent='第 '+(group.indexOf(q)+1)+' 题 · '+q.typ+' · '+q.t;
 $('card').querySelector('.alt span').textContent=(list.indexOf(q)+1)+' / '+list.length;
 $('fav').classList.add('subtle');
 }
 if(q.typ==='判断'&&!locked)$('go').textContent='提交判断';
 $('go').classList.add('solid');
}



const conceptMap={
 "重根示例":["43","为什么 Newton 法也可能只有一阶","取 $f(x)=x^2$，根是 $0$，且 $f'(0)=0$。代入 Newton 公式得 $x_{k+1}=x_k-x_k^2/(2x_k)=x_k/2$。","从 1 出发依次得到 0.5、0.25、0.125。它们与零的距离每次减半，所以 $|e_{k+1}|/|e_k|=1/2$。若除以上一步误差的平方，比值为 $1/(2|e_k|)$，反而趋于无穷。故此例仅一阶收敛。"],
 "误差传播": [
  "12",
  "输入误差怎样传给函数值",
  "把输入改为 $x+\\Delta x$，一阶变化约为 $f'(x)\\Delta x$。若要严格上界，取整段区间上 $|f'|$ 的最大值再乘输入误差限。",
  "相对误差还要除以输出值的绝对值。对幂函数 $x^r$，小相对误差约放大 $|r|$ 倍。"
 ],
 "有效数字": [
  "12",
  "半个末位单位",
  "把近似值写成 $\\pm0.a_1a_2\\cdots\\times10^m$，首位非零。保证 $n$ 位有效数字的绝对误差限是 $\\tfrac12 10^{m-n}$。",
  "已知误差界时找满足条件的最大位数。反过来设计精度时，找能使半个末位单位满足要求的最小位数。"
 ],
 "数值稳定性": [
  "12",
  "舍入误差与消去",
  "两个很接近的数相减时，前面相同的数字抵消，剩下的有效数字可能很少。先看能否通分、提取公因式或乘共轭式。",
  "比较改写前后的量级。若涉及一元二次方程，可先算不发生消去的根，再利用两根之积求另一个根。"
 ],
 "递推误差": [
  "12",
  "用误差递推判断方向",
  "把近似递推式与精确递推式相减。若 $e_{k+1}=a_k e_k+r_k$，旧误差会乘 $a_k$，本步舍入又引入 $r_k$。",
  "先把新舍入设为零，看初始扰动的乘积是否增长。反向递推时乘子变为倒数，需另选可靠的起点。"
 ],
 "范数": [
  "12",
  "矩阵对向量的最大放大倍数",
  "诱导范数为 $\\max_{x\\ne0}\\|Ax\\|/\\|x\\|$。矩阵 1 范数取绝对列和最大值，无穷范数取绝对行和最大值。",
  "2 范数是 $\\sqrt{\\lambda_{\\max}(A^TA)}$。所有元素平方和开方得到 Frobenius 范数，两者通常不同。"
 ],
 "条件数": [
  "22",
  "残差小能否保证解准确",
  "对于可逆矩阵，$\\kappa(A)=\\|A\\|\\|A^{-1}\\|$。令 $r=b-A\\hat x$，则 $x-\\hat x=A^{-1}r$。",
  "相对解误差至多为条件数乘相对残差。条件数很大时，这一上界可能很松，不能只凭残差小判定解准确。"
 ],
 "消元": [
  "22",
  "把方程组化为上三角",
  "在第 $k$ 列，用第 $i$ 行减去主元行的 $a_{ik}/a_{kk}$ 倍。右端项也必须作同样变换。",
  "每步都用更新后的系数。若主元为零先判断能否换行。消元完成后从末行向上回代。"
 ],
 "列主元": [
  "22",
  "列内选最大，交换整行",
  "在当前列尚未消去的元素中选绝对值最大者作主元。这样消元乘子的绝对值不超过 1。",
  "换行作用于当时的行序和右端项。写 $PA=LU$ 时，已存入 $L$ 的前几列也要同步交换相应行。"
 ],
 "LU 分解": [
  "22",
  "三角分解与回代",
  "Doolittle 分解把消元乘子放在单位下三角矩阵 $L$ 中，消元结果为 $U$。由 $Ax=b$ 依次解 $Ly=b$、$Ux=y$。",
  "若改成单位上三角形式，将 $U$ 每行的对角因子提到左边。对称正定矩阵还可用 $A=GG^T$。"
 ],
 "带状矩阵": [
  "22",
  "带宽决定参与消元的元素",
  "三对角方程中，每一行只和相邻未知量耦合。无换行消元时只用前一行消去当前行的次对角元。",
  "追赶法先向前更新主对角和右端，再向后回代。逐步检查分母非零，计算量与阶数成正比。"
 ],
 "正定性": [
  "22",
  "正定性判别",
  "实对称矩阵正定意味着任意 $z\\ne0$ 都满足 $z^TAz>0$。也可以检查所有顺序主子式是否为正。",
  "只有非负性时最多能保证半正定。寻找使二次型等于零的非零向量，就能否定正定性。"
 ],
 "线性迭代": [
  "23",
  "迭代矩阵与收敛",
  "把每轮更新写成 $x^{(k+1)}=Mx^{(k)}+g$。减去不动点等式得 $e^{(k+1)}=Me^{(k)}$。对任意初值收敛的充要条件是 $\\rho(M)<1$。",
  "Jacobi 全用旧值，G-S 立即使用本轮新值。严格行对角占优可保证二者收敛，对称正定可保证 G-S 收敛。"
 ],
 "列满秩": [
  "23",
  "为什么列满秩能保证 G-S 收敛",
  "列满秩表示各列线性无关，所以 $Az=0$ 只有零解。取任意 $z\\ne0$，就有 $z^TA^TAz=\\|Az\\|_2^2>0$。",
  "$A^TA$ 还满足对称性，因而是对称正定矩阵，可以直接使用 G-S 收敛定理。这个条件不能保证 Jacobi 必收敛。"
 ],
 "谱半径": [
  "23",
  "谱半径与范数的区别",
  "谱半径 $\\rho(M)=\\max_i|\\lambda_i|$ 描述反复乘矩阵时的渐近增长率。三角矩阵只需看对角元。",
  "任意相容的诱导范数都给出上界 $\\rho(M)\\le\\|M\\|$。范数小于 1 足以证明收敛，范数大于等于 1 时还要继续判断。"
 ],
 "SOR": [
  "23",
  "在 G-S 更新量上松弛",
  "先按 G-S 思路用已更新的分量算候选值，再取旧值加上 $\\omega$ 倍的候选改变量。$\\omega=1$ 就是 G-S。",
  "收敛要求 $0<\\omega<2$。当系数矩阵对称正定时，这个条件也充分。一般矩阵仍要检查迭代矩阵的谱半径。"
 ],
 "幂法": [
  "32",
  "反复乘矩阵为何突出主特征值",
  "在特征向量基下，每乘一次 $A$，各分量分别乘对应的特征值。若最大模特征值唯一且初始向量在该方向分量非零，归一化后主方向会逐渐占优。",
  "归一化防止数值过大或过小。负主特征值可能使方向交替变号，估计特征值时要保留符号。"
 ],
 "移位反幂法": [
  "32",
  "从最近的特征值变成最大模",
  "若 $Av=\\lambda v$，则 $(A-sI)^{-1}$ 对应的特征值为 $1/(\\lambda-s)$。距离移位量 $s$ 最近的特征值最突出。",
  "每轮解 $(A-sI)y=x$ 并归一化。若得到逆矩阵的特征值 $\\mu$，原值为 $s+1/\\mu$。移位不能恰好使矩阵奇异。"
 ],
 "分块读谱": [
  "33",
  "从三角结构读取特征值",
  "分块上三角矩阵的特征多项式等于各对角块特征多项式之积。先找对角块之间的零块。",
  "一阶块直接读数，二阶块解 $\\lambda^2-\\operatorname{tr}(B)\\lambda+\\det B=0$。块内有非零次对角元时不能只读主对角线。"
 ],
 "正交相似变换": [
  "30",
  "相似变换保留特征值",
  "正交矩阵满足 $Q^{-1}=Q^T$，所以 $Q^TAQ$ 与 $A$ 相似，有相同的特征多项式。",
  "若 $A=QR$，则 $RQ=Q^TAQ$。只在一侧乘正交矩阵通常不能保证特征值不变。"
 ],
 "反射矩阵": [
  "30",
  "Householder 反射",
  "对非零向量 $v$，$H=I-2vv^T/(v^Tv)$ 把平行于 $v$ 的分量反向，垂直分量保持不变。",
  "因此 $H^T=H$ 且 $H^2=I$。构造消元反射时，让 $v$ 沿原向量与等长目标向量之差的方向。"
 ],
 "二分法": [
  "42",
  "靠异号区间锁定根",
  "连续函数在两端异号，则区间内至少有一根。取中点后保留异号的一半，若中点恰为根就停止。",
  "完成 $k$ 次折半后区间长度为 $(b-a)/2^k$，再取该区间中点时误差至多为长度的一半。"
 ],
 "局部收敛": [
  "42",
  "不动点与压缩条件",
  "先验证 $\\varphi(\\alpha)=\\alpha$。若导数连续且 $|\\varphi'(\\alpha)|<1$，则从足够近的初值出发会收敛。等于 1 时该判据失效。",
  "要证明整个区间内任意初值收敛，需检查映射不出区间，并给出统一的导数绝对值上界 $L<1$。"
 ],
 "收敛阶": [
  "42",
  "找误差展开的第一个非零项",
  "设 $e_k=x_k-\\alpha$。若 $|e_{k+1}|/|e_k|^p$ 趋于有限正数，则收敛阶为 $p$。",
  "对光滑不动点迭代，先保证不动点成立，再令一至 $p-1$ 阶导数在根处为零，并验证第 $p$ 阶导数非零。线性收敛还要求误差常数小于 1。"
 ],
 "Newton 法": [
  "43",
  "用切线的零点逼近真根",
  "由 $f(x_k)+f'(x_k)(x_{k+1}-x_k)=0$ 得 $x_{k+1}=x_k-f(x_k)/f'(x_k)$。",
  "光滑函数的单根附近通常二阶收敛。遇到 $m$ 重根时普通法一般降为线性，可将修正量乘以已知重数 $m$。"
 ],
 "非线性方程组": [
  "43",
  "用雅可比矩阵解修正量",
  "在当前点把各方程一阶展开，解 $J_F(x_k)s=-F(x_k)$，再令 $x_{k+1}=x_k+s$。",
  "雅可比矩阵的行对应方程，列对应变量。检查右端的负号以及每轮是否需要重新计算雅可比矩阵。"
 ],
 "迭代加速": [
  "43",
  "消去线性误差的主项",
  "若相邻误差之比近似为同一常数，可由连续三项估计极限。Aitken 加速取 $x_k-(x_{k+1}-x_k)^2/(x_{k+2}-2x_{k+1}+x_k)$。",
  "使用前先检查分母。分母接近零会放大舍入误差。"
 ],
 "Lagrange 插值": [
  "52",
  "基函数如何选中一个节点",
  "第 $i$ 个基函数 $\\ell_i(x)=\\prod_{j\\ne i}(x-x_j)/(x_i-x_j)$ 在自己的节点等于 1，在其余节点等于 0。所以插值式为 $\\sum_i y_i\\ell_i(x)$。",
  "用 $n+1$ 个互异节点可精确再现次数不超过 $n$ 的多项式。余项含 $n+1$ 阶导数和全部节点因子的乘积。"
 ],
 "Newton 插值": [
  "52",
  "差商与逐项增加节点",
  "一阶差商是两点间的斜率。高阶差商由后段差商减前段差商，再除以末节点与首节点之差。",
  "第 $k$ 项的系数为 $f[x_0,\\ldots,x_k]$，乘前 $k$ 个因子 $\\prod_{i=0}^{k-1}(x-x_i)$。增加节点时保留原有各项。"
 ],
 "Hermite 插值": [
  "52",
  "函数值与导数各占一个条件",
  "若节点给出函数值和一阶导数，就把它写两次，令 $f[x_i,x_i]=f'(x_i)$。同一节点重复 $r+1$ 次的差商为 $f^{(r)}(x_i)/r!$。",
  "各点从函数值起连续给出 $m_i$ 个条件，总数为 $N$。插值次数至多 $N-1$，余项为 $f^{(N)}(\\xi)\\prod_i(x-x_i)^{m_i}/N!$。"
 ],
 "分段插值": [
  "53",
  "先定位小区间",
  "只用目标点所在区间的端点数据构造局部多项式。令 $t=(x-x_i)/(x_{i+1}-x_i)$，线性插值为 $(1-t)y_i+ty_{i+1}$。",
  "若两端还给斜率，可用分段三次 Hermite。把导数换成对 $t$ 的导数时要乘区间长度。"
 ],
 "样条": [
  "53",
  "拼接条件与边界条件",
  "普通三次插值样条在每段次数至多为 3，经过全部节点，内节点处函数值、一阶和二阶导数连续。",
  "还需两个边界条件。自然边界令两端二阶导数为零，夹持边界给出两端一阶导数。验证时逐项检查左右极限。"
 ],
 "B 样条": [
  "50",
  "局部支撑与节点重数",
  "B 样条用局部基函数拼成曲线。次数为 $p$ 的基函数 $N_{i,p}$ 在节点区间 $[t_i,t_{i+p+1}]$ 之外为零。",
  "先区分阶数和次数。内节点重数为 $r$ 时，通常保证到 $p-r$ 阶导数连续，重复节点会降低光滑性。"
 ],
 "最小二乘": [
  "54",
  "让所有偏差的平方和最小",
  "取值矩阵 $V_{ij}=\\varphi_j(x_i)$ 的每一行对应一个数据点，每一列对应一个基函数。残差 $Vc-y$ 记录各点拟合值减观测值。",
  "最小化 $\\sum_i w_i(P(x_i)-y_i)^2$ 得 $V^TWVc=V^TWy$，其中 $W$ 为权重对角阵。无权时取单位阵。各列线性无关时解唯一。"
 ],
 "逐点插值": [
  "54",
  "点数和系数个数相同，为什么仍可能有误差",
  "$x_0,\\ldots,x_m$ 表示 $m+1$ 个横坐标。$P(x)=\\sum_{j=0}^n c_j\\varphi_j(x)$ 表示选好 $n+1$ 个函数，再调整各自的系数。逐点插值要求每个 $P(x_i)=y_i$，最小二乘只要求误差平方和尽量小。",
  "同样是两个系数，直线 $a+bx$ 能穿过任意两个横坐标不同的点，而 $a+bx^2$ 在 $-1$ 与 $1$ 处总是一样高。若要匹配这两个位置的不同高度，怎么调系数都没用。",
  "$m=n$ 只保证取值矩阵为方阵。要保证对任意数据均能插值，还要求它可逆。若指定基为 $1,x,\\ldots,x^n$ 且节点互异，则这个条件自动满足。"
 ],
 "正交化": [
  "54",
  "逐项减去在已有方向上的投影",
  "连续内积取 $(u,v)=\\int_a^b w(x)u(x)v(x)\\,dx$，离散内积改为加权求和。",
  "令 $p_k=x^k-\\sum_{j<k}(x^k,p_j)p_j/(p_j,p_j)$。权函数不能漏。对称区间配偶权时，奇函数的带权积分为零。"
 ],
 "最佳平方逼近": [
  "54",
  "误差与整个逼近空间正交",
  "最小化 $\\int_a^b w(x)[f(x)-P(x)]^2\\,dx$ 时，误差与每个基函数都正交，即 $(f-P,\\varphi_i)=0$。",
  "正交基下可单独算 $c_i=(f,\\varphi_i)/(\\varphi_i,\\varphi_i)$。普通基下须联立求解，不能漏掉交叉项。"
 ],
 "切比雪夫多项式": [
  "55",
  "余弦表示与递推",
  "第一类切比雪夫多项式满足 $T_n(\\cos\\theta)=\\cos(n\\theta)$。由余弦加法公式得 $T_{n+1}=2xT_n-T_{n-1}$。",
  "用 $T_0=1,T_1=x$ 起算。求零点时先解 $\\cos(n\\theta)=0$ 再取余弦。区间变换时先映到 $[-1,1]$。"
 ],
 "二元插值": [
  "55",
  "沿两个方向先后插值",
  "若数据在矩形网格上，可在固定纵坐标的每一行先做一次一元插值，再对所得结果沿另一方向插值。",
  "权重是两个方向基函数的乘积 $\\ell_i(x)L_j(y)$。双线性插值含 $xy$ 项，共用四个角点。"
 ],
 "最佳一致逼近": [
  "50",
  "控制最坏位置的误差",
  "一致逼近最小化 $\\max_{x\\in[a,b]}|f(x)-P(x)|$。先检查端点和误差函数的内部极值点。",
  "连续函数的最佳 $n$ 次多项式逼近可由至少 $n+2$ 个依次交替、绝对值等于最大误差的点判定。平方误差最小不保证最大误差也最小。"
 ],
 "代数精度": [
  "62",
  "第一个失效的单项式",
  "把 $1,x,x^2,\\ldots$ 依次代入求积公式，与精确积分比较。若首次失败在 $x^k$，代数精度为 $k-1$。",
  "有未知节点或系数时先列低次矩条件求参数，再验证下一次。对称区间配偶权与对称公式会自动通过奇次检验。"
 ],
 "Gauss 求积": [
  "63",
  "正交多项式决定节点",
  "对于带权积分，取同一权函数下 $n$ 次正交多项式的零点为节点。用 $\\sum_i A_i x_i^k=\\int_a^b w(x)x^k\\,dx$ 求权重。",
  "标准正权条件下 $n$ 点 Gauss 公式有 $2n-1$ 次代数精度。节点多项式的平方在各节点为零而积分为正，故不能再高。"
 ],
 "Simpson": [
  "62",
  "每两小段共用一条抛物线",
  "若相邻节点间距为 $h$，小段数必须为偶数。按 $1,4,2,4,\\ldots,2,4,1$ 加权，再乘 $h/3$。",
  "若以每组两小段的总宽 $H=2h$ 记步长，前因子为 $H/6$。单组对三次多项式精确，复化误差通常为四阶。"
 ],
 "复化求积": [
  "62",
  "把每段公式相加",
  "有 $N+1$ 个等距节点时小段数为 $N$，步长 $h=(b-a)/N$。复化梯形的首末权为 1，内部权为 2，整体乘 $h/2$。",
  "函数足够光滑时梯形误差为 $O(h^2)$，Simpson 为 $O(h^4)$。加密一倍，误差主项分别约缩至原来的四分之一和十六分之一。"
 ],
 "外推": [
  "63",
  "用两个步长消去低阶误差",
  "若 $Q(h)=I+Ch^p+\\cdots$，步长减半后同一误差项缩为原来的 $2^{-p}$。",
  "取 $[2^pQ(h/2)-Q(h)]/(2^p-1)$ 消去该项。梯形公式先取 $p=2$，后续按偶次幂依次消去。"
 ],
 "数值微分": [
  "60",
  "用 Taylor 展开匹配导数",
  "将各节点的函数值在目标点展开，令常数项抵消、目标导数系数为 1，再尽量消去其余低阶项。",
  "中心差分 $[f(x+h)-f(x-h)]/(2h)$ 的截断误差通常为二阶。步长过小会放大减法中的舍入误差。"
 ],
 "存在唯一性": [
  "75",
  "对因变量检查 Lipschitz 条件",
  "固定 $x$，若 $|f_y|\\le L$，由中值定理得 $|f(x,u)-f(x,v)|\\le L|u-v|$。这里不要求 $L<1$。",
  "配合连续性可保证初值附近解存在唯一。要覆盖整个区间，还需确认条件在解经过的范围内一直成立。"
 ],
 "Euler 法": [
  "72",
  "从斜率估算下一点",
  "显式 Euler 用左端斜率，$y_{k+1}=y_k+hf(x_k,y_k)$。隐式 Euler 用下一点的斜率，一般需要解方程。",
  "改进 Euler 先用显式方法预测，再取起点和预测点斜率的平均值。它通常是二阶方法。"
 ],
 "局部截断误差": [
  "72",
  "只考察一步新产生的误差",
  "假设本步起点精确。将精确解和数值更新都按 $h$ 展开，利用 $y'=f$、$y''=f_x+f_yf$ 统一写法。",
  "若一步误差未除以 $h$，第一项是 $h^{p+1}$ 则方法为 $p$ 阶。求参数时逐次匹配系数，最后验证下一阶是否仍相同。"
 ],
 "绝对稳定性": [
  "73",
  "看扰动经过一步是否衰减",
  "将测试方程 $y'=\\lambda y$ 代入单步法，整理为 $y_{k+1}=R(z)y_k$，其中 $z=h\\lambda$。",
  "衰减要求 $|R(z)|<1$。显式 Euler 有 $R(z)=1+z$，实负 $\\lambda$ 下取 $0<h<2/|\\lambda|$。边界是否计入要看是否要求严格衰减。"
 ],
 "多步法": [
  "74",
  "历史值、阶数与稳定性",
  "多步法利用若干旧节点的信息。判阶时把各节点的精确值和导数在同一点展开，依次比较 $h$ 的幂次。",
  "判零稳定时检查第一特征多项式的根都在闭单位圆内，且单位圆上的根为单根。绝对稳定则要代入测试方程另行判断。"
 ],
 "收敛性": [
  "74",
  "局部误差怎样累积",
  "固定终点，让步长趋于零，数值解趋于精确解才称为收敛。单步初始误差和以后各步新误差都要考虑。",
  "对线性多步法，在起步值收敛等通常条件下，相容性与零稳定性共同保证收敛。单看局部误差阶数不够。"
 ],
 "方程组稳定性": [
  "74",
  "把标量放大因子换成矩阵",
  "线性系统 $y'=Ay$ 用显式 Euler 后，更新矩阵为 $I+hA$。一般单步法可写成 $R(hA)$。",
  "若要求所有模态衰减，检查每个特征值对应的 $|R(h\\lambda_i)|<1$。最终步长取所有限制的交集。"
 ],
 "模与代数值": [
  "32",
  "幂法和反幂法分别放大什么",
  "代数大小按数轴排列，模的大小按到零的距离排列。例如特征值为 $-10,2,3$ 时，代数最大是 $3$，模最大却是 $-10$。",
  "若 $Av=\\lambda v$，则 $A^kv=\\lambda^kv$。幂法反复乘 $A$，绝对值最大的倍率占优势。反幂法反复解 $Ay=x$，相当于乘 $A^{-1}$，倍率变成 $1/\\lambda$。",
  "本例取对角矩阵和全 1 初始向量。幂法突出 $-10$，反幂法突出 $2$。反幂法要求矩阵可逆，两种方法还需目标模占优且初始方向合适。"
 ],
 "系统化简": [
  "74",
  "高阶方程怎样变为一阶系统",
  "令 $u=y,v=y'$，则 $u'=v$，第二个分量由原方程给出。把所有分量写成列向量，按题设方法同步更新。",
  "显式 Euler 右端的各分量都取旧值。若系统系数随时间变化，稳定性还要考察各步更新矩阵乘积，不能只看某一时刻。"
 ],
 "全局误差": [
  "75",
  "每步误差为何会少一阶",
  "固定区间长度，步长为 $h$ 时大约有 $1/h$ 步。若每一步新误差是 $O(h^{p+1})$，且传播放大有统一上界，累积量为 $O(h^p)$。",
  "要检查初值误差、稳定性和光滑性等条件。若每一步都会剧烈放大旧误差，单靠局部阶数不能推出全局阶数。"
 ]
};

function addKnowledge(x){
 const keys=[x.t],s=x.q;
 if(x.t==='最小二乘'&&/逐点插值|残差平/.test(s))keys.unshift('逐点插值');
 if(x.t==='线性迭代'&&/列满秩/.test(s))keys.unshift('列满秩');
 if(x.t==='幂法'&&/反幂法/.test(s))keys.unshift('模与代数值');
 if(x.t==='数值稳定性'&&/递推|初值|I_n|I_0/.test(s))keys.splice(0,1,'递推误差');
 if(x.t==='方程组稳定性')keys.unshift('系统化简');
 if(x.id==='2025秋一5')keys.unshift('重根示例');
 if(x.t==='收敛性'&&/截断误差/.test(s))keys.unshift('全局误差');
 const host=document.createElement('section');
 host.className='concepts';
 host.innerHTML=keys.map((key,i)=>{
  const [where,title,...lines]=conceptMap[key],ch=+where[0],pg=+where[1];
  const label='第 '+ch+' 章 · '+titles[ch]+(pg?' · 复习讲义第 '+pg+' 页':' · 补充知识');
  const source=esc(label);
  return '<details class="knowledge"><summary>知识点'+(i?'补充':'分析')+' · '+esc(title)+'<span class="expand-hint">展开</span></summary><div class="k-text">'+lines.map(t=>'<div class="k-line">'+math(t)+'</div>').join('')+'<div class="k-source"><span class="ref">'+source+'</span></div></div></details>'
 }).join('');
 $('stem').before(host);
 host.querySelectorAll('details').forEach(el=>el.ontoggle=typeset);
}



const mixed=()=>tab==='综合刷题';
const storeForMode=()=>mixed()?(state.mixed??={}):state.records;
const origin=x=>examOf(x)?'历年试卷':'日常练习';
const modeName=()=>mixed()?'综合刷题':papers.includes(tab)?'历年试卷':'日常练习';
const sourceMatch=(x,s)=>!s||origin(x)===s||x.src===s||x.paper===s;
function prepareMode(exam,single){
 const f=state.filters[tab],view=$('view'),bar=view.querySelector('.tools');
 $('app').classList.toggle('everyday',!exam&&!mixed());
 if(!exam&&!mixed()){
  view.className='daily';
  bar.prepend($('chapter'),$('scope'),$('type'),$('topic'),$('level'),$('search'),$('shuffle'));
  $('starFilter').hidden=true;
  $('paper').hidden=true;
  $('choose').hidden=true;
  $('scope').options[0].textContent='全部习题';
  $('search').placeholder='日常题号、题干或考点';
  $('chapter').options[0].textContent='全部章节 · '+group.length+' 题';
  Array.from($('chapter').options).slice(1).forEach((o,i)=>o.textContent='第 '+(i+1)+' 章 · '+group.filter(x=>x.c===i+1).length+' 题');
  const extra=document.createElement('optgroup');extra.label='按来源练习';
  for(const t of daily.filter(t=>t!=='综合刷题'))extra.append(new Option((t==='日常合练'?'全部日常':labels[t]||t)+' · '+bank.filter(x=>matches(x,t)).length+' 题','src:'+t));
  $('chapter').append(extra);
  if(tab!=='日常合练'&&!f.chapter)$('chapter').value='src:'+tab;
  const filterChapter=$('chapter').oninput;
  $('chapter').oninput=()=>{
   const v=$('chapter').value;
   if(v.startsWith('src:'))return start(v.slice(4),true);
   if(tab!=='日常合练'){state.filters['日常合练']={chapter:v};return start('日常合练')}
   filterChapter();
  };
  $('retry').hidden=true;
  $('grid').insertAdjacentHTML('beforebegin','<div class="row"><h2>答题卡</h2><span id="dailyCount" class="hint push"></span></div>');
  view.querySelector('.legend').innerHTML='<span>未做</span><span>答对</span><span>答错</span>';
  view.querySelector('aside h2').textContent='练习进度';
  $('reset').onclick=()=>start('日常合练',true);
 }else if(mixed()){
  $('choose').innerHTML='<option value="">全部来源</option>';
  for(const s of ['日常练习','历年试卷',...daily.slice(0,4)])$('choose').append(new Option(labels[s]||s,s));
  $('choose').value=f.from||'';
  $('choose').onchange=()=>{f.from=$('choose').value;order=[];refresh()};
  $('choose').setAttribute('aria-label','题目来源');
  $('scope').querySelector('[value="收藏"]').remove();
  if(f.scope==='收藏'){f.onlyStars=true;f.scope='';$('scope').value=''}
  $('starFilter').onclick=()=>{f.onlyStars=!f.onlyStars;order=[];refresh()};
  $('paperName').hidden=true;
  if(f.paperName)$('paperName').hidden=false;
  $('chapter').hidden=!f.chapter;
  $('retry').textContent='清空综合作答，保留收藏';
  view.querySelector('.legend').textContent='收藏与原题同步。综合作答单独保存在本浏览器，不影响日常进度和试卷分数。绿色为答对，红色为答错，黄色为草稿。';
 }else{
  const cross=tab==='跨卷练习';
  if(single)state.lastWhole=tab;
  $('scope').options[0].textContent=cross?'跨卷练习':'本卷全部';
  $('scope').querySelector('[value="收藏"]').textContent=cross?'跨卷收藏':'本卷收藏';
  $('scope').add(new Option(cross?'返回整卷':'跨卷练习','switch'),1);
  $('scope').add(new Option(cross?'本卷收藏':'跨卷收藏','switchStar'),2);
  const prev=$('scope').oninput;
  $('scope').oninput=()=>{
   const v=$('scope').value;
   if(!v.startsWith('switch'))return prev();
   const dest=cross?(state.lastWhole||'2025秋'):'跨卷练习';
   state.filters[dest]={scope:v==='switchStar'?'收藏':''};start(dest);
  };
  $('pending').textContent='下一道未评分题';
  $('retry').textContent=single?'清空本卷作答，保留收藏':'清空本组作答，保留收藏';
  view.querySelector('.legend').textContent='绿为满分，红为失分，黄为待评。客观题自动判分，解答题对照解析自评。每题按最新得分统计。';
  bar.insertAdjacentHTML('afterend','<select id="jumpList" aria-label="筛选结果" hidden></select>');
  $('jumpList').onchange=()=>show(list[+$('jumpList').value],true);
 }
 if(mixed()||exam)$('retry').onclick=()=>clearPractice(mixed()?bank:group,modeName(),tab);
}
function clearPractice(items,mode,source){
 if(!confirm('确认清空'+(mode==='历年试卷'?source:mode)+'的作答、草稿和对应历史？收藏将保留。'))return;
 const ids=new Set(items.map(x=>x.id)),db=mode==='综合刷题'?(state.mixed??={}):state.records;
 for(const id of ids)delete db[id];
 state.history=state.history.filter(h=>!ids.has(h.id)||(mode==='综合刷题')!==(h.mode==='综合刷题'));
 save();$('panel').close();start(tab);
}
function modeStats(a,c){
 const f=state.filters[tab],exam=papers.includes(tab);
 if(mixed()){
  $('starFilter').setAttribute('aria-pressed',!!f.onlyStars);
  const n=list.filter(x=>!examOf(x)).length;
  $('paper').innerHTML='<strong>共 '+list.length+' 题</strong>　<small>日常 '+n+' 题　历年卷 '+(list.length-n)+' 题</small>';
  if(Object.values(f).some(Boolean)||order.length){
   $('paper').insertAdjacentHTML('beforeend','<button id="againGroup">重刷本组</button>');
   $('againGroup').onclick=()=>{if(confirm('重置当前筛选组的综合评分与草稿？历史和收藏保留。')){for(const x of list)delete storeForMode()[x.id];save();show(list[0])}};
  }
 }else if(!exam){
  $('stats').innerHTML='<span><b>'+c+'</b>答对</span><span><b>'+(a-c)+'</b>答错</span><span><b>'+(a?Math.round(c*100/a)+'%':'—')+'</b>正确率</span>';
  $('dailyCount').textContent='共 '+list.length+' 题';
  $('reset').hidden=tab==='日常合练'&&!Object.values(f).some(Boolean)&&!order.length;
  $('pending').hidden=true;
 }else{
  const sel=$('jumpList');sel.hidden=list.length===group.length&&tab!=='跨卷练习'||!list.length;
  if(!sel.hidden){sel.replaceChildren(...list.map((x,i)=>new Option((examOf(x)||x.paper)+' · '+numberOf(x)+' · '+x.t,i)));sel.value=String(list.indexOf(q))}
  if(!$('score').hidden){
   const part=auto=>{const arr=group.filter(x=>x.n!=='附加'&&!!x.key===auto);return arr.reduce((s,x)=>s+earned(x),0)+' / '+arr.reduce((s,x)=>s+pointsOf(x),0)};
   $('stats').textContent='自动 '+part(true)+'　自评 '+part(false);
  }
 }
}
const earned=x=>rec(x).ok?pointsOf(x):Number(rec(x).partial)||0;
function addMarking(manual,locked,r){
 if(!manual||!papers.includes(tab)||!pointsOf(q))return;
 const full=pointsOf(q);
 $('good').parentElement.insertAdjacentHTML('afterend','<div class="row rating"><label>本题得分 <input id="partial" type="number" min="0" step="0.5" max="'+full+'" value="'+(locked?earned(q):'')+'"> / '+full+'</label><button id="rate">保存评分</button></div>');
 $('rate').onclick=()=>{const el=$('partial');el.required=true;if(!el.reportValidity())return;score(+el.value===full,+el.value)};
}
function logPanel(){
 let filter='',limit=20;
 const box=$('history');
 function draw(){
  let logs=state.history.map(h=>{let x=bank.find(x=>x.id===h.id);return x&&{...h,x,mode:h.mode||origin(x)}}).filter(h=>h&&(!filter||filter===h.mode)&&(!paper||examOf(h.x)===paper));
  box.innerHTML='<div class="logTabs">'+['','日常练习','综合刷题','历年试卷'].map(s=>'<button aria-pressed="'+(s===filter)+'">'+(s||'全部')+'</button>').join('')+'</div><div id="logList"><p>作答 '+logs.length+' 次　答对 '+logs.filter(h=>h.ok).length+' 次</p></div>';
  box.querySelectorAll('.logTabs button').forEach((btn,i)=>btn.onclick=()=>{filter=['','日常练习','综合刷题','历年试卷'][i];paper='';limit=20;draw()});
  if(filter==='历年试卷'){
   const s=document.createElement('select');s.add(new Option('全部试卷',''));for(const t of papers.slice(0,-2))s.add(new Option(labels[t]||t,t));s.value=paper;s.onchange=()=>{paper=s.value;draw()};$('logList').before(s)
  }
  logs.slice(0,limit).forEach(h=>{
   const btn=document.createElement('button');btn.textContent=h.mode+' · '+h.id+'　'+(h.ok?'正确':'待复习')+'　'+new Date(h.time).toLocaleString();
   btn.onclick=()=>{$('panel').close();jump(h.id,h.mode==='综合刷题')};$('logList').append(btn)
  });
  if(limit<logs.length){const btn=document.createElement('button');btn.textContent='显示更多';btn.onclick=()=>{limit+=20;draw()};box.append(btn)}
  const clear=document.createElement('button');clear.textContent='清空日常作答';clear.onclick=()=>clearPractice(bank.filter(x=>!examOf(x)),'日常练习');box.append(clear);
 }
 let paper='';draw();$('panel').showModal()
}


const picks=[["2025秋四", "A", "用余项反求四次插值式", "数清五个条件，解释为何五阶导数为常数，再用待定系数法验算。", 5], ["专题13", "A", "两端都给导数", "把双节点各写两次，能解释三次插值为何要用四阶导数。", 5], ["旧题91.10", "A", "一个节点给到二阶导数", "以给导数的点为中心设多项式，区分二阶导数与二次项系数。", 5], ["旧题94.6", "B", "高阶导数随位置变化", "解释为何不能消去未知中间点，独立列出四个条件并写余项。", 5], ["旧题29.1", "B", "只有表格和导数上界", "先插值再补导数条件，用余项上界判断能保证的有效位数。", 5], ["2025秋一2", "A", "最小二乘与逐点插值", "用两个不同节点构造奇异的取值矩阵，说明方程数相等为何不够。", 5], ["专题14", "B", "加权直线拟合", "列正规方程，检查每个内积及残差平方和是否都乘了权重。", 5], ["旧题28.2", "B", "正交、投影与求积", "用同一个带权内积求正交多项式、一次最佳平方逼近和求积节点。", 5], ["2025秋五", "A", "求积参数与代数精度", "逐次代入单项式，验算第一个失效次数，说明公式类型。", 6], ["专题17", "A", "复化梯形与辛普森", "画五个点，分别标出分段数、步长和权重，再取导数最大值。", 6], ["专题18", "B", "带权两点高斯求积", "从正交条件求二次多项式，用零点定节点，检验权重之和。", 6], ["专题19", "B", "非标准区间换元", "让两个端点分别映到负一和一，检查微分带来的倍数。", 6], ["2025秋六", "A", "显式中点法与稳定性", "写出两个阶段并求放大因子，说明区间上何处限制步长。", 7], ["自测7.2", "A", "泰勒展开配参数", "把精确解代回差分式，消去低次项，区分局部误差阶和方法阶。", 7], ["自测7.3", "B", "改进欧拉法的稳定域", "从测试方程推导稳定多项式，再把负实轴区间换算成步长限制。", 7], ["2025秋二2", "A", "已知相对误差求有效位数", "先换成绝对误差界，再比较相邻两档半单位界，说明为何取较少位。", 1], ["专题02", "B", "反向设计保留位数", "把半单位界除以真值，找第一个满足目标的位数，与上一题对照。", 1], ["自测1.2", "B", "消去误差", "为每个式子找出接近的两项，用通分或有理化避免相减。", 1], ["自测1.4", "B", "递推稳定性", "写出相邻两步误差的关系，解释为什么改变递推方向能抑制误差。", 1], ["专题05", "B", "范数与条件数", "区分最大行和、最大列和与二范数，利用列的正交性简化计算。", 1], ["2025秋三", "A", "高斯–赛德尔收敛范围", "按加号分裂写出迭代矩阵，用谱半径给出充要条件，检查端点。", 2], ["2025秋二3", "A", "列主元消元", "记录首轮换行和消元结果，再从更新后的第二列挑选主元。", 2], ["2025秋一1", "A", "列满秩与迭代收敛", "从任意非零向量出发证明系数矩阵正定，再说明能用哪条收敛定理。", 2], ["自测2.6", "B", "两种迭代法同时收敛", "分别写出两个迭代矩阵，比较谱半径，求参数条件的交集。", 2], ["2025秋一3", "A", "幂法中最大与最小的含义", "举含负特征值的对角矩阵，区分按模排序与按数值排序。", 3], ["自测3.1", "B", "移位反幂法", "先写变换后的特征值，再判断原谱中哪个特征值离移位最近。", 3], ["自测3.3", "B", "拟上三角矩阵", "先画出对角块，分别求特征值，核对代数重数之和。", 3], ["2025秋一5", "A", "牛顿法与重根", "用平方函数写迭代式，分别计算一阶、二阶误差比，反驳原命题。", 4], ["专题11", "A", "设计高阶迭代", "先保证目标是不动点，再令低阶导数为零，最后验首个非零导数。", 4], ["专题08", "B", "任意初值的收敛证明", "先说明首步落在哪个区间，再检查自映射和统一的导数上界。", 4]];
const highBox=document.createElement('details');
highBox.id='highBox';
$('nav').after(highBox);
function renderHigh(){
 const rows=picks.concat(bank.filter(x=>state.mineHigh?.[x.id]&&!picks.some(p=>p[0]===x.id)).map(x=>[x.id,'自选',x.t,'自行复练',x.c]));
 highBox.innerHTML='<summary>高价值题清单 · '+rows.length+' 题　<span>展开选题</span></summary><div class="highList"><p>按复习需要精选，A 优先做，B 练变式。点题号进入综合刷题。</p></div>';
 const panel=highBox.lastChild;
 let last='';
 for(const [id,t,name,why,c] of rows){
  let title=t==='自选'?'我的补充':'第 '+c+' 章 · '+titles[c];
  if(last!==title){let h=document.createElement('strong');h.textContent=title;panel.append(h);last=title}
  let b=document.createElement('button');b.type='button';
  b.innerHTML='<b>'+esc(t+'　'+id)+'</b><span>'+esc(name)+'<small>'+esc(why)+'</small></span>';
  b.onclick=()=>{highBox.open=false;jump(id,true);$('tag').scrollIntoView({block:'center'})};
  panel.append(b)
 }
}
function markHigh(){
 const p=picks.find(a=>a[0]===q.id);
 const btn=document.createElement('button');btn.id='highMark';btn.className='subtle';
 btn.textContent=p?'高价值 · '+p[1]:state.mineHigh?.[q.id]?'移出自选清单':'加入高价值清单';
 btn.onclick=()=>{
 if(p){highBox.open=true;highBox.scrollIntoView();return}
 state.mineHigh??={};state.mineHigh[q.id]=!state.mineHigh[q.id];save();btn.remove();markHigh();renderHigh()
 };
 $('fav').after(btn);
}
renderHigh();
if(location.hash==='#high')highBox.open=true;


start(tab);

