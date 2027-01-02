import React, {useState} from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { useSession } from '../../connect/session-store';
import { Post } from '../../connect/types';
import { formatMediaSize,formatMeasuredDuration,hasMeasuredDuration } from '../../connect/media';
import { audienceLabel } from '../../connect/audience';
import { photoSource,posterSource,connectApi } from '../../connect/api';
import { colors,font,radius,space } from '../../connect/theme';
import { Avatar,Chip } from './ui';

const labels={text:'Update',photo:'Memory',meme:'Meme',achievement:'Achievement',event:'Event',announcement:'Announcement',video:'Video',reel:'Reel'};
function relativeTime(iso:string){
  const minutes=Math.max(0,Math.floor((Date.now()-new Date(iso).getTime())/60000));
  if(!Number.isFinite(minutes))return '';
  if(minutes<1)return 'Just now';
  if(minutes<60)return minutes+'m ago';
  if(minutes<1440)return Math.floor(minutes/60)+'h ago';
  if(minutes<10080)return Math.floor(minutes/1440)+'d ago';
  return new Date(iso).toLocaleDateString();
}
function ProtectedPhoto({post,token}:{post:Post;token:string}){
  const [failed,setFailed]=useState(false);
  if(failed)return <Pressable accessibilityRole="button" onPress={()=>setFailed(false)} style={styles.photoError}><MaterialIcons name="broken-image" size={30} color={colors.muted}/><Text style={styles.meta}>Could not load photo. Tap to retry.</Text></Pressable>;
  return <Image accessibilityLabel="Post photo" source={photoSource(post.organizationId,post.id,token)} cachePolicy="none" recyclingKey={post.id} contentFit="cover" style={styles.photo} onError={()=>setFailed(true)}/>;
}
function VideoPreview({post,token}:{post:Post;token:string}){
  const [failed,setFailed]=useState(false),[attempt,setAttempt]=useState(0);
  const epoch=useSession(s=>s.epoch),userId=useSession(s=>s.user?.id);
  const missing=!post.hasPoster||!hasMeasuredDuration(post.videoDurationMs);
  // Only mounted legacy cards ask the backend to derive metadata. The API
  // coalesces and bounds work, and never downloads a full video to the feed.
  const repair=useQuery({
    queryKey:['private',epoch,userId,post.organizationId,'video-preview',post.id],
    enabled:!!(token&&userId&&missing),queryFn:({signal})=>connectApi.videoPreview(token,post.organizationId,post.id,signal),
    retry:false,retryOnMount:false,refetchOnWindowFocus:false,staleTime:Infinity,gcTime:60000,
  });
  const metadata=repair.data??post,duration=formatMeasuredDuration(metadata.videoDurationMs),cover=metadata.hasPoster&&!failed;
  const retry=()=>{setFailed(false);setAttempt(n=>n+1);if(missing)void repair.refetch();};
  return <View style={styles.videoCard}>
    <Pressable accessibilityRole="button" accessibilityLabel="Watch video" onPress={()=>router.push({pathname:'/video',params:{postId:post.id}})}>
      <View style={styles.videoCover}>
        {cover?<Image key={post.id+':'+attempt} accessibilityLabel="Video cover" source={posterSource(post.organizationId,post.id,token)} cachePolicy="none" recyclingKey={post.id+':'+attempt} contentFit="contain" style={styles.posterImage} onError={()=>setFailed(true)}/>:repair.isFetching?<ActivityIndicator color="#A6C9C1" size="large"/>:<MaterialIcons name="videocam" color="#80B8AC" size={58}/>}
        <View style={styles.play}><MaterialIcons name="play-arrow" size={38} color={colors.white}/></View>
        {duration?<View style={styles.duration}><Text style={styles.videoTitle}>{duration}</Text></View>:null}
      </View>
      <View style={styles.videoDetails}><View style={{flex:1,gap:space.xs}}><Text style={styles.videoTitle}>Watch video</Text><Text style={styles.videoMeta}>{formatMediaSize(post.videoBytes)} · Private video{repair.isFetching?' · Preparing preview…':!cover?' · Cover unavailable':''}{!duration&&!repair.isFetching?' · Duration unavailable':''}</Text></View><MaterialIcons name="chevron-right" size={26} color={colors.white}/></View>
    </Pressable>
    {(!cover||!duration)&&!repair.isFetching?<Pressable accessibilityRole="button" accessibilityLabel="Retry video preview" onPress={retry} style={styles.previewRetry}><MaterialIcons name="refresh" color="#CCE8DF" size={18}/><Text style={styles.videoMeta}>Retry preview</Text></Pressable>:null}
  </View>;
}
export function PostCard({post,token,onLike,onComments,likeDisabled}:{post:Post;token:string;onLike:()=>void;onComments:()=>void;likeDisabled:boolean}){
  return <View style={styles.card}>
    <View style={styles.header}><Avatar name={post.author.username}/><View style={{flex:1,gap:space.xs}}><Text style={styles.name}>{post.author.username}</Text><View style={styles.metaRow}><Text style={styles.meta}>{relativeTime(post.createdAt)}</Text><MaterialIcons name="lock-outline" size={13} color={colors.muted}/><Text style={styles.meta}>{audienceLabel(post.audience,post.audienceGroup)}</Text></View></View><Chip label={labels[post.type]}/></View>
    {post.caption?<Text selectable style={styles.caption}>{post.caption}</Text>:null}
    {post.hasImage?<ProtectedPhoto key={post.id} post={post} token={token}/>:null}
    {post.hasVideo?<VideoPreview key={post.id} post={post} token={token}/>:null}
    <View style={styles.actions}>
      <Pressable accessibilityRole="button" accessibilityLabel={post.isLiked?'Unlike post':'Like post'} accessibilityState={{selected:post.isLiked,disabled:likeDisabled}} disabled={likeDisabled} onPress={onLike} style={styles.action}><MaterialIcons name={post.isLiked?'favorite':'favorite-border'} color={post.isLiked?colors.danger:colors.muted} size={23}/><Text style={[styles.actionText,post.isLiked&&{color:colors.danger}]}>{post.likeCount}</Text></Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Open comments" onPress={onComments} style={styles.action}><MaterialIcons name="chat-bubble-outline" color={colors.muted} size={22}/><Text style={styles.actionText}>{post.commentCount} {post.commentCount===1?'comment':'comments'}</Text></Pressable>
    </View>
  </View>;
}
const styles=StyleSheet.create({
  videoCard:{backgroundColor:colors.primaryDark,marginHorizontal:space.md,marginBottom:space.md,borderRadius:radius.md,overflow:'hidden'},
  videoCover:{width:'100%',aspectRatio:16/9,backgroundColor:'#102A29',justifyContent:'center',alignItems:'center'},
  posterImage:{position:'absolute',width:'100%',height:'100%',top:0,left:0},previewRetry:{padding:space.md,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:space.xs,borderTopWidth:1,borderTopColor:'#47766D'},
  play:{position:'absolute',height:56,width:56,borderRadius:28,backgroundColor:'rgba(5,25,24,0.72)',alignItems:'center',justifyContent:'center',borderWidth:1,borderColor:'#A6C9C1'},
  duration:{position:'absolute',right:10,bottom:10,backgroundColor:'rgba(0,0,0,0.75)',paddingHorizontal:9,paddingVertical:4,borderRadius:6},
  videoDetails:{flexDirection:'row',alignItems:'center',gap:space.md,padding:space.md},videoTitle:{color:colors.white,fontSize:font.small,fontWeight:'700'},videoMeta:{color:'#CCE8DF',fontSize:font.caption},
  card:{backgroundColor:colors.surface,borderRadius:radius.lg,borderCurve:'continuous',borderWidth:1,borderColor:colors.border,marginBottom:space.md,overflow:'hidden'},
  header:{flexDirection:'row',alignItems:'center',gap:space.md,padding:space.lg},name:{fontWeight:'700',fontSize:font.body,color:colors.ink},metaRow:{flexDirection:'row',alignItems:'center',gap:space.xs,flexWrap:'wrap'},meta:{fontSize:font.caption,color:colors.muted},caption:{paddingHorizontal:space.lg,paddingBottom:space.lg,fontSize:font.body,lineHeight:23,color:colors.ink},
  photo:{width:'100%',aspectRatio:4/3,backgroundColor:colors.primarySoft},photoError:{aspectRatio:4/3,backgroundColor:colors.bg,alignItems:'center',justifyContent:'center',gap:space.md},actions:{flexDirection:'row',alignItems:'center',borderTopWidth:1,borderColor:colors.border,paddingHorizontal:space.lg,gap:space.xl},action:{flexDirection:'row',alignItems:'center',gap:space.sm,minHeight:48},actionText:{color:colors.muted,fontSize:font.small,fontWeight:'600',fontVariant:['tabular-nums']},
});
