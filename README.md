# Duyên Tình Bản Mông
Love Beyond the Mountains · Mùa 1, Lời hẹn dưới hoa đào.

Game visual novel tiếng Việt chạy trên trình duyệt. Hai tuyến ở Bản Mây bắt đầu khi nhân vật 22 tuổi. Chọn bạn đồng hành ở hội xuân, quyết định nghề nghiệp và đi qua mười năm. Chạm để đọc, dùng ☰ để xem ký ức, lưu riêng hoặc chơi lại chương.

## Thư viện

Chọn một trong 12 truyện ngắn hoặc bấm **Tùy duyên** để ưu tiên truyện chưa chơi. Mỗi truyện có tám quyết định và bốn kết thúc. Nhấn biểu tượng nhật ký để xem lại lựa chọn, tìm gợi ý kết thúc ẩn hoặc chơi lại. Mỗi truyện tự lưu riêng trên trình duyệt hiện tại.

## Một đời ở Bản Mây
Chạm để hiện trọn câu rồi đi tiếp. Tựa chương tự chuyển, chạm để bỏ qua. Mở Nhật ký để xem tóm tắt hoặc toàn văn từng chương. Muốn quay lại và đổi lựa chọn, lưu riêng một ô trước khi mở ☰ và Chọn chương. Bản lưu cũ sẽ chuyển sang v4 khi được đọc. Các cảnh mới ở chương đã đi qua cần chơi lại mới thấy.

Gợi ý cho hai lượt chơi khác nhau ở hội xuân, thử theo câu chuyện chiếc ghế trống trong ảnh gia đình, sau đó quay lại để chọn cuộn băng cũ. Tư liệu mà Lù tìm được sẽ thay đổi đến tận cuối mùa.

## Chạy tại máy
Đã dùng Node 22.23.4 và pnpm 12.18.0.

```sh
pnpm install
pnpm dev
```

## Kiểm tra
```sh
pnpm exec playwright install chromium
pnpm check
```

## Build web
```sh
pnpm build
pnpm preview
```

## Docker
```sh
docker compose up -d --build
```
Mở http://localhost:8080. Đặt biến PORT để đổi cổng.

Lưu tự động nằm trong localStorage của từng origin. Hãy xuất tệp trước khi đổi cổng, trình duyệt hoặc xóa dữ liệu. Tệp chứa tên và lịch sử lựa chọn.
Xem [trạng thái](docs/IMPLEMENTATION_STATUS.md), [kiến trúc](docs/ARCHITECTURE.md), [biên tập truyện](docs/CONTENT_AUTHORING.md), [kiểm thử](docs/TESTING.md) và [phát hành](docs/PLATFORM_RELEASE.md).
