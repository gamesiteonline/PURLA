import React, { useEffect, useState } from 'react';
import {
  Accessibility,
  Bell,
  Check,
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
  Music,
  Palette,
  Play,
  Shield,
  Square,
  Trash2,
  User,
  UserX,
  Wifi,
} from 'lucide-react';
import type { StorageBreakdown, UserSessionInfo } from '../../packages/shared-types';
import {
  PURLA_NOTIFICATION_TONES,
  formatBytes,
  formatRelativeTime,
  type NotificationToneCategory,
} from '../../packages/shared-utils';
import { usePurla } from '../context/PurlaContext';
import { purlaSoundEngine } from '../utils/soundEngine';
import {
  AvatarView,
  PlushBadge,
  PlushButton,
  PlushCard,
  PlushIconButton,
  PlushProgress,
  PlushSegmentedControl,
  PlushSelect,
  PlushTextArea,
  PlushTextField,
  PlushToggle,
} from './PlushPrimitives';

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

const QUIET_TIME_SLOTS = Array.from({ length: 24 }, (_, h) => {
  const val = `${String(h).padStart(2, '0')}:00`;
  return { value: val, label: val };
});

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

  // Notification Sound Studio state
  const [toneFilter, setToneFilter] = useState<'all' | NotificationToneCategory>('all');
  const [playingToneId, setPlayingToneId] = useState<string | null>(null);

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
    return () => {
      purlaSoundEngine.stop();
      setPlayingToneId(null);
    };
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

  const filteredTones = PURLA_NOTIFICATION_TONES.filter((t) => toneFilter === 'all' || t.category === toneFilter);

  const handlePreviewTone = (toneId: string) => {
    if (playingToneId === toneId) {
      purlaSoundEngine.stop();
      setPlayingToneId(null);
      return;
    }
    const tone = PURLA_NOTIFICATION_TONES.find((t) => t.id === toneId);
    if (!tone) return;
    setPlayingToneId(toneId);
    purlaSoundEngine.playTone(tone, () => {
      setPlayingToneId((cur) => (cur === toneId ? null : cur));
    });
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
                    ? 'text-[#E54D67] hover:bg-[#C93B52]/15'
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
                <AvatarView src={user?.avatarUrl} name={user?.displayName || 'PURLA'} size="lg" verified={user?.verified} embroidered />
                <div>
                  <h2 className="font-display font-bold text-xl">{user?.displayName}</h2>
                  <p className="text-xs text-[#8C6D7B]">
                    @{user?.username} · Joined {user ? new Date(user.joinedAt).toLocaleDateString() : ''}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <PlushTextField label="Display name" required value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
                <PlushTextField label="Occupation" value={occupation} onChange={(e) => setOccupation(e.target.value)} />
                <PlushTextField label="Location (optional)" value={location} onChange={(e) => setLocation(e.target.value)} />
                <PlushTextField label="Website (https://)" value={website} onChange={(e) => setWebsite(e.target.value)} />
              </div>

              <PlushTextField label="Bio" value={bio} onChange={(e) => setBio(e.target.value)} />
              <PlushTextArea label="About" rows={3} value={about} onChange={(e) => setAbout(e.target.value)} />
              <PlushTextField
                label="Interests (comma-separated, used for optional discovery)"
                value={interestsText}
                onChange={(e) => setInterestsText(e.target.value)}
              />

              <div className="flex justify-end">
                <PlushButton type="submit">Save Profile</PlushButton>
              </div>
            </form>
          )}

          {tab === 'account' && (
            <PlushCard material="velvet" className="p-6 space-y-5">
              <h2 className="font-display font-bold text-xl">Account & Personal Data Rights</h2>
              <p className="text-sm text-[#684A58] dark:text-[#D4B7C3]">
                Download a complete copy of your PURLA account profile, settings, authored messages, and posts in open JSON format.
              </p>
              <div className="flex flex-wrap gap-3">
                <PlushButton onClick={handleExportData}>
                  <Download className="w-4 h-4" /> Export My Data (JSON)
                </PlushButton>
                <PlushButton variant="champagne" onClick={logout}>
                  <LogOut className="w-4 h-4" /> Sign out of this session
                </PlushButton>
              </div>
            </PlushCard>
          )}

          {tab === 'privacy' && privacy && (
            <PlushCard material="velvet" className="p-6 space-y-5">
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
                  <PlushSelect
                    key={field.key}
                    label={field.label}
                    value={String(privacy[field.key])}
                    onChange={(val) => updatePrivacyState({ [field.key]: val })}
                    options={field.opts.map((o) => ({ value: o, label: o }))}
                  />
                ))}
              </div>

              <div className="space-y-4 pt-3 border-t border-[#321323]/10 dark:border-[#F7E8DC]/10">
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
                  <PlushToggle
                    key={toggle.key}
                    label={toggle.label}
                    checked={Boolean(privacy[toggle.key])}
                    onChange={(val) => updatePrivacyState({ [toggle.key]: val })}
                  />
                ))}
              </div>
            </PlushCard>
          )}

          {tab === 'security' && preferences && (
            <PlushCard material="velvet" className="p-6 space-y-6">
              <h2 className="font-display font-bold text-xl">Security Center</h2>
              <div className="space-y-4">
                <PlushToggle
                  label="Two-step verification protection"
                  checked={preferences.twoFactorEnabled}
                  onChange={(val) => updatePreferencesState({ twoFactorEnabled: val })}
                />
                <PlushToggle
                  label="Biometric unlock (supported devices)"
                  checked={preferences.biometricUnlock}
                  onChange={(val) => updatePreferencesState({ biometricUnlock: val })}
                />
                <PlushToggle
                  label="Login alerts for new sessions"
                  checked={preferences.loginAlerts}
                  onChange={(val) => updatePreferencesState({ loginAlerts: val })}
                />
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
                className="pt-4 border-t border-[#321323]/10 dark:border-[#F7E8DC]/10 space-y-3"
              >
                <h3 className="font-display font-semibold text-base">Change Password</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <PlushTextField
                    required
                    type="password"
                    value={curPass}
                    onChange={(e) => setCurPass(e.target.value)}
                    placeholder="Current password"
                  />
                  <PlushTextField
                    required
                    type="password"
                    minLength={8}
                    value={newPass}
                    onChange={(e) => setNewPass(e.target.value)}
                    placeholder="New password (8+ chars)"
                  />
                </div>
                <PlushButton type="submit" size="sm">
                  Update Password
                </PlushButton>
              </form>
            </PlushCard>
          )}

          {tab === 'notifications' && preferences && (
            <div className="space-y-5">
              <PlushCard material="velvet" className="p-6 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display font-bold text-xl">Notification Preferences</h2>
                    <p className="text-xs text-[#684A58] dark:text-[#D4B7C3] mt-0.5">
                      Control alerts, haptic response, quiet hours, and custom PURLA chimes.
                    </p>
                  </div>
                  <PlushBadge tone="satin">PURLA Studio</PlushBadge>
                </div>

                <div className="space-y-4 pt-2">
                  {(
                    [
                      { key: 'notifyMessages', label: 'New message alerts', desc: 'Alert on direct and group replies' },
                      { key: 'notifyCalls', label: 'Incoming call alerts', desc: 'Voice and video call rings' },
                      { key: 'notifySocial', label: 'Social & community activity', desc: 'Followers, reactions, and replies' },
                      { key: 'notifySecurity', label: 'Security & sign-in alerts', desc: 'New session verification notices' },
                      { key: 'notificationSound', label: 'Notification sounds', desc: 'Play selected PURLA plush chime' },
                      { key: 'notificationVibration', label: 'Vibration (mobile devices)', desc: 'Soft haptic pulse on supported hardware' },
                      { key: 'quietHoursEnabled', label: 'Quiet hours', desc: 'Pause non-urgent alerts on schedule' },
                    ] as const
                  ).map((item) => (
                    <PlushToggle
                      key={item.key}
                      label={item.label}
                      description={item.desc}
                      checked={Boolean(preferences[item.key])}
                      onChange={(val) => updatePreferencesState({ [item.key]: val })}
                    />
                  ))}
                </div>

                {preferences.quietHoursEnabled && (
                  <div className="grid grid-cols-2 gap-3 pt-3 border-t border-[#321323]/10 dark:border-[#F7E8DC]/10">
                    <PlushSelect
                      label="Quiet hours start"
                      value={preferences.quietHoursStart}
                      onChange={(val) => updatePreferencesState({ quietHoursStart: val })}
                      options={
                        QUIET_TIME_SLOTS.some((s) => s.value === preferences.quietHoursStart)
                          ? QUIET_TIME_SLOTS
                          : [{ value: preferences.quietHoursStart, label: preferences.quietHoursStart }, ...QUIET_TIME_SLOTS]
                      }
                    />
                    <PlushSelect
                      label="Quiet hours end"
                      value={preferences.quietHoursEnd}
                      onChange={(val) => updatePreferencesState({ quietHoursEnd: val })}
                      options={
                        QUIET_TIME_SLOTS.some((s) => s.value === preferences.quietHoursEnd)
                          ? QUIET_TIME_SLOTS
                          : [{ value: preferences.quietHoursEnd, label: preferences.quietHoursEnd }, ...QUIET_TIME_SLOTS]
                      }
                    />
                  </div>
                )}
              </PlushCard>

              {/* Notification Sound Selection Studio */}
              <PlushCard material="quilted" className="p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="w-9 h-9 rounded-full plush-medallion flex items-center justify-center">
                      <Music className="w-4 h-4" />
                    </span>
                    <div>
                      <h3 className="font-display font-bold text-base">Notification Sound Studio</h3>
                      <p className="text-xs text-[#684A58] dark:text-[#D4B7C3]">
                        Preview synthesized chimes live and assign your signature PURLA tone.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="overflow-x-auto pb-1">
                  <PlushSegmentedControl
                    value={toneFilter}
                    onChange={setToneFilter}
                    options={[
                      { id: 'all', label: 'All' },
                      { id: 'purla', label: 'Unique PURLA' },
                      { id: 'soft', label: 'Soft' },
                      { id: 'playful', label: 'Playful' },
                      { id: 'classic', label: 'Classic' },
                      { id: 'elegant', label: 'Elegant' },
                      { id: 'gentle', label: 'Gentle' },
                    ]}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {filteredTones.map((tone) => {
                    const selected = (preferences.notificationTone || 'purla_velvet_chime') === tone.id;
                    const playing = playingToneId === tone.id;
                    return (
                      <div
                        key={tone.id}
                        className={`rounded-2xl p-4 space-y-3 transition-all ${
                          selected
                            ? 'plush-mat-secondary-velvet ring-2 ring-[#F18BA7]'
                            : 'plush-cushion'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-display font-bold text-sm truncate">{tone.name}</span>
                              {selected && <PlushBadge tone="satin">Selected</PlushBadge>}
                            </div>
                            <p className="text-xs opacity-80 mt-0.5">{tone.description}</p>
                          </div>
                          <PlushIconButton
                            type="button"
                            size="sm"
                            variant={playing ? 'fur' : 'champagne'}
                            onClick={() => handlePreviewTone(tone.id)}
                            aria-label={playing ? `Stop preview ${tone.name}` : `Preview ${tone.name}`}
                          >
                            {playing ? <Square className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current ml-0.5" />}
                          </PlushIconButton>
                        </div>

                        <div className="flex items-center justify-between gap-3">
                          {/* Animated sound wave */}
                          <div className="flex items-end gap-1 h-5 flex-1" aria-hidden="true">
                            {[45, 78, 60, 95, 70, 88, 52].map((h, i) => (
                              <span
                                key={i}
                                className={`flex-1 rounded-full ${
                                  playing ? 'plush-wave-bar bg-[#F18BA7]' : 'bg-current opacity-25'
                                }`}
                                style={{ height: `${h}%`, animationDelay: `${i * 60}ms` }}
                              />
                            ))}
                          </div>

                          <PlushButton
                            type="button"
                            size="sm"
                            variant={selected ? 'champagne' : 'primary'}
                            onClick={() => updatePreferencesState({ notificationTone: tone.id })}
                          >
                            {selected ? (
                              <>
                                <Check className="w-3.5 h-3.5" /> Active
                              </>
                            ) : (
                              'Use Tone'
                            )}
                          </PlushButton>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </PlushCard>
            </div>
          )}

          {tab === 'appearance' && (
            <PlushCard material="velvet" className="p-6 space-y-5">
              <h2 className="font-display font-bold text-xl">Appearance & Plush Theme</h2>
              <p className="text-sm text-[#623D4E] dark:text-[#E3C7D3]">
                Switch between Light Plush (Champagne Cream & Dusty Rose) and Dark Plush (Deep Plum & Raspberry Velvet).
              </p>
              <div className="flex flex-wrap gap-3">
                <PlushButton variant={theme === 'light' ? 'primary' : 'velvet'} onClick={() => theme === 'dark' && toggleTheme()}>
                  Light Plush Theme
                </PlushButton>
                <PlushButton variant={theme === 'dark' ? 'primary' : 'velvet'} onClick={() => theme === 'light' && toggleTheme()}>
                  Dark Plush Theme
                </PlushButton>
              </div>
              <div className="pt-4 border-t border-[#321323]/10 dark:border-[#F7E8DC]/10">
                <PlushToggle
                  label="Plush Velvet Texture"
                  description="Enable woven velvet micro-fiber nap, quilted stitching, embroidery, and cushioned depth"
                  checked={plushTexture}
                  onChange={(val) => updatePreferencesState({ plushTexture: val })}
                />
              </div>
            </PlushCard>
          )}

          {tab === 'language' && preferences && (
            <PlushCard material="velvet" className="p-6 space-y-4">
              <h2 className="font-display font-bold text-xl">Language</h2>
              <p className="text-xs text-[#684A58] dark:text-[#D4B7C3]">
                Choose your interface language. PURLA ships with English and Swahili (Kiswahili) translation packs.
              </p>
              <div className="flex gap-3">
                <PlushButton
                  variant={preferences.language === 'en' ? 'primary' : 'velvet'}
                  onClick={() => updatePreferencesState({ language: 'en' })}
                >
                  English
                </PlushButton>
                <PlushButton
                  variant={preferences.language === 'sw' ? 'primary' : 'velvet'}
                  onClick={() => updatePreferencesState({ language: 'sw' })}
                >
                  Kiswahili (Swahili)
                </PlushButton>
              </div>
            </PlushCard>
          )}

          {tab === 'chats' && preferences && (
            <PlushCard material="velvet" className="p-6 space-y-4">
              <h2 className="font-display font-bold text-xl">Chat Preferences</h2>
              <PlushToggle
                label="Press Enter to send messages"
                checked={preferences.enterToSend}
                onChange={(val) => updatePreferencesState({ enterToSend: val })}
              />
            </PlushCard>
          )}

          {tab === 'storage' && (
            <PlushCard material="velvet" className="p-6 space-y-5">
              <h2 className="font-display font-bold text-xl">Storage Manager</h2>
              {!storage ? (
                <p className="text-xs text-[#8C6D7B]">Calculating storage usage...</p>
              ) : (
                <>
                  <PlushProgress
                    value={(storage.totalBytes / storage.quotaBytes) * 100}
                    label={`Used space · ${formatBytes(storage.totalBytes)} / ${formatBytes(storage.quotaBytes)}`}
                  />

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
            </PlushCard>
          )}

          {tab === 'data_usage' && preferences && (
            <PlushCard material="velvet" className="p-6 space-y-4">
              <h2 className="font-display font-bold text-xl">Data Usage & Media Auto-Download</h2>
              <PlushToggle
                label="Auto-download media on Wi-Fi"
                checked={preferences.autoDownloadWifi}
                onChange={(val) => updatePreferencesState({ autoDownloadWifi: val })}
              />
              <PlushToggle
                label="Auto-download media on cellular networks"
                checked={preferences.autoDownloadCellular}
                onChange={(val) => updatePreferencesState({ autoDownloadCellular: val })}
              />
            </PlushCard>
          )}

          {tab === 'devices' && (
            <PlushCard material="velvet" className="p-6 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-display font-bold text-xl">Linked Devices & Active Sessions</h2>
                <PlushButton
                  size="sm"
                  variant="champagne"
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
            </PlushCard>
          )}

          {tab === 'accessibility' && preferences && (
            <PlushCard material="velvet" className="p-6 space-y-4">
              <h2 className="font-display font-bold text-xl">Accessibility</h2>
              <PlushSelect
                label="Text size"
                value={preferences.textScale}
                onChange={(val) => updatePreferencesState({ textScale: val as any })}
                options={[
                  { value: 'normal', label: 'Standard' },
                  { value: 'large', label: 'Large' },
                  { value: 'xlarge', label: 'Extra Large' },
                ]}
              />
              <PlushToggle
                label="Reduced motion"
                checked={preferences.reducedMotion}
                onChange={(val) => updatePreferencesState({ reducedMotion: val })}
              />
              <PlushToggle
                label="High contrast borders"
                checked={preferences.highContrast}
                onChange={(val) => updatePreferencesState({ highContrast: val })}
              />
            </PlushCard>
          )}

          {(tab === 'contacts' || tab === 'blocked') && (
            <PlushCard material="velvet" className="p-6 space-y-3">
              <h2 className="font-display font-bold text-xl">{tab === 'contacts' ? 'Contacts Management' : 'Blocked Accounts'}</h2>
              <p className="text-sm text-[#684A58] dark:text-[#D4B7C3]">
                View, add, unblock, and share QR codes from your Contacts center.
              </p>
              <PlushButton onClick={() => setActiveNav('contacts')}>Open Contacts Manager</PlushButton>
            </PlushCard>
          )}

          {tab === 'help' && (
            <PlushCard material="velvet" className="p-6 space-y-3 text-sm leading-relaxed">
              <h2 className="font-display font-bold text-xl">Help & Support</h2>
              <p>Need assistance with messaging, calling permissions, or privacy controls?</p>
              <ul className="list-disc pl-5 space-y-1 text-[#684A58] dark:text-[#D4B7C3]">
                <li>Voice & video calls require browser or Android microphone and camera permissions.</li>
                <li>Messages composed offline stay queued in your browser session and retry automatically when reconnected.</li>
                <li>Check the Privacy Center tab anytime to restrict who can find, call, or message your account.</li>
              </ul>
            </PlushCard>
          )}

          {tab === 'terms' && (
            <PlushCard material="velvet" className="p-6 space-y-3 text-sm leading-relaxed">
              <h2 className="font-display font-bold text-xl">PURLA Terms of Service</h2>
              <p className="text-[#684A58] dark:text-[#D4B7C3]">
                You retain ownership of the messages, media, and stories you share on PURLA. Automated spam, impersonation, harassment, and non-consensual sharing are prohibited and subject to community moderation and account suspension.
              </p>
            </PlushCard>
          )}

          {tab === 'privacy_policy' && (
            <PlushCard material="velvet" className="p-6 space-y-3 text-sm leading-relaxed">
              <h2 className="font-display font-bold text-xl">PURLA Privacy Policy</h2>
              <p className="text-[#684A58] dark:text-[#D4B7C3]">
                PURLA collects only the information needed to operate your account: your email, username, profile details you choose to publish, active session metadata, and messages or media you transmit. We never sell personal data, never collect background GPS location, and enforce privacy visibility rules on the server. Encrypted disaster-recovery backups expire automatically within 30 days after account deletion.
              </p>
            </PlushCard>
          )}

          {tab === 'about' && (
            <PlushCard material="embroidery" className="p-6 space-y-4 text-[#FFF3EA]">
              <h2 className="font-display font-bold text-xl">About PURLA</h2>
              <p className="text-sm opacity-90">
                PURLA — Connection, with a softer touch. Built as a dual-platform (Web + Native Expo Android) social communication platform with transparent ranking and complete data ownership.
              </p>
              <a
                href="/api/source-archive"
                download="PURLA-SOURCE.zip"
                className="plush-btn plush-mat-satin inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl text-sm font-semibold"
              >
                <Download className="w-4 h-4" /> Download PURLA-SOURCE.zip
              </a>
            </PlushCard>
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
              <PlushTextArea
                required
                rows={4}
                value={bugDetails}
                onChange={(e) => setBugDetails(e.target.value)}
                placeholder="Describe what happened and how to reproduce it..."
              />
              <PlushButton type="submit">Send Feedback</PlushButton>
            </form>
          )}

          {tab === 'delete' && (
            <PlushCard material="velvet" className="p-6 space-y-4 border border-[#C93B52]/35">
              <h2 className="font-display font-bold text-xl text-[#E54D67]">Delete Your Account</h2>
              <p className="text-sm text-[#684A58] dark:text-[#D4B7C3]">
                Deleting your account immediately revokes all active sessions, removes your profile details, deletes your active stories and notifications, and clears your personal identifiers. Encrypted system backups expire automatically after 30 days.
              </p>

              {deletionResult ? (
                <div className="p-4 rounded-2xl bg-[#2E8B6E]/15 text-sm space-y-2">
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
                  <PlushTextField
                    required
                    type="password"
                    value={deletePassword}
                    onChange={(e) => setDeletePassword(e.target.value)}
                    placeholder="Confirm your current password"
                  />
                  <PlushTextField
                    value={deleteReason}
                    onChange={(e) => setDeleteReason(e.target.value)}
                    placeholder="Optional reason for leaving"
                  />
                  <PlushButton type="submit" variant="danger">
                    Permanently Delete Account
                  </PlushButton>
                </form>
              )}
            </PlushCard>
          )}
        </div>
      </section>
    </div>
  );
}
