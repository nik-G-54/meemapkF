import {describe,it,expect} from '@jest/globals';
import {diagnosticSummary,recordDiagnostic} from '../src/connect/diagnostics';
describe('privacy safe diagnostics',()=>{
 it('stores allowlisted counters not request data',()=>{
  const prior=diagnosticSummary();recordDiagnostic('render_failure');recordDiagnostic('network_failure');
  const next=diagnosticSummary();expect(next.render_failure).toBe(prior.render_failure+1);expect(next.network_failure).toBe(prior.network_failure+1);
  expect(Object.keys(next).sort()).toEqual(['http_failure','network_failure','offline_retry','render_failure']);
 });
});
