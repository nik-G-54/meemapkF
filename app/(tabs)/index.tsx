import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { API_BASE_URL, connectApi, displayError,previewBackendReady,previewBackendWarning } from '../../src/connect/api';
import { useActiveMembership, useSession } from '../../src/connect/session-store';
import { useFeed,useLike } from '../../src/connect/queries';
import { colors,font,radius,space } from '../../src/connect/theme';
import { Avatar, Button, Chip, InlineError, Loading, Notice } from '../../src/components/connect/ui';
import {useConnection} from '../../src/connect/network';
import {useOfflineScope,useOutbox} from '../../src/connect/offline';
import { PostCard } from '../../src/components/connect/post-card';

export default function FeedScreen(){
  const membership=useActiveMembership(), user=useSession(s=>s.user),token=useSession(s=>s.token)!;
  const feed=useFeed(),like=useLike();
  const info=useQuery({queryKey:['connect-info',API_BASE_URL],queryFn:({signal})=>connectApi.info(signal),retry:false});
  const online=useConnection(s=>s.online),localOnly=useSession(s=>s.localOnly);const {rows}=useOutbox(useOfflineScope());
  const posts=feed.data?.pages.flatMap(p=>p.posts)??[];
  if(!membership||!user)return <Notice title="No workspace selected"/>;
  const header=<View style={styles.header}>
    <View style={styles.workspace}><View style={styles.workspaceMark}><MaterialIcons name="groups" size={30} color={colors.white}/></View><View style={{flex:1,gap:space.xs}}><Text style={styles.workspaceName}>{membership.organization.name}</Text><Text style={styles.workspaceMeta}>{membership.team||'Member'}{membership.cohort?' · Class of '+membership.cohort:''}</Text></View><Chip label="Private" icon="lock-outline"/></View>
    {!online||localOnly?<InlineError message="Offline · private incoming content is hidden until access can be verified. Save or queue your own text in Create."/>:null}
    {rows.some(row=>row.state!=='draft')?<Pressable onPress={()=>router.navigate('/(tabs)/create')}><Text style={styles.sectionMeta}>{rows.filter(row=>row.state!=='draft').length} unsent update(s) · view outbox</Text></Pressable>:null}
    {info.data?.demo?<View style={styles.demo}><MaterialIcons name="science" size={16} color={colors.primaryDark}/><Text style={styles.demoText}>Interview demo · fictional data · resets on restart</Text></View>:null}
    {info.data&&!previewBackendReady(info.data)?<InlineError message={previewBackendWarning}/>:null}
    <Pressable accessibilityRole="button" onPress={()=>router.navigate('/(tabs)/create')} style={({pressed})=>[styles.composer,{opacity:pressed?0.75:1}]}><Avatar name={user.username}/><Text style={styles.composerText}>Share an update, {user.username.split(' ')[0]}…</Text><MaterialIcons name="add-photo-alternate" size={24} color={colors.primary}/></Pressable>
    <View style={styles.section}><Text style={styles.sectionTitle}>Community feed</Text><Text style={styles.sectionMeta}>Latest first</Text></View>
    {feed.error&&feed.data?<InlineError message={'Could not refresh: '+displayError(feed.error)}/>:null}
    {like.error?<InlineError message={displayError(like.error)}/>:null}
  </View>;
  if(!online||localOnly)return <View style={styles.initial}>{header}<Notice title="Offline workspace" detail="Your saved drafts and outbox are available in Create."/></View>;
  if(!feed.data){
    if(feed.isPending&&!feed.isError)return <View style={styles.initial}>{header}<Loading label="Loading your feed…"/></View>;
    return <View style={styles.initial}>{header}<Notice title="Feed unavailable" detail={displayError(feed.error)} onRetry={()=>void feed.refetch()}/></View>;
  }
  // Filter duplicated records if an insertion shifts page boundaries.
  const unique=[...new Map(posts.map(p=>[p.id,p])).values()];
  return <View style={styles.screen}><FlashList data={unique} contentContainerStyle={styles.content} keyExtractor={p=>p.id} ListHeaderComponent={header}
    refreshing={feed.isRefetching} onRefresh={()=>void feed.refetch()}
    onEndReached={()=>{if(feed.hasNextPage&&!feed.isFetchingNextPage&&!feed.isFetchNextPageError)void feed.fetchNextPage();}} onEndReachedThreshold={0.45}
    ListEmptyComponent={<Notice title="Start the conversation" detail="No posts in this organization yet." onRetry={()=>router.navigate('/(tabs)/create')} action="Create a post"/>}
    ListFooterComponent={feed.isFetchingNextPage?<ActivityIndicator color={colors.primary}/>:feed.isFetchNextPageError?<Button title="Retry next page" kind="secondary" onPress={()=>void feed.fetchNextPage()}/>:null}
    renderItem={({item})=><PostCard post={item} token={token} likeDisabled={like.isPending} onLike={()=>like.mutate({postId:item.id,liked:!item.isLiked})} onComments={()=>router.push({pathname:'/comments',params:{postId:item.id,author:item.author.username}})}/>}/>
  </View>;
}
const styles=StyleSheet.create({screen:{flex:1,backgroundColor:colors.bg},content:{paddingHorizontal:space.lg,paddingBottom:space.xl},initial:{flex:1,backgroundColor:colors.bg,paddingHorizontal:space.lg},header:{gap:space.md,paddingTop:space.md,paddingBottom:space.md},workspace:{flexDirection:'row',alignItems:'center',gap:space.md,padding:space.lg,backgroundColor:colors.surface,borderRadius:radius.lg,borderWidth:1,borderColor:colors.border},workspaceMark:{height:48,width:48,borderRadius:radius.md,backgroundColor:colors.primary,alignItems:'center',justifyContent:'center'},workspaceName:{fontSize:font.title,fontWeight:'800',color:colors.ink},workspaceMeta:{color:colors.muted,fontSize:font.small},demo:{flexDirection:'row',alignItems:'center',gap:space.sm,padding:space.sm,borderRadius:radius.sm,backgroundColor:colors.primarySoft},demoText:{color:colors.primaryDark,fontSize:font.caption,flex:1},composer:{display:'flex',flexDirection:'row',alignItems:'center',gap:space.md,padding:space.md,backgroundColor:colors.surface,borderRadius:radius.lg,borderColor:colors.border,borderWidth:1},composerText:{flex:1,color:colors.muted,fontSize:font.small},section:{flexDirection:'row',justifyContent:'space-between',alignItems:'baseline',paddingTop:space.sm},sectionTitle:{fontSize:font.title,color:colors.ink,fontWeight:'700'},sectionMeta:{color:colors.muted,fontSize:font.caption}});
