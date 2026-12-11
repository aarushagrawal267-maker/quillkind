import {quickRewrite, wordCount} from './engine.mjs';
import {populateIcons} from './icons.mjs';
populateIcons();
const $=id=>document.getElementById(id);
const source=$('source'),result=$('result'),run=$('run'),engine=$('engine'),modal=$('modal');
const samples={
 academic:{tone:'Professional',text:'It is important to note that access to green spaces plays a pivotal role in the well-being of urban residents. A significant number of studies demonstrate that people who spend time outdoors on a regular basis report lower levels of stress. Furthermore, parks provide opportunities for residents to engage in physical activity and build connections within their communities.'},
 email:{tone:'Natural',text:'I am writing to inform you that we have completed the first stage of the project. In order to prepare for the next phase, please review the attached draft and share your feedback at your earliest convenience. Should you have any questions about the timeline, please do not hesitate to get in touch with me.'},
 blog:{tone:'Casual',text:'In today’s fast-paced world, it is easy to feel overwhelmed by a long list of tasks. Furthermore, a large number of productivity tips require you to make use of complex systems. In this post, we will delve into a simpler approach that you can utilize on a daily basis.'}
};
let tone='Natural',job=null,worker=null,activeId=null;
const key='quillkind-history-v1';
let entries=[];
try{const parsed=JSON.parse(localStorage.getItem(key)||'[]');if(Array.isArray(parsed))entries=parsed.filter(v=>v&&typeof v.id==='string'&&typeof v.source==='string'&&typeof v.result==='string'&&Number.isFinite(v.date)).slice(0,15);}catch{}
function save(){try{localStorage.setItem(key,JSON.stringify(entries));return true;}catch{return false;}}
function message(text='',error=false){$('notice').textContent=text;$('notice').hidden=!text;$('notice').classList.toggle('error',error);}
function setTone(next){tone=next;for(const b of document.querySelectorAll('[data-tone]'))b.setAttribute('aria-pressed',String(b.dataset.tone===tone));}
function counts(){
 const n=wordCount(source.value),o=wordCount(result.value);
 $('inputCount').textContent=n.toLocaleString()+' / 2,000 words';$('inputCount').classList.toggle('over',n>2000);
 $('outputCount').textContent=o.toLocaleString()+' '+(o===1?'word':'words');
 $('clear').disabled=!source.value||!!job;$('copy').disabled=!result.value||!!job;
}
function showResult(value,note=''){
 result.value=value;result.hidden=!value;$('empty').hidden=!!value;$('detectors').hidden=!value;result.title=note;counts();
}
function invalidate(){activeId=null;showResult('');message();}
function setSource(value){source.value=value;invalidate();counts();}
source.addEventListener('input',invalidate);
for(const button of document.querySelectorAll('[data-tone]'))button.onclick=()=>{if(tone!==button.dataset.tone){setTone(button.dataset.tone);invalidate();}};
function recordSuccess(input,output,mode){
 const record={id:crypto.randomUUID(),date:Date.now(),tone,mode,source:input,result:output};
 entries=[record,...entries.filter(e=>e.source!==input||e.tone!==tone||e.mode!==mode)].slice(0,15);
 activeId=record.id;if(!save())message('This browser could not save your history. You can still copy the rewrite.');
}
result.addEventListener('input',()=>{counts();if(activeId){const found=entries.find(r=>r.id===activeId);if(found){found.result=result.value;save();}}});
$('clear').onclick=()=>{setSource('');source.focus();};
$('paste').onclick=async()=>{try{
 const text=await navigator.clipboard.readText();if(!text.trim()){message('The clipboard is empty. Copy some text first.');return;}if(job)return;
 source.setRangeText(text,source.selectionStart,source.selectionEnd,'end');invalidate();source.focus();
}catch{source.focus();message('Paste into the original text box with your keyboard or the device paste menu.');}};
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText(result.value);message('Rewrite copied to your clipboard.');}catch{result.focus();result.select();message('Your rewrite is selected. Use the device copy command.');}};
function openDialog(title,body){$('dialogTitle').textContent=title;$('dialogContent').replaceChildren(body);modal.showModal();}
function infoDialog(title,html){const body=document.createElement('div');body.innerHTML=html;openDialog(title,body);}
$('closeDialog').onclick=()=>modal.close();
modal.addEventListener('click',e=>{if(e.target===modal){const b=modal.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)modal.close();}});
$('guide').onclick=()=>infoDialog('Quick guide','<ol><li>Paste an English draft or choose a sample.</li><li>Pick a tone and a rewrite mode. Quick rewrite edits wordy phrases immediately. Deep rewrite uses a language model on this device.</li><li>Select <b>Humanize text</b>, compare the drafts, and edit or copy your result.</li></ol><p>Your latest 15 rewrites are available in History in this browser.</p>');
$('about').onclick=()=>infoDialog('About rewrites','<h3>What changes?</h3><p>Quick rewrite simplifies familiar phrases and adjusts formality. Deep rewrite can restructure sentences. Review names, numbers, and meaning before using a rewrite.</p><h3>Will it pass an AI detector?</h3><p>Quillkind does not run GPTZero or QuillBot or promise a detector score. A rewrite is an editing suggestion, not proof of authorship.</p><h3>Where is my writing?</h3><p>Drafts are processed on this device. Deep rewrite may download model files. Recent drafts are saved in this browser, and you can remove them in History.</p>');
$('detectors').onclick=()=>{
 infoDialog('Check your rewrite','<p>Copy your rewrite, then paste it into a detector to see its assessment. Each service scores the text independently.</p><div class="detector-links"><a href="https://gptzero.me/" target="_blank" rel="noopener noreferrer">Open GPTZero</a><a href="https://quillbot.com/ai-content-detector" target="_blank" rel="noopener noreferrer">Open QuillBot</a></div><button class="primary" id="copyForDetector">Copy rewrite</button><p id="copiedStatus" role="status"></p>');
 $('copyForDetector').onclick=async()=>{try{await navigator.clipboard.writeText(result.value);$('copiedStatus').textContent='Copied. Open a detector to check this draft.';}catch{modal.close();result.focus();result.select();message('Your rewrite is selected. Use the device copy command.');}};
};
function confirmAction(title,desc,label,action){
 const body=document.createElement('div'),p=document.createElement('p'),button=document.createElement('button');p.textContent=desc;button.className='primary';button.textContent=label;
 button.onclick=()=>{modal.close();action();};body.append(p,button);openDialog(title,body);
}
for(const button of document.querySelectorAll('[data-sample]'))button.onclick=()=>{
 const s=samples[button.dataset.sample];const use=()=>{setTone(s.tone);setSource(s.text);source.focus();};
 if(source.value.trim()&&source.value!==s.text)confirmAction('Use this sample?','This will replace the draft in the editor.','Use sample',use);else use();
};
function lock(locked){
 source.readOnly=locked;result.readOnly=locked;engine.disabled=locked;$('paste').disabled=locked;
 for(const b of document.querySelectorAll('[data-tone],[data-sample]'))b.disabled=locked;
 run.querySelector('span').textContent=locked?'Cancel rewrite':'Humanize text';counts();
}
function cancel(){
 if(!job)return;
 job.controller.abort();job=null;worker?.terminate();worker=null;
 lock(false);message('Rewrite canceled. Your draft is still here.');
}
function downloadRewrite(input,selected,signal){
 return new Promise((resolve,reject)=>{
   worker??=new Worker('/deep-worker.mjs',{type:'module'});
   let timer;const stop=()=>{worker?.terminate();worker=null;finish(reject,new Error('Model unavailable'));};
   const finish=(callback,value)=>{clearTimeout(timer);signal.removeEventListener('abort',stop);if(worker){worker.onmessage=null;worker.onerror=null;}callback(value);};
   const resetTimer=()=>{clearTimeout(timer);timer=setTimeout(stop,180000);};
   signal.addEventListener('abort',stop,{once:true});resetTimer();
   worker.onmessage=e=>{resetTimer();if(e.data.progress)message(e.data.progress);else if(e.data.failure)stop();else if(e.data.output)finish(resolve,e.data.output);};
   worker.onerror=stop;worker.postMessage({text:input,tone:selected});
 });
}
async function deepRewrite(input,selected,signal){
 if(window.Rewriter){
   const options={tone:{Natural:'as-is',Casual:'more-casual',Professional:'more-formal'}[selected],length:'as-is',format:'plain-text',expectedInputLanguages:['en'],outputLanguage:'en',sharedContext:'Paraphrase the draft naturally. Keep names, quantities, quotations, and intended meaning.'};
   let session;
   try{
     if(await Rewriter.availability(options)==='available'){
       session=await Rewriter.create({...options,signal});
       const revised=await session.rewrite(input,{signal});if(revised.trim())return revised.trim();
     }
   }catch{if(signal.aborted)throw Error('canceled');}finally{session?.destroy();}
 }
 if(signal.aborted)throw Error('canceled');
 message('Preparing the local model. The first download can take several minutes.');
 return await downloadRewrite(input,selected,signal);
}
async function perform(){
 const input=source.value.trim();
 if(!input){message('Add some text or choose a sample to get started.');source.focus();return;}
 if(wordCount(input)>2000){message('Shorten the draft to 2,000 words or fewer.',true);source.focus();return;}
 const mode=engine.value,task={controller:new AbortController()};job=task;lock(true);message();
 try{
   const output=mode==='deep'?await deepRewrite(input,tone,task.controller.signal):quickRewrite(input,tone);
   if(job!==task)return;
   showResult(output,mode==='deep'?'Deep rewrite':'Quick rewrite');
   if(output===input)message(mode==='quick'?'Quick rewrite found no matching edits. Choose Deep rewrite to rephrase whole sentences.':'The model kept the original wording.');
   else message('Rewrite ready. You can edit the humanized text before copying.');
   recordSuccess(input,output,mode);
 }catch{
   if(job===task)message('Deep rewrite could not run on this device. Check your connection and available memory, or select Quick rewrite.',true);
 }finally{if(job===task){job=null;lock(false);}}
}
let deepAccepted=false;
function start(){
 if(job){cancel();return;}
 if(engine.value==='deep'&&!deepAccepted&&source.value.trim()&&wordCount(source.value)<=2000){
   confirmAction('Use deep rewrite?','This mode runs a language model on your device. The first use may download several hundred megabytes. You can cancel while it loads.','Start deep rewrite',()=>{deepAccepted=true;perform();});return;
 }
 perform();
}
run.onclick=start;
source.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();start();}});
engine.onchange=()=>{invalidate();if(engine.value==='deep')message('Deep rewrite rephrases whole sentences using an on-device model.');};
function renderHistory(){
 const list=$('historyList');list.replaceChildren();
 if(!entries.length){
   const box=document.createElement('div');box.className='history-empty';box.innerHTML='<span class="sample-icon lavender"><i data-icon="history"></i></span><h2>No rewrites yet</h2><p>Completed rewrites will appear here.</p><a class="primary" href="#studio">Open studio</a>';populateIcons(box);list.append(box);return;
 }
 for(const entry of entries){
   const row=document.createElement('article');row.className='record';const open=document.createElement('button');open.className='record-open';
   const title=document.createElement('strong'),meta=document.createElement('small');title.textContent=entry.source;
   meta.textContent=entry.tone+' · '+wordCount(entry.source)+' words · '+new Date(entry.date).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'});
   open.append(title,meta);open.onclick=()=>{if(job)cancel();setSource(entry.source);setTone(entry.tone);engine.value=entry.mode==='deep'?'deep':'quick';showResult(entry.result,entry.mode==='deep'?'Deep rewrite':'Quick rewrite');activeId=entry.id;location.hash='studio';};
   const remove=document.createElement('button');remove.className='iconbtn';remove.setAttribute('aria-label','Delete this rewrite');remove.innerHTML='<i data-icon="trash"></i>';
   remove.onclick=()=>confirmAction('Delete this rewrite?','This draft will be removed from your history on this device.','Delete rewrite',()=>{entries=entries.filter(e=>e.id!==entry.id);save();if(activeId===entry.id)activeId=null;renderHistory();});
   row.append(open,remove);populateIcons(row);list.append(row);
 }
}
function route(){
 const history=location.hash==='#history';$('studio').hidden=history;$('history').hidden=!history;
 for(const [id,selected] of [['navHistory',history],['navStudio',!history]]){const el=$(id);el.classList.toggle('current',selected);if(selected)el.setAttribute('aria-current','page');else el.removeAttribute('aria-current');}
 if(history)renderHistory();window.scrollTo(0,0);
}
window.addEventListener('hashchange',route);route();counts();
