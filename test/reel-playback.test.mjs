import test from 'node:test';
import assert from 'node:assert/strict';
import {visibleReelIndex,canMountReelPlayer} from '../src/connect/reel-playback.ts';
test('only an at-least-80%-visible page becomes active',()=>{
  assert.equal(visibleReelIndex(0,600,4),0);
  assert.equal(visibleReelIndex(120,600,4),0);
  assert.equal(visibleReelIndex(121,600,4),null);
  assert.equal(visibleReelIndex(300,600,4),null);
  assert.equal(visibleReelIndex(481,600,4),1);
  assert.equal(visibleReelIndex(600,600,4),1);
  assert.equal(visibleReelIndex(1800,600,4),3);
  for(const [offset,height,count] of [[NaN,600,4],[0,0,4],[2400,600,4],[0,600,0],[-400,600,4]])assert.equal(visibleReelIndex(offset,height,count),null);
});
test('at most one player can mount, and focus/background/access changes dismount every player',()=>{
  for(const offset of [0,100,300,600,670,899,1200]){
    const selected=visibleReelIndex(offset,600,3);
    const mounted=[0,1,2].filter(index=>canMountReelPlayer(index,selected,true,true,true));
    assert.equal(mounted.length,selected===null?0:1);
    for(const gates of [[false,true,true],[true,false,true],[true,true,false]])assert.equal([0,1,2].filter(index=>canMountReelPlayer(index,selected,...gates)).length,0);
  }
});
