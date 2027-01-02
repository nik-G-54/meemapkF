import type { OutboxItem } from './offline-model';
const rows=new Map<string,OutboxItem>();
const key=(scope:string,id:string)=>JSON.stringify([scope,id]);
export const storage={
  list:async(scope:string)=>[...rows.values()].filter(r=>r.scope===scope).sort((a,b)=>a.createdAt-b.createdAt||a.id.localeCompare(b.id)),
  put:async(row:OutboxItem,consumeDraft=false)=>{if(row.state!=='draft'&&!rows.has(key(row.scope,row.id))&&(await storage.list(row.scope)).filter(r=>r.state!=='draft').length>=50)throw new Error('Outbox is full. Resolve existing updates first.');rows.set(key(row.scope,row.id),row);if(consumeDraft&&row.state==='pending')rows.delete(key(row.scope,'draft'));},
  remove:async(scope:string,id:string)=>{rows.delete(key(scope,id));},
};
