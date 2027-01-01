import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { useAudioPlayer } from 'expo-audio';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withRepeat,
  cancelAnimation,
  Easing,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { Post } from '../../types/api.types';
import { MEME_SOUNDS } from '../../constants/media';

interface Props {
  post: Post;
  isActive: boolean;
  cardHeight: number;
  onLike: (postId: string) => void;
  onOpenComments: (postId: string) => void;
  onOpenCreate: () => void;
}

export const ReelCard: React.FC<Props> = ({
  post,
  isActive,
  cardHeight,
  onLike,
  onOpenComments,
  onOpenCreate,
}) => {
  const [muted, setMuted] = useState(false);
  const progress = useSharedValue(0);

  const matchedSound =
    MEME_SOUNDS.find((s) => s.key === post.audioKey) || MEME_SOUNDS[0];
  const player = useAudioPlayer(matchedSound.source);

  const loopDurationMs = (post.audioDurationSec || 15) * 1000;

  useEffect(() => {
    // Expo Audio exposes a mutable native player; this is its imperative setter.
    // eslint-disable-next-line react-hooks/immutability
    player.muted = muted;
  }, [muted, player]);

  useEffect(() => {
    if (!isActive) {
      player.pause();
      cancelAnimation(progress);
      progress.value = 0;
      return;
    }

    const playSegment = () => {
      try {
        player.seekTo(post.audioStartSec || 0);
        player.play();
      } catch {
        // Ignore transient player readiness warnings
      }
    };

    playSegment();
    progress.value = 0;
    progress.value = withRepeat(
      withTiming(1, { duration: loopDurationMs, easing: Easing.linear }),
      -1,
      false
    );

    const interval = setInterval(playSegment, loopDurationMs);
    return () => {
      clearInterval(interval);
      player.pause();
      cancelAnimation(progress);
    };
  }, [isActive, loopDurationMs, player, post.audioStartSec, progress]);

  const progressStyle = useAnimatedStyle(() => ({
    width: `${progress.value * 100}%`,
  }));

  return (
    <View style={[styles.container, { height: cardHeight }]}>
      <Image source={{ uri: post.imageUrl }} style={styles.image} contentFit="contain" />

      {/* Right Action Rail */}
      <View style={styles.rightRail}>
        <TouchableOpacity style={styles.actionBtn} onPress={() => onLike(post._id)}>
          <Ionicons
            name={post.isLiked ? 'heart' : 'heart-outline'}
            size={32}
            color={post.isLiked ? '#FF2D55' : '#fff'}
          />
          <Text style={styles.actionCount}>{post.likeCount}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.actionBtn} onPress={() => onOpenComments(post._id)}>
          <Ionicons name="chatbubble-ellipses" size={30} color="#fff" />
          <Text style={styles.actionCount}>{post.commentCount}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.actionBtn} onPress={() => setMuted((m) => !m)}>
          <Ionicons
            name={muted ? 'volume-mute' : 'volume-high'}
            size={28}
            color="#fff"
          />
        </TouchableOpacity>

        <TouchableOpacity style={styles.createFab} onPress={onOpenCreate}>
          <Ionicons name="add" size={28} color="#000" />
        </TouchableOpacity>
      </View>

      {/* Bottom Metadata & Audio Pill */}
      <View style={styles.bottomInfo}>
        <Text style={styles.username}>@{post.author?.username || 'creator'}</Text>
        {post.caption ? <Text style={styles.caption}>{post.caption}</Text> : null}
        <View style={styles.audioBadge}>
          <Ionicons name="musical-notes" size={14} color="#FFCC00" />
          <Text style={styles.audioText}>
            {matchedSound.title} • {post.audioDurationSec}s loop
          </Text>
        </View>
      </View>

      {/* 15-30s Playback Progress Bar */}
      <View style={styles.progressTrack}>
        <Animated.View style={[styles.progressFill, progressStyle]} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { width: '100%', backgroundColor: '#000', justifyContent: 'center' },
  image: { width: '100%', height: '100%' },
  rightRail: {
    position: 'absolute',
    right: 14,
    bottom: 70,
    alignItems: 'center',
    gap: 20,
  },
  actionBtn: { alignItems: 'center' },
  actionCount: { color: '#fff', fontSize: 12, fontWeight: '700', marginTop: 3 },
  createFab: {
    backgroundColor: '#FFCC00',
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  bottomInfo: {
    position: 'absolute',
    left: 14,
    right: 80,
    bottom: 24,
  },
  username: { color: '#fff', fontWeight: '800', fontSize: 15, marginBottom: 4 },
  caption: { color: '#EEE', fontSize: 14, marginBottom: 8 },
  audioBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(20,20,24,0.85)',
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  audioText: { color: '#FFCC00', fontSize: 12, fontWeight: '600' },
  progressTrack: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 3,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  progressFill: { height: '100%', backgroundColor: '#FFCC00' },
});