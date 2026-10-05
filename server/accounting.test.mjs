import {test} from 'node:test';import assert from 'node:assert/strict';import {accounting,estimateUsd} from './accounting.mjs';
test('custos desconhecidos ficam reservados; estimativa nunca é fatura confirmada',()=>{
 const model='gpt-image-2.5-flare-2026-09-08',usage={input_tokens_details:{text_tokens:330,image_tokens:0},output_tokens:120};assert.equal(estimateUsd(model,usage),0.00525);assert.equal(estimateUsd('unknown',usage),null);assert.equal(estimateUsd(model,{}),null);
 const costs=accounting({a:{status:'succeeded',model,usage,reservedUsd:.5},b:{status:'unknown',reservedUsd:.5},c:{status:'failed',reservedUsd:1},d:{status:'succeeded',reservedUsd:.5,confirmedUsd:.02}},5);
 assert.equal(costs.reservedUsd,1.5);assert.equal(costs.estimatedUsd,.00525);assert.equal(costs.confirmedUsd,null);assert.equal(costs.confirmedSubtotalUsd,.02);assert.ok(Math.abs(costs.availableUsd-3.47475)<1e-8);
});
