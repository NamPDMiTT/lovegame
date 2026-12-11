window.Scenes = window.Scenes || [];

// Màn platformer dài: công chúa Mỳ Cay vượt Đồng cỏ hoa → Cầu mây → Lâu đài,
// ăn ⭐ để bắn cầu lửa tim, hạ trùm "Rồng Chia Ly" rồi giải cứu hoàng tử Nam Song.
Scenes.push({
  name: "rescue",
  landscape: true,
  init(root, cfg, done) {
    root.classList.add("compact");
    const R = cfg.rescue;
    root.innerHTML = `
      <h2>Màn 5: Giải cứu hoàng tử</h2>
      <div class="catch-hud"><span class="hpv" title="Số lần ngã">💀 0</span><span>💗 <b class="hp">0</b>/<span class="hpmax">52</span></span><span class="pw off">🔥 chưa có</span></div>
      <div class="rescue-wrap catch-wrap"><canvas></canvas>
        <div class="pad">
          <div><button data-k="left">◀</button><button data-k="right">▶</button></div>
          <div><button data-k="fire" class="fire off" aria-disabled="true">🔥</button><button data-k="jump" class="jump">▲</button></div>
        </div>
      </div>`;
    const wrap = root.querySelector(".rescue-wrap");
    const canvas = wrap.querySelector("canvas");
    const ctx = canvas.getContext("2d");
    const hpEl = root.querySelector(".hp");
    const hpvEl = root.querySelector(".hpv");
    const pwEl = root.querySelector(".pw");
    const fireBtn = root.querySelector('[data-k="fire"]');

    // =====================================================================
    //  BẢN ĐỒ (đơn vị thế giới: mặt đất y = 320, khung nhìn cao 360)
    // =====================================================================
    const WORLD_W = 7200, VIEW_H = 360, GROUND = 320;
    const CASTLE_X = 5150, ARENA_X = 6200, ARENA_END = 7200;
    const box = ([x, y, w, h]) => ({ x, y, w, h });
    const solids = [
      // khu 1: Đồng cỏ hoa
      [0, GROUND, 1000, 60], [1090, GROUND, 610, 60], [1800, GROUND, 600, 60], [2490, GROUND, 1110, 60],
      [300, 240, 120, 16], [480, 180, 100, 16], [1200, 240, 100, 16], [1350, 190, 100, 16], [1500, 240, 90, 16],
      [1900, 250, 80, 16], [2020, 200, 80, 16], [2140, 150, 80, 16],
      [2600, 240, 100, 16], [2750, 180, 100, 16], [2900, 130, 100, 16],
      // khu 2: Cầu mây
      [3940, GROUND, 320, 60], [4020, 240, 80, 16], [4150, 190, 80, 16],
      [4600, 262, 60, 16], [4700, GROUND, 450, 60], [4900, 230, 90, 16],
      // khu 3: Lâu đài
      [CASTLE_X, GROUND, 300, 60], [5550, GROUND, 250, 60], [5830, 250, 60, 16],
      // khu 4: phòng trùm
      [5920, GROUND, ARENA_END - 5920, 60]
    ].map(box);
    const gifts = [[560, 280], [2180, 280], [5740, 280]].map(([x, y]) => ({ x, y, w: 40, h: GROUND - y, gift: true }));
    solids.push(...gifts);
    const pits = [[5450, 5550], [5800, 5920]];                    // hố siro trong lâu đài

    // hộp quà: húc từ dưới lên để lấy 💗 hoặc ⭐
    const blocks = [
      [150, 200, "heart"], [178, 200, "star"], [1380, 90, "heart"], [1630, 200, "heart"],
      [2510, 190, "star"], [2915, 40, "heart"], [3360, 200, "heart"], [3388, 200, "heart"],
      [4060, 130, "heart"], [4780, 200, "star"], [5280, 200, "heart"], [5690, 140, "heart"],
      [6060, 200, "star", true], [6300, 180, "star", true]
    ].map(([x, y, item, refill]) => ({ x, y, w: 28, h: 28, item, refill: !!refill, used: false, bump: 0, cd: 0, block: true }));

    // bục mây di chuyển (chỉ đứng được từ phía trên)
    const movers = [
      { ax: 3620, ay: 290, bx: 3840, by: 290, w: 90, period: 3.4, ph: 0 },
      { ax: 4310, ay: 290, bx: 4310, by: 180, w: 80, period: 3, ph: 0 },
      { ax: 4470, ay: 180, bx: 4470, by: 290, w: 80, period: 3, ph: 0 }
    ].map(m => ({ ...m, x: m.ax, y: m.ay, h: 14, dx: 0, dy: 0 }));

    const cage = { x: 7060, y: GROUND - 72, w: 72, h: 72, open: false, locked: true };
    const tower = { x: 7020, y: 60, w: 160, h: GROUND - 60 };
    const gate = { x: ARENA_X - 20, y: 0, w: 20, h: GROUND, closed: false };
    const flags = [40, 1100, 1800, 2500, 3550, 3960, 4720, CASTLE_X + 30, 5940, 6260].map(x => ({ x, y: GROUND }));
    const hearts = [[360, 210], [530, 150], [940, 290], [1250, 210], [1400, 160], [1550, 210], [1940, 220],
      [2060, 170], [2180, 120], [2650, 210], [2800, 150], [2950, 100], [3100, 290], [3200, 290], [3300, 290],
      [3720, 250], [3780, 250], [4060, 210], [4190, 160], [4350, 150], [4510, 150], [4630, 230], [4945, 200],
      [5000, 290], [5060, 290], [5300, 290], [5500, 240], [5860, 220], [6000, 290], [6100, 290]
    ].map(([x, y]) => ({ x, y, got: false }));
    const snails = [[850, 640, 980], [1300, 1180, 1690], [2000, 1890, 2160], [2700, 2580, 3000], [3050, 3010, 3200],
      [4100, 4040, 4250], [4800, 4790, 4890], [5400, 5260, 5440]]
      .map(([x, a, b]) => ({ x, y: GROUND - 26, w: 30, h: 26, a, b, dir: -1, dead: 0 }));
    // tổng tim tối đa = tim rơi + hộp tim + ốc + dơi (hạ được mỗi con cho 1 tim) = 52
    const bats = [[4150, 150, 4000, 4250], [4850, 170, 4720, 5100], [5050, 140, 4900, 5140],
      [5380, 170, 5200, 5540], [6000, 180, 5930, 6160]]
      .map(([x, y0, a, b], i) => ({ x, y: y0, y0, a, b, w: 28, h: 20, dir: -1, dead: 0, ph: i * 1.3 }));
    const MAX_HEARTS = hearts.length + blocks.filter(b => b.item === "heart").length + snails.length + bats.length;
    const roses = [2290, 3240, 4200, 5100, 5360, 5620, 6150].map(x => ({ x, y: GROUND - 24, w: 22, h: 24 }));   // xương rồng
    const snailBlockers = roses.concat(gifts);

    // trang trí khu đồng cỏ (cố định)
    const deco = [];
    for (let x = 60, i = 0; x < 3550; x += 70 + ((i * 37) % 60), i++) deco.push({ x, kind: i % 5 === 0 ? "tree" : i % 3 === 0 ? "bush" : "flower", c: i % 4 });

    // =====================================================================
    //  NGƯỜI CHƠI + TRẠNG THÁI
    // =====================================================================
    const P = { x: 60, y: GROUND - 36, w: 24, h: 36, vx: 0, vy: 0, onGround: false, face: 1, inv: 0, coyote: 0, buffer: 0, jumpHold: 0, hp: 3, powered: false, fireCd: 0, shoot: 0, ride: null, dist: 0 };
    let checkpoint = 40, collected = 0, won = false, playing = false, raf, lastT = 0, shake = 0;
    const input = { left: false, right: false, jump: false, fire: false };
    const pfire = [], bfire = [], stars = [];
    const boss = { x: 6780, y: GROUND - 78, w: 84, h: 78, vx: 0, vy: 0, hp: 20, max: 20, dir: -1, active: false, dead: false, gone: false,
      timer: 2, act: 0, mouth: 0, flash: 0, onGround: true, warned: false, deadT: 0, rot: 0 };
    // lối tắt để thử từng khu: #man5-may, #man5-laudai, #man5-trum
    const jump = { may: 3550, laudai: CASTLE_X + 30, trum: 6260 }[((typeof location !== "undefined" && location.hash) || "").split("-")[1]];
    if (jump) { checkpoint = jump; P.x = jump; }
    const S = { P, boss, cage, gate, snails, bats, roses, blocks, movers, stars, pfire, bfire, solids, input, pits, flags, walls, shoot, get time() { return t; }, get won() { return won; } };
    this.state = S;                                               // dùng cho kiểm thử tự động

    // ---------- điều khiển: bàn phím + nút cảm ứng ----------
    const KEYS = { ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right", ArrowUp: "jump", KeyW: "jump", Space: "jump",
      KeyX: "fire", KeyJ: "fire", KeyF: "fire", KeyK: "fire", Enter: "fire" };
    function press(k, down) {
      if (k === "jump" && down && !input.jump) P.buffer = 0.12;
      if (k === "fire" && down && !input.fire) shoot();
      input[k] = down;
    }
    function onKey(e) {
      const k = KEYS[e.code];
      if (!k || !playing) return;
      e.preventDefault();
      press(k, e.type === "keydown");
    }
    addEventListener("keydown", onKey);
    addEventListener("keyup", onKey);
    const releaseAll = () => { for (const k in input) input[k] = false; releaseAllPad(); };
    const onVis = () => { if (document.hidden) releaseAll(); };
    addEventListener("blur", releaseAll);
    document.addEventListener("visibilitychange", onVis);
    // Nút cảm ứng: theo dõi từng ngón tay ở cả khung (không gắn vào từng nút) nên
    //  - trượt ngón ◀ ↔ ▶ đổi hướng ngay, nhấc ngón ở đâu cũng nhả nút (không bị kẹt)
    //  - chạm lệch ra ngoài mép nút một chút vẫn ăn (vùng bấm rộng hơn hình nút)
    //  - chặn giữ lâu hiện kính lúp / bôi chọn, chạm đúp phóng to trên iPhone
    const padBtns = [...wrap.querySelectorAll(".pad button")];
    const inOverlay = e => e.target && e.target.closest && e.target.closest(".overlay");
    const ptrs = new Map();                                  // pointerId -> phím đang giữ
    const touchHeld = new Set();
    function keyAt(x, y, tol = 14) {
      let best = null, bd = Infinity;
      for (const b of padBtns) {
        const r = b.getBoundingClientRect(); if (!r.width) continue;
        const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        const d = Math.hypot(x - cx, y - cy);
        if (d < r.width / 2 + tol && d < bd) { bd = d; best = b.dataset.k; }
      }
      return best;
    }
    function syncPad() {
      const held = new Set(ptrs.values());
      for (const b of padBtns) {
        const k = b.dataset.k, want = held.has(k);
        b.classList.toggle("down", want);
        if (want && !touchHeld.has(k)) { touchHeld.add(k); if (playing) press(k, true); }
        else if (!want && touchHeld.has(k)) { touchHeld.delete(k); input[k] = false; }
      }
    }
    const padDown = e => {
      if ((e.pointerType === "mouse" && e.button !== 0) || inOverlay(e)) return;
      const k = keyAt(e.clientX, e.clientY); if (!k) return;
      e.preventDefault();
      if (e.target.releasePointerCapture && e.target.hasPointerCapture && e.target.hasPointerCapture(e.pointerId)) e.target.releasePointerCapture(e.pointerId);
      ptrs.set(e.pointerId, k); syncPad();
    };
    const padMove = e => {
      if (!ptrs.has(e.pointerId)) return;
      const k = keyAt(e.clientX, e.clientY, 34);                       // đang giữ thì nới vùng: trượt qua khe giữa 2 nút không bị nhả
      if (k && k !== ptrs.get(e.pointerId)) { ptrs.set(e.pointerId, k); syncPad(); }
      else if (!k && ptrs.get(e.pointerId)) { ptrs.set(e.pointerId, null); syncPad(); }
    };
    const padUp = e => { if (ptrs.delete(e.pointerId)) syncPad(); };
    const noTouchDefault = e => { if (e.cancelable && !inOverlay(e)) e.preventDefault(); };   // không kính lúp, không chạm đúp phóng to, không cuộn
    wrap.addEventListener("pointerdown", padDown);
    addEventListener("pointermove", padMove);
    addEventListener("pointerup", padUp);
    addEventListener("pointercancel", padUp);
    wrap.addEventListener("touchstart", noTouchDefault, { passive: false });
    wrap.addEventListener("touchmove", noTouchDefault, { passive: false });
    wrap.addEventListener("touchend", noTouchDefault, { passive: false });
    wrap.addEventListener("contextmenu", noTouchDefault);
    wrap.addEventListener("dblclick", noTouchDefault);
    const releaseAllPad = () => { ptrs.clear(); syncPad(); };

    // =====================================================================
    //  LUẬT CHƠI
    // =====================================================================
    const hit = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
    function walls() {
      const w = solids.concat(blocks);
      if (cage.locked) w.push(cage);
      if (gate.closed) w.push(gate);
      return w;
    }
    let hudKey = "";
    function hud() {                                  // chỉ ghi vào trang khi có thay đổi (ghi DOM mỗi khung hình gây giật)
      const key = deaths + "|" + P.powered + "|" + collected;
      if (key === hudKey) return;
      hudKey = key;
      hpvEl.textContent = "💀 " + deaths;
      pwEl.textContent = P.powered ? "🔥 bắn được!" : "🔥 chưa có";
      pwEl.classList.toggle("off", !P.powered);
      if (fireBtn) { fireBtn.classList.toggle("off", !P.powered); fireBtn.setAttribute("aria-disabled", String(!P.powered)); }
      hpEl.textContent = collected;
    }
    root.querySelector(".hpmax").textContent = MAX_HEARTS;
    let lastToast = "", lastToastT = -9;
    function say(msg) { if (msg === lastToast && t - lastToastT < 3) return; lastToast = msg; lastToastT = t; Utils.toast(msg); }

    // 1 mạng: chạm gì cũng về cờ gần nhất (mất váy đen). Đếm số lần ngã, lưu lại để thống kê cuối game.
    let deaths = GameState.getDeaths();
    function respawn(msg) {
      deaths++; GameState.setDeaths(deaths);
      P.x = checkpoint; P.y = GROUND - 80; P.vx = P.vy = 0; P.inv = 1.5; P.hp = 3; P.powered = false; P.ride = null;
      pfire.length = 0; bfire.length = 0;
      if (boss.active && !boss.dead) { boss.x = 6780; boss.y = GROUND - boss.h; boss.vx = boss.vy = 0; boss.timer = 2.5; }
      hud(); say(msg);
    }
    function hurt(fromX) {
      if (P.inv > 0 || won) return;
      respawn(P.powered ? "Trúng rồi 😵 mất váy đen, quay lại cờ gần nhất nha" : "Trúng rồi 😵 quay lại cờ gần nhất nha");
    }
    function shoot() {
      if (!playing || !P.powered || P.fireCd > 0 || pfire.length >= 3) return;
      P.fireCd = 0.22; P.shoot = 0.18;
      pfire.push({ x: P.x + P.w / 2 + P.face * 12, y: P.y + 14, vx: P.face * 420, vy: 60, r: 6, life: 2.2 });
    }
    function bumpBlock(b) {
      b.bump = 0.15;
      if (b.used) return;
      b.used = true; b.cd = 2.5;
      if (b.item === "heart") { collected++; hud(); sparkle(b.x + 14, b.y - 10, "💗"); }
      else stars.push({ x: b.x + 4, y: b.y, w: 20, h: 20, rise: 26, vx: 0, vy: 0, got: false, dir: P.x + P.w / 2 < b.x + 14 ? -1 : 1 });
    }
    function takeStar(s) {
      s.got = true; P.powered = true; hud(); sparkle(s.x + 10, s.y + 10, "⭐");
      say("Sức mạnh ngôi sao! Bấm 🔥 hoặc phím X để bắn cầu lửa 💥");
    }
    function startBoss() {
      boss.active = true; gate.closed = true; boss.timer = 2.2;
      say("🐉 Rồng Chia Ly xuất hiện! Bắn cầu lửa vào nó nha!");
    }
    function damageBoss(n) {
      if (boss.dead || boss.flash > 0) return;
      boss.hp -= n; boss.flash = 0.35;
      sparkle(boss.x + boss.w / 2, boss.y + 20, "💥");
      if (boss.hp <= 0) {
        boss.dead = true; boss.vy = -380; boss.deadT = 0; bfire.length = 0; gate.closed = false; cage.locked = false; shake = 0.6;
        FX.heartRain(25);
        say("Hạ được Rồng Chia Ly rồi! 🎉 Mau tới cứu hoàng tử");
      }
    }

    function moverStep(dt) {
      for (const m of movers) {
        const k = 0.5 - 0.5 * Math.cos((t / m.period) * Math.PI * 2 + m.ph);
        const nx = m.ax + (m.bx - m.ax) * k, ny = m.ay + (m.by - m.ay) * k;
        m.dx = nx - m.x; m.dy = ny - m.y; m.x = nx; m.y = ny;
        if (P.ride === m) { P.x += m.dx; P.y = m.y - P.h; }
      }
    }

    function step(dt) {
      moverStep(dt);
      const speed = 210, accel = P.onGround ? 1800 : 1100;
      const want = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      if (want) P.face = want;
      P.vx += Math.sign(want * speed - P.vx) * Math.min(Math.abs(want * speed - P.vx), accel * dt);

      P.coyote = P.onGround ? 0.1 : P.coyote - dt;
      P.buffer -= dt; P.fireCd -= dt; P.shoot -= dt; P.jumpHold -= dt;
      if (P.buffer > 0 && P.coyote > 0) { P.vy = -640; P.buffer = 0; P.coyote = 0; P.ride = null; P.jumpHold = 0.05; }
      if (!input.jump && P.jumpHold <= 0 && P.vy < -250) P.vy = -250;             // thả nút sớm thì nhảy thấp
      P.vy = Math.min(P.vy + 1800 * dt, 900);

      const ws = walls();
      const minX = gate.closed ? gate.x + gate.w : 0;
      const ox = P.x;
      P.x = Math.max(minX, Math.min(WORLD_W - P.w, P.x + P.vx * dt));
      for (const s of ws) if (hit(P, s)) { P.x = P.x + P.w / 2 < s.x + s.w / 2 ? s.x - P.w : s.x + s.w; P.vx = 0; }
      if (P.onGround) P.dist += Math.abs(P.x - ox);            // quãng đường để bước chân khớp mặt đất
      const prevBottom = P.y + P.h;
      P.y += P.vy * dt;
      P.onGround = false;
      for (const s of ws) if (hit(P, s)) {
        if (s === cage) { P.x = cage.x - P.w; continue; }         // không cho đứng trên nóc lồng (né hết đạn rồng)
        if (P.vy > 0) { P.y = s.y - P.h; P.onGround = true; P.ride = null; }
        else { P.y = s.y + s.h; if (s.block) bumpBlock(s); }
        P.vy = 0;
      }
      if (P.vy >= 0) for (const m of movers)                     // bục mây: chỉ đáp từ trên xuống
        if (P.x + P.w > m.x + 2 && P.x < m.x + m.w - 2 && prevBottom <= m.y + 3 + Math.abs(m.dy) && P.y + P.h >= m.y) {
          P.y = m.y - P.h; P.vy = 0; P.onGround = true; P.ride = m;
        }
      if (P.ride && (P.x + P.w < P.ride.x || P.x > P.ride.x + P.ride.w)) P.ride = null;
      if (P.ride && !P.onGround) P.ride = null;                 // lơ lửng ở mép mây thì rơi hẳn
      if (P.y > VIEW_H + 60) respawn("Ối, rơi mất rồi 😝 thử lại nha");
      P.inv -= dt;

      for (const f of flags) if (P.x > f.x && checkpoint < f.x) { checkpoint = f.x; if (f.x > 40) say("Đã lưu điểm 🚩"); }
      for (const h of hearts) if (!h.got && Math.abs(P.x + 12 - h.x) < 22 && Math.abs(P.y + 18 - h.y) < 26) {
        h.got = true; collected++; hud(); sparkle(h.x, h.y, "✨");
      }

      // hộp quà + ngôi sao
      for (const b of blocks) {
        b.bump = Math.max(0, b.bump - dt);
        if (b.used && b.refill && !P.powered && !stars.some(s => !s.got)) { b.cd -= dt; if (b.cd <= 0) b.used = false; }
      }
      for (const s of stars) {
        if (s.got) continue;
        if (s.rise > 0) { const d = Math.min(s.rise, 70 * dt); s.rise -= d; s.y -= d; if (s.rise <= 0) { s.vx = s.dir * 85; s.vy = -260; } }
        else {                                                  // ngôi sao nảy tưng tưng trên mặt đất
          s.vy = Math.min(s.vy + 900 * dt, 600);
          s.x += s.vx * dt;
          for (const w of ws) if (hit(s, w)) { s.x = s.vx > 0 ? w.x - s.w : w.x + w.w; s.vx *= -1; }
          s.y += s.vy * dt;
          for (const w of ws) if (hit(s, w)) { if (s.vy > 0) { s.y = w.y - s.h; s.vy = -300; } else { s.y = w.y + w.h; s.vy = 0; } }
          if (gate.closed && s.x < gate.x + gate.w) { s.x = gate.x + gate.w; s.vx = Math.abs(s.vx); }
          if (s.y > VIEW_H + 40) s.got = true;                  // rơi xuống hố thì mất
        }
        if (!s.got && hit(P, s)) takeStar(s);
      }
      for (let i = stars.length - 1; i >= 0; i--) if (stars[i].got) stars.splice(i, 1);

      // ốc sên
      for (const s of snails) {
        if (s.dead) continue;
        s.x += s.dir * 45 * dt;
        // tới mép vùng đi thì kẹp lại rồi quay đầu (đổi dấu thẳng sẽ bị kẹt rung qua lại nếu lỡ vượt quá mép)
        if (s.x < s.a) { s.x = s.a; s.dir = 1; } else if (s.x + s.w > s.b) { s.x = s.b - s.w; s.dir = -1; }
        // gặp xương rồng hoặc hộp quà thì quay đầu, không bò xuyên qua
        for (const o of snailBlockers) if (s.x < o.x + o.w && s.x + s.w > o.x) {
          if (s.dir > 0) { s.x = o.x - s.w; s.dir = -1; } else { s.x = o.x + o.w; s.dir = 1; }
          break;
        }
        if (!hit(P, s)) continue;
        if (P.vy > 0 && P.y + P.h - s.y < 16) { s.dead = 1; P.vy = -420; collected++; hud(); sparkle(s.x + 15, s.y, "💖"); }
        else { hurt(s.x + s.w / 2); if (P.inv > 1.3) say("Nhảy lên đầu 🐌 hoặc bắn cầu lửa nha!"); }
      }
      // dơi
      for (const b of bats) {
        if (b.dead) continue;
        b.x += b.dir * 70 * dt;
        if (b.x < b.a) { b.x = b.a; b.dir = 1; } else if (b.x + b.w > b.b) { b.x = b.b - b.w; b.dir = -1; }
        b.y = b.y0 + Math.sin(t * 3 + b.ph) * 28;
        if (!hit(P, b)) continue;
        if (P.vy > 0 && P.y + P.h - b.y < 14) { b.dead = 1; P.vy = -420; collected++; hud(); sparkle(b.x + 14, b.y, "💖"); }
        else hurt(b.x + b.w / 2);
      }
      // hoa hồng gai
      for (const r of roses) if (hit(P, { x: r.x + 3, y: r.y + 4, w: r.w - 6, h: r.h - 4 })) { hurt(r.x + r.w / 2); if (P.inv > 1.3) say("Xương rồng có gai đó 🌵 nhảy qua nha"); }

      // cầu lửa của công chúa
      for (let i = pfire.length - 1; i >= 0; i--) {
        const f = pfire[i];
        f.life -= dt; f.vy = Math.min(f.vy + 1400 * dt, 700);
        f.x += f.vx * dt; const py = f.y; f.y += f.vy * dt;
        let dead = f.life <= 0 || f.y > VIEW_H + 40 || Math.abs(f.x - P.x) > 600;
        const fb = { x: f.x - f.r, y: f.y - f.r, w: f.r * 2, h: f.r * 2 };
        for (const s of ws) if (hit(fb, s)) {
          if (py + f.r <= s.y + 4) { f.y = s.y - f.r; f.vy = -330; } else { dead = true; }
          break;
        }
        for (const s of snails) if (!s.dead && hit(fb, s)) { s.dead = 1; dead = true; collected++; sparkle(s.x + 15, s.y, "💖"); }
        for (const b of bats) if (!b.dead && hit(fb, b)) { b.dead = 1; dead = true; collected++; sparkle(b.x + 14, b.y, "💖"); }
        for (let j = bfire.length - 1; j >= 0; j--) if (hit(fb, bfire[j])) { bfire.splice(j, 1); dead = true; sparkle(f.x, f.y, "✨"); }
        if (boss.active && !boss.dead && hit(fb, boss)) { damageBoss(1); dead = true; }
        if (dead) pfire.splice(i, 1);
      }
      hud();

      // trùm cuối
      if (!boss.active && !boss.dead && P.x > 6320) startBoss();
      if (boss.active) bossStep(dt);

      // tới lồng
      const near = { x: cage.x - 6, y: cage.y, w: cage.w + 12, h: cage.h };
      if (!won && hit(P, near)) {
        if (boss.dead) win();
        else say("Lồng bị Rồng Chia Ly khoá rồi! Hạ nó trước đã 🐉");
      }
    }

    function bossStep(dt) {
      const B = boss;
      B.flash -= dt; B.mouth -= dt;
      if (B.dead) {
        B.deadT += dt; B.rot += dt * 6; B.vy += 900 * dt; B.y += B.vy * dt;
        if (B.y > VIEW_H + 100) { B.gone = true; B.active = false; }
        return;
      }
      const px = P.x + P.w / 2, bx = B.x + B.w / 2;
      B.dir = Math.abs(B.vx) > 25 ? Math.sign(B.vx) : px < bx ? -1 : 1;   // đang đi/nhảy thì quay theo hướng đi, đứng yên thì nhìn người chơi
      const rage = B.hp <= B.max / 2;
      B.timer -= dt;
      if (B.timer <= 0) {
        const plan = ["fire", "walk", "fire", "jump"];
        const a = plan[B.act++ % plan.length];
        if (a === "fire") {
          B.mouth = 0.5; B.vx = 0; B.dir = px < bx ? -1 : 1;
          const shots = rage ? [0, 0.45] : [0];
          shots.forEach((d, i) => setTimeout(() => {
            if (B.dead || !B.active) return;
            const high = (B.act + i) % 2 === 0;
            B.dir = P.x + P.w / 2 < B.x + B.w / 2 ? -1 : 1;
            const y = high ? GROUND - 62 : GROUND - 16;
            bfire.push({ x: B.x + (B.dir > 0 ? B.w : 0) - 9, y: y - 9, w: 18, h: 18, vx: B.dir * (rage ? 250 : 200) });
          }, d * 1000));
          B.timer = rage ? 1.4 : 1.9;
        } else if (a === "walk") {
          B.vx = B.dir * (rage ? 110 : 70); B.timer = 1.2;
        } else {
          B.vy = -600; B.vx = B.dir * 150; B.onGround = false; B.timer = rage ? 1.5 : 2;
        }
      }
      if (B.onGround && B.timer < 0.3 && B.vx && B.act % 4 === 2) B.vx = 0;
      B.vy = Math.min(B.vy + 1500 * dt, 900);
      B.x += B.vx * dt; B.y += B.vy * dt;
      const bx0 = B.x;
      B.x = Math.max(6420, Math.min(6940 - B.w, B.x));
      if (B.x !== bx0) B.vx = 0;                                  // chạm biên thì đứng lại, không đi tại chỗ
      if (B.y + B.h >= GROUND) {
        if (!B.onGround && B.vy > 200) { shake = 0.35; B.vx = 0; }
        B.y = GROUND - B.h; B.vy = 0; B.onGround = true;
      }
      if (B.act % 4 !== 2 && B.onGround) B.vx *= Math.pow(0.02, dt);

      // va chạm với người chơi
      const body = { x: B.x + 10, y: B.y + 8, w: B.w - 20, h: B.h - 8 };
      if (hit(P, body)) {
        if (P.vy > 0 && P.y + P.h - body.y < 18) {
          P.vy = -480; hurt(bx);
          if (!B.warned) { B.warned = true; say("Đầu rồng có gai 😣 phải dùng cầu lửa 🔥 mới hạ được"); }
        } else hurt(bx);
      }
      for (let i = bfire.length - 1; i >= 0; i--) {
        const f = bfire[i];
        f.x += f.vx * dt;
        if (hit(P, f)) { bfire.splice(i, 1); hurt(f.x + 9); break; }   // hurt() xoá sạch bfire nên phải thoát vòng lặp
        if (f.x < ARENA_X - 40 || f.x > ARENA_END) bfire.splice(i, 1);
      }
    }

    function sparkle(wx, wy, emoji) {
      const r = canvas.getBoundingClientRect();
      FX.burstAt(r.left + (wx - camX) * scale, r.top + (wy + offY) * scale, emoji, 6);
    }

    // =====================================================================
    //  VẼ
    // =====================================================================
    let W, H, scale = 1, offY = 0, camX = 0, t = 0;
    function resize() {
      const r = wrap.getBoundingClientRect();
      W = r.width; H = r.height;
      canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
      scale = Math.min((H - 16) / VIEW_H, W / 480);
      offY = (H - 16) / scale - VIEW_H;        // chừa 16px dưới đáy cho nút bấm đỡ che nhân vật
    }
    function rr(x, y, w, h, r) {
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h);
      ctx.fill();
    }
    // emoji đáy tại y (vẽ từ hình đệm sẵn, nhanh hơn fillText nhiều)
    function emoji(ch, x, y, size, flip) {
      if (!flip) return Sprites.drawEmoji(ctx, ch, x, y - size * 0.5, size, scale);
      ctx.save(); ctx.translate(x, 0); ctx.scale(-1, 1);
      Sprites.drawEmoji(ctx, ch, 0, y - size * 0.5, size, scale);
      ctx.restore();
    }
    const TORCH = [[0, "rgba(255,190,90,.25)"], [1, "rgba(255,190,90,0)"]];
    const STARGLOW = [[0, "rgba(255,240,120,.7)"], [1, "rgba(255,240,120,0)"]];
    const AURA = [[0, "rgba(255,230,110,.45)"], [1, "rgba(255,230,110,0)"]];
    const mix = (a, b, k) => {
      const pa = a.match(/\w\w/g).map(h => parseInt(h, 16)), pb = b.match(/\w\w/g).map(h => parseInt(h, 16));
      return "rgb(" + pa.map((v, i) => Math.round(v + (pb[i] - v) * k)).join(",") + ")";
    };
    function cloud(x, y, w, h) {
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.ellipse(x + w * 0.25, y + h * 0.55, w * 0.3, h * 0.75, 0, 0, 7);
      ctx.ellipse(x + w * 0.55, y + h * 0.35, w * 0.32, h * 0.95, 0, 0, 7);
      ctx.ellipse(x + w * 0.8, y + h * 0.6, w * 0.25, h * 0.7, 0, 0, 7);
      ctx.fill();
      ctx.fillStyle = "rgba(255,170,205,.35)"; ctx.fillRect(x + 4, y + h - 3, w - 8, 3);
    }
    function starShape(cx, cy, r, color) {
      ctx.fillStyle = color; ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? r * 0.45 : r;
        ctx.lineTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
      }
      ctx.closePath(); ctx.fill();
    }

    function drawBackground(vw) {
      if (camX >= CASTLE_X) {                         // trong lâu đài: tường che gần hết, chỉ tô 1 màu (miệng hố siro lộ phần này)
        ctx.fillStyle = "#5e2a52"; ctx.fillRect(0, 0, W, H); return;
      }
      const castle = Math.max(0, Math.min(1, (camX + vw * 0.6 - CASTLE_X) / 400));
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, mix("ffd9e8", "3a1d3c", castle)); sky.addColorStop(1, mix("fff4f8", "6a3058", castle));
      ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
      ctx.save(); ctx.scale(scale, scale); ctx.translate(0, offY);
      if (castle < 1) {
        ctx.globalAlpha = 1 - castle;
        // đồi xa + mây (parallax)
        ctx.fillStyle = "#ffc2d8";
        for (let i = -1; i < 12; i++) {
          const x = i * 320 - (camX * 0.3) % 320;
          ctx.beginPath(); ctx.ellipse(x + 160, GROUND + 20, 200, 110, 0, Math.PI, 0); ctx.fill();
        }
        ctx.fillStyle = "rgba(255,255,255,.9)";
        for (let i = -1; i < 10; i++) {
          const x = i * 420 - (camX * 0.15) % 420, y = 50 + (i % 3) * 30;
          ctx.beginPath(); ctx.ellipse(x + 60, y, 46, 16, 0, 0, 7); ctx.ellipse(x + 90, y - 8, 30, 16, 0, 0, 7); ctx.fill();
        }
        // cầu vồng ở khu cầu mây
        if (camX > 2700 && camX < 5500) {
          const cx = (4300 - camX) * 0.5 + vw * 0.5;
          ctx.lineWidth = 8;
          ["#ffadc6", "#ffd59e", "#fff3a6", "#c3f0c8", "#b8dcff", "#d9c2ff"].forEach((col, i) => {
            ctx.strokeStyle = col; ctx.globalAlpha = (1 - castle) * 0.5;
            ctx.beginPath(); ctx.arc(cx, GROUND + 40, 260 - i * 8, Math.PI, 0); ctx.stroke();
          });
        }
        ctx.globalAlpha = 1;
      }
      if (castle > 0) {                                     // sao đêm sau cửa sổ
        ctx.globalAlpha = castle;
        ctx.fillStyle = "#fff6c8";
        for (let i = 0; i < 30; i++) {
          const span = vw + 20, x = ((((i * 97) - camX * 0.05) % span) + span) % span - 10, y = (i * 53) % 200;
          ctx.globalAlpha = castle * (0.4 + 0.6 * Math.abs(Math.sin(t * 1.5 + i)));
          ctx.fillRect(x, y, 2, 2);
        }
        ctx.globalAlpha = 1;
      }
      ctx.restore();
    }

    let brick = null;
    function brickPattern() {
      if (brick) return brick;
      const k = 2, c = document.createElement("canvas"); c.width = 40 * k; c.height = 40 * k;
      const g = c.getContext("2d"); g.scale(k, k);
      g.fillStyle = "#7a3866"; g.fillRect(0, 0, 40, 40);
      g.strokeStyle = "rgba(0,0,0,.12)"; g.lineWidth = 1; g.beginPath();
      g.moveTo(0, 0.5); g.lineTo(40, 0.5); g.moveTo(0, 20.5); g.lineTo(40, 20.5);
      g.moveTo(0.5, 0); g.lineTo(0.5, 20); g.moveTo(20.5, 20); g.lineTo(20.5, 40);
      g.stroke();
      brick = ctx.createPattern(c, "repeat");
      if (brick.setTransform) brick.setTransform(new DOMMatrix().scale(1 / k));
      return brick;
    }
    function drawCastleInterior(vw) {
      if (camX + vw < CASTLE_X - 120) return;
      // mặt tiền lâu đài + cổng
      const fx = CASTLE_X - 120;
      ctx.fillStyle = "#c46a98"; ctx.fillRect(fx, 40, 120, GROUND - 40);
      for (let i = 0; i < 4; i++) ctx.fillRect(fx + i * 34, 22, 22, 20);
      ctx.fillStyle = "#e0457f"; ctx.beginPath(); ctx.moveTo(fx + 30, 22); ctx.lineTo(fx + 60, -30); ctx.lineTo(fx + 90, 22); ctx.fill();
      emoji("🚩", fx + 66, -26, 22);
      ctx.fillStyle = "#4a2040"; ctx.beginPath(); ctx.moveTo(fx + 30, GROUND); ctx.lineTo(fx + 30, GROUND - 70); ctx.arc(fx + 60, GROUND - 70, 30, Math.PI, 0); ctx.lineTo(fx + 90, GROUND); ctx.fill();
      // tường gạch bên trong
      // tường gạch: một mẫu 40x40 vẽ sẵn rồi lát (trước đây ~950 nét vẽ mỗi khung hình)
      ctx.fillStyle = "#7a3866"; ctx.fillRect(CASTLE_X, -300, ARENA_END - CASTLE_X, 300);
      ctx.fillStyle = brickPattern();
      const x0 = Math.max(CASTLE_X, camX - 40), x1 = Math.min(ARENA_END, camX + vw + 40);
      if (x1 > x0) ctx.fillRect(x0, 0, x1 - x0, GROUND);
      // cửa sổ hình tim + đuốc
      for (let x = CASTLE_X + 100; x < ARENA_END - 150; x += 260) {
        if (x < camX - 60 || x > camX + vw + 60) continue;
        ctx.fillStyle = "#2c1430"; rr(x, 70, 50, 70, 25);
        emoji("🌙", x + 25, 115, 22);
        const fl = Math.sin(t * 18 + x) * 2;
        ctx.fillStyle = "#5a2c1e"; ctx.fillRect(x + 120, 170, 6, 22);
        ctx.fillStyle = "#ffb347"; ctx.beginPath(); ctx.ellipse(x + 123, 164 + fl * 0.3, 6, 10 + fl, 0, 0, 7); ctx.fill();
        ctx.fillStyle = "#fff1a8"; ctx.beginPath(); ctx.ellipse(x + 123, 167, 3, 5, 0, 0, 7); ctx.fill();
        Sprites.drawGlow(ctx, TORCH, x + 123, 166, 60, scale);
      }
      // rèm phòng trùm
      ctx.fillStyle = "#b8326a";
      for (const x of [ARENA_X + 10, ARENA_END - 240]) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.quadraticCurveTo(x + 40, 120, x + 10, 230); ctx.lineTo(x + 50, 230); ctx.quadraticCurveTo(x + 70, 100, x + 90, 0); ctx.fill();
      }
      // hố siro dâu
      for (const [a, b] of pits) {
        ctx.fillStyle = "#e23d6d"; ctx.beginPath(); ctx.moveTo(a, VIEW_H + 40);
        for (let x = a; x <= b; x += 10) ctx.lineTo(x, GROUND + 18 + Math.sin(t * 3 + x * 0.1) * 3);
        ctx.lineTo(b, VIEW_H + 40); ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,.35)";
        ctx.beginPath(); ctx.arc(a + ((t * 30) % (b - a)), GROUND + 24, 3, 0, 7); ctx.fill();
      }
    }

    function drawSolid(s) {
      if (s.gift) {
        ctx.fillStyle = "#ff8fb4"; rr(s.x, s.y, s.w, s.h, 6);
        ctx.fillStyle = "#fff"; ctx.fillRect(s.x + s.w / 2 - 4, s.y, 8, s.h); ctx.fillRect(s.x, s.y + 10, s.w, 6);
        return;
      }
      const inCastle = s.x >= CASTLE_X - 1;
      const inSky = !inCastle && s.x >= 3500 && s.y < GROUND;
      if (inSky) return cloud(s.x, s.y - 4, s.w, s.h + 4);
      if (inCastle) {
        ctx.fillStyle = "#a8577f"; ctx.fillRect(s.x, s.y, s.w, s.h);
        ctx.fillStyle = "#d58ab0"; ctx.fillRect(s.x, s.y, s.w, 6);
        ctx.strokeStyle = "rgba(0,0,0,.15)"; ctx.beginPath();
        for (let x = s.x + 24; x < s.x + s.w; x += 24) { ctx.moveTo(x, s.y + 6); ctx.lineTo(x, s.y + s.h); }
        ctx.stroke();
        return;
      }
      ctx.fillStyle = "#f7a8c4"; rr(s.x, s.y, s.w, s.h, 6);
      ctx.fillStyle = s.y >= GROUND ? "#8fd6a0" : "#fff0f6"; rr(s.x, s.y, s.w, 7, 4);   // cỏ trên mặt đất
    }

    // hố ngoài đồng cỏ: lòng hố sâu tối màu (trước đây lộ nền trắng trông như con đường bắc qua)
    const gaps = (() => {
      const g = solids.filter(s => s.y === GROUND && s.x < CASTLE_X).sort((a, b) => a.x - b.x), out = [];
      for (let i = 1; i < g.length; i++) { const a = g[i - 1].x + g[i - 1].w, b = g[i].x; if (b > a + 4) out.push([a, b]); }
      return out;
    })();
    function drawGap(a, b) {
      const gr = ctx.createLinearGradient(0, GROUND, 0, VIEW_H + 40);
      gr.addColorStop(0, "#c25a8a"); gr.addColorStop(0.45, "#7c2f60"); gr.addColorStop(1, "#3e1634");
      ctx.fillStyle = gr; ctx.fillRect(a, GROUND + 4, b - a, VIEW_H + 200);
      ctx.fillStyle = "rgba(0,0,0,.18)";                                       // bóng hai thành hố
      ctx.fillRect(a, GROUND + 4, 6, VIEW_H + 200); ctx.fillRect(b - 6, GROUND + 4, 6, VIEW_H + 200);
    }
    // ốc sên tự vẽ (emoji mỗi máy quay một hướng khác nhau nên trông như đi lùi)
    function drawSnail(s) {
      const c = Math.sin(t * 7 + s.x * 0.05) * 1.5;                            // co duỗi khi bò
      ctx.save(); ctx.translate(s.x + 15, s.y + s.h); ctx.scale(s.dir < 0 ? -1 : 1, 1);   // +x = phía trước mặt
      ctx.lineJoin = "round"; ctx.lineWidth = 1.4; ctx.strokeStyle = "#b8735a";
      ctx.fillStyle = "#ffd6ae"; ctx.beginPath();
      ctx.moveTo(-17, 0); ctx.lineTo(10 + c, 0); ctx.quadraticCurveTo(17 + c, 0, 16 + c, -7);
      ctx.lineTo(15 + c, -15); ctx.quadraticCurveTo(12 + c, -20, 8 + c, -16); ctx.lineTo(6, -7); ctx.lineTo(-15, -4); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(13 + c, -17); ctx.lineTo(16 + c, -25); ctx.moveTo(10 + c, -17); ctx.lineTo(10 + c, -24); ctx.stroke();
      ctx.fillStyle = "#6b3a2a"; ctx.beginPath(); ctx.arc(16 + c, -25.5, 1.8, 0, 7); ctx.arc(10 + c, -24.5, 1.8, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(13 + c, -12, 1.4, 0, 7); ctx.fill();
      ctx.fillStyle = "#ff9dbf"; ctx.beginPath(); ctx.arc(14.5 + c, -9, 1.6, 0, 7); ctx.fill();     // má hồng
      // vỏ xoắn
      ctx.fillStyle = "#e9799f"; ctx.strokeStyle = "#a8436f"; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(-3, -13, 11, 0, 7); ctx.fill(); ctx.stroke();
      ctx.beginPath();
      for (let a = 0; a < 11; a += 0.3) { const r = 9 - a * 0.75; ctx.lineTo(-3 + Math.cos(a) * r, -13 + Math.sin(a) * r); }
      ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,.45)"; ctx.beginPath(); ctx.ellipse(-7, -19, 3.5, 2, -0.5, 0, 7); ctx.fill();
      ctx.restore();
    }
    // dơi tự vẽ, vỗ cánh
    function drawBat(b) {
      const f = Math.sin(t * 16 + b.ph);                                       // -1..1 nhịp vỗ cánh
      ctx.save(); ctx.translate(b.x + 14, b.y + 10); ctx.scale(b.dir < 0 ? -1 : 1, 1);
      ctx.fillStyle = "#5a3570"; ctx.strokeStyle = "#3a1f4a"; ctx.lineWidth = 1; ctx.lineJoin = "round";
      for (const d of [-1, 1]) {
        const ty = -4 - f * 10, my = -6 - f * 6;
        ctx.beginPath(); ctx.moveTo(d * 4, -3);
        ctx.quadraticCurveTo(d * 10, my - 4, d * 19, ty);
        ctx.quadraticCurveTo(d * 17, ty + 6, d * 15, ty + 8 + f * 2);
        ctx.quadraticCurveTo(d * 12, my + 6, d * 9, my + 9 + f);
        ctx.quadraticCurveTo(d * 7, 1, d * 4, 3); ctx.closePath(); ctx.fill(); ctx.stroke();
      }
      ctx.fillStyle = "#6d4588"; ctx.beginPath(); ctx.ellipse(0, 0, 6, 7, 0, 0, 7); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-5, -4); ctx.lineTo(-4, -11); ctx.lineTo(-1, -6); ctx.moveTo(5, -4); ctx.lineTo(4, -11); ctx.lineTo(1, -6); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(0.5, -1.5, 1.9, 0, 7); ctx.arc(4, -1.5, 1.9, 0, 7); ctx.fill();
      ctx.fillStyle = "#ff4f8a"; ctx.beginPath(); ctx.arc(1, -1.3, 1, 0, 7); ctx.arc(4.5, -1.3, 1, 0, 7); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.fillRect(1.5, 3, 1, 2); ctx.fillRect(3.5, 3, 1, 2);   // răng nanh
      ctx.restore();
    }
    // cờ lưu điểm: cán có núm vàng, lá cờ bay phấp phới; tới rồi thì cờ hồng có tim
    function drawFlag(f) {
      const on = checkpoint >= f.x, top = f.y - 52, x = f.x;
      ctx.fillStyle = "rgba(120,40,70,.18)"; ctx.beginPath(); ctx.ellipse(x + 1, f.y, 7, 2.5, 0, 0, 7); ctx.fill();
      ctx.fillStyle = "#8a6a7a"; ctx.fillRect(x - 1, top, 3, f.y - top);
      ctx.fillStyle = "#ffd447"; ctx.beginPath(); ctx.arc(x + 0.5, top - 1, 3.2, 0, 7); ctx.fill();
      const w = Math.sin(t * 5 + x) * 2.5, w2 = Math.sin(t * 5 + x + 1.4) * 2.5;
      ctx.fillStyle = on ? "#ff5c95" : "#f3e8ee"; ctx.strokeStyle = on ? "#d63c78" : "#cbb3c0"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x + 2, top + 2);
      ctx.quadraticCurveTo(x + 12, top + w, x + 26, top + 8 + w2);
      ctx.quadraticCurveTo(x + 13, top + 12 + w, x + 26, top + 18 + w2);
      ctx.quadraticCurveTo(x + 12, top + 20 + w, x + 2, top + 22);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      if (on) {
        const hx = x + 11, hy = top + 11 + w * 0.6;
        ctx.fillStyle = "#fff"; ctx.beginPath();
        ctx.moveTo(hx, hy + 4); ctx.bezierCurveTo(hx - 6, hy, hx - 3, hy - 5, hx, hy - 2); ctx.bezierCurveTo(hx + 3, hy - 5, hx + 6, hy, hx, hy + 4); ctx.fill();
      }
    }

    function drawBlock(b) {
      const y = b.y - (b.bump > 0 ? Math.sin((b.bump / 0.15) * Math.PI) * 6 : 0);
      if (b.used) { ctx.fillStyle = "#c9a1ae"; rr(b.x, y, b.w, b.h, 4); ctx.fillStyle = "#b38895"; ctx.fillRect(b.x + 4, y + 4, b.w - 8, b.h - 8); return; }
      ctx.fillStyle = "#ff5c95"; rr(b.x, y, b.w, b.h, 5);
      ctx.fillStyle = "#ffd447"; ctx.fillRect(b.x + b.w / 2 - 3, y, 6, b.h); ctx.fillRect(b.x, y + b.h / 2 - 3, b.w, 6);
      ctx.fillStyle = "#fff"; ctx.font = "bold 13px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.globalAlpha = 0.6 + 0.4 * Math.sin(t * 5 + b.x); ctx.fillText("?", b.x + b.w / 2, y + b.h / 2 + 1); ctx.globalAlpha = 1;
    }

    function drawDeco(d) {
      const x = d.x, y = GROUND;
      if (d.kind === "tree") {
        ctx.fillStyle = "#c98a6b"; ctx.fillRect(x - 3, y - 46, 6, 46);
        ctx.fillStyle = ["#ff9cc4", "#ffb3d1", "#ffc6a8", "#f7a1d0"][d.c];
        ctx.beginPath(); ctx.arc(x, y - 56, 20, 0, 7); ctx.arc(x - 14, y - 46, 13, 0, 7); ctx.arc(x + 14, y - 46, 13, 0, 7); ctx.fill();
      } else if (d.kind === "bush") {
        ctx.fillStyle = "#9edfb0";
        ctx.beginPath(); ctx.arc(x, y - 6, 12, Math.PI, 0); ctx.arc(x + 14, y - 4, 9, Math.PI, 0); ctx.fill();
      } else {
        ctx.fillStyle = "#6cc387"; ctx.fillRect(x - 0.8, y - 12, 1.6, 12);
        ctx.fillStyle = ["#ff6f9c", "#ffd447", "#ffffff", "#b48cff"][d.c];
        ctx.beginPath(); ctx.arc(x, y - 13, 3.5, 0, 7); ctx.fill();
      }
    }

    function sign(x, text) {
      ctx.fillStyle = "#a8724f"; ctx.fillRect(x - 2, GROUND - 40, 4, 40);
      ctx.fillStyle = "#f3d3a5"; rr(x - 46, GROUND - 62, 92, 26, 5);
      ctx.fillStyle = "#6b3f26"; ctx.font = "bold 10px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(text, x, GROUND - 49);
    }

    function drawBoss() {
      const B = boss;
      if (B.gone || (!B.active && !B.dead && camX + 600 < B.x)) return;
      ctx.save();
      ctx.translate(B.x + B.w / 2, B.y + B.h);
      if (B.dead) ctx.rotate(B.rot * B.dir * -1);
      ctx.scale(B.dir, 1);
      const hurtFlash = B.flash > 0 && Math.floor(t * 30) % 2 === 0;
      const body = hurtFlash ? "#ffffff" : "#8a5bd6", belly = hurtFlash ? "#ffffff" : "#ffd6a5", dark = hurtFlash ? "#eeeeee" : "#5e3aa8";
      const bob = B.onGround ? Math.sin(t * 4) * 1.5 : 0;
      // cánh
      const wf = Math.sin(t * 8) * 0.35;
      ctx.fillStyle = hurtFlash ? "#fff" : "#c08cff";
      ctx.save(); ctx.translate(-10, -60 + bob); ctx.rotate(-0.5 + wf);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-38, -26); ctx.lineTo(-30, -6); ctx.lineTo(-40, 4); ctx.lineTo(-24, 10); ctx.closePath(); ctx.fill(); ctx.restore();
      // đuôi
      ctx.fillStyle = body;
      ctx.beginPath(); ctx.moveTo(-28, -18); ctx.quadraticCurveTo(-60, -10 + Math.sin(t * 3) * 6, -62, -34); ctx.lineTo(-52, -28); ctx.quadraticCurveTo(-46, -16, -24, -30); ctx.fill();
      ctx.fillStyle = "#ff5c95"; ctx.beginPath(); ctx.moveTo(-62, -34); ctx.lineTo(-70, -42); ctx.lineTo(-56, -40); ctx.fill();
      // chân có móng vuốt (bước luân phiên khi đi)
      const claw = hurtFlash ? "#eeeeee" : "#fff4c2";
      const walking = B.onGround && Math.abs(B.vx) > 5;
      const legLift = i => walking ? Math.max(0, Math.sin(t * 12 + i * Math.PI)) * 5 : 0;
      [-16, 16].forEach((lx, i) => {
        const ly = -legLift(i);
        ctx.fillStyle = dark; rr(lx - 8, -18 + ly, 16, 18, 5);
        ctx.fillStyle = claw;
        for (let k = 0; k < 3; k++) { const cx = lx - 2 + k * 5;
          ctx.beginPath(); ctx.moveTo(cx - 2, ly - 4.5); ctx.quadraticCurveTo(cx + 5, ly - 4.5, cx + 8, ly + 0.5); ctx.quadraticCurveTo(cx + 3, ly - 1, cx - 2, ly - 0.5); ctx.closePath(); ctx.fill(); }
      });
      // tay: vuốt giơ lên khi phun lửa / nhảy, đung đưa khi đi
      const roar = B.mouth > 0 || !B.onGround;
      const armA = roar ? -1.1 + Math.sin(t * 18) * 0.08 : 0.5 + (walking ? Math.sin(t * 12) * 0.35 : Math.sin(t * 3) * 0.08);
      const drawArm = (sx, sy, a, col) => {
        ctx.save(); ctx.translate(sx, sy); ctx.rotate(a);
        ctx.strokeStyle = hurtFlash ? "#eee" : "rgba(70,40,130,.45)"; ctx.lineWidth = 1;
        ctx.fillStyle = col; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(-6, -7, 28, 14, 7); else ctx.rect(-6, -7, 28, 14); ctx.fill(); ctx.stroke();   // cánh tay
        ctx.beginPath(); ctx.arc(24, 0, 8.5, 0, 7); ctx.fill(); ctx.stroke();                              // bàn tay
        ctx.fillStyle = claw;
        for (const cy of [-6, 0, 6]) { ctx.beginPath(); ctx.moveTo(28, cy - 2.6); ctx.quadraticCurveTo(37, cy - 3, 41, cy + 4); ctx.quadraticCurveTo(35, cy + 1, 28, cy + 2.4); ctx.closePath(); ctx.fill(); }   // vuốt cong nhọn
        ctx.restore();
      };
      drawArm(8, -48 + bob, armA - 0.3, dark);                       // tay phía sau
      // thân
      ctx.fillStyle = body; ctx.beginPath(); ctx.ellipse(0, -36 + bob, 32, 30, 0, 0, 7); ctx.fill();
      ctx.fillStyle = belly; ctx.beginPath(); ctx.ellipse(8, -30 + bob, 18, 20, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = hurtFlash ? "#eee" : "#eab88a"; ctx.lineWidth = 1.5;            // vằn bụng
      for (const yy of [-42, -34, -26, -18]) { ctx.beginPath(); ctx.moveTo(-6, yy + bob); ctx.quadraticCurveTo(8, yy + 3 + bob, 22, yy + bob); ctx.stroke(); }
      // gai trên lưng + đầu
      ctx.fillStyle = "#ff5c95";
      for (let i = 0; i < 4; i++) { const a = -2.3 + i * 0.35, sx = Math.cos(a) * 31, sy = -36 + bob + Math.sin(a) * 29;
        ctx.beginPath(); ctx.moveTo(sx - 5, sy + 3); ctx.lineTo(sx + Math.cos(a) * 9, sy + Math.sin(a) * 9); ctx.lineTo(sx + 5, sy + 3); ctx.fill(); }
      // đầu
      const hy = -66 + bob;
      ctx.fillStyle = body; ctx.beginPath(); ctx.ellipse(18, hy, 22, 18, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.ellipse(34, hy + 6, 14, 10, 0, 0, 7); ctx.fill();         // mõm
      ctx.fillStyle = "#ff5c95";
      for (const sx of [6, 16, 26]) { ctx.beginPath(); ctx.moveTo(sx - 4, hy - 15); ctx.lineTo(sx, hy - 27); ctx.lineTo(sx + 4, hy - 15); ctx.fill(); }
      ctx.fillStyle = "#fff4c2";                                                         // sừng
      ctx.beginPath(); ctx.moveTo(4, hy - 12); ctx.quadraticCurveTo(-8, hy - 26, -4, hy - 32); ctx.quadraticCurveTo(2, hy - 22, 10, hy - 14); ctx.fill();
      // mắt giận
      ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.ellipse(24, hy - 3, 6, 6.5, 0, 0, 7); ctx.fill();
      ctx.fillStyle = "#2a1035"; ctx.beginPath(); ctx.arc(26, hy - 2, 3, 0, 7); ctx.fill();
      ctx.strokeStyle = "#2a1035"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(16, hy - 12); ctx.lineTo(31, hy - 7); ctx.stroke();
      ctx.fillStyle = "#2a1035"; ctx.beginPath(); ctx.arc(42, hy + 3, 1.5, 0, 7); ctx.fill(); // lỗ mũi
      // miệng (há ra khi phun lửa)
      if (B.mouth > 0 || B.dead) {
        ctx.fillStyle = "#5a1030"; ctx.beginPath(); ctx.ellipse(38, hy + 13, 9, 5, 0, 0, 7); ctx.fill();
        ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.moveTo(31, hy + 9); ctx.lineTo(33, hy + 13); ctx.lineTo(35, hy + 9); ctx.fill();
      } else {
        ctx.strokeStyle = "#2a1035"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(26, hy + 11); ctx.lineTo(44, hy + 10); ctx.stroke();
        ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.moveTo(36, hy + 10); ctx.lineTo(38, hy + 14); ctx.lineTo(40, hy + 10); ctx.fill();
      }
      drawArm(roar ? 24 : 14, -44 + bob, armA, body);                 // tay phía trước: vẽ sau đầu để không bị che khi giơ lên
      if (B.dead) { ctx.strokeStyle = "#2a1035"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(21, hy - 6); ctx.lineTo(29, hy + 1); ctx.moveTo(29, hy - 6); ctx.lineTo(21, hy + 1); ctx.stroke(); }
      ctx.restore();
    }

    const FIRE_BOSS = [[0, "#fffbe0"], [0.45, "#c070ff"], [1, "rgba(110,40,200,0)"]];
    const FIRE_PLAYER = [[0, "#fffbe0"], [0.45, "#ff9a3c"], [1, "rgba(255,60,120,0)"]];
    function drawFire(cx, cy, r, stops) { Sprites.drawGlow(ctx, stops, cx, cy, r * 1.8, scale); }

    function drawBossBar() {
      if (!boss.active || boss.dead) return;
      const bw = Math.min(260, W * 0.5), x = (W - bw) / 2, y = 10;
      ctx.fillStyle = "rgba(40,10,40,.55)"; rr(x - 8, y - 4, bw + 16, 30, 10);
      ctx.fillStyle = "#fff"; ctx.font = "bold 11px Quicksand, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "top";
      ctx.fillText("🐉 Rồng Chia Ly", W / 2, y - 1);
      ctx.fillStyle = "#3a1a3a"; rr(x, y + 14, bw, 8, 4);
      ctx.fillStyle = boss.hp <= boss.max / 2 ? "#ff4f86" : "#b47cff"; rr(x, y + 14, bw * Math.max(0, boss.hp) / boss.max, 8, 4);
    }

    function draw() {
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      const vw = W / scale;
      const vis = x => x > camX - 60 && x < camX + vw + 60;   // chỉ vẽ thứ nằm trong khung nhìn
      camX = Math.max(0, Math.min(WORLD_W - vw, P.x - vw * 0.4));
      if (gate.closed) camX = Math.max(camX, Math.min(ARENA_X - 20, WORLD_W - vw));
      drawBackground(vw);
      ctx.scale(scale, scale);
      ctx.translate(shake > 0 ? Math.sin(t * 60) * 4 * shake : 0, offY);

      ctx.save(); ctx.translate(-camX, 0);
      drawCastleInterior(vw);
      for (const d of deco) if (d.x > camX - 40 && d.x < camX + vw + 40) drawDeco(d);
      if (vis(120)) sign(120, "Lâu đài ➜➜➜");
      if (vis(3540)) sign(3540, "Cầu mây ☁️");
      if (vis(CASTLE_X + 112)) sign(CASTLE_X + 112, "Coi chừng rồng 🐉");

      // tháp nhốt hoàng tử
      ctx.fillStyle = "#c46a98"; ctx.fillRect(tower.x, tower.y, tower.w, tower.h);
      for (let i = 0; i < 6; i++) ctx.fillRect(tower.x + i * 28, tower.y - 16, 18, 16);
      ctx.fillStyle = "#e0457f"; ctx.beginPath();
      ctx.moveTo(tower.x + 50, tower.y - 16); ctx.lineTo(tower.x + 80, tower.y - 76); ctx.lineTo(tower.x + 110, tower.y - 16); ctx.fill();

      for (const [a, b] of gaps) if (b > camX - 20 && a < camX + vw + 20) drawGap(a, b);
      for (const s of solids) if (s.x + s.w > camX - 20 && s.x < camX + vw + 20) drawSolid(s);
      for (const m of movers) cloud(m.x, m.y - 4, m.w, m.h + 4);
      for (const b of blocks) if (b.x > camX - 40 && b.x < camX + vw + 40) drawBlock(b);
      if (gate.closed) {                                        // cửa sắt phòng trùm
        ctx.fillStyle = "#3a2238"; ctx.fillRect(gate.x, gate.y, gate.w, gate.h);
        ctx.fillStyle = "#6c4a6a"; for (let y = 10; y < GROUND; y += 24) ctx.fillRect(gate.x, y, gate.w, 4);
      }
      for (let i = 1; i < flags.length; i++) { const f = flags[i]; if (vis(f.x)) drawFlag(f); }
      for (const h of hearts) if (!h.got && vis(h.x)) emoji("💗", h.x, h.y + 10 + Math.sin(t * 4 + h.x) * 3, 20);
      for (const s of stars) {
        const cx = s.x + 10, cy = s.y + 10;
        Sprites.drawGlow(ctx, STARGLOW, cx, cy, 22, scale);
        starShape(cx, cy, 11, "#ffd447"); starShape(cx, cy, 6, "#fff3a6");
        ctx.fillStyle = "#6b3f26"; ctx.fillRect(cx - 3, cy - 2, 1.5, 3); ctx.fillRect(cx + 1.5, cy - 2, 1.5, 3);
      }
      for (const r of roses) if (vis(r.x)) emoji("🌵", r.x + r.w / 2, r.y + r.h + 3, 28);
      for (const s of snails) if (!s.dead && vis(s.x)) drawSnail(s);
      for (const b of bats) if (!b.dead && vis(b.x)) drawBat(b);

      // hoàng tử + lồng
      const princeState = won ? "cheer" : boss.dead ? "wave" : "idle";
      if (vis(cage.x)) Characters.draw(ctx, "namsong", cage.x + cage.w / 2 + (won ? -8 : 0), cage.y + cage.h, { face: -1, state: princeState, t, size: 62 });
      if (!cage.open) {
        ctx.strokeStyle = cage.locked ? "#8a5a6e" : "#e9b8cc"; ctx.lineWidth = 4;
        ctx.strokeRect(cage.x, cage.y, cage.w, cage.h);
        for (let i = 1; i < 5; i++) { ctx.beginPath(); ctx.moveTo(cage.x + i * cage.w / 5, cage.y); ctx.lineTo(cage.x + i * cage.w / 5, cage.y + cage.h); ctx.stroke(); }
        if (cage.locked) emoji("🔒", cage.x + cage.w / 2, cage.y + cage.h / 2 + 12, 22);
      } else emoji("💞", cage.x + cage.w / 2 - 20, cage.y - 4 + Math.sin(t * 5) * 4, 26);

      drawBoss();
      for (const f of bfire) drawFire(f.x + 9, f.y + 9, 8, FIRE_BOSS);
      for (const f of pfire) drawFire(f.x, f.y, f.r, FIRE_PLAYER);

      // công chúa (nhấp nháy khi vừa bị chạm, phát sáng khi có sức mạnh ngôi sao)
      if (P.inv <= 0 || Math.floor(t * 12) % 2) {
        const cx = P.x + P.w / 2;
        if (P.powered) {
          Sprites.drawGlow(ctx, AURA, cx, P.y + 14, 40, scale);
          starShape(cx + Math.cos(t * 5) * 20, P.y + 6 + Math.sin(t * 5) * 8, 4, "#ffd447");
        }
        const st = won ? "cheer" : P.shoot > 0 ? "shoot" : !P.onGround ? (P.vy < 0 ? "jump" : "fall") : Math.abs(P.vx) > 20 ? "run" : "idle";
        Characters.draw(ctx, "mycay", cx, P.y + P.h, { face: won ? 1 : P.face, state: st, t, size: 56, phase: P.dist * 0.075, powered: P.powered });
      }
      ctx.restore();
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      drawBossBar();
    }

    function loop(now) {
      if (!root.isConnected) return cleanup();
      // khung đổi cỡ mà không có sự kiện resize (iPhone: thanh địa chỉ/thanh trạng thái, xoay máy) → đo lại, tránh hình bị kéo giãn
      if (Math.abs(wrap.clientWidth - W) > 1 || Math.abs(wrap.clientHeight - H) > 1) resize();
      const dt = Math.min(0.05, (now - (lastT || now)) / 1000);
      lastT = now; t += dt; shake = Math.max(0, shake - dt);
      if (playing && !GameState.blocked && !GameState.menuOpen) { const n = Math.ceil(dt / 0.017); for (let i = 0; i < n; i++) step(dt / n); }
      else moverStep(0);
      draw();
      raf = requestAnimationFrame(loop);
    }
    function cleanup() {
      cancelAnimationFrame(raf);
      removeEventListener("keydown", onKey);
      removeEventListener("keyup", onKey);
      removeEventListener("blur", releaseAll);
      removeEventListener("pointermove", padMove);
      removeEventListener("pointerup", padUp);
      removeEventListener("pointercancel", padUp);
      document.removeEventListener("visibilitychange", onVis);
      removeEventListener("resize", resize);
    }

    function win() {
      won = true; playing = false; cage.open = true;
      input.left = input.right = input.jump = input.fire = false;
      FX.heartRain(30);
      setTimeout(() => {
        const ov = Utils.el("div", "overlay", `<div class="char-row">${Characters.portrait("mycay", 90, "cheer")}<span>💞</span>${Characters.portrait("namsong", 90, "cheer", -1)}</div>
          <h2>${Utils.t(R.winTitle)}</h2><p>${Utils.t(R.winText)}</p><p class="hint">Nhặt được ${collected}/${MAX_HEARTS} 💗 · ngã ${deaths} lần 💀</p>`);
        const b = Utils.el("button", "btn pulse", "Nghe anh nói nè ➜");
        b.onclick = done;
        ov.appendChild(b);
        wrap.appendChild(ov);
      }, 1200);
    }

    // màn hình hướng dẫn
    const ov = Utils.el("div", "overlay", `<div class="char-row">${Characters.portrait("mycay", 80, "idle")}<span>➜ 🏰 🐉</span>${Characters.portrait("namsong", 80, "wave", -1)}</div>
      <p>${Utils.t(R.intro)}</p>
      <p class="hint">◀ ▶ chạy · ▲ nhảy · 🔥 bắn (máy tính: mũi tên, Space, phím X)<br>Húc hộp quà ❓ để lấy ⭐ → váy đen + bắn cầu lửa hạ Rồng Chia Ly · né 🌵</p>`);
    const sb = Utils.el("button", "btn pulse", "Lên đường! 👑");
    sb.onclick = () => { ov.remove(); playing = true; };
    ov.appendChild(sb);

    requestAnimationFrame(() => {
      resize();
      addEventListener("resize", resize);
      wrap.appendChild(ov);
      raf = requestAnimationFrame(loop);
    });
  }
});
