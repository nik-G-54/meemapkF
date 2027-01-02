import React,{useRef,useState} from 'react';
import {ActivityIndicator,Alert,Modal,Pressable,ScrollView,StyleSheet,Text,TextInput,View,useWindowDimensions} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {Gesture,GestureDetector,GestureHandlerRootView} from 'react-native-gesture-handler';
import Animated,{useAnimatedProps,useSharedValue} from 'react-native-reanimated';
import {scheduleOnRN} from 'react-native-worklets';
import {Image} from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import Svg,{Path} from 'react-native-svg';
import {captureRef} from 'react-native-view-shot';
import Slider from '@react-native-community/slider';
import {Ionicons} from '@expo/vector-icons';
import {MEME_STICKERS,DRAW_COLORS,TEXT_STYLES} from '../../constants/media';
import {GestureSticker} from './GestureSticker';
import {GIF_STICKERS} from './gif-stickers';
import {OnlineGifSearch} from './OnlineGifSearch';
import {GIPHY_MARK,type OnlineGif} from './online-gifs';
import {addLayer,commit,deleteLayer,initialHistory,layerName,moveLayer,redo,resizeLayer,MIN_LAYER_SCALE,MAX_LAYER_SCALE,startTransform,transformLayer,undo,updateLayer,type Layer,type MovableLayer,type Transform} from './editor-model';

