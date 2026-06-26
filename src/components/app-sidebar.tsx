"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { NAV_ITEMS, ROLE_LABEL } from "@/lib/nav-items";
import { cn } from "@/lib/utils";
import type { Role } from "@/generated/prisma/enums";

type CurrentUser = {
  name?: string | null;
  email?: string | null;
  image?: string | null;
  role: Role;
};

export function AppSidebar({ user }: { user: CurrentUser }) {
  const pathname = usePathname();
  const items = NAV_ITEMS.filter((item) => item.roles.includes(user.role));
  const displayName = user.name ?? user.email ?? "사용자";

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <div className="flex items-center gap-2.5 px-2 py-2">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-[11px] font-bold tracking-tight text-primary-foreground shadow-sm">
            ERP
          </div>
          <div className="flex flex-col group-data-[collapsible=icon]:hidden">
            <span className="text-[13px] font-semibold tracking-tight">출판사 ERP</span>
            <span className="text-[11px] font-normal text-muted-foreground">
              관리자 시스템
            </span>
          </div>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarMenu>
          {items.map((item) => {
            const isActive =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <SidebarMenuItem key={item.href} className="relative">
                <SidebarMenuButton
                  isActive={isActive}
                  tooltip={item.label}
                  render={
                    <Link href={item.href}>
                      <item.icon
                        className={cn("size-4 shrink-0", isActive && "text-primary")}
                      />
                      <span
                        className={cn(
                          "text-[13px]",
                          isActive
                            ? "font-semibold text-primary"
                            : "font-normal text-muted-foreground"
                        )}
                      >
                        {item.label}
                      </span>
                    </Link>
                  }
                />
              </SidebarMenuItem>
            );
          })}
        </SidebarMenu>
      </SidebarContent>
      <SidebarFooter>
        <div className="flex items-center gap-2.5 px-2 py-2">
          <Avatar className="size-8 shrink-0 ring-2 ring-primary/20">
            <AvatarImage src={user.image ?? undefined} alt={displayName} />
            <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
              {displayName.slice(0, 1)}
            </AvatarFallback>
          </Avatar>
          <div className="flex min-w-0 flex-col group-data-[collapsible=icon]:hidden">
            <span className="truncate text-[13px] font-semibold">{displayName}</span>
            <span className="truncate text-[11px] font-normal text-muted-foreground">
              {ROLE_LABEL[user.role]}
            </span>
          </div>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
