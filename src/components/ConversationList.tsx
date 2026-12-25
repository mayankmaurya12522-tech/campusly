import React, { useMemo, useState } from 'react';
import {
  Search,
  Plus,
  BellOff,
  Megaphone,
  Users,
  Pin,
  Archive,
} from 'lucide-react';
import type { ChatRoom, PrivateUser } from '../types/campus';
import { Avatar } from './Avatar';
import { formatRelativeDay } from '../utils/validation';

interface ConversationListProps {
  title: string;
  chats: ChatRoom[];
  activeChatId: string | null;
  privateUser: PrivateUser;
  filterMode: 'chats' | 'groups';
  onSelectChat: (chatId: string) => void;
  onCreateGroup: () => void;
  onToggleArchive?: (chatId: string) => void;
}

type ListTab = 'all' | 'unread' | 'archived';

export const ConversationList: React.FC<ConversationListProps> = ({
  title,
  chats,
  activeChatId,
  privateUser,
  filterMode,
  onSelectChat,
  onCreateGroup,
}) => {
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState<ListTab>('all');

  const archivedSet = useMemo(
    () => new Set(privateUser.archivedChatIds || []),
    [privateUser.archivedChatIds]
  );
  const mutedSet = useMemo(
    () => new Set(privateUser.mutedChatIds || []),
    [privateUser.mutedChatIds]
  );

  const visibleChats = useMemo(() => {
    const q = search.trim().toLowerCase();
    return chats
      .filter((c) => {
        if (filterMode === 'groups') {
          if (c.type === 'direct') return false;
        }
        const isArchived = archivedSet.has(c.id);
        if (tab === 'archived') return isArchived;
        if (isArchived) return false;
        if (tab === 'unread') return (c.unreadCount || 0) > 0;
        return true;
      })
      .filter((c) => {
        if (!q) return true;
        return (
          c.name.toLowerCase().includes(q) ||
          (c.lastMessageText || '').toLowerCase().includes(q) ||
          (c.department || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  }, [chats, filterMode, archivedSet, tab, search]);

  const unreadTotal = chats.reduce((acc, c) => acc + (archivedSet.has(c.id) ? 0 : c.unreadCount || 0), 0);

  return (
    <section
      aria-label={title}
      className="flex flex-col h-full bg-white dark:bg-[#12161D] border-r border-slate-200 dark:border-slate-800 w-full md:w-[320px] lg:w-[340px] shrink-0"
    >
      {/* Header */}
      <div className="px-4 pt-4 pb-3 border-b border-slate-100 dark:border-slate-800/80">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-baseline gap-2 min-w-0">
            <h1 className="text-lg font-bold text-slate-900 dark:text-slate-100 truncate">
              {title}
            </h1>
            {unreadTotal > 0 && (
              <span className="text-xs font-mono tabular-nums text-[#3B4CCA] dark:text-[#6E7FF3]">
                {unreadTotal} unread
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onCreateGroup}
            aria-label="Create new group"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#3B4CCA] hover:bg-[#2F3DA8] text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            New Group
          </button>
        </div>

        <div className="relative mb-2.5">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={filterMode === 'groups' ? 'Search groups or branches' : 'Search conversations'}
            aria-label="Search conversations"
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-100 dark:bg-[#1A202A] text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 border border-transparent focus:border-[#3B4CCA]/40 focus:bg-white dark:focus:bg-[#161B22] transition-colors"
          />
        </div>

        <div className="flex items-center gap-1 p-0.5 bg-slate-100 dark:bg-[#1A202A] rounded-lg">
          {(['all', 'unread', 'archived'] as const).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`flex-1 py-1.5 rounded-md text-xs font-medium capitalize transition-colors ${
                tab === key
                  ? 'bg-white dark:bg-[#242C3A] text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {key}
            </button>
          ))}
        </div>
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto cc-scroll divide-y divide-slate-100 dark:divide-slate-800/60">
        {visibleChats.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-[#1A202A] mx-auto mb-3 flex items-center justify-center text-slate-400">
              {tab === 'archived' ? <Archive className="w-5 h-5" /> : <Users className="w-5 h-5" />}
            </div>
            <p className="text-sm font-medium text-slate-700 dark:text-slate-200 mb-1">
              {tab === 'archived'
                ? 'No archived chats'
                : tab === 'unread'
                ? 'All caught up'
                : 'No conversations found'}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {search ? 'Try a different name or department keyword.' : 'Start a direct chat from Discover or create a study group.'}
            </p>
          </div>
        ) : (
          visibleChats.map((chat) => {
            const active = chat.id === activeChatId;
            const muted = mutedSet.has(chat.id);
            const unread = chat.unreadCount || 0;
            return (
              <button
                key={chat.id}
                type="button"
                onClick={() => onSelectChat(chat.id)}
                className={`w-full text-left px-4 py-3 flex items-center gap-3 transition-colors ${
                  active
                    ? 'bg-[#EEF0FF] dark:bg-[#1E2438]'
                    : 'hover:bg-slate-50 dark:hover:bg-[#171C25]'
                }`}
              >
                <Avatar
                  name={chat.name}
                  src={chat.avatarUrl}
                  size="md"
                  presence={chat.type === 'direct' ? 'online' : undefined}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2 mb-0.5">
                    <div className="flex items-center gap-1.5 min-w-0">
                      {chat.type === 'channel' && (
                        <Megaphone className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                      )}
                      {chat.type === 'group' && (
                        <Users className="w-3.5 h-3.5 text-[#3B4CCA] dark:text-[#6E7FF3] shrink-0" />
                      )}
                      <span
                        className={`text-sm truncate ${
                          unread > 0
                            ? 'font-semibold text-slate-900 dark:text-white'
                            : 'font-medium text-slate-800 dark:text-slate-100'
                        }`}
                      >
                        {chat.name}
                      </span>
                    </div>
                    <span className="text-[11px] font-mono tabular-nums text-slate-400 shrink-0">
                      {formatRelativeDay(chat.lastMessageAt || chat.updatedAt)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {chat.lastMessageText || chat.description || 'No messages yet'}
                    </p>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {chat.pinnedMessageId && (
                        <Pin className="w-3 h-3 text-slate-400" aria-label="Has pinned message" />
                      )}
                      {muted && (
                        <BellOff className="w-3 h-3 text-slate-400" aria-label="Muted" />
                      )}
                      {unread > 0 && (
                        <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#3B4CCA] text-white text-[10px] font-mono tabular-nums font-medium flex items-center justify-center">
                          {unread}
                        </span>
                      )}
                    </div>
                  </div>

                  {filterMode === 'groups' && chat.department && (
                    <p className="mt-1 text-[11px] text-slate-400 truncate">
                      {chat.department}
                      {chat.semester ? ` · ${chat.semester}` : ''}
                      {` · ${chat.memberIds.length} members`}
                    </p>
                  )}
                </div>
              </button>
            );
          })
        )}
      </div>
    </section>
  );
};
