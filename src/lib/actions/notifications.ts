"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/permissions";

export async function markNotificationRead(id: string) {
  const me = await requireUser();
  await prisma.notification.updateMany({
    where: { id, userId: me.id },
    data: { isRead: true },
  });
  revalidatePath("/", "layout");
}

export async function markAllNotificationsRead() {
  const me = await requireUser();
  await prisma.notification.updateMany({
    where: { userId: me.id, isRead: false },
    data: { isRead: true },
  });
  revalidatePath("/", "layout");
}
