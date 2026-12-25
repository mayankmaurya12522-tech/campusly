import React, { useEffect, useState } from 'react';
import {
  MessageSquare,
  Users,
  Phone,
  CircleDot,
  GraduationCap,
  Compass,
  Settings,
  Bell,
  Sun,
  Moon,
  Sparkles,
  CheckCheck,
} from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthScreen } from './components/AuthScreen';
import { ProfileSetupModal } from './components/ProfileSetupModal';
import { ConversationList } from './components/ConversationList';
import { ChatPanel } from './components/ChatPanel';
import { InfoDrawer } from './components/InfoDrawer';
import { CreateGroupModal } from './components/CreateGroupModal';
import { ForwardModal } from './components/ForwardModal';
import { CallsView } from './components/CallsView';
import { CallOverlay } from './components/CallOverlay';
import { StatusView } from './components/StatusView';
import { CampusView } from './components/CampusView';
import { DiscoverView } from './components/DiscoverView';
import { AiAssistantDrawer } from './components/AiAssistantDrawer';
import { SettingsView } from './components/SettingsView';
import { Avatar } from './components/Avatar';
import { ToastStack, type ToastMessage } from './components/Toast';
import { useCampusStore } from './hooks/useCampusStore';
import type {
  ChatThemeId,
  FontSizeOption,
  Message,
  NavSection,
  PublicUser,
  WallpaperId,
} from './types/campus';
import { makeSafeId } from './utils/validation';

const NAV_ITEMS: Array<{
  key: NavSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  mobile?: boolean;
}> = [
  { key: 'chats', label: 'Chats', icon: MessageSquare, mobile: true },
  { key: 'groups', label: 'Groups', icon: Users, mobile: true },
  { key: 'calls', label: 'Calls', icon: Phone, mobile: true },
  { key: 'status', label: 'Status', icon: CircleDot, mobile: true },
  { key: 'campus', label: 'Campus', icon: GraduationCap, mobile: true },
  { key: 'discover', label: 'Discover', icon: Compass },
  { key: 'settings', label: 'Settings', icon: Settings },
];

