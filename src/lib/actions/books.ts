"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/permissions";
import { notifyIfNewlyLowStock } from "@/lib/inventory";
import { logAudit } from "@/lib/audit";

type BookInput = {
  isbn: string;
  title: string;
  price: number;
  departmentId: string | null;
  stockQty: number;
  lowStockThreshold: number;
};

function validate(input: BookInput) {
  const isbn = input.isbn.trim();
  const title = input.title.trim();
  if (!isbn) throw new Error("ISBN을 입력하세요.");
  if (!title) throw new Error("제목을 입력하세요.");
  if (!Number.isFinite(input.price) || input.price < 0) {
    throw new Error("정가는 0 이상이어야 합니다.");
  }
  if (!Number.isFinite(input.stockQty) || input.stockQty < 0) {
    throw new Error("재고 수량은 0 이상이어야 합니다.");
  }
  if (!Number.isFinite(input.lowStockThreshold) || input.lowStockThreshold < 0) {
    throw new Error("재고 부족 임계값은 0 이상이어야 합니다.");
  }
  return { ...input, isbn, title };
}

export async function createBook(input: BookInput) {
  const me = await requireRole("ADMIN");
  const data = validate(input);

  const exists = await prisma.book.findUnique({ where: { isbn: data.isbn } });
  if (exists) throw new Error("이미 등록된 ISBN입니다.");

  const book = await prisma.book.create({ data });

  await notifyIfNewlyLowStock(book, null);
  await logAudit({
    actorId: me.id,
    action: "BOOK_CREATE",
    entityType: "Book",
    entityId: book.id,
    summary: `도서 등록: ${book.title} (${book.isbn})`,
    metadata: { isbn: book.isbn, price: book.price, stockQty: book.stockQty },
  });

  revalidatePath("/inventory");
  revalidatePath("/dashboard");
}

export async function updateBook(id: string, input: BookInput) {
  const me = await requireRole("ADMIN");
  const data = validate(input);

  const before = await prisma.book.findUniqueOrThrow({ where: { id } });
  const exists = await prisma.book.findFirst({
    where: { isbn: data.isbn, NOT: { id } },
  });
  if (exists) throw new Error("이미 등록된 ISBN입니다.");

  const after = await prisma.book.update({ where: { id }, data });

  await notifyIfNewlyLowStock(after, before);
  await logAudit({
    actorId: me.id,
    action: "BOOK_UPDATE",
    entityType: "Book",
    entityId: after.id,
    summary: `도서 수정: ${after.title} (${after.isbn})`,
    metadata: {
      before: { price: before.price, stockQty: before.stockQty, lowStockThreshold: before.lowStockThreshold },
      after: { price: after.price, stockQty: after.stockQty, lowStockThreshold: after.lowStockThreshold },
    },
  });

  revalidatePath("/inventory");
  revalidatePath("/dashboard");
}

export async function deleteBook(id: string) {
  const me = await requireRole("ADMIN");

  const shipmentCount = await prisma.shipment.count({ where: { bookId: id } });
  if (shipmentCount > 0) {
    throw new Error("출고 이력이 있는 도서는 삭제할 수 없습니다.");
  }

  const book = await prisma.book.findUniqueOrThrow({ where: { id } });
  await prisma.book.delete({ where: { id } });

  await logAudit({
    actorId: me.id,
    action: "BOOK_DELETE",
    entityType: "Book",
    entityId: id,
    summary: `도서 삭제: ${book.title} (${book.isbn})`,
  });

  revalidatePath("/inventory");
}
