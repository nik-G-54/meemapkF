import React, { useState, useRef, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  LayoutChangeEvent,
  // ViewToken,
} from 'react-native';
import { FlashList,ViewToken } from '@shopify/flash-list';
import { useIsFocused } from 'expo-router';
import {
  usePostsInfiniteQuery,
  useToggleLikeMutation,
  useCreatePostMutation,
} from '../../src/api/hooks/usePostsQuery';
import { useAuthStore } from '../../src/store/useAuthStore';
import { ReelCard } from '../../src/components/feed/ReelCard';
import { CommentsSheet } from '../../src/components/feed/CommentsSheet';
import { CanvasStudio } from '../../src/components/canvas/CanvasStudio';
import { Post } from '../../src/types/api.types';

export default function FeedScreen() {
  const isFocused = useIsFocused();
  const { requireAuth } = useAuthStore();

  const {
    data,
    isLoading,
    fetchNextPage,
    hasNextPage,
    refetch,
    isRefetching,
  } = usePostsInfiniteQuery();

  const toggleLike = useToggleLikeMutation();
  const createPost = useCreatePostMutation();

  const [feedHeight, setFeedHeight] = useState<number>(680);
  const [activePostId, setActivePostId] = useState<string | null>(null);
  const [commentPostId, setCommentPostId] = useState<string | null>(null);
  const [studioOpen, setStudioOpen] = useState<boolean>(false);

  const posts: Post[] = data?.pages.flatMap((page) => page.posts) ?? [];

  const onLayout = (e: LayoutChangeEvent) => {
    const h = Math.round(e.nativeEvent.layout.height);
    if (h > 0) setFeedHeight(h);
  };

  const viewabilityConfig = useRef({ itemVisiblePercentThreshold: 75 }).current;
  const onViewableItemsChanged = useCallback(
    ({ viewableItems }: { viewableItems: ViewToken<Post>[] }) => {
      const topItem = viewableItems[0]?.item;
      if (topItem?._id) setActivePostId(topItem._id);
    },
    []
  );

  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#FFCC00" />
      </View>
    );
  }

  return (
    <View style={styles.container} onLayout={onLayout}>
      {posts.length === 0 ? (
        <View style={styles.center}>
          <Text style={styles.emptyTitle}>No Meme Reels Yet</Text>
          <TouchableOpacity
            style={styles.ctaBtn}
            onPress={() => requireAuth(() => setStudioOpen(true))}
          >
            <Text style={styles.ctaText}>Create First Meme Reel</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlashList
          data={posts}
          keyExtractor={(item) => item._id}
          // estimatedItemSize={feedHeight}
          pagingEnabled
          showsVerticalScrollIndicator={false}
          refreshing={isRefetching}
          onRefresh={refetch}
          onEndReached={() => {
            if (hasNextPage) fetchNextPage();
          }}
          onEndReachedThreshold={0.5}
          viewabilityConfig={viewabilityConfig}
          onViewableItemsChanged={onViewableItemsChanged}
          renderItem={({ item, index }) => (
            <ReelCard
              post={item}
              cardHeight={feedHeight}
              isActive={
                isFocused &&
                !studioOpen &&
                (activePostId ? activePostId === item._id : index === 0)
              }
              onLike={(id) => requireAuth(() => toggleLike.mutate(id))}
              onOpenComments={(id) => setCommentPostId(id)}
              onOpenCreate={() => requireAuth(() => setStudioOpen(true))}
            />
          )}
        />
      )}

      <CommentsSheet
        postId={commentPostId}
        onClose={() => setCommentPostId(null)}
      />

      <CanvasStudio
        visible={studioOpen}
        mode="post"
        onClose={() => setStudioOpen(false)}
        onComplete={async (result) => {
          await createPost.mutateAsync(result);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  center: { flex: 1, backgroundColor: '#000', alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { color: '#fff', fontSize: 18, fontWeight: '700', marginBottom: 14 },
  ctaBtn: { backgroundColor: '#FFCC00', paddingHorizontal: 20, paddingVertical: 12, borderRadius: 10 },
  ctaText: { color: '#000', fontWeight: '800' },
});