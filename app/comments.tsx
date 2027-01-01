import React,{useState} from 'react';
import { KeyboardAvoidingView, Platform, FlatList, StyleSheet, Text, TextInput, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useComments,useComment } from '../src/connect/queries';
import { displayError } from '../src/connect/api';
import { colors,font,radius,space } from '../src/connect/theme';
import { Avatar,Button,InlineError,Loading,Notice } from '../src/components/connect/ui';
export default function Comments(){
  const params=useLocalSearchParams<{postId:string;author:string}>(),postId=typeof params.postId==='string'?params.postId:'';
  const comments=useComments(postId),mutation=useComment(postId),[draft,setDraft]=useState('');
  const insets=useSafeAreaInsets();
  if(!/^[a-f0-9]{24}$/i.test(postId))return <Notice title="Invalid post"/>;
  const send=async()=>{if(!draft.trim())return;try{await mutation.mutateAsync(draft.trim());setDraft('');}catch{/* Preserve the draft; render the mutation error below. */}};
  return <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS==='ios'?'padding':undefined} keyboardVerticalOffset={Platform.OS==='ios'?56:0}>
    <View style={styles.header}><Text style={styles.heading}>Comments</Text>{params.author?<Text style={styles.muted}>On {params.author}’s post</Text>:null}</View>
    {!comments.data&&comments.isPending?<Loading label="Loading comments…"/>:!comments.data&&comments.isError?<Notice title="Comments unavailable" detail={displayError(comments.error)} onRetry={()=>void comments.refetch()}/>:<FlatList data={comments.data||[]} keyExtractor={c=>c.id} contentContainerStyle={styles.list} refreshing={comments.isRefetching} onRefresh={()=>void comments.refetch()} ListHeaderComponent={comments.error?<InlineError message={displayError(comments.error)}/>:undefined} ListEmptyComponent={<Notice title="No comments yet" detail="Be the first to start the discussion."/>} renderItem={({item})=><View style={styles.comment}><Avatar name={item.author.username} size={38}/><View style={{flex:1,gap:space.xs}}><Text style={styles.name}>{item.author.username}</Text><Text selectable style={styles.text}>{item.text}</Text></View></View>}/>}
    <View style={[styles.composer,{paddingBottom:Math.max(insets.bottom,space.md)}]}>{mutation.error?<InlineError message={displayError(mutation.error)}/>:null}<View style={styles.inputRow}><TextInput accessibilityLabel="Write a comment" style={styles.input} placeholder="Add a comment…" placeholderTextColor={colors.muted} value={draft} onChangeText={setDraft} maxLength={500} editable={!mutation.isPending} multiline/><Button title="Send" onPress={()=>void send()} busy={mutation.isPending} disabled={!draft.trim()||!comments.data}/></View></View>
  </KeyboardAvoidingView>;
}
const styles=StyleSheet.create({screen:{flex:1,backgroundColor:colors.bg},header:{padding:space.lg,gap:space.xs},heading:{fontSize:font.title,fontWeight:'700',color:colors.ink},muted:{fontSize:font.small,color:colors.muted},list:{padding:space.lg,gap:space.md},comment:{flexDirection:'row',alignItems:'flex-start',gap:space.md,backgroundColor:colors.surface,borderColor:colors.border,borderWidth:1,padding:space.md,borderRadius:radius.md},name:{fontSize:font.small,fontWeight:'700',color:colors.ink},text:{fontSize:font.body,lineHeight:22,color:colors.ink},composer:{padding:space.md,gap:space.sm,backgroundColor:colors.surface,borderTopWidth:1,borderColor:colors.border},inputRow:{flexDirection:'row',alignItems:'flex-end',gap:space.sm},input:{flex:1,minHeight:48,maxHeight:120,padding:space.md,borderRadius:radius.md,backgroundColor:colors.bg,fontSize:font.body,color:colors.ink}});
