import { createHmac, timingSafeEqual } from "crypto";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

type OrderItem = {
  name: string;
  portion: string;
  quantity: number;
  lineTotal: number;
};

type PaidOrder = {
  restaurant: string;
  customer: {
    name: string;
    phone: string;
    email?: string;
    fulfilment: "Delivery" | "Pickup";
    address?: string;
    landmark?: string;
    notes?: string;
  };
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
};

type GlobalWithProcessed = typeof globalThis & {
  __tastyBitesProcessedPayments?: Set<string>;
};

const globalState = globalThis as GlobalWithProcessed;
const processedPayments =
  globalState.__tastyBitesProcessedPayments ?? new Set<string>();

if (!globalState.__tastyBitesProcessedPayments) {
  globalState.__tastyBitesProcessedPayments = processedPayments;
}

function parseMetadata(metadata: unknown): any {
  if (typeof metadata === "string") {
    try {
      return JSON.parse(metadata);
    } catch {
      return null;
    }
  }

  return metadata && typeof metadata === "object" ? metadata : null;
}

function validSignature(rawBody: string, signature: string, secret: string) {
  const expected = createHmac("sha512", secret)
    .update(rawBody)
    .digest("hex");

  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(signature, "utf8");

  return a.length === b.length && timingSafeEqual(a, b);
}

function naira(value: number) {
  return `₦${Math.round(value).toLocaleString("en-NG")}`;
}

function buildPaidOrderMessage(reference: string, order: PaidOrder) {
  const itemLines = order.items.map(
    (item) =>
      `- ${item.name} — ${item.portion} x ${item.quantity} = ${naira(
        item.lineTotal
      )}`
  );

  return [
    `NEW PAID ORDER — ${order.restaurant}`,
    `Order Ref: ${reference}`,
    "Payment: PAID",
    "",
    `Customer: ${order.customer.name}`,
    `Phone: ${order.customer.phone}`,
    `Order Type: ${order.customer.fulfilment}`,
    order.customer.fulfilment === "Delivery"
      ? `Delivery Address: ${order.customer.address || "Not provided"}`
      : "Pickup: Customer will collect from the restaurant",
    order.customer.landmark ? `Landmark: ${order.customer.landmark}` : "",
    "",
    "ORDER DETAILS",
    ...itemLines,
    "",
    `Subtotal: ${naira(order.subtotal)}`,
    order.deliveryFee > 0
      ? `Delivery Fee: ${naira(order.deliveryFee)}`
      : "",
    `TOTAL PAID: ${naira(order.total)}`,
    order.customer.notes ? `Customer Note: ${order.customer.notes}` : "",
    "",
    "Payment has been verified automatically.",
  ]
    .filter(Boolean)
    .join("\n");
}

