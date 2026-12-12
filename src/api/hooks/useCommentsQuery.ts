import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../axiosClient';
import { Comment } from '../../types/api.types';
import { POSTS_QUERY_KEY } from './usePostsQuery';

export const useCommentsQuery = (postId: string | null) => {
  return useQuery({
    queryKey: ['comments', postId],
    enabled: Boolean(postId),
    queryFn: async () => {
      const { data } = await apiClient.get<{ comments: Comment[] }>(`/posts/${postId}/comments`);
      return data.comments;
    },
  });
};

export const useCreateCommentMutation = (postId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: { text?: string; imageUri?: string }) => {
      const formData = new FormData();
      if (payload.text) formData.append('text', payload.text);
      if (payload.imageUri) {
        formData.append('image', {
          uri: payload.imageUri,
          name: `comment_${Date.now()}.jpg`,
          type: 'image/jpeg',
        } as unknown as Blob);
      }

      const { data } = await apiClient.post<{ comment: Comment }>(
        `/posts/${postId}/comments`,
        formData,
        { headers: { 'Content-Type': 'multipart/form-data' } }
      );
      return data.comment;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['comments', postId] });
      queryClient.invalidateQueries({ queryKey: POSTS_QUERY_KEY });
    },
  });
};