window.Scenes = window.Scenes || [];

Scenes.push({
  name: "intro",
  init(root, cfg, done) {
    root.innerHTML = `
      <h1>Hành trình đến trái tim</h1>
      <div class="envelope">
        <div class="body">${Utils.t(cfg.intro.envelope)}</div>
        <div class="flap"></div>
        <div class="seal">💌</div>
      </div>
      <p class="hint">Chạm vào phong thư nhé</p>
      <div class="card" style="display:none"><p class="typed"></p></div>
    `;
    const env = root.querySelector(".envelope");
    const hint = root.querySelector(".hint");
    const card = root.querySelector(".card");
    const typed = root.querySelector(".typed");

    env.addEventListener("click", async () => {
      if (env.classList.contains("open")) return;
      env.classList.add("open");
      App.startMusic();
      const r = env.getBoundingClientRect();
      FX.burstAt(r.left + r.width / 2, r.top + r.height / 2, "💖", 16);
      hint.style.display = "none";
      await Utils.wait(600);
      card.style.display = "";
      for (const line of cfg.intro.lines) {
        await Utils.typewriter(typed, Utils.t(line));
        await Utils.wait(900);
      }
      const btn = Utils.el("button", "btn pulse", "Bắt đầu thôi 💕");
      btn.onclick = done;
      root.appendChild(btn);
    });
  }
});
