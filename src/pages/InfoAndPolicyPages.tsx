import React, { useState } from 'react';
import { CheckCircle2, Mail, MapPin, ShieldCheck, Truck, User } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { BRAND_INFO } from '../shared/marketplace.ts';

export function ContactPage() {
  const { showToast, siteSettings } = useStore();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('Private Client Concierge');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [inquiryId, setInquiryId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, topic, message }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Could not send message.');
      setInquiryId(data.inquiryId);
      setName('');
      setEmail('');
      setMessage('');
      showToast('Inquiry received by ZA-SA client concierge', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Submission error.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="border-b border-[#090909]/10 pb-5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#66512D]">
          Client Concierge &amp; Inquiries
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#090909] mt-1">
          Contact {siteSettings.siteName}
        </h1>
        <p className="text-sm text-[#171717]/75 mt-1.5">
          Connect with our marketplace governance desk for client inquiries, maison partnerships, or fulfillment logistics.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
        <div className="md:col-span-5 space-y-4">
          <div className="bg-white border border-[#090909]/10 p-6 space-y-4 text-sm">
            <div className="flex items-start gap-3">
              <User className="w-4 h-4 text-[#66512D] mt-1 shrink-0" />
              <div>
                <p className="font-semibold text-[#090909]">Owner &amp; Founder</p>
                <p className="text-[#171717]/75">{siteSettings.ownerName}</p>
              </div>
            </div>
            <div className="flex items-start gap-3 pt-3 border-t border-[#090909]/10">
              <Mail className="w-4 h-4 text-[#66512D] mt-1 shrink-0" />
              <div>
                <p className="font-semibold text-[#090909]">Concierge Desk</p>
                <p className="text-[#171717]/75">{siteSettings.supportEmail}</p>
              </div>
            </div>
            <div className="flex items-start gap-3 pt-3 border-t border-[#090909]/10">
              <MapPin className="w-4 h-4 text-[#66512D] mt-1 shrink-0" />
              <div>
                <p className="font-semibold text-[#090909]">Operations</p>
                <p className="text-[#171717]/75">{BRAND_INFO.location}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="md:col-span-7 bg-white border border-[#090909]/10 p-6 sm:p-8">
          {inquiryId ? (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-[#090909] font-bold text-sm">
                <CheckCircle2 className="w-5 h-5 text-[#66512D]" />
                <span>Concierge Inquiry Recorded</span>
              </div>
              <p className="text-sm text-[#171717]/75">
                Reference ID: <span className="font-mono font-bold text-[#090909]">{inquiryId}</span>
              </p>
              <button
                type="button"
                onClick={() => setInquiryId(null)}
                className="min-h-[42px] px-5 bg-[#090909] text-[#F7F5F0] text-xs font-semibold uppercase tracking-wider cursor-pointer"
              >
                Send Another Inquiry
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="p-3 bg-red-50 border border-red-200 text-xs text-red-800">
                  {error}
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="c-name" className="block text-xs font-semibold uppercase tracking-wider text-[#090909] mb-1.5">
                    Your Name
                  </label>
                  <input
                    id="c-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full h-11 px-3.5 bg-[#F7F5F0] border border-[#090909]/15 text-sm text-[#090909]"
                  />
                </div>
                <div>
                  <label htmlFor="c-email" className="block text-xs font-semibold uppercase tracking-wider text-[#090909] mb-1.5">
                    Email Address
                  </label>
                  <input
                    id="c-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full h-11 px-3.5 bg-[#F7F5F0] border border-[#090909]/15 text-sm text-[#090909]"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="c-topic" className="block text-xs font-semibold uppercase tracking-wider text-[#090909] mb-1.5">
                  Topic
                </label>
                <select
                  id="c-topic"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="w-full h-11 px-3 bg-[#F7F5F0] border border-[#090909]/15 text-sm text-[#090909]"
                >
                  <option>Private Client Concierge</option>
                  <option>Seller Onboarding &amp; Approval</option>
                  <option>ZA-SA Managed Logistics</option>
                  <option>Commission &amp; Settlements</option>
                </select>
              </div>
              <div>
                <label htmlFor="c-msg" className="block text-xs font-semibold uppercase tracking-wider text-[#090909] mb-1.5">
                  Message
                </label>
                <textarea
                  id="c-msg"
                  required
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="How can our concierge assist?"
                  className="w-full p-3.5 bg-[#F7F5F0] border border-[#090909]/15 text-sm text-[#090909]"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="min-h-[44px] px-6 bg-[#090909] hover:bg-[#171717] text-[#F7F5F0] border border-[#D4AF67]/40 text-xs font-semibold uppercase tracking-[0.14em] cursor-pointer"
              >
                {submitting ? 'Sending...' : 'Send Message'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export function AboutPage() {
  const { navigate, siteSettings, totalApprovedProducts } = useStore();

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="bg-[#090909] text-[#F7F5F0] border border-[#D4AF67]/30 p-8 sm:p-12 space-y-4">
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#D4AF67]">
          About {siteSettings.siteName}
        </p>
        <h1 className="font-display text-3xl sm:text-5xl font-semibold leading-tight [text-wrap:balance]">
          An international multi-vendor luxury marketplace owned by {siteSettings.ownerName}.
        </h1>
        <p className="text-sm sm:text-base text-[#F5F5F5]/80 leading-relaxed max-w-2xl">
          ZA-SA E-COMMERCE unites Grocery, Fashion, Electronics, Home &amp; Kitchen, Beauty, and Sports &amp; Performance under a single precision-engineered storefront housing {totalApprovedProducts.toLocaleString('en-IN')}+ curated demo &amp; verified seller offerings.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border border-[#090909]/10 p-6 space-y-3">
          <div className="w-10 h-10 bg-[#090909] text-[#D4AF67] flex items-center justify-center">
            <Truck className="w-5 h-5" />
          </div>
          <h2 className="font-display text-xl font-semibold text-[#090909]">
            Dual Fulfillment Network
          </h2>
          <p className="text-sm text-[#171717]/75 leading-relaxed">
            Shop effortlessly across both ZA-SA-managed express hubs and seller-managed direct warehouses. Multi-seller bags automatically split into clean sub-orders with itemized shipping and SLAs.
          </p>
        </div>

        <div className="bg-white border border-[#090909]/10 p-6 space-y-3">
          <div className="w-10 h-10 bg-[#090909] text-[#D4AF67] flex items-center justify-center">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <h2 className="font-display text-xl font-semibold text-[#090909]">
            Transparent Marketplace Governance
          </h2>
          <p className="text-sm text-[#171717]/75 leading-relaxed">
            Operated across three strict roles (`super_admin`, `seller`, `customer`) enforcing manual seller approval, admin product moderation, and a 10% configurable default commission.
          </p>
        </div>
      </div>

      <div className="bg-white border border-[#090909]/10 p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <p className="font-display text-xl font-semibold text-[#090909]">
            Explore Over 1,000 Curated &amp; Verified Listings
          </p>
          <p className="text-xs text-[#66512D] mt-0.5">
            {siteSettings.footerCredit} · Built with React, TypeScript, Tailwind CSS, Express &amp; SQLite.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/products')}
          className="min-h-[44px] px-6 bg-[#090909] text-[#F7F5F0] border border-[#D4AF67]/40 text-xs font-semibold uppercase tracking-[0.14em] cursor-pointer"
        >
          Browse Catalog
        </button>
      </div>
    </div>
  );
}

export type PolicySlug =
  | 'privacy-policy'
  | 'terms-of-service'
  | 'return-policy'
  | 'shipping-policy'
  | 'seller-policy';

const POLICY_DOCS: Record<
  PolicySlug,
  { title: string; subtitle: string; sections: Array<{ heading: string; body: string }> }
> = {
  'privacy-policy': {
    title: 'Privacy Policy',
    subtitle: 'How ZA-SA E-COMMERCE handles private client and verified partner records.',
    sections: [
      {
        heading: '1. Persistent Database & Session Security',
        body: 'Client registrations, delivery addresses, newsletter subscriptions, seller applications, and admin governance records reside in the server-side SQLite database. Authentication tokens remain strictly in active memory and never touch localStorage.',
      },
      {
        heading: '2. Password Protection & Media Handling',
        body: 'All passwords use salted Node.js scrypt hashes with signed HMAC-SHA256 Bearer tokens. Uploaded gallery media undergoes strict magic-byte validation server-side.',
      },
      {
        heading: '3. Governance & Audit Trail',
        body: `ZA-SA E-COMMERCE is owned by ${BRAND_INFO.owner}. Every administrative action across sellers, products, banners, and settings writes an immutable entry to admin_audit_logs.`,
      },
    ],
  },
  'terms-of-service': {
    title: 'Terms of Service',
    subtitle: 'Marketplace terms distinguishing labeled demo listings and verified seller inventory.',
    sections: [
      {
        heading: '1. Catalog Provenance (Demo vs Verified Seller)',
        body: 'ZA-SA E-COMMERCE maintains over 1,000 clearly labeled Demo Products alongside Verified Seller Inventory. No real card or bank settlement transactions execute while payment gateway integration remains pending.',
      },
      {
        heading: '2. Multi-Seller Accountability',
        body: 'Each item explicitly identifies its merchant maison, SKU identifier, inventory source, and fulfillment mode (ZA-SA Managed or Seller Managed).',
      },
      {
        heading: '3. Super Admin Moderation Authority',
        body: 'Seller onboarding approval, product approval, category management, CSV bulk operations, and commission settings require verified Super Admin authentication.',
      },
    ],
  },
  'return-policy': {
    title: 'Return & Exchange Policy',
    subtitle: 'Department-specific return windows across all six ZA-SA luxury departments.',
    sections: [
      {
        heading: '1. Electronics & Performance Equipment',
        body: '7-day replacement window for verified defects or transit discrepancies with original packaging and serial seal.',
      },
      {
        heading: '2. Fashion & Home Textiles',
        body: '14-day complimentary exchange or return for unworn garments and unused linens with original Maison tags intact.',
      },
      {
        heading: '3. Gourmet Pantry & Beauty Apothecary',
        body: 'Sealed pantry reserves and skincare formulations are eligible for replacement in the rare event of transit damage or incorrect dispatch.',
      },
    ],
  },
  'shipping-policy': {
    title: 'Shipping & Delivery Policy',
    subtitle: 'Comparing ZA-SA-Managed Express Hubs and Seller-Managed Direct Dispatch.',
    sections: [
      {
        heading: '1. ZA-SA-Managed Delivery',
        body: 'Inventory housed in climate-controlled ZA-SA hubs dispatches within 1–2 business days with complimentary delivery on partner sub-orders of ₹999 or above.',
      },
      {
        heading: '2. Seller-Managed Direct Dispatch',
        body: 'Approved specialty boutiques and ateliers dispatch directly from their workshops within 3–5 business days, with complimentary shipping above ₹1,499.',
      },
      {
        heading: '3. Split Sub-Order Logistics',
        body: 'When bags combine multiple sellers or fulfillment modes, the server automatically partitions itemized sub-orders for precise courier tracking.',
      },
    ],
  },
  'seller-policy': {
    title: 'Seller & 10% Commission Policy',
    subtitle: 'Manual seller verification, SKU moderation, and configurable 10% platform commission.',
    sections: [
      {
        heading: '1. Manual Seller Approval',
        body: 'Every merchant application enters pending_approval and cannot publish public storefront inventory until approved by the Super Admin.',
      },
      {
        heading: '2. Product Moderation Gate',
        body: 'New partner product submissions require explicit Super Admin approval before appearing in search results, highlights, or department listings.',
      },
      {
        heading: '3. Configurable 10% Platform Commission',
        body: 'Orders accrue a default 10% marketplace commission (configurable globally, per category, or per seller), allocating 90% net payout to the merchant by default.',
      },
    ],
  },
};

export function PolicyPage({ slug }: { slug: PolicySlug }) {
  const { navigate } = useStore();
  const doc = POLICY_DOCS[slug];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="border-b border-[#090909]/10 pb-5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#66512D]">
          ZA-SA E-COMMERCE Governance
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#090909] mt-1">
          {doc.title}
        </h1>
        <p className="text-sm text-[#171717]/75 mt-1.5">{doc.subtitle}</p>
      </div>

      <div className="bg-white border border-[#090909]/10 p-6 sm:p-8 space-y-6">
        {doc.sections.map((sec) => (
          <section key={sec.heading} className="space-y-1.5">
            <h2 className="font-display text-lg font-semibold text-[#090909]">{sec.heading}</h2>
            <p className="text-sm text-[#171717]/75 leading-relaxed">{sec.body}</p>
          </section>
        ))}
      </div>

      <div className="flex flex-wrap gap-2.5 text-xs font-semibold">
        {(Object.keys(POLICY_DOCS) as PolicySlug[]).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => navigate(`/${key}`)}
            className={`px-3.5 py-2 border cursor-pointer ${
              key === slug
                ? 'bg-[#090909] text-[#D4AF67] border-[#090909]'
                : 'bg-white text-[#090909] border-[#090909]/15 hover:border-[#D4AF67]'
            }`}
          >
            {POLICY_DOCS[key].title}
          </button>
        ))}
      </div>
    </div>
  );
}
