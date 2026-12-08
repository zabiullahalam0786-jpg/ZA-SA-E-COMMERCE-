import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  CreditCard,
  Heart,
  Minus,
  Plus,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Sliders,
  Sparkles,
  Store,
  Tag,
  Trash2,
  Truck,
} from 'lucide-react';
import { ProductVisual } from '../components/ProductVisual.tsx';
import { useStore } from '../context/StoreContext.tsx';
import {
  CouponRecord,
  formatINR,
  MultiSellerOrderPreview,
  Product,
} from '../shared/marketplace.ts';
import { launchRazorpayStandardCheckout } from '../shared/razorpayCheckout.ts';

function createFreshIdempotencyKey(): string {
  return typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? `idem-${crypto.randomUUID()}`
    : `idem-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function CartPage() {
  const {
    cart,
    navigate,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    readiness,
    findProductById,
    hydrateProductIds,
    defaultCommissionRate,
    user,
    authToken,
    refreshUser,
    showToast,
  } = useStore();

  const [commissionPct, setCommissionPct] = useState<number>(Math.round(defaultCommissionRate * 100));
  const [preview, setPreview] = useState<MultiSellerOrderPreview | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [selectedAddressId, setSelectedAddressId] = useState<string>('custom');
  const [orderName, setOrderName] = useState(user?.fullName || '');
  const [orderEmail, setOrderEmail] = useState(user?.email || '');
  const [orderPhone, setOrderPhone] = useState(user?.phone || '');
  const [orderCity, setOrderCity] = useState('');
  const [orderPostalCode, setOrderPostalCode] = useState('');
  const [orderAddress, setOrderAddress] = useState('');
  const [saveNewAddress, setSaveNewAddress] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'cod_scheduled' | 'razorpay'>(
    readiness.paymentGatewayConnected ? 'razorpay' : 'cod_scheduled',
  );
  const [idempotencyKey, setIdempotencyKey] = useState<string>(() => createFreshIdempotencyKey());
  const [placingOrder, setPlacingOrder] = useState(false);
  const [verifyingPayment, setVerifyingPayment] = useState(false);
  const [couponInput, setCouponInput] = useState('');
  const [appliedCouponCode, setAppliedCouponCode] = useState('');
  const [couponStatusMsg, setCouponStatusMsg] = useState<{ tone: 'error' | 'success'; text: string } | null>(null);
  const [validatingCoupon, setValidatingCoupon] = useState(false);
  const [availableCoupons, setAvailableCoupons] = useState<CouponRecord[]>([]);
  const [redeemPointsEnabled, setRedeemPointsEnabled] = useState(false);
  const [redeemPointsCustom, setRedeemPointsCustom] = useState<string>('');
  const [placedOrderInfo, setPlacedOrderInfo] = useState<{
    orderId: string;
    paymentState: string;
    paymentMethodLabel: string;
    razorpayPaymentId?: string;
    razorpayOrderId?: string;
    subOrderCount: number;
    grandTotal: number;
  } | null>(null);
  const [pendingRetryOrder, setPendingRetryOrder] = useState<{
    orderId: string;
    grandTotal: number;
    status: 'cancelled' | 'failed' | 'script_error';
    message: string;
  } | null>(null);

  useEffect(() => {
    setCommissionPct(Math.round(defaultCommissionRate * 100));
  }, [defaultCommissionRate]);

  useEffect(() => {
    fetch('/api/coupons/available')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.coupons) setAvailableCoupons(d.coupons);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (user) {
      setOrderName((prev) => prev || user.fullName);
      setOrderEmail((prev) => prev || user.email);
      setOrderPhone((prev) => prev || user.phone);
      if (user.addresses.length > 0 && selectedAddressId === 'custom' && !orderAddress) {
        setSelectedAddressId(user.addresses[0].id);
      }
    }
  }, [user, selectedAddressId, orderAddress]);

  useEffect(() => {
    if (cart.length > 0) {
      hydrateProductIds(cart.map((c) => c.productId));
    }
  }, [cart, hydrateProductIds]);

  const enrichedItems = useMemo(() => {
    return cart
      .map((item) => {
        const product = findProductById(item.productId);
        return product ? { ...item, product } : null;
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
  }, [cart, findProductById]);

  const hasStockConflict = useMemo(
    () => enrichedItems.some((item) => item.product.stock <= 0 || item.quantity > item.product.stock),
    [enrichedItems],
  );

  const requestedRedeemPoints = useMemo(() => {
    if (!user || !redeemPointsEnabled) return 0;
    const balance = user.rewards?.pointsBalance ?? 0;
    if (balance <= 0) return 0;
    const parsed = Number(redeemPointsCustom);
    if (redeemPointsCustom.trim() !== '' && Number.isFinite(parsed) && parsed > 0) {
      return Math.min(balance, Math.floor(parsed));
    }
    return balance;
  }, [user, redeemPointsEnabled, redeemPointsCustom]);

  useEffect(() => {
    if (enrichedItems.length === 0) {
      setPreview(null);
      return;
    }

    let cancelled = false;
    setLoadingPreview(true);
    setPreviewError(null);

    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (authToken) headers.Authorization = `Bearer ${authToken}`;

    fetch('/api/orders/preview', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        items: enrichedItems.map((i) => ({
          productId: i.productId,
          quantity: i.quantity,
          selectedVariant: i.selectedVariant,
        })),
        commissionRateOverride: commissionPct / 100,
        couponCode: appliedCouponCode || undefined,
        redeemPoints: requestedRedeemPoints,
        customerEmail: orderEmail || user?.email || undefined,
      }),
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data?.error || 'Could not compute multi-seller split.');
        return data.preview as MultiSellerOrderPreview;
      })
      .then((data) => {
        if (!cancelled) {
          setPreview(data);
          if (appliedCouponCode && data.couponError) {
            setCouponStatusMsg({ tone: 'error', text: data.couponError });
          } else if (appliedCouponCode && data.couponCode && (data.couponDiscount ?? 0) > 0) {
            setCouponStatusMsg({
              tone: 'success',
              text: `${data.couponCode} applied (${formatINR(data.couponDiscount ?? 0)} saved)`,
            });
          }
        }
      })
      .catch((err) => {
        if (!cancelled) setPreviewError(err instanceof Error ? err.message : 'Preview failed');
      })
      .finally(() => {
        if (!cancelled) setLoadingPreview(false);
      });

    return () => {
      cancelled = true;
    };
  }, [enrichedItems, commissionPct, appliedCouponCode, requestedRedeemPoints, authToken, orderEmail, user?.email]);

  const handleApplyCoupon = async (codeOverride?: string) => {
    const codeToTry = (codeOverride ?? couponInput).trim().toUpperCase();
    if (!codeToTry) {
      setCouponStatusMsg({ tone: 'error', text: 'Enter a coupon code to validate.' });
      return;
    }
    setValidatingCoupon(true);
    setCouponStatusMsg(null);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (authToken) headers.Authorization = `Bearer ${authToken}`;
      const res = await fetch('/api/coupons/validate', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          code: codeToTry,
          items: enrichedItems.map((i) => ({
            productId: i.productId,
            quantity: i.quantity,
            selectedVariant: i.selectedVariant,
          })),
          customerEmail: orderEmail || user?.email || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.valid) {
        setCouponStatusMsg({ tone: 'error', text: data?.error || 'Coupon is not valid for this cart.' });
        return;
      }
      setCouponInput(data.code);
      setAppliedCouponCode(data.code);
      setCouponStatusMsg({
        tone: 'success',
        text: `${data.code} verified · ${formatINR(data.discountAmount)} discount applied.`,
      });
    } catch {
      setCouponStatusMsg({ tone: 'error', text: 'Unable to validate coupon right now.' });
    } finally {
      setValidatingCoupon(false);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCouponCode('');
    setCouponInput('');
    setCouponStatusMsg(null);
  };

  const openRazorpayForOrder = async (rzpOrderData: {
    orderId: string;
    razorpayOrderId: string;
    amount: number;
    amountINR: number;
    currency: string;
    keyId: string;
    customerName: string;
    customerEmail: string;
    customerPhone?: string;
    subOrderCount: number;
  }) => {
    const authHeaders: Record<string, string> = { 'Content-Type': 'application/json' };
    if (authToken) authHeaders.Authorization = `Bearer ${authToken}`;

    const launchRes = await launchRazorpayStandardCheckout({
      keyId: rzpOrderData.keyId,
      amountPaise: rzpOrderData.amount,
      currency: rzpOrderData.currency,
      razorpayOrderId: rzpOrderData.razorpayOrderId,
      zasaOrderId: rzpOrderData.orderId,
      customerName: rzpOrderData.customerName,
      customerEmail: rzpOrderData.customerEmail,
      customerPhone: rzpOrderData.customerPhone,
      onSuccess: async (resp) => {
        setVerifyingPayment(true);
        setPreviewError(null);
        try {
          const verifyRes = await fetch('/api/payments/razorpay/verify', {
            method: 'POST',
            headers: authHeaders,
            body: JSON.stringify({
              orderId: rzpOrderData.orderId,
              razorpay_order_id: resp.razorpay_order_id,
              razorpay_payment_id: resp.razorpay_payment_id,
              razorpay_signature: resp.razorpay_signature,
            }),
          });
          const verifyData = await verifyRes.json();
          if (!verifyRes.ok) {
            throw new Error(verifyData?.error || 'Payment verification failed on server.');
          }
          clearCart();
          setPendingRetryOrder(null);
          setPlacedOrderInfo({
            orderId: rzpOrderData.orderId,
            paymentState: verifyData.order?.paymentState || 'captured',
            paymentMethodLabel: 'Razorpay Standard Checkout (INR)',
            razorpayPaymentId: verifyData.payment?.razorpayPaymentId || resp.razorpay_payment_id,
            razorpayOrderId: verifyData.payment?.razorpayOrderId || resp.razorpay_order_id,
            subOrderCount: verifyData.order?.subOrders?.length ?? rzpOrderData.subOrderCount,
            grandTotal: verifyData.order?.grandTotal ?? rzpOrderData.amountINR,
          });
          setIdempotencyKey(createFreshIdempotencyKey());
          setAppliedCouponCode('');
          setCouponInput('');
          setRedeemPointsEnabled(false);
          void refreshUser();
          showToast(`Payment verified & order ${rzpOrderData.orderId} confirmed`, 'success');
        } catch (err) {
          setPendingRetryOrder({
            orderId: rzpOrderData.orderId,
            grandTotal: rzpOrderData.amountINR,
            status: 'failed',
            message: err instanceof Error ? err.message : 'Server payment verification failed.',
          });
        } finally {
          setVerifyingPayment(false);
        }
      },
      onFailed: async (errPayload) => {
        const desc = errPayload?.description || errPayload?.reason || 'Razorpay payment failed.';
        await fetch('/api/payments/razorpay/cancel-or-fail', {
          method: 'POST',
          headers: authHeaders,
          body: JSON.stringify({
            orderId: rzpOrderData.orderId,
            razorpay_order_id: rzpOrderData.razorpayOrderId,
            razorpay_payment_id: errPayload?.metadata?.payment_id || '',
            status: 'failed',
            failureCode: errPayload?.code || 'RAZORPAY_PAYMENT_FAILED',
            failureDescription: desc,
          }),
        }).catch(() => {});
        clearCart();
        setPendingRetryOrder({
          orderId: rzpOrderData.orderId,
          grandTotal: rzpOrderData.amountINR,
          status: 'failed',
          message: `Payment failed (${errPayload?.code || 'GATEWAY_ERROR'}): ${desc}`,
        });
      },
      onDismiss: async () => {
        await fetch('/api/payments/razorpay/cancel-or-fail', {
          method: 'POST',
          headers: authHeaders,
          body: JSON.stringify({
            orderId: rzpOrderData.orderId,
            razorpay_order_id: rzpOrderData.razorpayOrderId,
            status: 'cancelled',
            failureCode: 'CHECKOUT_DISMISSED',
            failureDescription: 'Customer closed Razorpay Checkout before completing payment.',
          }),
        }).catch(() => {});
        clearCart();
        setPendingRetryOrder({
          orderId: rzpOrderData.orderId,
          grandTotal: rzpOrderData.amountINR,
          status: 'cancelled',
          message: 'Razorpay Checkout was cancelled before payment completion. Your order is saved unpaid — retry below or in Order History.',
        });
      },
    });

    if (!launchRes.opened) {
      clearCart();
      setPendingRetryOrder({
        orderId: rzpOrderData.orderId,
        grandTotal: rzpOrderData.amountINR,
        status: 'script_error',
        message: launchRes.error || 'Could not launch Razorpay Checkout popup.',
      });
    }
  };

  const handleRetryPendingOrderPayment = async () => {
    if (!pendingRetryOrder) return;
    setPlacingOrder(true);
    setPreviewError(null);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (authToken) headers.Authorization = `Bearer ${authToken}`;
      const res = await fetch('/api/payments/razorpay/create-order', {
        method: 'POST',
        headers,
        body: JSON.stringify({ orderId: pendingRetryOrder.orderId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Could not re-initialize Razorpay Checkout.');
      await openRazorpayForOrder({
        orderId: data.orderId,
        razorpayOrderId: data.razorpayOrderId,
        amount: data.amount,
        amountINR: data.amountINR,
        currency: data.currency,
        keyId: data.keyId,
        customerName: data.customerName,
        customerEmail: data.customerEmail,
        customerPhone: data.customerPhone,
        subOrderCount: data.order?.subOrders?.length ?? 1,
      });
    } catch (err) {
      setPendingRetryOrder({
        ...pendingRetryOrder,
        message: err instanceof Error ? err.message : 'Retry failed',
      });
    } finally {
      setPlacingOrder(false);
    }
  };

  const handlePlaceOrderRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (hasStockConflict) {
      setPreviewError('Adjust out-of-stock or excess item quantities before placing your order.');
      return;
    }
    setPlacingOrder(true);
    setPreviewError(null);
    try {
      const usingSavedAddress = Boolean(user && authToken && selectedAddressId !== 'custom');

      if (!usingSavedAddress && saveNewAddress && user && authToken && orderAddress && orderCity && orderPostalCode) {
        await fetch('/api/auth/addresses', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({
            label: 'Checkout Address',
            recipient: orderName || user.fullName,
            line1: orderAddress,
            city: orderCity,
            state: 'India',
            postalCode: orderPostalCode,
          }),
        });
        await refreshUser();
      }

      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (authToken) headers.Authorization = `Bearer ${authToken}`;

      const payload: Record<string, unknown> = {
        items: enrichedItems.map((i) => ({
          productId: i.productId,
          quantity: i.quantity,
          selectedVariant: i.selectedVariant,
        })),
        customerName: orderName,
        customerEmail: orderEmail,
        shippingPhone: orderPhone,
        paymentMethod,
        idempotencyKey,
        couponCode: appliedCouponCode || undefined,
        redeemPoints: user && redeemPointsEnabled ? (preview?.rewardPointsUsed ?? requestedRedeemPoints) : 0,
      };

      if (usingSavedAddress) {
        payload.addressId = selectedAddressId;
      } else {
        payload.shippingCity = orderCity;
        payload.shippingPostalCode = orderPostalCode;
        payload.shippingAddress = orderPostalCode ? `${orderAddress} (${orderPostalCode})` : orderAddress;
      }

      if (paymentMethod === 'razorpay') {
        const res = await fetch('/api/payments/razorpay/create-order', {
          method: 'POST',
          headers,
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data?.error || 'Could not initiate Razorpay order.');

        setIdempotencyKey(createFreshIdempotencyKey());
        await openRazorpayForOrder({
          orderId: data.orderId,
          razorpayOrderId: data.razorpayOrderId,
          amount: data.amount,
          amountINR: data.amountINR,
          currency: data.currency,
          keyId: data.keyId,
          customerName: data.customerName,
          customerEmail: data.customerEmail,
          customerPhone: data.customerPhone,
          subOrderCount: data.order?.subOrders?.length ?? preview?.subOrders.length ?? 1,
        });
        return;
      }

      const res = await fetch('/api/orders', {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Could not record COD order.');
      setPlacedOrderInfo({
        orderId: data.orderId,
        paymentState: data.paymentState,
        paymentMethodLabel: 'Cash on Delivery (COD)',
        subOrderCount: data.order?.subOrders?.length ?? preview?.subOrders.length ?? 1,
        grandTotal: data.order?.grandTotal ?? preview?.grandTotal ?? 0,
      });
      setIdempotencyKey(createFreshIdempotencyKey());
      setAppliedCouponCode('');
      setCouponInput('');
      setRedeemPointsEnabled(false);
      clearCart();
      void refreshUser();
      showToast(`COD Order ${data.orderId} confirmed`, 'success');
    } catch (err) {
      setPreviewError(err instanceof Error ? err.message : 'Order request failed');
    } finally {
      setPlacingOrder(false);
    }
  };

  if (verifyingPayment) {
    return (
      <div className="max-w-xl mx-auto px-4 sm:px-6 py-24 text-center space-y-4">
        <div className="w-14 h-14 bg-[#090909] text-[#D4AF67] flex items-center justify-center mx-auto border border-[#D4AF67]/40">
          <ShieldCheck className="w-7 h-7 animate-pulse" />
        </div>
        <h1 className="font-display text-2xl font-semibold text-[#090909]">
          Verifying Razorpay Signature &amp; Capture
        </h1>
        <p className="text-sm text-[#171717]/70">
          Validating HMAC SHA256 payment proof and INR amount with the server before confirming your order...
        </p>
      </div>
    );
  }

  if (pendingRetryOrder) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-16 text-center space-y-5">
        <div className="w-14 h-14 bg-red-50 text-red-700 flex items-center justify-center mx-auto border border-red-200">
          <AlertCircle className="w-7 h-7" />
        </div>
        <h1 className="font-display text-3xl font-semibold text-[#090909]">
          {pendingRetryOrder.status === 'cancelled'
            ? 'Razorpay Checkout Cancelled'
            : 'Payment Attention Required'}
        </h1>
        <p className="text-sm text-[#171717]/75 max-w-lg mx-auto leading-relaxed">
          {pendingRetryOrder.message}
        </p>
        <div className="bg-[#F7F5F0] border border-[#090909]/10 p-4 max-w-md mx-auto text-xs space-y-1">
          <p>
            Order Reference:{' '}
            <span className="font-mono font-bold text-[#090909]">{pendingRetryOrder.orderId}</span>
          </p>
          <p>
            Payable Amount:{' '}
            <span className="font-mono font-bold text-[#090909]">{formatINR(pendingRetryOrder.grandTotal)}</span>
          </p>
        </div>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <button
            type="button"
            disabled={placingOrder}
            onClick={handleRetryPendingOrderPayment}
            className="min-h-[44px] px-6 bg-[#090909] text-[#D4AF67] border border-[#D4AF67]/40 text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            <span>{placingOrder ? 'Opening Checkout...' : 'Retry Razorpay Payment'}</span>
          </button>
          {user && (
            <button
              type="button"
              onClick={() => {
                setPendingRetryOrder(null);
                navigate('/orders');
              }}
              className="min-h-[44px] px-6 bg-[#D4AF67] text-[#090909] text-xs font-bold uppercase tracking-wider cursor-pointer"
            >
              View Order History
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setPendingRetryOrder(null);
              navigate('/products');
            }}
            className="min-h-[44px] px-6 bg-[#F7F5F0] text-[#090909] border border-[#090909]/15 text-xs font-semibold uppercase tracking-wider cursor-pointer"
          >
            Return to Catalog
          </button>
        </div>
      </div>
    );
  }

  if (placedOrderInfo) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-20 text-center space-y-5">
        <div className="w-14 h-14 bg-[#090909] text-[#D4AF67] flex items-center justify-center mx-auto border border-[#D4AF67]/40">
          <CheckCircle2 className="w-7 h-7" />
        </div>
        <h1 className="font-display text-3xl font-semibold text-[#090909]">
          {placedOrderInfo.paymentState === 'captured'
            ? 'Payment Verified & Order Confirmed'
            : 'Order Confirmed & Stock Reserved'}
        </h1>
        <p className="text-sm text-[#171717]/75 leading-relaxed">
          Order Reference <span className="font-mono font-bold text-[#090909]">{placedOrderInfo.orderId}</span> ({placedOrderInfo.subOrderCount} seller shipment{placedOrderInfo.subOrderCount > 1 ? 's' : ''}) has been recorded in SQLite for <span className="font-mono font-bold text-[#090909]">{formatINR(placedOrderInfo.grandTotal)}</span>.
        </p>
        <div className="bg-[#F7F5F0] border border-[#090909]/10 p-4 max-w-md mx-auto text-xs space-y-1 font-mono text-[#66512D]">
          <p>Method: {placedOrderInfo.paymentMethodLabel}</p>
          <p>Payment Status: {placedOrderInfo.paymentState}</p>
          {placedOrderInfo.razorpayPaymentId && <p>Razorpay Payment ID: {placedOrderInfo.razorpayPaymentId}</p>}
          {placedOrderInfo.razorpayOrderId && <p>Razorpay Order ID: {placedOrderInfo.razorpayOrderId}</p>}
        </div>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          {user && (
            <button
              type="button"
              onClick={() => {
                setPlacedOrderInfo(null);
                navigate('/orders');
              }}
              className="min-h-[44px] px-6 bg-[#D4AF67] text-[#090909] text-xs font-bold uppercase tracking-wider cursor-pointer"
            >
              Track Order &amp; History
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setPlacedOrderInfo(null);
              navigate('/products');
            }}
            className="min-h-[44px] px-6 bg-[#090909] text-[#F7F5F0] text-xs font-semibold uppercase tracking-wider cursor-pointer"
          >
            Continue Exploring Catalog
          </button>
        </div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-20 text-center space-y-5">
        <div className="w-14 h-14 bg-[#090909] text-[#D4AF67] flex items-center justify-center mx-auto border border-[#D4AF67]/40">
          <ShoppingBag className="w-7 h-7" />
        </div>
        <h1 className="font-display text-3xl font-semibold text-[#090909]">
          Your Shopping Bag is Empty
        </h1>
        <p className="text-sm text-[#171717]/70 max-w-md mx-auto">
          Add offerings from multiple maisons or verified sellers to inspect automatic sub-order partitioning across ZA-SA-managed and seller-managed delivery.
        </p>
        <button
          type="button"
          onClick={() => navigate('/products')}
          className="min-h-[44px] px-6 bg-[#090909] hover:bg-[#171717] text-[#F7F5F0] border border-[#D4AF67]/40 text-xs font-semibold uppercase tracking-[0.16em] inline-flex items-center gap-2 cursor-pointer"
        >
          <span>Explore 1,000+ Luxury Products</span>
          <ArrowRight className="w-4 h-4 text-[#D4AF67]" />
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-[#090909]/10 pb-5">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#66512D]">
            Multi-Seller Checkout &amp; Commission Split
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#090909] mt-1">
            Shopping Bag
          </h1>
        </div>
        <div className="flex items-center gap-4">
          {user && (
            <button
              type="button"
              onClick={() => navigate('/orders')}
              className="text-xs font-semibold uppercase tracking-wider text-[#090909] hover:text-[#66512D] cursor-pointer"
            >
              My Orders →
            </button>
          )}
          <button
            type="button"
            onClick={clearCart}
            className="text-xs font-semibold uppercase tracking-wider text-[#66512D] hover:text-red-700 cursor-pointer"
          >
            Clear Bag
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Bag Items & Multi-Seller Partitioning */}
        <div className="lg:col-span-8 space-y-4">
          {enrichedItems.map(({ product, quantity, selectedVariant }) => {
            const overStock = product.stock <= 0 || quantity > product.stock;
            return (
              <div
                key={`${product.id}-${selectedVariant}`}
                className={`bg-white border p-4 sm:p-5 flex flex-col sm:flex-row gap-4 ${
                  overStock ? 'border-red-300 bg-red-50/30' : 'border-[#090909]/10'
                }`}
              >
                <button
                  type="button"
                  onClick={() => navigate(`/product/${product.id}`)}
                  className="w-full sm:w-32 aspect-[4/3] overflow-hidden border border-[#090909]/10 shrink-0 cursor-pointer"
                >
                  <ProductVisual product={product} mode="card" />
                </button>

                <div className="flex-1 flex flex-col justify-between gap-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs text-[#66512D]">
                        <span className="font-semibold text-[#090909]">{product.sellerName}</span>
                        {' · '}
                        <span>
                          {product.fulfillmentMode === 'zasa_managed'
                            ? 'ZA-SA Managed Delivery'
                            : 'Seller Managed Delivery'}
                        </span>
                      </p>
                      <button
                        type="button"
                        onClick={() => navigate(`/product/${product.id}`)}
                        className="text-left font-display text-lg font-semibold text-[#090909] hover:text-[#66512D] mt-0.5 cursor-pointer"
                      >
                        {product.title}
                      </button>
                      <p className="text-xs text-[#171717]/65 mt-1">
                        Variant: <span className="font-medium text-[#090909]">{selectedVariant}</span> ·{' '}
                        <span className="font-mono">{product.sku}</span> ·{' '}
                        <span>{product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}</span>
                      </p>
                      {overStock && (
                        <p className="text-xs font-semibold text-red-700 mt-1">
                          {product.stock <= 0
                            ? 'Currently out of stock. Remove to proceed.'
                            : `Only ${product.stock} unit(s) available — reduce quantity.`}
                        </p>
                      )}
                    </div>

                    <div className="text-right tabular-nums shrink-0">
                      <p className="font-mono text-base font-bold text-[#090909]">
                        {formatINR(product.price * quantity)}
                      </p>
                      <p className="font-mono text-xs text-[#171717]/50">
                        {formatINR(product.price)} each
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2.5 border-t border-[#090909]/10">
                    <div className="flex items-center border border-[#090909]/15 bg-[#F7F5F0] h-9">
                      <button
                        type="button"
                        onClick={() => updateCartQuantity(product.id, selectedVariant, -1)}
                        aria-label="Decrease quantity"
                        className="w-9 h-full flex items-center justify-center text-[#090909] cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-8 text-center font-mono text-xs font-bold tabular-nums">
                        {quantity}
                      </span>
                      <button
                        type="button"
                        disabled={quantity >= Math.min(20, product.stock)}
                        onClick={() => updateCartQuantity(product.id, selectedVariant, 1)}
                        aria-label="Increase quantity"
                        className="w-9 h-full flex items-center justify-center text-[#090909] disabled:opacity-35 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeFromCart(product.id, selectedVariant)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#66512D] hover:text-red-700 cursor-pointer min-h-[36px] px-2"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}

          {/* Multi-Seller Sub-Order Split Breakdown from Express API */}
          {preview && (
            <div className="bg-white border border-[#090909]/10 p-5 sm:p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#090909]/10">
                <div>
                  <h2 className="font-display text-xl font-semibold text-[#090909]">
                    Server-Calculated Sub-Orders ({preview.subOrders.length})
                  </h2>
                  <p className="text-xs text-[#66512D]">
                    Grouped automatically by Seller ID &amp; Delivery Network ({preview.previewId})
                  </p>
                </div>

                <div className="flex items-center gap-2 text-xs">
                  <Sliders className="w-3.5 h-3.5 text-[#66512D]" />
                  <label htmlFor="commission-slider" className="font-medium text-[#171717]">
                    Commission Preview:
                  </label>
                  <input
                    id="commission-slider"
                    type="range"
                    min={0}
                    max={25}
                    step={1}
                    value={commissionPct}
                    onChange={(e) => setCommissionPct(Number(e.target.value))}
                    className="w-24 accent-[#090909]"
                  />
                  <span className="font-mono font-bold text-[#090909] tabular-nums w-9">
                    {commissionPct}%
                  </span>
                </div>
              </div>

              <div className="space-y-3">
                {preview.subOrders.map((sub) => (
                  <div
                    key={sub.subOrderId}
                    className="bg-[#F7F5F0] border border-[#090909]/10 p-4 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs">
                        <Store className="w-4 h-4 text-[#66512D]" />
                        <span className="font-bold text-[#090909]">{sub.sellerName}</span>
                        <span aria-hidden="true" className="text-[#090909]/25">·</span>
                        <span className="font-mono text-[#66512D]">{sub.subOrderId}</span>
                      </div>
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#090909]">
                        <Truck className="w-3.5 h-3.5 text-[#66512D]" />
                        {sub.fulfillmentLabel} · {sub.deliveryEstimate}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs tabular-nums pt-1">
                      <div>
                        <p className="text-[#66512D]">Items Subtotal</p>
                        <p className="font-mono font-bold text-[#090909]">
                          {formatINR(sub.grossSubtotal)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[#66512D]">Shipping</p>
                        <p className="font-mono font-bold text-[#090909]">
                          {sub.deliveryFee === 0 ? 'COMPLIMENTARY' : formatINR(sub.deliveryFee)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[#66512D]">
                          Platform Fee ({Math.round(sub.commissionRate * 100)}%)
                        </p>
                        <p className="font-mono font-bold text-[#66512D]">
                          {formatINR(sub.platformCommission)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[#66512D]">Seller Net Payout</p>
                        <p className="font-mono font-bold text-[#090909]">
                          {formatINR(sub.netSellerPayout)}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right: Order Summary, Address Selection & Secure Checkout */}
        <aside className="lg:col-span-4 bg-white border border-[#090909]/10 p-6 space-y-5 lg:sticky lg:top-6">
          <h2 className="font-display text-2xl font-semibold text-[#090909]">
            Checkout Summary
          </h2>

          {loadingPreview && (
            <p className="text-xs text-[#66512D]">Recalculating multi-seller split...</p>
          )}
          {previewError && (
            <p className="text-xs text-red-700 bg-red-50 border border-red-200 p-2.5">{previewError}</p>
          )}

          {preview && (
            <dl className="space-y-2.5 text-sm tabular-nums">
              <div className="flex justify-between">
                <dt className="text-[#171717]/75">Merchandise Subtotal</dt>
                <dd className="font-mono font-semibold text-[#090909]">
                  {formatINR(preview.grandSubtotal)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#171717]/75">Combined Delivery Fees</dt>
                <dd className="font-mono font-semibold text-[#090909]">
                  {preview.totalDeliveryFee === 0 ? 'COMPLIMENTARY' : formatINR(preview.totalDeliveryFee)}
                </dd>
              </div>
              {(preview.couponDiscount ?? 0) > 0 && (
                <div className="flex justify-between text-[#090909]">
                  <dt className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#66512D]">
                    <Tag className="w-3.5 h-3.5" />
                    Coupon ({preview.couponCode})
                  </dt>
                  <dd className="font-mono font-bold text-[#66512D]">
                    −{formatINR(preview.couponDiscount ?? 0)}
                  </dd>
                </div>
              )}
              {(preview.rewardDiscount ?? 0) > 0 && (
                <div className="flex justify-between text-[#090909]">
                  <dt className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#66512D]">
                    <Sparkles className="w-3.5 h-3.5" />
                    Privé Points ({preview.rewardPointsUsed} pts)
                  </dt>
                  <dd className="font-mono font-bold text-[#66512D]">
                    −{formatINR(preview.rewardDiscount ?? 0)}
                  </dd>
                </div>
              )}
              <div className="flex justify-between text-xs text-[#66512D] pt-2 border-t border-[#090909]/10">
                <dt>Server Commission (10% Standard)</dt>
                <dd className="font-mono">{formatINR(preview.totalPlatformCommission)}</dd>
              </div>
              <div className="flex justify-between text-xs text-[#66512D]">
                <dt>Net Allocation to Sellers</dt>
                <dd className="font-mono">{formatINR(preview.totalSellerPayout)}</dd>
              </div>
              <div className="flex justify-between pt-3 border-t border-[#090909]/20 text-base font-bold text-[#090909]">
                <dt>Grand Total</dt>
                <dd className="font-mono">{formatINR(preview.grandTotal)}</dd>
              </div>
              {(preview.estimatedPointsEarned ?? 0) > 0 && (
                <div className="flex justify-between items-center text-[11px] text-[#66512D] bg-[#F7F5F0] px-2.5 py-1.5 border border-[#D4AF67]/30">
                  <span>Privé Loyalty Accrual on Settlement</span>
                  <span className="font-mono font-bold text-[#090909]">
                    +{preview.estimatedPointsEarned} pts
                  </span>
                </div>
              )}
            </dl>
          )}

          {/* Promotional Coupon & Loyalty Points */}
          <div className="pt-3 border-t border-[#090909]/10 space-y-3">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold uppercase tracking-wider text-[#090909] inline-flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5 text-[#D4AF67]" />
                  Promotional Coupon
                </span>
                {appliedCouponCode && (
                  <button
                    type="button"
                    onClick={handleRemoveCoupon}
                    className="text-[11px] font-semibold text-red-700 hover:underline cursor-pointer"
                  >
                    Remove
                  </button>
                )}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  placeholder="Enter coupon code"
                  aria-label="Coupon code"
                  className="flex-1 h-9 px-3 bg-[#F7F5F0] border border-[#090909]/15 text-xs font-mono uppercase text-[#090909]"
                />
                <button
                  type="button"
                  disabled={validatingCoupon}
                  onClick={() => void handleApplyCoupon()}
                  className="h-9 px-3 bg-[#090909] hover:bg-[#171717] text-[#D4AF67] text-xs font-semibold uppercase tracking-wider cursor-pointer disabled:opacity-50"
                >
                  {validatingCoupon ? '...' : 'Apply'}
                </button>
              </div>
              {couponStatusMsg && (
                <p
                  className={`text-[11px] px-2.5 py-1.5 border ${
                    couponStatusMsg.tone === 'error'
                      ? 'text-red-700 bg-red-50 border-red-200'
                      : 'text-[#090909] bg-[#F7F5F0] border-[#D4AF67]/50'
                  }`}
                >
                  {couponStatusMsg.text}
                </p>
              )}
              {availableCoupons.length > 0 && !appliedCouponCode && (
                <div className="space-y-1.5 pt-1">
                  <p className="text-[11px] text-[#66512D] font-medium">Available offers:</p>
                  <div className="space-y-1 max-h-28 overflow-y-auto">
                    {availableCoupons.slice(0, 4).map((c) => (
                      <div
                        key={c.id}
                        className="flex items-center justify-between gap-2 bg-[#F7F5F0] border border-[#090909]/10 px-2.5 py-1.5 text-[11px]"
                      >
                        <div className="min-w-0">
                          <span className="font-mono font-bold text-[#090909]">{c.code}</span>
                          <span className="text-[#171717]/70">
                            {' '}· {c.discountType === 'percent' ? `${c.discountValue}% off` : `${formatINR(c.discountValue)} off`}
                            {c.minOrderAmount > 0 ? ` (min ${formatINR(c.minOrderAmount)})` : ''}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleApplyCoupon(c.code)}
                          className="text-[11px] font-semibold text-[#66512D] hover:text-[#090909] shrink-0 cursor-pointer"
                        >
                          Use
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {user && user.rewards && (
              <div className="bg-[#F7F5F0] border border-[#090909]/10 p-3 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#090909] inline-flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#D4AF67]" />
                    ZA-SA Privé Points ({user.rewards.tier})
                  </span>
                  <span className="font-mono font-bold text-[#090909] tabular-nums">
                    {user.rewards.pointsBalance.toLocaleString('en-IN')} pts
                  </span>
                </div>
                {user.rewards.pointsBalance > 0 ? (
                  <>
                    <label className="flex items-center gap-2 text-[11px] text-[#171717] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={redeemPointsEnabled}
                        onChange={(e) => setRedeemPointsEnabled(e.target.checked)}
                        className="accent-[#090909]"
                      />
                      <span>Redeem points at checkout (1 pt = ₹1, up to 25% of order)</span>
                    </label>
                    {redeemPointsEnabled && (
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min={1}
                          max={user.rewards.pointsBalance}
                          value={redeemPointsCustom}
                          onChange={(e) => setRedeemPointsCustom(e.target.value)}
                          placeholder={`Max (${user.rewards.pointsBalance})`}
                          className="w-full h-8 px-2.5 bg-white border border-[#090909]/15 text-xs font-mono text-[#090909]"
                        />
                        <button
                          type="button"
                          onClick={() => setRedeemPointsCustom('')}
                          className="h-8 px-2.5 bg-white border border-[#090909]/15 text-[11px] font-semibold text-[#090909] shrink-0 cursor-pointer"
                        >
                          Max
                        </button>
                      </div>
                    )}
                  </>
                ) : (
                  <p className="text-[11px] text-[#66512D]">
                    Complete paid or COD-collected orders to earn 1 pt per ₹100 net spend.
                  </p>
                )}
              </div>
            )}
          </div>

          <form onSubmit={handlePlaceOrderRequest} className="space-y-3 pt-2 border-t border-[#090909]/10">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#090909]">
              1. Delivery Destination
            </p>

            {user && user.addresses.length > 0 && (
              <div className="space-y-2">
                {user.addresses.map((addr) => (
                  <label
                    key={addr.id}
                    className={`flex items-start gap-2.5 p-2.5 border text-xs cursor-pointer ${
                      selectedAddressId === addr.id
                        ? 'border-[#090909] bg-[#F7F5F0]'
                        : 'border-[#090909]/15 bg-white'
                    }`}
                  >
                    <input
                      type="radio"
                      name="savedAddress"
                      checked={selectedAddressId === addr.id}
                      onChange={() => setSelectedAddressId(addr.id)}
                      className="mt-0.5 accent-[#090909]"
                    />
                    <div>
                      <p className="font-semibold text-[#090909]">
                        {addr.label} · {addr.recipient}
                        {addr.isDefault ? ' · Default' : ''}
                      </p>
                      <p className="text-[#171717]/75">
                        {addr.line1}
                        {addr.line2 ? `, ${addr.line2}` : ''}, {addr.city}, {addr.state} {addr.postalCode}
                        {addr.phone ? ` · ${addr.phone}` : ''}
                      </p>
                    </div>
                  </label>
                ))}
                <label className="flex items-center gap-2 text-xs font-semibold text-[#66512D] cursor-pointer">
                  <input
                    type="radio"
                    name="savedAddress"
                    checked={selectedAddressId === 'custom'}
                    onChange={() => setSelectedAddressId('custom')}
                    className="accent-[#090909]"
                  />
                  <span>Enter a new delivery address</span>
                </label>
              </div>
            )}

            <input
              type="text"
              required
              value={orderName}
              onChange={(e) => setOrderName(e.target.value)}
              placeholder="Recipient Full Name"
              className="w-full h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15 text-xs text-[#090909]"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="email"
                required
                value={orderEmail}
                onChange={(e) => setOrderEmail(e.target.value)}
                placeholder="Customer Email"
                className="w-full h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15 text-xs text-[#090909]"
              />
              <input
                type="tel"
                value={orderPhone}
                onChange={(e) => setOrderPhone(e.target.value)}
                placeholder="Contact Phone"
                className="w-full h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15 text-xs text-[#090909]"
              />
            </div>

            {(!user || user.addresses.length === 0 || selectedAddressId === 'custom') && (
              <>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    required
                    value={orderCity}
                    onChange={(e) => setOrderCity(e.target.value)}
                    placeholder="City & State"
                    className="w-full h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15 text-xs text-[#090909]"
                  />
                  <input
                    type="text"
                    value={orderPostalCode}
                    onChange={(e) => setOrderPostalCode(e.target.value)}
                    placeholder="Postal / PIN Code"
                    className="w-full h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15 text-xs text-[#090909]"
                  />
                </div>
                <input
                  type="text"
                  required
                  value={orderAddress}
                  onChange={(e) => setOrderAddress(e.target.value)}
                  placeholder="Full Street Address"
                  className="w-full h-10 px-3 bg-[#F7F5F0] border border-[#090909]/15 text-xs text-[#090909]"
                />
                {user && (
                  <label className="flex items-center gap-2 text-[11px] text-[#66512D] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={saveNewAddress}
                      onChange={(e) => setSaveNewAddress(e.target.checked)}
                      className="accent-[#090909]"
                    />
                    <span>Save this address to my account book</span>
                  </label>
                )}
              </>
            )}

            <div className="pt-2 space-y-2 border-t border-[#090909]/10">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#090909]">
                2. Payment Settlement Method
              </p>

              <label
                className={`flex items-start gap-2.5 p-2.5 border text-xs cursor-pointer ${
                  paymentMethod === 'razorpay'
                    ? 'border-[#090909] bg-[#F7F5F0]'
                    : 'border-[#090909]/15 bg-white'
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === 'razorpay'}
                  onChange={() => setPaymentMethod('razorpay')}
                  className="mt-0.5 accent-[#090909]"
                />
                <div className="flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold text-[#090909] inline-flex items-center gap-1.5">
                      <CreditCard className="w-3.5 h-3.5 text-[#66512D]" />
                      <span>Razorpay Standard Checkout (INR)</span>
                    </p>
                    <span className="font-mono text-[10px] px-1.5 py-0.5 bg-[#090909] text-[#D4AF67] uppercase">
                      {readiness.razorpayMode === 'test'
                        ? 'Test Ready'
                        : readiness.razorpayMode === 'live'
                          ? 'Live Active'
                          : readiness.razorpayMode === 'live_locked'
                            ? 'Live Locked'
                            : 'Setup Needed'}
                    </span>
                  </div>
                  <p className="text-[#171717]/70 text-[11px] mt-0.5">
                    UPI, Cards, NetBanking &amp; Wallets via Razorpay hosted checkout with server HMAC SHA256 verification.
                  </p>
                </div>
              </label>

              <label
                className={`flex items-start gap-2.5 p-2.5 border text-xs cursor-pointer ${
                  paymentMethod === 'cod_scheduled'
                    ? 'border-[#090909] bg-[#F7F5F0]'
                    : 'border-[#090909]/15 bg-white'
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === 'cod_scheduled'}
                  onChange={() => setPaymentMethod('cod_scheduled')}
                  className="mt-0.5 accent-[#090909]"
                />
                <div>
                  <p className="font-semibold text-[#090909]">Cash on Delivery (COD — Pending Collection)</p>
                  <p className="text-[#171717]/70 text-[11px] mt-0.5">
                    Reserves inventory now and creates courier COD collection tracking across ZA-SA &amp; Seller deliveries.
                  </p>
                </div>
              </label>
            </div>

            <div className="bg-[#090909] text-[#F7F5F0] border border-[#D4AF67]/40 p-3 text-[11px] flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-[#D4AF67] shrink-0 mt-0.5" />
              <p className="leading-relaxed text-[#F5F5F5]/80">
                {paymentMethod === 'razorpay'
                  ? readiness.paymentGatewayConnected
                    ? `Razorpay (${readiness.razorpayMode === 'test' ? 'Test Mode' : 'Live Mode'}) computes INR paise totals strictly server-side and verifies signatures via HMAC SHA256.`
                    : 'Razorpay keys are currently pending on the server. Use Cash on Delivery now or configure RAZORPAY_KEY_ID & RAZORPAY_KEY_SECRET.'
                  : 'COD orders reserve SQLite stock atomically and log per-shipment Cash on Delivery collection tracking with 10% commission accounting.'}
              </p>
            </div>

            <button
              type="submit"
              disabled={placingOrder || hasStockConflict}
              className="w-full min-h-[44px] bg-[#090909] hover:bg-[#171717] disabled:opacity-45 text-[#F7F5F0] border border-[#D4AF67]/40 text-xs font-semibold uppercase tracking-[0.14em] transition-colors cursor-pointer"
            >
              {placingOrder
                ? paymentMethod === 'razorpay'
                  ? 'Initializing Razorpay...'
                  : 'Confirming COD Order...'
                : paymentMethod === 'razorpay'
                  ? 'Pay Securely with Razorpay (INR)'
                  : 'Confirm Cash on Delivery Order'}
            </button>
          </form>

          <button
            type="button"
            onClick={() => navigate('/products')}
            className="w-full min-h-[40px] bg-[#F7F5F0] hover:bg-[#090909]/10 text-[#090909] border border-[#090909]/15 text-xs font-semibold transition-colors cursor-pointer"
          >
            Continue Exploring Catalog
          </button>
        </aside>
      </div>
    </div>
  );
}

export function WishlistPage() {
  const {
    wishlistIds,
    navigate,
    hydrateProductIds,
    moveWishlistItemToCart,
    toggleWishlist,
    showToast,
  } = useStore();
  const [savedProducts, setSavedProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState<boolean>(wishlistIds.length > 0);
  const [variantChoice, setVariantChoice] = useState<Record<string, string>>({});
  const [movingId, setMovingId] = useState<string | null>(null);
  const [movingAll, setMovingAll] = useState(false);

  useEffect(() => {
    let cancelled = false;
    if (wishlistIds.length === 0) {
      setSavedProducts([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    hydrateProductIds(wishlistIds)
      .then((list) => {
        if (!cancelled) setSavedProducts(list);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [wishlistIds, hydrateProductIds]);

  const availableProducts = savedProducts.filter((p) => p.stock > 0);

  const handleMoveAllToBag = async () => {
    if (availableProducts.length === 0) return;
    setMovingAll(true);
    try {
      for (const item of availableProducts) {
        await moveWishlistItemToCart(item, variantChoice[item.id] || item.variants[0] || 'Standard');
      }
      showToast(`Moved ${availableProducts.length} saved piece(s) to Bag`, 'success');
    } finally {
      setMovingAll(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="border-b border-[#090909]/10 pb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#66512D]">
            Private Archive
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#090909] mt-1">
            Saved Wishlist ({wishlistIds.length})
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {availableProducts.length > 0 && (
            <button
              type="button"
              disabled={movingAll}
              onClick={() => void handleMoveAllToBag()}
              className="min-h-[42px] px-5 bg-[#090909] hover:bg-[#171717] disabled:opacity-50 text-[#D4AF67] border border-[#D4AF67]/40 text-xs font-semibold uppercase tracking-[0.14em] inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>{movingAll ? 'Moving...' : `Move All Available (${availableProducts.length})`}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => navigate('/products')}
            className="text-xs font-semibold uppercase tracking-wider text-[#090909] hover:text-[#66512D] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Explore Catalog →
          </button>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 animate-pulse">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-80 bg-white border border-[#090909]/10" />
          ))}
        </div>
      ) : savedProducts.length === 0 ? (
        <div className="bg-white border border-[#090909]/10 p-14 text-center space-y-4">
          <div className="w-12 h-12 bg-[#090909] text-[#D4AF67] flex items-center justify-center mx-auto">
            <Heart className="w-6 h-6" />
          </div>
          <h2 className="font-display text-2xl font-semibold text-[#090909]">
            No Saved Pieces Yet
          </h2>
          <p className="text-sm text-[#171717]/70 max-w-md mx-auto">
            Select the heart icon across our luxury offerings and verified seller releases to curate your personal wishlist.
          </p>
          <button
            type="button"
            onClick={() => navigate('/products')}
            className="min-h-[44px] px-6 bg-[#090909] text-[#F7F5F0] text-xs font-semibold uppercase tracking-wider cursor-pointer"
          >
            Browse Products
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {savedProducts.map((p) => {
            const chosenVariant = variantChoice[p.id] || p.variants[0] || 'Standard';
            return (
              <article
                key={p.id}
                className="bg-white border border-[#090909]/10 flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5"
              >
                <div>
                  <button
                    type="button"
                    onClick={() => navigate(`/product/${p.id}`)}
                    className="block w-full aspect-[4/3] bg-[#F7F5F0] overflow-hidden cursor-pointer"
                  >
                    <ProductVisual product={p} mode="card" preferPhoto />
                  </button>
                  <div className="p-4 space-y-2">
                    <div className="flex items-center gap-1.5 text-[11px] text-[#66512D] uppercase tracking-wider truncate">
                      <span>{p.brand}</span>
                      <span aria-hidden="true">·</span>
                      <span>{p.stock > 0 ? `${p.stock} In Stock` : 'Out of Stock'}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate(`/product/${p.id}`)}
                      className="text-left font-semibold text-sm text-[#090909] hover:text-[#66512D] line-clamp-2 cursor-pointer"
                    >
                      {p.title}
                    </button>
                    <div className="flex items-baseline gap-2 tabular-nums">
                      <span className="font-mono text-base font-bold text-[#090909]">
                        {formatINR(p.price)}
                      </span>
                      {p.mrp > p.price && (
                        <span className="font-mono text-xs text-[#171717]/40 line-through">
                          {formatINR(p.mrp)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="p-4 pt-0 space-y-2.5">
                  {p.variants.length > 1 && (
                    <select
                      aria-label={`Select variant for ${p.title}`}
                      value={chosenVariant}
                      onChange={(e) =>
                        setVariantChoice((prev) => ({ ...prev, [p.id]: e.target.value }))
                      }
                      className="w-full h-9 px-2.5 bg-[#F7F5F0] border border-[#090909]/15 text-xs text-[#090909]"
                    >
                      {p.variants.map((v) => (
                        <option key={v} value={v}>
                          {v}
                        </option>
                      ))}
                    </select>
                  )}

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={p.stock <= 0 || movingId === p.id}
                      onClick={async () => {
                        setMovingId(p.id);
                        try {
                          await moveWishlistItemToCart(p, chosenVariant);
                        } finally {
                          setMovingId(null);
                        }
                      }}
                      className="flex-1 min-h-[40px] px-3 bg-[#090909] hover:bg-[#171717] disabled:opacity-45 text-[#F7F5F0] text-xs font-semibold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                    >
                      <ShoppingBag className="w-3.5 h-3.5 text-[#D4AF67]" />
                      <span>{p.stock <= 0 ? 'Out of Stock' : movingId === p.id ? 'Moving...' : 'Move to Bag'}</span>
                    </button>
                    <button
                      type="button"
                      aria-label={`Remove ${p.title} from wishlist`}
                      onClick={() => toggleWishlist(p)}
                      className="min-h-[40px] px-3 border border-[#090909]/15 bg-[#F7F5F0] hover:bg-red-50 hover:text-red-700 text-[#090909] cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
