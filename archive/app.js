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
const downloads={};
const lookup=v=>D.cases[v];
const pack=(v,s,i,m,part)=>D.packages[part][lookup(v).fits[[s,i,m].join('|')][part]]||[];
const directModel=m=>m==='network'?'three_level':m;
const records=(v,s,i=-1)=>lookup(v).raw.map(k=>D.pool[k]).filter(r=>(s==='all'||r.three)&&(i<0||r.edge===D.edges[i]));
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
function overview(){
 const {v,s,i,m,z,pooled}=state;
 out('totals',[[z.reports,'reports','studies'],[z.direct_effects,'direct effects','forest'],[z.network_effects,'network inputs','network']].map(([x,t,a])=>`<a href="#${a}" data-count="${a}"><strong>${x}</strong>${t}</a>`).join(''));
 const title=D.versions.includes(v)?versionNames[v]:`Sensitivity · ${versionNames[v]}`;
 $('checkpoint').textContent=title+(s==='three'?' · Three conditions':'');
 $('context').textContent=`${D.versions.includes(v)?v:versionNames[v]} · ${m==='network'?'Network':models[m].split(' ·')[0]} · ${s==='all'?'All':'Three arms'} · ${label[i]}`;
 const expl={network:'Network estimates use all non-redundant inputs and account for shared arms.',three_level:'Direct estimates allow for variation between reports, comparison sets and outcomes.',two_level:'Direct estimates use one random intercept per report.',fixed:'Direct estimates use inverse-variance weights. Highly precise observations may dominate.',unweighted:'Direct estimates give each effect the same weight.'};
 $('model-note').textContent=expl[m]+' Positive g favours the first condition.';
 out('results',pooled.map((a,j)=>{
  const {n,k}=a;
  const tag=a.df<2?'Sparse · df < 2':a.lower>0?['Human–AI higher','AI higher','Human–AI higher'][j]:a.upper<0?['Human higher','Human higher','AI higher'][j]:'CI includes zero';
  const ht=a.i2==null?'':` · I² ${a.i2>99.9?'&gt;99.9':fmt(a.i2,1)}%`;
  return `<button data-edge="${j}" class="result" aria-pressed="${i===j}"><span class="pair">${label[j]}</span><strong class="${style(a)}">${signed(a.estimate)}</strong>
   <small class="ci">95% CI ${ci(a)}</small>
   <small class="inputs">${n} ${m==='network'?'network inputs':'direct effects'}</small><small class="reports">${k} reports${ht}</small><b class="${a.df<2?'neutral':style(a)}">${tag}</b></button>`;
 }).join(''));
 const note=s==='three'?`Three-condition sets come from ${z.reports} reports. Estimates are imprecise. `:'';
 $('selection').textContent=note+'Select a comparison to update the plots and reports.';
 exportsFor('results',pooled);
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
 out('history',`<details><summary>Checkpoint estimates and evidence counts</summary>${table(['Version','Reports used','Inputs used','<i>g</i> [95% CI]'],rows.map(a=>[`<button class="link" data-version="${a.version}">${a.version}</button>`,a.k,a.n,show(a)]),D.versions.indexOf(v))}</details>`);
 exportsFor('history',rows);
}
function network(){
 const {v,s,i,m,z,raw}=state,dm=directModel(m);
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
  image+=`<g data-edge="${j}"><title>${label[j]} · ${num} comparison sets</title>
    <path d="M${x.join(' ')}L${y.join(' ')}" stroke="${i===j?'#127b88':'#a5bfd4'}" stroke-width="${2+8*Math.sqrt(num/Math.max(...sets.map(r=>count(r,'key'))))}"/>
    <rect x="${xp-18}" y="${yp-11}" width="36" height="22" rx="10" fill="white" stroke="#acc5d9"/><text x="${xp}" y="${yp+4}" font-weight="650">${num}</text></g>`;
  return {comparison:D.edges[j],direct_model:dm,direct_reports:a.k,direct_sets:num,direct_effects:a.n,direct_g:a.estimate,direct_lower:a.lower,direct_upper:a.upper,network_g:b.estimate,network_lower:b.lower,network_upper:b.upper,network_p:b.p,network_df:b.df,network_inputs:z.network_effects};
 });
 image+=pos.map(([x,y],j)=>`<circle cx="${x}" cy="${y}" r="${bubble[j]}" fill="${colors[j]}"/><text x="${x}" y="${y+5}" style="fill:white;font-size:13px;font-weight:700">${['H+AI','H','AI'][j]}</text><text x="${x}" y="${j===0?14:234}">${titles[j]} · ${nr[j]}</text>`).join('');
 out('diagram',`<svg class="chart" viewBox="0 0 354 250" text-anchor="middle" font-size="13" role="img" aria-label="Direct comparisons and reports by condition">${image}</svg>`);
 const rank=[...z.nodes].sort((a,b)=>a.rank-b.rank).map(r=>({node:r.node,rank:r.rank,rank_score:r.rank_score,reports:nr[nodes.indexOf(r.node)],network_inputs:z.network_effects}));
 out('ranks','<h3>Network ranking</h3>'+table(['Condition','Rank','P-score',''],rank.map(r=>[titles[nodes.indexOf(r.node)],r.rank,fmt(r.rank_score),`<span class="bar" style="min-width:50px"><i style="width:${100*r.rank_score}%"></i></span>`]))+'<p class="note">P-scores summarise relative ranking. They do not estimate the probability of ranking first.</p>');
 $('network-context').textContent=`${z.reports} reports · ${z.network_effects} network inputs. Nodes show reports and edges show direct comparison sets.`;
 out('league',table(['Comparison','Direct effects','Direct g [95% CI]','Network g [95% CI]'],league.map((a,j)=>[`<button class="link" data-edge="${j}">${label[j]}</button>`,a.direct_effects,show(direct(v,s,j,m)),show(summary(v,s,j,'network'))]),i));
 $('network-note').textContent=`Direct estimates use ${models[dm]}. Human–AI vs AI is estimated through the shared human reference in the network. The direct column uses observed pairs. Neither contrast measures additive synergy.${s==='three'?' Interpret rankings cautiously with so few reports.':''}`;
 const base=`creativity_${v}_${s}`;
 exportsFor('rank',context(v,s,rank),base+'_pscores');
 exportsFor('league',context(v,s,league),base+'_'+dm+'_vs_network');
 exportsFor('inputs',context(v,s,raw.filter(x=>x.network).map(x=>({id:x.id,key:x.key,effect:x.effect,edge:x.edge,net_g:x.net_g,net_v:x.net_v,group:x.group,doi:ref.get(x.id).doi}))),base+'_network_inputs');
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
function effectsCSV(rows){
 return context(state.v,state.s,rows.map(x=>({...x,lower:x.g-1.96*Math.sqrt(x.v),upper:x.g+1.96*Math.sqrt(x.v),label:ref.get(x.id).label,doi:ref.get(x.id).doi})));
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
 out('axis',row('div','','Report',ticks,'g [95% CI]'));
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
 $('forest-context').textContent=label[i]+' · '+(m==='network'?'Rows are direct observations. The diamond shows the separate network estimate.':'Each row shows a direct effect and its 95% CI.');
 out('estimate',`<strong class="${style(a)}"><i>g</i> = ${signed(a.estimate)} ${ci(a)}</strong><small>${models[m]+' · 95% CI'} · ${individual.length} direct effects from ${count(individual)} reports</small>`);
 exportsFor('effects',effectsCSV(individual));
}
function funnel(){
 const {i,m,selected:a}=state;
 const mobile=innerWidth<630,W=mobile?346:630,H=mobile?253:390,L=mobile?53:69,T=16,R=W-20,B=H-46;
 const center=a.estimate,high=Math.max(...individual.map(r=>Math.sqrt(r.v)))*1.03;
 const low=Math.min(0,center-1.96*high,...individual.map(r=>r.g)),hi=Math.max(0,center+1.96*high,...individual.map(r=>r.g));
 const x=g=>L+6+(R-L-12)*(g-low)/(hi-low),y=t=>T+(B-T)*t/high;
 let svg=`<path d="M${x(center)} ${T}L${x(center-1.96*high)} ${B}L${x(center+1.96*high)} ${B}Z" fill="#f0f4f8" stroke="#a5b6c2"/>
 <path d="M${x(center)} ${T}V${B}" stroke="#29668f" stroke-dasharray="5 3"/><path d="M${L} ${T}V${B}H${R}" stroke="#758b9d" fill="none"/>`;
 for(let j=0;j<=4;j++){
  const g=low+(hi-low)*j/4,t=high*j/4;
  svg+=`<text x="${x(g)}" y="${B+17}" text-anchor="middle">${fmt(g,1)}</text><text x="${L-7}" y="${y(t)+4}" text-anchor="end">${fmt(t,2)}</text>`;
 }
 svg+=individual.map((r,j)=>`<circle data-detail="${j}" cx="${x(r.g)}" cy="${y(Math.sqrt(r.v))}" r="${mobile?3:4.2}" fill="#19598e" opacity=".46"><title>${esc(citation(r))} · SE ${fmt(Math.sqrt(r.v))}</title></circle>`).join('');
 $('funnel-context').textContent=`${label[i]} · ${individual.length} direct observations. Select a point for effect details.`;
 out('funnel',`<svg class="chart" role="img" aria-label="Direct effect sizes by standard error" viewBox="0 0 ${W} ${H}" font-size="${mobile?11:13}" style="max-width:610px">${svg}<text x="${(R+L)/2}" y="${H-6}" text-anchor="middle">Hedges’ g</text><text transform="translate(15 ${(T+B)/2}) rotate(-90)" text-anchor="middle">Standard error</text></svg>`);
 $('funnel-note').textContent=`Dashed reference line · ${m==='network'?'network reference':models[m]}, g = ${fmt(center)}. Shading shows ±1.96 SE. Asymmetry alone cannot establish publication bias.`;
}
function modTable(rows){
 return table(['Level','g [95% CI]','p','Reports / effects'],rows.map(a=>[esc(a.level).replaceAll('/','/<wbr>'),show({estimate:a.estimate,lower:a.ci_lb,upper:a.ci_ub}),pv(a.p_value),`${a.articles||'—'} / ${a.effect_sizes||'—'}`]));
}
function moderators(){
 const {v,s,i,m}=state,model=directModel(m),factor=$('factor').value;
 const get=part=>pack(v,s,i,model,part);
 const filter=x=>x.moderator===factor;
 const levels=get('levels').filter(filter),omni=get('omnibus'),coverage=get('coverage');
 const c=coverage.find(filter),q=omni.find(filter);
 const augment=r=>({version:v,subset:s,comparison:D.edges[i],model,...r});
 exportsFor('coverage',coverage.map(r=>augment({...r,...omni.find(x=>x.moderator===r.moderator)})));
 exportsFor('moderators',levels.map(r=>augment({...r,p_omnibus:q?.p_omnibus,df_denom:q?.df_denom})),`creativity_${v}_${s}_${model}_${i}_${factor}`);
 $('mod-intro').textContent=`${label[i]} · Direct ${models[model]}. Each level needs ≥10 effects from ≥3 reports.`;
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
 const found=new Set(visible.map(x=>x.report_id)),selected=r.filter(x=>found.has(x.id));
 const nCites=visible.filter(x=>x.doi).length;
 $('matches').textContent=`${visible.length} of ${idset.size} reports · ${nCites} verified citation${nCites===1?'':'s'} · ${selected.length} direct effect${selected.length===1?'':'s'}`;
 const grouped=new Map();
 selected.forEach(r=>{if(!grouped.has(r.id))grouped.set(r.id,[]);grouped.get(r.id).push(r)});
 out('refs',visible.map((a,j)=>{
  const n=grouped.get(a.report_id).length;
  return `<div class="ref">${entry(a)}<small><button class="link" data-ref="${j}">View ${n} effect${n>1?'s':''}</button>${esc(a.report_id)}${a.doi?' · '+esc(a.doi):''}</small></div>`;
 }).join('')||empty('No matches in this selection.'));
 $('refs').scrollTop=0;
 const name=`creativity_${v}_${s}_${all?'all_comparisons':edgeCodes[state.i]}`;
 exportsFor('refs',context(v,s,visible.map(x=>({...x,comparison:all?'All comparisons':state.selected.comparison,effect_count:grouped.get(x.report_id).length}))),name+'_reports');
 exportsFor('ref_effects',effectsCSV(selected),name+'_report_effects');
}
function reportDetail(a){
 const rows=($('scope').value==='all'?state.raw:state.rows).filter(x=>x.id===a.report_id);
 $('detail-title').textContent=a.label;
 out('detail-body',`<p>${entry(a)}</p>`+table(['Effect · indicator','Comparison','g'],rows.map((x,j)=>[`<button class="link" data-source-row="${j}">${esc(x.effect+(x.mod_outcome_family?' · '+x.mod_outcome_family:''))}</button>`,esc(x.edge),fmt(x.g)])));
 $('detail-body').querySelectorAll('[data-source-row]').forEach(b=>b.onclick=()=>details(rows[+b.dataset.sourceRow]));
 $('detail').showModal();
}
function sensitivity(){
 const {v,s,i,m}=state;
 const list=D.scenarios.map(k=>({...summary(k,s,i,m),scenario:versionNames[k],reports:lookup(k)[s].reports,direct_effects:lookup(k)[s].direct_effects,network_inputs:lookup(k)[s].network_effects}));
 $('sensitivity-context').textContent=`${label[i]} · ${models[m]} · ${s==='all'?'All effects':'Three conditions'}. Select a scenario to inspect its data. Each scenario starts from the 126-report exploration.`;
 out('scenarios',table(['Scenario','Reports','Direct / network','g [95% CI]'],list.map(a=>[`<button class="link" data-version="${a.version}">${esc(a.version==='126'?'Core analysis':a.scenario)}</button>`,a.reports,`${a.direct_effects} / ${a.network_inputs}`,show(a)]),D.scenarios.indexOf(v)));
 exportsFor('scenarios',list);
}
function highRisk(){
 const risk=D.risk.map(x=>[x.variant,x.reports,x.direct_effects,x.network_effects,edgeCodes.map(n=>['g','lb','ub'].map(k=>+x['NMA_'+n+'_'+k]))]);
 const draw=(id,arr)=>{
  const names={exclude_Erlyana_126:'Core 126',Erlyana_r03_optional:'Paired r = 0.3',Erlyana_r05_optional:'Paired r = 0.5',Erlyana_r07_optional:'Paired r = 0.7'};
  out(id,table(['Fit','HAI vs H','AI vs H','HAI vs AI'],arr.map(([name,n,d,k,values])=>[`${esc(names[name]||name.replaceAll('_',' '))}<small>${n} reports · ${d} direct · ${k} inputs</small>`,...values.map(([estimate,lower,upper])=>show({estimate,lower,upper}))])));
 };
 draw('high-risk',risk);
 exportsFor('risk',D.risk,'erlyana_high_risk_full_network');
}

