"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/permissions";
import { notify, notifyNextDecisionMaker } from "@/lib/notifications";
import { logAudit } from "@/lib/audit";
import { APPROVAL_TYPE_LABEL } from "@/lib/labels";
import type { ApprovalStatus, ApprovalType, Role } from "@/generated/prisma/enums";

type ApprovalInput = {
  title: string;
  content: string;
  amount?: number | null;
  contractPartner?: string | null;
  bookId?: string | null;
};

function determineInitialStatus(role: Role, actorId: string) {
  const now = new Date();
  if (role === "ADMIN") {
    return { status: "APPROVED" as const, finalActedById: actorId, finalActedAt: now };
  }
  if (role === "MANAGER") {
    return { status: "MANAGER_APPROVED" as const };
  }
  return { status: "PENDING" as const };
}

function validateInput(type: ApprovalType, input: ApprovalInput) {
  const title = input.title.trim();
  const content = input.content.trim();
  if (!title) throw new Error("제목을 입력하세요.");
  if (!content) throw new Error("내용을 입력하세요.");
  if (type === "CONTRACT_DEPOSIT" && (!input.amount || input.amount <= 0)) {
    throw new Error("선계약금 금액을 입력하세요.");
  }
  return { title, content };
}

async function notifyNextApprover(request: {
  type: ApprovalType;
  title: string;
  departmentId: string | null;
}, status: ApprovalStatus) {
  const typeLabel = APPROVAL_TYPE_LABEL[request.type];
  await notifyNextDecisionMaker({
    status,
    departmentId: request.departmentId,
    title: `[${typeLabel}] 결재 요청`,
    body: request.title,
    link: "/approvals",
  });
}

export async function createApprovalRequest(input: ApprovalInput & { type: ApprovalType }) {
  const me = await requireUser();
  const { title, content } = validateInput(input.type, input);
  const statusData = determineInitialStatus(me.role, me.id);

  const created = await prisma.approvalRequest.create({
    data: {
      type: input.type,
      title,
      content,
      amount: input.type === "CONTRACT_DEPOSIT" ? input.amount : null,
      contractPartner:
        input.type === "CONTRACT_DEPOSIT" ? input.contractPartner?.trim() || null : null,
      bookId: input.bookId || null,
      requesterId: me.id,
      departmentId: me.departmentId,
      ...statusData,
    },
  });

  await notifyNextApprover(created, statusData.status);
  await logAudit({
    actorId: me.id,
    action: "APPROVAL_CREATE",
    entityType: "ApprovalRequest",
    entityId: created.id,
    summary: `결재 기안: [${APPROVAL_TYPE_LABEL[input.type]}] ${title}`,
  });

  revalidatePath("/approvals");
  revalidatePath("/dashboard");
}

export async function resubmitApproval(originalId: string, input: ApprovalInput) {
  const me = await requireUser();
  const original = await prisma.approvalRequest.findUniqueOrThrow({
    where: { id: originalId },
    include: { revision: true },
  });

  if (original.requesterId !== me.id) {
    throw new Error("본인이 기안한 결재만 재기안할 수 있습니다.");
  }
  if (original.status !== "REJECTED") {
    throw new Error("반려된 결재만 재기안할 수 있습니다.");
  }
  if (original.revision) {
    throw new Error("이미 재기안되었습니다.");
  }

  const { title, content } = validateInput(original.type, input);
  const statusData = determineInitialStatus(me.role, me.id);

  const created = await prisma.approvalRequest.create({
    data: {
      type: original.type,
      title,
      content,
      amount: original.type === "CONTRACT_DEPOSIT" ? input.amount : null,
      contractPartner:
        original.type === "CONTRACT_DEPOSIT" ? input.contractPartner?.trim() || null : null,
      bookId: input.bookId || null,
      requesterId: me.id,
      departmentId: me.departmentId,
      parentId: original.id,
      ...statusData,
    },
  });

  await notifyNextApprover(created, statusData.status);
  await logAudit({
    actorId: me.id,
    action: "APPROVAL_RESUBMIT",
    entityType: "ApprovalRequest",
    entityId: created.id,
    summary: `결재 재기안: [${APPROVAL_TYPE_LABEL[original.type]}] ${title} (원본: ${original.id})`,
  });

  revalidatePath("/approvals");
  revalidatePath("/dashboard");
}

export async function decideApproval(id: string, action: "APPROVE" | "REJECT", note?: string) {
  const me = await requireUser();
  const request = await prisma.approvalRequest.findUniqueOrThrow({ where: { id } });
  const now = new Date();
  const typeLabel = APPROVAL_TYPE_LABEL[request.type];

  if (me.role === "ADMIN") {
    if (request.status !== "PENDING" && request.status !== "MANAGER_APPROVED") {
      throw new Error("이미 처리된 결재입니다.");
    }

    await prisma.approvalRequest.update({
      where: { id },
      data:
        action === "APPROVE"
          ? { status: "APPROVED", finalActedById: me.id, finalActedAt: now }
          : {
              status: "REJECTED",
              finalActedById: me.id,
              finalActedAt: now,
              rejectionReason: note?.trim() || null,
            },
    });

    await notify(
      request.requesterId,
      action === "APPROVE" ? `[${typeLabel}] 최종 승인되었습니다` : `[${typeLabel}] 반려되었습니다`,
      request.title,
      "/approvals"
    );
    await logAudit({
      actorId: me.id,
      action: "APPROVAL_DECIDE",
      entityType: "ApprovalRequest",
      entityId: id,
      summary: `결재 ${action === "APPROVE" ? "최종 승인" : "반려"}: [${typeLabel}] ${request.title}`,
      metadata: { stage: "FINAL", action, note: note?.trim() || null },
    });
  } else if (me.role === "MANAGER") {
    if (request.status !== "PENDING") {
      throw new Error("1차 승인 대기 상태가 아닙니다.");
    }
    if (request.departmentId !== me.departmentId) {
      throw new Error("소속 팀의 결재만 승인할 수 있습니다.");
    }

    await prisma.approvalRequest.update({
      where: { id },
      data:
        action === "APPROVE"
          ? { status: "MANAGER_APPROVED", managerActedById: me.id, managerActedAt: now }
          : {
              status: "REJECTED",
              managerActedById: me.id,
              managerActedAt: now,
              rejectionReason: note?.trim() || null,
            },
    });

    if (action === "APPROVE") {
      const admins = await prisma.user.findMany({ where: { role: "ADMIN" } });
      await Promise.all(
        admins.map((admin) =>
          notify(admin.id, `[${typeLabel}] 최종 승인 대기`, request.title, "/approvals")
        )
      );
      await notify(request.requesterId, `[${typeLabel}] 1차 승인되었습니다`, request.title, "/approvals");
    } else {
      await notify(request.requesterId, `[${typeLabel}] 반려되었습니다`, request.title, "/approvals");
    }
    await logAudit({
      actorId: me.id,
      action: "APPROVAL_DECIDE",
      entityType: "ApprovalRequest",
      entityId: id,
      summary: `결재 ${action === "APPROVE" ? "1차 승인" : "반려"}: [${typeLabel}] ${request.title}`,
      metadata: { stage: "MANAGER", action, note: note?.trim() || null },
    });
  } else {
    throw new Error("결재 권한이 없습니다.");
  }

  revalidatePath("/approvals");
  revalidatePath("/dashboard");
}
