import test from 'node:test';
import assert from 'node:assert/strict';
import {validateWater} from '../water.js';

test('Su kayıtları gerçek tarih ve ml sınırlarıyla doğrulanır',()=>{
 assert.deepEqual(validateWater({'2026-12-09':750,'2024-02-29':0}),{'2026-12-09':750,'2024-02-29':0});
 for(const bad of [null,[],{'2026-02-30':250},{'2026-12-09':-1},{'2026-12-09':20001},{'2026-12-09':1.5},{'2026-12-09':'250'}]){
  assert.throws(()=>validateWater(bad));
 }
});
