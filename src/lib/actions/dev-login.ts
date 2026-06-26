"use server";

import { randomUUID } from "crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import type { Role } from "@/generated/prisma/enums";

const DEV_USERS: Record<Role, { email: string; name: string }> = {
  ADMIN: { email: "dev-admin@local.test", name: "테스트 관리자" },
  MANAGER: { email: "dev-manager@local.test", name: "테스트 중간관리자" },
  USER: { email: "dev-user@local.test", name: "테스트 사용자" },
};

// Auth.js 데이터베이스 세션 기본 만료 기간과 동일하게 맞춘다.
const SESSION_MAX_AGE_SECONDS = 30 * 24 * 60 * 60;

// 로컬에서 Google OAuth 없이 빠르게 역할별 화면을 확인하기 위한 개발 전용 로그인.
// Credentials Provider 대신 Auth.js가 OAuth 로그인 시 만드는 것과 동일한 형태의
// DB Session 행 + 쿠키를 직접 만들어, 기존 "database" 세션 전략/조회 로직을 그대로 탄다.
export async function devLoginAction(role: Role) {
  if (process.env.NODE_ENV !== "development") {
    throw new Error("개발 환경에서만 사용할 수 있는 기능입니다.");
  }

  const department = await prisma.department.findFirst({ orderBy: { createdAt: "asc" } });
  const { email, name } = DEV_USERS[role];
  const departmentId = role === "ADMIN" ? null : department?.id ?? null;

  const user = await prisma.user.upsert({
    where: { email },
    update: { role, isActive: true, departmentId },
    create: { email, name, role, isActive: true, departmentId },
  });

  const sessionToken = randomUUID();
  const expires = new Date(Date.now() + SESSION_MAX_AGE_SECONDS * 1000);
  await prisma.session.create({ data: { sessionToken, userId: user.id, expires } });

  const cookieStore = await cookies();
  cookieStore.set("authjs.session-token", sessionToken, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: false,
    expires,
  });

  redirect("/dashboard");
}
