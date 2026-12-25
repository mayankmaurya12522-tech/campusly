import React, { useMemo, useState } from 'react';
import {
  Plus,
  Heart,
  MessageCircle,
  Flag,
  Calendar,
  MapPin,
  FileText,
  Sparkles,
  X,
  Search,
} from 'lucide-react';
import type { CommunityCategory, CommunityPost, PublicUser } from '../types/campus';
import { Avatar } from './Avatar';
import { formatRelativeDay, isSafeMediaUrl } from '../utils/validation';
import { searchCampusNaturalLanguage } from '../services/aiService';

const CATEGORIES: Array<{ key: 'all' | CommunityCategory; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'announcements', label: 'Announcements' },
  { key: 'discussions', label: 'Discussions' },
  { key: 'notes', label: 'Notes' },
  { key: 'events', label: 'Events' },
  { key: 'lost_found', label: 'Lost & Found' },
  { key: 'clubs', label: 'Clubs' },
];

interface CampusViewProps {
  posts: CommunityPost[];
  currentUser: PublicUser;
  onCreatePost: (input: {
    category: CommunityCategory;
    title: string;
    body: string;
    eventDate?: string;
    eventLocation?: string;
    attachmentName?: string;
  }) => Promise<unknown>;
  onToggleLike: (postId: string) => void;
  onAddComment: (postId: string, text: string) => void;
  onReportPost: (post: CommunityPost, reason: string) => void;
  onNotify: (text: string, tone?: 'info' | 'success' | 'error') => void;
}

