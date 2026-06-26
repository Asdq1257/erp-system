"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/permissions";
import { logAudit } from "@/lib/audit";

export async function createDepartment(name: string) {
  const me = await requireRole("ADMIN");
  const trimmed = name.trim();
  if (!trimmed) throw new Error("부서명을 입력하세요.");

  const exists = await prisma.department.findUnique({ where: { name: trimmed } });
  if (exists) throw new Error("이미 존재하는 부서명입니다.");

  const department = await prisma.department.create({ data: { name: trimmed } });

  await logAudit({
    actorId: me.id,
    action: "DEPARTMENT_CREATE",
    entityType: "Department",
    entityId: department.id,
    summary: `부서 추가: ${department.name}`,
  });

  revalidatePath("/settings");
}

export async function renameDepartment(id: string, name: string) {
  const me = await requireRole("ADMIN");
  const trimmed = name.trim();
  if (!trimmed) throw new Error("부서명을 입력하세요.");

  const before = await prisma.department.findUniqueOrThrow({ where: { id } });
  const exists = await prisma.department.findFirst({
    where: { name: trimmed, NOT: { id } },
  });
  if (exists) throw new Error("이미 존재하는 부서명입니다.");

  await prisma.department.update({ where: { id }, data: { name: trimmed } });

  await logAudit({
    actorId: me.id,
    action: "DEPARTMENT_RENAME",
    entityType: "Department",
    entityId: id,
    summary: `부서명 변경: ${before.name} → ${trimmed}`,
  });

  revalidatePath("/settings");
}

export async function deleteDepartment(id: string) {
  const me = await requireRole("ADMIN");

  const memberCount = await prisma.user.count({ where: { departmentId: id } });
  if (memberCount > 0) {
    throw new Error(
      "소속 직원이 있는 부서는 삭제할 수 없습니다. 먼저 다른 부서로 인원을 이동하세요."
    );
  }

  const department = await prisma.department.findUniqueOrThrow({ where: { id } });
  await prisma.department.delete({ where: { id } });

  await logAudit({
    actorId: me.id,
    action: "DEPARTMENT_DELETE",
    entityType: "Department",
    entityId: id,
    summary: `부서 삭제: ${department.name}`,
  });

  revalidatePath("/settings");
}

export async function setDepartmentManager(
  departmentId: string,
  userId: string | null
) {
  const me = await requireRole("ADMIN");

  const department = await prisma.department.findUniqueOrThrow({
    where: { id: departmentId },
    include: { manager: true },
  });

  if (userId) {
    const candidate = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
    if (candidate.departmentId !== departmentId) {
      throw new Error("해당 부서 소속 직원만 중간관리자로 지정할 수 있습니다.");
    }
  }

  await prisma.$transaction(async (tx) => {
    if (
      department.manager &&
      department.manager.id !== userId &&
      department.manager.role === "MANAGER"
    ) {
      // 교체된 이전 중간관리자는 일반 사용자 권한으로 환원
      await tx.user.update({
        where: { id: department.manager.id },
        data: { role: "USER" },
      });
    }

    await tx.department.update({
      where: { id: departmentId },
      data: { managerId: userId },
    });

    if (userId) {
      const newManager = await tx.user.findUniqueOrThrow({ where: { id: userId } });
      if (newManager.role === "USER") {
        await tx.user.update({ where: { id: userId }, data: { role: "MANAGER" } });
      }
    }
  });

  const newManagerUser = userId
    ? await prisma.user.findUnique({ where: { id: userId } })
    : null;
  await logAudit({
    actorId: me.id,
    action: "DEPARTMENT_MANAGER_SET",
    entityType: "Department",
    entityId: departmentId,
    summary: `${department.name} 중간관리자 지정: ${newManagerUser?.email ?? "미지정"}`,
  });

  revalidatePath("/settings");
  revalidatePath("/users");
}
