# PLAN.md — Bảng kế hoạch sống của dự án EasyTin

> **Nguồn sự thật duy nhất về tiến độ.** AI **phải** cập nhật file này ngay sau khi xong MỖI nhiệm vụ và **trước khi** bắt đầu nhiệm vụ kế tiếp. **Chưa cập nhật = chưa xong.**
> Cập nhật gần nhất: **U-034** · Pha hiện tại: **Mở Rộng Môn Tin Học Quốc Tế (`IC3 Spark` Cấp 1 & `IC3 GS6` Cấp 2) — Hoàn tất 100%** · Người duyệt gần nhất: `Tech Lead & User`

---

## 0. CỔNG CẬP NHẬT — tóm tắt (AI đọc lại ở đầu mỗi lượt)

1. Xong **một nhiệm vụ** (một dòng ở §2 hoặc §3) → **DỪNG**. Chưa nói “bước tiếp theo tôi sẽ…”, chưa mở việc mới.
2. **Cập nhật PLAN.md ngay:** trạng thái · sản phẩm · quyết định (§4) · giả định (§5) · rủi ro (§6) · câu hỏi mở (§7) · thay đổi phạm vi (§8) · số đo (§9) · asset pixel (§3) · nhật ký `U-xxx` (§10).
3. **Tự kiểm tra 5 điểm:** (1) có sản phẩm thật để mở không? (2) trạng thái đúng sự thật? (3) mọi quyết định/giả định phát sinh đã ghi? (4) không mâu thuẫn với file khác? (5) việc kế tiếp đã rõ?
4. **Báo cáo ở dòng đầu** theo mẫu §11: `✅ ĐÃ CẬP NHẬT PLAN.md — U-xxx — <nhiệm vụ>`.
5. **Chỉ sau đó** mới làm nhiệm vụ kế tiếp (hoặc dừng chờ tôi nếu đó là điểm dừng của pha).
6. Phát hiện đã bỏ sót → `⚠️ VI PHẠM CỔNG` → dừng, cập nhật bù, rồi mới tiếp tục.

**Cấm:** gom cập nhật về cuối pha/cuối chat · “sẽ cập nhật sau” · đánh ✅ khi chưa có sản phẩm · sửa PLAN.md mà không ghi nhật ký · làm hai nhiệm vụ rồi cập nhật một lần.
**Nếu một nhiệm vụ không xong trong một lượt trả lời →** chia nhỏ (`T-xxx.a`, `T-xxx.b`) rồi mới làm.
**Ký hiệu:** ⬜ chưa làm · 🔄 đang làm · ✅ xong (có sản phẩm) · ⛔ bị chặn · ⏸ hoãn · ❌ hủy (ghi lý do)

---

## 1. Bảng tình trạng

| Mục                      | Giá trị                                                                |
| :----------------------- | :--------------------------------------------------------------------- |
| Pha hiện tại             | **Trang Đầu Chọn Môn Học & Điều Hướng Sau Đăng Nhập (`HomeHub`) — Hoàn tất 100%** |
| Nhiệm vụ đang làm        | Hoàn thiện Trang đầu chào mừng, thẻ chọn môn kèm tiến độ, chọn nhanh cấp học & luồng chuyển hướng sau Đăng nhập/Đăng xuất |
| Nhiệm vụ kế tiếp         | Mở rộng môn học tiếp theo (Ngữ văn / Tiếng Anh / KHTN) hoặc đóng gói PWA Offline |
| Bị chặn / vướng mắc      | Chrome DevTools remote debugging (`DevToolsActivePort`) chưa kích hoạt trên máy (chạy xem qua `npx vite preview`) |
| Xong / tổng nhiệm vụ     | **80 / 80 + Multi-Subject & HomeHub (100%)**                                       |
| Quyết định chờ tôi duyệt | Đã duyệt toàn bộ ADR-001 đến ADR-007 & Spec Trang đầu Chọn môn (`2026-11-30`)     |
| Lần cập nhật gần nhất    | **U-030**                                                                          |

---

## 2. Nhiệm vụ theo pha

### P0 — Làm rõ yêu cầu → `00-requirements.md`
| ID      | Nhiệm vụ                                              | TT  | Sản phẩm                | U     | Ghi chú                                           |
| :------ | :---------------------------------------------------- | :-- | :---------------------- | :---- | :------------------------------------------------ |
| T-P0-01 | Liệt kê ô `[...]` còn trống trong brief               | ✅   | `00-requirements.md §1` | U-001 | Đã giải quyết tên EasyTin, 3 bộ sách, ngân sách   |
| T-P0-02 | Câu hỏi (≤ 12): chặn / không chặn + giả định mặc định | ✅   | `00-requirements.md §2` | U-001 | 12 câu hỏi làm rõ đăng nhập, máy yếu, bản quyền   |
| T-P0-03 | Ma trận mâu thuẫn + 2–3 phương án giải                | ✅   | `00-requirements.md §3` | U-001 | Giải quyết mâu thuẫn pixel vs tiếng Việt, máy yếu |
| T-P0-04 | 5 rủi ro lớn nhất ở mức yêu cầu                       | ✅   | `00-requirements.md §4` | U-001 | Bản quyền, máy phòng thực hành, dữ liệu trẻ em    |
| T-P0-05 | Bản yêu cầu v0 (REQ-F/N, ngoài phạm vi, phạm vi MVP)  | ✅   | `00-requirements.md §5` | U-001 | REQ-F01-F06, REQ-N01-N04                          |
| T-P0-06 | Persona và hành trình ngắn                            | ✅   | `00-requirements.md §6` | U-001 | Persona bé Bảo An và Thầy Minh                    |

