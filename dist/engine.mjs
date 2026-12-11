const phrases = [
  ['due to the fact that','because'],['owing to the fact that','because'],['in spite of the fact that','although'],
  ['in the event that','if'],['in the event of','in case of'],['in the near future','soon'],['at the present time','now'],
  ['at this point in time','now'],['at the present moment','now'],['at a later date','later'],['prior to','before'],
  ['subsequent to','after'],['in advance of','before'],['during the course of','during'],['in the course of','during'],
  ['in order for','for'],['in order to','to'],['so as to','to'],['for the purpose of','for'],
  ['on a daily basis','every day'],['on a weekly basis','every week'],['on a monthly basis','every month'],
  ['on a regular basis','regularly'],['for the duration of','throughout'],['a wide array of','a range of'],
  ['a wide variety of','a range of'],['a large number of','many'],['a significant number of','many'],
  ['a small number of','a few'],['a considerable amount of','a great deal of'],['an increasing number of','more'],
  ['a myriad of','many'],
  ['with regard to','about'],['with regards to','about'],['in regard to','about'],['with respect to','regarding'],
  ['pertaining to','about'],['in relation to','about'],['by means of','through'],['by virtue of the fact that','because'],
  ['whether or not','whether'],['in close proximity to','near'],['in the vicinity of','near'],
  ['take into consideration','consider'],['takes into consideration','considers'],['taking into consideration','considering'],
  ['took into consideration','considered'],['make use of','use'],['makes use of','uses'],['made use of','used'],['making use of','using'],
  ['have the ability to','can'],['has the ability to','can'],['had the ability to','could'],
  ['are able to','can'],['is able to','can'],['was able to','managed to'],['were able to','managed to'],
  ['is in possession of','has'],['are in possession of','have'],['made a decision to','decided to'],
  ['make a decision','decide'],['reach a conclusion','draw a conclusion'],['give consideration to','consider'],
  ['provides assistance to','helps'],['provide assistance to','help'],['plays a pivotal role in','plays a key part in'],
  ['plays a crucial role in','plays a key part in'],['play a pivotal role in','play a key part in'],
  ['is of paramount importance','is essential'],['of vital importance','vital'],['a crucial component of','a key part of'],
  ['in today’s fast-paced world','today'],["in today's fast-paced world",'today'],
  ["in today's rapidly evolving digital landscape",'today'],['in today’s rapidly evolving digital landscape','today'],
  ['in the modern era','today'],['throughout the entirety of','throughout'],
  ['at your earliest convenience','when you can'],['please do not hesitate to','please'],['should you have any questions','if you have questions'],
  ['i am writing to inform you that','I wanted to let you know that'],['i am reaching out to','I wanted to'],
  ['would be greatly appreciated','would help'],['please be advised that','please note that'],
  ['a deeper understanding of','a better understanding of'],['gain a better understanding of','better understand'],
  ['utilization','use'],['utilizes','uses'],['utilize','use'],['utilized','used'],['utilizing','using'],
  ['numerous','many'],['commence','begin'],['commences','begins'],['commenced','began'],
  ['endeavor to','try to'],['endeavour to','try to'],['endeavors to','tries to'],['necessitates','requires'],
  ['elucidate','explain'],['elucidates','explains'],['elucidated','explained'],['ascertain','find out'],
  ['methodologies','methods'],['optimal','best'],['additionally','also'],['furthermore','also'],['moreover','also'],
  ['consequently','as a result'],['subsequently','later'],['nevertheless','even so'],
  ['multifaceted','complex'],['encompasses','includes'],['commonly referred to as','often called'],
  ['interconnected nature of','links within'],['delve into','explore'],['delves into','explores'],
  ['demonstrates that','shows that'],['demonstrate that','show that'],['indicates that','suggests that'],
  ['in an effort to','to'],['is indicative of','suggests'],['is comprised of','consists of'],
  ['serves as a reminder','is a reminder'],['in conjunction with','together with'],
  ['despite the fact that','although'],['the manner in which','the way'],['each and every','each'],
  ['first and foremost','first'],['at the end of the day','ultimately'],['end result','result'],['past history','history']
];
const casual = [
  ['as a result','so'],['for example','for instance'],['purchase','buy'],['purchased','bought'],['approximately','about'],
  ['assistance','help'],['regarding','about'],['additional','extra'],['require','need'],['requires','needs'],
  ['receive','get'],['received','got'],['obtain','get'],['sufficient','enough'],['begin','start'],['begins','starts'],
  ['however','still'],['therefore','so'],['I would like to','I want to'],['please let me know','let me know']
];
const contractions = [
  ['do not',"don't"],['does not',"doesn't"],['did not',"didn't"],['cannot',"can't"],['could not',"couldn't"],
  ['will not',"won't"],['would not',"wouldn't"],['should not',"shouldn't"],['it is',"it's"],['it has been',"it's been"],
  ['that is why',"that's why"],['there is',"there's"],['they are',"they're"],['we are',"we're"],['you are',"you're"],
  ['I am',"I'm"],['I will',"I'll"],['we will',"we'll"],['you will',"you'll"],['we have been',"we've been"],
  ['they have been',"they've been"],['is not',"isn't"],['are not',"aren't"],['was not',"wasn't"],['were not',"weren't"]
];
const formal = [['a lot of','many'],['a bunch of','several'],['get in touch with','contact'],['look into','examine'],
  ['find out','determine'],['right away','promptly'],['make sure','ensure'],['help out','help'],['thanks for','thank you for'],
  ['figure out','determine'],['talk about','discuss'],['bring up','raise'],['keep in mind','consider'],['any info','any information']];
