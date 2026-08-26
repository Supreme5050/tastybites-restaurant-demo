import { NextRequest, NextResponse } from "next/server";
import { menuItems } from "../../../menu-data";
import { restaurantConfig as restaurant } from "../../../restaurant-config";

type IncomingCartItem = {
  itemId?: string;
  portion?: string;
  quantity?: number;
};

type IncomingCustomer = {
  name?: string;
  phone?: string;
  email?: string;
  address?: string;
  landmark?: string;
  notes?: string;
  fulfilment?: "Delivery" | "Pickup";
};

function cleanText(value: unknown, maxLength: number) {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

function validEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function makeReference() {
  const random = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `TB-PAY-${Date.now()}-${random}`;
}

export async function POST(request: NextRequest) {
  const secretKey = process.env.PAYSTACK_SECRET_KEY;

  if (!secretKey) {
    return NextResponse.json(
      {
        error:
          "Paystack is not configured yet. Add PAYSTACK_SECRET_KEY to .env.local and restart the server.",
      },
      { status: 503 }
    );
  }

  try {
    const body = await request.json();
    const customer = (body?.customer || {}) as IncomingCustomer;
    const incomingCart = Array.isArray(body?.cart)
      ? (body.cart as IncomingCartItem[])
      : [];

    const name = cleanText(customer.name, 100);
    const phone = cleanText(customer.phone, 40);
    const email = cleanText(customer.email, 160).toLowerCase();
    const address = cleanText(customer.address, 300);
    const landmark = cleanText(customer.landmark, 160);
    const notes = cleanText(customer.notes, 500);
    const fulfilment = customer.fulfilment === "Pickup" ? "Pickup" : "Delivery";

    if (name.length < 2 || phone.replace(/\D/g, "").length < 7 || !validEmail(email)) {
      return NextResponse.json(
        { error: "Name, phone number and a valid email address are required." },
        { status: 400 }
      );
    }

    if (fulfilment === "Delivery") {
      if (!restaurant.deliveryEnabled) {
        return NextResponse.json(
          { error: "Delivery is currently unavailable." },
          { status: 400 }
        );
      }
      if (address.length < 5) {
        return NextResponse.json(
          { error: "A delivery address is required." },
          { status: 400 }
        );
      }
    }

    if (fulfilment === "Pickup" && !restaurant.pickupEnabled) {
      return NextResponse.json(
        { error: "Pickup is currently unavailable." },
        { status: 400 }
      );
    }

    if (!incomingCart.length || incomingCart.length > 50) {
      return NextResponse.json(
        { error: "Your cart is empty or invalid." },
        { status: 400 }
      );
    }

    const verifiedItems = [];
    let subtotal = 0;

    for (const incoming of incomingCart) {
      const itemId = cleanText(incoming.itemId, 100);
      const portionLabel = cleanText(incoming.portion, 100);
      const quantity = Math.floor(Number(incoming.quantity));

      if (!Number.isFinite(quantity) || quantity < 1 || quantity > 20) {
        return NextResponse.json(
          { error: "One of the cart quantities is invalid." },
          { status: 400 }
        );
      }

      const menuItem = menuItems.find((item) => item.id === itemId);
      if (!menuItem || menuItem.soldOut) {
        return NextResponse.json(
          { error: "One of the selected menu items is unavailable." },
          { status: 400 }
        );
      }

      const portion = menuItem.portions.find(
        (candidate) => candidate.label === portionLabel
      );

      if (!portion) {
        return NextResponse.json(
          { error: "One of the selected portions is invalid." },
          { status: 400 }
        );
      }

      const lineTotal = portion.price * quantity;
      subtotal += lineTotal;

      verifiedItems.push({
        itemId: menuItem.id,
        name: menuItem.name,
        portion: portion.label,
        unitPrice: portion.price,
        quantity,
        lineTotal,
      });
    }

    if (restaurant.minimumOrder > 0 && subtotal < restaurant.minimumOrder) {
      return NextResponse.json(
        { error: `Minimum order is ${restaurant.minimumOrder}.` },
        { status: 400 }
      );
    }

    const deliveryFee =
      fulfilment === "Delivery" && restaurant.deliveryEnabled
        ? restaurant.deliveryFee
        : 0;

    const expectedTotal = subtotal + deliveryFee;

    if (!Number.isSafeInteger(expectedTotal) || expectedTotal <= 0) {
      return NextResponse.json(
        { error: "Unable to calculate a valid order total." },
        { status: 400 }
      );
    }

    const reference = makeReference();

    const orderMetadata = {
      order: {
        restaurant: restaurant.name,
        customer: {
          name,
          phone,
          email,
          fulfilment,
          address: fulfilment === "Delivery" ? address : "",
          landmark,
          notes,
        },
        items: verifiedItems,
        subtotal,
        deliveryFee,
        total: expectedTotal,
      },
      expected_amount: expectedTotal * 100,
      source: "restaurant-website",
    };

    const callbackUrl = `${request.nextUrl.origin}/payment-success`;

    const paystackResponse = await fetch(
      "https://api.paystack.co/transaction/initialize",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${secretKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email,
          amount: String(expectedTotal * 100),
          currency: restaurant.currency,
          reference,
          callback_url: callbackUrl,
          metadata: JSON.stringify(orderMetadata),
        }),
        cache: "no-store",
      }
    );

    const paystackResult = await paystackResponse.json();

    if (!paystackResponse.ok || !paystackResult?.status) {
      console.error("Paystack initialize failed:", paystackResult);
      return NextResponse.json(
        { error: "Paystack could not initialize this payment." },
        { status: 502 }
      );
    }

    return NextResponse.json({
      authorizationUrl: paystackResult.data.authorization_url,
      reference: paystackResult.data.reference,
    });
  } catch (error) {
    console.error("Initialize payment error:", error);
    return NextResponse.json(
      { error: "Unable to initialize payment." },
      { status: 500 }
    );
  }
}
