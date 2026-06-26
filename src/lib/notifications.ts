import { prisma } from "@/lib/db";

export async function notify(userId: string, title: string, body?: string, link?: string) {
  await prisma.notification.create({ data: { userId, title, body, link } });
}

type DecisionStatus = "PENDING" | "MANAGER_APPROVED" | "APPROVED" | "REJECTED";

// "기안자 → 소속 중간관리자 → 대표" 결재라인을 공유하는 모든 모듈(전자결재, 휴가 등)에서
// 재사용하는 공용 알림 라우팅: 1차 승인 대기는 소속 부서 중간관리자에게, 중간관리자가 없거나
// 이미 1차를 통과한 건은 대표(관리자)에게 알린다.
export async function notifyNextDecisionMaker(input: {
  status: DecisionStatus;
  departmentId: string | null;
  title: string;
  body: string;
  link: string;
}) {
  if (input.status === "PENDING" && input.departmentId) {
    const dept = await prisma.department.findUnique({ where: { id: input.departmentId } });
    if (dept?.managerId) {
      await notify(dept.managerId, input.title, input.body, input.link);
      return;
    }
  }
  if (input.status === "PENDING" || input.status === "MANAGER_APPROVED") {
    const admins = await prisma.user.findMany({ where: { role: "ADMIN" } });
    await Promise.all(
      admins.map((admin) => notify(admin.id, input.title, input.body, input.link))
    );
  }
}
