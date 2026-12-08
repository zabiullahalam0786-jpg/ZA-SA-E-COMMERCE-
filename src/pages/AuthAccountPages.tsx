import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Bell,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  Edit3,
  Eye,
  Gift,
  Heart,
  HelpCircle,
  KeyRound,
  LogOut,
  MailCheck,
  MapPin,
  MessageSquare,
  Package,
  RefreshCw,
  RotateCcw,
  Scale,
  Send,
  ShoppingBag,
  Smartphone,
  Star,
  Store,
  Tag,
  Trash2,
  Truck,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import {
  CATEGORIES,
  CouponRecord,
  CustomerNotificationRecord,
  CustomerOrderRecord,
  CustomerRewardsSummary,
  DeliveryStatus,
  formatINR,
  FulfillmentMode,
  PaymentRecord,
  Product,
  ProductReviewRecord,
  ReturnRequestRecord,
  RewardTransactionRecord,
  SupportTicketCategory,
  SupportTicketPriority,
  SupportTicketRecord,
} from '../shared/marketplace.ts';
import { launchRazorpayStandardCheckout } from '../shared/razorpayCheckout.ts';

export function LoginPage() {
  const { navigate, setSession, showToast } = useStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Sign in failed.');
      }
      setSession(data.token, data.user);
      showToast(`Welcome back, ${data.user.fullName}`, 'success');
      navigate('/account');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto px-4 sm:px-6 py-12 space-y-6">
      <div className="bg-white border border-[#090909]/10 p-7 sm:p-9 space-y-6">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#66512D]">
            Private Client Sign In
          </p>
          <h1 className="font-display text-3xl font-semibold text-[#090909] mt-1">
            Sign in to ZA-SA
          </h1>
          <p className="text-sm text-[#171717]/70 mt-1">
            Authenticates against the persistent Express SQLite store with scrypt password verification.
          </p>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 p-3.5 text-xs text-red-800">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-xs font-semibold uppercase tracking-wider text-[#090909] mb-1.5">
              Email Address
            </label>
            <input
              id="login-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="client@example.com"
              className="w-full h-11 px-3.5 bg-[#F7F5F0] border border-[#090909]/15 text-sm text-[#090909] focus:outline-none focus:border-[#D4AF67]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label htmlFor="login-password" className="block text-xs font-semibold uppercase tracking-wider text-[#090909]">
                Password
              </label>
              <button
                type="button"
                onClick={() => navigate('/forgot-password')}
                className="text-xs font-semibold text-[#66512D] hover:text-[#090909] underline cursor-pointer"
              >
                Forgot password?
              </button>
            </div>
            <input
              id="login-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 8 characters"
              className="w-full h-11 px-3.5 bg-[#F7F5F0] border border-[#090909]/15 text-sm text-[#090909] focus:outline-none focus:border-[#D4AF67]"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[46px] bg-[#090909] hover:bg-[#171717] disabled:opacity-60 text-[#F7F5F0] border border-[#D4AF67]/40 text-xs font-semibold uppercase tracking-[0.16em] transition-colors cursor-pointer"
          >
            {submitting ? 'Verifying...' : 'Sign In'}
          </button>
        </form>

        <div className="pt-4 border-t border-[#090909]/10 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#171717]/70">
          <div className="flex items-center gap-3">
            <span>New to ZA-SA?</span>
            <button
              type="button"
              onClick={() => navigate('/verify-email')}
              className="text-[#66512D] hover:text-[#090909] underline cursor-pointer"
            >
              Verify Email Token
            </button>
          </div>
          <button
            type="button"
            onClick={() => navigate('/register')}
            className="font-semibold text-[#090909] hover:text-[#66512D] underline cursor-pointer"
          >
            Create Private Client Account
          </button>
        </div>
      </div>

      {/* Super Admin Portal Access */}
      <div className="bg-[#090909] text-[#F7F5F0] border border-[#D4AF67]/30 p-5 flex items-start justify-between gap-3 text-xs">
        <div className="flex items-start gap-3">
          <KeyRound className="w-4 h-4 text-[#D4AF67] shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-[#D4AF67]">Super Admin Governance Console</p>
            <p className="mt-1 leading-relaxed text-[#F5F5F5]/75">
              Marketplace moderation and administration require dedicated server-verified credentials.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => navigate('/admin/login')}
          className="px-3.5 py-2 bg-[#D4AF67] hover:bg-[#F7F5F0] text-[#090909] font-semibold uppercase tracking-wider whitespace-nowrap shrink-0 cursor-pointer"
        >
          Admin Portal
        </button>
      </div>
    </div>
  );
}

