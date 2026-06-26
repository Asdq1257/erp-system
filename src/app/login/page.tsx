import { redirect } from "next/navigation";
import Image from "next/image";
import { auth, signIn } from "@/auth";
import { devLoginAction } from "@/lib/actions/dev-login";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";

const ERROR_MESSAGES: Record<string, string> = {
  AccessDenied:
    "허용되지 않은 계정입니다. 관리자에게 계정 등록을 요청하세요.",
  Default: "로그인 중 문제가 발생했습니다. 다시 시도해주세요.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const session = await auth();
  if (session?.user) {
    redirect("/dashboard");
  }

  const { error } = await searchParams;
  const errorMessage = error
    ? ERROR_MESSAGES[error] ?? ERROR_MESSAGES.Default
    : null;

  return (
    <div className="flex min-h-svh items-center justify-center bg-background p-6">
      <Card className="w-full max-w-sm rounded-2xl">
        <CardHeader className="items-center text-center">
          <div className="mb-2 flex size-12 items-center justify-center rounded-xl bg-primary text-primary-foreground text-lg font-bold">
            ERP
          </div>
          <CardTitle className="text-xl">출판사 ERP 시스템</CardTitle>
          <CardDescription>
            회사에서 등록한 Google 계정으로만 로그인할 수 있습니다.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {errorMessage ? (
            <p className="rounded-lg bg-destructive/10 px-3 py-2 text-center text-sm text-destructive">
              {errorMessage}
            </p>
          ) : null}
          <form
            action={async () => {
              "use server";
              await signIn("google", { redirectTo: "/dashboard" });
            }}
          >
            <Button type="submit" className="w-full" size="lg">
              <Image
                src="/google-logo.svg"
                alt=""
                width={18}
                height={18}
                aria-hidden
              />
              Google로 로그인
            </Button>
          </form>

          {process.env.NODE_ENV === "development" ? (
            <>
              <div className="flex items-center gap-2">
                <Separator className="flex-1" />
                <Badge variant="warning">DEV ONLY</Badge>
                <Separator className="flex-1" />
              </div>
              <p className="text-center text-xs text-muted-foreground">
                개발 환경에서만 표시되는 테스트 로그인입니다.
              </p>
              <div className="flex flex-col gap-2">
                <form
                  action={async () => {
                    "use server";
                    await devLoginAction("ADMIN");
                  }}
                >
                  <Button type="submit" variant="outline" className="w-full">
                    관리자로 로그인
                  </Button>
                </form>
                <form
                  action={async () => {
                    "use server";
                    await devLoginAction("MANAGER");
                  }}
                >
                  <Button type="submit" variant="outline" className="w-full">
                    중간관리자로 로그인
                  </Button>
                </form>
                <form
                  action={async () => {
                    "use server";
                    await devLoginAction("USER");
                  }}
                >
                  <Button type="submit" variant="outline" className="w-full">
                    사용자로 로그인
                  </Button>
                </form>
              </div>
            </>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
