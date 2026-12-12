import {quickRewrite} from './engine.mjs';
import {passages,editSentence,safeCandidate,rankRewrite,shortenTerms} from './revision.mjs';

let generator,embedder;
const progress=message=>self.postMessage({progress:message});

async function loadModels(){
  if(generator&&embedder)return;
  const {pipeline,env}=await import('https://cdn.jsdelivr.net/npm/@xenova/transformers@2.17.2/dist/transformers.min.js');
  env.allowLocalModels=false;
  env.backends.onnx.wasm.numThreads=1;
  env.backends.onnx.wasm.wasmPaths='https://cdn.jsdelivr.net/npm/@xenova/transformers@2.17.2/dist/';
  const totals=new Map();
  let last=-1;
  const options={
    quantized:true,
    progress_callback(event){
      if(event.status!=='progress')return;
      totals.set(event.name+'/'+event.file,event.loaded);
      const mb=Math.round([...totals.values()].reduce((sum,size)=>sum+size,0)/1e6);
      if(mb!==last)progress('Loading writing models · '+mb+' MB');
      last=mb;
    }
  };
  generator??=await pipeline('text2text-generation','Felladrin/onnx-chatgpt_paraphraser_on_T5_base',options);
  embedder??=await pipeline('feature-extraction','Xenova/all-MiniLM-L6-v2',options);
}

async function choose(source,edited,candidates,previous){
  const choices=[...new Set([edited,...candidates.filter(text=>safeCandidate(edited,text))])];
  const embeddings=await embedder([source,...choices],{pooling:'mean',normalize:true});
  const [reference,...vectors]=embeddings.tolist();
  embeddings.dispose?.();
  let best=source,bestScore=-Infinity;
  for(const [index,candidate] of choices.entries()){
    const similarity=vectors[index].reduce((sum,n,i)=>sum+n*reference[i],0);
    if(similarity<.68)continue;
    const score=rankRewrite(source,candidate,similarity,previous);
    if(score>bestScore){
      best=candidate;
      bestScore=score;
    }
  }
  return best;
}

async function rewrite(source,tone,previous){
  const edited=editSentence(source,tone);
  const versions=await generator('paraphrase: '+edited,{
    max_new_tokens:Math.min(220,Math.max(40,Math.ceil(edited.length*.52))),
    repetition_penalty:1.15,num_beams:3,num_return_sequences:3,no_repeat_ngram_size:4
  });
  const options=versions.flat().map(v=>v.generated_text?.trim()).filter(Boolean);
  if(!options.length)throw Error('No model output');
  const candidates=options.map(text=>quickRewrite(text,tone));
  return choose(source,edited,candidates,previous);
}

self.onmessage=async({data:{text,tone}})=>{
  try{
    const parts=passages(text);
    const total=parts.filter(part=>part.source).length;
    if(total)await loadModels();
    let count=0,previous='',output='';
    for(const part of parts){
      if(part.literal!==undefined){
        output+=part.literal;
        continue;
      }
      progress('Rewriting and checking meaning · '+(++count)+' of '+total);
      previous=await rewrite(part.source,tone,previous);
      output+=previous;
    }
    self.postMessage({output:shortenTerms(output)});
  }catch{
    self.postMessage({failure:true});
  }
};
