# ⚡ MoreShorts — 30s Computer Networking Isometric 3D Shorts Engine (VN)

Hệ thống tự động tạo video ngắn **30 giây (9:16)** học **Mạng Máy Tính** bằng **Tiếng Việt**, mô phỏng 1-of-1 theo phong cách đồ họa Isometric 3D viral (`Every concept exists because something broke` — `1gZGwBftJuk`).

## ✨ Đặc điểm cốt lõi
1. **1 Sơ đồ mạng Isometric 3D liên tục (`OrthographicCamera`):**
   * Camera lướt mượt qua từng thiết bị mạng (`DHCP → DNS → IP & Router → TCP → NAT → HTTPS/TLS`), mỗi khái niệm đi theo nhịp **1.75s Sự cố (Đỏ, tắc gói tin, rung cảnh báo)** → **2.45s Giải pháp (Thiết bị 3D bật lò xo vào vị trí, gói tin chảy mượt xanh/vàng, thông số chuyển Xanh)**.
   * **4.8 giây cuối (`25.2s–30.0s`):** Camera zoom-out toàn cảnh mạng máy tính chạy mượt cùng **bảng tóm tắt 6 khái niệm 2 cột** để người xem dừng lại lưu bài.
2. **Âm thanh ASMR Tech chuẩn video mẫu (`episode_sfx.mp3`):**
   * Tiếng rền quá tải khi lỗi + tiếng pop & chuỗi nốt marimba/giọt nước cực cuốn khi gói tin thông suốt — hoàn toàn tự tổng hợp bằng Python + NumPy + FFmpeg, 0 bản quyền.
3. **Chống trùng lặp 3 lớp (`history/produced_episodes.json`):**
   * Kho sẵn **12+ chủ đề Mạng Máy Tính** khác nhau (`episodes/topic_pool.json`) + 2 tập soạn sẵn trong `episodes/queue/` (`net-002-osi-packet-journey`, `net-003-network-security`).
   * Chặn trùng `topic_id`, `slug`, `SHA-256` và độ tương đồng 3-gram $\ge 18\%$.

## 🚀 Chạy nhanh trên máy
```bash
pip install -r requirements.txt

# Tạo âm thanh ASMR & kích hoạt tập 1
python scripts/build_episode.py --slug net-001-core-networking

# Mở xem trước trực tiếp (9:16)
python -m http.server 8767
# -> http://localhost:8767
```

## 🤖 Tạo tập mới không trùng & Xuất MP4 1080×1920
```bash
# Tự chọn tập mới chưa từng làm (từ queue hoặc Gemini API nếu đặt GEMINI_API_KEY)
python scripts/generate_unique_episode.py
python scripts/build_episode.py --latest

# Xuất MP4 tự động (Playwright + FFmpeg)
python scripts/render_headless_mp4.py --fps 30
```
