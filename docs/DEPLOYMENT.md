# Web tĩnh
pnpm install --frozen-lockfile và pnpm build tạo dist. Phục vụ tại gốc origin. Nginx fallback index.html cho đường dẫn ứng dụng. Bundle có hash trong assets dùng cache dài, ảnh WebP tên cố định cần tái xác thực. Đặt reverse proxy HTTPS phía trước cổng localhost trong compose.yaml, kiểm tra /health, thử tải lại và nhập save. Giữ bản dist trước để rollback.
Docker local dùng docker compose up -d --build. Xem docker compose ps và docker compose logs game. Dừng bằng docker compose down. Không nhúng khóa ký vào image.
