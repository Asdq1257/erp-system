import {
  TrendingUp,
  PackageX,
  FileClock,
  Users as UsersIcon,
  CalendarOff,
  Wallet,
} from "lucide-react";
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
import { requireUser } from "@/lib/permissions";
import { prisma } from "@/lib/db";
import { SalesTrendChart, DeptSalesChart } from "@/components/dashboard-charts";

// 전자결재 모듈이 아직 구현되지 않아 해당 KPI만 샘플 데이터를 사용합니다.
const APPROVAL_KPI = {
  label: "결재 대기",
  value: "0건",
  helper: "전자결재 모듈 준비 중",
  icon: FileClock,
} as const;

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}
function startOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

export default async function DashboardPage() {
  const user = await requireUser();
  const firstName = user.name ?? user.email;

  const now = new Date();
  const todayStart = startOfDay(now);
  const monthStart = startOfMonth(now);
  const sixMonthsAgoStart = startOfMonth(
    new Date(now.getFullYear(), now.getMonth() - 5, 1)
  );

  const [books, recentShipments, trendShipments, activeUserCount, checkedInToday, onLeaveToday] =
    await Promise.all([
      prisma.book.findMany({ select: { stockQty: true, lowStockThreshold: true } }),
      prisma.shipment.findMany({
        orderBy: { createdAt: "desc" },
        take: 5,
        include: {
          book: { select: { title: true } },
          partner: { select: { name: true } },
        },
      }),
      prisma.shipment.findMany({
        where: { status: "COMPLETED", createdAt: { gte: sixMonthsAgoStart } },
        select: {
          totalAmount: true,
          createdAt: true,
          book: { select: { department: { select: { name: true } } } },
        },
      }),
      prisma.user.count({ where: { isActive: true } }),
      prisma.attendanceRecord.count({
        where: { workDate: todayStart, checkInAt: { not: null } },
      }),
      prisma.leaveRequest.count({
        where: { status: "APPROVED", startDate: { lte: todayStart }, endDate: { gte: todayStart } },
      }),
    ]);

  const lowStockCount = books.filter((b) => b.stockQty <= b.lowStockThreshold).length;

  const todayTotal = trendShipments
    .filter((s) => s.createdAt >= todayStart)
    .reduce((sum, s) => sum + s.totalAmount, 0);
  const monthTotal = trendShipments
    .filter((s) => s.createdAt >= monthStart)
    .reduce((sum, s) => sum + s.totalAmount, 0);

  const monthBuckets = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1);
    return { key: `${d.getFullYear()}-${d.getMonth()}`, label: `${d.getMonth() + 1}월` };
  });
  const trendMap = new Map(monthBuckets.map((b) => [b.key, 0]));
  for (const s of trendShipments) {
    const key = `${s.createdAt.getFullYear()}-${s.createdAt.getMonth()}`;
    if (trendMap.has(key)) trendMap.set(key, (trendMap.get(key) ?? 0) + s.totalAmount);
  }
  const salesTrend = monthBuckets.map((b) => ({
    month: b.label,
    sales: Math.round((trendMap.get(b.key) ?? 0) / 10000),
  }));

  const deptMap = new Map<string, number>();
  for (const s of trendShipments) {
    if (s.createdAt < monthStart) continue;
    const name = s.book.department?.name ?? "기타";
    deptMap.set(name, (deptMap.get(name) ?? 0) + s.totalAmount);
  }
  const deptSales = Array.from(deptMap.entries()).map(([dept, sales]) => ({
    dept,
    sales: Math.round(sales / 10000),
  }));

  const kpis = [
    {
      label: "오늘 매출",
      value: `${todayTotal.toLocaleString()}원`,
      helper: "출고 등록 기준 (취소 제외)",
      icon: Wallet,
    },
    {
      label: "이번달 매출",
      value: `${monthTotal.toLocaleString()}원`,
      helper: `${now.getMonth() + 1}월 누계`,
      icon: TrendingUp,
    },
    {
      label: "재고 부족 도서",
      value: `${lowStockCount}종`,
      helper: "임계 수량 이하",
      icon: PackageX,
    },
    APPROVAL_KPI,
    {
      label: "오늘 출근",
      value: `${checkedInToday} / ${activeUserCount}명`,
      helper: "활성 계정 기준",
      icon: UsersIcon,
    },
    {
      label: "휴가 중",
      value: `${onLeaveToday}명`,
      helper: "오늘 기준 승인된 휴가",
      icon: CalendarOff,
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">대시보드</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          {firstName}님, 오늘의 회사 현황을 확인하세요.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {kpis.map((kpi) => (
          <Card key={kpi.label} className="rounded-2xl transition-shadow hover:shadow-md">
            <CardContent className="flex items-center justify-between gap-3 px-5 py-4">
              <div className="flex min-w-0 flex-col gap-1">
                <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                  {kpi.label}
                </span>
                <span className="text-3xl font-bold leading-none tracking-tight tabular-nums">{kpi.value}</span>
                <span className="text-xs font-normal text-muted-foreground">{kpi.helper}</span>
              </div>
              <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary/10">
                <kpi.icon className="size-5 text-primary" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="rounded-2xl">
          <CardHeader>
            <CardTitle>매출 추이</CardTitle>
            <CardDescription>최근 6개월 매출 (단위: 만원)</CardDescription>
          </CardHeader>
          <CardContent>
            <SalesTrendChart data={salesTrend} />
          </CardContent>
        </Card>

        <Card className="rounded-2xl">
          <CardHeader>
            <CardTitle>부서별 매출 비중</CardTitle>
            <CardDescription>이번달 편집부별 매출 (단위: 만원)</CardDescription>
          </CardHeader>
          <CardContent>
            <DeptSalesChart data={deptSales} />
          </CardContent>
        </Card>
      </div>

      <Card className="rounded-2xl">
        <CardHeader>
          <CardTitle>최근 출고 내역</CardTitle>
          <CardDescription>가장 최근에 등록된 출고 5건입니다.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>거래처</TableHead>
                <TableHead>도서</TableHead>
                <TableHead className="text-right">수량</TableHead>
                <TableHead className="text-right">금액</TableHead>
                <TableHead>상태</TableHead>
                <TableHead className="text-right">일시</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {recentShipments.map((shipment) => (
                <TableRow key={shipment.id}>
                  <TableCell>{shipment.partner.name}</TableCell>
                  <TableCell className="font-medium">{shipment.book.title}</TableCell>
                  <TableCell className="text-right tabular-nums text-muted-foreground">
                    {shipment.quantity.toLocaleString()}부
                  </TableCell>
                  <TableCell className="text-right font-medium tabular-nums">
                    {shipment.totalAmount.toLocaleString()}원
                  </TableCell>
                  <TableCell>
                    <Badge variant={shipment.status === "COMPLETED" ? "success" : "destructive"}>
                      {shipment.status === "COMPLETED" ? "완료" : "취소됨"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right text-muted-foreground">
                    {new Date(shipment.createdAt).toLocaleDateString("ko-KR")}
                  </TableCell>
                </TableRow>
              ))}
              {recentShipments.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-muted-foreground">
                    출고 내역이 없습니다.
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
