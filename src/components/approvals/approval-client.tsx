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
  createApprovalRequest,
  decideApproval,
  resubmitApproval,
} from "@/lib/actions/approvals";
import { APPROVAL_TYPE_LABEL } from "@/lib/labels";
import type { ApprovalType } from "@/generated/prisma/enums";

type BookOption = { id: string; title: string };
const NO_BOOK = "none";

type FormState = {
  type: ApprovalType;
  title: string;
  content: string;
  amount: string;
  contractPartner: string;
  bookId: string;
};

function emptyForm(type: ApprovalType = "PLANNING"): FormState {
  return { type, title: "", content: "", amount: "", contractPartner: "", bookId: NO_BOOK };
}

function ApprovalFields({
  form,
  setForm,
  books,
  idPrefix,
  lockType,
}: {
  form: FormState;
  setForm: (form: FormState) => void;
  books: BookOption[];
  idPrefix: string;
  lockType?: boolean;
}) {
  return (
    <div className="flex flex-col gap-4 py-4">
      <div className="flex flex-col gap-2">
        <Label>결재 유형</Label>
        <Select
          value={form.type}
          onValueChange={(v) => setForm({ ...form, type: (v as ApprovalType) ?? "PLANNING" })}
          disabled={lockType}
          items={(["PLANNING", "CONTRACT_DEPOSIT", "TERMINATION"] as const).map((t) => ({ value: t, label: APPROVAL_TYPE_LABEL[t] }))}
        >
          <SelectTrigger className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {(["PLANNING", "CONTRACT_DEPOSIT", "TERMINATION"] as const).map((t) => (
              <SelectItem key={t} value={t}>
                {APPROVAL_TYPE_LABEL[t]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor={`${idPrefix}-title`}>제목</Label>
        <Input
          id={`${idPrefix}-title`}
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
          autoFocus
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor={`${idPrefix}-content`}>
          {form.type === "TERMINATION" ? "파기 사유" : "내용"}
        </Label>
        <Textarea
          id={`${idPrefix}-content`}
          value={form.content}
          onChange={(e) => setForm({ ...form, content: e.target.value })}
          rows={4}
        />
      </div>
      {form.type === "CONTRACT_DEPOSIT" ? (
        <div className="grid grid-cols-2 gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor={`${idPrefix}-amount`}>선계약금(원)</Label>
            <Input
              id={`${idPrefix}-amount`}
              type="number"
              min={0}
              value={form.amount}
              onChange={(e) => setForm({ ...form, amount: e.target.value })}
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor={`${idPrefix}-partner`}>계약 대상자</Label>
            <Input
              id={`${idPrefix}-partner`}
              value={form.contractPartner}
              onChange={(e) => setForm({ ...form, contractPartner: e.target.value })}
              placeholder="저자명 등"
            />
          </div>
        </div>
      ) : null}
      <div className="flex flex-col gap-2">
        <Label>관련 도서 (선택)</Label>
        <Select
          value={form.bookId}
          onValueChange={(v) => setForm({ ...form, bookId: v ?? NO_BOOK })}
          items={[{ value: NO_BOOK, label: "없음" }, ...books.map((b) => ({ value: b.id, label: b.title }))]}
        >
          <SelectTrigger className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={NO_BOOK}>없음</SelectItem>
            {books.map((book) => (
              <SelectItem key={book.id} value={book.id}>
                {book.title}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}

function buildInput(form: FormState) {
  return {
    title: form.title,
    content: form.content,
    amount: form.amount ? Number(form.amount) : null,
    contractPartner: form.contractPartner,
    bookId: form.bookId === NO_BOOK ? null : form.bookId,
  };
}

export function CreateApprovalDialog({ books }: { books: BookOption[] }) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [form, setForm] = useState<FormState>(emptyForm());

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    try {
      await createApprovalRequest({ type: form.type, ...buildInput(form) });
      toast.success("결재를 기안했습니다.");
      setForm(emptyForm());
      setOpen(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "오류가 발생했습니다.");
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button size="sm"><Plus />결재 기안</Button>} />
      <DialogContent>
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>결재 기안</DialogTitle>
            <DialogDescription>
              기획 승인 / 선계약금 승인 / 파기 승인 중 하나를 선택해 결재를 올립니다.
            </DialogDescription>
          </DialogHeader>
          <ApprovalFields form={form} setForm={setForm} books={books} idPrefix="create" />
          <DialogFooter>
            <Button type="submit" disabled={pending || !form.title.trim() || !form.content.trim()}>
              기안하기
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function ResubmitDialog({
  original,
  books,
}: {
  original: {
    id: string;
    type: ApprovalType;
    title: string;
    content: string;
    amount: number | null;
    contractPartner: string | null;
    bookId: string | null;
  };
  books: BookOption[];
}) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [form, setForm] = useState<FormState>({
    type: original.type,
    title: original.title,
    content: original.content,
    amount: original.amount ? String(original.amount) : "",
    contractPartner: original.contractPartner ?? "",
    bookId: original.bookId ?? NO_BOOK,
  });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    try {
      await resubmitApproval(original.id, buildInput(form));
      toast.success("재기안했습니다.");
      setOpen(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "오류가 발생했습니다.");
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button size="sm" variant="outline">재기안</Button>} />
      <DialogContent>
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>재기안</DialogTitle>
            <DialogDescription>반려 사유를 반영해 내용을 수정한 뒤 다시 제출합니다.</DialogDescription>
          </DialogHeader>
          <ApprovalFields form={form} setForm={setForm} books={books} idPrefix={`resubmit-${original.id}`} lockType />
          <DialogFooter>
            <Button type="submit" disabled={pending || !form.title.trim() || !form.content.trim()}>
              재기안하기
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function ApprovalDecisionButtons({ id }: { id: string }) {
  const [rejectOpen, setRejectOpen] = useState(false);
  const [note, setNote] = useState("");
  const [pending, setPending] = useState(false);

  async function handleApprove() {
    setPending(true);
    try {
      await decideApproval(id, "APPROVE");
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
      await decideApproval(id, "REJECT", note);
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
              <DialogTitle>결재 반려</DialogTitle>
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
