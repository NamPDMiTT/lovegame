// Hiệu ứng và tiện ích dùng chung
const FX = (() => {
  const HEARTS = ["💖", "💕", "💗", "💓", "❤️", "🌸"];

  // ---------- tim bay nền ----------
  function startBackgroundHearts(rate = 900) {
    const box = document.getElementById("bg-hearts");
    const spawn = () => {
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
    canvas.width = innerWidth * devicePixelRatio;
    canvas.height = innerHeight * devicePixelRatio;
    ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
  }
  addEventListener("resize", resize);
  resize();

  function loop() {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    particles = particles.filter(p => p.life > 0);
    for (const p of particles) {
      p.vy += p.g; p.vx *= p.drag; p.vy *= p.drag;
      p.x += p.vx; p.y += p.vy; p.life--; p.rot += p.vr;
      ctx.globalAlpha = Math.min(1, p.life / 40);
      ctx.save();
      ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      if (p.emoji) {
        ctx.font = p.size + "px serif";
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText(p.emoji, 0, 0);
      } else {
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      }
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    if (particles.length) requestAnimationFrame(loop);
    else running = false;
  }
  function kick() { if (!running) { running = true; requestAnimationFrame(loop); } }

  const COLORS = ["#ff6fa3", "#ffd166", "#ff8fab", "#c77dff", "#ffffff", "#ff4d6d", "#7bdff2"];

  function firework(x = Math.random() * innerWidth, y = innerHeight * (0.2 + Math.random() * 0.3)) {
    const color = COLORS[Math.floor(Math.random() * COLORS.length)];
    for (let i = 0; i < 60; i++) {
      const a = (Math.PI * 2 * i) / 60, sp = 2 + Math.random() * 4;
      particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: 0.05, drag: 0.98,
        life: 70 + Math.random() * 30, size: 6, color, rot: 0, vr: 0.2 });
    }
    kick();
  }

  function confetti(n = 120) {
    for (let i = 0; i < n; i++) {
      particles.push({ x: Math.random() * innerWidth, y: -20 - Math.random() * 200,
        vx: (Math.random() - 0.5) * 2, vy: 2 + Math.random() * 3, g: 0.03, drag: 0.995,
        life: 220, size: 8 + Math.random() * 6, color: COLORS[i % COLORS.length], rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3 });
    }
    kick();
  }

  function heartRain(n = 50) {
    for (let i = 0; i < n; i++) {
      particles.push({ x: Math.random() * innerWidth, y: -30 - Math.random() * 400,
        vx: (Math.random() - 0.5), vy: 1.5 + Math.random() * 2.5, g: 0.01, drag: 1,
        life: 400, size: 18 + Math.random() * 20, emoji: HEARTS[i % HEARTS.length], rot: 0, vr: (Math.random() - 0.5) * 0.05 });
    }
    kick();
  }

  function burstAt(x, y, emoji = "💖", n = 10) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, sp = 1 + Math.random() * 3;
      particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1, g: 0.06, drag: 0.98,
        life: 50, size: 14 + Math.random() * 8, emoji, rot: 0, vr: 0 });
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
    sparkle: svg('<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" fill="currentColor" fill-opacity=".2"/><path d="M19 15.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>')
  };
})();

const GameState = { blocked: false };

// ---------- tiện ích ----------
const Utils = {
  // thay {her} {your} bằng tên trong config
  t(str) {
    return String(str).replace(/\{her\}/g, CONFIG.herName).replace(/\{your\}/g, CONFIG.yourName);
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
