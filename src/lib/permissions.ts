import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import type { Role } from "@/generated/prisma/enums";

const SHIPMENT_DEPARTMENT_NAME = "운영팀";

export async function requireUser() {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
  }
  return session.user;
}

export async function requireRole(...roles: Role[]) {
  const user = await requireUser();
  if (!roles.includes(user.role)) {
    redirect("/dashboard");
  }
  return user;
}

// 출고 등록/취소는 역할이 아니라 "운영팀" 소속 여부로 결정된다 (관리자는 항상 허용).
export async function canManageShipments(userId: string, role: Role) {
  if (role === "ADMIN") return true;
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { department: true },
  });
  return user?.department?.name === SHIPMENT_DEPARTMENT_NAME;
}

export async function requireShipmentManager() {
  const user = await requireUser();
  const allowed = await canManageShipments(user.id, user.role);
  if (!allowed) {
    redirect("/shipments");
  }
  return user;
}
