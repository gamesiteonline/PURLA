import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Eye, EyeOff, Mail, Moon, Sun, UserCheck } from 'lucide-react';
import { usePurla } from '../context/PurlaContext';
import { PlushButton } from './PlushPrimitives';

type AuthMode = 'welcome' | 'login' | 'register' | 'verify' | 'recover' | 'setup';

export function AuthPortal() {
  const { api, completeAuth, theme, toggleTheme, showToast } = usePurla();
  const [mode, setMode] = useState<AuthMode>('welcome');

  // Login state
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Register state
  const [regEmail, setRegEmail] = useState('');
  const [regUsername, setRegUsername] = useState('');
  const [regDisplayName, setRegDisplayName] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [usernameStatus, setUsernameStatus] = useState<{ available?: boolean; reason?: string } | null>(null);

  // Verification & Setup state
  const [pendingAuth, setPendingAuth] = useState<any>(null);
  const [verifyCode, setVerifyCode] = useState('');
  const [verifyHint, setVerifyHint] = useState('');
  const [setupBio, setSetupBio] = useState('');
  const [setupOccupation, setSetupOccupation] = useState('');
  const [setupInterests, setSetupInterests] = useState('design, privacy');

  // Recovery state
  const [recEmail, setRecEmail] = useState('');
  const [recCode, setRecCode] = useState('');
  const [recNewPassword, setRecNewPassword] = useState('');
  const [recStage, setRecStage] = useState<'request' | 'reset'>('request');
  const [recHint, setRecHint] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await api.login({ identifier, password, deviceName: 'Web Browser', platform: 'web' });
      completeAuth(res.token, res.user, res.privacy, res.preferences);
    } catch (err: any) {
      setError(err?.message || 'Sign in failed');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoSignIn = async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await api.login({
        identifier: 'alex@purla.app',
        password: 'PurlaSoft2026!',
        deviceName: 'Web Demo Session',
        platform: 'web',
      });
      completeAuth(res.token, res.user, res.privacy, res.preferences);
      showToast('Signed in as Alex Rivera');
    } catch (err: any) {
      setError(err?.message || 'Demo login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleCheckUsername = async (val: string) => {
    setRegUsername(val);
    if (val.trim().length < 3) {
      setUsernameStatus(null);
      return;
    }
    try {
      const res = await api.checkUsername(val);
      setUsernameStatus(res);
    } catch {
      // ignore
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await api.register({
        email: regEmail,
        username: regUsername,
        displayName: regDisplayName,
        password: regPassword,
        phone: regPhone || null,
      });
      setPendingAuth(res);
      setVerifyHint(res.verificationHint || '');
      setVerifyCode(res.verificationHint || '');
      setMode('verify');
    } catch (err: any) {
      setError(err?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingAuth) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/auth/verify-email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${pendingAuth.token}`,
        },
        body: JSON.stringify({ code: verifyCode }),
      });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error || 'Verification failed');
      }
      setMode('setup');
    } catch (err: any) {
      setError(err?.message || 'Verification failed');
    } finally {
      setLoading(false);
    }
  };

  const handleFinishSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingAuth) return;
    setLoading(true);
    try {
      const interests = setupInterests
        .split(',')
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean);
      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${pendingAuth.token}`,
        },
        body: JSON.stringify({
          displayName: pendingAuth.user.displayName,
          bio: setupBio || 'New on PURLA',
          about: '',
          occupation: setupOccupation || null,
          interests,
        }),
      });
      const data = await res.json();
      completeAuth(pendingAuth.token, data.user || pendingAuth.user, pendingAuth.privacy, pendingAuth.preferences);
    } catch {
      completeAuth(pendingAuth.token, pendingAuth.user, pendingAuth.privacy, pendingAuth.preferences);
    } finally {
      setLoading(false);
    }
  };

  const handleRecoveryRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await api.requestPasswordRecovery(recEmail);
      if (res.recoveryTokenPreview) {
        setRecHint(res.recoveryTokenPreview);
        setRecCode(res.recoveryTokenPreview);
      }
      setRecStage('reset');
    } catch (err: any) {
      setError(err?.message || 'Could not request recovery');
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await api.resetPassword(recCode, recNewPassword);
      showToast('Password updated. Sign in with your new password.');
      setMode('login');
      setRecStage('request');
    } catch (err: any) {
      setError(err?.message || 'Reset failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F3E4DA] dark:bg-[#220C18] text-[#321323] dark:text-[#F7E8DC] plush-nap">
      <main className="flex-1 w-full max-w-md mx-auto px-5 py-10 flex items-center justify-center">
        <section className="w-full">
          <div className="plush-surface rounded-3xl p-7 sm:p-8 w-full space-y-6 relative">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light plush theme' : 'Switch to dark plush theme'}
              className="absolute top-5 right-5 p-2 rounded-xl plush-cushion text-[#623D4E] dark:text-[#E3C7D3] hover:text-[#C94E83] transition-colors cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {mode === 'welcome' && (
              <div className="space-y-6">
                <div className="flex items-center gap-4 pr-10">
                  <img
                    src="/assets/aistudio/file_000000009da481faa2d2e6abdd2283b8_fec1df50.png"
                    alt="PURLA icon"
                    className="w-16 h-16 rounded-2xl object-cover shadow-[0_6px_14px_rgba(50,19,35,0.4)]"
                  />
                  <h1 className="font-display font-bold text-2xl tracking-tight">Enter PURLA</h1>
                </div>

                {error && <div className="p-3 rounded-xl bg-[#C93B52]/10 text-[#C93B52] text-xs font-medium">{error}</div>}

                <div className="space-y-3">
                  <PlushButton size="lg" className="w-full" onClick={handleDemoSignIn} disabled={loading}>
                    <UserCheck className="w-4 h-4" />
                    {loading ? 'Connecting...' : 'Sign in as Alex Rivera (Live Demo)'}
                  </PlushButton>
                  <PlushButton size="lg" variant="secondary" className="w-full" onClick={() => setMode('login')}>
                    Sign in with email or username
                  </PlushButton>
                  <PlushButton size="lg" variant="ghost" className="w-full" onClick={() => setMode('register')}>
                    Create a new PURLA account
                    <ArrowRight className="w-4 h-4" />
                  </PlushButton>
                </div>
              </div>
            )}

            {mode === 'login' && (
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <h2 className="font-display font-bold text-2xl">Sign in</h2>
                  <p className="text-xs text-[#684A58] dark:text-[#D4B7C3] mt-1">Use your email or @username</p>
                </div>
                {error && <div className="p-3 rounded-xl bg-[#C93B52]/10 text-[#C93B52] text-xs font-medium">{error}</div>}

                <label className="block space-y-1.5">
                  <span className="text-xs font-medium">Email or username</span>
                  <input
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="alex@purla.app or alex_rivera"
                    className="w-full rounded-xl px-3.5 py-2.5 text-sm plush-felt-inset text-[#321323] dark:text-[#F7E8DC] placeholder:text-[#886173] dark:placeholder:text-[#B994A6] outline-none"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-medium">Password</span>
                  <div className="relative">
                    <input
                      required
                      type={showPass ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full rounded-xl px-3.5 py-2.5 pr-10 text-sm plush-felt-inset text-[#321323] dark:text-[#F7E8DC] placeholder:text-[#886173] dark:placeholder:text-[#B994A6] outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass(!showPass)}
                      aria-label="Toggle password visibility"
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8C6D7B]"
                    >
                      {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </label>

                <div className="flex items-center justify-between text-xs">
                  <button type="button" onClick={() => setMode('recover')} className="text-[#C94E83] hover:underline cursor-pointer">
                    Forgot password?
                  </button>
                  <button type="button" onClick={() => setMode('register')} className="text-[#684A58] dark:text-[#D4B7C3] hover:underline cursor-pointer">
                    Need an account?
                  </button>
                </div>

                <div className="flex gap-2 pt-2">
                  <PlushButton type="button" variant="secondary" onClick={() => setMode('welcome')}>
                    Back
                  </PlushButton>
                  <PlushButton type="submit" className="flex-1" disabled={loading}>
                    {loading ? 'Signing in...' : 'Sign in'}
                  </PlushButton>
                </div>
              </form>
            )}

            {mode === 'register' && (
              <form onSubmit={handleRegister} className="space-y-3.5">
                <div>
                  <h2 className="font-display font-bold text-2xl">Create your account</h2>
                  <p className="text-xs text-[#684A58] dark:text-[#D4B7C3] mt-1">Choose a unique handle and set your password</p>
                </div>
                {error && <div className="p-3 rounded-xl bg-[#C93B52]/10 text-[#C93B52] text-xs font-medium">{error}</div>}

                <label className="block space-y-1">
                  <span className="text-xs font-medium">Display name</span>
                  <input
                    required
                    value={regDisplayName}
                    onChange={(e) => setRegDisplayName(e.target.value)}
                    placeholder="Sora Mensah"
                    className="w-full rounded-xl px-3.5 py-2 text-sm plush-felt-inset text-[#321323] dark:text-[#F7E8DC] placeholder:text-[#886173] dark:placeholder:text-[#B994A6] outline-none"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-medium">Username</span>
                  <input
                    required
                    value={regUsername}
                    onChange={(e) => handleCheckUsername(e.target.value)}
                    placeholder="sora_m"
                    className="w-full rounded-xl px-3.5 py-2 text-sm plush-felt-inset text-[#321323] dark:text-[#F7E8DC] placeholder:text-[#886173] dark:placeholder:text-[#B994A6] outline-none"
                  />
                  {usernameStatus && (
                    <p className={`text-[11px] ${usernameStatus.available ? 'text-[#2E8B6E]' : 'text-[#C93B52]'}`}>
                      {usernameStatus.available ? `@${regUsername.toLowerCase()} is available` : usernameStatus.reason}
                    </p>
                  )}
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-medium">Email address</span>
                  <input
                    required
                    type="email"
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="sora@example.com"
                    className="w-full rounded-xl px-3.5 py-2 text-sm plush-felt-inset text-[#321323] dark:text-[#F7E8DC] placeholder:text-[#886173] dark:placeholder:text-[#B994A6] outline-none"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-medium">Phone (optional, private by default)</span>
                  <input
                    value={regPhone}
                    onChange={(e) => setRegPhone(e.target.value)}
                    placeholder="+254 700 000000"
                    className="w-full rounded-xl px-3.5 py-2 text-sm plush-felt-inset text-[#321323] dark:text-[#F7E8DC] placeholder:text-[#886173] dark:placeholder:text-[#B994A6] outline-none"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-medium">Password (8+ characters)</span>
                  <input
                    required
                    type="password"
                    minLength={8}
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="Create a strong password"
                    className="w-full rounded-xl px-3.5 py-2 text-sm plush-felt-inset text-[#321323] dark:text-[#F7E8DC] placeholder:text-[#886173] dark:placeholder:text-[#B994A6] outline-none"
                  />
                </label>

                <div className="flex gap-2 pt-2">
                  <PlushButton type="button" variant="secondary" onClick={() => setMode('welcome')}>
                    Back
                  </PlushButton>
                  <PlushButton type="submit" className="flex-1" disabled={loading}>
                    {loading ? 'Creating...' : 'Continue'}
                  </PlushButton>
                </div>
              </form>
            )}

            {mode === 'verify' && (
              <form onSubmit={handleVerifyEmail} className="space-y-4">
                <div className="flex items-center gap-2 text-[#C94E83]">
                  <Mail className="w-5 h-5" />
                  <h2 className="font-display font-bold text-xl">Verify your email</h2>
                </div>
                <p className="text-xs text-[#684A58] dark:text-[#D4B7C3]">
                  Enter the 6-digit verification code for {regEmail}.
                  {verifyHint && (
                    <span className="block mt-1 font-mono-tabular text-[#321323] dark:text-[#F7E8DC]">
                      Preview code: {verifyHint}
                    </span>
                  )}
                </p>
                {error && <div className="p-3 rounded-xl bg-[#C93B52]/10 text-[#C93B52] text-xs font-medium">{error}</div>}
                <input
                  required
                  value={verifyCode}
                  onChange={(e) => setVerifyCode(e.target.value)}
                  placeholder="6-digit code"
                  className="w-full rounded-xl px-3.5 py-2.5 text-sm font-mono-tabular tracking-widest plush-felt-inset text-[#321323] dark:text-[#F7E8DC] placeholder:text-[#886173] dark:placeholder:text-[#B994A6] outline-none"
                />
                <div className="flex gap-2">
                  <PlushButton type="button" variant="secondary" onClick={() => setMode('setup')}>
                    Skip for now
                  </PlushButton>
                  <PlushButton type="submit" className="flex-1" disabled={loading}>
                    Verify & Continue
                  </PlushButton>
                </div>
              </form>
            )}

            {mode === 'setup' && (
              <form onSubmit={handleFinishSetup} className="space-y-4">
                <div className="flex items-center gap-2 text-[#2E8B6E]">
                  <CheckCircle2 className="w-5 h-5" />
                  <h2 className="font-display font-bold text-xl">Personalize your profile</h2>
                </div>
                <label className="block space-y-1">
                  <span className="text-xs font-medium">Short bio</span>
                  <input
                    value={setupBio}
                    onChange={(e) => setSetupBio(e.target.value)}
                    placeholder="What brings you to PURLA?"
                    className="w-full rounded-xl px-3.5 py-2 text-sm plush-felt-inset text-[#321323] dark:text-[#F7E8DC] placeholder:text-[#886173] dark:placeholder:text-[#B994A6] outline-none"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-medium">Occupation or focus (optional)</span>
                  <input
                    value={setupOccupation}
                    onChange={(e) => setSetupOccupation(e.target.value)}
                    placeholder="Designer, Writer, Researcher..."
                    className="w-full rounded-xl px-3.5 py-2 text-sm plush-felt-inset text-[#321323] dark:text-[#F7E8DC] placeholder:text-[#886173] dark:placeholder:text-[#B994A6] outline-none"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-medium">Interests (comma-separated)</span>
                  <input
                    value={setupInterests}
                    onChange={(e) => setSetupInterests(e.target.value)}
                    placeholder="design, textiles, privacy, sound"
                    className="w-full rounded-xl px-3.5 py-2 text-sm plush-felt-inset text-[#321323] dark:text-[#F7E8DC] placeholder:text-[#886173] dark:placeholder:text-[#B994A6] outline-none"
                  />
                </label>
                <PlushButton type="submit" className="w-full" disabled={loading}>
                  Enter PURLA Workspace
                </PlushButton>
              </form>
            )}

            {mode === 'recover' && (
              <div className="space-y-4">
                <h2 className="font-display font-bold text-2xl">Recover access</h2>
                {error && <div className="p-3 rounded-xl bg-[#C93B52]/10 text-[#C93B52] text-xs font-medium">{error}</div>}
                {recStage === 'request' ? (
                  <form onSubmit={handleRecoveryRequest} className="space-y-4">
                    <label className="block space-y-1">
                      <span className="text-xs font-medium">Account email</span>
                      <input
                        required
                        type="email"
                        value={recEmail}
                        onChange={(e) => setRecEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full rounded-xl px-3.5 py-2.5 text-sm plush-felt-inset text-[#321323] dark:text-[#F7E8DC] placeholder:text-[#886173] dark:placeholder:text-[#B994A6] outline-none"
                      />
                    </label>
                    <div className="flex gap-2">
                      <PlushButton type="button" variant="secondary" onClick={() => setMode('login')}>
                        Back
                      </PlushButton>
                      <PlushButton type="submit" className="flex-1" disabled={loading}>
                        Send Recovery Code
                      </PlushButton>
                    </div>
                  </form>
                ) : (
                  <form onSubmit={handlePasswordReset} className="space-y-3">
                    {recHint && (
                      <p className="text-xs font-mono-tabular p-2 rounded-xl bg-[#F7E8DC] dark:bg-[#2C1422]">
                        Recovery code: {recHint}
                      </p>
                    )}
                    <input
                      required
                      value={recCode}
                      onChange={(e) => setRecCode(e.target.value)}
                      placeholder="Recovery code"
                      className="w-full rounded-xl px-3.5 py-2 text-sm plush-felt-inset text-[#321323] dark:text-[#F7E8DC] placeholder:text-[#886173] dark:placeholder:text-[#B994A6] outline-none"
                    />
                    <input
                      required
                      type="password"
                      minLength={8}
                      value={recNewPassword}
                      onChange={(e) => setRecNewPassword(e.target.value)}
                      placeholder="New password (8+ characters)"
                      className="w-full rounded-xl px-3.5 py-2 text-sm plush-felt-inset text-[#321323] dark:text-[#F7E8DC] placeholder:text-[#886173] dark:placeholder:text-[#B994A6] outline-none"
                    />
                    <PlushButton type="submit" className="w-full" disabled={loading}>
                      Update Password
                    </PlushButton>
                  </form>
                )}
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
