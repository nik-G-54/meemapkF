import React,{useEffect,useState} from 'react';
import { ActivityIndicator,StyleSheet,Text,View } from 'react-native';
import { Image } from 'expo-image';
import { useEvent } from 'expo';
import { useVideoPlayer,VideoView,type VideoThumbnail,type VideoPlayer } from 'expo-video';
import { VideoDraft } from '../../connect/types';
import { automaticCoverMs,formatMeasuredDuration,hasMeasuredDuration } from '../../connect/media';
import { colors,font,radius,space } from '../../connect/theme';

const seek=(player:VideoPlayer,ms:number)=>{player.currentTime=ms/1000;};
/** Local paused draft only; feed never starts a player to generate previews. */
export function DraftVideoPreview({video,onDuration}:{video:VideoDraft;onDuration:(uri:string,ms:number)=>void}){
  const player=useVideoPlayer(video.uri,p=>{p.muted=true;p.loop=false;});
  const {status}=useEvent(player,'statusChange',{status:player.status});
  const load=useEvent(player,'sourceLoad');
  const measured=Math.round((load?.duration||player.duration||0)*1000);
  const durationMs=hasMeasuredDuration(measured)?measured:video.durationMs||0;
  const target=Math.max(0,Math.min(video.coverMs??automaticCoverMs(durationMs),durationMs-250));
  const [thumbnail,setThumbnail]=useState<VideoThumbnail>();
  useEffect(()=>{if(hasMeasuredDuration(measured))onDuration(video.uri,measured);},[measured,onDuration,video.uri]);
  useEffect(()=>{
    if(status!=='readyToPlay'||!hasMeasuredDuration(durationMs))return;
    let canceled=false;
    // Web lacks native image references; display the paused selected frame.
    seek(player,target);
    if(process.env.EXPO_OS!=='web')void player.generateThumbnailsAsync(target/1000,{maxWidth:640,maxHeight:640})
      .then(images=>{if(!canceled&&images[0])setThumbnail(images[0]);})
      .catch(()=>{/* Paused VideoView remains the fallback. */});
    return ()=>{canceled=true;};
  },[player,status,target,durationMs]);
  const duration=formatMeasuredDuration(durationMs);
  return <View style={styles.root}>
    <View style={styles.frame}>
      {thumbnail?<Image source={thumbnail} accessibilityLabel="Draft video thumbnail" contentFit="contain" style={styles.media}/>:<VideoView accessibilityLabel="Draft video preview" player={player} nativeControls={false} contentFit="contain" style={styles.media}/>}
      {status==='loading'&&!thumbnail?<ActivityIndicator style={styles.loading} color={colors.white}/>:null}
    </View>
    <View style={styles.details}><Text style={styles.label}>{status==='error'?'Preview unavailable on this device':video.coverMs===undefined?'Automatic cover preview':'Selected cover preview'}</Text><Text style={styles.label}>{duration||'Measuring duration…'}</Text></View>
    <Text style={styles.help}>The backend generates the saved thumbnail and verifies the actual duration when you publish.</Text>
  </View>;
}
const styles=StyleSheet.create({root:{gap:space.xs},frame:{aspectRatio:16/9,backgroundColor:'#102322',borderRadius:radius.md,overflow:'hidden'},media:{width:'100%',height:'100%'},loading:{position:'absolute',top:'45%',left:'48%'},details:{flexDirection:'row',justifyContent:'space-between',gap:space.sm},label:{fontWeight:'700',color:colors.ink,fontSize:font.small},help:{color:colors.muted,fontSize:font.caption}});
