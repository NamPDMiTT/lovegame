window.Scenes = window.Scenes || [];

Scenes.push({
  name: "confess",
  async init(root, cfg, done) {
    // --- phần 1: bức thư ---
    root.innerHTML = `<div class="card letter"></div><div class="slot" style="min-height:52px"></div>`;
    const letter = root.querySelector(".letter");
    const slot = root.querySelector(".slot");
    const ps = cfg.letter.map(line => {
      const p = Utils.el("p");
      p.textContent = Utils.t(line);
      letter.appendChild(p);
      return p;
    });
    for (const p of ps) {
      await Utils.wait(1100);
      p.classList.add("show");
    }
    await Utils.wait(1000);
    const go = Utils.el("button", "btn pulse", "Tiếp tục 💌");
    slot.appendChild(go);
    await new Promise(r => (go.onclick = r));

    // --- phần 2: câu hỏi ---
    root.innerHTML = `
      <div class="ask-zone">
        <div style="font-size:70px" class="heart-beat">💝</div>
        <h1>${Utils.t(cfg.question)}</h1>
        <div class="ask-btns">
          <button class="btn" id="yes-btn">${Utils.t(cfg.yesText)}</button>
          <button class="btn ghost" id="no-btn">${Utils.t(cfg.noButtonTexts[0])}</button>
        </div>
      </div>`;
    const zone = root.querySelector(".ask-zone");
    const yes = root.querySelector("#yes-btn");
    const no = root.querySelector("#no-btn");
    let tries = 0, scale = 1;

    function dodge(e) {
      e.preventDefault();
      tries++;
      no.textContent = Utils.t(cfg.noButtonTexts[Math.min(tries, cfg.noButtonTexts.length - 1)]);
      scale = Math.min(scale + 0.15, 2.2);
      yes.style.transform = `scale(${scale})`;

      const z = zone.getBoundingClientRect();
      if (!no.classList.contains("runaway")) {
        // tách nút khỏi hàng, giữ nguyên vị trí hiện tại trước khi chạy
        const r = no.getBoundingClientRect();
        no.classList.add("runaway");
        no.style.left = r.left - z.left + "px";
        no.style.top = r.top - z.top + "px";
        void no.offsetWidth;
      }
      const y = yes.getBoundingClientRect();
      let x, top, guard = 0;
      do {
        x = Math.random() * (z.width - no.offsetWidth);
        top = Math.random() * (z.height - no.offsetHeight);
        guard++;
      } while (guard < 30 &&
        x + z.left < y.right + 10 && x + z.left + no.offsetWidth > y.left - 10 &&
        top + z.top < y.bottom + 10 && top + z.top + no.offsetHeight > y.top - 10);
      no.style.left = x + "px";
      no.style.top = top + "px";
    }
    no.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") dodge(e); });
    no.addEventListener("pointerdown", dodge);
    no.addEventListener("click", e => e.preventDefault());

    yes.onclick = async () => {
      // --- phần 3: kết thúc ---
      const photo = await Utils.loadImage(cfg.finalImage, "👩‍❤️‍👨", 340);
      root.innerHTML = `
        <div class="heart-photo final-photo" style="background-image:url('${photo}')"></div>
        <h1>${Utils.t(cfg.finalMessage)}</h1>
        ${cfg.finalSub ? `<p class="hint">${Utils.t(cfg.finalSub)}</p>` : ""}
        <div class="ask-btns" style="flex-wrap:wrap">
          <button class="btn ghost btn-ic replay">${Icons.sparkle}<span>Xem lại pháo hoa</span></button>
          <button class="btn btn-ic restart">${Icons.replay}<span>Chơi lại từ đầu</span></button>
        </div>`;
      root.querySelector(".restart").onclick = () => App.restart();
      const celebrate = () => {
        FX.heartRain(60);
        FX.confetti(150);
        for (let k = 0; k < 8; k++) setTimeout(() => FX.firework(), k * 450);
      };
      root.querySelector(".replay").onclick = celebrate;
      celebrate();
      done();
    };
  }
});