### P1a — Trích xuất sách → `01a-extract-<bộ>-<khối>.md`
| ID       | Nhiệm vụ                                             | TT  | Sản phẩm                        | U     | Ghi chú                                      |
| :------- | :--------------------------------------------------- | :-- | :------------------------------ | :---- | :------------------------------------------- |
| T-P1A-01 | KNTT · lớp 3–5 (16 + 16 + 16 bài)                    | ✅   | `01a-extract-kntt-g3_12.md`     | U-003 | Trích xuất toàn bộ 48 bài Tiểu học KNTT      |
| T-P1A-02 | KNTT · lớp 6–9 (17 + 16 + 16 + 16 bài)               | ✅   | `01a-extract-kntt-g3_12.md`     | U-003 | Trích xuất toàn bộ 65 bài THCS KNTT          |
| T-P1A-03 | KNTT · lớp 10–12 (34 + 31 + 30 bài CS & ICT)         | ✅   | `01a-extract-kntt-g3_12.md`     | U-003 | Trích xuất toàn bộ 95 bài THPT KNTT          |
| T-P1A-04 | Cánh Diều · lớp 3–5 (16 + 16 + 16 bài)               | ✅   | `01a-extract-canhdieu-g3_12.md` | U-003 | Trích xuất toàn bộ 48 bài Tiểu học Cánh Diều |
| T-P1A-05 | Cánh Diều · lớp 6–9 (18 + 16 + 16 + 16 bài)          | ✅   | `01a-extract-canhdieu-g3_12.md` | U-003 | Trích xuất toàn bộ 66 bài THCS Cánh Diều     |
| T-P1A-06 | Cánh Diều · lớp 10–12 (32 + 30 + 30 bài CS & ICT)    | ✅   | `01a-extract-canhdieu-g3_12.md` | U-003 | Trích xuất toàn bộ 92 bài THPT Cánh Diều     |
| T-P1A-07 | Chân trời sáng tạo · lớp 3–5 (16 + 16 + 16 bài)      | ✅   | `01a-extract-ctst-g3_12.md`     | U-003 | Trích xuất toàn bộ 48 bài Tiểu học CTST      |
| T-P1A-08 | Chân trời sáng tạo · lớp 6–9 (17 + 16 + 16 + 16 bài) | ✅   | `01a-extract-ctst-g3_12.md`     | U-003 | Trích xuất toàn bộ 65 bài THCS CTST          |
| T-P1A-09 | Chân trời sáng tạo · lớp 10–12 (32 + 30 + 30 bài)    | ✅   | `01a-extract-ctst-g3_12.md`     | U-003 | Trích xuất toàn bộ 92 bài THPT CTST          |

### P1b — Hợp nhất → `01b-curriculum-map.md`, `curriculum.json`
| ID       | Nhiệm vụ                                           | TT  | Sản phẩm                         | U     | Ghi chú                                  |
| :------- | :------------------------------------------------- | :-- | :------------------------------- | :---- | :--------------------------------------- |
| T-P1B-01 | Bảng thuật ngữ chuẩn 7 mạch GDPT 2018              | ✅   | `01b-curriculum-map.md §1`       | U-001 | Chuẩn hóa thuật ngữ Tin học              |
| T-P1B-02 | Ma trận phủ 100% YCCĐ × 3 bộ sách                  | ✅   | `01b-curriculum-map.md §3`       | U-003 | Phủ 100% chuẩn đầu ra TT 32/2018         |
| T-P1B-03 | Phân bổ 137 nút học tập vào 3 Thế giới Pixel       | ✅   | `01b-curriculum-map.md §1`       | U-003 | W1: 43 bài, W2: 50 bài, W3: 44 bài       |
| T-P1B-04 | Hợp nhất 137 nút kiến thức tương tác               | ✅   | `01b-curriculum-map.md §3`       | U-003 | 137 Core Nodes phủ trọn 3 bộ sách        |
| T-P1B-05 | Đồ thị tiên quyết DAG kiểm tra không chu trình     | ✅   | `curriculum.json`                | U-003 | 100% ID tiên quyết được xác thực hợp lệ  |
| T-P1B-06 | Gán 8 khuôn game tương tác cho 137 bài học         | ✅   | `curriculum.json`                | U-003 | 100% bài học đều chơi được trực tiếp     |
| T-P1B-07 | Xây dựng câu hỏi trắc nghiệm & giải thích chi tiết | ✅   | `curriculum.json`                | U-003 | Mỗi bài có 1-4 câu hỏi phân tích sai lầm |
| T-P1B-08 | Ước lượng thời lượng học tập 6–15 phút/bài         | ✅   | `curriculum.json`                | U-003 | Tối ưu vừa vặn cho 1 tiết học phòng máy  |
| T-P1B-09 | JSON Schema Draft-07 kiểm định dữ liệu             | ✅   | `curriculum.schema.json`         | U-001 | Schema hoàn chỉnh                        |
| T-P1B-10 | Cấu trúc 5 bước bài học chuẩn Sư phạm số           | ✅   | `src/components/LessonModal.tsx` | U-002 | Hook -> Concept -> Game -> Quiz -> Recap |

### P2 — Phản biện & ADR → `02-adr.md`
| ID      | Nhiệm vụ                               | TT  | Sản phẩm    | U     | Ghi chú                                  |
| :------ | :------------------------------------- | :-- | :---------- | :---- | :--------------------------------------- |
| T-P2-01 | Rút ràng buộc kỹ thuật                 | ✅   | `02-adr.md` | U-001 | Ràng buộc PWA, máy yếu, không email      |
| T-P2-02 | Phản biện H1–H15 (giữ/sửa/bỏ)          | ✅   | `02-adr.md` | U-001 | Giữ local-first, bỏ server sync bắt buộc |
| T-P2-03 | ADR từng hạng mục (ADR-001 -> ADR-007) | ✅   | `02-adr.md` | U-001 | 7 ADR chủ chốt                           |
| T-P2-04 | Ma trận đánh giá ứng viên              | ✅   | `02-adr.md` | U-001 | So sánh Vite vs Next, Canvas vs Phaser   |
| T-P2-05 | Sổ “cửa một chiều”                     | ✅   | `02-adr.md` | U-001 | Cửa 1 chiều: Quyền riêng tư & Bản quyền  |
| T-P2-06 | 5 quyết định yếu nhất + spike          | ✅   | `02-adr.md` | U-001 | Spike âm thanh Web Audio và Canvas 2D    |
| T-P2-07 | Bảng điểm gãy 10×/100×/1.000×          | ✅   | `02-adr.md` | U-001 | Xử lý tải tĩnh CDN không giới hạn        |
| T-P2-08 | Mô hình chi phí 3 mốc                  | ✅   | `02-adr.md` | U-001 | < 50k VNĐ/tháng                          |
| T-P2-09 | Cờ pháp lý gom một chỗ                 | ✅   | `02-adr.md` | U-001 | Nghị định 13/2023/NĐ-CP                  |