export interface CanvasExportResult {imageUri:string;caption:string}
interface Props {visible:boolean;mode:'post'|'comment'|'reel';onClose:()=>void;onComplete:(result:CanvasExportResult)=>Promise<void>|void}
type Tool='select'|'draw'|'text'|'sticker'|'gif'|'shape';
type Icon=React.ComponentProps<typeof Ionicons>['name'];
const tools:{id:Tool;label:string;icon:Icon}[]=[{id:'select',label:'Select',icon:'hand-left-outline'},{id:'draw',label:'Draw',icon:'brush-outline'},{id:'text',label:'Text',icon:'text-outline'},{id:'sticker',label:'Stickers',icon:'happy-outline'},{id:'gif',label:'GIFs',icon:'film-outline'},{id:'shape',label:'Shapes',icon:'shapes-outline'}];
const AnimatedPath=Animated.createAnimatedComponent(Path);
function Control({label,icon,onPress,disabled=false,selected=false}:{label:string;icon?:Icon;onPress:()=>void;disabled?:boolean;selected?:boolean}){
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{disabled,selected}} onPress={onPress} disabled={disabled} style={[styles.control,selected&&styles.active,disabled&&styles.disabled]}>{icon?<Ionicons name={icon} size={18} color={selected?'#122C26':'#DCE9E3'}/>:null}<Text style={[styles.controlText,selected&&styles.activeText]}>{label}</Text></Pressable>;
}
function DrawOverlay({color,width,onDraw,disabled}:{color:string;width:number;onDraw:(d:string,color:string,width:number)=>void;disabled:boolean}){
  const live=useSharedValue(''),count=useSharedValue(0);
  const props=useAnimatedProps(()=>({d:live.get()}));
  const pan=Gesture.Pan().enabled(!disabled).minDistance(0)
    .onBegin(e=>{live.set('M'+e.x.toFixed(1)+','+e.y.toFixed(1)+' L'+(e.x+0.1).toFixed(1)+','+e.y.toFixed(1));count.set(0);})
    .onUpdate(e=>{if(count.get()<1500){live.set(live.get()+' L'+e.x.toFixed(1)+','+e.y.toFixed(1));count.set(count.get()+1);}})
    .onFinalize((_e,success)=>{const d=live.get();if(success&&d)scheduleOnRN(onDraw,d,color,width);live.set('');});
  return <GestureDetector gesture={pan}><View style={StyleSheet.absoluteFill}><Svg pointerEvents="none" style={StyleSheet.absoluteFill}><AnimatedPath animatedProps={props} stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" fill="none"/></Svg></View></GestureDetector>;
}
export function CanvasStudio({visible,mode,onClose,onComplete}:Props){
  const size=useWindowDimensions();
  const canvasWidth=Math.floor(Math.min(size.width-24,mode==='reel'?236:420));
  // Keep the same composition size while the keyboard is open; controls alone scroll.
  const canvasHeight=Math.round(canvasWidth*(mode==='reel'?16/9:1.1));
  const canvasRef=useRef<React.ElementRef<typeof View>>(null);
  const nextId=useRef(0);
  const [history,setHistory]=useState(initialHistory),[selectedId,setSelectedId]=useState<string>(),[tool,setTool]=useState<Tool>('select');
  const [color,setColor]=useState('#FF3B30'),[width,setWidth]=useState(5),[text,setText]=useState(''),[preset,setPreset]=useState(TEXT_STYLES[0]),[caption,setCaption]=useState(''),[exporting,setExporting]=useState(false);
  const [error,setError]=useState('');
  const doc=history.present,selected=doc.layers.find(l=>l.id===selectedId);
  const credits=[...new Set(doc.layers.flatMap(l=>l.type==='gif'&&l.attribution?[l.attribution]:[]))];
  const selectedMovable=selected&&selected.type!=='path'?selected:undefined;
  const select=(id:string)=>setSelectedId(id);
  const transform=(id:string,value:Transform)=>setHistory(h=>transformLayer(h,id,value));
  const add=(layer:Layer)=>{setHistory(h=>addLayer(h,layer));setSelectedId(layer.id);};
  const id=()=>String(++nextId.current);
  const offset=()=>{const pos=startTransform(canvasWidth,canvasHeight);return {...pos,x:Math.max(0,pos.x-((nextId.current%5)*12)),y:Math.max(0,pos.y-((nextId.current%5)*12))};};
  const createText=()=>{if(text.trim()){add({id:id(),type:'text',content:text.trim(),style:preset,transform:offset()});setText('');setTool('select');}};
  const draw=(d:string,strokeColor:string,strokeWidth:number)=>add({id:id(),type:'path',d,color:strokeColor,width:strokeWidth});
  const pickImage=async(asLayer:boolean)=>{
    setError('');
    try{
      const r=await ImagePicker.launchImageLibraryAsync({mediaTypes:['images'],quality:1,allowsEditing:false});
      if(r.canceled)return;
      const a=r.assets[0];
      if(a.fileSize&&a.fileSize>10*1024*1024){setError('Choose an image or GIF under 10 MB.');return;}
      if(asLayer){const isGif=a.mimeType==='image/gif'||/\.gif$/i.test(a.fileName||a.uri);add({id:id(),type:isGif?'gif':'image',content:a.uri,transform:offset()});setTool('select');}
      else setHistory(h=>commit(h,{...h.present,baseImage:a.uri}));
    }catch(e){setError(e instanceof Error?e.message:'Could not open gallery.');}
  };
  const addGif=(content:string)=>{add({id:id(),type:'gif',content,transform:offset()});setTool('select');};
  const addOnlineGif=(gif:OnlineGif)=>{
    add({id:id(),type:'gif',content:gif.uri,attribution:gif.attribution,sourceUrl:gif.sourceUrl,transform:offset()});
    setTool('select');
  };
  const pickGif=async()=>{
    setError('');
    try{
      const r=await DocumentPicker.getDocumentAsync({type:'image/gif',copyToCacheDirectory:true,multiple:false,base64:false});
      if(r.canceled)return;
      const a=r.assets[0];
      if(a.mimeType!=='image/gif'&&!/\.gif$/i.test(a.name)){setError('Choose a GIF file.');return;}
      if(a.size&&a.size>10*1024*1024){setError('Choose a GIF under 10 MB.');return;}
      addGif(a.uri);
    }catch(e){setError(e instanceof Error?e.message:'Could not open GIF files.');}
  };
  const editSelectedText=()=>{if(selected?.type==='text'&&text.trim()){setHistory(h=>updateLayer(h,selected.id,l=>l.type==='text'?{...l,content:text.trim(),style:preset}:l));setText('');setTool('select');}};
  const nudge=(dx:number,dy:number)=>{
    if(!selectedMovable)return;
    const t=selectedMovable.transform;
    transform(selectedMovable.id,{...t,x:Math.max(0,Math.min(canvasWidth-32,t.x+dx)),y:Math.max(0,Math.min(canvasHeight-32,t.y+dy))});
  };
  const exportCanvas=async()=>{
    if(exporting)return;
    if(mode==='reel'&&!doc.baseImage&&!doc.layers.length){setError('Add a photo or artwork first.');return;}
    setError('');setExporting(true);
    try{
      await new Promise(resolve=>setTimeout(resolve,80));
      const imageUri=await captureRef(canvasRef,{format:'jpg',quality:0.9,result:'tmpfile'});
      await onComplete({imageUri,caption});
      onClose();
    }catch(e){setError(e instanceof Error?e.message:'Could not attach artwork. Try again.');}
    finally{setExporting(false);}
  };
  const requestClose=()=>{if(exporting)return;if(!doc.layers.length&&!doc.baseImage){onClose();return;}Alert.alert('Discard artwork?','Your unpublished artwork will be lost.',[{text:'Keep editing',style:'cancel'},{text:'Discard',style:'destructive',onPress:onClose}]);};
  const layerContent=(layer:Layer)=>layer.type==='path'?<Svg key={layer.id} pointerEvents="none" style={StyleSheet.absoluteFill}><Path d={layer.d} stroke={layer.color} strokeWidth={layer.width} strokeLinecap="round" strokeLinejoin="round" fill="none"/></Svg>:<GestureSticker key={layer.id} item={layer as MovableLayer} selected={selectedId===layer.id} disabled={exporting||tool==='draw'} canvasWidth={canvasWidth} canvasHeight={canvasHeight} onSelect={select} onTransform={transform}/>;
  return <Modal visible={visible} animationType="slide" onRequestClose={requestClose}>
    <GestureHandlerRootView style={{flex:1}}>
      <SafeAreaView style={styles.root}>
        <View style={styles.header}>
          <Pressable accessibilityRole="button" accessibilityLabel="Close studio" onPress={requestClose} disabled={exporting} style={styles.iconButton}><Ionicons name="close" size={25} color="white"/></Pressable>
          <Text style={styles.title}>{mode==='reel'?'Reel Studio':mode==='post'?'Meme Studio':'Edit comment image'}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Attach artwork" accessibilityState={{disabled:exporting}} disabled={exporting} onPress={()=>void exportCanvas()} style={styles.attach}>{exporting?<ActivityIndicator color="#102C25"/>:<Text style={styles.attachText}>Attach</Text>}</Pressable>
        </View>
        <View style={styles.topRow}><Control label="Gallery photo" icon="image-outline" disabled={exporting} onPress={()=>void pickImage(false)}/><Control label="Undo" icon="arrow-undo-outline" disabled={exporting||!history.past.length} onPress={()=>setHistory(undo)}/><Control label="Redo" icon="arrow-redo-outline" disabled={exporting||!history.future.length} onPress={()=>setHistory(redo)}/></View>
        <View style={[styles.canvas,{width:canvasWidth,height:canvasHeight}]} ref={canvasRef} collapsable={false}>
          {doc.baseImage?<Image source={{uri:doc.baseImage}} style={StyleSheet.absoluteFill} contentFit="contain"/>:null}
          {doc.layers.map(layerContent)}
          {credits.length?<View pointerEvents="none" style={styles.canvasCredit}><Image source={{uri:GIPHY_MARK}} style={{width:14,height:14}}/><Text style={styles.creditText}>Powered by GIPHY · {credits.join(' · ')}</Text></View>:null}
          {tool==='draw'?<DrawOverlay color={color} width={width} onDraw={draw} disabled={exporting}/>:null}
        </View>
        <View style={styles.toolRow}>{tools.map(t=><Pressable key={t.id} accessibilityRole="button" accessibilityLabel={t.label} accessibilityState={{selected:tool===t.id}} disabled={exporting} onPress={()=>setTool(t.id)} style={[styles.tool,tool===t.id&&styles.active]}><Ionicons name={t.icon} size={20} color={tool===t.id?'#122C26':'#DCE9E3'}/><Text style={[styles.toolText,tool===t.id&&styles.activeText]}>{t.label}</Text></Pressable>)}</View>
        {tool==='select'&&selectedMovable?<View style={styles.resizeBar}>
          <Control label="Smaller" icon="remove-circle-outline" disabled={exporting||selectedMovable.transform.scale<=MIN_LAYER_SCALE} onPress={()=>setHistory(h=>resizeLayer(h,selectedMovable.id,-0.2))}/>
          <Text accessibilityLiveRegion="polite" style={styles.sizeLabel}>Size {Math.round(selectedMovable.transform.scale*100)}%</Text>
          <Control label="Larger" icon="add-circle-outline" disabled={exporting||selectedMovable.transform.scale>=MAX_LAYER_SCALE} onPress={()=>setHistory(h=>resizeLayer(h,selectedMovable.id,0.2))}/>
        </View>:null}
        <ScrollView pointerEvents={exporting?"none":"auto"} keyboardShouldPersistTaps="handled" style={styles.panel} contentContainerStyle={styles.panelContent}>
          {error?<Text accessibilityLiveRegion="polite" style={styles.error}>{error}</Text>:null}
          {tool==='draw'||tool==='shape'?<View style={styles.row}>{DRAW_COLORS.map(c=><Pressable key={c} accessibilityRole="button" accessibilityLabel={'Color '+c} accessibilityState={{selected:color===c}} onPress={()=>setColor(c)} style={[styles.swatch,{backgroundColor:c,borderColor:color===c?'#ACF6D9':'#53605D',borderWidth:color===c?3:1}]}/>)}</View>:null}
          {tool==='draw'?<View><Text style={styles.muted}>Stroke width · {Math.round(width)} px</Text><Slider accessibilityLabel="Stroke width" value={width} minimumValue={2} maximumValue={20} step={1} onValueChange={setWidth} minimumTrackTintColor="#ACF6D9"/></View>:null}
          {tool==='text'?<><TextInput accessibilityLabel="Artwork text" style={styles.input} placeholder="Write something…" placeholderTextColor="#84948D" maxLength={100} value={text} onChangeText={setText}/><View style={styles.row}>{TEXT_STYLES.map(p=><Control key={p.id} label={p.label} selected={preset.id===p.id} onPress={()=>setPreset(p)}/>)}</View><View style={styles.row}><Control label="Add text" icon="add" onPress={createText} disabled={!text.trim()}/>{selected?.type==='text'?<Control label="Update selected text" disabled={!text.trim()} onPress={editSelectedText}/>:null}</View></>:null}
          {tool==='sticker'?<><View style={styles.row}>{MEME_STICKERS.map(emoji=><Pressable accessibilityRole="button" accessibilityLabel={'Add '+emoji} key={emoji} style={styles.sticker} onPress={()=>{add({id:id(),type:'emoji',content:emoji,transform:offset()});setTool('select');}}><Text style={{fontSize:29}}>{emoji}</Text></Pressable>)}</View><Control label="Import image" icon="images-outline" onPress={()=>void pickImage(true)}/><Control label="Open GIFs" icon="film-outline" onPress={()=>setTool('gif')}/></>:null}
          {tool==='gif'?<>
            <View style={styles.row}>{GIF_STICKERS.map(gif=><Pressable accessibilityRole="button" accessibilityLabel={'Add GIF '+gif.label} key={gif.id} style={styles.gifTile} onPress={()=>addGif(gif.id)}><Image source={gif.source} autoplay contentFit="contain" style={styles.gifPreview}/><Text style={styles.controlText}>{gif.label}</Text></Pressable>)}</View>
            <Control label="Import GIF file" icon="folder-open-outline" onPress={()=>void pickGif()}/>
            <Text style={styles.muted}>GIFs animate while editing. The exported artwork captures one frame; reel motion is applied to the whole artwork.</Text>
            <OnlineGifSearch onSelect={addOnlineGif}/>
          </>:null}
          {tool==='shape'?<View style={styles.row}>{(['rect','circle','arrow'] as const).map(shape=><Control key={shape} label={shape==='rect'?'Rectangle':shape==='circle'?'Circle':'Arrow'} icon={shape==='rect'?'square-outline':shape==='circle'?'ellipse-outline':'arrow-forward'} onPress={()=>{add({id:id(),type:'shape',shape,color,transform:offset()});setTool('select');}}/>)}</View>:null}
          {tool==='select'?<>
            <Text style={styles.muted}>{selectedMovable?'Drag, pinch or rotate the selected layer.':'Tap a layer or use the layer list to select it.'}</Text>
            <ScrollView horizontal keyboardShouldPersistTaps="handled" contentContainerStyle={styles.row}>{doc.layers.map((l,index)=><Control key={l.id} label={(index+1)+'. '+layerName(l).slice(0,24)} selected={selectedId===l.id} onPress={()=>select(l.id)}/>)}</ScrollView>
            {selected?<View style={styles.row}><Control label="Bring front" icon="arrow-up-outline" onPress={()=>setHistory(h=>moveLayer(h,selected.id,'front'))}/><Control label="Send back" icon="arrow-down-outline" onPress={()=>setHistory(h=>moveLayer(h,selected.id,'back'))}/><Control label="Delete layer" icon="trash-outline" onPress={()=>{setHistory(h=>deleteLayer(h,selected.id));setSelectedId(undefined);}}/>{selected.type==='text'?<Control label="Edit text" onPress={()=>{setText(selected.content);setPreset(selected.style);setTool('text');}}/>:null}</View>:null}
            {selectedMovable?<><View style={styles.row}><Control label="Move left" icon="arrow-back" onPress={()=>nudge(-12,0)}/><Control label="Move right" icon="arrow-forward" onPress={()=>nudge(12,0)}/><Control label="Move up" icon="arrow-up" onPress={()=>nudge(0,-12)}/><Control label="Move down" icon="arrow-down" onPress={()=>nudge(0,12)}/><Control label="Reset transform" onPress={()=>transform(selectedMovable.id,startTransform(canvasWidth,canvasHeight))}/></View><Text style={styles.muted}>Position {Math.round(selectedMovable.transform.x)}, {Math.round(selectedMovable.transform.y)} · Scale {selectedMovable.transform.scale.toFixed(2)}×</Text></>:null}
          </>:null}
          <TextInput accessibilityLabel="Artwork caption" style={styles.input} placeholder="Optional caption" placeholderTextColor="#84948D" value={caption} onChangeText={setCaption} maxLength={1000}/>
        </ScrollView>
      </SafeAreaView>
    </GestureHandlerRootView>
  </Modal>;
}
const styles=StyleSheet.create({root:{flex:1,backgroundColor:'#121D1B',gap:10},header:{paddingHorizontal:12,flexDirection:'row',alignItems:'center',gap:12},iconButton:{width:44,height:44,alignItems:'center',justifyContent:'center'},title:{flex:1,color:'#F8FBF8',fontSize:20,fontWeight:'700'},attach:{borderRadius:12,paddingHorizontal:17,paddingVertical:12,backgroundColor:'#ACF6D9'},attachText:{color:'#122C26',fontWeight:'800'},topRow:{paddingHorizontal:12,flexDirection:'row',justifyContent:'space-between',gap:6},control:{minHeight:42,paddingHorizontal:10,paddingVertical:8,borderRadius:9,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:5,backgroundColor:'#263632'},controlText:{color:'#DCE9E3',fontWeight:'600',fontSize:12},active:{backgroundColor:'#ACF6D9'},activeText:{color:'#122C26'},disabled:{opacity:0.35},canvas:{alignSelf:'center',backgroundColor:'#222524',overflow:'hidden',borderRadius:8},toolRow:{flexDirection:'row',paddingHorizontal:12,gap:5},tool:{flex:1,alignItems:'center',justifyContent:'center',gap:3,paddingVertical:9,borderRadius:9,backgroundColor:'#263632'},toolText:{color:'#DCE9E3',fontSize:11,fontWeight:'600'},canvasCredit:{position:'absolute',bottom:0,left:0,right:0,padding:4,backgroundColor:'rgba(0,0,0,0.65)',flexDirection:'row',alignItems:'center',gap:4},creditText:{fontSize:10,color:'#fff',flex:1},resizeBar:{paddingHorizontal:12,flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:6},sizeLabel:{color:'#ACF6D9',fontSize:13,fontWeight:'700'},gifTile:{width:88,minHeight:82,alignItems:'center',justifyContent:'center',padding:5,gap:4,borderRadius:9,backgroundColor:'#263632'},gifPreview:{width:54,height:54},panel:{flex:1},panelContent:{gap:12,paddingHorizontal:12,paddingBottom:18},row:{flexDirection:'row',flexWrap:'wrap',gap:6,alignItems:'center'},swatch:{height:30,width:30,borderRadius:15},sticker:{height:44,width:44,borderRadius:8,alignItems:'center',justifyContent:'center',backgroundColor:'#263632'},muted:{color:'#B8C9C1',fontSize:12,lineHeight:18},input:{borderWidth:1,borderColor:'#52645C',borderRadius:10,padding:12,backgroundColor:'#1C2B27',color:'#F1F8F4',minHeight:45},error:{color:'#FFB4A9',fontSize:13}});
