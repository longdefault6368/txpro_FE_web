"use client";

import { useEffect, useState } from "react";
import { Check, Clock, RefreshCw, X } from "lucide-react";
import { fetchWithAuth, API_BASE } from "@/utils/api";
import { getServerMediaUrl } from "@/utils/media";
import { useToast } from "@/context/ToastContext";

type Application = {
  _id: string;
  targetVehicleId?: string | null;
  documentPolicy: { reason: string };
  vehicle: { type: string; vehicleTypeChild?: string; brand?: string; plateNumber: string;
    ownerName?: string; licenseImages: string[] };
};
const reasons: Record<string, string> = {
  ai_unavailable: "Chưa có kết quả AI",
  required_images_missing: "Cần kiểm tra ảnh hồ sơ",
  registration_unclear: "Ảnh cà vẹt chưa rõ",
  registration_plate_mismatch: "Biển số nhập và cà vẹt không khớp",
  plate_declared_for_review: "Biển số do tài xế nhập. Cần đối chiếu với ảnh cà vẹt.",
  manual_approval_configured: "Hồ sơ được chuyển đến admin theo chế độ duyệt tay.",
  vehicle_group_mismatch: "Nhóm phương tiện không khớp",
  vehicle_photo_unclear: "Ảnh phương tiện chưa rõ biển số",
  vehicle_plate_mismatch: "Biển số trên ảnh xe và cà vẹt không khớp",
  vehicle_type_unclear_or_mismatch: "Chưa xác định đúng loại phương tiện",
  registration_marker_unclear: "Chưa đọc rõ ký hiệu kinh doanh trên cà vẹt",
};

async function fetchApplications(userId: string, signal?: AbortSignal): Promise<Application[]> {
  const response = await fetchWithAuth(`${API_BASE}/admin/users/${userId}/vehicle-applications`, { signal });
  const body = await response.json();
  if (!response.ok) throw new Error(body.message || "Chưa tải được hồ sơ chờ kiểm tra");
  return body.data?.applications || [];
}

