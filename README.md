# Hành trình đến trái tim 💖

Game tỏ tình 7 màn: Mở thư → Hứng anh → Đố vui → Hộp kỷ niệm → Ghép hình → Giải cứu hoàng tử → Tỏ tình.

Màn 5 là màn đi cảnh dài 4 khu (Đồng cỏ hoa → Cầu mây → Lâu đài → Phòng trùm): húc hộp quà ❓ lấy ⭐ để bắn cầu lửa (phím X / nút 🔥), hạ trùm Rồng Chia Ly rồi cứu hoàng tử. Thử nhanh từng khu: `#man5-may`, `#man5-laudai`, `#man5-trum`.

## Cá nhân hoá
Chỉ cần sửa `config.js`: tên, câu đố, chú thích ảnh, bức thư, lời thoại màn platformer (hình nhân vật vẽ trong `js/characters.js`).
Ảnh bỏ vào `assets/photos/`: `1.jpg`…`6.jpg` (hộp kỷ niệm), `catch.jpg` (màn hứng), `puzzle.jpg` (ghép hình), `final.jpg` (ảnh cuối, vuông). Thiếu ảnh thì game dùng ảnh mẫu.

## Nhạc nền: "In Love" (Low G ft. JustaTee)
- Mặc định phát file `assets/music/in-love.mp3` (nghe được cả khi không có mạng sau lần mở đầu).
- Không có file đó thì phát từ YouTube (`youtubeId` trong `config.js`); YouTube chỉ phát khi game mở bằng link web.
- `youtubeStart` trong `config.js` dùng để bắt đầu từ giây thứ bao nhiêu (vd vào thẳng điệp khúc).

## Xoay ngang
Trên điện thoại, Màn 1–5 (các trò chơi) bắt buộc xoay ngang. Cầm dọc thì hiện màn nhắc xoay và game tạm dừng.
Mở thư và tỏ tình chơi được cả dọc lẫn ngang. Android có nút "Toàn màn hình & xoay" để có nhiều chỗ chơi hơn.

## Web app
Mở bằng link web rồi bấm nút cài (📲 trên thanh trên cùng; iPhone: Safari → Chia sẻ → Thêm vào MH chính). Chơi được khi không có mạng sau lần mở đầu; có mạng thì luôn tải bản mới nhất.

## Chạy thử / chia sẻ
- Mở `index.html` là chơi được (không có nhạc YouTube).
- Đưa lên mạng: kéo cả thư mục vào https://app.netlify.com/drop để lấy link gửi người ấy.
- Tiến trình được lưu: tải lại trang vẫn ở màn đang chơi. Màn cuối có nút "Chơi lại từ đầu".
- Nhảy tới màn khi test: thêm `#man0`…`#man6` vào cuối địa chỉ.
