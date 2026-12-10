window.Scenes = window.Scenes || [];

Scenes.push({
  name: "memories",
  landscape: true,
  async init(root, cfg, done) {
    root.innerHTML = `
      <h2>Màn 3: Hộp kỷ niệm</h2>
      <p class="hint">Lật thẻ tìm các cặp ảnh giống nhau</p>
      <div class="mem-grid"></div>
      <p class="sweet caption"></p>
    `;
    const grid = root.querySelector(".mem-grid");
    const caption = root.querySelector(".caption");

    // lấy đủ 6 kỷ niệm (lặp lại nếu thiếu)
    const src = cfg.memories.length ? cfg.memories : [{ img: "", caption: "💖" }];
    const mems = Array.from({ length: 6 }, (_, k) => src[k % src.length]);
    const emojis = ["🌸", "☕", "🏖️", "🎂", "☔", "📸"];
    const imgs = await Promise.all(mems.map((m, k) => Utils.loadImage(m.img, emojis[k], (k * 55 + 330) % 360)));

    const cards = Utils.shuffle([...Array(6).keys(), ...Array(6).keys()]);
    let open = [], matched = 0, lock = false;

    cards.forEach(id => {
      const c = Utils.el("div", "mem-card", `
        <div class="mem-inner">
          <div class="mem-face mem-front">💗</div>
          <div class="mem-face mem-back" style="background-image:url('${imgs[id]}')"></div>
        </div>`);
      c.dataset.id = id;
      c.onclick = () => {
        if (lock || c.classList.contains("flipped") || c.classList.contains("matched")) return;
        c.classList.add("flipped");
        open.push(c);
        if (open.length < 2) return;

        const [a, b] = open;
        open = [];
        if (imgs[a.dataset.id] === imgs[b.dataset.id]) {   // so theo ảnh (ít ảnh hơn 6 thì ảnh lặp lại vẫn ghép được)
          a.classList.add("matched"); b.classList.add("matched");
          caption.textContent = Utils.t(mems[id].caption);
          const r = b.getBoundingClientRect();
          FX.burstAt(r.left + r.width / 2, r.top + r.height / 2, "💕", 8);
          if (++matched === 6) {
            setTimeout(() => {
              caption.textContent = "Mỗi kỷ niệm với em đều đáng nhớ 🥰";
              const btn = Utils.el("button", "btn pulse", "Màn tiếp theo ➜");
              btn.onclick = done;
              root.appendChild(btn);
              btn.scrollIntoView({ block: "end", behavior: "smooth" });   // màn thấp: cuộn tới nút
              FX.confetti(80);
            }, 700);
          }
        } else {
          lock = true;
          setTimeout(() => { a.classList.remove("flipped"); b.classList.remove("flipped"); lock = false; }, 800);
        }
      };
      grid.appendChild(c);
    });
  }
});
