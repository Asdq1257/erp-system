import { requireRole } from "@/lib/permissions";
import { prisma } from "@/lib/db";
import { SalesClient } from "@/components/sales/sales-client";

function formatDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export default async function SalesPage() {
  await requireRole("ADMIN", "MANAGER");

  const now = new Date();
  const twelveMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 11, 1);

  const defaultStartDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`;
  const defaultEndDate = formatDate(new Date(now.getFullYear(), now.getMonth() + 1, 0));

  const [shipments, departments, books] = await Promise.all([
    prisma.shipment.findMany({
      where: {
        status: "COMPLETED",
        createdAt: { gte: twelveMonthsAgo },
      },
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        bookId: true,
        partnerId: true,
        totalAmount: true,
        quantity: true,
        createdAt: true,
        book: { select: { title: true, departmentId: true } },
        partner: { select: { name: true } },
      },
    }),
    prisma.department.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
    prisma.book.findMany({
      orderBy: { title: "asc" },
      select: { id: true, title: true, isbn: true },
    }),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">매출 분석</h1>
        <p className="text-sm text-muted-foreground">
          출고 데이터 기반 실시간 매출 집계입니다.
        </p>
      </div>
      <SalesClient
        shipments={shipments.map((s) => ({
          ...s,
          createdAt: s.createdAt.toISOString(),
        }))}
        departments={departments}
        books={books}
        defaultStartDate={defaultStartDate}
        defaultEndDate={defaultEndDate}
      />
    </div>
  );
}
