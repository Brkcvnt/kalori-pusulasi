import test from 'node:test';
import assert from 'node:assert/strict';
import {writeRestoredBackup} from '../core.js';

const next={version:1,profile:null,days:{}};
const previous='{"version":1,"days":{"2026-12-16":{"entries":[],"target":null}}}';
function makeStorage(failKey){
 const entries=new Map([['diary',previous]]);
 return {entries, setItem(key,value){
  if(key===failKey)throw new Error('quota');
  entries.set(key,value);
 }};
}
test('Geri yükleme, eski günlüğü kurtarma kopyasında korur',()=>{
 const storage=makeStorage();
 writeRestoredBackup(storage,'diary','recovery',previous,next);
 assert.equal(storage.entries.get('recovery'),previous);
 assert.deepEqual(JSON.parse(storage.entries.get('diary')),next);
});
test('Kurtarma kopyası yazılamazsa mevcut günlük değişmez',()=>{
 const storage=makeStorage('recovery');
 assert.throws(()=>writeRestoredBackup(storage,'diary','recovery',previous,next),/quota/);
 assert.equal(storage.entries.get('diary'),previous);
});
test('Yeni günlük yazılamazsa mevcut günlük ve kurtarma kopyası korunur',()=>{
 const storage=makeStorage('diary');
 assert.throws(()=>writeRestoredBackup(storage,'diary','recovery',previous,next),/quota/);
 assert.equal(storage.entries.get('diary'),previous);
 assert.equal(storage.entries.get('recovery'),previous);
});
