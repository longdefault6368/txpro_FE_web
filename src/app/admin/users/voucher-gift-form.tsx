"use client";

import { useEffect, useRef, useState } from "react";
import { AlertTriangle, RefreshCw, Ticket } from "lucide-react";
import { API_BASE, fetchWithAuth } from "@/utils/api";
import { useToast } from "@/context/ToastContext";

type Campaign = {
  id: string;
  name: string;
  role: string;
  status: string;
  description?: string | null;
  effects: string[];
  usageMode: string;
  startsAt?: string | null;
  endsAt?: string | null;
  requiresVerifiedKyc: boolean;
};

type GiftUser = { _id: string; role: string; kycStatus: string };

const benefits: Record<string, string> = {
  driver_escrow_waiver: "Miễn ký quỹ tài xế",
  driver_platform_fee_waiver: "Miễn phí nền tảng tài xế",
  shipper_escrow_waiver: "Miễn ký quỹ chủ hàng",
};

export function availableGiftCampaigns(items: Campaign[], role: string, now = Date.now()) {
  return items.filter((item) => item.role === role && item.status === "active"
    && (!item.startsAt || Date.parse(item.startsAt) <= now)
    && (!item.endsAt || Date.parse(item.endsAt) > now));
}

export default function VoucherGiftForm({ user, onBusyChange, onDone, onCancel }: {
  user: GiftUser;
  onBusyChange: (busy: boolean) => void;
  onDone: () => void;
  onCancel: () => void;
}) {
  const { toast } = useToast();
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [campaignId, setCampaignId] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [busy, setBusy] = useState(false);
  const [reload, setReload] = useState(0);
  const sending = useRef(false);
  // Preserve the same assignment key if a response is lost and the admin retries.
  const assignment = useRef<{ signature: string; sourceRef: string } | null>(null);
  const campaign = campaigns.find((item) => item.id === campaignId);
  const needsKyc = Boolean(campaign?.requiresVerifiedKyc && user.kycStatus !== "verified");
  const supported = user.role === "tai-xe" || user.role === "chu-hang";

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const items: Campaign[] = [];
        let page = 1;
        let total = 0;
        do {
          const response = await fetchWithAuth(`${API_BASE}/admin/vouchers/campaigns?role=${encodeURIComponent(user.role)}&status=active&limit=100&page=${page}`, { signal: controller.signal });
          const body = await response.json();
          if (!response.ok) throw new Error(body.message || "Không tải được chương trình voucher.");
          const rows = body.data?.items;
          if (!Array.isArray(rows)) throw new Error("Danh sách chương trình voucher không hợp lệ.");
          items.push(...rows);
          total = Number(body.data?.pagination?.total || 0);
          page++;
          if (!rows.length) break;
        } while (items.length < total);
        if (controller.signal.aborted) return;
        const available = availableGiftCampaigns(items, user.role);
        setCampaigns(available);
        setCampaignId(available.find((item) => !item.requiresVerifiedKyc || user.kycStatus === "verified")?.id || available[0]?.id || "");
      } catch (error) {
        if (!controller.signal.aborted) setLoadError(error instanceof Error ? error.message : "Không tải được chương trình voucher.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    if (supported) void load();
    return () => controller.abort();
  }, [user.role, user.kycStatus, supported, reload]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (sending.current) return;
    const count = Number(quantity);
    const note = reason.trim();
    if (!campaign || !availableGiftCampaigns([campaign], user.role).length) return toast.error("Vui lòng chọn chương trình voucher còn hiệu lực.");
    if (needsKyc) return toast.error("Tài khoản cần hoàn tất xác minh danh tính để nhận voucher này.");
    if (!Number.isInteger(count) || count < 1 || count > 100) return toast.error("Số lượng voucher phải từ 1 đến 100.");
    if (note.length < 3 || note.length > 500) return toast.error("Vui lòng nhập lý do từ 3 đến 500 ký tự.");
    const payload = { campaignId: campaign.id, userId: user._id, role: user.role, quantity: count, reason: note };
    const signature = JSON.stringify(payload);
    if (assignment.current?.signature !== signature) assignment.current = { signature, sourceRef: `admin-gift:${crypto.randomUUID()}` };
    sending.current = true;
    setBusy(true);
    onBusyChange(true);
    try {
      const response = await fetchWithAuth(`${API_BASE}/admin/vouchers/grants`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload, sourceRef: assignment.current.sourceRef }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.message || "Không thể tặng voucher. Vui lòng kiểm tra lại.");
      toast.success(`Đã tặng ${count} voucher ${campaign.name}.`);
      onDone();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Không thể tặng voucher.");
    } finally {
      sending.current = false;
      setBusy(false);
      onBusyChange(false);
    }
  }

  if (!supported) return <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-800">Voucher hiện dành cho vai trò tài xế và chủ hàng.</p>;
  if (loading) return <div role="status" className="flex items-center gap-2 py-8 text-sm text-slate-600"><RefreshCw className="h-4 w-4 animate-spin" />Đang tải chương trình voucher...</div>;
  if (loadError) return <div role="alert" className="space-y-3 rounded-xl bg-amber-50 p-4 text-sm text-amber-900"><p>{loadError}</p><button type="button" className="font-semibold underline" onClick={() => { setLoading(true); setLoadError(""); setReload((value) => value + 1); }}>Tải lại</button></div>;
  if (!campaigns.length) return <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">Chưa có chương trình voucher đang hiệu lực cho vai trò {user.role === "tai-xe" ? "tài xế" : "chủ hàng"}.</p>;

  return <form onSubmit={submit} className="space-y-4">
    <div>
      <label htmlFor="gift-voucher-campaign" className="text-xs font-bold text-slate-500">Chương trình voucher</label>
      <select id="gift-voucher-campaign" value={campaignId} onChange={(event) => setCampaignId(event.target.value)} disabled={busy} className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800" required>
        {campaigns.map((item) => <option key={item.id} value={item.id}>{item.name}{item.requiresVerifiedKyc && user.kycStatus !== "verified" ? " — Cần xác minh danh tính" : ""}</option>)}
      </select>
    </div>
    {campaign && <div className="space-y-2 rounded-2xl border border-indigo-100 bg-indigo-50 p-4 text-sm text-indigo-900">
      <p className="flex items-center gap-2 font-semibold"><Ticket className="h-4 w-4 shrink-0" />{campaign.usageMode === "unlimited" ? "Voucher sử dụng nhiều lần" : "Mỗi voucher dùng cho một chuyến"}</p>
      {campaign.description && <p>{campaign.description}</p>}
      <ul className="list-inside list-disc space-y-1">{campaign.effects.map((effect) => <li key={effect}>{benefits[effect] || effect}</li>)}</ul>
      <p className="text-xs">{campaign.endsAt ? `Hết hạn: ${new Date(campaign.endsAt).toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })}` : "Không giới hạn ngày hết hạn"}</p>
    </div>}
    {needsKyc && <p role="alert" className="flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-900"><AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />Tài khoản chưa xác minh danh tính; chưa thể nhận voucher của chương trình này.</p>}
    <div>
      <label htmlFor="gift-voucher-quantity" className="text-xs font-bold text-slate-500">Số lượng voucher tặng thêm</label>
      <input id="gift-voucher-quantity" type="number" min={1} max={100} step={1} value={quantity} onChange={(event) => setQuantity(event.target.value)} disabled={busy} className="mt-1 w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm text-slate-800" required />
    </div>
    <div>
      <label htmlFor="gift-voucher-reason" className="text-xs font-bold text-slate-500">Lý do tặng voucher</label>
      <textarea id="gift-voucher-reason" value={reason} onChange={(event) => setReason(event.target.value)} minLength={3} maxLength={500} rows={2} disabled={busy} placeholder="Ví dụ: Ưu đãi hỗ trợ tài xế" className="mt-1 w-full resize-none rounded-xl border border-slate-200 px-4 py-2.5 text-sm text-slate-800" required />
    </div>
    <div className="flex gap-3 pt-2">
      <button type="button" disabled={busy} onClick={onCancel} className="w-1/2 rounded-xl border border-slate-200 py-3 text-xs font-bold text-slate-700 disabled:opacity-60">Hủy bỏ</button>
      <button type="submit" disabled={busy || needsKyc} className="btn-primary w-1/2 rounded-xl py-3 text-xs font-bold disabled:opacity-60">{busy ? "Đang tặng..." : "Xác nhận tặng voucher"}</button>
    </div>
  </form>;
}
