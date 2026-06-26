import { requireRole } from "@/lib/permissions";
import { prisma } from "@/lib/db";
import { UserSection } from "@/components/users/user-section";

export default async function UsersPage() {
  const me = await requireRole("ADMIN");

  const [users, departments] = await Promise.all([
    prisma.user.findMany({
      orderBy: { createdAt: "asc" },
      include: { department: { select: { id: true, name: true } } },
    }),
    prisma.department.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">사용자 관리</h1>
        <p className="text-sm text-muted-foreground">
          회원가입 없이 운영되므로, 로그인을 허용할 이메일 계정을 여기서 직접 등록·관리합니다.
        </p>
      </div>
      <UserSection users={users} departments={departments} currentUserId={me.id} />
    </div>
  );
}
