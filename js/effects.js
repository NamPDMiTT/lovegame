// Hiệu ứng và tiện ích dùng chung
// Độ nét canvas theo màn hình (giữ nét tối đa, kể cả màn 3x)
const DPR = window.devicePixelRatio || 1;

// ---------- bộ đệm hình vẽ sẵn: emoji, vầng sáng (vẽ chữ/gradient mỗi khung hình rất chậm trên điện thoại) ----------
const Sprites = (() => {
  const cache = new Map();
  function emoji(ch, size) {                       // size: số điểm ảnh thật trên màn hình (chưa nhân DPR)
    const s = Math.max(4, Math.round(size)), key = "e" + ch + s;
    let c = cache.get(key);
    if (!c) {
      const w = Math.ceil(s * 1.5);
      c = document.createElement("canvas"); c.width = c.height = Math.ceil(w * DPR); c.box = w;
      const g = c.getContext("2d"); g.scale(DPR, DPR);
      g.font = s + "px serif"; g.textAlign = "center"; g.textBaseline = "middle";
      g.fillText(ch, w / 2, w / 2);
      cache.set(key, c);
    }
    return c;
  }
  // vẽ emoji có tâm (x, y), cỡ size theo đơn vị của ctx; k = tỉ lệ phóng hiện tại của ctx (để chọn độ nét)
  const q = k => Math.round(k * 8) / 8 || k;       // làm tròn tỉ lệ: thanh địa chỉ ẩn/hiện không tạo thêm hàng loạt hình mới
  function drawEmoji(ctx, ch, x, y, size, k = 1) {
    const c = emoji(ch, size * q(k)), w = c.box / q(k);
    ctx.drawImage(c, x - w / 2, y - w / 2, w, w);
  }
  // vầng sáng tròn: stops = [[0, "rgba(...)"], [1, "rgba(...)"]]
  const stopIds = new WeakMap(); let nextStop = 0;
  function glow(stops, r, k = 1) {
    let sid = stopIds.get(stops); if (sid === undefined) { sid = ++nextStop; stopIds.set(stops, sid); }
    const R = Math.max(2, Math.round(r * q(k))), key = "g" + R + "|" + sid;
    let c = cache.get(key);
    if (!c) {
      c = document.createElement("canvas"); c.width = c.height = Math.ceil(R * 2 * DPR);
      const g = c.getContext("2d"); g.scale(DPR, DPR);
      const gr = g.createRadialGradient(R, R, 0, R, R, R);
      for (const [o, col] of stops) gr.addColorStop(o, col);
      g.fillStyle = gr; g.fillRect(0, 0, R * 2, R * 2);
      cache.set(key, c);
    }
    return c;
  }
  function drawGlow(ctx, stops, cx, cy, r, k = 1) { ctx.drawImage(glow(stops, r, k), cx - r, cy - r, r * 2, r * 2); }
  return { emoji, drawEmoji, drawGlow };
})();

