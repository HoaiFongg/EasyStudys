# Spec: Trang Đầu Chào Mừng & Chọn Môn Học Sau Đăng Nhập (`HomeHub`)

**Ngày:** 2026-11-30  
**Phạm vi:** Giao diện Trang đầu (Welcome / Subject Selection Hub), luồng chuyển hướng sau Đăng nhập/Đăng xuất, điều hướng Header & thống kê tiến độ theo môn học.

## 1. Mục tiêu
1. Khi người học mới mở website, mặc định hiển thị **Trang đầu (`home`)** thay vì nhảy thẳng vào bản đồ bài học của một môn cố định.
2. Trên Trang đầu, người học thấy ngay:
   - Khu vực chào mừng cá nhân hóa (hiển thị tên, lớp, danh hiệu, XP, chuỗi ngày học nếu đã đăng nhập; hoặc lời mời đăng nhập / chọn tài khoản có sẵn trên máy song song với quyền chọn thẳng môn ở chế độ Khách).
   - **Thẻ Chọn Môn Học** trực quan cho từng môn (`Toán học Lớp 1–12` và `Tin học Lớp 3–12`) kèm tiến độ hoàn thành (`số bài/tổng số bài`, `%`, `số sao`), nút chọn nhanh cấp học (`Tiểu học`, `THCS`, `THPT`) và nút **Vào học**.
3. Sau khi hoàn tất **Đăng nhập** hoặc **Tạo tài khoản** qua `AuthModal` (từ bất kỳ vị trí nào trong app), hệ thống tự động đưa người học về Trang Chọn Môn (`home`) với thông tin tài khoản mới để chọn môn học.
4. Khi bấm **Logo EasyTin** hoặc nút **Trang chủ** trên `Header`, người học quay lại `home` bất cứ lúc nào; thanh tab môn học trên `Header` vẫn giữ chức năng chuyển nhanh giữa các môn khi đang học.

## 2. Giới hạn & Tính tương thích
- Không làm tăng First Load bundle chính: không import đồng bộ `math.curriculum.json` vào bundle đầu; hàm thống kê tiến độ `getSubjectMasteryStats` dùng metadata `totalLessons` (`137` / `144`) và đối chiếu `inferSubjectFromNodeId(id)` khi dữ liệu môn đó chưa tải xong.
- Giữ nguyên chuẩn song ngữ VI/EN (`i18n.test.ts` đối xứng 100%) và bộ token Enterprise Light/Dark (`--bg-surface`, `--accent` theo `data-subject`).
- Đảm bảo 0 từ ngữ vi phạm quy chuẩn trong `PLAN.md` & `properties.test.ts`.
