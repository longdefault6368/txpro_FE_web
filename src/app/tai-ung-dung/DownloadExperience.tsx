"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowUpRight, Check, CheckCircle2, Download, MapPin, Package, Share2, ShieldCheck, Smartphone, Truck } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import AppStoreLinks from "@/components/common/AppStoreLinks";
import s from "./download.module.css";

// Official listings supplied on the existing TXE PRO download page.
const stores = { android: "https://play.google.com/store/apps/details?id=vn.txepro.mobile",
  ios: "https://apps.apple.com/app/id6819531395" };

export default function DownloadExperience() {
  const { language } = useLanguage();
  const c = (vi: string, en: string, zh: string) => language === "en" ? en : language === "zh" ? zh : vi;
  const [shared, setShared] = useState(false);
  const [shareError, setShareError] = useState(false);
  async function share() {
    try {
      const url = window.location.origin + "/tai-ung-dung";
      if (navigator.share) await navigator.share({ title: "TXE PRO", url });
      else { await navigator.clipboard.writeText(url); setShared(true); }
      setShareError(false);
    } catch (error) { if (!(error instanceof DOMException && error.name === "AbortError")) setShareError(true); }
  }
  const steps = [
    [c("Tải ứng dụng", "Get the app", "下载应用"), c("Chọn Google Play cho Android hoặc App Store cho iPhone.", "Choose Google Play for Android or App Store for iPhone.", "Android 选择 Google Play，iPhone 选择 App Store。")],
    [c("Tạo tài khoản", "Create your account", "创建账户"), c("Đăng ký bằng số điện thoại, chọn vai trò phù hợp với bạn.", "Register with your phone number and choose your role.", "使用手机号码注册并选择您的角色。")],
    [c("Bắt đầu kết nối", "Start connecting", "开始连接"), c("Chủ hàng tìm xe. Tài xế hoàn thiện hồ sơ và đăng ký phương tiện.", "Shippers find vehicles. Drivers complete their profile and register a vehicle.", "货主查找车辆；司机完善资料并登记车辆。")],
  ];
  return <main className={s.page}>
    <section className={s.hero} aria-labelledby="download-title">
      <div className={s.heroInner}>
        <div className={s.copy}>
          <div className={s.eyebrow}><span />{c("KẾT NỐI VẬN TẢI · TXE PRO", "TRANSPORT CONNECTIONS · TXE PRO", "运输连接 · TXE PRO")}</div>
          <h1 id="download-title">{c("Hàng tìm xe.", "Find a vehicle.", "货找车。")}<br /><span>{c("Xe tìm hàng.", "Find your next load.", "车找货。")}</span></h1>
          <p className={s.lead}>{c("Một ứng dụng. Hai kết nối. Tải TXE PRO để tìm phương tiện phù hợp và chủ động quản lý chuyến đi ngay trên điện thoại.", "One app. Two connections. Get TXE PRO to find suitable vehicles and manage trips from your phone.", "一个应用，双向连接。下载 TXE PRO，在手机上查找合适的车辆并管理行程。")}</p>
          <div className={s.downloadArea} id="download"><p className={s.downloadLabel}><Download size={17} />{c("Tải ứng dụng dành cho bạn", "Get the app for your phone", "下载适合您手机的应用")}</p><AppStoreLinks fallbackUrls={stores} /></div>
          <div className={s.assurances}><span><ShieldCheck size={17} />{c("Tải từ cửa hàng chính thức", "Official app stores", "官方应用商店")}</span><span><Smartphone size={17} />Android & iOS</span></div>
          <a href="#bat-dau" className={s.howLink}>{c("Bắt đầu như thế nào?", "How do I get started?", "如何开始？")}<ArrowDown size={16} /></a>
        </div>
        <div className={s.visual}>
          <div className={s.orbit} aria-hidden="true" /><div className={s.orbitSmall} aria-hidden="true" />
          <div className={s.phone}><Image src="/images/intro/01-bat-dau.webp" width={960} height={2087} alt={c("Giao diện ứng dụng TXE PRO", "TXE PRO app preview", "TXE PRO 应用预览")} priority sizes="(max-width: 600px) 220px, 280px" /></div>
          <div className={`${s.floatCard} ${s.matchCard}`}><span className={s.cardIcon}><Truck size={22} /></span><div><small>{c("CHO MỌI HÀNH TRÌNH", "FOR EVERY JOURNEY", "适合每段旅程")}</small><strong>{c("Kết nối đúng phương tiện", "Find the right vehicle", "连接合适的车辆")}</strong></div><CheckCircle2 size={21} className={s.green} /></div>
          <div className={`${s.floatCard} ${s.routeCard}`}><MapPin size={20} /><span>{c("Chủ động theo dõi hành trình", "Stay on top of your trip", "随时掌握行程")}</span></div>
          <div className={s.visualCaption}>{c("Vận tải trong tầm tay bạn", "Transport at your fingertips", "运输，尽在掌握")}</div>
        </div>
      </div>
    </section>
    <section className={s.roles} aria-labelledby="roles-title"><div className={s.sectionHeading}><p>TXE PRO FOR YOU</p><h2 id="roles-title">{c("Bạn cần xe. Hay cần một chuyến?", "Need a vehicle. Or your next trip?", "您需要车辆，还是下一个行程？")}</h2><span>{c("Chọn vai trò của bạn ngay trong ứng dụng.", "Choose your role right inside the app.", "在应用内选择您的角色。")}</span></div>
      <div className={s.roleGrid}>{[
        { icon: Package, title: c("Tôi là chủ hàng", "I am a shipper", "我是货主"), subtitle: c("Tìm xe phù hợp, gửi hàng thuận tiện.", "Find suitable transport for your goods.", "为货物寻找合适的运输车辆。"), points: [c("Tìm xe theo tuyến và nhu cầu vận chuyển", "Search by route and transport needs", "按路线和运输需求查找车辆"), c("Trao đổi với tài xế ngay trên ứng dụng", "Communicate with drivers in the app", "在应用内与司机沟通"), c("Theo dõi chuyến và quản lý đơn hàng", "Track trips and manage orders", "跟踪行程并管理订单")] },
        { icon: Truck, title: c("Tôi là tài xế", "I am a driver", "我是司机"), subtitle: c("Chủ động tìm hàng, quản lý chuyến xe.", "Find loads and manage your trips.", "主动寻找货源并管理行程。"), points: [c("Quản lý hồ sơ và phương tiện", "Manage your profile and vehicles", "管理资料和车辆"), c("Đăng tin xe trống và lịch tự động", "Post vehicle availability and schedules", "发布空车信息和自动排程"), c("Nhận yêu cầu phù hợp, cập nhật chuyến đi", "Receive suitable requests and update trips", "接收合适请求并更新行程")] },
      ].map(({ icon: Icon, title, subtitle, points }, i) => <article key={i} className={s.roleCard}><div className={s.roleTop}><span><Icon size={25} /></span><span>0{i + 1}</span></div><h3>{title}</h3><p>{subtitle}</p><ul>{points.map(point => <li key={point}><Check size={16} />{point}</li>)}</ul><a href="#download">{c("Tải app và bắt đầu", "Get the app", "下载并开始")}<ArrowUpRight size={18} /></a></article>)}</div>
    </section>
    <section id="bat-dau" className={s.stepsSection}><div className={s.sectionHeading}><p>LET’S GET STARTED</p><h2>{c("Sẵn sàng trong vài bước", "Get going in a few steps", "简单几步，轻松开始")}</h2></div><div className={s.steps}>{steps.map(([title, text], i) => <article key={i}><span>0{i + 1}</span><h3>{title}</h3><p>{text}</p></article>)}</div></section>
    <section className={s.bottom}><div><h2>{c("Gửi link. Cùng kết nối.", "Share the app. Stay connected.", "分享应用，共同连接。")}</h2><p>{c("Giới thiệu TXE PRO đến chủ hàng, tài xế và đối tác của bạn.", "Introduce TXE PRO to shippers, drivers and partners.", "向货主、司机和合作伙伴介绍 TXE PRO。")}</p></div><div><button type="button" onClick={() => void share()}><Share2 size={18} />{shared ? c("Đã sao chép liên kết", "Link copied", "链接已复制") : c("Chia sẻ trang tải app", "Share download page", "分享下载页面")}</button><p role="status">{shareError ? c("Bạn có thể sao chép địa chỉ trang từ trình duyệt.", "Copy this page’s address from your browser.", "请从浏览器复制此页面地址。") : shared ? c("Sẵn sàng gửi cho bạn bè của bạn.", "Ready to send to your friends.", "现在可以发送给好友。") : ""}</p></div></section>
    <div className={s.support}>{c("Cần hỗ trợ cài đặt?", "Need help installing?", "需要安装帮助？")} <Link href="/thong-tin/lien-he?topic=tai-ung-dung">{c("Liên hệ TXE PRO", "Contact TXE PRO", "联系 TXE PRO")}<ArrowUpRight size={15} /></Link></div>
  </main>;
}
