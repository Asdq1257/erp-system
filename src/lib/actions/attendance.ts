"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/permissions";
import { ensureCheckIn, startOfLocalDay } from "@/lib/attendance";

export async function checkInAction() {
  const user = await requireUser();
  await ensureCheckIn(user.id);
  revalidatePath("/attendance");
  revalidatePath("/dashboard");
}

export async function checkOutAction() {
  const user = await requireUser();
  const record = await ensureCheckIn(user.id);

  if (record.checkOutAt) {
    throw new Error("이미 퇴근 처리되었습니다.");
  }

  await prisma.attendanceRecord.update({
    where: { userId_workDate: { userId: user.id, workDate: startOfLocalDay(new Date()) } },
    data: { checkOutAt: new Date() },
  });

  revalidatePath("/attendance");
  revalidatePath("/dashboard");
}
