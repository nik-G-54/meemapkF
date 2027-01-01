// Compact labels for even tiny files; upload validation uses exact bytes.
export function formatMediaSize(bytes:number):string {
  if(!Number.isFinite(bytes)||bytes<=0)return 'Size unavailable';
  if(bytes<1024)return bytes+' B';
  if(bytes<1024*1024)return Math.round(bytes/1024)+' KB';
  return (bytes/1048576).toFixed(1)+' MB';
}

export function formatVideoDuration(ms?:number):string {
  if(ms===undefined||!Number.isFinite(ms)||ms<0)return '';
  const seconds=Math.floor(ms/1000);
  return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
}
