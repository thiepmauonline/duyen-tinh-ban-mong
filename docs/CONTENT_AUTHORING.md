# Biên tập truyện
Giữ nguyên ID 0–14 và bốn mốc truyện cũ trong scripts/book.txt để đọc bản lưu cũ. Viết phần dẫn và các nhánh mới trong scripts/novel.txt, tuyến phim của Lù cùng nhánh tính cách ở scripts/side.txt. Khi trùng vị trí, novel được đọc trước side.

- Dòng @3.2 nghĩa là chương 3, trước mốc thứ ba. Vị trí 0–3 nằm trước từng mốc, vị trí 4 ở cuối chương.
- Dòng cảnh có dạng tuyến, nền, người nói, điều kiện, nội dung, phân tách bằng dấu cách. Tuyến 0 là nam, 1 là nữ, * là cả hai. Dấu - bỏ điều kiện. Trong book.txt gắn điều kiện vào sau mã người bằng dấu hai chấm.
- Một dòng văn xuôi tạo một lượt đọc. Dùng ^ để ngắt sang lượt đọc khác cùng điều kiện, mở đầu đoạn tiếp bằng >N hoặc >0 để đổi người kể. Đặt mã N để hiển thị tên địa điểm.
- Ví dụ thêm một lựa chọn sau khi người chơi giữ hẹn.

```text
@8.4
* 12 F kept Tôi giơ ảnh lên trước đèn.|Cậu muốn giữ bản nào?|Bản in~photo,mood+3~Tôi cất ảnh vào ví.|Bản số~copy,skill+2~Tôi đặt tên ảnh theo ngày hẹn.
```

Chạy node scripts/write.mjs rồi pnpm check. Không sửa riêng JSON sinh tự động. Mỗi chương phải mở đầu bằng một cảnh vô điều kiện. Trước khi đổi thứ tự, thêm hoặc xóa cảnh ở bản đã phát hành, tăng phiên bản lưu và cập nhật bảng ánh xạ vị trí cùng test migration. Việc thay chữ mà giữ nguyên thứ tự không đổi vị trí.

Để thêm chương mới, cập nhật titles.json, tuổi, giới hạn chương và mốc cuối trong engine, số lượng chương trong bộ sinh và kiểm tra, câu nối trong main.tsx, messages.json và các bài kiểm thử. Để thêm nhân vật, nối cuối cast.json, cập nhật migration quan hệ, asset, Portrait và actor. Không đổi thứ tự nhân vật cũ. Nối ending vào endings.json, đưa chỉ số vào priority trước nhánh mặc định, thêm đường kiểm chứng và sửa số lượng trong test. Muốn thêm ngôn ngữ, cần tách nhãn JSX và chuỗi trong format ra từ điển, chọn bộ JSON theo locale, dùng vi làm dự phòng. Tiếng H'Mông cần người bản ngữ duyệt.
