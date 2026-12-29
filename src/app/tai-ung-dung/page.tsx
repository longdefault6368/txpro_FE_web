import Header from "@/components/common/Header";
import Footer from "@/components/common/Footer";
import { publicPageMetadata } from "@/lib/site-seo";
import DownloadExperience from "./DownloadExperience";

export const metadata = publicPageMetadata({ path: "/tai-ung-dung",
  title: "Tải ứng dụng TXE PRO cho Android và iPhone",
  description: "Tải TXE PRO trên Google Play và App Store. Kết nối chủ hàng và tài xế, tìm phương tiện, quản lý chuyến và theo dõi hành trình trên điện thoại." });

export default function DownloadPage() {
  return <><Header /><DownloadExperience /><Footer /></>;
}
