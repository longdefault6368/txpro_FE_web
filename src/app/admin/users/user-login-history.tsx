"use client";

import { useEffect, useRef, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, History, Monitor, RefreshCw, Search, Smartphone, X } from "lucide-react";
import { API_BASE, fetchWithAuth } from "@/utils/api";

export type LoginHistoryRow = {
  id: string; createdAt: string; role: string; method: string;
  clientType: string; platform: string; deviceId: string; deviceModel: string;
  osVersion: string; appVersion: string; appBuild: string; browser: string; ip: string;
};
type Filters = { q: string; platform: string; method: string; from: string; to: string };
type HistoryData = { items: LoginHistoryRow[]; pagination: { total: number; hasMore: boolean } };
const emptyFilters: Filters = { q: "", platform: "", method: "", from: "", to: "" };
const inputClass = "w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-800 outline-none transition focus:border-primary-500 focus:bg-white focus:ring-2 focus:ring-primary-100";
const methodLabels: Record<string, string> = {
  password: "Mật khẩu", registration: "Đăng ký tài khoản", biometric: "Sinh trắc học", app_web: "Từ ứng dụng",
};
const platformLabels: Record<string, string> = { android: "Android", ios: "iOS / iPadOS", web: "Website", unknown: "Chưa rõ thiết bị" };
const roleLabels: Record<string, string> = { "tai-xe": "Tài xế", "chu-hang": "Chủ hàng", admin: "Quản trị viên", "doi-tac": "Đối tác" };

export function loginHistoryTime(value: string) {
  const instant = new Date(value);
  if (!Number.isFinite(instant.getTime())) return "—";
  const timeZone = "Asia/Ho_Chi_Minh";
  return `${instant.toLocaleTimeString("vi-VN", { timeZone, hour: "2-digit", minute: "2-digit", second: "2-digit" })} · ${instant.toLocaleDateString("vi-VN", { timeZone, day: "2-digit", month: "2-digit", year: "numeric" })}`;
}

export function LoginHistoryTable({ rows }: { rows: LoginHistoryRow[] }) {
  return <div className="overflow-x-auto rounded-2xl border border-slate-200">
    <table className="w-full min-w-[760px] text-left text-sm">
      <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
        <tr>{["Thời gian (VN)", "Thiết bị", "Ứng dụng / trình duyệt", "Địa chỉ IP", "Cách đăng nhập"].map(label => <th key={label} scope="col" className="px-4 py-3.5">{label}</th>)}</tr>
      </thead>
      <tbody className="divide-y divide-slate-100 bg-white">{rows.map(row => <tr key={row.id} className="align-top hover:bg-slate-50/70">
        <td className="px-4 py-4"><time dateTime={row.createdAt} className="whitespace-nowrap font-medium text-slate-800">{loginHistoryTime(row.createdAt)}</time><p className="mt-1 text-xs text-slate-500">{roleLabels[row.role] || row.role}</p></td>
        <td className="px-4 py-4"><div className="flex items-start gap-2.5">
          <span className="mt-0.5 rounded-lg bg-slate-100 p-2 text-slate-600">{row.clientType === "web" ? <Monitor className="h-4 w-4" /> : <Smartphone className="h-4 w-4" />}</span>
          <div><p className="max-w-60 break-words font-semibold text-slate-800">{row.deviceModel || row.browser || (row.clientType === "web" ? "Trình duyệt web" : "Ứng dụng TXE PRO")}</p>
            <p className="mt-1 text-xs text-slate-500">{platformLabels[row.platform] || "Chưa rõ thiết bị"}{row.osVersion ? ` · ${row.osVersion}` : ""}</p>
            {row.deviceId && <details className="mt-2 max-w-56 text-xs text-slate-500"><summary className="cursor-pointer">Mã thiết bị</summary><code className="mt-1 block break-all rounded-lg bg-slate-50 p-2">{row.deviceId}</code></details>}
          </div></div></td>
        <td className="px-4 py-4 text-slate-700">{row.clientType === "web" ? row.browser || "Trình duyệt" : row.appVersion ? `TXE PRO ${row.appVersion}` : "TXE PRO"}
          {row.appBuild && <p className="mt-1 text-xs text-slate-500">Build {row.appBuild}</p>}</td>
        <td className="px-4 py-4 font-mono text-xs text-slate-600">{row.ip || "—"}</td>
        <td className="px-4 py-4"><span className="inline-flex whitespace-nowrap rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">{methodLabels[row.method] || row.method}</span><p className="mt-2 text-xs text-emerald-700">Đăng nhập thành công</p></td>
      </tr>)}</tbody>
    </table>
  </div>;
}

