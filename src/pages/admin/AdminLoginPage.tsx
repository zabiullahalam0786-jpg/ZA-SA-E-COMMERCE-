import React, { useEffect, useState } from 'react';
import { ArrowLeft, KeyRound, Lock, ShieldCheck, UserPlus } from 'lucide-react';
import { useStore } from '../../context/StoreContext.tsx';

interface AdminAuthStatus {
  bootstrapRequired: boolean;
  envPasscodeActive: boolean;
  envEmailConfigured: boolean;
  claimedAdminExists: boolean;
  databaseEngine: string;
}

export function AdminLoginPage() {
  const { navigate, adminUser, setAdminSession, showToast, refreshStorefrontData } = useStore();

  const [status, setStatus] = useState<AdminAuthStatus | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [fullName, setFullName] = useState('Zabiullah Alam');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (adminUser) {
      navigate('/admin');
      return;
    }

    fetch('/api/admin/auth/status')
      .then((res) => res.json())
      .then((data: AdminAuthStatus) => {
        setStatus(data);
      })
      .catch(() => {
        setError('Unable to check Super Admin authentication status.');
      })
      .finally(() => setLoadingStatus(false));
  }, [adminUser, navigate]);

  const handleBootstrap = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 10) {
      setError('Super Admin password must be at least 10 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/admin/auth/bootstrap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullName, email, phone, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Could not claim Super Admin account.');
      setAdminSession(data.token, data.admin);
      await refreshStorefrontData();
      showToast('Super Admin account claimed and signed in', 'success');
      navigate('/admin');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Setup failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/admin/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Authentication failed.');
      setAdminSession(data.token, data.admin);
      showToast(`Signed in as ${data.admin.fullName}`, 'success');
      navigate('/admin');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign in failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#090909] text-[#F7F5F0] flex flex-col justify-center py-12 px-4 sm:px-6">
      <div className="max-w-md w-full mx-auto space-y-6">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#D4AF67] hover:underline cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Return to ZA-SA Storefront</span>
        </button>

        <div className="bg-[#171717] border border-[#D4AF67]/30 p-7 sm:p-9 space-y-6 shadow-2xl">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 bg-[#090909] border border-[#D4AF67]/50 text-[#D4AF67] flex items-center justify-center shrink-0">
              {status?.bootstrapRequired ? (
                <UserPlus className="w-5 h-5" />
              ) : (
                <Lock className="w-5 h-5" />
              )}
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#D4AF67]">
                ZA-SA E-COMMERCE · Executive Governance
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#F7F5F0] mt-0.5">
                {loadingStatus
                  ? 'Verifying Auth Mode...'
                  : status?.bootstrapRequired
                    ? 'Claim Initial Super Admin'
                    : 'Super Admin Sign In'}
              </h1>
            </div>
          </div>

          {error && (
            <div className="bg-red-950/60 border border-red-700/60 p-3.5 text-xs text-red-200">
              {error}
            </div>
          )}

          {loadingStatus ? (
            <div className="space-y-3 animate-pulse">
              <div className="h-11 bg-[#090909]/60" />
              <div className="h-11 bg-[#090909]/60" />
              <div className="h-11 bg-[#D4AF67]/20" />
            </div>
          ) : status?.bootstrapRequired ? (
            <form onSubmit={handleBootstrap} className="space-y-4">
              <div className="bg-[#090909] border border-[#D4AF67]/30 p-3.5 text-xs text-[#F5F5F5]/80 leading-relaxed">
                <strong className="text-[#D4AF67]">First-Run Setup:</strong> No{' '}
                <span className="font-mono">ADMIN_PASSCODE</span> or claimed Super Admin exists yet. Claim the founding administrator account below—setup locks permanently afterward.
              </div>

              <div>
                <label htmlFor="adm-name" className="block text-xs font-semibold uppercase tracking-wider text-[#D4AF67] mb-1.5">
                  Admin Full Name
                </label>
                <input
                  id="adm-name"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full h-11 px-3.5 bg-[#090909] border border-[#F7F5F0]/20 text-sm text-[#F7F5F0] focus:outline-none focus:border-[#D4AF67]"
                />
              </div>

              <div>
                <label htmlFor="adm-email" className="block text-xs font-semibold uppercase tracking-wider text-[#D4AF67] mb-1.5">
                  Super Admin Email
                </label>
                <input
                  id="adm-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@yourdomain.com"
                  className="w-full h-11 px-3.5 bg-[#090909] border border-[#F7F5F0]/20 text-sm text-[#F7F5F0] focus:outline-none focus:border-[#D4AF67]"
                />
              </div>

              <div>
                <label htmlFor="adm-phone" className="block text-xs font-semibold uppercase tracking-wider text-[#D4AF67] mb-1.5">
                  Phone (Optional)
                </label>
                <input
                  id="adm-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98000 00000"
                  className="w-full h-11 px-3.5 bg-[#090909] border border-[#F7F5F0]/20 text-sm text-[#F7F5F0] focus:outline-none focus:border-[#D4AF67]"
                />
              </div>

              <div>
                <label htmlFor="adm-pw" className="block text-xs font-semibold uppercase tracking-wider text-[#D4AF67] mb-1.5">
                  Choose Password (10+ characters)
                </label>
                <input
                  id="adm-pw"
                  type="password"
                  required
                  minLength={10}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 10 characters"
                  className="w-full h-11 px-3.5 bg-[#090909] border border-[#F7F5F0]/20 text-sm text-[#F7F5F0] focus:outline-none focus:border-[#D4AF67]"
                />
              </div>

              <div>
                <label htmlFor="adm-pw2" className="block text-xs font-semibold uppercase tracking-wider text-[#D4AF67] mb-1.5">
                  Confirm Password
                </label>
                <input
                  id="adm-pw2"
                  type="password"
                  required
                  minLength={10}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat password"
                  className="w-full h-11 px-3.5 bg-[#090909] border border-[#F7F5F0]/20 text-sm text-[#F7F5F0] focus:outline-none focus:border-[#D4AF67]"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[46px] bg-[#D4AF67] hover:bg-[#F7F5F0] disabled:opacity-60 text-[#090909] text-xs font-semibold uppercase tracking-[0.16em] transition-colors cursor-pointer"
              >
                {submitting ? 'Claiming Super Admin...' : 'Claim & Enter Admin Console'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleLogin} className="space-y-4">
              {status?.envPasscodeActive && (
                <div className="bg-[#090909] border border-[#D4AF67]/30 p-3.5 text-xs text-[#F5F5F5]/85 flex items-start gap-2.5">
                  <KeyRound className="w-4 h-4 text-[#D4AF67] shrink-0 mt-0.5" />
                  <span>
                    Server-side <span className="font-mono text-[#D4AF67]">ADMIN_PASSCODE</span>
                    {status.envEmailConfigured ? (
                      <>
                        {' '}and <span className="font-mono text-[#D4AF67]">ADMIN_EMAIL</span>
                      </>
                    ) : null}{' '}
                    verification is enforced.
                  </span>
                </div>
              )}

              <div>
                <label htmlFor="adm-login-email" className="block text-xs font-semibold uppercase tracking-wider text-[#D4AF67] mb-1.5">
                  Admin Email
                </label>
                <input
                  id="adm-login-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter Super Admin email"
                  className="w-full h-11 px-3.5 bg-[#090909] border border-[#F7F5F0]/20 text-sm text-[#F7F5F0] focus:outline-none focus:border-[#D4AF67]"
                />
              </div>

              <div>
                <label htmlFor="adm-login-pw" className="block text-xs font-semibold uppercase tracking-wider text-[#D4AF67] mb-1.5">
                  {status?.envPasscodeActive ? 'Admin Passcode' : 'Password'}
                </label>
                <input
                  id="adm-login-pw"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter server-verified credential"
                  className="w-full h-11 px-3.5 bg-[#090909] border border-[#F7F5F0]/20 text-sm text-[#F7F5F0] focus:outline-none focus:border-[#D4AF67]"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[46px] bg-[#D4AF67] hover:bg-[#F7F5F0] disabled:opacity-60 text-[#090909] text-xs font-semibold uppercase tracking-[0.16em] transition-colors cursor-pointer"
              >
                {submitting ? 'Authenticating...' : 'Sign In to Super Admin'}
              </button>
            </form>
          )}
        </div>

        <div className="flex items-center justify-center gap-2 text-xs text-[#F5F5F5]/60">
          <ShieldCheck className="w-4 h-4 text-[#D4AF67]" />
          <span>SQLite Persistent Governance · scrypt + HMAC Bearer Auth</span>
        </div>
      </div>
    </div>
  );
}
