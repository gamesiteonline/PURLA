import React, { useState } from 'react';
import {
  Bell,
  Compass,
  Flame,
  MessageCircle,
  Moon,
  Phone,
  Radio,
  Search,
  Settings,
  Sun,
  Users,
} from 'lucide-react';
import { PurlaProvider, usePurla, type MainNavSection } from './context/PurlaContext';
import { AuthPortal } from './components/AuthPortal';
import { CallOverlay } from './components/CallOverlay';
import { ChatsWorkspace } from './components/ChatsWorkspace';
import { CommunitiesAndChannels } from './components/CommunitiesAndChannels';
import { ContactsAndCalls } from './components/ContactsAndCalls';
import { GlobalSearchModal, NotificationsDrawer } from './components/GlobalSearchAndNotifications';
import { AvatarView, PurlaWordmark } from './components/PlushPrimitives';
import { SettingsAndPrivacyCenter } from './components/SettingsAndPrivacyCenter';
import { SocialFeedAndExplore } from './components/SocialFeedAndExplore';

function PurlaShell() {
  const {
    user,
    theme,
    toggleTheme,
    activeNav,
    setActiveNav,
    conversations,
    unreadNotifications,
    toastMessage,
    t,
  } = usePurla();

  const totalUnreadChats = conversations.reduce((acc, c) => acc + c.unreadCount, 0);

  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  if (!user) {
    return (
      <>
        <AuthPortal />
        {toastMessage && (
          <div className="fixed bottom-6 right-6 z-50 px-4 py-2.5 rounded-2xl bg-[#321323] text-[#F7E8DC] text-xs font-medium shadow-lg">
            {toastMessage}
          </div>
        )}
      </>
    );
  }

  const navItems: Array<{ id: MainNavSection; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'chats', label: t('nav.chats'), icon: MessageCircle },
    { id: 'feed', label: t('nav.feed'), icon: Flame },
    { id: 'explore', label: t('nav.explore'), icon: Compass },
    { id: 'communities', label: t('nav.communities'), icon: Users },
    { id: 'channels', label: t('nav.channels'), icon: Radio },
    { id: 'contacts', label: t('nav.contacts'), icon: Users },
    { id: 'calls', label: t('nav.calls'), icon: Phone },
    { id: 'settings', label: t('nav.settings'), icon: Settings },
  ];

  const mobileTabs: Array<{ id: MainNavSection; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'chats', label: t('nav.chats'), icon: MessageCircle },
    { id: 'feed', label: t('nav.feed'), icon: Flame },
    { id: 'contacts', label: t('nav.contacts'), icon: Users },
    { id: 'calls', label: t('nav.calls'), icon: Phone },
    { id: 'settings', label: t('nav.settings'), icon: Settings },
  ];

  return (
    <div className="h-screen flex flex-col bg-[#F3E4DA] dark:bg-[#220C18] text-[#321323] dark:text-[#F7E8DC] overflow-hidden plush-nap">
      {/* Compact Velvet Header */}
      <header className="h-14 px-4 sm:px-6 border-b border-[#321323]/12 dark:border-[#F7E8DC]/10 plush-velvet-shell plush-nap flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-6">
          <PurlaWordmark />
          <div className="hidden lg:flex items-center gap-1.5">
            {(
              [
                { id: 'communities', label: t('nav.communities') },
                { id: 'channels', label: t('nav.channels') },
                { id: 'explore', label: t('nav.explore') },
              ] as const
            ).map((q) => (
              <button
                key={q.id}
                onClick={() => setActiveNav(q.id)}
                className={`px-3.5 py-1.5 rounded-2xl text-xs font-semibold plush-btn cursor-pointer whitespace-nowrap ${
                  activeNav === q.id
                    ? 'plush-cushion text-[#C94E83] dark:text-[#F18BA7]'
                    : 'text-[#623D4E] dark:text-[#E3C7D3] hover:text-[#321323] dark:hover:text-[#F7E8DC]'
                }`}
              >
                {q.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => setSearchOpen(true)}
            className="px-3.5 py-1.5 rounded-full plush-felt-inset text-xs text-[#623D4E] dark:text-[#E3C7D3] inline-flex items-center gap-2 cursor-pointer"
          >
            <Search className="w-3.5 h-3.5 text-[#C94E83]" />
            <span className="hidden sm:inline">Search PURLA</span>
          </button>

          <button
            onClick={() => setNotifOpen(true)}
            aria-label="Open notifications"
            className="relative p-2 rounded-full plush-cushion plush-btn cursor-pointer"
          >
            <Bell className="w-4 h-4" />
            {unreadNotifications > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full plush-medallion text-[10px] font-mono-tabular flex items-center justify-center">
                {unreadNotifications}
              </span>
            )}
          </button>

          <button
            onClick={toggleTheme}
            aria-label="Toggle Light or Dark Plush theme"
            className="p-2 rounded-full plush-cushion plush-btn cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            onClick={() => setActiveNav('settings')}
            className="inline-flex items-center gap-2 pl-1 pr-2.5 py-1 rounded-full plush-cushion plush-btn cursor-pointer"
          >
            <AvatarView src={user.avatarUrl} name={user.displayName} size="xs" isOnline />
            <span className="hidden sm:inline text-xs font-semibold truncate max-w-[110px]">{user.displayName}</span>
          </button>
        </div>
      </header>

      {/* Main Content Body: Desktop Left Velvet Rail + Active Workspace */}
      <div className="flex-1 flex min-h-0">
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex w-20 lg:w-56 shrink-0 flex-col justify-between border-r border-[#321323]/12 dark:border-[#F7E8DC]/10 plush-velvet-shell plush-nap p-3"
        >
          <div className="space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveNav(item.id)}
                  className={`w-full px-3.5 py-2.5 rounded-2xl flex items-center justify-center lg:justify-between gap-2 text-sm font-semibold plush-btn cursor-pointer whitespace-nowrap ${
                    active
                      ? 'plush-medallion'
                      : 'text-[#321323] dark:text-[#F7E8DC] hover:bg-white/30 dark:hover:bg-[#321323]/40'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="hidden lg:inline">{item.label}</span>
                  </span>
                  {item.id === 'chats' && totalUnreadChats > 0 && (
                    <span className="hidden lg:inline-flex min-w-[20px] h-[20px] px-1.5 rounded-full bg-white/25 text-white text-[11px] font-mono-tabular items-center justify-center">
                      {totalUnreadChats}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="hidden lg:block p-3.5 rounded-2xl plush-cushion text-xs space-y-1">
            <p className="font-display font-bold text-[#321323] dark:text-[#F7E8DC]">PURLA Privacy First</p>
            <p className="text-[#623D4E] dark:text-[#E3C7D3] leading-relaxed">
              Independent messaging & social space. Zero ad-driven ranking.
            </p>
          </div>
        </nav>

        <main className="flex-1 flex flex-col min-w-0 min-h-0 pb-16 md:pb-0">
          {activeNav === 'chats' && <ChatsWorkspace />}
          {activeNav === 'feed' && <SocialFeedAndExplore initialMode="feed" />}
          {activeNav === 'explore' && <SocialFeedAndExplore initialMode="explore" />}
          {activeNav === 'communities' && <CommunitiesAndChannels mode="communities" />}
          {activeNav === 'channels' && <CommunitiesAndChannels mode="channels" />}
          {activeNav === 'contacts' && <ContactsAndCalls mode="contacts" />}
          {activeNav === 'calls' && <ContactsAndCalls mode="calls" />}
          {activeNav === 'settings' && <SettingsAndPrivacyCenter />}
        </main>
      </div>

      {/* Mobile Bottom Cushion Tab Bar (Thumb Zone) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 px-2 plush-velvet-shell plush-nap border-t border-[#321323]/12 dark:border-[#F7E8DC]/12 grid grid-cols-5 items-center gap-1"
      >
        {mobileTabs.map((item) => {
          const Icon = item.icon;
          const active = activeNav === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveNav(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-2xl text-[10px] font-semibold plush-btn cursor-pointer ${
                active ? 'plush-cushion text-[#C94E83] dark:text-[#F7E8DC]' : 'text-[#623D4E] dark:text-[#E3C7D3]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {searchOpen && <GlobalSearchModal onClose={() => setSearchOpen(false)} />}
      {notifOpen && <NotificationsDrawer onClose={() => setNotifOpen(false)} />}
      <CallOverlay />

      {toastMessage && (
        <div className="fixed bottom-16 md:bottom-6 right-6 z-50 px-4 py-2.5 rounded-2xl bg-[#321323] text-[#F7E8DC] text-xs font-medium shadow-lg">
          {toastMessage}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <PurlaProvider>
      <PurlaShell />
    </PurlaProvider>
  );
}
