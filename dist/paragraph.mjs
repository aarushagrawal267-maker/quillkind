import {passages} from './revision.mjs';
import {wordCount,quickRewrite} from './engine.mjs';

// Group neighboring sentences, keeping layout, references and quoted text
// outside the language model. Bound the context for smaller devices.
export function blocks(text) {
  const parts = passages(text);
  const grouped = [];
  let current = '';
  const flush = () => {
    if (current) grouped.push({source:current});
    current = '';
  };
  for (let i = 0; i < parts.length; ++i) {
    const {source,literal} = parts[i];
    if (source) {
      current += source;
      continue;
    }
    const next = parts[i+1]?.source;
    if (current && next && /^[ \t]+$/.test(literal)
        && current.length + next.length < 1100 && wordCount(current+' '+next) <= 170) {
      current += literal;
    } else {
      flush();
      grouped.push({literal});
    }
  }
  flush();
  return grouped;
}

const numeric = /(?:[$£€₹]|[+-])?\d+(?:[.,:/-]\d+)*(?:%|[a-z]+)?/gi;
const dates = /\b(?:January|February|March|April|May|June|July|August|September|October|November|December|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)\b/g;
const implicitNegative = /\b(?:too (?:few|little|low)|lack\w*|insufficient|inadequate|unable|un(?:used|sold|paid|available|able|likely|necessary|certain|successful|wanted|known|finished|clear)|fail\w*|rarely|hardly|avoid\w*|prevent\w*|reduce\w*)\b/i;
const negative = /\b(?:no|not|never|neither|without|cannot|none|nothing|nobody|nowhere|unable|failed to)\b|n['’]t\b/i;
const hedge = /\b(?:may|might|could|can|possibly|perhaps|potential|potentially|suggests?|appears?|seems?|likely|unlikely|sometimes|possible|tends? to|estimated)\b/i;
const required = /\b(?:must|required|mandatory|have to|has to|need to|needs to)\b/i;
const person = /\b(?:I|my|me|mine|myself|we|our|ourselves|ours)\b/i;
const subject = /\b(?:you|your|yours|yourself)\b/i;
const key = s => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const facts = (s,re) => (s.match(re)||[]).sort().join('|');
const common = new Set('about after again against also always among another before being between both cause could different during every example first following further furthermore general given have having help however important including into large many might more much other over people play plays provide provides result results several should significant significantly some such take that their them these they this those through today used using very when where which while will with without would'.split(' '));
const roots = s => key(s).split(' ').filter(w=>w.length>=4&&!common.has(w)).map(w=>w.replace(/(?:ing|ed|es|s)$/,'').slice(0,5));

function properNames(s) {
  const names = new Set(s.match(/\b(?:[A-Z]{2,}\w*|[a-zA-Z]+[a-z][A-Z]\w*)\b/g));
  for (const m of s.matchAll(/(?:[\p{L}\p{N},]\s+)([A-Z][\p{L}'’-]{1,})/gu)) {
    if (m[1]!=='However') names.add(m[1].replace(/['’]s$/,''));
  }
  return names;
}

// These checks catch common omissions. They are not a semantic equivalence test.
export function check(source, text, tone='Natural') {
  if (!text || key(source)===key(text)) return 'Use fresh wording.';
  if (/[\u0000-\u0008\u200b-\u200f\u202a-\u202e\ufeff\ufffd]|https?:\/\/|www\.|<\||\*\*|^\s*[-#*]\s|["“”]/m.test(text)
    || /^(?:the (?:original |provided )?(?:text|passage|paragraph|author) (?:is|shows|says|explains|discusses|describes|suggests|emphasizes|highlights|focuses|tells)|sure[,!]|here(?:['’]s| is| you)|rewrite:|rewritten|in summary|as an AI|of course[,!])/i.test(text))
    return 'Give the rewritten prose alone.';
  if ((/[.!?]$/.test(source)&&!/[.!?]$/.test(text))||source.endsWith('?')!==text.endsWith('?'))
    return 'Write complete sentences.';
  if (facts(source,numeric)!==facts(text,numeric)||facts(source,dates)!==facts(text,dates))
    return 'Copy all numbers, units and dates exactly.';
  if(/\b(?:only if|unless|provided that|as long as|if)\b/i.test(source)
      &&!/\b(?:if|unless|provided|when|in case|as long as|should)\b/i.test(text))
    return 'Keep the conditions that limit the claim.';
  if(/\b(?:must not|may not|might not|should not|cannot|can['’]t|won['’]t|never)\b/i.test(source)
      &&!negative.test(text))return 'Keep explicit negative statements.';
  const calendar=s=>s.replace(/\bacademic year\b/gi,'school year').toLowerCase();
  const periods=/\b(?:school|fiscal|financial|calendar|tax|previous|following|next|last|new|current) (?:day|week|month|quarter|year)s?\b/g;
  if(facts(calendar(source),periods)!==facts(calendar(text),periods))return 'Keep calendar terms and time periods precise.';
  for(const name of properNames(source)) if(!text.includes(name)) return 'Keep every original name and acronym.';
  for(const name of properNames(text)) if(!source.includes(name)) return 'Do not introduce names or abbreviations.';
  if ((negative.test(source)&&!negative.test(text)&&!implicitNegative.test(text))
    || (negative.test(text)&&!negative.test(source)&&!implicitNegative.test(source))
    || (hedge.test(source)&&!hedge.test(text))
    || (required.test(source)&&!required.test(text))) return 'Keep the original negatives, uncertainty and requirements.';
  if (person.test(source)!==person.test(text) || (tone!=='Casual'&&subject.test(text)&&!subject.test(source)))
    return 'Use the original point of view and pronouns.';
  const ratio = wordCount(text)/Math.max(1,wordCount(source));
  if (ratio < .60 || ratio > 1.5) return 'Stay close to the original length and include every detail.';
  const words = key(text).split(' ');
  const seen = new Set();
  for(let i=5;i<words.length;i++){
    const phrase=words.slice(i-5,i+1).join(' ');
    if(seen.has(phrase)&&!key(source).includes(phrase))return 'Avoid repeating sentences.';
    seen.add(phrase);
  }
  const vocabulary = new Set(roots(text));
  for(const sentence of source.split(/(?<=[.!?])\s+/)) {
    const terms = [...new Set(roots(sentence))];
    if(terms.length>=4 && terms.filter(w=>vocabulary.has(w)).length < Math.ceil(terms.length*.14))
      return 'Keep the key terms and information from each sentence.';
  }
  return '';
}

const cut = typeof Intl.Segmenter==='function' ? new Intl.Segmenter('en',{granularity:'sentence'}) : null;
function split(text){
  return cut ? Array.from(cut.segment(text),slice=>slice.segment.trim()) : text.split(/(?<=[.!?])\s+/);
}

// Find non-crossing pairs when a draft merges or splits sentences. Apply
// strong local similarity checks as well as the usual whole-passage checks.
function recover(source, attempts, tone){
  const original=split(source);
  if(original.length<2)return {text:source,count:0};
  const options=original.map(()=>[]);
  for (const attempt of attempts){
    const candidate=split(attempt);
    if(candidate.length>original.length*2+2)continue;
    const bank=original.map(line=>new Set(roots(line)));
    const pairs=original.map((line,i)=>{
      const a=bank[i];
      return candidate.map((sentence,j)=>{
        if(a.size<2||Math.abs(i-j)>3)return 0;
        const b=new Set(roots(sentence));
        const same=[...a].filter(w=>b.has(w)).length;
        const score=(2*same)/(a.size+b.size);
        if(same<2 || score<.36 || check(line,sentence,tone))return 0;
        // Skip combined sentences that would repeat a neighboring claim.
        for(const other of [bank[i-1],bank[i+1]]) {
          if(!other)continue;
          const unique=[...other].filter(w=>!a.has(w));
          const extras=unique.filter(w=>b.has(w));
          if(extras.length>=2&&extras.length>=unique.length*.5)return 0;
        }
        return score;
      });
    });
    const scores=Array.from({length:original.length+1},()=>new Float32Array(candidate.length+1));
    for(let i=1;i<=original.length;i++)for(let j=1;j<=candidate.length;j++)
      scores[i][j]=Math.max(scores[i-1][j],scores[i][j-1],scores[i-1][j-1]+pairs[i-1][j-1]);
    let i=original.length,j=candidate.length;
    while(i&&j){
      if(scores[i][j]===scores[i-1][j])i--;
      else if(scores[i][j]===scores[i][j-1])j--;
      else {
        options[i-1].push({line:candidate[j-1],score:pairs[i-1][j-1]});
        i--;j--;
      }
    }
  }
  const count=options.filter(list=>list.length).length;
  const text=original.map((line,i)=>options[i].sort((a,b)=>b.score-a.score)[0]?.line||line).join(' ');
  return count&&!check(source,text,tone)?{text,count}:{text:source,count:0};
}

function polish(draft,tone){
  let text=draft.trim().replace(/\s+/g,' ');
  if(tone==='Casual')return text;
  return text
    .replace(/^(?:So,? |Well, |In simple terms, |To put it simply, |In other words, )([a-z])/,(_,letter)=>letter.toUpperCase())
    .replace(/\b(?:really|very) (important|tricky|useful|helpful|hard|difficult|good)\b/gi,'$1')
    .replace(/\bfolks\b/g,'people')
    .replace(/\bgotta\b/g,'have to')
    .replace(/\bfor the purpose of\b/g,'for')
    .replace(/\bin order to\b/g,'to');
}

const styles = {
  Natural:"natural, everyday English with contractions",
  Casual:"friendly, conversational English, using contractions and an easy rhythm",
  Professional:"clear, precise English for a busy colleague, without buzzwords"
};

export async function rewriteParagraphs(input, tone, signal, progress, generate) {
  const segments = blocks(input);
  const notes=new Set();
  const total = segments.filter(p=>p.source).length;
  let changed=0, partial=0, index=0, output='';
  for(const part of segments){
    if(!part.source) {output+=part.literal;continue;}
    ++index;
    const source=part.source;
    const info='Passage '+index+' of '+total;
    let issue='', accepted='';
    const attempts=[];
    for(let pass=0;pass<2;pass++){
      signal.throwIfAborted();
      const instructions = pass===0 && tone==='Casual'
        ? "Explain the passage to a friend in plain, conversational English. Get straight to the point. Use contractions, short sentences and the occasional question where it fits. Keep all facts, names, numbers and conditions. Do not claim personal experiences, add details or summarize. Return only the new wording."
        : pass===0
        ? 'Rewrite each sentence in '+styles[tone]+'. Write like a person who knows the subject. Use concrete verbs and a mix of short and long sentences. Keep all details, names, numbers, conditions, caveats and pronouns. No new ideas, no direct address, no summary. Output only the rewritten paragraph.'
        : 'Rephrase each of these '+split(source).length+' sentences in '+styles[tone]+'. Match each original sentence with one new sentence in the same order. Keep all names, numbers and details. '+issue+' Return just the revised paragraph.';
      const label=info+(pass?' · Second pass':'');
      progress(label+'…');
      const draft = await generate(source,instructions,signal,progress,label,pass);
      const text = polish(draft,tone);
      signal.throwIfAborted();
      attempts.push(text);
      issue=check(source,text,tone);
      if(!issue){accepted=text;changed++;break;}
    }
    if(!accepted) {
      const match=recover(source,attempts,tone);
      if(match.count){accepted=match.text;partial++;}
      else {
        const simple=quickRewrite(source,tone);
        if(!check(source,simple)){accepted=simple;partial++;}
        else notes.add(issue);
      }
    }
    output+=accepted||source;
  }
  return {output,changed,partial,total,notes:[...notes]};
}
