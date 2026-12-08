export interface RazorpaySuccessResponse {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

export interface RazorpayErrorPayload {
  code?: string;
  description?: string;
  source?: string;
  step?: string;
  reason?: string;
  metadata?: {
    order_id?: string;
    payment_id?: string;
  };
}

interface RazorpayInstance {
  open: () => void;
  on: (event: string, cb: (payload: { error?: RazorpayErrorPayload }) => void) => void;
}

interface RazorpayConstructor {
  new (options: Record<string, unknown>): RazorpayInstance;
}

declare global {
  interface Window {
    Razorpay?: RazorpayConstructor;
  }
}

let scriptLoadPromise: Promise<boolean> | null = null;

export function loadRazorpayCheckoutScript(): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);
  if (scriptLoadPromise) return scriptLoadPromise;

  scriptLoadPromise = new Promise<boolean>((resolve) => {
    const existing = document.querySelector('script[src="https://checkout.razorpay.com/v1/checkout.js"]');
    if (existing) {
      existing.addEventListener('load', () => resolve(Boolean(window.Razorpay)));
      existing.addEventListener('error', () => {
        scriptLoadPromise = null;
        resolve(false);
      });
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => {
      scriptLoadPromise = null;
      resolve(false);
    };
    document.head.appendChild(script);
  });

  return scriptLoadPromise;
}

export async function launchRazorpayStandardCheckout(params: {
  keyId: string;
  amountPaise: number;
  currency: string;
  razorpayOrderId: string;
  zasaOrderId: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  onSuccess: (res: RazorpaySuccessResponse) => void;
  onFailed: (err: RazorpayErrorPayload) => void;
  onDismiss: () => void;
}): Promise<{ opened: boolean; error?: string }> {
  const loaded = await loadRazorpayCheckoutScript();
  if (!loaded || !window.Razorpay) {
    return {
      opened: false,
      error: 'Unable to load Razorpay Checkout script (checkout.razorpay.com). Verify internet connectivity and retry.',
    };
  }

  let finished = false;
  const rzp = new window.Razorpay({
    key: params.keyId,
    amount: params.amountPaise,
    currency: params.currency || 'INR',
    name: 'ZA-SA E-COMMERCE',
    description: `Order ${params.zasaOrderId} · Multi-Vendor Settlement`,
    order_id: params.razorpayOrderId,
    prefill: {
      name: params.customerName,
      email: params.customerEmail,
      contact: params.customerPhone || '',
    },
    notes: {
      zasa_order_id: params.zasaOrderId,
    },
    theme: {
      color: '#090909',
    },
    handler: (response: RazorpaySuccessResponse) => {
      finished = true;
      params.onSuccess(response);
    },
    modal: {
      ondismiss: () => {
        if (!finished) {
          params.onDismiss();
        }
      },
    },
  });

  rzp.on('payment.failed', (evt) => {
    finished = true;
    params.onFailed(evt?.error || { description: 'Payment failed in Razorpay Checkout.' });
  });

  rzp.open();
  return { opened: true };
}
