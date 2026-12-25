import React, { useState } from 'react';
import {
  X,
  BellOff,
  Bell,
  Archive,
  Ban,
  Flag,
  Copy,
  RefreshCw,
  FileText,
  Star,
  UserCheck,
  UserX,
  Lock,
  Shield,
} from 'lucide-react';
import type { ChatRoom, Message, PrivateUser, PublicUser } from '../types/campus';
import { Avatar } from './Avatar';
import { generateInviteCode } from '../utils/validation';

interface InfoDrawerProps {
  chat: ChatRoom;
  messages: Message[];
  users: PublicUser[];
  currentUser: PublicUser;
  privateUser: PrivateUser;
  onClose: () => void;
  onToggleMute: () => void;
  onToggleArchive: () => void;
  onToggleBlock: (uid: string) => void;
  onReport: (reason: string) => void;
  onUpdateGroup: (patch: Partial<Pick<ChatRoom, 'adminOnly' | 'inviteCode' | 'memberIds' | 'joinRequests'>>) => void;
  onNotify: (text: string, tone?: 'info' | 'success' | 'error') => void;
}

export const InfoDrawer: React.FC<InfoDrawerProps> = ({
  chat,
  messages,
  users,
  currentUser,
  privateUser,
  onClose,
  onToggleMute,
  onToggleArchive,
  onToggleBlock,
  onReport,
  onUpdateGroup,
  onNotify,
}) => {
  const [tab, setTab] = useState<'overview' | 'media' | 'starred'>('overview');
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('');

  const isMuted = privateUser.mutedChatIds.includes(chat.id);
  const isArchived = privateUser.archivedChatIds.includes(chat.id);
  const peerId = chat.type === 'direct' ? chat.memberIds.find((id) => id !== currentUser.uid) : undefined;
  const peer = peerId ? users.find((u) => u.uid === peerId) : undefined;
  const isBlocked = Boolean(peerId && privateUser.blockedIds.includes(peerId));
  const isAdmin = chat.createdBy === currentUser.uid;

  const members = chat.memberIds
    .map((id) => users.find((u) => u.uid === id))
    .filter(Boolean) as PublicUser[];

  const mediaMessages = messages.filter((m) => m.type === 'image' || m.type === 'file' || m.type === 'video');
  const starredMessages = messages.filter((m) => privateUser.starredMessageIds.includes(m.id));

  const handleCopyInvite = () => {
    const link = `${window.location.origin}/?join=${chat.inviteCode || 'CAMPUS'}`;
    void navigator.clipboard?.writeText(link);
    onNotify('Invite link copied to clipboard.', 'success');
  };

  return (
    <aside
      aria-label="Conversation details"
      className="w-full md:w-[300px] lg:w-[320px] h-full bg-white dark:bg-[#12161D] border-l border-slate-200 dark:border-slate-800 flex flex-col shrink-0 z-20"
    >
      <div className="h-16 px-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          {chat.type === 'direct' ? 'Contact Info' : 'Group Info'}
        </h3>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close info panel"
          className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto cc-scroll p-4 space-y-5">
        {/* Identity */}
        <div className="text-center pt-2">
          <Avatar name={chat.name} src={chat.avatarUrl} size="xl" className="mx-auto mb-3" />
          <h4 className="text-base font-semibold text-slate-900 dark:text-slate-100">{chat.name}</h4>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {peer
              ? `@${peer.username} · ${peer.branch} · ${peer.semester}`
              : `${chat.department || 'Campus'} · ${chat.memberIds.length} members`}
          </p>
          {(peer?.bio || chat.description) && (
            <p className="mt-2.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {peer?.bio || chat.description}
            </p>
          )}
        </div>

        {/* Quick actions */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onToggleMute}
            className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-slate-100 dark:bg-[#1A202A] hover:bg-slate-200/80 dark:hover:bg-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200"
          >
            {isMuted ? <Bell className="w-3.5 h-3.5" /> : <BellOff className="w-3.5 h-3.5" />}
            {isMuted ? 'Unmute' : 'Mute'}
          </button>
          <button
            type="button"
            onClick={onToggleArchive}
            className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-slate-100 dark:bg-[#1A202A] hover:bg-slate-200/80 dark:hover:bg-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200"
          >
            <Archive className="w-3.5 h-3.5" />
            {isArchived ? 'Unarchive' : 'Archive'}
          </button>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-1 p-0.5 bg-slate-100 dark:bg-[#1A202A] rounded-lg">
          {(['overview', 'media', 'starred'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`flex-1 py-1.5 rounded-md text-xs font-medium capitalize ${
                tab === t ? 'bg-white dark:bg-[#242C3A] text-slate-900 dark:text-white' : 'text-slate-500'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {tab === 'overview' && (
          <div className="space-y-4">
            {chat.type !== 'direct' && (
              <>
                {/* Invite link */}
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#161B22] border border-slate-200/70 dark:border-slate-800 space-y-2">
                  <p className="text-xs font-medium text-slate-700 dark:text-slate-200">Invite link code</p>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs text-slate-900 dark:text-slate-100">
                      {chat.inviteCode || 'OFFICIAL'}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={handleCopyInvite}
                        aria-label="Copy invite link"
                        className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => {
                            onUpdateGroup({ inviteCode: generateInviteCode(8) });
                            onNotify('Invite link rotated.', 'info');
                          }}
                          aria-label="Revoke and rotate invite link"
                          className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {isAdmin && (
                  <label className="flex items-center justify-between gap-2 text-xs text-slate-700 dark:text-slate-300 py-1">
                    <span className="flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5 text-slate-400" />
                      Admin-only messaging
                    </span>
                    <input
                      type="checkbox"
                      checked={Boolean(chat.adminOnly)}
                      onChange={(e) => onUpdateGroup({ adminOnly: e.target.checked })}
                      className="rounded border-slate-300"
                    />
                  </label>
                )}

                {/* Pending join requests */}
                {isAdmin && (chat.joinRequests || []).length > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Join Requests ({chat.joinRequests?.length})
                    </p>
                    {chat.joinRequests?.map((req) => (
                      <div
                        key={req.uid}
                        className="flex items-center justify-between gap-2 p-2 rounded-xl bg-slate-50 dark:bg-[#161B22]"
                      >
                        <span className="text-xs font-medium text-slate-800 dark:text-slate-100 truncate">
                          {req.displayName}
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              onUpdateGroup({
                                memberIds: Array.from(new Set([...chat.memberIds, req.uid])),
                                joinRequests: (chat.joinRequests || []).filter((r) => r.uid !== req.uid),
                              });
                              onNotify(`${req.displayName} approved.`, 'success');
                            }}
                            aria-label={`Approve ${req.displayName}`}
                            className="p-1 rounded text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
                          >
                            <UserCheck className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onUpdateGroup({
                                joinRequests: (chat.joinRequests || []).filter((r) => r.uid !== req.uid),
                              });
                            }}
                            aria-label={`Decline ${req.displayName}`}
                            className="p-1 rounded text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                          >
                            <UserX className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Member list */}
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Members ({members.length})
                  </p>
                  <div className="space-y-1.5">
                    {members.map((m) => (
                      <div key={m.uid} className="flex items-center gap-2.5 py-1">
                        <Avatar name={m.displayName} src={m.avatarUrl} size="xs" presence={m.presenceStatus} />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-medium text-slate-800 dark:text-slate-100 truncate">
                            {m.displayName}
                          </p>
                          <p className="text-[11px] text-slate-500 truncate">
                            {m.branch} · {m.semester}
                          </p>
                        </div>
                        {m.uid === chat.createdBy && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-medium text-[#3B4CCA] dark:text-[#6E7FF3]">
                            <Shield className="w-3 h-3" />
                            Admin
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}

            {/* Safety controls */}
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
              {peerId && (
                <button
                  type="button"
                  onClick={() => onToggleBlock(peerId)}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                >
                  <Ban className="w-3.5 h-3.5" />
                  {isBlocked ? 'Unblock student' : 'Block student'}
                </button>
              )}
              <button
                type="button"
                onClick={() => setReportOpen((v) => !v)}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <Flag className="w-3.5 h-3.5" />
                Report inappropriate activity
              </button>
              {reportOpen && (
                <div className="space-y-2 p-2 rounded-xl bg-slate-50 dark:bg-[#161B22]">
                  <textarea
                    rows={2}
                    value={reportReason}
                    onChange={(e) => setReportReason(e.target.value)}
                    placeholder="Briefly describe the issue..."
                    className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#0E1117] border border-slate-200 dark:border-slate-700 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!reportReason.trim()) return;
                      onReport(reportReason.trim());
                      setReportReason('');
                      setReportOpen(false);
                    }}
                    className="w-full py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-medium"
                  >
                    Submit Report
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'media' && (
          <div className="space-y-2">
            {mediaMessages.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-6">No shared files or images yet.</p>
            ) : (
              mediaMessages.map((m) => (
                <div
                  key={m.id}
                  className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-50 dark:bg-[#161B22]"
                >
                  <FileText className="w-4 h-4 text-[#3B4CCA] dark:text-[#6E7FF3] shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-slate-800 dark:text-slate-100 truncate">
                      {m.mediaName || m.text}
                    </p>
                    <p className="text-[11px] text-slate-500">{m.senderName}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'starred' && (
          <div className="space-y-2">
            {starredMessages.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-6">No starred messages in this chat.</p>
            ) : (
              starredMessages.map((m) => (
                <div key={m.id} className="p-2.5 rounded-xl bg-slate-50 dark:bg-[#161B22] space-y-1">
                  <div className="flex items-center gap-1 text-[11px] text-amber-600 dark:text-amber-400">
                    <Star className="w-3 h-3 fill-current" />
                    <span>{m.senderName}</span>
                  </div>
                  <p className="text-xs text-slate-700 dark:text-slate-200">{m.text}</p>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </aside>
  );
};
