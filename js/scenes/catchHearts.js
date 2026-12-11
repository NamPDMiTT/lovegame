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

    let W, H, basketX, items, score, timeLeft, raf, clock = 0, playing = false;
    let lastT = 0, spawnAcc = 0;   // chạy theo thời gian thực, không phụ thuộc FPS
    const R = 24;   // bán kính ảnh tròn

    // ảnh mặt tròn (viền + bóng) vẽ sẵn một lần, mỗi khung hình chỉ dán ảnh
    let faceSprite = null;
    function makeFaceSprite() {
      const pad = 10, w = R * 2 + pad * 2;
      const c = document.createElement("canvas"); c.width = c.height = Math.ceil(w * DPR);
      const g = c.getContext("2d"); g.scale(DPR, DPR);
      const x = w / 2, y = w / 2;
      g.save();
      g.beginPath(); g.arc(x, y, R, 0, Math.PI * 2); g.closePath();
      g.fillStyle = "#fff"; g.shadowColor = "rgba(224,69,127,.45)"; g.shadowBlur = 8 * DPR; g.fill();
      g.shadowBlur = 0; g.clip();
      const fs = Math.min(face.naturalWidth, face.naturalHeight);   // cắt giữa ảnh thành hình vuông, không bị méo
      g.drawImage(face, (face.naturalWidth - fs) / 2, (face.naturalHeight - fs) / 2, fs, fs, x - R, y - R, R * 2, R * 2);
      g.restore();
      g.beginPath(); g.arc(x, y, R, 0, Math.PI * 2);
      g.lineWidth = 3; g.strokeStyle = "#ff6fa3"; g.stroke();
      c.box = w;
      return c;
    }
    function drawFace(x, y) {
      if (!face.complete || !face.naturalWidth) return Sprites.drawEmoji(ctx, "💖", x, y, 34);
      if (!faceSprite) faceSprite = makeFaceSprite();
      ctx.drawImage(faceSprite, x - faceSprite.box / 2, y - faceSprite.box / 2, faceSprite.box, faceSprite.box);
    }
    function resize() {
      const r = wrap.getBoundingClientRect();
      W = r.width; H = r.height;
      canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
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
      if (!root.isConnected) { playing = false; return; }          // đã rời màn
      if (Math.abs(wrap.clientWidth - W) > 1 || Math.abs(wrap.clientHeight - H) > 1) onResize();   // khung đổi cỡ không báo resize (iPhone)
      const dt = Math.min(0.1, (now - (lastT || now)) / 1000);
      lastT = now;
      if (GameState.blocked || GameState.menuOpen) { raf = requestAnimationFrame(frame); return; }   // cầm dọc hoặc đang mở menu chọn màn: tạm dừng
      // đồng hồ chạy theo khung hình: ẩn tab / máy yếu thì thời gian cũng dừng/chậm theo, không bị thua oan
      clock += dt;
      const tl = Math.max(0, SECONDS - Math.floor(clock));
      if (tl !== timeLeft) { timeLeft = tl; timeEl.textContent = tl; if (tl <= 0) return finish(false); }
      ctx.clearRect(0, 0, W, H);
      spawnAcc += dt;
      while (spawnAcc > 0.4) { spawnAcc -= 0.4; spawn(); }   // ~2.5 vật/giây

      const by = H - 36;
      Sprites.drawEmoji(ctx, "🧺", basketX, by, 44);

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
        if (it.bad) Sprites.drawEmoji(ctx, BAD, it.x, it.y, 34);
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
      lastT = 0; spawnAcc = 0.3; clock = 0;
      raf = requestAnimationFrame(frame);
    }

    function finish(win) {
      playing = false;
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

    const onResize = () => {
      if (!root.isConnected) return removeEventListener("resize", onResize);
      const oldW = W; resize();
      if (items && oldW) items.forEach(it => { it.x *= W / oldW; });   // xoay máy: dời vật rơi theo khung mới
      basketX = Math.min(basketX || W / 2, W - 24);
    };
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
