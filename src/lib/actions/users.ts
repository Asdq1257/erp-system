"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/permissions";
import { logAudit } from "@/lib/audit";
import type { Role } from "@/generated/prisma/enums";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function createUser(input: {
  email: string;
  name: string;
  role: Role;
  departmentId: string | null;
}) {
  const me = await requireRole("ADMIN");

  const email = input.email.trim().toLowerCase();
  if (!EMAIL_RE.test(email)) throw new Error("올바른 이메일 형식이 아닙니다.");

  const exists = await prisma.user.findUnique({ where: { email } });
  if (exists) throw new Error("이미 등록된 이메일입니다.");

  const user = await prisma.user.create({
    data: {
      email,
      name: input.name.trim() || null,
      role: input.role,
      departmentId: input.departmentId,
    },
  });

  await logAudit({
    actorId: me.id,
    action: "USER_CREATE",
    entityType: "User",
    entityId: user.id,
    summary: `사용자 등록: ${user.email} (${user.role})`,
  });

  revalidatePath("/users");
}

export async function updateUser(
  id: string,
  input: { name: string; role: Role; departmentId: string | null; isActive: boolean }
) {
  const me = await requireRole("ADMIN");

  if (me.id === id && input.role !== "ADMIN") {
    throw new Error("본인의 관리자 권한은 해제할 수 없습니다.");
  }
  if (me.id === id && !input.isActive) {
    throw new Error("본인 계정은 비활성화할 수 없습니다.");
  }

  const target = await prisma.user.findUniqueOrThrow({
    where: { id },
    include: { managedDepartment: true },
  });

  if (target.role === "ADMIN" && input.role !== "ADMIN") {
    const adminCount = await prisma.user.count({ where: { role: "ADMIN" } });
    if (adminCount <= 1) {
      throw new Error("마지막 관리자 계정의 권한은 변경할 수 없습니다.");
    }
  }

  await prisma.$transaction(async (tx) => {
    if (target.managedDepartment) {
      const stillEligible =
        input.role === "MANAGER" && input.departmentId === target.managedDepartment.id;
      if (!stillEligible) {
        await tx.department.update({
          where: { id: target.managedDepartment.id },
          data: { managerId: null },
        });
      }
    }

    await tx.user.update({
      where: { id },
      data: {
        name: input.name.trim() || null,
        role: input.role,
        departmentId: input.departmentId,
        isActive: input.isActive,
      },
    });
  });

  await logAudit({
    actorId: me.id,
    action: "USER_UPDATE",
    entityType: "User",
    entityId: id,
    summary: `사용자 수정: ${target.email}`,
    metadata: {
      before: { role: target.role, departmentId: target.departmentId, isActive: target.isActive },
      after: { role: input.role, departmentId: input.departmentId, isActive: input.isActive },
    },
  });

  revalidatePath("/users");
  revalidatePath("/settings");
}

export async function deleteUser(id: string) {
  const me = await requireRole("ADMIN");
  if (me.id === id) throw new Error("본인 계정은 삭제할 수 없습니다.");

  const target = await prisma.user.findUniqueOrThrow({ where: { id } });
  if (target.role === "ADMIN") {
    const adminCount = await prisma.user.count({ where: { role: "ADMIN" } });
    if (adminCount <= 1) throw new Error("마지막 관리자 계정은 삭제할 수 없습니다.");
  }

  await prisma.user.delete({ where: { id } });

  await logAudit({
    actorId: me.id,
    action: "USER_DELETE",
    entityType: "User",
    entityId: id,
    summary: `사용자 삭제: ${target.email}`,
  });

  revalidatePath("/users");
  revalidatePath("/settings");
}
