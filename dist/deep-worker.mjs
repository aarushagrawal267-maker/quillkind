import {chunksForModel, quickRewrite} from './engine.mjs';
let model;
async function loadModel(){
 if(model)return model;
 const {pipeline,env}=await import('https://cdn.jsdelivr.net/npm/@xenova/transformers@2.17.2/dist/transformers.min.js');
 env.allowLocalModels=false;
 env.backends.onnx.wasm.numThreads=1;
 env.backends.onnx.wasm.wasmPaths='https://cdn.jsdelivr.net/npm/@xenova/transformers@2.17.2/dist/';
 const totals=new Map();
 model=await pipeline('text2text-generation','Felladrin/onnx-chatgpt_paraphraser_on_T5_base',{quantized:true,progress_callback:event=>{
   if(event.status==='progress'){
     totals.set(event.file,event.loaded);
     const mb=Math.round([...totals.values()].reduce((a,b)=>a+b,0)/1e6);
     self.postMessage({progress:'Preparing the local model · '+mb+' MB loaded'});
   }
 }});
 return model;
}
self.onmessage=async({data:{text,tone}})=>{
 try{
   const generate=await loadModel();
   const lines=text.split(/(\r?\n)/),parts=lines.map(line=>line.trim()?chunksForModel(line):[]);
   const total=parts.reduce((sum,line)=>sum+line.length,0);let i=0;
   const output=[];
   for(const [index,line] of parts.entries()){
     if(!line.length){output.push(lines[index]);continue;}
     const sentences=[];
     for(const part of line){
       self.postMessage({progress:'Rewriting passage '+(++i)+' of '+total+'…'});
       const [answer]=await generate(part,{max_new_tokens:Math.min(240,Math.max(50,Math.ceil(part.length*.57))),repetition_penalty:1.15,num_beams:3});
       if(!answer?.generated_text?.trim())throw Error('empty result');
       sentences.push(quickRewrite(answer.generated_text.trim(),tone));
     }
     output.push(sentences.join(' '));
   }
   self.postMessage({output:output.join('')});
 }catch{model=null;self.postMessage({failure:true});}
};
