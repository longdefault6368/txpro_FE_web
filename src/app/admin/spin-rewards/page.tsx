"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { Gift, Plus, RotateCw, Save, Play, Pause, History, Ticket, ArrowLeft, CheckCircle2, X, Archive } from "lucide-react";
import { postingRequest } from "@/utils/posting-api";
import { useToast } from "@/context/ToastContext";
import s from "./spin-rewards.module.css";
import SpinVoucherSetup from "./SpinVoucherSetup";

type Prize = { label: string; voucherCampaignId: string | null; quantity: number; weight: number; stock: number; awarded?: number; kind?: 'voucher' | 'cash'; amount?: number };
type Campaign = { _id: string; name: string; description: string; role: string; audience: string; requiresVerifiedKyc: boolean;
  endsAt: string; terms: string; maxSpins: number; prizes: Prize[]; status: string; spins: number; activatedAt?: string | null;
  rewardMix?: string; cashBudget?: number; cashSpent?: number; showcaseAmounts?: number[];
  entryMode?: string; entryStartsAt?: string | null; entryEndsAt?: string | null; entriesGranted?: number; popupTitle?: string; popupMessage?: string };
type Form = Omit<Campaign, "_id" | "status" | "spins" | "activatedAt" | "cashSpent" | "entriesGranted">;
type Voucher = { id: string; name: string; role: string; usageMode: string; requiresVerifiedKyc: boolean };
type Result = { _id: string; prizeLabel: string; quantity: number; kind?: string; amount?: number; createdAt: string; voucherGrantIds: string[]; userId?: { name: string; phone: string } };
const states: Record<string, string> = { draft: "Bản nháp", active: "Đang mở", paused: "Tạm dừng", archived: "Đã kết thúc" };
const base = "/admin/spin-rewards";
const message = (e: unknown) => e instanceof Error ? e.message : "Chưa thực hiện được. Vui lòng thử lại.";
const vnDate = (date: string) => new Date(date).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", hour12: false });
const dateInput = (date: string) => new Date(Date.parse(date) + 7 * 3600000).toISOString().slice(0, 10);
const vnDateTimeInput = (date?: string | null) => date ? new Date(Date.parse(date) + 7 * 3600000).toISOString().slice(0, 16) : '';
const fromVnDateTime = (value: string) => value ? value + ':00+07:00' : null;
const terms = "Đơn vị tổ chức: TXE PRO. Mỗi tài khoản đủ điều kiện được quay miễn phí 01 lần trong chương trình. Không mua lượt hoặc nạp tiền để tham gia. Tổng xác suất voucher là 90%; tổng xác suất tiền 999đ là 10%. Tiền trúng cộng vào Ví khuyến mãi và có thể giải ngân sang Ví chính theo quy tắc sử dụng ví. Các mệnh giá lớn ở mục giới thiệu chưa áp dụng, tỷ lệ trúng 0% và không thuộc vòng quay. Điều kiện, thời hạn và quyền lợi voucher ghi trong từng voucher. Tỷ lệ từng ô quà được công bố trong mục Thể lệ. Apple không tài trợ hoặc tham gia chương trình này. Bổ sung phạm vi, ngày kết thúc và thông tin hỗ trợ trước khi mở chương trình.";
const empty = (role = 'tai-xe'): Form => ({ name: role === 'tai-xe' ? "Quà chào mừng tài xế TXE PRO" : "Quà chào mừng chủ hàng TXE PRO", description: "Quà vui mỗi vòng · Kết nối mỗi chuyến",
  role, audience: "new_accounts", requiresVerifiedKyc: false,
  entryMode: 'automatic', entryStartsAt: null, entryEndsAt: null, popupTitle: '', popupMessage: '',
  endsAt: dateInput(new Date(Date.now() + 14 * 86400000).toISOString()) + "T23:59:59.999+07:00", terms, maxSpins: 100,
  rewardMix: 'voucher_cash_90_10', cashBudget: 9990, showcaseAmounts: [9999, 99999, 999999],
  prizes: [...[3000, 2000, 1500, 1000, 700, 500, 300].map((weight, i) => ({
    label: `${i % 3 + 1} voucher`, kind: 'voucher' as const, amount: 0, voucherCampaignId: "", quantity: i % 3 + 1, weight, stock: 100,
  })), { label: '999đ', kind: 'cash', amount: 999, voucherCampaignId: null, quantity: 1, weight: 1000, stock: 100 }] });

