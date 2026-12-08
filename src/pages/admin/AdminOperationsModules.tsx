import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Eye,
  Gift,
  KeyRound,
  Mail,
  MessageSquare,
  Plus,
  RotateCcw,
  Search,
  Send,
  Settings,
  ShieldCheck,
  Star,
  Tag,
  Trash2,
  Truck,
  UserCheck,
  Wallet,
  X,
} from 'lucide-react';
import {
  AdminAuditLog,
  AdminCustomerRecord,
  AdminDashboardStats,
  AdminOrderRecord,
  AdminProfile,
  AdminRewardOverviewItem,
  CATEGORIES,
  CodCollectionRecord,
  CodCollectionStatus,
  CommissionRecord,
  CouponDiscountType,
  CouponRecord,
  CustomerAccountStatus,
  CustomerAddress,
  CustomerProfile,
  CustomerRewardsSummary,
  DeliveryStatus,
  formatINR,
  FulfillmentMode,
  NewsletterSubscriber,
  OrderStatus,
  PaymentAttemptRecord,
  PaymentRecord,
  PaymentSettlementStatus,
  PlatformReadiness,
  ProductReviewRecord,
  RefundRecord,
  RefundStatus,
  ReturnRequestRecord,
  ReturnStatus,
  ReviewModerationStatus,
  RewardTransactionRecord,
  SupportTicketRecord,
  SupportTicketStatus,
  WebhookEventRecord,
  WebsiteSettings,
} from '../../shared/marketplace.ts';

