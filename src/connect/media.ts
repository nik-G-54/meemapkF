// Compact labels for even tiny files; upload validation uses exact bytes.
export function formatMediaSize(bytes:number):string {
  if(!Number.isFinite(bytes)||bytes<=0)return 'Size unavailable';
  if(bytes<1024)return bytes+' B';
  if(bytes<1024*1024)return Math.round(bytes/1024)+' KB';
  return (bytes/1048576).toFixed(1)+' MB';
}
