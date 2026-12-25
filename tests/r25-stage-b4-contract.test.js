import test from 'node:test';
import assert from 'node:assert/strict';
import { getSafeTopParticipants, resolveHistoricalAuthor, createSafePolling } from '../src/services/r25SafeReadService.js';
test('safe top exposes derived state only', async()=>{let call;const client={rpc:async(...a)=>{call=a;return{data:[{id:'b',username:'B',messages_count:3,activity_score:3,presence_state:'ACTIVE_NOW',last_seen_at:'secret'}],error:null}}};const rows=await getSafeTopParticipants(client,'a');assert.equal(call[0],'r25_safe_top_participants');assert.equal(rows[0].presenceState,'ACTIVE_NOW');assert.equal('last_seen_at' in rows[0],false);});
test('historical blocked author is unavailable',async()=>{const client={rpc:async()=>({data:[],error:null})};assert.deepEqual(await resolveHistoricalAuthor(client,'a','b'),{id:'b',name:'Usuario no disponible',avatar:null,available:false});});
test('polling cleans up',async()=>{let calls=0;const stop=createSafePolling(async()=>{calls++;},1000);await new Promise(r=>setTimeout(r,10));stop();const before=calls;await new Promise(r=>setTimeout(r,10));assert.equal(calls,before);});
