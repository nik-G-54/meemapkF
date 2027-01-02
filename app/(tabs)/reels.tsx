import React,{useCallback,useEffect,useMemo,useRef,useState} from 'react';
import {AppState,FlatList,Pressable,StyleSheet,Text,View,useWindowDimensions,type NativeScrollEvent,type NativeSyntheticEvent} from 'react-native';
import {router,useFocusEffect,useLocalSearchParams} from 'expo-router';
import {useHeaderHeight} from 'expo-router/react-navigation';
import {useBottomTabBarHeight} from 'expo-router/js-tabs';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import {Image} from 'expo-image';
import {useQuery} from '@tanstack/react-query';
import {API_BASE_URL,connectApi,displayError,posterSource,reelsBackendReady,reelsBackendWarning} from '../../src/connect/api';
import {useConnection} from '../../src/connect/network';
import {useActiveMembership,useSession} from '../../src/connect/session-store';
import {useLike,useReels} from '../../src/connect/queries';
import {visibleReelIndex,canMountReelPlayer} from '../../src/connect/reel-playback';
import {audienceLabel} from '../../src/connect/audience';
import {formatMeasuredDuration} from '../../src/connect/media';
import {colors} from '../../src/connect/theme';
import type {Post} from '../../src/connect/types';
import {Avatar,Button,Loading,Notice} from '../../src/components/connect/ui';
import {ReelPlayer} from '../../src/components/connect/reel-player';