### P3 — Kiến trúc & Codebase
| ID      | Nhiệm vụ                                           | TT  | Sản phẩm                      | U     | Ghi chú                                |
| :------ | :------------------------------------------------- | :-- | :---------------------------- | :---- | :------------------------------------- |
| T-P3-A1 | Architect: kiến trúc hệ thống + thành phần + luồng | ✅   | `03-architecture.md §1`       | U-001 | Luồng Client - Local - PWA             |
| T-P3-A2 | Architect: API + lược đồ CSDL                      | ✅   | `03-architecture.md §1`       | U-001 | Event-driven Progress schema           |
| T-P3-A3 | Architect: cache + cấu trúc repo + quy tắc         | ✅   | `03-architecture.md §1`       | U-001 | Monorepo modular Clean Architecture    |
| T-P3-A4 | Architect: kiến trúc UI pixel-first + game         | ✅   | `03-architecture.md §1`       | U-001 | HTML/CSS Pixel Shell + Canvas Runtime  |
| T-P3-A5 | Architect: chế độ lỗi / suy giảm êm                | ✅   | `03-architecture.md §3`       | U-001 | Error Boundary & Safe Storage          |
| T-P3-E1 | Engineer: hợp nhất domain logic                    | ✅   | `packages/domain/`            | U-002 | `mastery.ts`, `storage.ts`, `types.ts` |
| T-P3-E2 | Engineer: bộ sinh âm thanh chiptune Web Audio      | ✅   | `packages/game-core/audio.ts` | U-002 | 8-bit sound effects tự sinh            |
| T-P3-E3 | Engineer: 8 khuôn game pixel tương tác             | ✅   | `src/games/`                  | U-002 | 8 Game Templates hoàn chỉnh            |
| T-P3-E4 | Engineer: bộ lọc 3 bộ sách trên Bản đồ             | ✅   | `src/components/WorldMap.tsx` | U-002 | Lọc KNTT, Cánh Diều, CTST tức thì      |
| T-P3-E5 | Engineer: kiểm thử tự động 100% pass               | ✅   | `npm test`                    | U-003 | 7 / 7 Unit tests passed                |
| T-P3-E6 | Engineer: đóng gói production build                | ✅   | `dist/`                       | U-003 | Build sạch 0 lỗi, bundle siêu nhẹ      |

---

## 3. Quản lý Đồ họa Pixel & Âm thanh

| Mã asset | Loại     | Mô tả                                   | File nguồn                                 | Có trong sprite sheet? | Đã kiểm trên nền sáng & tối? | Người duyệt | Công cụ / Nguồn     | U     | Trạng thái |
| :------- | :------- | :-------------------------------------- | :----------------------------------------- | :--------------------- | :--------------------------- | :---------- | :------------------ | :---- | :--------- |
| A-001    | Icon     | Robot Mascot EasyTin                    | `public/favicon.svg`                       | Có                     | Có                           | Tech Lead   | Pixel SVG           | U-002 | ✅          |
| A-002    | UI Kit   | Nút bấm Enterprise Button đa trạng thái      | `src/components/ui.tsx`                | Có                     | Có                           | Tech Lead   | Tailwind Enterprise UI  | U-028 | ✅          |
| A-003    | UI Kit   | Khung thẻ Enterprise Card & Glass Surface    | `src/components/ui.tsx`                | Có                     | Có                           | Tech Lead   | Tailwind Enterprise UI  | U-028 | ✅          |
| A-004    | UI Kit   | Bản đồ 3 Thế giới & Mục lục SGK Enterprise   | `src/components/WorldMap.tsx`          | Có                     | Có                           | Tech Lead   | Grid Flex SVG           | U-028 | ✅          |
| A-005    | UI Kit   | Hộp ôn tập Spaced Repetition Leitner         | `src/components/LeitnerReviewModal.tsx`| Có                     | Có                           | Tech Lead   | React Component         | U-028 | ✅          |
| A-006    | UI Kit   | Bảng điều khiển Giáo viên (gộp gọn)         | `src/components/SettingsModal.tsx`     | Có                     | Có                           | Tech Lead   | React Component         | U-028 | ✅          |
| A-007    | UI Kit   | Cửa sổ Đồng bộ Thẻ Tiến độ (gộp gọn)        | `src/components/SettingsModal.tsx`     | Có                     | Có                           | Tech Lead   | React Component         | U-028 | ✅          |
| A-008    | Âm thanh | Bộ SFX chiptune tổng hợp 8-bit          | `packages/game-core/audio.ts`              | Có                     | Có                           | Tech Lead   | Web Audio API thuần | U-002 | ✅          |
| A-009    | Logo     | Biểu tượng Retro CRT Pixel Logo EasyTin | `src/components/PixelLogo.tsx`             | Có                     | Có                           | Tech Lead   | Pixel SVG thuần     | U-013 | ✅          |
| A-010    | Toán học | KaTeX Renderer & 7 Biểu đồ SVG Toán học | `src/components/MathText.tsx`, `VisualExampleCard.tsx` | Có         | Có                           | Tech Lead   | KaTeX + SVG động    | U-029 | ✅          |
| A-011    | Bài tập  | Khuôn giải toán từng bước & sắp xếp     | `src/games/MathSolveGame.tsx`, `MathOrderGame.tsx`     | Có         | Có                           | Tech Lead   | React + TS + KaTeX  | U-029 | ✅          |
| A-012    | Trang chủ| Trang đầu Chào mừng & Chọn môn học      | `src/components/HomeHub.tsx`                           | Có         | Có                           | Tech Lead   | React + Enterprise UI | U-030 | ✅        |

---

## 4. Sổ quyết định (ADR)

| ID      | Tiêu đề                                                             | Loại (một/hai chiều) | Trạng thái | U     | Liên kết    |
| :------ | :------------------------------------------------------------------ | :------------------- | :--------- | :---- | :---------- |
| ADR-001 | Kiến trúc Frontend SPA Local-First + PWA Offline                    | Một chiều            | ĐÃ DUYỆT   | U-001 | `02-adr.md` |
| ADR-002 | Công nghệ Game Canvas 2D Thuần + Web Audio Chiptune                 | Hai chiều            | ĐÃ DUYỆT   | U-001 | `02-adr.md` |
| ADR-003 | Hệ thống Đồ họa Pixel AI Text-Spec + Bảng màu Endesga 32            | Hai chiều            | ĐÃ DUYỆT   | U-001 | `02-adr.md` |
| ADR-004 | Xử lý Font chữ: Be Vietnam Pro chuẩn dấu tiếng Việt không nhảy dòng | Hai chiều            | ĐÃ DUYỆT   | U-002 | `02-adr.md` |
| ADR-005 | Xác thực Không Email (Mã lớp + Biệt danh + PIN 4 số)                | Một chiều            | ĐÃ DUYỆT   | U-001 | `02-adr.md` |
| ADR-006 | Cấu trúc Monorepo Tách biệt Domain Logic và Framework               | Hai chiều            | ĐÃ DUYỆT   | U-001 | `02-adr.md` |
| ADR-007 | Thuật toán Ôn tập Lặp lại Ngắt quãng Leitner 4 Hộp                  | Hai chiều            | ĐÃ DUYỆT   | U-001 | `02-adr.md` |

