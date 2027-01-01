import React, {useState} from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQuery } from '@tanstack/react-query';
import { API_BASE_URL, connectApi, displayError } from '../../connect/api';
import { useSession } from '../../connect/session-store';
import { colors, font, radius, space } from '../../connect/theme';
import { Button, InlineError } from './ui';
const schema=z.object({email:z.string().trim().email('Enter a valid email'),password:z.string().min(8,'Password must have at least 8 characters')});
type Values=z.infer<typeof schema>;
const demoAccounts=[['Aarav · 2028 / Development','aarav@meem.example'],['Riya · 2028 / Design','riya@meem.example'],['Dev · 2030 / Development','dev@meem.example'],['Sam · Other organization','outsider@meem.example']];
export function SignIn(){
  const signIn=useSession(s=>s.signIn),sessionError=useSession(s=>s.error), signOut=useSession(s=>s.signOut);
  const [error,setError]=useState('');
  const info=useQuery({queryKey:['connect-info',API_BASE_URL],queryFn:({signal})=>connectApi.info(signal),retry:false});
  const {control,handleSubmit,setValue,formState:{errors,isSubmitting}}=useForm<Values>({resolver:zodResolver(schema),defaultValues:{email:'',password:''}});
  const submit=async(values:Values)=>{setError('');try{await signIn(await connectApi.login(values.email,values.password));}catch(e){setError(displayError(e));}};
  return <SafeAreaView style={styles.safe}><KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios'?'padding':undefined}>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.body}>
      <View style={styles.brand}><View style={styles.logo}><MaterialIcons name="forum" color={colors.white} size={30}/></View><Text style={styles.brandLabel}>meem<Text style={{color:colors.primary}}>connect</Text></Text></View>
      <Text style={styles.title}>Your people.{'\n'}Your space.</Text>
      <Text style={styles.lead}>A private space for your organization to share updates, memories and ideas.</Text>
      <View style={styles.form}>
        <Text style={styles.formTitle}>Sign in to your community</Text>
        <Text style={styles.label}>Email</Text>
        <Controller control={control} name="email" render={({field:{value,onChange,onBlur}})=><TextInput accessibilityLabel="Email" value={value} onChangeText={onChange} onBlur={onBlur} autoCapitalize="none" autoComplete="email" keyboardType="email-address" style={styles.input} placeholder="you@example.com" placeholderTextColor={colors.muted}/>}/>
        {errors.email?.message?<InlineError message={errors.email.message}/>:null}
        <Text style={styles.label}>Password</Text>
        <Controller control={control} name="password" render={({field:{value,onChange,onBlur}})=><TextInput accessibilityLabel="Password" value={value} onChangeText={onChange} onBlur={onBlur} secureTextEntry autoComplete="current-password" style={styles.input} placeholder="Enter your password" placeholderTextColor={colors.muted} onSubmitEditing={()=>void handleSubmit(submit)()}/>}/>
        {errors.password?.message?<InlineError message={errors.password.message}/>:null}
        {error||sessionError?<InlineError message={error||sessionError!}/>:null}
        {sessionError?.includes('clear saved')?<Button title="Clear saved session" kind="secondary" onPress={()=>void signOut()}/>:null}
        <Button title="Sign in" busy={isSubmitting} onPress={()=>void handleSubmit(submit)()}/>
        <Text style={styles.small}>Access requires an approved organization membership.</Text>
      </View>
      {info.data?.demo?<View style={styles.demo}>
        <View style={{flexDirection:'row',alignItems:'center',gap:space.sm}}><MaterialIcons name="science" size={20} color={colors.primary}/><Text style={styles.formTitle}>Interview demo accounts</Text></View>
        <Text style={styles.small}>Fictional accounts and temporary data. Tap an account to fill its credentials, then sign in.</Text>
        {demoAccounts.map(([label,email])=><Pressable accessibilityRole="button" key={email} disabled={isSubmitting} onPress={()=>{setValue('email',email,{shouldValidate:true});setValue('password','MeemDemo2027!',{shouldValidate:true});setError('');}} style={styles.demoRow}><Text style={styles.demoName}>{label}</Text><MaterialIcons name="chevron-right" size={20} color={colors.primary}/></Pressable>)}
      </View>:info.isError?<View style={styles.demo}><InlineError message={displayError(info.error)}/><Button title="Retry backend connection" kind="secondary" onPress={()=>void info.refetch()}/><Text selectable style={styles.small}>{API_BASE_URL}</Text></View>:null}
    </ScrollView></KeyboardAvoidingView></SafeAreaView>;
}
const styles=StyleSheet.create({
  safe:{flex:1,backgroundColor:colors.bg},body:{padding:space.xl,gap:space.lg,maxWidth:560,width:'100%',alignSelf:'center',paddingBottom:space.xxl},brand:{flexDirection:'row',alignItems:'center',gap:space.md},logo:{width:52,height:52,borderRadius:radius.lg,alignItems:'center',justifyContent:'center',backgroundColor:colors.primary},brandLabel:{fontSize:font.title,fontWeight:'900',color:colors.ink},title:{fontSize:font.hero,lineHeight:42,fontWeight:'800',color:colors.ink,letterSpacing:-1.2},lead:{fontSize:font.body,lineHeight:23,color:colors.muted},form:{backgroundColor:colors.surface,padding:space.lg,borderRadius:radius.lg,gap:space.md,borderWidth:1,borderColor:colors.border},formTitle:{fontWeight:'700',fontSize:font.title,color:colors.ink},label:{fontSize:font.small,fontWeight:'700',color:colors.ink},input:{backgroundColor:colors.bg,borderWidth:1,borderColor:colors.border,borderRadius:radius.md,color:colors.ink,fontSize:font.body,padding:space.md,minHeight:48},small:{fontSize:font.small,color:colors.muted,lineHeight:20},demo:{gap:space.md,padding:space.lg,backgroundColor:colors.primarySoft,borderRadius:radius.lg},demoRow:{paddingVertical:space.md,borderTopWidth:1,borderColor:colors.border,flexDirection:'row',alignItems:'center',justifyContent:'space-between',minHeight:44},demoName:{color:colors.ink,fontWeight:'600',fontSize:font.small},
});
