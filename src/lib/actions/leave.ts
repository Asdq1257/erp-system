"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/permissions";
import { calculateLeaveDays, getLeaveBalance } from "@/lib/leave";
import { logAudit } from "@/lib/audit";
import { notify, notifyNextDecisionMaker } from "@/lib/notifications";
import { LEAVE_TYPE_LABEL } from "@/lib/labels";
import type { LeaveType } from "@/generated/prisma/enums";

function parseDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) throw new Error("날짜 형식이 올바르지 않습니다.");
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export async function requestLeave(input: {
  type: LeaveType;
  startDate: string;
  endDate: string;
  reason: string;
}) {
  const me = await requireUser();

  const startDate = parseDate(input.startDate);
  const endDate = parseDate(input.type === "HALF_DAY" ? input.startDate : input.endDate);

  if (endDate < startDate) {
    throw new Error("종료일은 시작일보다 빠를 수 없습니다.");
  }
  if (input.type === "HALF_DAY" && startDate.getTime() !== endDate.getTime()) {
    throw new Error("반차는 하루만 신청할 수 있습니다.");
  }

  const days = calculateLeaveDays(input.type, startDate, endDate);

  if (input.type === "ANNUAL" || input.type === "HALF_DAY") {
    const balance = await getLeaveBalance(me.id, startDate.getFullYear());
    if (days > balance.remaining) {
      throw new Error(`잔여 연차(${balance.remaining}일)보다 많은 휴가를 신청할 수 없습니다.`);
    }
  }

  const now = new Date();
  const data =
    me.role === "ADMIN"
      ? { status: "APPROVED" as const, finalActedById: me.id, finalActedAt: now }
      : me.role === "MANAGER"
        ? { status: "MANAGER_APPROVED" as const }
        : { status: "PENDING" as const };

  const created = await prisma.leaveRequest.create({
    data: {
      userId: me.id,
      type: input.type,
      startDate,
      endDate,
      days,
      reason: input.reason.trim() || null,
      ...data,
    },
  });

  const typeLabel = LEAVE_TYPE_LABEL[input.type];
  await notifyNextDecisionMaker({
    status: data.status,
    departmentId: me.departmentId,
    title: `[${typeLabel}] 휴가 신청`,
    body: `${me.name ?? me.email} · ${days}일`,
    link: "/leave",
  });
  await logAudit({
    actorId: me.id,
    action: "LEAVE_CREATE",
    entityType: "LeaveRequest",
    entityId: created.id,
    summary: `휴가 신청: ${typeLabel} ${days}일`,
  });

  revalidatePath("/leave");
  revalidatePath("/dashboard");
}

export async function cancelLeave(id: string) {
  const me = await requireUser();
  const request = await prisma.leaveRequest.findUniqueOrThrow({ where: { id } });

  if (request.userId !== me.id) throw new Error("본인이 신청한 휴가만 취소할 수 있습니다.");
  if (request.status === "APPROVED" || request.status === "REJECTED") {
    throw new Error("이미 처리가 끝난 휴가는 취소할 수 없습니다.");
  }

  await prisma.leaveRequest.delete({ where: { id } });

  await logAudit({
    actorId: me.id,
    action: "LEAVE_CANCEL",
    entityType: "LeaveRequest",
    entityId: id,
    summary: `휴가 신청 취소: ${LEAVE_TYPE_LABEL[request.type]} ${request.days}일`,
  });

  revalidatePath("/leave");
}

export async function decideLeave(
  id: string,
  action: "APPROVE" | "REJECT",
  note?: string
) {
  const me = await requireUser();
  const request = await prisma.leaveRequest.findUniqueOrThrow({
    where: { id },
    include: { user: true },
  });

  const now = new Date();
  let stage: "FINAL" | "MANAGER";

  if (me.role === "ADMIN") {
    if (request.status !== "PENDING" && request.status !== "MANAGER_APPROVED") {
      throw new Error("이미 처리된 휴가 신청입니다.");
    }
    stage = "FINAL";
    await prisma.leaveRequest.update({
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
      request.userId,
      action === "APPROVE"
        ? `[${LEAVE_TYPE_LABEL[request.type]}] 휴가가 최종 승인되었습니다`
        : `[${LEAVE_TYPE_LABEL[request.type]}] 휴가가 반려되었습니다`,
      `${request.days}일`,
      "/leave"
    );
  } else if (me.role === "MANAGER") {
    if (request.status !== "PENDING") {
      throw new Error("1차 승인 대기 상태가 아닙니다.");
    }
    if (request.user.departmentId !== me.departmentId) {
      throw new Error("소속 팀원의 휴가만 승인할 수 있습니다.");
    }
    stage = "MANAGER";
    await prisma.leaveRequest.update({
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
          notify(
            admin.id,
            `[${LEAVE_TYPE_LABEL[request.type]}] 휴가 최종 승인 대기`,
            `${request.user.name ?? request.user.email} · ${request.days}일`,
            "/leave"
          )
        )
      );
      await notify(
        request.userId,
        `[${LEAVE_TYPE_LABEL[request.type]}] 휴가가 1차 승인되었습니다`,
        `${request.days}일`,
        "/leave"
      );
    } else {
      await notify(
        request.userId,
        `[${LEAVE_TYPE_LABEL[request.type]}] 휴가가 반려되었습니다`,
        `${request.days}일`,
        "/leave"
      );
    }
  } else {
    throw new Error("휴가를 승인할 권한이 없습니다.");
  }

  await logAudit({
    actorId: me.id,
    action: "LEAVE_DECIDE",
    entityType: "LeaveRequest",
    entityId: id,
    summary: `휴가 ${action === "APPROVE" ? "승인" : "반려"}: ${request.user.name ?? request.user.email} · ${LEAVE_TYPE_LABEL[request.type]}`,
    metadata: { stage, action, note: note?.trim() || null },
  });

  revalidatePath("/leave");
  revalidatePath("/dashboard");
}
