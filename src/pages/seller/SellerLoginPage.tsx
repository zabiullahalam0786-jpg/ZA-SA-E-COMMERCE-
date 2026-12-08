import React, { useState } from 'react';
import { ArrowLeft, KeyRound, ShieldCheck, Store } from 'lucide-react';
import { useStore } from '../../context/StoreContext.tsx';

export function SellerLoginPage() {
  const { navigate, setSellerSession, showToast, defaultCommissionRate } = useStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch('/api/sellers/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Could not authenticate seller credentials.');
      }
      setSellerSession(data.token, data.seller);
      showToast(`Signed in to ${data.seller.storeName}`, 'success');
      navigate('/seller');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Seller sign in error.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#090909] text-[#F7F5F0] flex flex-col justify-between p-4 sm:p-8">
      <div className="max-w-7xl w-full mx-auto flex items-center justify-between">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#D4AF67] hover:text-[#F7F5F0] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Return to Storefront</span>
        </button>

        <button
          type="button"
          onClick={() => navigate('/seller-register')}
          className="text-xs font-semibold uppercase tracking-[0.14em] text-[#F5F5F5]/80 hover:text-[#D4AF67] cursor-pointer"
        >
          Apply as a New Seller →
        </button>
      </div>

      <div className="max-w-lg w-full mx-auto my-8 bg-[#171717] border border-[#D4AF67]/40 p-6 sm:p-8 space-y-6 shadow-2xl">
        <div className="flex items-center gap-3.5 border-b border-[#D4AF67]/20 pb-5">
          <div className="w-12 h-12 bg-[#090909] border border-[#D4AF67] flex items-center justify-center text-[#D4AF67] shrink-0">
            <Store className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#D4AF67]">
              ZA-SA Partner Portal
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#F7F5F0]">
              Seller Console Sign In
            </h1>
          </div>
        </div>

        <div className="bg-[#090909] border border-[#D4AF67]/25 p-4 text-xs text-[#F5F5F5]/80 space-y-1.5">
          <p className="font-semibold text-[#D4AF67] flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4" />
            <span>Merchant Governance &amp; Commission Rules</span>
          </p>
          <p>
            Pending sellers may review their onboarding status and store contact details. Product publishing, image uploads, and order dispatch unlock immediately once Super Admin approves your store under our {Math.round(defaultCommissionRate * 100)}% default commission schedule.
          </p>
        </div>

        {error && (
          <div className="bg-red-950/80 border border-red-700 p-3.5 text-xs text-red-100">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="seller-login-email"
              className="block text-[11px] font-semibold uppercase tracking-[0.16em] text-[#D4AF67] mb-1.5"
            >
              Business Email
            </label>
            <input
              id="seller-login-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="merchant@maison.com"
              className="w-full h-11 px-3.5 bg-[#090909] border border-[#D4AF67]/30 text-sm text-[#F7F5F0] placeholder:text-neutral-500 focus:outline-none focus:border-[#D4AF67]"
            />
          </div>

          <div>
            <label
              htmlFor="seller-login-password"
              className="block text-[11px] font-semibold uppercase tracking-[0.16em] text-[#D4AF67] mb-1.5"
            >
              Portal Password
            </label>
            <input
              id="seller-login-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter seller password"
              className="w-full h-11 px-3.5 bg-[#090909] border border-[#D4AF67]/30 text-sm text-[#F7F5F0] placeholder:text-neutral-500 focus:outline-none focus:border-[#D4AF67]"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[46px] bg-[#D4AF67] hover:bg-[#F7F5F0] text-[#090909] text-xs font-bold uppercase tracking-[0.18em] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <KeyRound className="w-4 h-4" />
            <span>{submitting ? 'Verifying Credentials...' : 'Sign In to Seller Console'}</span>
          </button>
        </form>

        <div className="pt-2 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-neutral-400">
          <span>New merchant partner?</span>
          <button
            type="button"
            onClick={() => navigate('/seller-register')}
            className="font-semibold text-[#D4AF67] hover:underline text-left sm:text-right cursor-pointer"
          >
            Register Seller Account &amp; Apply →
          </button>
        </div>
      </div>

      <footer className="max-w-7xl w-full mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-neutral-500 border-t border-white/10 pt-4">
        <span>ZA-SA E-COMMERCE · Verified Seller Architecture</span>
        <span className="text-[#D4AF67] font-semibold">Powered by Zabiullah Alam</span>
      </footer>
    </div>
  );
}
