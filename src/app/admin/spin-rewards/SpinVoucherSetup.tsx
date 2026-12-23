"use client";

import { useRef, useState } from "react";
import { Plus, Ticket } from "lucide-react";
import { postingRequest } from "@/utils/posting-api";
import { useToast } from "@/context/ToastContext";
import s from "./spin-rewards.module.css";

type Voucher = { id: string; name: string; role: string; usageMode: string; requiresVerifiedKyc: boolean };
export default function SpinVoucherSetup({ role, endsAt, requiresKyc, onCreated, onBusyChange }: {
  role: string; endsAt: string; requiresKyc: boolean; onCreated: (voucher: Voucher) => void; onBusyChange: (value: boolean) => void;
}) {
  const [open, setOpen] = useState(false), [name, setName] = useState("Voucher vòng quay TXE PRO");
  const [benefit, setBenefit] = useState("driver_platform_fee_waiver"), [busy, setBusy] = useState(false);
  const [pending, setPending] = useState<Voucher | null>(null);
  const lock = useRef(false);
  const { toast } = useToast();
  async function create() {
    if (lock.current || !name.trim()) return;
    lock.current = true; setBusy(true); onBusyChange(true);
    try {
      const voucher = pending ?? await postingRequest<Voucher>("/admin/vouchers/campaigns", { method: "POST", body: JSON.stringify({
        key: `spin_${crypto.randomUUID().replaceAll("-", "")}`, name: name.trim(),
        description: "Ưu đãi một lần từ vòng quay TXE PRO. Không quy đổi thành tiền mặt.", role,
        effects: [role === "chu-hang" ? "shipper_escrow_waiver" : benefit], usageMode: "single_use", grantQuantity: 1,
        startsAt: new Date().toISOString(), endsAt, requiresVerifiedKyc: role === "tai-xe" && requiresKyc, termsVersion: "v1",
      }) });
      setPending(voucher);
      const active = await postingRequest<Voucher>(`/admin/vouchers/campaigns/${voucher.id}/activate`, { method: "POST" }).catch(async error => {
        // Activation may have committed before a lost response. Recover that
        // campaign instead of forcing another template to be created.
        const found = await postingRequest<{ items: Voucher[] }>(`/admin/vouchers/campaigns?includeSpinRewards=true&role=${encodeURIComponent(role)}&status=active&limit=100&page=1`);
        const existing = found.items.find(item => item.id === voucher.id);
        if (existing) return existing;
        throw error;
      });
      onCreated(active); setPending(null); setOpen(false);
      toast.success("Đã tạo voucher để cấu hình quà. Chưa cấp voucher cho người dùng.");
    } catch (error) { toast.error(error instanceof Error ? error.message : "Chưa tạo được voucher."); }
    finally { setBusy(false); onBusyChange(false); lock.current = false; }
  }
  if (!open) return <button type="button" className={s.secondary} onClick={() => setOpen(true)}><Plus size={16}/>Tạo voucher cho vòng quay</button>;
  return <div className={s.voucherSetup}>
    <strong><Ticket size={16}/>Voucher dùng một lần</strong>
    <p>Voucher được mở để chọn làm quà; thao tác này chưa cấp quà cho người dùng. Điều kiện dùng voucher vẫn theo quy tắc đặt/nhận đơn hiện có.</p>
    {role === "chu-hang" && <p className={s.note}>Không dùng quyền miễn ký quỹ làm quà nếu nhóm chủ hàng đã có quyền tương đương không giới hạn.</p>}
    <label>Tên voucher<input maxLength={160} value={name} disabled={busy || !!pending} onChange={e => setName(e.target.value)}/></label>
    {role === "tai-xe" && <label>Quyền lợi<select value={benefit} disabled={busy || !!pending} onChange={e => setBenefit(e.target.value)}><option value="driver_platform_fee_waiver">Miễn phí nền tảng tài xế</option><option value="driver_escrow_waiver">Miễn ký quỹ tài xế</option></select></label>}
    <div className={s.actions}><button type="button" className={s.secondary} disabled={busy} onClick={() => setOpen(false)}>Đóng</button><button type="button" className={s.primary} disabled={busy || !name.trim()} onClick={() => void create()}>{busy ? "Đang tạo…" : pending ? "Thử mở lại voucher đã tạo" : "Tạo voucher sẵn sàng sử dụng"}</button></div>
  </div>;
}
