import { prisma } from "@/lib/db";

export function startOfLocalDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

// 로그인 성공 시(auth.ts) 및 출근 버튼에서 공통으로 사용하는 멱등 체크인 처리.
export async function ensureCheckIn(userId: string) {
  const workDate = startOfLocalDay(new Date());

  const existing = await prisma.attendanceRecord.findUnique({
    where: { userId_workDate: { userId, workDate } },
  });
  if (existing) return existing;

  return prisma.attendanceRecord.create({
    data: { userId, workDate, checkInAt: new Date() },
  });
}
