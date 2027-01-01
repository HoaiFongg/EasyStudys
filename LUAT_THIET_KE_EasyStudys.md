# Luật thiết kế EasyStudys (AI bắt buộc tuân theo)

## 0. Nguyên tắc cao nhất
1. Giữ giao diện hiện có. Chỉ sửa đúng phần được yêu cầu.
2. Dùng lại component, class và biến CSS đã có trước khi tạo mới.
3. Giá trị trong code hiện tại được ưu tiên hơn con số ước lượng (dấu ≈) trong file này.
4. Thấy cần đổi khác luật: hỏi trước, không tự làm.
5. Không "tiện tay" làm đẹp lại, đổi bố cục hay viết lại chữ.

## 1. Màu
| Vai trò | Mã |
|---|---|
| Xanh chủ đạo: nút chính, tiêu đề bài, mục đang chọn, footer | #114B35 |
| Nền trang thường (kem) | ≈ #FBF9F4 |
| Nền khu vực bài học | ≈ trắng #FDFDFD |
| Khối phụ, minh họa (be) | ≈ #F3EFE4 |
| Viền, đường kẻ | ≈ #E4E2D9 |
| Chữ chính | đen ngả xanh, theo code |
| Chữ phụ | xám ngả xanh, theo code |
| Đúng / phản hồi tích cực | nền xanh mint nhạt, viền xanh ngọc |

- Không thêm màu nhấn mới. Không gradient.
- Màu mint chỉ dùng cho phản hồi đúng và nhãn nhỏ.

## 2. Chữ
- Giữ đúng font đang khai báo trong code, không đổi, không thêm font.
- Tiêu đề: đậm. Tiêu đề bài học màu xanh, có vạch ngắn bên dưới.
- Nội dung: nét thường, thoáng dòng. Công thức toán render bằng bộ render đang dùng.
- Viết hoa toàn bộ chỉ dùng cho nhãn nhỏ đã có.
- Tiếng Việt, xưng "em" trong bài học, "bạn" ở trang ngoài. Câu ngắn, không emoji.

## 3. Hình khối
- Nút và ô nhập: bo góc ≈ 8px. Thẻ: bo góc ≈ 12–16px.
- Phân tách bằng viền mảnh và khoảng trắng, gần như không đổ bóng.
- Icon nét mảnh, cùng một bộ đang dùng.

## 4. Nút
- Chính: nền xanh, chữ trắng. Mỗi khu vực chỉ nên có một nút chính.
- Phụ: nền trắng, viền mảnh.
- Quay lại / bỏ qua: chữ xanh gạch chân.
- Vô hiệu: xanh nhạt, không bấm được.

## 5. Bố cục trang thường
- Thanh trên: logo, menu (mục đang mở có nền be), tài khoản, cài đặt, đổi giao diện sáng/tối.
- Nội dung căn giữa trong cùng một chiều rộng.
- Footer nền xanh đậm.

## 6. Bố cục trang bài học
- Không có menu chính và footer.
- Trên cùng: "Về danh sách bài" (trái), thời gian còn lại (phải), vạch tiến độ.
- Trái: menu 5 phần theo thứ tự Khởi động, Lí thuyết, Tương tác, Luyện tập, Ghi nhớ.
- Phải: tiêu đề bài, đường kẻ, nội dung, rồi nút sang phần sau + link quay lại.
- Các mục nội dung ngăn nhau bằng đường kẻ, hạn chế lồng thẻ trong thẻ.

## 7. Hiệu ứng
- Ngắn (150–300ms), nhẹ, chỉ để báo thay đổi trạng thái.
- Không lặp vô hạn, không confetti, không nảy mạnh.
- Tôn trọng prefers-reduced-motion.

## 8. Cấm
- Đổi màu, font, bố cục khi không được yêu cầu.
- Gradient, kính mờ, phát sáng, bóng đậm, emoji làm icon.
- Thẻ, nhãn, số liệu, khẩu hiệu thêm vào chỉ để trang trí.
- Thêm thư viện giao diện hoặc đổi framework.
- Làm hỏng logic tiến độ, điểm, khóa bài, đăng nhập.

## 9. Trước khi trả kết quả
- [ ] Chỉ sửa đúng phần được yêu cầu
- [ ] Không có màu hoặc font mới
- [ ] Trang mới nhìn cùng một bộ với trang cũ
- [ ] Ổn ở 1366px và 390px, cả sáng và tối
- [ ] Báo rõ file đã sửa và mục chưa kiểm tra
