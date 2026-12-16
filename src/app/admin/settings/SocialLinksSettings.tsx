"use client";
import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Plus, Share2, Trash2 } from "lucide-react";
import { API_BASE, fetchWithAuth } from "@/utils/api";

type Platform = { id: string; label: string; hosts: string[] };
type Link = { platform: string; url: string; enabled: boolean };
const input = "w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-100";
export default function SocialLinksSettings() {
  const [platforms, setPlatforms] = useState<Platform[]>([]);
  const [links, setLinks] = useState<Link[]>([]);
  const [busy, setBusy] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [message, setMessage] = useState("");
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    void fetchWithAuth(`${API_BASE}/admin/settings/social-links`, { signal: controller.signal, cache: "no-store" })
      .then(async res => {
        const body = await res.json();
        if (!res.ok) throw new Error(body.message || "Không tải được mạng xã hội.");
        if (!controller.signal.aborted) { setPlatforms(body.data.platforms); setLinks(body.data.links); setLoaded(true); }
      }).catch(error => { if (!controller.signal.aborted) { setFailed(true); setMessage(error.message); } })
      .finally(() => { if (!controller.signal.aborted) setBusy(false); });
    return () => controller.abort();
  }, []);
  function update(index: number, patch: Partial<Link>) { setLinks(old => old.map((row, i) => i === index ? { ...row, ...patch } : row)); }
  function move(index: number, direction: number) {
    setLinks(old => { const next = [...old]; [next[index], next[index + direction]] = [next[index + direction], next[index]]; return next; });
  }
  async function save(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setMessage(""); setFailed(false);
    try {
      const res = await fetchWithAuth(`${API_BASE}/admin/settings/social-links`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ links: links.map(link => ({ ...link, url: link.url.trim() })) }) });
      const body = await res.json();
      if (!res.ok) throw new Error(body.message || "Kiểm tra link HTTPS và nền tảng đã chọn.");
      setLinks(body.data.links); setMessage("Đã lưu. Icon sẽ hiển thị khi người dùng mở trang cá nhân trên app.");
    } catch (error) { setFailed(true); setMessage(error instanceof Error ? error.message : "Chưa lưu được cấu hình."); }
    finally { setBusy(false); }
  }
  return <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
    <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900"><Share2 className="size-5 text-primary-600" />Mạng xã hội trên app</h2>
    <p className="mt-2 text-sm text-slate-500">Hiển thị cuối trang cá nhân của tài xế và chủ hàng. Chọn nền tảng, nhập link HTTPS và sắp xếp thứ tự icon.</p>
    {message && <p role="status" className={`mt-4 rounded-xl p-3 text-sm ${failed ? "bg-amber-50 text-amber-800" : "bg-emerald-50 text-emerald-800"}`}>{message}</p>}
    {busy && !loaded && <p className="mt-4 text-sm text-slate-500">Đang tải…</p>}
    {loaded && <form onSubmit={save} className="mt-5"><fieldset disabled={busy} className="space-y-3 disabled:opacity-60">
      {!links.length && <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">Chưa có mạng xã hội. App sẽ ẩn phần này.</p>}
      {links.map((link, index) => <div key={index} className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-100 p-3">
        <select aria-label={`Mạng xã hội ${index + 1}`} className={`${input} sm:!w-44`} value={link.platform} onChange={event => update(index, { platform: event.target.value, url: "" })}>{platforms.filter(p => p.id === link.platform || !links.some(row => row.platform === p.id)).map(p => <option key={p.id} value={p.id}>{p.label}</option>)}</select>
        <input aria-label={`Link ${index + 1}`} required type="url" maxLength={2048} value={link.url} onChange={event => update(index, { url: event.target.value })} placeholder={`https://${platforms.find(p => p.id === link.platform)?.hosts[0] || "mastodon.social"}/…`} className={`${input} min-w-48 flex-1`} />
        <label className="flex items-center gap-2 text-sm text-slate-600"><input type="checkbox" checked={link.enabled} onChange={event => update(index, { enabled: event.target.checked })} />Hiện</label>
        <div className="flex gap-1">{[-1, 1].map(direction => <button key={direction} type="button" aria-label={direction < 0 ? "Đưa lên" : "Đưa xuống"} disabled={index + direction < 0 || index + direction >= links.length} onClick={() => move(index, direction)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-25">{direction < 0 ? <ArrowUp className="size-4" /> : <ArrowDown className="size-4" />}</button>)}<button type="button" aria-label="Xóa mạng xã hội" onClick={() => setLinks(old => old.filter((_, i) => i !== index))} className="rounded-lg p-2 text-red-600 hover:bg-red-50"><Trash2 className="size-4" /></button></div>
      </div>)}
      <div className="flex flex-wrap gap-3 pt-2"><button type="button" disabled={links.length >= platforms.length} onClick={() => { const next = platforms.find(p => !links.some(row => row.platform === p.id)); if (next) setLinks(old => [...old, { platform: next.id, url: "", enabled: true }]); }} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700"><Plus className="size-4" />Thêm mạng xã hội</button><button type="submit" className="rounded-xl bg-primary-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-700">{busy ? "Đang lưu…" : "Lưu mạng xã hội"}</button></div>
    </fieldset></form>}
  </section>;
}
