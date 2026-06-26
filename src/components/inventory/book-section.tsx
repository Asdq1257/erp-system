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
import { createBook, deleteBook, updateBook } from "@/lib/actions/books";

type DepartmentOption = { id: string; name: string };
type Book = {
  id: string;
  isbn: string;
  title: string;
  price: number;
  stockQty: number;
  lowStockThreshold: number;
  department: DepartmentOption | null;
};

const NO_DEPARTMENT = "none";

type FormState = {
  isbn: string;
  title: string;
  price: string;
  departmentId: string;
  stockQty: string;
  lowStockThreshold: string;
};

function formStateOf(book?: Book): FormState {
  return {
    isbn: book?.isbn ?? "",
    title: book?.title ?? "",
    price: book ? String(book.price) : "",
    departmentId: book?.department?.id ?? NO_DEPARTMENT,
    stockQty: book ? String(book.stockQty) : "0",
    lowStockThreshold: book ? String(book.lowStockThreshold) : "10",
  };
}

function toInput(form: FormState) {
  return {
    isbn: form.isbn,
    title: form.title,
    price: Number(form.price),
    departmentId: form.departmentId === NO_DEPARTMENT ? null : form.departmentId,
    stockQty: Number(form.stockQty),
    lowStockThreshold: Number(form.lowStockThreshold),
  };
}

export function BookSection({
  books,
  departments,
  canEdit,
}: {
  books: Book[];
  departments: DepartmentOption[];
  canEdit: boolean;
}) {
  return (
    <Card className="rounded-2xl">
      <CardHeader className="flex-row items-center justify-between gap-4 space-y-0">
        <div>
          <CardTitle>도서 목록</CardTitle>
          <CardDescription>총 {books.length}종의 도서가 등록되어 있습니다.</CardDescription>
        </div>
        {canEdit ? <BookCreateDialog departments={departments} /> : null}
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>ISBN</TableHead>
              <TableHead>제목</TableHead>
              <TableHead>담당부서</TableHead>
              <TableHead className="text-right">정가</TableHead>
              <TableHead className="text-right">재고</TableHead>
              {canEdit ? <TableHead className="w-10" /> : null}
            </TableRow>
          </TableHeader>
          <TableBody>
            {books.map((book) => {
              const lowStock = book.stockQty <= book.lowStockThreshold;
              return (
                <TableRow key={book.id}>
                  <TableCell className="text-muted-foreground">{book.isbn}</TableCell>
                  <TableCell className="font-medium">{book.title}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {book.department?.name ?? "미배정"}
                  </TableCell>
                  <TableCell className="text-right">{book.price.toLocaleString()}원</TableCell>
                  <TableCell className="text-right">
                    <span className="inline-flex items-center gap-2">
                      {book.stockQty.toLocaleString()}부
                      {lowStock ? <Badge variant="warning">재고 부족</Badge> : null}
                    </span>
                  </TableCell>
                  {canEdit ? (
                    <TableCell>
                      <BookRowActions book={book} departments={departments} />
                    </TableCell>
                  ) : null}
                </TableRow>
              );
            })}
            {books.length === 0 ? (
              <TableRow>
                <TableCell colSpan={canEdit ? 6 : 5} className="text-center text-muted-foreground">
                  등록된 도서가 없습니다.
                </TableCell>
              </TableRow>
            ) : null}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

function BookFields({
  form,
  setForm,
  departments,
  idPrefix,
}: {
  form: FormState;
  setForm: (form: FormState) => void;
  departments: DepartmentOption[];
  idPrefix: string;
}) {
  return (
    <div className="flex flex-col gap-4 py-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor={`${idPrefix}-isbn`}>ISBN</Label>
        <Input
          id={`${idPrefix}-isbn`}
          value={form.isbn}
          onChange={(e) => setForm({ ...form, isbn: e.target.value })}
          autoFocus
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor={`${idPrefix}-title`}>제목</Label>
        <Input
          id={`${idPrefix}-title`}
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
        />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="flex flex-col gap-2">
          <Label htmlFor={`${idPrefix}-price`}>정가(원)</Label>
          <Input
            id={`${idPrefix}-price`}
            type="number"
            min={0}
            value={form.price}
            onChange={(e) => setForm({ ...form, price: e.target.value })}
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label>담당부서</Label>
          <Select
            value={form.departmentId}
            onValueChange={(v) => setForm({ ...form, departmentId: v ?? NO_DEPARTMENT })}
            items={[{ value: NO_DEPARTMENT, label: "미배정" }, ...departments.map((d) => ({ value: d.id, label: d.name }))]}
          >
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NO_DEPARTMENT}>미배정</SelectItem>
              {departments.map((dept) => (
                <SelectItem key={dept.id} value={dept.id}>
                  {dept.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="flex flex-col gap-2">
          <Label htmlFor={`${idPrefix}-stockQty`}>재고 수량</Label>
          <Input
            id={`${idPrefix}-stockQty`}
            type="number"
            min={0}
            value={form.stockQty}
            onChange={(e) => setForm({ ...form, stockQty: e.target.value })}
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor={`${idPrefix}-lowStockThreshold`}>재고 부족 기준</Label>
          <Input
            id={`${idPrefix}-lowStockThreshold`}
            type="number"
            min={0}
            value={form.lowStockThreshold}
            onChange={(e) => setForm({ ...form, lowStockThreshold: e.target.value })}
          />
        </div>
      </div>
    </div>
  );
}

function BookCreateDialog({ departments }: { departments: DepartmentOption[] }) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [form, setForm] = useState<FormState>(formStateOf());

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    try {
      await createBook(toInput(form));
      toast.success("도서를 등록했습니다.");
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
      <DialogTrigger render={<Button size="sm"><Plus />도서 등록</Button>} />
      <DialogContent>
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>도서 등록</DialogTitle>
            <DialogDescription>ISBN, 제목, 정가, 담당부서를 입력합니다.</DialogDescription>
          </DialogHeader>
          <BookFields form={form} setForm={setForm} departments={departments} idPrefix="create" />
          <DialogFooter>
            <Button type="submit" disabled={pending || !form.isbn.trim() || !form.title.trim()}>
              등록
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function BookRowActions({
  book,
  departments,
}: {
  book: Book;
  departments: DepartmentOption[];
}) {
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [form, setForm] = useState<FormState>(formStateOf(book));

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    try {
      await updateBook(book.id, toInput(form));
      toast.success("도서 정보를 수정했습니다.");
      setEditOpen(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "오류가 발생했습니다.");
    } finally {
      setPending(false);
    }
  }

  async function handleDelete() {
    try {
      await deleteBook(book.id);
      toast.success("도서를 삭제했습니다.");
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
              <DialogTitle>도서 정보 수정</DialogTitle>
              <DialogDescription>{book.isbn}</DialogDescription>
            </DialogHeader>
            <BookFields
              form={form}
              setForm={setForm}
              departments={departments}
              idPrefix={`edit-${book.id}`}
            />
            <DialogFooter>
              <Button type="submit" disabled={pending || !form.isbn.trim() || !form.title.trim()}>
                저장
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>도서를 삭제하시겠습니까?</AlertDialogTitle>
            <AlertDialogDescription>
              &quot;{book.title}&quot;을 삭제합니다. 출고 이력이 있으면 삭제할 수 없습니다.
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