export function AdminOrdersTab({
  orders,
  onUpdateOrder,
}: {
  orders: AdminOrderRecord[];
  onUpdateOrder: (orderId: string, patch: { orderStatus?: OrderStatus; paymentState?: string }) => Promise<void>;
}) {
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusFilter !== 'all' && o.orderStatus !== statusFilter) return false;
      if (q) {
        const hay = `${o.orderId} ${o.customerName} ${o.customerEmail} ${o.shippingCity}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [orders, statusFilter, search]);

  return (
    <div className="space-y-4">
      <div className="bg-white border border-[#090909]/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {['all', 'placed', 'processing', 'shipped', 'delivered', 'cancelled', 'returned'].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatusFilter(s)}
              className={`px-3 py-1.5 text-xs font-semibold capitalize whitespace-nowrap cursor-pointer ${
                statusFilter === s ? 'bg-[#090909] text-[#D4AF67]' : 'bg-[#F7F5F0] text-[#090909]'
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-[#66512D] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order ID, customer..."
            className="w-full h-9 pl-9 pr-3 bg-[#F7F5F0] border border-[#090909]/15 text-xs"
          />
        </div>
      </div>

      <div className="space-y-4">
        {filtered.length === 0 ? (
          <div className="bg-white border border-[#090909]/10 p-10 text-center text-sm text-[#66512D]">
            No orders found for the current filter.
          </div>
        ) : (
          filtered.map((ord) => (
            <div key={ord.orderId} className="bg-white border border-[#090909]/10 overflow-hidden">
              <div className="px-5 py-4 bg-[#F7F5F0] border-b border-[#090909]/10 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <span className="font-mono font-bold text-[#090909] text-sm">{ord.orderId}</span>
                  <span className="mx-2 text-[#090909]/25">·</span>
                  <span className="font-semibold text-[#090909]">{ord.customerName}</span>
                  <span className="mx-2 text-[#090909]/25">·</span>
                  <span className="text-[#66512D]">{ord.shippingCity}</span>
                  {ord.shippingPhone && (
                    <>
                      <span className="mx-2 text-[#090909]/25">·</span>
                      <span className="font-mono text-[#66512D]">{ord.shippingPhone}</span>
                    </>
                  )}
                  {ord.cancellationReason && (
                    <p className="text-[11px] text-red-700 mt-0.5">
                      Cancellation note: {ord.cancellationReason}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-3 tabular-nums">
                  <span className="font-mono font-bold text-[#090909]">
                    Total: {formatINR(ord.grandTotal)}
                  </span>
                  {(Number(ord.couponDiscount || 0) > 0 || Number(ord.rewardDiscount || 0) > 0) && (
                    <span className="font-mono text-[11px] text-[#66512D]">
                      {Number(ord.couponDiscount || 0) > 0 ? `${ord.couponCode || 'Coupon'} -${formatINR(Number(ord.couponDiscount || 0))}` : ''}
                      {Number(ord.couponDiscount || 0) > 0 && Number(ord.rewardDiscount || 0) > 0 ? ' · ' : ''}
                      {Number(ord.rewardDiscount || 0) > 0 ? `Pts -${formatINR(Number(ord.rewardDiscount || 0))}` : ''}
                    </span>
                  )}
                  <span className="font-mono text-[#66512D]">
                    Commission: {formatINR(ord.totalPlatformCommission)}
                  </span>
                  <span className="font-mono text-[11px] px-2 py-0.5 bg-white border border-[#090909]/15 text-[#66512D]">
                    {ord.paymentState.replace(/_/g, ' ')}
                  </span>
                  <select
                    aria-label={`Order status for ${ord.orderId}`}
                    value={ord.orderStatus}
                    disabled={ord.orderStatus === 'returned'}
                    onChange={(e) => onUpdateOrder(ord.orderId, { orderStatus: e.target.value as OrderStatus })}
                    className="h-8 px-2.5 border border-[#090909]/15 bg-white font-semibold text-xs disabled:opacity-70"
                  >
                    <option value="placed">Placed</option>
                    <option value="processing">Processing</option>
                    <option value="shipped">Shipped</option>
                    <option value="delivered">Delivered</option>
                    <option value="cancelled">Cancelled</option>
                    <option value="returned" disabled>Returned</option>
                  </select>
                </div>
              </div>

              <div className="divide-y divide-[#090909]/10">
                {ord.subOrders.map((sub) => (
                  <div key={sub.subOrderId} className="px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                    <div>
                      <p className="font-bold text-[#090909]">
                        {sub.subOrderId} · {sub.sellerName}
                      </p>
                      <p className="text-[#66512D] mt-0.5">
                        {sub.fulfillmentMode === 'zasa_managed' ? 'ZA-SA Managed' : 'Seller Managed'} ·{' '}
                        {sub.items.map((it) => `${it.quantity}× ${it.title}`).join(', ')}
                      </p>
                    </div>
                    <div className="text-right font-mono tabular-nums shrink-0">
                      <p className="font-semibold text-[#090909]">{formatINR(sub.grossSubtotal)}</p>
                      <p className="text-[11px] text-[#66512D]">
                        Delivery: {sub.deliveryStatus.replace(/_/g, ' ')}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

interface CustomerDetailPayload {
  customer: AdminCustomerRecord;
  profile: CustomerProfile;
  addresses: CustomerAddress[];
  orders: AdminOrderRecord[];
  tickets: SupportTicketRecord[];
  reviews: ProductReviewRecord[];
  rewards?: CustomerRewardsSummary;
}

export function AdminCustomersTab({
  customers,
  reviews,
  supportTickets,
  onInspectCustomer,
  onUpdateCustomer,
  onModerateReview,
  onUpdateSupportTicket,
}: {
  customers: AdminCustomerRecord[];
  reviews: ProductReviewRecord[];
  supportTickets: SupportTicketRecord[];
  onInspectCustomer: (customerId: string) => Promise<CustomerDetailPayload>;
  onUpdateCustomer: (
    customerId: string,
    patch: { status?: CustomerAccountStatus; emailVerified?: boolean; phoneVerified?: boolean },
  ) => Promise<void>;
  onModerateReview: (
    reviewId: string,
    moderationStatus: ReviewModerationStatus,
    moderationNote: string,
  ) => Promise<void>;
  onUpdateSupportTicket: (
    ticketId: string,
    patch: { status?: SupportTicketStatus; replyMessage?: string },
  ) => Promise<void>;
}) {
  const [section, setSection] = useState<'directory' | 'reviews' | 'support'>('directory');
  const [search, setSearch] = useState('');
  const [inspected, setInspected] = useState<CustomerDetailPayload | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const [reviewFilter, setReviewFilter] = useState<'all' | ReviewModerationStatus>('all');
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});

  const [ticketFilter, setTicketFilter] = useState<'all' | SupportTicketStatus>('all');
  const [ticketReplies, setTicketReplies] = useState<Record<string, string>>({});
  const [ticketStatuses, setTicketStatuses] = useState<Record<string, SupportTicketStatus>>({});

  const filteredCustomers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers.filter((c) => {
      if (!q) return true;
      return `${c.fullName} ${c.email} ${c.phone}`.toLowerCase().includes(q);
    });
  }, [customers, search]);

  const filteredReviews = useMemo(
    () => (reviewFilter === 'all' ? reviews : reviews.filter((r) => r.moderationStatus === reviewFilter)),
    [reviews, reviewFilter],
  );

  const filteredTickets = useMemo(
    () => (ticketFilter === 'all' ? supportTickets : supportTickets.filter((t) => t.status === ticketFilter)),
    [supportTickets, ticketFilter],
  );

  const pendingReviewsCount = useMemo(
    () => reviews.filter((r) => r.moderationStatus === 'pending').length,
    [reviews],
  );
  const openTicketsCount = useMemo(
    () => supportTickets.filter((t) => t.status === 'open' || t.status === 'in_progress').length,
    [supportTickets],
  );

  const handleInspect = async (customerId: string) => {
    setLoadingDetail(true);
    try {
      const detail = await onInspectCustomer(customerId);
      setInspected(detail);
    } finally {
      setLoadingDetail(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Sub-section switcher */}
      <div className="bg-white border border-[#090909]/10 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSection('directory')}
            className={`px-3.5 py-2 text-xs font-semibold cursor-pointer ${
              section === 'directory' ? 'bg-[#090909] text-[#D4AF67]' : 'bg-[#F7F5F0] text-[#090909]'
            }`}
          >
            Customer Accounts ({customers.length})
          </button>
          <button
            type="button"
            onClick={() => setSection('reviews')}
            className={`px-3.5 py-2 text-xs font-semibold cursor-pointer ${
              section === 'reviews' ? 'bg-[#090909] text-[#D4AF67]' : 'bg-[#F7F5F0] text-[#090909]'
            }`}
          >
            Review Moderation ({reviews.length}{pendingReviewsCount > 0 ? ` · ${pendingReviewsCount} pending` : ''})
          </button>
          <button
            type="button"
            onClick={() => setSection('support')}
            className={`px-3.5 py-2 text-xs font-semibold cursor-pointer ${
              section === 'support' ? 'bg-[#090909] text-[#D4AF67]' : 'bg-[#F7F5F0] text-[#090909]'
            }`}
          >
            Support Queue ({supportTickets.length}{openTicketsCount > 0 ? ` · ${openTicketsCount} active` : ''})
          </button>
        </div>

        {section === 'directory' && (
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-[#66512D] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search client..."
              className="w-full h-9 pl-9 pr-3 bg-[#F7F5F0] border border-[#090909]/15 text-xs"
            />
          </div>
        )}
      </div>

      {/* Customer Directory & Inspector */}
      {section === 'directory' && (
        <>
          {inspected && (
            <div className="bg-[#090909] text-[#F7F5F0] border border-[#D4AF67]/40 p-5 space-y-4 text-xs">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#D4AF67]/20 pb-3">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.18em] text-[#D4AF67]">
                    Client Inspector · {inspected.customer.id}
                  </p>
                  <h3 className="font-display text-xl font-semibold text-[#F7F5F0] mt-0.5">
                    {inspected.customer.fullName}
                  </h3>
                  <p className="text-[#F5F5F5]/75">
                    {inspected.customer.email} · {inspected.customer.phone || 'No phone'} ·{' '}
                    {inspected.customer.emailVerified ? 'Email Verified' : 'Email Pending'} ·{' '}
                    {inspected.customer.phoneVerified ? 'Phone Verified' : 'Phone Unverified'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setInspected(null)}
                  className="p-1.5 border border-[#F7F5F0]/25 hover:border-[#D4AF67] text-[#F7F5F0] cursor-pointer"
                  aria-label="Close customer inspector"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-[#171717] border border-[#D4AF67]/20 p-3.5 space-y-1.5">
                  <p className="font-semibold text-[#D4AF67]">Profile &amp; Preferences</p>
                  <p>Dept: {inspected.profile.preferredDepartment || 'Any'}</p>
                  <p>Fulfillment: {inspected.profile.preferredFulfillment}</p>
                  <p>Newsletter: {inspected.profile.newsletterOptIn ? 'Subscribed' : 'Opted out'}</p>
                  {inspected.profile.deliveryNotes && (
                    <p className="text-[#F5F5F5]/75">Notes: {inspected.profile.deliveryNotes}</p>
                  )}
                </div>

                <div className="bg-[#171717] border border-[#D4AF67]/20 p-3.5 space-y-1.5">
                  <p className="font-semibold text-[#D4AF67]">
                    Saved Addresses ({inspected.addresses.length})
                  </p>
                  {inspected.addresses.length === 0 ? (
                    <p className="text-[#F5F5F5]/60">No addresses saved.</p>
                  ) : (
                    inspected.addresses.slice(0, 3).map((a) => (
                      <p key={a.id} className="text-[#F5F5F5]/80">
                        <strong className="text-[#F7F5F0]">{a.label}</strong>
                        {a.isDefault ? ' (Default)' : ''}: {a.line1}, {a.city} {a.postalCode}
                      </p>
                    ))
                  )}
                </div>

                <div className="bg-[#171717] border border-[#D4AF67]/20 p-3.5 space-y-1.5 tabular-nums">
                  <p className="font-semibold text-[#D4AF67]">
                    Activity &amp; Privé Rewards
                  </p>
                  <p>Recent Orders: {inspected.orders.length} ({formatINR(inspected.customer.totalSpent)} spent)</p>
                  <p>Support Cases: {inspected.tickets.length} · Reviews: {inspected.reviews.length}</p>
                  {inspected.rewards && (
                    <p className="text-[#D4AF67]">
                      {inspected.rewards.tier} · {inspected.rewards.pointsBalance} pts available ({inspected.rewards.lifetimeEarned} earned)
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          <div className="bg-white border border-[#090909]/10 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F7F5F0] text-[#66512D] uppercase border-b border-[#090909]/10">
                  <tr>
                    <th className="py-3 px-4 font-semibold">Client</th>
                    <th className="py-3 px-4 font-semibold">Contact &amp; Verification</th>
                    <th className="py-3 px-4 font-semibold text-right">Orders</th>
                    <th className="py-3 px-4 font-semibold text-right">Reviews / Tickets</th>
                    <th className="py-3 px-4 font-semibold text-right">Total Spent</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                    <th className="py-3 px-4 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#090909]/10 tabular-nums">
                  {filteredCustomers.map((c) => (
                    <tr key={c.id} className="hover:bg-[#F7F5F0]/50">
                      <td className="py-3 px-4">
                        <p className="font-bold text-[#090909]">{c.fullName}</p>
                        <p className="font-mono text-[10px] text-[#66512D]">{c.id}</p>
                      </td>
                      <td className="py-3 px-4 text-[#171717]/80">
                        <p>{c.email}</p>
                        <p className="text-[11px] text-[#66512D]">
                          {c.phone || 'No phone'} · {c.emailVerified ? 'Email Verified' : 'Email Unverified'}
                        </p>
                      </td>
                      <td className="py-3 px-4 text-right font-mono">{c.orderCount}</td>
                      <td className="py-3 px-4 text-right font-mono">
                        {c.reviewCount ?? 0} / {c.ticketCount ?? 0}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-semibold">{formatINR(c.totalSpent)}</td>
                      <td className="py-3 px-4">
                        <span
                          className={`font-semibold capitalize ${
                            c.status === 'active' ? 'text-[#090909]' : 'text-red-700'
                          }`}
                        >
                          {c.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                          <button
                            type="button"
                            disabled={loadingDetail}
                            onClick={() => void handleInspect(c.id)}
                            className="px-2.5 py-1.5 border border-[#090909]/20 bg-white hover:border-[#D4AF67] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Eye className="w-3 h-3" />
                            <span>Inspect</span>
                          </button>
                          {!c.emailVerified && (
                            <button
                              type="button"
                              onClick={() => void onUpdateCustomer(c.id, { emailVerified: true })}
                              className="px-2.5 py-1.5 bg-[#F7F5F0] border border-[#090909]/15 hover:border-[#D4AF67] text-xs font-semibold cursor-pointer"
                            >
                              Verify Email
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              void onUpdateCustomer(c.id, {
                                status: c.status === 'active' ? 'suspended' : 'active',
                              })
                            }
                            className={`px-2.5 py-1.5 text-xs font-semibold cursor-pointer ${
                              c.status === 'active'
                                ? 'bg-red-50 hover:bg-red-100 text-red-800'
                                : 'bg-[#090909] text-[#D4AF67]'
                            }`}
                          >
                            {c.status === 'active' ? 'Suspend' : 'Activate'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Review Moderation Section */}
      {section === 'reviews' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {(['all', 'pending', 'approved', 'rejected'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setReviewFilter(status)}
                className={`px-3 py-1.5 text-xs font-semibold capitalize cursor-pointer ${
                  reviewFilter === status ? 'bg-[#090909] text-[#D4AF67]' : 'bg-white border border-[#090909]/15 text-[#090909]'
                }`}
              >
                {status}
              </button>
            ))}
          </div>

          {filteredReviews.length === 0 ? (
            <div className="bg-white border border-[#090909]/10 p-8 text-center text-xs text-[#66512D]">
              No customer reviews match the selected filter.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredReviews.map((rev) => {
                const noteVal = reviewNotes[rev.id] ?? rev.moderationNote ?? '';
                return (
                  <div key={rev.id} className="bg-white border border-[#090909]/10 p-5 space-y-3 text-xs">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono font-bold text-[#090909]">{rev.productTitle || rev.productId}</span>
                          {rev.productSku && (
                            <span className="font-mono text-[10px] text-[#66512D]">{rev.productSku}</span>
                          )}
                          <span className="px-2 py-0.5 text-[10px] font-bold uppercase bg-[#F7F5F0] border border-[#090909]/15 text-[#090909]">
                            {rev.moderationStatus}
                          </span>
                          {rev.verifiedPurchase && (
                            <span className="px-2 py-0.5 text-[10px] font-bold uppercase bg-[#090909] text-[#D4AF67]">
                              Verified Purchase
                            </span>
                          )}
                        </div>
                        <p className="text-[#66512D] mt-1">
                          By <strong className="text-[#090909]">{rev.authorName}</strong> ·{' '}
                          <span className="inline-flex items-center gap-0.5 font-mono font-bold text-[#090909]">
                            <Star className="w-3 h-3 fill-[#D4AF67] text-[#D4AF67]" /> {rev.rating}/5
                          </span>{' '}
                          · {new Date(rev.createdAt).toLocaleString()}
                        </p>
                      </div>
                    </div>

                    <div>
                      <p className="font-semibold text-sm text-[#090909]">{rev.title}</p>
                      <p className="text-[#171717]/80 mt-0.5 leading-relaxed">{rev.comment}</p>
                    </div>

                    <div className="pt-2 border-t border-[#090909]/10 flex flex-col sm:flex-row sm:items-center gap-2">
                      <input
                        type="text"
                        value={noteVal}
                        onChange={(e) => setReviewNotes((prev) => ({ ...prev, [rev.id]: e.target.value }))}
                        placeholder="Optional moderation note visible to author..."
                        className="flex-1 h-9 px-3 bg-[#F7F5F0] border border-[#090909]/15 text-xs"
                      />
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => void onModerateReview(rev.id, 'approved', noteVal)}
                          className="h-9 px-3 bg-[#090909] text-[#D4AF67] font-semibold cursor-pointer"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => void onModerateReview(rev.id, 'rejected', noteVal)}
                          className="h-9 px-3 bg-red-50 hover:bg-red-100 text-red-800 border border-red-200 font-semibold cursor-pointer"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Support Tickets Queue */}
      {section === 'support' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {(['all', 'open', 'in_progress', 'resolved', 'closed'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setTicketFilter(status)}
                className={`px-3 py-1.5 text-xs font-semibold capitalize cursor-pointer ${
                  ticketFilter === status ? 'bg-[#090909] text-[#D4AF67]' : 'bg-white border border-[#090909]/15 text-[#090909]'
                }`}
              >
                {status.replace(/_/g, ' ')}
              </button>
            ))}
          </div>

          {filteredTickets.length === 0 ? (
            <div className="bg-white border border-[#090909]/10 p-8 text-center text-xs text-[#66512D]">
              No support tickets match the selected status.
            </div>
          ) : (
            <div className="space-y-4">
              {filteredTickets.map((ticket) => {
                const draftReply = ticketReplies[ticket.id] || '';
                const draftStatus = ticketStatuses[ticket.id] || ticket.status;
                return (
                  <div key={ticket.id} className="bg-white border border-[#090909]/10 p-5 space-y-4 text-xs">
                    <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#090909]/10 pb-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono font-bold text-[#090909]">{ticket.ticketNumber}</span>
                          <span className="px-2 py-0.5 text-[10px] font-bold uppercase bg-[#090909] text-[#D4AF67]">
                            {ticket.status.replace(/_/g, ' ')}
                          </span>
                          <span className="text-[10px] font-semibold uppercase text-[#66512D]">
                            {ticket.category} · {ticket.priority}
                          </span>
                          {ticket.orderId && (
                            <span className="font-mono text-[10px] text-[#66512D]">Order {ticket.orderId}</span>
                          )}
                        </div>
                        <p className="font-display text-base font-semibold text-[#090909] mt-1">{ticket.subject}</p>
                        <p className="text-[#66512D]">
                          Client: <strong className="text-[#090909]">{ticket.customerName}</strong>{' '}
                          {ticket.customerEmail ? `(${ticket.customerEmail})` : ''}
                        </p>
                      </div>
                      <MessageSquare className="w-4 h-4 text-[#66512D] shrink-0" />
                    </div>

                    <div className="space-y-2 max-h-56 overflow-y-auto">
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
                            <span className="font-bold">{m.senderName} ({m.senderRole.replace('_', ' ')})</span>
                            <span className="font-mono">{new Date(m.createdAt).toLocaleString()}</span>
                          </div>
                          <p className="whitespace-pre-line leading-relaxed">{m.body}</p>
                        </div>
                      ))}
                    </div>

                    <div className="pt-2 border-t border-[#090909]/10 flex flex-col sm:flex-row gap-2">
                      <select
                        aria-label={`Support status for ${ticket.ticketNumber}`}
                        value={draftStatus}
                        onChange={(e) =>
                          setTicketStatuses((prev) => ({
                            ...prev,
                            [ticket.id]: e.target.value as SupportTicketStatus,
                          }))
                        }
                        className="h-9 px-2.5 bg-white border border-[#090909]/15 font-semibold"
                      >
                        <option value="open">Open</option>
                        <option value="in_progress">In Progress</option>
                        <option value="resolved">Resolved</option>
                        <option value="closed">Closed</option>
                      </select>
                      <input
                        type="text"
                        value={draftReply}
                        onChange={(e) =>
                          setTicketReplies((prev) => ({ ...prev, [ticket.id]: e.target.value }))
                        }
                        placeholder="Write concierge reply to customer..."
                        className="flex-1 h-9 px-3 bg-[#F7F5F0] border border-[#090909]/15"
                      />
                      <button
                        type="button"
                        onClick={async () => {
                          await onUpdateSupportTicket(ticket.id, {
                            status: draftStatus,
                            replyMessage: draftReply.trim() || undefined,
                          });
                          setTicketReplies((prev) => ({ ...prev, [ticket.id]: '' }));
                        }}
                        className="h-9 px-4 bg-[#090909] text-[#D4AF67] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>Save &amp; Notify</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function AdminCommissionsTab({
  orders,
  commissions = [],
  payments = [],
  codCollections = [],
  paymentAttempts = [],
  webhookEvents = [],
  stats,
  defaultCommissionRate,
  paymentGatewayConnected,
  readiness,
  onUpdateSubOrder,
  onUpdatePayment,
  onUpdateCodCollection,
  onDirectPaymentRefund,
}: {
  orders: AdminOrderRecord[];
  commissions?: CommissionRecord[];
  payments?: PaymentRecord[];
  codCollections?: CodCollectionRecord[];
  paymentAttempts?: PaymentAttemptRecord[];
  webhookEvents?: WebhookEventRecord[];
  stats: AdminDashboardStats;
  defaultCommissionRate: number;
  paymentGatewayConnected: boolean;
  readiness?: PlatformReadiness;
  onUpdateSubOrder: (
    subOrderId: string,
    patch: { settlementStatus?: PaymentSettlementStatus },
  ) => Promise<void>;
  onUpdatePayment?: (paymentId: string, status: string, providerReference: string) => Promise<void>;
  onUpdateCodCollection?: (
    subOrderId: string,
    patch: {
      collectionStatus: CodCollectionStatus;
      collectionReference?: string;
      collectedBy?: string;
      notes?: string;
    },
  ) => Promise<void>;
  onDirectPaymentRefund?: (paymentId: string, amount?: number, methodNote?: string) => Promise<void>;
}) {
  const allSubOrders = useMemo(() => orders.flatMap((o) => o.subOrders), [orders]);
  const commBySubId = useMemo(
    () => new Map(commissions.map((c) => [c.subOrderId, c])),
    [commissions],
  );
  const [paymentEdits, setPaymentEdits] = useState<Record<string, { status: string; providerReference: string }>>({});
  const [refundingId, setRefundingId] = useState<string | null>(null);
  const [codFilter, setCodFilter] = useState<'all' | CodCollectionStatus>('all');
  const [codEdits, setCodEdits] = useState<
    Record<string, { collectionStatus: CodCollectionStatus; collectionReference: string; notes: string }>
  >({});

  const filteredCod = useMemo(
    () => (codFilter === 'all' ? codCollections : codCollections.filter((c) => c.collectionStatus === codFilter)),
    [codCollections, codFilter],
  );

  const rzpModeLabel =
    readiness?.razorpayMode === 'live'
      ? 'Razorpay Live Active'
      : readiness?.razorpayMode === 'test'
        ? 'Razorpay Test Mode Ready'
        : readiness?.razorpayMode === 'live_locked'
          ? 'Live Keys Safety-Locked (RAZORPAY_LIVE_ENABLED=false)'
          : paymentGatewayConnected
            ? 'Connected'
            : 'Razorpay Keys Pending';

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#090909]/10 p-4">
          <p className="text-xs text-[#66512D]">Default Platform Rate</p>
          <p className="font-mono text-2xl font-bold text-[#090909] mt-1 tabular-nums">
            {Math.round(defaultCommissionRate * 100)}%
          </p>
          <p className="text-[11px] text-[#66512D] mt-1">
            Accrued: <strong className="font-mono">{formatINR(stats.totalPlatformCommission)}</strong>
          </p>
        </div>
        <div className="bg-white border border-[#090909]/10 p-4">
          <p className="text-xs text-[#66512D]">Settled Seller Payouts</p>
          <p className="font-mono text-2xl font-bold text-[#090909] mt-1 tabular-nums">
            {formatINR(stats.settledPayouts)}
          </p>
          <p className="text-[11px] text-[#66512D] mt-1">
            Captured: <strong className="font-mono">{stats.capturedPaymentsCount ?? 0}</strong> · Failed:{' '}
            <strong className="font-mono">{stats.failedPaymentsCount ?? 0}</strong>
          </p>
        </div>
        <div className="bg-white border border-[#090909]/10 p-4">
          <p className="text-xs text-[#66512D]">COD Pipeline (Pending / Collected)</p>
          <p className="font-mono text-xl font-bold text-[#090909] mt-1 tabular-nums">
            {formatINR(stats.pendingCodAmount ?? 0)} / {formatINR(stats.collectedCodAmount ?? 0)}
          </p>
          <p className="text-[11px] text-[#66512D] mt-1">
            {codCollections.length} tracked COD sub-orders
          </p>
        </div>
        <div className="bg-[#090909] text-[#F7F5F0] border border-[#D4AF67]/30 p-4">
          <p className="text-xs text-[#D4AF67]">Razorpay &amp; Webhooks</p>
          <p className="text-sm font-bold text-[#F7F5F0] mt-1.5 flex items-center gap-1.5">
            <Wallet className="w-4 h-4 text-[#D4AF67] shrink-0" />
            <span>{rzpModeLabel}</span>
          </p>
          <p className="text-[11px] text-[#F5F5F5]/75 mt-1">
            Webhook Secret: {readiness?.razorpayWebhookConfigured ? 'Configured' : 'Pending'} ·{' '}
            {stats.webhookEventsCount ?? webhookEvents.length} events
          </p>
        </div>
      </div>

      {/* Sub-order Commission & Settlement Ledger */}
      <div className="bg-white border border-[#090909]/10 overflow-hidden">
        <div className="px-5 py-4 border-b border-[#090909]/10 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-semibold text-[#090909]">
            Sub-Order Commission &amp; Settlement Ledger ({allSubOrders.length})
          </h2>
          <span className="font-mono text-[11px] text-[#66512D]">
            Synced with SQLite commission_records ({commissions.length})
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F7F5F0] text-[#66512D] uppercase border-b border-[#090909]/10">
              <tr>
                <th className="py-3 px-4 font-semibold">Sub-Order</th>
                <th className="py-3 px-4 font-semibold">Seller</th>
                <th className="py-3 px-4 font-semibold text-right">Gross</th>
                <th className="py-3 px-4 font-semibold text-right">Rate</th>
                <th className="py-3 px-4 font-semibold text-right">ZA-SA Fee</th>
                <th className="py-3 px-4 font-semibold text-right">Seller Net</th>
                <th className="py-3 px-4 font-semibold">Settlement</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#090909]/10 tabular-nums">
              {allSubOrders.map((sub) => {
                const commRecord = commBySubId.get(sub.subOrderId);
                return (
                  <tr key={sub.subOrderId} className="hover:bg-[#F7F5F0]/50">
                    <td className="py-3 px-4 font-mono font-bold text-[#090909]">
                      <p>{sub.subOrderId}</p>
                      {commRecord && (
                        <p className="text-[10px] font-normal text-[#66512D]">{commRecord.id}</p>
                      )}
                    </td>
                    <td className="py-3 px-4 text-[#171717]">{sub.sellerName}</td>
                    <td className="py-3 px-4 text-right font-mono">{formatINR(sub.grossSubtotal)}</td>
                    <td className="py-3 px-4 text-right font-mono">{Math.round(sub.commissionRate * 100)}%</td>
                    <td className="py-3 px-4 text-right font-mono font-semibold text-[#66512D]">
                      {formatINR(sub.platformCommission)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold text-[#090909]">
                      {formatINR(sub.netSellerPayout)}
                    </td>
                    <td className="py-3 px-4">
                      <select
                        aria-label={`Settlement status for ${sub.subOrderId}`}
                        value={sub.settlementStatus}
                        disabled={sub.settlementStatus === 'refunded' || sub.settlementStatus === 'voided'}
                        onChange={(e) =>
                          onUpdateSubOrder(sub.subOrderId, {
                            settlementStatus: e.target.value as PaymentSettlementStatus,
                          })
                        }
                        className="h-8 px-2 border border-[#090909]/15 bg-white text-xs font-medium disabled:opacity-70"
                      >
                        <option value="pending_gateway">Pending Gateway</option>
                        <option value="captured">Captured (Razorpay)</option>
                        <option value="failed">Failed</option>
                        <option value="cod_scheduled">COD Scheduled</option>
                        <option value="cod_collected">COD Collected</option>
                        <option value="settled_to_seller">Settled to Seller</option>
                        <option value="held_for_review">Held for Review</option>
                        <option value="refund_pending">Refund Pending</option>
                        <option value="refunded" disabled>Refunded</option>
                        <option value="voided" disabled>Voided</option>
                      </select>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Payments Reconciliation & Refund Ledger */}
      <div className="bg-white border border-[#090909]/10 overflow-hidden">
        <div className="px-5 py-4 border-b border-[#090909]/10 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#090909]">
              Payments, Razorpay Verification &amp; Refund Console ({payments.length})
            </h2>
            <p className="text-xs text-[#66512D]">
              View Razorpay order/payment IDs, HMAC verification flags, COD status, or execute direct Razorpay/manual refunds with 10% commission reversal.
            </p>
          </div>
        </div>
        {payments.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#66512D]">
            No payment ledger entries recorded yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F7F5F0] text-[#66512D] uppercase border-b border-[#090909]/10">
                <tr>
                  <th className="py-3 px-4 font-semibold">Payment &amp; Order</th>
                  <th className="py-3 px-4 font-semibold">Customer</th>
                  <th className="py-3 px-4 font-semibold">Gateway References</th>
                  <th className="py-3 px-4 font-semibold text-right">Amount</th>
                  <th className="py-3 px-4 font-semibold">Reconciliation &amp; Refund</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#090909]/10 tabular-nums">
                {payments.map((pay) => {
                  const edit = paymentEdits[pay.id] ?? {
                    status: pay.status,
                    providerReference: pay.providerReference || '',
                  };
                  const canDirectRefund =
                    ['captured', 'settled_to_seller', 'cod_collected', 'refund_pending'].includes(pay.status) &&
                    Boolean(onDirectPaymentRefund);

                  return (
                    <tr key={pay.id} className="hover:bg-[#F7F5F0]/50">
                      <td className="py-3 px-4 font-mono">
                        <p className="font-bold text-[#090909]">{pay.id}</p>
                        <p className="text-[11px] text-[#66512D]">{pay.orderId}</p>
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-semibold text-[#090909]">{pay.customerName || 'Client'}</p>
                        <p className="text-[11px] text-[#66512D]">{pay.customerEmail || '—'}</p>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-semibold text-[#090909] uppercase text-[11px]">
                            {pay.paymentProvider}
                          </span>
                          {pay.razorpaySignatureVerified && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-bold bg-[#090909] text-[#D4AF67]">
                              <ShieldCheck className="w-3 h-3" />
                              HMAC
                            </span>
                          )}
                        </div>
                        {pay.razorpayOrderId && (
                          <p className="font-mono text-[10px] text-[#66512D] mt-0.5">
                            Order: {pay.razorpayOrderId}
                          </p>
                        )}
                        {pay.razorpayPaymentId && (
                          <p className="font-mono text-[10px] text-[#090909]">
                            Pay: {pay.razorpayPaymentId}
                          </p>
                        )}
                        {pay.failureReason && (
                          <p className="text-[11px] text-red-700 mt-0.5 flex items-center gap-1">
                            <AlertTriangle className="w-3 h-3 shrink-0" />
                            <span>{pay.failureReason}</span>
                          </p>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-[#090909]">
                        {formatINR(pay.amount)}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <select
                            aria-label={`Payment status for ${pay.id}`}
                            value={edit.status}
                            onChange={(e) =>
                              setPaymentEdits((prev) => ({
                                ...prev,
                                [pay.id]: { ...edit, status: e.target.value },
                              }))
                            }
                            className="h-8 px-2 border border-[#090909]/15 bg-white text-xs font-semibold"
                          >
                            <option value="pending_gateway">Pending Gateway</option>
                            <option value="captured">Captured</option>
                            <option value="failed">Failed</option>
                            <option value="cod_scheduled">COD Scheduled</option>
                            <option value="cod_collected">COD Collected</option>
                            <option value="settled_to_seller">Settled</option>
                            <option value="held_for_review">Held for Review</option>
                            <option value="refund_pending">Refund Pending</option>
                            <option value="refunded">Refunded</option>
                            <option value="voided">Voided</option>
                          </select>
                          <input
                            type="text"
                            value={edit.providerReference}
                            onChange={(e) =>
                              setPaymentEdits((prev) => ({
                                ...prev,
                                [pay.id]: { ...edit, providerReference: e.target.value },
                              }))
                            }
                            placeholder="Bank / COD / RZP ref"
                            className="w-32 h-8 px-2 border border-[#090909]/15 font-mono text-xs"
                          />
                          {onUpdatePayment && (
                            <button
                              type="button"
                              onClick={() => onUpdatePayment(pay.id, edit.status, edit.providerReference)}
                              className="px-2.5 h-8 bg-[#090909] text-[#D4AF67] font-semibold cursor-pointer"
                            >
                              Save
                            </button>
                          )}
                          {canDirectRefund && onDirectPaymentRefund && (
                            <button
                              type="button"
                              disabled={refundingId === pay.id}
                              onClick={async () => {
                                setRefundingId(pay.id);
                                try {
                                  await onDirectPaymentRefund(
                                    pay.id,
                                    pay.amount,
                                    edit.providerReference || 'Full refund processed via Admin Console',
                                  );
                                } finally {
                                  setRefundingId(null);
                                }
                              }}
                              className="px-2.5 h-8 bg-red-50 hover:bg-red-100 text-red-800 border border-red-200 font-semibold disabled:opacity-50 cursor-pointer"
                            >
                              {refundingId === pay.id ? 'Refunding...' : 'Issue Refund'}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* COD Collections Management */}
      <div className="bg-white border border-[#090909]/10 overflow-hidden">
        <div className="px-5 py-4 border-b border-[#090909]/10 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#090909]">
              COD Cash Collection &amp; Remittance Tracking ({codCollections.length})
            </h2>
            <p className="text-xs text-[#66512D]">
              Track cash collection across ZA-SA Managed and Seller Managed COD shipments and mark remittance to seller accounts.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {(['all', 'pending_collection', 'collected', 'remitted_to_seller', 'failed_delivery'] as const).map(
              (f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setCodFilter(f)}
                  className={`px-2.5 py-1 text-xs font-semibold capitalize cursor-pointer ${
                    codFilter === f ? 'bg-[#090909] text-[#D4AF67]' : 'bg-[#F7F5F0] text-[#090909]'
                  }`}
                >
                  {f.replace(/_/g, ' ')}
                </button>
              ),
            )}
          </div>
        </div>

        {filteredCod.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#66512D]">
            No COD collections match the selected filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F7F5F0] text-[#66512D] uppercase border-b border-[#090909]/10">
                <tr>
                  <th className="py-3 px-4 font-semibold">Sub-Order &amp; Order</th>
                  <th className="py-3 px-4 font-semibold">Seller &amp; Client</th>
                  <th className="py-3 px-4 font-semibold">Delivery Mode</th>
                  <th className="py-3 px-4 font-semibold text-right">COD Amount</th>
                  <th className="py-3 px-4 font-semibold">Update Collection</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#090909]/10 tabular-nums">
                {filteredCod.map((cod) => {
                  const edit = codEdits[cod.subOrderId] ?? {
                    collectionStatus: cod.collectionStatus,
                    collectionReference: cod.collectionReference || '',
                    notes: cod.notes || '',
                  };
                  return (
                    <tr key={cod.id} className="hover:bg-[#F7F5F0]/50">
                      <td className="py-3 px-4 font-mono">
                        <p className="font-bold text-[#090909]">{cod.subOrderId}</p>
                        <p className="text-[11px] text-[#66512D]">{cod.orderId}</p>
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-semibold text-[#090909]">{cod.sellerName}</p>
                        <p className="text-[11px] text-[#66512D]">
                          {cod.customerName} ({cod.shippingCity})
                        </p>
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 text-[10px] font-semibold bg-[#F7F5F0] border border-[#090909]/15">
                          {cod.fulfillmentMode === 'zasa_managed' ? 'ZA-SA Managed' : 'Seller Managed'}
                        </span>
                        <p className="text-[10px] text-[#66512D] mt-0.5 capitalize">
                          Delivery: {cod.deliveryStatus.replace(/_/g, ' ')}
                        </p>
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-[#090909]">
                        {formatINR(cod.expectedAmount)}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <select
                            aria-label={`COD status for ${cod.subOrderId}`}
                            value={edit.collectionStatus}
                            disabled={cod.collectionStatus === 'cancelled'}
                            onChange={(e) =>
                              setCodEdits((prev) => ({
                                ...prev,
                                [cod.subOrderId]: {
                                  ...edit,
                                  collectionStatus: e.target.value as CodCollectionStatus,
                                },
                              }))
                            }
                            className="h-8 px-2 border border-[#090909]/15 bg-white text-xs font-semibold"
                          >
                            <option value="pending_collection">Pending Collection</option>
                            <option value="collected">Cash Collected</option>
                            <option value="remitted_to_seller">Remitted to Seller</option>
                            <option value="failed_delivery">Failed Delivery</option>
                            <option value="cancelled" disabled>Cancelled</option>
                          </select>
                          <input
                            type="text"
                            value={edit.collectionReference}
                            onChange={(e) =>
                              setCodEdits((prev) => ({
                                ...prev,
                                [cod.subOrderId]: { ...edit, collectionReference: e.target.value },
                              }))
                            }
                            placeholder="Cash receipt / UTR"
                            className="w-32 h-8 px-2 border border-[#090909]/15 font-mono text-xs"
                          />
                          {onUpdateCodCollection && cod.collectionStatus !== 'cancelled' && (
                            <button
                              type="button"
                              onClick={() =>
                                void onUpdateCodCollection(cod.subOrderId, {
                                  collectionStatus: edit.collectionStatus,
                                  collectionReference: edit.collectionReference,
                                  notes: edit.notes,
                                })
                              }
                              className="px-2.5 h-8 bg-[#090909] text-[#D4AF67] font-semibold cursor-pointer"
                            >
                              Save COD
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Payment Attempts & Razorpay Webhooks Audit */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#090909]/10 overflow-hidden">
          <div className="px-5 py-4 border-b border-[#090909]/10">
            <h2 className="font-display text-base font-semibold text-[#090909]">
              Payment Attempts Audit ({paymentAttempts.length})
            </h2>
            <p className="text-xs text-[#66512D]">
              Checkout opens, captures, failed payments, and user-cancelled attempts.
            </p>
          </div>
          {paymentAttempts.length === 0 ? (
            <div className="p-6 text-center text-xs text-[#66512D]">No Razorpay checkout attempts recorded yet.</div>
          ) : (
            <div className="max-h-80 overflow-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F7F5F0] text-[#66512D] uppercase border-b border-[#090909]/10">
                  <tr>
                    <th className="py-2.5 px-3 font-semibold">Order</th>
                    <th className="py-2.5 px-3 font-semibold">Status</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Amount</th>
                    <th className="py-2.5 px-3 font-semibold">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#090909]/10 tabular-nums">
                  {paymentAttempts.map((att) => (
                    <tr key={att.id}>
                      <td className="py-2.5 px-3 font-mono">
                        <p className="font-bold text-[#090909]">{att.orderId}</p>
                        <p className="text-[10px] text-[#66512D]">{att.razorpayOrderId || att.id}</p>
                      </td>
                      <td className="py-2.5 px-3">
                        <span
                          className={`px-2 py-0.5 text-[10px] font-bold uppercase ${
                            att.status === 'captured'
                              ? 'bg-[#090909] text-[#D4AF67]'
                              : att.status === 'failed'
                                ? 'bg-red-50 text-red-800'
                                : 'bg-[#F7F5F0] text-[#66512D]'
                          }`}
                        >
                          {att.status}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-semibold">
                        {formatINR(Math.round(att.amountPaise / 100))}
                      </td>
                      <td className="py-2.5 px-3 text-[11px] text-[#171717]/80">
                        <span className="font-mono text-[10px] text-[#66512D]">{att.source}</span>
                        {att.failureDescription ? ` · ${att.failureDescription}` : ''}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="bg-white border border-[#090909]/10 overflow-hidden">
          <div className="px-5 py-4 border-b border-[#090909]/10">
            <h2 className="font-display text-base font-semibold text-[#090909]">
              Idempotent Webhook Events ({webhookEvents.length})
            </h2>
            <p className="text-xs text-[#66512D]">
              Verified <span className="font-mono">POST /api/webhooks/razorpay</span> deliveries &amp; replay deduplication.
            </p>
          </div>
          {webhookEvents.length === 0 ? (
            <div className="p-6 text-center text-xs text-[#66512D]">No webhook deliveries logged yet.</div>
          ) : (
            <div className="max-h-80 overflow-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F7F5F0] text-[#66512D] uppercase border-b border-[#090909]/10">
                  <tr>
                    <th className="py-2.5 px-3 font-semibold">Event &amp; Type</th>
                    <th className="py-2.5 px-3 font-semibold">Order</th>
                    <th className="py-2.5 px-3 font-semibold">Status</th>
                    <th className="py-2.5 px-3 font-semibold">Note</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#090909]/10">
                  {webhookEvents.map((ev) => (
                    <tr key={ev.id}>
                      <td className="py-2.5 px-3 font-mono">
                        <p className="font-bold text-[#090909]">{ev.eventType}</p>
                        <p className="text-[10px] text-[#66512D]">{ev.eventId}</p>
                      </td>
                      <td className="py-2.5 px-3 font-mono text-[11px]">{ev.orderId || ev.razorpayOrderId || '—'}</td>
                      <td className="py-2.5 px-3">
                        <span className="px-2 py-0.5 text-[10px] font-bold uppercase bg-[#090909] text-[#D4AF67]">
                          {ev.processingStatus.replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-[11px] text-[#66512D]">{ev.processingNote}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function AdminDeliveryTab({
  orders,
  onUpdateSubOrder,
}: {
  orders: AdminOrderRecord[];
  onUpdateSubOrder: (
    subOrderId: string,
    patch: {
      deliveryStatus?: DeliveryStatus;
      trackingCode?: string;
      courierPartner?: string;
      fulfillmentMode?: FulfillmentMode;
    },
  ) => Promise<void>;
}) {
  const [modeFilter, setModeFilter] = useState<'all' | FulfillmentMode>('all');
  const [trackingEdits, setTrackingEdits] = useState<Record<string, { courier: string; tracking: string }>>({});

  const subOrders = useMemo(() => {
    const flat = orders.flatMap((o) =>
      o.subOrders.map((s) => ({ ...s, shippingCity: o.shippingCity, customerName: o.customerName })),
    );
    return modeFilter === 'all' ? flat : flat.filter((s) => s.fulfillmentMode === modeFilter);
  }, [orders, modeFilter]);

  return (
    <div className="space-y-4">
      <div className="bg-white border border-[#090909]/10 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Truck className="w-4 h-4 text-[#66512D]" />
          <h2 className="font-display text-base font-semibold text-[#090909]">
            ZA-SA Managed &amp; Seller Managed Delivery Queue
          </h2>
        </div>

        <div className="flex items-center gap-1.5">
          {[
            { id: 'all', label: 'All Shipments' },
            { id: 'zasa_managed', label: 'ZA-SA Managed' },
            { id: 'seller_managed', label: 'Seller Managed' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setModeFilter(tab.id as typeof modeFilter)}
              className={`px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                modeFilter === tab.id ? 'bg-[#090909] text-[#D4AF67]' : 'bg-[#F7F5F0] text-[#090909]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white border border-[#090909]/10 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F7F5F0] text-[#66512D] uppercase border-b border-[#090909]/10">
              <tr>
                <th className="py-3 px-4 font-semibold">Sub-Order &amp; Destination</th>
                <th className="py-3 px-4 font-semibold">Fulfillment Mode</th>
                <th className="py-3 px-4 font-semibold">Courier &amp; Tracking</th>
                <th className="py-3 px-4 font-semibold">Delivery Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#090909]/10">
              {subOrders.map((sub) => {
                const edit = trackingEdits[sub.subOrderId] ?? {
                  courier: sub.courierPartner,
                  tracking: sub.trackingCode,
                };
                return (
                  <tr key={sub.subOrderId} className="hover:bg-[#F7F5F0]/50">
                    <td className="py-3 px-4">
                      <p className="font-mono font-bold text-[#090909]">
                        {sub.subOrderId} · {sub.sellerName}
                      </p>
                      <p className="text-[#66512D] mt-0.5">
                        To: {sub.customerName} ({sub.shippingCity})
                      </p>
                    </td>
                    <td className="py-3 px-4">
                      <select
                        aria-label={`Fulfillment mode for ${sub.subOrderId}`}
                        value={sub.fulfillmentMode}
                        onChange={(e) =>
                          onUpdateSubOrder(sub.subOrderId, {
                            fulfillmentMode: e.target.value as FulfillmentMode,
                          })
                        }
                        className="h-8 px-2 border border-[#090909]/15 bg-white text-xs font-medium"
                      >
                        <option value="zasa_managed">ZA-SA Managed</option>
                        <option value="seller_managed">Seller Managed</option>
                      </select>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <input
                          type="text"
                          value={edit.courier}
                          onChange={(e) =>
                            setTrackingEdits((prev) => ({
                              ...prev,
                              [sub.subOrderId]: { ...edit, courier: e.target.value },
                            }))
                          }
                          placeholder="Courier"
                          className="w-32 h-8 px-2 border border-[#090909]/15 text-xs"
                        />
                        <input
                          type="text"
                          value={edit.tracking}
                          onChange={(e) =>
                            setTrackingEdits((prev) => ({
                              ...prev,
                              [sub.subOrderId]: { ...edit, tracking: e.target.value },
                            }))
                          }
                          placeholder="Tracking ID"
                          className="w-32 h-8 px-2 border border-[#090909]/15 font-mono text-xs"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateSubOrder(sub.subOrderId, {
                              courierPartner: edit.courier,
                              trackingCode: edit.tracking,
                            })
                          }
                          className="px-2.5 h-8 bg-[#090909] text-[#D4AF67] font-semibold cursor-pointer"
                        >
                          Save
                        </button>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <select
                        aria-label={`Delivery status for ${sub.subOrderId}`}
                        value={sub.deliveryStatus}
                        onChange={(e) =>
                          onUpdateSubOrder(sub.subOrderId, {
                            deliveryStatus: e.target.value as DeliveryStatus,
                          })
                        }
                        className="h-8 px-2 border border-[#090909]/15 bg-white text-xs font-semibold"
                      >
                        <option value="awaiting_dispatch">Awaiting Dispatch</option>
                        <option value="picked_up">Picked Up</option>
                        <option value="in_transit">In Transit</option>
                        <option value="out_for_delivery">Out for Delivery</option>
                        <option value="delivered">Delivered</option>
                        <option value="exception">Exception</option>
                      </select>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function AdminReturnsTab({
  returns,
  refunds,
  onReturnAction,
  onUpdateRefundStatus,
}: {
  returns: ReturnRequestRecord[];
  refunds: RefundRecord[];
  onReturnAction: (
    returnId: string,
    action: 'approve' | 'reject' | 'mark_received' | 'issue_refund',
    resolutionNote: string,
    restock: boolean,
  ) => Promise<void>;
  onUpdateRefundStatus: (refundId: string, status: RefundStatus, methodNote: string) => Promise<void>;
}) {
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [restockFlags, setRestockFlags] = useState<Record<string, boolean>>({});
  const [refundEdits, setRefundEdits] = useState<Record<string, { status: RefundStatus; methodNote: string }>>({});

  const filteredReturns = useMemo(
    () => (statusFilter === 'all' ? returns : returns.filter((r) => r.status === statusFilter)),
    [returns, statusFilter],
  );

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#090909]/10 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <RotateCcw className="w-4 h-4 text-[#66512D]" />
          <h2 className="font-display text-base font-semibold text-[#090909]">
            Return Moderation &amp; Refund Settlement ({returns.length})
          </h2>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {['all', 'requested', 'approved', 'received', 'refunded', 'rejected'].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatusFilter(s)}
              className={`px-3 py-1.5 text-xs font-semibold capitalize whitespace-nowrap cursor-pointer ${
                statusFilter === s ? 'bg-[#090909] text-[#D4AF67]' : 'bg-[#F7F5F0] text-[#090909]'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* Returns Queue */}
      <div className="space-y-3">
        {filteredReturns.length === 0 ? (
          <div className="bg-white border border-[#090909]/10 p-10 text-center text-sm text-[#66512D]">
            No return requests match the selected filter.
          </div>
        ) : (
          filteredReturns.map((ret) => {
            const note = notes[ret.id] ?? ret.resolutionNote ?? '';
            const restock = restockFlags[ret.id] ?? true;
            return (
              <div key={ret.id} className="bg-white border border-[#090909]/10 p-5 space-y-3 text-xs">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-mono font-bold text-[#090909]">
                      {ret.id} · Order {ret.orderId} ({ret.subOrderId})
                    </p>
                    <p className="text-sm font-semibold text-[#090909] mt-1">
                      {ret.quantity}× {ret.productTitle}
                    </p>
                    <p className="text-[#66512D] mt-0.5">
                      Customer: {ret.customerName || ret.customerId} ({ret.customerEmail || '—'}) · Seller: {ret.sellerName || ret.sellerId}
                    </p>
                    <p className="text-[#171717]/80 mt-1">
                      Reason: <span className="font-semibold">{ret.reason}</span>
                      {ret.details ? ` — ${ret.details}` : ''}
                    </p>
                  </div>

                  <div className="text-right font-mono tabular-nums">
                    <p className="text-sm font-bold text-[#090909]">{formatINR(ret.refundAmount)}</p>
                    <span className="inline-block mt-1 px-2 py-0.5 bg-[#F7F5F0] border border-[#090909]/15 uppercase font-semibold text-[10px]">
                      {ret.status}
                    </span>
                  </div>
                </div>

                {ret.status !== 'refunded' && ret.status !== 'rejected' ? (
                  <div className="pt-3 border-t border-[#090909]/10 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                    <div className="flex-1 flex flex-wrap items-center gap-3">
                      <input
                        type="text"
                        value={note}
                        onChange={(e) => setNotes((prev) => ({ ...prev, [ret.id]: e.target.value }))}
                        placeholder="Resolution note for customer & seller ledger..."
                        className="flex-1 min-w-[220px] h-9 px-3 bg-[#F7F5F0] border border-[#090909]/15 text-xs"
                      />
                      <label className="inline-flex items-center gap-1.5 cursor-pointer text-[#171717]">
                        <input
                          type="checkbox"
                          checked={restock}
                          onChange={(e) =>
                            setRestockFlags((prev) => ({ ...prev, [ret.id]: e.target.checked }))
                          }
                          className="accent-[#090909]"
                        />
                        <span>Restock SKU on refund</span>
                      </label>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {ret.status === 'requested' && (
                        <button
                          type="button"
                          onClick={() => onReturnAction(ret.id, 'approve', note, restock)}
                          className="px-3 py-1.5 bg-[#F7F5F0] hover:bg-[#090909] hover:text-[#D4AF67] border border-[#090909]/20 font-semibold cursor-pointer"
                        >
                          Approve Return
                        </button>
                      )}
                      {ret.status === 'approved' && (
                        <button
                          type="button"
                          onClick={() => onReturnAction(ret.id, 'mark_received', note, restock)}
                          className="px-3 py-1.5 bg-[#F7F5F0] hover:bg-[#090909] hover:text-[#D4AF67] border border-[#090909]/20 font-semibold cursor-pointer"
                        >
                          Mark Goods Received
                        </button>
                      )}
                      {(ret.status === 'approved' || ret.status === 'received') && (
                        <button
                          type="button"
                          onClick={() => onReturnAction(ret.id, 'issue_refund', note, restock)}
                          className="px-3 py-1.5 bg-[#090909] text-[#D4AF67] font-semibold cursor-pointer"
                        >
                          Issue Refund &amp; Reverse Commission
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onReturnAction(ret.id, 'reject', note, false)}
                        className="px-3 py-1.5 bg-red-50 hover:bg-red-100 text-red-800 font-semibold cursor-pointer"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ) : (
                  ret.resolutionNote && (
                    <p className="pt-2 border-t border-[#090909]/10 text-[#66512D]">
                      Resolution Note: {ret.resolutionNote}
                    </p>
                  )
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Refunds & Commission Reversal Ledger */}
      <div className="bg-white border border-[#090909]/10 overflow-hidden">
        <div className="px-5 py-4 border-b border-[#090909]/10">
          <h2 className="font-display text-lg font-semibold text-[#090909]">
            Refund &amp; Commission Reversal Ledger ({refunds.length})
          </h2>
          <p className="text-xs text-[#66512D]">
            Proportional 10% platform commission reversal and net seller deduction are calculated atomically in SQLite.
          </p>
        </div>

        {refunds.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#66512D]">
            No refund records generated yet. Approve or settle a return request to record a refund.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F7F5F0] text-[#66512D] uppercase border-b border-[#090909]/10">
                <tr>
                  <th className="py-3 px-4 font-semibold">Refund &amp; Order</th>
                  <th className="py-3 px-4 font-semibold">Seller</th>
                  <th className="py-3 px-4 font-semibold text-right">Gross Refund</th>
                  <th className="py-3 px-4 font-semibold text-right">Commission Reversed</th>
                  <th className="py-3 px-4 font-semibold text-right">Net Seller Deduction</th>
                  <th className="py-3 px-4 font-semibold">Settlement Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#090909]/10 tabular-nums">
                {refunds.map((ref) => {
                  const edit = refundEdits[ref.id] ?? {
                    status: ref.status,
                    methodNote: ref.methodNote || '',
                  };
                  return (
                    <tr key={ref.id} className="hover:bg-[#F7F5F0]/50">
                      <td className="py-3 px-4 font-mono">
                        <p className="font-bold text-[#090909]">{ref.id}</p>
                        <p className="text-[11px] text-[#66512D]">
                          {ref.orderId} · {ref.returnId || ref.subOrderId}
                        </p>
                        {ref.razorpayRefundId && (
                          <p className="text-[10px] text-[#090909] font-semibold mt-0.5">
                            RZP: {ref.razorpayRefundId}
                          </p>
                        )}
                        {ref.gatewayStatus && ref.gatewayStatus !== 'not_applicable' && (
                          <span className="inline-block mt-0.5 px-1.5 py-0.5 text-[9px] font-bold uppercase bg-[#090909] text-[#D4AF67]">
                            {ref.gatewayStatus.replace(/_/g, ' ')}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-[#171717]">{ref.sellerName || ref.sellerId}</td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-[#090909]">
                        {formatINR(ref.amount)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-[#66512D]">
                        {formatINR(ref.commissionReversed)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-semibold text-[#090909]">
                        {formatINR(ref.netSellerDeduction)}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <select
                            aria-label={`Refund status for ${ref.id}`}
                            value={edit.status}
                            onChange={(e) =>
                              setRefundEdits((prev) => ({
                                ...prev,
                                [ref.id]: { ...edit, status: e.target.value as RefundStatus },
                              }))
                            }
                            className="h-8 px-2 border border-[#090909]/15 bg-white text-xs font-semibold"
                          >
                            <option value="pending">Pending</option>
                            <option value="approved">Approved</option>
                            <option value="processed_manual">Processed Manual</option>
                            <option value="failed">Failed</option>
                          </select>
                          <input
                            type="text"
                            value={edit.methodNote}
                            onChange={(e) =>
                              setRefundEdits((prev) => ({
                                ...prev,
                                [ref.id]: { ...edit, methodNote: e.target.value },
                              }))
                            }
                            placeholder="Settlement note"
                            className="w-36 h-8 px-2 border border-[#090909]/15 text-xs"
                          />
                          <button
                            type="button"
                            onClick={() => onUpdateRefundStatus(ref.id, edit.status, edit.methodNote)}
                            className="px-2.5 h-8 bg-[#090909] text-[#D4AF67] font-semibold cursor-pointer"
                          >
                            Save
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export function AdminReportsTab({
  analytics,
  inquiries,
  onToggleInquiry,
}: {
  analytics: {
    byCategory: Array<{
      category: string;
      skuCount: number;
      demoCount?: number;
      verifiedCount?: number;
      totalStock: number;
      avgPrice: number;
    }>;
    bySeller: Array<{
      sellerId: string;
      sellerName: string;
      subOrderCount: number;
      grossSales: number;
      commissionEarned: number;
      netPayout: number;
    }>;
    byDeliveryMode: Array<{ mode: FulfillmentMode; count: number; gmv: number }>;
    orderStatusBreakdown?: Array<{ status: OrderStatus; count: number; gmv: number }>;
    returnsSummary?: Array<{ status: ReturnStatus; count: number; amount: number }>;
    auditLogs: AdminAuditLog[];
    newsletterSubscribers?: NewsletterSubscriber[];
  };
  inquiries: Array<{
    id: string;
    name: string;
    email: string;
    topic: string;
    message: string;
    status: string;
    submittedAt: string;
  }>;
  onToggleInquiry: (id: string, nextStatus: 'open' | 'resolved') => Promise<void>;
}) {
  const subscribers = analytics.newsletterSubscribers ?? [];
  const orderBreakdown = analytics.orderStatusBreakdown ?? [];
  const returnsBreakdown = analytics.returnsSummary ?? [];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#090909]/10 overflow-hidden">
          <div className="px-5 py-4 border-b border-[#090909]/10">
            <h2 className="font-display text-lg font-semibold text-[#090909]">
              Catalog Inventory by Department (Live SQLite)
            </h2>
          </div>
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F7F5F0] text-[#66512D] uppercase border-b border-[#090909]/10">
              <tr>
                <th className="py-2.5 px-4 font-semibold">Category</th>
                <th className="py-2.5 px-4 font-semibold text-right">Demo / Verified</th>
                <th className="py-2.5 px-4 font-semibold text-right">Total SKUs</th>
                <th className="py-2.5 px-4 font-semibold text-right">Avg Price</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#090909]/10 tabular-nums">
              {analytics.byCategory.map((c) => (
                <tr key={c.category}>
                  <td className="py-2.5 px-4 font-semibold capitalize text-[#090909]">{c.category}</td>
                  <td className="py-2.5 px-4 text-right font-mono text-[#66512D]">
                    {c.demoCount ?? c.skuCount} / {c.verifiedCount ?? 0}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono font-bold">{c.skuCount}</td>
                  <td className="py-2.5 px-4 text-right font-mono">{formatINR(c.avgPrice)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="bg-white border border-[#090909]/10 overflow-hidden">
          <div className="px-5 py-4 border-b border-[#090909]/10">
            <h2 className="font-display text-lg font-semibold text-[#090909]">
              Sales &amp; Commission by Seller
            </h2>
          </div>
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F7F5F0] text-[#66512D] uppercase border-b border-[#090909]/10">
              <tr>
                <th className="py-2.5 px-4 font-semibold">Seller</th>
                <th className="py-2.5 px-4 font-semibold text-right">Sub-Orders</th>
                <th className="py-2.5 px-4 font-semibold text-right">Gross Sales</th>
                <th className="py-2.5 px-4 font-semibold text-right">Commission</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#090909]/10 tabular-nums">
              {analytics.bySeller.map((s) => (
                <tr key={s.sellerId}>
                  <td className="py-2.5 px-4 font-semibold text-[#090909]">{s.sellerName}</td>
                  <td className="py-2.5 px-4 text-right font-mono">{s.subOrderCount}</td>
                  <td className="py-2.5 px-4 text-right font-mono">{formatINR(s.grossSales)}</td>
                  <td className="py-2.5 px-4 text-right font-mono font-semibold text-[#66512D]">
                    {formatINR(s.commissionEarned)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Phase 4 Order Lifecycle & Returns Analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#090909]/10 overflow-hidden">
          <div className="px-5 py-4 border-b border-[#090909]/10">
            <h2 className="font-display text-lg font-semibold text-[#090909]">
              Order Lifecycle &amp; Delivery Split
            </h2>
          </div>
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F7F5F0] text-[#66512D] uppercase border-b border-[#090909]/10">
              <tr>
                <th className="py-2.5 px-4 font-semibold">Status</th>
                <th className="py-2.5 px-4 font-semibold text-right">Orders</th>
                <th className="py-2.5 px-4 font-semibold text-right">GMV</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#090909]/10 tabular-nums">
              {orderBreakdown.length === 0 ? (
                <tr>
                  <td colSpan={3} className="py-4 px-4 text-center text-[#66512D]">
                    No order breakdown records available.
                  </td>
                </tr>
              ) : (
                orderBreakdown.map((row) => (
                  <tr key={row.status}>
                    <td className="py-2.5 px-4 font-semibold capitalize text-[#090909]">{row.status}</td>
                    <td className="py-2.5 px-4 text-right font-mono">{row.count}</td>
                    <td className="py-2.5 px-4 text-right font-mono font-semibold">{formatINR(row.gmv)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="bg-white border border-[#090909]/10 overflow-hidden">
          <div className="px-5 py-4 border-b border-[#090909]/10">
            <h2 className="font-display text-lg font-semibold text-[#090909]">
              Returns &amp; Refund Summary
            </h2>
          </div>
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F7F5F0] text-[#66512D] uppercase border-b border-[#090909]/10">
              <tr>
                <th className="py-2.5 px-4 font-semibold">Return Status</th>
                <th className="py-2.5 px-4 font-semibold text-right">Requests</th>
                <th className="py-2.5 px-4 font-semibold text-right">Claimed Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#090909]/10 tabular-nums">
              {returnsBreakdown.length === 0 ? (
                <tr>
                  <td colSpan={3} className="py-4 px-4 text-center text-[#66512D]">
                    No customer return requests recorded yet.
                  </td>
                </tr>
              ) : (
                returnsBreakdown.map((row) => (
                  <tr key={row.status}>
                    <td className="py-2.5 px-4 font-semibold capitalize text-[#090909]">{row.status}</td>
                    <td className="py-2.5 px-4 text-right font-mono">{row.count}</td>
                    <td className="py-2.5 px-4 text-right font-mono font-semibold">{formatINR(row.amount)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Newsletter Subscribers Registry */}
      <div className="bg-white border border-[#090909]/10 overflow-hidden">
        <div className="px-5 py-4 border-b border-[#090909]/10 flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-[#090909] inline-flex items-center gap-2">
            <Mail className="w-4 h-4 text-[#66512D]" />
            <span>Private Client Newsletter Subscribers ({subscribers.length})</span>
          </h2>
        </div>
        {subscribers.length === 0 ? (
          <div className="p-6 text-center text-xs text-[#66512D]">No newsletter subscriptions recorded yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F7F5F0] text-[#66512D] uppercase border-b border-[#090909]/10">
                <tr>
                  <th className="py-2.5 px-4 font-semibold">ID</th>
                  <th className="py-2.5 px-4 font-semibold">Email</th>
                  <th className="py-2.5 px-4 font-semibold">Subscribed At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#090909]/10 tabular-nums">
                {subscribers.map((sub) => (
                  <tr key={sub.id}>
                    <td className="py-2.5 px-4 font-mono text-[#66512D]">{sub.id}</td>
                    <td className="py-2.5 px-4 font-semibold text-[#090909]">{sub.email}</td>
                    <td className="py-2.5 px-4 font-mono text-[#66512D]">
                      {new Date(sub.subscribedAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Contact Inquiries Queue */}
      <div className="bg-white border border-[#090909]/10 overflow-hidden">
        <div className="px-5 py-4 border-b border-[#090909]/10">
          <h2 className="font-display text-lg font-semibold text-[#090909]">
            Customer &amp; Partner Concierge Inquiries ({inquiries.length})
          </h2>
        </div>
        {inquiries.length === 0 ? (
          <div className="p-6 text-center text-xs text-[#66512D]">No support inquiries submitted yet.</div>
        ) : (
          <div className="divide-y divide-[#090909]/10">
            {inquiries.map((inq) => (
              <div key={inq.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div>
                  <p className="font-bold text-[#090909]">
                    {inq.name} ({inq.email}) · {inq.topic}
                  </p>
                  <p className="text-[#171717]/75 mt-1">{inq.message}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onToggleInquiry(inq.id, inq.status === 'open' ? 'resolved' : 'open')}
                  className={`px-3 py-1.5 font-semibold shrink-0 cursor-pointer ${
                    inq.status === 'resolved'
                      ? 'bg-[#F7F5F0] text-[#66512D] border border-[#090909]/15'
                      : 'bg-[#090909] text-[#D4AF67]'
                  }`}
                >
                  {inq.status === 'resolved' ? 'Resolved (Reopen)' : 'Mark Resolved'}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function AdminSettingsTab({
  settings,
  onSaveSettings,
}: {
  settings: WebsiteSettings;
  onSaveSettings: (patch: Partial<WebsiteSettings>) => Promise<void>;
}) {
  const [form, setForm] = useState({
    siteName: settings.siteName,
    ownerName: settings.ownerName,
    footerCredit: settings.footerCredit,
    supportEmail: settings.supportEmail,
    commissionPct: String(Math.round(settings.defaultCommissionRate * 100)),
    zasaFreeThreshold: String(settings.zasaFreeShippingThreshold),
    zasaFee: String(settings.zasaShippingFee),
    sellerFreeThreshold: String(settings.sellerFreeShippingThreshold),
    sellerFee: String(settings.sellerShippingFee),
    requireSellerApproval: settings.requireSellerApproval,
    requireProductApproval: settings.requireProductApproval,
    maintenanceMode: settings.maintenanceMode,
  });
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveSettings({
        siteName: form.siteName,
        ownerName: form.ownerName,
        footerCredit: form.footerCredit,
        supportEmail: form.supportEmail,
        defaultCommissionRate: Number(form.commissionPct) / 100,
        zasaFreeShippingThreshold: Number(form.zasaFreeThreshold),
        zasaShippingFee: Number(form.zasaFee),
        sellerFreeShippingThreshold: Number(form.sellerFreeThreshold),
        sellerShippingFee: Number(form.sellerFee),
        requireSellerApproval: form.requireSellerApproval,
        requireProductApproval: form.requireProductApproval,
        maintenanceMode: form.maintenanceMode,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white border border-[#090909]/10 p-6 space-y-6 max-w-4xl">
      <div className="flex items-center gap-2 border-b border-[#090909]/10 pb-4">
        <Settings className="w-5 h-5 text-[#66512D]" />
        <div>
          <h2 className="font-display text-lg font-semibold text-[#090909]">
            Website &amp; Marketplace Rules Configuration
          </h2>
          <p className="text-xs text-[#66512D]">
            Changes persist to SQLite and propagate across storefront commissions and logistics immediately.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
        <div>
          <label className="block font-semibold text-[#090909] mb-1">Website Name</label>
          <input
            type="text"
            value={form.siteName}
            onChange={(e) => setForm((f) => ({ ...f, siteName: e.target.value }))}
            className="w-full h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15 text-sm"
          />
        </div>
        <div>
          <label className="block font-semibold text-[#090909] mb-1">Owner Name</label>
          <input
            type="text"
            value={form.ownerName}
            onChange={(e) => setForm((f) => ({ ...f, ownerName: e.target.value }))}
            className="w-full h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15 text-sm"
          />
        </div>
        <div>
          <label className="block font-semibold text-[#090909] mb-1">Footer Attribution</label>
          <input
            type="text"
            value={form.footerCredit}
            onChange={(e) => setForm((f) => ({ ...f, footerCredit: e.target.value }))}
            className="w-full h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15 text-sm"
          />
        </div>
        <div>
          <label className="block font-semibold text-[#090909] mb-1">Support Email</label>
          <input
            type="email"
            value={form.supportEmail}
            onChange={(e) => setForm((f) => ({ ...f, supportEmail: e.target.value }))}
            className="w-full h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15 text-sm"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-5 gap-4 text-xs pt-2 border-t border-[#090909]/10">
        <div>
          <label className="block font-semibold text-[#090909] mb-1">Default Commission %</label>
          <input
            type="number"
            min={0}
            max={50}
            value={form.commissionPct}
            onChange={(e) => setForm((f) => ({ ...f, commissionPct: e.target.value }))}
            className="w-full h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15 font-mono text-sm"
          />
        </div>
        <div>
          <label className="block font-semibold text-[#090909] mb-1">ZA-SA Free Above</label>
          <input
            type="number"
            value={form.zasaFreeThreshold}
            onChange={(e) => setForm((f) => ({ ...f, zasaFreeThreshold: e.target.value }))}
            className="w-full h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15 font-mono text-sm"
          />
        </div>
        <div>
          <label className="block font-semibold text-[#090909] mb-1">ZA-SA Fee (INR)</label>
          <input
            type="number"
            value={form.zasaFee}
            onChange={(e) => setForm((f) => ({ ...f, zasaFee: e.target.value }))}
            className="w-full h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15 font-mono text-sm"
          />
        </div>
        <div>
          <label className="block font-semibold text-[#090909] mb-1">Seller Free Above</label>
          <input
            type="number"
            value={form.sellerFreeThreshold}
            onChange={(e) => setForm((f) => ({ ...f, sellerFreeThreshold: e.target.value }))}
            className="w-full h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15 font-mono text-sm"
          />
        </div>
        <div>
          <label className="block font-semibold text-[#090909] mb-1">Seller Fee (INR)</label>
          <input
            type="number"
            value={form.sellerFee}
            onChange={(e) => setForm((f) => ({ ...f, sellerFee: e.target.value }))}
            className="w-full h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15 font-mono text-sm"
          />
        </div>
      </div>

      <div className="space-y-2.5 pt-2 border-t border-[#090909]/10 text-xs">
        <label className="flex items-center gap-2.5 cursor-pointer">
          <input
            type="checkbox"
            checked={form.requireSellerApproval}
            onChange={(e) => setForm((f) => ({ ...f, requireSellerApproval: e.target.checked }))}
            className="accent-[#090909]"
          />
          <span className="font-medium text-[#171717]">
            Require manual Super Admin approval before sellers go live
          </span>
        </label>
        <label className="flex items-center gap-2.5 cursor-pointer">
          <input
            type="checkbox"
            checked={form.requireProductApproval}
            onChange={(e) => setForm((f) => ({ ...f, requireProductApproval: e.target.checked }))}
            className="accent-[#090909]"
          />
          <span className="font-medium text-[#171717]">
            Require Super Admin approval before new seller products appear on storefront
          </span>
        </label>
      </div>

      <button
        type="submit"
        disabled={saving}
        className="min-h-[44px] px-6 bg-[#090909] text-[#D4AF67] text-xs font-semibold uppercase tracking-wider cursor-pointer"
      >
        {saving ? 'Saving Settings...' : 'Save Website Settings'}
      </button>
    </form>
  );
}

export function AdminProfileTab({
  admin,
  onSaveProfile,
}: {
  admin: AdminProfile;
  onSaveProfile: (patch: {
    fullName?: string;
    email?: string;
    phone?: string;
    title?: string;
    currentPassword?: string;
    newPassword?: string;
  }) => Promise<void>;
}) {
  const [fullName, setFullName] = useState(admin.fullName);
  const [email, setEmail] = useState(admin.email);
  const [phone, setPhone] = useState(admin.phone);
  const [title, setTitle] = useState(admin.title);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (newPassword && !currentPassword) {
      setFormError('Enter your current password to set a new password.');
      return;
    }
    setSaving(true);
    try {
      await onSaveProfile({
        fullName,
        email,
        phone,
        title,
        currentPassword: currentPassword || undefined,
        newPassword: newPassword || undefined,
      });
      setCurrentPassword('');
      setNewPassword('');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      {formError && (
        <div className="bg-red-50 border border-red-200 p-3.5 text-xs text-red-800">
          {formError}
        </div>
      )}
      <div className="bg-white border border-[#090909]/10 p-6 flex items-center gap-4">
        <div className="w-12 h-12 bg-[#090909] text-[#D4AF67] flex items-center justify-center shrink-0">
          <UserCheck className="w-6 h-6" />
        </div>
        <div>
          <h2 className="font-display text-xl font-semibold text-[#090909]">{admin.fullName}</h2>
          <p className="text-xs text-[#66512D]">
            {admin.email} · {admin.title} · Auth Source: <span className="font-mono">{admin.authSource}</span>
          </p>
        </div>
      </div>

      {admin.authSource === 'env_passcode' ? (
        <div className="bg-white border border-[#090909]/10 p-6 flex items-start gap-3 text-xs text-[#171717]/80">
          <KeyRound className="w-4 h-4 text-[#66512D] shrink-0 mt-0.5" />
          <p>
            This session authenticated via server environment <span className="font-mono font-semibold">ADMIN_PASSCODE</span>. Update <span className="font-mono">ADMIN_EMAIL</span> / <span className="font-mono">ADMIN_PASSCODE</span> in server Secrets to rotate credentials.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="bg-white border border-[#090909]/10 p-6 space-y-4 text-xs">
          <div className="flex items-center gap-2 text-[#090909] font-semibold">
            <CheckCircle2 className="w-4 h-4 text-[#66512D]" />
            <span>Database-Backed Super Admin Profile</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold text-[#090909] mb-1">Full Name</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15 text-sm"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#090909] mb-1">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15 text-sm"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#090909] mb-1">Phone</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15 text-sm"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#090909] mb-1">Role Title</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-[#090909]/10">
            <div>
              <label className="block font-semibold text-[#090909] mb-1">
                Current Password (to change password)
              </label>
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15 text-sm"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#090909] mb-1">
                New Password (10+ characters)
              </label>
              <input
                type="password"
                minLength={10}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15 text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="min-h-[44px] px-6 bg-[#090909] text-[#D4AF67] text-xs font-semibold uppercase tracking-wider cursor-pointer"
          >
            {saving ? 'Updating Profile...' : 'Save Admin Profile'}
          </button>
        </form>
      )}
    </div>
  );
}

export function AdminCouponsRewardsTab({
  coupons,
  rewardBalances,
  rewardTransactions,
  stats,
  onCreateCoupon,
  onToggleCoupon,
  onDeleteCoupon,
  onAdjustRewards,
}: {
  coupons: CouponRecord[];
  rewardBalances: AdminRewardOverviewItem[];
  rewardTransactions: RewardTransactionRecord[];
  stats: AdminDashboardStats;
  onCreateCoupon: (payload: {
    code: string;
    title: string;
    description: string;
    discountType: CouponDiscountType;
    discountValue: number;
    maxDiscount: number | null;
    minOrderAmount: number;
    applicableCategory: string;
    usageLimit: number | null;
    perCustomerLimit: number;
    expiresAt: string;
  }) => Promise<void>;
  onToggleCoupon: (id: string, isActive: boolean) => Promise<void>;
  onDeleteCoupon: (id: string) => Promise<void>;
  onAdjustRewards: (customerId: string, pointsDelta: number, reason: string) => Promise<void>;
}) {
  const [code, setCode] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [discountType, setDiscountType] = useState<CouponDiscountType>('percent');
  const [discountValue, setDiscountValue] = useState('10');
  const [maxDiscount, setMaxDiscount] = useState('1500');
  const [minOrderAmount, setMinOrderAmount] = useState('999');
  const [applicableCategory, setApplicableCategory] = useState('all');
  const [usageLimit, setUsageLimit] = useState('100');
  const [perCustomerLimit, setPerCustomerLimit] = useState('1');
  const [expiresAt, setExpiresAt] = useState('');
  const [creatingCoupon, setCreatingCoupon] = useState(false);

  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [pointsDelta, setPointsDelta] = useState('100');
  const [adjustReason, setAdjustReason] = useState('');
  const [adjusting, setAdjusting] = useState(false);

  const handleSubmitCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingCoupon(true);
    try {
      await onCreateCoupon({
        code: code.trim().toUpperCase(),
        title: title.trim(),
        description: description.trim(),
        discountType,
        discountValue: Number(discountValue) || 0,
        maxDiscount: maxDiscount.trim() ? Number(maxDiscount) : null,
        minOrderAmount: Number(minOrderAmount) || 0,
        applicableCategory,
        usageLimit: usageLimit.trim() ? Number(usageLimit) : null,
        perCustomerLimit: Math.max(1, Number(perCustomerLimit) || 1),
        expiresAt: expiresAt.trim(),
      });
      setCode('');
      setTitle('');
      setDescription('');
    } finally {
      setCreatingCoupon(false);
    }
  };

  const handleSubmitAdjustment = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetId = selectedCustomerId || rewardBalances[0]?.customerId || '';
    if (!targetId) return;
    setAdjusting(true);
    try {
      await onAdjustRewards(targetId, Number(pointsDelta) || 0, adjustReason.trim());
      setAdjustReason('');
    } finally {
      setAdjusting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 tabular-nums">
        <div className="bg-[#090909] text-[#F7F5F0] border border-[#D4AF67]/40 p-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#D4AF67] flex items-center gap-1.5">
            <Tag className="w-3.5 h-3.5" />
            <span>Active Promotional Coupons</span>
          </p>
          <p className="font-mono text-2xl font-bold text-[#F7F5F0] mt-2">
            {stats.activeCoupons ?? coupons.filter((c) => c.isActive).length}
          </p>
          <p className="text-xs text-[#F5F5F5]/70 mt-1">{coupons.length} total configured codes</p>
        </div>

        <div className="bg-white border border-[#090909]/10 p-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#66512D] flex items-center gap-1.5">
            <Award className="w-3.5 h-3.5" />
            <span>Lifetime Privé Points Issued</span>
          </p>
          <p className="font-mono text-2xl font-bold text-[#090909] mt-2">
            {(stats.totalPointsIssued ?? rewardBalances.reduce((s, r) => s + r.lifetimeEarned, 0)).toLocaleString('en-IN')}
          </p>
          <p className="text-xs text-[#66512D] mt-1">1 pt = ₹1 redemption value at checkout</p>
        </div>

        <div className="bg-white border border-[#090909]/10 p-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#66512D] flex items-center gap-1.5">
            <Gift className="w-3.5 h-3.5" />
            <span>Customer Point Wallets</span>
          </p>
          <p className="font-mono text-2xl font-bold text-[#090909] mt-2">{rewardBalances.length}</p>
          <p className="text-xs text-[#66512D] mt-1">
            {rewardTransactions.length} audited ledger entries
          </p>
        </div>
      </div>

      {/* Create Coupon + Coupons List */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleSubmitCoupon}
          className="lg:col-span-5 bg-white border border-[#090909]/10 p-6 space-y-4 text-xs self-start"
        >
          <div className="flex items-center gap-2 border-b border-[#090909]/10 pb-3">
            <Plus className="w-4 h-4 text-[#66512D]" />
            <h2 className="font-display text-lg font-semibold text-[#090909]">
              Publish Promotional Coupon
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-[#090909] mb-1">Coupon Code *</label>
              <input
                type="text"
                required
                minLength={3}
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="ZASA15"
                className="w-full h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15 font-mono uppercase"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#090909] mb-1">Discount Type</label>
              <select
                value={discountType}
                onChange={(e) => setDiscountType(e.target.value as CouponDiscountType)}
                className="w-full h-10 px-2.5 bg-[#F7F5F0] border border-[#090909]/15"
              >
                <option value="percent">Percentage (%)</option>
                <option value="flat">Flat Amount (₹)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-[#090909] mb-1">Campaign Title *</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Atelier Welcome Privilege"
              className="w-full h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15"
            />
          </div>

          <div>
            <label className="block font-semibold text-[#090909] mb-1">Description</label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Valid on luxury collections above ₹999"
              className="w-full h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15"
            />
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="block font-semibold text-[#090909] mb-1">
                {discountType === 'percent' ? 'Percent (%)' : 'Flat ₹'}
              </label>
              <input
                type="number"
                required
                min={1}
                max={discountType === 'percent' ? 80 : 100000}
                value={discountValue}
                onChange={(e) => setDiscountValue(e.target.value)}
                className="w-full h-10 px-2.5 bg-[#F7F5F0] border border-[#090909]/15 font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#090909] mb-1">Max Cap ₹</label>
              <input
                type="number"
                min={0}
                value={maxDiscount}
                onChange={(e) => setMaxDiscount(e.target.value)}
                placeholder="No cap"
                className="w-full h-10 px-2.5 bg-[#F7F5F0] border border-[#090909]/15 font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#090909] mb-1">Min Order ₹</label>
              <input
                type="number"
                min={0}
                value={minOrderAmount}
                onChange={(e) => setMinOrderAmount(e.target.value)}
                className="w-full h-10 px-2.5 bg-[#F7F5F0] border border-[#090909]/15 font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="block font-semibold text-[#090909] mb-1">Department</label>
              <select
                value={applicableCategory}
                onChange={(e) => setApplicableCategory(e.target.value)}
                className="w-full h-10 px-2 bg-[#F7F5F0] border border-[#090909]/15"
              >
                <option value="all">All</option>
                {CATEGORIES.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.shortName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-[#090909] mb-1">Total Limit</label>
              <input
                type="number"
                min={1}
                value={usageLimit}
                onChange={(e) => setUsageLimit(e.target.value)}
                placeholder="∞"
                className="w-full h-10 px-2.5 bg-[#F7F5F0] border border-[#090909]/15 font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#090909] mb-1">Per User</label>
              <input
                type="number"
                min={1}
                value={perCustomerLimit}
                onChange={(e) => setPerCustomerLimit(e.target.value)}
                className="w-full h-10 px-2.5 bg-[#F7F5F0] border border-[#090909]/15 font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-[#090909] mb-1">Expiry Date (Optional)</label>
            <input
              type="date"
              value={expiresAt}
              onChange={(e) => setExpiresAt(e.target.value)}
              className="w-full h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15 font-mono"
            />
          </div>

          <button
            type="submit"
            disabled={creatingCoupon}
            className="w-full min-h-[42px] bg-[#090909] text-[#D4AF67] font-semibold uppercase tracking-wider cursor-pointer"
          >
            {creatingCoupon ? 'Publishing Coupon...' : 'Publish Coupon'}
          </button>
        </form>

        <div className="lg:col-span-7 bg-white border border-[#090909]/10 overflow-hidden">
          <div className="px-5 py-4 border-b border-[#090909]/10 flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-[#090909]">
              Promotional Coupons ({coupons.length})
            </h2>
          </div>
          {coupons.length === 0 ? (
            <p className="p-8 text-center text-xs text-[#66512D]">
              No coupons configured yet. Publish a code to make it available at checkout and in customer dashboards.
            </p>
          ) : (
            <div className="divide-y divide-[#090909]/10 text-xs">
              {coupons.map((c) => (
                <div key={c.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-bold text-sm text-[#090909] bg-[#F7F5F0] border border-[#D4AF67] px-2.5 py-0.5">
                        {c.code}
                      </span>
                      <span
                        className={`px-2 py-0.5 text-[10px] font-bold uppercase ${
                          c.isActive ? 'bg-[#090909] text-[#D4AF67]' : 'bg-neutral-200 text-neutral-700'
                        }`}
                      >
                        {c.isActive ? 'Active' : 'Paused'}
                      </span>
                      <span className="font-semibold text-[#090909]">{c.title}</span>
                    </div>
                    <p className="text-[#66512D] tabular-nums">
                      {c.discountType === 'percent' ? `${c.discountValue}% off` : `${formatINR(c.discountValue)} off`}
                      {c.maxDiscount ? ` (max ${formatINR(c.maxDiscount)})` : ''} · Min {formatINR(c.minOrderAmount)} ·{' '}
                      Used {c.usedCount}/{c.usageLimit ?? '∞'} · Dept: {c.applicableCategory}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => void onToggleCoupon(c.id, !c.isActive)}
                      className="h-8 px-3 border border-[#090909]/20 bg-white hover:border-[#D4AF67] font-semibold cursor-pointer"
                    >
                      {c.isActive ? 'Pause' : 'Activate'}
                    </button>
                    <button
                      type="button"
                      onClick={() => void onDeleteCoupon(c.id)}
                      aria-label={`Delete coupon ${c.code}`}
                      className="h-8 px-2.5 border border-red-200 bg-red-50 hover:bg-red-100 text-red-800 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Customer Loyalty Balances & Point Adjustment */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleSubmitAdjustment}
          className="lg:col-span-5 bg-white border border-[#090909]/10 p-6 space-y-4 text-xs self-start"
        >
          <div className="flex items-center gap-2 border-b border-[#090909]/10 pb-3">
            <Award className="w-4 h-4 text-[#66512D]" />
            <h2 className="font-display text-lg font-semibold text-[#090909]">
              Adjust Client Privé Points
            </h2>
          </div>

          {rewardBalances.length === 0 ? (
            <p className="text-[#66512D]">
              No registered customers exist yet. Points wallets appear here automatically once real customers register.
            </p>
          ) : (
            <>
              <div>
                <label className="block font-semibold text-[#090909] mb-1">Select Client</label>
                <select
                  value={selectedCustomerId || rewardBalances[0]?.customerId || ''}
                  onChange={(e) => setSelectedCustomerId(e.target.value)}
                  className="w-full h-10 px-2.5 bg-[#F7F5F0] border border-[#090909]/15"
                >
                  {rewardBalances.map((rb) => (
                    <option key={rb.customerId} value={rb.customerId}>
                      {rb.customerName} ({rb.customerEmail}) · {rb.pointsBalance} pts
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-[#090909] mb-1">
                  Points Delta (positive to grant, negative to deduct)
                </label>
                <input
                  type="number"
                  required
                  value={pointsDelta}
                  onChange={(e) => setPointsDelta(e.target.value)}
                  className="w-full h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15 font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#090909] mb-1">Audit Reason *</label>
                <input
                  type="text"
                  required
                  minLength={3}
                  value={adjustReason}
                  onChange={(e) => setAdjustReason(e.target.value)}
                  placeholder="Goodwill concierge credit / manual reconciliation..."
                  className="w-full h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15"
                />
              </div>
              <button
                type="submit"
                disabled={adjusting}
                className="w-full min-h-[42px] bg-[#090909] text-[#D4AF67] font-semibold uppercase tracking-wider cursor-pointer"
              >
                {adjusting ? 'Updating Ledger...' : 'Record Points Adjustment'}
              </button>
            </>
          )}
        </form>

        <div className="lg:col-span-7 bg-white border border-[#090909]/10 overflow-hidden">
          <div className="px-5 py-4 border-b border-[#090909]/10">
            <h2 className="font-display text-lg font-semibold text-[#090909]">
              Client Loyalty Balances &amp; Recent Ledger
            </h2>
          </div>

          {rewardBalances.length === 0 ? (
            <p className="p-8 text-center text-xs text-[#66512D]">
              No customer loyalty wallets yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F7F5F0] text-[#66512D] uppercase border-b border-[#090909]/10">
                  <tr>
                    <th className="py-2.5 px-4 font-semibold">Client</th>
                    <th className="py-2.5 px-4 font-semibold">Tier</th>
                    <th className="py-2.5 px-4 font-semibold text-right">Balance</th>
                    <th className="py-2.5 px-4 font-semibold text-right">Earned / Redeemed</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#090909]/10 tabular-nums">
                  {rewardBalances.slice(0, 20).map((rb) => (
                    <tr key={rb.customerId}>
                      <td className="py-2.5 px-4">
                        <p className="font-semibold text-[#090909]">{rb.customerName}</p>
                        <p className="text-[11px] text-[#66512D]">{rb.customerEmail}</p>
                      </td>
                      <td className="py-2.5 px-4 font-semibold text-[#66512D]">{rb.tier}</td>
                      <td className="py-2.5 px-4 text-right font-mono font-bold text-[#090909]">
                        {rb.pointsBalance} pts
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono text-[#66512D]">
                        {rb.lifetimeEarned} / {rb.lifetimeRedeemed}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {rewardTransactions.length > 0 && (
            <div className="border-t border-[#090909]/10 p-4 space-y-2 bg-[#F7F5F0]/50 text-xs">
              <p className="font-semibold text-[#66512D] uppercase text-[10px] tracking-wider">
                Recent Point Ledger Entries
              </p>
              <div className="space-y-1.5 max-h-56 overflow-y-auto">
                {rewardTransactions.slice(0, 15).map((tx) => (
                  <div key={tx.id} className="flex items-center justify-between gap-2 bg-white border border-[#090909]/10 px-3 py-2 tabular-nums">
                    <div className="min-w-0">
                      <p className="font-semibold text-[#090909] truncate">{tx.description}</p>
                      <p className="text-[10px] font-mono text-[#66512D]">
                        {tx.customerId} · {tx.type} {tx.orderId ? `· ${tx.orderId}` : ''}
                      </p>
                    </div>
                    <span className={`font-mono font-bold shrink-0 ${tx.pointsDelta >= 0 ? 'text-[#090909]' : 'text-red-700'}`}>
                      {tx.pointsDelta >= 0 ? `+${tx.pointsDelta}` : tx.pointsDelta} pts
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
