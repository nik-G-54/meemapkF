import React,{useCallback,useEffect,useMemo,useState} from 'react';
import {ActivityIndicator,AppState,Pressable,StyleSheet,Text,View} from 'react-native';
import {useFocusEffect} from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import {useEvent} from 'expo';
import {VideoView,useVideoPlayer,type VideoSource,type VideoPlayer} from 'expo-video';
import {displayError,privateVideoBlob,privateVideoSource} from '../../connect/api';
import {colors} from '../../connect/theme';

// Expo Video's shared native object exposes mutable playback properties.
function setPlayerMuted(player:VideoPlayer,muted:boolean){player.muted=muted;}
type Props={token:string;orgId:string;postId:string};
// This component is mounted ONLY in the selected, visible, authorized reel.
// Native uses protected range reads; web has one ephemeral, bounded Blob.
export function ReelPlayer({token,orgId,postId}:Props){
  const [attempt,setAttempt]=useState(0),[uri,setUri]=useState<string>(),[error,setError]=useState('');
  useEffect(()=>{
    if(process.env.EXPO_OS!=='web')return;
    const abort=new AbortController();
    let objectUrl:string|undefined;
    void privateVideoBlob(orgId,postId,token,abort.signal).then(blob=>{
      if(!abort.signal.aborted){objectUrl=URL.createObjectURL(blob);setUri(objectUrl);}
    }).catch(e=>{if(!abort.signal.aborted)setError(displayError(e));});
    return ()=>{abort.abort();if(objectUrl)URL.revokeObjectURL(objectUrl);};
  },[token,orgId,postId,attempt]);
  const retry=()=>{setUri(undefined);setError('');setAttempt(v=>v+1);};
  const source=useMemo<VideoSource>(()=>process.env.EXPO_OS==='web'?{uri:uri??'',contentType:'progressive'}:privateVideoSource(orgId,postId,token),[uri,orgId,postId,token]);
  if(process.env.EXPO_OS==='web'&&!uri)return <View pointerEvents="box-none" style={styles.center}>
    {error?<MediaError message={error} onRetry={retry}/>:<ActivityIndicator accessibilityLabel="Loading private reel" color={colors.white} size="large"/>}
  </View>;
  return <MountedPlayer key={attempt} source={source} retry={retry}/>;
}

function MountedPlayer({source,retry}:{source:VideoSource;retry:()=>void}){
  const player=useVideoPlayer(source,p=>{p.loop=true;p.muted=true;});
  const {status}=useEvent(player,'statusChange',{status:player.status});
  const {isPlaying}=useEvent(player,'playingChange',{isPlaying:player.playing});
  const {muted}=useEvent(player,'mutedChange',{muted:player.muted});
  const [paused,setPaused]=useState(false);
  const stop=useCallback(()=>{try{player.pause();}catch{/* Already released on unmount. */}},[player]);
  // Immediate stop on native app background and navigation blur, in addition
  // to the parent unmount/release. Never start audio in the background.
  useFocusEffect(useCallback(()=>stop,[stop]));
  useEffect(()=>{
    const subscription=AppState.addEventListener('change',state=>{if(state!=='active')stop();});
    return ()=>{subscription.remove();stop();};
  },[stop]);
  useEffect(()=>{
    if(status==='readyToPlay'&&AppState.currentState==='active'&&!paused)player.play();
    if(paused)stop();
  },[status,paused,player,stop]);
  const togglePlay=()=>{
    if(isPlaying){setPaused(true);stop();}
    else {setPaused(false);if(AppState.currentState==='active')player.play();}
  };
  return <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
    <VideoView accessibilityLabel="Active reel video" player={player} style={styles.video} contentFit="contain" surfaceType="textureView" nativeControls={false} allowsPictureInPicture={false} fullscreenOptions={{enable:false}}/>
    {status==='error'?<View pointerEvents="box-none" style={styles.center}><MediaError message="Could not play this clip." onRetry={retry}/></View>:status!=='readyToPlay'?<View pointerEvents="none" style={styles.center}><ActivityIndicator accessibilityLabel="Buffering reel" color={colors.white} size="large"/></View>:null}
    <View style={styles.controls}>
      <Pressable accessibilityRole="button" accessibilityLabel={isPlaying?'Pause reel':'Play reel'} disabled={status!=='readyToPlay'} onPress={togglePlay} style={styles.button}><MaterialIcons name={isPlaying?'pause':'play-arrow'} size={24} color="white"/></Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel={muted?'Unmute reel':'Mute reel'} onPress={()=>setPlayerMuted(player,!muted)} style={styles.button}><MaterialIcons name={muted?'volume-off':'volume-up'} size={23} color="white"/></Pressable>
    </View>
  </View>;
}
function MediaError({message,onRetry}:{message:string;onRetry:()=>void}){
  return <View style={styles.error}><Text style={styles.errorText}>{message}</Text><Pressable accessibilityRole="button" accessibilityLabel="Retry reel playback" onPress={onRetry} style={styles.button}><MaterialIcons name="refresh" size={24} color="white"/></Pressable></View>;
}
const styles=StyleSheet.create({
  // Web video is a replaced element: explicit dimensions prevent intrinsic
  // pixel-sized playback from being drawn over a full-size cover.
  video:{position:'absolute',left:0,top:0,width:'100%',height:'100%',backgroundColor:'#0B1C1B'},
  center:{...StyleSheet.absoluteFill,alignItems:'center',justifyContent:'center'},
  controls:{position:'absolute',left:16,bottom:182,flexDirection:'row',gap:8},
  button:{minWidth:46,height:46,borderRadius:23,backgroundColor:'rgba(10,33,30,0.86)',borderColor:'rgba(255,255,255,0.25)',borderWidth:1,alignItems:'center',justifyContent:'center'},
  error:{maxWidth:'80%',padding:16,borderRadius:16,backgroundColor:'#132B2A',alignItems:'center',gap:12},
  errorText:{color:'white',textAlign:'center'},
});
