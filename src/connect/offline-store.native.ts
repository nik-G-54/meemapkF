import * as SQLite from 'expo-sqlite';
import { insertRow,listRows,rowValues,schemaV1,type OutboxItem } from './offline-model';
let opening:Promise<SQLite.SQLiteDatabase>|undefined;
async function db(){
  if(!opening)opening=(async()=>{
    const handle=await SQLite.openDatabaseAsync('meem-offline-v1.db');
    try{
      await handle.execAsync('PRAGMA journal_mode = WAL;');
      const row=await handle.getFirstAsync<{user_version:number}>('PRAGMA user_version');
      if((row?.user_version??0)>1)throw new Error('Local database version is unsupported');
      await handle.withExclusiveTransactionAsync(async tx=>{await tx.execAsync(schemaV1);await tx.execAsync('PRAGMA user_version = 1;');});
      return handle;
    }catch(e){await handle.closeAsync();throw e;}
  })().catch(e=>{opening=undefined;throw e;});
  return opening;
}
export const storage={
  list:async(scope:string)=>(await db()).getAllAsync<OutboxItem>(listRows,scope),
  put:async(row:OutboxItem,consumeDraft=false)=>{await (await db()).withExclusiveTransactionAsync(async tx=>{
    const count=await tx.getFirstAsync<{n:number}>('SELECT COUNT(*) AS n FROM text_outbox WHERE scope=? AND state<>? ',row.scope,'draft');
    if(row.state!=='draft'&&(count?.n??0)>=50&&!await tx.getFirstAsync('SELECT id FROM text_outbox WHERE scope=? AND id=?',row.scope,row.id))throw new Error('Outbox is full. Resolve existing updates first.');
    await tx.runAsync(insertRow,...rowValues(row));
    if(consumeDraft&&row.state==='pending')await tx.runAsync("DELETE FROM text_outbox WHERE scope=? AND id='draft'",row.scope);
  });},
  remove:async(scope:string,id:string)=>{await (await db()).runAsync('DELETE FROM text_outbox WHERE scope=? AND id=?',scope,id);},
};
