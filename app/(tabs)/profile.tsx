import React, {useState} from 'react';
import { Pressable, ScrollView, StyleSheet, Text,TextInput,View } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useMutation } from '@tanstack/react-query';
import { useActiveMembership,useSession } from '../../src/connect/session-store';
import { connectApi,displayError } from '../../src/connect/api';
import { colors,font,radius,space } from '../../src/connect/theme';
import { Avatar,Button,Chip,InlineError } from '../../src/components/connect/ui';
export default function ProfileScreen(){
  const user=useSession(s=>s.user),token=useSession(s=>s.token),memberships=useSession(s=>s.memberships),membership=useActiveMembership(),signOut=useSession(s=>s.signOut),updateUser=useSession(s=>s.updateUser),switchOrg=useSession(s=>s.switchOrg);
  const [name,setName]=useState(user?.username||''),[saved,setSaved]=useState(false);
  const mutation=useMutation({mutationFn:async()=>{if(name.trim().length<2)throw new Error('Name must be 2–30 characters');const epoch=useSession.getState().epoch;return {user:await connectApi.username(token!,name.trim()),epoch};},onSuccess:({user,epoch})=>{if(useSession.getState().epoch===epoch){updateUser(user);setSaved(true);}}});
  if(!user||!membership)return null;
  return <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
    <View style={styles.identity}><Avatar name={user.username} size={76}/><Text style={styles.title}>{user.username}</Text><Text selectable style={styles.muted}>{user.email}</Text><Chip label={membership.role==='admin'?'Organization admin':'Member'} icon="verified-user"/></View>
    <View style={styles.section}><Text style={styles.sectionTitle}>Your workspace</Text><View style={styles.row}><MaterialIcons name="groups" size={24} color={colors.primary}/><View style={{flex:1,gap:space.xs}}><Text style={styles.heading}>{membership.organization.name}</Text><Text style={styles.muted}>{membership.organization.description}</Text></View></View><View style={styles.rule}/><Detail label="Graduation cohort" value={membership.cohort||'Not assigned'}/><Detail label="Team" value={membership.team||'Not assigned'}/><Detail label="Membership" value="Active"/></View>
    {memberships.length>1?<View style={styles.section}><Text style={styles.sectionTitle}>Switch workspace</Text>{memberships.map(m=><Pressable key={m.id} accessibilityRole="button" accessibilityState={{selected:m.id===membership.id}} style={styles.row} onPress={()=>switchOrg(m.organization.id)}><Text style={[styles.heading,{flex:1}]}>{m.organization.name}</Text><MaterialIcons name={m.id===membership.id?'check-circle':'chevron-right'} color={colors.primary} size={23}/></Pressable>)}</View>:null}
    <View style={styles.section}><Text style={styles.sectionTitle}>Edit profile</Text><TextInput accessibilityLabel="Display name" value={name} editable={!mutation.isPending} onChangeText={v=>{setName(v);setSaved(false);}} maxLength={30} style={styles.input}/>{mutation.error?<InlineError message={displayError(mutation.error)}/>:null}{saved?<Text style={styles.muted}>Display name saved.</Text>:null}<Button title="Save name" kind="secondary" busy={mutation.isPending} disabled={name.trim()===user.username} onPress={()=>mutation.mutate()}/></View>
    <Button title="Sign out / switch account" kind="danger" onPress={()=>void signOut()}/>
  </ScrollView>;
}
function Detail({label,value}:{label:string;value:string}){return <View style={styles.row}><Text style={[styles.muted,{flex:1}]}>{label}</Text><Text style={styles.heading}>{value}</Text></View>;}
const styles=StyleSheet.create({content:{backgroundColor:colors.bg,padding:space.lg,gap:space.lg,flexGrow:1},identity:{alignItems:'center',gap:space.md,padding:space.xl,backgroundColor:colors.surface,borderRadius:radius.lg,borderWidth:1,borderColor:colors.border},title:{fontSize:font.large,color:colors.ink,fontWeight:'800'},muted:{fontSize:font.small,lineHeight:20,color:colors.muted},section:{backgroundColor:colors.surface,borderRadius:radius.lg,padding:space.lg,gap:space.md,borderWidth:1,borderColor:colors.border},sectionTitle:{fontSize:font.title,color:colors.ink,fontWeight:'700'},row:{flexDirection:'row',alignItems:'center',gap:space.md,minHeight:40},heading:{fontWeight:'600',fontSize:font.body,color:colors.ink},rule:{height:1,backgroundColor:colors.border},input:{backgroundColor:colors.bg,borderWidth:1,borderColor:colors.border,borderRadius:radius.md,minHeight:48,padding:space.md,fontSize:font.body,color:colors.ink}});
