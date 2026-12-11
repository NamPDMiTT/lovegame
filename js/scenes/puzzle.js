window.Scenes = window.Scenes || [];

Scenes.push({
  name: "puzzle",
  landscape: true,
  async init(root, cfg, done) {
    root.innerHTML = `
      <h2>Màn 4: Ghép hình</h2>
      <p class="hint">Chạm 2 mảnh để đổi chỗ, ghép lại bức ảnh nhé</p>
      <div class="puzzle"></div>
      <div class="slot"></div>
    `;
    const board = root.querySelector(".puzzle");
    const slot = root.querySelector(".slot");
    const img = await Utils.loadImage(cfg.puzzleImage, "👫", 320);

    // khung ghép theo đúng tỉ lệ ảnh (ảnh ngang, dọc hay vuông đều được)
    const ratio = await new Promise(r => {
      const i = new Image();
      i.onload = () => r(i.naturalWidth / i.naturalHeight || 1);
      i.onerror = () => r(1);
      i.src = img;
    });
    root.style.setProperty("--ar", ratio);

    // xáo trộn, đảm bảo không trùng thứ tự đúng
    let order;
    do { order = Utils.shuffle([...Array(9).keys()]); } while (order.every((v, k) => v === k));

    let selected = null;

    // 9 mảnh tạo một lần; chạm chỉ đổi phần ảnh hiển thị (xoá dựng lại cả bảng làm iPhone chớp trắng)
    const tiles = order.map((_, pos) => {
      const t = Utils.el("div", "tile");
      t.style.backgroundImage = `url('${img}')`;
      t.onclick = () => pick(pos);
      board.appendChild(t);
      return t;
    });
    function render() {
      order.forEach((piece, pos) => {
        tiles[pos].style.backgroundPosition = `${(piece % 3) * 50}% ${Math.floor(piece / 3) * 50}%`;
        tiles[pos].classList.toggle("sel", selected === pos);
      });
    }

    function pick(pos) {
      if (board.classList.contains("solved")) return;
      if (selected === null) { selected = pos; return render(); }
      if (selected !== pos) [order[selected], order[pos]] = [order[pos], order[selected]];
      selected = null;
      render();
      if (order.every((v, k) => v === k)) solved();
    }

    async function solved() {
      board.classList.add("solved");
      FX.confetti(100);
      FX.heartRain(25);
      await Utils.wait(900);
      const photo = Utils.el("div", "solved-photo");
      photo.style.backgroundImage = `url('${img}')`;
      board.replaceWith(photo);
      root.querySelector(".hint").textContent = "Hoàn hảo, giống như mình vậy 💞";
      const b = Utils.el("button", "btn pulse", "Thử thách cuối cùng ➜");
      b.onclick = done;
      slot.appendChild(b);
    }

    render();
  }
});
