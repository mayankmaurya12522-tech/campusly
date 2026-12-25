import React, { useState } from 'react';
import { Phone, Video, PhoneIncoming, PhoneOutgoing, PhoneMissed, Search } from 'lucide-react';
import type { CallRecord, PublicUser } from '../types/campus';
import { Avatar } from './Avatar';
import { formatDuration, formatRelativeDay } from '../utils/validation';

interface CallsViewProps {
  calls: CallRecord[];
  users: PublicUser[];
  currentUserId: string;
  onStartCall: (peer: PublicUser, type: 'audio' | 'video') => void;
}

export const CallsView: React.FC<CallsViewProps> = ({
  calls,
  users,
  currentUserId,
  onStartCall,
}) => {
  const [filter, setFilter] = useState<'all' | 'missed'>('all');
  const [search, setSearch] = useState('');

  const contacts = users.filter((u) => u.uid !== currentUserId);
  const filteredCalls = calls.filter((c) => {
    if (filter === 'missed' && c.direction !== 'missed') return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return c.callerName.toLowerCase().includes(q) || c.calleeName.toLowerCase().includes(q);
  });

  const handleCallAgain = (record: CallRecord) => {
    const peerId = record.callerId === currentUserId ? record.calleeId : record.callerId;
    const peer = users.find((u) => u.uid === peerId);
    if (peer) onStartCall(peer, record.type);
  };

  return (
    <div className="flex-1 h-full overflow-y-auto cc-scroll bg-[#F7F8FA] dark:bg-[#0E1117]">
      <div className="max-w-5xl mx-auto p-5 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Calls</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Peer-to-peer WebRTC audio and video calling with camera and mic controls.
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-[#161B22] rounded-lg self-start">
            {(['all', 'missed'] as const).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setFilter(k)}
                className={`px-3.5 py-1.5 rounded-md text-xs font-medium capitalize transition-colors ${
                  filter === k
                    ? 'bg-white dark:bg-[#242C3A] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {k}
              </button>
            ))}
          </div>
        </div>

        {/* Quick call strip */}
        <section className="rounded-2xl bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 p-5">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-3">
            Start a call with classmates
          </h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {contacts.map((person) => (
              <div
                key={person.uid}
                className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-[#0E1117] border border-slate-100 dark:border-slate-800"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Avatar name={person.displayName} src={person.avatarUrl} size="sm" presence={person.presenceStatus} />
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                      {person.displayName}
                    </p>
                    <p className="text-[11px] text-slate-500 truncate">{person.branch}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => onStartCall(person, 'audio')}
                    aria-label={`Audio call ${person.displayName}`}
                    className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800"
                  >
                    <Phone className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onStartCall(person, 'video')}
                    aria-label={`Video call ${person.displayName}`}
                    className="p-1.5 rounded-lg text-[#3B4CCA] dark:text-[#6E7FF3] hover:bg-[#EEF0FF] dark:hover:bg-[#1E2438]"
                  >
                    <Video className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Call History */}
        <section className="rounded-2xl bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Recent Calls</h2>
            <div className="relative w-56">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter history..."
                className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-slate-100 dark:bg-[#0E1117] text-xs text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          {filteredCalls.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">No calls match your filter.</div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredCalls.map((rec) => {
                const peerName = rec.callerId === currentUserId ? rec.calleeName : rec.callerName;
                const Icon =
                  rec.direction === 'missed'
                    ? PhoneMissed
                    : rec.direction === 'incoming'
                    ? PhoneIncoming
                    : PhoneOutgoing;
                return (
                  <div
                    key={rec.id}
                    className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50 dark:hover:bg-[#1A202A] transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar name={peerName} src={rec.avatarUrl} size="sm" />
                      <div className="min-w-0">
                        <p
                          className={`text-sm font-medium truncate ${
                            rec.direction === 'missed'
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          {peerName}
                        </p>
                        <div className="flex items-center gap-1.5 text-xs text-slate-500">
                          <Icon className="w-3.5 h-3.5" />
                          <span className="capitalize">{rec.direction}</span>
                          <span>·</span>
                          <span className="capitalize">{rec.type}</span>
                          {rec.durationSec > 0 && (
                            <>
                              <span>·</span>
                              <span className="font-mono tabular-nums">{formatDuration(rec.durationSec)}</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-xs font-mono tabular-nums text-slate-400">
                        {formatRelativeDay(rec.createdAt)}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCallAgain(rec)}
                        aria-label={`Call ${peerName} again`}
                        className="p-2 rounded-lg text-[#3B4CCA] dark:text-[#6E7FF3] hover:bg-[#EEF0FF] dark:hover:bg-[#1E2438]"
                      >
                        {rec.type === 'video' ? <Video className="w-4 h-4" /> : <Phone className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <p className="text-xs text-slate-500 dark:text-slate-400">
          Direct peer media uses STUN (<code className="font-mono text-[11px]">stun.l.google.com:19302</code>) and WebRTC signaling. For calls
          across strict campus firewalls, add your TURN relay credentials in <code className="font-mono text-[11px]">.env</code>.
        </p>
      </div>
    </div>
  );
};
