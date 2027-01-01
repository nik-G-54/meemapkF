import React,{useEffect,useState} from 'react';
import { Modal,Pressable,StyleSheet,Text,View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Slider from '@react-native-community/slider';
import { useEvent } from 'expo';
import { useVideoPlayer,VideoView,type VideoPlayer } from 'expo-video';
import { VideoDraft } from '../../connect/types';
import { formatVideoDuration } from '../../connect/media';
import { colors,font,radius,space } from '../../connect/theme';
import { Button,InlineError } from './ui';

// Expo Video exposes exact seeking via an imperative native property.
function seekFrame(player:VideoPlayer,ms:number){player.currentTime=ms/1000;}

export function VideoCoverPicker({video,onClose,onSelect}:{video:VideoDraft;onClose:()=>void;onSelect:(ms?:number)=>void}){
  const player=useVideoPlayer(video.uri,p=>{p.muted=true;p.loop=false;});
  const {status}=useEvent(player,'statusChange',{status:player.status});
  const [position,setPosition]=useState(video.coverMs??0);
  const durationMs=status==='readyToPlay'&&Number.isFinite(player.duration)&&player.duration>0?Math.round(player.duration*1000):video.durationMs||0;
  const maxPosition=Math.max(0,durationMs-250);
  const current=Math.min(position,maxPosition);
  useEffect(()=>{if(status==='readyToPlay'&&video.coverMs!==undefined)seekFrame(player,video.coverMs);},[player,status,video.coverMs]);
  const seek=(ms:number)=>{setPosition(ms);if(status==='readyToPlay')seekFrame(player,ms);};
  return <Modal visible animationType="slide" onRequestClose={onClose}>
    <SafeAreaView style={styles.root}>
      <View style={styles.header}><Text style={styles.title}>Choose video cover</Text><Pressable accessibilityRole="button" onPress={onClose}><Text style={styles.link}>Cancel</Text></Pressable></View>
      <Text style={styles.help}>Choose a frame that represents your video. Only your selected audience can see the cover.</Text>
      <VideoView player={player} style={styles.video} nativeControls={false} contentFit="contain"/>
      {status==='error'?<InlineError message="This video could not be previewed. Try another clip or use an automatic cover."/>:null}
      <Text style={styles.timestamp}>{formatVideoDuration(current)} / {formatVideoDuration(durationMs)}</Text>
      <Slider accessibilityLabel="Cover frame timestamp" minimumValue={0} maximumValue={Math.max(1,maxPosition)} value={current} step={Math.min(100,Math.max(1,maxPosition))} disabled={status!=='readyToPlay'||maxPosition===0} onValueChange={seek} minimumTrackTintColor={colors.primary} maximumTrackTintColor={colors.border} thumbTintColor={colors.primary}/>
      <Button title="Use selected cover" disabled={status!=='readyToPlay'||!durationMs} onPress={()=>onSelect(Math.round(current))}/>
      <Pressable accessibilityRole="button" onPress={()=>onSelect(undefined)} style={styles.auto}><Text style={styles.link}>Use automatic cover</Text></Pressable>
    </SafeAreaView>
  </Modal>;
}
const styles=StyleSheet.create({root:{flex:1,backgroundColor:colors.bg,padding:space.lg,gap:space.lg},header:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',gap:space.md},title:{fontSize:font.title,color:colors.ink,fontWeight:'800',flex:1},link:{color:colors.primary,fontSize:font.body,fontWeight:'700'},help:{color:colors.muted,fontSize:font.body,lineHeight:23},video:{width:'100%',aspectRatio:16/9,backgroundColor:'#102322',borderRadius:radius.md},timestamp:{color:colors.ink,fontSize:font.body,textAlign:'center',fontVariant:['tabular-nums']},auto:{alignItems:'center',padding:space.md}});
