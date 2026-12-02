import test from 'node:test';
import assert from 'node:assert/strict';
import {chartScale,comparePeriods,validateWeights,weightComparison} from '../history-view.js';

test('Grafik tüketim ve değişen günlük hedefleri aynı ölçekte gösterir',()=>{
 assert.equal(chartScale([{calories:2100,target:1800},{calories:1400,target:3200}]),4000);
 assert.equal(chartScale([{calories:2700,target:2000}]),4000);
 assert.equal(chartScale([{calories:null,target:null}]),1000);
});

test('Dönemler çakışmaz ve sıfır kalorili kayıt ortalamaya katılır',()=>{
 const entry=kcal=>({grams:100,kcal});
 const days={
  '2026-10-30':{target:2000,entries:[entry(1800)]},
  '2026-10-31':{target:2000,entries:[entry(0)]},
  '2026-11-06':{target:2000,entries:[entry(2200)]}
 };
 const period=comparePeriods('2026-11-06',days,7);
 assert.equal(period.start,'2026-10-31');
 assert.equal(period.previousEnd,'2026-10-30');
 assert.equal(period.present.logged,2);
 assert.equal(period.present.within,1);
 assert.equal(period.total,2200);
 assert.equal(period.difference,-700);
 assert.equal(comparePeriods('2026-11-06',{},30).difference,null);
});

test('Kilo farkı ve kalori ortalaması ilk ve son ölçüm arasını kapsar',()=>{
 const days={
  '2026-10-31':{target:2000,entries:[{kcal:900}]},
  '2026-11-01':{target:2000,entries:[{kcal:0}]},
  '2026-11-03':{target:2000,entries:[{kcal:2000}]}
 };
 const current=comparePeriods('2026-11-06',days,7).current;
 const result=weightComparison(current,{'2026-11-01':75.3,'2026-11-04':74.9});
 assert.equal(result.change,-0.4);
 assert.equal(result.average,1000);
 assert.equal(result.logged,2);
 assert.equal(result.count,4);
 assert.equal(result.series[2].weight,null);
 assert.equal(weightComparison(current,{'2026-11-01':75.3}).change,null);
 assert.equal(weightComparison(current,{'2026-11-04':75.3,'2026-11-05':75.3}).average,null);
});

test('Kilo kayıtlarında tarih ve ölçüm doğrulanır',()=>{
 assert.doesNotThrow(()=>validateWeights({'2026-02-28':75.3}));
 for(const invalid of [null,[],{'2026-02-30':75.3},{'2026-02-28':'75.3'},{'2026-02-28':75.34}])
  assert.throws(()=>validateWeights(invalid),/Kilo kaydı/);
});
