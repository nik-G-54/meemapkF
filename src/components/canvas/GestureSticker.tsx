import React,{useEffect} from 'react';
import {StyleSheet,Text,View} from 'react-native';
import {Gesture,GestureDetector} from 'react-native-gesture-handler';
import Animated,{useAnimatedStyle,useSharedValue} from 'react-native-reanimated';
import {scheduleOnRN} from 'react-native-worklets';
import {Image} from 'expo-image';
import Svg,{Circle,Path,Rect} from 'react-native-svg';
import {layerName,MIN_LAYER_SCALE,MAX_LAYER_SCALE,type MovableLayer,type Transform} from './editor-model';
import {gifSource} from './gif-stickers';

interface Props {
  item:MovableLayer;selected:boolean;disabled:boolean;canvasWidth:number;canvasHeight:number;
  onSelect:(id:string)=>void;onTransform:(id:string,transform:Transform)=>void;
}
export function GestureSticker({item,selected,disabled,canvasWidth,canvasHeight,onSelect,onTransform}:Props){
  const {x,y,scale,rotation}=item.transform,id=item.id;
  const tx=useSharedValue(x),ty=useSharedValue(y),zoom=useSharedValue(scale),angle=useSharedValue(rotation);
  const startX=useSharedValue(x),startY=useSharedValue(y),startZoom=useSharedValue(scale),startAngle=useSharedValue(rotation);
  const active=useSharedValue(0),panning=useSharedValue(false),pinching=useSharedValue(false),rotating=useSharedValue(false);
  useEffect(()=>{tx.set(x);ty.set(y);zoom.set(scale);angle.set(rotation);},[x,y,scale,rotation,tx,ty,zoom,angle]);
  const finish=()=>{
    'worklet';
    active.set(Math.max(0,active.get()-1));
    if(active.get()===0)scheduleOnRN(onTransform,id,{x:tx.get(),y:ty.get(),scale:zoom.get(),rotation:angle.get()});
  };
  const pan=Gesture.Pan().enabled(!disabled).averageTouches(true)
    .onStart(()=>{panning.set(true);active.set(active.get()+1);startX.set(tx.get());startY.set(ty.get());scheduleOnRN(onSelect,id);})
    .onUpdate(e=>{tx.set(Math.max(0,Math.min(canvasWidth-32,startX.get()+e.translationX)));ty.set(Math.max(0,Math.min(canvasHeight-32,startY.get()+e.translationY)));})
    .onFinalize(()=>{if(panning.get()){panning.set(false);finish();}});
  const pinch=Gesture.Pinch().enabled(!disabled)
    .onStart(()=>{pinching.set(true);active.set(active.get()+1);startZoom.set(zoom.get());scheduleOnRN(onSelect,id);})
    .onUpdate(e=>zoom.set(Math.max(MIN_LAYER_SCALE,Math.min(MAX_LAYER_SCALE,startZoom.get()*e.scale))))
    .onFinalize(()=>{if(pinching.get()){pinching.set(false);finish();}});
  const rotate=Gesture.Rotation().enabled(!disabled)
    .onStart(()=>{rotating.set(true);active.set(active.get()+1);startAngle.set(angle.get());scheduleOnRN(onSelect,id);})
    .onUpdate(e=>angle.set(startAngle.get()+e.rotation))
    .onFinalize(()=>{if(rotating.get()){rotating.set(false);finish();}});
  const tap=Gesture.Tap().enabled(!disabled).onEnd((_e,success)=>{if(success)scheduleOnRN(onSelect,id);});
  const gesture=Gesture.Simultaneous(pan,pinch,rotate,tap);
  const animated=useAnimatedStyle(()=>({transform:[{translateX:tx.get()},{translateY:ty.get()},{scale:zoom.get()},{rotateZ:angle.get()+'rad'}]}));
  return <GestureDetector gesture={gesture}>
    <Animated.View accessibilityLabel={'Canvas layer '+layerName(item)} style={[styles.wrapper,animated]}>
      {item.type==='text'?<View style={[styles.badge,{backgroundColor:item.style.bg}]}><Text style={[styles.text,{color:item.style.color,textShadowColor:item.style.stroke?'#000':'transparent'}]}>{item.content}</Text></View>:null}
      {item.type==='emoji'?<Text style={styles.emoji}>{item.content}</Text>:null}
      {item.type==='image'||item.type==='gif'?<Image source={item.type==='gif'?gifSource(item.content):{uri:item.content}} autoplay cachePolicy={item.type==='gif'&&item.content.startsWith('https://')?'none':'disk'} contentFit="contain" style={styles.image}/>:null}
      {item.type==='shape'?<Svg width={90} height={80} viewBox="0 0 90 80">{item.shape==='rect'?<Rect x={4} y={4} width={82} height={72} rx={4} stroke={item.color} strokeWidth={4} fill="none"/>:item.shape==='circle'?<Circle cx={45} cy={40} r={35} stroke={item.color} fill="none" strokeWidth={4}/>:<Path d="M5 72 L80 8 M50 8 L80 8 L80 38" stroke={item.color} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" fill="none"/>}</Svg>:null}
      {selected&&!disabled?<View pointerEvents="none" style={styles.selection}/>:null}
    </Animated.View>
  </GestureDetector>;
}
const styles=StyleSheet.create({wrapper:{position:'absolute',left:0,top:0,padding:5,maxWidth:240,minWidth:64,minHeight:64,alignItems:'center',justifyContent:'center'},selection:{...StyleSheet.absoluteFill,borderColor:'#B6F8E0',borderWidth:1.5,borderStyle:'dashed',borderRadius:7},badge:{paddingHorizontal:9,paddingVertical:5,borderRadius:8},text:{fontSize:22,fontWeight:'900',textShadowOffset:{width:1.5,height:1.5},textShadowRadius:2},emoji:{fontSize:45},image:{width:96,height:96}});
