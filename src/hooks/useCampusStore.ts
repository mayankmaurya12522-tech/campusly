import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signOut, type User as FirebaseUser } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  deleteDoc,
  arrayUnion,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType, testConnection } from '../services/firebase';
import type {
  AppNotification,
  AuthMode,
  CallRecord,
  ChatRoom,
  CommunityCategory,
  CommunityPost,
  Message,
  MessageType,
  ModerationReport,
  PrivateUser,
  PublicUser,
  StatusItem,
  StudyTask,
} from '../types/campus';
import {
  PREVIEW_CURRENT_USER,
  PREVIEW_PRIVATE_USER,
  SEED_CALLS,
  SEED_CHATS,
  SEED_COMMUNITY_POSTS,
  SEED_MESSAGES,
  SEED_NOTIFICATIONS,
  SEED_REPORTS,
  SEED_STATUSES,
  SEED_USERS,
} from '../services/seedData';
import { generateInviteCode, makeSafeId, isStatusExpired } from '../utils/validation';

const STORAGE_KEY = 'campusconnect_state_v1';
const BROADCAST_CHANNEL = 'campusconnect_sync_v1';

interface PersistedSnapshot {
  currentUser: PublicUser;
  privateUser: PrivateUser;
  users: PublicUser[];
  chats: ChatRoom[];
  messages: Record<string, Message[]>;
  calls: CallRecord[];
  statuses: StatusItem[];
  posts: CommunityPost[];
  reports: ModerationReport[];
  notifications: AppNotification[];
  tasks: StudyTask[];
}

function defaultSnapshot(): PersistedSnapshot {
  return {
    currentUser: PREVIEW_CURRENT_USER,
    privateUser: PREVIEW_PRIVATE_USER,
    users: SEED_USERS,
    chats: SEED_CHATS,
    messages: SEED_MESSAGES,
    calls: SEED_CALLS,
    statuses: SEED_STATUSES,
    posts: SEED_COMMUNITY_POSTS,
    reports: SEED_REPORTS,
    notifications: SEED_NOTIFICATIONS,
    tasks: [
      { id: 't_1', title: 'Submit IT Lab Record 4', due: 'Thursday 5:00 PM', priority: 'high', completed: false },
      { id: 't_2', title: 'Revise Dijkstra & BFS/DFS dry runs', due: 'Tomorrow', priority: 'medium', completed: false },
    ],
  };
}

function loadLocalSnapshot(): PersistedSnapshot {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultSnapshot();
    const parsed = JSON.parse(raw) as Partial<PersistedSnapshot>;
    if (!parsed.chats || !parsed.messages || !parsed.currentUser) return defaultSnapshot();
    return {
      ...defaultSnapshot(),
      ...parsed,
      statuses: (parsed.statuses || SEED_STATUSES).filter((s) => !isStatusExpired(s.expiresAt)),
    };
  } catch {
    return defaultSnapshot();
  }
}

