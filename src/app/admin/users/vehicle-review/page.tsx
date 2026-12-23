"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { VehicleApplicationReviews } from "../vehicle-application-reviews";

function ReviewContent() {
  const params = useSearchParams();
  const userId = params.get("userId") || "";
  if (!/^[a-f\d]{24}$/i.test(userId)) return <p>Mã tài khoản không hợp lệ.</p>;
  return <div className="mx-auto max-w-4xl space-y-4">
    <Link href="/admin/users" className="text-sm font-semibold text-primary-600">← Danh sách người dùng</Link>
    <h1 className="text-xl font-bold text-slate-900">Kiểm tra hồ sơ phương tiện</h1>
    <p className="text-sm text-slate-600">Hồ sơ đã xử lý hoặc tài xế đã xóa sẽ không còn trong danh sách chờ.</p>
    <VehicleApplicationReviews userId={userId} onApproved={() => {}} />
  </div>;
}

export default function VehicleReviewPage() {
  return <Suspense fallback={<p>Đang tải hồ sơ…</p>}><ReviewContent /></Suspense>;
}
