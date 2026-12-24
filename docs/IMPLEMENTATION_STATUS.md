# Bản truyện liền mạch

## Kết quả hiện tại
Thư viện gồm 12 truyện ngắn thuộc 5 thể loại, mỗi lượt 8 quyết định. Kiểm thử duyệt đủ 48 kết thúc, trong đó có 12 kết thúc ẩn. Mỗi truyện có lượt lưu riêng.

Truyện dài có hai tuyến, 15 chương, 30 tệp JSON. Sau loại cảnh chung có 414 cảnh, gồm 194 đoạn chỉ đọc và 220 điểm quyết định. 276 cảnh có điều kiện. Tổng cộng 525 phương án, 1.379 nút nội dung theo quy ước trong TESTING.md. Tên một số chương thay đổi theo tình trạng quan hệ. Tựa chương tự khép và có thể chạm bỏ qua. Nhật ký cho phép tóm tắt hoặc xem toàn văn theo chương. Nguồn soạn trong scripts/book.txt, novel.txt và side.txt.

## Kiểm tra cuối
pnpm check đạt với Oxlint, TypeScript strict, Vitest 51/51, Playwright Chromium 14/14 ở tám cỡ màn hình, Vite production build. Kiểm thử hai lượt từ đầu tới cuối, tải lại và tạo lượt mới, cả chuyển tự động và chạm bỏ qua. 9.000 lượt mới và 10 lượt kiểu cũ có từ 81 tới 102 quyết định, thấy đủ 30 kết thúc và 525 phương án. Kiểm tra 50 WebP. Kết quả không bao phủ mọi hoán vị hoặc mọi trình duyệt.
Bản lưu v4 giảm trùng lặp lịch sử trong localStorage. Đã kiểm tra nâng bản cũ, kể cả vị trí giữa đám cưới của bạn, không đặt lại bộ sưu tập khi bắt đầu lượt mới. Bốn mở đầu và tính cách thay đổi theo hành động chỉ áp dụng khi chơi lượt mới.

## Cần tiếp tục
- Nhiều nhánh vẫn gặp lại ở các mốc chung. Còn dưới mục tiêu mở rộng 3.000–5.000 nút. Cần đo thời lượng với người đọc thực, duyệt lời thoại và chi tiết văn hóa. Chưa xác nhận thời lượng 3–5 giờ.
- 50 ảnh nháp gồm bìa, 25 nền, 16 chân dung, 8 sprite. 9 vai phụ dùng biểu tượng. Còn thiếu các bộ biểu cảm và âm thanh hoàn chỉnh.
- Bản web đã build. Docker từng kiểm tra với bản trước. Chưa phát hành, chưa có native build hoặc SDK thương mại. Xem ROADMAP.md cho các bước tiếp theo.
