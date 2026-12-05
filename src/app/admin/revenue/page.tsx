"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { BarChart3, Download, RefreshCw, Search, X, ArrowLeft, ArrowRight, FileText } from "lucide-react";
import Link from "next/link";
import { fetchWithAuth, API_BASE } from "@/utils/api";
import { revenuePeriod, type RevenuePeriodPreset } from "@/utils/admin-revenue-period";
import RevenueTransactionHeaders, { nextRevenueSort, type RevenueSort, type TransactionSortKey } from "@/components/admin/RevenueTransactionHeaders";

type View = "transactions" | "trips" | "members";
type Person = { name?: string; phone?: string; role?: string };
type Invoice = { _id: string; invoiceNumber?: string; invoiceSeries?: string; status: string };
type Row = {
  _id: string | { userId: string; role: string }; userId?: string; user?: Person;
  driver?: Person; shipper?: Person; driverId?: string; shipperId?: string;
  createdAt?: string; updatedAt?: string; financeDate?: string; orderCode?: string; orderId?: string;
  type?: string; direction?: string; status?: string; currency?: string; amount?: number;
  balanceBefore?: number; balanceAfter?: number; lockedBefore?: number; lockedAfter?: number; promoBefore?: number; promoAfter?: number;
  provider?: string; providerTransactionId?: string; providerReference?: string; refId?: string; refType?: string;
  reconciliationRequired?: boolean; failureReason?: string;
  gross?: number | null; net?: number | null; fee?: number | null; spending?: number; trips?: number;
  missingGross?: number; missingNet?: number; basis?: string; invoices?: Invoice[];
  settlement?: { platformFeeAmount?: number; vatAmount?: number; settlementReference?: string; settledAt?: string };
  pickup?: { address?: string }; dropoff?: { address?: string };
};
type Summary = { _id: { type?: string; status?: string; currency?: string } | null; count?: number; amount?: number; missingPlatformFee?: number; missingVat?: number;
  gross?: number; net?: number; platformFee?: number; vat?: number; trips?: number; missingGross?: number; missingNet?: number; missingSettlement?: number };
type Report = { items: Row[]; summary: Summary[]; total: number; page: number; limit: number; generatedAt: string };
const kinds: Record<string, string> = { topup: "Nạp tiền", withdraw: "Rút tiền", lock: "Giữ ký quỹ", unlock: "Hoàn ký quỹ", transfer: "Chuyển tiền", refund: "Hoàn tiền", penalty: "Phạt", payment: "Thanh toán", forfeit: "Khấu trừ ký quỹ", compensation: "Bồi thường", promo_release: "Giải ngân khuyến mãi", campaign_reward: "Thưởng chiến dịch" };
const statuses: Record<string, string> = { success: "Thành công", pending: "Đang chờ", failed: "Thất bại", issued: "Đã phát hành", draft_submitted: "Bản nháp MISA", issuing: "Đang phát hành", cancelled: "Đã hủy", replaced: "Đã thay thế" };
const money = (v?: number | null) => typeof v === "number" ? v.toLocaleString("vi-VN") + " ₫" : "Chưa đủ dữ liệu";
const stamp = (v?: string) => v ? new Date(v).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", hour12: false }) : "—";
const roleName = (role?: string) => role === "tai-xe" ? "Tài xế" : role === "chu-hang" ? "Chủ hàng" : "Chưa xác định";
const control = "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100";
const button = "inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50";

