import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useCommentsQuery, useCreateCommentMutation } from '../../api/hooks/useCommentsQuery';
import { useAuthStore } from '../../store/useAuthStore';
import { CanvasStudio } from '../canvas/CanvasStudio';

interface Props {
  postId: string | null;
  onClose: () => void;
}

export const CommentsSheet: React.FC<Props> = ({ postId, onClose }) => {
  const { requireAuth } = useAuthStore();
  const { data: comments = [], isLoading } = useCommentsQuery(postId);
  const createComment = useCreateCommentMutation(postId || '');

  const [text, setText] = useState('');
  const [attachedImageUri, setAttachedImageUri] = useState<string | undefined>();
  const [commentCanvasOpen, setCommentCanvasOpen] = useState(false);

  const handleSend = () => {
    if (!postId || (!text.trim() && !attachedImageUri)) return;
    requireAuth(async () => {
      await createComment.mutateAsync({
        text: text.trim(),
        imageUri: attachedImageUri,
      });
      setText('');
      setAttachedImageUri(undefined);
    });
  };

  return (
    <Modal visible={Boolean(postId)} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.backdrop}
      >
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.title}>Comments ({comments.length})</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color="#fff" />
            </TouchableOpacity>
          </View>

          {isLoading ? (
            <ActivityIndicator color="#FFCC00" style={{ marginTop: 40 }} />
          ) : (
            <FlatList
              data={comments}
              keyExtractor={(item) => item._id}
              contentContainerStyle={{ padding: 14, gap: 14 }}
              ListEmptyComponent={
                <Text style={styles.emptyText}>No comments yet. Drop a meme reply!</Text>
              }
              renderItem={({ item }) => (
                <View style={styles.commentRow}>
                  <Text style={styles.commentAuthor}>@{item.author?.username}</Text>
                  {item.text ? <Text style={styles.commentText}>{item.text}</Text> : null}
                  {item.imageUrl ? (
                    <Image
                      source={{ uri: item.imageUrl }}
                      style={styles.commentImg}
                      contentFit="cover"
                    />
                  ) : null}
                </View>
              )}
            />
          )}

          {attachedImageUri && (
            <View style={styles.previewStrip}>
              <Image source={{ uri: attachedImageUri }} style={styles.previewThumb} />
              <Text style={styles.previewLabel}>Edited Meme Attached</Text>
              <TouchableOpacity onPress={() => setAttachedImageUri(undefined)}>
                <Ionicons name="trash-outline" size={20} color="#FF453A" />
              </TouchableOpacity>
            </View>
          )}

          <View style={styles.inputBar}>
            <TouchableOpacity
              style={styles.canvasBtn}
              onPress={() => requireAuth(() => setCommentCanvasOpen(true))}
            >
              <Ionicons name="color-wand" size={22} color="#FFCC00" />
            </TouchableOpacity>

            <TextInput
              style={styles.input}
              placeholder="Write a comment or tap wand for meme..."
              placeholderTextColor="#888"
              value={text}
              onChangeText={setText}
            />

            <TouchableOpacity
              style={styles.sendBtn}
              onPress={handleSend}
              disabled={createComment.isPending}
            >
              {createComment.isPending ? (
                <ActivityIndicator color="#000" size="small" />
              ) : (
                <Ionicons name="send" size={18} color="#000" />
              )}
            </TouchableOpacity>
          </View>
        </View>

        <CanvasStudio
          visible={commentCanvasOpen}
          mode="comment"
          onClose={() => setCommentCanvasOpen(false)}
          onComplete={(res) => {
            setAttachedImageUri(res.imageUri);
          }}
        />
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.6)' },
  sheet: {
    height: '72%',
    backgroundColor: '#121216',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#222',
  },
  title: { color: '#fff', fontWeight: '700', fontSize: 16 },
  emptyText: { color: '#777', textAlign: 'center', marginTop: 40 },
  commentRow: { backgroundColor: '#1A1A20', padding: 10, borderRadius: 10 },
  commentAuthor: { color: '#FFCC00', fontWeight: '700', fontSize: 13, marginBottom: 4 },
  commentText: { color: '#fff', fontSize: 14 },
  commentImg: { width: 170, height: 200, borderRadius: 8, marginTop: 8 },
  previewStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#1E1E26',
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  previewThumb: { width: 42, height: 42, borderRadius: 6 },
  previewLabel: { color: '#CCC', flex: 1, fontSize: 13 },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    paddingBottom: 24,
    borderTopWidth: 1,
    borderTopColor: '#222',
  },
  canvasBtn: {
    backgroundColor: '#1E1E26',
    padding: 10,
    borderRadius: 10,
  },
  input: {
    flex: 1,
    backgroundColor: '#1E1E26',
    color: '#fff',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
  },
  sendBtn: {
    backgroundColor: '#FFCC00',
    padding: 11,
    borderRadius: 10,
  },
});