"use client";

import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  Line,
  LineChart,
  XAxis,
  YAxis,
} from "recharts";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { Wallet, BarChart3, Package, Store, Building2 } from "lucide-react";

type ShipmentRow = {
  id: string;
  bookId: string;
  partnerId: string;
  totalAmount: number;
  quantity: number;
  createdAt: string;
  book: { title: string; departmentId: string | null };
  partner: { name: string };
};

type DeptOption = { id: string; name: string };
type BookOption = { id: string; title: string; isbn: string };
type ViewMode = "monthly" | "daily" | "dept" | "book";

const VIEW_MODE_LABEL: Record<ViewMode, string> = {
  monthly: "월별",
  daily: "일별",
  dept: "부서별",
  book: "도서별",
};

const TABLE_COL_LABEL: Record<ViewMode, string> = {
  monthly: "월",
  daily: "일자",
  dept: "부서",
  book: "도서",
};

const chartConfig: ChartConfig = {
  sales: { label: "매출(만원)", color: "#2563EB" },
};

function KpiCard({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: string;
  icon: React.ComponentType<{ className?: string }>;
}) {
  return (
    <Card className="rounded-2xl transition-shadow hover:shadow-md">
      <CardContent className="flex items-center justify-between gap-3 px-5 py-4">
        <div className="flex min-w-0 flex-col gap-1">
          <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
            {label}
          </span>
          <span className="text-3xl font-bold leading-none tracking-tight tabular-nums">{value}</span>
        </div>
        <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary/10">
          <Icon className="size-5 text-primary" />
        </div>
      </CardContent>
    </Card>
  );
}

