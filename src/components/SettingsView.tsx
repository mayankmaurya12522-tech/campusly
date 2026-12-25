import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Sun,
  Moon,
  Shield,
  Bell,
  Palette,
  QrCode,
  HardDrive,
  Trash2,
  LogOut,
  Edit3,
  Smartphone,
  ShieldAlert,
  Check,
  X,
} from 'lucide-react';
import type {
  AuthMode,
  ChatThemeId,
  FontSizeOption,
  ModerationReport,
  PrivateUser,
  PublicUser,
  WallpaperId,
} from '../types/campus';
import { Avatar } from './Avatar';
import { WALLPAPER_OPTIONS } from '../services/seedData';

interface SettingsViewProps {
  mode: AuthMode;
  currentUser: PublicUser;
  privateUser: PrivateUser;
  reports: ModerationReport[];
  theme: 'light' | 'dark';
  wallpaper: WallpaperId;
  fontSize: FontSizeOption;
  chatTheme: ChatThemeId;
  onToggleTheme: () => void;
  onChangeWallpaper: (w: WallpaperId) => void;
  onChangeFontSize: (s: FontSizeOption) => void;
  onChangeChatTheme: (c: ChatThemeId) => void;
  onEditProfile: () => void;
  onUpdatePrivacy: (patch: Partial<PrivateUser['privacy']>) => void;
  onUpdateNotifications: (patch: Partial<PrivateUser['notifications']>) => void;
  onUpdateReportStatus: (id: string, status: ModerationReport['status']) => void;
  onClearLocalData: () => void;
  onLogout: () => void;
  onDeleteAccount: () => void;
  onNotify: (text: string, tone?: 'info' | 'success' | 'error') => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  mode,
  currentUser,
  privateUser,
  reports,
  theme,
  wallpaper,
  fontSize,
  chatTheme,
  onToggleTheme,
  onChangeWallpaper,
  onChangeFontSize,
  onChangeChatTheme,
  onEditProfile,
  onUpdatePrivacy,
  onUpdateNotifications,
  onUpdateReportStatus,
  onClearLocalData,
  onLogout,
  onDeleteAccount,
  onNotify,
}) => {
  const [showQr, setShowQr] = useState(false);
  const [showAndroidGuide, setShowAndroidGuide] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const profileShareUrl = `${window.location.origin}/?u=${encodeURIComponent(currentUser.username)}`;

  return (
    <div className="flex-1 h-full overflow-y-auto cc-scroll bg-[#F7F8FA] dark:bg-[#0E1117]">
      <div className="max-w-4xl mx-auto p-5 sm:p-8 space-y-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Settings</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Appearance, privacy controls, notifications, QR profile card, and moderation tools.
            </p>
          </div>
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {mode === 'live' ? 'Firebase Live Mode' : 'Local Preview Mode'}
          </span>
        </div>

        {/* Profile Card */}
        <section className="rounded-2xl bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <Avatar name={currentUser.displayName} src={currentUser.avatarUrl} size="lg" />
            <div className="min-w-0">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
                {currentUser.displayName}
              </h2>
              <p className="text-xs font-mono text-slate-500 truncate">@{currentUser.username}</p>
              <p className="text-xs text-slate-500 mt-0.5 truncate">
                {currentUser.course} {currentUser.branch} · {currentUser.semester} · {currentUser.collegeName}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowQr(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-100 dark:bg-[#1F2631] text-xs font-medium text-slate-800 dark:text-slate-100"
            >
              <QrCode className="w-3.5 h-3.5" />
              QR Profile
            </button>
            <button
              type="button"
              onClick={onEditProfile}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#3B4CCA] hover:bg-[#2F3DA8] text-white text-xs font-medium"
            >
              <Edit3 className="w-3.5 h-3.5" />
              Edit Profile
            </button>
          </div>
        </section>

        {/* Appearance */}
        <section className="rounded-2xl bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 p-5 space-y-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
            <Palette className="w-4 h-4 text-[#3B4CCA] dark:text-[#6E7FF3]" />
            Appearance &amp; Chat Themes
          </div>

          <div className="grid sm:grid-cols-2 gap-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-800 dark:text-slate-100">Theme mode</p>
                <p className="text-xs text-slate-500">Switch between daylight and obsidian dark</p>
              </div>
              <button
                type="button"
                onClick={onToggleTheme}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-slate-100 dark:bg-[#1F2631] text-xs font-medium text-slate-800 dark:text-slate-100"
              >
                {theme === 'light' ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
                {theme === 'light' ? 'Dark Mode' : 'Light Mode'}
              </button>
            </div>

            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-slate-800 dark:text-slate-100">Message font size</p>
              <div className="flex gap-1 p-0.5 bg-slate-100 dark:bg-[#1F2631] rounded-lg">
                {(['sm', 'md', 'lg'] as const).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => onChangeFontSize(sz)}
                    className={`px-3 py-1 rounded text-xs font-medium uppercase ${
                      fontSize === sz ? 'bg-white dark:bg-[#2A3342] text-slate-900 dark:text-white' : 'text-slate-500'
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-medium text-slate-600 dark:text-slate-300">Bubble accent theme</p>
            <div className="flex flex-wrap gap-2">
              {([
                { id: 'cobalt', label: 'Cobalt Indigo', cls: 'bg-[#3B4CCA]' },
                { id: 'slate', label: 'Obsidian Slate', cls: 'bg-slate-800' },
                { id: 'forest', label: 'Library Forest', cls: 'bg-[#1D5B4C]' },
                { id: 'terracotta', label: 'Sandstone', cls: 'bg-[#9A4B34]' },
              ] as const).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onChangeChatTheme(t.id)}
                  className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-medium ${
                    chatTheme === t.id
                      ? 'border-[#3B4CCA] bg-[#EEF0FF] dark:bg-[#1E2438] text-slate-900 dark:text-white'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <span className={`w-3 h-3 rounded-full ${t.cls}`} />
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-medium text-slate-600 dark:text-slate-300">Chat wallpaper</p>
            <div className="flex flex-wrap gap-2">
              {WALLPAPER_OPTIONS.map((w) => (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => onChangeWallpaper(w.id)}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-medium ${
                    wallpaper === w.id
                      ? 'border-[#3B4CCA] bg-[#EEF0FF] dark:bg-[#1E2438] text-slate-900 dark:text-white'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {w.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Privacy Dashboard */}
        <section className="rounded-2xl bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 p-5 space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
            <Shield className="w-4 h-4 text-[#3B4CCA] dark:text-[#6E7FF3]" />
            Privacy &amp; Security Dashboard
          </div>
          <div className="grid sm:grid-cols-2 gap-4 text-xs">
            <label className="flex items-center justify-between gap-2">
              <span className="text-slate-700 dark:text-slate-300">Last seen visibility</span>
              <select
                value={privateUser.privacy.lastSeen}
                onChange={(e) => onUpdatePrivacy({ lastSeen: e.target.value as 'everyone' | 'department' | 'nobody' })}
                className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-[#0E1117] border border-slate-200 dark:border-slate-700"
              >
                <option value="everyone">Everyone</option>
                <option value="department">Department</option>
                <option value="nobody">Nobody</option>
              </select>
            </label>
            <label className="flex items-center justify-between gap-2">
              <span className="text-slate-700 dark:text-slate-300">Status privacy</span>
              <select
                value={privateUser.privacy.statusPrivacy}
                onChange={(e) => onUpdatePrivacy({ statusPrivacy: e.target.value as 'everyone' | 'department' | 'contacts' })}
                className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-[#0E1117] border border-slate-200 dark:border-slate-700"
              >
                <option value="everyone">Everyone</option>
                <option value="department">Department</option>
                <option value="contacts">Contacts</option>
              </select>
            </label>
            <label className="flex items-center justify-between gap-2">
              <span className="text-slate-700 dark:text-slate-300">Read receipts</span>
              <input
                type="checkbox"
                checked={privateUser.privacy.readReceipts}
                onChange={(e) => onUpdatePrivacy({ readReceipts: e.target.checked })}
              />
            </label>
            <label className="flex items-center justify-between gap-2">
              <span className="text-slate-700 dark:text-slate-300">Blocked users</span>
              <span className="font-mono tabular-nums text-slate-500">{privateUser.blockedIds.length}</span>
            </label>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Personal phone numbers and private conversations are never exposed to college admins or public directory searches. Messages are protected by Firebase Authentication and Firestore access rules.
          </p>
        </section>

        {/* Notifications */}
        <section className="rounded-2xl bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 p-5 space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
            <Bell className="w-4 h-4 text-[#3B4CCA] dark:text-[#6E7FF3]" />
            Notifications
          </div>
          <div className="grid sm:grid-cols-2 gap-3 text-xs">
            {([
              { key: 'messages', label: 'Direct messages' },
              { key: 'groups', label: 'Group messages' },
              { key: 'calls', label: 'Incoming & missed calls' },
              { key: 'status', label: 'Status updates' },
              { key: 'community', label: 'Campus announcements' },
            ] as const).map((item) => (
              <label key={item.key} className="flex items-center justify-between">
                <span className="text-slate-700 dark:text-slate-300">{item.label}</span>
                <input
                  type="checkbox"
                  checked={privateUser.notifications[item.key]}
                  onChange={(e) => onUpdateNotifications({ [item.key]: e.target.checked })}
                />
              </label>
            ))}
          </div>
        </section>

        {/* Moderation Dashboard */}
        <section className="rounded-2xl bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
            <ShieldAlert className="w-4 h-4 text-amber-600" />
            Moderation Queue ({reports.filter((r) => r.status === 'open').length} open)
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {reports.map((r) => (
              <div key={r.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                <div className="min-w-0">
                  <p className="font-medium text-slate-900 dark:text-slate-100 truncate">{r.targetLabel}</p>
                  <p className="text-slate-500 truncate">
                    {r.targetType} · {r.reason} · Status: {r.status}
                  </p>
                </div>
                {r.status === 'open' && (
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateReportStatus(r.id, 'resolved');
                      onNotify('Report marked as resolved.', 'success');
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 shrink-0"
                  >
                    <Check className="w-3 h-3" />
                    Resolve
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* Storage, Feedback & Mobile APK */}
        <section className="rounded-2xl bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
              <HardDrive className="w-4 h-4 text-[#3B4CCA] dark:text-[#6E7FF3]" />
              Storage &amp; Android Packaging
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowAndroidGuide(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-[#1F2631] text-xs font-medium"
              >
                <Smartphone className="w-3.5 h-3.5" />
                Android Capacitor Guide
              </button>
              <button
                type="button"
                onClick={() => {
                  onClearLocalData();
                  onNotify('Local cache reset to defaults.', 'info');
                }}
                className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-[#1F2631] text-xs font-medium"
              >
                Reset Local Cache
              </button>
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!feedback.trim()) return;
              setFeedback('');
              onNotify('Thanks! Your feedback was recorded.', 'success');
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              placeholder="Send feedback or report a bug..."
              className="flex-1 px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0E1117] border border-slate-200 dark:border-slate-700 text-xs"
            />
            <button type="submit" className="px-4 py-2 rounded-lg bg-[#3B4CCA] text-white text-xs font-medium">
              Send
            </button>
          </form>
        </section>

        {/* Session & Danger Zone */}
        <section className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 text-sm font-medium text-slate-700 dark:text-slate-200"
          >
            <LogOut className="w-4 h-4" />
            Log Out
          </button>
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30"
          >
            <Trash2 className="w-4 h-4" />
            Delete Account
          </button>
        </section>
      </div>

      {/* QR Code Modal */}
      {showQr && (
        <div role="dialog" aria-modal="true" aria-label="QR profile share" className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="animate-cc-in w-full max-w-xs rounded-2xl bg-white dark:bg-[#161B22] p-6 text-center shadow-xl border border-slate-200 dark:border-slate-800">
            <div className="flex justify-end -mt-2 -mr-2">
              <button type="button" onClick={() => setShowQr(false)} aria-label="Close QR dialog" className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="inline-block p-3 bg-white rounded-xl border border-slate-200 mb-3">
              <QRCodeSVG value={profileShareUrl} size={172} />
            </div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">{currentUser.displayName}</h3>
            <p className="text-xs font-mono text-slate-500 mt-0.5">@{currentUser.username}</p>
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard?.writeText(profileShareUrl);
                onNotify('Profile link copied.', 'success');
              }}
              className="mt-4 w-full py-2 rounded-lg bg-[#3B4CCA] text-white text-xs font-medium"
            >
              Copy Profile Link
            </button>
          </div>
        </div>
      )}

      {/* Android Capacitor Guide */}
      {showAndroidGuide && (
        <div role="dialog" aria-modal="true" aria-label="Android Capacitor guide" className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="animate-cc-in w-full max-w-md rounded-2xl bg-white dark:bg-[#161B22] p-6 shadow-xl border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">Convert to Android APK</h3>
              <button type="button" onClick={() => setShowAndroidGuide(false)} aria-label="Close guide" className="p-1 text-slate-500">
                <X className="w-4 h-4" />
              </button>
            </div>
            <ol className="list-decimal pl-5 text-xs text-slate-600 dark:text-slate-300 space-y-2 leading-relaxed">
              <li>Build the web bundle: <span className="font-mono">npm run build</span></li>
              <li>Install Capacitor: <span className="font-mono">npm install @capacitor/core @capacitor/cli @capacitor/android</span></li>
              <li>Initialize: <span className="font-mono">npx cap init CampusConnect com.campusconnect.app --web-dir=dist</span></li>
              <li>Add Android platform: <span className="font-mono">npx cap add android &amp;&amp; npx cap sync</span></li>
              <li>Open in Android Studio: <span className="font-mono">npx cap open android</span> and generate a signed APK/AAB.</li>
            </ol>
          </div>
        </div>
      )}

      {/* Delete confirmation */}
      {confirmDelete && (
        <div role="dialog" aria-modal="true" aria-label="Confirm account deletion" className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="animate-cc-in w-full max-w-sm rounded-2xl bg-white dark:bg-[#161B22] p-6 shadow-xl border border-slate-200 dark:border-slate-800 space-y-4">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">Delete your account?</h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              This removes your profile data from CampusConnect and signs you out. This action cannot be undone.
            </p>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setConfirmDelete(false)} className="px-4 py-2 text-xs font-medium text-slate-600">
                Cancel
              </button>
              <button type="button" onClick={onDeleteAccount} className="px-4 py-2 rounded-lg bg-rose-600 text-white text-xs font-medium">
                Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
