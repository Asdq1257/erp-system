"use client";

import { useState } from "react";
import { toast } from "sonner";
import { LogIn, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { checkInAction, checkOutAction } from "@/lib/actions/attendance";

function formatTime(date: Date | string | null) {
  if (!date) return null;
  return new Date(date).toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit" });
}

export function AttendanceActions({
  checkInAt,
  checkOutAt,
}: {
  checkInAt: Date | string | null;
  checkOutAt: Date | string | null;
}) {
  const [pending, setPending] = useState(false);

  async function handleCheckIn() {
    setPending(true);
    try {
      await checkInAction();
      toast.success("출근 처리되었습니다.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "오류가 발생했습니다.");
    } finally {
      setPending(false);
    }
  }

  async function handleCheckOut() {
    setPending(true);
    try {
      await checkOutAction();
      toast.success("퇴근 처리되었습니다.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "오류가 발생했습니다.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex items-center gap-3">
      <div className="flex flex-col gap-1 text-sm">
        <span className="flex items-center gap-2">
          출근
          {checkInAt ? (
            <Badge variant="success">{formatTime(checkInAt)}</Badge>
          ) : (
            <Badge variant="outline">미출근</Badge>
          )}
        </span>
        <span className="flex items-center gap-2">
          퇴근
          {checkOutAt ? (
            <Badge variant="success">{formatTime(checkOutAt)}</Badge>
          ) : (
            <Badge variant="outline">근무중</Badge>
          )}
        </span>
      </div>
      <div className="ml-4 flex gap-2">
        {!checkInAt ? (
          <Button onClick={handleCheckIn} disabled={pending}>
            <LogIn />
            출근하기
          </Button>
        ) : !checkOutAt ? (
          <Button onClick={handleCheckOut} disabled={pending} variant="outline">
            <LogOut />
            퇴근하기
          </Button>
        ) : (
          <Badge variant="secondary">오늘 근무 종료</Badge>
        )}
      </div>
    </div>
  );
}
