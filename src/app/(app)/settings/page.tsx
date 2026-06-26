import { requireRole } from "@/lib/permissions";
import { prisma } from "@/lib/db";
import { DepartmentSection } from "@/components/settings/department-section";
import { AUDIT_ACTION_LABEL } from "@/lib/labels";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

function formatDateTime(date: Date) {
  return new Date(date).toLocaleString("ko-KR", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default async function SettingsPage() {
  await requireRole("ADMIN");

  const [departments, auditLogs] = await Promise.all([
    prisma.department.findMany({
      orderBy: { createdAt: "asc" },
      include: {
        manager: { select: { id: true, name: true, email: true } },
        users: {
          select: { id: true, name: true, email: true, role: true },
          orderBy: { name: "asc" },
        },
      },
    }),
    prisma.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 50,
      include: { actor: { select: { name: true, email: true } } },
    }),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">설정</h1>
        <p className="text-sm text-muted-foreground">
          회사 조직 구조와 부서별 중간관리자를 관리합니다.
        </p>
      </div>
      <DepartmentSection departments={departments} />

      <Card className="rounded-2xl">
        <CardHeader>
          <CardTitle>변경 이력 (감사로그)</CardTitle>
          <CardDescription>
            재고·출고·거래처·사용자·결재·휴가 등 주요 변경 작업의 최근 50건입니다. 수정·삭제할 수
            없는 기록입니다.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>시각</TableHead>
                <TableHead>처리자</TableHead>
                <TableHead>구분</TableHead>
                <TableHead>내용</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {auditLogs.map((log) => (
                <TableRow key={log.id}>
                  <TableCell className="text-muted-foreground">
                    {formatDateTime(log.createdAt)}
                  </TableCell>
                  <TableCell>{log.actor?.name ?? log.actor?.email ?? "시스템"}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{AUDIT_ACTION_LABEL[log.action] ?? log.action}</Badge>
                  </TableCell>
                  <TableCell className="font-medium">{log.summary}</TableCell>
                </TableRow>
              ))}
              {auditLogs.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-center text-muted-foreground">
                    변경 이력이 없습니다.
                  </TableCell>
                </TableRow>
              ) : null}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