const createReel=()=>router.navigate({pathname:'/(tabs)/create',params:{mode:'reel',request:String(Date.now())}});
export default function ReelsScreen(){
  const membership=useActiveMembership(),token=useSession(s=>s.token),epoch=useSession(s=>s.epoch);
  const online=useConnection(s=>s.online),localOnly=useSession(s=>s.localOnly);
  const {published}=useLocalSearchParams<{published?:string}>();
  if(!online||localOnly)return <Notice title="Reels require a connection" detail="Private video is not stored offline."/>;
  if(!membership||!token)return <Notice title="No workspace selected"/>;
  return <PrivateReels key={epoch+':'+membership.organization.id+':'+(published||'')} organization={membership.organization.name} token={token}/>;
}
function PrivateReels({token,organization}:{token:string;organization:string}){
  const info=useQuery({queryKey:['connect-info',API_BASE_URL],queryFn:({signal})=>connectApi.info(signal),retry:false});
  const ready=!!info.data&&reelsBackendReady(info.data);
  const lastPage=useRef(0);
  const [measuredHeight,setMeasuredHeight]=useState(0),[visibleIndex,setVisibleIndex]=useState<number|null>(0),[pageIndex,setPageIndex]=useState(0);
  const window=useWindowDimensions(),headerHeight=useHeaderHeight(),tabHeight=useBottomTabBarHeight();
  // A newly remounted web tab can miss its first layout event while hidden.
  // Navigator dimensions supply the correct starting viewport; actual layout wins.
  const height=measuredHeight||Math.max(1,Math.floor(window.height-headerHeight-tabHeight));
  const [focused,setFocused]=useState(false),[foreground,setForeground]=useState(AppState.currentState==='active');
  const [accessGeneration,setAccessGeneration]=useState(0),[approvedGeneration,setApprovedGeneration]=useState(-1);
  const verified=focused&&foreground&&approvedGeneration===accessGeneration;
  useFocusEffect(useCallback(()=>{setFocused(true);setAccessGeneration(n=>n+1);setVisibleIndex(lastPage.current);return ()=>setFocused(false);},[]));
  useEffect(()=>{
    const sub=AppState.addEventListener('change',state=>{setForeground(state==='active');if(state==='active'){setAccessGeneration(n=>n+1);setVisibleIndex(lastPage.current);}});
    return ()=>sub.remove();
  },[]);
  const feed=useReels(ready&&focused&&foreground),like=useLike('reels');
  const refetch=feed.refetch;
  // Re-authorize after navigation/foreground transitions before mounting any
  // private media. No stale, cached reel can autoplay in a changed workspace.
  useEffect(()=>{
    if(!ready||!focused||!foreground)return;
    let current=true;
    void refetch({cancelRefetch:false}).then(result=>{if(current&&result.isSuccess)setApprovedGeneration(accessGeneration);});
    return ()=>{current=false;};
  },[ready,focused,foreground,refetch,accessGeneration]);
  const list=useRef<FlatList<Post>>(null);
  const posts=useMemo(()=>[...new Map((feed.data?.pages.flatMap(page=>page.posts)||[]).map(post=>[post.id,post])).values()], [feed.data]);
  const scroll=useCallback((event:NativeSyntheticEvent<NativeScrollEvent>)=>{
    const index=visibleReelIndex(event.nativeEvent.contentOffset.y,height,posts.length);
    setVisibleIndex(index);
    if(index!==null){lastPage.current=index;setPageIndex(index);}
  },[height,posts.length]);
  const navigateTo=(index:number)=>{
    if(index>=0&&index<posts.length){setVisibleIndex(null);list.current?.scrollToIndex({index,animated:true});}
  };
  const refresh=()=>setAccessGeneration(n=>n+1);
  // Failure after a full refresh hides the cached feed, while a failed next
  // page may leave current authorized items visible and offer a retry button.
  const unavailable=feed.isError&&!feed.isFetchNextPageError;
  if(info.isError)return <Notice title="Backend unavailable" detail={displayError(info.error)} onRetry={()=>void info.refetch()}/>;
  if(info.isPending)return <Loading label="Checking reels support…"/>;
  if(!ready)return <Notice title="Update the backend" detail={reelsBackendWarning} onRetry={()=>void info.refetch()}/>;
  if(unavailable)return <Notice title="Reels unavailable" detail={displayError(feed.error)} onRetry={()=>void refresh()}/>;
  if(!feed.data)return <Loading label="Opening private reels…"/>;
  if(!posts.length)return <View style={styles.empty}><View style={styles.emptyIcon}><MaterialIcons name="movie" size={48} color={colors.primary}/></View><Text style={styles.emptyTitle}>Moments worth sharing</Text><Text style={styles.emptyText}>Share short clips with {organization}. Choose your organization, cohort or team as the audience.</Text><Button title="Create a reel" onPress={createReel}/><Button title="Refresh reels" kind="secondary" onPress={()=>void refresh()}/></View>;
  return <View style={styles.screen} onLayout={event=>{
    const next=Math.floor(event.nativeEvent.layout.height);
    if(next>0&&next!==measuredHeight){setMeasuredHeight(next);setVisibleIndex(Math.min(lastPage.current,Math.max(0,posts.length-1)));}
  }}>
    {height>0&&focused&&foreground&&verified?<FlatList ref={list} data={posts} keyExtractor={item=>item.id} style={{flex:1,width:'100%'}} onLayout={event=>{const next=Math.floor(event.nativeEvent.layout.height);if(next>0&&next!==measuredHeight)setMeasuredHeight(next);}} initialScrollIndex={Math.min(pageIndex,posts.length-1)||undefined} removeClippedSubviews={false} extraData={[visibleIndex,focused,foreground,verified,like.isPending]}
      pagingEnabled snapToInterval={height} decelerationRate="fast" disableIntervalMomentum
      showsVerticalScrollIndicator={false} initialNumToRender={1} maxToRenderPerBatch={2} windowSize={3}
      getItemLayout={(_data,index)=>({length:height,offset:height*index,index})}
      onScroll={scroll} scrollEventThrottle={32} onEndReachedThreshold={0.6}
      onEndReached={()=>{if(feed.hasNextPage&&!feed.isFetchingNextPage&&!feed.isFetchNextPageError)void feed.fetchNextPage();}}
      onScrollToIndexFailed={event=>list.current?.scrollToOffset({offset:event.index*height,animated:false})}
      renderItem={({item,index})=><ReelPage post={item} token={token} height={height} index={index} total={posts.length}
        visible={canMountReelPlayer(index,visibleIndex===null?null:Math.min(visibleIndex,posts.length-1),focused,foreground,verified)}
        showPoster={focused&&foreground&&verified}
        likeDisabled={like.isPending||!verified} onLike={()=>like.mutate({postId:item.id,liked:!item.isLiked})}
        onPrevious={()=>navigateTo(index-1)} onNext={()=>navigateTo(index+1)}/>}
    />:focused&&foreground?<View style={styles.checking} accessibilityLabel="Revalidating reel membership"><Text style={styles.white}>Checking reel access…</Text></View>:null}
    <View pointerEvents="box-none" style={styles.topBar}>
      <View style={styles.pagePill}><Text style={styles.pillText}>{Math.min(pageIndex+1,posts.length)} / {posts.length}{feed.hasNextPage?'+':''}</Text></View>
      <View style={styles.topButtons}>
        <Pressable style={styles.circle} accessibilityRole="button" accessibilityLabel="Refresh reels" onPress={()=>void refresh()}><MaterialIcons name="refresh" size={21} color="white"/></Pressable>
        <Pressable style={styles.circle} accessibilityRole="button" accessibilityLabel="Create a reel" onPress={createReel}><MaterialIcons name="add" size={25} color="white"/></Pressable>
      </View>
    </View>
    {like.error?<View style={styles.toast}><Text style={styles.white} accessibilityRole="alert">{displayError(like.error)}</Text></View>:null}
    {feed.isFetchNextPageError?<Pressable style={styles.toast} accessibilityRole="button" onPress={()=>void feed.fetchNextPage()}><Text style={styles.white}>Could not load more · Retry</Text></Pressable>:null}
  </View>;
}

