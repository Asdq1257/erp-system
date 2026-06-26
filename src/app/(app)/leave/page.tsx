import { requireUser } from "@/lib/permissions";
import { prisma } from "@/lib/db";
import { getLeaveBalance } from "@/lib/leave";
import { LEAVE_STATUS_LABEL, LEAVE_TYPE_LABEL } from "@/lib/labels";
import {
  LeaveRequestDialog,
  CancelLeaveButton,
  LeaveDecisionButtons,
} from "@/components/leave/leave-client";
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
import type { LeaveStatus, LeaveType } from "@/generated/prisma/enums";

const STATUS_BADGE: Record<LeaveStatus, "outline" | "default" | "success" | "destructive"> = {
  PENDING: "outline",
  MANAGER_APPROVED: "default",
  APPROVED: "success",
  REJECTED: "destructive",
};

type LeaveWithUser = {
  id: string;
  type: LeaveType;
  startDate: Date;
  endDate: Date;
  days: number;
  status: LeaveStatus;
  user: { id: string; name: string | null; email: string };
};

function formatDate(date: Date) {
  return new Date(date).toLocaleDateString("ko-KR", { month: "2-digit", day: "2-digit" });
}

export default async function LeavePage() {
  const me = await requireUser();

  const [balance, myRequests] = await Promise.all([
    getLeaveBalance(me.id),
    prisma.leaveRequest.findMany({
      where: { userId: me.id },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const teamPending =
    me.role === "MANAGER" && me.departmentId
      ? await prisma.leaveRequest.findMany({
          where: { status: "PENDING", user: { departmentId: me.departmentId, id: { not: me.id } } },
          include: { user: { select: { id: true, name: true, email: true } } },
          orderBy: { createdAt: "asc" },
        })
      : [];

  let finalQueue: LeaveWithUser[] = [];
  let stats: { onLeaveToday: number; pendingTotal: number } | null = null;
  if (me.role === "ADMIN") {
    const today = new Date();
    const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const [queue, onLeaveToday] = await Promise.all([
      prisma.leaveRequest.findMany({
        where: { status: { in: ["PENDING", "MANAGER_APPROVED"] } },
        include: { user: { select: { id: true, name: true, email: true } } },
        orderBy: { createdAt: "asc" },
      }),
      prisma.leaveRequest.count({
        where: {
          status: "APPROVED",
          startDate: { lte: startOfToday },
          endDate: { gte: startOfToday },
        },
      }),
    ]);
    finalQueue = queue;
    stats = { onLeaveToday, pendingTotal: queue.length };
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">휴가 관리</h1>
        <p className="text-sm text-muted-foreground">휴가 신청 및 승인 현황을 관리합니다.</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="rounded-2xl transition-shadow hover:shadow-md">
          <CardContent className="flex flex-col gap-0.5 px-5 py-4">
            <span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
              올해 부여 연차
            </span>
            <span className="text-[32px] font-extrabold leading-tight tracking-tight">{balance.granted}일</span>
          </CardContent>
        </Card>
        <Card className="rounded-2xl transition-shadow hover:shadow-md">
          <CardContent className="flex flex-col gap-0.5 px-5 py-4">
            <span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
              사용(신청 포함)
            </span>
            <span className="text-[32px] font-extrabold leading-tight tracking-tight">{balance.used}일</span>
          </CardContent>
        </Card>
        <Card className="rounded-2xl transition-shadow hover:shadow-md">
          <CardContent className="flex flex-col gap-0.5 px-5 py-4">
            <span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
              잔여 연차
            </span>
            <span className="text-[32px] font-extrabold leading-tight tracking-tight text-primary">
              {balance.remaining}일
            </span>
          </CardContent>
        </Card>
      </div>

      <Card className="rounded-2xl">
        <CardHeader className="flex-row items-center justify-between gap-4 space-y-0">
          <div>
            <CardTitle>나의 휴가 신청</CardTitle>
            <CardDescription>신청 내역과 처리 상태입니다.</CardDescription>
          </div>
          <LeaveRequestDialog />
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>유형</TableHead>
                <TableHead>기간</TableHead>
                <TableHead className="text-right">일수</TableHead>
                <TableHead>상태</TableHead>
                <TableHead className="w-16" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {myRequests.map((req) => (
                <TableRow key={req.id}>
                  <TableCell>{LEAVE_TYPE_LABEL[req.type]}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {formatDate(req.startDate)} ~ {formatDate(req.endDate)}
                  </TableCell>
                  <TableCell className="text-right">{req.days}일</TableCell>
                  <TableCell>
                    <Badge variant={STATUS_BADGE[req.status]}>{LEAVE_STATUS_LABEL[req.status]}</Badge>
                  </TableCell>
                  <TableCell>
                    {req.status === "PENDING" || req.status === "MANAGER_APPROVED" ? (
                      <CancelLeaveButton id={req.id} />
                    ) : null}
                  </TableCell>
                </TableRow>
              ))}
              {myRequests.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-muted-foreground">
                    신청한 휴가가 없습니다.
                  </TableCell>
                </TableRow>
              ) : null}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {me.role === "MANAGER" ? (
        <Card className="rounded-2xl">
          <CardHeader>
            <CardTitle>팀원 휴가 1차 승인</CardTitle>
            <CardDescription>승인 시 대표 최종 승인 대기로 전환됩니다.</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>신청자</TableHead>
                  <TableHead>유형</TableHead>
                  <TableHead>기간</TableHead>
                  <TableHead className="text-right">일수</TableHead>
                  <TableHead className="w-40" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {teamPending.map((req) => (
                  <TableRow key={req.id}>
                    <TableCell>{req.user.name ?? req.user.email}</TableCell>
                    <TableCell>{LEAVE_TYPE_LABEL[req.type]}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {formatDate(req.startDate)} ~ {formatDate(req.endDate)}
                    </TableCell>
                    <TableCell className="text-right">{req.days}일</TableCell>
                    <TableCell>
                      <LeaveDecisionButtons id={req.id} />
                    </TableCell>
                  </TableRow>
                ))}
                {teamPending.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center text-muted-foreground">
                      1차 승인 대기 중인 휴가가 없습니다.
                    </TableCell>
                  </TableRow>
                ) : null}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      ) : null}

      {stats ? (
        <>
          <Card className="rounded-2xl">
            <CardHeader>
              <CardTitle>최종 승인 대기</CardTitle>
              <CardDescription>전사 휴가 승인 대기 목록입니다.</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>신청자</TableHead>
                    <TableHead>유형</TableHead>
                    <TableHead>기간</TableHead>
                    <TableHead className="text-right">일수</TableHead>
                    <TableHead>상태</TableHead>
                    <TableHead className="w-40" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {finalQueue.map((req) => (
                    <TableRow key={req.id}>
                      <TableCell>{req.user.name ?? req.user.email}</TableCell>
                      <TableCell>{LEAVE_TYPE_LABEL[req.type]}</TableCell>
                      <TableCell className="text-muted-foreground">
                        {formatDate(req.startDate)} ~ {formatDate(req.endDate)}
                      </TableCell>
                      <TableCell className="text-right">{req.days}일</TableCell>
                      <TableCell>
                        <Badge variant={STATUS_BADGE[req.status]}>
                          {LEAVE_STATUS_LABEL[req.status]}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <LeaveDecisionButtons id={req.id} />
                      </TableCell>
                    </TableRow>
                  ))}
                  {finalQueue.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center text-muted-foreground">
                        승인 대기 중인 휴가가 없습니다.
                      </TableCell>
                    </TableRow>
                  ) : null}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <Card className="rounded-2xl">
            <CardHeader>
              <CardTitle>전사 휴가 통계</CardTitle>
            </CardHeader>
            <CardContent className="flex gap-10 px-5 pb-5">
              <div className="flex flex-col gap-0.5">
                <span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                  오늘 휴가 중
                </span>
                <span className="text-[28px] font-extrabold leading-tight tracking-tight">{stats.onLeaveToday}명</span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                  승인 대기
                </span>
                <span className="text-[28px] font-extrabold leading-tight tracking-tight">{stats.pendingTotal}건</span>
              </div>
            </CardContent>
          </Card>
        </>
      ) : null}
    </div>
  );
}
