"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireShipmentManager } from "@/lib/permissions";
import { notifyIfNewlyLowStock } from "@/lib/inventory";
import { logAudit } from "@/lib/audit";

export async function createShipment(input: {
  bookId: string;
  partnerId: string;
  quantity: number;
  unitPrice: number;
}) {
  const me = await requireShipmentManager();

  if (!Number.isFinite(input.quantity) || input.quantity <= 0) {
    throw new Error("수량은 1 이상이어야 합니다.");
  }
  if (!Number.isFinite(input.unitPrice) || input.unitPrice < 0) {
    throw new Error("공급가는 0 이상이어야 합니다.");
  }

  const { bookBefore, bookAfter, shipment } = await prisma.$transaction(async (tx) => {
    const bookBefore = await tx.book.findUniqueOrThrow({ where: { id: input.bookId } });
    if (bookBefore.stockQty < input.quantity) {
      throw new Error(`재고가 부족합니다. (현재 재고: ${bookBefore.stockQty}부)`);
    }

    const bookAfter = await tx.book.update({
      where: { id: input.bookId },
      data: { stockQty: { decrement: input.quantity } },
    });

    const shipment = await tx.shipment.create({
      data: {
        bookId: input.bookId,
        partnerId: input.partnerId,
        quantity: input.quantity,
        unitPrice: input.unitPrice,
        totalAmount: input.quantity * input.unitPrice,
        createdById: me.id,
      },
    });

    return { bookBefore, bookAfter, shipment };
  });

  // 트랜잭션이 끝난 뒤에 별도 쿼리(알림 발송, 감사로그)를 실행해 SQLite 쓰기 잠금 충돌을 피한다.
  await notifyIfNewlyLowStock(bookAfter, bookBefore);
  await logAudit({
    actorId: me.id,
    action: "SHIPMENT_CREATE",
    entityType: "Shipment",
    entityId: shipment.id,
    summary: `출고 등록: ${bookAfter.title} ${shipment.quantity}부 (${shipment.totalAmount.toLocaleString()}원)`,
    metadata: { bookId: bookAfter.id, partnerId: input.partnerId, quantity: shipment.quantity, unitPrice: shipment.unitPrice },
  });

  revalidatePath("/shipments");
  revalidatePath("/inventory");
  revalidatePath("/dashboard");
}

export async function cancelShipment(id: string) {
  const me = await requireShipmentManager();

  const { book, shipment } = await prisma.$transaction(async (tx) => {
    const shipment = await tx.shipment.findUniqueOrThrow({ where: { id } });
    if (shipment.status === "CANCELLED") {
      throw new Error("이미 취소된 출고입니다.");
    }

    const book = await tx.book.update({
      where: { id: shipment.bookId },
      data: { stockQty: { increment: shipment.quantity } },
    });

    const updated = await tx.shipment.update({
      where: { id },
      data: { status: "CANCELLED", cancelledAt: new Date() },
    });

    return { book, shipment: updated };
  });

  await logAudit({
    actorId: me.id,
    action: "SHIPMENT_CANCEL",
    entityType: "Shipment",
    entityId: shipment.id,
    summary: `출고 취소: ${book.title} ${shipment.quantity}부`,
    metadata: { bookId: book.id, quantity: shipment.quantity },
  });

  revalidatePath("/shipments");
  revalidatePath("/inventory");
  revalidatePath("/dashboard");
}