export function RegisterPage() {
  const { navigate, setSession, showToast } = useStore();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullName, email, phone, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Registration failed.');
      }
      setSession(data.token, data.user);
      showToast('Client account registered in SQLite', 'success');
      navigate('/account');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to register.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto px-4 sm:px-6 py-12">
      <div className="bg-white border border-[#090909]/10 p-7 sm:p-9 space-y-6">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#66512D]">
            Client Registration
          </p>
          <h1 className="font-display text-3xl font-semibold text-[#090909] mt-1">
            Create Your Account
          </h1>
          <p className="text-sm text-[#171717]/70 mt-1">
            Register as a Customer on the Express SQLite store. Credentials are salted and scrypt-hashed server-side.
          </p>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 p-3.5 text-xs text-red-800">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="reg-name" className="block text-xs font-semibold uppercase tracking-wider text-[#090909] mb-1.5">
              Full Name
            </label>
            <input
              id="reg-name"
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Aarav Mehta"
              className="w-full h-11 px-3.5 bg-[#F7F5F0] border border-[#090909]/15 text-sm text-[#090909] focus:outline-none focus:border-[#D4AF67]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="reg-email" className="block text-xs font-semibold uppercase tracking-wider text-[#090909] mb-1.5">
                Email Address
              </label>
              <input
                id="reg-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full h-11 px-3.5 bg-[#F7F5F0] border border-[#090909]/15 text-sm text-[#090909] focus:outline-none focus:border-[#D4AF67]"
              />
            </div>

            <div>
              <label htmlFor="reg-phone" className="block text-xs font-semibold uppercase tracking-wider text-[#090909] mb-1.5">
                Phone (Optional)
              </label>
              <input
                id="reg-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98765 43210"
                className="w-full h-11 px-3.5 bg-[#F7F5F0] border border-[#090909]/15 text-sm text-[#090909] focus:outline-none focus:border-[#D4AF67]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="reg-password" className="block text-xs font-semibold uppercase tracking-wider text-[#090909] mb-1.5">
              Password (8+ characters)
            </label>
            <input
              id="reg-password"
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Create a strong password"
              className="w-full h-11 px-3.5 bg-[#F7F5F0] border border-[#090909]/15 text-sm text-[#090909] focus:outline-none focus:border-[#D4AF67]"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[46px] bg-[#090909] hover:bg-[#171717] disabled:opacity-60 text-[#F7F5F0] border border-[#D4AF67]/40 text-xs font-semibold uppercase tracking-[0.16em] transition-colors cursor-pointer"
          >
            {submitting ? 'Creating Account...' : 'Create Customer Account'}
          </button>
        </form>

        <div className="pt-4 border-t border-[#090909]/10 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#171717]/70">
          <span>Already registered?</span>
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="font-semibold text-[#090909] hover:text-[#66512D] underline cursor-pointer"
          >
            Sign In Instead
          </button>
        </div>
      </div>
    </div>
  );
}

export function ForgotPasswordPage() {
  const { navigate, readiness, showToast } = useStore();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setStatusMessage(null);
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Could not dispatch password reset email.');
      }
      setStatusMessage(data?.message || 'Password reset email dispatched.');
      showToast('Password reset email dispatched', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to process password reset request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto px-4 sm:px-6 py-12">
      <div className="bg-white border border-[#090909]/10 p-7 sm:p-9 space-y-6">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#66512D]">
            Credential Recovery
          </p>
          <h1 className="font-display text-3xl font-semibold text-[#090909] mt-1">
            Reset Your Password
          </h1>
          <p className="text-sm text-[#171717]/70 mt-1">
            Requests a signed 30-minute reset link via the server-configured email webhook.
          </p>
        </div>

        {!readiness.emailVerificationConfigured && (
          <div className="bg-[#F7F5F0] border border-[#090909]/15 p-4 text-xs text-[#171717]/85 space-y-1.5">
            <p className="font-semibold text-[#090909] flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-[#66512D] shrink-0" />
              <span>Email Delivery Gateway Not Configured</span>
            </p>
            <p className="text-[#66512D] leading-relaxed">
              Server environment <span className="font-mono">EMAIL_WEBHOOK_URL</span> is unset, so outbound reset emails cannot be sent from this server. If you received a token directly or have signed in elsewhere, you can still complete a token reset below.
            </p>
          </div>
        )}

        {error && (
          <div className="bg-red-50 border border-red-200 p-3.5 text-xs text-red-800">{error}</div>
        )}
        {statusMessage && (
          <div className="bg-[#F7F5F0] border border-[#D4AF67] p-3.5 text-xs text-[#090909]">
            {statusMessage}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="forgot-email" className="block text-xs font-semibold uppercase tracking-wider text-[#090909] mb-1.5">
              Registered Email Address
            </label>
            <input
              id="forgot-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="client@example.com"
              className="w-full h-11 px-3.5 bg-[#F7F5F0] border border-[#090909]/15 text-sm text-[#090909] focus:outline-none focus:border-[#D4AF67]"
            />
          </div>

          <button
            type="submit"
            disabled={submitting || !readiness.emailVerificationConfigured}
            className="w-full min-h-[46px] bg-[#090909] hover:bg-[#171717] disabled:opacity-50 text-[#F7F5F0] border border-[#D4AF67]/40 text-xs font-semibold uppercase tracking-[0.16em] cursor-pointer"
          >
            {submitting ? 'Dispatching...' : 'Send Reset Link'}
          </button>
        </form>

        <div className="pt-4 border-t border-[#090909]/10 flex flex-wrap items-center justify-between gap-2 text-xs">
          <button
            type="button"
            onClick={() => navigate('/reset-password')}
            className="font-semibold text-[#66512D] hover:text-[#090909] underline cursor-pointer"
          >
            Have a reset token?
          </button>
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="font-semibold text-[#090909] hover:text-[#66512D] underline cursor-pointer"
          >
            Back to Sign In
          </button>
        </div>
      </div>
    </div>
  );
}

export function ResetPasswordPage() {
  const { currentSearch, navigate, showToast } = useStore();
  const initialToken = new URLSearchParams(currentSearch).get('token') || '';
  const [token, setToken] = useState(initialToken);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const t = new URLSearchParams(currentSearch).get('token');
    if (t) setToken(t);
  }, [currentSearch]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: token.trim(), newPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Could not reset password.');
      }
      setCompleted(true);
      showToast('Password updated and previous sessions revoked', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reset password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto px-4 sm:px-6 py-12">
      <div className="bg-white border border-[#090909]/10 p-7 sm:p-9 space-y-6">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#66512D]">
            Credential Reset
          </p>
          <h1 className="font-display text-3xl font-semibold text-[#090909] mt-1">
            Set New Password
          </h1>
          <p className="text-sm text-[#171717]/70 mt-1">
            Consumes a single-use reset token, updates your scrypt password hash, and invalidates older sessions.
          </p>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 p-3.5 text-xs text-red-800">{error}</div>
        )}

        {completed ? (
          <div className="space-y-4">
            <div className="bg-[#F7F5F0] border border-[#D4AF67] p-4 text-xs text-[#090909] flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-[#090909] shrink-0 mt-0.5" />
              <span>Your password has been updated and prior tokens revoked. Sign in with your new credentials.</span>
            </div>
            <button
              type="button"
              onClick={() => navigate('/login')}
              className="w-full min-h-[46px] bg-[#090909] text-[#D4AF67] text-xs font-semibold uppercase tracking-[0.16em] cursor-pointer"
            >
              Sign In Now
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="reset-token" className="block text-xs font-semibold uppercase tracking-wider text-[#090909] mb-1.5">
                Reset Token
              </label>
              <input
                id="reset-token"
                type="text"
                required
                value={token}
                onChange={(e) => setToken(e.target.value)}
                placeholder="Paste reset token"
                className="w-full h-11 px-3.5 bg-[#F7F5F0] border border-[#090909]/15 font-mono text-xs text-[#090909]"
              />
            </div>

            <div>
              <label htmlFor="reset-new-pw" className="block text-xs font-semibold uppercase tracking-wider text-[#090909] mb-1.5">
                New Password (8+ characters)
              </label>
              <input
                id="reset-new-pw"
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full h-11 px-3.5 bg-[#F7F5F0] border border-[#090909]/15 text-sm text-[#090909]"
              />
            </div>

            <div>
              <label htmlFor="reset-confirm-pw" className="block text-xs font-semibold uppercase tracking-wider text-[#090909] mb-1.5">
                Confirm New Password
              </label>
              <input
                id="reset-confirm-pw"
                type="password"
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full h-11 px-3.5 bg-[#F7F5F0] border border-[#090909]/15 text-sm text-[#090909]"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[46px] bg-[#090909] hover:bg-[#171717] text-[#F7F5F0] text-xs font-semibold uppercase tracking-[0.16em] cursor-pointer"
            >
              {submitting ? 'Updating Password...' : 'Confirm Password Reset'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export function VerifyEmailPage() {
  const { currentSearch, navigate, refreshUser, showToast, user } = useStore();
  const initialToken = new URLSearchParams(currentSearch).get('token') || '';
  const [token, setToken] = useState(initialToken);
  const [verifying, setVerifying] = useState(false);
  const [verifiedEmail, setVerifiedEmail] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const autoVerifiedRef = useRef<string | null>(null);

  const verifyToken = useCallback(
    async (rawToken: string) => {
      const cleaned = rawToken.trim();
      if (!cleaned) return;
      setVerifying(true);
      setError(null);
      try {
        const res = await fetch('/api/auth/email/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token: cleaned }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data?.error || 'Email verification token invalid or expired.');
        }
        setVerifiedEmail(data?.email || 'Verified');
        await refreshUser();
        showToast('Email address verified', 'success');
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to verify email.');
      } finally {
        setVerifying(false);
      }
    },
    [refreshUser, showToast],
  );

  useEffect(() => {
    const queryToken = new URLSearchParams(currentSearch).get('token') || '';
    if (queryToken && autoVerifiedRef.current !== queryToken) {
      autoVerifiedRef.current = queryToken;
      setToken(queryToken);
      void verifyToken(queryToken);
    }
  }, [currentSearch, verifyToken]);

  return (
    <div className="max-w-lg mx-auto px-4 sm:px-6 py-12">
      <div className="bg-white border border-[#090909]/10 p-7 sm:p-9 space-y-6">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#66512D]">
            Email Verification
          </p>
          <h1 className="font-display text-3xl font-semibold text-[#090909] mt-1">
            Confirm Your Email
          </h1>
          <p className="text-sm text-[#171717]/70 mt-1">
            Verifies your single-use email token directly against SQLite.
          </p>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 p-3.5 text-xs text-red-800">{error}</div>
        )}

        {verifiedEmail ? (
          <div className="space-y-4">
            <div className="bg-[#F7F5F0] border border-[#D4AF67] p-4 text-xs text-[#090909] flex items-start gap-2.5">
              <MailCheck className="w-4 h-4 text-[#090909] shrink-0 mt-0.5" />
              <span>
                Email address <span className="font-semibold">{verifiedEmail}</span> is now verified.
              </span>
            </div>
            <button
              type="button"
              onClick={() => navigate(user ? '/account?tab=profile' : '/login')}
              className="w-full min-h-[46px] bg-[#090909] text-[#D4AF67] text-xs font-semibold uppercase tracking-[0.16em] cursor-pointer"
            >
              {user ? 'Return to Account Profile' : 'Proceed to Sign In'}
            </button>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void verifyToken(token);
            }}
            className="space-y-4"
          >
            <div>
              <label htmlFor="verify-email-token" className="block text-xs font-semibold uppercase tracking-wider text-[#090909] mb-1.5">
                Verification Token
              </label>
              <input
                id="verify-email-token"
                type="text"
                required
                value={token}
                onChange={(e) => setToken(e.target.value)}
                placeholder="Paste verification token"
                className="w-full h-11 px-3.5 bg-[#F7F5F0] border border-[#090909]/15 font-mono text-xs text-[#090909]"
              />
            </div>

            <button
              type="submit"
              disabled={verifying}
              className="w-full min-h-[46px] bg-[#090909] hover:bg-[#171717] text-[#F7F5F0] text-xs font-semibold uppercase tracking-[0.16em] cursor-pointer"
            >
              {verifying ? 'Verifying Token...' : 'Verify Email Address'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

type AccountTab =
  | 'overview'
  | 'profile'
  | 'orders'
  | 'payments'
  | 'returns'
  | 'wishlist'
  | 'reviews'
  | 'rewards'
  | 'addresses'
  | 'notifications'
  | 'support'
  | 'recent';

const RETURN_REASONS = [
  'Damaged / Defective Item',
  'Wrong Variant / Size Received',
  'Item Not As Described',
  'Quality Not Satisfactory',
  'Missing Parts or Accessories',
];

const SHIPMENT_STEPS = [
  { key: 'placed', label: 'Order Placed' },
  { key: 'awaiting_dispatch', label: 'Awaiting Dispatch' },
  { key: 'picked_up', label: 'Picked Up' },
  { key: 'in_transit', label: 'In Transit' },
  { key: 'delivered', label: 'Delivered' },
] as const;

function getShipmentStepIndex(status: DeliveryStatus): number {
  switch (status) {
    case 'awaiting_dispatch':
      return 1;
    case 'picked_up':
      return 2;
    case 'in_transit':
    case 'out_for_delivery':
      return 3;
    case 'delivered':
      return 4;
    default:
      return 0;
  }
}

function statusBadgeClass(status: string): string {
  switch (status) {
    case 'delivered':
    case 'refunded':
    case 'processed_manual':
    case 'settled_to_seller':
    case 'captured':
    case 'cod_collected':
    case 'collected':
    case 'remitted_to_seller':
    case 'razorpay_processed':
    case 'approved':
      return 'bg-[#090909] text-[#D4AF67] border border-[#D4AF67]/40';
    case 'cancelled':
    case 'rejected':
    case 'voided':
    case 'exception':
    case 'failed':
    case 'failed_delivery':
    case 'razorpay_failed':
      return 'bg-red-50 text-red-800 border border-red-200';
    case 'shipped':
    case 'in_transit':
    case 'out_for_delivery':
    case 'picked_up':
    case 'received':
    case 'refund_pending':
      return 'bg-[#66512D]/15 text-[#090909] border border-[#66512D]/30';
    default:
      return 'bg-[#F7F5F0] text-[#66512D] border border-[#090909]/15';
  }
}

export function CustomerAccountPage({ initialTab }: { initialTab?: AccountTab }) {
  const {
    user,
    authToken,
    currentSearch,
    setSession,
    logout,
    navigate,
    refreshUser,
    readiness,
    cartCount,
    wishlistIds,
    compareIds,
    setCompareModalOpen,
    recentlyViewedIds,
    hydrateProductIds,
    addToCart,
    toggleWishlist,
    moveWishlistItemToCart,
    isWishlisted,
    removeRecentlyViewed,
    showToast,
  } = useStore();

  const [activeTab, setActiveTab] = useState<AccountTab>(initialTab || 'overview');
  const [label, setLabel] = useState('Residence');
  const [recipient, setRecipient] = useState('');
  const [addrPhone, setAddrPhone] = useState('');
  const [line1, setLine1] = useState('');
  const [line2, setLine2] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [isDefaultAddr, setIsDefaultAddr] = useState(false);
  const [editingAddrId, setEditingAddrId] = useState<string | null>(null);
  const [savingAddr, setSavingAddr] = useState(false);
  const [removingAddrId, setRemovingAddrId] = useState<string | null>(null);

  const [orders, setOrders] = useState<CustomerOrderRecord[]>([]);
  const [returns, setReturns] = useState<ReturnRequestRecord[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [notifications, setNotifications] = useState<CustomerNotificationRecord[]>([]);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [tickets, setTickets] = useState<SupportTicketRecord[]>([]);
  const [recentProducts, setRecentProducts] = useState<Product[]>([]);
  const [wishlistProducts, setWishlistProducts] = useState<Product[]>([]);
  const [rewardsSummary, setRewardsSummary] = useState<CustomerRewardsSummary | null>(null);
  const [rewardTransactions, setRewardTransactions] = useState<RewardTransactionRecord[]>([]);
  const [availableCoupons, setAvailableCoupons] = useState<CouponRecord[]>([]);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [myReviews, setMyReviews] = useState<ProductReviewRecord[]>([]);
  const [editingReviewId, setEditingReviewId] = useState<string | null>(null);
  const [editReviewRating, setEditReviewRating] = useState(5);
  const [editReviewTitle, setEditReviewTitle] = useState('');
  const [editReviewComment, setEditReviewComment] = useState('');
  const [savingReviewEdit, setSavingReviewEdit] = useState(false);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [cancellingOrderId, setCancellingOrderId] = useState<string | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [submittingCancel, setSubmittingCancel] = useState(false);
  const [retryingOrderId, setRetryingOrderId] = useState<string | null>(null);

  // Profile & security state
  const [profFullName, setProfFullName] = useState('');
  const [profPhone, setProfPhone] = useState('');
  const [profDept, setProfDept] = useState('');
  const [profFulfillment, setProfFulfillment] = useState<'zasa_managed' | 'seller_managed' | 'mixed'>('mixed');
  const [profNewsletter, setProfNewsletter] = useState(false);
  const [profDeliveryNotes, setProfDeliveryNotes] = useState('');
  const [profBio, setProfBio] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const [sendingEmailVerify, setSendingEmailVerify] = useState(false);
  const [otpPhone, setOtpPhone] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpRequested, setOtpRequested] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);

  const [curPw, setCurPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [savingPw, setSavingPw] = useState(false);

  // Support ticket state
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketCategory, setTicketCategory] = useState<SupportTicketCategory>('order');
  const [ticketPriority, setTicketPriority] = useState<SupportTicketPriority>('normal');
  const [ticketOrderId, setTicketOrderId] = useState('');
  const [ticketMessage, setTicketMessage] = useState('');
  const [creatingTicket, setCreatingTicket] = useState(false);
  const [activeTicketId, setActiveTicketId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [sendingReply, setSendingReply] = useState(false);

  const [returnTarget, setReturnTarget] = useState<{
    orderId: string;
    subOrderId: string;
    productId: string;
    productTitle: string;
    maxQty: number;
  } | null>(null);
  const [returnQty, setReturnQty] = useState(1);
  const [returnReason, setReturnReason] = useState(RETURN_REASONS[0]);
  const [returnDetails, setReturnDetails] = useState('');
  const [submittingReturn, setSubmittingReturn] = useState(false);

  useEffect(() => {
    const queryTab = new URLSearchParams(currentSearch).get('tab');
    const validTabs: AccountTab[] = [
      'overview',
      'profile',
      'orders',
      'payments',
      'returns',
      'wishlist',
      'reviews',
      'rewards',
      'addresses',
      'notifications',
      'support',
      'recent',
    ];
    if (queryTab && validTabs.includes(queryTab as AccountTab)) {
      setActiveTab(queryTab as AccountTab);
    } else if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab, currentSearch]);

  useEffect(() => {
    if (user) {
      setProfFullName(user.fullName || '');
      setProfPhone(user.phone || '');
      setOtpPhone(user.phone || '');
      setProfDept(user.profile?.preferredDepartment || '');
      setProfFulfillment(user.profile?.preferredFulfillment || 'mixed');
      setProfNewsletter(Boolean(user.profile?.newsletterOptIn));
      setProfDeliveryNotes(user.profile?.deliveryNotes || '');
      setProfBio(user.profile?.bio || '');
    }
  }, [user]);

  useEffect(() => {
    let cancelled = false;
    if (recentlyViewedIds.length === 0) {
      setRecentProducts([]);
      return;
    }
    void hydrateProductIds(recentlyViewedIds).then((items) => {
      if (!cancelled) setRecentProducts(items);
    });
    return () => {
      cancelled = true;
    };
  }, [recentlyViewedIds, hydrateProductIds]);

  useEffect(() => {
    let cancelled = false;
    if (wishlistIds.length === 0) {
      setWishlistProducts([]);
      return;
    }
    void hydrateProductIds(wishlistIds).then((items) => {
      if (!cancelled) setWishlistProducts(items);
    });
    return () => {
      cancelled = true;
    };
  }, [wishlistIds, hydrateProductIds]);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/coupons/available')
      .then((res) => (res.ok ? res.json() : { coupons: [] }))
      .then((data: { coupons?: CouponRecord[] }) => {
        if (!cancelled) setAvailableCoupons(data.coupons || []);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const loadOrdersAndReturns = useCallback(async () => {
    if (!authToken) {
      setOrders([]);
      setReturns([]);
      setPayments([]);
      setNotifications([]);
      setUnreadNotifications(0);
      setTickets([]);
      setRewardsSummary(null);
      setRewardTransactions([]);
      setMyReviews([]);
      return;
    }
    setLoadingOrders(true);
    try {
      const headers = { Authorization: `Bearer ${authToken}` };
      const [
        ordersRes,
        returnsRes,
        paymentsRes,
        notifRes,
        ticketsRes,
        rewardsRes,
        reviewsRes,
      ] = await Promise.all([
        fetch('/api/orders/my', { headers }),
        fetch('/api/returns/my', { headers }),
        fetch('/api/payments/my', { headers }),
        fetch('/api/notifications', { headers }),
        fetch('/api/support/tickets', { headers }),
        fetch('/api/rewards/my', { headers }),
        fetch('/api/reviews/my', { headers }),
      ]);
      if (ordersRes.ok) {
        const data = (await ordersRes.json()) as { orders: CustomerOrderRecord[] };
        setOrders(data.orders || []);
      }
      if (returnsRes.ok) {
        const data = (await returnsRes.json()) as { returns: ReturnRequestRecord[] };
        setReturns(data.returns || []);
      }
      if (paymentsRes.ok) {
        const data = (await paymentsRes.json()) as { payments: PaymentRecord[] };
        setPayments(data.payments || []);
      }
      if (notifRes.ok) {
        const data = (await notifRes.json()) as {
          notifications: CustomerNotificationRecord[];
          unreadCount: number;
        };
        setNotifications(data.notifications || []);
        setUnreadNotifications(data.unreadCount || 0);
      }
      if (ticketsRes.ok) {
        const data = (await ticketsRes.json()) as { tickets: SupportTicketRecord[] };
        setTickets(data.tickets || []);
      }
      if (rewardsRes.ok) {
        const data = (await rewardsRes.json()) as {
          summary?: CustomerRewardsSummary;
          transactions?: RewardTransactionRecord[];
          availableCoupons?: CouponRecord[];
        };
        if (data.summary) setRewardsSummary(data.summary);
        setRewardTransactions(data.transactions || []);
        if (data.availableCoupons) setAvailableCoupons(data.availableCoupons);
      }
      if (reviewsRes.ok) {
        const data = (await reviewsRes.json()) as { reviews: ProductReviewRecord[] };
        setMyReviews(data.reviews || []);
      }
    } catch {
      // ignore transient error
    } finally {
      setLoadingOrders(false);
    }
  }, [authToken]);

  useEffect(() => {
    void loadOrdersAndReturns();
  }, [loadOrdersAndReturns]);

  const handleCopyCouponCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      showToast(`Coupon ${code} copied — apply in your bag at checkout`, 'success');
      setTimeout(() => setCopiedCode((prev) => (prev === code ? null : prev)), 2500);
    } catch {
      showToast(`Use code ${code} at checkout`, 'info');
    }
  };

  const handleSaveReviewEdit = async (reviewId: string) => {
    if (!authToken) return;
    setSavingReviewEdit(true);
    try {
      const res = await fetch(`/api/reviews/${encodeURIComponent(reviewId)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          rating: editReviewRating,
          title: editReviewTitle.trim(),
          comment: editReviewComment.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Could not update review.');
      setEditingReviewId(null);
      await loadOrdersAndReturns();
      showToast('Review updated', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Review update failed', 'error');
    } finally {
      setSavingReviewEdit(false);
    }
  };

  const handleDeleteReview = async (reviewId: string) => {
    if (!authToken) return;
    try {
      const res = await fetch(`/api/reviews/${encodeURIComponent(reviewId)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Could not delete review.');
      await loadOrdersAndReturns();
      showToast('Review deleted', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Review deletion failed', 'error');
    }
  };

  const resetAddressForm = () => {
    setEditingAddrId(null);
    setLabel('Residence');
    setRecipient('');
    setAddrPhone('');
    setLine1('');
    setLine2('');
    setCity('');
    setStateName('');
    setPostalCode('');
    setIsDefaultAddr(false);
  };

  const handleAddOrUpdateAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authToken) return;
    setSavingAddr(true);
    try {
      const targetUrl = editingAddrId
        ? `/api/auth/addresses/${encodeURIComponent(editingAddrId)}`
        : '/api/auth/addresses';
      const res = await fetch(targetUrl, {
        method: editingAddrId ? 'PATCH' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          label,
          recipient: recipient.trim() || user?.fullName,
          phone: addrPhone.trim() || user?.phone,
          line1,
          line2,
          city,
          state: stateName,
          postalCode,
          isDefault: isDefaultAddr,
        }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err?.error || 'Could not save address');
      }
      await refreshUser();
      resetAddressForm();
      showToast(editingAddrId ? 'Delivery address updated' : 'Delivery address persisted to database', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save address', 'error');
    } finally {
      setSavingAddr(false);
    }
  };

  const handleSetDefaultAddress = async (addrId: string) => {
    if (!authToken) return;
    try {
      const res = await fetch(`/api/auth/addresses/${encodeURIComponent(addrId)}/default`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err?.error || 'Could not update default address');
      }
      await refreshUser();
      showToast('Default delivery address updated', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to set default address', 'error');
    }
  };

  const handleRemoveAddress = async (addrId: string) => {
    if (!authToken) return;
    setRemovingAddrId(addrId);
    try {
      const res = await fetch(`/api/auth/addresses/${encodeURIComponent(addrId)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err?.error || 'Could not remove address');
      }
      if (editingAddrId === addrId) resetAddressForm();
      await refreshUser();
      showToast('Saved address removed', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to remove address', 'error');
    } finally {
      setRemovingAddrId(null);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authToken) return;
    setSavingProfile(true);
    try {
      const res = await fetch('/api/auth/profile', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          fullName: profFullName,
          phone: profPhone,
          preferredDepartment: profDept,
          preferredFulfillment: profFulfillment,
          newsletterOptIn: profNewsletter,
          deliveryNotes: profDeliveryNotes,
          bio: profBio,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Profile update failed.');
      setSession(authToken, data.user);
      showToast('Customer profile updated in SQLite', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Profile update failed', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authToken) return;
    if (newPw !== confirmPw) {
      showToast('New passwords do not match.', 'error');
      return;
    }
    setSavingPw(true);
    try {
      const res = await fetch('/api/auth/password', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ currentPassword: curPw, newPassword: newPw }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Password change failed.');
      if (data.token && data.user) {
        setSession(data.token, data.user);
      }
      setCurPw('');
      setNewPw('');
      setConfirmPw('');
      await loadOrdersAndReturns();
      showToast(data?.message || 'Password updated and old sessions revoked.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Password change failed', 'error');
    } finally {
      setSavingPw(false);
    }
  };

  const handleRequestEmailVerification = async () => {
    if (!authToken) return;
    setSendingEmailVerify(true);
    try {
      const res = await fetch('/api/auth/email/request-verification', {
        method: 'POST',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Verification email failed.');
      await refreshUser();
      showToast(data?.message || 'Verification email sent', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to send verification email', 'error');
    } finally {
      setSendingEmailVerify(false);
    }
  };

  const handleRequestMobileOtp = async () => {
    if (!authToken) return;
    setSendingOtp(true);
    try {
      const res = await fetch('/api/auth/otp/request', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ phone: otpPhone }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Could not send mobile OTP.');
      setOtpRequested(true);
      showToast(data?.message || 'OTP sent to mobile number', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Mobile OTP send failed', 'error');
    } finally {
      setSendingOtp(false);
    }
  };

  const handleVerifyMobileOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authToken) return;
    setVerifyingOtp(true);
    try {
      const res = await fetch('/api/auth/otp/verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ phone: otpPhone, otp: otpCode }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Invalid OTP code.');
      if (data.user) setSession(authToken, data.user);
      setOtpCode('');
      setOtpRequested(false);
      showToast('Mobile number verified', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'OTP verification failed', 'error');
    } finally {
      setVerifyingOtp(false);
    }
  };

  const handleMarkNotificationRead = async (notifId: string) => {
    if (!authToken) return;
    try {
      const res = await fetch(`/api/notifications/${encodeURIComponent(notifId)}/read`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.ok) {
        const data = (await res.json()) as {
          notifications: CustomerNotificationRecord[];
          unreadCount: number;
        };
        setNotifications(data.notifications || []);
        setUnreadNotifications(data.unreadCount || 0);
        await refreshUser();
      }
    } catch {
      // ignore transient error
    }
  };

  const handleMarkAllNotificationsRead = async () => {
    if (!authToken) return;
    try {
      const res = await fetch('/api/notifications/read-all', {
        method: 'POST',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.ok) {
        const data = (await res.json()) as {
          notifications: CustomerNotificationRecord[];
          unreadCount: number;
        };
        setNotifications(data.notifications || []);
        setUnreadNotifications(data.unreadCount || 0);
        await refreshUser();
        showToast('All notifications marked read', 'info');
      }
    } catch {
      // ignore transient error
    }
  };

  const handleCreateSupportTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authToken) return;
    setCreatingTicket(true);
    try {
      const res = await fetch('/api/support/tickets', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          subject: ticketSubject,
          category: ticketCategory,
          priority: ticketPriority,
          orderId: ticketOrderId || undefined,
          message: ticketMessage,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Could not create support ticket.');
      setTicketSubject('');
      setTicketOrderId('');
      setTicketMessage('');
      await loadOrdersAndReturns();
      if (data?.ticket?.id) setActiveTicketId(data.ticket.id);
      showToast('Support concierge ticket created', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Ticket submission failed', 'error');
    } finally {
      setCreatingTicket(false);
    }
  };

  const handleReplySupportTicket = async (ticketId: string) => {
    if (!authToken || !replyText.trim()) return;
    setSendingReply(true);
    try {
      const res = await fetch(`/api/support/tickets/${encodeURIComponent(ticketId)}/reply`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ message: replyText }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Could not send reply.');
      setReplyText('');
      await loadOrdersAndReturns();
      showToast('Reply appended to ticket thread', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Reply failed', 'error');
    } finally {
      setSendingReply(false);
    }
  };

  const handleCancelOrder = async (orderId: string) => {
    if (!authToken) return;
    setSubmittingCancel(true);
    try {
      const res = await fetch(`/api/orders/my/${encodeURIComponent(orderId)}/cancel`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          reason: cancelReason.trim() || 'Cancelled by customer prior to dispatch',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Unable to cancel order.');
      }
      setCancellingOrderId(null);
      setCancelReason('');
      await Promise.all([loadOrdersAndReturns(), refreshUser()]);
      showToast(data?.message || 'Order cancelled and inventory restored.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Order cancellation failed', 'error');
    } finally {
      setSubmittingCancel(false);
    }
  };

  const handleSubmitReturn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authToken || !returnTarget) return;
    setSubmittingReturn(true);
    try {
      const res = await fetch('/api/returns', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          orderId: returnTarget.orderId,
          subOrderId: returnTarget.subOrderId,
          productId: returnTarget.productId,
          quantity: returnQty,
          reason: returnReason,
          details: returnDetails.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Could not submit return request.');
      }
      setReturnTarget(null);
      setReturnDetails('');
      setReturnQty(1);
      await loadOrdersAndReturns();
      showToast('Return request submitted for seller & admin review', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Return submission failed', 'error');
    } finally {
      setSubmittingReturn(false);
    }
  };

  const handleRetryRazorpayPayment = async (order: CustomerOrderRecord) => {
    if (!authToken) return;
    setRetryingOrderId(order.orderId);
    try {
      const createRes = await fetch('/api/payments/razorpay/create-order', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ orderId: order.orderId }),
      });
      const createData = await createRes.json();
      if (!createRes.ok) {
        throw new Error(createData?.error || 'Could not initialize Razorpay checkout for this order.');
      }

      const launched = await launchRazorpayStandardCheckout({
        keyId: createData.keyId,
        amountPaise: createData.amount,
        currency: createData.currency || 'INR',
        razorpayOrderId: createData.razorpayOrderId,
        zasaOrderId: order.orderId,
        customerName: createData.customerName || order.customerName,
        customerEmail: createData.customerEmail || order.customerEmail,
        customerPhone: createData.customerPhone || order.shippingPhone,
        onSuccess: async (rzpResponse) => {
          try {
            const verifyRes = await fetch('/api/payments/razorpay/verify', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${authToken}`,
              },
              body: JSON.stringify({
                orderId: order.orderId,
                ...rzpResponse,
              }),
            });
            const verifyData = await verifyRes.json();
            if (!verifyRes.ok) {
              throw new Error(verifyData?.error || 'Signature verification failed.');
            }
            await Promise.all([loadOrdersAndReturns(), refreshUser()]);
            showToast(verifyData?.message || 'Razorpay payment verified and captured.', 'success');
          } catch (err) {
            await loadOrdersAndReturns();
            showToast(err instanceof Error ? err.message : 'Payment verification failed', 'error');
          } finally {
            setRetryingOrderId(null);
          }
        },
        onFailed: async (rzpError) => {
          try {
            await fetch('/api/payments/razorpay/cancel-or-fail', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${authToken}`,
              },
              body: JSON.stringify({
                orderId: order.orderId,
                razorpay_order_id: rzpError?.metadata?.order_id || createData.razorpayOrderId,
                razorpay_payment_id: rzpError?.metadata?.payment_id || '',
                status: 'failed',
                failureCode: rzpError?.code || 'CHECKOUT_FAILED',
                failureDescription: rzpError?.description || rzpError?.reason || 'Razorpay checkout failed.',
              }),
            });
          } finally {
            await loadOrdersAndReturns();
            setRetryingOrderId(null);
            showToast(rzpError?.description || 'Payment attempt failed.', 'error');
          }
        },
        onDismiss: async () => {
          try {
            await fetch('/api/payments/razorpay/cancel-or-fail', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${authToken}`,
              },
              body: JSON.stringify({
                orderId: order.orderId,
                razorpay_order_id: createData.razorpayOrderId,
                status: 'cancelled',
                failureCode: 'CHECKOUT_DISMISSED',
                failureDescription: 'Customer closed Razorpay Checkout modal prior to payment completion.',
              }),
            });
          } finally {
            await loadOrdersAndReturns();
            setRetryingOrderId(null);
            showToast('Razorpay payment window closed.', 'info');
          }
        },
      });

      if (!launched.opened) {
        setRetryingOrderId(null);
        showToast(launched.error || 'Could not open Razorpay Checkout.', 'error');
      }
    } catch (err) {
      setRetryingOrderId(null);
      showToast(err instanceof Error ? err.message : 'Razorpay initialization failed', 'error');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-[#090909]/10 pb-5">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#66512D]">
            Client Profile, Orders &amp; Governance Architecture
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#090909] mt-1">
            {user ? `Welcome, ${user.fullName}` : 'Customer Account & Marketplace Roles'}
          </h1>
        </div>
        {user ? (
          <div className="flex items-center gap-2 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => void loadOrdersAndReturns()}
              className="min-h-[40px] px-3.5 border border-[#090909]/20 bg-white text-xs font-semibold text-[#090909] hover:border-[#D4AF67] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingOrders ? 'animate-spin' : ''}`} />
              <span>Sync Orders</span>
            </button>
            <button
              type="button"
              onClick={logout}
              className="min-h-[40px] px-4 border border-[#090909]/20 bg-white text-xs font-semibold text-[#090909] hover:text-red-700 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => navigate('/login')}
              className="min-h-[40px] px-4 bg-[#090909] text-[#F7F5F0] text-xs font-semibold uppercase tracking-wider cursor-pointer"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => navigate('/register')}
              className="min-h-[40px] px-4 bg-[#D4AF67] text-[#090909] text-xs font-semibold uppercase tracking-wider cursor-pointer"
            >
              Register
            </button>
          </div>
        )}
      </div>

      {/* Account Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#090909]/10 pb-3">
        {[
          { id: 'overview' as const, label: 'Overview' },
          { id: 'orders' as const, label: `Orders (${orders.length})` },
          { id: 'wishlist' as const, label: `Wishlist (${wishlistIds.length})` },
          {
            id: 'rewards' as const,
            label: user && rewardsSummary
              ? `Coupons & Rewards (${rewardsSummary.pointsBalance} pts)`
              : 'Coupons & Rewards',
          },
          { id: 'reviews' as const, label: `My Reviews (${myReviews.length})` },
          { id: 'addresses' as const, label: `Addresses (${user?.addresses.length ?? 0})` },
          { id: 'payments' as const, label: `Payments (${payments.length})` },
          { id: 'returns' as const, label: `Returns (${returns.length})` },
          {
            id: 'notifications' as const,
            label: `Notifications${unreadNotifications > 0 ? ` (${unreadNotifications} new)` : notifications.length > 0 ? ` (${notifications.length})` : ''}`,
          },
          { id: 'support' as const, label: `Support (${tickets.length})` },
          { id: 'recent' as const, label: `Recently Viewed (${recentlyViewedIds.length})` },
          { id: 'profile' as const, label: 'Profile & Security' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`min-h-[40px] px-3.5 text-xs font-semibold uppercase tracking-wider border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeTab === tab.id
                ? 'bg-[#090909] text-[#D4AF67] border-[#090909]'
                : 'bg-white text-[#090909] border-[#090909]/15 hover:border-[#D4AF67]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Orders & Live Shipment Tracking Tab */}
      {activeTab === 'orders' && (
        <section className="space-y-5">
          {!user ? (
            <div className="bg-white border border-[#090909]/10 p-8 text-center space-y-3">
              <Package className="w-8 h-8 text-[#66512D] mx-auto" />
              <h2 className="font-display text-2xl font-semibold text-[#090909]">
                Sign in to track your multi-seller orders
              </h2>
              <p className="text-sm text-[#171717]/70 max-w-md mx-auto">
                Customer order history, live courier timelines, pre-dispatch cancellations, and returns require your authenticated account.
              </p>
              <button
                type="button"
                onClick={() => navigate('/login')}
                className="min-h-[42px] px-6 bg-[#090909] text-[#F7F5F0] text-xs font-semibold uppercase tracking-wider cursor-pointer"
              >
                Sign In to View Orders
              </button>
            </div>
          ) : loadingOrders && orders.length === 0 ? (
            <div className="bg-white border border-[#090909]/10 p-8 text-center text-sm text-[#66512D]">
              Loading multi-seller order history from SQLite...
            </div>
          ) : orders.length === 0 ? (
            <div className="bg-white border border-[#090909]/10 p-8 text-center space-y-3">
              <Package className="w-8 h-8 text-[#66512D] mx-auto" />
              <h2 className="font-display text-2xl font-semibold text-[#090909]">No orders placed yet</h2>
              <p className="text-sm text-[#171717]/70">
                Explore our luxury departments to place a multi-seller order with atomic inventory tracking.
              </p>
              <button
                type="button"
                onClick={() => navigate('/products')}
                className="min-h-[42px] px-6 bg-[#090909] text-[#F7F5F0] text-xs font-semibold uppercase tracking-wider cursor-pointer"
              >
                Explore Catalog
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              {orders.map((order) => {
                const canCancel =
                  order.orderStatus !== 'cancelled' &&
                  order.orderStatus !== 'returned' &&
                  order.orderStatus !== 'delivered' &&
                  order.subOrders.every((sub) => sub.deliveryStatus === 'awaiting_dispatch');

                return (
                  <div key={order.orderId} className="bg-white border border-[#090909]/10 overflow-hidden">
                    {/* Order Header */}
                    <div className="bg-[#090909] text-[#F7F5F0] px-5 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-[#D4AF67]/25">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="font-mono text-sm font-bold text-[#D4AF67]">
                            {order.orderId}
                          </span>
                          <span className={`px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${statusBadgeClass(order.orderStatus)}`}>
                            {order.orderStatus}
                          </span>
                          <span className={`px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${statusBadgeClass(order.paymentState)}`}>
                            {order.paymentState.replace(/_/g, ' ')}
                          </span>
                        </div>
                        <p className="text-xs text-[#F5F5F5]/75">
                          Placed {new Date(order.createdAt).toLocaleString()} · Ship to: {order.shippingAddress}
                          {order.shippingPhone ? ` · Tel: ${order.shippingPhone}` : ''}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-3">
                        <div className="text-left lg:text-right">
                          <p className="text-[10px] uppercase tracking-wider text-[#D4AF67]">Order Total</p>
                          <p className="font-mono text-lg font-bold text-[#F7F5F0] tabular-nums">{formatINR(order.grandTotal)}</p>
                          {(Number(order.couponDiscount || 0) > 0 || Number(order.rewardDiscount || 0) > 0 || Number(order.rewardPointsEarned || 0) > 0) && (
                            <p className="text-[11px] font-mono text-[#D4AF67] mt-0.5 tabular-nums">
                              {Number(order.couponDiscount || 0) > 0 && `Coupon ${order.couponCode || ''}: -${formatINR(Number(order.couponDiscount || 0))}`}
                              {Number(order.couponDiscount || 0) > 0 && Number(order.rewardDiscount || 0) > 0 && ' · '}
                              {Number(order.rewardDiscount || 0) > 0 && `Points: -${formatINR(Number(order.rewardDiscount || 0))}`}
                              {Number(order.rewardPointsEarned || 0) > 0 && ` · +${order.rewardPointsEarned} pts`}
                            </p>
                          )}
                        </div>
                        {canCancel && cancellingOrderId !== order.orderId && (
                          <button
                            type="button"
                            onClick={() => setCancellingOrderId(order.orderId)}
                            className="min-h-[38px] px-3.5 bg-red-950/60 hover:bg-red-900 text-red-100 border border-red-400/30 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>Cancel Order</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Inline Cancellation Confirmation */}
                    {cancellingOrderId === order.orderId && (
                      <div className="bg-red-50 border-b border-red-200 p-4 flex flex-col sm:flex-row sm:items-center gap-3">
                        <input
                          type="text"
                          value={cancelReason}
                          onChange={(e) => setCancelReason(e.target.value)}
                          placeholder="Reason for cancellation (optional)"
                          className="flex-1 h-10 px-3 bg-white border border-red-300 text-xs text-[#090909]"
                        />
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={submittingCancel}
                            onClick={() => void handleCancelOrder(order.orderId)}
                            className="h-10 px-4 bg-red-700 hover:bg-red-800 text-white text-xs font-semibold cursor-pointer"
                          >
                            {submittingCancel ? 'Cancelling...' : 'Confirm Cancellation'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setCancellingOrderId(null);
                              setCancelReason('');
                            }}
                            className="h-10 px-3 bg-white border border-[#090909]/15 text-xs text-[#090909] cursor-pointer"
                          >
                            Keep Order
                          </button>
                        </div>
                      </div>
                    )}

                    {order.orderStatus === 'cancelled' && order.cancellationReason && (
                      <div className="bg-red-50/70 border-b border-red-100 px-5 py-2.5 text-xs text-red-800">
                        Cancelled: {order.cancellationReason}
                        {order.cancelledAt ? ` (${new Date(order.cancelledAt).toLocaleString()})` : ''}
                      </div>
                    )}

                    {/* Payment & Gateway Settlement Strip */}
                    {(() => {
                      const pay = order.payment;
                      const isCod = pay?.paymentProvider === 'cod' || order.paymentMethod === 'cod_scheduled';
                      const isPaidOrFinal =
                        ['captured', 'settled_to_seller', 'refunded', 'cod_collected'].includes(order.paymentState) ||
                        ['captured', 'settled_to_seller', 'refunded', 'cod_collected'].includes(pay?.status || '');
                      const canRetryRazorpay =
                        order.orderStatus !== 'cancelled' && !isCod && !isPaidOrFinal;

                      return (
                        <div className="bg-[#F7F5F0] border-b border-[#090909]/10 px-5 py-3 flex flex-col md:flex-row md:items-center justify-between gap-2.5 text-xs">
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="inline-flex items-center gap-1.5 font-semibold text-[#090909]">
                                <CreditCard className="w-3.5 h-3.5 text-[#66512D]" />
                                {isCod
                                  ? 'Cash on Delivery (INR)'
                                  : pay?.paymentProvider === 'razorpay'
                                    ? 'Razorpay Standard Checkout (INR)'
                                    : order.paymentMethod.replace(/_/g, ' ')}
                              </span>
                              {pay?.razorpaySignatureVerified && (
                                <span className="px-2 py-0.5 text-[10px] font-bold uppercase bg-[#090909] text-[#D4AF67]">
                                  HMAC Verified
                                </span>
                              )}
                              {pay?.razorpayOrderId && (
                                <span className="font-mono text-[11px] text-[#66512D]">
                                  RZP Order: {pay.razorpayOrderId}
                                </span>
                              )}
                              {pay?.razorpayPaymentId && (
                                <span className="font-mono text-[11px] text-[#090909] font-semibold">
                                  Pay ID: {pay.razorpayPaymentId}
                                </span>
                              )}
                            </div>
                            {pay?.status === 'failed' && pay.failureReason && (
                              <p className="text-red-700 font-medium">
                                Last attempt note: {pay.failureReason}
                              </p>
                            )}
                          </div>

                          {canRetryRazorpay && (
                            <div className="flex items-center gap-2 shrink-0">
                              {readiness.razorpayConfigured && readiness.razorpayMode !== 'live_locked' ? (
                                <button
                                  type="button"
                                  disabled={retryingOrderId === order.orderId}
                                  onClick={() => void handleRetryRazorpayPayment(order)}
                                  className="min-h-[36px] px-3.5 bg-[#090909] hover:bg-[#171717] text-[#D4AF67] text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                                >
                                  <CreditCard className="w-3.5 h-3.5" />
                                  <span>
                                    {retryingOrderId === order.orderId
                                      ? 'Opening Razorpay...'
                                      : pay?.status === 'failed'
                                        ? 'Retry Razorpay Payment'
                                        : 'Complete Razorpay Payment'}
                                  </span>
                                </button>
                              ) : (
                                <span className="text-[11px] text-[#66512D]">
                                  Razorpay gateway awaiting server credentials
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })()}

                    {/* Multi-Seller Sub-Orders */}
                    <div className="divide-y divide-[#090909]/10">
                      {order.subOrders.map((sub) => {
                        const activeStepIdx = getShipmentStepIndex(sub.deliveryStatus);
                        const isTerminalException =
                          order.orderStatus === 'cancelled' || sub.deliveryStatus === 'exception';

                        return (
                        <div key={sub.subOrderId} className="p-5 space-y-4">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#090909]/10">
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-semibold text-sm text-[#090909]">{sub.sellerName}</span>
                                <span className="text-[10px] font-mono text-[#66512D]">{sub.subOrderId}</span>
                                <span className="px-2 py-0.5 text-[10px] font-semibold bg-[#F7F5F0] border border-[#090909]/10 text-[#090909]">
                                  {sub.fulfillmentMode === 'zasa_managed' ? 'ZA-SA Managed Logistics' : 'Seller Direct Dispatch'}
                                </span>
                                {sub.codCollection && (
                                  <span
                                    className={`px-2 py-0.5 text-[10px] font-bold uppercase ${statusBadgeClass(sub.codCollection.collectionStatus)}`}
                                  >
                                    COD: {sub.codCollection.collectionStatus.replace(/_/g, ' ')} ({formatINR(sub.codCollection.expectedAmount)})
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-[#66512D] mt-0.5">
                                Courier: {sub.courierPartner || 'Assigned at dispatch'} · Tracking:{' '}
                                <span className="font-mono font-semibold text-[#090909]">
                                  {sub.trackingCode || 'Pending'}
                                </span>{' '}
                                · {sub.deliveryEstimate}
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className={`px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider inline-flex items-center gap-1 ${statusBadgeClass(sub.deliveryStatus)}`}>
                                <Truck className="w-3 h-3" />
                                {sub.deliveryStatus.replace(/_/g, ' ')}
                              </span>
                            </div>
                          </div>

                          {/* Visual 5-Step Shipment Tracker */}
                          {isTerminalException ? (
                            <div className="bg-red-50 border border-red-200 px-4 py-2.5 text-xs text-red-800 flex items-center gap-2">
                              <AlertTriangle className="w-4 h-4 shrink-0" />
                              <span>
                                Shipment halted ({sub.deliveryStatus.replace(/_/g, ' ')}). Check updates or open a concierge ticket for assistance.
                              </span>
                            </div>
                          ) : (
                            <div className="bg-[#F7F5F0]/70 border border-[#090909]/10 p-3.5">
                              <div className="grid grid-cols-5 gap-2">
                                {SHIPMENT_STEPS.map((step, sIdx) => {
                                  const completed = sIdx <= activeStepIdx;
                                  const isCurrent = sIdx === activeStepIdx;
                                  return (
                                    <div key={step.key} className="space-y-1.5">
                                      <div className="flex items-center gap-1.5">
                                        <span
                                          className={`w-5 h-5 text-[10px] font-mono font-bold flex items-center justify-center shrink-0 border ${
                                            completed
                                              ? 'bg-[#090909] text-[#D4AF67] border-[#D4AF67]'
                                              : 'bg-white text-[#66512D] border-[#090909]/20'
                                          }`}
                                        >
                                          {completed ? <Check className="w-3 h-3" /> : sIdx + 1}
                                        </span>
                                        <div
                                          className={`h-0.5 flex-1 ${
                                            sIdx < activeStepIdx ? 'bg-[#D4AF67]' : 'bg-[#090909]/15'
                                          }`}
                                        />
                                      </div>
                                      <p
                                        className={`text-[10px] font-semibold leading-tight ${
                                          isCurrent ? 'text-[#090909]' : completed ? 'text-[#66512D]' : 'text-[#66512D]/60'
                                        }`}
                                      >
                                        {step.label}
                                      </p>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          )}

                          {/* Items & Return Action */}
                          <div className="space-y-2.5">
                            {sub.items.map((item) => {
                              const alreadyRequested = order.returns
                                .filter((r) => r.subOrderId === sub.subOrderId && r.productId === item.productId && r.status !== 'rejected')
                                .reduce((sum, r) => sum + r.quantity, 0);
                              const remainingReturnable = Math.max(0, item.quantity - alreadyRequested);
                              const isReturnTarget =
                                returnTarget?.subOrderId === sub.subOrderId && returnTarget?.productId === item.productId;

                              return (
                                <div key={`${sub.subOrderId}-${item.productId}-${item.variant}`} className="bg-[#F7F5F0] border border-[#090909]/10 p-3.5 space-y-3">
                                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                                    <div>
                                      <button
                                        type="button"
                                        onClick={() => navigate(`/product/${item.productId}`)}
                                        className="font-semibold text-[#090909] hover:text-[#66512D] text-left cursor-pointer"
                                      >
                                        {item.title}
                                      </button>
                                      <p className="text-[#66512D] font-mono mt-0.5">
                                        SKU: {item.sku} · Variant: {item.variant} · Qty: {item.quantity} × {formatINR(item.unitPrice)}
                                      </p>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-2.5">
                                      <span className="font-mono font-bold text-sm text-[#090909] tabular-nums">
                                        {formatINR(item.lineTotal)}
                                      </span>
                                      {sub.deliveryStatus === 'delivered' && (
                                        <button
                                          type="button"
                                          onClick={() => navigate(`/product/${item.productId}`)}
                                          className="px-2.5 py-1.5 bg-white border border-[#090909]/20 hover:border-[#D4AF67] text-[#090909] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                                        >
                                          <Star className="w-3 h-3 text-[#D4AF67]" />
                                          <span>Review Product</span>
                                        </button>
                                      )}
                                      {sub.deliveryStatus === 'delivered' && remainingReturnable > 0 && (
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setReturnTarget({
                                              orderId: order.orderId,
                                              subOrderId: sub.subOrderId,
                                              productId: item.productId,
                                              productTitle: item.title,
                                              maxQty: remainingReturnable,
                                            });
                                            setReturnQty(1);
                                            setReturnReason(RETURN_REASONS[0]);
                                            setReturnDetails('');
                                          }}
                                          className="px-3 py-1.5 bg-[#090909] hover:bg-[#171717] text-[#D4AF67] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                                        >
                                          <RotateCcw className="w-3 h-3" />
                                          <span>Request Return</span>
                                        </button>
                                      )}
                                      {alreadyRequested > 0 && (
                                        <span className="text-[11px] font-semibold text-[#66512D]">
                                          Return Filed ({alreadyRequested} qty)
                                        </span>
                                      )}
                                    </div>
                                  </div>

                                  {/* Inline Return Form */}
                                  {isReturnTarget && (
                                    <form onSubmit={handleSubmitReturn} className="pt-3 border-t border-[#090909]/10 grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
                                      <div>
                                        <label className="block text-[10px] uppercase tracking-wider font-semibold text-[#66512D] mb-1">
                                          Qty (Max {returnTarget.maxQty})
                                        </label>
                                        <input
                                          type="number"
                                          min={1}
                                          max={returnTarget.maxQty}
                                          value={returnQty}
                                          onChange={(e) => setReturnQty(Math.max(1, Math.min(returnTarget.maxQty, Number(e.target.value) || 1)))}
                                          className="w-full h-9 px-2.5 bg-white border border-[#090909]/20"
                                        />
                                      </div>
                                      <div className="sm:col-span-2">
                                        <label className="block text-[10px] uppercase tracking-wider font-semibold text-[#66512D] mb-1">
                                          Return Reason
                                        </label>
                                        <select
                                          value={returnReason}
                                          onChange={(e) => setReturnReason(e.target.value)}
                                          className="w-full h-9 px-2.5 bg-white border border-[#090909]/20"
                                        >
                                          {RETURN_REASONS.map((reason) => (
                                            <option key={reason} value={reason}>
                                              {reason}
                                            </option>
                                          ))}
                                        </select>
                                      </div>
                                      <div className="flex items-end gap-2">
                                        <button
                                          type="submit"
                                          disabled={submittingReturn}
                                          className="flex-1 h-9 bg-[#090909] text-[#D4AF67] font-semibold cursor-pointer"
                                        >
                                          {submittingReturn ? 'Filing...' : 'Submit Return'}
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => setReturnTarget(null)}
                                          className="h-9 px-2.5 bg-white border border-[#090909]/15 cursor-pointer"
                                        >
                                          Cancel
                                        </button>
                                      </div>
                                      <div className="sm:col-span-4">
                                        <textarea
                                          rows={2}
                                          value={returnDetails}
                                          onChange={(e) => setReturnDetails(e.target.value)}
                                          placeholder="Describe item condition, packaging state, or defect details..."
                                          className="w-full p-2.5 bg-white border border-[#090909]/20"
                                        />
                                      </div>
                                    </form>
                                  )}
                                </div>
                              );
                            })}
                          </div>

                          {/* Shipment Progress Timeline */}
                          {sub.shipment && sub.shipment.events.length > 0 && (
                            <div className="bg-white border border-[#090909]/10 p-4 space-y-2.5">
                              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#66512D] flex items-center gap-1.5">
                                <Clock className="w-3.5 h-3.5" />
                                <span>Live Shipment Timeline ({sub.shipment.trackingCode})</span>
                              </p>
                              <div className="space-y-2 border-l-2 border-[#D4AF67]/60 pl-3.5">
                                {sub.shipment.events.map((ev, idx) => (
                                  <div key={`${sub.subOrderId}-ev-${idx}`} className="text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                                    <div>
                                      <span className="font-semibold text-[#090909] uppercase text-[10px] mr-2">
                                        {String(ev.status).replace(/_/g, ' ')}
                                      </span>
                                      <span className="text-[#171717]/80">{ev.message}</span>
                                      {ev.location ? <span className="text-[#66512D]"> ({ev.location})</span> : null}
                                    </div>
                                    <span className="font-mono text-[11px] text-[#66512D] shrink-0">
                                      {new Date(ev.timestamp).toLocaleString()}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                        );
                      })}
                    </div>

                    {/* Linked Refunds */}
                    {order.refunds.length > 0 && (
                      <div className="bg-[#F7F5F0] border-t border-[#090909]/10 px-5 py-3.5 space-y-1.5 text-xs">
                        <p className="font-semibold text-[#090909]">Refund Ledger</p>
                        {order.refunds.map((ref) => (
                          <div key={ref.id} className="flex flex-wrap items-center justify-between gap-2 text-[#171717]/80">
                            <span>
                              <span className="font-mono font-semibold text-[#090909]">{ref.id}</span> · {formatINR(ref.amount)} ·{' '}
                              {ref.methodNote}
                              {ref.razorpayRefundId ? (
                                <span className="ml-2 font-mono text-[11px] text-[#090909] font-semibold">
                                  RZP Refund: {ref.razorpayRefundId}
                                </span>
                              ) : null}
                            </span>
                            <div className="flex items-center gap-1.5">
                              {ref.gatewayStatus && ref.gatewayStatus !== 'not_applicable' && (
                                <span className={`px-2 py-0.5 text-[10px] font-bold uppercase ${statusBadgeClass(ref.gatewayStatus)}`}>
                                  {ref.gatewayStatus.replace(/_/g, ' ')}
                                </span>
                              )}
                              <span className={`px-2 py-0.5 text-[10px] font-bold uppercase ${statusBadgeClass(ref.status)}`}>
                                {ref.status.replace(/_/g, ' ')}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Wishlist Tab */}
      {activeTab === 'wishlist' && (
        <section className="space-y-4">
          <div className="bg-white border border-[#090909]/10 p-5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Heart className="w-4 h-4 text-[#D4AF67]" />
              <h2 className="font-display text-lg font-semibold text-[#090909]">
                Saved Wishlist ({wishlistIds.length})
              </h2>
            </div>
            <div className="flex items-center gap-3 text-xs">
              <button
                type="button"
                onClick={() => navigate('/wishlist')}
                className="font-semibold text-[#66512D] hover:text-[#090909] underline cursor-pointer"
              >
                Full Wishlist Page
              </button>
              <button
                type="button"
                onClick={() => navigate('/products')}
                className="font-semibold text-[#090909] hover:text-[#66512D] underline cursor-pointer"
              >
                Explore Catalog
              </button>
            </div>
          </div>

          {wishlistProducts.length === 0 ? (
            <div className="bg-white border border-[#090909]/10 p-8 text-center space-y-3">
              <Heart className="w-8 h-8 text-[#66512D] mx-auto" />
              <h3 className="font-display text-xl font-semibold text-[#090909]">Your wishlist is empty</h3>
              <p className="text-xs text-[#66512D] max-w-md mx-auto">
                Save luxury garments, flagships, home atelier pieces, or pantry reserves to move them smoothly into your checkout bag later.
              </p>
              <button
                type="button"
                onClick={() => navigate('/products')}
                className="min-h-[40px] px-5 bg-[#090909] text-[#D4AF67] text-xs font-semibold uppercase tracking-wider cursor-pointer"
              >
                Discover Pieces
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {wishlistProducts.map((item) => (
                <div key={item.id} className="bg-white border border-[#090909]/10 p-4 flex gap-3.5 text-xs">
                  <button
                    type="button"
                    onClick={() => navigate(`/product/${item.id}`)}
                    className="w-22 h-22 bg-[#F7F5F0] overflow-hidden shrink-0 cursor-pointer"
                  >
                    <img src={item.image} alt={item.title} className="w-full h-full object-cover" />
                  </button>
                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-[#66512D] truncate">
                        {item.brand} · {item.sellerName}
                      </p>
                      <button
                        type="button"
                        onClick={() => navigate(`/product/${item.id}`)}
                        className="font-display text-sm font-semibold text-[#090909] hover:text-[#66512D] text-left line-clamp-1 cursor-pointer"
                      >
                        {item.title}
                      </button>
                      <div className="flex items-center gap-2 mt-0.5 tabular-nums">
                        <span className="font-mono font-bold text-[#090909]">{formatINR(item.price)}</span>
                        {item.mrp > item.price && (
                          <span className="font-mono text-[11px] text-[#66512D] line-through">
                            {formatINR(item.mrp)}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 pt-2">
                      <button
                        type="button"
                        disabled={item.stock === 0}
                        onClick={() => void moveWishlistItemToCart(item, item.variants?.[0])}
                        className="h-8 px-3 bg-[#090909] text-[#D4AF67] font-semibold inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer"
                      >
                        <ShoppingBag className="w-3 h-3" />
                        <span>{item.stock === 0 ? 'Out of Stock' : 'Move to Bag'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleWishlist(item)}
                        aria-label={`Remove ${item.title} from wishlist`}
                        className="h-8 px-2.5 border border-[#090909]/15 text-[#66512D] hover:text-red-700 cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Coupons & Privé Rewards Tab */}
      {activeTab === 'rewards' && (
        <section className="space-y-6">
          {/* Privé Membership Hero Card */}
          <div className="bg-[#090909] text-[#F7F5F0] border border-[#D4AF67]/40 p-6 sm:p-8 space-y-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#D4AF67]/20 pb-5">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#D4AF67] flex items-center gap-1.5">
                  <Award className="w-4 h-4" />
                  <span>ZA-SA Privé Loyalty Programme</span>
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#F7F5F0] mt-1">
                  {user && rewardsSummary
                    ? `${rewardsSummary.tier} Tier · ${rewardsSummary.pointsBalance.toLocaleString('en-IN')} Points`
                    : user
                      ? 'Bronze Tier · 0 Points'
                      : 'Sign in to earn & redeem Privé Points'}
                </h2>
                <p className="text-xs text-[#F5F5F5]/75 mt-1">
                  Earn 1 point per ₹100 on verified paid or collected orders. Redeem up to 25% of your bag subtotal at ₹1 per point.
                </p>
              </div>
              {user && rewardsSummary && (
                <div className="grid grid-cols-3 gap-3 text-center tabular-nums shrink-0">
                  <div className="bg-[#171717] border border-[#D4AF67]/30 px-4 py-3">
                    <p className="text-[10px] uppercase tracking-wider text-[#D4AF67]">Available</p>
                    <p className="font-mono text-xl font-bold text-[#F7F5F0] mt-0.5">
                      {rewardsSummary.pointsBalance}
                    </p>
                    <p className="text-[10px] text-[#F5F5F5]/60">Worth {formatINR(rewardsSummary.pointsBalance)}</p>
                  </div>
                  <div className="bg-[#171717] border border-[#D4AF67]/20 px-4 py-3">
                    <p className="text-[10px] uppercase tracking-wider text-[#D4AF67]">Earned</p>
                    <p className="font-mono text-xl font-bold text-[#F7F5F0] mt-0.5">
                      {rewardsSummary.lifetimeEarned}
                    </p>
                    <p className="text-[10px] text-[#F5F5F5]/60">Lifetime pts</p>
                  </div>
                  <div className="bg-[#171717] border border-[#D4AF67]/20 px-4 py-3">
                    <p className="text-[10px] uppercase tracking-wider text-[#D4AF67]">Redeemed</p>
                    <p className="font-mono text-xl font-bold text-[#F7F5F0] mt-0.5">
                      {rewardsSummary.lifetimeRedeemed}
                    </p>
                    <p className="text-[10px] text-[#F5F5F5]/60">Saved in INR</p>
                  </div>
                </div>
              )}
            </div>

            {user && rewardsSummary ? (
              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between text-[#F5F5F5]/85">
                  <span>Current Status: <strong className="text-[#D4AF67]">{rewardsSummary.tier}</strong></span>
                  <span>
                    {rewardsSummary.nextTier
                      ? `${rewardsSummary.pointsToNextTier.toLocaleString('en-IN')} pts to reach ${rewardsSummary.nextTier}`
                      : 'Highest ZA-SA Privé Tier Achieved'}
                  </span>
                </div>
                {(() => {
                  const target =
                    rewardsSummary.nextTier === 'Silver'
                      ? 500
                      : rewardsSummary.nextTier === 'Gold'
                        ? 2000
                        : 5000;
                  const pct = rewardsSummary.nextTier
                    ? Math.min(100, Math.round((rewardsSummary.lifetimeEarned / target) * 100))
                    : 100;
                  return (
                    <div className="h-2 bg-[#171717] border border-[#D4AF67]/30 overflow-hidden">
                      <div className="h-full bg-[#D4AF67] transition-all" style={{ width: `${pct}%` }} />
                    </div>
                  );
                })()}
              </div>
            ) : !user ? (
              <button
                type="button"
                onClick={() => navigate('/login')}
                className="min-h-[42px] px-6 bg-[#D4AF67] text-[#090909] text-xs font-bold uppercase tracking-wider cursor-pointer"
              >
                Sign In to Access Privé Points
              </button>
            ) : null}
          </div>

          {/* Active Coupons */}
          <div className="bg-white border border-[#090909]/10 p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#090909]/10 pb-3">
              <div className="flex items-center gap-2">
                <Tag className="w-4 h-4 text-[#66512D]" />
                <h3 className="font-display text-lg font-semibold text-[#090909]">
                  Available Promotional Coupons ({availableCoupons.length})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => navigate('/cart')}
                className="text-xs font-semibold text-[#66512D] hover:text-[#090909] underline cursor-pointer"
              >
                Apply in Bag / Checkout
              </button>
            </div>

            {availableCoupons.length === 0 ? (
              <p className="text-xs text-[#66512D] py-4">
                No active promotional codes published at this moment. Super Admin can publish seasonal coupons from the governance console.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
                {availableCoupons.map((c) => (
                  <div key={c.id} className="bg-[#F7F5F0] border border-[#090909]/15 p-4 flex flex-col justify-between gap-3">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-sm font-bold text-[#090909] tracking-wider bg-white border border-[#D4AF67] px-2.5 py-1">
                          {c.code}
                        </span>
                        <span className="font-semibold text-[#66512D] uppercase text-[10px]">
                          {c.discountType === 'percent'
                            ? `${c.discountValue}% OFF`
                            : `${formatINR(c.discountValue)} OFF`}
                        </span>
                      </div>
                      <p className="font-semibold text-sm text-[#090909] pt-1">{c.title}</p>
                      {c.description && <p className="text-[#171717]/75">{c.description}</p>}
                      <p className="text-[11px] text-[#66512D] tabular-nums">
                        Min spend: {formatINR(c.minOrderAmount)}
                        {c.maxDiscount ? ` · Max savings: ${formatINR(c.maxDiscount)}` : ''}
                        {c.applicableCategory && c.applicableCategory !== 'all'
                          ? ` · Dept: ${c.applicableCategory}`
                          : ''}
                      </p>
                      {c.expiresAt && (
                        <p className="text-[10px] font-mono text-[#66512D]">
                          Expires {new Date(c.expiresAt).toLocaleDateString()}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2 pt-2 border-t border-[#090909]/10">
                      <button
                        type="button"
                        onClick={() => void handleCopyCouponCode(c.code)}
                        className="flex-1 h-9 bg-[#090909] text-[#D4AF67] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        {copiedCode === c.code ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedCode === c.code ? 'Copied' : 'Copy Code'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => navigate('/cart')}
                        className="h-9 px-3 bg-white border border-[#090909]/20 hover:border-[#D4AF67] text-[#090909] font-semibold cursor-pointer"
                      >
                        Use in Bag
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Points Activity Ledger */}
          {user && (
            <div className="bg-white border border-[#090909]/10 overflow-hidden">
              <div className="px-5 py-4 border-b border-[#090909]/10 flex items-center gap-2">
                <Gift className="w-4 h-4 text-[#66512D]" />
                <h3 className="font-display text-lg font-semibold text-[#090909]">
                  Points Activity Ledger ({rewardTransactions.length})
                </h3>
              </div>
              {rewardTransactions.length === 0 ? (
                <p className="p-6 text-xs text-[#66512D]">
                  No loyalty transactions recorded yet. Points credit automatically once an order payment is captured or COD is collected.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#F7F5F0] text-[#66512D] uppercase border-b border-[#090909]/10">
                      <tr>
                        <th className="py-3 px-4 font-semibold">Activity</th>
                        <th className="py-3 px-4 font-semibold">Order</th>
                        <th className="py-3 px-4 font-semibold text-right">Points</th>
                        <th className="py-3 px-4 font-semibold text-right">Balance After</th>
                        <th className="py-3 px-4 font-semibold text-right">Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#090909]/10 tabular-nums">
                      {rewardTransactions.map((tx) => (
                        <tr key={tx.id}>
                          <td className="py-3 px-4">
                            <p className="font-semibold text-[#090909]">{tx.description}</p>
                            <p className="text-[10px] font-mono uppercase text-[#66512D]">{tx.type.replace(/_/g, ' ')}</p>
                          </td>
                          <td className="py-3 px-4 font-mono text-[#66512D]">{tx.orderId || '—'}</td>
                          <td className={`py-3 px-4 text-right font-mono font-bold ${tx.pointsDelta >= 0 ? 'text-[#090909]' : 'text-red-700'}`}>
                            {tx.pointsDelta >= 0 ? `+${tx.pointsDelta}` : tx.pointsDelta}
                          </td>
                          <td className="py-3 px-4 text-right font-mono font-semibold text-[#090909]">
                            {tx.balanceAfter}
                          </td>
                          <td className="py-3 px-4 text-right font-mono text-[11px] text-[#66512D]">
                            {new Date(tx.createdAt).toLocaleString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* My Reviews Tab */}
      {activeTab === 'reviews' && (
        <section className="space-y-4">
          {!user ? (
            <div className="bg-white border border-[#090909]/10 p-8 text-center text-sm text-[#171717]/70">
              Sign in to view, edit, or manage your verified product reviews.
            </div>
          ) : myReviews.length === 0 ? (
            <div className="bg-white border border-[#090909]/10 p-8 text-center space-y-3">
              <Star className="w-8 h-8 text-[#D4AF67] mx-auto" />
              <h2 className="font-display text-xl font-semibold text-[#090909]">No reviews authored yet</h2>
              <p className="text-xs text-[#66512D] max-w-md mx-auto">
                Reviews submitted on product pages appear here with verified purchase status and moderation updates.
              </p>
              <button
                type="button"
                onClick={() => navigate('/products')}
                className="min-h-[40px] px-5 bg-[#090909] text-[#D4AF67] text-xs font-semibold uppercase tracking-wider cursor-pointer"
              >
                Explore Products
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {myReviews.map((rev) => {
                const isEditing = editingReviewId === rev.id;
                return (
                  <div key={rev.id} className="bg-white border border-[#090909]/10 p-5 space-y-3 text-xs">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div className="flex items-start gap-3.5 min-w-0">
                        {rev.productImage && (
                          <button
                            type="button"
                            onClick={() => navigate(`/product/${rev.productId}`)}
                            className="w-16 h-16 bg-[#F7F5F0] overflow-hidden shrink-0 cursor-pointer"
                          >
                            <img src={rev.productImage} alt={rev.productTitle || 'Product'} className="w-full h-full object-cover" />
                          </button>
                        )}
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => navigate(`/product/${rev.productId}`)}
                              className="font-display text-base font-semibold text-[#090909] hover:text-[#66512D] text-left cursor-pointer"
                            >
                              {rev.productTitle || rev.productId}
                            </button>
                            <span className={`px-2 py-0.5 text-[10px] font-bold uppercase ${statusBadgeClass(rev.moderationStatus)}`}>
                              {rev.moderationStatus}
                            </span>
                            {rev.verifiedPurchase && (
                              <span className="px-2 py-0.5 text-[10px] font-bold uppercase bg-[#F7F5F0] border border-[#D4AF67] text-[#090909]">
                                Verified Purchase
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1 text-[#D4AF67]">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <Star
                                key={star}
                                className={`w-3.5 h-3.5 ${star <= rev.rating ? 'fill-[#D4AF67] text-[#D4AF67]' : 'text-[#090909]/20'}`}
                              />
                            ))}
                            <span className="ml-2 font-mono text-[11px] text-[#66512D]">
                              {rev.productSku ? `${rev.productSku} · ` : ''}{new Date(rev.createdAt).toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                      </div>

                      {!isEditing && (
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingReviewId(rev.id);
                              setEditReviewRating(rev.rating);
                              setEditReviewTitle(rev.title);
                              setEditReviewComment(rev.comment);
                            }}
                            className="h-8 px-3 border border-[#090909]/20 bg-white hover:border-[#D4AF67] text-[#090909] font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteReview(rev.id)}
                            className="h-8 px-3 border border-red-200 bg-red-50 hover:bg-red-100 text-red-800 font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete</span>
                          </button>
                        </div>
                      )}
                    </div>

                    {isEditing ? (
                      <div className="pt-3 border-t border-[#090909]/10 space-y-3">
                        <div className="flex flex-wrap items-center gap-3">
                          <label className="font-semibold text-[#090909]">Rating:</label>
                          <select
                            value={editReviewRating}
                            onChange={(e) => setEditReviewRating(Number(e.target.value))}
                            className="h-9 px-2.5 bg-[#F7F5F0] border border-[#090909]/20"
                          >
                            {[5, 4, 3, 2, 1].map((r) => (
                              <option key={r} value={r}>{r} Stars</option>
                            ))}
                          </select>
                        </div>
                        <input
                          type="text"
                          value={editReviewTitle}
                          onChange={(e) => setEditReviewTitle(e.target.value)}
                          placeholder="Review headline"
                          className="w-full h-10 px-3 bg-[#F7F5F0] border border-[#090909]/20"
                        />
                        <textarea
                          rows={3}
                          value={editReviewComment}
                          onChange={(e) => setEditReviewComment(e.target.value)}
                          placeholder="Share your honest experience..."
                          className="w-full p-3 bg-[#F7F5F0] border border-[#090909]/20"
                        />
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={savingReviewEdit}
                            onClick={() => void handleSaveReviewEdit(rev.id)}
                            className="h-9 px-4 bg-[#090909] text-[#D4AF67] font-semibold cursor-pointer"
                          >
                            {savingReviewEdit ? 'Saving...' : 'Save Changes'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingReviewId(null)}
                            className="h-9 px-3 bg-white border border-[#090909]/15 cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-1 pt-1">
                        {rev.title && <p className="font-semibold text-[#090909]">{rev.title}</p>}
                        <p className="text-[#171717]/80 leading-relaxed">{rev.comment}</p>
                        {rev.moderationNote && (
                          <p className="text-[11px] text-[#66512D] pt-1">Moderation note: {rev.moderationNote}</p>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Returns & Refunds Tab */}
      {activeTab === 'returns' && (
        <section className="space-y-4">
          {!user ? (
            <div className="bg-white border border-[#090909]/10 p-8 text-center text-sm text-[#171717]/70">
              Sign in to view your return requests and refund resolutions.
            </div>
          ) : returns.length === 0 ? (
            <div className="bg-white border border-[#090909]/10 p-8 text-center space-y-2">
              <RotateCcw className="w-7 h-7 text-[#66512D] mx-auto" />
              <h2 className="font-display text-xl font-semibold text-[#090909]">No return requests</h2>
              <p className="text-xs text-[#171717]/70">
                Delivered sub-order items can be requested for return directly inside the Orders &amp; Tracking tab.
              </p>
            </div>
          ) : (
            <div className="bg-white border border-[#090909]/10 divide-y divide-[#090909]/10">
              {returns.map((ret) => (
                <div key={ret.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-bold text-[#090909]">{ret.id}</span>
                      <span className={`px-2 py-0.5 text-[10px] font-bold uppercase ${statusBadgeClass(ret.status)}`}>
                        {ret.status}
                      </span>
                      <span className="text-[#66512D]">
                        Order {ret.orderId} · {ret.subOrderId}
                      </span>
                    </div>
                    <p className="font-semibold text-sm text-[#090909]">
                      {ret.productTitle} (Qty {ret.quantity})
                    </p>
                    <p className="text-[#171717]/75">
                      Reason: {ret.reason}
                      {ret.details ? ` — ${ret.details}` : ''}
                    </p>
                    {ret.resolutionNote && (
                      <p className="text-[#66512D]">Resolution Note: {ret.resolutionNote}</p>
                    )}
                  </div>
                  <div className="text-left sm:text-right shrink-0">
                    <p className="text-[10px] uppercase tracking-wider text-[#66512D]">Refund Value</p>
                    <p className="font-mono text-base font-bold text-[#090909]">{formatINR(ret.refundAmount)}</p>
                    <p className="text-[11px] text-[#66512D] mt-0.5">
                      Updated {new Date(ret.updatedAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Profile, Verification & Password Security Tab */}
      {activeTab === 'profile' && (
        <section className="space-y-6">
          {!user ? (
            <div className="bg-white border border-[#090909]/10 p-8 text-center space-y-3">
              <UserCheck className="w-8 h-8 text-[#66512D] mx-auto" />
              <h2 className="font-display text-2xl font-semibold text-[#090909]">
                Sign in to manage your client profile
              </h2>
              <button
                type="button"
                onClick={() => navigate('/login')}
                className="min-h-[42px] px-6 bg-[#090909] text-[#F7F5F0] text-xs font-semibold uppercase tracking-wider cursor-pointer"
              >
                Sign In
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <form
                onSubmit={handleSaveProfile}
                className="lg:col-span-7 bg-white border border-[#090909]/10 p-6 space-y-4 text-xs"
              >
                <div className="flex items-center justify-between border-b border-[#090909]/10 pb-3">
                  <div>
                    <h2 className="font-display text-lg font-semibold text-[#090909]">
                      Personal Preferences &amp; Concierge Notes
                    </h2>
                    <p className="text-[#66512D] mt-0.5">
                      Persisted to SQLite <span className="font-mono">customer_profiles</span>
                    </p>
                  </div>
                  <span className="font-mono text-[11px] text-[#66512D]">{user.email}</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block font-semibold text-[#090909] mb-1">Full Name</label>
                    <input
                      type="text"
                      required
                      value={profFullName}
                      onChange={(e) => setProfFullName(e.target.value)}
                      className="w-full h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#090909] mb-1">Phone Number</label>
                    <input
                      type="tel"
                      value={profPhone}
                      onChange={(e) => setProfPhone(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="w-full h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#090909] mb-1">Preferred Department</label>
                    <select
                      value={profDept}
                      onChange={(e) => setProfDept(e.target.value)}
                      className="w-full h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15 text-xs"
                    >
                      <option value="">All Luxury Departments</option>
                      {CATEGORIES.map((c) => (
                        <option key={c.slug} value={c.slug}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-[#090909] mb-1">Preferred Fulfillment</label>
                    <select
                      value={profFulfillment}
                      onChange={(e) => setProfFulfillment(e.target.value as FulfillmentMode | 'mixed')}
                      className="w-full h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15 text-xs"
                    >
                      <option value="mixed">Either (ZA-SA or Seller Direct)</option>
                      <option value="zasa_managed">ZA-SA Managed Logistics</option>
                      <option value="seller_managed">Seller Direct Dispatch</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-[#090909] mb-1">Default Delivery Instructions</label>
                  <input
                    type="text"
                    value={profDeliveryNotes}
                    onChange={(e) => setProfDeliveryNotes(e.target.value)}
                    placeholder="Concierge desk, gate security instructions, preferred window..."
                    className="w-full h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15 text-xs"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#090909] mb-1">Client Bio / Curation Note</label>
                  <textarea
                    rows={2}
                    value={profBio}
                    onChange={(e) => setProfBio(e.target.value)}
                    placeholder="Optional taste notes or gifting preferences"
                    className="w-full p-3 bg-[#F7F5F0] border border-[#090909]/15 text-xs"
                  />
                </div>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={profNewsletter}
                    onChange={(e) => setProfNewsletter(e.target.checked)}
                    className="accent-[#090909]"
                  />
                  <span className="text-[#171717]">Receive ZA-SA editorial capsules &amp; verified maison releases</span>
                </label>

                <button
                  type="submit"
                  disabled={savingProfile}
                  className="min-h-[42px] px-6 bg-[#090909] text-[#D4AF67] font-semibold uppercase tracking-wider cursor-pointer"
                >
                  {savingProfile ? 'Saving Profile...' : 'Save Profile & Preferences'}
                </button>
              </form>

              <div className="lg:col-span-5 space-y-6">
                {/* Email & Optional Mobile Verification */}
                <div className="bg-white border border-[#090909]/10 p-6 space-y-4 text-xs">
                  <h2 className="font-display text-lg font-semibold text-[#090909]">
                    Verification &amp; Trust Status
                  </h2>

                  <div className="p-3.5 bg-[#F7F5F0] border border-[#090909]/10 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#090909] flex items-center gap-1.5">
                        <MailCheck className="w-4 h-4 text-[#66512D]" />
                        Email Verification
                      </span>
                      <span
                        className={`px-2 py-0.5 text-[10px] font-bold uppercase ${
                          user.emailVerified
                            ? 'bg-[#090909] text-[#D4AF67]'
                            : 'bg-white border border-[#090909]/20 text-[#66512D]'
                        }`}
                      >
                        {user.emailVerified ? 'Verified' : 'Unverified'}
                      </span>
                    </div>
                    {!user.emailVerified && (
                      <>
                        {readiness.emailVerificationConfigured ? (
                          <button
                            type="button"
                            disabled={sendingEmailVerify}
                            onClick={() => void handleRequestEmailVerification()}
                            className="w-full h-9 bg-[#090909] text-[#D4AF67] font-semibold cursor-pointer"
                          >
                            {sendingEmailVerify ? 'Sending Email...' : 'Send Verification Email'}
                          </button>
                        ) : (
                          <p className="text-[11px] text-[#66512D]">
                            Email gateway (<span className="font-mono">EMAIL_WEBHOOK_URL</span>) is not configured on the server. Admins can verify manually or configure the mail webhook.
                          </p>
                        )}
                      </>
                    )}
                  </div>

                  <div className="p-3.5 bg-[#F7F5F0] border border-[#090909]/10 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#090909] flex items-center gap-1.5">
                        <Smartphone className="w-4 h-4 text-[#66512D]" />
                        Mobile OTP (Optional)
                      </span>
                      <span
                        className={`px-2 py-0.5 text-[10px] font-bold uppercase ${
                          user.phoneVerified
                            ? 'bg-[#090909] text-[#D4AF67]'
                            : 'bg-white border border-[#090909]/20 text-[#66512D]'
                        }`}
                      >
                        {user.phoneVerified ? 'Verified' : 'Optional'}
                      </span>
                    </div>

                    {!readiness.mobileOtpConfigured ? (
                      <p className="text-[11px] text-[#66512D]">
                        Optional SMS OTP gateway (<span className="font-mono">SMS_WEBHOOK_URL</span>) is not configured on the server; OTP dispatch is disabled rather than simulated.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        <div className="flex gap-2">
                          <input
                            type="tel"
                            value={otpPhone}
                            onChange={(e) => setOtpPhone(e.target.value)}
                            placeholder="+91 98765 43210"
                            className="flex-1 h-9 px-2.5 bg-white border border-[#090909]/20"
                          />
                          <button
                            type="button"
                            disabled={sendingOtp}
                            onClick={() => void handleRequestMobileOtp()}
                            className="h-9 px-3 bg-[#090909] text-[#D4AF67] font-semibold whitespace-nowrap cursor-pointer"
                          >
                            {sendingOtp ? 'Sending...' : otpRequested ? 'Resend OTP' : 'Send OTP'}
                          </button>
                        </div>
                        {otpRequested && (
                          <form onSubmit={handleVerifyMobileOtp} className="flex gap-2">
                            <input
                              type="text"
                              required
                              maxLength={6}
                              value={otpCode}
                              onChange={(e) => setOtpCode(e.target.value)}
                              placeholder="6-digit OTP"
                              className="flex-1 h-9 px-2.5 bg-white border border-[#090909]/20 font-mono"
                            />
                            <button
                              type="submit"
                              disabled={verifyingOtp}
                              className="h-9 px-3 bg-[#D4AF67] text-[#090909] font-semibold cursor-pointer"
                            >
                              {verifyingOtp ? 'Verifying...' : 'Verify'}
                            </button>
                          </form>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Change Password */}
                <form
                  onSubmit={handleChangePassword}
                  className="bg-white border border-[#090909]/10 p-6 space-y-3 text-xs"
                >
                  <h2 className="font-display text-lg font-semibold text-[#090909]">
                    Rotate Account Password
                  </h2>
                  <p className="text-[11px] text-[#66512D]">
                    Updating your password bumps your token version and immediately revokes all older sessions.
                  </p>
                  <input
                    type="password"
                    required
                    value={curPw}
                    onChange={(e) => setCurPw(e.target.value)}
                    placeholder="Current password"
                    className="w-full h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15"
                  />
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={newPw}
                    onChange={(e) => setNewPw(e.target.value)}
                    placeholder="New password (8+ chars)"
                    className="w-full h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15"
                  />
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={confirmPw}
                    onChange={(e) => setConfirmPw(e.target.value)}
                    placeholder="Confirm new password"
                    className="w-full h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15"
                  />
                  <button
                    type="submit"
                    disabled={savingPw}
                    className="w-full min-h-[40px] bg-[#090909] text-[#F7F5F0] font-semibold uppercase tracking-wider cursor-pointer"
                  >
                    {savingPw ? 'Rotating Password...' : 'Update Password'}
                  </button>
                </form>
              </div>
            </div>
          )}
        </section>
      )}

      {/* Payment History Tab */}
      {activeTab === 'payments' && (
        <section className="space-y-4">
          {!user ? (
            <div className="bg-white border border-[#090909]/10 p-8 text-center text-sm text-[#171717]/70">
              Sign in to inspect your INR payment history and verified gateway receipts.
            </div>
          ) : payments.length === 0 ? (
            <div className="bg-white border border-[#090909]/10 p-8 text-center space-y-2">
              <CreditCard className="w-7 h-7 text-[#66512D] mx-auto" />
              <h2 className="font-display text-xl font-semibold text-[#090909]">No payment records yet</h2>
              <p className="text-xs text-[#171717]/70">
                Completed Razorpay Standard Checkout and Cash on Delivery transactions appear here with gateway references.
              </p>
            </div>
          ) : (
            <div className="bg-white border border-[#090909]/10 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F7F5F0] text-[#66512D] uppercase border-b border-[#090909]/10">
                  <tr>
                    <th className="py-3 px-4 font-semibold">Payment &amp; Order</th>
                    <th className="py-3 px-4 font-semibold">Method &amp; Gateway Ref</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                    <th className="py-3 px-4 font-semibold text-right">Amount</th>
                    <th className="py-3 px-4 font-semibold text-right">Recorded</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#090909]/10 tabular-nums">
                  {payments.map((pay) => (
                    <tr key={pay.id} className="hover:bg-[#F7F5F0]/50">
                      <td className="py-3 px-4 font-mono">
                        <p className="font-bold text-[#090909]">{pay.id}</p>
                        <button
                          type="button"
                          onClick={() => setActiveTab('orders')}
                          className="text-[11px] text-[#66512D] hover:text-[#090909] underline cursor-pointer"
                        >
                          {pay.orderId}
                        </button>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-semibold uppercase text-[#090909]">
                            {pay.paymentProvider === 'cod' ? 'Cash on Delivery' : pay.paymentProvider}
                          </span>
                          {pay.razorpaySignatureVerified && (
                            <span className="px-1.5 py-0.5 text-[10px] font-bold bg-[#090909] text-[#D4AF67]">
                              HMAC Verified
                            </span>
                          )}
                        </div>
                        {pay.razorpayOrderId && (
                          <p className="font-mono text-[11px] text-[#66512D] mt-0.5">
                            RZP Order: {pay.razorpayOrderId}
                          </p>
                        )}
                        {pay.razorpayPaymentId && (
                          <p className="font-mono text-[11px] text-[#090909]">Pay ID: {pay.razorpayPaymentId}</p>
                        )}
                        {pay.failureReason && (
                          <p className="text-[11px] text-red-700 mt-0.5">{pay.failureReason}</p>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-0.5 text-[10px] font-bold uppercase ${statusBadgeClass(pay.status)}`}>
                          {pay.status.replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-[#090909]">
                        {formatINR(pay.amount)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-[11px] text-[#66512D]">
                        {new Date(pay.createdAt).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* Notifications Tab */}
      {activeTab === 'notifications' && (
        <section className="space-y-4">
          {!user ? (
            <div className="bg-white border border-[#090909]/10 p-8 text-center text-sm text-[#171717]/70">
              Sign in to view your order, payment, refund, and support notifications.
            </div>
          ) : (
            <div className="bg-white border border-[#090909]/10 overflow-hidden">
              <div className="px-5 py-4 border-b border-[#090909]/10 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Bell className="w-4 h-4 text-[#66512D]" />
                  <h2 className="font-display text-lg font-semibold text-[#090909]">
                    Account Notifications ({unreadNotifications} unread)
                  </h2>
                </div>
                {unreadNotifications > 0 && (
                  <button
                    type="button"
                    onClick={() => void handleMarkAllNotificationsRead()}
                    className="min-h-[34px] px-3 bg-[#090909] text-[#D4AF67] text-xs font-semibold cursor-pointer"
                  >
                    Mark All Read
                  </button>
                )}
              </div>

              {notifications.length === 0 ? (
                <div className="p-8 text-center text-xs text-[#66512D]">
                  You have no notifications yet. Order updates, refunds, and concierge replies appear here.
                </div>
              ) : (
                <div className="divide-y divide-[#090909]/10">
                  {notifications.map((n) => (
                    <div
                      key={n.id}
                      className={`p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs ${
                        n.isRead ? 'bg-white' : 'bg-[#F7F5F0]'
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-[10px] uppercase tracking-wider text-[#66512D]">
                            {n.type}
                          </span>
                          {!n.isRead && (
                            <span className="font-mono text-[10px] font-bold uppercase text-[#090909]">
                              · Unread
                            </span>
                          )}
                          <span className="text-[11px] text-[#66512D]">
                            · {new Date(n.createdAt).toLocaleString()}
                          </span>
                        </div>
                        <p className="font-semibold text-sm text-[#090909]">{n.title}</p>
                        <p className="text-[#171717]/80">{n.message}</p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {!n.isRead && (
                          <button
                            type="button"
                            onClick={() => void handleMarkNotificationRead(n.id)}
                            className="h-8 px-3 border border-[#090909]/20 bg-white text-xs font-semibold text-[#090909] hover:border-[#D4AF67] cursor-pointer"
                          >
                            Mark Read
                          </button>
                        )}
                        {n.linkPath && (
                          <button
                            type="button"
                            onClick={() => {
                              if (!n.isRead) void handleMarkNotificationRead(n.id);
                              navigate(n.linkPath);
                            }}
                            className="h-8 px-3 bg-[#090909] text-[#D4AF67] text-xs font-semibold cursor-pointer"
                          >
                            View
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* Support Tickets Tab */}
      {activeTab === 'support' && (
        <section className="space-y-6">
          {!user ? (
            <div className="bg-white border border-[#090909]/10 p-8 text-center text-sm text-[#171717]/70">
              Sign in to open concierge support tickets or track responses on existing cases.
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <form
                onSubmit={handleCreateSupportTicket}
                className="lg:col-span-5 bg-white border border-[#090909]/10 p-6 space-y-4 text-xs self-start"
              >
                <div className="flex items-center gap-2 border-b border-[#090909]/10 pb-3">
                  <HelpCircle className="w-4 h-4 text-[#66512D]" />
                  <h2 className="font-display text-lg font-semibold text-[#090909]">
                    Open Concierge Ticket
                  </h2>
                </div>

                <div>
                  <label className="block font-semibold text-[#090909] mb-1">Subject</label>
                  <input
                    type="text"
                    required
                    minLength={4}
                    value={ticketSubject}
                    onChange={(e) => setTicketSubject(e.target.value)}
                    placeholder="Order delivery inquiry, refund follow-up..."
                    className="w-full h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-[#090909] mb-1">Topic</label>
                    <select
                      value={ticketCategory}
                      onChange={(e) => setTicketCategory(e.target.value as SupportTicketCategory)}
                      className="w-full h-10 px-2.5 bg-[#F7F5F0] border border-[#090909]/15"
                    >
                      <option value="order">Order &amp; Delivery</option>
                      <option value="payment">Payment &amp; Billing</option>
                      <option value="refund">Return &amp; Refund</option>
                      <option value="product">Product Authenticity</option>
                      <option value="account">Account &amp; Security</option>
                      <option value="seller">Seller Inquiry</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-[#090909] mb-1">Priority</label>
                    <select
                      value={ticketPriority}
                      onChange={(e) => setTicketPriority(e.target.value as SupportTicketPriority)}
                      className="w-full h-10 px-2.5 bg-[#F7F5F0] border border-[#090909]/15"
                    >
                      <option value="normal">Normal</option>
                      <option value="high">High</option>
                      <option value="urgent">Urgent</option>
                    </select>
                  </div>
                </div>

                {orders.length > 0 && (
                  <div>
                    <label className="block font-semibold text-[#090909] mb-1">Related Order (Optional)</label>
                    <select
                      value={ticketOrderId}
                      onChange={(e) => setTicketOrderId(e.target.value)}
                      className="w-full h-10 px-2.5 bg-[#F7F5F0] border border-[#090909]/15 font-mono"
                    >
                      <option value="">None selected</option>
                      {orders.map((ord) => (
                        <option key={ord.orderId} value={ord.orderId}>
                          {ord.orderId} · {formatINR(ord.grandTotal)} ({ord.orderStatus})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label className="block font-semibold text-[#090909] mb-1">Message Details</label>
                  <textarea
                    required
                    minLength={10}
                    rows={4}
                    value={ticketMessage}
                    onChange={(e) => setTicketMessage(e.target.value)}
                    placeholder="Provide clear context so Super Admin Concierge can assist swiftly..."
                    className="w-full p-3 bg-[#F7F5F0] border border-[#090909]/15"
                  />
                </div>

                <button
                  type="submit"
                  disabled={creatingTicket}
                  className="w-full min-h-[42px] bg-[#090909] text-[#D4AF67] font-semibold uppercase tracking-wider cursor-pointer"
                >
                  {creatingTicket ? 'Submitting...' : 'Submit Support Ticket'}
                </button>
              </form>

              <div className="lg:col-span-7 space-y-4">
                {tickets.length === 0 ? (
                  <div className="bg-white border border-[#090909]/10 p-8 text-center text-xs text-[#66512D]">
                    No support tickets filed yet.
                  </div>
                ) : (
                  tickets.map((ticket) => {
                    const isExpanded = activeTicketId === ticket.id || tickets.length === 1;
                    return (
                      <div key={ticket.id} className="bg-white border border-[#090909]/10 overflow-hidden text-xs">
                        <button
                          type="button"
                          onClick={() => setActiveTicketId(isExpanded ? null : ticket.id)}
                          className="w-full px-5 py-4 bg-[#F7F5F0] border-b border-[#090909]/10 flex flex-wrap items-center justify-between gap-2 text-left cursor-pointer"
                        >
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono font-bold text-[#090909]">{ticket.ticketNumber}</span>
                              <span className={`px-2 py-0.5 text-[10px] font-bold uppercase ${statusBadgeClass(ticket.status === 'resolved' || ticket.status === 'closed' ? 'delivered' : 'processing')}`}>
                                {ticket.status.replace(/_/g, ' ')}
                              </span>
                              <span className="text-[#66512D] uppercase text-[10px] font-semibold">
                                {ticket.category} · {ticket.priority}
                              </span>
                              {ticket.orderId && (
                                <span className="font-mono text-[10px] text-[#66512D]">Order {ticket.orderId}</span>
                              )}
                            </div>
                            <p className="font-semibold text-sm text-[#090909] mt-1">{ticket.subject}</p>
                          </div>
                          <MessageSquare className="w-4 h-4 text-[#66512D] shrink-0" />
                        </button>

                        {isExpanded && (
                          <div className="p-5 space-y-4">
                            <div className="space-y-2.5 max-h-72 overflow-y-auto">
                              {ticket.messages.map((m) => (
                                <div
                                  key={m.id}
                                  className={`p-3 border ${
                                    m.senderRole === 'super_admin'
                                      ? 'bg-[#090909] text-[#F7F5F0] border-[#D4AF67]/40'
                                      : 'bg-[#F7F5F0] text-[#090909] border-[#090909]/10'
                                  }`}
                                >
                                  <div className="flex items-center justify-between gap-2 text-[10px] uppercase tracking-wider opacity-80 mb-1">
                                    <span className="font-bold">
                                      {m.senderRole === 'super_admin' ? `ZA-SA Concierge · ${m.senderName}` : m.senderName}
                                    </span>
                                    <span className="font-mono">{new Date(m.createdAt).toLocaleString()}</span>
                                  </div>
                                  <p className="leading-relaxed whitespace-pre-line">{m.body}</p>
                                </div>
                              ))}
                            </div>

                            {ticket.status !== 'closed' && (
                              <div className="flex gap-2 pt-2 border-t border-[#090909]/10">
                                <input
                                  type="text"
                                  value={replyText}
                                  onChange={(e) => setReplyText(e.target.value)}
                                  placeholder="Write a reply to Concierge..."
                                  className="flex-1 h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15"
                                />
                                <button
                                  type="button"
                                  disabled={sendingReply || !replyText.trim()}
                                  onClick={() => void handleReplySupportTicket(ticket.id)}
                                  className="h-10 px-4 bg-[#090909] text-[#D4AF67] font-semibold inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                                >
                                  <Send className="w-3.5 h-3.5" />
                                  <span>Reply</span>
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Recently Viewed Tab */}
      {activeTab === 'recent' && (
        <section className="space-y-4">
          <div className="bg-white border border-[#090909]/10 p-5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Eye className="w-4 h-4 text-[#66512D]" />
              <h2 className="font-display text-lg font-semibold text-[#090909]">
                Recently Viewed Products ({recentProducts.length})
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('/products')}
              className="text-xs font-semibold text-[#66512D] hover:text-[#090909] underline cursor-pointer"
            >
              Browse Full Catalog
            </button>
          </div>

          {recentProducts.length === 0 ? (
            <div className="bg-white border border-[#090909]/10 p-8 text-center text-xs text-[#66512D]">
              Products you inspect across the marketplace appear here and sync with your account when signed in.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {recentProducts.map((item) => (
                <div key={item.id} className="bg-white border border-[#090909]/10 p-4 flex gap-3.5 text-xs">
                  <button
                    type="button"
                    onClick={() => navigate(`/product/${item.id}`)}
                    className="w-20 h-20 bg-[#F7F5F0] overflow-hidden shrink-0 cursor-pointer"
                  >
                    <img src={item.image} alt={item.title} className="w-full h-full object-cover" />
                  </button>
                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-[#66512D] truncate">
                        {item.brand}
                      </p>
                      <button
                        type="button"
                        onClick={() => navigate(`/product/${item.id}`)}
                        className="font-display text-sm font-semibold text-[#090909] hover:text-[#66512D] text-left line-clamp-1 cursor-pointer"
                      >
                        {item.title}
                      </button>
                      <p className="font-mono font-bold text-[#090909] mt-0.5 tabular-nums">
                        {formatINR(item.price)}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 pt-2">
                      <button
                        type="button"
                        disabled={item.stock === 0}
                        onClick={() => addToCart(item)}
                        className="h-7 px-2.5 bg-[#090909] text-[#F7F5F0] font-semibold disabled:opacity-40 cursor-pointer"
                      >
                        Add to Bag
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleWishlist(item)}
                        className={`h-7 px-2.5 border font-semibold cursor-pointer ${
                          isWishlisted(item.id)
                            ? 'border-[#D4AF67] bg-[#F7F5F0] text-[#090909]'
                            : 'border-[#090909]/15 text-[#66512D]'
                        }`}
                      >
                        {isWishlisted(item.id) ? 'Saved' : 'Save'}
                      </button>
                      <button
                        type="button"
                        onClick={() => removeRecentlyViewed(item.id)}
                        aria-label={`Remove ${item.title} from recently viewed`}
                        className="h-7 px-2 text-[#66512D] hover:text-red-700 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Overview & Addresses */}
      {(activeTab === 'overview' || activeTab === 'addresses') && (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {activeTab === 'overview' && (
              <div className="lg:col-span-5 space-y-5">
                {/* Privé Client Membership Card */}
                <div className="bg-[#090909] text-[#F7F5F0] border border-[#D4AF67]/40 p-6 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-11 h-11 bg-[#171717] border border-[#D4AF67]/50 text-[#D4AF67] flex items-center justify-center shrink-0">
                        <UserCheck className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#D4AF67]">
                          {user && rewardsSummary ? `ZA-SA ${rewardsSummary.tier} Client` : 'Client Suite'}
                        </p>
                        <h2 className="font-display text-xl font-semibold text-[#F7F5F0] truncate">
                          {user ? user.fullName : 'Guest Client Session'}
                        </h2>
                        <p className="text-xs text-[#F5F5F5]/75 truncate">
                          {user
                            ? `${user.email} · ${user.emailVerified ? 'Verified' : 'Verify Email'}`
                            : 'Sign in or register to unlock saved addresses, orders & Privé rewards'}
                        </p>
                      </div>
                    </div>
                  </div>

                  {user && rewardsSummary && (
                    <div className="bg-[#171717] border border-[#D4AF67]/25 p-3.5 flex items-center justify-between gap-3 text-xs tabular-nums">
                      <div>
                        <p className="text-[10px] uppercase tracking-wider text-[#D4AF67]">Privé Balance</p>
                        <p className="font-mono text-lg font-bold text-[#F7F5F0]">
                          {rewardsSummary.pointsBalance.toLocaleString('en-IN')} pts · {formatINR(rewardsSummary.pointsBalance)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveTab('rewards')}
                        className="px-3 py-1.5 bg-[#D4AF67] hover:bg-[#B8944F] text-[#090909] font-semibold cursor-pointer"
                      >
                        Rewards &amp; Coupons
                      </button>
                    </div>
                  )}

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs tabular-nums">
                    <button
                      type="button"
                      onClick={() => setActiveTab('orders')}
                      className="p-3 bg-[#171717] border border-[#D4AF67]/20 text-left hover:border-[#D4AF67] cursor-pointer"
                    >
                      <p className="text-[#D4AF67]/80">Orders</p>
                      <p className="font-mono text-lg font-bold text-[#F7F5F0] mt-0.5">{orders.length}</p>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('wishlist')}
                      className="p-3 bg-[#171717] border border-[#D4AF67]/20 text-left hover:border-[#D4AF67] cursor-pointer"
                    >
                      <p className="text-[#D4AF67]/80">Wishlist</p>
                      <p className="font-mono text-lg font-bold text-[#F7F5F0] mt-0.5">{wishlistIds.length}</p>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('reviews')}
                      className="p-3 bg-[#171717] border border-[#D4AF67]/20 text-left hover:border-[#D4AF67] cursor-pointer"
                    >
                      <p className="text-[#D4AF67]/80">Reviews</p>
                      <p className="font-mono text-lg font-bold text-[#F7F5F0] mt-0.5">{myReviews.length}</p>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('notifications')}
                      className="p-3 bg-[#171717] border border-[#D4AF67]/20 text-left hover:border-[#D4AF67] cursor-pointer"
                    >
                      <p className="text-[#D4AF67]/80">Alerts</p>
                      <p className="font-mono text-lg font-bold text-[#F7F5F0] mt-0.5">{unreadNotifications}</p>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('support')}
                      className="p-3 bg-[#171717] border border-[#D4AF67]/20 text-left hover:border-[#D4AF67] cursor-pointer"
                    >
                      <p className="text-[#D4AF67]/80">Concierge</p>
                      <p className="font-mono text-lg font-bold text-[#F7F5F0] mt-0.5">{tickets.length}</p>
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('/cart')}
                      className="p-3 bg-[#171717] border border-[#D4AF67]/20 text-left hover:border-[#D4AF67] cursor-pointer"
                    >
                      <p className="text-[#D4AF67]/80">Bag Items</p>
                      <p className="font-mono text-lg font-bold text-[#F7F5F0] mt-0.5">{cartCount}</p>
                    </button>
                  </div>

                  <div className="pt-2 space-y-2">
                    <button
                      type="button"
                      onClick={() => setActiveTab('orders')}
                      className="w-full min-h-[40px] bg-[#D4AF67] hover:bg-[#B8944F] text-[#090909] text-xs font-bold uppercase tracking-[0.14em] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <Truck className="w-4 h-4" />
                      <span>Track Orders &amp; Shipments</span>
                    </button>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setActiveTab('profile')}
                        className="min-h-[38px] border border-[#D4AF67]/30 hover:border-[#D4AF67] text-[#F7F5F0] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <UserCheck className="w-3.5 h-3.5 text-[#D4AF67]" />
                        <span>Profile &amp; Security</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setCompareModalOpen(true)}
                        className="min-h-[38px] border border-[#D4AF67]/30 hover:border-[#D4AF67] text-[#F7F5F0] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Scale className="w-3.5 h-3.5 text-[#D4AF67]" />
                        <span>Compare ({compareIds.length})</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Partner Portal Shortcut */}
                <div className="bg-white border border-[#090909]/10 p-5 flex items-center justify-between gap-3 text-xs">
                  <div>
                    <p className="font-semibold text-[#090909]">Maison &amp; Vendor Services</p>
                    <p className="text-[#66512D] mt-0.5">Sell your curated inventory on ZA-SA E-COMMERCE.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('/seller-register')}
                    className="h-9 px-3.5 bg-[#090909] text-[#D4AF67] font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    <Store className="w-3.5 h-3.5" />
                    <span>Partner</span>
                  </button>
                </div>
              </div>
            )}

            <div className={`${activeTab === 'overview' ? 'lg:col-span-7' : 'lg:col-span-12'} bg-white border border-[#090909]/10 p-6 space-y-4`}>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#66512D]" />
                  <h2 className="font-display text-lg font-semibold text-[#090909]">
                    Delivery Addresses
                  </h2>
                </div>
                {editingAddrId && (
                  <button
                    type="button"
                    onClick={resetAddressForm}
                    className="text-xs font-semibold text-[#66512D] underline cursor-pointer"
                  >
                    Cancel Edit
                  </button>
                )}
              </div>

              {!user ? (
                <p className="text-sm text-[#171717]/70">
                  Sign in or register an account to save and manage shipping destinations across multi-seller fulfillment networks.
                </p>
              ) : (
                <div className="space-y-4">
                  {user.addresses.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {user.addresses.map((addr) => (
                        <div
                          key={addr.id}
                          className={`p-3.5 border text-xs flex items-start justify-between gap-2 ${
                            addr.isDefault ? 'bg-[#F7F5F0] border-[#D4AF67]' : 'bg-[#F7F5F0] border-[#090909]/10'
                          }`}
                        >
                          <div className="space-y-1">
                            <p className="font-bold text-[#090909]">
                              {addr.label} · {addr.recipient}
                              {addr.isDefault ? (
                                <span className="ml-1.5 text-[10px] font-bold uppercase text-[#66512D]">
                                  · Default
                                </span>
                              ) : null}
                            </p>
                            <p className="text-[#171717]/80">{addr.line1}</p>
                            {addr.line2 && <p className="text-[#171717]/70">{addr.line2}</p>}
                            <p className="text-[#66512D]">
                              {addr.city}, {addr.state} {addr.postalCode}
                              {addr.phone ? ` · ${addr.phone}` : ''}
                            </p>
                            {!addr.isDefault && (
                              <button
                                type="button"
                                onClick={() => void handleSetDefaultAddress(addr.id)}
                                className="text-[11px] font-semibold text-[#66512D] hover:text-[#090909] underline cursor-pointer pt-0.5"
                              >
                                Set as Default
                              </button>
                            )}
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingAddrId(addr.id);
                                setLabel(addr.label);
                                setRecipient(addr.recipient);
                                setAddrPhone(addr.phone || '');
                                setLine1(addr.line1);
                                setLine2(addr.line2 || '');
                                setCity(addr.city);
                                setStateName(addr.state);
                                setPostalCode(addr.postalCode);
                                setIsDefaultAddr(Boolean(addr.isDefault));
                              }}
                              aria-label={`Edit ${addr.label} address`}
                              className="p-1.5 text-[#66512D] hover:text-[#090909] cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={removingAddrId === addr.id}
                              onClick={() => void handleRemoveAddress(addr.id)}
                              aria-label={`Remove ${addr.label} address`}
                              className="p-1.5 text-[#66512D] hover:text-red-700 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <form onSubmit={handleAddOrUpdateAddress} className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-[#090909]/10">
                    <input
                      type="text"
                      required
                      value={label}
                      onChange={(e) => setLabel(e.target.value)}
                      placeholder="Label (Residence / Atelier)"
                      className="h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15 text-xs"
                    />
                    <input
                      type="text"
                      value={recipient}
                      onChange={(e) => setRecipient(e.target.value)}
                      placeholder={`Recipient (${user.fullName})`}
                      className="h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15 text-xs"
                    />
                    <input
                      type="text"
                      required
                      value={line1}
                      onChange={(e) => setLine1(e.target.value)}
                      placeholder="Street address"
                      className="h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15 text-xs"
                    />
                    <input
                      type="text"
                      value={line2}
                      onChange={(e) => setLine2(e.target.value)}
                      placeholder="Apartment / Landmark (Optional)"
                      className="h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15 text-xs"
                    />
                    <input
                      type="text"
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="City"
                      className="h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15 text-xs"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        required
                        value={stateName}
                        onChange={(e) => setStateName(e.target.value)}
                        placeholder="State"
                        className="h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15 text-xs"
                      />
                      <input
                        type="text"
                        required
                        value={postalCode}
                        onChange={(e) => setPostalCode(e.target.value)}
                        placeholder="PIN / ZIP"
                        className="h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15 text-xs"
                      />
                    </div>
                    <input
                      type="tel"
                      value={addrPhone}
                      onChange={(e) => setAddrPhone(e.target.value)}
                      placeholder="Contact Phone (Optional)"
                      className="h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15 text-xs"
                    />
                    <label className="flex items-center gap-2 text-xs text-[#171717] px-1 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isDefaultAddr}
                        onChange={(e) => setIsDefaultAddr(e.target.checked)}
                        className="accent-[#090909]"
                      />
                      <span>Set as default delivery address</span>
                    </label>
                    <button
                      type="submit"
                      disabled={savingAddr}
                      className="sm:col-span-2 min-h-[42px] bg-[#090909] hover:bg-[#171717] text-[#F7F5F0] text-xs font-semibold uppercase tracking-wider cursor-pointer"
                    >
                      {savingAddr
                        ? 'Saving...'
                        : editingAddrId
                          ? 'Update Delivery Address'
                          : 'Add Delivery Address'}
                    </button>
                  </form>
                </div>
              )}
            </div>
          </div>

          {/* Overview Bottom Strip: Latest Order Snapshot + Active Coupons + Recent Pieces */}
          {activeTab === 'overview' && (
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Latest Order Snapshot */}
              <div className="lg:col-span-6 bg-white border border-[#090909]/10 p-6 space-y-4 text-xs">
                <div className="flex items-center justify-between gap-2 border-b border-[#090909]/10 pb-3">
                  <div className="flex items-center gap-2">
                    <Package className="w-4 h-4 text-[#66512D]" />
                    <h2 className="font-display text-lg font-semibold text-[#090909]">
                      Latest Order &amp; Tracking
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('orders')}
                    className="font-semibold text-[#66512D] hover:text-[#090909] underline cursor-pointer"
                  >
                    All Orders ({orders.length})
                  </button>
                </div>

                {!user ? (
                  <p className="text-[#66512D]">
                    Sign in to monitor real-time dispatch statuses, couriers, and COD or Razorpay settlements.
                  </p>
                ) : orders.length === 0 ? (
                  <div className="space-y-3 py-2">
                    <p className="text-[#66512D]">
                      You have not placed an order yet. Your next purchase will appear here with live multi-seller tracking.
                    </p>
                    <button
                      type="button"
                      onClick={() => navigate('/products')}
                      className="h-9 px-4 bg-[#090909] text-[#D4AF67] font-semibold cursor-pointer"
                    >
                      Browse Catalog
                    </button>
                  </div>
                ) : (
                  (() => {
                    const latest = orders[0];
                    const firstSub = latest.subOrders[0];
                    return (
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="font-mono font-bold text-sm text-[#090909]">{latest.orderId}</p>
                            <p className="text-[#66512D]">
                              {new Date(latest.createdAt).toLocaleString()} · {latest.subOrders.length} shipment(s)
                            </p>
                          </div>
                          <div className="text-right tabular-nums">
                            <p className="font-mono font-bold text-base text-[#090909]">{formatINR(latest.grandTotal)}</p>
                            <span className={`px-2 py-0.5 text-[10px] font-bold uppercase ${statusBadgeClass(latest.orderStatus)}`}>
                              {latest.orderStatus}
                            </span>
                          </div>
                        </div>
                        {firstSub && (
                          <div className="bg-[#F7F5F0] border border-[#090909]/10 p-3 flex items-center justify-between gap-2">
                            <div>
                              <p className="font-semibold text-[#090909]">{firstSub.sellerName}</p>
                              <p className="text-[#66512D]">
                                Status: {firstSub.deliveryStatus.replace(/_/g, ' ')} · {firstSub.courierPartner || 'ZA-SA Logistics'}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => setActiveTab('orders')}
                              className="h-8 px-3 bg-[#090909] text-[#D4AF67] font-semibold cursor-pointer"
                            >
                              Track
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })()
                )}
              </div>

              {/* Active Coupons Highlight */}
              <div className="lg:col-span-6 bg-white border border-[#090909]/10 p-6 space-y-4 text-xs">
                <div className="flex items-center justify-between gap-2 border-b border-[#090909]/10 pb-3">
                  <div className="flex items-center gap-2">
                    <Tag className="w-4 h-4 text-[#66512D]" />
                    <h2 className="font-display text-lg font-semibold text-[#090909]">
                      Active Maison Coupons
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('rewards')}
                    className="font-semibold text-[#66512D] hover:text-[#090909] underline cursor-pointer"
                  >
                    Coupons &amp; Rewards
                  </button>
                </div>

                {availableCoupons.length === 0 ? (
                  <p className="text-[#66512D]">
                    Check back soon for new curated promotional offers, or earn loyalty points automatically on every completed purchase.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {availableCoupons.slice(0, 3).map((c) => (
                      <div
                        key={c.id}
                        className="bg-[#F7F5F0] border border-[#090909]/10 p-3 flex flex-wrap items-center justify-between gap-2"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-[#090909] bg-white border border-[#D4AF67] px-2 py-0.5">
                              {c.code}
                            </span>
                            <span className="font-semibold text-[#090909]">{c.title}</span>
                          </div>
                          <p className="text-[11px] text-[#66512D] mt-0.5 tabular-nums">
                            {c.discountType === 'percent' ? `${c.discountValue}% off` : `${formatINR(c.discountValue)} off`} · Min order {formatINR(c.minOrderAmount)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleCopyCouponCode(c.code)}
                          className="h-8 px-3 bg-[#090909] text-[#D4AF67] font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          {copiedCode === c.code ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                          <span>{copiedCode === c.code ? 'Copied' : 'Copy'}</span>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}

