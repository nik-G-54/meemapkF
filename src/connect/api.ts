import Constants from 'expo-constants';
import {recordDiagnostic} from './diagnostics';
import type {OfflinePayload} from './offline-model';
import { create, isAxiosError } from 'axios';
import {z} from 'zod';
import {feedSchema,loginSchema,sessionSchema,offlineReceiptSchema} from './response-schema';
import { Account, ApiInfo, Comment, LoginResponse, Post, PostDraft, VideoPreviewMetadata } from './types';

const hostUri = Constants.expoConfig?.hostUri;
const host = hostUri?.replace(/^https?:\/\//,'').split(':')[0];
const configured = process.env.EXPO_PUBLIC_API_URL?.trim().replace(/\/+$/, '');
// Deliberately no fallback to the old public production API.
export const API_BASE_URL = configured || `http://${host || 'localhost'}:5000/api/connect`;
const api = create({ baseURL: API_BASE_URL, timeout: 20000 });
let recoverAccess:((token:string)=>Promise<string|null>)|undefined;
export const configureAuthRecovery=(handler:typeof recoverAccess)=>{recoverAccess=handler;};
api.interceptors.response.use(response=>response,async error=>{
  if(isAxiosError(error)&&error.code!=='ERR_CANCELED'){if(!error.response)recordDiagnostic('network_failure');else if(error.response.status>=500)recordDiagnostic('http_failure');}
  if(!isAxiosError(error)||error.response?.status!==401||!error.config||!recoverAccess)throw error;
  const config=error.config as typeof error.config&{meemRetried?:boolean};
  const auth=config.headers.get('Authorization');
  if(typeof auth!=='string'||!auth.startsWith('Bearer ')||config.meemRetried||config.signal?.aborted)throw error;
  const next=await recoverAccess(auth.slice(7));
  if(!next||config.signal?.aborted)throw error;
  // Multipart streams cannot safely be replayed automatically.
  if(typeof FormData!=='undefined'&&config.data instanceof FormData)
    throw new ApiError('Session renewed. Please publish your media again.',409);
  config.meemRetried=true;config.headers.set('Authorization','Bearer '+next);
  return api.request(config);
});
const headers = (token?: string): Record<string,string> => token ? { Authorization: `Bearer ${token}` } : {};
export class ApiError extends Error {
  constructor(message: string, public status = 0) { super(message); this.name = 'ApiError'; }
}
function parsed<T>(schema:z.ZodType<T>,value:unknown):T{
  const result=schema.safeParse(value);
  if(!result.success)throw new ApiError('Unexpected server response. Update both app and backend.',502);
  return result.data;
}
export function displayError(error: unknown) {
  if (isAxiosError(error)) {
    if (error.code === 'ECONNABORTED') return 'Request timed out. Check your connection and retry.';
    if (!error.response) return 'Cannot reach the Connect backend. Check the laptop server and Wi-Fi.';
    return typeof error.response.data?.error === 'string' ? error.response.data.error : `Request failed (${error.response.status}).`;
  }
  return error instanceof Error ? error.message : 'Something went wrong. Please retry.';
}
export const statusOf = (error: unknown) => isAxiosError(error) ? error.response?.status : error instanceof ApiError ? error.status : undefined;
const orgPath = (orgId: string) => `/organizations/${encodeURIComponent(orgId)}`;
const postPath = (orgId: string, postId: string) => `${orgPath(orgId)}/posts/${encodeURIComponent(postId)}`;
export const photoSource = (orgId: string, postId: string, token: string) => ({
  uri: API_BASE_URL + postPath(orgId, postId) + '/photo',
  headers: headers(token),
});
export const posterSource = (orgId:string,postId:string,token:string) => ({
  uri: API_BASE_URL + postPath(orgId,postId) + '/poster', headers:headers(token),
});
export const privateVideoUrl = (orgId: string, postId: string) => API_BASE_URL + postPath(orgId,postId) + '/video';
export const privateVideoSource = (orgId: string,postId: string,token: string) => ({
  uri: privateVideoUrl(orgId,postId), headers: headers(token), contentType: 'progressive' as const, useCaching:false,
});
// Browsers cannot add Authorization headers to a native <video> URL; fetch the
// capped MP4 into an ephemeral Blob instead. No query-string tokens or disk cache.
export async function privateVideoBlob(orgId:string,postId:string,token:string,signal:AbortSignal) {
  const response=await fetch(privateVideoUrl(orgId,postId),{headers:headers(token),signal,cache:'no-store'});
  if(!response.ok)throw new ApiError('Video unavailable ('+response.status+').',response.status);
  const length=Number(response.headers.get('content-length'));
  if(!Number.isSafeInteger(length)||length<=0||length>10*1024*1024){await response.body?.cancel();throw new ApiError('Open the mobile app to watch this larger private video.',413);}
  return response.blob();
}
export function videoUploadLimit(info:ApiInfo|undefined,type:string,web=process.env.EXPO_OS==='web'){
  const legacy=10*1024*1024;
  if(web||!(info&&(info.mediaRevision??0)>=1))return legacy;
  const max=type==='reel'?20*1024*1024:50*1024*1024;
  const configured=type==='reel'?info.mediaLimits?.reelBytes:info.mediaLimits?.videoBytes;
  return typeof configured==='number'&&Number.isSafeInteger(configured)&&configured>=legacy&&configured<=max?configured:legacy;
}
export const studioBackendReady=(info:ApiInfo|undefined)=>!!info&&(info.studioRevision??0)>=1&&Array.isArray(info.studioDurations)&&info.studioDurations.length>0;
export const previewBackendReady=(info:ApiInfo)=>info.phase>=4&&(info.previewRevision??0)>=2;
export const reelsBackendReady=(info:ApiInfo)=>previewBackendReady(info)&&(info.reelsRevision??0)>=1 && !!info.reelLimits && Number.isInteger(info.reelLimits.minMs) && Number.isInteger(info.reelLimits.maxMs) && info.reelLimits.minMs>=1000 && info.reelLimits.maxMs<=60000 && info.reelLimits.minMs<=info.reelLimits.maxMs;
export const reelsBackendWarning='Reels need the Phase 4B backend. Pull both Phase 4B branches and restart npm run demo.';
export const previewBackendWarning='Video preview backend is outdated. Pull Phase 4A on the laptop, stop the old server, then restart npm run demo.';
export const connectApi = {
  info: async (signal?: AbortSignal) => {
    const {data} = await api.get<ApiInfo>('/info',{signal});
    if (data.app !== 'meem-connect') throw new ApiError('This is not a Meem Connect backend. Start the Meem Connect Phase 4A API.');
    return data;
  },
  sendOffline:async(token:string,orgId:string,operation:OfflinePayload,signal?:AbortSignal)=>parsed(offlineReceiptSchema,(await api.post(orgPath(orgId)+'/posts/offline',operation,{headers:headers(token),signal})).data),
  login: async (email: string, password: string) => parsed(loginSchema,(await api.post('/auth/login',{email,password})).data),
  refresh:async(refreshToken:string):Promise<LoginResponse>=>parsed(loginSchema,(await api.post('/auth/refresh',{refreshToken})).data),
  logout:async(refreshToken:string)=>{await api.post('/auth/logout',{refreshToken});},
  me: async (token: string, signal?: AbortSignal) => parsed(sessionSchema,(await api.get('/auth/me',{headers:headers(token),signal})).data),
  username: async (token: string, username: string) => (await api.patch<{user:Account}>('/auth/username',{username},{headers:headers(token)})).data.user,
  feed: async (token: string, orgId: string, page: number, signal?: AbortSignal) => parsed(feedSchema,(await api.get(orgPath(orgId)+'/feed',{params:{page},headers:headers(token),signal})).data),
  reels: async (token:string,orgId:string,page:number,signal?:AbortSignal) => parsed(feedSchema,(await api.get(orgPath(orgId)+'/reels',{params:{page},headers:headers(token),signal})).data),
  post: async (token:string,orgId:string,postId:string,signal?:AbortSignal) => (await api.get<{post:Post}>(postPath(orgId,postId),{headers:headers(token),signal})).data.post,
  videoPreview: async (token:string,orgId:string,postId:string,signal?:AbortSignal)=>
    (await api.get<VideoPreviewMetadata>(postPath(orgId,postId)+'/preview',{headers:headers(token),signal,timeout:45000})).data,
  create: async (token: string, orgId: string, draft: PostDraft) => {
    const values = {caption:draft.caption,type:draft.type,audience:draft.audience};
    if(draft.studio){
      const info=await connectApi.info();
      const studio=draft.studio;
      if(draft.type!=='reel'||!studioBackendReady(info)||!info.studioDurations?.includes(studio.seconds))throw new ApiError('Studio reels require the Phase 4D backend and a supported duration.',409);
      const form=new FormData();
      form.append('caption',draft.caption);form.append('audience',draft.audience);
      form.append('seconds',String(studio.seconds));form.append('motion',studio.motion);
      if(process.env.EXPO_OS==='web'){
        const file=studio.image.file||await (await fetch(studio.image.uri)).blob();
        if(file.size>4*1024*1024)throw new ApiError('Artwork exceeds 4 MB.',413);
        form.append('image',file,studio.image.name);
      }else form.append('image',{uri:studio.image.uri,name:studio.image.name,type:studio.image.mimeType} as unknown as Blob);
      return (await api.post<{post:Post}>(orgPath(orgId)+'/posts/studio-reel',form,{headers:process.env.EXPO_OS==='web'?headers(token):{...headers(token),'Content-Type':'multipart/form-data'},timeout:120000,onUploadProgress:({loaded,total})=>draft.onUploadProgress?.(total?Math.min(100,Math.round(loaded/total*100)):null)})).data.post;
    }
    if(draft.video){
      // Phase 3 accepted videos without measured metadata. Reject stale server
      // before publishing rather than creating a post with no cover/duration.
      const info=await connectApi.info();
      if(!previewBackendReady(info))throw new ApiError(previewBackendWarning,409);
      if(draft.type==='reel'&&!reelsBackendReady(info))throw new ApiError(reelsBackendWarning,409);
      if(!['video','reel'].includes(draft.type))throw new ApiError('Choose Video or Reel before publishing.',400);
      const video=draft.video,form=new FormData(),limit=videoUploadLimit(info,draft.type);
      if(video.bytes&&video.bytes>limit)throw new ApiError('Choose an MP4 up to '+limit/1024/1024+' MB.',413);
      form.append('caption',draft.caption);form.append('audience',draft.audience);
      if(video.coverMs!==undefined)form.append('coverMs',String(video.coverMs));
      if(process.env.EXPO_OS==='web'){
        const file=video.file||await (await fetch(video.uri)).blob();
        if(file.size>limit)throw new ApiError('Choose an MP4 up to 10 MB on web.',413);
        form.append('video',file,video.name);
      }else form.append('video',{uri:video.uri,name:video.name,type:video.mimeType} as unknown as Blob);
      const config={headers:process.env.EXPO_OS==='web'?headers(token):{...headers(token),'Content-Type':'multipart/form-data'},timeout:180000,
        onUploadProgress:({loaded,total}:{loaded:number;total?:number})=>draft.onUploadProgress?.(total&&total>0?Math.min(100,Math.round(loaded/total*100)):null)};
      return (await api.post<{post:Post}>(orgPath(orgId)+(draft.type==='reel'?'/posts/reel':'/posts/video'),form,config)).data.post;
    }
    if (!draft.photo) return (await api.post<{post:Post}>(orgPath(orgId)+'/posts',values,{headers:headers(token)})).data.post;
    const form = new FormData();
    Object.entries(values).forEach(([key,value])=>form.append(key,value));
    if (process.env.EXPO_OS === 'web') {
      const file = draft.photo.file || await (await fetch(draft.photo.uri)).blob();
      form.append('image',file,draft.photo.name);
      return (await api.post<{post:Post}>(orgPath(orgId)+'/posts',form,{headers:headers(token)})).data.post;
    }
    form.append('image',{uri:draft.photo.uri,name:draft.photo.name,type:draft.photo.mimeType} as unknown as Blob);
    return (await api.post<{post:Post}>(orgPath(orgId)+'/posts',form,{headers:{...headers(token),'Content-Type':'multipart/form-data'}})).data.post;
  },
  like: async (token:string, orgId:string, postId:string, liked:boolean) => (await api.put<{isLiked:boolean;likeCount:number}>(postPath(orgId,postId)+'/like',{liked},{headers:headers(token)})).data,
  comments: async (token:string, orgId:string, postId:string, signal?:AbortSignal) => (await api.get<{comments:Comment[]}>(postPath(orgId,postId)+'/comments',{headers:headers(token),signal})).data.comments,
  comment: async (token:string, orgId:string, postId:string, text:string) => (await api.post<{comment:Comment}>(postPath(orgId,postId)+'/comments',{text},{headers:headers(token)})).data.comment,
};
