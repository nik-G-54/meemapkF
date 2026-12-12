import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
  InfiniteData,
} from '@tanstack/react-query';
import { apiClient } from '../axiosClient';
import { Post } from '../../types/api.types';

interface PostsPage {
  posts: Post[];
  nextPage?: number;
}

export const POSTS_QUERY_KEY = ['posts', 'feed'] as const;

export const usePostsInfiniteQuery = () => {
  return useInfiniteQuery<PostsPage, Error, InfiniteData<PostsPage>, typeof POSTS_QUERY_KEY, number>({
    queryKey: POSTS_QUERY_KEY,
    initialPageParam: 1,
    queryFn: async ({ pageParam }) => {
      const { data } = await apiClient.get<{ posts: Post[] }>(`/posts?page=${pageParam}`);
      return {
        posts: data.posts,
        nextPage: data.posts.length >= 15 ? pageParam + 1 : undefined,
      };
    },
    getNextPageParam: (lastPage) => lastPage.nextPage,
  });
};

export const useToggleLikeMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (postId: string) => {
      const { data } = await apiClient.post<{ isLiked: boolean; likeCount: number }>(
        `/posts/${postId}/like`
      );
      return { postId, ...data };
    },
    onMutate: async (postId) => {
      await queryClient.cancelQueries({ queryKey: POSTS_QUERY_KEY });
      const previousFeed = queryClient.getQueryData<InfiniteData<PostsPage>>(POSTS_QUERY_KEY);

      queryClient.setQueryData<InfiniteData<PostsPage>>(POSTS_QUERY_KEY, (old) => {
        if (!old) return old;
        return {
          ...old,
          pages: old.pages.map((page) => ({
            ...page,
            posts: page.posts.map((post) =>
              post._id === postId
                ? {
                    ...post,
                    isLiked: !post.isLiked,
                    likeCount: post.isLiked ? Math.max(0, post.likeCount - 1) : post.likeCount + 1,
                  }
                : post
            ),
          })),
        };
      });

      return { previousFeed };
    },
    onError: (_err, _postId, context) => {
      if (context?.previousFeed) {
        queryClient.setQueryData(POSTS_QUERY_KEY, context.previousFeed);
      }
    },
  });
};

export const useCreatePostMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: {
      imageUri: string;
      caption: string;
      audioSource: 'bundled' | 'none';
      audioKey: string;
      audioStartSec: number;
      audioDurationSec: number;
    }) => {
      const formData = new FormData();
      formData.append('caption', payload.caption);
      formData.append('audioSource', payload.audioSource);
      formData.append('audioKey', payload.audioKey);
      formData.append('audioStartSec', String(payload.audioStartSec));
      formData.append('audioDurationSec', String(payload.audioDurationSec));
      formData.append('image', {
        uri: payload.imageUri,
        name: `reel_${Date.now()}.jpg`,
        type: 'image/jpeg',
      } as unknown as Blob);

      const { data } = await apiClient.post<{ post: Post }>('/posts', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return data.post;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: POSTS_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: ['profile', 'me'] });
    },
  });
};