function CampusConnectApp() {
  const store = useCampusStore();
  const [nav, setNav] = useState<NavSection>('chats');
  const [activeChatId, setActiveChatId] = useState<string | null>('dm_maya');
  const [mobileChatOpen, setMobileChatOpen] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [createGroupOpen, setCreateGroupOpen] = useState(false);
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [forwardMsg, setForwardMsg] = useState<Message | null>(null);
  const [activeCall, setActiveCall] = useState<{
    peerId: string;
    peerName: string;
    peerAvatar?: string;
    type: 'audio' | 'video';
  } | null>(null);

  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem('cc_theme');
    return saved === 'dark' ? 'dark' : 'light';
  });
  const [wallpaper, setWallpaper] = useState<WallpaperId>(
    () => (localStorage.getItem('cc_wallpaper') as WallpaperId) || 'clean'
  );
  const [fontSize, setFontSize] = useState<FontSizeOption>(
    () => (localStorage.getItem('cc_font_size') as FontSizeOption) || 'md'
  );
  const [chatTheme, setChatTheme] = useState<ChatThemeId>(
    () => (localStorage.getItem('cc_chat_theme') as ChatThemeId) || 'cobalt'
  );
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    localStorage.setItem('cc_theme', theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem('cc_wallpaper', wallpaper);
  }, [wallpaper]);

  useEffect(() => {
    localStorage.setItem('cc_font_size', fontSize);
  }, [fontSize]);

  useEffect(() => {
    localStorage.setItem('cc_chat_theme', chatTheme);
  }, [chatTheme]);

  useEffect(() => {
    if (!store.mode || !activeChatId) return;
    const isDesktop = window.innerWidth >= 768;
    if ((nav === 'chats' || nav === 'groups') && (isDesktop || mobileChatOpen)) {
      const target = store.chats.find((c) => c.id === activeChatId);
      if (target && (target.unreadCount || 0) > 0) {
        store.markChatRead(activeChatId);
      }
    }
  }, [store.mode, activeChatId, nav, mobileChatOpen]);

  const notify = (text: string, tone: ToastMessage['tone'] = 'info') => {
    const id = makeSafeId('toast');
    setToasts((prev) => [...prev.slice(-3), { id, text, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  };

  if (!store.authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F7F8FA] dark:bg-[#0E1117]">
        <div className="text-center space-y-2">
          <div className="w-8 h-8 rounded-full border-2 border-[#3B4CCA] border-t-transparent animate-spin mx-auto" />
          <p className="text-xs text-slate-500">Loading CampusConnect...</p>
        </div>
      </div>
    );
  }

  if (!store.mode) {
    return (
      <>
        <AuthScreen
          theme={theme}
          onToggleTheme={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
          onEnterPreview={() => {
            store.enterPreview();
            notify('Entered Local Preview Workspace.', 'info');
          }}
          onAuthSuccess={() => {}}
          onNotify={notify}
        />
        <ToastStack toasts={toasts} onDismiss={(id) => setToasts((p) => p.filter((x) => x.id !== id))} />
      </>
    );
  }

  const activeChat = store.chats.find((c) => c.id === activeChatId) || store.chats[0] || null;
  const activeMessages = activeChat ? store.messages[activeChat.id] || [] : [];
  const unreadNotifs = store.notifications.filter((n) => !n.read).length;
  const totalUnreadChats = store.chats.reduce(
    (sum, c) => sum + (store.privateUser.archivedChatIds.includes(c.id) ? 0 : c.unreadCount || 0),
    0
  );

  const selectChat = (chatId: string) => {
    setActiveChatId(chatId);
    store.markChatRead(chatId);
    setMobileChatOpen(true);
  };

  const handleStartCallForPeer = (peer: PublicUser, type: 'audio' | 'video') => {
    setActiveCall({
      peerId: peer.uid,
      peerName: peer.displayName,
      peerAvatar: peer.avatarUrl,
      type,
    });
  };

  const handleStartCallForChat = (type: 'audio' | 'video') => {
    if (!activeChat) return;
    const peerId = activeChat.memberIds.find((id) => id !== store.currentUser.uid) || activeChat.id;
    setActiveCall({
      peerId,
      peerName: activeChat.name,
      peerAvatar: activeChat.avatarUrl,
      type,
    });
  };

  const handleEndCall = (durationSec: number) => {
    if (activeCall) {
      store.addCallRecord({
        callerId: store.currentUser.uid,
        calleeId: activeCall.peerId,
        callerName: store.currentUser.displayName,
        calleeName: activeCall.peerName,
        avatarUrl: activeCall.peerAvatar,
        type: activeCall.type,
        direction: 'outgoing',
        status: 'ended',
        durationSec,
      });
      notify(`Call ended (${activeCall.peerName}).`, 'info');
    }
    setActiveCall(null);
  };

  const showChatWorkspace = nav === 'chats' || nav === 'groups';

  return (
    <div className="h-[100dvh] w-full flex flex-col md:flex-row bg-[#F7F8FA] dark:bg-[#0E1117] overflow-hidden">
      {/* Desktop Left Navigation Rail */}
      <nav
        aria-label="Primary navigation"
        className="hidden md:flex flex-col items-center justify-between w-[72px] py-4 bg-white dark:bg-[#0E1117] border-r border-slate-200 dark:border-slate-800 shrink-0 z-30"
      >
        <div className="flex flex-col items-center gap-4 w-full">
          <button
            type="button"
            onClick={() => setNav('chats')}
            aria-label="CampusConnect Home"
            className="w-10 h-10 rounded-xl bg-[#3B4CCA] text-white flex items-center justify-center shadow-xs hover:bg-[#2F3DA8] transition-colors"
          >
            <Compass className="w-5 h-5" />
          </button>

          <div className="flex flex-col items-center gap-1.5 w-full px-2">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = nav === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => {
                    setNav(item.key);
                    setNotifOpen(false);
                  }}
                  title={item.label}
                  aria-label={item.label}
                  aria-current={active ? 'page' : undefined}
                  className={`relative w-full py-2.5 rounded-xl flex flex-col items-center gap-1 transition-colors ${
                    active
                      ? 'bg-[#EEF0FF] dark:bg-[#1E2438] text-[#3B4CCA] dark:text-[#6E7FF3]'
                      : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#161B22] hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span className="text-[10px] font-medium leading-none">{item.label}</span>
                  {item.key === 'chats' && totalUnreadChats > 0 && (
                    <span className="absolute top-1.5 right-2 w-2 h-2 rounded-full bg-[#3B4CCA] dark:bg-[#6E7FF3]" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setAiOpen((v) => !v);
              setInfoOpen(false);
            }}
            title="Study Assistant"
            aria-label="Toggle Study Assistant"
            className={`p-2.5 rounded-xl transition-colors ${
              aiOpen
                ? 'bg-[#EEF0FF] dark:bg-[#1E2438] text-[#3B4CCA] dark:text-[#6E7FF3]'
                : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-[#161B22]'
            }`}
          >
            <Sparkles className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => setNotifOpen((v) => !v)}
            title="Notifications"
            aria-label="Notifications"
            className="relative p-2.5 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-[#161B22]"
          >
            <Bell className="w-5 h-5" />
            {unreadNotifs > 0 && (
              <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-rose-500" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
            aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
            className="p-2.5 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-[#161B22]"
          >
            {theme === 'light' ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
          </button>
          <button
            type="button"
            onClick={() => setEditProfileOpen(true)}
            aria-label="Open profile"
            className="mt-1"
          >
            <Avatar name={store.currentUser.displayName} src={store.currentUser.avatarUrl} size="sm" presence="online" />
          </button>
        </div>
      </nav>

      {/* Mobile Top Bar (hidden during fullscreen chat) */}
      {!(showChatWorkspace && mobileChatOpen) && (
        <header className="md:hidden h-13 px-4 bg-white dark:bg-[#161B22] border-b border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0 z-20">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-[#3B4CCA] flex items-center justify-center text-white">
              <Compass className="w-4 h-4" />
            </div>
            <span className="font-display font-bold text-base text-slate-900 dark:text-slate-100">
              CampusConnect
            </span>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setNav('discover')}
              aria-label="Discover students"
              className="p-2 rounded-lg text-slate-600 dark:text-slate-300"
            >
              <Compass className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setAiOpen((v) => !v)}
              aria-label="Toggle Study Assistant"
              className="p-2 rounded-lg text-[#3B4CCA] dark:text-[#6E7FF3]"
            >
              <Sparkles className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setNav('settings')}
              aria-label="Open settings"
              className="p-2 rounded-lg text-slate-600 dark:text-slate-300"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </header>
      )}

      {/* Main Content Area */}
      <main className="flex-1 flex min-w-0 min-h-0 overflow-hidden relative">
        {showChatWorkspace && (
          <>
            <div className={`${mobileChatOpen ? 'hidden md:flex' : 'flex'} h-full w-full md:w-auto`}>
              <ConversationList
                title={nav === 'groups' ? 'Groups' : 'Chats'}
                chats={store.chats}
                activeChatId={activeChat?.id || null}
                privateUser={store.privateUser}
                filterMode={nav === 'groups' ? 'groups' : 'chats'}
                onSelectChat={selectChat}
                onCreateGroup={() => setCreateGroupOpen(true)}
              />
            </div>

            <div className={`${mobileChatOpen ? 'flex' : 'hidden md:flex'} flex-1 min-w-0 h-full`}>
              <ChatPanel
                chat={activeChat}
                messages={activeMessages}
                currentUser={store.currentUser}
                users={store.users}
                starredIds={store.privateUser.starredMessageIds}
                blockedIds={store.privateUser.blockedIds}
                wallpaper={wallpaper}
                fontSize={fontSize}
                chatTheme={chatTheme}
                onBackMobile={() => setMobileChatOpen(false)}
                onSendMessage={(payload) =>
                  activeChat ? store.sendMessage(activeChat.id, payload) : Promise.resolve()
                }
                onEditMessage={(msgId, text) => activeChat && store.editMessage(activeChat.id, msgId, text)}
                onDeleteMessage={(msgId, scope) => activeChat && store.deleteMessage(activeChat.id, msgId, scope)}
                onToggleReaction={(msgId, emo) => activeChat && store.toggleReaction(activeChat.id, msgId, emo)}
                onTogglePin={(msgId) => activeChat && store.togglePinMessage(activeChat.id, msgId)}
                onToggleStar={(msgId) => store.toggleStarMessage(msgId)}
                onForwardMessage={(msg) => setForwardMsg(msg)}
                onStartCall={handleStartCallForChat}
                onToggleInfo={() => {
                  setInfoOpen((v) => !v);
                  setAiOpen(false);
                }}
                onOpenAi={() => {
                  setAiOpen(true);
                  setInfoOpen(false);
                }}
                onNotify={notify}
              />
            </div>
          </>
        )}

        {nav === 'calls' && (
          <CallsView
            calls={store.calls}
            users={store.users}
            currentUserId={store.currentUser.uid}
            onStartCall={handleStartCallForPeer}
          />
        )}

        {nav === 'status' && (
          <StatusView
            statuses={store.statuses}
            currentUser={store.currentUser}
            onPostStatus={store.postStatus}
            onViewStatus={store.markStatusViewed}
            onNotify={notify}
          />
        )}

        {nav === 'campus' && (
          <CampusView
            posts={store.posts}
            currentUser={store.currentUser}
            onCreatePost={store.createCommunityPost}
            onToggleLike={store.toggleLikePost}
            onAddComment={store.addCommentToPost}
            onReportPost={(post, reason) =>
              store.submitReport({
                targetType: 'post',
                targetId: post.id,
                targetLabel: post.title,
                reason,
              })
            }
            onNotify={notify}
          />
        )}

        {nav === 'discover' && (
          <DiscoverView
            users={store.users}
            chats={store.chats}
            currentUserId={store.currentUser.uid}
            onStartChat={async (peer) => {
              const room = await store.startDirectChat(peer);
              setNav('chats');
              selectChat(room.id);
            }}
            onStartCall={handleStartCallForPeer}
            onJoinGroup={(chatId) => {
              setNav('groups');
              selectChat(chatId);
            }}
          />
        )}

        {nav === 'settings' && (
          <SettingsView
            mode={store.mode}
            currentUser={store.currentUser}
            privateUser={store.privateUser}
            reports={store.reports}
            theme={theme}
            wallpaper={wallpaper}
            fontSize={fontSize}
            chatTheme={chatTheme}
            onToggleTheme={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
            onChangeWallpaper={setWallpaper}
            onChangeFontSize={setFontSize}
            onChangeChatTheme={setChatTheme}
            onEditProfile={() => setEditProfileOpen(true)}
            onUpdatePrivacy={store.updatePrivacySettings}
            onUpdateNotifications={store.updateNotificationSettings}
            onUpdateReportStatus={store.updateReportStatus}
            onClearLocalData={store.clearLocalData}
            onLogout={store.logout}
            onDeleteAccount={store.deleteAccount}
            onNotify={notify}
          />
        )}

        {/* Right Info Drawer */}
        {infoOpen && activeChat && showChatWorkspace && (
          <div className="fixed inset-0 md:static z-40 md:z-auto flex justify-end bg-black/40 md:bg-transparent">
            <InfoDrawer
              chat={activeChat}
              messages={activeMessages}
              users={store.users}
              currentUser={store.currentUser}
              privateUser={store.privateUser}
              onClose={() => setInfoOpen(false)}
              onToggleMute={() => {
                store.toggleChatFlag('mutedChatIds', activeChat.id);
                notify('Updated mute preference.', 'info');
              }}
              onToggleArchive={() => {
                store.toggleChatFlag('archivedChatIds', activeChat.id);
                notify('Updated archive status.', 'info');
              }}
              onToggleBlock={(uid) => {
                store.toggleBlockUser(uid);
                notify('Updated block list.', 'info');
              }}
              onReport={(reason) => {
                void store.submitReport({
                  targetType: activeChat.type === 'direct' ? 'user' : 'group',
                  targetId: activeChat.id,
                  targetLabel: activeChat.name,
                  reason,
                });
                notify('Report submitted for review.', 'success');
              }}
              onUpdateGroup={(patch) => store.updateGroupSettings(activeChat.id, patch)}
              onNotify={notify}
            />
          </div>
        )}

        {/* Optional Study Assistant Drawer */}
        {aiOpen && (
          <div className="fixed inset-0 md:static z-40 md:z-auto flex justify-end bg-black/40 md:bg-transparent">
            <AiAssistantDrawer
              activeChat={activeChat}
              messages={activeMessages}
              tasks={store.tasks}
              onAddTasks={store.addStudyTasks}
              onToggleTask={store.toggleStudyTask}
              onClose={() => setAiOpen(false)}
            />
          </div>
        )}

        {/* Notifications Popover */}
        {notifOpen && (
          <div className="absolute bottom-4 left-4 z-50 w-80 rounded-2xl bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-700 shadow-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Notifications</h3>
              <button
                type="button"
                onClick={() => {
                  store.markAllNotificationsRead();
                  notify('All notifications marked read.', 'info');
                }}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-[#3B4CCA] dark:text-[#6E7FF3]"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                Mark read
              </button>
            </div>
            <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
              {store.notifications.map((n) => (
                <div key={n.id} className={`px-4 py-3 text-xs ${n.read ? 'opacity-65' : 'bg-[#EEF0FF]/40 dark:bg-[#1E2438]/40'}`}>
                  <p className="font-semibold text-slate-900 dark:text-slate-100">{n.title}</p>
                  <p className="text-slate-500 mt-0.5">{n.body}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* Mobile Bottom Navigation */}
      {!(showChatWorkspace && mobileChatOpen) && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden h-14 bg-white/95 dark:bg-[#161B22]/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 grid grid-cols-5 items-center shrink-0 z-30"
        >
          {NAV_ITEMS.filter((i) => i.mobile).map((item) => {
            const Icon = item.icon;
            const active = nav === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  setNav(item.key);
                  setMobileChatOpen(false);
                }}
                className={`flex flex-col items-center justify-center gap-0.5 py-1.5 ${
                  active ? 'text-[#3B4CCA] dark:text-[#6E7FF3]' : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px] font-medium">{item.label}</span>
              </button>
            );
          })}
        </nav>
      )}

      {/* Modals & Overlays */}
      {createGroupOpen && (
        <CreateGroupModal
          users={store.users}
          currentUserId={store.currentUser.uid}
          onClose={() => setCreateGroupOpen(false)}
          onCreate={async (input) => {
            const created = await store.createGroup(input);
            setNav('groups');
            selectChat(created.id);
            notify(`Group "${created.name}" created.`, 'success');
          }}
        />
      )}

      {forwardMsg && (
        <ForwardModal
          message={forwardMsg}
          chats={store.chats}
          onClose={() => setForwardMsg(null)}
          onForward={(targetChatId) => {
            void store.sendMessage(targetChatId, {
              type: forwardMsg.type,
              text: forwardMsg.text,
              mediaUrl: forwardMsg.mediaUrl,
              mediaName: forwardMsg.mediaName,
              forwardedFrom: forwardMsg.senderName,
            });
            notify('Message forwarded.', 'success');
          }}
        />
      )}

      {(editProfileOpen || store.needsOnboarding) && (
        <ProfileSetupModal
          user={store.currentUser}
          privateData={store.privateUser}
          isOnboarding={store.needsOnboarding}
          onClose={() => setEditProfileOpen(false)}
          onSave={async (pub, priv) => {
            await store.saveProfile(pub, priv);
            notify('Profile updated.', 'success');
          }}
        />
      )}

      {activeCall && (
        <CallOverlay
          peerName={activeCall.peerName}
          peerAvatar={activeCall.peerAvatar}
          type={activeCall.type}
          onEnd={handleEndCall}
        />
      )}

      <ToastStack toasts={toasts} onDismiss={(id) => setToasts((p) => p.filter((x) => x.id !== id))} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <CampusConnectApp />
    </ErrorBoundary>
  );
}