export default function UserLoginHistory({ user, onClose }: {
  user: { _id: string; name: string; phone?: string }; onClose: () => void;
}) {
  const [draft, setDraft] = useState<Filters>(emptyFilters);
  const [request, setRequest] = useState({ page: 1, filters: emptyFilters, revision: 0 });
  const [data, setData] = useState<HistoryData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const dialog = useRef<HTMLElement>(null);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    dialog.current?.focus();
    function keydown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
      if (event.key !== "Tab") return;
      const controls = Array.from(dialog.current?.querySelectorAll<HTMLElement>("button:not(:disabled), input, select, summary") || []);
      const first = controls[0], last = controls.at(-1);
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    }
    document.addEventListener("keydown", keydown);
    return () => { document.removeEventListener("keydown", keydown); previous?.focus(); };
  }, [onClose]);
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const query = new URLSearchParams({ page: String(request.page), limit: "20", ...request.filters });
        const response = await fetchWithAuth(`${API_BASE}/admin/users/${user._id}/login-history?${query}`, { signal: controller.signal });
        const result = await response.json();
        if (!response.ok) throw new Error(result.message || "Chưa tải được lịch sử đăng nhập.");
        if (!Array.isArray(result.data?.items)) throw new Error("Dữ liệu lịch sử chưa hợp lệ.");
        if (!controller.signal.aborted) setData(result.data);
      } catch (err) {
        if (!controller.signal.aborted) setError(err instanceof Error ? err.message : "Chưa tải được lịch sử đăng nhập.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void load();
    return () => controller.abort();
  }, [user._id, request]);
  function reload(page: number, filters = request.filters) {
    setLoading(true); setError("");
    setRequest(current => ({ page, filters, revision: current.revision + 1 }));
  }
  function field(key: keyof Filters, value: string) { setDraft(current => ({ ...current, [key]: value })); }
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-3 backdrop-blur-sm sm:p-6">
    <section ref={dialog} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="login-history-title" className="flex max-h-[92dvh] w-full max-w-6xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl outline-none">
      <header className="flex items-center justify-between gap-4 border-b border-slate-100 px-5 py-5 sm:px-6">
        <div className="flex items-center gap-3"><span className="rounded-2xl bg-primary-50 p-3 text-primary-700"><History className="h-5 w-5" /></span><div><h3 id="login-history-title" className="text-lg font-bold text-slate-900">Lịch sử đăng nhập</h3><p className="mt-1 text-sm text-slate-500">{user.name || user.phone}{user.name && user.phone ? ` · ${user.phone}` : ""}</p></div></div>
        <div className="flex gap-1"><button type="button" aria-label="Làm mới lịch sử đăng nhập" title="Làm mới" disabled={loading} onClick={() => reload(request.page)} className="rounded-xl p-2.5 text-slate-500 hover:bg-slate-100 disabled:opacity-40"><RefreshCw className={`h-5 w-5 ${loading ? "animate-spin" : ""}`} /></button><button type="button" aria-label="Đóng lịch sử đăng nhập" onClick={onClose} className="rounded-xl p-2.5 text-slate-500 hover:bg-slate-100"><X className="h-5 w-5" /></button></div>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6">
        <form onSubmit={event => { event.preventDefault(); if (draft.from && draft.to && draft.from > draft.to) { setError("Ngày kết thúc phải từ ngày bắt đầu trở đi."); return; } reload(1, { ...draft, q: draft.q.trim() }); }} className="mb-5 grid grid-cols-2 items-end gap-3 lg:grid-cols-6">
          <label className="col-span-2 text-xs font-medium text-slate-600">Tìm thiết bị hoặc IP<div className="relative mt-1.5"><Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" /><input value={draft.q} maxLength={100} onChange={e => field("q", e.target.value)} placeholder="Tên máy, IP, mã thiết bị" className={`${inputClass} pl-9`} /></div></label>
          <label className="text-xs font-medium text-slate-600">Nền tảng<select value={draft.platform} onChange={e => field("platform", e.target.value)} className={`${inputClass} mt-1.5`}><option value="">Tất cả</option>{Object.entries(platformLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
          <label className="text-xs font-medium text-slate-600">Cách đăng nhập<select value={draft.method} onChange={e => field("method", e.target.value)} className={`${inputClass} mt-1.5`}><option value="">Tất cả</option>{Object.entries(methodLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
          <label className="text-xs font-medium text-slate-600">Từ ngày<input type="date" value={draft.from} max={draft.to || undefined} onChange={e => field("from", e.target.value)} className={`${inputClass} mt-1.5`} /></label>
          <label className="text-xs font-medium text-slate-600">Đến ngày<input type="date" value={draft.to} min={draft.from || undefined} onChange={e => field("to", e.target.value)} className={`${inputClass} mt-1.5`} /></label>
          <div className="col-span-2 flex gap-2 lg:col-span-6"><button type="submit" className="inline-flex items-center gap-2 rounded-xl bg-primary-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-700"><CalendarDays className="h-4 w-4" />Áp dụng</button><button type="button" onClick={() => { setDraft(emptyFilters); reload(1, emptyFilters); }} className="rounded-xl px-4 py-2.5 text-sm text-slate-600 hover:bg-slate-100">Xóa bộ lọc</button></div>
        </form>
        {loading ? <div role="status" className="space-y-3 py-4"><span className="text-sm text-slate-500">Đang tải lịch sử đăng nhập…</span>{[0, 1, 2].map(key => <div key={key} className="h-20 animate-pulse rounded-2xl bg-slate-100" />)}</div>
          : error ? <div role="alert" className="rounded-2xl bg-amber-50 p-4 text-sm text-amber-800">{error}<button type="button" onClick={() => reload(request.page)} className="ml-3 font-semibold underline">Thử lại</button></div>
            : !data?.items.length ? <div className="rounded-2xl border border-dashed border-slate-200 px-6 py-14 text-center"><History className="mx-auto mb-3 h-9 w-9 text-slate-300" /><p className="font-medium text-slate-700">Chưa có lịch sử đăng nhập phù hợp</p><p className="mt-2 text-sm text-slate-500">Các lần đăng nhập mới sẽ được ghi nhận tại đây.</p></div>
              : <LoginHistoryTable rows={data.items} />}
      </div>
      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-4 text-sm sm:px-6"><p className="text-slate-500">Trang {request.page} · {data?.pagination.total ?? 0} lần đăng nhập</p><div className="flex gap-2"><button type="button" aria-label="Trang trước" disabled={loading || request.page === 1} onClick={() => reload(request.page - 1)} className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 disabled:opacity-40"><ChevronLeft className="h-4 w-4" /></button><button type="button" aria-label="Trang sau" disabled={loading || !data?.pagination.hasMore} onClick={() => reload(request.page + 1)} className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 disabled:opacity-40"><ChevronRight className="h-4 w-4" /></button></div></footer>
    </section>
  </div>;
}
