import {strict as assert} from 'node:assert';
import {test} from 'node:test';
import {blocks,check,rewriteParagraphs} from './dist/paragraph.mjs';

test('sentence grouping respects paragraph and protected text boundaries',()=>{
 const original = '# A Title\n\nTrees grow in cities. They cool streets.\n- More plants need more water.\n“Keep this quote.” Read it at https://test.example.\n```\nconst value=1\n```';
 const parts = blocks(original);
 assert.equal(parts.map(p=>p.source??p.literal).join(''),original);
 assert.deepEqual(parts.filter(p=>p.source).map(p=>p.source),['Trees grow in cities. They cool streets.', 'More plants need more water.']);
});
test('long passages are bounded and lossless',()=>{
 const text='Street lights stayed on until noon. '.repeat(320).trim();
 const parts=blocks(text);
 assert.equal(parts.map(p=>p.source??p.literal).join(''),text);
 assert.ok(parts.filter(p=>p.source).every(p=>p.source.length<=1100 && p.source.split(' ').length<=170));
});
const text='The train from Delhi may not leave until 9:30 on Friday.';
const good='The train from Delhi might not depart until 9:30 on Friday.';
test('different wording with retained facts is accepted',()=>assert.equal(check(text,good),''));
for(const [name,change] of Object.entries({
 time:['9:30','9:35'],place:['Delhi','Pune'],day:['Friday','Saturday'],negation:['not ',''],hedge:['might not','will not']
}))test('reject changed '+name,()=>assert.ok(check(text,good.replace(...change))));
test('reject omitted sentence',()=>assert.ok(check('The house had a leak in the roof. The neighbors grew cucumbers in their garden.', 'The roof of the house had sprung a leak after a few weeks.')));
test('retry, then retain a rejected passage',async()=>{
 const replies=[good.replace('Delhi','Paris'),good,good.replace('Friday','Monday'),good.replace('9:30','3:40')];
 const r=await rewriteParagraphs(text+'\n\n'+text,'Natural',new AbortController().signal,()=>{},async()=>replies.shift());
 assert.equal(r.output,good+'\n\n'+text);
 assert.equal(r.changed,1);assert.equal(r.total,2);assert.equal(replies.length,0);
});
test('canceled job never starts generation',async()=>{
 const a=new AbortController();a.abort();
 await assert.rejects(rewriteParagraphs(text,'Natural',a.signal,()=>{},async()=>{throw Error('should not run');}),{name:'AbortError'});
});
test('recover a safe sentence without retaining a conflicting date', async()=>{
 const a='The volunteers collected old books at the library. The truck may arrive at 9:30 on Friday.';
 const b='The volunteers gathered old books at the library. The truck may arrive at 9:30 on Monday.';
 const r=await rewriteParagraphs(a,'Professional',new AbortController().signal,()=>{},async()=>b);
 assert.equal(r.output,'The volunteers gathered old books at the library. The truck may arrive at 9:30 on Friday.');
 assert.equal(r.partial,1);
});
test('keep a financial year distinct from a new year',()=>{
 assert.ok(check('The company files its reports at the end of the financial year.','The company sends reports at the end of the new year.'));
});
test('decline a change of viewpoint',()=>{
 assert.ok(check('The company files its reports before lunch.','We file our company reports before lunch.'));
});
test('prevent changed percentages or units',()=>{
 assert.ok(check('The price of coffee rose 7% in March.','In March the price of coffee went up by 7.'));
 assert.ok(check('The box must weigh 7kg at most.','The box must be no heavier than 7lb.'));
});
test('do not generate from headings and direct quotes', async()=>{
 const input='# Visiting hours\n\n“Call on Wednesday.”';
 const r=await rewriteParagraphs(input,'Casual',new AbortController().signal,()=>{},()=>assert.fail());
 assert.equal(r.output,input);assert.equal(r.total,0);
});
test('recover independent sentences around a merged pair while preserving a date',async()=>{
 const a='A repair team inspected the roof on Friday. The volunteers collected old books at the library. The volunteers cleaned the entrance. The gardener trimmed the rose bushes.';
 const b='The team checked the roof on Thursday. The volunteers collected old books at the library and cleaned the entrance. The gardener pruned the rose bushes.';
 const r=await rewriteParagraphs(a,'Professional',new AbortController().signal,()=>{},async()=>b);
 assert.equal(r.output,'A repair team inspected the roof on Friday. The volunteers collected old books at the library. The volunteers cleaned the entrance. The gardener pruned the rose bushes.');
 assert.equal(r.partial,1);
});
test('retain conditional language and no invented last week',()=>{
 assert.ok(check('The manager will open the road if the inspection passes.','The manager will open the road after the inspection.'));
 assert.ok(check('A repair team inspected the roof.','Last week a repair team examined the roof.'));
});
test('recover an edit even when the model cannot provide a safe alternative',async()=>{
 const r=await rewriteParagraphs('The team meets on a daily basis to review the outstanding work.','Natural',new AbortController().signal,()=>{},async()=>'In June, a different crew met twice.');
 assert.equal(r.output,'The team meets every day to review the outstanding work.');
 assert.equal(r.partial,1);
});

test('only casual permits addressing the reader without changing authorship',()=>{
 const a='A visitor can check the map at the door.';
 const b='You can check the map at the door.';
 assert.equal(check(a,b,'Casual'),'');
 assert.ok(check(a,b,'Natural'));
 assert.ok(check(a,'I checked the map at the door.','Casual'));
});
