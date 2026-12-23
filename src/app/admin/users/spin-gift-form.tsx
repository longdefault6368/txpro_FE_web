"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { postingRequest } from "@/utils/posting-api";
import { useToast } from "@/context/ToastContext";
type Campaign = { _id: string; name: string; role: string; status: string; endsAt: string; maxSpins: number; spins: number };
type Grant = { _id: string; quantity: number; used: number; reason: string; createdAt: string; campaignId?: { name: string }; actorId?: { name: string } };
export default function SpinGiftForm({ user, onBusyChange, onDone, onCancel }: {
  user: { _id: string; role: string }; onBusyChange: (value: boolean) => void; onDone: () => void; onCancel: () => void;
}) {
  const { toast } = useToast();
  const [rows, setRows] = useState<Campaign[]>([]), [history, setHistory] = useState<Grant[]>([]);
  const [selected, setSelected] = useState(''), [quantity, setQuantity] = useState('1'), [reason, setReason] = useState('');
  const [loading, setLoading] = useState(true), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const lock = useRef(false), retry = useRef<{ signature: string; requestId: string } | null>(null);
  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(() => {
      Promise.all([postingRequest<{ items: Campaign[] }>('/admin/spin-rewards'), postingRequest<{ items: Grant[] }>(`/admin/spin-rewards/grants?userId=${encodeURIComponent(user._id)}`)])
        .then(([campaigns, grants]) => {
          if (cancelled) return;
          const available = campaigns.items.filter(c => c.role === user.role && c.status === 'active' && Date.parse(c.endsAt) > Date.now() && c.spins < c.maxSpins);
          setRows(available); setSelected(available[0]?._id || ''); setHistory(grants.items);
        }).catch(e => { if (!cancelled) setError(e instanceof Error ? e.message : 'Không tải được dữ liệu vòng quay.'); })
        .finally(() => { if (!cancelled) setLoading(false); });
    }, 0);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [user._id, user.role]);
  async function submit(event: FormEvent) {
    event.preventDefault(); if (lock.current) return;
    const count = Number(quantity);
    if (!selected || !Number.isInteger(count) || count < 1 || count > 100 || reason.trim().length < 3) { toast.error('Chọn chương trình, nhập 1–100 lượt và lý do ít nhất 3 ký tự.'); return; }
    const payload = { campaignId: selected, userId: user._id, quantity: count, reason: reason.trim() }, signature = JSON.stringify(payload);
    if (retry.current?.signature !== signature) retry.current = { signature, requestId: crypto.randomUUID() };
    lock.current = true; setBusy(true); onBusyChange(true);
    try {
      await postingRequest('/admin/spin-rewards/grants', { method: 'POST', body: JSON.stringify({ ...payload, requestId: retry.current.requestId }) });
      toast.success(`Đã tặng ${count} lượt quay. Chưa phát tiền hoặc voucher.`); onDone();
    } catch (e) { toast.error(e instanceof Error ? e.message : 'Chưa tặng được lượt quay.'); }
    finally { lock.current = false; setBusy(false); onBusyChange(false); }
  }
  const field = 'mt-1 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800';
  if (loading) return <p className="py-6 text-sm text-slate-500">Đang tải chương trình và lịch sử tặng lượt…</p>;
  return <div className="space-y-5">
    {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    {!error && !rows.length && <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">Chưa có chương trình đang mở, còn hạn cho vai trò này.</p>}
    {!!rows.length && <form onSubmit={submit}><fieldset disabled={busy} className="space-y-4">
      <label className="block text-xs font-bold text-slate-500">Chương trình<select required className={field} value={selected} onChange={e => setSelected(e.target.value)}>{rows.map(row => <option key={row._id} value={row._id}>{row.name}</option>)}</select></label>
      <label className="block text-xs font-bold text-slate-500">Số lượt tặng thêm<input required type="number" min={1} max={100} step={1} className={field} value={quantity} onChange={e => setQuantity(e.target.value)}/></label>
      <label className="block text-xs font-bold text-slate-500">Lý do<textarea required minLength={3} maxLength={500} rows={2} className={field} value={reason} onChange={e => setReason(e.target.value)}/></label>
      <p className="rounded-xl bg-blue-50 p-3 text-xs leading-5 text-blue-800">Lượt cộng thêm, độc lập với lượt chào mừng hoặc khung giờ. Dùng đến hạn chương trình; vẫn áp dụng KYC, ngân sách và tồn quà. Mỗi lần tặng tạo một thông báo trong app.</p>
      <div className="flex gap-3"><button type="button" className="w-1/2 rounded-xl border border-slate-200 py-3 text-sm text-slate-600" onClick={onCancel}>Hủy</button><button type="submit" className="btn-primary w-1/2 rounded-xl py-3 text-sm font-bold">{busy ? 'Đang tặng…' : 'Tặng lượt quay'}</button></div>
    </fieldset></form>}
    {!!history.length && <section className="border-t border-slate-100 pt-4"><h4 className="mb-3 text-sm font-bold text-slate-800">Lịch sử tặng lượt · 25 lần gần nhất</h4><div className="max-h-56 space-y-3 overflow-y-auto">{history.map(g => <article key={g._id} className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600"><strong className="text-slate-800">+{g.quantity} lượt · Đã dùng {g.used}</strong><p>{g.campaignId?.name}</p><p>{g.reason}</p><p className="mt-1 text-slate-400">{new Date(g.createdAt).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })} · {g.actorId?.name || 'Quản trị viên'}</p></article>)}</div></section>}
  </div>;
}