function Top5List({
  title,
  icon: Icon,
  items,
}: {
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  items: { name: string; sales: number }[];
}) {
  return (
    <Card className="rounded-2xl">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-sm font-semibold">
          <Icon className="size-4 text-primary" />
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="pb-4">
        {items.length === 0 ? (
          <p className="py-4 text-center text-sm text-muted-foreground">데이터 없음</p>
        ) : (
          <div className="flex flex-col gap-2.5">
            {items.map((item, i) => (
              <div key={i} className="flex items-center gap-2.5">
                <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[10px] font-bold text-primary">
                  {i + 1}
                </span>
                <span className="flex-1 truncate text-sm font-medium">{item.name}</span>
                <span className="text-xs font-semibold tabular-nums">
                  {Math.round(item.sales / 10000).toLocaleString()}만원
                </span>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function SalesClient({
  shipments,
  departments,
  books,
  defaultStartDate,
  defaultEndDate,
}: {
  shipments: ShipmentRow[];
  departments: DeptOption[];
  books: BookOption[];
  defaultStartDate: string;
  defaultEndDate: string;
}) {
  const [viewMode, setViewMode] = useState<ViewMode>("monthly");
  const [startDate, setStartDate] = useState(defaultStartDate);
  const [endDate, setEndDate] = useState(defaultEndDate);
  const [deptFilter, setDeptFilter] = useState("all");
  const [bookFilter, setBookFilter] = useState("all");

  const filtered = useMemo(() => {
    const start = new Date(startDate);
    const end = new Date(endDate);
    end.setHours(23, 59, 59, 999);
    return shipments.filter((s) => {
      const d = new Date(s.createdAt);
      if (d < start || d > end) return false;
      if (deptFilter !== "all" && s.book.departmentId !== deptFilter) return false;
      if (bookFilter !== "all" && s.bookId !== bookFilter) return false;
      return true;
    });
  }, [shipments, startDate, endDate, deptFilter, bookFilter]);

  const kpi = useMemo(
    () => ({
      totalSales: filtered.reduce((sum, s) => sum + s.totalAmount, 0),
      totalQty: filtered.reduce((sum, s) => sum + s.quantity, 0),
      count: filtered.length,
      partners: new Set(filtered.map((s) => s.partnerId)).size,
    }),
    [filtered]
  );

  const { chartData, tableData } = useMemo(() => {
    type Bucket = { sales: number; qty: number; count: number };
    const map = new Map<string, Bucket>();

    for (const s of filtered) {
      let key: string;
      if (viewMode === "daily") {
        key = new Date(s.createdAt).toISOString().slice(0, 10);
      } else if (viewMode === "monthly") {
        const d = new Date(s.createdAt);
        key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      } else if (viewMode === "dept") {
        key = s.book.departmentId ?? "__none__";
      } else {
        key = s.bookId;
      }
      const prev = map.get(key) ?? { sales: 0, qty: 0, count: 0 };
      map.set(key, {
        sales: prev.sales + s.totalAmount,
        qty: prev.qty + s.quantity,
        count: prev.count + 1,
      });
    }

    const deptName = (id: string) =>
      departments.find((d) => d.id === id)?.name ?? "기타";
    const bookTitle = (id: string) =>
      books.find((b) => b.id === id)?.title ?? "-";

    const toLabel = (key: string): string => {
      if (viewMode === "daily") return key.slice(5);
      if (viewMode === "monthly") {
        const [year, month] = key.split("-");
        return `${year}년 ${parseInt(month)}월`;
      }
      if (viewMode === "dept") {
        return key === "__none__" ? "기타" : deptName(key);
      }
      return bookTitle(key);
    };

    const entries = Array.from(map.entries());
    entries.sort(([a], [b]) => {
      if (viewMode === "daily" || viewMode === "monthly") return a.localeCompare(b);
      return (map.get(b)?.sales ?? 0) - (map.get(a)?.sales ?? 0);
    });

    const chartData = entries.map(([key, v]) => ({
      label: toLabel(key),
      sales: Math.round(v.sales / 10000),
    }));

    const tableData = entries.map(([key, v]) => ({
      label: toLabel(key),
      sales: v.sales,
      qty: v.qty,
      count: v.count,
    }));

    return { chartData, tableData };
  }, [filtered, viewMode, departments, books]);

  const { deptTop5, partnerTop5 } = useMemo(() => {
    const deptMap = new Map<string, { name: string; sales: number }>();
    const partnerMap = new Map<string, { name: string; sales: number }>();

    for (const s of filtered) {
      const dId = s.book.departmentId ?? "__none__";
      const dName =
        dId === "__none__"
          ? "기타"
          : (departments.find((d) => d.id === dId)?.name ?? "기타");
      const dp = deptMap.get(dId) ?? { name: dName, sales: 0 };
      deptMap.set(dId, { name: dName, sales: dp.sales + s.totalAmount });

      const pp = partnerMap.get(s.partnerId) ?? { name: s.partner.name, sales: 0 };
      partnerMap.set(s.partnerId, {
        name: s.partner.name,
        sales: pp.sales + s.totalAmount,
      });
    }

    const deptTop5 = [...deptMap.values()]
      .sort((a, b) => b.sales - a.sales)
      .slice(0, 5);
    const partnerTop5 = [...partnerMap.values()]
      .sort((a, b) => b.sales - a.sales)
      .slice(0, 5);

    return { deptTop5, partnerTop5 };
  }, [filtered, departments]);

  const isTimeSeries = viewMode === "daily" || viewMode === "monthly";

  return (
    <div className="flex flex-col gap-5">
      {/* KPI */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <KpiCard
          label="기간 총매출"
          value={`${kpi.totalSales.toLocaleString()}원`}
          icon={Wallet}
        />
        <KpiCard
          label="출고 건수"
          value={`${kpi.count.toLocaleString()}건`}
          icon={BarChart3}
        />
        <KpiCard
          label="출고 부수"
          value={`${kpi.totalQty.toLocaleString()}부`}
          icon={Package}
        />
        <KpiCard
          label="거래처 수"
          value={`${kpi.partners.toLocaleString()}개`}
          icon={Store}
        />
      </div>

      {/* Filters */}
      <Card className="rounded-2xl">
        <CardContent className="flex flex-wrap items-end gap-4 py-4">
          <div className="flex flex-col gap-1.5">
            <Label className="text-xs font-medium">시작일</Label>
            <Input
              type="date"
              className="w-36"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label className="text-xs font-medium">종료일</Label>
            <Input
              type="date"
              className="w-36"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label className="text-xs font-medium">부서</Label>
            <Select
              value={deptFilter}
              onValueChange={(v) => setDeptFilter(v ?? "all")}
              items={[
                { value: "all", label: "전체 부서" },
                ...departments.map((d) => ({ value: d.id, label: d.name })),
              ]}
            >
              <SelectTrigger className="w-36">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">전체 부서</SelectItem>
                {departments.map((d) => (
                  <SelectItem key={d.id} value={d.id}>
                    {d.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label className="text-xs font-medium">도서</Label>
            <Select
              value={bookFilter}
              onValueChange={(v) => setBookFilter(v ?? "all")}
              items={[
                { value: "all", label: "전체 도서" },
                ...books.map((b) => ({ value: b.id, label: b.title })),
              ]}
            >
              <SelectTrigger className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">전체 도서</SelectItem>
                {books.map((b) => (
                  <SelectItem key={b.id} value={b.id}>
                    {b.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Chart */}
      <Card className="rounded-2xl">
        <CardHeader className="flex-row items-center justify-between gap-4 space-y-0">
          <div>
            <CardTitle>매출 차트</CardTitle>
            <CardDescription>단위: 만원 · 최근 12개월 데이터 기준</CardDescription>
          </div>
          <Tabs value={viewMode} onValueChange={(v) => setViewMode(v as ViewMode)}>
            <TabsList>
              {(["monthly", "daily", "dept", "book"] as const).map((mode) => (
                <TabsTrigger key={mode} value={mode}>
                  {VIEW_MODE_LABEL[mode]}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </CardHeader>
        <CardContent>
          {chartData.length === 0 ? (
            <div className="flex h-[240px] items-center justify-center text-sm text-muted-foreground">
              해당 기간에 출고 데이터가 없습니다.
            </div>
          ) : isTimeSeries ? (
            <ChartContainer config={chartConfig} className="h-[240px] w-full">
              <LineChart data={chartData} margin={{ top: 16, left: 8, right: 8 }}>
                <CartesianGrid vertical={false} strokeOpacity={0.4} />
                <XAxis
                  dataKey="label"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                  tick={{ fontSize: 11, fontWeight: 600 }}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v) => `${Number(v).toLocaleString()}만`}
                  width={64}
                  tick={{ fontSize: 11 }}
                />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Line
                  type="monotone"
                  dataKey="sales"
                  stroke="var(--color-sales)"
                  strokeWidth={2}
                  dot={{ r: 3, fill: "#2563EB" }}
                  activeDot={{ r: 5 }}
                />
              </LineChart>
            </ChartContainer>
          ) : (
            <ChartContainer config={chartConfig} className="h-[240px] w-full">
              <BarChart
                data={chartData}
                margin={{ top: 24, left: 8, right: 8, bottom: 8 }}
                barCategoryGap="38%"
              >
                <CartesianGrid vertical={false} strokeOpacity={0.4} />
                <XAxis
                  dataKey="label"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                  interval={0}
                  tick={{ fontSize: 11, fontWeight: 700, fill: "#374151" }}
                  tickFormatter={(v: string) =>
                    v.length > 8 ? `${v.slice(0, 7)}…` : v
                  }
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v) => `${Number(v).toLocaleString()}만`}
                  width={64}
                  tick={{ fontSize: 11 }}
                />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Bar dataKey="sales" fill="var(--color-sales)" radius={6} maxBarSize={36}>
                  <LabelList
                    dataKey="sales"
                    position="top"
                    style={{ fontSize: 11, fontWeight: 700, fill: "#374151" }}
                  />
                </Bar>
              </BarChart>
            </ChartContainer>
          )}
        </CardContent>
      </Card>

      {/* Bottom: Table + TOP5 */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <Card className="rounded-2xl">
            <CardHeader>
              <CardTitle>매출 내역</CardTitle>
              <CardDescription>
                {VIEW_MODE_LABEL[viewMode]} 집계 · {tableData.length}개 항목
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{TABLE_COL_LABEL[viewMode]}</TableHead>
                    <TableHead className="text-right">매출</TableHead>
                    <TableHead className="text-right">출고 부수</TableHead>
                    <TableHead className="text-right">출고 건수</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {tableData.map((row, i) => (
                    <TableRow key={i}>
                      <TableCell className="font-medium">{row.label}</TableCell>
                      <TableCell className="text-right font-semibold text-primary">
                        {row.sales.toLocaleString()}원
                      </TableCell>
                      <TableCell className="text-right text-muted-foreground">
                        {row.qty.toLocaleString()}부
                      </TableCell>
                      <TableCell className="text-right text-muted-foreground">
                        {row.count.toLocaleString()}건
                      </TableCell>
                    </TableRow>
                  ))}
                  {tableData.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={4}
                        className="py-8 text-center text-muted-foreground"
                      >
                        해당 기간에 출고 데이터가 없습니다.
                      </TableCell>
                    </TableRow>
                  ) : null}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>

        <div className="flex flex-col gap-5 lg:col-span-5">
          <Top5List title="부서별 매출 TOP 5" icon={Building2} items={deptTop5} />
          <Top5List title="거래처별 매출 TOP 5" icon={Store} items={partnerTop5} />
        </div>
      </div>
    </div>
  );
}
