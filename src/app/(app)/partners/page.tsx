import { requireUser } from "@/lib/permissions";
import { prisma } from "@/lib/db";
import { PartnerSection } from "@/components/partners/partner-section";

export default async function PartnersPage() {
  const user = await requireUser();

  const partners = await prisma.partner.findMany({
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">거래처 관리</h1>
        <p className="text-sm text-muted-foreground">
          서점·총판 등 거래처 정보를 관리합니다.
        </p>
      </div>
      <PartnerSection
        partners={partners}
        canEdit={user.role === "ADMIN" || user.role === "MANAGER"}
      />
    </div>
  );
}
