"use client";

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
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";

const salesTrendConfig: ChartConfig = {
  sales: { label: "매출", color: "#2563EB" },
};

const deptSalesConfig: ChartConfig = {
  sales: { label: "매출", color: "#2563EB" },
};

export function SalesTrendChart({ data }: { data: { month: string; sales: number }[] }) {
  return (
    <ChartContainer config={salesTrendConfig} className="h-[240px] w-full">
      <LineChart data={data} margin={{ top: 16, left: 8, right: 8 }}>
        <CartesianGrid vertical={false} strokeOpacity={0.4} />
        <XAxis
          dataKey="month"
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          tick={{ fontSize: 11, fontWeight: 600 }}
        />
        <YAxis
          tickLine={false}
          axisLine={false}
          tickFormatter={(v) => `${Number(v).toLocaleString()}만`}
          width={56}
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
  );
}

export function DeptSalesChart({ data }: { data: { dept: string; sales: number }[] }) {
  return (
    <ChartContainer config={deptSalesConfig} className="h-[240px] w-full">
      <BarChart
        data={data}
        margin={{ top: 24, left: 8, right: 8 }}
        barCategoryGap="38%"
      >
        <CartesianGrid vertical={false} strokeOpacity={0.4} />
        <XAxis
          dataKey="dept"
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          tick={{ fontSize: 11, fontWeight: 600 }}
        />
        <YAxis
          tickLine={false}
          axisLine={false}
          tickFormatter={(v) => `${Number(v).toLocaleString()}만`}
          width={56}
          tick={{ fontSize: 11 }}
        />
        <ChartTooltip content={<ChartTooltipContent />} />
        <Bar dataKey="sales" fill="var(--color-sales)" radius={6} maxBarSize={36}>
          <LabelList
            dataKey="sales"
            position="top"
            className="fill-muted-foreground text-[10px]"
          />
        </Bar>
      </BarChart>
    </ChartContainer>
  );
}
