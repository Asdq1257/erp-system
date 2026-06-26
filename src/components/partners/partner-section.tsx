"use client";

import { useState } from "react";
import { MoreHorizontal, Plus } from "lucide-react";
import { toast } from "sonner";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { createPartner, deletePartner, updatePartner } from "@/lib/actions/partners";
import { PARTNER_TYPE_LABEL } from "@/lib/labels";
import type { PartnerType } from "@/generated/prisma/enums";

type Partner = {
  id: string;
  name: string;
  type: PartnerType;
  contactName: string | null;
  phone: string | null;
};

type FormState = {
  name: string;
  type: PartnerType;
  contactName: string;
  phone: string;
};

function formStateOf(partner?: Partner): FormState {
  return {
    name: partner?.name ?? "",
    type: partner?.type ?? "BOOKSTORE",
    contactName: partner?.contactName ?? "",
    phone: partner?.phone ?? "",
  };
}

export function PartnerSection({
  partners,
  canEdit,
}: {
  partners: Partner[];
  canEdit: boolean;
}) {
  return (
    <Card className="rounded-2xl">
      <CardHeader className="flex-row items-center justify-between gap-4 space-y-0">
        <div>
          <CardTitle>거래처 목록</CardTitle>
          <CardDescription>총 {partners.length}개 거래처가 등록되어 있습니다.</CardDescription>
        </div>
        {canEdit ? <PartnerCreateDialog /> : null}
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>거래처명</TableHead>
              <TableHead>구분</TableHead>
              <TableHead>담당자</TableHead>
              <TableHead>전화번호</TableHead>
              {canEdit ? <TableHead className="w-10" /> : null}
            </TableRow>
          </TableHeader>
          <TableBody>
            {partners.map((partner) => (
              <TableRow key={partner.id}>
                <TableCell className="font-medium">{partner.name}</TableCell>
                <TableCell>
                  <Badge variant="outline">{PARTNER_TYPE_LABEL[partner.type]}</Badge>
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {partner.contactName ?? "-"}
                </TableCell>
                <TableCell className="text-muted-foreground">{partner.phone ?? "-"}</TableCell>
                {canEdit ? (
                  <TableCell>
                    <PartnerRowActions partner={partner} />
                  </TableCell>
                ) : null}
              </TableRow>
            ))}
            {partners.length === 0 ? (
              <TableRow>
                <TableCell colSpan={canEdit ? 5 : 4} className="text-center text-muted-foreground">
                  등록된 거래처가 없습니다.
                </TableCell>
              </TableRow>
            ) : null}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

function PartnerFields({
  form,
  setForm,
  idPrefix,
}: {
  form: FormState;
  setForm: (form: FormState) => void;
  idPrefix: string;
}) {
  return (
    <div className="flex flex-col gap-4 py-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor={`${idPrefix}-name`}>거래처명</Label>
        <Input
          id={`${idPrefix}-name`}
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          autoFocus
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label>구분</Label>
        <Select
          value={form.type}
          onValueChange={(v) => setForm({ ...form, type: (v as PartnerType) ?? "BOOKSTORE" })}
          items={(["BOOKSTORE", "DISTRIBUTOR"] as const).map((t) => ({ value: t, label: PARTNER_TYPE_LABEL[t] }))}
        >
          <SelectTrigger className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="BOOKSTORE">{PARTNER_TYPE_LABEL.BOOKSTORE}</SelectItem>
            <SelectItem value="DISTRIBUTOR">{PARTNER_TYPE_LABEL.DISTRIBUTOR}</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="flex flex-col gap-2">
          <Label htmlFor={`${idPrefix}-contactName`}>담당자</Label>
          <Input
            id={`${idPrefix}-contactName`}
            value={form.contactName}
            onChange={(e) => setForm({ ...form, contactName: e.target.value })}
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor={`${idPrefix}-phone`}>전화번호</Label>
          <Input
            id={`${idPrefix}-phone`}
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
          />
        </div>
      </div>
    </div>
  );
}

function PartnerCreateDialog() {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [form, setForm] = useState<FormState>(formStateOf());

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    try {
      await createPartner(form);
      toast.success("거래처를 등록했습니다.");
      setForm(formStateOf());
      setOpen(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "오류가 발생했습니다.");
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button size="sm"><Plus />거래처 추가</Button>} />
      <DialogContent>
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>거래처 추가</DialogTitle>
            <DialogDescription>서점 또는 총판 정보를 등록합니다.</DialogDescription>
          </DialogHeader>
          <PartnerFields form={form} setForm={setForm} idPrefix="create" />
          <DialogFooter>
            <Button type="submit" disabled={pending || !form.name.trim()}>
              추가
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function PartnerRowActions({ partner }: { partner: Partner }) {
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [form, setForm] = useState<FormState>(formStateOf(partner));

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    try {
      await updatePartner(partner.id, form);
      toast.success("거래처 정보를 수정했습니다.");
      setEditOpen(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "오류가 발생했습니다.");
    } finally {
      setPending(false);
    }
  }

  async function handleDelete() {
    try {
      await deletePartner(partner.id);
      toast.success("거래처를 삭제했습니다.");
      setDeleteOpen(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "오류가 발생했습니다.");
    }
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button variant="ghost" size="icon-sm">
              <MoreHorizontal />
            </Button>
          }
        />
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={() => setEditOpen(true)}>수정</DropdownMenuItem>
          <DropdownMenuItem variant="destructive" onClick={() => setDeleteOpen(true)}>
            삭제
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent>
          <form onSubmit={handleSave}>
            <DialogHeader>
              <DialogTitle>거래처 정보 수정</DialogTitle>
            </DialogHeader>
            <PartnerFields form={form} setForm={setForm} idPrefix={`edit-${partner.id}`} />
            <DialogFooter>
              <Button type="submit" disabled={pending || !form.name.trim()}>
                저장
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>거래처를 삭제하시겠습니까?</AlertDialogTitle>
            <AlertDialogDescription>
              &quot;{partner.name}&quot;을 삭제합니다. 출고 이력이 있으면 삭제할 수 없습니다.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}>삭제</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
