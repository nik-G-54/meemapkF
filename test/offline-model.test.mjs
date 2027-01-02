import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {scopeKey,schemaV1,insertRow,rowValues,listRows,retryDecision,readyItem,toPayload} from '../src/connect/offline-model.ts';
const scope=scopeKey('http://localhost','a','org'),other=scopeKey('http://localhost','b','org');
const row={scope,id:'op-one',caption:'own text',audience:'team',expectedGroup:'A',state:'pending',attempts:0,nextAt:0,createdAt:1,lastError:''};
test('SQLite migration and outbox SQL persist across close/reopen and isolate account',()=>{
  const dir=mkdtempSync(join(tmpdir(),'meem-sqlite-'));try{
    const file=join(dir,'db.sqlite');let db=new DatabaseSync(file);db.exec(schemaV1);db.exec(schemaV1);db.prepare(insertRow).run(...rowValues(row));db.close();
    db=new DatabaseSync(file);assert.deepEqual({...db.prepare(listRows).get(scope)},row);assert.equal(db.prepare(listRows).all(other).length,0);
    db.exec('BEGIN');db.prepare(insertRow).run(...rowValues({...row,caption:'edit'}));db.exec('ROLLBACK');assert.equal(db.prepare(listRows).get(scope).caption,'own text');db.close();
  }finally{rmSync(dir,{recursive:true,force:true});}
});
test('retry uses capped backoff, conflicts and permanent failures do not loop',()=>{
 assert.deepEqual(retryDecision(0,503,10),{attempts:1,state:'pending',nextAt:2010});
 assert.equal(retryDecision(0,409,10).state,'failed');assert.equal(retryDecision(5,503,10).state,'failed');
 assert.equal(readyItem([{...row,nextAt:100}],99),undefined);assert.equal(readyItem([{...row,state:'failed'},row],100).id,row.id);
 assert.deepEqual(toPayload(row),{operationId:'op-one',caption:'own text',audience:'team',expectedGroup:'A'});
});