export const CampusView: React.FC<CampusViewProps> = ({
  posts,
  currentUser,
  onCreatePost,
  onToggleLike,
  onAddComment,
  onReportPost,
  onNotify,
}) => {
  const [category, setCategory] = useState<'all' | CommunityCategory>('all');
  const [search, setSearch] = useState('');
  const [aiAnswer, setAiAnswer] = useState('');
  const [aiMatchedIds, setAiMatchedIds] = useState<string[] | null>(null);
  const [aiBusy, setAiBusy] = useState(false);
  const [composerOpen, setComposerOpen] = useState(false);
  const [openCommentsId, setOpenCommentsId] = useState<string | null>(null);
  const [commentDraft, setCommentDraft] = useState('');

  const [newCat, setNewCat] = useState<CommunityCategory>('discussions');
  const [newTitle, setNewTitle] = useState('');
  const [newBody, setNewBody] = useState('');
  const [newLocation, setNewLocation] = useState('');
  const [newDate, setNewDate] = useState('');

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return posts.filter((p) => {
      if (aiMatchedIds && !aiMatchedIds.includes(p.id)) return false;
      if (category !== 'all' && p.category !== category) return false;
      if (!q || aiMatchedIds) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.body.toLowerCase().includes(q) ||
        p.department.toLowerCase().includes(q)
      );
    });
  }, [posts, category, search, aiMatchedIds]);

  const handleAiSearch = async () => {
    if (!search.trim()) return;
    setAiBusy(true);
    try {
      const res = await searchCampusNaturalLanguage(search.trim(), posts);
      setAiAnswer(res.answer);
      setAiMatchedIds(res.matchedIds.length > 0 ? res.matchedIds : null);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Smart campus search unavailable.', 'error');
    } finally {
      setAiBusy(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newTitle.trim().length < 2 || newBody.trim().length < 2) return;
    await onCreatePost({
      category: newCat,
      title: newTitle.trim(),
      body: newBody.trim(),
      eventDate: newCat === 'events' ? newDate : undefined,
      eventLocation: newCat === 'events' ? newLocation : undefined,
    });
    setNewTitle('');
    setNewBody('');
    setNewDate('');
    setNewLocation('');
    setComposerOpen(false);
    onNotify('Published to Campus Community.', 'success');
  };

  return (
    <div className="flex-1 h-full overflow-y-auto cc-scroll bg-[#F7F8FA] dark:bg-[#0E1117]">
      <div className="max-w-5xl mx-auto p-5 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Campus Community</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Official notices, notes sharing, hackathons, lost &amp; found, and student clubs. Personal phone numbers are never shown publicly.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setComposerOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#3B4CCA] hover:bg-[#2F3DA8] text-white text-sm font-medium self-start shrink-0"
          >
            <Plus className="w-4 h-4" />
            New Post
          </button>
        </div>

        {/* Search + AI search */}
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                if (!e.target.value) {
                  setAiMatchedIds(null);
                  setAiAnswer('');
                }
              }}
              placeholder="Search notes, events, or ask e.g. 'when is the hackathon?'"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>
          <button
            type="button"
            onClick={handleAiSearch}
            disabled={aiBusy || !search.trim()}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 hover:bg-[#EEF0FF] dark:hover:bg-[#1E2438] text-xs font-medium text-[#3B4CCA] dark:text-[#6E7FF3] disabled:opacity-50 whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5" />
            {aiBusy ? 'Searching...' : 'Ask AI'}
          </button>
        </div>

        {aiAnswer && (
          <div className="p-4 rounded-xl bg-[#EEF0FF]/70 dark:bg-[#1E2438]/70 border border-[#3B4CCA]/20 flex items-start justify-between gap-3">
            <p className="text-sm text-slate-800 dark:text-slate-100 leading-relaxed">{aiAnswer}</p>
            <button
              type="button"
              onClick={() => {
                setAiAnswer('');
                setAiMatchedIds(null);
              }}
              aria-label="Clear AI search result"
              className="text-slate-500 hover:text-slate-800 dark:hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Category Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.key}
              type="button"
              onClick={() => setCategory(cat.key)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                category === cat.key
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                  : 'bg-white dark:bg-[#161B22] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-[#1C222E]'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Feed */}
        <div className="space-y-4">
          {visible.map((post) => {
            const liked = (post.likedBy || []).includes(currentUser.uid);
            return (
              <article
                key={post.id}
                className="rounded-2xl bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 overflow-hidden"
              >
                {post.mediaUrl && isSafeMediaUrl(post.mediaUrl) && (
                  <img
                    src={post.mediaUrl}
                    alt={post.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-56 object-cover"
                  />
                )}
                <div className="p-5 sm:p-6">
                  <div className="flex items-center justify-between gap-3 mb-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Avatar name={post.authorName} src={post.authorAvatar} size="sm" />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {post.authorName}
                        </p>
                        <p className="text-xs text-slate-500 truncate">
                          {post.department} · {post.category.replace('_', ' & ')} · {formatRelativeDay(post.createdAt)}
                        </p>
                      </div>
                    </div>
                    {post.isOfficial && (
                      <span className="text-xs font-medium text-[#3B4CCA] dark:text-[#6E7FF3] shrink-0">
                        Official Notice
                      </span>
                    )}
                  </div>

                  <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-2">
                    {post.title}
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed mb-4">
                    {post.body}
                  </p>

                  {(post.eventDate || post.eventLocation) && (
                    <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 dark:text-slate-300 mb-4">
                      {post.eventDate && (
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-[#3B4CCA] dark:text-[#6E7FF3]" />
                          {post.eventDate}
                        </span>
                      )}
                      {post.eventLocation && (
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-[#3B4CCA] dark:text-[#6E7FF3]" />
                          {post.eventLocation}
                        </span>
                      )}
                    </div>
                  )}

                  {post.attachmentName && (
                    <div className="mb-4 inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0E1117] border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200">
                      <FileText className="w-4 h-4 text-[#3B4CCA] dark:text-[#6E7FF3]" />
                      {post.attachmentName}
                    </div>
                  )}

                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <button
                        type="button"
                        onClick={() => onToggleLike(post.id)}
                        className={`inline-flex items-center gap-1.5 text-xs font-medium transition-colors ${
                          liked ? 'text-rose-600 dark:text-rose-400' : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        <Heart className={`w-4 h-4 ${liked ? 'fill-current' : ''}`} />
                        <span className="font-mono tabular-nums">{post.likesCount}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setOpenCommentsId((id) => (id === post.id ? null : post.id))}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 dark:hover:text-white"
                      >
                        <MessageCircle className="w-4 h-4" />
                        <span className="font-mono tabular-nums">{post.commentsCount}</span>
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onReportPost(post, 'Flagged from campus community feed');
                        onNotify('Post reported for moderation review.', 'info');
                      }}
                      className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-rose-600"
                    >
                      <Flag className="w-3.5 h-3.5" />
                      Report
                    </button>
                  </div>

                  {openCommentsId === post.id && (
                    <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
                      {(post.comments || []).map((c) => (
                        <div key={c.id} className="text-xs">
                          <span className="font-semibold text-slate-900 dark:text-slate-100 mr-2">
                            {c.authorName}
                          </span>
                          <span className="text-slate-600 dark:text-slate-300">{c.text}</span>
                        </div>
                      ))}
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          if (!commentDraft.trim()) return;
                          onAddComment(post.id, commentDraft);
                          setCommentDraft('');
                        }}
                        className="flex gap-2"
                      >
                        <input
                          type="text"
                          value={commentDraft}
                          onChange={(e) => setCommentDraft(e.target.value)}
                          placeholder="Add a comment..."
                          className="flex-1 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-[#0E1117] text-xs text-slate-900 dark:text-slate-100"
                        />
                        <button
                          type="submit"
                          className="px-3 py-1.5 rounded-lg bg-[#3B4CCA] text-white text-xs font-medium"
                        >
                          Reply
                        </button>
                      </form>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* Composer Modal */}
      {composerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Create campus post"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="animate-cc-in w-full max-w-lg rounded-2xl bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 shadow-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">New Community Post</h3>
              <button
                type="button"
                onClick={() => setComposerOpen(false)}
                aria-label="Close post composer"
                className="p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Category</label>
                <select
                  value={newCat}
                  onChange={(e) => setNewCat(e.target.value as CommunityCategory)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0E1117] border border-slate-200 dark:border-slate-700 text-sm"
                >
                  <option value="discussions">Discussion</option>
                  <option value="notes">Assignment &amp; Notes</option>
                  <option value="events">Event / Hackathon</option>
                  <option value="lost_found">Lost &amp; Found</option>
                  <option value="clubs">Clubs &amp; Societies</option>
                </select>
              </div>
              <input
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Post title"
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0E1117] border border-slate-200 dark:border-slate-700 text-sm"
                required
              />
              <textarea
                rows={4}
                value={newBody}
                onChange={(e) => setNewBody(e.target.value)}
                placeholder="Share details, links, or study context..."
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0E1117] border border-slate-200 dark:border-slate-700 text-sm resize-none"
                required
              />
              {newCat === 'events' && (
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={newDate}
                    onChange={(e) => setNewDate(e.target.value)}
                    placeholder="Date & time"
                    className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0E1117] border border-slate-200 dark:border-slate-700 text-xs"
                  />
                  <input
                    type="text"
                    value={newLocation}
                    onChange={(e) => setNewLocation(e.target.value)}
                    placeholder="Hall / venue"
                    className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0E1117] border border-slate-200 dark:border-slate-700 text-xs"
                  />
                </div>
              )}
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setComposerOpen(false)} className="px-4 py-2 text-sm text-slate-600">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 rounded-lg bg-[#3B4CCA] hover:bg-[#2F3DA8] text-white text-sm font-medium">
                  Publish
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
