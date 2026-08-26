import { NextRequest, NextResponse } from "next/server";

function safeParseMetadata(metadata: unknown) {
  if (typeof metadata === "string") {
    try {
      return JSON.parse(metadata);
    } catch {
      return null;
    }
  }

  if (metadata && typeof metadata === "object") {
    return metadata;
  }

  return null;
}

export async function GET(request: NextRequest) {
  const secretKey = process.env.PAYSTACK_SECRET_KEY;
  const reference = request.nextUrl.searchParams.get("reference")?.trim();

  if (!secretKey) {
    return NextResponse.json(
      { error: "Paystack is not configured." },
      { status: 503 }
    );
  }

  if (!reference || !/^[A-Za-z0-9.\-=]+$/.test(reference)) {
    return NextResponse.json(
      { error: "A valid payment reference is required." },
      { status: 400 }
    );
  }

  try {
    const paystackResponse = await fetch(
      `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
      {
        headers: {
          Authorization: `Bearer ${secretKey}`,
        },
        cache: "no-store",
      }
    );

    const result = await paystackResponse.json();

    if (!paystackResponse.ok || !result?.status || !result?.data) {
      return NextResponse.json(
        { error: "Payment verification failed." },
        { status: 502 }
      );
    }

    const metadata = safeParseMetadata(result.data.metadata);
    const expectedAmount = Number(metadata?.expected_amount);
    const paidAmount = Number(result.data.amount);

    const paymentSuccessful =
      result.data.status === "success" &&
      Number.isFinite(expectedAmount) &&
      expectedAmount > 0 &&
      paidAmount === expectedAmount;

    if (!paymentSuccessful) {
      return NextResponse.json({
        verified: false,
        paymentStatus: result.data.status,
        reference: result.data.reference,
        amount: paidAmount,
        expectedAmount,
      });
    }

    return NextResponse.json({
      verified: true,
      paymentStatus: "success",
      reference: result.data.reference,
      amount: paidAmount,
      currency: result.data.currency,
      paidAt: result.data.paid_at || result.data.paidAt || null,
      order: metadata?.order || null,
    });
  } catch (error) {
    console.error("Verify payment error:", error);
    return NextResponse.json(
      { error: "Unable to verify payment." },
      { status: 500 }
    );
  }
}
