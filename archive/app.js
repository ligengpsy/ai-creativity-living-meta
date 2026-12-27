'use strict';
async function start(){
const res=await fetch('./data.json',{credentials:'omit',cache:'no-store',redirect:'error'});
if(!res.ok)throw Error('Unavailable snapshot');
const bytes=await res.arrayBuffer();
const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('');
if(hash!=='43dd9511540289440b1b8a51be112875aa79358c6da51f5d26aeec96a2f50dd7')throw Error('Snapshot mismatch');
const D=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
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
const entry=r=>r.doi?doi(r.doi,r.citation):esc(r.label)+' · Citation unavailable';
const empty=t=>`<p class="empty">${esc(t)}</p>`;
const label=['Human–AI vs human','AI vs human','Human–AI vs AI'];
const edgeCodes=['HAI_H','AI_H','HAI_AI'];
const models={network:'Network · CR2',three_level:'Three-level · CR2',two_level:'Random effects · CR2',fixed:'Fixed effect · CR2',unweighted:'Unweighted mean · CR2'};
const factors={mod_outcome_family:'Creativity indicator',mod_task_family:'Creative task',mod_domain_breadth:'Domain breadth',mod_design:'Study design',mod_ai_model_family3:'AI model family',mod_collaboration_family4:'Collaboration type',mod_rater_type:'Rater type'};
const versionNames={
'126':'126 · Archive','125':'125 · Checkpoint','121':'121 · Checkpoint','119':'119 · Checkpoint','118':'118 · Checkpoint','115':'115 · Checkpoint','103':'103 · Baseline',
s01:'Omit benchmarks, teams and quasi-experiment',s02:'Also omit Liang',s03:'Add Raz benchmark',s04:'Add Guo benchmark',s05:'Add Yang proxy',s06:'Liang · paired r = 0.3',s07:'Liang · paired r = 0.7',s08:'Liang · flexible only',s09:'Liang · persistent only'};
const ref=new Map(D.refs.map(r=>[r.report_id,r]));

const lookup=v=>D.cases[v];
const pack=(v,s,i,m,part)=>D.packages[part][lookup(v).fits[[s,i,m].join('|')][part]]||[];
const directModel=m=>m==='network'?'three_level':m;
const records=(v,s,i=-1)=>lookup(v).raw.map(k=>D.pool[k]).filter(r=>(i<0||r.edge===D.edges[i]));
const direct=(v,s,i,m)=>pack(v,s,i,directModel(m),'models')[0];
function summary(v,s,i,m){
 const z=lookup(v)[s];
 const a={version:v,subset:s,comparison:D.edges[i],model:m};
 if(m==='network')return {...a,...z.network.find(r=>r.comparison===a.comparison),n:z.network_effects,k:z.reports,inference:'Report CR2'};
 return {...a,...direct(v,s,i,m)};
}
function table(head,rows,sel=-1){
 return `<div class="gridbox"><table><thead><tr>${head.map(h=>'<th scope="col">'+h+'</th>').join('')}</tr></thead><tbody>${rows.map((r,j)=>`<tr${j===sel?' class="selected"':''}>${r.map(cell=>`<td>${cell}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
let state,individual=[],funnelRows=[],visible=[];
function choose(id,value){
 $(id).value=String(value);
 if($(id).value!==String(value))throw Error('Invalid selection');
 render();
}
function overview(){
 const {v,s,i,m,z,pooled}=state;
 out('totals',[[z.reports,'reports','studies'],[z.direct_effects,'direct effects','forest'],[z.network_effects,'network inputs','network']].map(([x,t,a])=>`<a href="#${a}" data-count="${a}"><strong>${x}</strong>${t}</a>`).join(''));
 const title=D.versions.includes(v)?versionNames[v]:`Sensitivity · ${versionNames[v]}`;
 $('checkpoint').textContent=title;
 $('context').textContent=`${D.versions.includes(v)?v:versionNames[v]} · ${m==='network'?'Network':models[m].split(' ·')[0]} · ${label[i]}`;
 out('results',pooled.map((a,j)=>{
  const {n,k}=a;
  const tag=a.df<2?'Sparse · df < 2':a.lower>0?['Human–AI higher','AI higher','Human–AI higher'][j]:a.upper<0?['Human higher','Human higher','AI higher'][j]:'CI includes zero';
  const ht=a.i2==null?'':` · I² ${a.i2>99.9?'&gt;99.9':fmt(a.i2,1)}%`;
  return `<button data-edge="${j}" class="result" aria-pressed="${i===j}"><span class="pair">${label[j]}</span><strong class="${style(a)}">${signed(a.estimate)}</strong>
   <small class="ci">95% CI ${ci(a)}</small>
   <small class="inputs">${n} ${m==='network'?'network inputs':'direct effects'}</small><small class="reports">${k} reports${ht}</small><b class="${a.df<2?'neutral':style(a)}">${tag}</b></button>`;
 }).join(''));
 $('selection').textContent='Select a comparison to update the plots and reports.';
}
function trend(){
 const {v,s,i,m}=state;
 const rows=D.versions.map(k=>({...summary(k,s,i,m),checkpoint_reports:lookup(k).all.reports,direct_effects:lookup(k)[s].direct_effects,network_inputs:lookup(k)[s].network_effects}));
 const mobile=innerWidth<630,W=mobile?344:725,H=mobile?222:244,L=mobile?53:72,R=W-(mobile?21:37),B=H-36,T=24;
 const xx=j=>L+(R-L)*j/(rows.length-1);
 let lo=Math.min(...rows.map(a=>a.lower??a.estimate)),hi=Math.max(...rows.map(a=>a.upper??a.estimate));
 const gap=Math.max(.065,(hi-lo)*.1);
 lo-=gap;hi+=gap;
 const yy=g=>B-(g-lo)/(hi-lo)*(B-T);
 const digits=hi-lo>100?0:hi-lo>10?1:2;
 let svg='';
 for(let a=0;a<=4;a++){
  let g=lo+(hi-lo)*a/4;
  svg+=`<path d="M${L-6} ${yy(g)}H${R+6}" stroke="#dbe6ef"/><text text-anchor="end" x="${L-11}" y="${yy(g)+4}">${fmt(g,digits)}</text>`;
 }
 if(lo<=0&&hi>=0)svg+=`<path d="M${L-6} ${yy(0)}H${R+6}" stroke="#7e93a7" stroke-dasharray="4 4"/>`;
 svg+=`<polyline fill="none" stroke="#127d89" stroke-width="2" points="${rows.map((a,j)=>xx(j)+','+yy(a.estimate)).join(' ')}"/>`;
 rows.forEach((a,j)=>{
  const x=xx(j),hit=a.version===v;
  svg+=`<g data-version="${a.version}"><title>${a.version} reports · ${signed(a.estimate)} ${ci(a)}</title><rect x="${x-16}" width="32" height="${H}" fill="transparent"/>
    <path d="M${x} ${yy(a.lower)}V${yy(a.upper)}m-5 0h10M${x-5} ${yy(a.lower)}h10" stroke="${hit?'#105889':'#8daabe'}" stroke-width="1.5"/>
    <circle cx="${x}" cy="${yy(a.estimate)}" r="${hit?6:4}" stroke="#0a7b83" stroke-width="2" fill="${hit?'#0a7b83':'white'}"/>
    <text x="${x}" y="${B+22}" text-anchor="middle" font-weight="${hit?750:400}">${a.version}</text></g>`;
 });
 const name=models[m];
 $('trend-caption').textContent=`${label[i]} · ${name}. Checkpoints are labelled by total reports. Bars show 95% CIs.${D.versions.includes(v)?'':' Sensitivity scenarios are separate.'}`;
 out('trend-plot',`<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Effect by evidence checkpoint" font-size="${mobile?10.5:13}"><text x="${L-16}" y="12" font-style="italic">g</text>${svg}</svg>`);
 out('history',`<details><summary>Checkpoint estimates and evidence counts</summary>${table(['Version','Reports used','Inputs used','<span class="es-unit">Hedges’ <i>g</i></span> <span class="es-confidence">[95% CI]</span>'],rows.map(a=>[`<button class="link" data-version="${a.version}">${a.version}</button>`,a.k,a.n,show(a)]),D.versions.indexOf(v))}</details>`);
}
// Figure 3a. The reference values below set the plotting scale, not the observed counts.
function rankColor(score){
 const blues=[[247,251,255],[222,235,247],[198,219,239],[158,202,225],[107,174,214],[66,146,198],[33,113,181],[8,81,156],[8,48,107]];
 const t=Math.floor(256*(.25+.68*Math.max(0,Math.min(1,score))))*8/255;
 const j=Math.floor(t),f=t-j;
 return 'rgb('+blues[j].map((v,k)=>Math.round(v+(blues[j+1][k]-v)*f)).join(',')+')';
}
function network(){
 const {v,s,i,m,z,raw}=state;
 const layout={
  'AI-only':{x:65,y:54,name:'AI-only'},
  'Human-AI':{x:245,y:54,name:'Human–AI'},
  'Human':{x:155,y:210,name:'Human-only'}
 };
 const directions={'Human-AI vs Human':[1,.57],'AI-only vs Human':[-1,.57],'Human-AI vs AI-only':[0,-1]};
 const nodes=[...z.nodes].sort((a,b)=>a.rank-b.rank).map(row=>{
  const reference=row.node==='Human';
  return {...row,...layout[row.node],color:reference?'#eeeae5':rankColor(row.rank_score),
   outline:reference?'#635f5a':'#123f5d',radius:23.5*Math.sqrt(row.k_articles/85)};
 });
 const links=D.edges.map((edge,j)=>{
  const rows=raw.filter(r=>r.edge===edge),sets=count(rows,'key');
  const [u,w]=edge.split(' vs ').map(n=>layout[n]);
  const [sx,sy]=directions[edge];
  const x=(u.x+w.x)/2+sx*19,y=(u.y+w.y)/2+sy*(sx?19:14);
  const weight=1.2*(.85+5*Math.sqrt(sets/85));
  const path=`M${u.x} ${u.y}L${w.x} ${w.y}`;
  const tip=`${label[j]} · ${sets} comparison sets · ${count(rows)} papers · ${rows.length} direct effects`;
  return {j,n:rows.length,svg:`<g class="comparison-line" role="button" data-edge="${j}" tabindex="0" aria-pressed="${j===i}" aria-label="${tip}">
   <title>${tip}</title>
   <path class="ink" d="${path}" fill="none" stroke="#a7adb2" stroke-linecap="round" stroke-width="${weight.toFixed(3)}"/>
   <path class="hit" d="${path}" fill="none" stroke="transparent" stroke-width="50" pointer-events="stroke"/>
   <text class="edge-number" x="${x}" y="${y}" dominant-baseline="central">${sets}</text>
  </g>`};
 });
 const dots=nodes.map(n=>`<g class="paper-node" data-node="${n.node}">
  <title>${n.name} · ${n.k_articles} papers · P-score ${fmt(n.rank_score)}</title>
  <circle cx="${n.x}" cy="${n.y}" r="${n.radius}" fill="${n.color}" stroke="${n.outline}" stroke-width="1.3"/>
  <text x="${n.x}" y="${n.node==='Human'?257:16}">${n.name}</text>
 </g>`).join('');
 out('diagram',`<svg class="chart network-plot" viewBox="0 0 310 265" text-anchor="middle" role="group" aria-label="Evidence network">
  <desc>Circle area shows the number of papers. Line weight and numbers show direct comparison sets. Select a line to change the comparison.</desc>
  ${links.map(x=>x.svg).join('')}${dots}
 </svg>`);
 out('ranks','<h3>Network ranking</h3>'+table(['Condition','Papers','Rank','P-score'],nodes.map(r=>[
   `<span class="rank-name"><i aria-hidden="true" style="background:${r.color};border-color:${r.outline}"></i>${r.name}</span>`,
   r.k_articles,r.rank,`<span class="score-value">${fmt(r.rank_score)}<span class="bar" aria-hidden="true"><i style="width:${r.rank_score*100}%"></i></span></span>`
 ])));
 const rows=links.map(({j,n})=>`<tr class="${j===i?'selected':''}">
  <td><button class="link" data-edge="${j}" aria-pressed="${j===i}">${label[j]}</button></td>
  <td>${n}</td><td>${show(direct(v,s,j,m))}</td><td>${show(summary(v,s,j,'network'))}</td></tr>`).join('');
 out('league',`<div class="gridbox"><table aria-label="Direct and network estimates">
 <thead><tr><th scope="col" rowspan="2">Comparison</th><th scope="col" rowspan="2">Direct effects</th><th colspan="2" scope="colgroup">Hedges’ <i>g</i> [95% CI]</th></tr>
 <tr><th scope="col">Direct</th><th scope="col">Network</th></tr></thead><tbody>${rows}</tbody></table></div>`);
}


function citation(x){
 const r=ref.get(x.id);
 return `${r.label} · ${x.effect+(x.mod_outcome_family?' · '+x.mod_outcome_family:'')} · g = ${fmt(x.g)}`;
}
function details(x){
 const r=ref.get(x.id);
 const fields=[['Report ID',r.report_id],['Indicator',x.mod_outcome_family||'Uncoded'],['Comparison',x.edge],['Set',x.key],['Effect ID',x.effect],
 ['Direct g',`${fmt(x.g)} · sampling variance ${fmt(x.v,7)}`],
 ['Network',x.network?`g = ${fmt(x.net_g)} · sampling variance ${fmt(x.net_v,7)}`:'Excluded from network inputs'],
];
 $('detail-title').textContent=r.label;
 out('detail-body',`<p>${entry(r)}</p><dl>${fields.filter(x=>x[1]).map(([title,t])=>`<dt>${title}</dt><dd>${esc(t)}</dd>`).join('')}</dl>`);
 $('detail').showModal();
}
function forest(){
 const {v,s,m}=state,i=+$('forest-edge').value,a=state.pooled[i];
 const order=$('sort').value;
 individual=records(v,s,i).sort((a,b)=>order==='name'?ref.get(a.id).label.localeCompare(ref.get(b.id).label):a[order]-b[order]);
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
 out('axis',row('div','','Report',ticks,'<span class="es-unit">Hedges’ <i>g</i></span> <span class="es-confidence">[95% CI]</span>'));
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
 out('estimate',`<strong class="${style(a)}"><span class="es-unit">Hedges’ <i>g</i></span> = ${signed(a.estimate)} ${ci(a)}</strong>`);
}
function funnel(){
 const {v,s,m}=state,i=+$('funnel-edge').value,a=state.pooled[i];
 funnelRows=records(v,s,i).sort((x,y)=>x.g-y.g);
 const funnelCenter=a.estimate;
 const mobile=innerWidth<630,W=mobile?346:630,H=mobile?253:390,L=mobile?53:69,T=16,R=W-20,B=H-46;
 const center=a.estimate,high=Math.max(...funnelRows.map(r=>Math.sqrt(r.v)))*1.03;
 const low=Math.min(0,center-1.96*high,...funnelRows.map(r=>r.g)),hi=Math.max(0,center+1.96*high,...funnelRows.map(r=>r.g));
 const x=g=>L+6+(R-L-12)*(g-low)/(hi-low),y=t=>T+(B-T)*t/high;
 let svg=`<path d="M${x(center)} ${T}L${x(center-1.96*high)} ${B}L${x(center+1.96*high)} ${B}Z" fill="#f0f4f8" stroke="#a5b6c2"/>
 <path d="M${x(center)} ${T}V${B}" stroke="#29668f" stroke-dasharray="5 3"/><path d="M${L} ${T}V${B}H${R}" stroke="#758b9d" fill="none"/>`;
 for(let j=0;j<=4;j++){
  const g=low+(hi-low)*j/4,t=high*j/4;
  svg+=`<text x="${x(g)}" y="${B+17}" text-anchor="middle">${fmt(g,1)}</text><text x="${L-7}" y="${y(t)+4}" text-anchor="end">${fmt(t,2)}</text>`;
 }
 svg+=funnelRows.map((r,j)=>`<circle data-detail="${j}" cx="${x(r.g)}" cy="${y(Math.sqrt(r.v))}" r="${mobile?3:4.2}" fill="#19598e" opacity=".46"><title>${esc(citation(r))} · SE ${fmt(Math.sqrt(r.v))}</title></circle>`).join('');

 out('funnel',`<svg class="chart" role="img" aria-label="Funnel plot. ${esc(label[i])}. ${(m==='network'?'Network estimate':'Direct estimate')}, g = ${fmt(center)}. The shaded region extends 1.96 standard errors on either side." viewBox="0 0 ${W} ${H}" font-size="${mobile?11:13}" style="max-width:610px">${svg}<text x="${(R+L)/2}" y="${H-6}" text-anchor="middle">Hedges’ g</text><text transform="translate(15 ${(T+B)/2}) rotate(-90)" text-anchor="middle">Standard error</text></svg>`);

}
function modTable(rows){
 return table(['Level','<span class="es-unit">Hedges’ <i>g</i></span> <span class="es-confidence">[95% CI]</span>','<i>p</i>','Reports / effects'],rows.map(a=>[esc(a.level).replaceAll('/','/<wbr>'),show({estimate:a.estimate,lower:a.ci_lb,upper:a.ci_ub}),pv(a.p_value),`${a.articles||'—'} / ${a.effect_sizes||'—'}`]));
}
function moderators(){
 const {v,s,i,m}=state,model=directModel(m),factor=$('factor').value;
 const get=part=>pack(v,s,i,model,part);
 const filter=x=>x.moderator===factor;
 const levels=get('levels').filter(filter),omni=get('omnibus'),coverage=get('coverage');
 const c=coverage.find(filter),q=omni.find(filter);
 $('mod-intro').textContent=label[i];
 if(!c){out('mods','');return}
 const support=`${c.coded_effects}/${c.all_effects} effects coded · ${c.coded_reports}/${c.all_reports} reports · ${c.retained_levels} supported levels`;
 const test=q?.status==='ok'?`F(${q.df_num}, ${fmt(q.df_denom,2)}) = ${fmt(q.Fstat,2)}, p ${q.p_omnibus<.001?'':'= '}${pv(q.p_omnibus)} · ${q.articles} reports, ${q.effect_sizes} effects${q.df_denom<2?' · Very low df':''}`:q?'Insufficient degrees of freedom for the joint test.':'';
 out('mods',`<p class="caption">${support}</p>${test?`<p class="note">${test}</p>`:''}${levels.length?modTable(levels):empty('Fewer than two eligible levels. No joint comparison was fitted.')}`);
}
function references(){
 const {v,s,rows,raw}=state;
 const q=$('query').value.trim().toLowerCase().replace(/^https?:\/\/(dx\.)?doi\.org\//,'');
 const all=$('scope').value==='all',r=all?raw:rows;
 const idset=new Set(r.map(x=>x.id));
 visible=D.refs.filter(a=>idset.has(a.report_id)&&[a.label,a.citation,a.report_id,a.doi].join(' ').toLowerCase().includes(q)).sort((a,b)=>a.label.localeCompare(b.label));
 const freq=new Map();
 r.forEach(x=>freq.set(x.id,(freq.get(x.id)||0)+1));
 const matches=$('matches');
 const noun=visible.length===1?'report':'reports';
 matches.textContent=(q||!all)&&visible.length?visible.length+' '+noun:'';
 out('refs',visible.map((a,j)=>{
  const n=freq.get(a.report_id);
  const name=esc('View '+n+' effect'+(n>1?'s':'')+' for '+a.label);
  return `<div class="ref" data-paper-id="${esc(a.report_id)}">
   <div class="citation">${entry(a)}</div>
   <button type="button" class="effect-link" data-ref="${j}" aria-label="${name}" title="${name}" aria-haspopup="dialog" aria-controls="detail">
   <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M3 6h11M7 12h14M4 18h13"/><g fill="currentColor" stroke="none"><rect x="6" y="3.5" width="5" height="5" rx=".8"/><rect x="13" y="9.5" width="5" height="5" rx=".8"/><rect x="8" y="15.5" width="5" height="5" rx=".8"/></g></svg></button>
  </div>`;
 }).join('')||'<p class="empty" role="status">No matching reports.</p>');
 $('refs').scrollTop=0;
}
function reportDetail(a){
 const rows=($('scope').value==='all'?state.raw:state.rows).filter(x=>x.id===a.report_id);
 $('detail-title').textContent=a.label;
 const meta=[esc(a.report_id),rows.length+(rows.length===1?' effect':' effects'),a.doi?doi(a.doi):''].filter(Boolean).join(' · ');
 out('detail-body',`<p>${entry(a)}</p><p class="paper-meta">${meta}</p>`+table(['Effect · indicator','Comparison','g'],rows.map((x,j)=>[`<button class="link" data-source-row="${j}">${esc(x.effect+(x.mod_outcome_family?' · '+x.mod_outcome_family:''))}</button>`,esc(x.edge),fmt(x.g)])));
 $('detail-body').querySelectorAll('[data-source-row]').forEach(b=>b.onclick=()=>details(rows[+b.dataset.sourceRow]));
 $('detail').showModal();
}
function sensitivity(){
 const {v,s,i,m}=state;
 const list=D.scenarios.map(k=>({...summary(k,s,i,m),scenario:versionNames[k],reports:lookup(k)[s].reports,direct_effects:lookup(k)[s].direct_effects,network_inputs:lookup(k)[s].network_effects}));
 $('sensitivity-context').textContent=`${label[i]} · ${models[m]}. Select a scenario to inspect its data. Each scenario starts from the 126-report exploration.`;
 out('scenarios',table(['Scenario','Reports','Direct / network','<span class="es-unit">Hedges’ <i>g</i></span> <span class="es-confidence">[95% CI]</span>'],list.map(a=>[`<button class="link" data-version="${a.version}">${esc(a.version==='126'?'Core analysis':a.scenario)}</button>`,a.reports,`${a.direct_effects} / ${a.network_inputs}`,show(a)]),D.scenarios.indexOf(v)));
}
function highRisk(){
 const risk=D.risk.map(x=>[x.variant,x.reports,x.direct_effects,x.network_effects,edgeCodes.map(n=>['g','lb','ub'].map(k=>+x['NMA_'+n+'_'+k]))]);
 const draw=(id,arr)=>{
  const names={exclude_Erlyana_126:'Core 126',Erlyana_r03_optional:'Paired r = 0.3',Erlyana_r05_optional:'Paired r = 0.5',Erlyana_r07_optional:'Paired r = 0.7'};
  out(id,table(['Fit','HAI vs H','AI vs H','HAI vs AI'],arr.map(([name,n,d,k,values])=>[`${esc(names[name]||name.replaceAll('_',' '))}<small>${n} reports · ${d} direct · ${k} inputs</small>`,...values.map(([estimate,lower,upper])=>show({estimate,lower,upper}))])));
 };
 draw('high-risk',risk);
}

function render(event){
 const v=$('version').value,s='all',m=$('model').value,i=+$('edge').value;
 const pooled=D.edges.map((_,j)=>summary(v,s,j,m));
 const syncCharts=!state||v!==state.v||i!==state.i||event?.target?.id==='edge'||!event;
 if(syncCharts){$('forest-edge').value=$('funnel-edge').value=String(i)}
 state={v,s,i,m,pooled,selected:pooled[i],z:lookup(v)[s],raw:records(v,s),rows:records(v,s,i)};
 overview();trend();network();forest();funnel();moderators();references();sensitivity();
}
out('model',keyed(models));out('edge',options(label));out('forest-edge',options(label));out('funnel-edge',options(label));out('factor',keyed(factors));
out('version',`<optgroup label="Evidence checkpoints">${[...D.versions].reverse().map(v=>keyed({[v]:versionNames[v]})).join('')}</optgroup><optgroup label="Sensitivity · based on 126">${D.scenarios.slice(1).map(v=>keyed({[v]:versionNames[v]})).join('')}</optgroup>`);
const chosen=new URLSearchParams(location.search).get('snapshot');
$('version').value=D.versions.includes(chosen)?chosen:'126';
for(const name of ['edge','model']){
 const val=new URLSearchParams(location.search).get(name);
 if([...$(name).options].some(o=>o.value===val))$(name).value=val;
}
for(const id of ['version','model','edge'])$(id).onchange=render;
$('sort').onchange=forest;
$('forest-edge').onchange=forest;
$('funnel-edge').onchange=funnel;
$('factor').onchange=moderators;
$('query').oninput=$('scope').onchange=references;
$('edit').onclick=()=>{
 const open=$('filters').classList.toggle('open');
 $('edit').textContent=open?'Done':'Filters';$('edit').setAttribute('aria-expanded',String(open));
 if(open&&$('filters').getBoundingClientRect().top>innerHeight/2)$('filters').scrollIntoView({block:'start'});
};
$('reset').onclick=()=>{
 for(const [id,value] of Object.entries({version:'126',model:'network',edge:'0',scope:'edge',sort:'g',factor:'mod_outcome_family',query:''}))$(id).value=value;
 render();
};
$('close').onclick=()=>$('detail').close();
document.addEventListener('click',event=>{
 const el=event.target.closest('[data-edge],[data-version],[data-ref],[data-detail],[data-count]');
 if(!el)return;
 const a=el.dataset;
 if('edge' in a){const keep=el.closest('#results,#diagram,#league');choose('edge',a.edge);if(keep)keep.querySelector('[data-edge="'+a.edge+'"]').focus({preventScroll:true})}
 if('version' in a){
  choose('version',a.version);
  $('pooled').scrollIntoView();
 }
 if('count' in a&&a.count==='studies'){$('scope').value='all';$('query').value='';references()}
 if('detail' in a)details((el.closest('#funnel')?funnelRows:individual)[+a.detail]);
 if('ref' in a)reportDetail(visible[+a.ref]);

});
let timer;
addEventListener('resize',()=>{clearTimeout(timer);timer=setTimeout(()=>{trend();forest();funnel()},100)});


document.addEventListener('keydown',e=>{
 if((e.key==='Enter'||e.key===' ')&&e.target.matches('#diagram [data-edge]')){
  e.preventDefault();e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}));
 }
});
render();
highRisk();
if(location.hash)document.getElementById(location.hash.slice(1))?.scrollIntoView();
}
start().catch(()=>{
 document.querySelector('main').hidden=true;
 document.querySelector('nav').hidden=true;
 const message=document.querySelector('#loading');
 message.hidden=false;
 message.textContent='The snapshot could not be verified. Open the site over HTTPS or localhost and reload.';
});
