import { UserRound, UsersRound, MessageCircle, Images, ArrowLeftRight, Library, Video } from 'lucide-react';
import React from 'react';
import {
  Home,
  Users,
  Sparkles,
  Search,
  CalendarCheck,
  Settings,
  Bot
} from 'lucide-react';

interface SidebarProps {
  activeTab: string;
  onNavigate: (tab: string) => void;
  onOpenAIAssistant: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onNavigate,
  onOpenAIAssistant,
}) => {
  // Each menu item has its own icon and color
  const menuItems = [
    { id: 'home', label: 'Home', icon: Home, tile: 'from-purple-500 to-indigo-600' },
    { id: 'profile', label: 'My Profile', icon: UserRound, tile: 'from-sky-500 to-blue-600' },
    { id: 'friends', label: 'Friends', icon: Users, tile: 'from-emerald-500 to-teal-600' },
    { id: 'groups', label: 'Groups', icon: UsersRound, tile: 'from-amber-500 to-orange-600' },
    { id: 'messages', label: 'Messages', icon: MessageCircle, tile: 'from-pink-500 to-rose-600', badge: '3', badgeColor: 'bg-red-500 text-white' },
    { id: 'ai-tools', label: 'AI Study Tools', icon: Sparkles, tile: 'from-violet-500 to-fuchsia-600', badge: 'New', badgeColor: 'bg-purple-600 text-white' },
    { id: 'search', label: 'Search', icon: Search, tile: 'from-cyan-500 to-blue-500' },
    { id: 'assignments', label: 'Assignments', icon: CalendarCheck, tile: 'from-lime-500 to-green-600' },
    { id: 'reels', label: 'Reels', icon: Video, tile: 'from-pink-500 to-red-600' },
    { id: 'meet', label: 'Meet', icon: UsersRound, tile: 'from-teal-500 to-cyan-600' },
    { id: 'library', label: 'Library', icon: Library, tile: 'from-teal-500 to-cyan-600' },
    { id: 'albums', label: 'Albums', icon: Images, tile: 'from-rose-500 to-pink-600' },
    { id: 'market', label: 'Swapify', icon: ArrowLeftRight, tile: 'from-indigo-500 to-purple-600' },
    { id: 'settings', label: 'Settings', icon: Settings, tile: 'from-slate-500 to-slate-700' },
  ];

  return (
    <aside className="w-56 lg:w-60 shrink-0 flex flex-col justify-between py-4 pr-3">
      {/* Navigation Links */}
      <nav className="space-y-1">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;

          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl font-medium text-sm transition-all duration-150 cursor-pointer text-left ${
                isActive
                  ? 'bg-purple-50 text-purple-700 font-bold shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
              }`}
            >
              <div className="flex items-center gap-3">
                <span className={`w-8 h-8 rounded-xl bg-gradient-to-br ${item.tile} flex items-center justify-center shadow-xs shrink-0 ${isActive ? 'ring-2 ring-white/70' : ''}`}>
                  <Icon className="w-4 h-4 text-white" />
                </span>
                <span>{item.label}</span>
              </div>

              {item.badge && (
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${item.badgeColor}`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* "Your AI Assistant" widget card at bottom of left sidebar */}
      <div className="mt-6 pt-4 border-t border-slate-200/60">
        <div className="bg-gradient-to-br from-indigo-50/90 via-purple-50/70 to-pink-50/50 p-3.5 rounded-2xl border border-purple-100 shadow-xs relative overflow-hidden">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-purple-600 to-indigo-600 flex items-center justify-center text-white shadow-xs">
              <Bot className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-slate-800">Your AI Assistant</h4>
              <p className="text-[10px] text-slate-500">Always here to help</p>
            </div>
          </div>

          <p className="text-[11px] text-slate-600 leading-snug mb-3">
            Ask, search, study, get things done!
          </p>

          <button
            onClick={onOpenAIAssistant}
            className="w-full py-2 px-3 text-xs font-semibold text-white bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 rounded-xl shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer active:scale-98"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Open AI Chat</span>
          </button>
        </div>
      </div>
    </aside>
  );
};
