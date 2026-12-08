# 📜 MoreShorts — Automated Dark-Baroque Pixel-in-3D Vietnamese Documentary Engine

Hệ thống tự động sản xuất video ngắn **9:16 (YouTube Shorts / TikTok / Reels)** tóm tắt các **phim tài liệu lịch sử & bí ẩn có thật** bằng **Tiếng Việt**, sử dụng **Three.js 3D vẽ tay** kết hợp **nhân vật Pixel-Art Dark Baroque gốc** (đổ bóng 3D thật + 14 NPC quần chúng), giọng đọc **Edge-TTS** miễn phí và nhạc nền tài liệu **🎻 Hồ Sơ Huyền Bí** (có Auto-Ducking).

---

## ✨ Tính năng nổi bật

1. **Chống trùng lặp kịch bản tuyệt đối (Anti-Duplicate Ledger):**
   * Mọi video đã tạo đều được lưu `topic_id`, `slug`, mã băm `SHA-256` và dấu vân tay ngữ nghĩa 3-gram vào `history/produced_episodes.json`.
   * Script `scripts/generate_unique_episode.py` tự động chặn trùng chủ đề, chặn trùng góc kể và từ chối mọi kịch bản có độ tương đồng 3-gram $\ge 18\%$ với bất kỳ tập cũ nào.
   * Sau mỗi lần chạy trên GitHub Actions, lịch sử được tự động commit ngược về repo để lần chạy kế tiếp **không bao giờ lặp lại video cũ**.
2. **Đồ họa 2D-in-3D độc bản:**
   * Nhân vật lịch sử nguyên bản vẽ bằng kỹ thuật pixel-art `NearestFilter` (9fps) đổ bóng 3D thật.
   * Bối cảnh 3D dày đặc (nhà khung gỗ Fachwerk, đá cuội, đèn đường, phòng hội đồng, sân khấu rực lửa, bàn hồ sơ lịch sử) kèm **14 NPC quần chúng**.
3. **100% Miễn phí & Tự động hóa trên GitHub Actions:**
   * Giọng đọc Tiếng Việt `vi-VN-NamMinhNeural` bằng `edge-tts` + phụ đề pop từng cụm từ.
   * Nhạc nền độc quyền không bản quyền **🎻 Hồ Sơ Huyền Bí** (`assets/audio/bgm_mystery_strings.mp3`) trộn `sidechaincompress` Auto-Ducking.

---

## 🚀 Chạy nhanh trên máy cá nhân (Local)

```bash
# 1. Cài thư viện Python (cần có FFmpeg trong PATH)
pip install -r requirements.txt

# 2. Mở xem trước tập đang kích hoạt trên trình duyệt (9:16)
python -m http.server 8767
# Truy cập: http://localhost:8767
```

### Tạo tập mới hoàn toàn không trùng lặp:
```bash
# Chế độ 0 đồng (lấy tập tiếp theo chưa dùng từ episodes/queue/):
python scripts/generate_unique_episode.py
python scripts/build_episode.py --latest

# Hoặc gắn Gemini API Free Tier để AI tự nghĩ & viết vô hạn tập mới không trùng:
# set GEMINI_API_KEY=your_key
python scripts/generate_unique_episode.py
python scripts/build_episode.py --latest
```

### Xuất ra file `.mp4` chuẩn `1080x1920` (có tiếng + nhạc nền + phụ đề):
```bash
# Cách 1: Tự động render không cần mở trình duyệt (Playwright + FFmpeg)
pip install playwright && playwright install chromium
python scripts/render_headless_mp4.py

# Cách 2: Ghi WebM từ nút "⏺ Xuất WebM" trên trình duyệt rồi mux bằng FFmpeg
python scripts/mux_mp4.py path/to/video.webm
```

---

## 🤖 Chạy tự động trên GitHub Actions & gắn Token sau này

1. Vào tab **Settings → Secrets and variables → Actions** của repo:
   * *(Khuyên dùng)* Thêm `GEMINI_API_KEY` (miễn phí tại Google AI Studio) để AI tự viết vô hạn tập mới không trùng lặp sau khi dùng hết `episodes/queue/`.
   * *(Khi bạn tạo xong kênh)* Thêm `YOUTUBE_CLIENT_SECRET`, `YOUTUBE_REFRESH_TOKEN`, `TIKTOK_ACCESS_TOKEN` rồi mở comment bước upload ở cuối `.github/workflows/auto-shorts.yml`.
2. Vào tab **Actions → Auto-Generate Unique Documentary Short → Run workflow** để chạy tạo 1 tập mới bất kỳ lúc nào (hoặc bật lịch `cron` để chạy tự động mỗi ngày).
3. Tải file `.mp4` thành phẩm ở mục **Artifacts** của mỗi lần chạy.

---

## 📁 Cấu trúc thư mục

```text
├── index.html                        # Studio preview 9:16 + WebM export
├── src/
│   ├── main.js                       # Three.js renderer, Bloom, Auto-Ducking BGM & dynamic episode loader
│   ├── baroque_cast.js               # Dàn nhân vật gốc & NPC quần chúng (Dark-Baroque pixel art)
│   ├── scenes_1518.js                # 4 bối cảnh 3D dày đặc + ánh sáng điện ảnh
│   ├── textures_1518.js              # Procedural painted 3D textures + bảng hồ sơ động 9:16
│   └── director_1518.js              # Đạo diễn 7 cảnh, chuyển động camera & SFX
├── episodes/
│   ├── topic_pool.json               # Kho 15+ chủ đề phim tài liệu thật (từ nổi tiếng đến ít biết)
│   ├── queue/                        # Hàng đợi tập viết sẵn chạy không cần API key
│   ├── strasbourg-1518/episode.json  # Tập 1 mẫu hoàn chỉnh
│   └── active.json                   # Tập đang nạp vào trình phát & bộ render
├── history/produced_episodes.json    # Sổ chống trùng lặp (Hash + 3-gram)
├── scripts/
│   ├── generate_unique_episode.py    # Sinh kịch bản mới & kiểm tra chống trùng lặp
│   ├── build_episode.py              # Tạo giọng Tiếng Việt Edge-TTS + timings
│   ├── gen_bgm_docu.py               # Tổng hợp nhạc nền "Hồ Sơ Huyền Bí" không bản quyền
│   ├── render_headless_mp4.py        # Render tự động không giao diện ra MP4 1080x1920
│   └── mux_mp4.py                    # Trộn WebM + voice + BGM auto-ducking + phụ đề
└── .github/workflows/auto-shorts.yml # Workflow tự động hóa trên GitHub Actions
```
