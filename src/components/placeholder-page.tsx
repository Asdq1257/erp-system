import type { LucideIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

export function PlaceholderPage({
  title,
  description,
  icon: Icon,
  checklistRef,
}: {
  title: string;
  description: string;
  icon: LucideIcon;
  checklistRef: string;
}) {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold">{title}</h1>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      <Card className="rounded-2xl">
        <CardContent className="flex flex-col items-center justify-center gap-3 py-16 text-center">
          <div className="flex size-12 items-center justify-center rounded-2xl bg-accent text-accent-foreground">
            <Icon className="size-6" />
          </div>
          <p className="text-sm font-medium">이 화면은 다음 개발 단계에서 구현됩니다.</p>
          <p className="text-xs text-muted-foreground">
            참고: erpsystem-checklist.json · {checklistRef}
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