export function useCampusStore() {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [mode, setMode] = useState<AuthMode | null>(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') return 'preview';
    if (localStorage.getItem('campusconnect_mode') === 'preview') return 'preview';
    return null;
  });
  const [needsOnboarding, setNeedsOnboarding] = useState(false);
  const [state, setState] = useState<PersistedSnapshot>(() => loadLocalSnapshot());
  const channelRef = useRef<BroadcastChannel | null>(null);

  // Sync across tabs in local preview mode
  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return;
    const ch = new BroadcastChannel(BROADCAST_CHANNEL);
    channelRef.current = ch;
    ch.onmessage = (event) => {
      if (event.data?.type === 'state_update' && event.data.payload) {
        setState(event.data.payload as PersistedSnapshot);
      }
    };
    return () => {
      ch.close();
      channelRef.current = null;
    };
  }, []);

  const persistLocal = useCallback((next: PersistedSnapshot) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      channelRef.current?.postMessage({ type: 'state_update', payload: next });
    } catch {
      // ignore storage quota errors
    }
  }, []);

  const updateLocal = useCallback(
    (updater: (prev: PersistedSnapshot) => PersistedSnapshot) => {
      setState((prev) => {
        const next = updater(prev);
        if (mode === 'preview') {
          persistLocal(next);
        }
        return next;
      });
    },
    [mode, persistLocal]
  );

  // Boot Firebase auth listener + connection check
  useEffect(() => {
    void testConnection();
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        setMode('live');
        localStorage.removeItem('campusconnect_mode');
        try {
          const userSnap = await getDoc(doc(db, 'users', user.uid));
          if (userSnap.exists()) {
            const profile = userSnap.data() as PublicUser;
            const privSnap = await getDoc(doc(db, 'userPrivate', user.uid));
            const priv = privSnap.exists()
              ? (privSnap.data() as PrivateUser)
              : {
                  ...PREVIEW_PRIVATE_USER,
                  uid: user.uid,
                  phoneNumber: user.phoneNumber || undefined,
                  collegeEmail: user.email || undefined,
                };
            setState((prev) => ({ ...prev, currentUser: profile, privateUser: priv }));
            setNeedsOnboarding(false);
          } else {
            const fallbackUsername =
              (user.email?.split('@')[0] || `student_${user.uid.slice(0, 6)}`)
                .toLowerCase()
                .replace(/[^a-z0-9_.]/g, '')
                .slice(0, 24) || 'student';
            const fresh: PublicUser = {
              uid: user.uid,
              displayName: user.displayName || 'Campus Student',
              username: fallbackUsername,
              avatarUrl: user.photoURL || undefined,
              collegeName: 'Institute of Technology & Engineering',
              branch: 'IT',
              course: 'B.Tech',
              year: '1st Year',
              semester: 'Semester 2',
              bio: '',
              verifiedCollege: false,
              presenceStatus: 'online',
              lastSeen: new Date().toISOString(),
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            };
            const priv: PrivateUser = {
              ...PREVIEW_PRIVATE_USER,
              uid: user.uid,
              phoneNumber: user.phoneNumber || undefined,
              collegeEmail: user.email || undefined,
              blockedIds: [],
              archivedChatIds: [],
              mutedChatIds: [],
              starredMessageIds: [],
            };
            setState((prev) => ({ ...prev, currentUser: fresh, privateUser: priv }));
            setNeedsOnboarding(true);
          }
        } catch (error) {
          console.warn('Could not read Firebase user profile yet:', error);
        }
      }
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Live Firestore subscriptions when signed into Firebase Auth
  useEffect(() => {
    if (mode !== 'live' || !firebaseUser) return;
    const uid = firebaseUser.uid;

    const chatsQuery = query(
      collection(db, 'chats'),
      where('memberIds', 'array-contains', uid),
      limit(40)
    );
    const unsubChats = onSnapshot(
      chatsQuery,
      (snap) => {
        const remoteChats = snap.docs.map((d) => {
          const data = d.data() as Record<string, unknown>;
          return {
            ...(data as unknown as ChatRoom),
            id: d.id,
            createdAt:
              (data.createdAt as { toDate?: () => Date })?.toDate?.().toISOString() ||
              String(data.createdAt || new Date().toISOString()),
            updatedAt:
              (data.updatedAt as { toDate?: () => Date })?.toDate?.().toISOString() ||
              String(data.updatedAt || new Date().toISOString()),
            lastMessageAt:
              (data.lastMessageAt as { toDate?: () => Date })?.toDate?.().toISOString() ||
              String(data.lastMessageAt || new Date().toISOString()),
          };
        });
        if (remoteChats.length > 0) {
          setState((prev) => ({ ...prev, chats: remoteChats }));
        }
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'chats')
    );

    const postsQuery = query(
      collection(db, 'communityPosts'),
      orderBy('createdAt', 'desc'),
      limit(40)
    );
    const unsubPosts = onSnapshot(
      postsQuery,
      (snap) => {
        const remotePosts = snap.docs.map((d) => {
          const data = d.data() as Record<string, unknown>;
          return {
            ...(data as unknown as CommunityPost),
            id: d.id,
            createdAt:
              (data.createdAt as { toDate?: () => Date })?.toDate?.().toISOString() ||
              new Date().toISOString(),
            updatedAt:
              (data.updatedAt as { toDate?: () => Date })?.toDate?.().toISOString() ||
              new Date().toISOString(),
          };
        });
        if (remotePosts.length > 0) {
          setState((prev) => ({ ...prev, posts: remotePosts }));
        }
      },
      (err) => {
        console.warn('Community posts listener notice:', err.message);
      }
    );

    const usersQuery = query(collection(db, 'users'), limit(50));
    getDocs(usersQuery)
      .then((snap) => {
        const remoteUsers = snap.docs.map((d) => d.data() as PublicUser);
        if (remoteUsers.length > 0) {
          setState((prev) => ({ ...prev, users: remoteUsers }));
        }
      })
      .catch(() => {});

    return () => {
      unsubChats();
      unsubPosts();
    };
  }, [mode, firebaseUser]);

  const enterPreview = useCallback(() => {
    localStorage.setItem('campusconnect_mode', 'preview');
    setMode('preview');
    setState(loadLocalSnapshot());
  }, []);

  const logout = useCallback(async () => {
    localStorage.removeItem('campusconnect_mode');
    if (firebaseUser) {
      await signOut(auth).catch(() => {});
    }
    setMode(null);
    setNeedsOnboarding(false);
  }, [firebaseUser]);

  const saveProfile = useCallback(
    async (publicPatch: Partial<PublicUser>, privatePatch: Partial<PrivateUser>) => {
      const nowIso = new Date().toISOString();
      const nextPublic: PublicUser = {
        ...state.currentUser,
        ...publicPatch,
        updatedAt: nowIso,
      };
      const nextPrivate: PrivateUser = {
        ...state.privateUser,
        ...privatePatch,
        updatedAt: nowIso,
      };

      if (mode === 'live' && firebaseUser) {
        const uid = firebaseUser.uid;
        try {
          await setDoc(
            doc(db, 'users', uid),
            {
              uid,
              displayName: nextPublic.displayName,
              username: nextPublic.username,
              ...(nextPublic.avatarUrl ? { avatarUrl: nextPublic.avatarUrl } : {}),
              collegeName: nextPublic.collegeName,
              branch: nextPublic.branch,
              course: nextPublic.course,
              year: nextPublic.year,
              semester: nextPublic.semester,
              bio: nextPublic.bio || '',
              verifiedCollege: false,
              presenceStatus: 'online',
              lastSeen: serverTimestamp(),
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            },
            { merge: true }
          );
          await setDoc(
            doc(db, 'userPrivate', uid),
            {
              uid,
              phoneNumber: nextPrivate.phoneNumber || '',
              collegeEmail: nextPrivate.collegeEmail || '',
              collegeIdNumber: nextPrivate.collegeIdNumber || '',
              blockedIds: nextPrivate.blockedIds || [],
              archivedChatIds: nextPrivate.archivedChatIds || [],
              mutedChatIds: nextPrivate.mutedChatIds || [],
              starredMessageIds: nextPrivate.starredMessageIds || [],
              updatedAt: serverTimestamp(),
            },
            { merge: true }
          );
          setNeedsOnboarding(false);
        } catch (error) {
          handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
        }
      }

      updateLocal((prev) => ({
        ...prev,
        currentUser: nextPublic,
        privateUser: nextPrivate,
        users: prev.users.some((u) => u.uid === nextPublic.uid)
          ? prev.users.map((u) => (u.uid === nextPublic.uid ? nextPublic : u))
          : [nextPublic, ...prev.users],
      }));
      setNeedsOnboarding(false);
    },
    [firebaseUser, mode, state.currentUser, state.privateUser, updateLocal]
  );

  const sendMessage = useCallback(
    async (
      chatId: string,
      payload: {
        type?: MessageType;
        text: string;
        mediaUrl?: string;
        mediaName?: string;
        mediaSize?: string;
        durationSec?: number;
        replyToId?: string;
        replyPreview?: string;
        forwardedFrom?: string;
      }
    ) => {
      const nowIso = new Date().toISOString();
      const id = makeSafeId('msg');
      const message: Message = {
        id,
        chatId,
        senderId: state.currentUser.uid,
        senderName: state.currentUser.displayName,
        type: payload.type || 'text',
        text: payload.text.trim().slice(0, 4000),
        mediaUrl: payload.mediaUrl,
        mediaName: payload.mediaName,
        mediaSize: payload.mediaSize,
        durationSec: payload.durationSec,
        replyToId: payload.replyToId,
        replyPreview: payload.replyPreview?.slice(0, 160),
        forwardedFrom: payload.forwardedFrom,
        status: 'sent',
        reactions: {},
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      updateLocal((prev) => ({
        ...prev,
        messages: {
          ...prev.messages,
          [chatId]: [...(prev.messages[chatId] || []), message],
        },
        chats: prev.chats
          .map((c) =>
            c.id === chatId
              ? {
                  ...c,
                  lastMessageText: message.text || message.mediaName || `[${message.type}]`,
                  lastMessageSenderId: message.senderId,
                  lastMessageAt: nowIso,
                  updatedAt: nowIso,
                }
              : c
          )
          .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()),
      }));

      if (mode === 'live' && firebaseUser) {
        try {
          await setDoc(doc(db, 'chats', chatId, 'messages', id), {
            id,
            chatId,
            senderId: firebaseUser.uid,
            senderName: state.currentUser.displayName,
            type: message.type,
            text: message.text,
            ...(message.mediaUrl ? { mediaUrl: message.mediaUrl } : {}),
            ...(message.mediaName ? { mediaName: message.mediaName } : {}),
            ...(message.replyToId ? { replyToId: message.replyToId } : {}),
            ...(message.replyPreview ? { replyPreview: message.replyPreview } : {}),
            ...(message.forwardedFrom ? { forwardedFrom: message.forwardedFrom } : {}),
            reactions: {},
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          await updateDoc(doc(db, 'chats', chatId), {
            lastMessageText: (message.text || message.mediaName || message.type).slice(0, 200),
            lastMessageSenderId: firebaseUser.uid,
            lastMessageAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, `chats/${chatId}/messages/${id}`);
        }
      }
      return message;
    },
    [firebaseUser, mode, state.currentUser.displayName, state.currentUser.uid, updateLocal]
  );

  const editMessage = useCallback(
    async (chatId: string, msgId: string, newText: string) => {
      const clean = newText.trim().slice(0, 4000);
      if (!clean) return;
      const nowIso = new Date().toISOString();
      updateLocal((prev) => ({
        ...prev,
        messages: {
          ...prev.messages,
          [chatId]: (prev.messages[chatId] || []).map((m) =>
            m.id === msgId ? { ...m, text: clean, edited: true, updatedAt: nowIso } : m
          ),
        },
      }));
      if (mode === 'live' && firebaseUser) {
        try {
          await updateDoc(doc(db, 'chats', chatId, 'messages', msgId), {
            text: clean,
            edited: true,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, `chats/${chatId}/messages/${msgId}`);
        }
      }
    },
    [firebaseUser, mode, updateLocal]
  );

  const deleteMessage = useCallback(
    async (chatId: string, msgId: string, scope: 'me' | 'everyone') => {
      const nowIso = new Date().toISOString();
      updateLocal((prev) => ({
        ...prev,
        messages: {
          ...prev.messages,
          [chatId]: (prev.messages[chatId] || []).map((m) =>
            m.id === msgId
              ? scope === 'everyone'
                ? { ...m, text: 'This message was deleted', deletedForEveryone: true, updatedAt: nowIso }
                : { ...m, deletedFor: [...(m.deletedFor || []), prev.currentUser.uid] }
              : m
          ),
        },
      }));
      if (scope === 'everyone' && mode === 'live' && firebaseUser) {
        try {
          await updateDoc(doc(db, 'chats', chatId, 'messages', msgId), {
            text: 'This message was deleted',
            deletedForEveryone: true,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, `chats/${chatId}/messages/${msgId}`);
        }
      }
    },
    [firebaseUser, mode, updateLocal]
  );

  const toggleReaction = useCallback(
    (chatId: string, msgId: string, emoji: string) => {
      const uid = state.currentUser.uid;
      updateLocal((prev) => ({
        ...prev,
        messages: {
          ...prev.messages,
          [chatId]: (prev.messages[chatId] || []).map((m) => {
            if (m.id !== msgId) return m;
            const next = { ...(m.reactions || {}) };
            const list = next[emoji] || [];
            if (list.includes(uid)) {
              const filtered = list.filter((x) => x !== uid);
              if (filtered.length === 0) delete next[emoji];
              else next[emoji] = filtered;
            } else {
              next[emoji] = [...list, uid];
            }
            return { ...m, reactions: next };
          }),
        },
      }));
    },
    [state.currentUser.uid, updateLocal]
  );

  const togglePinMessage = useCallback(
    (chatId: string, msgId: string) => {
      updateLocal((prev) => {
        const target = prev.messages[chatId]?.find((m) => m.id === msgId);
        const nextPinned = !target?.pinned;
        return {
          ...prev,
          messages: {
            ...prev.messages,
            [chatId]: (prev.messages[chatId] || []).map((m) =>
              m.id === msgId ? { ...m, pinned: nextPinned } : m
            ),
          },
          chats: prev.chats.map((c) =>
            c.id === chatId ? { ...c, pinnedMessageId: nextPinned ? msgId : undefined } : c
          ),
        };
      });
    },
    [updateLocal]
  );

  const toggleStarMessage = useCallback(
    (msgId: string) => {
      updateLocal((prev) => {
        const set = new Set(prev.privateUser.starredMessageIds || []);
        if (set.has(msgId)) set.delete(msgId);
        else set.add(msgId);
        return {
          ...prev,
          privateUser: {
            ...prev.privateUser,
            starredMessageIds: Array.from(set),
          },
        };
      });
    },
    [updateLocal]
  );

  const markChatRead = useCallback(
    (chatId: string) => {
      updateLocal((prev) => ({
        ...prev,
        chats: prev.chats.map((c) => (c.id === chatId ? { ...c, unreadCount: 0 } : c)),
      }));
    },
    [updateLocal]
  );

  const toggleChatFlag = useCallback(
    (field: 'mutedChatIds' | 'archivedChatIds', chatId: string) => {
      updateLocal((prev) => {
        const list = prev.privateUser[field] || [];
        const exists = list.includes(chatId);
        return {
          ...prev,
          privateUser: {
            ...prev.privateUser,
            [field]: exists ? list.filter((id) => id !== chatId) : [...list, chatId],
          },
        };
      });
    },
    [updateLocal]
  );

  const toggleBlockUser = useCallback(
    (targetUid: string) => {
      updateLocal((prev) => {
        const list = prev.privateUser.blockedIds || [];
        const exists = list.includes(targetUid);
        return {
          ...prev,
          privateUser: {
            ...prev.privateUser,
            blockedIds: exists ? list.filter((id) => id !== targetUid) : [...list, targetUid],
          },
        };
      });
    },
    [updateLocal]
  );

  const createGroup = useCallback(
    async (input: {
      name: string;
      description: string;
      department: string;
      semester: string;
      memberIds: string[];
      adminOnly: boolean;
    }): Promise<ChatRoom> => {
      const nowIso = new Date().toISOString();
      const id = makeSafeId('grp');
      const members = Array.from(new Set([state.currentUser.uid, ...input.memberIds]));
      const room: ChatRoom = {
        id,
        type: 'group',
        name: input.name.trim().slice(0, 80),
        description: input.description.trim().slice(0, 300),
        createdBy: state.currentUser.uid,
        memberIds: members,
        department: input.department,
        semester: input.semester,
        adminOnly: input.adminOnly,
        inviteCode: generateInviteCode(8),
        lastMessageText: `Group created by ${state.currentUser.displayName}`,
        lastMessageSenderId: state.currentUser.uid,
        lastMessageAt: nowIso,
        unreadCount: 0,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      const welcome: Message = {
        id: makeSafeId('msg'),
        chatId: id,
        senderId: state.currentUser.uid,
        senderName: state.currentUser.displayName,
        type: 'announcement',
        text: `Welcome to ${room.name}! ${room.description || 'Share notes, deadlines, and updates here.'}`,
        status: 'sent',
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      updateLocal((prev) => ({
        ...prev,
        chats: [room, ...prev.chats],
        messages: { ...prev.messages, [id]: [welcome] },
      }));

      if (mode === 'live' && firebaseUser) {
        try {
          await setDoc(doc(db, 'chats', id), {
            id,
            type: 'group',
            name: room.name,
            description: room.description || '',
            createdBy: firebaseUser.uid,
            memberIds: members,
            adminOnly: input.adminOnly,
            isOfficial: false,
            inviteCode: room.inviteCode,
            department: room.department,
            semester: room.semester,
            lastMessageText: room.lastMessageText,
            lastMessageSenderId: firebaseUser.uid,
            lastMessageAt: serverTimestamp(),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          await setDoc(doc(db, 'chats', id, 'members', firebaseUser.uid), {
            uid: firebaseUser.uid,
            role: 'owner',
            displayName: state.currentUser.displayName,
            joinedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, `chats/${id}`);
        }
      }
      return room;
    },
    [firebaseUser, mode, state.currentUser.displayName, state.currentUser.uid, updateLocal]
  );

  const startDirectChat = useCallback(
    async (peer: PublicUser): Promise<ChatRoom> => {
      const existing = state.chats.find(
        (c) =>
          c.type === 'direct' &&
          c.memberIds.includes(peer.uid) &&
          c.memberIds.includes(state.currentUser.uid)
      );
      if (existing) return existing;

      const nowIso = new Date().toISOString();
      const id = makeSafeId('dm');
      const room: ChatRoom = {
        id,
        type: 'direct',
        name: peer.displayName,
        avatarUrl: peer.avatarUrl,
        createdBy: state.currentUser.uid,
        memberIds: [state.currentUser.uid, peer.uid],
        department: peer.branch,
        semester: peer.semester,
        lastMessageText: 'Started a conversation',
        lastMessageAt: nowIso,
        unreadCount: 0,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      updateLocal((prev) => ({
        ...prev,
        chats: [room, ...prev.chats],
        messages: { ...prev.messages, [id]: [] },
      }));
      return room;
    },
    [state.chats, state.currentUser.uid, updateLocal]
  );

  const updateGroupSettings = useCallback(
    (chatId: string, patch: Partial<Pick<ChatRoom, 'name' | 'description' | 'adminOnly' | 'inviteCode' | 'memberIds' | 'joinRequests'>>) => {
      updateLocal((prev) => ({
        ...prev,
        chats: prev.chats.map((c) =>
          c.id === chatId ? { ...c, ...patch, updatedAt: new Date().toISOString() } : c
        ),
      }));
    },
    [updateLocal]
  );

  const addCallRecord = useCallback(
    (record: Omit<CallRecord, 'id' | 'createdAt' | 'updatedAt'>) => {
      const nowIso = new Date().toISOString();
      const full: CallRecord = {
        ...record,
        id: makeSafeId('call'),
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      updateLocal((prev) => ({
        ...prev,
        calls: [full, ...prev.calls],
      }));
    },
    [updateLocal]
  );

  const postStatus = useCallback(
    (input: {
      type: 'text' | 'image' | 'video';
      text?: string;
      mediaUrl?: string;
      bgTheme: string;
      privacy: 'everyone' | 'department' | 'contacts';
    }) => {
      const nowIso = new Date().toISOString();
      const expiresAt = new Date(Date.now() + 24 * 3600_000).toISOString();
      const item: StatusItem = {
        id: makeSafeId('st'),
        ownerId: state.currentUser.uid,
        ownerName: state.currentUser.displayName,
        ownerAvatar: state.currentUser.avatarUrl,
        ownerBranch: `${state.currentUser.branch} · ${state.currentUser.semester}`,
        type: input.type,
        text: input.text?.trim().slice(0, 600),
        mediaUrl: input.mediaUrl,
        bgTheme: input.bgTheme,
        privacy: input.privacy,
        viewers: [],
        expiresAt,
        createdAt: nowIso,
      };
      updateLocal((prev) => ({
        ...prev,
        statuses: [item, ...prev.statuses],
      }));
    },
    [state.currentUser, updateLocal]
  );

  const markStatusViewed = useCallback(
    (statusId: string, reaction?: string) => {
      const nowIso = new Date().toISOString();
      updateLocal((prev) => ({
        ...prev,
        statuses: prev.statuses.map((s) => {
          if (s.id !== statusId) return s;
          if (s.ownerId === prev.currentUser.uid) return s;
          const existing = s.viewers.find((v) => v.uid === prev.currentUser.uid);
          if (existing) {
            return {
              ...s,
              viewers: s.viewers.map((v) =>
                v.uid === prev.currentUser.uid ? { ...v, reaction: reaction || v.reaction } : v
              ),
            };
          }
          return {
            ...s,
            viewers: [
              ...s.viewers,
              {
                uid: prev.currentUser.uid,
                displayName: prev.currentUser.displayName,
                reaction,
                viewedAt: nowIso,
              },
            ],
          };
        }),
      }));
    },
    [updateLocal]
  );

  const createCommunityPost = useCallback(
    async (input: {
      category: CommunityCategory;
      title: string;
      body: string;
      eventDate?: string;
      eventLocation?: string;
      attachmentName?: string;
      mediaUrl?: string;
    }) => {
      const nowIso = new Date().toISOString();
      const id = makeSafeId('post');
      const post: CommunityPost = {
        id,
        authorId: state.currentUser.uid,
        authorName: state.currentUser.displayName,
        authorAvatar: state.currentUser.avatarUrl,
        department: state.currentUser.branch,
        semester: state.currentUser.semester,
        category: input.category,
        title: input.title.trim().slice(0, 140),
        body: input.body.trim().slice(0, 3000),
        eventDate: input.eventDate,
        eventLocation: input.eventLocation,
        attachmentName: input.attachmentName,
        mediaUrl: input.mediaUrl,
        likesCount: 0,
        likedBy: [],
        commentsCount: 0,
        comments: [],
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      updateLocal((prev) => ({ ...prev, posts: [post, ...prev.posts] }));
      if (mode === 'live' && firebaseUser && input.category !== 'announcements') {
        try {
          await setDoc(doc(db, 'communityPosts', id), {
            id,
            authorId: firebaseUser.uid,
            authorName: state.currentUser.displayName,
            department: state.currentUser.branch,
            category: input.category,
            title: post.title,
            body: post.body,
            ...(post.mediaUrl ? { mediaUrl: post.mediaUrl } : {}),
            likesCount: 0,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, `communityPosts/${id}`);
        }
      }
      return post;
    },
    [firebaseUser, mode, state.currentUser, updateLocal]
  );

  const toggleLikePost = useCallback(
    (postId: string) => {
      const uid = state.currentUser.uid;
      updateLocal((prev) => ({
        ...prev,
        posts: prev.posts.map((p) => {
          if (p.id !== postId) return p;
          const liked = (p.likedBy || []).includes(uid);
          return {
            ...p,
            likesCount: Math.max(0, p.likesCount + (liked ? -1 : 1)),
            likedBy: liked ? (p.likedBy || []).filter((x) => x !== uid) : [...(p.likedBy || []), uid],
          };
        }),
      }));
    },
    [state.currentUser.uid, updateLocal]
  );

  const addCommentToPost = useCallback(
    (postId: string, text: string) => {
      const clean = text.trim();
      if (!clean) return;
      const nowIso = new Date().toISOString();
      updateLocal((prev) => ({
        ...prev,
        posts: prev.posts.map((p) =>
          p.id === postId
            ? {
                ...p,
                commentsCount: (p.commentsCount || 0) + 1,
                comments: [
                  ...(p.comments || []),
                  {
                    id: makeSafeId('cmt'),
                    authorName: prev.currentUser.displayName,
                    text: clean.slice(0, 600),
                    createdAt: nowIso,
                  },
                ],
              }
            : p
        ),
      }));
    },
    [updateLocal]
  );

  const submitReport = useCallback(
    async (input: {
      targetType: 'user' | 'message' | 'group' | 'post';
      targetId: string;
      targetLabel: string;
      reason: string;
    }) => {
      const id = makeSafeId('rep');
      const report: ModerationReport = {
        id,
        reporterId: state.currentUser.uid,
        reporterName: state.currentUser.displayName,
        ...input,
        status: 'open',
        createdAt: new Date().toISOString(),
      };
      updateLocal((prev) => ({ ...prev, reports: [report, ...prev.reports] }));
      if (mode === 'live' && firebaseUser) {
        try {
          await setDoc(doc(db, 'reports', id), {
            id,
            reporterId: firebaseUser.uid,
            targetType: input.targetType,
            targetId: input.targetId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120) || 'item',
            reason: input.reason.slice(0, 500),
            status: 'open',
            createdAt: serverTimestamp(),
          });
        } catch (error) {
          console.warn('Report sync note:', error);
        }
      }
    },
    [firebaseUser, mode, state.currentUser, updateLocal]
  );

  const updateReportStatus = useCallback(
    (reportId: string, status: ModerationReport['status']) => {
      updateLocal((prev) => ({
        ...prev,
        reports: prev.reports.map((r) => (r.id === reportId ? { ...r, status } : r)),
      }));
    },
    [updateLocal]
  );

  const updatePrivacySettings = useCallback(
    (patch: Partial<PrivateUser['privacy']>) => {
      updateLocal((prev) => ({
        ...prev,
        privateUser: {
          ...prev.privateUser,
          privacy: { ...prev.privateUser.privacy, ...patch },
        },
      }));
    },
    [updateLocal]
  );

  const updateNotificationSettings = useCallback(
    (patch: Partial<PrivateUser['notifications']>) => {
      updateLocal((prev) => ({
        ...prev,
        privateUser: {
          ...prev.privateUser,
          notifications: { ...prev.privateUser.notifications, ...patch },
        },
      }));
    },
    [updateLocal]
  );

  const markAllNotificationsRead = useCallback(() => {
    updateLocal((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  }, [updateLocal]);

  const addStudyTasks = useCallback(
    (newTasks: StudyTask[]) => {
      updateLocal((prev) => ({ ...prev, tasks: [...newTasks, ...prev.tasks] }));
    },
    [updateLocal]
  );

  const toggleStudyTask = useCallback(
    (taskId: string) => {
      updateLocal((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) => (t.id === taskId ? { ...t, completed: !t.completed } : t)),
      }));
    },
    [updateLocal]
  );

  const clearLocalData = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setState(defaultSnapshot());
  }, []);

  const deleteAccount = useCallback(async () => {
    if (mode === 'live' && firebaseUser) {
      try {
        await deleteDoc(doc(db, 'userPrivate', firebaseUser.uid));
        await deleteDoc(doc(db, 'users', firebaseUser.uid));
        await updateDoc(doc(db, 'users', firebaseUser.uid), {
          blockedIds: arrayUnion('deleted'),
        }).catch(() => {});
      } catch {
        // best effort cleanup before sign out
      }
      await signOut(auth).catch(() => {});
    }
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem('campusconnect_mode');
    setMode(null);
  }, [firebaseUser, mode]);

  return {
    authReady,
    firebaseUser,
    mode,
    needsOnboarding,
    setNeedsOnboarding,
    ...state,
    enterPreview,
    logout,
    saveProfile,
    sendMessage,
    editMessage,
    deleteMessage,
    toggleReaction,
    togglePinMessage,
    toggleStarMessage,
    markChatRead,
    toggleChatFlag,
    toggleBlockUser,
    createGroup,
    startDirectChat,
    updateGroupSettings,
    addCallRecord,
    postStatus,
    markStatusViewed,
    createCommunityPost,
    toggleLikePost,
    addCommentToPost,
    submitReport,
    updateReportStatus,
    updatePrivacySettings,
    updateNotificationSettings,
    markAllNotificationsRead,
    addStudyTasks,
    toggleStudyTask,
    clearLocalData,
    deleteAccount,
  };
}
