"use client";

import { useEffect, useState } from "react";
import { Bell, ChevronLeft, ChevronRight, RefreshCw, X } from "lucide-react";
import { API_BASE, fetchWithAuth } from "@/utils/api";

type HistoryRow = {
  id: string; title: string; body: string; type: string; createdAt: string;
  userDeletedAt: string | null; read: boolean;
  meta?: { orderId?: string; recipientRole?: string };
};
const date = (value: string) => new Date(value).toLocaleString("vi-VN", {
  timeZone: "Asia/Ho_Chi_Minh", hour: "2-digit", minute: "2-digit",
  day: "2-digit", month: "2-digit", year: "numeric",
});

export default function UserNotificationHistory({ user, onClose }: {
  user: { _id: string; name: string; phone?: string }; onClose: () => void;
}) {
  const [page, setPage] = useState(1);
  const [data, setData] = useState<{ items: HistoryRow[]; pagination: { total: number; hasMore: boolean } } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetchWithAuth(`${API_BASE}/admin/users/${user._id}/notifications?page=${page}&limit=20`, { signal: controller.signal });
        const result = await response.json();
        if (!response.ok) throw new Error(result.message || "Chưa tải được lịch sử thông báo.");
        if (!controller.signal.aborted) setData(result.data);
      } catch (err) {
        if (!controller.signal.aborted) setError(err instanceof Error ? err.message : "Chưa tải được lịch sử thông báo.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void load();
    return () => controller.abort();
  }, [user._id, page, reload]);
  function changePage(next: number) { setLoading(true); setError(""); setPage(next); }
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
    <section role="dialog" aria-modal="true" aria-labelledby="notification-history-title" className="flex max-h-[90dvh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl">
      <header className="flex items-start justify-between gap-4 border-b border-slate-100 p-6">
        <div><h3 id="notification-history-title" className="flex items-center gap-2 text-lg font-bold text-slate-900"><Bell className="h-5 w-5" />Lịch sử thông báo</h3>
          <p className="mt-1 text-sm text-slate-600">{user.name || user.phone} · Bao gồm thông báo đã gộp hoặc người dùng đã xóa</p></div>
        <button type="button" onClick={onClose} aria-label="Đóng lịch sử thông báo" className="rounded-full p-2 text-slate-500 hover:bg-slate-100"><X className="h-5 w-5" /></button>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto p-6">
        {loading ? <p role="status" className="flex items-center gap-2 text-sm text-slate-600"><RefreshCw className="h-4 w-4 animate-spin" />Đang tải...</p>
          : error ? <div role="alert" className="text-sm text-amber-800">{error}<button type="button" className="ml-2 underline" onClick={() => { setLoading(true); setError(""); setReload(value => value + 1); }}>Thử lại</button></div>
          : !data?.items.length ? <p className="text-sm text-slate-500">Chưa có thông báo.</p>
          : <ul className="space-y-3">{data.items.map(row => <li key={row.id} className="rounded-2xl border border-slate-200 p-4">
            <div className="mb-2 flex flex-wrap items-center gap-2 text-xs text-slate-500"><time>{date(row.createdAt)}</time>
              <span className={`rounded-full px-2 py-1 ${row.userDeletedAt ? "bg-amber-50 text-amber-800" : "bg-slate-100 text-slate-600"}`}>{row.userDeletedAt ? "Người dùng đã xóa" : row.read ? "Đã đọc" : "Chưa đọc"}</span>
              <span>{row.meta?.recipientRole === "tai-xe" ? "Tài xế" : row.meta?.recipientRole === "chu-hang" ? "Chủ hàng" : "Chung"}</span></div>
            <h4 className="font-semibold text-slate-900">{row.title}</h4><p className="mt-1 whitespace-pre-wrap text-sm text-slate-600">{row.body}</p>
            {row.userDeletedAt && <p className="mt-2 text-xs text-slate-500">Ẩn khỏi tài khoản lúc {date(row.userDeletedAt)}</p>}
          </li>)}</ul>}
      </div>
      <footer className="flex items-center justify-between gap-3 border-t border-slate-100 px-6 py-4 text-sm text-slate-600"><span>Trang {page} · {data?.pagination.total ?? 0} thông báo</span><div className="flex gap-2">
        <button type="button" aria-label="Trang trước" disabled={loading || page === 1} onClick={() => changePage(page - 1)} className="rounded-lg border border-slate-200 p-2 disabled:opacity-40"><ChevronLeft className="h-4 w-4" /></button>
        <button type="button" aria-label="Trang sau" disabled={loading || !data?.pagination.hasMore} onClick={() => changePage(page + 1)} className="rounded-lg border border-slate-200 p-2 disabled:opacity-40"><ChevronRight className="h-4 w-4" /></button>
      </div></footer>
    </section>
  </div>;
}
