"use client";
import { useEffect, useState } from "react";
import { Smartphone, RefreshCw } from "lucide-react";
import { API_BASE, fetchWithAuth } from "@/utils/api";

type Policy = { sampleNotes?: { vi: string; en: string; zh: string }; enabled: boolean; latestBuild: number; minimumBuild: number; versionName: string;
  reminderHours: number; notes: { vi: string; en: string; zh: string } };
const field = "mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-slate-900 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-100";
export default function AppUpdateSettings() {
  const [policy, setPolicy] = useState<Policy | null>(null);
  const [busy, setBusy] = useState(true);
  const [message, setMessage] = useState("");
  const [failed, setFailed] = useState(false);
  async function load() {
    setBusy(true); setMessage(""); setFailed(false);
    try {
      const res = await fetchWithAuth(`${API_BASE}/admin/settings/app-update`, { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Chưa tải được cấu hình cập nhật.");
      setPolicy(data.data);
    } catch (e) { setFailed(true); setMessage(e instanceof Error ? e.message : "Chưa tải được cấu hình."); }
    finally { setBusy(false); }
  }
  useEffect(() => {
    let active = true;
    void fetchWithAuth(`${API_BASE}/admin/settings/app-update`, { cache: "no-store" })
      .then(async res => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || "Chưa tải được cấu hình cập nhật.");
        if (active) setPolicy(data.data);
      }).catch(e => { if (active) { setFailed(true); setMessage(e instanceof Error ? e.message : "Chưa tải được cấu hình."); } })
      .finally(() => { if (active) setBusy(false); });
    return () => { active = false; };
  }, []);
  async function save(e: React.FormEvent) {
    e.preventDefault(); if (!policy || busy) return;
    if (policy.minimumBuild > policy.latestBuild || (policy.enabled && policy.latestBuild < 1)) {
      setFailed(true); setMessage("VersionCode tối thiểu phải nhỏ hơn hoặc bằng bản mới nhất. Khi bật, bản mới nhất phải lớn hơn 0."); return;
    }
    setBusy(true); setMessage(""); setFailed(false);
    try {
      const { enabled, latestBuild, minimumBuild, versionName, reminderHours, notes } = policy;
      const res = await fetchWithAuth(`${API_BASE}/admin/settings/app-update`, {
        method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled, latestBuild, minimumBuild, versionName, reminderHours, notes }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Không lưu được cấu hình.");
      setPolicy(data.data); setMessage("Đã lưu cấu hình cập nhật Android.");
    } catch (e) { setFailed(true); setMessage(e instanceof Error ? e.message : "Không lưu được cấu hình."); }
    finally { setBusy(false); }
  }
  return <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
    <div className="flex items-center justify-between gap-4">
      <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900"><Smartphone className="size-5 text-primary-600" />Cập nhật ứng dụng Android</h2>
      <button type="button" disabled={busy} onClick={() => void load()} aria-label="Tải lại cấu hình cập nhật" className="rounded-xl p-2 text-slate-600 disabled:opacity-50"><RefreshCw className="size-4" /></button>
    </div>
    <p className="mt-2 text-sm text-slate-600">Chỉ bật sau khi bản mới đã được duyệt và phát hành trên CH Play. VersionCode là BuildNumber khi build app, khác tên phiên bản 1.0.0.</p>
    {message && <p role="status" className={`mt-4 rounded-xl p-3 text-sm ${failed ? "bg-red-50 text-red-800" : "bg-emerald-50 text-emerald-800"}`}>{message}</p>}
    {!policy && busy && <p className="mt-4 text-sm text-slate-500">Đang tải cấu hình…</p>}
    {policy && <form onSubmit={save} className="mt-5 space-y-5">
      <fieldset disabled={busy} className="space-y-5 disabled:opacity-60">
        <label className="flex items-center gap-3 font-semibold text-slate-800"><input type="checkbox" checked={policy.enabled} onChange={e => setPolicy({ ...policy, enabled: e.target.checked })} />Bật thông báo phiên bản mới</label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm text-slate-700">VersionCode mới nhất<input required type="number" min={policy.enabled ? 1 : 0} max={2100000000} step={1} className={field} value={policy.latestBuild} onChange={e => setPolicy({ ...policy, latestBuild: Number(e.target.value) })} /></label>
          <label className="text-sm text-slate-700">Tên phiên bản hiển thị<input maxLength={40} placeholder="Ví dụ: 1.0.1" className={field} value={policy.versionName} onChange={e => setPolicy({ ...policy, versionName: e.target.value })} /></label>
          <label className="text-sm text-slate-700">VersionCode tối thiểu<input required type="number" min={0} max={policy.latestBuild} step={1} className={field} value={policy.minimumBuild} onChange={e => setPolicy({ ...policy, minimumBuild: Number(e.target.value) })} /><span className="mt-1 block text-xs text-slate-500">Để 0 nếu chỉ nhắc; bản thấp hơn số này phải cập nhật khi không có chuyến/cuộc gọi đang diễn ra.</span></label>
          <label className="text-sm text-slate-700">Nhắc lại sau (giờ)<input required type="number" min={1} max={720} step={1} className={field} value={policy.reminderHours} onChange={e => setPolicy({ ...policy, reminderHours: Number(e.target.value) })} /></label>
        </div>
        <button type="button" disabled={!policy.sampleNotes} onClick={() => policy.sampleNotes && setPolicy({ ...policy, notes: { ...policy.sampleNotes } })} className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 disabled:opacity-50">Điền nội dung mẫu</button>
        <div className="grid gap-4 lg:grid-cols-3">{([['vi', 'Nội dung tiếng Việt'], ['en', 'Nội dung tiếng Anh'], ['zh', 'Nội dung tiếng Trung']] as const).map(([locale, label]) => <label key={locale} className="text-sm text-slate-700">{label}<textarea maxLength={1200} rows={4} className={field} value={policy.notes[locale]} onChange={e => setPolicy({ ...policy, notes: { ...policy.notes, [locale]: e.target.value } })} /></label>)}</div>
        <button className="rounded-xl bg-primary-600 px-5 py-2.5 font-semibold text-white disabled:opacity-50">{busy ? "Đang lưu…" : "Lưu cấu hình cập nhật"}</button>
      </fieldset>
      <p className="text-xs leading-5 text-slate-500">Chỉ app có tích hợp kiểm tra cập nhật mới hiển thị thông báo. Google Play quyết định bản nào khả dụng cho từng thiết bị và nhóm thử nghiệm. Không nâng bản tối thiểu trong lúc phát hành theo tỷ lệ.</p>
    </form>}
  </section>;
}
