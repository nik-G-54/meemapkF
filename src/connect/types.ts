export interface Account { id: string; email: string; username: string }
export interface Organization { id: string; name: string; slug: string; description: string }
export interface Membership { id: string; organization: Organization; role: 'admin' | 'member'; cohort: string; team: string }
export interface Session { user: Account; memberships: Membership[] }
export interface LoginResponse extends Session { token: string; refreshToken?:string; expiresAt?:number }
export interface ApiInfo { app: 'meem-connect'; demo: boolean; phase: number; previewRevision?: number; reelsRevision?: number; reelLimits?: ReelLimits; mediaRevision?: number; mediaLimits?: {videoBytes:number;reelBytes:number;webBytes:number}; studioRevision?:number; offlineRevision?:number; authRevision?:number; studioDurations?:number[] }
export type PostType = 'text' | 'photo' | 'meme' | 'achievement' | 'event' | 'announcement' | 'video' | 'reel';
export interface ReelLimits { minMs:number; maxMs:number }
export type Audience = 'organization' | 'cohort' | 'team';
export interface Author { id: string; username: string }
export interface Post { id: string; organizationId: string; author: Author; caption: string; type: PostType; audience: Audience; audienceGroup: string; hasImage: boolean; hasVideo: boolean; videoBytes: number; hasPoster?: boolean; videoDurationMs?: number; videoCoverMs?: number; createdAt: string; likeCount: number; isLiked: boolean; commentCount: number }
export interface VideoPreviewMetadata { hasPoster: boolean; videoDurationMs: number; videoCoverMs: number }
export interface FeedPage { posts: Post[]; nextPage: number | null }
export interface Comment { id: string; author: Author; text: string; createdAt: string }
export interface PhotoDraft { uri: string; name: string; mimeType: string; file?: File }
export interface VideoDraft extends PhotoDraft { bytes?: number; durationMs?: number; coverMs?: number }
export type StudioMotion = 'still'|'zoom'|'pan';
export interface StudioDraft {image:PhotoDraft;seconds:number;motion:StudioMotion}
export interface PostDraft { caption: string; type: PostType; audience: Audience; photo?: PhotoDraft; video?: VideoDraft; studio?:StudioDraft; onUploadProgress?: (percent: number | null) => void }
