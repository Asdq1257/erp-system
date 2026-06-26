import type { LucideIcon } from "lucide-react";
import {
  LayoutDashboard,
  Boxes,
  Truck,
  Building2,
  BarChart3,
  Clock,
  CalendarDays,
  FileCheck2,
  Users,
  Settings,
} from "lucide-react";
import type { Role } from "@/generated/prisma/enums";

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  roles: Role[];
};

// DESIGN.md 7장 "메뉴 구조 및 권한별 노출" 표 기준
export const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "대시보드", icon: LayoutDashboard, roles: ["ADMIN", "MANAGER", "USER"] },
  { href: "/inventory", label: "재고 관리", icon: Boxes, roles: ["ADMIN", "MANAGER", "USER"] },
  { href: "/shipments", label: "출고 관리", icon: Truck, roles: ["ADMIN", "MANAGER", "USER"] },
  { href: "/partners", label: "거래처 관리", icon: Building2, roles: ["ADMIN", "MANAGER", "USER"] },
  { href: "/sales", label: "매출 분석", icon: BarChart3, roles: ["ADMIN", "MANAGER"] },
  { href: "/attendance", label: "근태 관리", icon: Clock, roles: ["ADMIN", "MANAGER", "USER"] },
  { href: "/leave", label: "휴가 관리", icon: CalendarDays, roles: ["ADMIN", "MANAGER", "USER"] },
  { href: "/approvals", label: "전자결재", icon: FileCheck2, roles: ["ADMIN", "MANAGER", "USER"] },
  { href: "/users", label: "사용자 관리", icon: Users, roles: ["ADMIN"] },
  { href: "/settings", label: "설정", icon: Settings, roles: ["ADMIN"] },
];

export const ROLE_LABEL: Record<Role, string> = {
  ADMIN: "관리자",
  MANAGER: "중간관리자",
  USER: "사용자",
};
