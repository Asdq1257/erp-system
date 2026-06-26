import { requireUser } from "@/lib/permissions";
import { prisma } from "@/lib/db";
import { startOfLocalDay } from "@/lib/attendance";
import { AttendanceActions } from "@/components/attendance/attendance-actions";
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

function formatDate(date: Date) {
  return new Date(date).toLocaleDateString("ko-KR", {
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
  });
}
function formatTime(date: Date | null) {
  if (!date) return "-";
  return new Date(date).toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit" });
}

export default async function AttendancePage() {
  const user = await requireUser();
  const today = startOfLocalDay(new Date());

  const [todayRecord, history] = await Promise.all([
    prisma.attendanceRecord.findUnique({
      where: { userId_workDate: { userId: user.id, workDate: today } },
    }),
    prisma.attendanceRecord.findMany({
      where: { userId: user.id },
      orderBy: { workDate: "desc" },
      take: 14,
    }),
  ]);

  let team: { id: string; name: string | null; email: string; record: { checkInAt: Date | null; checkOutAt: Date | null } | null }[] = [];
  if (user.role === "MANAGER" && user.departmentId) {
    const members = await prisma.user.findMany({
      where: { departmentId: user.departmentId, id: { not: user.id } },
      orderBy: { name: "asc" },
      select: { id: true, name: true, email: true },
    });
    const records = await prisma.attendanceRecord.findMany({
      where: { userId: { in: members.map((m) => m.id) }, workDate: today },
    });
    const recordMap = new Map(records.map((r) => [r.userId, r]));
    team = members.map((m) => ({ ...m, record: recordMap.get(m.id) ?? null }));
  }

  let companyStats: {
    totalActive: number;
    checkedInToday: number;
    byDepartment: { name: string; checkedIn: number; total: number }[];
  } | null = null;
  if (user.role === "ADMIN") {
    const [activeUsers, todayRecords, departments] = await Promise.all([
      prisma.user.findMany({
        where: { isActive: true },
        select: { id: true, departmentId: true },
      }),
      prisma.attendanceRecord.findMany({ where: { workDate: today } }),
      prisma.department.findMany({ select: { id: true, name: true } }),
    ]);
    const checkedInIds = new Set(todayRecords.filter((r) => r.checkInAt).map((r) => r.userId));
    const byDepartment = departments.map((dept) => {
      const members = activeUsers.filter((u) => u.departmentId === dept.id);
      return {
        name: dept.name,
        total: members.length,
        checkedIn: members.filter((m) => checkedInIds.has(m.id)).length,
      };
    });
    companyStats = {
      totalActive: activeUsers.length,
      checkedInToday: activeUsers.filter((u) => checkedInIds.has(u.id)).length,
      byDepartment,
    };
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">근태 관리</h1>
        <p className="text-sm text-muted-foreground">출퇴근 기록을 확인합니다.</p>
      </div>

      <Card className="rounded-2xl">
        <CardHeader>
          <CardTitle>오늘 근태</CardTitle>
          <CardDescription>{formatDate(today)}</CardDescription>
        </CardHeader>
        <CardContent>
          <AttendanceActions
            checkInAt={todayRecord?.checkInAt ?? null}
            checkOutAt={todayRecord?.checkOutAt ?? null}
          />
        </CardContent>
      </Card>

      <Card className="rounded-2xl">
        <CardHeader>
          <CardTitle>나의 근태 이력</CardTitle>
          <CardDescription>최근 14일 출퇴근 기록입니다.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>날짜</TableHead>
                <TableHead>출근</TableHead>
                <TableHead>퇴근</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {history.map((record) => (
                <TableRow key={record.id}>
                  <TableCell>{formatDate(record.workDate)}</TableCell>
                  <TableCell>{formatTime(record.checkInAt)}</TableCell>
                  <TableCell>{formatTime(record.checkOutAt)}</TableCell>
                </TableRow>
              ))}
              {history.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={3} className="text-center text-muted-foreground">
                    근태 이력이 없습니다.
                  </TableCell>
                </TableRow>
              ) : null}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {user.role === "MANAGER" ? (
        <Card className="rounded-2xl">
          <CardHeader>
            <CardTitle>소속 팀원 근태</CardTitle>
            <CardDescription>오늘 팀원들의 출퇴근 현황입니다.</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>이름</TableHead>
                  <TableHead>출근</TableHead>
                  <TableHead>퇴근</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {team.map((member) => (
                  <TableRow key={member.id}>
                    <TableCell>{member.name ?? member.email}</TableCell>
                    <TableCell>
                      {member.record?.checkInAt ? (
                        <Badge variant="success">{formatTime(member.record.checkInAt)}</Badge>
                      ) : (
                        <Badge variant="outline">미출근</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      {member.record?.checkOutAt ? (
                        <Badge variant="success">{formatTime(member.record.checkOutAt)}</Badge>
                      ) : (
                        <Badge variant="outline">-</Badge>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
                {team.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={3} className="text-center text-muted-foreground">
                      소속 팀원이 없습니다.
                    </TableCell>
                  </TableRow>
                ) : null}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      ) : null}

      {companyStats ? (
        <Card className="rounded-2xl">
          <CardHeader>
            <CardTitle>전사 근태 현황</CardTitle>
            <CardDescription>
              오늘 출근{" "}
              <span className="font-bold text-foreground">
                {companyStats.checkedInToday}
              </span>{" "}
              / {companyStats.totalActive}명
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>부서</TableHead>
                  <TableHead className="text-right">출근 인원</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {companyStats.byDepartment.map((dept) => (
                  <TableRow key={dept.name}>
                    <TableCell>{dept.name}</TableCell>
                    <TableCell className="text-right">
                      {dept.checkedIn} / {dept.total}명
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
