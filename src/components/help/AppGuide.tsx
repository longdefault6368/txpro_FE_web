"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Header from "@/components/common/Header";
import Footer from "@/components/common/Footer";
import guides from "@/lib/app-guides.json";
import styles from "./AppGuide.module.css";

export default function AppGuide({ role }: { role: "chu-hang" | "tai-xe" }) {
  const steps = guides[role];
  const driver = role === "tai-xe";
  const dialog = useRef<HTMLDialogElement>(null);
  const [selected, setSelected] = useState(0);
  const [active, setActive] = useState(0);
  const content = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const sections = Array.from(content.current?.querySelectorAll<HTMLElement>("section[id]") ?? []);
    let frame = 0;
    const update = () => {
      frame = 0;
      let current = 0;
      const line = Math.min(window.innerHeight * 0.35, 240);
      sections.forEach((section, index) => { if (section.getBoundingClientRect().top <= line) current = index; });
      setActive(current);
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => { cancelAnimationFrame(frame); window.removeEventListener("scroll", schedule); window.removeEventListener("resize", schedule); };
  }, [role]);
  const base = "/huong-dan-txepro/";
  const menu = <nav aria-label="Các bước hướng dẫn" className={styles.menu}>{steps.map((step, i) => <a key={i} href={`#buoc-${i + 1}`} aria-current={active === i ? "step" : undefined} onClick={() => setActive(i)}><span>{String(i + 1).padStart(2, "0")}</span>{step.title}</a>)}</nav>;
  return <><Header /><main className={`mx-auto max-w-7xl px-5 py-10 md:py-16 ${styles.guide}`}>
    <Link href="/huong-dan" className="text-sm font-bold text-blue-700 dark:text-blue-300">← Tất cả hướng dẫn</Link>
    <h1 className="mt-5 text-3xl font-bold md:text-4xl">Hướng dẫn {driver ? "tài xế" : "chủ hàng"}</h1>
    <p className="mt-4 max-w-2xl leading-relaxed text-gray-600 dark:text-gray-300">{driver ? "Đăng tin xe trống, nhận đơn và cập nhật hành trình từng bước trên ứng dụng TXE PRO." : "Tìm phương tiện phù hợp, đặt xe và theo dõi chuyến đi từng bước trên ứng dụng TXE PRO."} Bấm vào ảnh để xem rõ hơn.</p>
    <div className="my-6 flex flex-wrap gap-3">
      <Link href={driver ? "/tai-xe/dang-tin" : "/chu-hang/form-tao-don"} className="rounded-xl bg-blue-700 px-5 py-3 font-bold text-white hover:bg-blue-800">{driver ? "Đăng xe trống" : "Tìm xe ngay"}</Link>
      <a href={`${base}huong-dan-${role}.pdf`} download className="rounded-xl border border-gray-300 px-5 py-3 font-bold dark:border-gray-600">Tải hướng dẫn PDF</a>
    </div>
    <details className={styles.mobileMenu}>
      <summary className="cursor-pointer font-bold">Mục lục · {steps.length} bước</summary>
      {menu}
    </details>
    <div className={styles.layout}>
    <aside className={styles.sidebar}>
      <p className={styles.menuTitle}>Hành trình của bạn</p>
      <p className={styles.progressLabel}>Bước {active + 1} trên {steps.length}</p>
      <progress className={styles.progress} value={active + 1} max={steps.length} aria-label="Tiến độ xem hướng dẫn" />
      {menu}
    </aside>
    <div ref={content} className={styles.steps}>{steps.map((step, i) => <section key={i} id={`buoc-${i + 1}`} className={styles.card}>
      <div className={styles.imageArea}>
        <button type="button" onClick={() => { setSelected(i); dialog.current?.showModal(); }} className="mx-auto block overflow-hidden rounded-3xl border-4 border-slate-900 shadow-lg focus-visible:outline-2 focus-visible:outline-blue-500" aria-label={`Phóng to ảnh bước ${i + 1}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={base + step.image} alt={step.alt} width={828} height={1792} loading="lazy" className="h-auto max-h-[440px] w-auto max-w-full" />
        </button>
      </div>
      <div className={styles.copy}><p className="text-sm font-bold text-blue-700 dark:text-blue-300">BƯỚC {String(i + 1).padStart(2, "0")}</p><h2 className="mt-2 text-xl font-bold">{step.title}</h2><p className="mt-3 leading-relaxed text-gray-600 dark:text-gray-300">{step.text}</p></div>
    </section>)}</div>
    </div>
    <dialog ref={dialog} className="m-auto max-h-[95dvh] max-w-[95vw] rounded-2xl bg-white p-4 text-slate-900 backdrop:bg-black/75" onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
      <div className="mb-3 flex items-center justify-between gap-4"><p className="font-bold">{selected + 1}. {steps[selected].title}</p><button autoFocus type="button" onClick={() => dialog.current?.close()} className="rounded-lg border px-4 py-2" aria-label="Đóng ảnh">Đóng</button></div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={base + steps[selected].image} alt={steps[selected].alt} width={828} height={1792} className="mx-auto h-auto max-h-[75dvh] w-auto max-w-full" />
      <div className="mt-3 flex justify-between gap-4"><button type="button" disabled={selected === 0} onClick={() => setSelected(selected - 1)} className="rounded-lg border px-4 py-2 disabled:opacity-40">Ảnh trước</button><button type="button" disabled={selected === steps.length - 1} onClick={() => setSelected(selected + 1)} className="rounded-lg border px-4 py-2 disabled:opacity-40">Ảnh tiếp</button></div>
    </dialog>
  </main><Footer /></>;
}
