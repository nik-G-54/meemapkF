import React from 'react';
import { TouchableOpacity, Text, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
} from 'react-native-reanimated';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { TextStylePreset } from '../../constants/media';

export interface CanvasOverlayItem {
  id: string;
  type: 'text' | 'emoji' | 'memeImg';
  content: string;
  style?: TextStylePreset;
  initialX: number;
  initialY: number;
}

interface Props {
  item: CanvasOverlayItem;
  isExporting: boolean;
  onDelete: (id: string) => void;
}

export const GestureSticker: React.FC<Props> = ({ item, isExporting, onDelete }) => {
  const translateX = useSharedValue(item.initialX);
  const translateY = useSharedValue(item.initialY);
  const savedX = useSharedValue(item.initialX);
  const savedY = useSharedValue(item.initialY);

  const scale = useSharedValue(1);
  const savedScale = useSharedValue(1);

  const rotation = useSharedValue(0);
  const savedRotation = useSharedValue(0);

  const panGesture = Gesture.Pan()
    .onUpdate((e) => {
      translateX.value = savedX.value + e.translationX;
      translateY.value = savedY.value + e.translationY;
    })
    .onEnd(() => {
      savedX.value = translateX.value;
      savedY.value = translateY.value;
    });

  const pinchGesture = Gesture.Pinch()
    .onUpdate((e) => {
      scale.value = Math.min(4, Math.max(0.4, savedScale.value * e.scale));
    })
    .onEnd(() => {
      savedScale.value = scale.value;
    });

  const rotateGesture = Gesture.Rotation()
    .onUpdate((e) => {
      rotation.value = savedRotation.value + e.rotation;
    })
    .onEnd(() => {
      savedRotation.value = rotation.value;
    });

  const composedGesture = Gesture.Simultaneous(panGesture, pinchGesture, rotateGesture);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
      { scale: scale.value },
      { rotateZ: `${rotation.value}rad` },
    ],
  }));

  return (
    <GestureDetector gesture={composedGesture}>
      <Animated.View style={[styles.wrapper, animatedStyle]}>
        {item.type === 'text' && item.style && (
          <View style={[styles.textBadge, { backgroundColor: item.style.bg }]}>
            <Text
              style={[
                styles.overlayText,
                {
                  color: item.style.color,
                  textShadowColor: item.style.stroke ? '#000' : 'transparent',
                  textShadowOffset: { width: 1.5, height: 1.5 },
                  textShadowRadius: 2,
                },
              ]}
            >
              {item.content}
            </Text>
          </View>
        )}

        {item.type === 'emoji' && (
          <Text style={styles.emojiText}>{item.content}</Text>
        )}

        {item.type === 'memeImg' && (
          <Image source={{ uri: item.content }} style={styles.memeImg} contentFit="contain" />
        )}

        {!isExporting && (
          <TouchableOpacity style={styles.deleteBtn} onPress={() => onDelete(item.id)}>
            <Ionicons name="close" size={12} color="#fff" />
          </TouchableOpacity>
        )}
      </Animated.View>
    </GestureDetector>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 0,
    top: 0,
    padding: 6,
  },
  textBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  overlayText: {
    fontSize: 22,
    fontWeight: '900',
  },
  emojiText: {
    fontSize: 46,
  },
  memeImg: {
    width: 84,
    height: 84,
  },
  deleteBtn: {
    position: 'absolute',
    top: -2,
    right: -2,
    backgroundColor: '#FF3B30',
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
});