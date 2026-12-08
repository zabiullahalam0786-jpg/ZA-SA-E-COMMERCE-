import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  Package,
  Search,
  Store,
  Truck,
} from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { formatINR, FulfillmentMode } from '../shared/marketplace.ts';

interface ApplicationReceipt {
  applicationId: string;
  businessName: string;
  preferredFulfillment: FulfillmentMode;
  commissionRate: number;
  status: string;
  submittedAt: string;
}

export function SellerRegistrationPage() {
  const { showToast, categories, approvedSellers, defaultCommissionRate, navigate, setSellerSession, sellerUser } =
    useStore();
  const [businessName, setBusinessName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [primaryCategory, setPrimaryCategory] = useState('electronics');
  const [preferredFulfillment, setPreferredFulfillment] = useState<FulfillmentMode>('zasa_managed');
  const [taxId, setTaxId] = useState('');
  const [description, setDescription] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [commissionAccepted, setCommissionAccepted] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<ApplicationReceipt | null>(null);

  const [lookupId, setLookupId] = useState('');
  const [lookupResult, setLookupResult] = useState<ApplicationReceipt | null>(null);
  const [lookupError, setLookupError] = useState<string | null>(null);

  const sellerInventoryRows = useMemo(() => {
    return approvedSellers.map((seller) => ({
      seller,
      effectiveCommissionRate: seller.effectiveCommissionRate ?? defaultCommissionRate,
      skuCount: seller.approvedSkuCount || seller.skuCount,
      totalRevenue: seller.totalRevenue,
    }));
  }, [approvedSellers, defaultCommissionRate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError('Seller portal password must be at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setSubmitting(true);

    try {
      const res = await fetch('/api/sellers/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          businessName,
          ownerName,
          email,
          phone,
          city,
          primaryCategory,
          preferredFulfillment,
          taxId,
          description,
          password,
          commissionAccepted,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Could not submit application.');
      if (data.token && data.seller) {
        setSellerSession(data.token, data.seller);
      }
      setReceipt(data.application);
      setLookupId(data.application.applicationId);
      setPassword('');
      setConfirmPassword('');
      showToast(`Seller account ${data.application.applicationId} registered`, 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Submission error.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lookupId.trim()) return;
    setLookupError(null);
    setLookupResult(null);

    try {
      const res = await fetch(`/api/sellers/applications/${encodeURIComponent(lookupId.trim())}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Application not found.');
      setLookupResult(data);
    } catch (err) {
      setLookupError(err instanceof Error ? err.message : 'Lookup failed.');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-10">
      <div className="border-b border-[#090909]/10 pb-5 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#66512D]">
            Maison &amp; Partner Onboarding
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#090909] mt-1">
            Sell on ZA-SA E-COMMERCE
          </h1>
          <p className="text-sm sm:text-base text-[#171717]/75 mt-2 max-w-2xl">
            Register your verified merchant account with choice of ZA-SA-managed express hubs or seller-managed direct dispatch and a transparent{' '}
            <span className="font-semibold text-[#090909]">
              {Math.round(defaultCommissionRate * 100)}% configurable default platform commission
            </span>
            .
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => navigate(sellerUser ? '/seller' : '/seller/login')}
            className="min-h-[42px] px-5 bg-[#090909] hover:bg-[#171717] text-[#D4AF67] border border-[#D4AF67]/50 text-xs font-semibold uppercase tracking-[0.14em] cursor-pointer"
          >
            {sellerUser ? 'Open Seller Dashboard' : 'Seller Portal Sign In'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Application Form */}
        <div className="lg:col-span-7 bg-white border border-[#090909]/10 p-6 sm:p-8 space-y-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-[#090909] text-[#D4AF67] flex items-center justify-center">
              <Store className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-xl font-semibold text-[#090909]">
                Seller Registration &amp; Portal Account
              </h2>
              <p className="text-xs text-[#66512D]">
                Applications enter <span className="font-mono">pending_approval</span> requiring Super Admin review before publishing SKUs.
              </p>
            </div>
          </div>

          {receipt ? (
            <div className="bg-[#F7F5F0] border border-[#D4AF67] p-6 space-y-4">
              <div className="flex items-center gap-2 text-[#090909] font-bold text-sm">
                <CheckCircle2 className="w-5 h-5 text-[#66512D]" />
                <span>Seller Account Created &amp; Queued for Super Admin Review</span>
              </div>
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-2">
                <div>
                  <dt className="text-[#66512D]">Application Reference</dt>
                  <dd className="font-mono font-bold text-[#090909] mt-0.5">{receipt.applicationId}</dd>
                </div>
                <div>
                  <dt className="text-[#66512D]">Approval Status</dt>
                  <dd className="font-mono font-bold text-[#090909] mt-0.5">{receipt.status}</dd>
                </div>
                <div>
                  <dt className="text-[#66512D]">Business Name</dt>
                  <dd className="font-semibold text-[#090909] mt-0.5">{receipt.businessName}</dd>
                </div>
                <div>
                  <dt className="text-[#66512D]">Default Commission</dt>
                  <dd className="font-mono font-semibold text-[#090909] mt-0.5">
                    {Math.round(receipt.commissionRate * 100)}%
                  </dd>
                </div>
              </dl>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => navigate('/seller')}
                  className="min-h-[42px] px-5 bg-[#090909] text-[#D4AF67] border border-[#D4AF67]/50 text-xs font-semibold uppercase tracking-wider cursor-pointer"
                >
                  Open Seller Dashboard
                </button>
                <button
                  type="button"
                  onClick={() => setReceipt(null)}
                  className="min-h-[42px] px-4 border border-[#090909]/20 bg-white text-[#090909] text-xs font-semibold uppercase tracking-wider cursor-pointer"
                >
                  Register Another Store
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="bg-red-50 border border-red-200 p-3 text-xs text-red-800">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="seller-biz" className="block text-xs font-semibold uppercase tracking-wider text-[#090909] mb-1.5">
                    Business / Maison Name
                  </label>
                  <input
                    id="seller-biz"
                    type="text"
                    required
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    placeholder="Crescent Atelier"
                    className="w-full h-11 px-3.5 bg-[#F7F5F0] border border-[#090909]/15 text-sm text-[#090909] focus:outline-none focus:border-[#D4AF67]"
                  />
                </div>

                <div>
                  <label htmlFor="seller-owner" className="block text-xs font-semibold uppercase tracking-wider text-[#090909] mb-1.5">
                    Authorized Owner Name
                  </label>
                  <input
                    id="seller-owner"
                    type="text"
                    required
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    placeholder="Full legal name"
                    className="w-full h-11 px-3.5 bg-[#F7F5F0] border border-[#090909]/15 text-sm text-[#090909] focus:outline-none focus:border-[#D4AF67]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="seller-email" className="block text-xs font-semibold uppercase tracking-wider text-[#090909] mb-1.5">
                    Business Email
                  </label>
                  <input
                    id="seller-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="merchant@maison.com"
                    className="w-full h-11 px-3.5 bg-[#F7F5F0] border border-[#090909]/15 text-sm text-[#090909] focus:outline-none focus:border-[#D4AF67]"
                  />
                </div>

                <div>
                  <label htmlFor="seller-phone" className="block text-xs font-semibold uppercase tracking-wider text-[#090909] mb-1.5">
                    Contact Phone
                  </label>
                  <input
                    id="seller-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98765 00000"
                    className="w-full h-11 px-3.5 bg-[#F7F5F0] border border-[#090909]/15 text-sm text-[#090909] focus:outline-none focus:border-[#D4AF67]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="seller-password" className="block text-xs font-semibold uppercase tracking-wider text-[#090909] mb-1.5">
                    Seller Portal Password
                  </label>
                  <input
                    id="seller-password"
                    type="password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min. 8 characters"
                    className="w-full h-11 px-3.5 bg-[#F7F5F0] border border-[#090909]/15 text-sm text-[#090909] focus:outline-none focus:border-[#D4AF67]"
                  />
                </div>

                <div>
                  <label htmlFor="seller-confirm" className="block text-xs font-semibold uppercase tracking-wider text-[#090909] mb-1.5">
                    Confirm Password
                  </label>
                  <input
                    id="seller-confirm"
                    type="password"
                    required
                    minLength={8}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    className="w-full h-11 px-3.5 bg-[#F7F5F0] border border-[#090909]/15 text-sm text-[#090909] focus:outline-none focus:border-[#D4AF67]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="seller-city" className="block text-xs font-semibold uppercase tracking-wider text-[#090909] mb-1.5">
                    Warehouse City
                  </label>
                  <input
                    id="seller-city"
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Mumbai"
                    className="w-full h-11 px-3.5 bg-[#F7F5F0] border border-[#090909]/15 text-sm text-[#090909] focus:outline-none focus:border-[#D4AF67]"
                  />
                </div>

                <div>
                  <label htmlFor="seller-cat" className="block text-xs font-semibold uppercase tracking-wider text-[#090909] mb-1.5">
                    Primary Department
                  </label>
                  <select
                    id="seller-cat"
                    value={primaryCategory}
                    onChange={(e) => setPrimaryCategory(e.target.value)}
                    className="w-full h-11 px-3 bg-[#F7F5F0] border border-[#090909]/15 text-sm text-[#090909]"
                  >
                    {categories.map((c) => (
                      <option key={c.slug} value={c.slug}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="seller-tax" className="block text-xs font-semibold uppercase tracking-wider text-[#090909] mb-1.5">
                    GSTIN / Tax ID
                  </label>
                  <input
                    id="seller-tax"
                    type="text"
                    value={taxId}
                    onChange={(e) => setTaxId(e.target.value)}
                    placeholder="27AABCU9603R1ZM"
                    className="w-full h-11 px-3.5 bg-[#F7F5F0] border border-[#090909]/15 text-sm font-mono text-[#090909] focus:outline-none focus:border-[#D4AF67]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="seller-desc" className="block text-xs font-semibold uppercase tracking-wider text-[#090909] mb-1.5">
                  Atelier / Store Story (Optional)
                </label>
                <textarea
                  id="seller-desc"
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe your product provenance, craftsmanship standards, and dispatch SLAs..."
                  className="w-full px-3.5 py-2.5 bg-[#F7F5F0] border border-[#090909]/15 text-sm text-[#090909] focus:outline-none focus:border-[#D4AF67]"
                />
              </div>

              {/* Delivery Mode Choice */}
              <div className="space-y-2 pt-1">
                <span className="block text-xs font-semibold uppercase tracking-wider text-[#090909]">
                  Preferred Delivery Architecture
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setPreferredFulfillment('zasa_managed')}
                    className={`p-4 border text-left transition-colors cursor-pointer ${
                      preferredFulfillment === 'zasa_managed'
                        ? 'bg-[#090909] text-[#F7F5F0] border-[#D4AF67]'
                        : 'bg-[#F7F5F0] text-[#090909] border-[#090909]/15'
                    }`}
                  >
                    <p className="text-xs font-bold flex items-center gap-1.5">
                      <Truck className="w-4 h-4 text-[#D4AF67]" />
                      ZA-SA-Managed Delivery
                    </p>
                    <p className={`text-[11px] mt-1 ${preferredFulfillment === 'zasa_managed' ? 'text-[#F5F5F5]/75' : 'text-[#66512D]'}`}>
                      Hub pickup, consolidated multi-seller delivery, and 1–2 day express SLA.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPreferredFulfillment('seller_managed')}
                    className={`p-4 border text-left transition-colors cursor-pointer ${
                      preferredFulfillment === 'seller_managed'
                        ? 'bg-[#090909] text-[#F7F5F0] border-[#D4AF67]'
                        : 'bg-[#F7F5F0] text-[#090909] border-[#090909]/15'
                    }`}
                  >
                    <p className="text-xs font-bold flex items-center gap-1.5">
                      <Package className="w-4 h-4 text-[#D4AF67]" />
                      Seller-Managed Delivery
                    </p>
                    <p className={`text-[11px] mt-1 ${preferredFulfillment === 'seller_managed' ? 'text-[#F5F5F5]/75' : 'text-[#66512D]'}`}>
                      Direct dispatch from your own boutique warehouse using preferred couriers.
                    </p>
                  </button>
                </div>
              </div>

              <label className="flex items-start gap-2.5 text-xs text-[#171717]/80 pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={commissionAccepted}
                  onChange={(e) => setCommissionAccepted(e.target.checked)}
                  className="mt-0.5 accent-[#090909]"
                />
                <span>
                  I acknowledge the <strong>{Math.round(defaultCommissionRate * 100)}% configurable default platform commission</strong> and understand that seller activation and product listings require Super Admin approval.
                </span>
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[46px] bg-[#090909] hover:bg-[#171717] text-[#F7F5F0] border border-[#D4AF67]/40 text-xs font-semibold uppercase tracking-[0.16em] transition-colors cursor-pointer"
              >
                {submitting ? 'Creating Seller Account...' : 'Submit Application & Create Seller Account'}
              </button>
            </form>
          )}
        </div>

        {/* Right Column: Lookup & Governance Overview */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white border border-[#090909]/10 p-6 space-y-4">
            <div className="flex items-center gap-2">
              <ClipboardCheck className="w-4 h-4 text-[#66512D]" />
              <h2 className="font-display text-lg font-semibold text-[#090909]">
                Track Application Status
              </h2>
            </div>
            <form onSubmit={handleLookup} className="flex gap-2">
              <input
                type="text"
                value={lookupId}
                onChange={(e) => setLookupId(e.target.value)}
                placeholder="ZASA-APP-XXXXXXXX"
                className="flex-1 h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15 text-xs font-mono text-[#090909]"
              />
              <button
                type="submit"
                className="h-10 px-4 bg-[#090909] text-[#F7F5F0] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Search className="w-3.5 h-3.5 text-[#D4AF67]" />
                <span>Check</span>
              </button>
            </form>
            {lookupError && <p className="text-xs text-red-700">{lookupError}</p>}
            {lookupResult && (
              <div className="p-4 bg-[#F7F5F0] border border-[#090909]/15 text-xs space-y-1">
                <p className="font-bold text-[#090909]">{lookupResult.businessName}</p>
                <p className="text-[#171717]/80">
                  Status: <span className="font-mono font-bold text-[#66512D]">{lookupResult.status}</span>
                </p>
                <p className="text-[#66512D]">
                  Mode: {lookupResult.preferredFulfillment === 'zasa_managed' ? 'ZA-SA Managed' : 'Seller Managed'}
                </p>
              </div>
            )}
          </div>

          <div className="bg-[#090909] text-[#F7F5F0] border border-[#D4AF67]/30 p-6 space-y-3">
            <h3 className="font-display text-xl font-semibold text-[#D4AF67]">
              Approval &amp; Settlement Lifecycle
            </h3>
            <ol className="space-y-2.5 text-xs text-[#F5F5F5]/80 list-decimal list-inside">
              <li>Partner submits business profile and fulfillment preference to persistent SQLite.</li>
              <li>Super Admin verifies credentials and approves seller account status manually.</li>
              <li>Individual seller SKUs undergo admin moderation prior to public storefront visibility.</li>
              <li>Multi-seller orders split automatically with 10% configurable default commission.</li>
            </ol>
          </div>
        </div>
      </div>

      {/* Approved Seller Network Table */}
      <section className="bg-white border border-[#090909]/10 overflow-hidden">
        <div className="p-6 border-b border-[#090909]/10">
          <h2 className="font-display text-2xl font-semibold text-[#090909]">
            Approved Seller Network &amp; Catalog Distribution ({sellerInventoryRows.length} Active Partners)
          </h2>
          <p className="text-xs text-[#66512D] mt-1">
            Live SQLite inventory counts, fulfillment channels, and {Math.round(defaultCommissionRate * 100)}% configurable commission architecture.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-[#F7F5F0] text-[#66512D] text-[11px] uppercase tracking-wider border-b border-[#090909]/10">
              <tr>
                <th className="py-3.5 px-4 font-semibold">Seller Store</th>
                <th className="py-3.5 px-4 font-semibold">City</th>
                <th className="py-3.5 px-4 font-semibold">Delivery Mode</th>
                <th className="py-3.5 px-4 font-semibold text-right">Approved SKUs</th>
                <th className="py-3.5 px-4 font-semibold text-right">Recorded GMV</th>
                <th className="py-3.5 px-4 font-semibold text-right">Commission</th>
                <th className="py-3.5 px-4 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#090909]/10 tabular-nums">
              {sellerInventoryRows.map(({ seller, effectiveCommissionRate, skuCount, totalRevenue }) => (
                <tr key={seller.id} className="hover:bg-[#F7F5F0]/60">
                  <td className="py-3 px-4 font-semibold text-[#090909]">{seller.storeName}</td>
                  <td className="py-3 px-4 text-[#171717]/75">{seller.city}</td>
                  <td className="py-3 px-4 text-[#171717]/80">
                    {seller.primaryFulfillment === 'zasa_managed'
                      ? 'ZA-SA Managed'
                      : 'Seller Managed'}
                  </td>
                  <td className="py-3 px-4 text-right font-mono">{skuCount}</td>
                  <td className="py-3 px-4 text-right font-mono">{formatINR(totalRevenue)}</td>
                  <td className="py-3 px-4 text-right font-mono font-semibold text-[#66512D]">
                    {Math.round(effectiveCommissionRate * 100)}%
                  </td>
                  <td className="py-3 px-4 text-[#090909] font-semibold capitalize">
                    {seller.approvalStatus}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
