import { canManageShipments, requireUser } from "@/lib/permissions";
import { prisma } from "@/lib/db";
import { ShipmentSection } from "@/components/shipments/shipment-section";

export default async function ShipmentsPage() {
  const user = await requireUser();
  const canManage = await canManageShipments(user.id, user.role);

  const [shipments, books, partners] = await Promise.all([
    prisma.shipment.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
      include: {
        book: { select: { id: true, isbn: true, title: true } },
        partner: { select: { id: true, name: true } },
        createdBy: { select: { id: true, name: true, email: true } },
      },
    }),
    prisma.book.findMany({
      orderBy: { title: "asc" },
      select: { id: true, isbn: true, title: true, price: true, stockQty: true },
    }),
    prisma.partner.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true, type: true },
    }),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">출고 관리</h1>
        <p className="text-sm text-muted-foreground">
          출고 등록 시 재고가 자동으로 차감되고 매출에 즉시 반영됩니다.
        </p>
      </div>
      <ShipmentSection
        shipments={shipments}
        books={books}
        partners={partners}
        canManage={canManage}
      />
    </div>
  );
}
