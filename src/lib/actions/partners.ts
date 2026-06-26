"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/permissions";
import { logAudit } from "@/lib/audit";
import type { PartnerType } from "@/generated/prisma/enums";

type PartnerInput = {
  name: string;
  type: PartnerType;
  contactName: string;
  phone: string;
};

export async function createPartner(input: PartnerInput) {
  const me = await requireRole("ADMIN", "MANAGER");

  const name = input.name.trim();
  if (!name) throw new Error("거래처명을 입력하세요.");

  const partner = await prisma.partner.create({
    data: {
      name,
      type: input.type,
      contactName: input.contactName.trim() || null,
      phone: input.phone.trim() || null,
    },
  });

  await logAudit({
    actorId: me.id,
    action: "PARTNER_CREATE",
    entityType: "Partner",
    entityId: partner.id,
    summary: `거래처 등록: ${partner.name}`,
  });

  revalidatePath("/partners");
}

export async function updatePartner(id: string, input: PartnerInput) {
  const me = await requireRole("ADMIN", "MANAGER");

  const name = input.name.trim();
  if (!name) throw new Error("거래처명을 입력하세요.");

  const partner = await prisma.partner.update({
    where: { id },
    data: {
      name,
      type: input.type,
      contactName: input.contactName.trim() || null,
      phone: input.phone.trim() || null,
    },
  });

  await logAudit({
    actorId: me.id,
    action: "PARTNER_UPDATE",
    entityType: "Partner",
    entityId: partner.id,
    summary: `거래처 수정: ${partner.name}`,
  });

  revalidatePath("/partners");
}

export async function deletePartner(id: string) {
  const me = await requireRole("ADMIN", "MANAGER");

  const shipmentCount = await prisma.shipment.count({ where: { partnerId: id } });
  if (shipmentCount > 0) {
    throw new Error("출고 이력이 있는 거래처는 삭제할 수 없습니다.");
  }

  const partner = await prisma.partner.findUniqueOrThrow({ where: { id } });
  await prisma.partner.delete({ where: { id } });

  await logAudit({
    actorId: me.id,
    action: "PARTNER_DELETE",
    entityType: "Partner",
    entityId: id,
    summary: `거래처 삭제: ${partner.name}`,
  });

  revalidatePath("/partners");
}
