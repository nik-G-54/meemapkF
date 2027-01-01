import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View, type ViewStyle, type StyleProp } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { colors, font, radius, space } from '../../connect/theme';

export function Button({title,onPress,kind='primary',busy=false,disabled=false,style}:{title:string;onPress:()=>void;kind?:'primary'|'secondary'|'danger';busy?:boolean;disabled?:boolean;style?:StyleProp<ViewStyle>}){
  const foreground=kind==='primary'?colors.white:kind==='danger'?colors.danger:colors.primaryDark;
  return <Pressable accessibilityRole="button" accessibilityLabel={title} accessibilityState={{busy,disabled:busy||disabled}} disabled={busy||disabled} onPress={onPress} style={({pressed})=>[styles.button,{backgroundColor:kind==='primary'?colors.primary:kind==='danger'?colors.dangerSoft:colors.primarySoft,opacity:(disabled||busy)?0.65:pressed?0.8:1},style]}>
    {busy?<ActivityIndicator color={foreground}/>:<Text style={[styles.buttonText,{color:foreground}]}>{title}</Text>}
  </Pressable>;
}
export function Notice({title,detail,onRetry,action='Retry'}:{title:string;detail?:string;onRetry?:()=>void;action?:string}){
  return <View style={styles.notice}><MaterialIcons name="info-outline" size={28} color={colors.primary}/><Text style={styles.noticeTitle}>{title}</Text>{detail?<Text selectable style={styles.noticeDetail}>{detail}</Text>:null}{onRetry?<Button title={action} onPress={onRetry} kind="secondary"/>:null}</View>;
}
export function Loading({label='Loading…'}:{label?:string}){return <View style={styles.notice}><ActivityIndicator size="large" color={colors.primary}/><Text style={styles.noticeDetail}>{label}</Text></View>;}
export function Avatar({name,size=42}:{name:string;size?:number}){
  const initials=name.trim().split(/\s+/).slice(0,2).map(s=>s[0]?.toUpperCase()).join('')||'?';
  const backgrounds=['#DFEDE3','#F6E7C9','#DCF0F4','#EDE3F2'];
  const foregrounds=['#176B5D','#8C5A1C','#285E74','#705181'];
  const i=(name.charCodeAt(0)||0)%backgrounds.length;
  return <View style={{height:size,width:size,borderRadius:size/2,backgroundColor:backgrounds[i],alignItems:'center',justifyContent:'center'}}><Text style={{fontSize:size*.33,fontWeight:'800',color:foregrounds[i]}}>{initials}</Text></View>;
}
export function Chip({label,icon}:{label:string;icon?:React.ComponentProps<typeof MaterialIcons>['name']}){
  return <View style={styles.chip}>{icon?<MaterialIcons name={icon} size={14} color={colors.primaryDark}/>:null}<Text style={styles.chipText}>{label}</Text></View>;
}
export function InlineError({message}:{message:string}){return <Text accessibilityRole="alert" selectable style={styles.error}>{message}</Text>;}
const styles=StyleSheet.create({
  button:{minHeight:48,borderRadius:radius.md,borderCurve:'continuous',alignItems:'center',justifyContent:'center',paddingHorizontal:space.lg,paddingVertical:space.md},
  buttonText:{fontSize:font.body,fontWeight:'700'},notice:{alignItems:'center',gap:space.md,padding:space.xl},noticeTitle:{fontSize:font.title,fontWeight:'700',color:colors.ink,textAlign:'center'},noticeDetail:{fontSize:font.body,color:colors.muted,textAlign:'center',lineHeight:22},
  chip:{flexDirection:'row',alignItems:'center',gap:space.xs,alignSelf:'flex-start',backgroundColor:colors.primarySoft,paddingHorizontal:space.sm,paddingVertical:space.xs,borderRadius:radius.full},
  chipText:{fontSize:font.caption,color:colors.primaryDark,fontWeight:'600'},error:{color:colors.danger,backgroundColor:colors.dangerSoft,padding:space.md,borderRadius:radius.sm,fontSize:font.small,lineHeight:20},
});
