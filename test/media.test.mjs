import test from 'node:test';
import assert from 'node:assert/strict';
import {formatMeasuredDuration,formatVideoDuration,automaticCoverMs} from '../src/connect/media.ts';
test('missing metadata never pretends to be a zero length clip',()=>{
  for(const ms of [undefined,0,NaN,-1])assert.equal(formatMeasuredDuration(ms),'');
  assert.equal(formatVideoDuration(0),'0:00');assert.equal(formatMeasuredDuration(4000),'0:04');
  assert.equal(formatMeasuredDuration(65000),'1:05');
});
test('local automatic cover uses the same bounded timestamp as the backend',()=>{
  assert.equal(automaticCoverMs(4000),400);assert.equal(automaticCoverMs(60000),600);
  assert.equal(automaticCoverMs(100),0);
});