const escapePattern = str => str.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
function compile(entries) {
  const dict = new Map(entries.map(([from,to])=>[from.toLowerCase(),to]));
  const pattern = Array.from(dict.keys()).sort((a,b)=>b.length-a.length).map(escapePattern).join('|');
  return [new RegExp('\\b(?:'+pattern+')\\b','gi'),dict];
}
function preserveCase(match,replacement){
  if(match===match.toUpperCase() && match.length>2) return replacement.toUpperCase();
  return /^[A-Z]/.test(match)?replacement.charAt(0).toUpperCase()+replacement.slice(1):replacement;
}
function substitute(text,[regex,dict]) {
  return text.replace(regex,match=>preserveCase(match,dict.get(match.toLowerCase())));
}
const coreRules=compile(phrases), casualRules=compile(casual), formalRules=compile(formal), shortRules=compile(contractions);
const expandedRules=compile(contractions.filter(([a])=>a!=='it is').map(([a,b])=>[b,a]).concat([["that's","that is"],["I'm","I am"],["we've","we have"],["they've","they have"]]));
const protectedText= /(```[\s\S]*?```|`[^`\n]*`|https?:\/\/[^\s<>"”]+|[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}|“[^”\n]*”|"[^"\n]*")/g;
export const wordCount = text => text.trim().split(/\s+/u).filter(Boolean).length;
export function quickRewrite(source,tone='Natural') {
  const saved=[];
  let value=source.trim().replace(protectedText,m=>{saved.push(m);return '\uE100'+(saved.length-1)+'\uE101';});
  // Drop only complete introductory frames, retaining the original sentence's subject.
  value=value.replace(/(^|[.!?]\s+|\n[ \t]*)(?:it (?:is|should be) (?:important|worth|essential|interesting) (?:to note|noting|to mention|to recognize|to remember) that|it should be noted that|it is evident that|it is clear that|it goes without saying that)\s+(\S)/gi,(_,before,first)=>before+first.toUpperCase());
  value=value.replace(/(^|[.!?]\s+|\n[ \t]*)(?:in conclusion|to sum up|to conclude),\s+(\S)/gi,(_,before,first)=>before+first.toUpperCase());
  value=value.replace(/\bthe (?:vast )?majority of\s+/gi,(m,offset,whole)=>{
    const partitive=/^(?:the|these|those|this|that|all|my|your|his|her|its|our|their|us|them|you)\b/i.test(whole.slice(offset+m.length));
    return preserveCase(m,partitive?'most of ':'most ');
  });
  value=substitute(value,coreRules);
  if(tone==='Casual') value=substitute(value,casualRules);
  if(tone==='Professional') value=substitute(substitute(value.replace(/(?<=\w)’(?=\w)/g,"'"),expandedRules),formalRules);
  else value=substitute(value,shortRules);
  value=value.replace(/(^|[.!?]\s+|\n)(also|so),\s+(\S)/gi,(_,pre,link,c)=>pre+link.charAt(0).toUpperCase()+link.slice(1)+' '+c);
  return value.replace(/\uE100(\d+)\uE101/g,(_,i)=>saved[Number(i)]??'').trim();
}
export function chunksForModel(paragraph){
 const sentences=typeof Intl.Segmenter==='function'?[...new Intl.Segmenter('en',{granularity:'sentence'}).segment(paragraph)].map(s=>s.segment.trim()):[paragraph];
 const pieces=[];
 for(const sentence of sentences){
   if(sentence.length<=450){pieces.push(sentence);continue;}
   let chunk='';
   for(const word of sentence.split(/\s+/)){
     if(chunk && (chunk+' '+word).length>440){pieces.push(chunk);chunk='';}
     chunk+=(chunk?' ':'')+word;
   }
   if(chunk)pieces.push(chunk);
 }
 return pieces.filter(Boolean);
}
