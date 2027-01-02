import { InfiniteData, useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { connectApi, statusOf } from './api';
import { useSession } from './session-store';
import { FeedPage, PostDraft } from './types';

const useScope=()=>{const token=useSession(s=>s.token),orgId=useSession(s=>s.activeOrgId),userId=useSession(s=>s.user?.id),epoch=useSession(s=>s.epoch);return {token:token!,orgId:orgId!,userId:userId!,epoch};};
const ensureScope=(s:{epoch:number})=>{if(useSession.getState().epoch!==s.epoch)throw new Error('Your workspace changed. Please retry.');};
export const feedKey=(userId:string,orgId:string,epoch:number)=>['private',epoch,userId,orgId,'feed'] as const;
export const reelsKey=(userId:string,orgId:string,epoch:number)=>['private',epoch,userId,orgId,'reels'] as const;
const contentKey=(kind:'home'|'reels',s:{userId:string;orgId:string;epoch:number})=>(kind==='reels'?reelsKey:feedKey)(s.userId,s.orgId,s.epoch);
export const useFeed=()=>{
  const token=useSession(s=>s.token), userId=useSession(s=>s.user?.id), orgId=useSession(s=>s.activeOrgId), epoch=useSession(s=>s.epoch);
  const localOnly=useSession(s=>s.localOnly);
  return useInfiniteQuery({
    queryKey:feedKey(userId||'',orgId||'',epoch),enabled:!!(token&&orgId&&userId&&!localOnly),initialPageParam:1,
    queryFn:({pageParam,signal})=>connectApi.feed(token!,orgId!,pageParam,signal),
    getNextPageParam:page=>page.nextPage??undefined,
  });
};
export const useReels=(enabled:boolean)=>{
  const s=useScope(),localOnly=useSession(s=>s.localOnly);
  return useInfiniteQuery({
    queryKey:contentKey('reels',s),enabled:!!(enabled&&s.token&&s.orgId&&s.userId&&!localOnly),
    initialPageParam:1,staleTime:0,gcTime:60000,
    queryFn:({pageParam,signal})=>connectApi.reels(s.token,s.orgId,pageParam,signal),
    getNextPageParam:page=>page.nextPage??undefined,
  });
};
export const useCreatePost=()=>{
  const qc=useQueryClient(),s=useScope();
  return useMutation({
    mutationFn:async(draft:PostDraft)=>{ensureScope(s);const key=contentKey(draft.type==='reel'?'reels':'home',s);return {post:await connectApi.create(s.token,s.orgId,draft),key,epoch:s.epoch};},
    onSuccess:({key,epoch})=>{if(useSession.getState().epoch===epoch)void qc.invalidateQueries({queryKey:key});},
  });
};
export const useLike=(kind:'home'|'reels'='home')=>{
  const qc=useQueryClient(),s=useScope();
  return useMutation({
    mutationFn:async({postId,liked}:{postId:string;liked:boolean})=>{ensureScope(s);return {postId,...await connectApi.like(s.token,s.orgId,postId,liked),epoch:s.epoch};},
    onMutate:async({postId,liked})=>{
      ensureScope(s);const key=contentKey(kind,s);
      await qc.cancelQueries({queryKey:key});
      const previous=qc.getQueryData<InfiniteData<FeedPage>>(key)?.pages.flatMap(p=>p.posts).find(p=>p.id===postId);
      if(useSession.getState().epoch===s.epoch)qc.setQueryData<InfiniteData<FeedPage>>(key,old=>old&&({...old,pages:old.pages.map(page=>({...page,posts:page.posts.map(p=>p.id===postId?{...p,isLiked:liked,likeCount:Math.max(0,p.likeCount+Number(liked)-Number(p.isLiked))}:p)}))}));
      return {key,previous,epoch:s.epoch};
    },
    onError:(_err,{postId},ctx)=>{
      if(ctx?.previous&&useSession.getState().epoch===ctx.epoch)qc.setQueryData<InfiniteData<FeedPage>>(ctx.key,old=>old&&({...old,pages:old.pages.map(page=>({...page,posts:page.posts.map(p=>p.id===postId?{...p,isLiked:ctx.previous!.isLiked,likeCount:ctx.previous!.likeCount}:p)}))}));
    },
    onSuccess:(data,_vars,ctx)=>{
      if(useSession.getState().epoch!==data.epoch||!ctx)return;
      qc.setQueryData<InfiniteData<FeedPage>>(ctx.key,old=>old&&({...old,pages:old.pages.map(page=>({...page,posts:page.posts.map(p=>p.id===data.postId?{...p,isLiked:data.isLiked,likeCount:data.likeCount}:p)}))}));
    },
    onSettled:(_data,_err,_vars,ctx)=>{if(ctx&&useSession.getState().epoch===ctx.epoch)void qc.invalidateQueries({queryKey:ctx.key});},
  });
};
const commentKey=(userId:string,orgId:string,epoch:number,postId:string)=>['private',epoch,userId,orgId,'comments',postId] as const;
export const useComments=(postId:string)=>{
  const token=useSession(s=>s.token),userId=useSession(s=>s.user?.id),orgId=useSession(s=>s.activeOrgId),epoch=useSession(s=>s.epoch);
  return useQuery({queryKey:commentKey(userId||'',orgId||'',epoch,postId),enabled:!!(postId&&token&&orgId),queryFn:({signal})=>connectApi.comments(token!,orgId!,postId,signal)});
};
export const useComment=(postId:string)=>{
  const qc=useQueryClient(),s=useScope();
  return useMutation({
    mutationFn:async(text:string)=>{ensureScope(s);return {comment:await connectApi.comment(s.token,s.orgId,postId,text),s};},
    onSuccess:({s})=>{if(useSession.getState().epoch===s.epoch){void qc.invalidateQueries({queryKey:commentKey(s.userId,s.orgId,s.epoch,postId)});void qc.invalidateQueries({queryKey:feedKey(s.userId,s.orgId,s.epoch)});void qc.invalidateQueries({queryKey:reelsKey(s.userId,s.orgId,s.epoch)});}},
  });
};
export const shouldRetry=(failureCount:number,error:unknown)=>{const status=statusOf(error);return failureCount<1&&(!status||status>=500);};
