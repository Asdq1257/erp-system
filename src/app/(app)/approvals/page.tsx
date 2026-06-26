import { requireUser } from "@/lib/permissions";
import { prisma } from "@/lib/db";
import { APPROVAL_STATUS_LABEL, APPROVAL_TYPE_LABEL } from "@/lib/labels";
import {
  CreateApprovalDialog,
  ResubmitDialog,
  ApprovalDecisionButtons,
} from "@/components/approvals/approval-client";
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
import type { ApprovalStatus } from "@/generated/prisma/enums";

const STATUS_BADGE: Record<ApprovalStatus, "outline" | "default" | "success" | "destructive"> = {
  PENDING: "outline",
  MANAGER_APPROVED: "default",
  APPROVED: "success",
  REJECTED: "destructive",
};

function formatDate(date: Date) {
  return new Date(date).toLocaleDateString("ko-KR", { month: "2-digit", day: "2-digit" });
}

export default async function ApprovalsPage() {
  const me = await requireUser();

  const [myRequests, books] = await Promise.all([
    prisma.approvalRequest.findMany({
      where: { requesterId: me.id },
      orderBy: { createdAt: "desc" },
      include: { revision: { select: { id: true } }, book: { select: { title: true } } },
    }),
    prisma.book.findMany({ orderBy: { title: "asc" }, select: { id: true, title: true } }),
  ]);

  const teamPending =
    me.role === "MANAGER" && me.departmentId
      ? await prisma.approvalRequest.findMany({
          where: { status: "PENDING", departmentId: me.departmentId, requesterId: { not: me.id } },
          include: { requester: { select: { id: true, name: true, email: true } } },
          orderBy: { createdAt: "asc" },
        })
      : [];

  type RequestWithRequester = {
    id: string;
    type: (typeof myRequests)[number]["type"];
    title: string;
    status: ApprovalStatus;
    createdAt: Date;
    requester: { id: string; name: string | null; email: string };
    department?: { name: string } | null;
    book?: { title: string } | null;
  };

  let finalQueue: RequestWithRequester[] = [];
  let history: RequestWithRequester[] = [];
  if (me.role === "ADMIN") {
    const [queue, all] = await Promise.all([
      prisma.approvalRequest.findMany({
        where: { status: { in: ["PENDING", "MANAGER_APPROVED"] } },
        include: { requester: { select: { id: true, name: true, email: true } } },
        orderBy: { createdAt: "asc" },
      }),
      prisma.approvalRequest.findMany({
        orderBy: { createdAt: "desc" },
        take: 50,
        include: {
          requester: { select: { id: true, name: true, email: true } },
          department: { select: { name: true } },
          book: { select: { title: true } },
        },
      }),
    ]);
    finalQueue = queue;
    history = all;
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">전자결재</h1>
        <p className="text-sm text-muted-foreground">
          기획 승인, 선계약금 승인, 파기 승인을 처리합니다.
        </p>
      </div>

      <Card className="rounded-2xl">
        <CardHeader className="flex-row items-center justify-between gap-4 space-y-0">
          <div>
            <CardTitle>나의 결재 기안함</CardTitle>
            <CardDescription>기안한 결재의 처리 상태입니다.</CardDescription>
          </div>
          <CreateApprovalDialog books={books} />
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>유형</TableHead>
                <TableHead>제목</TableHead>
                <TableHead>도서</TableHead>
                <TableHead>상태</TableHead>
                <TableHead className="text-right">기안일</TableHead>
                <TableHead className="w-28" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {myRequests.map((req) => (
                <TableRow key={req.id}>
                  <TableCell>{APPROVAL_TYPE_LABEL[req.type]}</TableCell>
                  <TableCell className="font-medium">{req.title}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {req.book?.title ?? "-"}
                  </TableCell>
                  <TableCell>
                    <Badge variant={STATUS_BADGE[req.status]}>
                      {APPROVAL_STATUS_LABEL[req.status]}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right text-muted-foreground">
                    {formatDate(req.createdAt)}
                  </TableCell>
                  <TableCell>
                    {req.status === "REJECTED" && !req.revision ? (
                      <ResubmitDialog
                        original={{
                          id: req.id,
                          type: req.type,
                          title: req.title,
                          content: req.content,
                          amount: req.amount,
                          contractPartner: req.contractPartner,
                          bookId: req.bookId,
                        }}
                        books={books}
                      />
                    ) : null}
                  </TableCell>
                </TableRow>
              ))}
              {myRequests.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-muted-foreground">
                    기안한 결재가 없습니다.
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
            <CardTitle>팀 결재 1차 승인</CardTitle>
            <CardDescription>승인 시 대표 최종 승인 대기로 전환됩니다.</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>기안자</TableHead>
                  <TableHead>유형</TableHead>
                  <TableHead>제목</TableHead>
                  <TableHead className="w-40" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {teamPending.map((req) => (
                  <TableRow key={req.id}>
                    <TableCell>{req.requester.name ?? req.requester.email}</TableCell>
                    <TableCell>{APPROVAL_TYPE_LABEL[req.type]}</TableCell>
                    <TableCell className="font-medium">{req.title}</TableCell>
                    <TableCell>
                      <ApprovalDecisionButtons id={req.id} />
                    </TableCell>
                  </TableRow>
                ))}
                {teamPending.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center text-muted-foreground">
                      1차 승인 대기 중인 결재가 없습니다.
                    </TableCell>
                  </TableRow>
                ) : null}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      ) : null}

      {me.role === "ADMIN" ? (
        <>
          <Card className="rounded-2xl">
            <CardHeader>
              <CardTitle>최종 승인 대기</CardTitle>
              <CardDescription>전사 결재 승인 대기 목록입니다.</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>기안자</TableHead>
                    <TableHead>유형</TableHead>
                    <TableHead>제목</TableHead>
                    <TableHead>상태</TableHead>
                    <TableHead className="w-40" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {finalQueue.map((req) => (
                    <TableRow key={req.id}>
                      <TableCell>{req.requester.name ?? req.requester.email}</TableCell>
                      <TableCell>{APPROVAL_TYPE_LABEL[req.type]}</TableCell>
                      <TableCell className="font-medium">{req.title}</TableCell>
                      <TableCell>
                        <Badge variant={STATUS_BADGE[req.status]}>
                          {APPROVAL_STATUS_LABEL[req.status]}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <ApprovalDecisionButtons id={req.id} />
                      </TableCell>
                    </TableRow>
                  ))}
                  {finalQueue.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center text-muted-foreground">
                        승인 대기 중인 결재가 없습니다.
                      </TableCell>
                    </TableRow>
                  ) : null}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <Card className="rounded-2xl">
            <CardHeader>
              <CardTitle>결재 이력</CardTitle>
              <CardDescription>최근 50건의 전사 결재 이력입니다.</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>기안자</TableHead>
                    <TableHead>부서</TableHead>
                    <TableHead>도서</TableHead>
                    <TableHead>유형</TableHead>
                    <TableHead>제목</TableHead>
                    <TableHead>상태</TableHead>
                    <TableHead className="text-right">기안일</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {history.map((req) => (
                    <TableRow key={req.id}>
                      <TableCell>{req.requester.name ?? req.requester.email}</TableCell>
                      <TableCell className="text-muted-foreground">
                        {req.department?.name ?? "-"}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {req.book?.title ?? "-"}
                      </TableCell>
                      <TableCell>{APPROVAL_TYPE_LABEL[req.type]}</TableCell>
                      <TableCell className="font-medium">{req.title}</TableCell>
                      <TableCell>
                        <Badge variant={STATUS_BADGE[req.status]}>
                          {APPROVAL_STATUS_LABEL[req.status]}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right text-muted-foreground">
                        {formatDate(req.createdAt)}
                      </TableCell>
                    </TableRow>
                  ))}
                  {history.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center text-muted-foreground">
                        결재 이력이 없습니다.
                      </TableCell>
                    </TableRow>
                  ) : null}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </>
      ) : null}
    </div>
  );
}