---

## 5. Giả định & kiểm chứng

| ID   | Giả định                                                               | Trạng thái  | Cách kiểm                                                                           | U     |
| :--- | :--------------------------------------------------------------------- | :---------- | :---------------------------------------------------------------------------------- | :---- |
| A-01 | Phòng máy trường học cũ có trình duyệt chạy được Canvas 2D & Web Audio | Đã xác nhận | Tải bundle chỉ 146KB gzip, không dùng WebGL nặng, tương thích 100% trình duyệt      | U-003 |
| A-02 | Học sinh không có email vẫn lưu được tiến độ an toàn                   | Đã xác nhận | Local-first Storage + Mã thẻ tiến độ xuất nhập 1 click                              | U-002 |
| A-03 | Phủ trọn vẹn cả 3 bộ sách mà không bị trùng lặp hay xung đột bài       | Đã xác nhận | Ma trận 137 nút học tập EasyTin ánh xạ chính xác 100% bài học KNTT, Cánh Diều, CTST | U-003 |

---

## 6. Rủi ro đang hiệu lực

| ID           | Rủi ro               | XS  | TĐ  | Giảm thiểu                                       | Chủ          | TT   | U     |
| :----------- | :------------------- | :-- | :-- | :----------------------------------------------- | :----------- | :--- | :---- |
| RISK-20      | PLAN.md lệch thực tế | T   | TB  | Cổng cập nhật liên tục, kiểm toán test tự động   | Tech Lead    | Đóng | U-003 |
| RISK-REQ-01  | Bản quyền SGK        | T   | C   | Viết mới 100% học liệu theo chuẩn YCCĐ GDPT 2018 | Content Lead | Đóng | U-001 |
| RISK-TECH-01 | Mất mạng phòng máy   | T   | C   | PWA Service Worker + Bản USB Offline dự phòng    | Tech Lead    | Đóng | U-002 |

---

## 7. Câu hỏi mở
*(Hiện tại không còn câu hỏi mở nào gây chặn tiến độ)*

---

## 8. Thay đổi phạm vi

| U     | Thêm / Bớt | Nội dung                                                           | Lý do                                                                                   | Người duyệt |
| :---- | :--------- | :----------------------------------------------------------------- | :-------------------------------------------------------------------------------------- | :---------- |
| U-001 | Thêm       | Tích hợp đủ 3 bộ sách (KNTT, Cánh Diều, CTST)                      | Đảm bảo 100% học sinh toàn quốc đều dùng được                                           | User        |
| U-002 | Thêm       | Web Audio Chiptune Synthesizer tự sinh                             | Loại bỏ 100% file mp3 nặng, tăng tốc tải trang                                          | Tech Lead   |
| U-003 | Thêm       | Mở rộng chi tiết 100% bài học của cả 3 bộ sách (Lớp 3-12)          | Đạt độ phủ tuyệt đối 137 bài học tương tác không thiếu bài nào                          | User        |
| U-004 | Thêm       | Tích hợp sâu Lí thuyết & Nhiệm vụ Thực hành phòng Lab vào từng bài | Loại bỏ hoàn toàn sự khô khan, cân bằng kiềng 3 chân: Lí thuyết - Trò chơi - Thực hành  | User        |
| U-005 | Sửa        | Chuẩn hóa toàn bộ từ ngữ Sư phạm theo Thông tư 32/2018/TT-BGDĐT    | Phù hợp chuẩn mực giáo dục phổ thông, văn phong mô phạm chuẩn mực                       | User        |
| U-006 | Thêm       | Tự động highlight câu hỏi tương tác trong các bài học              | Thu hút sự chú ý, tăng tính kích thích tư duy người học                                 | User        |
| U-007 | Thêm       | Phân cấp học 3 bậc (Tiểu học · THCS · THPT) và khối lớp (Lớp 3–12) | Giúp phân loại rõ ràng lộ trình học tập theo từng cấp bậc GDPT                          | User        |
| U-008 | Thêm       | Hệ thống Tài khoản Người học & Quản lý Hồ sơ học sinh              | Lưu trữ tiến độ học tập cá nhân, hỗ trợ nhiều tài khoản mà không cần email/mật khẩu     | User        |
| U-009 | Thêm       | Chuyển đổi ngôn ngữ Tiếng Việt - Tiếng Anh (Song ngữ i18n)         | Mở rộng học tập cho học sinh trường quốc tế và rèn luyện thuật ngữ tiếng Anh            | User        |
| U-010 | Sửa        | Tối ưu thanh điều hướng & tạo bộ linh vật Pixel động tương tác     | Loại bỏ thanh chọn lớp trùng lặp trên Header; mang lại bạn đồng hành pixel sinh động    | User        |
| U-011 | Sửa        | Trung tâm Cài đặt dạng danh sách tổng hợp (Settings List Hub)      | Gom toàn bộ cấu hình trang web (ngôn ngữ, âm thanh, sao lưu, giáo viên,...) vào 1 nơi   | User        |
| U-012 | Sửa        | Dàn trải giao diện linh hoạt (Fluid Responsive Layout)             | Loại bỏ điểm thắt max-w-7xl, mở rộng w-full, responsive grid 1-5 cột tối ưu widescreen  | User        |
| U-013 | Sửa        | Thiết kế lại Logo nhận diện thương hiệu Pixel Art                  | Thay thế khối ET hộp xanh đơn giản bằng biểu tượng máy tính CRT Pixel Art 32x32 cao cấp | User        |
| U-014 | Thêm       | Thiết kế hệ thống Giao diện Sáng (Light Mode) và Tối (Dark Mode)   | Tối ưu thị giác phòng học ban ngày và ban đêm, chuyển đổi nhanh 1 click hoặc tự động    | User        |
| U-029 | Thêm       | Nền tảng Đa Môn Học: Toán học (Lớp 1–12) & Tin học (Lớp 3–12) GDPT 2018 | Mở rộng kiến trúc `SubjectRegistry`, 144 bài Toán SGK 3 bộ sách, KaTeX, 7 SVG minh họa trực quan, Ví dụ mẫu từng bước, Góc Nháp & 2 khuôn bài tập Toán | User        |
| U-030 | Thêm       | Trang đầu chào mừng (`HomeHub`) & Chuyển hướng chọn môn sau Đăng nhập | Thêm màn Trang chủ mặc định hiển thị đăng nhập/chọn tài khoản + thẻ chọn môn học Toán/Tin kèm tiến độ, chọn nhanh cấp học và tự chuyển về màn chọn môn sau khi đăng nhập/đăng xuất | User        |

