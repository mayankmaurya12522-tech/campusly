import React, { useMemo, useState } from 'react';
import { Search, MessageSquare, Phone, CheckCircle2, Users } from 'lucide-react';
import type { ChatRoom, PublicUser } from '../types/campus';
import { Avatar } from './Avatar';

interface DiscoverViewProps {
  users: PublicUser[];
  chats: ChatRoom[];
  currentUserId: string;
  onStartChat: (user: PublicUser) => void;
  onStartCall: (user: PublicUser, type: 'audio' | 'video') => void;
  onJoinGroup: (chatId: string) => void;
}

export const DiscoverView: React.FC<DiscoverViewProps> = ({
  users,
  chats,
  currentUserId,
  onStartChat,
  onStartCall,
  onJoinGroup,
}) => {
  const [query, setQuery] = useState('');
  const [branch, setBranch] = useState('All');

  const branches = useMemo(
    () => ['All', ...Array.from(new Set(users.map((u) => u.branch)))],
    [users]
  );

  const peers = useMemo(() => {
    const q = query.trim().toLowerCase();
    return users
      .filter((u) => u.uid !== currentUserId)
      .filter((u) => branch === 'All' || u.branch === branch)
      .filter((u) => {
        if (!q) return true;
        return (
          u.displayName.toLowerCase().includes(q) ||
          u.username.toLowerCase().includes(q) ||
          u.branch.toLowerCase().includes(q) ||
          (u.bio || '').toLowerCase().includes(q)
        );
      });
  }, [users, currentUserId, branch, query]);

  const studyGroups = chats.filter((c) => c.type !== 'direct');

  return (
    <div className="flex-1 h-full overflow-y-auto cc-scroll bg-[#F7F8FA] dark:bg-[#0E1117]">
      <div className="max-w-5xl mx-auto p-5 sm:p-8 space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Discover</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Find students by username, department, or semester and explore open study groups.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name, @username, or interest..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>
          <select
            aria-label="Filter by department"
            value={branch}
            onChange={(e) => setBranch(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-slate-100"
          >
            {branches.map((b) => (
              <option key={b} value={b}>
                {b === 'All' ? 'All Departments' : b}
              </option>
            ))}
          </select>
        </div>

        <section className="space-y-3">
          <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-300">College Directory</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {peers.map((u) => (
              <div
                key={u.uid}
                className="rounded-2xl bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 p-4 flex flex-col justify-between gap-4"
              >
                <div className="flex items-start gap-3">
                  <Avatar name={u.displayName} src={u.avatarUrl} size="md" presence={u.presenceStatus} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {u.displayName}
                      </h3>
                      {u.verifiedCollege && (
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#3B4CCA] dark:text-[#6E7FF3] shrink-0" aria-label="Verified student" />
                      )}
                    </div>
                    <p className="text-xs font-mono text-slate-500 truncate">@{u.username}</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {u.course} {u.branch} · {u.semester}
                    </p>
                  </div>
                </div>
                {u.bio && (
                  <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
                    {u.bio}
                  </p>
                )}
                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => onStartChat(u)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-lg bg-[#3B4CCA] hover:bg-[#2F3DA8] text-white text-xs font-medium"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    Message
                  </button>
                  <button
                    type="button"
                    onClick={() => onStartCall(u, 'audio')}
                    aria-label={`Call ${u.displayName}`}
                    className="p-2 rounded-lg bg-slate-100 dark:bg-[#1F2631] text-slate-700 dark:text-slate-200 hover:bg-slate-200"
                  >
                    <Phone className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-300">Automatic &amp; Study Groups</h2>
          <div className="grid sm:grid-cols-2 gap-3">
            {studyGroups.map((g) => (
              <div
                key={g.id}
                className="rounded-2xl bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 p-4 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-[#EEF0FF] dark:bg-[#1E2438] text-[#3B4CCA] dark:text-[#6E7FF3] flex items-center justify-center shrink-0">
                    <Users className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">{g.name}</p>
                    <p className="text-xs text-slate-500 truncate">
                      {g.department || 'Campus'} · {g.memberIds.length} members
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onJoinGroup(g.id)}
                  className="px-3.5 py-1.5 rounded-lg bg-slate-100 dark:bg-[#1F2631] hover:bg-slate-200 text-xs font-medium text-slate-800 dark:text-slate-100 shrink-0"
                >
                  Open
                </button>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