function ReelPage({post,token,height,index,total,visible,showPoster,likeDisabled,onLike,onPrevious,onNext}:{post:Post;token:string;height:number;index:number;total:number;visible:boolean;showPoster:boolean;likeDisabled:boolean;onLike:()=>void;onPrevious:()=>void;onNext:()=>void}){
  if(!showPoster)return <View style={[styles.reel,{height}]}><Loading label="Checking reel access…"/></View>;
  return <View style={[styles.reel,{height}]} accessibilityLabel={'Reel by '+post.author.username}>
    {showPoster&&post.hasPoster?<Image source={posterSource(post.organizationId,post.id,token)} cachePolicy="none" recyclingKey={post.id} contentFit="contain" style={StyleSheet.absoluteFill} accessibilityLabel="Reel cover"/>:null}
    {visible?<ReelPlayer key={post.id} token={token} orgId={post.organizationId} postId={post.id}/>:null}
    <View pointerEvents="none" style={styles.privacy}>
      <MaterialIcons name="lock-outline" size={15} color="#DDF2E9"/>
      <Text style={styles.pillText}>{audienceLabel(post.audience,post.audienceGroup)}{formatMeasuredDuration(post.videoDurationMs)?' · '+formatMeasuredDuration(post.videoDurationMs):''}</Text>
    </View>
    <View style={styles.sideActions}>
      <ReelAction icon={post.isLiked?'favorite':'favorite-border'} label={post.isLiked?'Unlike reel':'Like reel'} count={post.likeCount} color={post.isLiked?'#F29A99':'white'} onPress={onLike} disabled={likeDisabled}/>
      <ReelAction icon="chat-bubble-outline" label="Open reel comments" count={post.commentCount} onPress={()=>router.push({pathname:'/comments',params:{postId:post.id,author:post.author.username}})} disabled={!showPoster}/>
      <ReelAction icon="keyboard-arrow-up" label="Previous reel" onPress={onPrevious} disabled={index===0}/>
      <ReelAction icon="keyboard-arrow-down" label="Next reel" onPress={onNext} disabled={index===total-1}/>
    </View>
    <View style={styles.captionPanel}>
      <View style={styles.author}><Avatar name={post.author.username} size={35}/><View style={{flex:1}}><Text style={styles.authorText}>{post.author.username}</Text><Text style={styles.privateText}>Private community reel</Text></View></View>
      {post.caption?<Text style={styles.caption} numberOfLines={3}>{post.caption}</Text>:null}
      <Text style={styles.hint}>Swipe up for the next reel</Text>
    </View>
  </View>;
}
function ReelAction({icon,label,count,onPress,disabled,color='white'}:{icon:React.ComponentProps<typeof MaterialIcons>['name'];label:string;count?:number;onPress:()=>void;disabled?:boolean;color?:string}){
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{disabled,selected:label==='Unlike reel'}} disabled={disabled} onPress={onPress} style={[styles.action,disabled&&{opacity:.42}]}>
    <MaterialIcons name={icon} color={color} size={27}/>{count!==undefined?<Text style={styles.actionCount}>{count}</Text>:null}
  </Pressable>;
}
const styles=StyleSheet.create({
  checking:{flex:1,justifyContent:'center',alignItems:'center'},screen:{flex:1,backgroundColor:'#0E211F'},reel:{backgroundColor:'#0B1C1B',overflow:'hidden',width:'100%'},
  topBar:{position:'absolute',top:10,left:12,right:12,flexDirection:'row',alignItems:'center',justifyContent:'space-between'},
  topButtons:{flexDirection:'row',gap:8},circle:{height:42,width:42,borderRadius:21,backgroundColor:'rgba(11,33,30,.88)',alignItems:'center',justifyContent:'center',borderWidth:1,borderColor:'rgba(255,255,255,.25)'},
  pagePill:{backgroundColor:'rgba(11,33,30,.88)',borderRadius:18,paddingHorizontal:12,paddingVertical:9},
  pillText:{color:'#E7F5F0',fontSize:12,fontWeight:'700'},
  privacy:{position:'absolute',top:60,left:12,flexDirection:'row',alignItems:'center',gap:5,backgroundColor:'rgba(11,33,30,.85)',paddingHorizontal:10,paddingVertical:8,borderRadius:12},
  sideActions:{position:'absolute',right:10,bottom:182,gap:8,alignItems:'center'},
  action:{width:53,minHeight:46,justifyContent:'center',alignItems:'center',gap:2,backgroundColor:'rgba(11,33,30,.8)',borderRadius:17,paddingVertical:6},
  actionCount:{color:'white',fontWeight:'700',fontSize:12},
  captionPanel:{position:'absolute',left:0,right:0,bottom:0,minHeight:140,backgroundColor:'rgba(11,33,30,.94)',padding:16,gap:8},
  author:{flexDirection:'row',alignItems:'center',gap:10},
  authorText:{color:'white',fontSize:16,fontWeight:'800'},privateText:{color:'#B0CCC3',fontSize:11},caption:{fontSize:15,lineHeight:21,color:'white'},
  hint:{color:'#B0CCC3',fontSize:11},toast:{position:'absolute',top:106,left:12,right:12,borderRadius:12,backgroundColor:'#814342',padding:12},white:{color:'white'},
  empty:{flex:1,justifyContent:'center',padding:28,gap:16,backgroundColor:colors.bg},emptyIcon:{height:84,width:84,borderRadius:26,backgroundColor:colors.primarySoft,alignItems:'center',justifyContent:'center'},
  emptyTitle:{fontSize:28,fontWeight:'800',color:colors.ink},emptyText:{fontSize:15,lineHeight:23,color:colors.muted},
});
