import { z } from 'zod';

export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, 'Username must be at least 3 characters')
  .max(24, 'Username cannot exceed 24 characters')
  .regex(/^[a-z0-9_]+$/, 'Username can only contain lowercase letters, numbers, and underscores');

export const registerSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password is too long'),
  username: usernameSchema,
  displayName: z.string().trim().min(2, 'Display name must be at least 2 characters').max(50),
  phone: z.string().trim().max(24).optional().nullable(),
});

export const loginSchema = z.object({
  identifier: z.string().trim().min(1, 'Email or username is required'),
  password: z.string().min(1, 'Password is required'),
  deviceName: z.string().trim().max(80).optional(),
  platform: z.enum(['web', 'android', 'desktop']).optional(),
});

export const profileUpdateSchema = z.object({
  displayName: z.string().trim().min(2).max(50),
  bio: z.string().trim().max(240),
  about: z.string().trim().max(600),
  location: z.string().trim().max(80).nullable().optional(),
  website: z
    .string()
    .trim()
    .max(200)
    .refine(
      (val) => !val || /^https?:\/\//i.test(val),
      'Website URL must start with http:// or https://'
    )
    .nullable()
    .optional(),
  occupation: z.string().trim().max(80).nullable().optional(),
  interests: z.array(z.string().trim().min(1).max(32)).max(12).optional(),
});

export const sendMessageSchema = z.object({
  conversationId: z.string().min(1),
  body: z.string().max(4000).default(''),
  clientTempId: z.string().max(80).optional(),
  replyToId: z.string().nullable().optional(),
  forwardedFrom: z.string().max(100).nullable().optional(),
  attachmentIds: z.array(z.string()).max(8).optional(),
  locationShare: z
    .object({
      label: z.string().trim().min(1).max(120),
      lat: z.number().min(-90).max(90),
      lng: z.number().min(-180).max(180),
    })
    .nullable()
    .optional(),
  contactShare: z
    .object({
      userId: z.string().min(1),
      displayName: z.string().min(1).max(60),
      username: z.string().min(1).max(30),
    })
    .nullable()
    .optional(),
});

export const createGroupSchema = z.object({
  title: z.string().trim().min(2, 'Group name is required').max(60),
  description: z.string().trim().max(300).default(''),
  memberIds: z.array(z.string()).min(1, 'Select at least one member'),
});

export const createStorySchema = z.object({
  mediaType: z.enum(['text', 'image', 'video']),
  mediaUrl: z.string().nullable().optional(),
  textContent: z.string().trim().max(300).default(''),
  backgroundStyle: z.string().max(80).default('velvet-raspberry'),
  caption: z.string().trim().max(200).default(''),
  stickers: z.array(z.string().max(24)).max(10).default([]),
  audience: z.enum(['everyone', 'contacts', 'close_friends']).default('everyone'),
  expiresHours: z.number().int().min(1).max(72).default(24),
});

export const createPostSchema = z.object({
  body: z.string().trim().min(1, 'Post text cannot be empty').max(2500),
  mediaUrls: z.array(z.string()).max(6).default([]),
  visibility: z.enum(['public', 'followers', 'contacts']).default('public'),
  communityId: z.string().nullable().optional(),
  channelId: z.string().nullable().optional(),
  repostOfId: z.string().nullable().optional(),
});

export const createCommunitySchema = z.object({
  name: z.string().trim().min(3).max(60),
  description: z.string().trim().min(10).max(500),
  rules: z.string().trim().max(1000).default('Be kind, respect privacy, and keep discussions constructive.'),
  category: z.string().trim().min(2).max(40),
});

export const createChannelSchema = z.object({
  name: z.string().trim().min(3).max(60),
  description: z.string().trim().min(5).max(500),
  isPrivate: z.boolean().default(false),
});

export const reportContentSchema = z.object({
  targetType: z.enum(['user', 'message', 'post', 'comment', 'community', 'channel', 'story']),
  targetId: z.string().min(1),
  reason: z.enum(['spam', 'harassment', 'impersonation', 'non_consensual_media', 'hate_speech', 'privacy_violation', 'other']),
  details: z.string().trim().max(600).default(''),
});

export const ALLOWED_UPLOAD_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'video/mp4',
  'video/webm',
  'audio/webm',
  'audio/mpeg',
  'audio/ogg',
  'audio/mp4',
  'application/pdf',
  'text/plain',
]);

export const MAX_UPLOAD_BYTES = 25 * 1024 * 1024; // 25 MB per file
export const DEFAULT_STORAGE_QUOTA_BYTES = 250 * 1024 * 1024; // 250 MB per account
