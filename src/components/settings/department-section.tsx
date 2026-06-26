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
import {
  createDepartment,
  deleteDepartment,
  renameDepartment,
  setDepartmentManager,
} from "@/lib/actions/departments";

type Member = { id: string; name: string | null; email: string; role: string };
type DepartmentWithMembers = {
  id: string;
  name: string;
  manager: { id: string; name: string | null; email: string } | null;
  users: Member[];
};

const NO_MANAGER = "none";

export function DepartmentSection({
  departments,
}: {
  departments: DepartmentWithMembers[];
}) {
  return (
    <Card className="rounded-2xl">
      <CardHeader className="flex-row items-center justify-between gap-4 space-y-0">
        <div>
          <CardTitle>부서 관리</CardTitle>
          <CardDescription>
            부서를 추가하고, 부서별 중간관리자를 지정합니다.
          </CardDescription>
        </div>
        <CreateDepartmentDialog />
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>부서명</TableHead>
              <TableHead>인원</TableHead>
              <TableHead>중간관리자</TableHead>
              <TableHead className="w-10" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {departments.map((department) => (
              <DepartmentRow key={department.id} department={department} />
            ))}
            {departments.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center text-muted-foreground">
                  등록된 부서가 없습니다.
                </TableCell>
              </TableRow>
            ) : null}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

function CreateDepartmentDialog() {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [pending, setPending] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    try {
      await createDepartment(name);
      toast.success("부서를 추가했습니다.");
      setName("");
      setOpen(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "오류가 발생했습니다.");
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button size="sm"><Plus />부서 추가</Button>} />
      <DialogContent>
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>부서 추가</DialogTitle>
            <DialogDescription>새로운 부서를 등록합니다.</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-2 py-4">
            <Label htmlFor="dept-name">부서명</Label>
            <Input
              id="dept-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="예: 마케팅팀"
              autoFocus
            />
          </div>
          <DialogFooter>
            <Button type="submit" disabled={pending || !name.trim()}>
              추가
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function DepartmentRow({ department }: { department: DepartmentWithMembers }) {
  async function handleManagerChange(value: string | null) {
    const userId = !value || value === NO_MANAGER ? null : value;
    try {
      await setDepartmentManager(department.id, userId);
      toast.success("중간관리자를 변경했습니다.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "오류가 발생했습니다.");
    }
  }

  return (
    <TableRow>
      <TableCell className="font-medium">{department.name}</TableCell>
      <TableCell className="text-muted-foreground">{department.users.length}명</TableCell>
      <TableCell>
        <Select
          value={department.manager?.id ?? NO_MANAGER}
          onValueChange={handleManagerChange}
          items={[{ value: NO_MANAGER, label: "미지정" }, ...department.users.map((m) => ({ value: m.id, label: m.name ?? m.email }))]}
        >
          <SelectTrigger className="w-44">
            <SelectValue placeholder="미지정" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={NO_MANAGER}>미지정</SelectItem>
            {department.users.map((member) => (
              <SelectItem key={member.id} value={member.id}>
                {member.name ?? member.email}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {department.users.length === 0 ? (
          <Badge variant="outline" className="mt-1">
            소속 인원 없음
          </Badge>
        ) : null}
      </TableCell>
      <TableCell>
        <DepartmentRowActions department={department} />
      </TableCell>
    </TableRow>
  );
}

function DepartmentRowActions({ department }: { department: DepartmentWithMembers }) {
  const [renameOpen, setRenameOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [name, setName] = useState(department.name);
  const [pending, setPending] = useState(false);

  async function handleRename(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    try {
      await renameDepartment(department.id, name);
      toast.success("부서명을 변경했습니다.");
      setRenameOpen(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "오류가 발생했습니다.");
    } finally {
      setPending(false);
    }
  }

  async function handleDelete() {
    try {
      await deleteDepartment(department.id);
      toast.success("부서를 삭제했습니다.");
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
          <DropdownMenuItem onClick={() => setRenameOpen(true)}>이름 변경</DropdownMenuItem>
          <DropdownMenuItem variant="destructive" onClick={() => setDeleteOpen(true)}>
            삭제
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>부서를 삭제하시겠습니까?</AlertDialogTitle>
            <AlertDialogDescription>
              &quot;{department.name}&quot; 부서를 삭제합니다. 소속 인원이 있으면 삭제할 수
              없습니다.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}>삭제</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={renameOpen} onOpenChange={setRenameOpen}>
        <DialogContent>
          <form onSubmit={handleRename}>
            <DialogHeader>
              <DialogTitle>부서명 변경</DialogTitle>
            </DialogHeader>
            <div className="flex flex-col gap-2 py-4">
              <Label htmlFor={`rename-${department.id}`}>부서명</Label>
              <Input
                id={`rename-${department.id}`}
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoFocus
              />
            </div>
            <DialogFooter>
              <Button type="submit" disabled={pending || !name.trim()}>
                저장
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
