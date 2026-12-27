'use strict';
async function start(){
const res=await fetch('./data.json?release=36',{credentials:'omit',cache:'no-store',redirect:'error'});
if(!res.ok)throw Error('Unavailable snapshot');
const bytes=await res.arrayBuffer();
const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('');
if(hash!=='adbbec3fc4b0f29a275490136f7d511cf056864dc8fd0715f67d9d9d609902d9')throw Error('Snapshot mismatch');
const D0=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
document.querySelector('main').hidden=false;
document.querySelector('nav').hidden=false;
document.querySelector('#loading').hidden=true;
const $=id=>document.getElementById(id), out=(id,value)=>$(id).innerHTML=value;
const esc=v=>String(v??'').replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=(x,n=3)=>x==null||x===''||!Number.isFinite(+x)?'—':Number(x).toFixed(n);
const signed=x=>x>0?'+'+fmt(x):fmt(x);
const pv=x=>x==null?'—':+x<.001?'&lt;0.001':fmt(x);
const ci=a=>a.lower==null?'':`[${fmt(a.lower)}, ${fmt(a.upper)}]`;
const style=a=>a.lower>0?'up':a.upper<0?'down':'neutral';
const show=a=>`<strong class="${style(a)}">${signed(a.estimate)}</strong> <span class="bound">${ci(a)}</span>`;
const count=(rows,col='id')=>new Set(rows.map(r=>r[col])).size;
const options=(list,i=0)=>list.map((n,j)=>`<option value="${i+j}">${esc(n)}</option>`).join('');
const keyed=obj=>Object.entries(obj).map(([v,n])=>`<option value="${esc(v)}">${esc(n)}</option>`).join('');
const doi=(id,title)=>id&&/^10\.\d{4,9}\//.test(id)?`<a href="https://doi.org/${esc(encodeURI(id).replaceAll('#','%23'))}" target="_blank" rel="noreferrer noopener">${esc(title||id)}</a>`:esc(title||id);
const entry=r=>r.doi?doi(r.doi,r.citation):r.source_url?`<a href="${esc(r.source_url)}" target="_blank" rel="noreferrer noopener">${esc(r.citation)}</a>`:esc(r.citation||r.label);
const empty=t=>`<p class="empty">${esc(t)}</p>`;
const label=['Human–AI vs human','AI vs human','Human–AI vs AI'];
const edgeCodes=['HAI_H','AI_H','HAI_AI'];
const models={network:'Full network · CR2',three_level:'Multilevel · CR2',two_level:'Random effects · CR2',fixed:'Fixed effect · CR2',unweighted:'Unweighted mean · CR2'};
const factors={mod_outcome_family:'Creativity indicator',mod_task_family:'Creative task',mod_domain_breadth:'Domain breadth',mod_design:'Study design',mod_ai_model_family3:'AI model family',mod_collaboration_family4:'Collaboration type',mod_rater_type:'Rater type'};
const ROOT=D0;
const versionNames=Object.fromEntries(ROOT.history.map(h=>[h.id,h.id==='v36'?'Current · '+h.reports+' papers':h.snapshot]));
let D,ref;
const downloads={};
const lookup=v=>D.cases[v];
const pack=(v,s,i,m,part)=>D.packages[part][lookup(v).fits[[s,i,m].join('|')][part]]||[];
const directModel=m=>m==='network'?'three_level':m;
const records=(v,s,i=-1)=>lookup(v).raw.map(k=>D.pool[k]).filter(r=>(s==='all'||r.three)&&(i<0||r.edge===D.edges[i]));
const direct=(v,s,i,m)=>pack(v,s,i,directModel(m),'models')[0];
function summary(v,s,i,m){
 const z=lookup(v)[s];
 const a={version:v,subset:s,comparison:D.edges[i],model:m};
 if(m==='network')return {...a,...z.network.find(r=>r.comparison===a.comparison),n:z.network_effects,k:z.reports,inference:direct(v,s,i,m).inference,i2_network:z.I2??null,tau2_network:z.tau2??null};
 return {...a,...direct(v,s,i,m)};
}
function table(head,rows,sel=-1){
 return `<div class="gridbox"><table><thead><tr>${head.map(h=>'<th scope="col">'+h+'</th>').join('')}</tr></thead><tbody>${rows.map((r,j)=>`<tr${j===sel?' class="selected"':''}>${r.map(cell=>`<td>${cell}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
function csv(name,rows){
 if(!rows?.length)return;
 const fields=[...new Set(rows.flatMap(row=>Object.keys(row)))];
 const quote=x=>{
  let t=String(x??'').replace(/[\r\n]+/g,' ');
  if(typeof x==='string'&&/^\s*[=+\-@]/.test(t)&&!Number.isFinite(Number(t)))t="'"+t;
  return '"'+t.replaceAll('"','""')+'"';
 };
 const bytes='\ufeff'+[fields,...rows.map(row=>fields.map(k=>row[k]))].map(r=>r.map(quote).join(',')).join('\r\n');
 const a=document.createElement('a');
 a.download=name+'.csv';
 const url=URL.createObjectURL(new Blob([bytes],{type:'text/csv;charset=utf-8'}));
 a.href=url;a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);
}
function exportsFor(key,rows,file){
 downloads[key]={rows,file:file||`creativity_${state.v}_${state.s}_${state.m}_${edgeCodes[state.i]}_${key}`};
 const b=document.querySelector(`[data-csv="${key}"]`);
 if(b)b.disabled=!rows.length;
}
const context=(v,s,rows)=>rows.map(x=>({version:v,subset:s,...x}));
let state,individual=[],visible=[];
function choose(id,value){
 $(id).value=String(value);
 if($(id).value!==String(value))throw Error('Invalid selection');
 render();
}
let evidenceScope='all';
const paperOptions='<option value="all">All comparisons</option>'+options(label);
for(const id of ['scope','review-type'])out(id,paperOptions);
const decisions=new Map(ROOT.review.map(r=>[r.report_id,r]));
function scopeChange(event){
 const el=event.currentTarget,k=el.value;
 evidenceScope=k==='all'?'all':'edge';
 if(k!=='all'&&state.i!==+k)choose('edge',k);
 else {evidenceOverview();references()}
 if(el.id==='ev-scope')$('ev-scope').focus({preventScroll:true});
}
function paperSearch(event){
 const q=event.currentTarget.value;
 for(const id of ['query','review-query'])if($(id).value!==q)$(id).value=q;
 references();
}
const units=(n,s)=>n+' '+s+(n===1?'':'s');
function paperCount(n,base){
 return n===base?units(n,'paper'):n+' of '+units(base,'paper');
}
const paperModel=(id,edge='')=>{
 const a=state.meta.get(id);
 if(!a)return {};
 if(state.s==='three'&&a.three)return a.three[edge||'all']||{};
 return (edge&&a.byEdge?a.byEdge[edge]:a)||{};
};
const paperFields=(id,edge='')=>{
 const a=paperModel(id,edge);
 return {model_category:a.model||'',generators:a.detail||a.model||'',human_ai_tools:a.hai||'',ai_only_generators:a.ai||''};
};
function evidenceOverview(){
 const {v,s,i}=state,rows=evidenceScope==='edge'?state.rows:state.raw;
 const ids=[...new Set(rows.map(r=>r.id))],edge=evidenceScope==='all'?'':D.edges[i];
 const papers=ids.map(id=>({report_id:id,year:ref.get(id).year,...paperModel(id,edge)}));
 const total=papers.length, pct=n=>(100*n/total).toFixed(1)+'%';
 let section=$('evidence');
 if(!section){
  section=document.createElement('section');section.id='evidence';section.setAttribute('aria-labelledby','evidence-heading');$('pooled').after(section);
  document.querySelector('nav a[href="#pooled"]').insertAdjacentHTML('afterend','<a href="#evidence">Evidence</a>');
 }
 const byYear=new Map(),byModel=new Map(),exports=[];
 for(const row of papers){
  if(!Number.isInteger(row.year))throw Error('Publication year missing');
  (byYear.get(row.year)||byYear.set(row.year,[]).get(row.year)).push(row);
  if(row.model)(byModel.get(row.model)||byModel.set(row.model,[]).get(row.model)).push(row);
 }
 const end=Math.max(...byYear.keys()),start=Math.min(...byYear.keys()),bins=end-start+1;
 const years=Array.from({length:bins},(_,j)=>start+j);
 const modelNames=[...byModel.keys()].sort((a,b)=>(byModel.get(a)[0].order||0)-(byModel.get(b)[0].order||0));
 if(byModel.size && [...byModel.values()].flat().length!==total)throw Error('Incomplete report model labels');
 const max=Math.max(...[...byYear.values()].map(x=>x.length)),step=[1,2,5,10,20,25,50,100,200].find(x=>x>=max/5)||Math.ceil(max/5),cap=step*Math.ceil((max+step*.36)/step), Y=n=>100*n/cap;
 const latest=papers.filter(x=>x.year>=end-1).length;
 const title=`<div class="ev-head"><h2 id="evidence-heading">Evidence overview</h2><p>${paperCount(total,D.review.length)}${s==='three'?' · Three-arm sets':''}</p><select id="ev-scope" aria-label="Overview comparisons">${paperOptions}</select></div>`;
 function record(d,key,group){
  exports.push({version:v,subset:s,comparison:edge||'All comparisons',dimension:d,category:key,reports:group.length,total_reports:total,percent:pct(group.length).slice(0,-1),report_ids:group.map(x=>x.report_id).join('|')})
 }
 const tracks=Array.from({length:Math.round(cap/step)+1},(_,j)=>`<div class="ev-dot-grid" style="bottom:${Y(j*step)}%"><span>${j*step}</span></div>`).join('');
 const cols=years.map(y=>{
  const list=byYear.get(y)||[],n=list.length;record('year',y,list);
  const summary=esc(y+' · '+n+(n===1?' paper':' papers')+' · '+pct(n));
  return `<div class="ev-year-col"><button class="ev-bar-button" data-year="${y}" title="${summary}" aria-label="${summary}" ${n?'':'disabled'}><div class="ev-bar" style="height:${Y(n)}%;--bar:${y>=end-1?'#216790':'#8db4c9'}"><strong>${n}</strong></div><span class="ev-bar-year">${y}</span></button></div>`;
 }).join('');
 const chart=`<div class="ev-atlas ev-annual"><div class="ev-annual-head"><div><h3>Papers by year</h3><p>Year of publication</p></div><div class="ev-story"><div><strong data-latest="${latest}">${latest}</strong><span> / ${total}</span></div><p><b>${pct(latest)}</b> appeared in <b>${Math.max(end-1,start)}${bins>1?'–'+end:''}</b></p></div></div><div class="ev-chart"><div class="ev-chart-y">Papers</div><div class="ev-chart-area"><div class="ev-chart-tracks">${tracks}</div><div class="ev-year-columns" style="--year-count:${bins}">${cols}</div></div></div></div>`;
 const colors=['#175895','#4689bb','#00786e','#54a99e','#7059a3','#b26940','#d2912e','#b35070','#35465e','#9aaaba'];
 let acc=0,arcs='',legend='';
 const point=p=>[50+42*Math.sin(p*2*Math.PI),50-42*Math.cos(p*2*Math.PI)].join(' ');
 modelNames.forEach((name,j)=>{
  const a=byModel.get(name),n=a.length,col=colors[((a[0].order||j+1)-1)%colors.length],r=n/total,space=Math.min(.0018,r*.1);
  record('model',name,a);
  arcs+=r===1?`<circle cx="50" cy="50" r="42" stroke="${col}"/>`:`<path d="M${point(acc+space)} A42 42 0 ${r-2*space>.5?1:0} 1 ${point(acc+r-space)}" stroke="${col}"/>`;
  acc+=r;
  legend+=`<li tabindex="0" role="button" data-group="${j}" aria-label="${esc(name)} · ${n} papers · ${pct(n)}"><i class="ev-dot" style="--hue:${col};background:${col}" aria-hidden="true"></i><span>${esc(name)}</span><strong>${n}</strong><span class="ev-percent">${pct(n)}</span></li>`;
 });
 const ring=!byModel.size?'':`<div class="ev-breakdown ev-model-only"><div class="ev-group" data-dimension="model"><h3>AI models</h3><div class="ev-donut"><svg aria-hidden="true" viewBox="0 0 100 100"><g fill="none" stroke-width="10.5">${arcs}</g></svg><div class="ev-donut-label" aria-hidden="true"></div></div><ul aria-label="Generator categories">${legend}</ul></div></div>`;
 section.innerHTML=title+`<div class="ev-overview-pair ${ring?'':'years-only'}">${chart}${ring}<div id="ev-cohort" class="ev-cohort" hidden role="region" aria-label="Papers in group"></div></div><div class="actions"><span class="ev-foot">${ring?'Select a year or model for papers.':'Report-level models unavailable in this archive.'} <a href="#counting">Counting rules</a></span><button data-csv="evidence">Overview CSV</button>${ring?'<button data-csv="generators">Models CSV</button>':''}</div>`;
 $('ev-scope').value=evidenceScope==='all'?'all':String(i);
 $('ev-scope').onchange=scopeChange;
 const tags=[...section.querySelectorAll('[data-year]:enabled, [data-group]')],panel=$('ev-cohort');
 const mainName=modelNames.slice().sort((a,b)=>byModel.get(b).length-byModel.get(a).length)[0];
 const legendEls=[...section.querySelectorAll('[data-group]')],paths=[...section.querySelectorAll('.ev-donut g>*')];
 function center(name=mainName){
  if(!name)return;
  const j=modelNames.indexOf(name),n=byModel.get(name).length;
  section.querySelector('.ev-donut-label').innerHTML=`<b style="color:${paths[j].getAttribute('stroke')==='#9aaaba'?'#435c73':paths[j].getAttribute('stroke')}">${pct(n)}</b><span>${esc(name)}</span>`;
  paths.forEach((p,u)=>p.setAttribute('stroke-width',j===u?12:10.5))
 }
 center();
 function dismiss(){panel.hidden=true;tags.forEach(t=>t.setAttribute('aria-expanded','false'))}
 for(const t of tags){
  const j=+t.dataset.group, name=t.dataset.year||modelNames[j];
  const group=t.dataset.year?byYear.get(+name):byModel.get(name);
  t.setAttribute('aria-expanded','false');t.setAttribute('aria-controls','ev-cohort');
  if(!t.dataset.year){
   const on=()=>{center(name);t.classList.add('lit')},off=()=>{center();t.classList.remove('lit')};
   t.onmouseenter=t.onfocus=paths[j].onmouseenter=on;t.onmouseleave=t.onblur=paths[j].onmouseleave=off;
   paths[j].onclick=()=>t.click();
   t.onkeydown=e=>{if([' ','Enter'].includes(e.key)){e.preventDefault();t.click()}};
  }
  t.onclick=()=>{
   const selected=t.getAttribute('aria-expanded')==='true';dismiss();if(selected)return;
   t.setAttribute('aria-expanded','true');panel.hidden=false;
   const groupSorted=[...group].sort((a,b)=>ref.get(a.report_id).label.localeCompare(ref.get(b.report_id).label));
   panel.innerHTML=`<div><strong>${esc(name)} · ${group.length} ${group.length===1?'paper':'papers'}</strong><button class="link">Close</button></div><div class="ev-papers">${groupSorted.map(a=>`<button class="link" data-ev-id="${a.report_id}">${esc(ref.get(a.report_id).label)} <small>${esc(a.detail||a.model||a.report_id)}</small></button>`).join('')}</div>`;
   const close=panel.querySelector('button');close.onclick=()=>{dismiss();t.focus()};panel.onkeydown=e=>{if(e.key==='Escape')close.click()};
   for(const b of panel.querySelectorAll('[data-ev-id]'))b.onclick=()=>reportDetail(ref.get(b.dataset.evId),evidenceScope==='all'?'all':'edge');
   close.focus({preventScroll:true});panel.scrollIntoView({block:'nearest'});
  };
 }
 const name='creativity_'+v+'_'+s+'_'+(edge?edgeCodes[i]:'all');
 exportsFor('evidence',exports,name+'_overview');
 exportsFor('generators',papers.map(a=>({version:v,subset:s,comparison:edge||'All comparisons',...ref.get(a.report_id),...paperFields(a.report_id,edge)})),name+'_generators');
}

function overview(){
 const {v,s,i,m,z,pooled}=state;
 out('totals',[[z.reports,'papers','studies'],[z.direct_effects,'direct effects','forest'],[z.network_effects,'network inputs','network']].map(([x,t,a])=>`<a href="#${a==='forest'?'studies':a}" data-count="${a}"><strong>${x}</strong>${t}</a>`).join(''));
 const title=D===ROOT?v:ROOT.history.find(a=>a.id===v).snapshot;
 $('checkpoint').textContent=title+' · '+(s==='three'?'Three-arm sets':'All comparisons');
 $('context').textContent=`${v} · ${m==='network'?'Network':models[m].split(' ·')[0]} · ${s==='all'?'All':'Three arms'} · ${label[i]}`;
 const expl={network:'All-contrast network',three_level:'Multilevel direct estimates',two_level:'Random-effects direct estimates',fixed:'Fixed-effect direct estimates',unweighted:'Unweighted direct means'};
 $('model-note').textContent=expl[m]+' · Hedges’ g and 95% CI'+(m==='network'&&z.I2!=null?' · I² '+fmt(z.I2,1)+'%':'');
 out('results',pooled.map((a,j)=>{
  const {n,k}=direct(v,s,j,m);
  const tag=a.df<2?'Sparse · df < 2':a.lower>0?['Human–AI higher','AI higher','Human–AI higher'][j]:a.upper<0?['Human higher','Human higher','AI higher'][j]:'CI includes zero';
  const ht=a.i2==null||m==='network'?'':` · I² ${a.i2>99.9?'&gt;99.9':fmt(a.i2,1)}%`;
  return `<button data-edge="${j}" class="result" aria-pressed="${i===j}"><span class="pair">${label[j]}</span><strong class="${style(a)}">${signed(a.estimate)}</strong>
   <small class="ci">95% CI ${ci(a)}</small>
   <small class="inputs">${n} direct effects</small><small class="reports">${k} papers${ht}</small><b class="${a.df<2?'neutral':style(a)}">${tag}</b></button>`;
 }).join(''));
 const note=s==='three'?'Three-condition studies · ':'';
 $('selection').textContent=note+(m==='network'?'Counts show direct evidence for each comparison.':'Positive values favour the first condition.');
 exportsFor('results',pooled.map((a,j)=>({...a,direct_reports:direct(v,s,j,m).k,direct_effects:direct(v,s,j,m).n,network_reports:z.reports,network_inputs:z.network_effects,nonredundant_contrasts:z.nonredundant,count_scope:m==='network'?'full network':'direct comparison',funnel_center:direct(v,s,j,m).estimate,funnel_model:directModel(m)})));
}
function trend(){
 const hist=ROOT.history;
 out('history',table(['Snapshot','Papers','Direct','Network'],hist.map(r=>[`<button class="link" data-version="${r.id}" aria-pressed="${r.id===state.v}">${esc(r.snapshot)}</button>`,r.reports,r.direct,r.network]),hist.findIndex(r=>r.id===state.v)));
 exportsFor('history',hist,'creativity_version_history');
}
function network(){
 const {v,s,i,m,z,raw}=state,dm=directModel(m);
 $('paper-counts').textContent=`${s==='three'?'Three-arm sets':'Full dataset'} · ${z.reports} papers contribute ${z.network_effects} comparisons. Each of the ${z.three_arm_outcomes} complete three-arm outcomes supplies three related comparisons. This leaves ${z.nonredundant} nonredundant contrasts. A paper may cover several comparisons.`;
 const sets=D.edges.map(e=>raw.filter(r=>r.edge===e));
 const nodes=['Human-AI','Human','AI-only'],titles=['Human–AI','Human','AI'];
 const pos=[[177,54],[53,182],[301,182]],colors=['#0c8285','#124a76','#a06013'];
 const pairs=[[0,1],[2,1],[0,2]];
 const nr=nodes.map((n,j)=>count(raw.filter(r=>pairs[D.edges.indexOf(r.edge)].includes(j))));
 const bubble=nr.map(n=>14+19*Math.sqrt(n/z.reports));
 let image='';
 const league=sets.map((rows,j)=>{
  const [x,y]=pairs[j].map(n=>pos[n]),a=direct(v,s,j,m),b=summary(v,s,j,'network');
  const num=count(rows,'key'),xp=(x[0]+y[0])/2,yp=(x[1]+y[1])/2;
  image+=`<g role="button" tabindex="0" data-edge="${j}"><title>${label[j]} · ${num} comparison sets</title>
    <path d="M${x.join(' ')}L${y.join(' ')}" stroke="${i===j?'#127b88':'#a5bfd4'}" stroke-width="${2+8*Math.sqrt(num/Math.max(...sets.map(r=>count(r,'key'))))}"/>
    <rect x="${xp-18}" y="${yp-11}" width="36" height="22" rx="10" fill="white" stroke="#acc5d9"/><text x="${xp}" y="${yp+4}" font-weight="650">${num}</text></g>`;
  return {comparison:D.edges[j],direct_model:dm,direct_reports:a.k,direct_sets:num,direct_effects:a.n,direct_g:a.estimate,direct_lower:a.lower,direct_upper:a.upper,network_g:b.estimate,network_lower:b.lower,network_upper:b.upper,network_p:b.p,network_df:b.df,network_inputs:z.network_effects,nonredundant_contrasts:z.nonredundant};
 });
 image+=pos.map(([x,y],j)=>`<circle cx="${x}" cy="${y}" r="${bubble[j]}" fill="${colors[j]}"/><text x="${x}" y="${y+5}" style="fill:white;font-size:13px;font-weight:700">${['H+AI','H','AI'][j]}</text><text x="${x}" y="${j===0?14:234}">${titles[j]} · ${nr[j]}</text>`).join('');
 out('diagram',`<svg class="chart" viewBox="0 0 354 250" text-anchor="middle" font-size="13" role="img" aria-label="Direct comparisons and papers by condition">${image}</svg>`);
 const rank=[...z.nodes].sort((a,b)=>a.rank-b.rank).map(r=>({node:r.node,rank:r.rank,rank_score:r.rank_score,reports:nr[nodes.indexOf(r.node)],network_inputs:z.network_effects,nonredundant_contrasts:z.nonredundant}));
 out('ranks','<h3>Network ranking</h3>'+table(['Condition','Rank','P-score',''],rank.map(r=>[titles[nodes.indexOf(r.node)],r.rank,fmt(r.rank_score),`<span class="bar" style="min-width:50px"><i style="width:${100*r.rank_score}%"></i></span>`]))+'<p class="note">Higher P-scores indicate a higher relative rank.</p>');
 $('network-context').textContent=`${z.network_effects} comparisons · ${z.nonredundant} nonredundant contrasts · ${z.three_arm_outcomes} complete three-arm outcomes`;
 out('league',table(['Comparison','Direct effects','Direct g [95% CI]','Network g [95% CI]'],league.map((a,j)=>[`<button class="link" data-edge="${j}">${label[j]}</button>`,a.direct_effects,show(direct(v,s,j,m)),show(summary(v,s,j,'network'))]),i));
 out('network-note',`Nodes show papers and edges show comparison sets. Direct model · ${esc(models[dm])}. <a href="#network-method">Shared SD and covariance</a>`);
 const base=`creativity_${v}_${s}`;
 exportsFor('rank',context(v,s,rank),base+'_pscores');
 exportsFor('league',context(v,s,league),base+'_'+dm+'_vs_network');
 const ids=new Set(raw.map(x=>x.effect));
 exportsFor('inputs',context(v,s,raw.map(x=>({id:x.id,cluster:x.cluster,key:x.key,effect:x.effect,edge:x.edge,
  net_g:x.net_g,net_v:x.net_v,group:x.group,direct_g:x.g,direct_v:x.v,common_sd:x.common_sd,
  common_J:x.common_J,scale:x.common_sd!=null?'Three-arm common SD':'Original direct scale',
  doi:ref.get(x.id).doi}))),base+'_network_inputs');
 const entries=D.sampling_covariance.filter(([a,b])=>ids.has(a)&&ids.has(b));
 exportsFor('covariance',context(v,s,entries.map(([effect_i,effect_j,covariance])=>({effect_i,effect_j,covariance}))),base+'_network_sampling_covariance');
}


function citation(x){
 const r=ref.get(x.id);
 return `${r.label} · ${x.effect+(x.mod_outcome_family?' · '+x.mod_outcome_family:'')} · g = ${fmt(x.g)}`;
}
function details(x){
 const r=ref.get(x.id);
 const fields=[['Paper ID',r.report_id],['Paper’s generators · selected comparison',paperFields(x.id,x.edge).generators],['Outcome',D.annotations[x.effect]?.outcome],['Location',D.annotations[x.effect]?.locator],['Indicator',x.mod_outcome_family||'Uncoded'],['Task',x.mod_task_family||'Uncoded'],['Design',x.mod_design||'Uncoded'],['Rater',x.mod_rater_type||'Uncoded'],['Domain',x.mod_domain_breadth||'Uncoded'],['Model family · analysis',(x.mod_ai_model_family3||'').replace('Sparse non-LLM/multiple-model category','Non-LLM or multiple models')],['Collaboration',x.mod_collaboration_family4||(x.edge==='AI-only vs Human'?'Not applicable':'Unspecified')],['Comparison',x.edge],['Generating units',D.annotations[x.effect]?.units],['Effect source',D.annotations[x.effect]?.basis],['Set',x.key],['Effect ID',x.effect],
 ['Direct g',`${fmt(x.g)} · sampling variance ${fmt(x.v,7)}`],
 ['Network g',`${fmt(x.net_g)} · sampling variance ${fmt(x.net_v,7)}`],
 ['Three-arm scale',x.common_sd==null?'':`Pooled SD ${fmt(x.common_sd,5)} · Hedges correction ${fmt(x.common_J,6)}`],
];
 $('detail-title').textContent=r.label;
 out('detail-body',`<p>${entry(r)}</p><dl>${fields.filter(x=>x[1]).map(([title,t])=>`<dt>${title}</dt><dd>${esc(t)}</dd>`).join('')}</dl>`);
 $('detail').showModal();
}
function effectsCSV(rows){
 return context(state.v,state.s,rows.map(x=>({...x,...paperFields(x.id,x.edge),...(D.coding?.[x.effect]||{}),outcome:D.annotations[x.effect]?.outcome,source_location:D.annotations[x.effect]?.locator,n_first:D.annotations[x.effect]?.n1,n_second:D.annotations[x.effect]?.n0,units:D.annotations[x.effect]?.units,statistic:D.annotations[x.effect]?.basis,lower:x.g-1.96*Math.sqrt(x.v),upper:x.g+1.96*Math.sqrt(x.v),label:ref.get(x.id).label,doi:ref.get(x.id).doi})));
}
function forest(){
 const {v,s,i,m,selected:a}=state;
 const order=$('sort').value;
 individual=[...state.rows].sort((a,b)=>order==='name'?ref.get(a.id).label.localeCompare(ref.get(b.id).label):a[order]-b[order]);
 const lo=Math.min(0,...individual.map(r=>r.g-1.96*Math.sqrt(r.v)));
 const hi=Math.max(0,...individual.map(r=>r.g+1.96*Math.sqrt(r.v)));
 const least=Math.min(...individual.map(x=>x.v));
 const min=Math.floor(Math.min(lo,a.lower??lo)),max=Math.ceil(Math.max(hi,a.upper??hi));
 const X=g=>12+476*(g-min)/(max-min);
 const line=`<path d="M${X(0)} 0V26" stroke="#91a4b6" stroke-width="1.1" stroke-dasharray="3 3" vector-effect="non-scaling-stroke"/>`;
 const graph=t=>`<svg viewBox="0 0 500 26" preserveAspectRatio="none" aria-hidden="true">${line}${t}</svg>`;
 const plotWidth=Math.max(75,$('forest-frame').clientWidth*(innerWidth<630?.40:.55)),scale=500/plotWidth;
 const row=(tag,attr,left,inner,right)=>`<${tag} class="frow" ${attr}><span>${left}</span>${graph(inner)}<span>${right}</span></${tag}>`;
 const ticks=[min,0,max].filter((a,j,r)=>r.indexOf(a)===j).map(g=>`<text x="0" y="17" transform="translate(${X(g)} 0) scale(${scale} 1)" text-anchor="${g===min?'start':g===max?'end':'middle'}" font-size="10" fill="#325575">${g}</text>`).join('');
 out('axis',row('div','','Paper',ticks,'g [95% CI]'));
 out('rows',individual.map((r,j)=>{
  const gap=1.96*Math.sqrt(r.v),size=3+8*Math.pow(least/r.v,.25);
  return row('button',`data-detail="${j}" title="${esc(citation(r))}"`,esc(ref.get(r.id).label),
  `<path d="M${X(r.g-gap)} 13H${X(r.g+gap)}" stroke="#506475" stroke-width="1.15"/><rect fill="#185b91" x="${X(r.g)-size*scale/2}" y="${13-size/2}" width="${size*scale}" height="${size}"/>`,
  `<b>${fmt(r.g,2)}</b> [${fmt(r.g-gap,2)}, ${fmt(r.g+gap,2)}]`);
 }).join(''));
 $('rows').scrollTop=0;
 $('forest-frame').style.setProperty('--gutter',($('rows').offsetWidth-$('rows').clientWidth)+'px');
 const u=X(a.estimate);
 out('diamond',row('div','',m==='network'?'Network':'Pooled',`<path d="M${X(a.lower)} 13L${u} 5L${X(a.upper)} 13L${u} 21Z" fill="#08736c" stroke="#08736c" stroke-width="1.5"/>`,`<b>${signed(a.estimate)}</b> ${ci(a)}`));
 $('forest-context').textContent=label[i]+(m==='network'?' · Direct effects and network diamond':' · Direct effects and pooled diamond');
 out('estimate',`<strong class="${style(a)}"><i>g</i> = ${signed(a.estimate)} ${ci(a)}</strong><small>${models[m]+' · 95% CI'} · ${individual.length} direct effects from ${count(individual)} papers</small>`);
 exportsFor('effects',effectsCSV(individual));
}
function funnel(){
 const {i,m,selected:a}=state;
 const mobile=innerWidth<630,W=mobile?346:630,H=mobile?253:390,L=mobile?53:69,T=16,R=W-20,B=H-46;
 const center=direct(state.v,state.s,i,m)?.estimate;
 $('funnel').dataset.center=Number.isFinite(center)?String(center):'';
 if(!Number.isFinite(center)){
  out('funnel',empty('Direct estimate unavailable.'));$('funnel-note').textContent='';$('funnel-context').textContent=label[i];return;
 }
 const high=Math.max(...individual.map(r=>Math.sqrt(r.v)))*1.03;
 const low=Math.min(0,center-1.96*high,...individual.map(r=>r.g)),hi=Math.max(0,center+1.96*high,...individual.map(r=>r.g));
 const x=g=>L+6+(R-L-12)*(g-low)/(hi-low),y=t=>T+(B-T)*t/high;
 let svg=`<path d="M${x(center)} ${T}L${x(center-1.96*high)} ${B}L${x(center+1.96*high)} ${B}Z" fill="#f0f4f8" stroke="#a5b6c2"/>
 <path d="M${x(center)} ${T}V${B}" stroke="#29668f" stroke-dasharray="5 3"/><path d="M${L} ${T}V${B}H${R}" stroke="#758b9d" fill="none"/>`;
 for(let j=0;j<=4;j++){
  const g=low+(hi-low)*j/4,t=high*j/4;
  svg+=`<text x="${x(g)}" y="${B+17}" text-anchor="middle">${fmt(g,1)}</text><text x="${L-7}" y="${y(t)+4}" text-anchor="end">${fmt(t,2)}</text>`;
 }
 svg+=individual.map((r,j)=>`<circle data-detail="${j}" cx="${x(r.g)}" cy="${y(Math.sqrt(r.v))}" r="${mobile?3:4.2}" fill="#19598e" opacity=".46"><title>${esc(citation(r))} · SE ${fmt(Math.sqrt(r.v))}</title></circle>`).join('');
 $('funnel-context').textContent=`${label[i]} · ${individual.length} direct effects`;
 out('funnel',`<svg class="chart" role="img" aria-label="Direct effect sizes by standard error" viewBox="0 0 ${W} ${H}" font-size="${mobile?11:13}" style="max-width:610px">${svg}<text x="${(R+L)/2}" y="${H-6}" text-anchor="middle">Hedges’ g</text><text transform="translate(15 ${(T+B)/2}) rotate(-90)" text-anchor="middle">Standard error</text></svg>`);
 $('funnel-note').textContent='Direct centre · '+models[directModel(m)]+' · g = '+fmt(center)+' · Shading ±1.96 SE';
}
function modTable(rows){
 return table(['Level','g [95% CI]','p','Papers / effects'],rows.map(a=>[esc(a.level).replaceAll('/','/<wbr>'),show({estimate:a.estimate,lower:a.ci_lb,upper:a.ci_ub}),pv(a.p_value),`${a.articles||'—'} / ${a.effect_sizes||'—'}`]));
}
function legacyModerators(){
 const {v,s,i,m}=state,model=directModel(m),factor=$('factor').value;
 const get=part=>pack(v,s,i,model,part);
 const filter=x=>x.moderator===factor;
 const levels=get('levels').filter(filter),omni=get('omnibus'),coverage=get('coverage');
 const c=coverage.find(filter),q=omni.find(filter);
 const augment=r=>({version:v,subset:s,comparison:D.edges[i],model,...r});
 exportsFor('coverage',coverage.map(r=>augment({...r,...omni.find(x=>x.moderator===r.moderator)})));
 exportsFor('moderators',levels.map(r=>augment({...r,p_omnibus:q?.p_omnibus,df_denom:q?.df_denom})),`creativity_${v}_${s}_${model}_${i}_${factor}`);
 $('mod-intro').textContent=`${label[i]} · Direct ${models[model]}. `;
 if(!c){out('mods',empty('No subgroup analysis in this snapshot.'));return}
 const support=`${c.coded_effects}/${c.all_effects} effects coded · ${c.coded_reports}/${c.all_reports} papers · ${c.retained_levels} supported levels`;
 const test=q?.status==='ok'?`F(${q.df_num}, ${fmt(q.df_denom,2)}) = ${fmt(q.Fstat,2)}, p ${q.p_omnibus<.001?'':'= '}${pv(q.p_omnibus)} · ${q.articles} papers, ${q.effect_sizes} effects${q.df_denom<2?' · Very low df':''}`:q?'Insufficient degrees of freedom for the joint test.':'';
 out('mods',`<p class="caption">${support}</p>${test?`<p class="note">${test}</p>`:''}${levels.length?modTable(levels):empty(i===0?'Fewer than two levels meet the five-paper minimum.':'Subgroup estimates are available for Human–AI vs Human.')}`);
}
function moderators(){
 const {v,s,i,m}=state,choice=$('factor'),dm=directModel(m),isArchive=v!==ROOT.versions[0];
 $('mod-summary').innerHTML='';
 $('mod-tools').hidden=false;
 if(isArchive){
  if(choice.dataset.mode!=='archive'){choice.innerHTML=keyed(factors);choice.dataset.mode='archive'}
  legacyModerators();return;
 }
 if(i!==0){
  $('mod-intro').textContent=label[i]+' · Direct comparison';
  $('mod-tools').hidden=true;
  exportsFor('coverage',[]);exportsFor('moderators',[]);
  out('mods','<p class="mod-scope">Moderator analyses cover human–AI vs human. <button class="link" data-primary>View analysis →</button></p>');
  return;
 }
 const lookup=s+(dm==='three_level'?'':'_'+dm);
 const tests=D.moderation[lookup],supported=tests.filter(x=>x.p!=null);
 const first=supported[0];
 if(choice.dataset.mode!==lookup){
  const before=choice.value;
  choice.innerHTML=[['Categorical',tests.filter(x=>x.type==='categorical'&&x.id!=='cat_ai_model_family')],['Continuous',tests.filter(x=>x.type==='continuous')],['Supplement',tests.filter(x=>x.id==='cat_ai_model_family')]].map(([title,x])=>`<optgroup label="${title}">${x.map(a=>`<option value="${esc(a.id)}">${esc(a.title)}${a.p===null?' · unavailable':''}</option>`).join('')}</optgroup>`).join('');
  choice.value=tests.some(t=>t.id===before&&t.p!=null)?before:first.id;
  choice.dataset.mode=lookup;
 }
 const r=tests.find(q=>q.id===choice.value);
 const tLabel=r.type==='categorical'?'Between groups':'Slope';
 const filename='creativity_'+v+'_'+s+'_'+dm+'_'+edgeCodes[i]+'_';
 const base={version:v,subset:s,comparison:D.edges[i],model:dm};
 const headers=tests.map(t=>({...base,moderator:t.id,title:t.title,type:t.type,articles:t.articles,comparison_sets:t.sets,effect_sizes:t.k,Fstat:t.F,df_num:t.df1,df_denom:t.df2,p_omnibus:t.p,BH24:t.bh,contrast:t.contrast,delta_lb:t.lo,delta_ub:t.hi,note:t.note}));
 exportsFor('coverage',headers,filename+'all_tests');
 exportsFor('moderators',r.groups.map(g=>({...base,moderator:r.id,level:g.label,articles:g.articles,comparison_sets:g.sets,effect_sizes:g.k,estimate:g.g,ci_lb:g.lo,ci_ub:g.hi,se:g.se,df:g.df,p_value:g.p,p_omnibus:r.p,BH24:r.bh})),filename+r.id);
 $('mod-intro').textContent=label[i]+' · Direct '+models[dm]+' · '+(s==='three'?'Three conditions':'All conditions');
 const equalP=p=>p==null?'—':(p<.001?'':'= ')+pv(p);
 const gcell=(z,lo,hi)=>show({estimate:z,lower:lo,upper:hi});
 const test=r.p===null?'<p class="caption">Insufficient coverage</p>':`<div class="mod-test"><div><small>${tLabel}</small><strong>F(${r.df1}, ${fmt(r.df2,2)}) = ${fmt(r.F,2)}</strong></div><div><small>Joint test</small><strong>p ${equalP(r.p)}</strong></div>${r.bh==null?'':`<div><small>BH adjusted</small><strong>${pv(r.bh)}</strong></div>`}<div><small>Evidence</small><strong>${r.articles} papers · ${r.k} effects</strong></div></div>`;
 const tab=r.groups.length?table([r.type==='continuous'?'Coefficient':'Level',r.type==='continuous'?'Estimate [95% CI]':'g [95% CI]','p vs 0','Papers / effects'],r.groups.map(g=>[esc(g.label),gcell(g.g,g.lo,g.hi),pv(g.p),g.articles+' / '+g.k])):'';
 const delta=(r.type==='categorical'&&r.contrast!=null)?`<p class="note">First minus second · Δg ${gcell(r.contrast,r.lo,r.hi)}</p>`:'';
 out('mods',test+`<p class="caption">${esc(r.note)}</p>`+tab+delta);
 out('mod-summary','<details id="all-tests"><summary>All moderator tests · '+supported.length+' of '+tests.length+' estimable</summary>'+
 table(['Moderator','Papers','Effects','p',...(tests.some(t=>t.bh!=null)?['BH adjusted']:[])],tests.map(x=>[`<button class="link" data-pick="${x.id}">${esc(x.title)}</button>`,x.articles??'—',x.k??'—',pv(x.p),...(tests.some(t=>t.bh!=null)?[pv(x.bh)]:[])]),tests.indexOf(r))+'</details>');
 $('all-tests').querySelectorAll('[data-pick]').forEach(el=>el.onclick=()=>{choice.value=el.dataset.pick;moderators();$('moderator').scrollIntoView({block:'start'});choice.focus({preventScroll:true})});
}
function switchSnapshot(v){
 D=ROOT;
 ref=new Map(D.refs.map(a=>[a.report_id,a]));
 const current=D===ROOT,row=ROOT.history.find(x=>x.id===v);
 $('notice').textContent=current?'Reviewed dataset':'Archived snapshot';
 $('snapshot-date').textContent=current?'27 Dec 2026':'Version history';
 $('snapshot-date').href=current?'#updates':'#trend';
 $('method-version').textContent=$('foot-version').textContent=row.snapshot+' · '+row.reports+' papers';
 $('model-method').textContent=current?'Each paper has one category. Multiple / mixed includes more than one generator or configuration. ChatGPT without a version retains its own label. Unreported covers unidentified single systems. Select a category for individual tools.':v==='v33'?'These are the broader model groups recorded in this snapshot.':'This archive retains the original publication years. Detailed paper-level model codes were not part of this release.';
 $('mod-method').textContent=current?'For human–AI vs human, we test group differences or a continuous slope with CR2 and the HTZ correction. Additional categorical levels require five papers each. The main analysis adjusts across the 24 estimable manuscript tests using Benjamini–Hochberg. Table S2 model families are separate from this adjustment and from the descriptive model chart.':'Archived subgroup tests use the categories, population and coverage rules available at that time.';
 $('fit-method').textContent=(current?'REML with nested intercepts for report family, comparison set and effect. Working correlation 0.60 with adjustments for sample overlap. Highest-level CR2 intervals.':'The estimates, model fits and degrees of freedom come from this archived snapshot.')+' Fixed and unweighted estimates use inverse-variance and equal weights, respectively.';
 out('audit-method',current?`<p>${row.reports} papers form ${D.cases[v].all.clusters} analysis clusters. Two papers share recruitment. In Lee, 40 repeated assignments link experiments. The network accounts for shared controls. Participant totals cannot be inferred by summing effect counts.</p>
 <p>Paired designs retain marginal standardization and the original working variances. For Guo, Oruç and C. Yang, each condition has one class. ICC adjustments address precision, while class and condition remain confounded. Other borrowed ICCs cover Gualli, Wang and Rahman. Wu uses a proxy SD. Fisher and Tang use allocation bounds. Altukhova uses a reported p-value threshold.</p>
 <p>The second extraction reconciled source tables, figures and author data. AutoDraw matched pre-drawn graphics and was excluded. One report remains qualitative because the reported sample and test statistics conflict. Independent human double review is pending.</p>`:'<p>Open a paper or effect to see the available source fields for this snapshot. Its identifiers and classifications are specific to that version.</p>');
 $('audit-log').hidden=!D.review.length;$('search-details').hidden=!D.searchLog.length;
 $('no-log').hidden=!!D.review.length;$('no-log').textContent='This archive includes the quantitative bibliography only.';
 $('search-caption').textContent='Targeted searches and citation checks · '+D.searchLog.reduce((n,x)=>n+Number(x.records),0).toLocaleString('en')+' records before deduplication. Monthly validation checks the saved snapshot. New searches run separately.';
 $('review-query').value='';$('query').value='';
 updates();
}

function references(){
 const {v,s,rows,raw}=state;
 const q=$('query').value.trim().toLowerCase().replace(/^https?:\/\/(dx\.)?doi\.org\//,'');
 const all=evidenceScope==='all',r=all?raw:rows;
 $('scope').value=$('review-type').value=all?'all':String(state.i);
 const idset=new Set(r.map(x=>x.id));
 visible=D.refs.filter(a=>idset.has(a.report_id)&&[a.label,a.citation,a.report_id,a.doi,a.year,paperFields(a.report_id,all?'':D.edges[state.i]).generators].join(' ').toLowerCase().includes(q)).sort((a,b)=>a.label.localeCompare(b.label));
 const how=$('bibsort').value,freq=new Map();
 r.forEach(t=>freq.set(t.id,(freq.get(t.id)||0)+1));
 if(how!=='author')visible.sort((x,y)=>how==='count'?freq.get(y.report_id)-freq.get(x.report_id):how==='year'?y.year-x.year:x.year-y.year);
 const found=new Set(visible.map(x=>x.report_id)),selected=r.filter(x=>found.has(x.id));
 const nCites=visible.filter(x=>x.doi).length;
 const other=visible.filter(x=>!x.doi&&x.source_url).length;
 const line=[paperCount(visible.length,D.review.length),units(selected.length,'direct effect'),units(nCites,'DOI')];
 if(other)line.push(units(other,'other link'));
 if(s==='three')line.unshift('Three-arm sets');
 $('matches').textContent=$('review-count').textContent=line.join(' · ');
 const grouped=new Map();
 selected.forEach(r=>{if(!grouped.has(r.id))grouped.set(r.id,[]);grouped.get(r.id).push(r)});
 out('refs',visible.map((a,j)=>{
  const n=grouped.get(a.report_id).length;
  return `<div class="ref">${entry(a)}<small><button class="link" data-ref="${j}">${n} effect${n>1?'s':''}</button>${esc(a.report_id)}${a.doi?' · '+esc(a.doi):''}</small></div>`;
 }).join('')||empty('No matches in this selection.'));
 $('refs').scrollTop=0;
 const name=`creativity_${v}_${s}_${all?'all_comparisons':edgeCodes[state.i]}`;
 exportsFor('refs',context(v,s,visible.map(x=>({...x,...paperFields(x.report_id,all?'':D.edges[state.i]),comparison:all?'All comparisons':state.selected.comparison,effect_count:grouped.get(x.report_id).length}))),name+'_reports');
 exportsFor('ref_effects',effectsCSV(selected),name+'_report_effects');
 review(grouped,all,name);

}
function reportDetail(a,across=false){
 const all=across==='all'||(across!=='edge'&&$('scope').value==='all');
 const rows=(all?state.raw:state.rows).filter(x=>x.id===a.report_id);
 const info=paperModel(a.report_id,all?'':D.edges[state.i]);
 const named=[['AI model group',info.model],['Human–AI',info.hai],['AI alone',info.ai],['Generator',!info.hai&&!info.ai&&info.detail],['Model use',all&&state.s==='all'?info.note:'']].filter(x=>x[1]);
 const modelDetails=named.length?'<dl>'+named.map(([k,n])=>'<dt>'+esc(k)+'</dt><dd>'+esc(n)+'</dd>').join('')+'</dl>':'';
 $('detail-title').textContent=a.label;
 out('detail-body',`<p>${entry(a)}</p>`+modelDetails+table(['Effect · indicator','Comparison','g'],rows.map((x,j)=>[`<button class="link" data-source-row="${j}">${esc(x.effect+(x.mod_outcome_family?' · '+x.mod_outcome_family:''))}</button>`,esc(x.edge),fmt(x.g)])));
 $('detail-body').querySelectorAll('[data-source-row]').forEach(b=>b.onclick=()=>details(rows[+b.dataset.sourceRow]));
 $('detail').showModal();
}
function render(){
 const v=$('version').value,s=$('subset').value,m=$('model').value,i=+$('edge').value;
 if(v==='v35'||ROOT.archive_versions.includes(v)){
  const query=new URLSearchParams({snapshot:v,model:m,edge:i,subset:s});
  $('version').value=ROOT.versions[0];
  location.assign((v==='v35'?'./previous/?':'./archive/?')+query);return;
 }
 if(!state||v!==state.v)switchSnapshot(v);
 const pooled=D.edges.map((_,j)=>summary(v,s,j,m));
 state={v,s,i,m,pooled,meta:new Map(D.evidence[v].map(x=>[x.report_id,x])),selected:pooled[i],z:lookup(v)[s],raw:records(v,s),rows:records(v,s,i)};
 overview();evidenceOverview();trend();network();forest();funnel();moderators();references();
}
out('model',keyed(models));out('edge',options(label));out('factor',keyed(factors));
out('version',ROOT.versions.map(v=>`<option value="${v}">${esc(versionNames[v])}</option>`).join(''));
$('version').value=ROOT.versions[0];
for(const id of ['version','model','subset','edge'])$(id).onchange=render;
$('sort').onchange=()=>{forest();funnel()};
$('factor').onchange=moderators;
$('query').oninput=$('review-query').oninput=paperSearch;
$('scope').onchange=$('review-type').onchange=scopeChange;
$('bibsort').onchange=references;
$('edit').onclick=()=>{
 const open=$('filters').classList.toggle('open');
 $('edit').textContent=open?'Done':'Filters';$('edit').setAttribute('aria-expanded',String(open));
 if(open&&$('filters').getBoundingClientRect().top>innerHeight/2)$('filters').scrollIntoView({block:'start'});
};
$('reset').onclick=()=>{evidenceScope='all';
 for(const [id,value] of Object.entries({bibsort:'author',version:ROOT.versions[0],model:'network',edge:'0',subset:'all',scope:'all',sort:'g',factor:'focal_process',query:'','review-query':''}))$(id).value=value;
 render();
};
$('close').onclick=()=>$('detail').close();
document.addEventListener('click',event=>{
 if(event.target.closest('a[href="#network-method"]'))$('network-method').open=true;
 if(event.target.closest('a[href="#counting"]'))$('counting').open=true;
 const el=event.target.closest('[data-version],[data-primary],[data-edge],[data-ref],[data-csv],[data-detail],[data-count]');
 if(!el)return;
 const a=el.dataset;
 if('version' in a){choose('version',a.version);if(a.version===ROOT.versions[0])$('pooled').scrollIntoView({block:'start'})}
 if('primary' in a){choose('edge',0);$('moderator').scrollIntoView({block:'start'})}
 if('edge' in a){const keep=el.closest('#results');choose('edge',a.edge);if(keep)$('results').querySelector('[data-edge="'+a.edge+'"]').focus({preventScroll:true})}
 if('count' in a&&['studies','forest'].includes(a.count)){
  evidenceScope='all';$('query').value=$('review-query').value='';evidenceOverview();references();
 }
 if('csv' in a){const item=downloads[a.csv];csv(item.file,item.rows)}
 if('detail' in a)details(individual[+a.detail]);
 if('ref' in a)reportDetail(visible[+a.ref]);

});
let timer;
addEventListener('resize',()=>{clearTimeout(timer);timer=setTimeout(()=>{trend();forest();funnel()},100)});


render();
function review(grouped,all,name){
 const {v,s,i}=state;
 const rows=visible.map(a=>{
  const r=decisions.get(a.report_id),items=grouped.get(a.report_id);
  return {version:v,subset:s,comparison:all?'All comparisons':D.edges[i],...r,
    direct:items.length,network:items.filter(t=>t.network).length,source_url:a.source_url||''};
 });
 $('review-heading').textContent='Quantitative synthesis · '+paperCount(rows.length,D.review.length);
 out('review-table',rows.length?table(['Paper','Contribution','Basis for inclusion'],rows.map((r,j)=>[
  entry({...visible[j],citation:r.report})+'<small>'+esc(r.report_id)+'</small>',
  units(r.direct,'direct effect')+(all?'<small>'+units(r.network,'network input')+'</small>':''),
  esc(r.reason)])):empty('No matches in this selection.'));
 $('review-table').scrollTop=0;
 exportsFor('review',rows,name+'_included_papers');
}
function updates(){
 const n=D.screening_counts;
 $('review-summary').textContent='Full review · '+Object.values(n).reduce((a,b)=>a+b,0)+' records · '+n.quantitative+' quantitative · '+n.include+' qualitative only · '+n.exclude+' excluded or merged · '+n.hold+' unresolved';
 out('search-log',table(['Source or record type','Hits'],D.searchLog.map(x=>[esc(({PMCchain:'PMC citations',Version:'Version checks'})[x.source]||x.source),x.records])));
 exportsFor('searchLog',D.searchLog.map(r=>({version:$('version').value,...r})),'creativity_'+$('version').value+'_search_20261226');
}
document.addEventListener('keydown',e=>{
 if((e.key==='Enter'||e.key===' ')&&e.target.matches('svg [tabindex="0"]')){
  e.preventDefault();e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}));
 }
});
if(['#network-method','#counting'].includes(location.hash))$(location.hash.slice(1)).open=true;
if(location.hash)document.getElementById(location.hash.slice(1))?.scrollIntoView();
}
start().catch(err=>{console.error(err);
 document.querySelector('main').hidden=true;
 document.querySelector('nav').hidden=true;
 const message=document.querySelector('#loading');
 message.hidden=false;
 message.textContent='The current snapshot could not be loaded. Refresh the page to retry.';
});
