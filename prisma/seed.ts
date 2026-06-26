import "dotenv/config";
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";

const adapter = new PrismaBetterSqlite3({
  url: process.env.DATABASE_URL ?? "file:./dev.db",
});
const prisma = new PrismaClient({ adapter });

const DEPARTMENTS = [
  "마케팅팀",
  "IT/모바일 편집부",
  "수험서편집부",
  "인문학편집부",
  "운영팀",
];

async function main() {
  for (const name of DEPARTMENTS) {
    await prisma.department.upsert({
      where: { name },
      update: {},
      create: { name },
    });
  }

  const adminEmail = process.env.ADMIN_EMAIL;
  if (!adminEmail) {
    console.warn(
      "ADMIN_EMAIL이 .env에 설정되어 있지 않아 관리자 계정을 생성하지 않았습니다."
    );
    return;
  }

  await prisma.user.upsert({
    where: { email: adminEmail },
    update: { role: "ADMIN", isActive: true },
    create: {
      email: adminEmail,
      name: "대표",
      role: "ADMIN",
    },
  });

  console.log(`부서 ${DEPARTMENTS.length}개, 관리자 계정(${adminEmail})을 시드했습니다.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