export default function RevenuePage() {
  const [view, setView] = useState<View>("transactions");
  const [filters, setFilters] = useState(() => ({ ...revenuePeriod(), role: "", q: "", userId: "", type: "", status: "" }));
  const [applied, setApplied] = useState(filters);
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<RevenueSort>({ key: 'createdAt', direction: 'desc' });
  const [result, setResult] = useState<{ key: string; data: Report | null; error: string } | null>(null);
  const [exportError, setExportError] = useState<{ key: string; message: string } | null>(null);
  const [exporting, setExporting] = useState(false);
  const [selected, setSelected] = useState<Row | null>(null);
  const [revision, setRevision] = useState(0);
  const closeRef = useRef<HTMLButtonElement>(null);
  function applyPeriod(preset: RevenuePeriodPreset) {
    const next = { ...filters, ...revenuePeriod(preset) };
    setFilters(next); setApplied(next); setPage(1);
  }
  function resetFilters() {
    const next = { ...revenuePeriod(), role: "", q: "", userId: "", type: "", status: "" };
    setFilters(next); setApplied(next); setPage(1);
    setSort({ key: 'createdAt', direction: 'desc' });
  }
  function sortColumn(key: TransactionSortKey) {
    setSort(current => nextRevenueSort(current, key));
    setPage(1);
  }
  const query = useCallback((exporting = false) => {
    const params = new URLSearchParams({ start: applied.start, end: applied.end, view, limit: "25", page: exporting ? "1" : String(page) });
    for (const key of ["role", "q", "userId"] as const) if (applied[key]) params.set(key, applied[key]);
    if (view === "transactions") for (const key of ["type", "status"] as const) if (applied[key]) params.set(key, applied[key]);
    if (view === "transactions") { params.set('sortBy', sort.key); params.set('sortDirection', sort.direction); }
    return params;
  }, [applied, page, view, sort]);
  const parameters = query().toString();
  const requestKey = `${parameters}|${revision}`;
  const loading = result?.key !== requestKey;
  const data = result?.key === requestKey ? result.data : null;
  const error = (result?.key === requestKey ? result.error : "") || (exportError?.key === requestKey ? exportError.message : "");
  useEffect(() => {
    const controller = new AbortController();
    void (async () => {
      try {
        const response = await fetchWithAuth(`${API_BASE}/admin/revenue?${parameters}`, { signal: controller.signal });
        const body = await response.json();
        if (!response.ok) throw new Error(body.message || "Không thể tải báo cáo.");
        if (!controller.signal.aborted) setResult({ key: requestKey, data: body.data as Report, error: "" });
      } catch (e) { if (!controller.signal.aborted) setResult({ key: requestKey, data: null, error: e instanceof Error ? e.message : "Không thể tải báo cáo." }); }
    })();
    return () => controller.abort();
  }, [parameters, requestKey]);
  useEffect(() => {
    if (!selected) return;
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSelected(null);
      // Keep keyboard focus on the single interactive close action in this dialog.
      if (event.key === "Tab") { event.preventDefault(); closeRef.current?.focus(); }
    };
    document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("keydown", escape); document.body.style.overflow = overflow; previous?.focus(); };
  }, [selected]);
  const download = async () => {
    setExporting(true); setExportError(null);
    try {
      const response = await fetchWithAuth(`${API_BASE}/admin/revenue/export?${query(true)}`);
      if (!response.ok) { const body = await response.json(); throw new Error(body.message || "Không thể xuất báo cáo."); }
      const url = URL.createObjectURL(await response.blob());
      const anchor = document.createElement("a"); anchor.href = url; anchor.download = `TXE-PRO-${view}-${applied.start}-${applied.end}.csv`;
      document.body.appendChild(anchor); anchor.click(); anchor.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) { setExportError({ key: requestKey, message: e instanceof Error ? e.message : "Không thể xuất báo cáo." }); }
    finally { setExporting(false); }
  };
  const totals = data?.summary || [];
  const totalFor = (type: string) => totals.filter(s => s._id?.type === type && s._id.status === "success" && s._id.currency === "VND").reduce((a, s) => a + (s.amount || 0), 0);
  const tripTotals = totals[0];
  const cards = view === "transactions" ? [
    ["Nạp thành công • VND", money(totalFor("topup"))], ["Rút thành công • VND", money(totalFor("withdraw"))],
    ["Hoàn tiền • VND", money(totalFor("refund"))], ["Giao dịch theo bộ lọc", String(data?.total || 0)],
  ] : view === "trips" ? [
    ["Cước chuyến đã ghi nhận", money(tripTotals?.gross || 0)], ["Còn lại sau phí đã ghi nhận", money(tripTotals?.net || 0)],
    ["Phí nền tảng chưa VAT đã quyết toán", money(tripTotals?.platformFee || 0)], ["VAT đã quyết toán", money(tripTotals?.vat || 0)],
  ] : [];
  function chooseUser(row: Row) {
    if (typeof row._id === "string") return;
    if (!row._id.userId) return;
    // Ledger roles describe the current profile; trip roles are historical.
    // Filter by identity alone so a later role change cannot hide this user's ledger.
    const next = { ...applied, userId: row._id.userId, role: "", q: "", type: "", status: "" };
    setFilters(next); setApplied(next); setView("transactions"); setPage(1);
  }
  const detailRows: Array<[string, string]> = selected ? view === "transactions" ? [
    ["Mã giao dịch", String(selected._id)], ["Thời gian tạo • Việt Nam", stamp(selected.createdAt)], ["Cập nhật cuối • Việt Nam", stamp(selected.updatedAt)],
    ["Tài khoản", `${selected.user?.name || "Không còn hồ sơ"} • ${selected.user?.phone || "—"}`], ["ID tài khoản", selected.userId || "—"],
    ["Loại giao dịch", kinds[selected.type || ""] || selected.type || "—"], ["Trạng thái", statuses[selected.status || ""] || selected.status || "—"],
    ["Số tiền", `${selected.amount?.toLocaleString("vi-VN")} ${selected.currency || "VND"}`],
    ["Chiều ghi nhận", selected.direction === "credit" ? "Ghi có" : selected.direction === "debit" ? "Ghi nợ" : "Dữ liệu cũ chưa ghi chiều"],
    ["Ví tiền trước → sau", `${money(selected.balanceBefore)} → ${money(selected.balanceAfter)}`],
    ["Ký quỹ trước → sau", `${money(selected.lockedBefore)} → ${money(selected.lockedAfter)}`],
    ["Khuyến mãi trước → sau", `${money(selected.promoBefore)} → ${money(selected.promoAfter)}`],
    ["Tham chiếu", `${selected.refType || "—"} / ${selected.refId || "—"}`], ["Mã đơn", selected.orderCode || "—"],
    ["Nhà cung cấp", selected.provider || "—"], ["Mã giao dịch NCC", selected.providerTransactionId || "—"], ["Mã đối soát NCC", selected.providerReference || "—"],
    ["Đối soát", selected.reconciliationRequired ? "Cần kiểm tra" : "Không có cờ cảnh báo"], ["Lý do thất bại", selected.failureReason || "—"],
  ] : [
    ["Mã đơn", selected.orderCode || String(selected._id)], ["Ngày ghi nhận • Việt Nam", stamp(selected.financeDate)],
    ["Tài xế", `${selected.driver?.name || "—"} • ${selected.driver?.phone || "—"}`], ["Chủ hàng", `${selected.shipper?.name || "—"} • ${selected.shipper?.phone || "—"}`],
    ["Điểm nhận", selected.pickup?.address || "—"], ["Điểm trả", selected.dropoff?.address || "—"],
    ["Cước chuyến", money(selected.gross)], ["Tổng phí tài xế", money(selected.fee)], ["Còn lại sau phí", money(selected.net)],
    ["Phí nền tảng chưa VAT", money(selected.settlement?.platformFeeAmount)], ["VAT", money(selected.settlement?.vatAmount)],
    ["Nguồn số liệu", selected.basis === "settlement" ? "Bản quyết toán hoàn thành" : "Đơn hàng cũ • cần đối soát"],
    ["Tham chiếu quyết toán", selected.settlement?.settlementReference || "—"],
    ["Hóa đơn", selected.invoices?.map(i => `${i.invoiceSeries || ""} ${i.invoiceNumber || "Chưa có số"} • ${statuses[i.status] || i.status}`).join("; ") || "Chưa có hóa đơn"],
  ] : [];
  return <div className="space-y-6 p-4 md:p-8">
    <header className="flex flex-wrap items-center justify-between gap-4">
      <div><p className="mb-1 text-xs font-semibold uppercase tracking-widest text-blue-600">Tài chính & đối soát</p><h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900"><BarChart3 className="text-blue-600"/>Doanh thu</h1><p className="mt-2 text-sm text-slate-500">Tra cứu số liệu theo tài khoản, đơn hàng và lịch sử giao dịch.</p></div>
      <div className="flex gap-2"><button className={button} disabled={loading} onClick={() => setRevision(r => r + 1)}><RefreshCw size={16} className={loading ? "animate-spin" : ""}/>Làm mới</button><button className={button + " !border-blue-600 !bg-blue-600 !text-white hover:!bg-blue-700"} disabled={loading || exporting || !data?.total} onClick={() => void download()}><Download size={16}/>{exporting ? "Đang xuất…" : "Xuất CSV"}</button></div>
    </header>
    <nav aria-label="Loại báo cáo" className="flex flex-wrap gap-2 rounded-2xl border border-slate-200 bg-white p-2">{([["transactions", "Giao dịch ví"], ["trips", "Doanh thu chuyến"], ["members", "Theo tài khoản"]] as const).map(([key, label]) => <button key={key} aria-current={view === key ? "page" : undefined} onClick={() => { setView(key); setPage(1); setSelected(null); }} className={`rounded-xl px-5 py-3 text-sm font-semibold transition ${view === key ? "bg-slate-900 text-white shadow-sm" : "text-slate-500 hover:bg-slate-50"}`}>{label}</button>)}</nav>
    <form onSubmit={e => { e.preventDefault(); setApplied({ ...filters }); setPage(1); setRevision(r => r + 1); }} className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:grid-cols-2 xl:grid-cols-4">
      <div className="flex flex-wrap items-center gap-2 sm:col-span-2 xl:col-span-4"><span className="mr-1 text-xs text-slate-500">Chọn nhanh:</span>{([["last30", "30 ngày gần nhất"], ["month", "Tháng này"], ["previousMonth", "Tháng trước"]] as const).map(([key, label]) => <button type="button" key={key} className={button} onClick={() => applyPeriod(key)}>{label}</button>)}</div>
      <label className="space-y-2 text-sm text-slate-600">Từ ngày<input className={control} required type="date" value={filters.start} max={filters.end} onChange={e => setFilters({ ...filters, start: e.target.value })}/></label>
      <label className="space-y-2 text-sm text-slate-600">Đến ngày<input className={control} required type="date" value={filters.end} min={filters.start} onChange={e => setFilters({ ...filters, end: e.target.value })}/></label>
      <label className="space-y-2 text-sm text-slate-600">Vai trò<select className={control} value={filters.role} onChange={e => setFilters({ ...filters, role: e.target.value })}><option value="">Tất cả</option><option value="tai-xe">Tài xế</option><option value="chu-hang">Chủ hàng</option></select></label>
      <label className="space-y-2 text-sm text-slate-600">Tên, điện thoại, mã đơn<input className={control} maxLength={100} value={filters.q} onChange={e => setFilters({ ...filters, q: e.target.value })} placeholder="Nhập để tìm kiếm"/></label>
      <label className="space-y-2 text-sm text-slate-600">ID tài khoản<input className={control} pattern="[a-fA-F0-9]{24}" value={filters.userId} onChange={e => setFilters({ ...filters, userId: e.target.value })} placeholder="Có thể để trống"/></label>
      {view === "transactions" && <><label className="space-y-2 text-sm text-slate-600">Loại giao dịch<select className={control} value={filters.type} onChange={e => setFilters({ ...filters, type: e.target.value })}><option value="">Tất cả</option>{Object.entries(kinds).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label><label className="space-y-2 text-sm text-slate-600">Trạng thái<select className={control} value={filters.status} onChange={e => setFilters({ ...filters, status: e.target.value })}><option value="">Tất cả</option>{["success", "pending", "failed"].map(key => <option key={key} value={key}>{statuses[key]}</option>)}</select></label></>}
      <div className="flex items-end gap-2"><button className={button + " !bg-slate-900 !text-white"}><Search size={16}/>Áp dụng</button><button type="button" className={button} onClick={resetFilters}>Đặt lại</button></div>
    </form>
    {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">{error}</div>}
    {loading ? <div role="status" className="rounded-2xl border bg-white p-12 text-center text-slate-500">Đang tổng hợp số liệu…</div> : data && <>
      {cards.length > 0 && <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{cards.map(([label, value]) => <div key={label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><p className="text-xs font-medium text-slate-500">{label}</p><p className="mt-3 break-words text-xl font-bold tabular-nums text-slate-900">{value}</p></div>)}</div>}
      {view === "trips" && Boolean(tripTotals?.missingGross || tripTotals?.missingNet || tripTotals?.missingSettlement || tripTotals?.missingPlatformFee || tripTotals?.missingVat) && <p className="text-sm text-amber-800">Cần đối soát: {tripTotals?.missingGross || 0} chuyến thiếu cước; {tripTotals?.missingNet || 0} chuyến thiếu số còn lại; {tripTotals?.missingSettlement || 0} chuyến chưa có bản quyết toán hoàn thành; {tripTotals?.missingPlatformFee || 0} chuyến thiếu phí nền tảng; {tripTotals?.missingVat || 0} chuyến thiếu VAT. Các tổng ở trên chỉ cộng phần đã biết.</p>}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"><div className="flex flex-wrap justify-between gap-2 border-b p-5"><h2 className="font-semibold text-slate-900">{data.total.toLocaleString("vi-VN")} {view === "members" ? "tài khoản / vai trò" : "bản ghi"}</h2><span className="text-xs text-slate-500">Tổng hợp lúc {stamp(data.generatedAt)}</span></div>
        <div className="overflow-x-auto"><table className="w-full min-w-[900px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr>{view === 'transactions' ? <><RevenueTransactionHeaders sort={sort} onSort={sortColumn}/></> : (view === "trips" ? ["Đơn / ngày VN", "Tài xế", "Chủ hàng", "Cước chuyến", "Còn lại sau phí", "Nguồn / hóa đơn", ""] : ["Tài khoản", "Vai trò", "Chuyến", "Doanh thu cước", "Còn lại sau phí", "Chi phí vận chuyển", ""]).map((label, i) => <th key={i} className="whitespace-nowrap px-5 py-4 font-semibold">{label}</th>)}</tr></thead>
          <tbody className="divide-y divide-slate-100">{data.items.map(row => <tr key={typeof row._id === "string" ? row._id : `${row._id.userId}-${row._id.role}`} className="text-slate-700 hover:bg-slate-50/70">
            {view === "transactions" ? <><td className="px-5 py-4 text-xs">{stamp(row.createdAt)}</td><td className="px-5 py-4"><p className="font-medium text-slate-900">{row.user?.name || "Không còn hồ sơ"}</p><p className="mt-1 text-xs text-slate-500">{row.user?.phone || "—"} · {roleName(row.user?.role)}</p></td><td className="px-5 py-4">{kinds[row.type || ""] || row.type}<p className="mt-1 text-xs text-slate-400">{row.direction === "credit" ? "Ghi có" : row.direction === "debit" ? "Ghi nợ" : "Chưa ghi chiều"}</p></td><td className="px-5 py-4 font-semibold tabular-nums">{row.amount?.toLocaleString("vi-VN")} {row.currency}</td><td className="px-5 py-4"><span className={`rounded-full px-2.5 py-1 text-xs font-medium ${row.status === "success" ? "bg-emerald-50 text-emerald-700" : row.status === "failed" ? "bg-red-50 text-red-700" : "bg-amber-50 text-amber-700"}`}>{statuses[row.status || ""] || row.status}</span>{row.reconciliationRequired && <p className="mt-2 text-xs text-red-600">Cần đối soát</p>}</td><td className="max-w-48 break-all px-5 py-4 text-xs">{row.orderCode || row.refId || "—"}</td></> : view === "trips" ? <><td className="px-5 py-4"><Link className="font-medium text-blue-700 hover:underline" href={`/admin/orders/${row._id}`}>{row.orderCode || String(row._id)}</Link><p className="mt-1 text-xs text-slate-500">{stamp(row.financeDate)}</p></td><td className="px-5 py-4">{row.driver?.name || "—"}<p className="mt-1 text-xs text-slate-500">{row.driver?.phone}</p></td><td className="px-5 py-4">{row.shipper?.name || "—"}<p className="mt-1 text-xs text-slate-500">{row.shipper?.phone}</p></td><td className="px-5 py-4 font-semibold tabular-nums">{money(row.gross)}</td><td className="px-5 py-4 tabular-nums">{money(row.net)}</td><td className="px-5 py-4 text-xs"><p className={row.basis === "settlement" ? "text-emerald-700" : "text-amber-700"}>{row.basis === "settlement" ? "Đã quyết toán" : "Dữ liệu cũ"}</p>{row.invoices?.map(invoice => <p key={invoice._id} className="mt-1">{invoice.invoiceNumber || "Chưa có số"} · {statuses[invoice.status] || invoice.status}</p>)}</td></> : <><td className="px-5 py-4"><p className="font-medium">{row.user?.name || "Không còn hồ sơ"}</p><p className="text-xs text-slate-500">{row.user?.phone}</p><p className="mt-1 break-all text-xs text-slate-400">{typeof row._id !== "string" && row._id.userId}</p></td><td className="px-5 py-4">{typeof row._id !== "string" && roleName(row._id.role)}</td><td className="px-5 py-4 tabular-nums">{row.trips}</td><td className="px-5 py-4 tabular-nums">{typeof row._id !== "string" && row._id.role === "tai-xe" ? money(row.gross) : "—"}{Boolean(row.missingGross) && <p className="text-xs text-amber-700">{row.missingGross} chuyến thiếu cước</p>}</td><td className="px-5 py-4 tabular-nums">{typeof row._id !== "string" && row._id.role === "tai-xe" ? money(row.net) : "—"}{Boolean(row.missingNet) && <p className="text-xs text-amber-700">{row.missingNet} chuyến thiếu dữ liệu</p>}</td><td className="px-5 py-4 tabular-nums">{typeof row._id !== "string" && row._id.role === "chu-hang" ? money(row.spending) : "—"}</td></>}
            <td className="px-5 py-4"><button className="whitespace-nowrap text-xs font-semibold text-blue-700 hover:underline" onClick={() => view === "members" ? chooseUser(row) : setSelected(row)}>{view === "members" ? "Xem giao dịch" : "Chi tiết"}</button></td>
          </tr>)}</tbody></table>{!data.items.length && <div className="space-y-3 p-10 text-center text-sm text-slate-500"><p>Không có bản ghi trong khoảng {applied.start} – {applied.end} theo bộ lọc đang chọn.</p><p>Bạn có thể đổi khoảng ngày hoặc bỏ các bộ lọc để xem lịch sử khác.</p><button type="button" className={button} onClick={resetFilters}>Bỏ bộ lọc, xem 30 ngày gần nhất</button></div>}</div>
        <footer className="flex items-center justify-between gap-3 border-t p-4 text-sm"><span className="text-slate-500">Trang {page} / {Math.max(1, Math.ceil(data.total / 25))}</span><div className="flex gap-2"><button className={button} disabled={page <= 1} onClick={() => setPage(p => p - 1)}><ArrowLeft size={14}/>Trước</button><button className={button} disabled={page * 25 >= data.total} onClick={() => setPage(p => p + 1)}>Sau<ArrowRight size={14}/></button></div></footer>
      </section>
      <p className="text-xs leading-6 text-slate-500">CSV xuất toàn bộ kết quả theo bộ lọc, tối đa 10.000 dòng/lần; nếu vượt giới hạn hệ thống yêu cầu thu hẹp bộ lọc. Bản nháp hóa đơn được hiển thị riêng, không coi là hóa đơn đã phát hành. “Còn lại sau phí” chưa trừ chi phí tự chi của tài xế.</p>
    </>}
    {selected && <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm" onClick={() => setSelected(null)}><section role="dialog" aria-modal="true" aria-labelledby="revenue-detail-title" className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl" onClick={e => e.stopPropagation()}><header className="sticky top-0 flex items-center justify-between border-b bg-white p-5"><h2 id="revenue-detail-title" className="flex items-center gap-2 font-bold text-slate-900"><FileText size={18}/>Chi tiết bản ghi</h2><button ref={closeRef} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" aria-label="Đóng chi tiết" onClick={() => setSelected(null)}><X size={20}/></button></header><dl className="divide-y px-5 pb-4">{detailRows.map(([label, value]) => <div key={label} className="grid gap-2 py-3 sm:grid-cols-[190px_1fr]"><dt className="text-sm text-slate-500">{label}</dt><dd className="break-words text-sm font-medium text-slate-900">{value}</dd></div>)}</dl></section></div>}
  </div>;
}
