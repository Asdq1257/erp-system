import { prisma } from "@/lib/db";
import { notify } from "@/lib/notifications";

type BookSnapshot = {
  id: string;
  title: string;
  stockQty: number;
  lowStockThreshold: number;
  departmentId: string | null;
};

// 재고가 "정상 -> 부족" 상태로 새로 진입한 경우에만 알리고, 이미 부족한 상태가 유지되는 동안은
// 매 변경마다 중복 알림을 보내지 않는다.
export async function notifyIfNewlyLowStock(
  book: BookSnapshot,
  previous: { stockQty: number; lowStockThreshold: number } | null
) {
  const wasLow = previous ? previous.stockQty <= previous.lowStockThreshold : false;
  const isLow = book.stockQty <= book.lowStockThreshold;
  if (wasLow || !isLow) return;

  const recipients = new Set<string>();
  const admins = await prisma.user.findMany({ where: { role: "ADMIN" }, select: { id: true } });
  admins.forEach((admin) => recipients.add(admin.id));

  if (book.departmentId) {
    const department = await prisma.department.findUnique({
      where: { id: book.departmentId },
      select: { managerId: true },
    });
    if (department?.managerId) recipients.add(department.managerId);
  }

  await Promise.all(
    Array.from(recipients).map((userId) =>
      notify(
        userId,
        `[재고 부족] ${book.title}`,
        `현재 재고 ${book.stockQty}부 (기준 ${book.lowStockThreshold}부 이하)`,
        "/inventory"
      )
    )
  );
}
