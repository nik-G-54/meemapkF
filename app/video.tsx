import React,{useCallback,useEffect,useState} from 'react';
import { AppState, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect,useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { useEvent } from 'expo';
import { useVideoPlayer, VideoView, type VideoSource } from 'expo-video';
import { useSession } from '../src/connect/session-store';
import { connectApi,displayError,privateVideoBlob,privateVideoSource } from '../src/connect/api';
import { colors,font,radius,space } from '../src/connect/theme';
import { formatMediaSize,formatMeasuredDuration } from '../src/connect/media';
import { audienceLabel } from '../src/connect/audience';
import { Button,Loading,Notice } from '../src/components/connect/ui';

export default function VideoScreen(){
  const params=useLocalSearchParams<{postId:string}>(),postId=typeof params.postId==='string'?params.postId:'';
  const token=useSession(s=>s.token),orgId=useSession(s=>s.activeOrgId),userId=useSession(s=>s.user?.id),epoch=useSession(s=>s.epoch);
  const valid=/^[a-f0-9]{24}$/i.test(postId);
  const post=useQuery({
    queryKey:['private',epoch,userId,orgId,'video-post',postId],
    enabled:!!(valid&&token&&orgId&&userId),queryFn:({signal})=>connectApi.post(token!,orgId!,postId,signal),
    staleTime:0,gcTime:0,
  });
  if(!valid||!token||!orgId)return <Notice title="Video unavailable" detail="Choose a video in your workspace." />;
  if(post.isPending||post.isFetching)return <Loading label="Checking video access…" />;
  if(post.isError||!post.data)return <Notice title="Video unavailable" detail={displayError(post.error)} onRetry={()=>void post.refetch()}/>;
  if(!post.data.hasVideo)return <Notice title="No video on this post"/>;
  return <ScrollView contentContainerStyle={styles.screen}>
    <View style={styles.metadata}><Text style={styles.title}>{post.data.author.username}</Text><Text style={styles.meta}>{audienceLabel(post.data.audience,post.data.audienceGroup)} · {formatMediaSize(post.data.videoBytes)}{formatMeasuredDuration(post.data.videoDurationMs)?' · '+formatMeasuredDuration(post.data.videoDurationMs):''}</Text></View>
    <AuthorizedPlayer key={epoch+':'+orgId+':'+postId} token={token} orgId={orgId} postId={postId}/>
    {post.data.caption?<Text selectable style={styles.caption}>{post.data.caption}</Text>:null}
  </ScrollView>;
}
function AuthorizedPlayer({token,orgId,postId}:{token:string;orgId:string;postId:string}){
  const [attempt,setAttempt]=useState(0);
  const [webUri,setWebUri]=useState<string>();
  const [error,setError]=useState('');
  useEffect(()=>{
    if(process.env.EXPO_OS!=='web')return;
    const abort=new AbortController();
    let objectUrl:string|undefined;
    void privateVideoBlob(orgId,postId,token,abort.signal).then(blob=>{
      if(abort.signal.aborted)return;
      objectUrl=URL.createObjectURL(blob);setWebUri(objectUrl);
    }).catch(e=>{if(!abort.signal.aborted)setError(displayError(e));});
    return ()=>{abort.abort();if(objectUrl)URL.revokeObjectURL(objectUrl);};
  },[orgId,postId,token,attempt]);
  const retry=()=>{setWebUri(undefined);setError('');setAttempt(n=>n+1);};
  if(process.env.EXPO_OS==='web'&&!webUri){
    return error?<Notice title="Could not load video" detail={error} onRetry={retry}/>:<Loading label="Loading private video…"/>;
  }
  const source:VideoSource=process.env.EXPO_OS==='web'?{uri:webUri!,contentType:'progressive'}:privateVideoSource(orgId,postId,token);
  return <Player key={attempt} source={source} onRetry={retry}/>;
}
function Player({source,onRetry}:{source:VideoSource;onRetry:()=>void}){
  const player=useVideoPlayer(source,p=>{p.loop=false;});
  const {status}=useEvent(player,'statusChange',{status:player.status});
  const load=useEvent(player,'sourceLoad');
  const duration=formatMeasuredDuration(Math.round((load?.duration||player.duration||0)*1000));
  const {isPlaying}=useEvent(player,'playingChange',{isPlaying:player.playing});
  // Do not play in the feed or continue playback behind navigation/background.
  useFocusEffect(useCallback(()=>()=>{try{player.pause();}catch{/* The player may already be released during unmount. */}},[player]));
  useEffect(()=>{
    const sub=AppState.addEventListener('change',state=>{if(state!=='active')player.pause();});
    return ()=>sub.remove();
  },[player]);
  return <View style={styles.playerCard}>
    <VideoView player={player} style={styles.player} nativeControls contentFit="contain" fullscreenOptions={{enable:true}}/>
    {status==='error'?<Notice title="Could not play video" detail="Check the connection or choose a compatible MP4 (H.264 recommended)." onRetry={onRetry}/>:status==='loading'?<Loading label="Buffering video…"/>:
    <View style={styles.controls}>{duration?<Text style={styles.meta}>Duration · {duration}</Text>:null}<Button title={isPlaying?'Pause video':'Play video'} disabled={status!=='readyToPlay'} onPress={()=>isPlaying?player.pause():player.play()}/></View>}
  </View>;
}
const styles=StyleSheet.create({screen:{padding:space.lg,gap:space.lg,backgroundColor:colors.bg},metadata:{gap:space.xs},title:{fontSize:font.title,color:colors.ink,fontWeight:'800'},meta:{fontSize:font.small,color:colors.muted},playerCard:{borderRadius:radius.lg,overflow:'hidden',backgroundColor:colors.surface},player:{width:'100%',aspectRatio:16/9,backgroundColor:'#102322'},controls:{padding:space.md},caption:{fontSize:font.body,color:colors.ink,lineHeight:24}});
