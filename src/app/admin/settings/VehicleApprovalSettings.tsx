"use client";

import { useEffect, useState, type FormEvent } from "react";
import { ClipboardCheck } from "lucide-react";
import { API_BASE, fetchWithAuth } from "@/utils/api";

type ApprovalMode = "automatic" | "manual";
const endpoint = `${API_BASE}/admin/settings/vehicle-approval`;

export default function VehicleApprovalSettings() {
  const [mode, setMode] = useState<ApprovalMode | null>(null);
  const [savedMode, setSavedMode] = useState<ApprovalMode | null>(null);
  const [message, setMessage] = useState("");
  const [failed, setFailed] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    void fetchWithAuth(endpoint, { signal: controller.signal })
      .then(async response => {
        if (controller.signal.aborted) return;
        if (response.status === 403) {
          setHidden(true);
          return;
        }
        if (!response.ok) throw new Error();
        const body = await response.json();
        if (!controller.signal.aborted) {
          setMode(body.data.mode);
          setSavedMode(body.data.mode);
        }
      })
      .catch(() => {
        if (controller.signal.aborted) return;
        setFailed(true);
        setMessage("Chưa tải được cấu hình duyệt phương tiện.");
      });
    return () => controller.abort();
  }, []);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!mode || saving || mode === savedMode) return;
    setSaving(true);
    setMessage("");
    setFailed(false);
    try {
      const response = await fetchWithAuth(endpoint, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.message);
      setMode(body.data.mode);
      setSavedMode(body.data.mode);
      setMessage("Đã lưu chế độ duyệt phương tiện.");
    } catch (error) {
      setFailed(true);
      setMessage(error instanceof Error && error.message ? error.message : "Chưa lưu được cấu hình.");
    } finally {
      setSaving(false);
    }
  }

  if (hidden) return null;
  return <section id="vehicle-approval" className="scroll-mt-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
    <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
      <ClipboardCheck className="size-5 text-primary-600" /> Duyệt hồ sơ phương tiện
    </h2>
    <p className="mt-2 text-sm text-slate-600">
      Áp dụng cho hồ sơ có cà vẹt khi tài xế gửi mới hoặc gửi lại. Xe công trình dùng quy trình theo nhóm xe.
    </p>
    {mode && <form onSubmit={save} className="mt-4 space-y-3">
      <label className="block max-w-md text-sm font-semibold text-slate-700">
        Chế độ duyệt
        <select value={mode} disabled={saving} onChange={event => setMode(event.target.value as ApprovalMode)}
          className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-slate-900 focus:border-primary-500 focus:outline-none">
          <option value="automatic">Duyệt tự động</option>
          <option value="manual">Duyệt tay</option>
        </select>
      </label>
      <p className="text-sm text-slate-600">
        {mode === "manual"
          ? "Hồ sơ có cà vẹt được đưa vào danh sách chờ để quản trị viên xem ảnh và quyết định."
          : "Hệ thống kiểm tra ảnh theo nhóm xe. Hồ sơ chưa rõ hoặc có biển số do tài xế khai được đưa vào danh sách chờ."}
      </p>
      <button type="submit" disabled={saving || savedMode === mode}
        className="rounded-xl bg-primary-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
        {saving ? "Đang lưu…" : "Lưu chế độ duyệt"}
      </button>
    </form>}
    {!mode && !message && <p className="mt-4 text-sm text-slate-500">Đang tải cấu hình…</p>}
    {message && <p role="status" className={`mt-4 text-sm ${failed ? "text-rose-700" : "text-emerald-700"}`}>{message}</p>}
  </section>;
}
