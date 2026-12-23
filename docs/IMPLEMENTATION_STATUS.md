# Bản truyện liền mạch

## Kết quả hiện tại
Hai tuyến, 15 chương, 30 tệp JSON. Sau loại cảnh chung có 417 cảnh, gồm 203 đoạn chỉ đọc và 214 điểm quyết định. 268 cảnh có điều kiện. Tổng cộng 466 phương án, 1.311 nút nội dung theo quy ước trong TESTING.md. Tên một số chương thay đổi theo tình trạng quan hệ. Tựa chương tự khép và có thể chạm bỏ qua. Nhật ký cho phép tóm tắt hoặc xem toàn văn theo chương. Nguồn soạn trong scripts/book.txt, novel.txt và side.txt.

## Kiểm tra cuối
pnpm check đạt với Oxlint, TypeScript strict, Vitest 31/31, Playwright Chromium 9/9 ở tám cỡ màn hình, Vite production build. Kiểm thử hai lượt từ đầu tới cuối, tải lại và tạo lượt mới, cả chuyển tự động và chạm bỏ qua. 9.000 lượt mới và 10 lượt kiểu cũ có từ 79 tới 96 quyết định, thấy đủ 30 kết thúc và 466 phương án. Kiểm tra 50 WebP. Kết quả không bao phủ mọi hoán vị hoặc mọi trình duyệt.
Bản lưu v4 giảm trùng lặp lịch sử trong localStorage. Đã kiểm tra nâng bản cũ, kể cả vị trí giữa đám cưới của bạn, không đặt lại bộ sưu tập khi bắt đầu lượt mới. Bốn mở đầu và tính cách thay đổi theo hành động chỉ áp dụng khi chơi lượt mới.

## Cần tiếp tục
- Nhiều nhánh vẫn gặp lại ở các mốc chung. Còn dưới mục tiêu mở rộng 3.000–5.000 nút. Cần đo thời lượng với người đọc thực, duyệt lời thoại và chi tiết văn hóa. Chưa xác nhận thời lượng 3–5 giờ.
- 50 ảnh nháp gồm bìa, 25 nền, 16 chân dung, 8 sprite. 9 vai phụ dùng biểu tượng. Còn thiếu các bộ biểu cảm và âm thanh hoàn chỉnh.
- Bản web đã build. Docker từng kiểm tra với bản trước. Chưa phát hành, chưa có native build hoặc SDK thương mại. Xem ROADMAP.md cho các bước tiếp theo.
