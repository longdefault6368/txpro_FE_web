import Link from "next/link";
import Header from "@/components/common/Header";
import Footer from "@/components/common/Footer";
import { publicPageMetadata } from "@/lib/site-seo";

export const metadata = publicPageMetadata({
  path: "/huong-dan",
  title: "Hướng dẫn sử dụng ứng dụng TXE PRO",
  description: "Hướng dẫn chủ hàng và tài xế bằng ảnh chụp ứng dụng thực tế, kèm tài liệu PDF để tải về.",
});

export default function GuidePage() {
  return <><Header /><main className="mx-auto max-w-6xl px-5 py-16">
    <p className="mb-3 text-sm font-bold text-blue-600">ĐỒNG HÀNH CÙNG TXE PRO</p>
    <h1 className="text-3xl font-bold md:text-4xl">Hướng dẫn sử dụng ứng dụng</h1>
    <p className="mt-4 max-w-2xl text-base text-gray-600 dark:text-gray-300">Làm quen từng bước qua ảnh chụp ứng dụng thực tế. Chọn vai trò của bạn để bắt đầu hoặc tải tài liệu PDF để xem lại khi cần.</p>
    <div className="mt-10 grid gap-6 md:grid-cols-2">
      {[
        { role: "chu-hang", title: "Dành cho chủ hàng", text: "Tìm xe, chọn phương tiện, đặt chuyến và theo dõi hành trình vận chuyển." },
        { role: "tai-xe", title: "Dành cho tài xế", text: "Đăng tin xe trống, nhận đơn, cập nhật chuyến đi và xem đơn đã hoàn thành." },
      ].map(({ role, title, text }) => <section key={role} className="rounded-2xl border border-gray-200 p-7 dark:border-gray-700">
        <h2 className="text-2xl font-bold">{title}</h2>
        <p className="my-4 leading-relaxed text-gray-600 dark:text-gray-300">{text}</p>
        <div className="flex flex-wrap items-center gap-4">
          <a className="rounded-xl bg-blue-700 px-5 py-3 font-bold text-white hover:bg-blue-800" href={`/thong-tin/huong-dan-${role}`}>Xem hướng dẫn</a>
          <a className="font-bold text-blue-700 dark:text-blue-300" href={`/huong-dan-txepro/huong-dan-${role}.pdf`} download>Tải PDF</a>
        </div>
      </section>)}
    </div>
    <Link className="mt-9 inline-block font-bold text-blue-700 dark:text-blue-300" href="/tai-ung-dung">Tải ứng dụng TXE PRO →</Link>
  </main><Footer /></>;
}
