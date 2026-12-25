import React, { useRef, useState } from 'react';
import { Plus, Eye, X, Image as ImageIcon, Lock, Heart } from 'lucide-react';
import type { PublicUser, StatusItem } from '../types/campus';
import { Avatar } from './Avatar';
import { formatRelativeDay, validateUploadFile, isSafeMediaUrl } from '../utils/validation';

const BG_THEMES: Record<string, string> = {
  cobalt: 'bg-[#3B4CCA] text-white',
  slate: 'bg-[#1E293B] text-white',
  forest: 'bg-[#1D5B4C] text-white',
  indigo: 'bg-[#312E81] text-white',
  amber: 'bg-[#92400E] text-white',
};

interface StatusViewProps {
  statuses: StatusItem[];
  currentUser: PublicUser;
  onPostStatus: (input: {
    type: 'text' | 'image' | 'video';
    text?: string;
    mediaUrl?: string;
    bgTheme: string;
    privacy: 'everyone' | 'department' | 'contacts';
  }) => void;
  onViewStatus: (statusId: string, reaction?: string) => void;
  onNotify: (text: string, tone?: 'info' | 'success' | 'error') => void;
}

export const StatusView: React.FC<StatusViewProps> = ({
  statuses,
  currentUser,
  onPostStatus,
  onViewStatus,
  onNotify,
}) => {
  const [composerOpen, setComposerOpen] = useState(false);
  const [viewerItem, setViewerItem] = useState<StatusItem | null>(null);
  const [text, setText] = useState('');
  const [bgTheme, setBgTheme] = useState('cobalt');
  const [privacy, setPrivacy] = useState<'everyone' | 'department' | 'contacts'>('department');
  const [mediaUrl, setMediaUrl] = useState('');
  const fileRef = useRef<HTMLInputElement | null>(null);

  const myStatuses = statuses.filter((s) => s.ownerId === currentUser.uid);
  const others = statuses.filter((s) => s.ownerId !== currentUser.uid);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const check = validateUploadFile(file);
    if (!check.valid || (!file.type.startsWith('image/') && !file.type.startsWith('video/'))) {
      onNotify('Upload an image or MP4/WebM video under 10 MB.', 'error');
      return;
    }
    setMediaUrl(URL.createObjectURL(file));
  };

  const handlePost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() && !mediaUrl) return;
    onPostStatus({
      type: mediaUrl ? 'image' : 'text',
      text: text.trim(),
      mediaUrl: mediaUrl || undefined,
      bgTheme,
      privacy,
    });
    setText('');
    setMediaUrl('');
    setComposerOpen(false);
    onNotify('Status posted for 24 hours.', 'success');
  };

  const openViewer = (item: StatusItem) => {
    setViewerItem(item);
    onViewStatus(item.id);
  };

  return (
    <div className="flex-1 h-full overflow-y-auto cc-scroll bg-[#F7F8FA] dark:bg-[#0E1117]">
      <div className="max-w-5xl mx-auto p-5 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Status</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Share campus moments and study updates that automatically expire after 24 hours.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setComposerOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#3B4CCA] hover:bg-[#2F3DA8] text-white text-sm font-medium self-start"
          >
            <Plus className="w-4 h-4" />
            Add Status
          </button>
        </div>

        {/* My Status */}
        <section className="rounded-2xl bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 p-5">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <Avatar
                name={currentUser.displayName}
                src={currentUser.avatarUrl}
                size="lg"
                ring={myStatuses.length > 0}
              />
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">My Status</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {myStatuses.length > 0
                    ? `${myStatuses.length} active · ${myStatuses[0].viewers.length} views`
                    : 'No active update yet'}
                </p>
              </div>
            </div>
            {myStatuses.length > 0 && (
              <button
                type="button"
                onClick={() => openViewer(myStatuses[0])}
                className="px-3.5 py-1.5 rounded-lg bg-slate-100 dark:bg-[#1F2631] text-xs font-medium text-slate-700 dark:text-slate-200"
              >
                View update
              </button>
            )}
          </div>
        </section>

        {/* Campus Updates Grid */}
        <section className="space-y-3">
          <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-300">Recent Campus Updates</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {others.map((item) => {
              const seen = item.viewers.some((v) => v.uid === currentUser.uid);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => openViewer(item)}
                  className="group text-left rounded-2xl overflow-hidden bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 hover:border-[#3B4CCA]/40 transition-colors flex flex-col"
                >
                  <div
                    className={`relative h-44 w-full flex p-4 ${
                      item.mediaUrl && isSafeMediaUrl(item.mediaUrl)
                        ? 'bg-slate-900 items-end justify-start'
                        : `items-center justify-center ${BG_THEMES[item.bgTheme] || BG_THEMES.cobalt}`
                    }`}
                  >
                    {item.mediaUrl && isSafeMediaUrl(item.mediaUrl) ? (
                      <>
                        <img
                          src={item.mediaUrl}
                          alt={item.text || item.ownerName}
                          referrerPolicy="no-referrer"
                          className="absolute inset-0 w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/10" />
                      </>
                    ) : null}
                    <p
                      className={`relative z-10 text-sm font-medium text-white leading-snug ${
                        item.mediaUrl && isSafeMediaUrl(item.mediaUrl)
                          ? 'line-clamp-2 text-left'
                          : 'line-clamp-4 text-center'
                      }`}
                    >
                      {item.text}
                    </p>
                  </div>
                  <div className="p-3.5 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Avatar name={item.ownerName} src={item.ownerAvatar} size="sm" ring={!seen} />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {item.ownerName}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">
                          {formatRelativeDay(item.createdAt)} · {item.privacy}
                        </p>
                      </div>
                    </div>
                    <span className="text-[11px] font-mono tabular-nums text-slate-400 flex items-center gap-1 shrink-0">
                      <Eye className="w-3 h-3" />
                      {item.viewers.length}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {/* Status Composer Modal */}
      {composerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Create status update"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="animate-cc-in w-full max-w-md rounded-2xl bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Post 24-Hour Status</h3>
              <button
                type="button"
                onClick={() => setComposerOpen(false)}
                aria-label="Close status composer"
                className="p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handlePost} className="p-5 space-y-4">
              <textarea
                rows={4}
                maxLength={600}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Share what's happening on campus..."
                className={`w-full p-4 rounded-xl text-sm leading-relaxed resize-none ${
                  mediaUrl ? 'bg-slate-50 dark:bg-[#0E1117] text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700' : BG_THEMES[bgTheme]
                }`}
              />
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  {Object.keys(BG_THEMES).map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setBgTheme(k)}
                      aria-label={`Use ${k} background`}
                      className={`w-6 h-6 rounded-full ${BG_THEMES[k]} ${
                        bgTheme === k ? 'ring-2 ring-offset-2 ring-[#3B4CCA]' : ''
                      }`}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-[#1F2631] text-xs font-medium text-slate-700 dark:text-slate-200"
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  {mediaUrl ? 'Change media' : 'Add photo'}
                </button>
                <input ref={fileRef} type="file" accept="image/*,video/mp4,video/webm" onChange={handleFile} className="hidden" />
              </div>

              <div className="flex items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5" />
                  Privacy
                </span>
                <select
                  value={privacy}
                  onChange={(e) => setPrivacy(e.target.value as 'everyone' | 'department' | 'contacts')}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-[#0E1117] border border-slate-200 dark:border-slate-700 text-xs"
                >
                  <option value="everyone">Everyone on campus</option>
                  <option value="department">My department only</option>
                  <option value="contacts">My contacts only</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setComposerOpen(false)}
                  className="px-4 py-2 rounded-lg text-sm text-slate-600 dark:text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#3B4CCA] hover:bg-[#2F3DA8] text-white text-sm font-medium"
                >
                  Share Status
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Fullscreen Viewer */}
      {viewerItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Status by ${viewerItem.ownerName}`}
          className="fixed inset-0 z-[70] bg-black/90 text-white flex flex-col justify-between p-6"
        >
          <div className="flex items-center justify-between max-w-2xl mx-auto w-full">
            <div className="flex items-center gap-3">
              <Avatar name={viewerItem.ownerName} src={viewerItem.ownerAvatar} size="sm" />
              <div>
                <p className="text-sm font-semibold">{viewerItem.ownerName}</p>
                <p className="text-xs text-white/70">
                  {formatRelativeDay(viewerItem.createdAt)} · Expires in 24h
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setViewerItem(null)}
              aria-label="Close status viewer"
              className="p-2 rounded-full bg-white/10 hover:bg-white/20"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex-1 flex items-center justify-center my-6">
            <div
              className={`relative max-w-xl w-full min-h-[320px] rounded-2xl overflow-hidden flex items-center justify-center p-8 ${
                viewerItem.mediaUrl ? 'bg-slate-900' : BG_THEMES[viewerItem.bgTheme] || BG_THEMES.cobalt
              }`}
            >
              {viewerItem.mediaUrl && isSafeMediaUrl(viewerItem.mediaUrl) && (
                <>
                  <img
                    src={viewerItem.mediaUrl}
                    alt={viewerItem.text || viewerItem.ownerName}
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
                </>
              )}
              <p className="relative z-10 text-lg font-medium text-center leading-relaxed">
                {viewerItem.text}
              </p>
            </div>
          </div>

          <div className="max-w-xl mx-auto w-full flex items-center justify-between">
            <span className="text-xs text-white/75 flex items-center gap-1.5">
              <Eye className="w-3.5 h-3.5" />
              {viewerItem.ownerId === currentUser.uid
                ? `Seen by ${viewerItem.viewers.map((v) => v.displayName).join(', ') || 'nobody yet'}`
                : `${viewerItem.viewers.length} views`}
            </span>
            {viewerItem.ownerId !== currentUser.uid && (
              <button
                type="button"
                onClick={() => {
                  onViewStatus(viewerItem.id, '❤️');
                  onNotify(`Sent reaction to ${viewerItem.ownerName}.`, 'success');
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/15 hover:bg-white/25 text-xs font-medium"
              >
                <Heart className="w-3.5 h-3.5" />
                React
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
