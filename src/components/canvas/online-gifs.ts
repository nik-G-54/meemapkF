// GIPHY requires client-side requests, original search terms and media URLs.
// A demo client API key is intentionally public (never put private tokens here).
export const GIPHY_KEY=process.env.EXPO_PUBLIC_GIPHY_API_KEY?.trim()||'';
export const GIPHY_MARK='https://giphy.com/static/img/icons/apple-touch-icon-180px.png';
export interface OnlineGif {id:string;title:string;uri:string;preview:string;attribution:string;sourceUrl:string}
const getSafeGifUrl=(value:unknown)=>{
  if(typeof value!=='string')return undefined;
  try{const u=new URL(value);return u.protocol==='https:'&&(u.hostname==='giphy.com'||u.hostname.endsWith('.giphy.com'))?value:undefined;}
  catch{return undefined;}
};
type GiphyRow={id?:string;title?:string;username?:string;source_tld?:string;url?:string;images?:{fixed_height?:{url?:string};fixed_height_small?:{url?:string};downsized?:{url?:string}}};
export function parseOnlineGifs(payload:unknown):OnlineGif[]{
  if(!payload||typeof payload!=='object'||!('data' in payload)||!Array.isArray(payload.data))return [];
  return (payload.data as GiphyRow[]).flatMap(row=>{
    if(!row||typeof row.id!=='string')return [];
    const uri=getSafeGifUrl(row.images?.downsized?.url)||getSafeGifUrl(row.images?.fixed_height?.url);
    const preview=getSafeGifUrl(row.images?.fixed_height_small?.url)||uri;
    const sourceUrl=getSafeGifUrl(row.url);
    if(!uri||!preview||!sourceUrl)return [];
    return [{id:row.id,title:typeof row.title==='string'?row.title:'GIF',uri,preview,sourceUrl,attribution:row.username?'@'+row.username:row.source_tld||'GIPHY'}];
  });
}
export async function searchOnlineGifs(query:string,key=GIPHY_KEY,signal?:AbortSignal,fetcher=fetch):Promise<OnlineGif[]>{
  if(!key)throw new Error('Online GIF search needs a GIPHY beta API key.');
  if(!query.trim()||query.length>100)throw new Error('Enter a search term (1–100 characters).');
  const params=new URLSearchParams({api_key:key,q:query,limit:'12',rating:'g',lang:'en'});
  const response=await fetcher('https://api.giphy.com/v1/gifs/search?'+params.toString(),{signal});
  if(response.status===429)throw new Error('GIF search limit reached. Try again later or use offline GIFs.');
  if(response.status===401||response.status===403)throw new Error('GIPHY key is invalid or needs API access.');
  if(!response.ok)throw new Error('Online GIF search is temporarily unavailable.');
  return parseOnlineGifs(await response.json());
}
