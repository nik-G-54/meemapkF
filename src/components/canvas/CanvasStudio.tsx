import React, { useState, useRef } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  TextInput,
  ScrollView,
  StyleSheet,
  PanResponder,
  Dimensions,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import Svg, { Path, Rect, Circle, Line, Polygon } from 'react-native-svg';
import { captureRef } from 'react-native-view-shot';
import Slider from '@react-native-community/slider';
import { Ionicons } from '@expo/vector-icons';
import {
  MEME_STICKERS,
  DRAW_COLORS,
  TEXT_STYLES,
  TextStylePreset,
} from '../../constants/media';
import { GestureSticker, CanvasOverlayItem } from './GestureSticker';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CANVAS_WIDTH = SCREEN_WIDTH - 24;
const CANVAS_HEIGHT = Math.round(CANVAS_WIDTH * 1.25);

interface DrawPath {
  d: string;
  color: string;
  width: number;
}

interface CanvasShape {
  id: string;
  type: 'rect' | 'circle' | 'arrow';
  color: string;
  x: number;
  y: number;
}

export interface CanvasExportResult {
  imageUri: string;
  caption: string;
}

interface Props {
  visible: boolean;
  mode: 'post' | 'comment';
  onClose: () => void;
  onComplete: (result: CanvasExportResult) => Promise<void> | void;
}

type ToolType = 'draw' | 'text' | 'sticker' | 'shape';

