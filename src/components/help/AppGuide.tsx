"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowDown, CheckCircle2, Download, List, MapPin, Truck, Package, X } from "lucide-react";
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
  const [showMobileToc, setShowMobileToc] = useState(false);
  const [tocOpen, setTocOpen] = useState(false);
  const tocDialog = useRef<HTMLDialogElement>(null);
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
      const bounds = content.current?.getBoundingClientRect();
      setShowMobileToc(Boolean(bounds && bounds.top < window.innerHeight * .65 && bounds.bottom > 160));
      if (window.innerWidth >= 768 && tocDialog.current?.open) tocDialog.current.close();
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => { cancelAnimationFrame(frame); window.removeEventListener("scroll", schedule); window.removeEventListener("resize", schedule); };
  }, [role]);
  const base = "/huong-dan-txepro/";
  const renderMenu = (closeOnNavigate = false) => <nav aria-label="Các bước hướng dẫn" className={styles.menu}>{steps.map((step, i) => <a key={i} href={`#buoc-${i + 1}`} aria-current={active === i ? "step" : undefined} onClick={() => { setActive(i); if (closeOnNavigate) tocDialog.current?.close(); }}><span>{String(i + 1).padStart(2, "0")}</span>{step.title}</a>)}</nav>;
  return <><Header /><main className={styles.guide}>
    <section className={styles.hero} aria-labelledby="app-guide-title">
      <div className={styles.heroInner}>
        <div className={styles.heroCopy}>
          <Link href="/huong-dan" className={styles.backLink}>← Tất cả hướng dẫn</Link>
          <p className={styles.eyebrow}><span />CẨM NANG ỨNG DỤNG · TXE PRO</p>
          <h1 id="app-guide-title">Hướng dẫn<br />{driver ? "tài xế." : "chủ hàng."}<span>{driver ? "Sẵn sàng mọi chuyến." : "Tìm xe thật dễ dàng."}</span></h1>
          <p className={styles.heroLead}>{driver ? "Từ đăng tin xe trống đến nhận đơn và hoàn thành chuyến. Làm quen từng thao tác qua hình ảnh thực tế ngay trên ứng dụng TXE PRO." : "Tìm xe phù hợp, kết nối tài xế và theo dõi chuyến đi. Hướng dẫn từng bước bằng hình ảnh thực tế để bạn chủ động từ lúc đặt xe đến khi hoàn thành."}</p>
          <div className={styles.heroActions}>
            <a href="#huong-dan-cac-buoc" className={styles.primaryAction}>Bắt đầu hướng dẫn <ArrowDown size={17} /></a>
            <a href={`${base}huong-dan-${role}.pdf`} download className={styles.secondaryAction}><Download size={17} />Tải bản PDF</a>
          </div>
          <div className={styles.heroDetails}><span><CheckCircle2 size={17} />{steps.length} bước có ảnh minh họa</span><span><MapPin size={17} />Theo dõi từng thao tác</span></div>
          <div className={styles.heroLinks}><Link href={driver ? "/tai-xe/dang-tin" : "/chu-hang/form-tao-don"}>{driver ? "Đăng xe trống" : "Tìm xe ngay"} →</Link><Link href="/tai-ung-dung">Tải ứng dụng TXE PRO →</Link></div>
        </div>
        <div className={styles.heroVisual}>
          <div className={styles.heroOrbit} aria-hidden="true" />
          <div className={styles.heroOrbitOutline} aria-hidden="true" />
          <div className={styles.heroPhone}><Image src={base + steps[0].image} alt={driver ? "Màn hình đăng xe trống của tài xế trên TXE PRO" : "Màn hình trang chủ dành cho chủ hàng trên TXE PRO"} width={828} height={1792} priority sizes="(max-width: 600px) 210px, 250px" /></div>
          <div className={styles.heroFloatCard}><span className={styles.heroCardIcon}>{driver ? <Truck size={23} /> : <Package size={23} />}</span><div><small>{driver ? "DÀNH CHO TÀI XẾ" : "DÀNH CHO CHỦ HÀNG"}</small><strong>{driver ? "Chủ động kết nối chuyến xe" : "Chọn đúng xe cho hành trình"}</strong></div><CheckCircle2 size={20} className={styles.heroCheck} /></div>
          <p className={styles.heroCaption}>Ảnh ứng dụng thực tế · Hướng dẫn từng bước</p>
        </div>
      </div>
    </section>
    <div id="huong-dan-cac-buoc" className={styles.guideContent}>
    <details className={styles.mobileMenu}>
      <summary className="cursor-pointer font-bold">Mục lục · {steps.length} bước</summary>
      {renderMenu()}
    </details>
    <div className={styles.layout}>
    <aside className={styles.sidebar}>
      <p className={styles.menuTitle}>Hành trình của bạn</p>
      <p className={styles.progressLabel}>Bước {active + 1} trên {steps.length}</p>
      <progress className={styles.progress} value={active + 1} max={steps.length} aria-label="Tiến độ xem hướng dẫn" />
      {renderMenu()}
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
    {showMobileToc && <button type="button" className={styles.floatingToc} aria-label="Mở mục lục hướng dẫn" aria-haspopup="dialog" aria-controls="mobile-guide-toc" aria-expanded={tocOpen} onClick={() => { tocDialog.current?.showModal(); setTocOpen(true); tocDialog.current?.querySelector('[aria-current="step"]')?.scrollIntoView({ block: "nearest" }); }}><List size={22} aria-hidden="true" /><span>Mục lục</span></button>}
    <dialog ref={tocDialog} id="mobile-guide-toc" className={styles.tocDialog} aria-labelledby="mobile-guide-toc-title" onClose={() => setTocOpen(false)} onClick={event => { if (event.target === event.currentTarget) tocDialog.current?.close(); }}>
      <div className={styles.tocHeader}><div><h2 id="mobile-guide-toc-title">Mục lục hướng dẫn</h2><p>{driver ? "Tài xế" : "Chủ hàng"} · Bước {active + 1}/{steps.length}</p></div><button type="button" autoFocus aria-label="Đóng mục lục" onClick={() => tocDialog.current?.close()}><X size={20} /></button></div>
      <div className={styles.tocList}>{renderMenu(true)}</div>
    </dialog>
    <dialog ref={dialog} className="m-auto max-h-[95dvh] max-w-[95vw] rounded-2xl bg-white p-4 text-slate-900 backdrop:bg-black/75" onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
      <div className="mb-3 flex items-center justify-between gap-4"><p className="font-bold">{selected + 1}. {steps[selected].title}</p><button autoFocus type="button" onClick={() => dialog.current?.close()} className="rounded-lg border px-4 py-2" aria-label="Đóng ảnh">Đóng</button></div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={base + steps[selected].image} alt={steps[selected].alt} width={828} height={1792} className="mx-auto h-auto max-h-[75dvh] w-auto max-w-full" />
      <div className="mt-3 flex justify-between gap-4"><button type="button" disabled={selected === 0} onClick={() => setSelected(selected - 1)} className="rounded-lg border px-4 py-2 disabled:opacity-40">Ảnh trước</button><button type="button" disabled={selected === steps.length - 1} onClick={() => setSelected(selected + 1)} className="rounded-lg border px-4 py-2 disabled:opacity-40">Ảnh tiếp</button></div>
    </dialog>
    </div>
  </main><Footer /></>;
}
