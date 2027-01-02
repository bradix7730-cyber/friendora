import React, { useEffect, useState } from 'react';
import { Menu, MessageSquare, Settings, X, MessagesSquare, LogOut, Users, Bell, QrCode, ChevronRight, ScanLine } from 'lucide-react';
import { StudyScanner } from './StudyScanner';
import { UserProfile } from '../types';
import { MessagesView } from './MessagesView';
import { NotificationCenter, ThreadRef } from './NotificationCenter';
import { AiKeyCard } from './AiKeyCard';
import { ImageCard } from './ImageCard';
import { StudyFriends } from './StudyFriends';
import { StudyQR } from './StudyQR';
import { api } from '../utils/api';
import { applyTheme } from '../utils/theme';

interface MessengerShellProps {
  user: UserProfile;
  onLogout: () => void;
}

type Tab = 'chats' | 'friends' | 'scan' | 'alerts' | 'menu';

// Alerts tab: new messages, group messages, and friend requests in one list
const AlertsPanel: React.FC<{ onOpen: (t: ThreadRef) => void }> = ({ onOpen }) => {
  const [items, setItems] = useState<{ type: string; id: string; name?: string; from: { name: string } | null; text?: string; unread: number }[]>([]);

  useEffect(() => {
    api<{ items: typeof items }>('GET', '/api/notifications').then((d) => setItems(d.items)).catch(() => undefined);
  }, []);

  return (
    <div className="space-y-3">
      <h2 className="text-xl font-extrabold text-white">Alerts</h2>
      {items.length === 0 ? (
        <p className="text-xs text-slate-500 bg-white/5 rounded-2xl p-4">You are all caught up.</p>
      ) : (
        <div className="space-y-1">
          {items.map((it) => (
            <button
              key={`${it.type}-${it.id}`}
              type="button"
              disabled={it.type === 'request'}
              onClick={() =>
                onOpen(it.type === 'group' ? { kind: 'group', id: it.id, name: it.name ?? 'Room' } : { kind: 'friend', id: it.id, name: it.from?.name ?? 'Friend' })
              }
              className="w-full flex items-center justify-between gap-3 px-3 py-3 rounded-2xl hover:bg-white/5 text-left cursor-pointer disabled:cursor-default"
            >
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-white truncate">
                  {it.type === 'request' ? `${it.from?.name ?? 'Someone'} sent a friend request` : it.type === 'group' ? it.name : it.from?.name}
                </span>
                <span className="block text-[11px] text-slate-400 truncate">
                  {it.type === 'request' ? 'Open Friends to accept' : `${it.type === 'group' && it.from ? `${it.from.name}: ` : ''}${it.text ?? ''}`}
                </span>
              </span>
              <span className="text-[10px] font-bold bg-violet-600 text-white rounded-full px-2 py-0.5 shrink-0">{it.unread}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

// Bottom tabs: Chats, Friends, Alerts, Menu
const TABS: { id: Tab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'chats', label: 'Chats', icon: MessagesSquare },
  { id: 'friends', label: 'Friends', icon: Users },
  { id: 'scan', label: 'Scan', icon: ScanLine },
  { id: 'alerts', label: 'Alerts', icon: Bell },
  { id: 'menu', label: 'Menu', icon: Menu },
];

export const MessengerShell: React.FC<MessengerShellProps> = ({ user, onLogout }) => {
  const [tab, setTab] = useState<Tab>('chats');
  const [openThread, setOpenThread] = useState<ThreadRef | null>(null);
  const [view, setView] = useState<'list' | 'chat'>('list');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const [scanOpen, setScanOpen] = useState(false);

  // StudyHub Chat always uses its own dark look
  useEffect(() => {
    applyTheme('dark');
  }, []);

  // Opening a chat from Friends or Alerts shows the Chats tab with that conversation
  const openChat = (t: ThreadRef) => {
    setOpenThread(t);
    setTab('chats');
  };

  // The bottom bar hides while a conversation is open, so the message box is not covered
  const showNav = !(tab === 'chats' && view === 'chat');

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col">
      <header className="sticky top-0 z-30 flex items-center justify-between gap-2 px-3 py-2.5 border-b border-white/10 bg-slate-950/95 backdrop-blur">
        <div className="flex items-center gap-2 min-w-0">
          <button type="button" onClick={() => setDrawerOpen(true)} aria-label="Open menu" className="p-2 rounded-xl text-slate-200 bg-white/5 hover:bg-white/10 cursor-pointer">
            <Menu className="w-5 h-5" />
          </button>
          <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shrink-0">
            <MessageSquare className="w-4 h-4 text-white" />
          </span>
          <span className="text-base font-extrabold text-white whitespace-nowrap">
            StudyHub <span className="text-violet-400">Chat</span>
          </span>
        </div>
        <NotificationCenter onOpen={openChat} />
      </header>

      <main className={`flex-1 p-3 ${showNav ? 'pb-24' : ''}`}>
        <div className="max-w-2xl mx-auto">
          {tab === 'chats' && (
            <MessagesView
              currentUser={user}
              openThread={openThread}
              onOpened={() => setOpenThread(null)}
              mobileView={view}
              onChatOpen={() => setView('chat')}
              onBack={() => setView('list')}
            />
          )}
          {tab === 'friends' && <StudyFriends onOpenChat={openChat} onShowQR={() => setQrOpen(true)} onScan={() => setScanOpen(true)} />}
          {tab === 'alerts' && <AlertsPanel onOpen={openChat} />}
          {tab === 'menu' && (
            <div className="space-y-4">
              <h2 className="text-xl font-extrabold text-white">Menu</h2>
              <div className="rounded-2xl bg-white/5 divide-y divide-white/10 overflow-hidden">
                <button type="button" onClick={() => setQrOpen(true)} className="w-full flex items-center justify-between px-4 py-3.5 text-left text-white cursor-pointer hover:bg-white/5">
                  <span className="flex items-center gap-3"><QrCode className="w-5 h-5 text-violet-400" /> My QR code</span>
                  <ChevronRight className="w-4 h-4 text-slate-500" />
                </button>
                <button type="button" onClick={() => setTab('friends')} className="w-full flex items-center justify-between px-4 py-3.5 text-left text-white cursor-pointer hover:bg-white/5">
                  <span className="flex items-center gap-3"><Users className="w-5 h-5 text-violet-400" /> Friends</span>
                  <ChevronRight className="w-4 h-4 text-slate-500" />
                </button>
                <button type="button" onClick={() => setSettingsOpen(true)} className="w-full flex items-center justify-between px-4 py-3.5 text-left text-white cursor-pointer hover:bg-white/5">
                  <span className="flex items-center gap-3"><Settings className="w-5 h-5 text-violet-400" /> Settings</span>
                  <ChevronRight className="w-4 h-4 text-slate-500" />
                </button>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Bottom tabs */}
      {showNav && (
        <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-white/10 bg-slate-950/95 backdrop-blur pb-[env(safe-area-inset-bottom,0px)]">
          <div className="max-w-2xl mx-auto grid grid-cols-5">
            {TABS.map((t) => {
              const Icon = t.icon;
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    // Scan opens the camera over the screen, and does not change the tab
                    if (t.id === 'scan') {
                      setScanOpen(true);
                      return;
                    }
                    setTab(t.id);
                    if (t.id === 'chats') setView('list');
                  }}
                  className={`flex flex-col items-center gap-0.5 py-2.5 cursor-pointer ${active ? 'text-violet-400' : 'text-slate-400'}`}
                >
                  <span className={`px-4 py-1 rounded-full ${active ? 'bg-violet-500/20' : ''}`}>
                    <Icon className="w-5 h-5" />
                  </span>
                  <span className="text-[11px] font-semibold">{t.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      )}

      {/* Three-line menu drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50">
          <div className="absolute inset-0 bg-black/60" onClick={() => setDrawerOpen(false)} />
          <div className="absolute left-0 top-0 bottom-0 w-72 max-w-[80vw] bg-slate-900 p-4 shadow-2xl flex flex-col">
            <div className="flex items-center justify-between pb-4">
              <span className="text-sm font-bold text-white">Menu</span>
              <button type="button" onClick={() => setDrawerOpen(false)} aria-label="Close menu" className="text-slate-300 cursor-pointer"><X className="w-5 h-5" /></button>
            </div>
            <button type="button" onClick={() => { setTab('chats'); setDrawerOpen(false); }} className="flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-semibold text-white bg-white/10 cursor-pointer">
              <MessagesSquare className="w-5 h-5 text-violet-400" /> Chats
            </button>
            <button type="button" onClick={() => { setQrOpen(true); setDrawerOpen(false); }} className="flex items-center gap-3 px-3 py-3 mt-1 rounded-xl text-sm font-semibold text-slate-200 hover:bg-white/10 cursor-pointer">
              <QrCode className="w-5 h-5 text-violet-400" /> My QR code
            </button>
            <button type="button" onClick={() => { setSettingsOpen(true); setDrawerOpen(false); }} className="flex items-center gap-3 px-3 py-3 mt-1 rounded-xl text-sm font-semibold text-slate-200 hover:bg-white/10 cursor-pointer">
              <Settings className="w-5 h-5 text-violet-400" /> Settings
            </button>
          </div>
        </div>
      )}

      {/* Scan a StudyHub QR code with the camera */}
      {scanOpen && <StudyScanner onClose={() => setScanOpen(false)} onOpenChat={openChat} />}

      {/* My QR code */}
      {qrOpen && <StudyQR onClose={() => setQrOpen(false)} />}

      {/* Settings: AI key and log out live here */}
      {settingsOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950 overflow-y-auto">
          <div className="max-w-2xl mx-auto p-4 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-white">Settings</h2>
              <button type="button" onClick={() => setSettingsOpen(false)} aria-label="Close settings" className="text-slate-300 cursor-pointer"><X className="w-5 h-5" /></button>
            </div>
            <AiKeyCard />
            <ImageCard />
            <div className="bg-white rounded-2xl p-4 shadow-xs border border-slate-200/70">
              <p className="text-xs text-slate-500 mb-3">Signed in as {user.name}</p>
              <button type="button" onClick={onLogout} className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-bold text-rose-600 bg-rose-50 cursor-pointer">
                <LogOut className="w-4 h-4" /> Log out
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
