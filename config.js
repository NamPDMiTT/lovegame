// ============================================================
//  CÁ NHÂN HOÁ GAME Ở ĐÂY — chỉ cần sửa file này
//  Ảnh: bỏ vào assets/photos/   Nhạc: bỏ vào assets/music/
//  Nếu ảnh/nhạc chưa có, game tự dùng ảnh mẫu và chạy không nhạc.
// ============================================================
const CONFIG = {
  herName: "Em",             // tên người ấy
  yourName: "Anh",            // tên bạn
  // Nhạc nền: "In Love" - Low G ft. JustaTee
  // Ưu tiên file mp3 trong máy (nếu có). Không có thì phát từ YouTube kênh chính thức Low G.
  music: "assets/music/in-love.mp3",
  youtubeId: "T7ksmtaVeOk",
  youtubeStart: 0,       // giây bắt đầu phát (vd 45 để vào thẳng điệp khúc)

  intro: {
    envelope: "Gửi {her} 💌",
    lines: [
      "Hôm nay {your} có một món quà nhỏ dành cho {her}...",
      "Đó là một hành trình gồm vài thử thách xinh xinh.",
      "{her} chơi hết nhé, cuối đường có điều bất ngờ đó! 💖"
    ]
  },

  // Màn 1: hứng ảnh anh rơi xuống (+1), hứng phải 💩 thì bị trừ điểm
  catchHearts: {
    title: "Màn 1: Hứng anh",
    photo: "assets/photos/catch.jpg",   // ảnh mặt tròn rơi xuống
    bad: "💩",       // vật trừ điểm
    penalty: 2,      // số điểm bị trừ khi hứng phải
    goal: 20,        // số lần cần hứng
    seconds: 30,     // thời gian mỗi lượt
    winText: "Hứng được anh rồi đó, giữ luôn nha! 🥰"
  },

  quiz: [
    { q: "Mình gặp nhau lần đầu ở đâu?", options: ["Quán cà phê", "Trên mạng", "Trường học", "Đám cưới bạn"], answer: 1, sweet: "Cảm ơn mạng internet đã mang em đến với anh 📱💕" },
    { q: "Món {your} biết {her} thích nhất?", options: ["Tokbokki", "Bún bò", "Pizza", "Rau củ"], answer: 0, sweet: "Tokbokki cay cay, em ăn xuýt xoa mà vẫn đòi thêm, anh nhớ hết 🌶️" },
    { q: "Màu {her} thích nhất?", options: ["Trắng", "Đen", "Hồng", "Xanh dương"], answer: 1, sweet: "Màu đen như những buổi tối mình call video, trời tối mà lòng anh sáng rực vì có em 🖤📞" },
    { q: "Lần đầu mình đi chơi riêng là đi đâu?", options: ["Nintendo", "Photobooth", "Music box", "Ăn Hamburger"], answer: 2, sweet: "Hôm đó anh chẳng nhớ hát bài gì, chỉ nhớ em ngồi cạnh 🎤" },
    { q: "{your} thích điều gì nhất ở {her}?", options: ["Mũi", "Đôi mắt", "Đôi môi", "Tất cả"], answer: 3, sweet: "Đáp án đúng luôn là tất cả 💯" }
  ],

  // Tối đa 6 ảnh (6 cặp thẻ). Có thể ít hơn, game sẽ tự lặp lại.
  memories: [
    { img: "assets/photos/1.jpg", caption: "Lần đầu gặp nhau 🌸" },
    { img: "assets/photos/2.jpg", caption: "Buổi hẹn đầu tiên ☕" },
    { img: "assets/photos/3.jpg", caption: "Lần đầu nấu ăn cho nhau 🍳" },
    { img: "assets/photos/4.jpg", caption: "Sinh nhật anh 🎂" },
    { img: "assets/photos/5.jpg", caption: "Đi shopping cùng nhau 🛍️" },
    { img: "assets/photos/6.jpg", caption: "Bức ảnh anh thích nhất 📸" }
  ],

  // Màn 5: platformer giải cứu hoàng tử (nhân vật Nam Song & Mỳ Cay vẽ trong js/characters.js)
  rescue: {
    intro: "Rồng Ghen Tuông đã bắt hoàng tử Nam Song nhốt trên lâu đài! Công chúa Mỳ Cay hãy vượt đồng cỏ, cầu mây và lâu đài, ăn ⭐ để bắn cầu lửa hạ rồng nhé 💪",
    winTitle: "Em đã cứu anh rồi! 💖",
    winText: "Cảm ơn công chúa Mỳ Cay. Giờ anh có chuyện quan trọng muốn nói..."
  },

  puzzleImage: "assets/photos/puzzle.jpg",   // ảnh màn ghép hình (ảnh ngang 4 khung)
  finalImage: "assets/photos/final.jpg",

  letter: [
    "Minh Khanh thân mến,",
    "Cảm ơn em đã đi hết hành trình nhỏ này cùng anh.",
    "Từ ngày có em, những ngày bình thường bỗng trở nên đặc biệt.",
    "Anh thích cách em cười, cách em giận, cả cách em quan tâm anh.",
    "Anh không giỏi nói lời hoa mỹ, nhưng anh muốn nói thật lòng:"
  ],
  question: "{her} làm người yêu {your} nhé?",
  yesText: "Đồng ý 💖",
  noButtonTexts: ["Không", "Chắc chưa?", "Nghĩ lại đi mà 🥺", "Bấm nhầm hả?", "Anh buồn đó 😢", "Không được đâu!", "Thôi mà 🙏"],
  finalMessage: "Yêu {her} nhiều lắm ❤️"
};
