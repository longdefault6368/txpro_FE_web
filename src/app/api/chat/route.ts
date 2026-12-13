import { NextResponse } from "next/server";
import { API_BASE } from "@/config/env";
export const dynamic = "force-dynamic";
export async function POST(req: Request) {
  try {
    if (Number(req.headers.get("content-length") || 0) > 100000) return NextResponse.json({ error: "Hội thoại quá dài." }, { status: 413 });
    const body = await req.text();
    if (body.length > 100000) return NextResponse.json({ error: "Hội thoại quá dài." }, { status: 413 });
    let parsed;
    try { parsed = JSON.parse(body); } catch { return NextResponse.json({ error: "Nội dung không hợp lệ." }, { status: 400 }); }
    const response = await fetch(`${API_BASE}/public/website-chat`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages: parsed?.messages }), signal: AbortSignal.timeout(30000), cache: "no-store",
    });
    const result = await response.json();
    if (!response.ok) return NextResponse.json({ error: result.message || "Trợ lý chưa sẵn sàng." }, { status: response.status });
    return new Response(result.data.message, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Chưa kết nối được trợ lý. Vui lòng sử dụng trang Liên hệ." }, { status: 503 });
  }
}