function render(){
 const v=$('version').value,s=$('subset').value,m=$('model').value,i=+$('edge').value;
 const pooled=D.edges.map((_,j)=>summary(v,s,j,m));
 state={v,s,i,m,pooled,selected:pooled[i],z:lookup(v)[s],raw:records(v,s),rows:records(v,s,i)};
 overview();trend();network();forest();funnel();moderators();references();sensitivity();
}
out('model',keyed(models));out('edge',options(label));out('factor',keyed(factors));
out('version',`<optgroup label="Evidence checkpoints">${[...D.versions].reverse().map(v=>keyed({[v]:versionNames[v]})).join('')}</optgroup><optgroup label="Sensitivity · based on 126">${D.scenarios.slice(1).map(v=>keyed({[v]:versionNames[v]})).join('')}</optgroup>`);
const chosen=new URLSearchParams(location.search).get('snapshot');
$('version').value=D.versions.includes(chosen)?chosen:'126';
for(const name of ['edge','model','subset']){
 const val=new URLSearchParams(location.search).get(name);
 if([...$(name).options].some(o=>o.value===val))$(name).value=val;
}
for(const id of ['version','model','subset','edge'])$(id).onchange=render;
$('sort').onchange=()=>{forest();funnel()};
$('factor').onchange=moderators;
$('query').oninput=$('scope').onchange=references;
$('edit').onclick=()=>{
 const open=$('filters').classList.toggle('open');
 $('edit').textContent=open?'Done':'Filters';$('edit').setAttribute('aria-expanded',String(open));
 if(open&&$('filters').getBoundingClientRect().top>innerHeight/2)$('filters').scrollIntoView({block:'start'});
};
$('reset').onclick=()=>{
 for(const [id,value] of Object.entries({version:'126',model:'network',edge:'0',subset:'all',scope:'edge',sort:'g',factor:'mod_outcome_family',query:''}))$(id).value=value;
 render();
};
$('close').onclick=()=>$('detail').close();
document.addEventListener('click',event=>{
 const el=event.target.closest('[data-edge],[data-version],[data-ref],[data-csv],[data-detail],[data-count]');
 if(!el)return;
 const a=el.dataset;
 if('edge' in a){const keep=el.closest('#results');choose('edge',a.edge);if(keep)$('results').querySelector('[data-edge="'+a.edge+'"]').focus({preventScroll:true})}
 if('version' in a){
  choose('version',a.version);
  $('pooled').scrollIntoView();
 }
 if('count' in a&&a.count==='studies'){$('scope').value='all';$('query').value='';references()}
 if('csv' in a){const item=downloads[a.csv];csv(item.file,item.rows)}
 if('detail' in a)details(individual[+a.detail]);
 if('ref' in a)reportDetail(visible[+a.ref]);

});
let timer;
addEventListener('resize',()=>{clearTimeout(timer);timer=setTimeout(()=>{trend();forest();funnel()},100)});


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
