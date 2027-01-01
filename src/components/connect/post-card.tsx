import React, {useState} from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Image } from 'expo-image';
import { Post } from '../../connect/types';
import { audienceLabel } from '../../connect/audience';
import { photoSource } from '../../connect/api';
import { colors,font,radius,space } from '../../connect/theme';
import { Avatar,Chip } from './ui';

const labels={text:'Update',photo:'Memory',meme:'Meme',achievement:'Achievement',event:'Event',announcement:'Announcement'};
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
export function PostCard({post,token,onLike,onComments,likeDisabled}:{post:Post;token:string;onLike:()=>void;onComments:()=>void;likeDisabled:boolean}){
  return <View style={styles.card}>
    <View style={styles.header}><Avatar name={post.author.username}/><View style={{flex:1,gap:space.xs}}><Text style={styles.name}>{post.author.username}</Text><View style={styles.metaRow}><Text style={styles.meta}>{relativeTime(post.createdAt)}</Text><MaterialIcons name="lock-outline" size={13} color={colors.muted}/><Text style={styles.meta}>{audienceLabel(post.audience,post.audienceGroup)}</Text></View></View><Chip label={labels[post.type]}/></View>
    {post.caption?<Text selectable style={styles.caption}>{post.caption}</Text>:null}
    {post.hasImage?<ProtectedPhoto key={post.id} post={post} token={token}/>:null}
    <View style={styles.actions}>
      <Pressable accessibilityRole="button" accessibilityLabel={post.isLiked?'Unlike post':'Like post'} accessibilityState={{selected:post.isLiked,disabled:likeDisabled}} disabled={likeDisabled} onPress={onLike} style={styles.action}><MaterialIcons name={post.isLiked?'favorite':'favorite-border'} color={post.isLiked?colors.danger:colors.muted} size={23}/><Text style={[styles.actionText,post.isLiked&&{color:colors.danger}]}>{post.likeCount}</Text></Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Open comments" onPress={onComments} style={styles.action}><MaterialIcons name="chat-bubble-outline" color={colors.muted} size={22}/><Text style={styles.actionText}>{post.commentCount} {post.commentCount===1?'comment':'comments'}</Text></Pressable>
    </View>
  </View>;
}
const styles=StyleSheet.create({
  card:{backgroundColor:colors.surface,borderRadius:radius.lg,borderCurve:'continuous',borderWidth:1,borderColor:colors.border,marginBottom:space.md,overflow:'hidden'},
  header:{flexDirection:'row',alignItems:'center',gap:space.md,padding:space.lg},name:{fontWeight:'700',fontSize:font.body,color:colors.ink},metaRow:{flexDirection:'row',alignItems:'center',gap:space.xs,flexWrap:'wrap'},meta:{fontSize:font.caption,color:colors.muted},caption:{paddingHorizontal:space.lg,paddingBottom:space.lg,fontSize:font.body,lineHeight:23,color:colors.ink},
  photo:{width:'100%',aspectRatio:4/3,backgroundColor:colors.primarySoft},photoError:{aspectRatio:4/3,backgroundColor:colors.bg,alignItems:'center',justifyContent:'center',gap:space.md},actions:{flexDirection:'row',alignItems:'center',borderTopWidth:1,borderColor:colors.border,paddingHorizontal:space.lg,gap:space.xl},action:{flexDirection:'row',alignItems:'center',gap:space.sm,minHeight:48},actionText:{color:colors.muted,fontSize:font.small,fontWeight:'600',fontVariant:['tabular-nums']},
});