export function VehicleApplicationReviews({ userId, onApproved }: { userId: string; onApproved: () => void }) {
  const { toast } = useToast();
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [confirmation, setConfirmation] = useState<{ id: string; action: "approve" | "reject" } | null>(null);
  async function load() {
    try {
      const data = await fetchApplications(userId);
      setError(""); setApplications(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Chưa tải được hồ sơ");
    } finally { setLoading(false); }
  }
  useEffect(() => {
    const controller = new AbortController();
    fetchApplications(userId, controller.signal)
      .then(data => { if (!controller.signal.aborted) { setError(""); setApplications(data); } })
      .catch(e => { if (!controller.signal.aborted) setError(e instanceof Error ? e.message : "Chưa tải được hồ sơ"); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [userId]);

  async function review() {
    if (!confirmation || busy) return;
    setBusy(confirmation.id);
    try {
      const approve = confirmation.action === "approve";
      const response = await fetchWithAuth(`${API_BASE}/admin/users/${userId}/vehicle-applications/${confirmation.id}${approve ? "/approve" : ""}`,
        { method: approve ? "POST" : "DELETE",
          headers: { "Content-Type": "application/json" },
          ...(approve ? {} : { body: JSON.stringify({ reason: rejectionReason.trim() }) }) });
      const body = await response.json();
      if (!response.ok) throw new Error(body.message || "Chưa xử lý được hồ sơ");
      toast.success(approve ? "Đã duyệt phương tiện" : "Đã loại hồ sơ chờ kiểm tra");
      setConfirmation(null); setRejectionReason(""); setLoading(true); await load(); if (approve) onApproved();
    } catch (e) { toast.error(e instanceof Error ? e.message : "Chưa xử lý được hồ sơ"); }
    finally { setBusy(null); }
  }

  if (!loading && !error && applications.length === 0) return null;
  return <section className="space-y-3 rounded-2xl border border-amber-200 bg-amber-50/60 p-4">
    <div className="flex items-center justify-between gap-3">
      <h3 className="flex items-center gap-2 text-sm font-bold text-amber-900"><Clock className="h-4 w-4" />Hồ sơ chờ kiểm tra ({applications.length})</h3>
      <button type="button" onClick={() => { setLoading(true); void load(); }} disabled={loading || !!busy} aria-label="Tải lại hồ sơ" className="rounded-lg p-2 text-amber-800 hover:bg-amber-100 disabled:opacity-50"><RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} /></button>
    </div>
    <p className="text-xs text-amber-900/80">Hồ sơ chưa phải phương tiện đã đăng ký. Kiểm tra ảnh và thông tin trước khi duyệt.</p>
    {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    {applications.map(a => <article key={a._id} className="space-y-3 rounded-xl border border-slate-200 bg-white p-3">
      <div><p className="text-sm font-bold text-slate-900">{a.vehicle.plateNumber} · {a.vehicle.brand || a.vehicle.type}</p>
        <p className="text-xs text-slate-600">{a.vehicle.vehicleTypeChild || a.vehicle.type}{a.targetVehicleId ? " · Cập nhật phương tiện" : " · Đăng ký mới"}</p>
        {a.vehicle.ownerName && <p className="text-xs text-slate-600">Chủ xe: {a.vehicle.ownerName}</p>}
        <p className="mt-1 text-xs font-medium text-amber-800">{reasons[a.documentPolicy.reason] || "Cần kiểm tra thủ công"}</p></div>
      <div className="flex flex-wrap gap-2">{a.vehicle.licenseImages.map((src, i) => <a key={`${src}-${i}`} href={getServerMediaUrl(src) || undefined} target="_blank" rel="noopener noreferrer" className="block h-20 w-24 overflow-hidden rounded-lg border border-slate-200" aria-label={`Xem ảnh hồ sơ ${i + 1}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={getServerMediaUrl(src) || undefined} alt={`Ảnh hồ sơ ${i + 1}`} loading="lazy" className="h-full w-full object-cover" />
      </a>)}</div>
      {confirmation?.id === a._id ? <div className="space-y-2 rounded-lg bg-slate-50 p-3">
        <p className="text-xs text-slate-800">{confirmation.action === "approve" ? "Xác nhận thông tin và ảnh hồ sơ hợp lệ để duyệt phương tiện?" : "Loại hồ sơ này? Phương tiện đã duyệt trước đó được giữ nguyên."}</p>
        {confirmation.action === "reject" && <textarea aria-label="Lý do yêu cầu cập nhật" maxLength={500} value={rejectionReason} onChange={e => setRejectionReason(e.target.value)} placeholder="Lý do gửi cho tài xế (không bắt buộc)" className="w-full rounded-lg border border-slate-300 bg-white p-3 text-sm text-slate-900" />}
        <div className="flex gap-2"><button type="button" disabled={!!busy} onClick={() => void review()} className="rounded-lg bg-primary-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">{busy ? "Đang xử lý..." : "Xác nhận"}</button>
          <button type="button" disabled={!!busy} onClick={() => setConfirmation(null)} className="px-3 py-2 text-xs text-slate-700">Quay lại</button></div>
      </div> : <div className="flex gap-2"><button type="button" disabled={!!busy} onClick={() => setConfirmation({ id: a._id, action: "approve" })} className="inline-flex items-center gap-1 rounded-lg bg-primary-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"><Check className="h-3.5 w-3.5" />Duyệt phương tiện</button>
        <button type="button" disabled={!!busy} onClick={() => { setRejectionReason(""); setConfirmation({ id: a._id, action: "reject" }); }} className="inline-flex items-center gap-1 rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 disabled:opacity-50"><X className="h-3.5 w-3.5" />Loại hồ sơ</button></div>}
    </article>)}
  </section>;
}