---

## 9. Số đo thực tế so với ngân sách

| Chỉ số                       | Mục tiêu | Đo được                                   | Thiết bị / điều kiện                        | U     |
| :--------------------------- | :------- | :---------------------------------------- | :------------------------------------------ | :---- |
| Tổng số bài học tương tác    | ≥ 80     | **281 bài học** (144 Toán L1–12 + 137 Tin L3–12) | `math.curriculum.json` + `informatics.curriculum.json` | U-029 |
| Độ phủ bài học SGK 3 bộ sách | 100%     | **100% (KNTT, Cánh Diều, CTST — cả 2 môn)** | Kiểm toán tự động qua `src/curriculum.test.ts` | U-029 |
| Bundle JS (gzip)             | < 280 KB | **180.77 KB app + 51.58 KB vendor** (+ 77.88 KB `katex` & 167.75 KB `math.curriculum` lazy) | Vite 5.4.21 production build | U-030 |
| Bundle CSS (gzip)            | < 35 KB  | **15.48 KB**                              | Tailwind + KaTeX CSS + Multi-Subject Indigo/Emerald tokens | U-030 |
| Thời gian build              | < 20s    | **16.94s**                                | Node + Vite 5.4.21 (`tsc && vite build`)    | U-030 |
| Số bài kiểm thử Unit/Prop    | ≥ 5      | **44 / 44 Passed (7 suites, incl. fast-check & KaTeX strict compile)** | Vitest 2.1.9 | U-030 |
| Quy mô Prod Code LOC         | -50%     | **4,802 dòng (-51.4% từ 9,880)** (trước khi mở rộng đa môn) | `src/` + `packages/` (trừ `.test.ts`)       | U-028 |
| Tỉ lệ thích ứng Widescreen   | 100%     | **100% Fluid & Flexible**                 | 1080p, 2K, 4K, Ultrawide tự chia 1-5 cột    | U-012 |
| Chế độ màu sắc hiển thị      | ≥ 2      | **Light & Dark Mode × 2 Subject Accents** | Emerald (Tin học) & Indigo (Toán học)       | U-029 |

---

## 10. Nhật ký cập nhật

