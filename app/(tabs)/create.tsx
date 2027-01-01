import React,{useState} from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { CanvasStudio } from '../../src/components/canvas/CanvasStudio';
import { useActiveMembership, useSession } from '../../src/connect/session-store';
import { useCreatePost } from '../../src/connect/queries';
import { Audience, Membership, PhotoDraft, PostType } from '../../src/connect/types';
import { displayError } from '../../src/connect/api';
import { audienceChoices } from '../../src/connect/audience';
import { colors,font,radius,space } from '../../src/connect/theme';
import { Button, Chip, InlineError } from '../../src/components/connect/ui';
const options:{type:PostType;label:string;icon:React.ComponentProps<typeof MaterialIcons>['name']}[]=[{type:'text',label:'Update',icon:'notes'},{type:'photo',label:'Photo',icon:'photo-library'},{type:'achievement',label:'Win',icon:'emoji-events'},{type:'event',label:'Memory',icon:'event'}];
export default function CreateScreen(){
  const membership=useActiveMembership(),epoch=useSession(s=>s.epoch);
  return membership?<CreateDraft key={membership.id+':'+epoch} membership={membership}/>:null;
}
function CreateDraft({membership}:{membership:Membership}){
  const mutation=useCreatePost();
  const [audience,setAudience]=useState<Audience>('organization');
  const audiences=audienceChoices(membership);
  const selected=audiences.find(value=>value.value===audience);
  const [caption,setCaption]=useState(''),[type,setType]=useState<PostType>('text'),[photo,setPhoto]=useState<PhotoDraft>(),[studio,setStudio]=useState(false),[error,setError]=useState('');
  const choosePhoto=async()=>{
    setError('');
    try{
      const r=await ImagePicker.launchImageLibraryAsync({mediaTypes:['images'],quality:0.72,allowsMultipleSelection:false});
      if(r.canceled)return;
      const a=r.assets[0];
      if(a.fileSize&&a.fileSize>4*1024*1024){setError('Choose a photo under 4 MB.');return;}
      const mimeType=a.mimeType||'image/jpeg';
      if(!['image/jpeg','image/png','image/webp'].includes(mimeType)){setError('Choose a JPEG, PNG or WebP photo.');return;}
      setPhoto({uri:a.uri,name:a.fileName||'photo.jpg',mimeType,file:a.file});
      if(type==='text'||type==='meme')setType('photo');
    }catch(e){setError(displayError(e));}
  };
  const publish=async()=>{
    setError('');
    if(!caption.trim()&&!photo){setError('Write something or attach a photo.');return;}
    if((type==='photo'||type==='meme')&&!photo){setError('Attach a photo to continue.');return;}
    if(!selected){setError('Choose an available audience.');return;}
    if(type==='announcement'&&membership.role!=='admin'){setError('Only organization admins can publish announcements.');return;}
    try{
      await mutation.mutateAsync({caption:caption.trim(),type,audience,photo});
      setCaption('');setPhoto(undefined);setType('text');setAudience('organization');router.navigate('/(tabs)');
    }catch(e){setError(displayError(e));}
  };
  return <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
    <View style={styles.audience}><MaterialIcons name="lock-outline" size={26} color={colors.primary}/><View style={{flex:1,gap:space.xs}}><Text style={styles.heading}>Sharing with {membership.organization.name}</Text><Text style={styles.muted}>Choose who can view your post.</Text></View></View>
    <View style={styles.audiencePanel}><Text style={styles.heading}>Audience</Text>{audiences.map(choice=><Pressable key={choice.value} accessibilityRole="radio" accessibilityLabel={choice.title} accessibilityState={{checked:audience===choice.value,disabled:mutation.isPending}} disabled={mutation.isPending} onPress={()=>setAudience(choice.value)} style={[styles.audienceChoice,audience===choice.value&&styles.selected]}><MaterialIcons name={choice.value==='organization'?'groups':choice.value==='cohort'?'school':'workspaces'} size={24} color={colors.primary}/><View style={{flex:1,gap:space.xs}}><Text style={styles.heading}>{choice.title}</Text><Text style={styles.muted}>{choice.detail}</Text></View><MaterialIcons name={audience===choice.value?'radio-button-checked':'radio-button-unchecked'} size={22} color={audience===choice.value?colors.primary:colors.muted}/></Pressable>)}</View>
    <Text style={styles.heading}>Post type</Text><View style={styles.types}>{options.map(o=><Pressable accessibilityRole="button" accessibilityState={{selected:type===o.type}} key={o.type} disabled={mutation.isPending} onPress={()=>{setType(o.type);if(o.type==='text')setPhoto(undefined);}} style={[styles.type,type===o.type&&styles.selected]}><MaterialIcons name={o.icon} size={22} color={type===o.type?colors.primary:colors.muted}/><Text style={styles.typeText}>{o.label}</Text></Pressable>)}</View>
    {membership.role==='admin'?<Pressable accessibilityRole="button" accessibilityLabel="Announcement (admin only)" accessibilityState={{selected:type==='announcement'}} disabled={mutation.isPending} onPress={()=>setType('announcement')} style={[styles.adminOption,type==='announcement'&&styles.selected]}><MaterialIcons name="campaign" size={23} color={colors.primary}/><View style={{flex:1}}><Text style={styles.heading}>Announcement</Text><Text style={styles.muted}>Organization admin only</Text></View>{type==='announcement'?<MaterialIcons name="check-circle" size={20} color={colors.primary}/>:null}</Pressable>:null}
    {type==='meme'?<Chip label="Meme Studio artwork"/>:null}
    <View style={styles.field}><TextInput accessibilityLabel="Post caption" multiline editable={!mutation.isPending} maxLength={1000} value={caption} onChangeText={setCaption} placeholder="What would you like to share?" placeholderTextColor={colors.muted} style={styles.caption}/><Text style={styles.counter}>{caption.length}/1000</Text></View>
    {photo?<View style={styles.preview}><Image source={{uri:photo.uri}} contentFit="cover" style={styles.image}/><Pressable accessibilityRole="button" accessibilityLabel="Remove photo" disabled={mutation.isPending} onPress={()=>{setPhoto(undefined);if(type==='meme'||type==='photo')setType('text');}} style={styles.remove}><MaterialIcons name="close" size={22} color={colors.white}/></Pressable></View>:null}
    <View style={styles.tools}><Pressable accessibilityRole="button" disabled={mutation.isPending} onPress={()=>void choosePhoto()} style={styles.tool}><MaterialIcons name="add-photo-alternate" size={25} color={colors.primary}/><Text style={styles.toolText}>Add photo</Text></Pressable><Pressable accessibilityRole="button" disabled={mutation.isPending} onPress={()=>setStudio(true)} style={styles.tool}><MaterialIcons name="draw" size={25} color={colors.primary}/><Text style={styles.toolText}>Meme Studio</Text></Pressable></View>
    <Text style={styles.muted}>Use photos you own or have permission to share. JPEG, PNG or WebP, up to 4 MB.</Text>
    {error?<InlineError message={error}/>:null}
    <Button title={audience==='organization'?'Publish to community':audience==='cohort'?'Publish to class of '+(selected?.group||'your cohort'):'Publish to '+(selected?.group||'your')+' team'} onPress={()=>void publish()} busy={mutation.isPending}/>
    {studio?<CanvasStudio visible={studio} mode="post" onClose={()=>setStudio(false)} onComplete={result=>{
      setPhoto({uri:result.imageUri,name:'meme.jpg',mimeType:'image/jpeg'});setType('meme');setCaption(result.caption||caption);
      // Artwork is attached as a draft; publishing remains explicit.
      Alert.alert('Artwork attached','Review your draft and selected audience before publishing.');
    }}/>:null}
  </ScrollView>;
}
const styles=StyleSheet.create({content:{padding:space.lg,gap:space.lg,backgroundColor:colors.bg,flexGrow:1},audience:{flexDirection:'row',alignItems:'center',gap:space.md,backgroundColor:colors.primarySoft,borderRadius:radius.lg,padding:space.lg},audiencePanel:{gap:space.sm},audienceChoice:{flexDirection:'row',gap:space.md,alignItems:'center',backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border,borderRadius:radius.md,padding:space.md,minHeight:62},adminOption:{flexDirection:'row',alignItems:'center',gap:space.md,backgroundColor:colors.surface,borderColor:colors.border,borderWidth:1,borderRadius:radius.md,padding:space.md},heading:{color:colors.ink,fontWeight:'700',fontSize:font.body},muted:{color:colors.muted,fontSize:font.small,lineHeight:20},types:{flexDirection:'row',gap:space.sm,flexWrap:'wrap'},type:{flex:1,minWidth:66,alignItems:'center',gap:space.sm,backgroundColor:colors.surface,borderColor:colors.border,borderWidth:1,paddingVertical:space.md,borderRadius:radius.md},selected:{backgroundColor:colors.primarySoft,borderColor:colors.primary},typeText:{color:colors.ink,fontSize:font.caption,fontWeight:'600'},field:{backgroundColor:colors.surface,borderRadius:radius.lg,borderWidth:1,borderColor:colors.border,padding:space.md},caption:{minHeight:150,textAlignVertical:'top',fontSize:font.body,color:colors.ink,lineHeight:23},counter:{textAlign:'right',fontSize:font.caption,color:colors.muted},tools:{flexDirection:'row',gap:space.md},tool:{flex:1,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:space.sm,backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border,borderRadius:radius.md,padding:space.md,minHeight:52},toolText:{fontSize:font.small,fontWeight:'700',color:colors.primaryDark},preview:{borderRadius:radius.lg,overflow:'hidden',backgroundColor:colors.surface},image:{width:'100%',aspectRatio:4/3},remove:{position:'absolute',top:space.sm,right:space.sm,width:40,height:40,backgroundColor:colors.ink,borderRadius:radius.full,alignItems:'center',justifyContent:'center'}});
