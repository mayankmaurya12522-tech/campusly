import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Phone,
  Video,
  Info,
  Search,
  Send,
  Paperclip,
  Smile,
  Mic,
  Square,
  Pin,
  Star,
  Reply,
  Forward,
  Edit3,
  Trash2,
  Check,
  CheckCheck,
  FileText,
  Sparkles,
  Languages,
  X,
  Lock,
  Play,
  Megaphone,
  MessageSquare,
} from 'lucide-react';
import type {
  ChatRoom,
  FontSizeOption,
  Message,
  MessageType,
  PublicUser,
  WallpaperId,
  ChatThemeId,
} from '../types/campus';
import { Avatar } from './Avatar';
import { EMOJI_QUICK, STICKER_PACK, CAMPUS_HERO_IMG } from '../services/seedData';
import { formatDuration, formatTimeShort, validateUploadFile, formatBytes, isSafeMediaUrl } from '../utils/validation';
import { getSmartReplies, translateMessage } from '../services/aiService';

interface ChatPanelProps {
  chat: ChatRoom | null;
  messages: Message[];
  currentUser: PublicUser;
  users: PublicUser[];
  starredIds: string[];
  blockedIds: string[];
  wallpaper: WallpaperId;
  fontSize: FontSizeOption;
  chatTheme: ChatThemeId;
  onBackMobile?: () => void;
  onSendMessage: (payload: {
    type?: MessageType;
    text: string;
    mediaUrl?: string;
    mediaName?: string;
    mediaSize?: string;
    durationSec?: number;
    replyToId?: string;
    replyPreview?: string;
  }) => Promise<unknown>;
  onEditMessage: (msgId: string, text: string) => void;
  onDeleteMessage: (msgId: string, scope: 'me' | 'everyone') => void;
  onToggleReaction: (msgId: string, emoji: string) => void;
  onTogglePin: (msgId: string) => void;
  onToggleStar: (msgId: string) => void;
  onForwardMessage: (msg: Message) => void;
  onStartCall: (type: 'audio' | 'video') => void;
  onToggleInfo: () => void;
  onOpenAi: () => void;
  onNotify: (text: string, tone?: 'info' | 'success' | 'error') => void;
}

const BUBBLE_COLORS: Record<ChatThemeId, string> = {
  cobalt: 'bg-[#3B4CCA] text-white',
  slate: 'bg-slate-800 dark:bg-slate-200 text-white dark:text-slate-900',
  forest: 'bg-[#1D5B4C] text-white',
  terracotta: 'bg-[#9A4B34] text-white',
};

const FONT_SIZE_CLASS: Record<FontSizeOption, string> = {
  sm: 'text-[13px]',
  md: 'text-[14px]',
  lg: 'text-[16px]',
};

function renderMessageText(text: string, isMine: boolean) {
  const parts = text.split(/(@[a-zA-Z0-9_.]{2,32})/g);
  return parts.map((part, idx) =>
    part.startsWith('@') ? (
      <span
        key={idx}
        className={`font-semibold ${
          isMine ? 'underline decoration-white/60' : 'text-[#3B4CCA] dark:text-[#6E7FF3]'
        }`}
      >
        {part}
      </span>
    ) : (
      <React.Fragment key={idx}>{part}</React.Fragment>
    )
  );
}