async function verifyWithPaystack(reference: string, secret: string) {
  const response = await fetch(
    `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
    {
      headers: { Authorization: `Bearer ${secret}` },
      cache: "no-store",
    }
  );

  const result = await response.json();

  if (!response.ok || !result?.status || !result?.data) {
    throw new Error("Paystack transaction verification failed.");
  }

  return result.data;
}

async function sendWhatsApp(message: string) {
  const mode = (process.env.NOTIFICATION_MODE || "mock").toLowerCase();

  if (mode !== "whatsapp") {
    console.log("\n============================================");
    console.log("TASTYBITES MOCK WHATSAPP NOTIFICATION");
    console.log("============================================");
    console.log(message);
    console.log("============================================\n");
    return { delivered: true, mode: "mock" as const };
  }

  const token = process.env.WHATSAPP_ACCESS_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const recipient = process.env.RESTAURANT_NOTIFICATION_WHATSAPP_NUMBER;
  const graphVersion = process.env.WHATSAPP_GRAPH_API_VERSION || "v23.0";
  const messageMode = (process.env.WHATSAPP_MESSAGE_MODE || "text").toLowerCase();

  if (!token || !phoneNumberId || !recipient) {
    throw new Error(
      "WhatsApp mode is enabled but WhatsApp credentials/recipient are missing."
    );
  }

  let payload: Record<string, unknown>;

  if (messageMode === "template") {
    const templateName = process.env.WHATSAPP_TEMPLATE_NAME;
    const language = process.env.WHATSAPP_TEMPLATE_LANGUAGE || "en";

    if (!templateName) {
      throw new Error(
        "WHATSAPP_MESSAGE_MODE=template requires WHATSAPP_TEMPLATE_NAME."
      );
    }

    payload = {
      messaging_product: "whatsapp",
      to: recipient,
      type: "template",
      template: {
        name: templateName,
        language: { code: language },
        components: [
          {
            type: "body",
            parameters: [{ type: "text", text: message }],
          },
        ],
      },
    };
  } else {
    payload = {
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to: recipient,
      type: "text",
      text: { preview_url: false, body: message },
    };
  }

  const response = await fetch(
    `https://graph.facebook.com/${graphVersion}/${phoneNumberId}/messages`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      cache: "no-store",
    }
  );

  const result = await response.json();

  if (!response.ok) {
    console.error("WhatsApp Cloud API error:", result);
    throw new Error(
      result?.error?.message || "WhatsApp Cloud API rejected the notification."
    );
  }

  return { delivered: true, mode: "whatsapp" as const };
}

export async function POST(request: NextRequest) {
  const secret = process.env.PAYSTACK_SECRET_KEY;

  if (!secret) {
    return NextResponse.json(
      { error: "PAYSTACK_SECRET_KEY is not configured." },
      { status: 503 }
    );
  }

  const rawBody = await request.text();
  const signature = request.headers.get("x-paystack-signature") || "";

  if (!signature || !validSignature(rawBody, signature, secret)) {
    return NextResponse.json(
      { error: "Invalid webhook signature." },
      { status: 401 }
    );
  }

  let event: any;

  try {
    event = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  if (event?.event !== "charge.success") {
    return NextResponse.json({ received: true, ignored: true });
  }

  const reference = String(event?.data?.reference || "").trim();

  if (!reference) {
    return NextResponse.json(
      { error: "Payment reference is missing." },
      { status: 400 }
    );
  }

  if (processedPayments.has(reference)) {
    return NextResponse.json({ received: true, duplicate: true, reference });
  }

  try {
    // Re-verify directly with Paystack instead of trusting only the webhook body.
    const transaction = await verifyWithPaystack(reference, secret);
    const metadata = parseMetadata(transaction.metadata);
    const expectedAmount = Number(metadata?.expected_amount);
    const paidAmount = Number(transaction.amount);

    const paymentValid =
      transaction.status === "success" &&
      Number.isFinite(expectedAmount) &&
      expectedAmount > 0 &&
      paidAmount === expectedAmount;

    if (!paymentValid) {
      console.error(`Rejected paid-order notification for ${reference}: amount/status mismatch.`);
      return NextResponse.json({
        received: true,
        verified: false,
        reference,
      });
    }

    const order = metadata?.order as PaidOrder | undefined;

    if (!order?.customer || !Array.isArray(order?.items)) {
      return NextResponse.json({
        received: true,
        verified: true,
        notified: false,
        error: "Verified payment is missing order metadata.",
      });
    }

    const message = buildPaidOrderMessage(reference, order);
    const notification = await sendWhatsApp(message);

    processedPayments.add(reference);

    return NextResponse.json({
      received: true,
      verified: true,
      notified: true,
      notificationMode: notification.mode,
      reference,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Webhook processing failed.";

    console.error("Paystack webhook processing error:", error);

    // Non-200 allows Paystack to retry a temporary failure later.
    return NextResponse.json(
      { received: true, notified: false, error: message },
      { status: 500 }
    );
  }
}
