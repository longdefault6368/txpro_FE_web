"use client";

import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";

const columns = [
  { key: "createdAt", label: "Thời gian VN" }, { key: "account", label: "Tài khoản" },
  { key: "type", label: "Giao dịch" }, { key: "amount", label: "Số tiền" },
  { key: "status", label: "Trạng thái" }, { key: "reference", label: "Tham chiếu" },
] as const;
export type TransactionSortKey = typeof columns[number]["key"];
export type RevenueSort = { key: TransactionSortKey; direction: "asc" | "desc" };
export function nextRevenueSort(current: RevenueSort, key: TransactionSortKey): RevenueSort {
  return { key, direction: current.key === key && current.direction === "asc" ? "desc" : "asc" };
}

export default function RevenueTransactionHeaders({ sort, onSort }: { sort: RevenueSort; onSort: (key: TransactionSortKey) => void }) {
  return <>{columns.map(column => <th key={column.key} aria-sort={sort.key === column.key ? (sort.direction === "asc" ? "ascending" : "descending") : "none"} className="whitespace-nowrap px-5 py-4 font-semibold">
    <button type="button" className={`inline-flex items-center gap-2 rounded-md text-left transition hover:text-blue-700 focus-visible:outline-2 focus-visible:outline-blue-600 ${sort.key === column.key ? "text-blue-700" : ""}`} onClick={() => onSort(column.key)} title={`Sắp xếp theo ${column.label}`}>
      <span>{column.label}</span>{sort.key !== column.key ? <ArrowUpDown size={14}/> : sort.direction === "asc" ? <ArrowUp size={14}/> : <ArrowDown size={14}/>}</button>
  </th>)}<th aria-label="Thao tác"/></>;
}
