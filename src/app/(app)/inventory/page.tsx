import { requireUser } from "@/lib/permissions";
import { prisma } from "@/lib/db";
import { BookSection } from "@/components/inventory/book-section";

export default async function InventoryPage() {
  const user = await requireUser();

  const [books, departments] = await Promise.all([
    prisma.book.findMany({
      orderBy: { createdAt: "desc" },
      include: { department: { select: { id: true, name: true } } },
    }),
    prisma.department.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">재고 관리</h1>
        <p className="text-sm text-muted-foreground">
          도서별 재고 현황을 확인합니다.
        </p>
      </div>
      <BookSection
        books={books}
        departments={departments}
        canEdit={user.role === "ADMIN"}
      />
    </div>
  );
}
