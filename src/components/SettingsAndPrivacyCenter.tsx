import React, { useEffect, useState } from 'react';
import {
  Accessibility,
  Bell,
  Database,
  Download,
  Eye,
  FileText,
  Globe,
  HardDrive,
  HelpCircle,
  Info,
  Laptop,
  Lock,
  LogOut,
  MessageSquare,
  Palette,
  Shield,
  Trash2,
  User,
  UserX,
  Wifi,
} from 'lucide-react';
import type { StorageBreakdown, UserSessionInfo } from '../../packages/shared-types';
import { formatBytes, formatRelativeTime } from '../../packages/shared-utils';
import { usePurla } from '../context/PurlaContext';
import { AvatarView, PlushButton } from './PlushPrimitives';

const SETTINGS_CATEGORIES = [
  { id: 'profile', label: 'Profile', icon: User },
  { id: 'account', label: 'Account', icon: Shield },
  { id: 'privacy', label: 'Privacy', icon: Eye },
  { id: 'security', label: 'Security', icon: Lock },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'appearance', label: 'Appearance', icon: Palette },
  { id: 'language', label: 'Language', icon: Globe },
  { id: 'chats', label: 'Chats', icon: MessageSquare },
  { id: 'storage', label: 'Storage', icon: HardDrive },
  { id: 'data_usage', label: 'Data usage', icon: Wifi },
  { id: 'devices', label: 'Linked devices', icon: Laptop },
  { id: 'accessibility', label: 'Accessibility', icon: Accessibility },
  { id: 'contacts', label: 'Contacts', icon: User },
  { id: 'blocked', label: 'Blocked accounts', icon: UserX },
  { id: 'help', label: 'Help & support', icon: HelpCircle },
  { id: 'terms', label: 'Terms of service', icon: FileText },
  { id: 'privacy_policy', label: 'Privacy policy', icon: Database },
  { id: 'about', label: 'About PURLA', icon: Info },
  { id: 'report', label: 'Report a problem', icon: Shield },
  { id: 'delete', label: 'Delete account', icon: Trash2 },
] as const;

type SettingsTabId = (typeof SETTINGS_CATEGORIES)[number]['id'];

