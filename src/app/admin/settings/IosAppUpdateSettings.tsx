"use client";
import { useEffect, useState } from "react";
import { Smartphone, RefreshCw } from "lucide-react";
import { API_BASE, fetchWithAuth } from "@/utils/api";
type Notes = { vi: string; en: string; zh: string };
type Policy = { enabled: boolean; latestVersion: string; minimumVersion: string; reminderHours: number; notes: Notes; sampleNotes: Notes; storeUrl: string };
const field = "mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-slate-900 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-100";
const versionPattern = "[0-9]{1,5}(\\.[0-9]{1,5}){0,2}";
const endpoint = `${API_BASE}/admin/settings/app-update/ios`;
export default function IosAppUpdateSettings() {
  const [policy, setPolicy] = useState<Policy | null>(null);
  const [busy, setBusy] = useState(true);
  const [message, setMessage] = useState("");
  const [failed, setFailed] = useState(false);
  const [reload, setReload] = useState(0);
  useEffect(() => {
    let active = true;
    void fetchWithAuth(endpoint, { cache: "no-store" }).then(async res => {
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Chưa tải được cấu hình iOS. Kiểm tra backend đã được cập nhật.");
      if (active) { setPolicy(data.data); setMessage(""); setFailed(false); }
    }).catch(e => { if (active) { setFailed(true); setMessage(e instanceof Error ? e.message : "Chưa tải được cấu hình iOS."); } })
      .finally(() => { if (active) setBusy(false); });
    return () => { active = false; };
  }, [reload]);
  async function save(e: React.FormEvent) {
    e.preventDefault(); if (!policy || busy) return;
    setBusy(true); setMessage(""); setFailed(false);
    try {
      const { enabled, latestVersion, minimumVersion, reminderHours, notes } = policy;
      const res = await fetchWithAuth(endpoint, { method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled, latestVersion, minimumVersion, reminderHours, notes }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Không lưu được cấu hình iOS. Phiên bản tối thiểu không được lớn hơn phiên bản mới nhất.");
      setPolicy(data.data); setMessage("Đã lưu cấu hình cập nhật iOS.");
    } catch (e) { setFailed(true); setMessage(e instanceof Error ? e.message : "Không lưu được cấu hình iOS."); }
    finally { setBusy(false); }
  }
  return <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
    <div className="flex items-center justify-between gap-4">
      <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900"><Smartphone className="size-5 text-primary-600" />Cập nhật ứng dụng iOS</h2>
      <button type="button" disabled={busy} aria-label="Tải lại cấu hình iOS" onClick={() => { setBusy(true); setReload(n => n + 1); }} className="rounded-xl p-2 text-slate-600 disabled:opacity-50"><RefreshCw className="size-4" /></button>
    </div>
    <p className="mt-2 text-sm text-slate-600">Chỉ bật sau khi phiên bản mới đã được phát hành trên App Store. iOS dùng phiên bản hiển thị như 1.0.2, không dùng VersionCode Android hoặc số build TestFlight.</p>
    {message && <p role="status" className={`mt-4 rounded-xl p-3 text-sm ${failed ? "bg-red-50 text-red-800" : "bg-emerald-50 text-emerald-800"}`}>{message}</p>}
    {!policy && busy && <p className="mt-4 text-sm text-slate-500">Đang tải cấu hình…</p>}
    {policy && <form onSubmit={save} className="mt-5 space-y-5"><fieldset disabled={busy} className="space-y-5 disabled:opacity-60">
      <label className="flex items-center gap-3 font-semibold text-slate-800"><input type="checkbox" checked={policy.enabled} onChange={e => setPolicy({ ...policy, enabled: e.target.checked })} />Bật thông báo phiên bản mới trên iPhone/iPad</label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm text-slate-700">Phiên bản mới nhất<input required={policy.enabled} pattern={versionPattern} maxLength={17} placeholder="Ví dụ: 1.0.2" className={field} value={policy.latestVersion} onChange={e => setPolicy({ ...policy, latestVersion: e.target.value })} /></label>
        <label className="text-sm text-slate-700">Phiên bản tối thiểu<input pattern={versionPattern} maxLength={17} placeholder="Để trống nếu chỉ nhắc" className={field} value={policy.minimumVersion} onChange={e => setPolicy({ ...policy, minimumVersion: e.target.value })} /><span className="mt-1 block text-xs text-slate-500">Bản thấp hơn số này cần cập nhật. App xác minh phiên bản App Store và hoãn khi có chuyến/cuộc gọi.</span></label>
        <label className="text-sm text-slate-700">Nhắc lại sau (giờ)<input required type="number" min={1} max={720} step={1} className={field} value={policy.reminderHours} onChange={e => setPolicy({ ...policy, reminderHours: Number(e.target.value) })} /></label>
        <label className="text-sm text-slate-700">Trang App Store TXE PRO<input readOnly className={`${field} bg-slate-50 text-xs`} value={policy.storeUrl} /><span className="mt-1 block text-xs text-slate-500">Liên kết đúng ứng dụng đã được cố định để tránh dẫn nhầm app.</span></label>
      </div>
      <button type="button" disabled={!policy.sampleNotes} onClick={() => setPolicy({ ...policy, notes: { ...policy.sampleNotes } })} className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 disabled:opacity-50">Điền nội dung mẫu</button>
      <div className="grid gap-4 lg:grid-cols-3">{([['vi', 'Nội dung tiếng Việt'], ['en', 'Nội dung tiếng Anh'], ['zh', 'Nội dung tiếng Trung']] as const).map(([locale, label]) => <label key={locale} className="text-sm text-slate-700">{label}<textarea maxLength={1200} rows={4} className={field} value={policy.notes[locale]} onChange={e => setPolicy({ ...policy, notes: { ...policy.notes, [locale]: e.target.value } })} /></label>)}</div>
      <button className="rounded-xl bg-primary-600 px-5 py-2.5 font-semibold text-white disabled:opacity-50">{busy ? "Đang lưu…" : "Lưu cấu hình cập nhật iOS"}</button>
    </fieldset><p className="text-xs leading-5 text-slate-500">Nút Cập nhật mở App Store để người dùng tải phiên bản mới. Khi không xác minh được phiên bản tại khu vực App Store của người dùng, app sẽ hoãn nhắc thay vì khóa sử dụng. Tính năng cần được tích hợp trong bản iOS đang cài.</p></form>}
  </section>;
}
