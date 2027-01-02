import {z} from 'zod';

const account=z.object({id:z.string(),email:z.string(),username:z.string()});
const membership=z.object({id:z.string(),organization:z.object({id:z.string(),name:z.string(),slug:z.string(),description:z.string()}),role:z.enum(['admin','member']),cohort:z.string(),team:z.string()});
export const sessionSchema=z.object({user:account,memberships:z.array(membership)});
export const loginSchema=sessionSchema.extend({token:z.string().min(1),refreshToken:z.string().min(1).optional(),expiresAt:z.number().finite().optional()});
const post=z.object({id:z.string(),organizationId:z.string(),author:z.object({id:z.string(),username:z.string()}),caption:z.string(),type:z.enum(['text','photo','meme','achievement','event','announcement','video','reel']),audience:z.enum(['organization','cohort','team']),audienceGroup:z.string(),hasImage:z.boolean(),hasVideo:z.boolean(),videoBytes:z.number().nonnegative(),hasPoster:z.boolean().optional(),videoDurationMs:z.number().nonnegative().optional(),videoCoverMs:z.number().nonnegative().optional(),createdAt:z.string(),likeCount:z.number().nonnegative(),isLiked:z.boolean(),commentCount:z.number().nonnegative()});
export const feedSchema=z.object({posts:z.array(post),nextPage:z.number().int().positive().nullable()});
export const offlineReceiptSchema=z.object({post,replayed:z.boolean()});