export function SettingsAndPrivacyCenter() {
  const {
    api,
    user,
    setUser,
    privacy,
    preferences,
    theme,
    plushTexture,
    toggleTheme,
    updatePrivacyState,
    updatePreferencesState,
    logout,
    setActiveNav,
    showToast,
  } = usePurla();

  const [tab, setTab] = useState<SettingsTabId>('profile');

  // Profile fields
  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [about, setAbout] = useState(user?.about || '');
  const [location, setLocation] = useState(user?.location || '');
  const [website, setWebsite] = useState(user?.website || '');
  const [occupation, setOccupation] = useState(user?.occupation || '');
  const [interestsText, setInterestsText] = useState((user?.interests || []).join(', '));

  // Sessions & Storage
  const [sessions, setSessions] = useState<UserSessionInfo[]>([]);
  const [storage, setStorage] = useState<StorageBreakdown | null>(null);

  // Security password change
  const [curPass, setCurPass] = useState('');
  const [newPass, setNewPass] = useState('');

  // Problem report
  const [bugDetails, setBugDetails] = useState('');

  // Account deletion
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteReason, setDeleteReason] = useState('');
  const [deletionResult, setDeletionResult] = useState<string | null>(null);

  useEffect(() => {
    if (tab === 'devices' || tab === 'security') {
      api.listSessions().then((r) => setSessions(r.sessions)).catch(() => {});
    }
    if (tab === 'storage') {
      api.getStorageUsage().then(setStorage).catch(() => {});
    }
  }, [tab, api]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.updateProfile({
        displayName,
        bio,
        about,
        location: location || null,
        website: website || null,
        occupation: occupation || null,
        interests: interestsText
          .split(',')
          .map((s) => s.trim().toLowerCase())
          .filter(Boolean),
      });
      setUser(res.user);
      showToast('Profile saved');
    } catch (err: any) {
      showToast(err?.message || 'Could not update profile');
    }
  };

  const handleExportData = async () => {
    try {
      const data = await api.exportMyData();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `purla-data-export-${user?.username || 'account'}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('Personal data archive downloaded');
    } catch (err: any) {
      showToast(err?.message || 'Export failed');
    }
  };

  return (
    <div className="flex-1 flex flex-col md:flex-row min-h-0 overflow-hidden">
      {/* 20-Category Settings Sidebar */}
      <aside className="w-full md:w-64 lg:w-72 shrink-0 border-b md:border-b-0 md:border-r border-[#321323]/12 dark:border-[#F7E8DC]/10 plush-velvet-shell plush-nap overflow-y-auto p-3 flex md:flex-col gap-1.5 overflow-x-auto">
        {SETTINGS_CATEGORIES.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={`px-3.5 py-2.5 rounded-2xl text-xs font-semibold flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer plush-btn ${
                active
                  ? 'plush-medallion'
                  : item.id === 'delete'
                  ? 'text-[#DF6698] hover:bg-[#C93B52]/15'
                  : 'text-[#321323] dark:text-[#E3C7D3] hover:bg-white/25 dark:hover:bg-[#321323]/45'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </aside>

      {/* Active Settings Pane */}
      <section className="flex-1 overflow-y-auto p-5 sm:p-8">
        <div className="max-w-3xl space-y-6">
          {tab === 'profile' && (
            <form onSubmit={handleSaveProfile} className="plush-surface rounded-3xl p-6 space-y-4">
              <div className="flex items-center gap-4">
                <AvatarView src={user?.avatarUrl} name={user?.displayName || 'PURLA'} size="lg" verified={user?.verified} />
                <div>
                  <h2 className="font-display font-bold text-xl">{user?.displayName}</h2>
                  <p className="text-xs text-[#8C6D7B]">
                    @{user?.username} · Joined {user ? new Date(user.joinedAt).toLocaleDateString() : ''}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block space-y-1">
                  <span className="text-xs font-medium">Display name</span>
                  <input
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="w-full rounded-xl px-3.5 py-2 text-sm plush-felt-inset text-[#321323] dark:text-[#F7E8DC] outline-none"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-medium">Occupation</span>
                  <input
                    value={occupation}
                    onChange={(e) => setOccupation(e.target.value)}
                    className="w-full rounded-xl px-3.5 py-2 text-sm plush-felt-inset text-[#321323] dark:text-[#F7E8DC] outline-none"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-medium">Location (optional)</span>
                  <input
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="w-full rounded-xl px-3.5 py-2 text-sm plush-felt-inset text-[#321323] dark:text-[#F7E8DC] outline-none"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-medium">Website (https://)</span>
                  <input
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                    className="w-full rounded-xl px-3.5 py-2 text-sm plush-felt-inset text-[#321323] dark:text-[#F7E8DC] outline-none"
                  />
                </label>
              </div>

              <label className="block space-y-1">
                <span className="text-xs font-medium">Bio</span>
                <input
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  className="w-full rounded-xl px-3.5 py-2 text-sm plush-felt-inset text-[#321323] dark:text-[#F7E8DC] outline-none"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-medium">About</span>
                <textarea
                  rows={3}
                  value={about}
                  onChange={(e) => setAbout(e.target.value)}
                  className="w-full rounded-xl px-3.5 py-2 text-sm plush-felt-inset text-[#321323] dark:text-[#F7E8DC] outline-none"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-medium">Interests (comma-separated, used for optional discovery)</span>
                <input
                  value={interestsText}
                  onChange={(e) => setInterestsText(e.target.value)}
                  className="w-full rounded-xl px-3.5 py-2 text-sm plush-felt-inset text-[#321323] dark:text-[#F7E8DC] outline-none"
                />
              </label>

              <div className="flex justify-end">
                <PlushButton type="submit">Save Profile</PlushButton>
              </div>
            </form>
          )}

          {tab === 'account' && (
            <div className="plush-surface rounded-3xl p-6 space-y-5">
              <h2 className="font-display font-bold text-xl">Account & Personal Data Rights</h2>
              <p className="text-sm text-[#684A58] dark:text-[#D4B7C3]">
                Download a complete copy of your PURLA account profile, settings, authored messages, and posts in open JSON format.
              </p>
              <div className="flex flex-wrap gap-3">
                <PlushButton onClick={handleExportData}>
                  <Download className="w-4 h-4" /> Export My Data (JSON)
                </PlushButton>
                <PlushButton variant="secondary" onClick={logout}>
                  <LogOut className="w-4 h-4" /> Sign out of this session
                </PlushButton>
              </div>
            </div>
          )}

          {tab === 'privacy' && privacy && (
            <div className="plush-surface rounded-3xl p-6 space-y-5">
              <h2 className="font-display font-bold text-xl">Privacy Center</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                {(
                  [
                    { key: 'profileVisibility', label: 'Profile visibility', opts: ['everyone', 'contacts', 'followers', 'nobody'] },
                    { key: 'avatarVisibility', label: 'Profile photo visibility', opts: ['everyone', 'contacts', 'followers', 'nobody'] },
                    { key: 'onlineStatusVisibility', label: 'Online status visibility', opts: ['everyone', 'contacts', 'followers', 'nobody'] },
                    { key: 'lastSeenVisibility', label: 'Last seen visibility', opts: ['everyone', 'contacts', 'followers', 'nobody'] },
                    { key: 'whoCanMessage', label: 'Who can start a message', opts: ['everyone', 'contacts', 'followers'] },
                    { key: 'whoCanAddToGroups', label: 'Who can add me to groups', opts: ['everyone', 'contacts'] },
                    { key: 'whoCanCall', label: 'Who can call me', opts: ['everyone', 'contacts', 'nobody'] },
                    { key: 'postDefaultVisibility', label: 'Default post audience', opts: ['public', 'followers', 'contacts'] },
                  ] as const
                ).map((field) => (
                  <label key={field.key} className="block space-y-1">
                    <span className="text-xs font-medium text-[#684A58] dark:text-[#D4B7C3]">{field.label}</span>
                    <select
                      value={String(privacy[field.key])}
                      onChange={(e) => updatePrivacyState({ [field.key]: e.target.value })}
                      className="w-full rounded-xl px-3 py-2 text-sm plush-felt-inset text-[#321323] dark:text-[#F7E8DC] outline-none"
                    >
                      {field.opts.map((o) => (
                        <option key={o} value={o}>
                          {o}
                        </option>
                      ))}
                    </select>
                  </label>
                ))}
              </div>

              <div className="space-y-3 pt-2 border-t border-[#321323]/10">
                {(
                  [
                    { key: 'readReceipts', label: 'Send read receipts in conversations' },
                    { key: 'typingIndicators', label: 'Show typing indicators' },
                    { key: 'searchableByUsername', label: 'Allow finding my profile by @username' },
                    { key: 'allowProfileSharing', label: 'Allow sharing my profile link & QR code' },
                    { key: 'personalizedRecommendations', label: 'Personalized feed discovery based on interests' },
                    { key: 'privateNotificationPreviews', label: 'Hide message contents in push/alert previews' },
                  ] as const
                ).map((toggle) => (
                  <label key={toggle.key} className="flex items-center justify-between gap-4 cursor-pointer">
                    <span className="text-sm">{toggle.label}</span>
                    <input
                      type="checkbox"
                      checked={Boolean(privacy[toggle.key])}
                      onChange={(e) => updatePrivacyState({ [toggle.key]: e.target.checked })}
                      className="w-4 h-4 accent-[#C94E83]"
                    />
                  </label>
                ))}
              </div>
            </div>
          )}

          {tab === 'security' && preferences && (
            <div className="plush-surface rounded-3xl p-6 space-y-6">
              <h2 className="font-display font-bold text-xl">Security Center</h2>
              <div className="space-y-3">
                <label className="flex items-center justify-between cursor-pointer">
                  <span className="text-sm">Two-step verification protection</span>
                  <input
                    type="checkbox"
                    checked={preferences.twoFactorEnabled}
                    onChange={(e) => updatePreferencesState({ twoFactorEnabled: e.target.checked })}
                    className="w-4 h-4 accent-[#C94E83]"
                  />
                </label>
                <label className="flex items-center justify-between cursor-pointer">
                  <span className="text-sm">Biometric unlock (supported devices)</span>
                  <input
                    type="checkbox"
                    checked={preferences.biometricUnlock}
                    onChange={(e) => updatePreferencesState({ biometricUnlock: e.target.checked })}
                    className="w-4 h-4 accent-[#C94E83]"
                  />
                </label>
                <label className="flex items-center justify-between cursor-pointer">
                  <span className="text-sm">Login alerts for new sessions</span>
                  <input
                    type="checkbox"
                    checked={preferences.loginAlerts}
                    onChange={(e) => updatePreferencesState({ loginAlerts: e.target.checked })}
                    className="w-4 h-4 accent-[#C94E83]"
                  />
                </label>
              </div>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  try {
                    await api.changePassword(curPass, newPass);
                    setCurPass('');
                    setNewPass('');
                    showToast('Password updated');
                  } catch (err: any) {
                    showToast(err?.message || 'Password change failed');
                  }
                }}
                className="pt-4 border-t border-[#321323]/10 space-y-3"
              >
                <h3 className="font-display font-semibold text-base">Change Password</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    required
                    type="password"
                    value={curPass}
                    onChange={(e) => setCurPass(e.target.value)}
                    placeholder="Current password"
                    className="rounded-xl px-3.5 py-2 text-sm plush-felt-inset text-[#321323] dark:text-[#F7E8DC] outline-none"
                  />
                  <input
                    required
                    type="password"
                    minLength={8}
                    value={newPass}
                    onChange={(e) => setNewPass(e.target.value)}
                    placeholder="New password (8+ chars)"
                    className="rounded-xl px-3.5 py-2 text-sm plush-felt-inset text-[#321323] dark:text-[#F7E8DC] outline-none"
                  />
                </div>
                <PlushButton type="submit" size="sm">
                  Update Password
                </PlushButton>
              </form>
            </div>
          )}

          {tab === 'notifications' && preferences && (
            <div className="plush-surface rounded-3xl p-6 space-y-4">
              <h2 className="font-display font-bold text-xl">Notification Preferences</h2>
              {(
                [
                  { key: 'notifyMessages', label: 'New message alerts' },
                  { key: 'notifyCalls', label: 'Incoming call alerts' },
                  { key: 'notifySocial', label: 'Followers, comments, and community activity' },
                  { key: 'notifySecurity', label: 'Security & sign-in alerts' },
                  { key: 'notificationSound', label: 'Notification sounds' },
                  { key: 'notificationVibration', label: 'Vibration (mobile devices)' },
                  { key: 'quietHoursEnabled', label: 'Quiet hours (pause non-urgent notifications)' },
                ] as const
              ).map((item) => (
                <label key={item.key} className="flex items-center justify-between cursor-pointer text-sm">
                  <span>{item.label}</span>
                  <input
                    type="checkbox"
                    checked={Boolean(preferences[item.key])}
                    onChange={(e) => updatePreferencesState({ [item.key]: e.target.checked })}
                    className="w-4 h-4 accent-[#C94E83]"
                  />
                </label>
              ))}
              {preferences.quietHoursEnabled && (
                <div className="flex items-center gap-3 pt-2 text-xs">
                  <label className="space-y-1">
                    <span>Start</span>
                    <input
                      type="time"
                      value={preferences.quietHoursStart}
                      onChange={(e) => updatePreferencesState({ quietHoursStart: e.target.value })}
                      className="block rounded-xl px-3 py-1.5 plush-felt-inset text-[#321323] dark:text-[#F7E8DC] outline-none"
                    />
                  </label>
                  <label className="space-y-1">
                    <span>End</span>
                    <input
                      type="time"
                      value={preferences.quietHoursEnd}
                      onChange={(e) => updatePreferencesState({ quietHoursEnd: e.target.value })}
                      className="block rounded-xl px-3 py-1.5 plush-felt-inset text-[#321323] dark:text-[#F7E8DC] outline-none"
                    />
                  </label>
                </div>
              )}
            </div>
          )}

          {tab === 'appearance' && (
            <div className="plush-surface rounded-3xl p-6 space-y-5">
              <h2 className="font-display font-bold text-xl">Appearance & Plush Theme</h2>
              <p className="text-sm text-[#623D4E] dark:text-[#E3C7D3]">
                Switch between Light Plush (Champagne Cream & Dusty Rose) and Dark Plush (Deep Plum & Raspberry Velvet).
              </p>
              <div className="flex flex-wrap gap-3">
                <PlushButton variant={theme === 'light' ? 'primary' : 'secondary'} onClick={() => theme === 'dark' && toggleTheme()}>
                  Light Plush Theme
                </PlushButton>
                <PlushButton variant={theme === 'dark' ? 'primary' : 'secondary'} onClick={() => theme === 'light' && toggleTheme()}>
                  Dark Plush Theme
                </PlushButton>
              </div>
              <label className="flex items-center justify-between pt-4 border-t border-[#321323]/10 dark:border-[#F7E8DC]/10 cursor-pointer">
                <div>
                  <span className="text-sm font-semibold block">Plush Velvet Texture</span>
                  <span className="text-xs text-[#886173] dark:text-[#B994A6]">
                    Enable woven velvet micro-fiber nap, stitched grain, and cushioned depth
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={plushTexture}
                  onChange={(e) => updatePreferencesState({ plushTexture: e.target.checked })}
                  className="w-4 h-4 accent-[#C94E83]"
                />
              </label>
            </div>
          )}

          {tab === 'language' && preferences && (
            <div className="plush-surface rounded-3xl p-6 space-y-4">
              <h2 className="font-display font-bold text-xl">Language</h2>
              <p className="text-xs text-[#684A58] dark:text-[#D4B7C3]">
                Choose your interface language. PURLA ships with English and Swahili (Kiswahili) translation packs.
              </p>
              <div className="flex gap-3">
                <PlushButton
                  variant={preferences.language === 'en' ? 'primary' : 'secondary'}
                  onClick={() => updatePreferencesState({ language: 'en' })}
                >
                  English
                </PlushButton>
                <PlushButton
                  variant={preferences.language === 'sw' ? 'primary' : 'secondary'}
                  onClick={() => updatePreferencesState({ language: 'sw' })}
                >
                  Kiswahili (Swahili)
                </PlushButton>
              </div>
            </div>
          )}

          {tab === 'chats' && preferences && (
            <div className="plush-surface rounded-3xl p-6 space-y-4">
              <h2 className="font-display font-bold text-xl">Chat Preferences</h2>
              <label className="flex items-center justify-between text-sm cursor-pointer">
                <span>Press Enter to send messages</span>
                <input
                  type="checkbox"
                  checked={preferences.enterToSend}
                  onChange={(e) => updatePreferencesState({ enterToSend: e.target.checked })}
                  className="w-4 h-4 accent-[#C94E83]"
                />
              </label>
            </div>
          )}

          {tab === 'storage' && (
            <div className="plush-surface rounded-3xl p-6 space-y-5">
              <h2 className="font-display font-bold text-xl">Storage Manager</h2>
              {!storage ? (
                <p className="text-xs text-[#8C6D7B]">Calculating storage usage...</p>
              ) : (
                <>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Used space</span>
                      <span className="font-mono-tabular">
                        {formatBytes(storage.totalBytes)} / {formatBytes(storage.quotaBytes)}
                      </span>
                    </div>
                    <div className="h-2.5 rounded-full bg-[#F2EAE4] dark:bg-[#160A11] overflow-hidden">
                      <div
                        className="h-full bg-[#C94E83]"
                        style={{ width: `${Math.min(100, (storage.totalBytes / storage.quotaBytes) * 100)}%` }}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <div className="p-3 rounded-2xl plush-felt-inset">
                      <p className="text-[#8C6D7B]">Images</p>
                      <p className="font-mono-tabular font-bold text-sm mt-1">{formatBytes(storage.imagesBytes)}</p>
                    </div>
                    <div className="p-3 rounded-2xl plush-felt-inset">
                      <p className="text-[#8C6D7B]">Videos</p>
                      <p className="font-mono-tabular font-bold text-sm mt-1">{formatBytes(storage.videosBytes)}</p>
                    </div>
                    <div className="p-3 rounded-2xl plush-felt-inset">
                      <p className="text-[#8C6D7B]">Audio & Voice</p>
                      <p className="font-mono-tabular font-bold text-sm mt-1">{formatBytes(storage.audioBytes)}</p>
                    </div>
                    <div className="p-3 rounded-2xl plush-felt-inset">
                      <p className="text-[#8C6D7B]">Documents</p>
                      <p className="font-mono-tabular font-bold text-sm mt-1">{formatBytes(storage.documentsBytes)}</p>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <h3 className="text-xs font-semibold text-[#8C6D7B]">Stored Files ({storage.files.length})</h3>
                    {storage.files.length === 0 ? (
                      <p className="text-xs text-[#8C6D7B]">No uploaded files stored yet.</p>
                    ) : (
                      <div className="divide-y divide-[#321323]/8">
                        {storage.files.map((f) => (
                          <div key={f.id} className="py-2.5 flex items-center justify-between text-xs gap-3">
                            <div className="truncate">
                              <p className="font-medium truncate">{f.fileName}</p>
                              <p className="text-[#8C6D7B] font-mono-tabular">
                                {f.kind} · {formatBytes(f.sizeBytes)}
                              </p>
                            </div>
                            <PlushButton
                              size="sm"
                              variant="danger"
                              onClick={async () => {
                                await api.deleteAttachment(f.id);
                                api.getStorageUsage().then(setStorage);
                                showToast('File permanently deleted');
                              }}
                            >
                              Delete
                            </PlushButton>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          )}

          {tab === 'data_usage' && preferences && (
            <div className="plush-surface rounded-3xl p-6 space-y-4">
              <h2 className="font-display font-bold text-xl">Data Usage & Media Auto-Download</h2>
              <label className="flex items-center justify-between text-sm cursor-pointer">
                <span>Auto-download media on Wi-Fi</span>
                <input
                  type="checkbox"
                  checked={preferences.autoDownloadWifi}
                  onChange={(e) => updatePreferencesState({ autoDownloadWifi: e.target.checked })}
                  className="w-4 h-4 accent-[#C94E83]"
                />
              </label>
              <label className="flex items-center justify-between text-sm cursor-pointer">
                <span>Auto-download media on cellular networks</span>
                <input
                  type="checkbox"
                  checked={preferences.autoDownloadCellular}
                  onChange={(e) => updatePreferencesState({ autoDownloadCellular: e.target.checked })}
                  className="w-4 h-4 accent-[#C94E83]"
                />
              </label>
            </div>
          )}

          {tab === 'devices' && (
            <div className="plush-surface rounded-3xl p-6 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-display font-bold text-xl">Linked Devices & Active Sessions</h2>
                <PlushButton
                  size="sm"
                  variant="secondary"
                  onClick={async () => {
                    await api.revokeOtherSessions();
                    api.listSessions().then((r) => setSessions(r.sessions));
                    showToast('Signed out from all other devices');
                  }}
                >
                  Log out other devices
                </PlushButton>
              </div>

              <div className="divide-y divide-[#321323]/8">
                {sessions.map((s) => (
                  <div key={s.id} className="py-3 flex items-center justify-between gap-3 text-sm">
                    <div>
                      <p className="font-semibold">
                        {s.deviceName} {s.isCurrent ? '(This session)' : ''}
                      </p>
                      <p className="text-xs text-[#8C6D7B]">
                        {s.platform} · Last active {formatRelativeTime(s.lastActiveAt)}
                      </p>
                    </div>
                    {!s.isCurrent && (
                      <PlushButton
                        size="sm"
                        variant="secondary"
                        onClick={async () => {
                          await api.revokeSession(s.id);
                          api.listSessions().then((r) => setSessions(r.sessions));
                        }}
                      >
                        Revoke
                      </PlushButton>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'accessibility' && preferences && (
            <div className="plush-surface rounded-3xl p-6 space-y-4">
              <h2 className="font-display font-bold text-xl">Accessibility</h2>
              <label className="block space-y-1 text-sm">
                <span className="text-xs font-medium">Text size</span>
                <select
                  value={preferences.textScale}
                  onChange={(e) => updatePreferencesState({ textScale: e.target.value as any })}
                  className="w-full rounded-xl px-3 py-2 plush-felt-inset text-[#321323] dark:text-[#F7E8DC] outline-none"
                >
                  <option value="normal">Standard</option>
                  <option value="large">Large</option>
                  <option value="xlarge">Extra Large</option>
                </select>
              </label>
              <label className="flex items-center justify-between text-sm cursor-pointer">
                <span>Reduced motion</span>
                <input
                  type="checkbox"
                  checked={preferences.reducedMotion}
                  onChange={(e) => updatePreferencesState({ reducedMotion: e.target.checked })}
                  className="w-4 h-4 accent-[#C94E83]"
                />
              </label>
              <label className="flex items-center justify-between text-sm cursor-pointer">
                <span>High contrast borders</span>
                <input
                  type="checkbox"
                  checked={preferences.highContrast}
                  onChange={(e) => updatePreferencesState({ highContrast: e.target.checked })}
                  className="w-4 h-4 accent-[#C94E83]"
                />
              </label>
            </div>
          )}

          {(tab === 'contacts' || tab === 'blocked') && (
            <div className="plush-surface rounded-3xl p-6 space-y-3">
              <h2 className="font-display font-bold text-xl">{tab === 'contacts' ? 'Contacts Management' : 'Blocked Accounts'}</h2>
              <p className="text-sm text-[#684A58] dark:text-[#D4B7C3]">
                View, add, unblock, and share QR codes from your Contacts center.
              </p>
              <PlushButton onClick={() => setActiveNav('contacts')}>Open Contacts Manager</PlushButton>
            </div>
          )}

          {tab === 'help' && (
            <div className="plush-surface rounded-3xl p-6 space-y-3 text-sm leading-relaxed">
              <h2 className="font-display font-bold text-xl">Help & Support</h2>
              <p>Need assistance with messaging, calling permissions, or privacy controls?</p>
              <ul className="list-disc pl-5 space-y-1 text-[#684A58] dark:text-[#D4B7C3]">
                <li>Voice & video calls require browser or Android microphone and camera permissions.</li>
                <li>Messages composed offline stay queued in your browser session and retry automatically when reconnected.</li>
                <li>Check the Privacy Center tab anytime to restrict who can find, call, or message your account.</li>
              </ul>
            </div>
          )}

          {tab === 'terms' && (
            <div className="plush-surface rounded-3xl p-6 space-y-3 text-sm leading-relaxed">
              <h2 className="font-display font-bold text-xl">PURLA Terms of Service</h2>
              <p className="text-[#684A58] dark:text-[#D4B7C3]">
                You retain ownership of the messages, media, and stories you share on PURLA. Automated spam, impersonation, harassment, and non-consensual sharing are prohibited and subject to community moderation and account suspension.
              </p>
            </div>
          )}

          {tab === 'privacy_policy' && (
            <div className="plush-surface rounded-3xl p-6 space-y-3 text-sm leading-relaxed">
              <h2 className="font-display font-bold text-xl">PURLA Privacy Policy</h2>
              <p className="text-[#684A58] dark:text-[#D4B7C3]">
                PURLA collects only the information needed to operate your account: your email, username, profile details you choose to publish, active session metadata, and messages or media you transmit. We never sell personal data, never collect background GPS location, and enforce privacy visibility rules on the server. Encrypted disaster-recovery backups expire automatically within 30 days after account deletion.
              </p>
            </div>
          )}

          {tab === 'about' && (
            <div className="plush-surface rounded-3xl p-6 space-y-4">
              <h2 className="font-display font-bold text-xl">About PURLA</h2>
              <p className="text-sm text-[#684A58] dark:text-[#D4B7C3]">
                PURLA — Connection, with a softer touch. Built as a dual-platform (Web + Native Expo Android) social communication platform with transparent ranking and complete data ownership.
              </p>
              <a
                href="/api/source-archive"
                download="PURLA-SOURCE.zip"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#C94E83] text-white text-sm font-medium"
              >
                <Download className="w-4 h-4" /> Download PURLA-SOURCE.zip
              </a>
            </div>
          )}

          {tab === 'report' && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!bugDetails.trim()) return;
                await api.submitReport({
                  targetType: 'post',
                  targetId: 'platform_feedback',
                  reason: 'other',
                  details: bugDetails,
                });
                setBugDetails('');
                showToast('Problem report submitted');
              }}
              className="plush-surface rounded-3xl p-6 space-y-4"
            >
              <h2 className="font-display font-bold text-xl">Report a Problem</h2>
              <textarea
                required
                rows={4}
                value={bugDetails}
                onChange={(e) => setBugDetails(e.target.value)}
                placeholder="Describe what happened and how to reproduce it..."
                className="w-full rounded-xl px-3.5 py-2 text-sm plush-felt-inset text-[#321323] dark:text-[#F7E8DC] outline-none"
              />
              <PlushButton type="submit">Send Feedback</PlushButton>
            </form>
          )}

          {tab === 'delete' && (
            <div className="plush-surface rounded-3xl p-6 space-y-4 border border-[#C93B52]/30">
              <h2 className="font-display font-bold text-xl text-[#C93B52]">Delete Your Account</h2>
              <p className="text-sm text-[#684A58] dark:text-[#D4B7C3]">
                Deleting your account immediately revokes all active sessions, removes your profile details, deletes your active stories and notifications, and clears your personal identifiers. Encrypted system backups expire automatically after 30 days.
              </p>

              {deletionResult ? (
                <div className="p-4 rounded-2xl bg-[#2E8B6E]/10 text-sm space-y-2">
                  <p className="font-semibold">Account deleted</p>
                  <p>{deletionResult}</p>
                  <PlushButton onClick={logout}>Return to Welcome Screen</PlushButton>
                </div>
              ) : (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    try {
                      const res = await api.deleteAccount(deletePassword, deleteReason);
                      setDeletionResult(res.retentionNote);
                    } catch (err: any) {
                      showToast(err?.message || 'Could not delete account');
                    }
                  }}
                  className="space-y-3"
                >
                  <input
                    required
                    type="password"
                    value={deletePassword}
                    onChange={(e) => setDeletePassword(e.target.value)}
                    placeholder="Confirm your current password"
                    className="w-full rounded-xl px-3.5 py-2 text-sm plush-felt-inset text-[#321323] dark:text-[#F7E8DC] outline-none"
                  />
                  <input
                    value={deleteReason}
                    onChange={(e) => setDeleteReason(e.target.value)}
                    placeholder="Optional reason for leaving"
                    className="w-full rounded-xl px-3.5 py-2 text-sm plush-felt-inset text-[#321323] dark:text-[#F7E8DC] outline-none"
                  />
                  <PlushButton type="submit" variant="danger">
                    Permanently Delete Account
                  </PlushButton>
                </form>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
