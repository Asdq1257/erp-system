"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { requestLeave, cancelLeave, decideLeave } from "@/lib/actions/leave";
import { LEAVE_TYPE_LABEL } from "@/lib/labels";
import type { LeaveType } from "@/generated/prisma/enums";

const today = () => new Date().toISOString().slice(0, 10);

export function LeaveRequestDialog() {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [type, setType] = useState<LeaveType>("ANNUAL");
  const [startDate, setStartDate] = useState(today());
  const [endDate, setEndDate] = useState(today());
  const [reason, setReason] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    try {
      await requestLeave({ type, startDate, endDate, reason });
      toast.success("휴가를 신청했습니다.");
      setReason("");
      setOpen(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "오류가 발생했습니다.");
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button size="sm"><Plus />휴가 신청</Button>} />
      <DialogContent>
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>휴가 신청</DialogTitle>
            <DialogDescription>유형과 기간을 선택해 휴가를 신청합니다.</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-4 py-4">
            <div className="flex flex-col gap-2">
              <Label>유형</Label>
              <Select
                value={type}
                onValueChange={(v) => {
                  const next = (v as LeaveType) ?? "ANNUAL";
                  setType(next);
                  if (next === "HALF_DAY") setEndDate(startDate);
                }}
                items={(["ANNUAL", "HALF_DAY", "SICK"] as const).map((t) => ({ value: t, label: LEAVE_TYPE_LABEL[t] }))}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(["ANNUAL", "HALF_DAY", "SICK"] as const).map((t) => (
                    <SelectItem key={t} value={t}>
                      {LEAVE_TYPE_LABEL[t]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="startDate">시작일</Label>
                <Input
                  id="startDate"
                  type="date"
                  value={startDate}
                  onChange={(e) => {
                    setStartDate(e.target.value);
                    if (type === "HALF_DAY") setEndDate(e.target.value);
                  }}
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="endDate">종료일</Label>
                <Input
                  id="endDate"
                  type="date"
                  value={endDate}
                  disabled={type === "HALF_DAY"}
                  onChange={(e) => setEndDate(e.target.value)}
                />
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="reason">사유</Label>
              <Textarea
                id="reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="submit" disabled={pending}>
              신청
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function CancelLeaveButton({ id }: { id: string }) {
  const [open, setOpen] = useState(false);

  async function handleCancel() {
    try {
      await cancelLeave(id);
      toast.success("휴가 신청을 취소했습니다.");
      setOpen(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "오류가 발생했습니다.");
    }
  }

  return (
    <>
      <Button variant="ghost" size="sm" onClick={() => setOpen(true)}>
        취소
      </Button>
      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>휴가 신청을 취소하시겠습니까?</AlertDialogTitle>
            <AlertDialogDescription>
              취소 후에는 다시 신청해야 합니다.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>닫기</AlertDialogCancel>
            <AlertDialogAction onClick={handleCancel}>취소하기</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

export function LeaveDecisionButtons({ id }: { id: string }) {
  const [rejectOpen, setRejectOpen] = useState(false);
  const [note, setNote] = useState("");
  const [pending, setPending] = useState(false);

  async function handleApprove() {
    setPending(true);
    try {
      await decideLeave(id, "APPROVE");
      toast.success("승인했습니다.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "오류가 발생했습니다.");
    } finally {
      setPending(false);
    }
  }

  async function handleReject(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    try {
      await decideLeave(id, "REJECT", note);
      toast.success("반려했습니다.");
      setNote("");
      setRejectOpen(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "오류가 발생했습니다.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex gap-2">
      <Button size="sm" disabled={pending} onClick={handleApprove}>
        승인
      </Button>
      <Button size="sm" variant="outline" disabled={pending} onClick={() => setRejectOpen(true)}>
        반려
      </Button>
      <Dialog open={rejectOpen} onOpenChange={setRejectOpen}>
        <DialogContent>
          <form onSubmit={handleReject}>
            <DialogHeader>
              <DialogTitle>휴가 반려</DialogTitle>
              <DialogDescription>반려 사유를 입력해주세요. (선택)</DialogDescription>
            </DialogHeader>
            <div className="py-4">
              <Textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} />
            </div>
            <DialogFooter>
              <Button type="submit" variant="destructive" disabled={pending}>
                반려하기
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
