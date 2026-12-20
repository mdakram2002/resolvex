import type { RequestStatus } from "../api";

export const REQUEST_CATEGORIES = [
  "Failed Transaction",
  "Refund",
  "Card Issue",
  "Account Service",
  "KYC Update",
  "Transaction Status",
];

export const REQUEST_STATUSES: RequestStatus[] = [
  "Open",
  "In Progress",
  "Pending Customer",
  "Escalated",
  "Resolved",
];