export const ChatPanel: React.FC<ChatPanelProps> = ({
  chat,
  messages,
  currentUser,
  users,
  starredIds,
  blockedIds,
  wallpaper,
  fontSize,
  chatTheme,
  onBackMobile,
  onSendMessage,
  onEditMessage,
  onDeleteMessage,
  onToggleReaction,
  onTogglePin,
  onToggleStar,
  onForwardMessage,
  onStartCall,
  onToggleInfo,
  onOpenAi,
  onNotify,
}) => {
  const [draft, setDraft] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerTab, setPickerTab] = useState<'emoji' | 'stickers'>('emoji');
  const [replyTo, setReplyTo] = useState<Message | null>(null);
  const [editing, setEditing] = useState<Message | null>(null);
  const [activeMsgId, setActiveMsgId] = useState<string | null>(null);
  const [translations, setTranslations] = useState<Record<string, string>>({});
  const [smartReplies, setSmartReplies] = useState<string[]>([]);
  const [loadingReplies, setLoadingReplies] = useState(false);
  const [recording, setRecording] = useState(false);
  const [recordSec, setRecordSec] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordChunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const visibleMessages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return messages.filter((m) => {
      if ((m.deletedFor || []).includes(currentUser.uid)) return false;
      if (!q) return true;
      return (
        m.text.toLowerCase().includes(q) ||
        m.senderName.toLowerCase().includes(q) ||
        (m.mediaName || '').toLowerCase().includes(q)
      );
    });
  }, [messages, searchQuery, currentUser.uid]);

  const pinnedMessage = useMemo(
    () => messages.find((m) => m.pinned && !(m.deletedFor || []).includes(currentUser.uid)),
    [messages, currentUser.uid]
  );

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chat?.id, messages.length]);

  useEffect(() => {
    return () => {
      if (recordTimerRef.current) window.clearInterval(recordTimerRef.current);
      if (mediaRecorderRef.current?.state === 'recording') {
        mediaRecorderRef.current.stop();
      }
    };
  }, []);

  const isPeerBlocked = useMemo(() => {
    if (!chat || chat.type !== 'direct') return false;
    const peerId = chat.memberIds.find((id) => id !== currentUser.uid);
    return Boolean(peerId && blockedIds.includes(peerId));
  }, [chat, currentUser.uid, blockedIds]);

  const canSend = chat
    ? !isPeerBlocked && (!chat.adminOnly || chat.createdBy === currentUser.uid)
    : false;

  const wallpaperStyle = useMemo(() => {
    switch (wallpaper) {
      case 'grid':
        return 'bg-[radial-gradient(#cbd5e1_0.8px,transparent_0.8px)] dark:bg-[radial-gradient(#334155_0.8px,transparent_0.8px)] [background-size:18px_18px] bg-[#F8FAFC] dark:bg-[#0F131A]';
      case 'paper':
        return 'bg-[#F5F3EE] dark:bg-[#141311]';
      case 'indigo':
        return 'bg-gradient-to-b from-[#EEF0FF]/70 via-[#F7F8FA] to-[#E8ECFA]/60 dark:from-[#13182B] dark:via-[#0E1117] dark:to-[#121728]';
      case 'campus':
        return 'bg-[#F3F4F6] dark:bg-[#0E1117]';
      default:
        return 'bg-[#F7F8FA] dark:bg-[#0E1117]';
    }
  }, [wallpaper]);

  if (!chat) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 bg-[#F7F8FA] dark:bg-[#0E1117] text-center">
        <div className="w-12 h-12 rounded-2xl bg-[#EEF0FF] dark:bg-[#1E2438] text-[#3B4CCA] dark:text-[#6E7FF3] flex items-center justify-center mb-4">
          <MessageSquare className="w-6 h-6" />
        </div>
        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-1">
          Select a conversation
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm">
          Choose a direct chat, college group, or announcement channel to read messages, share notes,
          or start an audio or video call.
        </p>
      </div>
    );
  }

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const text = draft.trim();
    if (!text || !canSend) return;

    if (editing) {
      onEditMessage(editing.id, text);
      setEditing(null);
      setDraft('');
      return;
    }

    setDraft('');
    setSmartReplies([]);
    await onSendMessage({
      type: 'text',
      text,
      replyToId: replyTo?.id,
      replyPreview: replyTo ? `${replyTo.senderName}: ${replyTo.text}` : undefined,
    });
    setReplyTo(null);
  };

  const handleFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const check = validateUploadFile(file);
    if (!check.valid) {
      onNotify(check.error || 'File rejected.', 'error');
      return;
    }
    const isImage = file.type.startsWith('image/');
    const isVideo = file.type.startsWith('video/');
    const objectUrl = URL.createObjectURL(file);
    await onSendMessage({
      type: isImage ? 'image' : isVideo ? 'video' : 'file',
      text: isImage || isVideo ? file.name : `Shared document: ${file.name}`,
      mediaUrl: objectUrl,
      mediaName: file.name,
      mediaSize: formatBytes(file.size),
    });
    onNotify(`Shared ${file.name}`, 'success');
  };

  const toggleRecording = async () => {
    if (recording) {
      mediaRecorderRef.current?.stop();
      setRecording(false);
      if (recordTimerRef.current) window.clearInterval(recordTimerRef.current);
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      onNotify('Microphone recording is not supported in this browser.', 'error');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      recordChunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) recordChunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(recordChunksRef.current, { type: 'audio/webm' });
        const url = URL.createObjectURL(blob);
        stream.getTracks().forEach((t) => t.stop());
        void onSendMessage({
          type: 'voice',
          text: 'Voice note',
          mediaUrl: url,
          durationSec: Math.max(1, recordSec),
        });
        setRecordSec(0);
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecording(true);
      setRecordSec(0);
      recordTimerRef.current = window.setInterval(() => setRecordSec((s) => s + 1), 1000);
    } catch {
      onNotify('Microphone permission denied. Enable mic access to record voice notes.', 'error');
    }
  };

  const handleSmartReplies = async () => {
    const last = [...messages].reverse().find((m) => m.senderId !== currentUser.uid && m.type === 'text');
    if (!last) {
      onNotify('No incoming message yet to suggest replies for.', 'info');
      return;
    }
    setLoadingReplies(true);
    try {
      const replies = await getSmartReplies(last.text, chat.name);
      setSmartReplies(replies);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Smart replies unavailable.', 'error');
    } finally {
      setLoadingReplies(false);
    }
  };

  const handleTranslate = async (msg: Message) => {
    try {
      const translated = await translateMessage(msg.text, 'Hindi');
      setTranslations((prev) => ({ ...prev, [msg.id]: translated }));
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Translation unavailable.', 'error');
    }
  };

  const peerMeta =
    chat.type === 'direct'
      ? `${chat.department || 'Campus'} · ${chat.semester || 'Active'} · Online`
      : `${chat.memberIds.length} members${chat.department ? ` · ${chat.department}` : ''}${
          chat.adminOnly ? ' · Admins only' : ''
        }`;

  return (
    <div className="flex-1 flex flex-col min-w-0 h-full relative">
      {/* Chat Header */}
      <header className="h-16 px-4 bg-white dark:bg-[#161B22] border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0 z-10">
        <div className="flex items-center gap-3 min-w-0">
          {onBackMobile && (
            <button
              type="button"
              onClick={onBackMobile}
              aria-label="Back to conversations"
              className="md:hidden p-2 -ml-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          )}
          <Avatar
            name={chat.name}
            src={chat.avatarUrl}
            size="sm"
            presence={chat.type === 'direct' ? 'online' : undefined}
          />
          <button
            type="button"
            onClick={onToggleInfo}
            className="text-left min-w-0 hover:opacity-85 transition-opacity"
          >
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
              {chat.name}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{peerMeta}</p>
          </button>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setSearchOpen((v) => !v)}
            aria-label="Search messages in chat"
            className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Search className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onStartCall('audio')}
            aria-label="Start audio call"
            className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Phone className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onStartCall('video')}
            aria-label="Start video call"
            className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Video className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onOpenAi}
            aria-label="Open study assistant"
            className="p-2 rounded-lg text-[#3B4CCA] dark:text-[#6E7FF3] hover:bg-[#EEF0FF] dark:hover:bg-[#1E2438]"
          >
            <Sparkles className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onToggleInfo}
            aria-label="Conversation info"
            className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Info className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Search bar */}
      {searchOpen && (
        <div className="px-4 py-2 bg-white dark:bg-[#161B22] border-b border-slate-200 dark:border-slate-800 flex items-center gap-2">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter messages in this conversation..."
            className="flex-1 bg-transparent text-sm text-slate-900 dark:text-slate-100 focus:outline-none"
            autoFocus
          />
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setSearchOpen(false);
            }}
            aria-label="Close message search"
            className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Pinned message banner */}
      {pinnedMessage && (
        <div className="px-4 py-2 bg-amber-50/90 dark:bg-amber-950/30 border-b border-amber-200/70 dark:border-amber-900/40 flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 min-w-0 text-amber-900 dark:text-amber-200">
            <Pin className="w-3.5 h-3.5 shrink-0" />
            <span className="font-medium shrink-0">Pinned:</span>
            <span className="truncate">{pinnedMessage.text}</span>
          </div>
          <button
            type="button"
            onClick={() => onTogglePin(pinnedMessage.id)}
            aria-label="Unpin message"
            className="text-amber-700 dark:text-amber-300 hover:underline shrink-0"
          >
            Unpin
          </button>
        </div>
      )}

      {/* Messages area */}
      <div className={`relative flex-1 overflow-y-auto cc-scroll px-4 py-5 space-y-3 ${wallpaperStyle}`}>
        {wallpaper === 'campus' && (
          <img
            src={CAMPUS_HERO_IMG}
            alt=""
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 w-full h-full object-cover opacity-[0.06] dark:opacity-[0.08]"
          />
        )}

        <div className="relative z-[1] max-w-3xl mx-auto space-y-3">
          {visibleMessages.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
              {searchQuery ? 'No messages match your search.' : 'No messages yet. Say hello to start the conversation.'}
            </div>
          ) : (
            visibleMessages.map((msg) => {
              const isMine = msg.senderId === currentUser.uid;
              const isStarred = starredIds.includes(msg.id);
              const showActions = activeMsgId === msg.id;
              return (
                <div
                  key={msg.id}
                  onMouseEnter={() => setActiveMsgId(msg.id)}
                  onMouseLeave={() => setActiveMsgId(null)}
                  className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                >
                  <div className={`group relative max-w-[85%] sm:max-w-[72%]`}>
                    {/* Hover / tap action toolbar */}
                    {showActions && !msg.deletedForEveryone && (
                      <div
                        className={`flex items-center gap-0.5 mb-1 p-1 rounded-xl bg-white dark:bg-[#1F2631] border border-slate-200 dark:border-slate-700 shadow-sm ${
                          isMine ? 'justify-end' : 'justify-start'
                        }`}
                      >
                        {['👍', '❤️', '🔥'].map((emo) => (
                          <button
                            key={emo}
                            type="button"
                            onClick={() => onToggleReaction(msg.id, emo)}
                            aria-label={`React with ${emo}`}
                            className="px-1.5 py-0.5 text-xs hover:bg-slate-100 dark:hover:bg-slate-700 rounded"
                          >
                            {emo}
                          </button>
                        ))}
                        <button
                          type="button"
                          onClick={() => {
                            setReplyTo(msg);
                            setEditing(null);
                          }}
                          aria-label="Reply to message"
                          className="p-1 text-slate-500 hover:text-slate-900 dark:hover:text-white rounded"
                        >
                          <Reply className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onForwardMessage(msg)}
                          aria-label="Forward message"
                          className="p-1 text-slate-500 hover:text-slate-900 dark:hover:text-white rounded"
                        >
                          <Forward className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onTogglePin(msg.id)}
                          aria-label={msg.pinned ? 'Unpin message' : 'Pin message'}
                          className="p-1 text-slate-500 hover:text-slate-900 dark:hover:text-white rounded"
                        >
                          <Pin className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleStar(msg.id)}
                          aria-label={isStarred ? 'Unstar message' : 'Star message'}
                          className="p-1 text-slate-500 hover:text-amber-500 rounded"
                        >
                          <Star className={`w-3.5 h-3.5 ${isStarred ? 'fill-amber-400 text-amber-400' : ''}`} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleTranslate(msg)}
                          aria-label="Translate message"
                          className="p-1 text-slate-500 hover:text-[#3B4CCA] rounded"
                        >
                          <Languages className="w-3.5 h-3.5" />
                        </button>
                        {isMine && msg.type === 'text' && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditing(msg);
                              setDraft(msg.text);
                              setReplyTo(null);
                            }}
                            aria-label="Edit message"
                            className="p-1 text-slate-500 hover:text-slate-900 dark:hover:text-white rounded"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onDeleteMessage(msg.id, isMine ? 'everyone' : 'me')}
                          aria-label="Delete message"
                          className="p-1 text-slate-500 hover:text-rose-600 rounded"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}

                    {/* Message Bubble */}
                    <div
                      onClick={() =>
                        !msg.deletedForEveryone &&
                        setActiveMsgId((curr) => (curr === msg.id ? null : msg.id))
                      }
                      className={`rounded-2xl px-3.5 py-2.5 shadow-xs cursor-pointer ${
                        msg.deletedForEveryone
                          ? 'bg-slate-100 dark:bg-[#1A202A] text-slate-500 dark:text-slate-400 italic'
                          : msg.type === 'announcement'
                          ? 'bg-amber-50 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-900/50 text-slate-900 dark:text-amber-50'
                          : msg.type === 'sticker'
                          ? 'bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-700 text-center'
                          : isMine
                          ? BUBBLE_COLORS[chatTheme]
                          : 'bg-white dark:bg-[#161B22] border border-slate-200/80 dark:border-slate-800 text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {/* Sender name in group/channel */}
                      {!isMine && chat.type !== 'direct' && (
                        <p className="text-[11px] font-semibold text-[#3B4CCA] dark:text-[#6E7FF3] mb-1">
                          {msg.senderName}
                        </p>
                      )}

                      {msg.type === 'announcement' && (
                        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300 mb-1">
                          <Megaphone className="w-3 h-3" />
                          Announcement
                        </div>
                      )}

                      {msg.forwardedFrom && (
                        <p className={`text-[11px] italic mb-1 ${isMine ? 'text-white/75' : 'text-slate-400'}`}>
                          Forwarded from {msg.forwardedFrom}
                        </p>
                      )}

                      {msg.replyPreview && (
                        <div
                          className={`mb-2 px-2.5 py-1.5 rounded-lg text-xs truncate ${
                            isMine ? 'bg-black/15 text-white/90' : 'bg-slate-100 dark:bg-[#1F2631] text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {msg.replyPreview}
                        </div>
                      )}

                      {msg.type === 'image' && msg.mediaUrl && isSafeMediaUrl(msg.mediaUrl) && (
                        <img
                          src={msg.mediaUrl}
                          alt={msg.mediaName || 'Shared image'}
                          referrerPolicy="no-referrer"
                          className="rounded-xl mb-2 max-h-64 w-full object-cover"
                        />
                      )}

                      {msg.type === 'video' && msg.mediaUrl && isSafeMediaUrl(msg.mediaUrl) && (
                        <video
                          src={msg.mediaUrl}
                          controls
                          className="rounded-xl mb-2 max-h-64 w-full bg-black"
                        />
                      )}

                      {msg.type === 'file' && (
                        <div
                          className={`flex items-center gap-2.5 p-2.5 rounded-xl mb-1.5 ${
                            isMine ? 'bg-white/15' : 'bg-slate-100 dark:bg-[#1F2631]'
                          }`}
                        >
                          <FileText className="w-5 h-5 shrink-0" />
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-medium truncate">{msg.mediaName || 'Document'}</p>
                            <p className={`text-[11px] font-mono ${isMine ? 'text-white/75' : 'text-slate-500'}`}>
                              {msg.mediaSize || 'PDF Document'}
                            </p>
                          </div>
                        </div>
                      )}

                      {msg.type === 'voice' && (
                        <div className="flex items-center gap-2.5 min-w-[180px]">
                          <div
                            className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                              isMine ? 'bg-white/20' : 'bg-[#EEF0FF] dark:bg-[#1E2438] text-[#3B4CCA] dark:text-[#6E7FF3]'
                            }`}
                          >
                            <Play className="w-3.5 h-3.5 fill-current" />
                          </div>
                          {msg.mediaUrl ? (
                            <audio controls src={msg.mediaUrl} className="h-8 max-w-[170px]" />
                          ) : (
                            <span className="text-xs font-mono tabular-nums">
                              Voice note · {formatDuration(msg.durationSec || 12)}
                            </span>
                          )}
                        </div>
                      )}

                      {msg.type === 'sticker' ? (
                        <div className="px-3 py-1">
                          <div className="text-4xl mb-1">{msg.text.split(' ')[0]}</div>
                          <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                            {msg.text.slice(2)}
                          </p>
                        </div>
                      ) : (
                        msg.type !== 'voice' && (
                          <p className={`${FONT_SIZE_CLASS[fontSize]} leading-relaxed whitespace-pre-wrap break-words`}>
                            {renderMessageText(msg.text, isMine && msg.type !== 'announcement' && !msg.deletedForEveryone)}
                          </p>
                        )
                      )}

                      {translations[msg.id] && (
                        <div
                          className={`mt-2 pt-2 border-t text-xs ${
                            isMine
                              ? 'border-white/20 text-white/90'
                              : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          <span className="font-medium mr-1">Translated:</span>
                          {translations[msg.id]}
                        </div>
                      )}

                      {/* Meta footer */}
                      <div
                        className={`mt-1.5 flex items-center justify-end gap-1.5 text-[10px] font-mono tabular-nums ${
                          isMine && msg.type !== 'announcement' && msg.type !== 'sticker' && !msg.deletedForEveryone
                            ? 'text-white/75'
                            : 'text-slate-400'
                        }`}
                      >
                        {isStarred && <Star className="w-2.5 h-2.5 fill-current" />}
                        {msg.edited && <span className="font-sans">edited</span>}
                        <span>{formatTimeShort(msg.createdAt)}</span>
                        {isMine && !msg.deletedForEveryone && (
                          msg.status === 'read' ? (
                            <CheckCheck className="w-3.5 h-3.5" aria-label="Read" />
                          ) : (
                            <Check className="w-3.5 h-3.5" aria-label="Sent" />
                          )
                        )}
                      </div>
                    </div>

                    {/* Reactions */}
                    {msg.reactions && Object.keys(msg.reactions).length > 0 && (
                      <div className={`flex flex-wrap gap-1 mt-1 ${isMine ? 'justify-end' : 'justify-start'}`}>
                        {Object.entries(msg.reactions).map(([emoji, uids]) => {
                          const reacted = uids.includes(currentUser.uid);
                          return (
                            <button
                              key={emoji}
                              type="button"
                              onClick={() => onToggleReaction(msg.id, emoji)}
                              className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-xs border transition-colors ${
                                reacted
                                  ? 'bg-[#EEF0FF] border-[#3B4CCA]/40 text-[#3B4CCA] dark:bg-[#1E2438] dark:text-[#C7D2FE]'
                                  : 'bg-white dark:bg-[#161B22] border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                              }`}
                            >
                              <span>{emoji}</span>
                              <span className="font-mono text-[10px] tabular-nums">{uids.length}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
          <div ref={bottomRef} />
        </div>
      </div>

      {/* Smart replies strip */}
      {smartReplies.length > 0 && (
        <div className="px-4 py-2 bg-white dark:bg-[#161B22] border-t border-slate-100 dark:border-slate-800 flex items-center gap-2 overflow-x-auto">
          <span className="text-[11px] font-medium text-slate-400 shrink-0">Suggestions:</span>
          {smartReplies.map((reply) => (
            <button
              key={reply}
              type="button"
              onClick={() => {
                setDraft(reply);
                setSmartReplies([]);
              }}
              className="px-3 py-1 rounded-full text-xs bg-[#EEF0FF] dark:bg-[#1E2438] text-[#3B4CCA] dark:text-[#C7D2FE] hover:bg-[#DFE3FF] whitespace-nowrap shrink-0"
            >
              {reply}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setSmartReplies([])}
            aria-label="Clear suggestions"
            className="p-1 text-slate-400 hover:text-slate-700 shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Reply / Edit banner */}
      {(replyTo || editing) && (
        <div className="px-4 py-2 bg-slate-50 dark:bg-[#1A202A] border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-xs">
          <div className="min-w-0">
            <span className="font-semibold text-[#3B4CCA] dark:text-[#6E7FF3] mr-2">
              {editing ? 'Editing message:' : `Replying to ${replyTo?.senderName}:`}
            </span>
            <span className="text-slate-600 dark:text-slate-300 truncate">
              {editing ? editing.text : replyTo?.text}
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              setReplyTo(null);
              setEditing(null);
              if (editing) setDraft('');
            }}
            aria-label="Cancel reply or edit"
            className="p-1 text-slate-400 hover:text-slate-700"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Emoji & Sticker Popover */}
      {pickerOpen && (
        <div className="absolute bottom-[72px] left-4 z-30 w-72 rounded-2xl bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-700 shadow-xl p-3">
          <div className="flex items-center gap-1 p-0.5 bg-slate-100 dark:bg-[#1F2631] rounded-lg mb-3">
            <button
              type="button"
              onClick={() => setPickerTab('emoji')}
              className={`flex-1 py-1 text-xs font-medium rounded-md ${
                pickerTab === 'emoji' ? 'bg-white dark:bg-[#2A3342] text-slate-900 dark:text-white' : 'text-slate-500'
              }`}
            >
              Emoji
            </button>
            <button
              type="button"
              onClick={() => setPickerTab('stickers')}
              className={`flex-1 py-1 text-xs font-medium rounded-md ${
                pickerTab === 'stickers' ? 'bg-white dark:bg-[#2A3342] text-slate-900 dark:text-white' : 'text-slate-500'
              }`}
            >
              Stickers
            </button>
          </div>
          {pickerTab === 'emoji' ? (
            <div className="grid grid-cols-8 gap-1">
              {EMOJI_QUICK.map((emo) => (
                <button
                  key={emo}
                  type="button"
                  onClick={() => setDraft((d) => d + emo)}
                  className="p-1.5 text-lg hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
                >
                  {emo}
                </button>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-2">
              {STICKER_PACK.map((stk) => (
                <button
                  key={stk.id}
                  type="button"
                  onClick={() => {
                    void onSendMessage({ type: 'sticker', text: `${stk.emoji} ${stk.label}` });
                    setPickerOpen(false);
                  }}
                  className={`p-2 rounded-xl text-center hover:scale-[1.03] transition-transform ${stk.bg}`}
                >
                  <div className="text-2xl mb-1">{stk.emoji}</div>
                  <div className="text-[10px] font-medium text-slate-700 dark:text-slate-200">{stk.label}</div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Composer */}
      <div className="px-3 py-2.5 bg-white dark:bg-[#161B22] border-t border-slate-200 dark:border-slate-800 shrink-0">
        {!canSend ? (
          <div className="py-2 flex items-center justify-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <Lock className="w-3.5 h-3.5" />
            {isPeerBlocked
              ? 'You blocked this student. Unblock them from Info to send messages.'
              : 'Only admins can send messages in this announcement channel.'}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPickerOpen((v) => !v)}
              aria-label="Open emoji and sticker picker"
              className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
            >
              <Smile className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              aria-label="Attach image, video, or PDF"
              className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
            >
              <Paperclip className="w-5 h-5" />
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,video/mp4,video/webm,application/pdf,text/plain"
              onChange={handleFilePick}
              className="hidden"
            />
            <button
              type="button"
              onClick={handleSmartReplies}
              disabled={loadingReplies}
              aria-label="Suggest smart replies"
              className="hidden sm:inline-flex p-2 rounded-xl text-[#3B4CCA] dark:text-[#6E7FF3] hover:bg-[#EEF0FF] dark:hover:bg-[#1E2438] shrink-0"
            >
              <Sparkles className="w-4 h-4" />
            </button>

            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={
                recording
                  ? `Recording voice note (${formatDuration(recordSec)})...`
                  : chat.type === 'group'
                  ? `Message ${chat.name} (use @username to mention)...`
                  : `Message ${chat.name}...`
              }
              aria-label="Message input"
              className="flex-1 px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-[#0E1117] text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 border border-transparent focus:border-[#3B4CCA]/40 focus:bg-white dark:focus:bg-[#161B22]"
            />

            {draft.trim() ? (
              <button
                type="submit"
                aria-label={editing ? 'Save edited message' : 'Send message'}
                className="p-2.5 rounded-xl bg-[#3B4CCA] hover:bg-[#2F3DA8] text-white transition-colors shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={toggleRecording}
                aria-label={recording ? 'Stop voice recording' : 'Record voice note'}
                className={`p-2.5 rounded-xl transition-colors shrink-0 ${
                  recording
                    ? 'bg-rose-600 text-white'
                    : 'bg-slate-100 dark:bg-[#1F2631] text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {recording ? <Square className="w-4 h-4 fill-current" /> : <Mic className="w-4 h-4" />}
              </button>
            )}
          </form>
        )}
      </div>
    </div>
  );
};
