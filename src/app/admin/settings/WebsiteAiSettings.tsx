"use client";
import { useEffect, useState } from "react";
import { API_BASE, fetchWithAuth } from "@/utils/api";
type Config = { enabled: boolean; appChatEnabled: boolean; model: string; dailyLimit: number; hasApiKey: boolean; encryptionConfigured: boolean; vehicleAnalysisEnabled: boolean; vehicleModel: string; vehicleDailyLimit: number };
export default function WebsiteAiSettings() {
  const [config, setConfig] = useState<Config | null>(null);
  const [apiKey, setApiKey] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => {
    let active = true;
    void fetchWithAuth(`${API_BASE}/admin/settings/website-ai`).then(async res => {
      if (res.status === 403) return;
      if (!res.ok) throw new Error();
      const json = await res.json();
      if (active) setConfig(json.data);
    }).catch(() => { if (active) setMessage("Chưa tải được cấu hình AI. Kiểm tra backend đã được cập nhật."); });
    return () => { active = false; };
  }, []);
  async function submit(test = false) {
    if (!config || busy) return;
    setBusy(true); setMessage("");
    try {
      const res = await fetchWithAuth(`${API_BASE}/admin/settings/website-ai${test ? "/test" : ""}`, {
        method: test ? "POST" : "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(test ? {} : { enabled: config.enabled, appChatEnabled: config.appChatEnabled === true, model: config.model, dailyLimit: config.dailyLimit,
          vehicleAnalysisEnabled: config.vehicleAnalysisEnabled, vehicleModel: config.vehicleModel, vehicleDailyLimit: config.vehicleDailyLimit,
          ...(apiKey.trim() ? { apiKey: apiKey.trim() } : {}) }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || "Không thể cập nhật AI.");
      if (!test) { setConfig(json.data); setApiKey(""); }
      setMessage(test ? `Kết nối thành công: ${json.data.message}` : "Đã lưu cấu hình chat website.");
    } catch (e) { setMessage(e instanceof Error ? e.message : "Không thể kết nối."); }
    finally { setBusy(false); }
  }
  if (!config && !message) return null;
  const field = "mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-slate-900 focus:border-primary-500 focus:outline-none";
  return <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
    <h2 className="text-lg font-bold text-slate-900">Gemini — Chat và hồ sơ phương tiện</h2>
    <p className="mt-1 text-sm text-slate-500">Dùng chung khóa bảo mật, bật/tắt và chọn model riêng cho chat website và ảnh hồ sơ xe. Không thay đổi VNPT KYC.</p>
    {message && <p role="status" className="mt-3 rounded-xl bg-slate-100 p-3 text-sm text-slate-800">{message}</p>}
    {config && <form className="mt-4 space-y-4" onSubmit={e => { e.preventDefault(); void submit(); }}>
      {!config.encryptionConfigured && <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">Backend cần WEBSITE_AI_ENCRYPTION_KEY trước khi lưu API key.</p>}
      <label className="flex items-center gap-2"><input type="checkbox" checked={config.enabled} disabled={busy} onChange={e => setConfig({ ...config, enabled: e.target.checked })} />Bật trợ lý Gemini trên website</label>
      <label className="flex items-center gap-2"><input type="checkbox" checked={config.appChatEnabled === true} disabled={busy} onChange={e => setConfig({ ...config, appChatEnabled: e.target.checked })} />Bật trợ lý Gemini trên app (tài xế và chủ hàng)</label>
      <p className="text-xs text-slate-500">Chat app và website dùng chung model/key, có công tắc riêng. Giới hạn ngày áp dụng riêng cho từng kênh.</p>
      <label className="flex items-center gap-2"><input type="checkbox" checked={config.vehicleAnalysisEnabled === true} disabled={busy} onChange={e => setConfig({ ...config, vehicleAnalysisEnabled: e.target.checked })} />Phân tích cà vẹt và ảnh biển số phương tiện mới</label>
      <p className="text-xs text-amber-800">Xe công trình luôn chờ admin. Ô tô biển trắng chưa được hoạt động. Ảnh không rõ hoặc AI tắt/lỗi sẽ chờ duyệt, không tự kích hoạt. Không đổi trạng thái xe cũ.</p>
      <div className="grid gap-4 md:grid-cols-2">
        <label className="text-sm">Model phân tích ảnh<input required pattern="gemini-[a-z0-9.-]+" className={field} value={config.vehicleModel || config.model} disabled={busy} onChange={e => setConfig({ ...config, vehicleModel: e.target.value })} /></label>
        <label className="text-sm">Giới hạn phân tích/ngày (UTC)<input required type="number" min={1} max={2000} className={field} value={config.vehicleDailyLimit || 200} disabled={busy} onChange={e => setConfig({ ...config, vehicleDailyLimit: Number(e.target.value) })} /></label>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <label className="text-sm">Model chat<input required pattern="gemini-[a-z0-9.-]+" className={field} value={config.model} disabled={busy} onChange={e => setConfig({ ...config, model: e.target.value })} /></label>
        <label className="text-sm">Giới hạn lượt/ngày (UTC)<input required type="number" min={1} max={10000} className={field} value={config.dailyLimit} disabled={busy} onChange={e => setConfig({ ...config, dailyLimit: Number(e.target.value) })} /></label>
      </div>
      <label className="block text-sm">API key — {config.hasApiKey ? "đã cấu hình; để trống để giữ nguyên" : "chưa cấu hình"}<input type="password" autoComplete="new-password" maxLength={512} className={field} value={apiKey} disabled={busy || !config.encryptionConfigured} onChange={e => setApiKey(e.target.value)} /></label>
      <p className="text-xs text-slate-500">Lưu trước khi kiểm tra. Lượt kiểm tra tính vào giới hạn API. Khóa được mã hóa và không trả lại qua API.</p>
      <div className="flex flex-wrap gap-2">
        <button disabled={busy} className="rounded-xl bg-primary-600 px-5 py-2.5 font-semibold text-white disabled:opacity-50">{busy ? "Đang xử lý…" : "Lưu cấu hình AI"}</button>
        <button type="button" disabled={busy || !config.hasApiKey || !!apiKey} onClick={() => void submit(true)} className="rounded-xl border border-slate-300 px-5 py-2.5 font-semibold text-slate-700 disabled:opacity-50">Kiểm tra kết nối</button>
      </div>
    </form>}
  </section>;
}
