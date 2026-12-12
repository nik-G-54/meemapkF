export interface User {
  id: string;
  email: string;
  username: string;
}

export interface PostAuthor {
  _id: string;
  username: string;
  email?: string;
}

export interface Post {
  _id: string;
  author: PostAuthor;
  imageUrl: string;
  caption: string;
  audioSource: 'bundled' | 'none';
  audioKey: string;
  audioStartSec: number;
  audioDurationSec: number;
  likeCount: number;
  isLiked: boolean;
  commentCount: number;
  createdAt: string;
}

export interface Comment {
  _id: string;
  post: string;
  author: { _id: string; username: string };
  text: string;
  imageUrl: string;
  createdAt: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}