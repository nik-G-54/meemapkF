// In-memory, allowlisted operational counters only. Never collect IDs, tokens,
// captions, organization names, request URLs, device identifiers or raw errors.
const kinds=['render_failure','http_failure','network_failure','offline_retry'] as const;
export type DiagnosticKind=typeof kinds[number];
const counters:Record<DiagnosticKind,number>={render_failure:0,http_failure:0,network_failure:0,offline_retry:0};
export function recordDiagnostic(kind:DiagnosticKind){if(kinds.includes(kind))counters[kind]=Math.min(1000000,counters[kind]+1);}
export function diagnosticSummary(){return {...counters};}
