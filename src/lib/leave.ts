import { prisma } from "@/lib/db";
import type { LeaveType } from "@/generated/prisma/enums";

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function calculateLeaveDays(type: LeaveType, startDate: Date, endDate: Date) {
  if (type === "HALF_DAY") return 0.5;
  const diff = Math.round((endDate.getTime() - startDate.getTime()) / MS_PER_DAY);
  return diff + 1;
}

// 연차에서 차감되는 휴가 유형(반려된 건은 제외하고 신청~승인 단계 모두 "예약"으로 간주해 차감)
const LEAVE_BALANCE_TYPES: LeaveType[] = ["ANNUAL", "HALF_DAY"];

export async function getLeaveBalance(userId: string, year = new Date().getFullYear()) {
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: { annualLeaveDays: true },
  });

  const requests = await prisma.leaveRequest.findMany({
    where: {
      userId,
      type: { in: LEAVE_BALANCE_TYPES },
      status: { not: "REJECTED" },
      startDate: { gte: new Date(year, 0, 1), lt: new Date(year + 1, 0, 1) },
    },
    select: { days: true },
  });

  const used = requests.reduce((sum, r) => sum + r.days, 0);

  return {
    granted: user.annualLeaveDays,
    used,
    remaining: user.annualLeaveDays - used,
  };
}
