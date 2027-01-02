"use client";

import { useEffect, useState } from "react";
import { BellRing, CheckCircle2, ExternalLink, RefreshCw, Send, ShieldCheck } from "lucide-react";
import { API_BASE, fetchWithAuth } from "@/utils/api";

type Config = {
  enabled: boolean; chatId: string; includeBody: boolean; hasBotToken: boolean;
  encryptionConfigured: boolean; scope: string; workerEnabled: boolean;
  enabledAt: string | null; lastSentAt: string | null; lastTestAt: string | null;
  lastErrorCode: string | null; counts: Record<string, number>;
};
type Chat = { id: string; type: string; title: string };
const endpoint = `${API_BASE}/admin/settings/telegram-notifications`;
const field = "mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100";
const when = (value: string | null) => value ? new Date(value).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" }) : "Chưa có";

async function readResponse(res: Response) {
  const json = await res.json();
  if (!res.ok) throw new Error(json.message || "Chưa xử lý được cấu hình Telegram.");
  return json.data;
}

export default function TelegramNotificationSettings() {
  const [config, setConfig] = useState<Config | null>(null);
  const [saved, setSaved] = useState("");
  const [token, setToken] = useState("");
  const [removeToken, setRemoveToken] = useState(false);
  const [chats, setChats] = useState<Chat[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [failed, setFailed] = useState(false);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    void fetchWithAuth(endpoint, { signal: controller.signal }).then(async res => {
      if (res.status === 403) { setHidden(true); return; }
      const data = await readResponse(res) as Config;
      if (!controller.signal.aborted) { setConfig(data); setSaved(JSON.stringify(data)); }
    }).catch(() => { if (!controller.signal.aborted) { setFailed(true); setMessage("Chưa tải được cấu hình Telegram. Kiểm tra backend local đang chạy bản mới."); } });
    return () => controller.abort();
  }, []);

  const dirty = Boolean(token || removeToken || (config && JSON.stringify(config) !== saved));
  async function action(kind: "save" | "test" | "chats" | "refresh") {
    if (!config || busy) return;
    setBusy(true); setMessage(""); setFailed(false);
    try {
      const res = await fetchWithAuth(`${endpoint}${kind === "test" || kind === "chats" ? `/${kind}` : ""}`, {
        method: kind === "save" ? "PUT" : kind === "refresh" ? "GET" : "POST",
        ...(kind === "save" ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify({
          enabled: config.enabled, chatId: config.chatId.trim(), includeBody: config.includeBody,
          ...(token.trim() ? { botToken: token.trim() } : {}), removeBotToken: removeToken,
        }) } : {}),
      });
      const data = await readResponse(res);
      if (kind === "save" || kind === "refresh") {
        setConfig(data); setSaved(JSON.stringify(data)); setToken(""); setRemoveToken(false);
        setMessage(kind === "save" ? "Đã lưu cấu hình Telegram." : "Đã cập nhật trạng thái gửi.");
      } else if (kind === "chats") {
        setChats(data.chats || []);
        setMessage(data.chats?.length ? "Chọn cuộc trò chuyện ở dưới, sau đó lưu cấu hình." : "Chưa thấy cuộc trò chuyện. Bấm Start với bot hoặc gửi /start trong nhóm, rồi tìm lại.");
      } else {
        setMessage(data.message);
        const updated = await readResponse(await fetchWithAuth(endpoint));
        setConfig(updated); setSaved(JSON.stringify(updated));
      }
    } catch (error) {
      setFailed(true); setMessage(error instanceof Error ? error.message : "Chưa kết nối được Telegram.");
    } finally { setBusy(false); }
  }

  if (hidden) return null;
  return <section id="telegram-notifications" className="scroll-mt-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="flex items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary-50 text-primary-600"><Send size={22} /></span>
        <div><h2 className="text-lg font-bold text-slate-900">Thông báo Telegram</h2>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-500">Chuyển tiếp thông báo mới của TXE PRO tới bot quản trị. Thông báo trên ứng dụng vẫn hoạt động như hiện tại.</p></div>
      </div>
      {config && <span className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold uppercase text-slate-600">{config.scope}</span>}
    </div>

    {message && <p role="status" className={`mt-4 rounded-xl px-4 py-3 text-sm ${failed ? "bg-rose-50 text-rose-700" : "bg-emerald-50 text-emerald-800"}`}>{message}</p>}
    {!config && !message && <p className="mt-4 text-sm text-slate-500">Đang tải cấu hình…</p>}
    {config && <>
      <div className="mt-5 rounded-2xl border border-slate-100 bg-slate-50 p-4 text-sm leading-6 text-slate-600">
        <ol className="list-decimal space-y-1 pl-5">
          <li>Mở <a href="https://t.me/BotFather" target="_blank" rel="noreferrer" className="font-semibold text-primary-600">@BotFather <ExternalLink className="inline h-3 w-3" /></a>, gửi <b>/newbot</b> và lấy Bot Token.</li>
          <li>Lưu token tại đây. Mở bot vừa tạo và bấm <b>Start</b>, hoặc thêm bot vào nhóm quản trị rồi gửi <b>/start</b>.</li>
          <li>Bấm <b>Tìm Chat ID</b>, chọn nơi nhận, lưu lại và gửi thử. Sau khi nhận tin thử, bật chuyển tiếp.</li>
        </ol>
      </div>
      {(!config.encryptionConfigured || !config.workerEnabled) && <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
        {!config.encryptionConfigured && <p>Backend chưa có khóa mã hóa Bot Token. Cần hoàn tất cấu hình backend trước khi lưu token.</p>}
        {!config.workerEnabled && <p>Tiến trình chuyển tiếp đang tắt trên môi trường này. Bật tại backend rồi khởi động lại để sử dụng.</p>}
      </div>}
      <form className="mt-5 space-y-5" onSubmit={event => { event.preventDefault(); void action("save"); }}>
        <fieldset disabled={busy} className="space-y-5 disabled:opacity-70">
          <div className="grid gap-4 md:grid-cols-2">
            <label className="block text-sm font-semibold text-slate-700">Bot Token
              <input type="password" autoComplete="new-password" maxLength={160} value={token}
                disabled={!config.encryptionConfigured} className={field} placeholder={config.hasBotToken ? "Đã cấu hình — để trống để giữ nguyên" : "Nhập token do BotFather cấp"}
                onChange={event => { setToken(event.target.value); setRemoveToken(false); }} />
              <span className="mt-1 block text-xs font-normal text-slate-500">Token được mã hóa và không hiển thị lại sau khi lưu.</span>
            </label>
            <label className="block text-sm font-semibold text-slate-700">Chat ID hoặc tên kênh
              <input type="text" value={config.chatId} maxLength={64} placeholder="Ví dụ: -1001234567890" className={field} onChange={event => setConfig({ ...config, chatId: event.target.value })} />
              <span className="mt-1 block text-xs font-normal text-slate-500">Dùng ID chat riêng/nhóm hoặc @tenkenh mà bot có quyền gửi tin.</span>
            </label>
          </div>
          {chats.length > 0 && <label className="block text-sm font-semibold text-slate-700">Cuộc trò chuyện tìm được
            <select className={field} value={config.chatId} onChange={event => setConfig({ ...config, chatId: event.target.value })}>
              <option value="">Chọn nơi nhận thông báo</option>
              {chats.map(chat => <option key={chat.id} value={chat.id}>{chat.title} · {chat.type} · {chat.id}</option>)}
            </select>
          </label>}
          <div className="space-y-3 rounded-2xl border border-slate-200 p-4">
            <label className="flex items-center justify-between gap-4 text-sm text-slate-700"><span className="flex items-center gap-2 font-semibold"><BellRing size={17} />Bật chuyển tiếp thông báo</span>
              <input type="checkbox" role="switch" aria-label="Bật chuyển tiếp thông báo" checked={config.enabled} disabled={!config.workerEnabled} className="h-5 w-5 accent-primary-600" onChange={event => setConfig({ ...config, enabled: event.target.checked })} />
            </label>
            <label className="flex items-center justify-between gap-4 text-sm text-slate-700"><span>Kèm nội dung thông báo đã lọc thông tin nhạy cảm</span>
              <input type="checkbox" checked={config.includeBody} className="h-4 w-4 accent-primary-600" onChange={event => setConfig({ ...config, includeBody: event.target.checked })} />
            </label>
            {config.hasBotToken && <label className="flex items-center gap-2 text-xs text-slate-500"><input type="checkbox" checked={removeToken} onChange={event => { setRemoveToken(event.target.checked); setToken(""); if (event.target.checked) setConfig({ ...config, enabled: false }); }} />Xóa Bot Token đã lưu và tắt kết nối</label>}
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="submit" className="rounded-xl bg-primary-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Đang xử lý…" : "Lưu cấu hình"}</button>
            <button type="button" disabled={dirty || !config.hasBotToken} onClick={() => void action("chats")} className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 disabled:opacity-50">Tìm Chat ID</button>
            <button type="button" disabled={dirty || !config.hasBotToken || !config.chatId} onClick={() => void action("test")} className="flex items-center gap-2 rounded-xl border border-primary-200 bg-primary-50 px-4 py-2.5 text-sm font-semibold text-primary-700 disabled:opacity-50"><Send size={15} />Gửi thông báo thử</button>
            <button type="button" disabled={dirty} onClick={() => void action("refresh")} className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm text-slate-500 disabled:opacity-50"><RefreshCw size={15} />Làm mới</button>
          </div>
          {dirty && <p className="text-xs text-amber-700">Lưu thay đổi trước khi tìm Chat ID hoặc gửi thử.</p>}
        </fieldset>
      </form>
      <div className="mt-5 grid grid-cols-3 gap-3">
        {[["Đang chờ", config.counts.pending || 0], ["Đã gửi", config.counts.sent || 0], ["Gửi lỗi", config.counts.failed || 0]].map(([label, count]) => <div key={label} className="rounded-xl bg-slate-50 p-3"><div className="text-xs text-slate-500">{label}</div><div className="mt-1 text-lg font-bold text-slate-900">{count}</div></div>)}
      </div>
      <div className="mt-4 space-y-1 text-xs leading-5 text-slate-500">
        <p className="flex items-center gap-2"><CheckCircle2 size={14} />Gửi gần nhất: {when(config.lastSentAt)} · Gửi thử: {when(config.lastTestAt)}</p>
        {config.lastErrorCode && <p className="text-rose-600">Lỗi gần nhất: {config.lastErrorCode}</p>}
        <p className="flex items-start gap-2"><ShieldCheck size={15} className="mt-0.5 shrink-0" />Chỉ lấy thông báo mới phát sinh từ backend sau khi bật. Không chuyển tiếp OTP, mật khẩu, ảnh giấy tờ hoặc nội dung chat riêng. Không gửi lại lịch sử cũ.</p>
        <p>Áp dụng cho thông báo chung và tài khoản vừa hoàn tất đăng ký. Popup cục bộ và tín hiệu cuộc gọi không lưu vào thông báo sẽ không được chuyển tiếp. Khi nhiều thông báo, hệ thống xếp hàng theo giới hạn Telegram.</p>
      </div>
    </>}
  </section>;
}