export default function SpinRewardsAdminPage() {
  const { toast } = useToast();
  const [campaigns, setCampaigns] = useState<Campaign[]>([]), [vouchers, setVouchers] = useState<Voucher[]>([]);
  const [roleTab, setRoleTab] = useState('tai-xe');
  const [form, setForm] = useState<Form>(() => empty()), [editing, setEditing] = useState<string | null | undefined>();
  const [loading, setLoading] = useState(true), [busy, setBusy] = useState(false), [error, setError] = useState("");
  const [history, setHistory] = useState<{ campaign: Campaign; items: Result[]; page: number; total: number } | null>(null);
  const [confirmation, setConfirmation] = useState<{ campaign: Campaign; status: string } | null>(null);
  const [angle, setAngle] = useState(0), [demoBusy, setDemoBusy] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null), demoTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mutating = useRef(false);
  const reload = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const [rows, coupons] = await Promise.all([postingRequest<{ items: Campaign[] }>(base),
        postingRequest<{ items: Voucher[] }>("/admin/vouchers/campaigns?includeSpinRewards=true&status=active&limit=100&page=1")]);
      setCampaigns(rows.items); setVouchers(coupons.items.filter(v => v.usageMode === "single_use"));
    } catch (e) { setError(message(e)); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { const start = setTimeout(() => void reload(), 0); return () => { clearTimeout(start); if (demoTimer.current) clearTimeout(demoTimer.current); }; }, [reload]);
  useEffect(() => { if (confirmation && !dialog.current?.open) dialog.current?.showModal(); }, [confirmation]);
  const totalWeight = form.prizes.reduce((sum, prize) => sum + Number(prize.weight || 0), 0);
  const voucherWeight = form.prizes.filter(p => p.kind !== 'cash').reduce((sum, p) => sum + Number(p.weight || 0), 0);
  const cashWeight = totalWeight - voucherWeight;
  const roleCampaigns = campaigns.filter(c => c.role === roleTab);
  const roleVouchers = vouchers.filter(v => v.role === form.role);
  function patchPrize(index: number, patch: Partial<Prize>) { setForm(f => ({ ...f, prizes: f.prizes.map((p, i) => i === index ? { ...p, ...patch } : p) })); }
  function openEditor(row?: Campaign) {
    setHistory(null); setEditing(row?._id ?? null); setAngle(0);
    if (!row) { setForm(empty(roleTab)); return; }
    setRoleTab(row.role);
    setForm({ name: row.name, description: row.description, role: row.role, audience: row.audience,
      requiresVerifiedKyc: row.requiresVerifiedKyc, endsAt: row.endsAt, terms: row.terms,
      entryMode: row.entryMode || 'automatic', entryStartsAt: row.entryStartsAt || null, entryEndsAt: row.entryEndsAt || null,
      popupTitle: row.popupTitle || '', popupMessage: row.popupMessage || '',
      rewardMix: row.rewardMix || 'voucher_only', cashBudget: row.cashBudget || 0, showcaseAmounts: row.showcaseAmounts || [],
      maxSpins: row.maxSpins, prizes: row.prizes.map(({ label, voucherCampaignId, quantity, weight, stock, kind = 'voucher', amount = 0 }) => ({ label, voucherCampaignId, quantity, weight, stock, kind, amount })) });
  }
  async function save(event: FormEvent) {
    event.preventDefault(); if (mutating.current) return;
    if (form.entryMode === 'time_window' && (!form.entryStartsAt || !form.entryEndsAt
      || Date.parse(form.entryStartsAt) >= Date.parse(form.entryEndsAt) || Date.parse(form.entryEndsAt) > Date.parse(form.endsAt))) {
      toast.error('Chọn đủ giờ bắt đầu, giờ kết thúc nhận lượt; hạn quay phải bằng hoặc sau giờ kết thúc nhận lượt.'); return;
    }
    if (totalWeight !== 10000 || form.prizes.some(p => p.kind !== 'cash' && !p.voucherCampaignId)
      || (form.rewardMix === 'voucher_cash_90_10' && (voucherWeight !== 9000 || cashWeight !== 1000 || (form.cashBudget || 0) < 999))) {
      toast.error("Chọn voucher cho các ô quà; bảo đảm voucher 90%, tiền 999đ 10% và ngân sách ít nhất 999đ."); return; }
    mutating.current = true; setBusy(true);
    try {
      await postingRequest(base + (editing ? "/" + editing : ""), { method: editing ? "PUT" : "POST", body: JSON.stringify(form) });
      toast.success("Đã lưu bản nháp. Chương trình chưa phát thưởng."); setRoleTab(form.role); setEditing(undefined); await reload();
    } catch (e) { toast.error(message(e)); }
    finally { setBusy(false); mutating.current = false; }
  }
  async function status() {
    if (!confirmation || mutating.current) return;
    mutating.current = true; setBusy(true);
    try {
      await postingRequest(`${base}/${confirmation.campaign._id}/status`, { method: "POST", body: JSON.stringify({ status: confirmation.status }) });
      toast.success("Đã cập nhật chương trình."); dialog.current?.close(); setConfirmation(null); await reload();
    } catch (e) { toast.error(message(e)); }
    finally { setBusy(false); mutating.current = false; }
  }
  async function showHistory(campaign: Campaign, page = 1) {
    if (busy) return; setBusy(true);
    try { const result = await postingRequest<{ items: Result[]; page: number; total: number }>(`${base}/${campaign._id}/history?page=${page}`);
      setHistory({ ...result, campaign }); setEditing(undefined);
    } catch (e) { toast.error(message(e)); } finally { setBusy(false); }
  }
  function previewSpin() {
    if (demoBusy) return; setDemoBusy(true);
    const ticket = Math.random() * Math.max(1, totalWeight); let sum = 0;
    const index = Math.max(0, form.prizes.findIndex(p => { sum += Number(p.weight) || 0; return ticket < sum; }));
    const target = (360 - index * 360 / form.prizes.length) % 360;
    setAngle(previous => previous + 1800 + (target - previous % 360 + 360) % 360);
    demoTimer.current = setTimeout(() => { setDemoBusy(false); toast.info(`Xem thử: ${form.prizes[index].label}. Không phát thưởng thật.`); }, window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 4800);
  }
  const editingRow = campaigns.find(c => c._id === editing);
  const locked = Boolean(editingRow?.activatedAt);
  const previewBackground = `conic-gradient(from ${-180 / form.prizes.length}deg, ${form.prizes.map((_, i) => `${i % 2 ? "#ffe8af" : "#dcf8ff"} ${i * 100 / form.prizes.length}% ${(i + 1) * 100 / form.prizes.length}%`).join(",")})`;
  return <main className={s.page}>
    <header className={s.header}><div><p className={s.eyebrow}>TXE PRO · MARKETING</p><h1>Vòng quay may mắn</h1><p>Chăm sóc người dùng mới bằng những món quà thiết thực.</p></div>
      <div className={s.actions}><button className={s.secondary} onClick={() => { setEditing(undefined); setHistory(null); void reload(); }} disabled={busy}><RotateCw size={16}/>Tải lại</button>
        <button className={s.primary} onClick={() => openEditor()} disabled={busy}><Plus size={18}/>Tạo chương trình</button></div></header>
    {error && <div role="alert" className={s.error}>{error}</div>}
    <div className={s.roleTabs} aria-label="Kho quà theo vai trò">
      <button type="button" aria-pressed={roleTab === 'tai-xe'} disabled={busy || editing !== undefined} onClick={() => { setRoleTab('tai-xe'); setHistory(null); }}>Quà tài xế</button>
      <button type="button" aria-pressed={roleTab === 'chu-hang'} disabled={busy || editing !== undefined} onClick={() => { setRoleTab('chu-hang'); setHistory(null); }}>Quà chủ hàng</button>
    </div>
    {editing !== undefined ? <form onSubmit={save}>
      <button type="button" className={s.back} onClick={() => setEditing(undefined)} disabled={busy}><ArrowLeft size={16}/>Danh sách chương trình</button>
      <div className={s.editor}>
        <section className={s.panel}><div className={s.panelHeading}><Gift size={22}/><div><h2>{editing ? "Thông tin chương trình" : "Chương trình mới"}</h2><p>{locked ? "Thể lệ đã công bố được giữ nguyên. Tạo chương trình mới để đổi quyền lợi." : "Lưu bản nháp trước khi kiểm tra và mở chương trình."}</p></div></div>
          <fieldset disabled={busy || locked} className={s.fieldset}>
            <label>Loại chương trình<select value={form.entryMode || 'automatic'} onChange={e => {
              const scheduled = e.target.value === 'time_window';
              setForm({ ...form, entryMode: e.target.value, audience: scheduled ? 'all_accounts' : form.audience,
                entryStartsAt: scheduled ? new Date(Date.now() + 3600000).toISOString() : null,
                entryEndsAt: scheduled ? new Date(Date.now() + 3 * 3600000).toISOString() : null });
            }}><option value="automatic">Chào mừng / Lượt theo đối tượng</option><option value="time_window">Khung giờ may mắn · Mở app nhận lượt</option></select></label>
            <label>Tên chương trình<input required minLength={3} maxLength={100} value={form.name} onChange={e => setForm({ ...form, name: e.target.value })}/></label>
            <label>Mô tả ngắn<input maxLength={300} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })}/></label>
            <div className={s.columns}><label>Vai trò<select value={form.role} onChange={e => setForm({ ...form, role: e.target.value, requiresVerifiedKyc: false, prizes: form.prizes.map(p => ({ ...p, voucherCampaignId: p.kind === "cash" ? null : "" })) })}><option value="tai-xe">Tài xế</option><option value="chu-hang">Chủ hàng</option></select></label>
              <label>Đối tượng<select value={form.audience} onChange={e => setForm({ ...form, audience: e.target.value })}><option value="new_accounts">Đăng ký sau khi mở chương trình</option><option value="all_accounts">Mọi tài khoản thuộc vai trò</option></select></label></div>
            {form.entryMode === 'time_window' && <section className={s.schedulePanel}>
              <h3>Thời gian nhận lượt · Giờ Việt Nam (UTC+7)</h3>
              <div className={s.columns}><label>Bắt đầu nhận lượt<input type="datetime-local" required value={vnDateTimeInput(form.entryStartsAt)} onChange={e => setForm({ ...form, entryStartsAt: fromVnDateTime(e.target.value) })}/></label>
                <label>Kết thúc nhận lượt<input type="datetime-local" required value={vnDateTimeInput(form.entryEndsAt)} onChange={e => setForm({ ...form, entryEndsAt: fromVnDateTime(e.target.value) })}/></label></div>
              <p>Mở hoặc quay lại app trong khoảng này nhận tối đa 1 lượt/tài khoản. Tài khoản đang đăng nhập sẵn vẫn được tham gia. Lượt đã nhận giữ đến hạn quay; đóng popup không mất lượt. Nếu yêu cầu KYC, tài khoản cần đủ KYC khi nhận lượt.</p>
              <label>Tiêu đề popup<input maxLength={100} value={form.popupTitle || ''} placeholder="Vòng quay may mắn" onChange={e => setForm({ ...form, popupTitle: e.target.value })}/></label>
              <label>Nội dung popup<textarea rows={3} maxLength={500} value={form.popupMessage || ''} placeholder="Bạn nhận được 1 lượt quay miễn phí" onChange={e => setForm({ ...form, popupMessage: e.target.value })}/></label>
            </section>}
            <div className={s.columns}><label>{form.entryMode === 'time_window' ? 'Hạn sử dụng lượt quay (cuối ngày VN)' : 'Ngày kết thúc (giờ Việt Nam)'}<input type="date" required value={dateInput(form.endsAt)} onChange={e => { if (e.target.value) setForm({ ...form, endsAt: e.target.value + "T23:59:59.999+07:00" }); }}/></label>
              <label>Tối đa lượt trao quà<input type="number" min={1} max={100000} required value={form.maxSpins} onChange={e => setForm({ ...form, maxSpins: Number(e.target.value) })}/></label></div>
            <label className={s.check}><input type="checkbox" disabled={form.role !== "tai-xe"} checked={form.requiresVerifiedKyc} onChange={e => setForm({ ...form, requiresVerifiedKyc: e.target.checked })}/>Yêu cầu hoàn tất KYC trước khi quay</label>
            {form.rewardMix === 'voucher_cash_90_10' && <>
              <div className={s.mixSummary}><span>Voucher <strong>{(voucherWeight / 100).toFixed(0)}%</strong></span><span>Tiền 999đ <strong>{(cashWeight / 100).toFixed(0)}%</strong></span></div>
              <label>Ngân sách thưởng 999đ (VND)<input type="number" required min={999} max={99900000} value={form.cashBudget || 0} onChange={e => setForm({ ...form, cashBudget: Number(e.target.value) })}/></label>
              <p className={s.note}>Tiền được cộng vào Ví khuyến mãi, có thể giải ngân sang Ví chính. Khi không đủ 999đ cho giải tiếp theo, vòng quay dừng nhận lượt mới để giữ đúng tỷ lệ 90/10.</p>
            </>}
            <div className={s.sectionTitle}><h3>Các ô quà</h3><span className={totalWeight === 10000 ? s.good : s.bad}>Tổng {(totalWeight / 100).toFixed(2)}%</span></div>
            {!roleVouchers.length && <p className={s.note}>Chưa có voucher dùng một lần phù hợp. Tạo và mở chiến dịch voucher trước khi cấu hình giải thưởng.</p>}
            {!locked && <SpinVoucherSetup key={form.role} role={form.role} endsAt={form.endsAt} requiresKyc={form.requiresVerifiedKyc} onBusyChange={setBusy} onCreated={voucher => {
              setVouchers(previous => [...previous.filter(v => v.id !== voucher.id), voucher]);
              setForm(previous => ({ ...previous, prizes: previous.prizes.map(prize => ({ ...prize, voucherCampaignId: prize.kind === "cash" ? null : prize.voucherCampaignId || voucher.id })) }));
            }}/>}
            <div className={s.prizes}>{form.prizes.map((prize, index) => <article key={index} className={s.prize}>
              <strong>Ô {index + 1} · {prize.kind === 'cash' ? 'TIỀN THƯỞNG' : 'VOUCHER'}</strong><label>Tên quà<input required maxLength={70} readOnly={prize.kind === 'cash'} value={prize.kind === 'cash' ? '999đ' : prize.label} onChange={e => patchPrize(index, { label: e.target.value })}/></label>
              {prize.kind === 'cash' ? <p className={s.note}>Thưởng 999đ vào Ví khuyến mãi, có sổ giao dịch riêng theo vai trò.</p> : <label>Voucher<select required value={prize.voucherCampaignId || ''} onChange={e => patchPrize(index, { voucherCampaignId: e.target.value })}><option value="">Chọn voucher</option>{roleVouchers.map(v => <option key={v.id} value={v.id}>{v.name}{v.requiresVerifiedKyc ? " · Cần KYC" : ""}</option>)}</select></label>}
              <div className={s.threeColumns}><label>{prize.kind === 'cash' ? 'Giải mỗi lượt' : 'Số voucher'}<input type="number" min={1} max={10} required readOnly={prize.kind === 'cash'} value={prize.quantity} onChange={e => patchPrize(index, { quantity: Number(e.target.value) })}/></label>
                <label>Tỷ lệ %<input type="number" min={0.01} max={100} step={0.01} required readOnly={prize.kind === 'cash'} value={prize.weight / 100} onChange={e => patchPrize(index, { weight: Math.round(Number(e.target.value) * 100) })}/></label>
                <label>Số giải<input type="number" min={1} max={100000} required value={prize.stock} onChange={e => patchPrize(index, { stock: Number(e.target.value) })}/></label></div>
            </article>)}</div>
            {!!form.showcaseAmounts?.length && <div className={s.showcaseEditor}><h3>Mệnh giá giới thiệu · Chưa áp dụng · 0%</h3><p>Các mệnh giá này nằm ngoài vòng quay và không thể trúng. App luôn hiển thị rõ trạng thái này.</p><div className={s.threeColumns}>{form.showcaseAmounts.map((amount, i) => <label key={i}>Mệnh giá {i + 1}<input type="number" required min={1000} max={999999999} value={amount} onChange={e => setForm({ ...form, showcaseAmounts: form.showcaseAmounts!.map((v, j) => i === j ? Number(e.target.value) : v) })}/></label>)}</div></div>}
            <label>Thể lệ công khai<textarea required minLength={80} maxLength={12000} rows={9} value={form.terms} onChange={e => setForm({ ...form, terms: e.target.value })}/></label>
            {!locked && <button className={s.primary} disabled={busy || totalWeight !== 10000}><Save size={17}/>{busy ? "Đang lưu…" : "Lưu bản nháp"}</button>}
          </fieldset></section>
        <aside className={s.preview}><span className={s.previewBadge}>XEM THỬ · KHÔNG PHÁT THƯỞNG</span><p className={s.brand}>TXE PRO</p><h2>VÒNG QUAY<br/><strong>MAY MẮN</strong></h2><p className={s.slogan}>{form.name}</p>
          <div className={s.wheelWrap}><div className={s.pointer}/><div className={s.wheel} style={{ background: previewBackground, transform: `rotate(${angle}deg)` }}>
            {form.prizes.map((prize, i) => <div key={i} className={s.sliceLabel} style={{ "--slice-angle": `${i * 360 / form.prizes.length}deg` } as CSSProperties}><span>{prize.kind === 'cash' ? '₫' : '✦'}</span><b>{prize.kind === 'cash' ? '999đ' : prize.label}</b></div>)}
          </div><div className={s.hub}>TXE<span>PRO</span></div></div>
          <button type="button" className={s.spinButton} onClick={previewSpin} disabled={demoBusy}>{demoBusy ? "ĐANG QUAY…" : "QUAY THỬ"}</button><p className={s.previewHint}>{form.role === 'tai-xe' ? 'Dành riêng cho tài xế' : 'Dành riêng cho chủ hàng'} · Quà thật chỉ cấp khi chương trình mở.</p>
          {!!form.showcaseAmounts?.length && <div className={s.showcasePreview}><strong>QUÀ GIỚI THIỆU · CHƯA ÁP DỤNG</strong><div>{form.showcaseAmounts.map((amount, i) => <span key={i}>{amount.toLocaleString('vi-VN')}đ<small>Tỷ lệ trúng 0%</small></span>)}</div></div>}
          <div className={s.previewFooter}><History/><span>Lịch sử</span><Ticket/><span>Thể lệ</span></div></aside>
      </div></form> : history ? <section className={s.panel}>
        <button className={s.back} onClick={() => setHistory(null)}><ArrowLeft size={16}/>Danh sách chương trình</button><h2>{history.campaign.name}</h2><p>{history.total.toLocaleString("vi-VN")} lượt đã trao quà</p>
        <div className={s.tableWrap}><table><thead><tr><th>Thời gian VN</th><th>Tài khoản</th><th>Giải thưởng</th><th>Quà đã trao</th><th>Mã kết quả</th></tr></thead><tbody>
          {history.items.map(row => <tr key={row._id}><td>{vnDate(row.createdAt)}</td><td><strong>{row.userId?.name ?? "Tài khoản"}</strong><br/>{row.userId?.phone}</td><td>{row.prizeLabel}</td><td>{row.kind === 'cash' ? (row.amount || 999).toLocaleString('vi-VN') + 'đ' : row.quantity + ' voucher'}</td><td><code>{row._id}</code></td></tr>)}
          {!history.items.length && <tr><td colSpan={5}>Chưa có lượt quay.</td></tr>}</tbody></table></div>
        <div className={s.actions}><button className={s.secondary} disabled={busy || history.page <= 1} onClick={() => void showHistory(history.campaign, history.page - 1)}>Trước</button><span>Trang {history.page}</span><button className={s.secondary} disabled={busy || history.page * 25 >= history.total} onClick={() => void showHistory(history.campaign, history.page + 1)}>Sau</button></div>
      </section> : <>
        <div className={s.stats}><article><Gift/><span>Chương trình<strong>{roleCampaigns.length}</strong></span></article><article><Play/><span>Đang mở<strong>{roleCampaigns.filter(c => c.status === "active").length}</strong></span></article><article><Ticket/><span>Lượt đã trao quà<strong>{roleCampaigns.reduce((sum, c) => sum + c.spins, 0).toLocaleString("vi-VN")}</strong></span></article></div>
        {loading ? <div className={s.empty}>Đang tải chương trình…</div> : !roleCampaigns.length ? <section className={s.empty}><div className={s.emptyIcon}><Gift size={38}/></div><h2>Trao món quà đầu tiên</h2><p>Tạo chương trình, chọn voucher và xem thử vòng quay trước khi mở.</p><button className={s.primary} onClick={() => openEditor()}><Plus size={18}/>Tạo bản nháp đầu tiên</button></section> : <div className={s.campaigns}>{roleCampaigns.map(c => <article key={c._id} className={s.panel}>
          <div className={s.cardTop}><div className={s.cardIcon}><Gift/></div><span className={`${s.status} ${c.status === "active" ? s.active : ""}`}>{states[c.status]}</span></div>
          <h2>{c.name}</h2><p>{c.description}</p>{c.rewardMix === 'voucher_cash_90_10' && <p className={s.cashSummary}>Voucher 90% · 999đ 10%<br/>Đã trao {(c.cashSpent || 0).toLocaleString('vi-VN')}đ / {(c.cashBudget || 0).toLocaleString('vi-VN')}đ ngân sách</p>}<div className={s.details}><span>{c.role === "tai-xe" ? "Tài xế" : "Chủ hàng"}</span><span>{c.prizes.length} ô quà</span><span>{c.requiresVerifiedKyc ? "Cần KYC" : "Không yêu cầu KYC để quay"}</span></div>
          {c.entryMode === 'time_window' && <div className={s.scheduleSummary}><strong>Khung giờ may mắn</strong><span>Nhận lượt: {c.entryStartsAt ? vnDate(c.entryStartsAt) : '—'} → {c.entryEndsAt ? vnDate(c.entryEndsAt) : '—'}</span><span>Đã cấp {c.entriesGranted || 0}/{c.maxSpins} lượt · Mỗi tài khoản 1 lượt</span></div>}
          <div className={s.progress}><span style={{ width: `${Math.min(100, c.spins / c.maxSpins * 100)}%` }}/></div><div className={s.progressLabel}><span>{c.spins}/{c.maxSpins} lượt đã quay</span><span>Đến {dateInput(c.endsAt).split("-").reverse().join("/")}</span></div>
          <div className={s.cardActions}><button className={s.secondary} onClick={() => openEditor(c)}>Cấu hình / Xem thử</button><button className={s.iconButton} title="Lịch sử trao quà" onClick={() => void showHistory(c)} disabled={busy}><History size={18}/></button>
            {c.status !== "archived" && <button className={c.status === "active" ? s.secondary : s.primary} disabled={busy} onClick={() => setConfirmation({ campaign: c, status: c.status === "active" ? "paused" : "active" })}>{c.status === "active" ? <Pause size={16}/> : <Play size={16}/>}{c.status === "active" ? "Tạm dừng" : "Mở chương trình"}</button>}
            {c.status === "paused" && <button className={s.iconButton} title="Kết thúc chương trình" onClick={() => setConfirmation({ campaign: c, status: "archived" })}><Archive size={18}/></button>}</div>
        </article>)}</div>}
      </>}
    {confirmation && <dialog ref={dialog} className={s.dialog} onCancel={event => { if (busy) event.preventDefault(); else setConfirmation(null); }}><div className={s.panelHeading}><CheckCircle2 color="#087f5b"/><h2>{confirmation.status === "active" ? "Mở chương trình trao quà?" : "Cập nhật chương trình?"}</h2></div><p><strong>{confirmation.campaign.name}</strong></p><p>{confirmation.status === "active" ? (confirmation.campaign.rewardMix === 'voucher_cash_90_10' ? "Người dùng đủ điều kiện sẽ có thể nhận voucher hoặc tiền 999đ thật vào Ví khuyến mãi. Hãy kiểm tra ngân sách, thể lệ, tỷ lệ và tồn quà trước khi mở. Thể lệ đã mở sẽ được khóa chỉnh sửa." : "Người dùng đủ điều kiện sẽ có thể quay và nhận voucher thật. Hãy kiểm tra thể lệ, tỷ lệ, tồn kho và quyền lợi trước khi mở. Thể lệ đã mở sẽ được khóa chỉnh sửa.") : "Kết quả và quà đã cấp vẫn được giữ nguyên."}</p><div className={s.actions}><button className={s.secondary} disabled={busy} onClick={() => { dialog.current?.close(); setConfirmation(null); }}><X size={16}/>Quay lại</button><button className={s.primary} disabled={busy} onClick={() => void status()}>{busy ? "Đang xử lý…" : "Xác nhận"}</button></div></dialog>}
  </main>;
}
