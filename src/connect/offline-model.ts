export type TextAudience='organization'|'cohort'|'team';
export interface OfflinePayload {operationId:string;caption:string;audience:TextAudience;expectedGroup:string}
export interface OutboxItem {scope:string;id:string;caption:string;audience:TextAudience;expectedGroup:string;state:'draft'|'pending'|'failed';attempts:number;nextAt:number;createdAt:number;lastError:string}
export const scopeKey=(endpoint:string,user:string,org:string)=>JSON.stringify([endpoint,user,org]);
export const schemaV1=`CREATE TABLE IF NOT EXISTS text_outbox (
 scope TEXT NOT NULL,id TEXT NOT NULL,caption TEXT NOT NULL,audience TEXT NOT NULL,expectedGroup TEXT NOT NULL,
 state TEXT NOT NULL CHECK(state IN ('draft','pending','failed')),attempts INTEGER NOT NULL DEFAULT 0,
 nextAt INTEGER NOT NULL DEFAULT 0,createdAt INTEGER NOT NULL,lastError TEXT NOT NULL DEFAULT '',
 PRIMARY KEY(scope,id));
 CREATE INDEX IF NOT EXISTS outbox_order ON text_outbox(scope,state,nextAt,createdAt);`;
export const insertRow='INSERT OR REPLACE INTO text_outbox (scope,id,caption,audience,expectedGroup,state,attempts,nextAt,createdAt,lastError) VALUES (?,?,?,?,?,?,?,?,?,?)';
export const rowValues=(r:OutboxItem)=>[r.scope,r.id,r.caption,r.audience,r.expectedGroup,r.state,r.attempts,r.nextAt,r.createdAt,r.lastError] as const;
export const listRows='SELECT * FROM text_outbox WHERE scope=? ORDER BY createdAt,id';
export function retryDecision(attempts:number,status:number|undefined,now:number,jitter=0){
  const count=attempts+1,retryable=!status||status===408||status===429||status>=500;
  const retry=retryable&&count<6;
  return {attempts:count,state:retry?'pending' as const:'failed' as const,nextAt:retry?now+Math.min(60000,1000*2**count)+Math.max(0,Math.min(1000,jitter)):0};
}
export function readyItem(rows:OutboxItem[],now:number){
  // FIFO for a scope. A permanent conflict is isolated and awaits explicit action.
  const first=rows.find(row=>row.state==='pending');
  return first&&first.nextAt<=now?first:undefined;
}
export function toPayload(row:OutboxItem):OfflinePayload{return {operationId:row.id,caption:row.caption,audience:row.audience,expectedGroup:row.expectedGroup};}
