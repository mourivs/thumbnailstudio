import {test} from 'node:test';
import assert from 'node:assert/strict';
import {composePrompt,validateBrief} from './providers.mjs';
import {referenceStudies} from './reference-studies.mjs';
const base={model:'openai-flare',description:'Uma viagem sem pessoas',title:'Viagem',referenceId:'adventure',attachments:[],generationText:{mode:'without-text',text:''}};
test('receita curada segue a referência escolhida e preserva restrições',()=>{
 const brief=validateBrief({...base,libraryReferenceId:'kmqWy5LTsec',study:{recipe:'UNTRUSTED_OVERRIDE'}});
 const prompt=composePrompt(brief);
 assert.ok(prompt.includes(referenceStudies.kmqWy5LTsec.recipe));
 assert.ok(!prompt.includes(referenceStudies.ebAQfOnD5Vo.recipe));
 assert.ok(!prompt.includes('UNTRUSTED_OVERRIDE'));
 assert.match(prompt,/include no people/);
 assert.match(prompt,/No text, headline/);
 assert.match(prompt,/not a validated reproduction/);
});
test('referência sem estudo continua utilizável sem receita inventada',()=>{
 assert.doesNotMatch(composePrompt(validateBrief({...base,libraryReferenceId:'abcdefghijk'})),/Curated visual recipe/);
 assert.equal(Object.keys(referenceStudies).length,12);
 for(const [id,s] of Object.entries(referenceStudies)){assert.match(id,/^[\w-]{11}$/);assert.ok(s.composition&&s.color&&s.light&&s.finish&&s.typography&&s.adjustments&&s.recipe);}
});
