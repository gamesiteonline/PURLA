import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Eye, EyeOff, Mail, Moon, Sun, UserCheck } from 'lucide-react';
import { usePurla } from '../context/PurlaContext';
import { PlushButton, PlushIconButton, PlushTextField } from './PlushPrimitives';

type AuthMode = 'welcome' | 'login' | 'register' | 'verify' | 'recover' | 'setup';

export function AuthPortal() {
  const { api, completeAuth, theme, toggleTheme, showToast } = usePurla();
  const [mode, setMode] = useState<AuthMode>('welcome');

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [regEmail, setRegEmail] = useState('');
  const [regUsername, setRegUsername] = useState('');
  const [regDisplayName, setRegDisplayName] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [usernameStatus, setUsernameStatus] = useState<{ available?: boolean; reason?: string } | null>(null);

  const [pendingAuth, setPendingAuth] = useState<any>(null);
  const [verifyCode, setVerifyCode] = useState('');
  const [verifyHint, setVerifyHint] = useState('');
  const [setupBio, setSetupBio] = useState('');
  const [setupOccupation, setSetupOccupation] = useState('');
  const [setupInterests, setSetupInterests] = useState('design, privacy');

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
            <PlushIconButton
              type="button"
              size="sm"
              variant="velvet"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light plush theme' : 'Switch to dark plush theme'}
              className="absolute top-5 right-5"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </PlushIconButton>

            {mode === 'welcome' && (
              <div className="space-y-6">
                <div className="flex items-center gap-4 pr-10">
                  <img
                    src="/assets/aistudio/file_000000009da481faa2d2e6abdd2283b8_fec1df50.png"
                    alt="PURLA icon"
                    className="w-16 h-16 rounded-2xl object-cover shadow-[0_6px_14px_rgba(50,19,35,0.4)] ring-1 ring-white/30"
                  />
                  <h1 className="font-display font-bold text-2xl tracking-tight">Enter PURLA</h1>
                </div>

                {error && <div className="p-3 rounded-2xl bg-[#C93B52]/15 text-[#E54D67] text-xs font-medium">{error}</div>}

                <div className="space-y-3">
                  <PlushButton size="lg" className="w-full" onClick={handleDemoSignIn} loading={loading}>
                    <UserCheck className="w-4 h-4" />
                    Sign in as Alex Rivera (Live Demo)
                  </PlushButton>
                  <PlushButton size="lg" variant="velvet" className="w-full" onClick={() => setMode('login')}>
                    Sign in with email or username
                  </PlushButton>
                  <PlushButton size="lg" variant="champagne" className="w-full" onClick={() => setMode('register')}>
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
                {error && <div className="p-3 rounded-2xl bg-[#C93B52]/15 text-[#E54D67] text-xs font-medium">{error}</div>}

                <PlushTextField
                  label="Email or username"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="alex@purla.app or alex_rivera"
                />

                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-[#623D4E] dark:text-[#E3C7D3]">Password</span>
                  <div className="relative">
                    <input
                      required
                      type={showPass ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full rounded-2xl px-3.5 py-2.5 pr-10 text-sm plush-felt-inset text-[#321323] dark:text-[#F7E8DC] placeholder:text-[#886173] dark:placeholder:text-[#B994A6] outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass(!showPass)}
                      aria-label="Toggle password visibility"
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8C6D7B] cursor-pointer"
                    >
                      {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </label>

                <div className="flex items-center justify-between text-xs">
                  <button type="button" onClick={() => setMode('recover')} className="text-[#DF6698] hover:underline cursor-pointer">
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
                  <PlushButton type="submit" className="flex-1" loading={loading}>
                    Sign in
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
                {error && <div className="p-3 rounded-2xl bg-[#C93B52]/15 text-[#E54D67] text-xs font-medium">{error}</div>}

                <PlushTextField
                  label="Display name"
                  required
                  value={regDisplayName}
                  onChange={(e) => setRegDisplayName(e.target.value)}
                  placeholder="Sora Mensah"
                />

                <div>
                  <PlushTextField
                    label="Username"
                    required
                    value={regUsername}
                    onChange={(e) => handleCheckUsername(e.target.value)}
                    placeholder="sora_m"
                  />
                  {usernameStatus && (
                    <p className={`text-[11px] mt-1 ${usernameStatus.available ? 'text-[#3CD070]' : 'text-[#E54D67]'}`}>
                      {usernameStatus.available ? `@${regUsername.toLowerCase()} is available` : usernameStatus.reason}
                    </p>
                  )}
                </div>

                <PlushTextField
                  label="Email address"
                  required
                  type="email"
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  placeholder="sora@example.com"
                />

                <PlushTextField
                  label="Phone (optional, private by default)"
                  value={regPhone}
                  onChange={(e) => setRegPhone(e.target.value)}
                  placeholder="+254 700 000000"
                />

                <PlushTextField
                  label="Password (8+ characters)"
                  required
                  type="password"
                  minLength={8}
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  placeholder="Create a strong password"
                />

                <div className="flex gap-2 pt-2">
                  <PlushButton type="button" variant="secondary" onClick={() => setMode('welcome')}>
                    Back
                  </PlushButton>
                  <PlushButton type="submit" className="flex-1" loading={loading}>
                    Continue
                  </PlushButton>
                </div>
              </form>
            )}

            {mode === 'verify' && (
              <form onSubmit={handleVerifyEmail} className="space-y-4">
                <div className="flex items-center gap-2 text-[#DF6698]">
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
                {error && <div className="p-3 rounded-2xl bg-[#C93B52]/15 text-[#E54D67] text-xs font-medium">{error}</div>}
                <PlushTextField
                  required
                  value={verifyCode}
                  onChange={(e) => setVerifyCode(e.target.value)}
                  placeholder="6-digit code"
                  className="font-mono-tabular tracking-widest"
                />
                <div className="flex gap-2">
                  <PlushButton type="button" variant="secondary" onClick={() => setMode('setup')}>
                    Skip for now
                  </PlushButton>
                  <PlushButton type="submit" className="flex-1" loading={loading}>
                    Verify & Continue
                  </PlushButton>
                </div>
              </form>
            )}

            {mode === 'setup' && (
              <form onSubmit={handleFinishSetup} className="space-y-4">
                <div className="flex items-center gap-2 text-[#3CD070]">
                  <CheckCircle2 className="w-5 h-5" />
                  <h2 className="font-display font-bold text-xl">Personalize your profile</h2>
                </div>
                <PlushTextField
                  label="Short bio"
                  value={setupBio}
                  onChange={(e) => setSetupBio(e.target.value)}
                  placeholder="What brings you to PURLA?"
                />
                <PlushTextField
                  label="Occupation or focus (optional)"
                  value={setupOccupation}
                  onChange={(e) => setSetupOccupation(e.target.value)}
                  placeholder="Designer, Writer, Researcher..."
                />
                <PlushTextField
                  label="Interests (comma-separated)"
                  value={setupInterests}
                  onChange={(e) => setSetupInterests(e.target.value)}
                  placeholder="design, textiles, privacy, sound"
                />
                <PlushButton type="submit" className="w-full" loading={loading}>
                  Enter PURLA Workspace
                </PlushButton>
              </form>
            )}

            {mode === 'recover' && (
              <div className="space-y-4">
                <h2 className="font-display font-bold text-2xl">Recover access</h2>
                {error && <div className="p-3 rounded-2xl bg-[#C93B52]/15 text-[#E54D67] text-xs font-medium">{error}</div>}
                {recStage === 'request' ? (
                  <form onSubmit={handleRecoveryRequest} className="space-y-4">
                    <PlushTextField
                      label="Account email"
                      required
                      type="email"
                      value={recEmail}
                      onChange={(e) => setRecEmail(e.target.value)}
                      placeholder="you@example.com"
                    />
                    <div className="flex gap-2">
                      <PlushButton type="button" variant="secondary" onClick={() => setMode('login')}>
                        Back
                      </PlushButton>
                      <PlushButton type="submit" className="flex-1" loading={loading}>
                        Send Recovery Code
                      </PlushButton>
                    </div>
                  </form>
                ) : (
                  <form onSubmit={handlePasswordReset} className="space-y-3">
                    {recHint && (
                      <p className="text-xs font-mono-tabular p-2 rounded-xl plush-felt-inset">
                        Recovery code: {recHint}
                      </p>
                    )}
                    <PlushTextField
                      required
                      value={recCode}
                      onChange={(e) => setRecCode(e.target.value)}
                      placeholder="Recovery code"
                    />
                    <PlushTextField
                      required
                      type="password"
                      minLength={8}
                      value={recNewPassword}
                      onChange={(e) => setRecNewPassword(e.target.value)}
                      placeholder="New password (8+ characters)"
                    />
                    <PlushButton type="submit" className="w-full" loading={loading}>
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