export const CanvasStudio: React.FC<Props> = ({
  visible,
  mode,
  onClose,
  onComplete,
}) => {
//   const canvasRef = useRef<View>(null);
const canvasRef = useRef<React.ElementRef<typeof View>>(null);

  const [baseImage, setBaseImage] = useState<string | null>(null);
  const [activeTool, setActiveTool] = useState<ToolType>('draw');

  const [paths, setPaths] = useState<DrawPath[]>([]);
  const [currentPath, setCurrentPath] = useState<string>('');
  const [strokeColor, setStrokeColor] = useState<string>('#FF3B30');
  const [strokeWidth, setStrokeWidth] = useState<number>(5);

  const [shapes, setShapes] = useState<CanvasShape[]>([]);
  const [overlays, setOverlays] = useState<CanvasOverlayItem[]>([]);
  const [textInput, setTextInput] = useState<string>('');
  const [selectedTextStyle, setSelectedTextStyle] = useState<TextStylePreset>(TEXT_STYLES[0]);

  const [caption, setCaption] = useState<string>('');
  const [isExporting, setIsExporting] = useState<boolean>(false);

  const pickGalleryImage = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.9,
    });
    if (!res.canceled && res.assets?.[0]?.uri) {
      setBaseImage(res.assets[0].uri);
    }
  };

  const drawResponder = PanResponder.create({
    onStartShouldSetPanResponder: () => activeTool === 'draw',
    onMoveShouldSetPanResponder: () => activeTool === 'draw',
    onPanResponderGrant: (evt) => {
      const { locationX, locationY } = evt.nativeEvent;
      setCurrentPath(`M${locationX.toFixed(1)},${locationY.toFixed(1)}`);
    },
    onPanResponderMove: (evt) => {
      const { locationX, locationY } = evt.nativeEvent;
      setCurrentPath((prev) => `${prev} L${locationX.toFixed(1)},${locationY.toFixed(1)}`);
    },
    onPanResponderRelease: () => {
      if (currentPath) {
        setPaths((prev) => [...prev, { d: currentPath, color: strokeColor, width: strokeWidth }]);
        setCurrentPath('');
      }
    },
  });

  const addTextOverlay = () => {
    if (!textInput.trim()) return;
    setOverlays((prev) => [
      ...prev,
      {
        id: Date.now().toString(),
        type: 'text',
        content: textInput.trim(),
        style: selectedTextStyle,
        initialX: 70,
        initialY: 130,
      },
    ]);
    setTextInput('');
  };

  const addEmojiOverlay = (emoji: string) => {
    setOverlays((prev) => [
      ...prev,
      {
        id: Date.now().toString(),
        type: 'emoji',
        content: emoji,
        initialX: 110,
        initialY: 160,
      },
    ]);
  };

  const addShape = (type: CanvasShape['type']) => {
    setShapes((prev) => [
      ...prev,
      {
        id: Date.now().toString(),
        type,
        color: strokeColor,
        x: CANVAS_WIDTH / 2 - 45,
        y: CANVAS_HEIGHT / 2 - 45,
      },
    ]);
  };

  const undoLast = () => {
    if (paths.length > 0) setPaths((prev) => prev.slice(0, -1));
    else if (shapes.length > 0) setShapes((prev) => prev.slice(0, -1));
    else if (overlays.length > 0) setOverlays((prev) => prev.slice(0, -1));
  };

  const handleExport = async () => {
    try {
      setIsExporting(true);

      // Wait one frame so delete badges hide before screenshot capture
      await new Promise((r) => setTimeout(r, 60));

      const flattenedUri = await captureRef(canvasRef, {
        format: 'jpg',
        quality: 0.9,
        result: 'tmpfile',
      });

      await onComplete({
        imageUri: flattenedUri,
        caption,
      });

      setPaths([]);
      setShapes([]);
      setOverlays([]);
      setCaption('');
      onClose();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not export canvas';
      Alert.alert('Export Error', msg);
    } finally {
      setIsExporting(false);
    }
  };

  const tabs: { id: ToolType; icon: keyof typeof Ionicons.glyphMap; label: string }[] = [
    { id: 'draw', icon: 'brush', label: 'Draw' },
    { id: 'text', icon: 'text', label: 'Text' },
    { id: 'sticker', icon: 'happy', label: 'Memes' },
    { id: 'shape', icon: 'shapes', label: 'Shapes' },
  ];

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={isExporting ? () => {} : onClose}>
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity accessibilityLabel="Close studio" disabled={isExporting} onPress={onClose}>
            <Ionicons name="close" size={28} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>
            {mode === 'post' ? 'Meme Studio' : 'Edit Comment Image'}
          </Text>
          <TouchableOpacity
            style={styles.publishBtn}
            onPress={handleExport}
            disabled={isExporting}
          >
            {isExporting ? (
              <ActivityIndicator color="#000" size="small" />
            ) : (
              <Text style={styles.publishBtnText}>
                Attach
              </Text>
            )}
          </TouchableOpacity>
        </View>

        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.scrollBody}>
          <View style={styles.topRow}>
            <TouchableOpacity style={styles.chipBtn} onPress={pickGalleryImage}>
              <Ionicons name="image-outline" size={18} color="#fff" />
              <Text style={styles.chipText}>Gallery Photo</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.chipBtn} onPress={undoLast}>
              <Ionicons name="arrow-undo-outline" size={18} color="#fff" />
              <Text style={styles.chipText}>Undo</Text>
            </TouchableOpacity>
          </View>

          <View
            ref={canvasRef}
            collapsable={false}
            style={styles.canvasBox}
            {...(activeTool === 'draw' ? drawResponder.panHandlers : {})}
          >
            {baseImage ? <Image source={{ uri: baseImage }} style={styles.baseImage} contentFit="contain" /> : null}

            <Svg style={StyleSheet.absoluteFill} pointerEvents="none">
              {shapes.map((s) => {
                if (s.type === 'rect') {
                  return (
                    <Rect
                      key={s.id}
                      x={s.x}
                      y={s.y}
                      width={90}
                      height={70}
                      stroke={s.color}
                      strokeWidth={4}
                      fill="none"
                    />
                  );
                }
                if (s.type === 'circle') {
                  return (
                    <Circle
                      key={s.id}
                      cx={s.x + 45}
                      cy={s.y + 45}
                      r={42}
                      stroke={s.color}
                      strokeWidth={4}
                      fill="none"
                    />
                  );
                }
                return (
                  <React.Fragment key={s.id}>
                    <Line
                      x1={s.x}
                      y1={s.y + 70}
                      x2={s.x + 80}
                      y2={s.y}
                      stroke={s.color}
                      strokeWidth={5}
                    />
                    <Polygon
                      points={`${s.x + 85},${s.y - 5} ${s.x + 65},${s.y} ${s.x + 80},${s.y + 15}`}
                      fill={s.color}
                    />
                  </React.Fragment>
                );
              })}

              {paths.map((p, idx) => (
                <Path
                  key={idx}
                  d={p.d}
                  stroke={p.color}
                  strokeWidth={p.width}
                  fill="none"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              ))}
              {currentPath ? (
                <Path
                  d={currentPath}
                  stroke={strokeColor}
                  strokeWidth={strokeWidth}
                  fill="none"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              ) : null}
            </Svg>

            {overlays.map((item) => (
              <GestureSticker
                key={item.id}
                item={item}
                isExporting={isExporting}
                onDelete={(id) => setOverlays((prev) => prev.filter((o) => o.id !== id))}
              />
            ))}
          </View>

          <View style={styles.toolTabs}>
            {tabs.map((tab) => (
              <TouchableOpacity
                key={tab.id}
                style={[styles.toolTab, activeTool === tab.id && styles.toolTabActive]}
                onPress={() => setActiveTool(tab.id)}
              >
                <Ionicons
                  name={tab.icon}
                  size={20}
                  color={activeTool === tab.id ? '#000' : '#fff'}
                />
                <Text style={[styles.toolTabText, activeTool === tab.id && { color: '#000' }]}>
                  {tab.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {activeTool === 'draw' && (
            <View style={styles.panel}>
              <Text style={styles.panelLabel}>Brush Color & Size</Text>
              <View style={styles.colorRow}>
                {DRAW_COLORS.map((c) => (
                  <TouchableOpacity
                    key={c}
                    onPress={() => setStrokeColor(c)}
                    style={[
                      styles.colorDot,
                      { backgroundColor: c },
                      strokeColor === c && styles.colorDotSelected,
                    ]}
                  />
                ))}
              </View>
              <Slider
                minimumValue={2}
                maximumValue={16}
                step={1}
                value={strokeWidth}
                onValueChange={setStrokeWidth}
                minimumTrackTintColor="#FFCC00"
                maximumTrackTintColor="#444"
              />
            </View>
          )}

          {activeTool === 'text' && (
            <View style={styles.panel}>
              <View style={styles.row}>
                <TextInput
                  style={styles.input}
                  placeholder="Type text (drag, pinch & rotate on image)..."
                  placeholderTextColor="#888"
                  value={textInput}
                  onChangeText={setTextInput}
                />
                <TouchableOpacity style={styles.addBtn} onPress={addTextOverlay}>
                  <Text style={styles.addBtnText}>Add</Text>
                </TouchableOpacity>
              </View>
              <View style={styles.row}>
                {TEXT_STYLES.map((st) => (
                  <TouchableOpacity
                    key={st.id}
                    onPress={() => setSelectedTextStyle(st)}
                    style={[
                      styles.stylePill,
                      selectedTextStyle.id === st.id && styles.stylePillActive,
                    ]}
                  >
                    <Text style={styles.chipText}>{st.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}

          {activeTool === 'sticker' && (
            <View style={styles.panel}>
              <Text style={styles.panelLabel}>Stickers · drag, pinch and rotate</Text>
              <View style={styles.emojiGrid}>
                {MEME_STICKERS.map((em) => (
                  <TouchableOpacity
                    key={em}
                    style={styles.emojiBtn}
                    onPress={() => addEmojiOverlay(em)}
                  >
                    <Text style={{ fontSize: 28 }}>{em}</Text>
                  </TouchableOpacity>
                ))}
              </View>

            </View>
          )}

          {activeTool === 'shape' && (
            <View style={styles.panel}>
              <View style={styles.row}>
                <TouchableOpacity style={styles.chipBtn} onPress={() => addShape('rect')}>
                  <Text style={styles.chipText}>Rectangle</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.chipBtn} onPress={() => addShape('circle')}>
                  <Text style={styles.chipText}>Circle</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.chipBtn} onPress={() => addShape('arrow')}>
                  <Text style={styles.chipText}>Arrow</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {mode === 'post' && (
            <TextInput
              style={[styles.input, { marginTop: 12 }]}
              placeholder="Write a caption for your artwork…"
              placeholderTextColor="#888"
              value={caption}
              onChangeText={setCaption}
            />
          )}
        </ScrollView>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0B0B0E', paddingTop: 44 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#1E1E24',
  },
  headerTitle: { color: '#fff', fontSize: 17, fontWeight: '700' },
  publishBtn: {
    backgroundColor: '#FFCC00',
    paddingHorizontal: 18,
    paddingVertical: 7,
    borderRadius: 20,
  },
  publishBtnText: { color: '#000', fontWeight: '700', fontSize: 14 },
  scrollBody: { padding: 12, paddingBottom: 40 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  chipBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#1C1C22',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  chipText: { color: '#fff', fontSize: 13, fontWeight: '600' },
  canvasBox: {
    width: CANVAS_WIDTH,
    height: CANVAS_HEIGHT,
    backgroundColor: '#141418',
    borderRadius: 12,
    overflow: 'hidden',
    alignSelf: 'center',
  },
  baseImage: { width: '100%', height: '100%' },
  toolTabs: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 12, gap: 6 },
  toolTab: {
    flex: 1,
    backgroundColor: '#1C1C22',
    paddingVertical: 8,
    borderRadius: 10,
    alignItems: 'center',
    gap: 3,
  },
  toolTabActive: { backgroundColor: '#FFCC00' },
  toolTabText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  panel: { backgroundColor: '#15151A', padding: 12, borderRadius: 12, marginTop: 10 },
  panelLabel: { color: '#CCC', fontSize: 13, fontWeight: '600', marginBottom: 8 },
  colorRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  colorDot: { width: 28, height: 28, borderRadius: 14 },
  colorDotSelected: { borderWidth: 3, borderColor: '#FFCC00' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  input: {
    flex: 1,
    backgroundColor: '#1E1E26',
    color: '#fff',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    fontSize: 14,
  },
  addBtn: { backgroundColor: '#FFCC00', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 10 },
  addBtnText: { color: '#000', fontWeight: '700', fontSize: 13 },
  stylePill: { backgroundColor: '#25252E', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  stylePillActive: { borderWidth: 1.5, borderColor: '#FFCC00' },
  emojiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  emojiBtn: { padding: 4 },
  templateThumb: { width: 64, height: 64, borderRadius: 8 },
  templateLabel: { color: '#AAA', fontSize: 10, marginTop: 3 },
  soundPill: {
    backgroundColor: '#25252E',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 8,
  },
  soundPillActive: { backgroundColor: '#FFCC00' },
  previewAudioBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#34C759',
    paddingVertical: 10,
    borderRadius: 10,
    marginTop: 8,
  },
});