const FX = (() => {
  const HEARTS = ["💖", "💕", "💗", "💓", "❤️", "🌸"];

  // ---------- tim bay nền ----------
  function startBackgroundHearts(rate = 900) {
    const box = document.getElementById("bg-hearts");
    const spawn = () => {
      if (document.hidden || box.childElementCount > 40) return;   // ẩn tab thì không sinh thêm (tránh dồn cục bung ra một lúc)
      const s = document.createElement("span");
      s.className = "float-heart";
      s.textContent = HEARTS[Math.floor(Math.random() * HEARTS.length)];
      s.style.left = Math.random() * 100 + "vw";
      s.style.fontSize = 14 + Math.random() * 22 + "px";
      s.style.animationDuration = 6 + Math.random() * 6 + "s";
      box.appendChild(s);
      s.addEventListener("animationend", () => s.remove());
    };
    return setInterval(spawn, rate);
  }

  // ---------- canvas pháo hoa / confetti / mưa tim ----------
  const canvas = document.getElementById("fx");
  const ctx = canvas.getContext("2d");
  let particles = [];
  let running = false;

  function resize() {
    canvas.width = Math.round(innerWidth * DPR);
    canvas.height = Math.round(innerHeight * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }
  addEventListener("resize", resize);
  resize();

  // chạy theo thời gian thật (k = số "khung 60Hz" đã trôi qua): màn 120Hz không bị rơi nhanh gấp đôi
  let lastNow = 0;
  function loop(now) {
    if (canvas.width !== Math.round(innerWidth * DPR) || canvas.height !== Math.round(innerHeight * DPR)) resize();
    const k = Math.min(3, lastNow ? (now - lastNow) / (1000 / 60) : 1);
    lastNow = now;
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    particles = particles.filter(p => p.life > 0);
    for (const p of particles) {
      const dr = Math.pow(p.drag, k);
      p.vy += p.g * k; p.vx *= dr; p.vy *= dr;
      p.x += p.vx * k; p.y += p.vy * k; p.life -= k; p.rot += p.vr * k;
      ctx.globalAlpha = Math.min(1, p.life / 40);
      ctx.save();
      ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      if (p.emoji) Sprites.drawEmoji(ctx, p.emoji, 0, 0, p.size);
      else {
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      }
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    if (particles.length) requestAnimationFrame(loop);
    else { running = false; lastNow = 0; }
  }
  // giới hạn tổng số hạt: bấm "xem lại pháo hoa" liên tục không làm điện thoại đứng hình
  const MAX_PARTICLES = 1200;
  const push = p => { if (particles.length < MAX_PARTICLES) particles.push(p); };
  function kick() { if (!running) { running = true; requestAnimationFrame(loop); } }

  const COLORS = ["#ff6fa3", "#ffd166", "#ff8fab", "#c77dff", "#ffffff", "#ff4d6d", "#7bdff2"];

  function firework(x = Math.random() * innerWidth, y = innerHeight * (0.2 + Math.random() * 0.3)) {
    const color = COLORS[Math.floor(Math.random() * COLORS.length)];
    for (let i = 0; i < 60; i++) {
      const a = (Math.PI * 2 * i) / 60, sp = 2 + Math.random() * 4;
      push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: 0.05, drag: 0.98,
        life: 70 + Math.random() * 30, size: 6, color, rot: 0, vr: 0.2 });
    }
    kick();
  }

  function confetti(n = 120) {
    for (let i = 0; i < n; i++) {
      push({ x: Math.random() * innerWidth, y: -20 - Math.random() * 200,
        vx: (Math.random() - 0.5) * 2, vy: 2 + Math.random() * 3, g: 0.03, drag: 0.995,
        life: 220, size: 8 + Math.random() * 6, color: COLORS[i % COLORS.length], rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3 });
    }
    kick();
  }

  function heartRain(n = 50) {
    for (let i = 0; i < n; i++) {
      push({ x: Math.random() * innerWidth, y: -30 - Math.random() * 400,
        vx: (Math.random() - 0.5), vy: 1.5 + Math.random() * 2.5, g: 0.01, drag: 1,
        life: 400, size: 18 + 4 * Math.floor(Math.random() * 6), emoji: HEARTS[i % HEARTS.length], rot: 0, vr: (Math.random() - 0.5) * 0.05 });
    }
    kick();
  }

  function burstAt(x, y, emoji = "💖", n = 10) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, sp = 1 + Math.random() * 3;
      push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1, g: 0.06, drag: 0.98,
        life: 50, size: 14 + 4 * Math.floor(Math.random() * 3), emoji, rot: 0, vr: 0 });
    }
    kick();
  }

  return { startBackgroundHearts, firework, confetti, heartRain, burstAt };
})();

