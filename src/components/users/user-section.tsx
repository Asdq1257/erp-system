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
import { Switch } from "@/components/ui/switch";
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
import { createUser, deleteUser, updateUser } from "@/lib/actions/users";
import { ROLE_LABEL } from "@/lib/nav-items";
import type { Role } from "@/generated/prisma/enums";

type DepartmentOption = { id: string; name: string };
type UserRow = {
  id: string;
  email: string;
  name: string | null;
  role: Role;
  isActive: boolean;
  department: DepartmentOption | null;
};

const NO_DEPARTMENT = "none";
const ROLE_BADGE_VARIANT: Record<Role, "default" | "secondary" | "outline"> = {
  ADMIN: "default",
  MANAGER: "secondary",
  USER: "outline",
};

export function UserSection({
  users,
  departments,
  currentUserId,
}: {
  users: UserRow[];
  departments: DepartmentOption[];
  currentUserId: string;
}) {
  return (
    <Card className="rounded-2xl">
      <CardHeader className="flex-row items-center justify-between gap-4 space-y-0">
        <div>
          <CardTitle>사용자 목록</CardTitle>
          <CardDescription>총 {users.length}명의 계정이 등록되어 있습니다.</CardDescription>
        </div>
        <CreateUserDialog departments={departments} />
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>이름</TableHead>
              <TableHead>이메일</TableHead>
              <TableHead>부서</TableHead>
              <TableHead>역할</TableHead>
              <TableHead>상태</TableHead>
              <TableHead className="w-10" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.map((user) => (
              <UserRowItem
                key={user.id}
                user={user}
                departments={departments}
                isSelf={user.id === currentUserId}
              />
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

function CreateUserDialog({ departments }: { departments: DepartmentOption[] }) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState<Role>("USER");
  const [departmentId, setDepartmentId] = useState(NO_DEPARTMENT);

  function reset() {
    setEmail("");
    setName("");
    setRole("USER");
    setDepartmentId(NO_DEPARTMENT);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    try {
      await createUser({
        email,
        name,
        role,
        departmentId: departmentId === NO_DEPARTMENT ? null : departmentId,
      });
      toast.success("사용자를 등록했습니다.");
      reset();
      setOpen(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "오류가 발생했습니다.");
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button size="sm"><Plus />사용자 등록</Button>} />
      <DialogContent>
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>사용자 등록</DialogTitle>
            <DialogDescription>
              회원가입 없이 운영되므로, 로그인을 허용할 이메일을 미리 등록합니다.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-4 py-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="new-email">이메일</Label>
              <Input
                id="new-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@company.com"
                autoFocus
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="new-name">이름</Label>
              <Input
                id="new-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="홍길동"
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label>역할</Label>
              <Select
                value={role}
                onValueChange={(v) => setRole(v as Role)}
                items={(["ADMIN", "MANAGER", "USER"] as const).map((r) => ({ value: r, label: ROLE_LABEL[r] }))}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(["ADMIN", "MANAGER", "USER"] as const).map((r) => (
                    <SelectItem key={r} value={r}>
                      {ROLE_LABEL[r]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-2">
              <Label>부서</Label>
              <Select
                value={departmentId}
                onValueChange={(v) => setDepartmentId(v ?? NO_DEPARTMENT)}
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
          <DialogFooter>
            <Button type="submit" disabled={pending || !email.trim()}>
              등록
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function UserRowItem({
  user,
  departments,
  isSelf,
}: {
  user: UserRow;
  departments: DepartmentOption[];
  isSelf: boolean;
}) {
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [name, setName] = useState(user.name ?? "");
  const [role, setRole] = useState<Role>(user.role);
  const [departmentId, setDepartmentId] = useState(user.department?.id ?? NO_DEPARTMENT);
  const [isActive, setIsActive] = useState(user.isActive);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    try {
      await updateUser(user.id, {
        name,
        role,
        departmentId: departmentId === NO_DEPARTMENT ? null : departmentId,
        isActive,
      });
      toast.success("사용자 정보를 수정했습니다.");
      setEditOpen(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "오류가 발생했습니다.");
    } finally {
      setPending(false);
    }
  }

  async function handleDelete() {
    try {
      await deleteUser(user.id);
      toast.success("사용자를 삭제했습니다.");
      setDeleteOpen(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "오류가 발생했습니다.");
    }
  }

  return (
    <TableRow>
      <TableCell className="font-medium">{user.name ?? "-"}</TableCell>
      <TableCell className="text-muted-foreground">{user.email}</TableCell>
      <TableCell className="text-muted-foreground">{user.department?.name ?? "미배정"}</TableCell>
      <TableCell>
        <Badge variant={ROLE_BADGE_VARIANT[user.role]}>{ROLE_LABEL[user.role]}</Badge>
      </TableCell>
      <TableCell>
        <Badge variant={user.isActive ? "success" : "destructive"}>
          {user.isActive ? "활성" : "비활성"}
        </Badge>
      </TableCell>
      <TableCell>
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
            <DropdownMenuItem
              variant="destructive"
              disabled={isSelf}
              onClick={() => setDeleteOpen(true)}
            >
              삭제
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <Dialog open={editOpen} onOpenChange={setEditOpen}>
          <DialogContent>
            <form onSubmit={handleSave}>
              <DialogHeader>
                <DialogTitle>사용자 정보 수정</DialogTitle>
                <DialogDescription>{user.email}</DialogDescription>
              </DialogHeader>
              <div className="flex flex-col gap-4 py-4">
                <div className="flex flex-col gap-2">
                  <Label htmlFor={`name-${user.id}`}>이름</Label>
                  <Input
                    id={`name-${user.id}`}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <Label>역할</Label>
                  <Select
                    value={role}
                    onValueChange={(v) => setRole(v as Role)}
                    disabled={isSelf}
                    items={(["ADMIN", "MANAGER", "USER"] as const).map((r) => ({ value: r, label: ROLE_LABEL[r] }))}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {(["ADMIN", "MANAGER", "USER"] as const).map((r) => (
                        <SelectItem key={r} value={r}>
                          {ROLE_LABEL[r]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex flex-col gap-2">
                  <Label>부서</Label>
                  <Select
                    value={departmentId}
                    onValueChange={(v) => setDepartmentId(v ?? NO_DEPARTMENT)}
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
                <div className="flex items-center justify-between">
                  <Label htmlFor={`active-${user.id}`}>활성 상태</Label>
                  <Switch
                    id={`active-${user.id}`}
                    checked={isActive}
                    onCheckedChange={setIsActive}
                    disabled={isSelf}
                  />
                </div>
              </div>
              <DialogFooter>
                <Button type="submit" disabled={pending}>
                  저장
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>사용자를 삭제하시겠습니까?</AlertDialogTitle>
              <AlertDialogDescription>
                &quot;{user.name ?? user.email}&quot; 계정을 삭제합니다. 이 작업은 되돌릴 수
                없습니다.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>취소</AlertDialogCancel>
              <AlertDialogAction onClick={handleDelete}>삭제</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </TableCell>
    </TableRow>
  );
}
