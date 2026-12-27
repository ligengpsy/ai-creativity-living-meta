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
const models={network:'Full network · CR2',three_level:'Multilevel · CR2',two_level:'Random effects · CR2',fixed:'Fixed effect · CR2',unweighted:'Unweighted mean · CR2'};
const factors={mod_outcome_family:'Creativity indicator',mod_task_family:'Creative task',mod_domain_breadth:'Domain breadth',mod_design:'Study design',mod_ai_model_family3:'AI model family',mod_collaboration_family4:'Collaboration type',mod_rater_type:'Rater type'};
const ROOT=D0;
const versionNames=Object.fromEntries(ROOT.history.map(h=>[h.id,h.id==='v36'?'Current · '+h.reports+' papers':h.snapshot]));
let D,ref;

const lookup=v=>D.cases[v];
const pack=(v,s,i,m,part)=>D.packages[part][lookup(v).fits[[s,i,m].join('|')][part]]||[];
const directModel=m=>m==='network'?'three_level':m;
const records=(v,s,i=-1)=>lookup(v).raw.map(k=>D.pool[k]).filter(r=>(i<0||r.edge===D.edges[i]));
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
let state,individual=[],funnelRows=[],visible=[];
function choose(id,value){
 $(id).value=String(value);
 if($(id).value!==String(value))throw Error('Invalid selection');
 render();
}
let evidenceScope='all';
const paperOptions='<option value="all">All comparisons</option>'+options(label);
out('scope',paperOptions);
function scopeChange(event){
 const el=event.currentTarget,k=el.value;
 evidenceScope=k==='all'?'all':'edge';
 if(k!=='all'&&state.i!==+k)choose('edge',k);
 else {evidenceOverview();references()}
 if(el.id==='ev-scope')$('ev-scope').focus({preventScroll:true});
}
const units=(n,s)=>n+' '+s+(n===1?'':'s');
function paperCount(n,base){
 return n===base?units(n,'paper'):n+' of '+units(base,'paper');
}
const modelLabels={"R001":{"":{"model":"Multiple"},"Human-AI vs Human":{"model":"Multiple"}},"R005":{"":{"model":"ChatGPT-4.2","detail":"ChatGPT-4.2 (authors’ label)","hai":"ChatGPT-4.2 (authors’ label)","note":"Participants used the oTree interface. The replication files do not identify the underlying model.","aliases":"oTree","locator":"Working paper, pp. 7, 27","unnamed":false},"Human-AI vs Human":{"model":"ChatGPT-4.2","detail":"ChatGPT-4.2 (authors’ label)","hai":"ChatGPT-4.2 (authors’ label)","note":"Participants used the oTree interface. The replication files do not identify the underlying model.","aliases":"oTree","locator":"Working paper, pp. 7, 27","unnamed":false}},"R007":{"":{"model":"Multiple"},"AI-only vs Human":{"model":"Multiple"}},"R008":{"":{"model":"Multiple","detail":"Stable Diffusion · RealVisXL V4.0 Lightning, AnythingXL and Cartoon Arcadia (Xeno Arcadia CX)","hai":"Stable Diffusion · RealVisXL V4.0 Lightning, AnythingXL and Cartoon Arcadia (Xeno Arcadia CX)","note":"The teacher used three checkpoints to make examples for pupils who then drew by hand.","aliases":"realvisxlV40_v40LightningBakedvae AnythingXL_xl cartoonArcadiaSDXLSD1_xenoArcadiaCX SDXL","locator":"pp. 6–7, Stage 3 and Fig. 3","unnamed":false},"Human-AI vs Human":{"model":"Multiple","detail":"Stable Diffusion · RealVisXL V4.0 Lightning, AnythingXL and Cartoon Arcadia (Xeno Arcadia CX)","hai":"Stable Diffusion · RealVisXL V4.0 Lightning, AnythingXL and Cartoon Arcadia (Xeno Arcadia CX)","note":"The teacher used three checkpoints to make examples for pupils who then drew by hand.","aliases":"realvisxlV40_v40LightningBakedvae AnythingXL_xl cartoonArcadiaSDXLSD1_xenoArcadiaCX SDXL","locator":"pp. 6–7, Stage 3 and Fig. 3","unnamed":false}},"R012":{"":{"model":"ChatGPT-3","detail":"ChatGPT-3 (authors’ label)","ai":"ChatGPT-3 (authors’ label)","note":"The authors call the story retelling system ChatGPT3. They give no model ID.","aliases":"ChatGPT3","locator":"pp. 3, 9","unnamed":false},"AI-only vs Human":{"model":"ChatGPT-3","detail":"ChatGPT-3 (authors’ label)","ai":"ChatGPT-3 (authors’ label)","note":"The authors call the story retelling system ChatGPT3. They give no model ID.","aliases":"ChatGPT3","locator":"pp. 3, 9","unnamed":false}},"R015":{"":{"model":"Multiple"},"AI-only vs Human":{"model":"Multiple"}},"R016":{"":{"model":"ChatGPT","detail":"ChatGPT · creative writing","hai":"ChatGPT · creative writing","note":"Students received high or low levels of writing support. The paper and questionnaires do not specify the version.","aliases":"","locator":"Data collection procedure, pp. 15–16 and Appendices A–C","unnamed":false},"Human-AI vs Human":{"model":"ChatGPT","detail":"ChatGPT · creative writing","hai":"ChatGPT · creative writing","note":"Students received high or low levels of writing support. The paper and questionnaires do not specify the version.","aliases":"","locator":"Data collection procedure, pp. 15–16 and Appendices A–C","unnamed":false}},"R017":{"":{"model":"Not specified","detail":"Text-to-image system · urban furniture design","hai":"Text-to-image system · urban furniture design","note":"The paper does not name the image generator. A figure credits ChatGPT with writing a concept statement.","aliases":"image generator Text-to-image","locator":"p. 129, Phase 1 and p. 133, Fig. 1","unnamed":true},"Human-AI vs Human":{"model":"Not specified","detail":"Text-to-image system · urban furniture design","hai":"Text-to-image system · urban furniture design","note":"The paper does not name the image generator. A figure credits ChatGPT with writing a concept statement.","aliases":"image generator Text-to-image","locator":"p. 129, Phase 1 and p. 133, Fig. 1","unnamed":true}},"R018":{"":{"model":"Multiple"},"AI-only vs Human":{"model":"Multiple"}},"R019":{"":{"model":"Multiple"},"Human-AI vs Human":{"model":"Multiple"}},"R020":{"":{"model":"Multiple"},"Human-AI vs Human":{"model":"Multiple"}},"R021":{"":{"model":"Multiple"},"Human-AI vs Human":{"model":"Multiple"}},"R022":{"":{"model":"ERNIE Bot","detail":"Baidu ERNIE Bot","hai":"Baidu ERNIE Bot","note":"Participants drew on a pool of AI-generated ideas. The authors do not specify the version.","aliases":"文心一言 Wenxin Yiyan","locator":"Experiment 1, pp. 3–5, 8","unnamed":false},"Human-AI vs Human":{"model":"ERNIE Bot","detail":"Baidu ERNIE Bot","hai":"Baidu ERNIE Bot","note":"Participants drew on a pool of AI-generated ideas. The authors do not specify the version.","aliases":"文心一言 Wenxin Yiyan","locator":"Experiment 1, pp. 3–5, 8","unnamed":false}},"R024":{"":{"model":"Multiple"},"Human-AI vs Human":{"model":"Multiple"},"Human-AI vs AI-only":{"model":"Multiple"}},"R026":{"":{"model":"GPT-4 Turbo"},"Human-AI vs Human":{"model":"GPT-4 Turbo"}},"R028":{"":{"model":"Multiple"},"AI-only vs Human":{"model":"Multiple"}},"R034":{"":{"model":"Multiple"},"AI-only vs Human":{"model":"Multiple"}},"R035":{"":{"model":"Multiple","detail":"OpenAI GPTs · IntelliStorm and EvoluTRIZ","hai":"OpenAI GPTs · IntelliStorm and EvoluTRIZ","note":"Participants used IntelliStorm for brainstorming and EvoluTRIZ for structured problem solving. The underlying GPT version is unspecified.","aliases":"custom GPT TRIZ","locator":"Table 1 and pp. 2–4","unnamed":false},"Human-AI vs Human":{"model":"Multiple","detail":"OpenAI GPTs · IntelliStorm and EvoluTRIZ","hai":"OpenAI GPTs · IntelliStorm and EvoluTRIZ","note":"Participants used IntelliStorm for brainstorming and EvoluTRIZ for structured problem solving. The underlying GPT version is unspecified.","aliases":"custom GPT TRIZ","locator":"Table 1 and pp. 2–4","unnamed":false}},"R037":{"":{"model":"ERNIE Bot","detail":"Baidu ERNIE Bot (Wenxin Yiyan)","hai":"Baidu ERNIE Bot (Wenxin Yiyan)","note":"Students could use Wenxin Yiyan while creating projects in Scratch. The version is unspecified.","aliases":"文心一言","locator":"p. 2","unnamed":false},"Human-AI vs Human":{"model":"ERNIE Bot","detail":"Baidu ERNIE Bot (Wenxin Yiyan)","hai":"Baidu ERNIE Bot (Wenxin Yiyan)","note":"Students could use Wenxin Yiyan while creating projects in Scratch. The version is unspecified.","aliases":"文心一言","locator":"p. 2","unnamed":false}},"R038":{"":{"model":"Multiple"},"AI-only vs Human":{"model":"Multiple"}},"R039":{"":{"model":"ChatGPT-3","detail":"ChatGPT-3 (authors’ label)","hai":"ChatGPT-3 (authors’ label)","note":"Students used Chat-GPT-3 to suggest uses for a paper clip at the second session.","aliases":"Chat-GPT-3","locator":"pp. 4, 6–7","unnamed":false},"Human-AI vs Human":{"model":"ChatGPT-3","detail":"ChatGPT-3 (authors’ label)","hai":"ChatGPT-3 (authors’ label)","note":"Students used Chat-GPT-3 to suggest uses for a paper clip at the second session.","aliases":"Chat-GPT-3","locator":"pp. 4, 6–7","unnamed":false}},"R040":{"":{"model":"DeepSeek-R1","note":"Participants used the web interface to develop business plans.","aliases":"DeepSeek R1 深度求索","locator":"Experiment 1, p. 6","unnamed":false},"Human-AI vs Human":{"model":"DeepSeek-R1","note":"Participants used the web interface to develop business plans.","aliases":"DeepSeek R1 深度求索","locator":"Experiment 1, p. 6","unnamed":false}},"R042":{"":{"model":"GPT-4o mini"},"Human-AI vs Human":{"model":"GPT-4o mini"}},"R043":{"":{"model":"Multiple"},"Human-AI vs Human":{"model":"Multiple"}},"R045":{"":{"model":"iFlytek SparkDesk","note":"Study 2a names SparkDesk for idea generation. Study 2b follows the same procedure for refinement without naming a separate model.","aliases":"Spark 讯飞星火","locator":"Studies 2a and 2b, pp. 5–6","unnamed":false},"Human-AI vs Human":{"model":"iFlytek SparkDesk","note":"Study 2a names SparkDesk for idea generation. Study 2b follows the same procedure for refinement without naming a separate model.","aliases":"Spark 讯飞星火","locator":"Studies 2a and 2b, pp. 5–6","unnamed":false}},"R047":{"":{"model":"Adobe Firefly","detail":"Adobe Firefly · Illustrator","hai":"Adobe Firefly · Illustrator","note":"Participants used Text to Vector Graphic in Illustrator to create vector artwork.","aliases":"Text to Vector Graphic","locator":"pp. 10–12, 19","unnamed":false},"Human-AI vs Human":{"model":"Adobe Firefly","detail":"Adobe Firefly · Illustrator","hai":"Adobe Firefly · Illustrator","note":"Participants used Text to Vector Graphic in Illustrator to create vector artwork.","aliases":"Text to Vector Graphic","locator":"pp. 10–12, 19","unnamed":false}},"R050":{"":{"model":"Multiple"},"AI-only vs Human":{"model":"Multiple"}},"R051":{"":{"model":"GPT-3","detail":"GPT-3 (authors’ description of ChatGPT)","hai":"GPT-3 (authors’ description of ChatGPT)","note":"The paper describes the writing assistant as ChatGPT using GPT-3. It gives no deployment ID.","aliases":"","locator":"p. 3 and Appendix A","unnamed":false},"Human-AI vs Human":{"model":"GPT-3","detail":"GPT-3 (authors’ description of ChatGPT)","hai":"GPT-3 (authors’ description of ChatGPT)","note":"The paper describes the writing assistant as ChatGPT using GPT-3. It gives no deployment ID.","aliases":"","locator":"p. 3 and Appendix A","unnamed":false}},"R053":{"":{"model":"GPT-3.5 Turbo"},"Human-AI vs Human":{"model":"GPT-3.5 Turbo"}},"R056":{"":{"model":"Doubao","detail":"Doubao · product design","hai":"Doubao · product design","note":"Participants used Doubao to generate reference images from text.","aliases":"豆包","locator":"pp. 4–5","unnamed":false},"Human-AI vs Human":{"model":"Doubao","detail":"Doubao · product design","hai":"Doubao · product design","note":"Participants used Doubao to generate reference images from text.","aliases":"豆包","locator":"pp. 4–5","unnamed":false}},"R058":{"":{"model":"Multiple"},"Human-AI vs Human":{"model":"Multiple"}},"R059":{"":{"model":"Kimi","detail":"Kimi.AI","hai":"Kimi.AI","note":"Participants used Kimi to develop ideas for drawing an alien.","aliases":"Kimi AI","locator":"pp. 2–4","unnamed":false},"Human-AI vs Human":{"model":"Kimi","detail":"Kimi.AI","hai":"Kimi.AI","note":"Participants used Kimi to develop ideas for drawing an alien.","aliases":"Kimi AI","locator":"pp. 2–4","unnamed":false}},"R063":{"":{"model":"GPT-3.5 Turbo"},"Human-AI vs Human":{"model":"GPT-3.5 Turbo"}},"R065":{"":{"model":"Multiple"},"Human-AI vs Human":{"model":"Multiple"}},"R068":{"":{"model":"Neural poetry generator","detail":"Van de Cruys’s English poetry generator","hai":"Van de Cruys’s English poetry generator","ai":"Van de Cruys’s English poetry generator","note":"The study used a recurrent encoder–decoder. The cited implementation calls its English system Sylvia. The deployed build is unspecified.","aliases":"Sylvia encoder decoder","locator":"pp. 3, 5 and ref. 33, Van de Cruys (2020)","unnamed":false},"Human-AI vs Human":{"model":"Neural poetry generator","detail":"Van de Cruys’s English poetry generator","hai":"Van de Cruys’s English poetry generator","note":"The study used a recurrent encoder–decoder. The cited implementation calls its English system Sylvia. The deployed build is unspecified.","aliases":"Sylvia encoder decoder","locator":"pp. 3, 5 and ref. 33, Van de Cruys (2020)","unnamed":false},"AI-only vs Human":{"model":"Neural poetry generator","detail":"Van de Cruys’s English poetry generator","ai":"Van de Cruys’s English poetry generator","note":"The study used a recurrent encoder–decoder. The cited implementation calls its English system Sylvia. The deployed build is unspecified.","aliases":"Sylvia encoder decoder","locator":"pp. 3, 5 and ref. 33, Van de Cruys (2020)","unnamed":false},"Human-AI vs AI-only":{"model":"Neural poetry generator","detail":"Van de Cruys’s English poetry generator","hai":"Van de Cruys’s English poetry generator","ai":"Van de Cruys’s English poetry generator","note":"The study used a recurrent encoder–decoder. The cited implementation calls its English system Sylvia. The deployed build is unspecified.","aliases":"Sylvia encoder decoder","locator":"pp. 3, 5 and ref. 33, Van de Cruys (2020)","unnamed":false}},"R069":{"":{"model":"ChatGPT","detail":"ChatGPT · future printer task","hai":"ChatGPT · future printer task","note":"Participants wrote about uses for a future printer. The study names GPT-4o and GPT-4 Turbo only as raters. The writing assistant’s version is unspecified.","aliases":"","locator":"pp. 4–5, Fig. 1 and sections 2.2–2.3","unnamed":false},"Human-AI vs Human":{"model":"ChatGPT","detail":"ChatGPT · future printer task","hai":"ChatGPT · future printer task","note":"Participants wrote about uses for a future printer. The study names GPT-4o and GPT-4 Turbo only as raters. The writing assistant’s version is unspecified.","aliases":"","locator":"pp. 4–5, Fig. 1 and sections 2.2–2.3","unnamed":false}},"R070":{"":{"model":"GPT-3.5 Turbo"},"Human-AI vs Human":{"model":"GPT-3.5 Turbo"}},"R072":{"":{"model":"GPT-3.5 Turbo"},"Human-AI vs Human":{"model":"GPT-3.5 Turbo"}},"R073":{"":{"model":"ChatGPT","detail":"ChatGPT · classroom writing","hai":"ChatGPT · classroom writing","note":"Teachers supervised the writing sessions. Neither the method nor the classroom photograph identifies a version.","aliases":"","locator":"pp. 8–12 and Fig. 1","unnamed":false},"Human-AI vs Human":{"model":"ChatGPT","detail":"ChatGPT · classroom writing","hai":"ChatGPT · classroom writing","note":"Teachers supervised the writing sessions. Neither the method nor the classroom photograph identifies a version.","aliases":"","locator":"pp. 8–12 and Fig. 1","unnamed":false}},"R074":{"":{"model":"GPT-2","detail":"GPT-2 · BunCho","hai":"GPT-2 · BunCho","note":"BunCho used a GPT-2 model trained on Japanese text and fiction to support writing.","aliases":"Buncho","locator":"p. 4","unnamed":false},"Human-AI vs Human":{"model":"GPT-2","detail":"GPT-2 · BunCho","hai":"GPT-2 · BunCho","note":"BunCho used a GPT-2 model trained on Japanese text and fiction to support writing.","aliases":"Buncho","locator":"p. 4","unnamed":false}},"R075":{"":{"model":"Not specified","detail":"AI assistant · problem solving","hai":"AI assistant · problem solving","note":"Participants practised with GPT-4 for 45 minutes. The paper does not identify the system used for the 90-minute creative task.","aliases":"problem-solving Problem solving","locator":"pp. 4–6, Fig. 1 and Table 2","unnamed":true},"Human-AI vs Human":{"model":"Not specified","detail":"AI assistant · problem solving","hai":"AI assistant · problem solving","note":"Participants practised with GPT-4 for 45 minutes. The paper does not identify the system used for the 90-minute creative task.","aliases":"problem-solving Problem solving","locator":"pp. 4–6, Fig. 1 and Table 2","unnamed":true}},"R077":{"":{"model":"ChatGPT-3","detail":"ChatGPT-3 (authors’ label)","hai":"ChatGPT-3 (authors’ label)","note":"Participants used the system for training and for generating alternative uses. The paper gives no model ID.","aliases":"ChatGPT3","locator":"pp. 4–6","unnamed":false},"Human-AI vs Human":{"model":"ChatGPT-3","detail":"ChatGPT-3 (authors’ label)","hai":"ChatGPT-3 (authors’ label)","note":"Participants used the system for training and for generating alternative uses. The paper gives no model ID.","aliases":"ChatGPT3","locator":"pp. 4–6","unnamed":false}},"R080":{"":{"model":"GPT-3","detail":"GPT-3 · fine-tuned","hai":"GPT-3 · fine-tuned","note":"The authors fine-tuned GPT-3 on descriptions of start-ups for idea generation.","aliases":"","locator":"pp. 5, 12","unnamed":false},"Human-AI vs Human":{"model":"GPT-3","detail":"GPT-3 · fine-tuned","hai":"GPT-3 · fine-tuned","note":"The authors fine-tuned GPT-3 on descriptions of start-ups for idea generation.","aliases":"","locator":"pp. 5, 12","unnamed":false}},"R081":{"":{"model":"Multiple"},"AI-only vs Human":{"model":"Multiple"}},"R082":{"":{"model":"ChatGPT","detail":"ChatGPT · company interface","hai":"ChatGPT · company interface","note":"Employees accessed ChatGPT through a company interface using the OpenAI API. The study does not give a model ID.","aliases":"OpenAI API","locator":"Published article, p. 5, Empirical setting and procedure","unnamed":false},"Human-AI vs Human":{"model":"ChatGPT","detail":"ChatGPT · company interface","hai":"ChatGPT · company interface","note":"Employees accessed ChatGPT through a company interface using the OpenAI API. The study does not give a model ID.","aliases":"OpenAI API","locator":"Published article, p. 5, Empirical setting and procedure","unnamed":false}},"R085":{"":{"model":"Not specified","detail":"AI-generated images and story prompts","hai":"AI-generated images and story prompts","note":"Children used reference material in phase 2. The study does not link the tools tested in phase 1 to individual materials in phase 2.","aliases":"drawing Drawing and stories","locator":"pp. 59–62, phases 1–2 and Table 3","unnamed":true},"Human-AI vs Human":{"model":"Not specified","detail":"AI-generated images and story prompts","hai":"AI-generated images and story prompts","note":"Children used reference material in phase 2. The study does not link the tools tested in phase 1 to individual materials in phase 2.","aliases":"drawing Drawing and stories","locator":"pp. 59–62, phases 1–2 and Table 3","unnamed":true}},"R086":{"":{"model":"Multiple"},"Human-AI vs Human":{"model":"Multiple"}},"R087":{"":{"model":"GPT Image 2","detail":"GPT Image 2 · gpt-image-2-2026-04-21","hai":"GPT Image 2 · gpt-image-2-2026-04-21","note":"The researchers generated reference images for participants through the Responses API.","aliases":"GPT-Image-2","locator":"p. 5 and Appendix C, pp. 22–24","unnamed":false},"Human-AI vs Human":{"model":"GPT Image 2","detail":"GPT Image 2 · gpt-image-2-2026-04-21","hai":"GPT Image 2 · gpt-image-2-2026-04-21","note":"The researchers generated reference images for participants through the Responses API.","aliases":"GPT-Image-2","locator":"p. 5 and Appendix C, pp. 22–24","unnamed":false}},"R089":{"":{"model":"MYTH AI v4.6","hai":"MYTH AI v4.6 · Image-to-Design","ai":"MYTH AI v4.6 · Text-to-Design","note":"Designers used Image-to-Design. The AI-only condition used Text-to-Design in the same version.","aliases":"","locator":"pp. 5–6","unnamed":false},"Human-AI vs Human":{"model":"MYTH AI v4.6","detail":"MYTH AI v4.6 · Image-to-Design","hai":"MYTH AI v4.6 · Image-to-Design","note":"Designers used the Create Similar workflow.","aliases":"","locator":"pp. 5–6","unnamed":false},"AI-only vs Human":{"model":"MYTH AI v4.6","detail":"MYTH AI v4.6 · Text-to-Design","ai":"MYTH AI v4.6 · Text-to-Design","note":"The tool generated designs from text prompts.","aliases":"","locator":"pp. 5–6","unnamed":false},"Human-AI vs AI-only":{"model":"MYTH AI v4.6","hai":"MYTH AI v4.6 · Image-to-Design","ai":"MYTH AI v4.6 · Text-to-Design","note":"Designers used Image-to-Design. The AI-only condition used Text-to-Design in the same version.","aliases":"","locator":"pp. 5–6","unnamed":false}},"R090":{"":{"model":"Multiple"},"Human-AI vs Human":{"model":"Multiple"},"AI-only vs Human":{"model":"ChatGPT 5.2"},"Human-AI vs AI-only":{"model":"Multiple"}},"R091":{"":{"model":"GPT-4 Turbo"},"AI-only vs Human":{"model":"GPT-4 Turbo"}},"R094":{"":{"model":"Multiple"},"Human-AI vs Human":{"model":"Multiple"}},"R095":{"":{"model":"Not specified","detail":"Generative writing tools","hai":"Generative writing tools","note":"The authors give ChatGPT as an example. They do not identify which tool students actually used.","aliases":"writing assistant Writing support","locator":"pp. 6–7, 15","unnamed":true},"Human-AI vs Human":{"model":"Not specified","detail":"Generative writing tools","hai":"Generative writing tools","note":"The authors give ChatGPT as an example. They do not identify which tool students actually used.","aliases":"writing assistant Writing support","locator":"pp. 6–7, 15","unnamed":true}},"R096":{"":{"model":"Multiple"},"Human-AI vs Human":{"model":"Multiple"}},"R097":{"":{"model":"Multiple"},"Human-AI vs Human":{"model":"Multiple"}},"R099":{"":{"model":"ChatGPT","detail":"ChatGPT · product design","hai":"ChatGPT · product design","note":"Design teams T5–T9 could use ChatGPT for 20 minutes. The translated conversations do not identify the version.","aliases":"","locator":"pp. 5–6 and Figs. 8–9","unnamed":false},"Human-AI vs Human":{"model":"ChatGPT","detail":"ChatGPT · product design","hai":"ChatGPT · product design","note":"Design teams T5–T9 could use ChatGPT for 20 minutes. The translated conversations do not identify the version.","aliases":"","locator":"pp. 5–6 and Figs. 8–9","unnamed":false}},"R101":{"":{"model":"GPT-4.1 mini"},"Human-AI vs Human":{"model":"GPT-4.1 mini"}},"R102":{"":{"model":"DeepSeek","detail":"DeepSeek · writing","hai":"DeepSeek · writing","note":"Participants wrote about a future car. The paper identifies the product but gives no version.","aliases":"深度求索","locator":"section 3.3, Fig. 1 and pp. 5, 7","unnamed":false},"Human-AI vs Human":{"model":"DeepSeek","detail":"DeepSeek · writing","hai":"DeepSeek · writing","note":"Participants wrote about a future car. The paper identifies the product but gives no version.","aliases":"深度求索","locator":"section 3.3, Fig. 1 and pp. 5, 7","unnamed":false}},"R106":{"":{"model":"Galileo AI","note":"Designers used Galileo AI to generate a patient overview interface.","aliases":"","locator":"pp. 929–931 and Fig. 1","unnamed":false},"Human-AI vs Human":{"model":"Galileo AI","note":"Designers used Galileo AI to generate a patient overview interface.","aliases":"","locator":"pp. 929–931 and Fig. 1","unnamed":false}},"R107":{"":{"model":"Multiple"},"Human-AI vs Human":{"model":"Multiple"}},"R108":{"":{"model":"majicMIX realistic","detail":"majicMIX realistic · ControlNet-Scribble","hai":"majicMIX realistic · ControlNet-Scribble","note":"The model generated trophy designs from sketches. ControlNet-Scribble guided the image generation.","aliases":"ControlNet Scribble","locator":"pp. 5, 7–8 and Fig. 1","unnamed":false},"Human-AI vs Human":{"model":"majicMIX realistic","detail":"majicMIX realistic · ControlNet-Scribble","hai":"majicMIX realistic · ControlNet-Scribble","note":"The model generated trophy designs from sketches. ControlNet-Scribble guided the image generation.","aliases":"ControlNet Scribble","locator":"pp. 5, 7–8 and Fig. 1","unnamed":false}},"R110":{"":{"model":"Multiple"},"Human-AI vs Human":{"model":"ChatGPT"},"AI-only vs Human":{"model":"Multiple"},"Human-AI vs AI-only":{"model":"Multiple"}},"R112":{"":{"model":"Multiple"},"Human-AI vs Human":{"model":"Multiple"}},"R115":{"":{"model":"GPT-2","detail":"GPT-2 · Chinese language model","hai":"GPT-2 · Chinese language model","note":"The model suggested continuations and alternative passages in a design fiction workshop.","aliases":"","locator":"pp. 3–4, Fig. 1 and Table 3","unnamed":false},"Human-AI vs Human":{"model":"GPT-2","detail":"GPT-2 · Chinese language model","hai":"GPT-2 · Chinese language model","note":"The model suggested continuations and alternative passages in a design fiction workshop.","aliases":"","locator":"pp. 3–4, Fig. 1 and Table 3","unnamed":false}},"R117":{"":{"model":"GPT-5","note":"The AI-only condition used GPT-5 to produce the texts for prompts P1–P3.","aliases":"","locator":"pp. 7–9, 17 and Tables 1, 4","unnamed":false},"AI-only vs Human":{"model":"GPT-5","note":"The AI-only condition used GPT-5 to produce the texts for prompts P1–P3.","aliases":"","locator":"pp. 7–9, 17 and Tables 1, 4","unnamed":false}},"R119":{"":{"model":"Multiple"},"Human-AI vs Human":{"model":"Multiple"}},"R120":{"":{"model":"Baidu Wenxiaoyan","note":"Group B used Wenxiaoyan to generate code for interactive posters.","aliases":"文小言","locator":"pp. 4–5, group B","unnamed":false},"Human-AI vs Human":{"model":"Baidu Wenxiaoyan","note":"Group B used Wenxiaoyan to generate code for interactive posters.","aliases":"文小言","locator":"pp. 4–5, group B","unnamed":false}},"R121":{"":{"model":"Stable Diffusion 2.1","detail":"Stable Diffusion 2.1","hai":"Stable Diffusion 2.1","note":"Participants used a custom web interface for image generation.","aliases":"Stable Diffusion v2.1","locator":"Fig. 3, pp. 7, 10 and ref. 72","unnamed":false},"Human-AI vs Human":{"model":"Stable Diffusion 2.1","detail":"Stable Diffusion 2.1","hai":"Stable Diffusion 2.1","note":"Participants used a custom web interface for image generation.","aliases":"Stable Diffusion v2.1","locator":"Fig. 3, pp. 7, 10 and ref. 72","unnamed":false}},"R123":{"":{"model":"Multiple","detail":"Three writing toolkits · proofreading, paraphrasing and story development","hai":"Three writing toolkits · proofreading, paraphrasing and story development","note":"The study assigned distinct tools to three groups in a learning platform. Appendix C specifies functions but gives no product names.","aliases":"LMS writing assistants","locator":"pp. 8059–8062 and Appendix C, pp. 8083–8084","unnamed":false},"Human-AI vs Human":{"model":"Multiple","detail":"Three writing toolkits · proofreading, paraphrasing and story development","hai":"Three writing toolkits · proofreading, paraphrasing and story development","note":"The study assigned distinct tools to three groups in a learning platform. Appendix C specifies functions but gives no product names.","aliases":"LMS writing assistants","locator":"pp. 8059–8062 and Appendix C, pp. 8083–8084","unnamed":false}},"R128":{"":{"model":"Microsoft Copilot","detail":"Microsoft Copilot · Auto","hai":"Microsoft Copilot · Auto","note":"Students used the university’s Copilot in Auto mode for a ten-minute brainstorming task. The underlying model is unspecified.","aliases":"Copilot Auto","locator":"sections 4.2, 4.4","unnamed":false},"Human-AI vs Human":{"model":"Microsoft Copilot","detail":"Microsoft Copilot · Auto","hai":"Microsoft Copilot · Auto","note":"Students used the university’s Copilot in Auto mode for a ten-minute brainstorming task. The underlying model is unspecified.","aliases":"Copilot Auto","locator":"sections 4.2, 4.4","unnamed":false}}};
const paperModel=(id,edge='')=>{
 const a=state.meta.get(id);
 if(!a)return {};
 const record=edge&&a.byEdge?a.byEdge[edge]:a;
 if(!record)return {};
 return {...record,...modelLabels[id]?.[edge]};
};
const paperFields=(id,edge='')=>{
 const a=paperModel(id,edge);
 return {model_category:a.model||'',generators:a.detail||a.model||'',search:[a.model,a.detail,a.aliases].filter(Boolean).join(' '),human_ai_tools:a.hai||'',ai_only_generators:a.ai||''};
};
function evidenceOverview(){
 const {v,s,i}=state,rows=evidenceScope==='edge'?state.rows:state.raw;
 const ids=[...new Set(rows.map(r=>r.id))],edge=evidenceScope==='all'?'':D.edges[i];
 const papers=ids.map(id=>({report_id:id,year:ref.get(id).year,...paperModel(id,edge)}));
 const total=papers.length, pct=n=>(100*n/total).toFixed(1)+'%';
 const section=$('evidence');
 const byYear=new Map(),byModel=new Map();
 for(const row of papers){
  if(!Number.isInteger(row.year))throw Error('Publication year missing');
  (byYear.get(row.year)||byYear.set(row.year,[]).get(row.year)).push(row);
  if(row.model)(byModel.get(row.model)||byModel.set(row.model,[]).get(row.model)).push(row);
 }
 const end=Math.max(...byYear.keys()),start=Math.min(...byYear.keys()),bins=end-start+1;
 const years=Array.from({length:bins},(_,j)=>start+j);
 const modelNames=[...byModel.keys()].sort((a,b)=>
   byModel.get(b).length-byModel.get(a).length||a.localeCompare(b,'en',{numeric:true}));
 if(byModel.size && [...byModel.values()].flat().length!==total)throw Error('Incomplete report model labels');
 const max=Math.max(...[...byYear.values()].map(x=>x.length)),step=[1,2,5,10,20,25,50,100,200].find(x=>x>=max/5)||Math.ceil(max/5),cap=step*Math.ceil((max+step*.36)/step), Y=n=>100*n/cap;
 const latest=papers.filter(x=>x.year>=end-1).length;
 const title=`<div class="ev-head"><h2 id="evidence-heading">Evidence overview</h2><p>${paperCount(total,D.refs.length)}</p><select id="ev-scope" aria-label="Overview comparisons">${paperOptions}</select></div>`;
 const tracks=Array.from({length:Math.round(cap/step)+1},(_,j)=>`<div class="ev-dot-grid" style="bottom:${Y(j*step)}%"><span>${j*step}</span></div>`).join('');
 const cols=years.map(y=>{
  const list=byYear.get(y)||[],n=list.length;
  const summary=esc(y+' · '+n+(n===1?' paper':' papers')+' · '+pct(n));
  return `<div class="ev-year-col"><button class="ev-bar-button" data-year="${y}" title="${summary}" aria-label="${summary}" ${n?'':'disabled'}><div class="ev-bar" style="height:${Y(n)}%;--bar:${y>=end-1?'#216790':'#8db4c9'}"><strong>${n}</strong></div><span class="ev-bar-year">${y}</span></button></div>`;
 }).join('');
 const chart=`<div class="ev-atlas ev-annual"><div class="ev-annual-head"><div><h3>Papers by publication year</h3></div><div class="ev-story"><div><strong data-latest="${latest}">${latest}</strong><span> / ${total}</span></div><p><b>${pct(latest)}</b> appeared in <b>${Math.max(end-1,start)}${bins>1?'–'+end:''}</b></p></div></div><div class="ev-chart"><div class="ev-chart-area"><div class="ev-chart-tracks">${tracks}</div><div class="ev-year-columns" style="--year-count:${bins}">${cols}</div></div></div></div>`;
 // The same paper remains one wedge when it uses several systems.
 const ink={
  'Multiple':'#9cacbf','GPT-4':'#1764a6','GPT-3.5':'#518fcc','GPT-4o':'#097973',
  'ChatGPT':'#7154a1','GPT-3.5 Turbo':'#59a69a','ChatGPT-3':'#7c8d9e',
  'GPT-4.1':'#5073a1','ERNIE Bot':'#ac4b67','GPT-2':'#677993','GPT-3':'#316789','GPT-4 Turbo':'#e29e47',
  'Adobe Firefly':'#a35876','Baidu Wenxiaoyan':'#b49053','ChatGPT-4.2':'#acbac7',
  'DeepSeek':'#296698','DeepSeek-R1':'#619fc0','Doubao':'#448a76','Galileo AI':'#87ad9d',
  'GPT Image 2':'#9a6842','GPT-4.1 mini':'#7b9abb','GPT-4o mini':'#7ec2bc','GPT-5':'#195173',
  'iFlytek SparkDesk':'#c1906a','Kimi':'#475992','majicMIX realistic':'#9685ba',
  'Microsoft Copilot':'#217e98','MYTH AI v4.6':'#c27481','Neural poetry generator':'#697e93',
  'Stable Diffusion 2.1':'#528cbb','ChatGPT 5.2':'#acbac7',
  'Not specified':'#d3dde6'
 };
 const limit=6, point=p=>[50+42*Math.sin(p*2*Math.PI),50-42*Math.cos(p*2*Math.PI)].join(' ');
 let running=0,page=0,active=-1,hover=-1;
 // A paper always contributes to the ring. Only identifiable product/model
 // names appear in the paged list. Preserve the paper's wording in tooltips.
 const authorTerms=new Set(['ChatGPT-4.2','ChatGPT-3','ChatGPT 5.2']);
 const showName=name=>!byModel.get(name)[0].unnamed&&name!=='Multiple'&&name!=='ChatGPT'&&
   !authorTerms.has(name)&&name!=='Neural poetry generator';
 // Keep descending paper counts within each part of the ring.
 const ringOrder=[...modelNames.filter(showName),...modelNames.filter(n=>!showName(n))];
 const slices=ringOrder.map((name,j)=>{
  const data=byModel.get(name),n=data.length,color=ink[name],r=n/total;
  const start=running/total,end=(running+=n)/total,space=Math.min(.00125,r*.06);
  if(!color)throw Error('No colour for '+name);
  const path=r===1?'M50 8 A42 42 0 1 1 50 92 A42 42 0 1 1 50 8':`M${point(start+space)} A42 42 0 ${r-2*space>.5?1:0} 1 ${point(end-space)}`;
  const author=authorTerms.has(name);
  const caption=name==='ChatGPT'?'ChatGPT (version unspecified)':name;
  const text=esc([caption,units(n,'paper'),pct(n)].join(' · ')+(author?' · authors’ label':''));
  return {name,caption,j,data,n,color,path,text,end,listed:showName(name)};
 });
 const named=slices.filter(x=>x.listed),pages=Math.ceil(named.length/limit);
 const wedges=slices.map(x=>`<path role="button" tabindex="${x.j?-1:0}" data-wedge="${x.j}" d="${x.path}" stroke="${x.color}" aria-label="${x.text}" aria-controls="ev-cohort" aria-expanded="false"/>`).join('');
 const arrow=next=>`<button type="button" data-model-${next?'next':'prev'} aria-label="${next?'Next':'Previous'} models" aria-controls="model-legend"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="${next?'M6 3l5 5-5 5':'M10 3L5 8l5 5'}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`;
 const pager=pages>1?`<div role="group" class="model-pager" aria-label="Browse named models and tools">${arrow(false)}<span aria-live="polite" aria-atomic="true"></span>${arrow(true)}</div>`:'';
 const ring=!slices.length?'':`<div class="ev-breakdown ev-model-only"><div class="ev-group" data-dimension="model"><h3>AI models and tools</h3><div class="ev-donut"><svg viewBox="0 0 100 100" role="group" aria-label="AI models by paper. Use arrow keys to explore and Enter to view papers."><g fill="none" stroke-width="10.5">${wedges}</g></svg><div class="ev-donut-label" aria-hidden="true"></div></div><ul id="model-legend" aria-label="Named models and tools, by paper count"></ul>${pager}</div></div>`;
 section.innerHTML=title+`<div class="ev-overview-pair ${ring?'':'years-only'}">${chart}${ring}<div id="ev-cohort" hidden class="ev-cohort" role="region" aria-label="Papers in group"></div></div>`;
 $('ev-scope').value=evidenceScope==='all'?'all':String(i);
 $('ev-scope').onchange=scopeChange;
 const panel=$('ev-cohort'),list=$('model-legend'),yearButtons=[...section.querySelectorAll('[data-year]:enabled')];
 const paths=[...section.querySelectorAll('[data-wedge]')],dial=section.querySelector('.ev-donut svg'),readout=section.querySelector('.ev-donut-label');
 const prev=section.querySelector('[data-model-prev]'),next=section.querySelector('[data-model-next]');
 let chosenYear='',returnTarget=null;
 function paint(j=-1){
  hover=j;
  if(!slices.length)return;
  const selected=j>=0?j:active;
  const current=slices[selected];
  readout.classList.toggle('is-total',!current);
  readout.innerHTML=current?
    `<b>${pct(current.n)}</b><span>${current.name==='ChatGPT'?'ChatGPT <em>(version unspecified)</em>':esc(current.caption)}</span><small>${units(current.n,'paper')}</small>`:
    `<b>${total}</b><span>${total===1?'paper':'papers'}</span>`;
  paths.forEach((p,k)=>{
   p.setAttribute('aria-expanded',String(active===k));
   p.setAttribute('stroke-width',selected===k?13:10.5);
   p.style.opacity=selected<0||selected===k?'1':'.4';
  });
  for(const el of list.children){
   el.classList.toggle('lit',+el.dataset.group===j);
   el.setAttribute('aria-expanded',String(+el.dataset.group===active));
  }
 }
 function dismiss(){
  active=-1;chosenYear='';panel.hidden=true;panel.replaceChildren();
  yearButtons.forEach(el=>el.setAttribute('aria-expanded','false'));paint();
 }
 function openPapers(el,j,year=''){
  const wasOpen=year?chosenYear===year:j===active;
  dismiss();if(wasOpen)return;
  chosenYear=year;active=j;returnTarget=el;
  const name=year||slices[j].caption,group=year?byYear.get(+year):slices[j].data;
  el.setAttribute('aria-expanded','true');paint();
  const sorted=[...group].sort((a,b)=>ref.get(a.report_id).label.localeCompare(ref.get(b.report_id).label));
  const records=sorted.map(a=>`<button class="link" data-ev-id="${a.report_id}">${esc(ref.get(a.report_id).label)} <small>${esc(a.detail||a.model||a.report_id)}</small>${group.length===1&&a.locator?`<small class="ev-role">${esc(a.note)} <span>${esc(a.locator)}</span></small>`:''}</button>`).join('');
  panel.innerHTML=`<div><strong>${esc(name)} · ${units(group.length,'paper')}</strong><button class="link">Close</button></div><div class="ev-papers">${records}</div>`;
  panel.hidden=false;
  const close=panel.querySelector('button');
  close.onclick=e=>{dismiss();returnTarget.focus();if(e.detail)paint()};
  panel.onkeydown=e=>{if(e.key==='Escape')close.click()};
  for(const b of panel.querySelectorAll('[data-ev-id]'))b.onclick=()=>reportDetail(ref.get(b.dataset.evId),evidenceScope==='all'?'all':'edge');
  close.focus({preventScroll:true});panel.scrollIntoView({block:'nearest'});
 }
 for(const t of yearButtons){
  t.setAttribute('aria-expanded','false');t.setAttribute('aria-controls','ev-cohort');
  t.onclick=()=>openPapers(t,-1,t.dataset.year);
 }
 if(!slices.length)return;
 function showPage(k){
  if(k<0||k>=Math.max(1,pages))return;
  dismiss();page=k;
  const start=k*limit,rows=named.slice(start,start+limit);
  list.innerHTML=rows.map(x=>`<li tabindex="0" role="button" data-group="${x.j}" data-total="${x.n}" aria-label="${x.text}" aria-controls="ev-cohort" aria-expanded="false"><i class="ev-dot" style="background:${x.color}" aria-hidden="true"></i><span>${esc(x.name)}</span><strong>${x.n}</strong><span class="ev-percent">${pct(x.n)}</span></li>`).join('');
  if(prev){
   prev.disabled=k===0;next.disabled=k===pages-1;
   section.querySelector('.model-pager span').textContent=`${start+1}–${start+rows.length} of ${named.length}`;
  }
  for(const item of list.children){
   const j=+item.dataset.group;
   item.onmouseenter=item.onfocus=()=>paint(j);
   item.onmouseleave=item.onblur=()=>paint();
   item.onclick=()=>openPapers(item,j);
   item.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();item.click()}};
  }
  paint();
 }
 if(prev){
  prev.onclick=()=>{showPage(page-1);if(prev.disabled)next.focus({preventScroll:true})};
  next.onclick=()=>{showPage(page+1);if(next.disabled)prev.focus({preventScroll:true})};
 }
 showPage(0);
 // Extend the hit area radially without changing the represented angle.
 function indexAt(e){
  const node=e.target.closest('[data-wedge]');
  if(node)return +node.dataset.wedge;
  const box=dial.getBoundingClientRect(),x=(e.clientX-box.left)/box.width-.5,y=(e.clientY-box.top)/box.height-.5;
  const radius=Math.hypot(x,y);
  if(radius<.32||radius>.51)return -1;
  const turn=(Math.atan2(x,-y)/(2*Math.PI)+1)%1;
  return slices.findIndex(x=>turn<x.end);
 }
 dial.onpointermove=e=>{if(e.pointerType!=='touch'){const j=indexAt(e);if(j!==hover)paint(j)}};
 dial.onpointerleave=()=>paint();
 function pick(j){
  if(j<0)return;
  const k=named.findIndex(x=>x.j===j);
  if(k>=0&&Math.floor(k/limit)!==page)showPage(Math.floor(k/limit));
  openPapers(paths[j],j);
 }
 dial.onclick=e=>pick(indexAt(e));
 paths.forEach((path,j)=>{
  path.onfocus=()=>{
   paths.forEach((q,k)=>q.setAttribute('tabindex',k===j?'0':'-1'));
   paint(j);
  };
  path.onblur=()=>paint();
  path.onkeydown=e=>{
   const delta=({ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1})[e.key];
   if(delta){e.preventDefault();paths[(j+delta+paths.length)%paths.length].focus({preventScroll:true})}
   else if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();pick(j)}
  };
 });

}