// Trạng thái chung: blocked = true khi điện thoại đang cầm dọc ở màn cần xoay ngang
// ---------- icon SVG nét tròn, dùng chung (màu theo currentColor) ----------
const Icons = (() => {
  const svg = (body, cls = "") => `<svg class="ic ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
  const speaker = '<path d="M4 9.5v5h3.5L12 19V5L7.5 9.5z" fill="currentColor" fill-opacity=".18"/>';
  return {
    soundOn: svg(speaker + '<path d="M15.5 9a4 4 0 0 1 0 6"/><path d="M18.2 6.5a7.5 7.5 0 0 1 0 11"/>'),
    soundOff: svg(speaker + '<path d="M16 9.5l5 5M21 9.5l-5 5"/>'),
    expand: svg('<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>'),
    shrink: svg('<path d="M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5"/>'),
    install: svg('<rect x="6" y="2.5" width="12" height="19" rx="3" fill="currentColor" fill-opacity=".12"/><path d="M12 7v7.5M9 11.5l3 3 3-3"/><path d="M10.5 18.5h3"/>'),
    replay: svg('<path d="M3.5 12a8.5 8.5 0 1 0 2.5-6"/><path d="M3.5 3.5V8H8"/><path d="M10.5 9.2v5.6l4.4-2.8z" fill="currentColor" stroke-width="1.6"/>'),
    levels: svg('<rect x="3.5" y="4" width="4" height="4" rx="1.2" fill="currentColor" fill-opacity=".25"/><rect x="3.5" y="10" width="4" height="4" rx="1.2" fill="currentColor" fill-opacity=".25"/><rect x="3.5" y="16" width="4" height="4" rx="1.2" fill="currentColor" fill-opacity=".25"/><path d="M11 6h9.5M11 12h9.5M11 18h9.5"/>'),
    sparkle: svg('<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" fill="currentColor" fill-opacity=".2"/><path d="M19 15.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>')
  };
})();

const GameState = {
  blocked: false,
  // số lần ngã ở màn giải cứu (lưu lại: tải lại trang vẫn giữ, chơi lại từ đầu thì về 0)
  getDeaths() { try { return parseInt(localStorage.getItem("love-rescue-deaths")) || 0; } catch (e) { return 0; } },
  setDeaths(n) { try { localStorage.setItem("love-rescue-deaths", String(n)); } catch (e) {} }
};

// ---------- tiện ích ----------
const Utils = {
  // thay {her} {your} bằng tên trong config
  t(str) {
    // "anh"/"em" viết hoa ở đầu câu, giữa câu viết thường; tên riêng giữ nguyên
    return String(str).replace(/\{(her|your)\}/g, (m, k, off, s) => {
      const name = k === "her" ? CONFIG.herName : CONFIG.yourName;
      if (!/^(anh|em)$/i.test(name)) return name;
      const before = s.slice(0, off).trimEnd();
      const start = before === "" || /[.!?…:\n]$/.test(before);
      return start ? name[0].toUpperCase() + name.slice(1).toLowerCase() : name.toLowerCase();
    });
  },

  el(tag, cls, html) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  },

  wait(ms) { return new Promise(r => setTimeout(r, ms)); },

  async typewriter(el, text, speed = 45) {
    el.classList.remove("done");
    el.textContent = "";
    for (const ch of Array.from(text)) {
      el.textContent += ch;
      await Utils.wait(speed);
    }
    el.classList.add("done");
  },

  shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  },

  toast(msg, ms = 1800) {
    const t = document.getElementById("toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(Utils._toastTimer);
    Utils._toastTimer = setTimeout(() => t.classList.remove("show"), ms);
  },

  // Ảnh mẫu khi chưa có ảnh thật
  placeholder(label = "💖", hue = 340, size = 600) {
    const c = document.createElement("canvas");
    c.width = c.height = size;
    const g = c.getContext("2d");
    const grad = g.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, `hsl(${hue},90%,82%)`);
    grad.addColorStop(1, `hsl(${(hue + 40) % 360},85%,65%)`);
    g.fillStyle = grad;
    g.fillRect(0, 0, size, size);
    g.globalAlpha = 0.25;
    g.font = size / 8 + "px serif";
    g.textAlign = "center"; g.textBaseline = "middle";
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++)
      g.fillText("❤", (x + 0.5 + (y % 2) * 0.5) * size / 4, (y + 0.5) * size / 4);
    g.globalAlpha = 1;
    g.font = size / 3 + "px serif";
    g.fillText(label, size / 2, size / 2);
    return c.toDataURL("image/png");
  },

  // Thử tải ảnh; lỗi thì trả về ảnh mẫu
  loadImage(src, label, hue) {
    return new Promise(resolve => {
      if (!src) return resolve(Utils.placeholder(label, hue));
      const img = new Image();
      img.onload = () => resolve(src);
      img.onerror = () => resolve(Utils.placeholder(label, hue));
      img.src = src;
    });
  }
};
