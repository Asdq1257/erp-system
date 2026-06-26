import type {
  PartnerType,
  ShipmentStatus,
  LeaveType,
  LeaveStatus,
  ApprovalType,
  ApprovalStatus,
} from "@/generated/prisma/enums";

export const PARTNER_TYPE_LABEL: Record<PartnerType, string> = {
  BOOKSTORE: "서점",
  DISTRIBUTOR: "총판",
};

export const SHIPMENT_STATUS_LABEL: Record<ShipmentStatus, string> = {
  COMPLETED: "완료",
  CANCELLED: "취소됨",
};

export const LEAVE_TYPE_LABEL: Record<LeaveType, string> = {
  ANNUAL: "연차",
  HALF_DAY: "반차",
  SICK: "병가",
};

export const LEAVE_STATUS_LABEL: Record<LeaveStatus, string> = {
  PENDING: "대기",
  MANAGER_APPROVED: "1차 승인",
  APPROVED: "최종 승인",
  REJECTED: "반려",
};

export const APPROVAL_TYPE_LABEL: Record<ApprovalType, string> = {
  PLANNING: "기획 승인",
  CONTRACT_DEPOSIT: "선계약금 승인",
  TERMINATION: "파기 승인",
};

export const APPROVAL_STATUS_LABEL: Record<ApprovalStatus, string> = {
  PENDING: "대기",
  MANAGER_APPROVED: "1차 승인",
  APPROVED: "최종 승인",
  REJECTED: "반려",
};

export const AUDIT_ACTION_LABEL: Record<string, string> = {
  BOOK_CREATE: "도서 등록",
  BOOK_UPDATE: "도서 수정",
  BOOK_DELETE: "도서 삭제",
  SHIPMENT_CREATE: "출고 등록",
  SHIPMENT_CANCEL: "출고 취소",
  PARTNER_CREATE: "거래처 등록",
  PARTNER_UPDATE: "거래처 수정",
  PARTNER_DELETE: "거래처 삭제",
  USER_CREATE: "사용자 등록",
  USER_UPDATE: "사용자 수정",
  USER_DELETE: "사용자 삭제",
  DEPARTMENT_CREATE: "부서 추가",
  DEPARTMENT_RENAME: "부서명 변경",
  DEPARTMENT_DELETE: "부서 삭제",
  DEPARTMENT_MANAGER_SET: "중간관리자 지정",
  APPROVAL_CREATE: "결재 기안",
  APPROVAL_DECIDE: "결재 처리",
  APPROVAL_RESUBMIT: "결재 재기안",
  LEAVE_CREATE: "휴가 신청",
  LEAVE_DECIDE: "휴가 처리",
  LEAVE_CANCEL: "휴가 취소",
};
