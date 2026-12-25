export type NavSection =
  | 'chats'
  | 'groups'
  | 'calls'
  | 'status'
  | 'campus'
  | 'discover'
  | 'settings';

export type AuthMode = 'live' | 'preview';

export type PresenceStatus = 'online' | 'away' | 'offline';

export interface PublicUser {
  uid: string;
  displayName: string;
  username: string;
  avatarUrl?: string;
  collegeName: string;
  branch: string;
  course: string;
  year: string;
  semester: string;
  bio?: string;
  verifiedCollege?: boolean;
  presenceStatus: PresenceStatus;
  lastSeen: string;
  createdAt: string;
  updatedAt: string;
}

export interface PrivacySettings {
  lastSeen: 'everyone' | 'department' | 'nobody';
  profilePhoto: 'everyone' | 'department' | 'nobody';
  readReceipts: boolean;
  statusPrivacy: 'everyone' | 'department' | 'contacts';
  showCollegeIdPublic: boolean;
}

export interface NotificationSettings {
  messages: boolean;
  groups: boolean;
  calls: boolean;
  status: boolean;
  community: boolean;
  sound: 'chime' | 'pulse' | 'soft' | 'silent';
}

export type WallpaperId = 'clean' | 'grid' | 'campus' | 'indigo' | 'paper';
export type FontSizeOption = 'sm' | 'md' | 'lg';
export type ChatThemeId = 'cobalt' | 'slate' | 'forest' | 'terracotta';

export interface PrivateUser {
  uid: string;
  phoneNumber?: string;
  collegeEmail?: string;
  collegeIdNumber?: string;
  blockedIds: string[];
  archivedChatIds: string[];
  mutedChatIds: string[];
  starredMessageIds: string[];
  privacy: PrivacySettings;
  notifications: NotificationSettings;
  updatedAt: string;
}

export type ChatType = 'direct' | 'group' | 'channel';

export interface ChatMember {
  uid: string;
  role: 'owner' | 'admin' | 'member';
  displayName: string;
  username?: string;
  branch?: string;
  avatarUrl?: string;
  joinedAt: string;
}

export interface ChatRoom {
  id: string;
  type: ChatType;
  name: string;
  description?: string;
  avatarUrl?: string;
  createdBy: string;
  memberIds: string[];
  members?: ChatMember[];
  adminOnly?: boolean;
  isOfficial?: boolean;
  inviteCode?: string;
  department?: string;
  semester?: string;
  pinnedMessageId?: string;
  lastMessageText?: string;
  lastMessageSenderId?: string;
  lastMessageAt?: string;
  unreadCount?: number;
  joinRequests?: Array<{ uid: string; displayName: string; requestedAt: string }>;
  createdAt: string;
  updatedAt: string;
}

export type MessageType =
  | 'text'
  | 'image'
  | 'video'
  | 'file'
  | 'voice'
  | 'sticker'
  | 'gif'
  | 'announcement';

export interface Message {
  id: string;
  chatId: string;
  senderId: string;
  senderName: string;
  type: MessageType;
  text: string;
  mediaUrl?: string;
  mediaName?: string;
  mediaSize?: string;
  durationSec?: number;
  replyToId?: string;
  replyPreview?: string;
  forwardedFrom?: string;
  edited?: boolean;
  deletedForEveryone?: boolean;
  deletedFor?: string[];
  pinned?: boolean;
  reactions?: Record<string, string[]>;
  status?: 'sent' | 'delivered' | 'read';
  createdAt: string;
  updatedAt: string;
}

export interface CallRecord {
  id: string;
  callerId: string;
  calleeId: string;
  callerName: string;
  calleeName: string;
  avatarUrl?: string;
  type: 'audio' | 'video';
  direction: 'incoming' | 'outgoing' | 'missed';
  status: 'ringing' | 'answered' | 'declined' | 'ended' | 'missed';
  durationSec: number;
  isGroup?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface StatusItem {
  id: string;
  ownerId: string;
  ownerName: string;
  ownerAvatar?: string;
  ownerBranch?: string;
  type: 'text' | 'image' | 'video';
  text?: string;
  mediaUrl?: string;
  bgTheme: string;
  privacy: 'everyone' | 'department' | 'contacts';
  viewers: Array<{ uid: string; displayName: string; reaction?: string; viewedAt: string }>;
  expiresAt: string;
  createdAt: string;
}

export type CommunityCategory =
  | 'announcements'
  | 'discussions'
  | 'notes'
  | 'events'
  | 'lost_found'
  | 'clubs';

export interface CommunityPost {
  id: string;
  authorId: string;
  authorName: string;
  authorAvatar?: string;
  department: string;
  semester?: string;
  category: CommunityCategory;
  title: string;
  body: string;
  mediaUrl?: string;
  attachmentName?: string;
  eventDate?: string;
  eventLocation?: string;
  likesCount: number;
  likedBy?: string[];
  commentsCount: number;
  comments?: Array<{ id: string; authorName: string; text: string; createdAt: string }>;
  isOfficial?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ModerationReport {
  id: string;
  reporterId: string;
  reporterName: string;
  targetType: 'user' | 'message' | 'group' | 'post';
  targetId: string;
  targetLabel: string;
  reason: string;
  status: 'open' | 'reviewing' | 'resolved' | 'dismissed';
  createdAt: string;
}

export interface StudyTask {
  id: string;
  title: string;
  due: string;
  priority: 'high' | 'medium' | 'low' | string;
  completed: boolean;
}

export interface AppNotification {
  id: string;
  userId: string;
  title: string;
  body: string;
  kind: 'message' | 'group' | 'call' | 'status' | 'community';
  read: boolean;
  createdAt: string;
}
