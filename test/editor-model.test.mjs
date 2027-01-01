import test from 'node:test';
import assert from 'node:assert/strict';
import {initialHistory,commit,undo,redo,addLayer,deleteLayer,transformLayer,moveLayer,startTransform} from '../src/components/canvas/editor-model.ts';
const emoji={id:'emoji',type:'emoji',content:'🔥',transform:startTransform(300,375)};
const stroke={id:'stroke',type:'path',d:'M0,0 L5,8',color:'#fff',width:4};
test('undo follows action chronology, not layer type',()=>{
  let h=addLayer(addLayer(initialHistory(),stroke),emoji);
  h=transformLayer(h,'emoji',{...emoji.transform,x:100});
  h=undo(h);assert.equal(h.present.layers[1].transform.x,emoji.transform.x);
  h=undo(h);assert.deepEqual(h.present.layers,[stroke]);
  h=redo(h);assert.deepEqual(h.present.layers,[stroke,emoji]);
  h=redo(h);assert.equal(h.present.layers[1].transform.x,100);
});
test('delete and ordering are undoable; new edits invalidate redo',()=>{
  let h=addLayer(addLayer(initialHistory(),stroke),emoji);
  h=moveLayer(h,'emoji','back');assert.equal(h.present.layers[0].id,'emoji');
  h=deleteLayer(h,'emoji');assert.equal(h.present.layers.length,1);
  h=undo(h);assert.equal(h.present.layers[0].id,'emoji');
  h=moveLayer(h,'emoji','front');assert.equal(h.future.length,0);
  assert.equal(h.present.layers[1].id,'emoji');
});
test('base image changes are undoable; history is bounded',()=>{
  let h=initialHistory();
  for(let i=0;i<60;i++)h=commit(h,{layers:[],baseImage:'image-'+i});
  assert.equal(h.past.length,40);assert.equal(undo(h).present.baseImage,'image-58');
});
test('no-op edits do not create artificial history entries',()=>{
  const h=addLayer(initialHistory(),emoji);
  assert.equal(transformLayer(h,'emoji',emoji.transform),h);
  assert.equal(deleteLayer(h,'missing'),h);
  assert.equal(moveLayer(h,'emoji','front'),h);
});

test('explicit size steps preserve position/rotation and are undoable with safe bounds',async()=>{
  const {resizeLayer,MIN_LAYER_SCALE,MAX_LAYER_SCALE}=await import('../src/components/canvas/editor-model.ts');
  let h=addLayer(initialHistory(),emoji);
  h=resizeLayer(h,'emoji',.2);assert.equal(h.present.layers[0].transform.scale,1.2);
  h=resizeLayer(h,'emoji',.2);assert.equal(h.present.layers[0].transform.scale,1.4);
  assert.equal(h.present.layers[0].transform.x,emoji.transform.x);
  assert.equal(undo(h).present.layers[0].transform.scale,1.2);
  h=resizeLayer(h,'emoji',-99);assert.equal(h.present.layers[0].transform.scale,MIN_LAYER_SCALE);
  h=resizeLayer(h,'emoji',99);assert.equal(h.present.layers[0].transform.scale,MAX_LAYER_SCALE);
  assert.equal(resizeLayer(h,'emoji',.2),h);
  assert.equal(resizeLayer(h,'emoji',NaN),h);
});
