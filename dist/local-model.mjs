import {wordCount} from './engine.mjs';

const runtime = 'https://cdn.jsdelivr.net/npm/@wllama/wllama@4.0.0/esm/';
const model = 'https://huggingface.co/LiquidAI/LFM2.5-1.2B-Instruct-GGUF/resolve/main/LFM2.5-1.2B-Instruct-Q4_K_M.gguf';
const storage = 'quillkind-lfm25-q4-1';
let active;
async function weights(signal, progress) {
  let store;
  try {
    store=await caches.open(storage);
    const file=await store.match(model);
    if (file) return await file.blob();
  } catch { /* A browser can deny persistent storage. */ }
  signal.throwIfAborted();
  progress('Connecting to the model library…');
  const response=await fetch(model,{signal,credentials:'omit',referrerPolicy:'no-referrer'});
  if (!response.ok) throw new Error('Download failed');
  const total=Number(response.headers.get('Content-Length'))||731000000;
  let received=0, last=0;
  // Let the browser spool large downloads to disk as they arrive.
  const stream = response.body.pipeThrough(new TransformStream({
    transform(bytes, writer) {
      received+=bytes.byteLength;
      if(received-last>1000000) {
        last=received;
        progress('Downloading model · '+Math.round(received/1e6)+' of '+Math.round(total/1e6)+' MB');
      }
      writer.enqueue(bytes);
    }
  }));
  const blob = await new Response(stream).blob();
  if (blob.size<650000000 || await blob.slice(0,4).text()!=='GGUF') throw new Error('Incomplete model');
  signal.throwIfAborted();
  progress('Preparing the model on your device…');
  try { await store?.put(model,new Response(blob)); } catch { /* Keep the in-memory copy. */ }
  return blob;
}

function dispose(pipe) {
  if (active===pipe) active=undefined;
  try { Promise.resolve(pipe?.exit()).catch(()=>{}); } catch { /* Already stopped. */ }
}
async function ready(signal, progress) {
  if (active) return active;
  progress('Opening the writing model…');
  const {Wllama}=await import(runtime+'index.js');
  const blob=await weights(signal,progress);
  signal.throwIfAborted();
  const pipe=new Wllama({default:runtime+'wasm/wllama.wasm'});
  progress('Starting the writing model…');
  try{
    await pipe.loadModel([blob],{n_ctx:2048,n_threads:1,n_gpu_layers:0,reasoning:false});
    signal.throwIfAborted();
    active=pipe;
    return pipe;
  }catch(error){dispose(pipe);throw error;}
}

export async function generate(source, instructions, signal, progress, label, pass) {
  const pipe=await ready(signal,progress);
  signal.throwIfAborted();
  progress(label+' · Reading…');
  const abort=()=>dispose(pipe);
  signal.addEventListener('abort',abort,{once:true});
  try {
    const response=await pipe.createChatCompletion({
      messages:[{role:'system',content:instructions},{role:'user',content:source}],
      temperature:pass ? .46 : .63,top_p:.92,top_k:40,stream:true,
      max_tokens:Math.min(560,Math.max(90,Math.ceil(wordCount(source)*2.5+40)))
    });
    let out='', last=0;
    for await(const chunk of response){
      signal.throwIfAborted();
      out+=chunk.choices[0]?.delta?.content||'';
      if(out.length-last>=15){
        last=out.length;
        progress(label+' · '+wordCount(out)+' words drafted',out);
      }
    }
    return out;
  }catch(error){
    if(!signal.aborted)dispose(pipe);
    throw error;
  }finally{signal.removeEventListener('abort',abort);}
}
