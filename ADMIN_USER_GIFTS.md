# Tặng tiền và voucher trong admin

- Vào **Admin → Người dùng → cột Tặng**, bấm vào tài khoản cần tặng.
- **Tặng tiền**: giữ luồng cộng vào ví chính và ghi giao dịch hiện có; số tiền 1.000–50.000.000đ/lần, có lý do. Khóa thao tác khi đang gửi.
- **Tặng voucher**: chọn chương trình, số lượng 1–100 và lý do. Chỉ hiện chương trình đang hiệu lực của vai trò hiện tại (tài xế/chủ hàng). Nếu chương trình yêu cầu KYC, tài khoản phải xác minh trước khi nhận.
- Hiển thị quyền lợi, cách sử dụng và ngày hết hạn của chương trình. Tặng thêm không khôi phục voucher đã dùng/thu hồi.
- Dùng API sẵn có `GET /api/v1/admin/vouchers/campaigns` và `POST /api/v1/admin/vouchers/grants`. Backend kiểm tra lại vai trò, trạng thái chương trình và KYC tại thời điểm cấp; ghi người tặng/lý do, tạo thông báo và phát sự kiện voucher thay đổi.
- Mỗi lần cấp voucher có `sourceRef` riêng; gửi lại cùng yêu cầu sau lỗi mạng trong form đang mở giữ nguyên mã để tránh cấp trùng. Đóng/mở form hoặc tạo yêu cầu khác được xem là lần tặng mới.
- Mỗi lần admin tặng chỉ có một thông báo trong app và một lượt push tới thiết bị đủ điều kiện, ví dụ **Bạn đã nhận được 3 voucher**. Lịch sử vẫn ghi riêng đủ ba voucher. Gửi lại cùng yêu cầu không tạo thêm thông báo; lần tặng mới có thông báo riêng.
- Không đổi quy tắc cấp tự động, ký quỹ, bồi thường hay thưởng tài xế tiên phong. Không cần env/migration hoặc bản app mới cho giao diện này. Live cần cập nhật website và có các API voucher hiện có.

Kiểm thử API dùng MongoDB tạm riêng, không cộng tiền hoặc cấp voucher vào dữ liệu người dùng thật.
