"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { restaurantConfig as restaurant } from "../restaurant-config";
import "../phase3.css";

type VerifiedItem = {
  itemId: string;
  name: string;
  portion: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
};

type VerifiedOrder = {
  restaurant: string;
  customer: {
    name: string;
    phone: string;
    email: string;
    fulfilment: "Delivery" | "Pickup";
    address: string;
    landmark: string;
    notes: string;
  };
  items: VerifiedItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
};

type VerifyResult = {
  verified?: boolean;
  paymentStatus?: string;
  reference?: string;
  order?: VerifiedOrder | null;
  error?: string;
};

type NotificationStatus =
  | "pending"
  | "processing"
  | "sent"
  | "mocked"
  | "failed";

function money(value: number) {
  return new Intl.NumberFormat(restaurant.locale, {
    style: "currency",
    currency: restaurant.currency,
    maximumFractionDigits: 0,
  }).format(value);
}

function Content() {
  const searchParams = useSearchParams();
  const reference = searchParams.get("reference");

  const [result, setResult] = useState<VerifyResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [notificationStatus, setNotificationStatus] =
    useState<NotificationStatus>("pending");

  useEffect(() => {
    let active = true;

    async function verify() {
      if (!reference) {
        if (active) {
          setResult({ error: "No payment reference was supplied." });
          setLoading(false);
        }
        return;
      }

      try {
        const response = await fetch(
          `/api/paystack/verify?reference=${encodeURIComponent(reference || "")}`,
          { cache: "no-store" }
        );
        const data = await response.json();
        if (active) setResult(data);
      } catch {
        if (active) setResult({ error: "Unable to verify this payment." });
      } finally {
        if (active) setLoading(false);
      }
    }

    verify();
    return () => {
      active = false;
    };
  }, [reference]);

  useEffect(() => {
    if (!reference || !result?.verified) return;

    let stopped = false;
    let attempts = 0;

    async function poll() {
      attempts += 1;

      try {
        const response = await fetch(
          `/api/notification-status?reference=${encodeURIComponent(reference || "")}`,
          { cache: "no-store" }
        );
        const data = await response.json();
        const state =
          (data?.notification?.state as NotificationStatus | undefined) ||
          "pending";

        if (!stopped) setNotificationStatus(state);

        if (
          !stopped &&
          attempts < 10 &&
          !["sent", "mocked", "failed"].includes(state)
        ) {
          setTimeout(poll, 1200);
        }
      } catch {
        if (!stopped && attempts < 10) {
          setTimeout(poll, 1200);
        }
      }
    }

    poll();
    return () => {
      stopped = true;
    };
  }, [reference, result?.verified]);

  if (loading) {
    return (
      <main className="payment-page">
        <section className="payment-card">
          <div className="payment-spinner" />
          <span className="payment-eyebrow">SECURE VERIFICATION</span>
          <h1>Confirming your payment…</h1>
          <p>Please wait while we verify the transaction directly with Paystack.</p>
        </section>
      </main>
    );
  }

  if (!result?.verified || !result.order) {
    return (
      <main className="payment-page">
        <section className="payment-card">
          <div className="payment-status-icon failed">!</div>
          <span className="payment-eyebrow">PAYMENT NOT CONFIRMED</span>
          <h1>We could not confirm this payment.</h1>
          <p>
            {result?.error ||
              `Current transaction status: ${result?.paymentStatus || "unknown"}.`}
          </p>
          <div className="payment-page-actions">
            <Link href="/#menu" className="payment-secondary-button">
              Return to menu
            </Link>
          </div>
        </section>
      </main>
    );
  }

  const order = result.order;
  const chatMessage = [
    `Hello ${restaurant.name},`,
    `I just completed payment for order ${result.reference}.`,
    `Total: ${money(order.total)}.`,
  ].join("\n");

  const chatUrl = `https://wa.me/${restaurant.whatsappNumber}?text=${encodeURIComponent(
    chatMessage
  )}`;

  return (
    <main className="payment-page">
      <section className="payment-card payment-card-wide">
        <div className="payment-status-icon success">✓</div>
        <span className="payment-eyebrow">PAYMENT VERIFIED</span>
        <h1>Payment successful.</h1>

        <p>
          Your payment has been confirmed. The restaurant notification is handled
          automatically by the payment webhook; you do not need to send the paid
          order manually.
        </p>

        <div className="paid-summary">
          <div>
            <span>Order reference</span>
            <strong>{result.reference}</strong>
          </div>
          <div>
            <span>Amount paid</span>
            <strong>{money(order.total)}</strong>
          </div>
          <div>
            <span>Order type</span>
            <strong>{order.customer.fulfilment}</strong>
          </div>
        </div>

        <div className={`notification-state notification-${notificationStatus}`}>
          {notificationStatus === "sent" && (
            <>
              <strong>Restaurant notified automatically.</strong>
              <span>The paid order was delivered through WhatsApp.</span>
            </>
          )}

          {notificationStatus === "mocked" && (
            <>
              <strong>Demo notification processed successfully.</strong>
              <span>
                The exact WhatsApp message was generated in mock mode. Real delivery
                will begin when restaurant WhatsApp Business credentials are added.
              </span>
            </>
          )}

          {notificationStatus === "failed" && (
            <>
              <strong>Payment is verified, but notification needs attention.</strong>
              <span>You can still contact the restaurant below.</span>
            </>
          )}

          {(notificationStatus === "pending" ||
            notificationStatus === "processing") && (
            <>
              <strong>Preparing restaurant notification…</strong>
              <span>
                Your payment is already verified. Automatic notification may take a
                moment.
              </span>
            </>
          )}
        </div>

        <div className="paid-items">
          <h2>Order details</h2>
          {order.items.map((item) => (
            <div className="paid-item" key={`${item.itemId}-${item.portion}`}>
              <div>
                <strong>{item.name}</strong>
                <span>
                  {item.portion} × {item.quantity}
                </span>
              </div>
              <strong>{money(item.lineTotal)}</strong>
            </div>
          ))}

          {order.deliveryFee > 0 && (
            <div className="paid-item">
              <div><strong>Delivery</strong></div>
              <strong>{money(order.deliveryFee)}</strong>
            </div>
          )}

          <div className="paid-total">
            <span>Total paid</span>
            <strong>{money(order.total)}</strong>
          </div>
        </div>

        <div className="payment-page-actions">
          <a
            className="paid-whatsapp-button"
            href={chatUrl}
            target="_blank"
            rel="noreferrer"
          >
            Chat With Restaurant
          </a>

          <Link href="/" className="payment-secondary-button">
            Back to restaurant
          </Link>
        </div>
      </section>
    </main>
  );
}

export default function PaymentSuccessPage() {
  return (
    <Suspense
      fallback={
        <main className="payment-page">
          <section className="payment-card">
            <div className="payment-spinner" />
            <h1>Loading payment status…</h1>
          </section>
        </main>
      }
    >
      <Content />
    </Suspense>
  );
}
