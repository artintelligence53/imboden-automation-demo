import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");

  if (!id) {
    return NextResponse.json({ error: "id required" }, { status: 400 });
  }

  const booking = await prisma.booking.findUnique({
    where: { id },
    select: {
      id: true,
      bookingStatus: true,
      paymentStatus: true,
      stripeSessionId: true,
      createdAt: true,
      updatedAt: true,
      totalAmountCHF: true,
      depositAmountCHF: true,
      restOnSiteCHF: true,
    },
  });

  return NextResponse.json({ booking });
}