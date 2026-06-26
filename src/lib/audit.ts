import { prisma } from "@/lib/db";

export type AuditAction =
  | "BOOK_CREATE"
  | "BOOK_UPDATE"
  | "BOOK_DELETE"
  | "SHIPMENT_CREATE"
  | "SHIPMENT_CANCEL"
  | "PARTNER_CREATE"
  | "PARTNER_UPDATE"
  | "PARTNER_DELETE"
  | "USER_CREATE"
  | "USER_UPDATE"
  | "USER_DELETE"
  | "DEPARTMENT_CREATE"
  | "DEPARTMENT_RENAME"
  | "DEPARTMENT_DELETE"
  | "DEPARTMENT_MANAGER_SET"
  | "APPROVAL_CREATE"
  | "APPROVAL_DECIDE"
  | "APPROVAL_RESUBMIT"
  | "LEAVE_CREATE"
  | "LEAVE_DECIDE"
  | "LEAVE_CANCEL";

// 추후 변경/삭제 기능 없이 기록만 추가하는 append-only 감사로그.
export async function logAudit(input: {
  actorId: string | null;
  action: AuditAction;
  entityType: string;
  entityId?: string | null;
  summary: string;
  metadata?: Record<string, unknown>;
}) {
  await prisma.auditLog.create({
    data: {
      actorId: input.actorId,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId ?? null,
      summary: input.summary,
      metadata: input.metadata ? JSON.stringify(input.metadata) : null,
    },
  });
}
