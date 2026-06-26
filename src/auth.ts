import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { prisma } from "@/lib/db";
import { ensureCheckIn } from "@/lib/attendance";

export const { handlers, signIn, signOut, auth } = NextAuth({
  adapter: PrismaAdapter(prisma),
  // Vercel 등 일부 플랫폼 외에는 자체 호스팅 시 명시적으로 호스트를 신뢰해야 한다.
  // (사내 인프라 뒤에서 운영되는 내부 ERP이므로 안전함)
  trustHost: true,
  session: { strategy: "database" },
  pages: {
    signIn: "/login",
    error: "/login",
  },
  providers: [
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      // 회원가입 없이 운영하므로, 관리자가 사전 등록한 이메일을 Google 계정과 연결하기 위해 필요.
      allowDangerousEmailAccountLinking: true,
    }),
  ],
  callbacks: {
    async signIn({ user }) {
      if (!user.email) return false;
      const existing = await prisma.user.findUnique({
        where: { email: user.email },
      });
      // 별도 회원가입이 없으므로, 관리자가 사전에 등록 + 활성화한 이메일만 로그인을 허용한다.
      if (!existing?.isActive) return false;

      // 로그인 = 출근으로 간주(하루 1회). 출근 기록 실패는 로그인 자체를 막지 않는다.
      try {
        await ensureCheckIn(existing.id);
      } catch (error) {
        console.error("출근 기록 생성 실패:", error);
      }

      return true;
    },
    async session({ session, user }) {
      session.user.id = user.id;
      session.user.role = user.role;
      session.user.departmentId = user.departmentId;
      return session;
    },
  },
});
