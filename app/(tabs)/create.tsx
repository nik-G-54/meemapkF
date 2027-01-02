import React,{useCallback,useEffect,useState} from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router,useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { VideoCoverPicker } from '../../src/components/connect/video-cover-picker';
import { DraftVideoPreview } from '../../src/components/connect/draft-video-preview';
import { CanvasStudio } from '../../src/components/canvas/CanvasStudio';
import { useActiveMembership, useSession } from '../../src/connect/session-store';
import {saveText,discardText,retryText,useOfflineScope,useOutbox} from '../../src/connect/offline';
import {useConnection} from '../../src/connect/network';
import { useCreatePost } from '../../src/connect/queries';
import { Audience, Membership, PhotoDraft, PostType, VideoDraft, StudioMotion, StudioDraft } from '../../src/connect/types';
import { API_BASE_URL,connectApi,displayError,reelsBackendReady,reelsBackendWarning,videoUploadLimit,studioBackendReady } from '../../src/connect/api';
import { formatMediaSize,formatVideoDuration } from '../../src/connect/media';
import { audienceChoices } from '../../src/connect/audience';
import { colors,font,radius,space } from '../../src/connect/theme';
import { Button, Chip, InlineError } from '../../src/components/connect/ui';
const options:{type:PostType;label:string;icon:React.ComponentProps<typeof MaterialIcons>['name']}[]=[{type:'text',label:'Update',icon:'notes'},{type:'photo',label:'Photo',icon:'photo-library'},{type:'achievement',label:'Win',icon:'emoji-events'},{type:'event',label:'Memory',icon:'event'},{type:'video',label:'Video',icon:'videocam'},{type:'reel',label:'Reel',icon:'movie'}];
export default function CreateScreen(){
  const membership=useActiveMembership(),epoch=useSession(s=>s.epoch);
  const {mode,request}=useLocalSearchParams<{mode?:string;request?:string}>();
  return membership?<CreateDraft key={membership.id+':'+epoch+':'+(request||'')} membership={membership} initialType={mode==='reel'?'reel':'text'}/>:null;
}
function CreateDraft({membership,initialType}:{membership:Membership;initialType:PostType}){
  const mutation=useCreatePost();
  const scope=useOfflineScope(),{rows,error:storageError}=useOutbox(scope),online=useConnection(s=>s.online),localOnly=useSession(s=>s.localOnly);
  const [saving,setSaving]=useState(false),[localMessage,setLocalMessage]=useState('');
  const info=useQuery({queryKey:['connect-info',API_BASE_URL],queryFn:({signal})=>connectApi.info(signal),retry:false});
  const [audience,setAudience]=useState<Audience>('organization');
  const audiences=audienceChoices(membership);
  const selected=audiences.find(value=>value.value===audience);
  const [caption,setCaption]=useState(''),[type,setType]=useState<PostType>(initialType),[photo,setPhoto]=useState<PhotoDraft>(),[video,setVideo]=useState<VideoDraft>(),[progress,setProgress]=useState<number|null>(null),[studio,setStudio]=useState(false),[coverPicker,setCoverPicker]=useState(false),[error,setError]=useState('');
  const [artwork,setArtwork]=useState<StudioDraft>(), studioReady=studioBackendReady(info.data);
  const isReel=type==='reel',videoType=type==='video'||isReel;
  const maxBytes=videoUploadLimit(info.data,type),maxMb=maxBytes/1024/1024;
  const limits=info.data?.reelLimits??{minMs:3000,maxMs:60000};
  const reelRange=limits.minMs/1000+'–'+limits.maxMs/1000+' seconds';
  const videoUri=video?.uri;
  const updateVideoDuration=useCallback((uri:string,durationMs:number)=>{
    setVideo(current=>current&&current.uri===uri&&current.durationMs!==durationMs?{...current,durationMs}:current);
  },[setVideo]);
  useEffect(()=>()=>{if(process.env.EXPO_OS==='web'&&videoUri?.startsWith('blob:'))URL.revokeObjectURL(videoUri);},[videoUri]);
  const choosePhoto=async()=>{
    setError('');
    try{
      const r=await ImagePicker.launchImageLibraryAsync({mediaTypes:['images'],quality:0.72,allowsMultipleSelection:false});
      if(r.canceled)return;
      const a=r.assets[0];
      if(a.fileSize&&a.fileSize>4*1024*1024){setError('Choose a photo under 4 MB.');return;}
      const mimeType=a.mimeType||'image/jpeg';
      if(!['image/jpeg','image/png','image/webp'].includes(mimeType)){setError('Choose a JPEG, PNG or WebP photo.');return;}
      setVideo(undefined);setArtwork(undefined);
      setPhoto({uri:a.uri,name:a.fileName||'photo.jpg',mimeType,file:a.file});
      if(type==='text'||type==='meme'||videoType)setType('photo');
    }catch(e){setError(displayError(e));}
  };
  const chooseVideo=async()=>{
    setError('');
    try{
      const r=await ImagePicker.launchImageLibraryAsync({mediaTypes:['videos'],allowsMultipleSelection:false,allowsEditing:false});
      if(r.canceled)return;
      const a=r.assets[0];
      const releaseRejected=()=>{if(process.env.EXPO_OS==='web'&&a.uri.startsWith('blob:'))URL.revokeObjectURL(a.uri);};
      if(a.fileSize&&a.fileSize>maxBytes){releaseRejected();setError('Choose an MP4 video up to '+maxMb+' MB.');return;}
      if(a.mimeType&&a.mimeType!=='video/mp4'){releaseRejected();setError('Choose an MP4 video. Other formats are not supported yet.');return;}
      setVideo({uri:a.uri,name:a.fileName||'clip.mp4',mimeType:'video/mp4',file:a.file,bytes:a.fileSize,durationMs:a.duration&&Number.isFinite(a.duration)?a.duration*(process.env.EXPO_OS==='web'?1000:1):undefined});
      setPhoto(undefined);setArtwork(undefined);setType(isReel?'reel':'video');
    }catch(e){setError(displayError(e));}
  };
  const selectType=(next:PostType)=>{
    setType(next);if(next!=='reel')setArtwork(undefined);
    if(next==='video'||next==='reel')setPhoto(undefined);
    else {setVideo(undefined);setCoverPicker(false);}
    if(next==='text')setPhoto(undefined);
  };
  const textOnly=type==='text'&&!photo&&!video&&!artwork;
  const saveLocal=async(queue:boolean)=>{
    if(saving||!textOnly||!selected)return;setSaving(true);setError('');try{await saveText(scope,caption,audience,selected.group,queue);setLocalMessage(queue?'Text update queued. It will send when connected.':'Text draft saved on this device.');if(queue)setCaption('');}catch(e){setError(displayError(e));}finally{setSaving(false);}
  };
  const publish=async()=>{
    setError('');
    if(!online||localOnly){if(textOnly){await saveLocal(true);return;}setError('Reconnect before publishing media. Save a text draft while offline.');return;}
    if(!caption.trim()&&!photo&&!video&&!artwork){setError('Write something or attach media.');return;}
    if(video?.bytes&&video.bytes>maxBytes){setError('Choose an MP4 video up to '+maxMb+' MB.');return;}
    if(videoType&&!video&&!artwork){setError('Attach an MP4 video to continue.');return;}
    if((type==='photo'||type==='meme')&&!photo){setError('Attach a photo to continue.');return;}
    if(isReel&&info.data&&!reelsBackendReady(info.data)){setError(reelsBackendWarning);return;}
    if(!selected){setError('Choose an available audience.');return;}
    if(type==='announcement'&&membership.role!=='admin'){setError('Only organization admins can publish announcements.');return;}
    try{
      setProgress(null);
      const result=await mutation.mutateAsync({caption:caption.trim(),type,audience,photo,video,studio:artwork,onUploadProgress:setProgress});
      setCaption('');setPhoto(undefined);setVideo(undefined);setArtwork(undefined);setType('text');setAudience('organization');setCoverPicker(false);if(isReel)router.navigate({pathname:'/(tabs)/reels',params:{published:result.post.id}});else router.navigate('/(tabs)');
    }catch(e){setError(displayError(e));}finally{setProgress(null);}
  };
  return <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
    {!online||localOnly?<InlineError message="Offline · text updates can be queued; media requires a connection."/>:null}
    {storageError?<InlineError message={storageError}/>:null}
    {localMessage?<Text accessibilityLiveRegion="polite" style={styles.muted}>{localMessage}</Text>:null}
    <View style={styles.audience}><MaterialIcons name="lock-outline" size={26} color={colors.primary}/><View style={{flex:1,gap:space.xs}}><Text style={styles.heading}>Sharing with {membership.organization.name}</Text><Text style={styles.muted}>Choose who can view your content.</Text></View></View>
    <View style={styles.audiencePanel}><Text style={styles.heading}>Audience</Text>{audiences.map(choice=><Pressable key={choice.value} accessibilityRole="radio" accessibilityLabel={choice.title} accessibilityState={{checked:audience===choice.value,disabled:mutation.isPending}} disabled={mutation.isPending} onPress={()=>setAudience(choice.value)} style={[styles.audienceChoice,audience===choice.value&&styles.selected]}><MaterialIcons name={choice.value==='organization'?'groups':choice.value==='cohort'?'school':'workspaces'} size={24} color={colors.primary}/><View style={{flex:1,gap:space.xs}}><Text style={styles.heading}>{choice.title}</Text><Text style={styles.muted}>{choice.detail}</Text></View><MaterialIcons name={audience===choice.value?'radio-button-checked':'radio-button-unchecked'} size={22} color={audience===choice.value?colors.primary:colors.muted}/></Pressable>)}</View>
    <Text style={styles.heading}>Post type</Text><View style={styles.types}>{options.map(o=><Pressable accessibilityRole="button" accessibilityState={{selected:type===o.type}} key={o.type} disabled={mutation.isPending} onPress={()=>selectType(o.type)} style={[styles.type,type===o.type&&styles.selected]}><MaterialIcons name={o.icon} size={22} color={type===o.type?colors.primary:colors.muted}/><Text style={styles.typeText}>{o.label}</Text></Pressable>)}</View>
    {isReel?<View style={styles.audience}><MaterialIcons name="movie" size={26} color={colors.primary}/><View style={{flex:1,gap:space.xs}}><Text style={styles.heading}>Short video · {reelRange}</Text><Text style={styles.muted}>MP4 up to {maxMb} MB. Portrait clips work best; only your chosen audience can watch.</Text></View></View>:null}
    {isReel&&info.data&&!reelsBackendReady(info.data)?<InlineError message={reelsBackendWarning}/>:null}
    {membership.role==='admin'?<Pressable accessibilityRole="button" accessibilityLabel="Announcement (admin only)" accessibilityState={{selected:type==='announcement'}} disabled={mutation.isPending} onPress={()=>selectType('announcement')} style={[styles.adminOption,type==='announcement'&&styles.selected]}><MaterialIcons name="campaign" size={23} color={colors.primary}/><View style={{flex:1}}><Text style={styles.heading}>Announcement</Text><Text style={styles.muted}>Organization admin only</Text></View>{type==='announcement'?<MaterialIcons name="check-circle" size={20} color={colors.primary}/>:null}</Pressable>:null}
    {type==='meme'?<Chip label="Meme Studio artwork"/>:null}
    <View style={styles.field}><TextInput accessibilityLabel="Post caption" multiline editable={!mutation.isPending} maxLength={1000} value={caption} onChangeText={setCaption} placeholder="What would you like to share?" placeholderTextColor={colors.muted} style={styles.caption}/><Text style={styles.counter}>{caption.length}/1000</Text></View>
    {photo?<View style={styles.preview}><Image source={{uri:photo.uri}} contentFit="cover" style={styles.image}/><Pressable accessibilityRole="button" accessibilityLabel="Remove photo" disabled={mutation.isPending} onPress={()=>{setPhoto(undefined);if(type==='meme'||type==='photo')setType('text');}} style={styles.remove}><MaterialIcons name="close" size={22} color={colors.white}/></Pressable></View>:null}
    {video?<View style={styles.videoAttachment}>
      <MaterialIcons name="video-file" size={36} color={colors.primary}/>
      <View style={{flex:1,gap:space.xs}}><Text numberOfLines={2} style={styles.heading}>{video.name}</Text>
      <Text style={styles.muted}>MP4{video.bytes?' · '+formatMediaSize(video.bytes):''}{video.durationMs?' · '+Math.max(1,Math.round(video.durationMs/1000))+' s':''} · Private upload</Text></View>
      <Pressable accessibilityRole="button" accessibilityLabel="Remove video" disabled={mutation.isPending} onPress={()=>{setVideo(undefined);setCoverPicker(false);}}><MaterialIcons name="close" size={24} color={colors.muted}/></Pressable>
    </View>:null}
    {video&&!coverPicker?<DraftVideoPreview key={video.uri+':'+String(video.coverMs)} video={video} onDuration={updateVideoDuration}/>:null}
    {video?<Pressable accessibilityRole="button" accessibilityLabel="Choose cover" onPress={()=>setCoverPicker(true)} disabled={mutation.isPending} style={styles.tool}><MaterialIcons name="image" size={22} color={colors.primary}/><Text style={styles.toolText}>Choose cover · {video.coverMs===undefined?'Automatic':formatVideoDuration(video.coverMs)}</Text></Pressable>:null}
    {video&&coverPicker?<VideoCoverPicker key={video.uri} video={video} onClose={()=>setCoverPicker(false)} onSelect={coverMs=>{setVideo(current=>current?{...current,coverMs}:current);setCoverPicker(false);}}/>:null}
    {isReel?<Pressable accessibilityRole="button" accessibilityLabel="Create reel with Studio" disabled={mutation.isPending||!studioReady} onPress={()=>setStudio(true)} style={[styles.tool,!studioReady&&{opacity:0.5}]}><MaterialIcons name="draw" size={25} color={colors.primary}/><Text style={styles.toolText}>Create reel with Studio</Text></Pressable>:null}
    {isReel&&!studioReady?<Text style={styles.muted}>Studio reel rendering requires the Phase 4D backend.</Text>:null}
    {isReel&&artwork?<View style={styles.audiencePanel}>
      <View style={styles.preview}><Image source={{uri:artwork.image.uri}} contentFit="contain" style={{width:'100%',height:280,backgroundColor:colors.ink}}/><Pressable accessibilityRole="button" accessibilityLabel="Remove reel artwork" disabled={mutation.isPending} onPress={()=>setArtwork(undefined)} style={styles.remove}><MaterialIcons name="close" size={22} color={colors.white}/></Pressable></View>
      <Text style={styles.heading}>Clip duration</Text><View style={styles.types}>{(info.data?.studioDurations??[]).map(seconds=><Pressable key={seconds} accessibilityRole="button" accessibilityState={{selected:artwork.seconds===seconds}} disabled={mutation.isPending} onPress={()=>setArtwork({...artwork,seconds})} style={[styles.type,artwork.seconds===seconds&&styles.selected]}><Text style={styles.typeText}>{seconds}s</Text></Pressable>)}</View>
      <Text style={styles.heading}>Artwork motion</Text><View style={styles.types}>{(['still','zoom','pan'] as StudioMotion[]).map(motion=><Pressable key={motion} accessibilityRole="button" accessibilityState={{selected:artwork.motion===motion}} disabled={mutation.isPending} onPress={()=>setArtwork({...artwork,motion})} style={[styles.type,artwork.motion===motion&&styles.selected]}><Text style={styles.typeText}>{motion==='still'?'Still':motion==='zoom'?'Slow zoom':'Pan'}</Text></Pressable>)}</View>
      <Text style={styles.muted}>Review the artwork before publishing. The server makes a silent portrait MP4; GIFs are captured as still frames.</Text>
    </View>:null}
    {!isReel?<View style={styles.tools}><Pressable accessibilityRole="button" disabled={mutation.isPending} onPress={()=>void choosePhoto()} style={styles.tool}><MaterialIcons name="add-photo-alternate" size={25} color={colors.primary}/><Text style={styles.toolText}>Add photo</Text></Pressable><Pressable accessibilityRole="button" disabled={mutation.isPending} onPress={()=>setStudio(true)} style={styles.tool}><MaterialIcons name="draw" size={25} color={colors.primary}/><Text style={styles.toolText}>Meme Studio</Text></Pressable></View>:null}
    <Pressable accessibilityRole="button" accessibilityLabel="Attach MP4 video" disabled={mutation.isPending} onPress={()=>void chooseVideo()} style={styles.tool}><MaterialIcons name="video-library" size={25} color={colors.primary}/><Text style={styles.toolText}>Attach MP4 video</Text></Pressable>
    {isReel&&video?.durationMs&&(video.durationMs<limits.minMs||video.durationMs>limits.maxMs)?<InlineError message={'Estimated duration is outside '+reelRange+'. Choose another clip; the server validates the actual duration.'}/>:null}
    <Text style={styles.muted}>Share only media you have permission to share. Photos up to 4 MB; selected MP4 type up to {maxMb} MB.</Text>
    {mutation.isPending&&(video||artwork)?<View style={styles.uploadProgress}><Text accessibilityLiveRegion="polite" style={styles.heading}>{progress===null?'Uploading video…':progress===100?(artwork?'Rendering private reel…':'Generating video cover…'):'Uploading video · '+progress+'%'}</Text>{progress!==null?<View style={styles.progressTrack}><View style={[styles.progressFill,{width:progress+'%'}]}/></View>:null}</View>:null}
    {textOnly?<View style={styles.tools}><Button title="Save text draft" kind="secondary" busy={saving} onPress={()=>void saveLocal(false)}/>{online&&!localOnly?<Button title="Queue text update" kind="secondary" busy={saving} onPress={()=>void saveLocal(true)}/>:null}</View>:null}
    {rows.length?<View style={styles.audiencePanel}><Text style={styles.heading}>Saved text and outbox</Text>{rows.map(row=><View key={row.id} style={styles.audienceChoice}><View style={{flex:1,gap:space.xs}}><Text style={styles.heading} numberOfLines={2}>{row.caption}</Text><Text style={styles.muted}>{row.state==='draft'?'Saved draft':row.state==='failed'?'Needs attention':'Pending sync'} · {row.audience}{row.expectedGroup?' · '+row.expectedGroup:''}</Text>{row.lastError?<Text style={styles.muted}>{row.lastError}</Text>:null}</View>{row.state==='draft'?<Button title="Restore" kind="secondary" onPress={()=>{setCaption(row.caption);setType('text');setPhoto(undefined);setVideo(undefined);setArtwork(undefined);const choice=audiences.find(c=>c.value===row.audience&&c.group===row.expectedGroup);setAudience(choice?.value??'organization');if(!choice)setError('The saved audience changed. Review before sending.');}}/>:row.state==='failed'?<Button title="Retry" kind="secondary" onPress={()=>void retryText(row).catch(e=>setError(displayError(e)))}/>:null}<Pressable accessibilityRole="button" accessibilityLabel="Discard saved update" onPress={()=>void discardText(scope,row.id).catch(e=>setError(displayError(e)))}><MaterialIcons name="delete-outline" size={26} color={colors.muted}/></Pressable></View>)}</View>:null}
    {error?<InlineError message={error}/>:null}
    <Button title={!online||localOnly?'Queue text update':audience==='organization'?'Publish to community':audience==='cohort'?'Publish to class of '+(selected?.group||'your cohort'):'Publish to '+(selected?.group||'your')+' team'} onPress={()=>void publish()} busy={mutation.isPending||saving}/>
    {studio?<CanvasStudio visible={studio} mode={isReel?'reel':'post'} onClose={()=>setStudio(false)} onComplete={result=>{
      setVideo(undefined);
      if(isReel){setPhoto(undefined);setArtwork({image:{uri:result.imageUri,name:'reel-artwork.jpg',mimeType:'image/jpeg'},seconds:info.data?.studioDurations?.[0]??3,motion:'zoom'});setCaption(result.caption||caption);return;}
      setArtwork(undefined);setPhoto({uri:result.imageUri,name:'meme.jpg',mimeType:'image/jpeg'});setType('meme');setCaption(result.caption||caption);
      // Artwork is attached as a draft; publishing remains explicit.
      Alert.alert('Artwork attached','Review your draft and selected audience before publishing.');
    }}/>:null}
  </ScrollView>;
}
const styles=StyleSheet.create({videoAttachment:{flexDirection:'row',alignItems:'center',gap:space.md,padding:space.md,borderRadius:radius.md,backgroundColor:colors.primarySoft},uploadProgress:{gap:space.sm},progressTrack:{height:6,borderRadius:3,overflow:'hidden',backgroundColor:colors.border},progressFill:{height:6,backgroundColor:colors.primary},content:{padding:space.lg,gap:space.lg,backgroundColor:colors.bg,flexGrow:1},audience:{flexDirection:'row',alignItems:'center',gap:space.md,backgroundColor:colors.primarySoft,borderRadius:radius.lg,padding:space.lg},audiencePanel:{gap:space.sm},audienceChoice:{flexDirection:'row',gap:space.md,alignItems:'center',backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border,borderRadius:radius.md,padding:space.md,minHeight:62},adminOption:{flexDirection:'row',alignItems:'center',gap:space.md,backgroundColor:colors.surface,borderColor:colors.border,borderWidth:1,borderRadius:radius.md,padding:space.md},heading:{color:colors.ink,fontWeight:'700',fontSize:font.body},muted:{color:colors.muted,fontSize:font.small,lineHeight:20},types:{flexDirection:'row',gap:space.sm,flexWrap:'wrap'},type:{flex:1,minWidth:66,alignItems:'center',gap:space.sm,backgroundColor:colors.surface,borderColor:colors.border,borderWidth:1,paddingVertical:space.md,borderRadius:radius.md},selected:{backgroundColor:colors.primarySoft,borderColor:colors.primary},typeText:{color:colors.ink,fontSize:font.caption,fontWeight:'600'},field:{backgroundColor:colors.surface,borderRadius:radius.lg,borderWidth:1,borderColor:colors.border,padding:space.md},caption:{minHeight:150,textAlignVertical:'top',fontSize:font.body,color:colors.ink,lineHeight:23},counter:{textAlign:'right',fontSize:font.caption,color:colors.muted},tools:{flexDirection:'row',gap:space.md},tool:{flex:1,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:space.sm,backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border,borderRadius:radius.md,padding:space.md,minHeight:52},toolText:{fontSize:font.small,fontWeight:'700',color:colors.primaryDark},preview:{borderRadius:radius.lg,overflow:'hidden',backgroundColor:colors.surface},image:{width:'100%',aspectRatio:4/3},remove:{position:'absolute',top:space.sm,right:space.sm,width:40,height:40,backgroundColor:colors.ink,borderRadius:radius.full,alignItems:'center',justifyContent:'center'}});