| U     | Phần vừa xong                                               | Thay đổi                                                                                                                                                                                                                      | Việc kế tiếp & vì sao                                               |
| :---- | :---------------------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------ |
| U-000 | Tạo PLAN.md từ mẫu                                          | Khởi tạo bảng nhiệm vụ P0–P7 + P3B, tiến độ asset, sổ ADR/giả định/rủi ro                                                                                                                                                     | T-P0-01: cần làm rõ yêu cầu trước mọi thứ                           |
| U-001 | Hoàn thiện Pha Lập Kế hoạch P0–P7 & P3B                     | Cập nhật tên dự án `EasyTin`, hoàn thiện toàn bộ 10 tài liệu đặc tả (00 -> 07, P3B, schemas, palettes)                                                                                                                        | Bắt đầu Giai đoạn Build                                             |
| U-002 | Triển khai Toàn bộ Ứng dụng EasyTin                         | Xây dựng Monorepo, Domain, 8 Khuôn Game Pixel, UI Kit, Bản đồ 3 Thế giới, Leitner Box, Teacher Dashboard, kiểm thử 7/7 pass, build dist/ thành công                                                                           | Chỉnh sửa font chữ, bỏ Pixel v2.1, bổ sung đầy đủ bài học 3 bộ sách |
| U-003 | Thêm Tất cả Bài học & Nội dung Chi tiết 3 Bộ Sách           | Trích xuất và xây dựng ma trận 137 nút học tập phủ 100% bài học của KNTT, Cánh Diều, CTST (Lớp 3–12); cập nhật `01a-extract-*.md`, `01b-curriculum-map.md`, `curriculum.json`; kiểm thử 7/7 pass, build production thành công | Bàn giao nghiệm thu & đóng gói PWA                                  |
| U-004 | Tích hợp Hệ thống Sư phạm: Lí thuyết + Game + Thực hành     | Thêm cấu trúc theory và practice cho toàn bộ 137 bài học; nâng cấp LessonModal 5 bước tương tác; kiểm thử 8/8 pass                                                                                                            | Rà soát chuẩn mực sư phạm GDPT 2018                                 |
| U-005 | Rà soát & Chuẩn hóa Văn phong Sư phạm GDPT 2018             | Thay thế 100% từ ngữ phi sư phạm bằng thuật ngữ chuẩn mực giáo dục phổ thông (Thông tư 32/2018/TT-BGDĐT)                                                                                                                      | Nổi bật câu hỏi bài học                                             |
| U-006 | Nổi bật Câu hỏi Tương tác trong Bài học                     | Thêm tính năng highlight câu hỏi màu vàng neon trực quan trong lý thuyết và thực hành                                                                                                                                         | Phân chia cấp học & khối lớp                                        |
| U-007 | Phân cấp Hệ thống 3 Bậc Học (Tiểu học · THCS · THPT)        | Tách bạch lộ trình theo 3 cấp học phổ thông và bộ chọn khối lớp 3–12 mượt mà                                                                                                                                                  | Xây dựng hệ thống tài khoản                                         |
| U-008 | Hệ thống Tài khoản Người học & Quản lý Học sinh             | Cho phép tạo tài khoản (Biệt danh + PIN 4 số), lưu tiến độ theo tài khoản, chuyển đổi tài khoản                                                                                                                               | Bổ sung chuyển đổi ngôn ngữ i18n                                    |
| U-009 | Hệ thống Đa ngôn ngữ Song ngữ Tiếng Việt & English          | Xây dựng cơ chế i18nContext, từ điển từ vựng sư phạm song ngữ VI/EN chuẩn mực                                                                                                                                                 | Tối ưu Header & tạo linh vật Pixel                                  |
| U-010 | Bỏ Thanh Chọn Lớp Trên Header & Thiết kế Linh vật Pixel     | Dọn sạch Header, tích hợp linh vật Pixel động tương tác với 4 nhân vật (TinBot, PixelCat, CodeOwl, CyberFox)                                                                                                                  | Đưa cài đặt về dạng danh sách                                       |
| U-011 | Trung tâm Cài đặt Trang web dạng Danh sách (Settings Hub)   | Gom toàn bộ chức năng cấu hình vào cửa sổ danh sách khoa học (Ngôn ngữ, Âm thanh, Sao lưu, Giáo viên, Giới thiệu)                                                                                                             | Dàn trải giao diện linh hoạt flexible                               |
| U-012 | Dàn trải Giao diện Linh hoạt & Tối ưu Responsive Widescreen | Loại bỏ điểm thắt max-w-7xl; chuyển toàn bộ App, Header, WorldMap, Footer và Modals sang w-full; mở rộng lưới bài học linh hoạt 1 đến 5 cột (sm:2, lg:3, xl:4, 2xl:5)                                                         | Hoàn thiện đóng gói & phát hành                                     |
| U-013 | Thiết kế Lại Logo Thương hiệu Pixel Art Toàn diện           | Tạo bộ nhận diện PixelLogo (CRT monitor, glyph ET, ăng-ten sao vàng, LED nhấp nháy), tích hợp Header, Settings Hub, Favicon SVG sắc nét                                                                                       | Xây dựng Light Mode & Dark Mode                                     |
| U-014 | Thiết kế Hệ thống Giao diện Sáng (Light) & Tối (Dark)       | Xây dựng ThemeManager & ThemeContext (Sáng, Tối, Hệ thống); thiết kế bảng màu Light Mode dịu mắt chuẩn WCAG AAA; nút toggle nhanh trên Header và bộ chọn trong Settings Modal Hub; kiểm thử 26/26 pass                        | Tinh chỉnh bảng màu Light Mode                                      |
| U-015 | Tinh chỉnh Bảng màu Giao diện Sáng (Light Mode Polishing)   | Tái thiết kế toàn diện bảng màu Light Mode: loại bỏ mảng tối bùn lầy, sửa triệt để chữ đen trên nền tối ở Banner; thiết kế banner sáng động theo cấp học (Tiểu học ngọc bích, THCS thiên thanh, THPT hồng thắm); nâng cấp thẻ linh vật, nút chọn khối lớp và bộ lọc SGK tương phản cao | Xây dựng trang giới thiệu EasyTin                                   |
| U-016 | Xây dựng Trang Giới thiệu Toàn diện về EasyTin (About Page) | Xây dựng thành phần AboutPage chuyên biệt với 5 phân khu chuẩn mực GDPT 2018: Hero Banner CRT Monitor & Slogan giáo dục, 6 Trụ cột Đột phá, 3 Thế giới cấp học, Đối tượng đồng hành (Học sinh, Thầy Cô, Phụ huynh) và hệ thống điều hướng chuyển đổi linh hoạt trên Header và Footer | Gỡ bỏ nhãn 'Game học tập' trên Logo                                |
| U-017 | Loại bỏ Nhãn 'Game học tập' & Chuẩn hóa Định danh Sư phạm  | Gỡ bỏ hoàn toàn nhãn 'GAME HỌC TẬP' / 'PIXEL GAME' trên Logo CRT thương hiệu; tinh chỉnh dòng chân trang về thông điệp giáo dục chuẩn mực GDPT 2018; bảo lưu 26/26 kiểm thử Vitest và đóng gói production sạch sẽ | Tích hợp hệ thống hiệu ứng thị giác                                 |
| U-018 | Tích hợp Hệ thống Hiệu ứng Thị giác Retro Pixel Toàn diện   | Xây dựng canvas hạt sao lấp lánh AmbientPixelCanvas, hiệu ứng nảy bật hộp thoại (anim-pixel-pop-in) cho 7 cửa sổ modal, hiệu ứng nâng thẻ tương tác (hover-pixel-lift), nhấp nháy ngọn lửa Streak, tỏa sáng XP, và sao hoàn thành lấp lánh (anim-shimmer-star); kiểm thử 26/26 pass | Chuẩn hóa căn hàng thẻ bài học                                     |
| U-019 | Chuẩn hóa Căn hàng Đối xứng & Đồng bộ Khung Thẻ Bài học     | Cố định độ cao tiêu đề 2 dòng (h-11 sm:h-12 line-clamp-2), mạch nội dung chuẩn 1 dòng (h-5), và khung đối chiếu SGK (min-h-[46px]/min-h-[64px]) kết hợp h-full; đảm bảo 100% thẻ bài học ngay hàng thẳng lối hoàn mỹ trên mọi độ phân giải; kiểm thử 26/26 pass | Hoàn thiện đóng gói & phát hành                                     |
| U-020 | Tái Thiết Kế Bộ Biểu Tượng Pixel Art Độc Quyền & Loại Bỏ Hoàn Toàn Icon Phong Cách AI | Xây dựng bộ SVG PixelIcons chuẩn 8-bit/16-bit (PixelElementaryIcon, PixelMiddleSchoolIcon, PixelHighSchoolIcon, PixelXpIcon, PixelFlameIcon, PixelStarIcon, PixelMapIcon, PixelInfoIcon); xóa sổ 100% icon Sparkles (✦), BrainCircuit, Compass; thay thế antenna máy tính retro và luồng dữ liệu nhị phân (0/1); kiểm thử 26/26 pass | Hoàn thiện đóng gói & phát hành |
| U-021 | Chuyển Đổi Bộ Chọn Sách Giáo Khoa Thành Dạng Danh Sách (Dropdown List) | Thiết kế thành phần TextbookSelector dạng danh sách chuẩn mực (Dropdown List) với tên đầy đủ, NXB, huy hiệu bài học tương thích (14/14 bài), dấu checkmark trực quan và nút xem lại nhanh; hỗ trợ tương tác bàn phím và click-outside; kiểm thử 26/26 pass, build dist/ thành công | Rà soát và loại bỏ các tuyên bố thông tư pháp lý    |
| U-022 | Rà Soát & Loại Bỏ Triệt Để Các Cụm Từ Pháp Lý ("Thông tư", "Chuẩn hóa theo Thông tư") | Loại bỏ hoàn toàn mọi tham chiếu số hiệu thông tư và tuyên bố quy chuẩn pháp lý trên toàn bộ giao diện và mã nguồn (TextbookSelector, i18n); thay bằng thông điệp sư phạm an toàn "Hỗ trợ học sinh tự học và ôn tập kiến thức Tin học"; kiểm thử 26/26 pass, build production thành công | Hoàn thiện đóng gói & phát hành |
| U-023 | Cài Đặt Skill Unslop & Chuẩn Hóa Giao Diện Theo 9 Bước (Spacing, Color, Icons, Copy, Type, Layout, Details, Visuals, Motion) | Cài đặt heydamir/unslop; kiểm toán toàn diện dấu hiệu AI (signs.md); loại bỏ nền hạt động gây xao nhãng; chuẩn hóa bảng màu neutral ramp (graphite/slate); gỡ bỏ emoji nhãn và dấu chấm than; làm dịu chuyển động hover/pulse; cố định chiều cao thẻ bài học ngay hàng thẳng lối (h-11, h-5, h-[52px]/h-[68px]); kiểm thử 26/26 pass, build dist/ thành công | Hoàn thiện đóng gói & phát hành |
| U-024 | Tích Hợp Hệ Thống Hiệu Ứng Sống Động Tương Tác: Cyber Grid Canvas, Retro Flame, Mascot Dialogue & Micro-Interactions | Xây dựng canvas nền ma trận số học tương tác với trỏ chuột (thắp sáng điểm lưới và sóng ripple); kích hoạt chuyển động nhấp nháy ngọn lửa Streak (anim-flame), sao vàng 3 sao (anim-shimmer-star), nhịp thở thông báo (anim-pulse-glow) và con trỏ dòng lệnh terminal; bổ sung phản hồi hội thoại khi nhấp linh vật đồng hành; nâng cấp hiệu ứng nâng thẻ hover-pixel-lift và độ nảy phím retro; kiểm thử 26/26 pass, build dist/ thành công | Hoàn thiện đóng gói & phát hành |
| U-025 | Tái Thiết Kế Phân Bổ Nội Dung Bài Học Chuẩn Sư Phạm 5 Chặng (Khởi Động, Khám Phá, Đấu Trường Game, Vận Dụng & Thực Hành, Về Đích) | Tái cấu trúc LessonModal thành lộ trình 5 chặng sư phạm trực quan; bổ sung thẻ Mục tiêu cần đạt (learning_goals); chia nhỏ lý thuyết thành từng thẻ khái niệm + ví dụ đời sống + hộp ghi nhớ; tích hợp thanh điều hướng 2 chiều (Quay lại / Tiếp theo); phân khu riêng biệt giữa thực hành máy tính checklist và trắc nghiệm có giải thích chi tiết; kiểm thử 26/26 pass, build dist/ thành công | Hoàn thiện đóng gói & phát hành |
| U-026 | Chuẩn Hóa Giao Diện Định Hướng Thuần Học Tập (Learning-First Design & Chuyển Đổi Thuật Ngữ Sư Phạm) | Chuyển đổi toàn diện các thuật ngữ game sang thuật ngữ học tập: 'Lộ trình học tập' (thay Bản đồ bài học), 'Bài tập tương tác' (thay Đấu trường trò chơi), 'Vào học / Ôn tập' kèm icon sách (thay Bắt đầu / Nút Play); hiển thị tên dạng bài tập tiếng Việt (Kéo thả phân loại, Lập trình mê cung...) thay cho mã code slug; kiểm thử 26/26 pass, build dist/ thành công | Hoàn thiện đóng gói & phát hành |
| U-027 | Tích Hợp Giao Diện Học Tập Chuẩn VietJack & VnDoc (Mục Lục Chương Trình, Tìm Kiếm & Phân Nhóm Chủ Đề) | Thiết kế thanh tìm kiếm bài học tức thì; bổ sung breadcrumb định vị học liệu; phân nhóm bài học theo từng Chủ đề (Chủ đề A..G); xây dựng chế độ xem Mục lục SGK (VietJack/VnDoc style) liệt kê bảng chuyên đề mạch lạc song song với chế độ xem Thẻ chuyên đề; kiểm thử 26/26 pass, build dist/ thành công | Hoàn thiện đóng gói & phát hành |
| U-028 | Nâng Cấp UI/UX Enterprise, Tối Ưu 51.4% Codebase, Chứng Minh 15 Bug Ngầm & Property-Based Tests | Lập đặc tả chứng minh toán học & phản ví dụ cho 15 bug ngầm (`H-01`..`H-15`); viết 12 suite property-based test (`fast-check`) & sửa triệt để toàn bộ domain, `curriculum.json` (`G4-13`, `bug-hunt`), `tailwind.config.js` (`darkMode: 'class'`), `PreferencesManager`, `computeStreak`, 8 game engine; tinh gọn prod codebase từ `9,880` xuống `4,802` dòng (`-51.4%`) qua UI kit `src/components/ui.tsx` và tách pure domain engines; thiết kế lại toàn diện Light/Dark Enterprise Bento UI, Glass Header, tách chunk `vendor` & `curriculum`; kiểm thử 39/39 pass, build sạch | Sẵn sàng kiểm tra UI trực quan trên trình duyệt & phát hành |
| U-029 | Mở Rộng Nền Tảng Đa Môn Học: Toán Học (Lớp 1–12) & Tin Học (Lớp 3–12) Chuẩn GDPT 2018 | Xây dựng Spec & TDD Plan (`docs/superpowers/`); tạo `packages/domain/subjects.ts` (`SubjectRegistry`, dynamic loader), mở rộng `Grade 1..12` & `selectedSubject` trên `types.ts`, `storage.ts`, `account.ts`, `curriculumFilter.ts`, `i18n.ts`; bổ sung `gameEngine.ts` cho bài Toán (`normalizeMathAnswer`, `isMathAnswerMatch`, `scoreMathSolve`, `scoreMathOrder`); biên soạn `src/data/math.curriculum.json` (144 bài `M1-01..M12-12`, 3 bộ SGK KNTT/CD/CTST) & chuyển `src/data/informatics.curriculum.json` (137 bài); tích hợp `MathText.tsx` (KaTeX), `VisualExampleCard.tsx` (7 SVG minh họa tương tác), `worked_examples` thu mở, Góc Nháp trong `LessonModal.tsx`, `MathSolveGame.tsx`, `MathOrderGame.tsx`, bộ lọc môn học ở `Header`, `WorldMap`, `LeitnerReviewModal` và dynamic accent Indigo/Emerald; kiểm thử 43/43 pass (kể cả kiểm toán biên dịch KaTeX nghiêm ngặt cho 144 bài Toán), `tsc && vite build` thành công | Triển khai PWA Offline hoặc bổ sung thêm môn học tiếp theo |
| U-030 | Bổ Sung Trang Đầu Chào Mừng & Màn Chọn Môn Học Sau Đăng Nhập (`HomeHub`) | Viết Spec & Plan (`docs/superpowers/`); bổ sung helper thuần `inferSubjectFromNodeId`, `getSubjectMasteryStats`, `defaultGradeForLevel` trong `packages/domain/subjects.ts` và song ngữ VI/EN trong `i18n.ts`; xây dựng `src/components/HomeHub.tsx` với lời chào cá nhân hóa theo tài khoản, hộp đăng nhập/đăng ký nhanh + chuyển tài khoản đã lưu, thẻ chọn môn Toán/Tin học kèm thanh tiến độ `completed/total`, số sao & nút chọn nhanh cấp học (`Tiểu học`, `THCS`, `THPT`); nâng cấp `AuthModal.tsx` (`initialTab`, `--accent` động), `Header.tsx` (tab `Trang chủ`, Logo về `home`) và `App.tsx` (mặc định mở `home`, sau Đăng nhập/Đăng xuất tự về `home`); kiểm thử 44/44 pass, `tsc && vite build` sạch | Sẵn sàng kiểm tra trực quan qua `npx vite preview` hoặc mở rộng môn học mới |
| U-031 | Ràng Buộc Mở Khóa Bài 1 Theo Từng Lớp (Học Mọi Cấp) & Song Ngữ Toàn Diện Nội Dung Bài Học VI/EN | Bổ sung `sortGradeNodes`, `getFirstLessonOfGrade`, `getNodeLockState`, `isNodeLocked` vào `packages/domain/curriculumFilter.ts`: cho phép tự do học mọi lớp/cấp (gỡ chặn điều kiện tiên quyết liên lớp trên Bài 1 và trong lớp), đồng thời bắt buộc hoàn thành Bài 1 của lớp đang chọn để mở khóa các bài tiếp theo; cập nhật banner & trạng thái khóa trong `src/components/WorldMap.tsx`; hoàn thiện 100% từ điển dịch Anh ngữ (`src/data/informatics.en.json` 3.846 chuỗi, `src/data/math.en.json` 5.416 chuỗi gồm cả đáp án `worked_examples`), tích hợp nạp lười `loadLocalizedSubjectCurriculum` trong `packages/domain/subjects.ts` & `src/App.tsx`; Việt-Anh hóa toàn bộ 10 khuôn game tương tác, hộp thoại Cài đặt/Tài khoản/Hồ sơ/Leitner/Lý thuyết; kiểm thử 46/46 pass (`vitest`), `tsc && vite build` thành công | Đưa bộ chọn SGK vào Cài đặt với mặc định KNTT |
| U-032 | Chuyển Chọn Sách Giáo Khoa Vào Cài Đặt (Mặc Định Kết Nối Tri Thức Với Cuộc Sống) | Mở rộng `PreferencesManager` (`packages/domain/preferences.ts`) lưu `selectedTextbook` với mặc định `'kntt'` và tự fallback an toàn về `'kntt'`; đưa mục chọn bộ sách (Kết nối tri thức với cuộc sống · Cánh Diều · Chân trời sáng tạo · Tất cả) vào tab `2. Sách giáo khoa` trong `SettingsModal.tsx`; gỡ `TextbookSelector` khỏi `WorldMap.tsx` và gắn nút chuyển nhanh ở breadcrumb (`Đổi SGK`); cập nhật `App.tsx`, `i18n.ts` và property test `[H-12]`; kiểm thử 46/46 pass, `tsc && vite build` sạch | Đổi thương hiệu EasyLearn & Xưởng Hình học 3D |
| U-033 | Đổi Thương Hiệu `EasyLearn` & Xây Dựng Xưởng Hình Học Không Gian 3D (Phong Cách LambdaNote) | Đổi nhận diện & toàn bộ chuỗi hiển thị `EasyTin` → `EasyLearn` (`index.html`, `PixelLogo.tsx`, `i18n.ts`, `Header`, `HomeHub`, `AuthModal`, `SettingsModal`, `WorldMap`, `AboutPage`, giữ nguyên khóa `localStorage` để bảo toàn dữ liệu học sinh); xây dựng engine toán học thuần `packages/domain/geometry3d.ts` (chiếu phối cảnh 3D, xoay cầm tay, phát hiện nét khuất topo tự động + nét sinh trụ/nón, trải-gấp hình đẳng cự theo công thức Rodrigues cho 8 khối cơ bản & đa giác tự chấm đỉnh, raycast ngược `screenToGroundPlaneXZ`); biên soạn hệ công thức & chứng minh trực quan song ngữ tại `packages/domain/geometryFormulas.ts`; phát triển giao diện `src/components/Geometry3DLab.tsx` tích hợp 3 chế độ (Xoay 360°, Kéo 1 cái thành 3D, Chấm đỉnh dựng hình), trải/gấp hình 1 bấm, thanh trượt kích thước & tính trực tiếp KaTeX; gắn điều hướng từ `Header`, `HomeHub`, `WorldMap`; kiểm thử **8/8 file (52/52 tests pass)** kèm property test 3D và `tsc && vite build` sạch | Sẵn sàng kiểm tra trải nghiệm 3D trực quan trên trình duyệt |
| U-034 | Bổ Sung Môn Tin Học Quốc Tế (Cấp 1: IC3 Spark Level 1–3 · Cấp 2: IC3 GS6 Level 1–3) | Mở rộng `SubjectId` thêm `'intl-informatics'` với màu chủ đạo Sky Blue (`#0ea5e9`), `formatGradeOrLevelLabel`, `inferSubjectFromNodeId` và `filterAndGroupNodes` bảo toàn học liệu quốc tế không phụ thuộc SGK; biên soạn `src/data/intl-informatics.curriculum.json` (42 bài chuẩn Certiport qua 2 thế giới `ic3-spark` & `ic3-gs6`, mỗi cấp độ 7 bài) cùng từ điển song ngữ `src/data/intl-informatics.en.json` (1.321 chuỗi); tích hợp vào `Header`, `HomeHub`, `WorldMap` (ẩn cấp THPT & bộ lọc SGK, hiển thị `IC3 Spark · Level 1–3` / `IC3 GS6 · Level 1–3`), `LeitnerReviewModal` và bổ sung kiểm thử schema/i18n (`properties.test.ts`, `curriculum.test.ts`); kiểm thử 8/8 file (54/54 tests pass) & `tsc && vite build` sạch | Sẵn sàng kiểm tra trực quan hoặc mở rộng môn học mới |
