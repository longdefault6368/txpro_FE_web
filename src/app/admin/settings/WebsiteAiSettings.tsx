"use client";
import { useEffect, useState } from "react";
import { API_BASE, fetchWithAuth } from "@/utils/api";
type Config = { provider?: "gemini" | "vertex"; vertexProjectId?: string; vertexLocation?: string; vertexAuthMode?: string; enabled: boolean; appChatEnabled: boolean; model: string; dailyLimit: number; hasApiKey: boolean; encryptionConfigured: boolean; vehicleAnalysisEnabled: boolean; vehicleModel: string; vehicleDailyLimit: number };
export default function WebsiteAiSettings() {
  const [config, setConfig] = useState<Config | null>(null);
  const [savedSignature, setSavedSignature] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => {
    let active = true;
    void fetchWithAuth(`${API_BASE}/admin/settings/website-ai`).then(async res => {
      if (res.status === 403) return;
      if (!res.ok) throw new Error();
      const json = await res.json();
      if (active) { setConfig(json.data); setSavedSignature(JSON.stringify(json.data)); }
    }).catch(() => { if (active) setMessage("Chưa tải được cấu hình AI. Kiểm tra backend đã được cập nhật."); });
    return () => { active = false; };
  }, []);
  async function submit(test = false, vertexProbe = false) {
    if (!config || busy) return;
    setBusy(true); setMessage("");
    try {
      const res = await fetchWithAuth(`${API_BASE}/admin/settings/website-ai${vertexProbe ? "/vertex-test" : test ? "/test" : ""}`, {
        method: test || vertexProbe ? "POST" : "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(vertexProbe ? { vertexProjectId: config.vertexProjectId || "", vertexLocation: config.vertexLocation || "global", model: config.model } : test ? {} : { enabled: config.enabled, appChatEnabled: config.appChatEnabled === true, model: config.model, dailyLimit: config.dailyLimit,
          vehicleAnalysisEnabled: config.vehicleAnalysisEnabled, vehicleModel: config.vehicleModel, vehicleDailyLimit: config.vehicleDailyLimit,
          provider: config.provider || "gemini", vertexProjectId: config.vertexProjectId || "", vertexLocation: config.vertexLocation || "global",
          ...(apiKey.trim() ? { apiKey: apiKey.trim() } : {}) }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || "Không thể cập nhật AI.");
      if (!test && !vertexProbe) { setConfig(json.data); setSavedSignature(JSON.stringify(json.data)); setApiKey(""); }
      setMessage(vertexProbe ? json.data.message : test ? `Kết nối model chat thành công: ${json.data.message}` : "Đã lưu cấu hình AI.");
    } catch (e) { setMessage(e instanceof Error ? e.message : "Không thể kết nối."); }
    finally { setBusy(false); }
  }
  if (!config && !message) return null;
  const field = "mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-slate-900 focus:border-primary-500 focus:outline-none";
  return <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
    <h2 className="text-lg font-bold text-slate-900">AI — Chat và hồ sơ phương tiện</h2>
    <p className="mt-1 text-sm text-slate-500">Chọn Gemini API hoặc Google Cloud Vertex AI cho chat website, app và ảnh hồ sơ xe. Giữ công tắc và model riêng cho từng chức năng. Không thay đổi VNPT KYC.</p>
    {message && <p role="status" className="mt-3 rounded-xl bg-slate-100 p-3 text-sm text-slate-800">{message}</p>}
    {config && <form className="mt-4 space-y-4" onSubmit={e => { e.preventDefault(); void submit(); }}>
      <label className="block text-sm text-slate-700">Nhà cung cấp<select disabled={busy} className={field} value={config.provider || "gemini"} onChange={e => { setConfig({ ...config, provider: e.target.value as "gemini" | "vertex" }); setApiKey(""); }}><option value="gemini">Gemini Developer API — API key</option><option value="vertex">Google Cloud Vertex AI — ADC / IAM</option></select></label>
      {config.provider === "vertex" && <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
        <p className="text-sm text-slate-600">Cần bật billing, API và cấp quyền Vertex AI cho danh tính backend trên Google Cloud. Chuyển nhà cung cấp không tự bật billing hoặc bảo đảm hết lỗi truy cập.</p>
        <div className="grid gap-4 md:grid-cols-2">
          <label className="text-sm">Google Cloud Project ID<input required disabled={busy} pattern="[a-z][a-z0-9-]{4,61}[a-z0-9]" maxLength={63} placeholder="my-project-123456" value={config.vertexProjectId || ""} onChange={e => setConfig({ ...config, vertexProjectId: e.target.value.trim() })} className={field} /></label>
          <label className="text-sm">Location<input required disabled={busy} maxLength={40} placeholder="global" value={config.vertexLocation || "global"} onChange={e => setConfig({ ...config, vertexLocation: e.target.value.trim() })} className={field} /></label>
        </div>
        <p className="text-xs text-slate-500">Dùng global hoặc region có hỗ trợ model đã chọn. Xác thực trên server: {config.vertexAuthMode === "credential_file" ? "file cấu hình riêng cho Vertex" : "Application Default Credentials (ADC)"}. Không nhập private key ở đây. API key Gemini cũ được giữ để có thể chuyển lại.</p>
        <p className="text-xs text-slate-500">Có thể thử trước khi lưu, không chuyển luồng người dùng. Dùng model chat bên dưới; tối đa 5 lượt/ngày UTC, có thể tính phí Google Cloud.</p>
        <button type="button" disabled={busy || !config.vertexProjectId?.trim()} onClick={() => void submit(false, true)} className="rounded-xl border border-primary-200 bg-white px-4 py-2.5 text-sm font-semibold text-primary-700 disabled:opacity-50">Thử Vertex trước khi lưu</button>
      </div>}
      {config.provider !== "vertex" && !config.encryptionConfigured && <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">Backend cần WEBSITE_AI_ENCRYPTION_KEY trước khi lưu API key.</p>}
      <label className="flex items-center gap-2"><input type="checkbox" checked={config.enabled} disabled={busy} onChange={e => setConfig({ ...config, enabled: e.target.checked })} />Bật trợ lý AI trên website</label>
      <label className="flex items-center gap-2"><input type="checkbox" checked={config.appChatEnabled === true} disabled={busy} onChange={e => setConfig({ ...config, appChatEnabled: e.target.checked })} />Bật trợ lý AI trên app (tài xế và chủ hàng)</label>
      <p className="text-xs text-slate-500">Chat app và website dùng chung model và nhà cung cấp, có công tắc riêng. Giới hạn ngày áp dụng riêng cho từng kênh; đây là giới hạn lượt gọi của TXE PRO, không phải trần chi phí Google Cloud.</p>
      <label className="flex items-center gap-2"><input type="checkbox" checked={config.vehicleAnalysisEnabled === true} disabled={busy} onChange={e => setConfig({ ...config, vehicleAnalysisEnabled: e.target.checked })} />Phân tích cà vẹt và ảnh biển số phương tiện mới</label>
      <p className="text-xs text-amber-800">Nhóm 2 — xe công trình: có ảnh tải lên hợp lệ thì tự duyệt, không yêu cầu cà vẹt hoặc biển số. Nhóm 1: đối chiếu ảnh xe và cà vẹt, không yêu cầu ký hiệu V. Nhóm 3: cần đọc rõ ký hiệu V trên cà vẹt và thông tin khớp; không suy đoán từ màu biển số. Ảnh không rõ hoặc AI tắt/lỗi ở nhóm cần phân tích sẽ chờ kiểm tra. Cấu hình không tự đổi trạng thái xe cũ.</p>
      <div className="grid gap-4 md:grid-cols-2">
        <label className="text-sm">Model phân tích ảnh<input required pattern="gemini-[a-z0-9.-]+" className={field} value={config.vehicleModel || config.model} disabled={busy} onChange={e => setConfig({ ...config, vehicleModel: e.target.value })} /></label>
        <label className="text-sm">Giới hạn phân tích/ngày (UTC)<input required type="number" min={1} max={2000} className={field} value={config.vehicleDailyLimit || 200} disabled={busy} onChange={e => setConfig({ ...config, vehicleDailyLimit: Number(e.target.value) })} /></label>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <label className="text-sm">Model chat<input required pattern="gemini-[a-z0-9.-]+" className={field} value={config.model} disabled={busy} onChange={e => setConfig({ ...config, model: e.target.value })} /></label>
        <label className="text-sm">Giới hạn lượt/ngày (UTC)<input required type="number" min={1} max={10000} className={field} value={config.dailyLimit} disabled={busy} onChange={e => setConfig({ ...config, dailyLimit: Number(e.target.value) })} /></label>
      </div>
      {config.provider !== "vertex" && <label className="block text-sm">API key — {config.hasApiKey ? "đã cấu hình; để trống để giữ nguyên" : "chưa cấu hình"}<input type="password" autoComplete="new-password" maxLength={512} className={field} value={apiKey} disabled={busy || !config.encryptionConfigured} onChange={e => setApiKey(e.target.value)} /></label>}
      <p className="text-xs text-slate-500">Lưu trước khi kiểm tra. Nút kiểm tra gọi model chat bằng câu thử ngắn, không gửi ảnh giấy tờ. Lượt thử có thể tính phí và tính vào giới hạn API. Không tự thử nhà cung cấp khác khi có lỗi.</p>
      <div className="flex flex-wrap gap-2">
        <button disabled={busy} className="rounded-xl bg-primary-600 px-5 py-2.5 font-semibold text-white disabled:opacity-50">{busy ? "Đang xử lý…" : "Lưu cấu hình AI"}</button>
        <button type="button" disabled={busy || JSON.stringify(config) !== savedSignature || (config.provider !== "vertex" && !config.hasApiKey) || !!apiKey} onClick={() => void submit(true)} className="rounded-xl border border-slate-300 px-5 py-2.5 font-semibold text-slate-700 disabled:opacity-50">Kiểm tra kết nối</button>
      </div>
    </form>}
  </section>;
}
