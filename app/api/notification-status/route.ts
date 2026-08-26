import { NextRequest, NextResponse } from "next/server";
import { getNotificationState } from "../../lib/notification-store";

export async function GET(request: NextRequest) {
  const reference =
    request.nextUrl.searchParams.get("reference")?.trim() || "";

  if (!reference) {
    return NextResponse.json(
      { error: "reference is required" },
      { status: 400 }
    );
  }

  const state = getNotificationState(reference);

  return NextResponse.json({
    reference,
    notification: state ?? { state: "pending" },
  });
}
