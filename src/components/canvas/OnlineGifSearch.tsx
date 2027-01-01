import React,{useEffect,useRef,useState} from 'react';
import {ActivityIndicator,Linking,Pressable,StyleSheet,Text,TextInput,View} from 'react-native';
import {Image} from 'expo-image';
import {Ionicons} from '@expo/vector-icons';
import {GIPHY_KEY,GIPHY_MARK,searchOnlineGifs,type OnlineGif} from './online-gifs';

/** User-triggered search only; never sends workspace data, photos or auth tokens. */
export function OnlineGifSearch({onSelect}:{onSelect:(gif:OnlineGif)=>void}){
  const [query,setQuery]=useState(''),[results,setResults]=useState<OnlineGif[]>([]),[busy,setBusy]=useState(false),[status,setStatus]=useState('');
  const request=useRef<AbortController|null>(null),mounted=useRef(true);
  useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;request.current?.abort();};},[]);
  const search=async()=>{
    if(!query.trim()||busy||!GIPHY_KEY)return;
    const abort=new AbortController();request.current?.abort();request.current=abort;
    setBusy(true);setStatus('');setResults([]);
    const timeout=setTimeout(()=>abort.abort(),10000);
    try{
      const gifs=await searchOnlineGifs(query,GIPHY_KEY,abort.signal);
      if(mounted.current&&request.current===abort){setResults(gifs);if(!gifs.length)setStatus('No GIFs found. Try another word.');}
    }catch(e){if(mounted.current&&request.current===abort)setStatus(abort.signal.aborted?'GIF search timed out. Try again.':e instanceof Error?e.message:'GIF search failed.');}
    finally{clearTimeout(timeout);if(mounted.current&&request.current===abort)setBusy(false);}
  };
  return <View style={styles.root}>
    <View style={styles.brand}>{GIPHY_KEY?<Image source={{uri:GIPHY_MARK}} style={styles.mark} contentFit="contain"/>:null}<Text style={styles.heading}>{GIPHY_KEY?'Online GIFs · Powered by GIPHY':'Online GIFs'}</Text></View>
    <Text style={styles.detail}>Search words are sent to GIPHY, not your private posts or workspace.</Text>
    {!GIPHY_KEY?<Text style={styles.detail}>Online search needs a locally configured GIPHY beta key. Built-in GIFs and file import work offline.</Text>:<>
      <View style={styles.row}><TextInput accessibilityLabel="Search online GIFs" placeholder="e.g. celebration" placeholderTextColor="#A3B5AB" value={query} maxLength={100} onChangeText={setQuery} returnKeyType="search" onSubmitEditing={()=>void search()} style={styles.input}/>
      <Pressable accessibilityRole="button" accessibilityLabel="Search GIFs" disabled={busy||!query.trim()} onPress={()=>void search()} style={[styles.search,(busy||!query.trim())&&{opacity:.5}]}>{busy?<ActivityIndicator color="#102C25"/>:<Ionicons name="search" size={22} color="#102C25"/>}</Pressable></View>
      {status?<Text accessibilityLiveRegion="polite" style={styles.detail}>{status}</Text>:null}
      <View style={styles.grid}>{results.map(gif=><View key={gif.id} style={styles.tile}>
        <Pressable accessibilityRole="button" accessibilityLabel={'Add online GIF '+gif.title} onPress={()=>onSelect(gif)}>
          <Image source={{uri:gif.preview}} autoplay contentFit="contain" cachePolicy="none" style={styles.image}/>
        </Pressable>
        <Pressable accessibilityRole="link" accessibilityLabel={'GIF source '+gif.attribution} onPress={()=>void Linking.openURL(gif.sourceUrl).catch(()=>{})}><Text numberOfLines={1} style={styles.credit}>{gif.attribution}</Text></Pressable>
      </View>)}</View>
    </>}
  </View>;
}
const styles=StyleSheet.create({root:{gap:9,borderTopWidth:1,borderTopColor:'#52645C',paddingTop:10},brand:{flexDirection:'row',alignItems:'center',gap:6},mark:{width:22,height:22},heading:{fontWeight:'700',fontSize:13,color:'#F1F8F4'},detail:{color:'#B8C9C1',fontSize:12,lineHeight:18},row:{flexDirection:'row',gap:7},input:{flex:1,borderWidth:1,borderColor:'#52645C',borderRadius:9,padding:10,color:'#F1F8F4'},search:{width:46,borderRadius:9,alignItems:'center',justifyContent:'center',backgroundColor:'#ACF6D9'},grid:{flexDirection:'row',flexWrap:'wrap',gap:6},tile:{width:'31%',borderRadius:7,backgroundColor:'#263632',overflow:'hidden'},image:{width:'100%',height:70},credit:{color:'#DCE9E3',padding:4,fontSize:10,textDecorationLine:'underline'}});
