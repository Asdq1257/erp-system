"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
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
import { createShipment, cancelShipment } from "@/lib/actions/shipments";
import { SHIPMENT_STATUS_LABEL, PARTNER_TYPE_LABEL } from "@/lib/labels";
import type { ShipmentStatus, PartnerType } from "@/generated/prisma/enums";

type BookOption = { id: string; isbn: string; title: string; price: number; stockQty: number };
type PartnerOption = { id: string; name: string; type: PartnerType };
type Shipment = {
  id: string;
  quantity: number;
  unitPrice: number;
  totalAmount: number;
  status: ShipmentStatus;
  createdAt: Date;
  book: { id: string; isbn: string; title: string };
  partner: { id: string; name: string };
  createdBy: { id: string; name: string | null; email: string } | null;
};

const STATUS_BADGE: Record<ShipmentStatus, "success" | "destructive"> = {
  COMPLETED: "success",
  CANCELLED: "destructive",
};

function formatDateTime(date: Date) {
  return new Date(date).toLocaleString("ko-KR", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function ShipmentSection({
  shipments,
  books,
  partners,
  canManage,
}: {
  shipments: Shipment[];
  books: BookOption[];
  partners: PartnerOption[];
  canManage: boolean;
}) {
  return (
    <Card className="rounded-2xl">
      <CardHeader className="flex-row items-center justify-between gap-4 space-y-0">
        <div>
          <CardTitle>출고 내역</CardTitle>
          <CardDescription>최근 출고 {shipments.length}건입니다.</CardDescription>
        </div>
        {canManage ? <CreateShipmentDialog books={books} partners={partners} /> : null}
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>일시</TableHead>
              <TableHead>거래처</TableHead>
              <TableHead>도서</TableHead>
              <TableHead className="text-right">수량</TableHead>
              <TableHead className="text-right">공급가</TableHead>
              <TableHead className="text-right">합계금액</TableHead>
              <TableHead>상태</TableHead>
              <TableHead>등록자</TableHead>
              {canManage ? <TableHead className="w-16" /> : null}
            </TableRow>
          </TableHeader>
          <TableBody>
            {shipments.map((shipment) => (
              <TableRow key={shipment.id}>
                <TableCell className="text-muted-foreground">
                  {formatDateTime(shipment.createdAt)}
                </TableCell>
                <TableCell>{shipment.partner.name}</TableCell>
                <TableCell className="font-medium">{shipment.book.title}</TableCell>
                <TableCell className="text-right">{shipment.quantity.toLocaleString()}부</TableCell>
                <TableCell className="text-right">
                  {shipment.unitPrice.toLocaleString()}원
                </TableCell>
                <TableCell className="text-right font-semibold tabular-nums">
                  {shipment.totalAmount.toLocaleString()}원
                </TableCell>
                <TableCell>
                  <Badge variant={STATUS_BADGE[shipment.status]}>
                    {SHIPMENT_STATUS_LABEL[shipment.status]}
                  </Badge>
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {shipment.createdBy?.name ?? shipment.createdBy?.email ?? "-"}
                </TableCell>
                {canManage ? (
                  <TableCell>
                    {shipment.status === "COMPLETED" ? (
                      <CancelShipmentButton shipment={shipment} />
                    ) : null}
                  </TableCell>
                ) : null}
              </TableRow>
            ))}
            {shipments.length === 0 ? (
              <TableRow>
                <TableCell colSpan={canManage ? 9 : 8} className="text-center text-muted-foreground">
                  출고 내역이 없습니다.
                </TableCell>
              </TableRow>
            ) : null}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

function CreateShipmentDialog({
  books,
  partners,
}: {
  books: BookOption[];
  partners: PartnerOption[];
}) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [partnerId, setPartnerId] = useState("");
  const [bookId, setBookId] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [unitPrice, setUnitPrice] = useState("");

  const selectedBook = books.find((b) => b.id === bookId);

  function handleBookChange(value: string | null) {
    const id = value ?? "";
    setBookId(id);
    const book = books.find((b) => b.id === id);
    if (book) setUnitPrice(String(book.price));
  }

  function reset() {
    setPartnerId("");
    setBookId("");
    setQuantity("1");
    setUnitPrice("");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    try {
      await createShipment({
        bookId,
        partnerId,
        quantity: Number(quantity),
        unitPrice: Number(unitPrice),
      });
      toast.success("출고를 등록했습니다.");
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
      <DialogTrigger render={<Button size="sm"><Plus />출고 등록</Button>} />
      <DialogContent>
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>출고 등록</DialogTitle>
            <DialogDescription>
              등록 즉시 재고가 차감되고 매출에 반영됩니다.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-4 py-4">
            <div className="flex flex-col gap-2">
              <Label>거래처</Label>
              <Select
                value={partnerId}
                onValueChange={(v) => setPartnerId(v ?? "")}
                items={partners.map((p) => ({ value: p.id, label: `${p.name} (${PARTNER_TYPE_LABEL[p.type]})` }))}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="거래처 선택" />
                </SelectTrigger>
                <SelectContent>
                  {partners.map((partner) => (
                    <SelectItem key={partner.id} value={partner.id}>
                      {partner.name} ({PARTNER_TYPE_LABEL[partner.type]})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-2">
              <Label>도서</Label>
              <Select
                value={bookId}
                onValueChange={handleBookChange}
                items={books.map((b) => ({ value: b.id, label: `${b.title} (${b.isbn})` }))}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="도서 선택" />
                </SelectTrigger>
                <SelectContent>
                  {books.map((book) => (
                    <SelectItem key={book.id} value={book.id}>
                      {book.title} ({book.isbn})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {selectedBook ? (
                <p className="text-xs text-muted-foreground">
                  현재 재고: {selectedBook.stockQty.toLocaleString()}부
                </p>
              ) : null}
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="quantity">수량</Label>
                <Input
                  id="quantity"
                  type="number"
                  min={1}
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="unitPrice">공급가(원)</Label>
                <Input
                  id="unitPrice"
                  type="number"
                  min={0}
                  value={unitPrice}
                  onChange={(e) => setUnitPrice(e.target.value)}
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button type="submit" disabled={pending || !partnerId || !bookId || !quantity}>
              등록
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function CancelShipmentButton({ shipment }: { shipment: Shipment }) {
  const [open, setOpen] = useState(false);

  async function handleCancel() {
    try {
      await cancelShipment(shipment.id);
      toast.success("출고를 취소했습니다. 재고가 복원되었습니다.");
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
            <AlertDialogTitle>출고를 취소하시겠습니까?</AlertDialogTitle>
            <AlertDialogDescription>
              &quot;{shipment.book.title}&quot; {shipment.quantity}부 출고를 취소합니다. 재고가
              다시 증가하고 매출 집계에서 제외됩니다.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>닫기</AlertDialogCancel>
            <AlertDialogAction onClick={handleCancel}>취소 처리</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
