import type { TextStylePreset } from '../../constants/media';

export interface Transform { x:number; y:number; scale:number; rotation:number }
type Movable =
  | {type:'text';content:string;style:TextStylePreset}
  | {type:'emoji'|'image';content:string}
  | {type:'gif';content:string;attribution?:string;sourceUrl?:string}
  | {type:'shape';shape:'rect'|'circle'|'arrow';color:string};
export type MovableLayer=Movable & {id:string;transform:Transform};
export type Layer=MovableLayer | {id:string;type:'path';d:string;color:string;width:number};
export interface EditorDocument {baseImage?:string;layers:Layer[]}
export interface History {past:EditorDocument[];present:EditorDocument;future:EditorDocument[]}
const LIMIT=40;
export const MIN_LAYER_SCALE=0.35,MAX_LAYER_SCALE=4;
export const initialHistory=():History=>({past:[],present:{layers:[]},future:[]});
export const commit=(h:History,next:EditorDocument):History=>next===h.present?h:{present:next,past:[...h.past.slice(-(LIMIT-1)),h.present],future:[]};
export const undo=(h:History):History=>h.past.length?{past:h.past.slice(0,-1),present:h.past[h.past.length-1],future:[h.present,...h.future]}:h;
export const redo=(h:History):History=>h.future.length?{past:[...h.past,h.present],present:h.future[0],future:h.future.slice(1)}:h;
export const addLayer=(h:History,layer:Layer):History=>commit(h,{...h.present,layers:[...h.present.layers,layer]});
export const deleteLayer=(h:History,id:string):History=>h.present.layers.some(l=>l.id===id)?commit(h,{...h.present,layers:h.present.layers.filter(l=>l.id!==id)}):h;
export const updateLayer=(h:History,id:string,update:(layer:Layer)=>Layer):History=>{
  const previous=h.present.layers.find(l=>l.id===id);
  if(!previous)return h;
  const changed=update(previous);
  return changed===previous?h:commit(h,{...h.present,layers:h.present.layers.map(l=>l.id===id?changed:l)});
};
export const transformLayer=(h:History,id:string,transform:Transform):History=>updateLayer(h,id,l=>l.type==='path'||Object.keys(transform).every(k=>l.transform[k as keyof Transform]===transform[k as keyof Transform])?l:{...l,transform});
// Apply a relative step against the latest document, so rapid taps and undo
// cannot use a stale scale or accidentally change rotation/position.
export const resizeLayer=(h:History,id:string,delta:number):History=>updateLayer(h,id,l=>{
  if(l.type==='path'||!Number.isFinite(delta))return l;
  const scale=Math.max(MIN_LAYER_SCALE,Math.min(MAX_LAYER_SCALE,Math.round((l.transform.scale+delta)*100)/100));
  return scale===l.transform.scale?l:{...l,transform:{...l.transform,scale}};
});
export const moveLayer=(h:History,id:string,direction:'front'|'back'):History=>{
  const layers=h.present.layers,index=layers.findIndex(l=>l.id===id);
  if(index<0||index===(direction==='front'?layers.length-1:0))return h;
  const rest=layers.filter(l=>l.id!==id);
  return commit(h,{...h.present,layers:direction==='front'?[...rest,layers[index]]:[layers[index],...rest]});
};
export const startTransform=(width:number,height:number):Transform=>({x:Math.max(0,width/2-40),y:Math.max(0,height/2-40),scale:1,rotation:0});
export const layerName=(layer:Layer)=>layer.type==='text'?layer.content:layer.type==='emoji'?layer.content:layer.type==='image'?'Image':layer.type==='gif'?'GIF sticker':layer.type==='shape'?layer.shape:'Drawing';
