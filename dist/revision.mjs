import {quickRewrite, wordCount} from './engine.mjs';

const sentences = typeof Intl.Segmenter === 'function'
  ? new Intl.Segmenter('en', {granularity:'sentence'})
  : null;

const terms = text => text.toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];
const names = /\b(?:[A-Z]{2,}[a-z]*|[A-Z][a-z]+[A-Z]\w*|[A-Z][a-z]+(?:\s+[A-Z][a-z]+)+)\b/g;
const numbers = /(?:[$£€₹]|[+-])?\d+(?:[.,:/-]\d+)*(?:%|[a-z]+)?/gi;
const references = /https?:\/\/|www\.|[\w.+-]+@[\w.-]+|\[[\d, –-]+\]|\([^()]*\b(?:19|20)\d\d[a-z]?\)|["“”`]|‘[^’]+’|(?:^|\s)'[^'\n]+'/;
const negative = /\b(?:no|not|never|neither|nor|without|cannot|none|nothing|nobody|nowhere|no longer)\b|n['’]t\b/i;
const tentative = /\b(?:may|might|could|possibly|perhaps|potential|potentially|suggests?|appears?|seems?|likely|unlikely)\b/i;
const getFacts = (text, pattern) => (text.match(pattern) || []).sort().join('|');
const firstUpper = s => s[0].toUpperCase()+s.slice(1);
const lowerArticle = s => s.replace(/^(?:The|An?|This|These|That|Those|Our|Their|His|Her|Your|My|We|They|You|It)\b/,a=>a.toLowerCase());

// A line may mix prose with a list marker, a direct quote or an inline citation.
// Keep delimiters outside model inputs so even a failed rewrite round-trips.
export function passages(text){
  const parts=[];
  let fenced=false;
  for(const line of text.split(/(\r?\n)/)){
    const fence=/^\s*(?:```|~~~)/.test(line);
    const heading=/^\s*(?:#|>|\||---|={2})/.test(line)
      || (!/[.!?]$/.test(line.trim()) && wordCount(line)<=12 && /^(?:[A-Z][\w-]*|of|a|the|an|in|from|and|to|on|for|by|with|&|or)(?:\s+(?:[A-Z][\w-]*|of|a|the|an|in|from|and|to|on|for|by|with|&|or))*$/.test(line.trim()));
    if(!line.trim()||fenced||fence||heading){
      parts.push({literal:line});
      if(fence)fenced=!fenced;
      continue;
    }
    const prefix=line.match(/^[ \t]*(?:(?:[-*•+]|\d+[.)])[ \t]+)?/)[0];
    if(prefix)parts.push({literal:prefix});
    const plain=line.slice(prefix.length);
    const segments=sentences ? Array.from(sentences.segment(plain),part=>part.segment) : [plain];
    for(const segment of segments){
      const source=segment.trimEnd();
      if(!source||references.test(source)||wordCount(source)<3||source.length>650||/\S{65}/.test(source)){
        parts.push({literal:segment});
        continue;
      }
      parts.push({source});
      if(segment.length>source.length)parts.push({literal:segment.slice(source.length)});
    }
  }
  return parts;
}

const simpler = [
  [/^(?:in (?:our|the) (?:modern|contemporary) (?:era|world)|in today['’]s [^,.!?]{0,45}(?:world|landscape|society)),\s+/i,''],
  [/^(?:Furthermore|Moreover|Additionally|In conclusion|To sum up|First and foremost|In addition|All things considered),\s+/i,''],
  [/^(?:However|Nevertheless|Nonetheless),\s+/i,'But '],
  [/^(?:But )?(?:it(?: is|['’]s) (?:essential|important|worth|interesting) (?:to (?:note|recognize|mention|remember|highlight)|noting) that|it (?:is|has been) (?:clear|evident) that)\s+/i, m=>/^but /i.test(m)?'But ':''],
  [/\bhas emerged as a (?:transformative|powerful|significant|dominant|major|driving) force that (?=\w+s\b)/gi,''],
  [/\bhas emerged as a (?:transformative|powerful|significant|dominant|major|driving) force in (?:reshaping|transforming|changing)\b/gi,'is changing'],
  [/\bplays (?:an? )?(?:instrumental|significant|pivotal|crucial|key|important|vital|central) (?:role|part) in (?:shaping|reshaping|transforming|changing)\b/gi,'is changing'],
  [/\bplay (?:an? )?(?:instrumental|significant|pivotal|crucial|key|important|vital|central) (?:role|part) in (?:shaping|reshaping|transforming|changing)\b/gi,'are changing'],
  [/(?<!\bto )(?<!\bwill )(?<!\bmay )(?<!\bcould )(?<!\bmight )(?<!\bcan )\b(?:has|have) the potential to\b/gi,'could'],
  [/\b(?:the )?(?:increasing|growing) (?:dependence|reliance) on\b/gi,'relying more on'],
  [/\b(?:the )?(?:excessive|undue) (?:dependence|reliance) on\b/gi,'relying too much on'],
  [/\b(?:also )?presents (?:many|numerous|several|a multitude of) challenges\b/gi,'poses several problems'],
  [/\b(?:negatively impact|have a negative (?:effect|impact) on|adversely affect)\b/gi,'harm'],
  [/\benhanced\b/gi,'improved'],
  [/\b(?:enhance|boost|optimize) the (\w+) experience\b/gi,'improve $1'],
  [/\b(?:allocate|devote|dedicate) more time (?:towards?|to)\b/gi,'spend more time on'],
  [/\b(?:facilitate|foster|promote) the development of\b/gi,'help develop'],
  [/\b(?:in an effort|in order) to\b/gi,'to'],
  [/\b(?:that (?:are|is) )?tailored (?:specifically )?to (their|our|your|his|her) individual\b/gi,'tailored to $1'],
  [/\bthe (?:fundamental|underlying|basic) principles of\b/gi,'the principles of'],
  [/\b(?:technological advancements|advances in technology)\b/gi,'new technology'],
  [/\b(?:administrative processes|administrative procedures)\b/gi,'administration'],
  [/\b(?:facilitate|streamline) administration\b/gi,'simplify administrative work'],
  [/\b(?:educational institutions|institutions of learning)\b/gi,'schools and colleges'],
  [/\b(?:educators|teaching professionals)\b/gi,'teachers'],
  [/\bthe (education|healthcare|finance|retail|agriculture|manufacturing) sector\b/gi,'$1'],
  [/\b(?:a diverse range of|a vast array of|a multitude of)\b/gi,'many'],
  [/\b(?:utilizing|leveraging) (?:the power of )?\b/gi,'using '],
  [/\bproviding (\w+) with\b/gi,'giving $1'],
  [/\b(?:a broad range of|a variety of different)\b/gi,'a range of'],
  [/\b(?:revolutionize|revolutionise)\b/gi,'reshape'],
  [/^(?:the implementation of|the adoption of|the integration of) (.+?) (has|had|can|could|may|might|will)\b/gi,'using $1 $2'],
  [/\b(?:AI-powered|AI-driven|AI-based) (?:technologies|solutions|tools)\b/g,'AI tools'],
  [/\b(?:to establish|to adopt|to implement) a balanced approach that\b/gi,'to find a balance that'],
  [/\b(?:in the long run|over the course of time)\b/gi,'over time'],
  [/\b(?:personalized|personalised|individualized|individualised) (?:educational opportunities|learning experiences|instruction|curricula)(?= tailored to)/gi,'lessons'],
  [/\b(?:the )?intellectual development of (students|pupils|children|adults|learners)\b/gi,'how $1 learn to think'],
  [/\b(?:simplify administrative work|reduce (?:the )?administrative burden)\b/gi,'cut down on paperwork'],
  [/(?<=more time on )(?:meaningful interactions|direct interactions|personal interactions) with\b/gi,'talking to'],
  [/\b(?:boost|enhance|increase|improve) student engagement\b/gi,'keep pupils interested'],
  [/\b(?:boost|enhance|increase|improve) employee engagement\b/gi,'keep staff involved'],
  [/\b(?:improve|enhance|boost) academic (?:outcomes|performance)\b/gi,'help pupils do better at school'],
  [/\b(?:improve|enhance|boost) (?:productivity|workplace efficiency)\b/gi,'get more done in the time available'],
  [/\b(?:minimize|reduce|lower) operational (?:expenses|costs)\b/gi,'cut running costs'],
  [/\bautomate repetitive tasks\b/gi,'automate routine jobs'],
  [/\bintelligent tutoring systems\b/gi,'tutoring software'],
  [/\b(?:fostering|encouraging|promoting) (innovation|collaboration|creativity|inclusion)\b/gi,'encouraging $1'],
  [/\bautomated solutions\b/gi,'automated tools']
];

function simplifyStructure(source){
  let text=source;
  for(const [pattern,replacement] of simpler)text=text.replace(pattern,replacement);
  if(!text)return source;
  text=text.replace(/^(?:The )?([\w -]+?) (?:enables|allows) (\w+) to ([a-z].+?)([.!?])$/i,
    (whole,tool,people,actions,end)=>{
      if(!/^(?:teachers|students|workers|customers|readers|users|people|learners|researchers|patients|teams|staff|employees|managers|developers|businesses|companies|schools|farmers|writers|parents)$/i.test(people))return whole;
      const subject=/^the /i.test(whole)?'the '+tool:lowerArticle(tool);
      const verbs=actions.match(/^([^,]+), ([^,]+), and (?:spend|save|have) more time (.+)$/);
      if(verbs && /, and spend more time /.test(actions))return 'With '+subject+', '+people+' can '+verbs[1]+' and '+verbs[2]+'. That leaves more time '+verbs[3].replace(/^on /,'for ')+end;
      return 'With '+subject+', '+people+' can '+actions+end;
    });
  text=text.replace(/^Concerns (?:about|regarding|over) (.+) (must|should|need to) be (?:considered|taken into (?:account|consideration))\.$/i,
    (_,topics,verb)=>'We '+verb+' consider '+topics+'.');
  text=text.replace(/^(using .+?) (?:has|have) (?:significantly )?improved the (\w+) experience by giving (students|employees|customers|users|readers|teachers|people|patients|children|staff) (.+)\.$/i,
    (_,method,activity,group,detail)=>{
      const tool=method.replace(/^using /i,'');
      const focus=detail.replace(/^(lessons|courses|classes|tutorials) (?:tailored to|based on) their (?:needs and preferences|preferences and needs)$/i,
        '$1 that suit them, both in what they cover and in how they’re taught');
      const verb=/(?:tools|systems|devices|programs|platforms|materials|courses|methods)$/i.test(tool)?'do':'does';
      return 'What difference '+verb+' '+tool+' make to '+group+'? They get '+focus+'. That has helped with '+activity+'.';
    });
  text=text.replace(/^(.+?) (?:have|has) begun to (\w+) (.+?) to (improve|reduce|cut|increase|encourage|raise|lower|support|address|protect|prevent) (.+)\.$/i,
    (whole,subject,verb,object,why,goal)=>{
      if(!/^(?:use|utilize|adopt|offer|test|introduce|develop)$/i.test(verb))return whole;
      const actor=lowerArticle(subject);
      const aux=/ have begun/i.test(whole)?'have':'has';
      return 'To '+why+' '+goal+', '+actor+' '+aux+' started to '+verb+' '+object+'.';
    });
  text=text.replace(/^(?:But )?it is (?:essential|crucial|important|vital|necessary) to (.+?) while (?:preserving|protecting|maintaining) (.+)\.$/i,
    (whole,action,thing)=>(/^but /i.test(whole)?'But we':'We')+' need to '+action+' without losing '+thing+'.');
  text=text.replace(/^But relying more on (.+?) poses several problems\.$/i,
    (_,subject)=>'There’s a snag with relying more and more on '+subject+'.');
  if(/^But [A-Z][a-z]/.test(text))text='But '+lowerArticle(text.slice(4));
  return firstUpper(text);
}

const concreteQuestions = new Map([
  ['academic integrity','Whose work is being handed in?'],
  ['data privacy','Who gets to see the data?'],
  ['user privacy','Who can see what people do online?'],
  ['the potential decline of critical thinking skills','Will people get out of the habit of questioning what they’re told?'],
  ['cost','Who pays for it?'],
  ['funding','Where will the money come from?'],
  ['accountability','Who takes responsibility if something goes wrong?'],
  ['accessibility','Who might have trouble using it?'],
  ['job security','What happens to people’s jobs?'],
  ['bias','Does everyone get a fair hearing?'],
  ['affordability','Can people afford it?'],
  ['reliability','Can people count on it?'],
  ['long-term sustainability','Can it last?'],
  ['transparency','Can people see how decisions are made?']
]);
const activities = new Map([
  ['innovation','try out new ideas'],['accessibility','reach people who’d otherwise miss out'],
  ['efficiency','waste less time'],['safety','keep people safe'],['collaboration','work together'],
  ['creativity','come up with ideas of our own'],['productivity','get more done'],
  ['independent thinking','think for ourselves'],['human intelligence','use our judgement'],
  ['communication','talk to one another'],['inclusion','bring more people in'],
  ['financial stability','keep our finances in order'],['flexibility','adjust when plans change']
]);
function rephraseList(list,vocabulary,joiner){
  const items=list.split(/,\s*(?:and\s+)?|\s+and\s+/i).map(term=>vocabulary.get(term.toLowerCase()));
  if(items.length<2||items.some(item=>!item))return null;
  if(joiner===' ')return items.join(' ');
  return items.slice(0,-1).join(', ')+joiner+items.at(-1);
}

function plainEnglish(text){
  text=text.replace(/^We (?:must|should|need to) consider (.+)\.$/i,(original,concerns)=>{
    const questions=rephraseList(concerns,concreteQuestions,' ');
    return questions?'We need to ask a few questions. '+questions:original;
  });
  text=text.replace(/^(.+?) could (?:reshape|change|improve|transform) (.+?) by (?:encouraging|promoting|improving) (.+)\.$/i,
    (original,tool,field,list)=>{
      const verbs=rephraseList(list,activities,' and ');
      if(!verbs)return original;
      return 'In '+lowerArticle(field)+', '+lowerArticle(tool).replace(/^Artificial intelligence/,'artificial intelligence')+' could help us '+verbs+'.';
    });
  text=text.replace(/^(?:But )?we need to find a balance that (?:incorporates|includes|embraces) (.+?) without losing (?:the principles of )?(.+)\.$/i,
    (original,tool,list)=>{
      const verbs=rephraseList(list,activities,' and ');
      return verbs?'Even with '+tool+' we still need to '+verbs+'.':original;
    });
  text=text.replace(/^(?:a significant number of|a large number of|many) (.+?) have begun to (?:use|utilize) (.+?) to (.+)\.$/i,(_,people,tool,goal)=>
    'Quite a few '+people+' now use '+tool+' in the hope that it will '+goal.replace(/(\w+) (.+?) and keep \1 /,'$1 $2 and keep them ')+'.');
  text=text.replace(/^With (.+?), (teachers|workers|employees|researchers|students|nurses|staff) can (.+?) and automate routine jobs\. That leaves more time for (.+?)\.$/i,
    (_,tool,people,work,activity)=>firstUpper(people)+' can use '+tool+' to '+work+'. If the software takes care of the routine jobs, that leaves them more time for '+activity+'.');
  text=text.replace(/^Relying too much on (.+?) may harm how (\w+) learn to think over time\.$/i,
    (_,tool,group)=>'Over time, '+group+' who rely too heavily on '+tool+' may get less practice thinking things through.');
  return text;
}

export function editSentence(source,tone){
  let text=simplifyStructure(source);
  if(tone!=='Professional')text=plainEnglish(text);
  const revised=quickRewrite(text,tone);
  if(!revised||getFacts(source,numbers)!==getFacts(revised,numbers))return source;
  return revised;
}

export function editDraft(source,tone){
  const output=passages(source).map(part=>part.literal??editSentence(part.source,tone)).join('');
  return shortenTerms(output);
}

export function shortenTerms(text){
  const abbreviations=[['artificial intelligence','AI'],['machine learning','ML'],['virtual reality','VR'],['information technology','IT'],['United States','US'],['United Kingdom','UK']];
  for(const [term,abbreviation] of abbreviations){
    const expanded=new RegExp('\\b'+term+'\\b','gi');
    if(!new RegExp('\\b'+abbreviation+'\\b').test(text))continue;
    let seen=false;
    text=passages(text).map(part=>{
      if(part.literal!==undefined)return part.literal;
      return part.source.replace(expanded,match=>{
        if(seen)return abbreviation;
        seen=true;
        return match;
      });
    }).join('');
  }
  return text;
}

function grams(words,size){
  const set=new Set();
  for(let i=0;i+size<=words.length;i++)set.add(words.slice(i,i+size).join(' '));
  return set;
}
function coverage(a,b){
  let shared=0;
  for(const phrase of a)if(b.has(phrase))shared++;
  return shared/Math.max(1,a.size);
}

export function safeCandidate(source,answer){
  if(!answer || /[\u0000-\u0008\u200b-\u200f\u202a-\u202e\ufeff\ufffd]/.test(answer))return false;
  if(/^(?:paraphrase:|sure[,!]|here(?:'s| is)|rewrite:|as an AI|\*\*)/i.test(answer))return false;
  if(/[.!?]$/.test(source)&&!/[.!?]$/.test(answer))return false;
  if(source.endsWith('?')!==answer.endsWith('?'))return false;
  if(getFacts(source,numbers)!==getFacts(answer,numbers))return false;
  if(negative.test(source)!==negative.test(answer)||tentative.test(source)!==tentative.test(answer))return false;
  if(/\b(?:must|required|mandatory)\b/i.test(source)!==/\b(?:must|required|mandatory)\b/i.test(answer))return false;
  if(/\b(?:excessive|too much|too heavily|overuse|overreliance)\b/i.test(source)&&!(/\b(?:excessive|too much|too heavily|overuse|overreliance)\b/i.test(answer)))return false;
  if((source.match(names)||[]).some(name=>!answer.includes(name)))return false;
  if(/\b(?:I|my|myself|we|our)\b/i.test(answer)&&!(/\b(?:I|my|myself|we|our)\b/i.test(source)))return false;
  const ratio=wordCount(answer)/Math.max(1,wordCount(source));
  if(ratio<.62||ratio>1.48)return false;
  const words=terms(answer);
  if(words.length>6&&grams(words,4).size<words.length-3)return false;
  return true;
}

// Compare complete phrases with the original, not just individual synonyms.
// Semantic similarity is a separate check. Neither measure is an authorship score.
export function rankRewrite(original,candidate,similarity,previous=''){
  const words=terms(candidate),input=terms(original);
  const unchanged=coverage(grams(words,3),grams(input,3));
  const overlyLong=Math.max(0,words.length-input.length)/Math.max(1,input.length);
  const repeatedOpening=previous&&terms(previous).slice(0,2).join(' ')===words.slice(0,2).join(' ');
  const filler=(candidate.match(/\b(?:pivotal|transformative|testament|moreover|furthermore|delve|crucial|multifaceted|landscape|fostering|leverag\w+|streamlin\w+)\b/gi)||[]).length;
  return similarity-unchanged*.32-overlyLong*.22-filler*.08-(repeatedOpening ? .09 : 0);
}