function overview(){
 const {v,s,i,m,z,pooled}=state;
 out('totals',[[z.reports,'papers','studies'],[z.direct_effects,'direct effects','forest'],[z.network_effects,'network inputs','network']].map(([x,t,a])=>`<a href="#${a==='forest'?'studies':a}" data-count="${a}"><strong>${x}</strong>${t}</a>`).join(''));
 $('context').textContent=`${m==='network'?'Network':models[m].split(' ·')[0]} · ${label[i]}`;
 out('results',pooled.map((a,j)=>{
  const {n,k}=direct(v,s,j,m);
  const tag=a.df<2?'Sparse · df < 2':a.lower>0?['Human–AI higher','AI higher','Human–AI higher'][j]:a.upper<0?['Human higher','Human higher','AI higher'][j]:'CI includes zero';
  const ht=a.i2==null||m==='network'?'':` · I² ${a.i2>99.9?'&gt;99.9':fmt(a.i2,1)}%`;
  return `<button data-edge="${j}" class="result" aria-pressed="${i===j}"><span class="pair">${label[j]}</span><strong class="${style(a)}">${signed(a.estimate)}</strong>
   <small class="ci">95% CI ${ci(a)}</small>
   <small class="inputs">${n} direct effects</small><small class="reports">${k} papers${ht}</small><b class="${a.df<2?'neutral':style(a)}">${tag}</b></button>`;
 }).join(''));
 $('selection').textContent=(m==='network'?'':'Positive values favour the first condition.');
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
 const fields=[['Paper ID',r.report_id],['Paper’s generators · selected comparison',paperFields(x.id,x.edge).generators],['Outcome',D.annotations[x.effect]?.outcome],['Location',D.annotations[x.effect]?.locator],['Indicator',x.mod_outcome_family||'Uncoded'],['Task',x.mod_task_family||'Uncoded'],['Design',x.mod_design||'Uncoded'],['Rater',x.mod_rater_type||'Uncoded'],['Domain',x.mod_domain_breadth||'Uncoded'],['Model family · moderator',(x.mod_ai_model_family3||'').replace('Sparse non-LLM/multiple-model category','Non-LLM or multiple models')],['Collaboration',x.mod_collaboration_family4||(x.edge==='AI-only vs Human'?'Not applicable':'Unspecified')],['Comparison',x.edge],['Generating units',D.annotations[x.effect]?.units],['Effect source',D.annotations[x.effect]?.basis],['Set',x.key],['Effect ID',x.effect],
 ['Direct g',`${fmt(x.g)} · sampling variance ${fmt(x.v,7)}`],
 ['Network g',`${fmt(x.net_g)} · sampling variance ${fmt(x.net_v,7)}`],
 ['Three-arm scale',x.common_sd==null?'':`Pooled SD ${fmt(x.common_sd,5)} · Hedges correction ${fmt(x.common_J,6)}`],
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
 out('axis',row('div','','Paper',ticks,'<span class="es-unit">Hedges’ <i>g</i></span> <span class="es-confidence">[95% CI]</span>'));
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
 const funnelCenter=direct(v,s,i,m)?.estimate;
 const mobile=innerWidth<630,W=mobile?346:630,H=mobile?253:390,L=mobile?53:69,T=16,R=W-20,B=H-46;
 const center=funnelCenter;
 $('funnel').dataset.center=Number.isFinite(center)?String(center):'';
 if(!Number.isFinite(center)){
  out('funnel',empty('Direct estimate unavailable.'));return;
 }
 const high=Math.max(...funnelRows.map(r=>Math.sqrt(r.v)))*1.03;
 const low=Math.min(0,center-1.96*high,...funnelRows.map(r=>r.g)),hi=Math.max(0,center+1.96*high,...funnelRows.map(r=>r.g));
 const x=g=>L+6+(R-L-12)*(g-low)/(hi-low),y=t=>T+(B-T)*t/high;
 let svg=`<path d="M${x(center)} ${T}L${x(center-1.96*high)} ${B}L${x(center+1.96*high)} ${B}Z" fill="#f0f4f8" stroke="#a5b6c2"/>
 <path d="M${x(center)} ${T}V${B}" stroke="#29668f" stroke-dasharray="5 3"/><path d="M${L} ${T}V${B}H${R}" stroke="#758b9d" fill="none"/>`;
 for(let j=0;j<=4;j++){
  const g=low+(hi-low)*j/4,t=high*j/4;
  svg+=`<text x="${x(g)}" y="${B+17}" text-anchor="middle">${fmt(g,1)}</text><text x="${L-7}" y="${y(t)+4}" text-anchor="end">${fmt(t,2)}</text>`;
 }
 svg+=funnelRows.map((r,j)=>`<circle data-detail="${j}" cx="${x(r.g)}" cy="${y(Math.sqrt(r.v))}" r="${mobile?3:4.2}" fill="#19598e" opacity=".46"><title>${esc(citation(r))} · SE ${fmt(Math.sqrt(r.v))}</title></circle>`).join('');

 out('funnel',`<svg class="chart" role="img" aria-label="Funnel plot. ${esc(label[i])}. ${'Direct estimate'}, g = ${fmt(center)}. The shaded region extends 1.96 standard errors on either side." viewBox="0 0 ${W} ${H}" font-size="${mobile?11:13}" style="max-width:610px">${svg}<text x="${(R+L)/2}" y="${H-6}" text-anchor="middle">Hedges’ g</text><text transform="translate(15 ${(T+B)/2}) rotate(-90)" text-anchor="middle">Standard error</text></svg>`);

}
function modTable(rows){
 return table(['Level','<span class="es-unit">Hedges’ <i>g</i></span> <span class="es-confidence">[95% CI]</span>','<i>p</i>','Papers / effects'],rows.map(a=>[esc(a.level).replaceAll('/','/<wbr>'),show({estimate:a.estimate,lower:a.ci_lb,upper:a.ci_ub}),pv(a.p_value),`${a.articles||'—'} / ${a.effect_sizes||'—'}`]));
}
function legacyModerators(){
 const {v,s,i,m}=state,model=directModel(m),factor=$('factor').value;
 const get=part=>pack(v,s,i,model,part);
 const filter=x=>x.moderator===factor;
 const levels=get('levels').filter(filter),omni=get('omnibus'),coverage=get('coverage');
 const c=coverage.find(filter),q=omni.find(filter);
 $('mod-intro').textContent=label[i];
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
  $('mod-intro').textContent=label[i];
  $('mod-tools').hidden=true;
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
 $('mod-intro').textContent=label[i];
 const gcell=(z,lo,hi)=>show({estimate:z,lower:lo,upper:hi});
 const test=r.p===null?'<p class="caption">Insufficient coverage</p>':`<div class="mod-test">
 <div><small>${tLabel}</small><strong>F(${r.df1}, ${fmt(r.df2,2)}) = ${fmt(r.F,2)}</strong></div>
 <div><small><i>p</i></small><strong data-mod-p>${pv(r.p)}</strong></div>
 <div><small>Evidence</small><strong>${r.articles} papers · ${r.k} effects</strong></div></div>`;
 const tab=r.groups.length?table([r.type==='continuous'?'Coefficient':'Level',r.type==='continuous'?'Estimate [95% CI]':'<span class="es-unit">Hedges’ <i>g</i></span> <span class="es-confidence">[95% CI]</span>','<i>p</i>','Papers / effects'],r.groups.map(g=>[esc(g.label),gcell(g.g,g.lo,g.hi),pv(g.p),g.articles+' / '+g.k])):'';
 const delta=(r.type==='categorical'&&r.contrast!=null)?`<p class="note">First minus second · Δg ${gcell(r.contrast,r.lo,r.hi)}</p>`:'';
 out('mods',test+`<p class="caption">${esc(r.note)}</p>`+tab+delta);
 out('mod-summary','<details id="all-tests"><summary>All moderator tests · '+supported.length+' of '+tests.length+' estimable</summary>'+
 table(['Moderator','Papers','Effects','<i>p</i>'],tests.map(x=>[`<button class="link" data-pick="${x.id}">${esc(x.title)}</button>`,x.articles??'—',x.k??'—',pv(x.p)]),tests.indexOf(r))+'</details>');
 $('all-tests').querySelectorAll('[data-pick]').forEach(el=>el.onclick=()=>{choice.value=el.dataset.pick;moderators();$('moderator').scrollIntoView({block:'start'});choice.focus({preventScroll:true})});
}
function switchSnapshot(v){
 D=ROOT;
 ref=new Map(D.refs.map(a=>[a.report_id,a]));
 $('query').value='';
}

function references(){
 const {v,s,rows,raw}=state;
 const q=$('query').value.trim().toLowerCase().replace(/^https?:\/\/(dx\.)?doi\.org\//,'');
 const all=evidenceScope==='all',r=all?raw:rows;
 $('scope').value=all?'all':String(state.i);
 const idset=new Set(r.map(x=>x.id));
 visible=D.refs.filter(a=>idset.has(a.report_id)&&[a.label,a.citation,a.report_id,a.doi,a.year,paperFields(a.report_id,all?'':D.edges[state.i]).search].join(' ').toLowerCase().includes(q)).sort((a,b)=>a.label.localeCompare(b.label));
 const how=$('bibsort').value,freq=new Map();
 r.forEach(t=>freq.set(t.id,(freq.get(t.id)||0)+1));
 if(how!=='author')visible.sort((x,y)=>how==='count'?freq.get(y.report_id)-freq.get(x.report_id):how==='year'?y.year-x.year:x.year-y.year);
 const matches=$('matches');
 const noun=visible.length===1?'paper':'papers';
 matches.textContent=(q||!all)&&visible.length?visible.length+' '+noun:'';
 out('refs',visible.map((a,j)=>{
  const n=freq.get(a.report_id);
  const name=esc('View '+n+' effect'+(n>1?'s':'')+' for '+a.label);
  return `<div class="ref" data-paper-id="${esc(a.report_id)}">
   <div class="citation">${entry(a)}</div>
   <button type="button" class="effect-link" data-ref="${j}" aria-label="${name}" title="${name}" aria-haspopup="dialog" aria-controls="detail">
   <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M3 6h11M7 12h14M4 18h13"/><g fill="currentColor" stroke="none"><rect x="6" y="3.5" width="5" height="5" rx=".8"/><rect x="13" y="9.5" width="5" height="5" rx=".8"/><rect x="8" y="15.5" width="5" height="5" rx=".8"/></g></svg></button>
  </div>`;
 }).join('')||'<p class="empty" role="status">No matching papers.</p>');
 $('refs').scrollTop=0;


}
function reportDetail(a,across=false){
 const all=across==='all'||(across!=='edge'&&$('scope').value==='all');
 const rows=(all?state.raw:state.rows).filter(x=>x.id===a.report_id);
 const info=paperModel(a.report_id,all?'':D.edges[state.i]);
 const named=[['AI models',info.model],['Human–AI',info.hai],['AI alone',info.ai],['Generator',!info.hai&&!info.ai&&info.detail],['Use in study',info.locator||all&&state.s==='all'?info.note:''],['Source',info.locator]].filter(x=>x[1]);
 const modelDetails=named.length?'<dl>'+named.map(([k,n])=>'<dt>'+esc(k)+'</dt><dd>'+esc(n)+'</dd>').join('')+'</dl>':'';
 $('detail-title').textContent=a.label;
 const meta=[esc(a.report_id),rows.length+(rows.length===1?' effect':' effects'),a.doi?doi(a.doi):''].filter(Boolean).join(' · ');
 out('detail-body',`<p>${entry(a)}</p><p class="paper-meta">${meta}</p>`+modelDetails+table(['Effect · indicator','Comparison','g'],rows.map((x,j)=>[`<button class="link" data-source-row="${j}">${esc(x.effect+(x.mod_outcome_family?' · '+x.mod_outcome_family:''))}</button>`,esc(x.edge),fmt(x.g)])));
 $('detail-body').querySelectorAll('[data-source-row]').forEach(b=>b.onclick=()=>details(rows[+b.dataset.sourceRow]));
 $('detail').showModal();
}
function render(event){
 const v=$('version').value,s='all',m=$('model').value,i=+$('edge').value;
 if(v==='v35'||ROOT.archive_versions.includes(v)){
  const query=new URLSearchParams({snapshot:v,model:m,edge:i});
  $('version').value=ROOT.versions[0];
  location.assign((v==='v35'?'./previous/?':'./archive/?')+query);return;
 }
 if(!state||v!==state.v)switchSnapshot(v);
 const pooled=D.edges.map((_,j)=>summary(v,s,j,m));
 const syncCharts=!state||v!==state.v||i!==state.i||event?.target?.id==='edge'||!event;
 if(syncCharts){$('forest-edge').value=$('funnel-edge').value=String(i)}
 state={v,s,i,m,pooled,meta:new Map(D.evidence[v].map(x=>[x.report_id,x])),selected:pooled[i],z:lookup(v)[s],raw:records(v,s),rows:records(v,s,i)};
 overview();evidenceOverview();network();forest();funnel();moderators();references();
}
out('model',keyed(models));out('edge',options(label));out('forest-edge',options(label));out('funnel-edge',options(label));out('factor',keyed(factors));
out('version',ROOT.versions.map(v=>`<option value="${v}">${esc(versionNames[v])}</option>`).join(''));
$('version').value=ROOT.versions[0];
for(const id of ['version','model','edge'])$(id).onchange=render;
$('sort').onchange=forest;
$('forest-edge').onchange=forest;
$('funnel-edge').onchange=funnel;
$('factor').onchange=moderators;
$('query').oninput=references;
$('scope').onchange=scopeChange;
$('bibsort').onchange=references;
$('edit').onclick=()=>{
 const open=$('filters').classList.toggle('open');
 $('edit').textContent=open?'Done':'Filters';$('edit').setAttribute('aria-expanded',String(open));
 if(open&&$('filters').getBoundingClientRect().top>innerHeight/2)$('filters').scrollIntoView({block:'start'});
};
$('reset').onclick=()=>{evidenceScope='all';
 for(const [id,value] of Object.entries({bibsort:'author',version:ROOT.versions[0],model:'network',edge:'0',scope:'all',sort:'g',factor:'focal_process',query:''}))$(id).value=value;
 render();
};
$('close').onclick=()=>$('detail').close();
document.addEventListener('click',event=>{
 const el=event.target.closest('[data-primary],[data-edge],[data-ref],[data-detail],[data-count]');
 if(!el)return;
 const a=el.dataset;
 if('primary' in a){choose('edge',0);$('moderator').scrollIntoView({block:'start'})}
 if('edge' in a){const keep=el.closest('#results,#diagram,#league');choose('edge',a.edge);if(keep)keep.querySelector('[data-edge="'+a.edge+'"]').focus({preventScroll:true})}
 if('count' in a&&['studies','forest'].includes(a.count)){
  evidenceScope='all';$('query').value='';evidenceOverview();references();
 }
 if('detail' in a)details((el.closest('#funnel')?funnelRows:individual)[+a.detail]);
 if('ref' in a)reportDetail(visible[+a.ref]);

});



render();
document.addEventListener('keydown',e=>{
 if((e.key==='Enter'||e.key===' ')&&e.target.matches('svg [tabindex="0"]')){
  e.preventDefault();e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}));
 }
});
/* Keep native anchor navigation and tab order. Account for the actual dock height. */
const dock=$('filters'), rootElement=document.documentElement;
function measureDock(){
 const gap=parseFloat(getComputedStyle(dock).top)||0;
 const clearance=Math.ceil(dock.getBoundingClientRect().height+gap+14);
 rootElement.style.setProperty('--offset',clearance+'px');
}
measureDock();
new ResizeObserver(measureDock).observe(dock);
new IntersectionObserver(entries=>{
 const rect=entries[0].boundingClientRect;
 dock.classList.toggle('is-stuck',rect.bottom<0);
}).observe($('home'));
let redrawTimer, chartWidth=$('forest').clientWidth;
function redrawForWidth(){
 const width=$('forest').clientWidth;
 if(width===chartWidth)return;
 chartWidth=width;
 const rows=$('rows'), scroll=rows.scrollTop;
 const active=document.activeElement, focus=active?.dataset?.detail;
 forest();funnel();
 if(focus!=null&&/^\d+$/.test(focus))
  rows.querySelector('[data-detail="'+focus+'"]')?.focus({preventScroll:true});
 rows.scrollTop=scroll;
}
new ResizeObserver(()=>{clearTimeout(redrawTimer);redrawTimer=setTimeout(redrawForWidth,80)}).observe($('forest'));
for(const sec of document.querySelectorAll('main > section')){
 const h=sec.querySelector('h2');
 if(h&&!sec.hasAttribute('aria-labelledby')){
  h.id=h.id||sec.id+'-heading';sec.setAttribute('aria-labelledby',h.id);
 }
}
requestAnimationFrame(()=>rootElement.classList.add('ready'));

if(location.hash)document.getElementById(location.hash.slice(1))?.scrollIntoView();
}
start().catch(err=>{console.error(err);
 document.querySelector('main').hidden=true;
 document.querySelector('nav').hidden=true;
 const message=document.querySelector('#loading');
 message.hidden=false;
 message.textContent='The current snapshot could not be loaded. Refresh the page to retry.';
});
