window.Scenes = window.Scenes || [];

Scenes.push({
  name: "catchHearts",
  landscape: true,
  init(root, cfg, done) {
    root.classList.add("compact");
    const C = cfg.catchHearts;
    const GOAL = C.goal, SECONDS = C.seconds, BAD = C.bad || "💩", PENALTY = C.penalty || 2;
    const TITLE = Utils.t(C.title || "Màn 1: Hứng anh");

    // ảnh rơi xuống để hứng (cộng điểm); chưa có ảnh thì dùng tim
    const face = new Image();
    Utils.loadImage(C.photo, "🤴", 330).then(src => (face.src = src));

    root.innerHTML = `
      <h2>${TITLE}</h2>
      <p class="hint">Kéo giỏ 🧺 hứng ${Utils.t("{your}")} ${GOAL} lần, né ${BAD} ra nha!</p>
      <div class="catch-hud"><span>🤴 <b class="score">0</b>/${GOAL}</span><span>⏱️ <b class="time">${SECONDS}</b>s</span></div>
      <div class="catch-wrap"><canvas></canvas></div>
    `;
    const wrap = root.querySelector(".catch-wrap");
    const canvas = wrap.querySelector("canvas");
    const ctx = canvas.getContext("2d");
    const scoreEl = root.querySelector(".score");
    const timeEl = root.querySelector(".time");

    let W, H, basketX, items, score, timeLeft, raf, timer, playing = false;
    let lastT = 0, spawnAcc = 0;   // chạy theo thời gian thực, không phụ thuộc FPS
    const R = 24;   // bán kính ảnh tròn

    function drawFace(x, y) {
      if (!face.complete || !face.naturalWidth) { ctx.font = "34px serif"; ctx.fillText("💖", x, y); return; }
      ctx.save();
      ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2); ctx.closePath();
      ctx.fillStyle = "#fff"; ctx.shadowColor = "rgba(224,69,127,.45)"; ctx.shadowBlur = 8; ctx.fill();
      ctx.shadowBlur = 0; ctx.clip();
      ctx.drawImage(face, x - R, y - R, R * 2, R * 2);
      ctx.restore();
      ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2);
      ctx.lineWidth = 3; ctx.strokeStyle = "#ff6fa3"; ctx.stroke();
    }

    function resize() {
      const r = wrap.getBoundingClientRect();
      W = r.width; H = r.height;
      canvas.width = W * devicePixelRatio; canvas.height = H * devicePixelRatio;
      ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
    }

    function move(e) {
      const r = canvas.getBoundingClientRect();
      basketX = Math.max(24, Math.min(W - 24, e.clientX - r.left));
    }
    wrap.addEventListener("pointermove", move);
    wrap.addEventListener("pointerdown", move);

    function spawn() {
      const bad = Math.random() < 0.25;
      items.push({
        x: 20 + Math.random() * (W - 40), y: -30,
        // pixel/giây, nhanh dần theo thời gian
        vy: 150 + Math.random() * 110 + (SECONDS - timeLeft) * 4,
        bad
      });
    }

    function frame(now) {
      if (!playing) return;
      const dt = Math.min(0.05, (now - (lastT || now)) / 1000);
      lastT = now;
      if (GameState.blocked) { raf = requestAnimationFrame(frame); return; }
      ctx.clearRect(0, 0, W, H);
      spawnAcc += dt;
      while (spawnAcc > 0.4) { spawnAcc -= 0.4; spawn(); }   // ~2.5 vật/giây

      const by = H - 36;
      ctx.font = "44px serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText("🧺", basketX, by);

      for (const it of items) {
        const prevY = it.y;
        it.y += it.vy * dt;
        // va chạm: vật đi qua vùng miệng giỏ trong khung hình này
        if (!it.hit && Math.abs(it.x - basketX) < 36 && it.y >= by - 22 && prevY <= by + 10) {
          it.hit = true;
          const r = canvas.getBoundingClientRect();
          if (it.bad) {
            score = Math.max(0, score - PENALTY);
            Utils.toast(`Eww ${BAD} -${PENALTY}`);
          } else {
            score++;
            FX.burstAt(r.left + it.x, r.top + it.y, "💖", 6);
          }
          scoreEl.textContent = score;
          if (score >= GOAL) return finish(true);
        }
        if (it.hit) continue;
        if (it.bad) { ctx.font = "34px serif"; ctx.fillText(BAD, it.x, it.y); }
        else drawFace(it.x, it.y);
      }
      items = items.filter(it => !it.hit && it.y < H + 40);
      raf = requestAnimationFrame(frame);
    }

    function start() {
      wrap.querySelector(".overlay")?.remove();
      resize();
      basketX = W / 2; items = []; score = 0; timeLeft = SECONDS;
      scoreEl.textContent = 0; timeEl.textContent = SECONDS;
      playing = true;
      lastT = 0; spawnAcc = 0.3;
      timer = setInterval(() => {
        if (GameState.blocked) return;
        timeLeft--;
        timeEl.textContent = timeLeft;
        if (timeLeft <= 0) finish(false);
      }, 1000);
      raf = requestAnimationFrame(frame);
    }

    function finish(win) {
      playing = false;
      clearInterval(timer);
      cancelAnimationFrame(raf);
      const ov = Utils.el("div", "overlay");
      if (win) {
        ov.innerHTML = `<h2>Giỏi quá! 🥰</h2><p>${Utils.t(C.winText || "Hứng được anh rồi, giữ luôn nha!")}</p>`;
        const b = Utils.el("button", "btn pulse", "Màn tiếp theo ➜");
        b.onclick = done;
        ov.appendChild(b);
        FX.confetti(80);
      } else {
        ov.innerHTML = `<h2>Hụt mất rồi 😝</h2><p>Mới hứng được ${score}/${GOAL} thôi, thử lại nha!</p>`;
        const b = Utils.el("button", "btn btn-ic", Icons.replay + "<span>Chơi lại</span>");
        b.onclick = start;
        ov.appendChild(b);
      }
      wrap.appendChild(ov);
    }

    const onResize = () => { if (!root.isConnected) return removeEventListener("resize", onResize); resize(); basketX = Math.min(basketX || W / 2, W - 24); };
    addEventListener("resize", onResize);

    // màn hình chờ
    const ov = Utils.el("div", "overlay", `<div style="font-size:60px">🧺</div><h2>${TITLE}</h2><p>Kéo giỏ hứng ${Utils.t("{your}")} ${GOAL} lần trong ${SECONDS} giây.<br>Hứng ${BAD} là bị trừ ${PENALTY} điểm đó!</p>`);
    const b = Utils.el("button", "btn pulse", "Bắt đầu!");
    b.onclick = start;
    ov.appendChild(b);
    // đợi layout xong rồi mới đo canvas
    requestAnimationFrame(() => { resize(); wrap.appendChild(ov); });
  }
});
