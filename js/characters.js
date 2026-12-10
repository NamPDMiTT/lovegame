// Nhân vật PIXEL ART dựa theo ảnh thật của hai người (lưới 24×42 điểm ảnh, tự viền nét, phóng to giữ nét pixel).
//  - Nam Song: tóc đen mullet rẽ ngôi lệch (đỉnh phồng, mái vuốt chéo, hai bên ngắn lộ tai, đuôi ngắn sau gáy),
//              không kính, nốt ruồi lệ; áo hoàng tử xanh cầu vai vàng, dải băng hồng, áo choàng đỏ, quần trắng, bốt nâu, vương miện
//  - Mỳ Cay:   tóc nâu đen dài phồng mái lệch, mắt kẻ đuôi + lens nâu tây, môi hồng, dây chuyền bạc charm ngọc xanh lá;
//              váy công chúa trễ vai màu hồng (ăn ngôi sao → váy đen lấp lánh), vương miện nhỏ
// Nhân vật luôn được vẽ quay sang PHẢI; quay trái thì lật cả người.
// Characters.draw(ctx, "namsong" | "mycay", x, chânY, { face, state, t, size, phase, powered })
//   state: idle | run | jump | fall | wave | cheer | shoot
const Characters = (() => {
  const W = 24, H = 42, OY = 2;          // OY: chừa 2 hàng phía trên cho vương miện
  const OUTLINE = "#2b1824";
  const COL = {
    skin: "#fde3d3", skinSh: "#eebba2", blush: "#f7a0ae", white: "#ffffff", pupil: "#1e120c",
    gold: "#ffcf40", goldSh: "#d8981a", gem: "#ff4f8b", silver: "#e4e2ee"
  };
  const NAM = { hair: "#1c171a", hairHi: "#4a4048", iris: "#6b4a38", lip: "#b8665f", mole: "#3a2018", glass: "#0c0a0b",
    top: "#3557b0", topSh: "#223c82", sash: "#ff6fa3", cape: "#d63a5e", capeSh: "#962140", pants: "#f6f2ec", pantsSh: "#cfc6bb",
    boots: "#6b3e25", bootsSh: "#4a2817" };
  const MY = { hair: "#2a1612", hairHi: "#6e4436", brow: "#3a2219", iris: "#8a6048", lip: "#d8707a",
    top: "#ff86b6", topSh: "#e45e98", dress: "#ffa2c8", dressSh: "#ec74aa", frill: "#ffe2ef", shoes: "#ff5c95" };
  const MY_BLACK = { top: "#2e2636", topSh: "#17121c", dress: "#342b3d", dressSh: "#1b1521", frill: "#5c4b68", shoes: "#1e1824" };

  // ---------- tư thế (góc khớp; 0 = thẳng xuống, dương = đưa ra trước) ----------
  function pose(state, t, phase) {
    const p = { thF: 0.05, knF: 0.05, thB: -0.05, knB: 0.05, upF: 0.15, foF: 0.3, upB: -0.12, foB: 0.25, bob: 0 };
    switch (state) {
      case "run": {
        const leg = q => ({ th: 0.7 * Math.sin(q), kn: 0.2 + 1.1 * Math.max(0, Math.cos(q)) });
        const a = leg(phase), b = leg(phase + Math.PI);
        Object.assign(p, { thF: a.th, knF: a.kn, thB: b.th, knB: b.kn, upF: -0.8 * Math.sin(phase), foF: 0.9, upB: 0.8 * Math.sin(phase), foB: 0.9,
          bob: Math.abs(Math.sin(phase)) > 0.7 ? -1 : 0 });
        break;
      }
      case "jump": Object.assign(p, { thF: 1.1, knF: 1.4, thB: -0.3, knB: 0.5, upF: 2.5, foF: 0.3, upB: -1.1, foB: 0.4 }); break;
      case "fall": Object.assign(p, { thF: 0.4, knF: 0.5, thB: -0.25, knB: 0.3, upF: 1.7, foF: 0.3, upB: -1.4, foB: 0.3 }); break;
      case "wave": Object.assign(p, { upF: 2.7, foF: 0.4 + Math.sin(t * 9) * 0.5 }); break;
      case "shoot": Object.assign(p, { upF: 1.57, foF: 0, upB: -0.4, foB: 0.5 }); break;
      case "cheer": {
        const hop = Math.abs(Math.sin(t * 7));
        Object.assign(p, { upF: 2.75 + Math.sin(t * 14) * 0.15, foF: 0.2, upB: -2.75, foB: -0.2, thF: hop * 0.4, knF: hop * 0.8, thB: -hop * 0.1, knB: hop * 0.8,
          bob: -Math.round(hop * 4) });
        break;
      }
      default: p.bob = Math.sin(t * 2.4) > 0.6 ? -1 : 0; p.upF += Math.sin(t * 2.4) * 0.05;
    }
    return p;
  }

  // ---------- dựng lưới điểm ảnh ----------
  function build(who, o) {
    const G = Array.from({ length: H }, () => new Array(W).fill(null));
    let clipX = -1;                                              // vẽ tay xa: bỏ phần bị thân che (x < clipX)
    const set = (x, y, c) => { x = Math.round(x); y = Math.round(y) + OY; if (x < clipX) return; if (x >= 0 && x < W && y >= 0 && y < H) G[y][x] = c; };
    const span = (y, x0, x1, c) => { for (let x = Math.round(x0); x <= Math.round(x1); x++) set(x, y, c); };
    const rect = (x, y, w, h, c) => { for (let j = 0; j < h; j++) span(y + j, x, x + w - 1, c); };
    const ell = (cx, cy, rx, ry, c, keep) => {
      for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
        for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
          const dx = (x - cx) / rx, dy = (y - cy) / ry;
          if (dx * dx + dy * dy <= 1 && (!keep || keep(x, y))) set(x, y, c);
        }
    };
    const line = (x0, y0, x1, y1, c, th = 2) => {
      const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 2) + 1;
      for (let i = 0; i <= n; i++) {
        const x = Math.floor(x0 + (x1 - x0) * i / n), y = Math.floor(y0 + (y1 - y0) * i / n);
        set(x, y, c); if (th >= 2) set(x + 1, y, c); if (th >= 3) { set(x, y + 1, c); set(x + 1, y + 1, c); }
      }
    };
    const end = (x, y, a, len) => [x + Math.sin(a) * len, y + Math.cos(a) * len];

    const p = pose(o.state, o.t, o.phase);
    const b = p.bob, U = y => y + b;
    const blink = ((o.t + (who === "mycay" ? 0 : 1.7)) % 3.6) < 0.12;
    const happy = o.state === "cheer";

    // tay: vai → khuỷu → bàn tay
    const arm = (sx, a1, a2, sleeve, hand, extra, len = 4) => {
      const [ex, ey] = end(sx, U(19), a1, len), [hx, hy] = end(ex, ey, a1 + a2, len);
      line(sx, U(19), ex, ey, sleeve); line(ex, ey, hx, hy, extra || sleeve);
      set(hx, hy, hand); set(hx + 1, hy, hand);
    };
    // mắt 2 điểm ảnh: hàng mi + tròng (có điểm sáng)
    const eye = (x, y, iris, wing) => {
      if (blink || happy) { set(x, y + 1, OUTLINE); set(x + 1, y + 1, OUTLINE); return; }
      set(x, y, OUTLINE); set(x + 1, y, OUTLINE);
      set(x, y + 1, COL.pupil); set(x + 1, y + 1, COL.white);
      set(x, y + 2, iris); set(x + 1, y + 2, iris);
      if (wing) set(x + 2, y - 1, OUTLINE);
    };

    if (who === "mycay") {
      const c = o.powered ? { ...MY, ...MY_BLACK } : MY;
      const sway = o.state === "run" ? -1 : 0;
      // tóc dài phía sau (phồng, gợn sóng)
      ell(13, U(8.5), 7, 6.5, c.hair);
      for (let y = 9; y <= 28; y++) {
        const wav = (y % 5) < 2 ? 1 : 0, sw = y > 20 ? sway : 0;
        span(U(y), 6 - wav - (y > 14 ? 1 : 0) + sw, 20 + wav - (y > 25 ? 1 : 0) + sw, c.hair);
      }
      for (let x = 5; x <= 21; x++) if ((x * 7) % 3 === 0) set(x + sway, U(28), null);   // ngọn tóc so le
      for (let y = 13; y <= 26; y += 3) { set(7 + (y > 20 ? sway : 0), U(y), c.hairHi); set(19 + (y > 20 ? sway : 0), U(y + 1), c.hairHi); }
      // tay sau (vai phía mặt đang nhìn, bị thân che một phần)
      const shoot = o.state === "shoot";
      const air = o.state === "jump" || o.state === "fall";
      // giày (thấy dưới váy)
      for (const [hx, th, kn] of [[12, p.thB, p.knB], [15, p.thF, p.knF]]) {
        const [kx, ky] = end(hx, U(26), th, 6.5), [fx, fy] = end(kx, ky, th - kn, 6.5);
        const x = Math.max(9, Math.min(18, fx)), y = Math.min(39, fy);
        if (y >= 37) { set(x, y, c.shoes); set(x + 1, y, c.shoes); }
      }
      // váy xoè
      const sk = Math.round((p.thF - p.thB) * 1.2) + (happy ? Math.round(Math.sin(o.t * 14)) : 0);
      const flare = o.state === "jump" || o.state === "fall" ? 1.5 : 0;
      for (let y = 25; y <= 38; y++) {
        const k = (y - 25) / 13, cx = 13.5 + sk * k, hw = 3.5 + (6 + flare) * k;
        span(U(y), cx - hw, cx + hw, c.dress);
        for (let x = Math.round(cx - hw); x <= Math.round(cx + hw); x++) {
          if (x > cx + hw * 0.35) set(x, U(y), c.dressSh);
          else if (y > 28 && (x - Math.round(cx)) % 4 === 0) set(x, U(y), c.dressSh);
        }
        if (y === 38) for (let x = Math.round(cx - hw); x <= Math.round(cx + hw); x++) if (x % 2 === 0) set(x, U(y), c.frill);
      }
      if (o.powered) for (let i = 0; i < 5; i++) {                   // váy đen lấp lánh
        if (Math.sin(o.t * 4 + i * 2.1) > 0.2) set(10 + ((i * 5) % 8), U(28 + ((i * 3) % 9)), "#ffe9a8");
      }
      // vai trần + thân váy trễ vai
      rect(12, U(16), 3, 2, COL.skin);
      span(U(18), 9, 18, COL.skin);
      set(12, U(17), COL.silver); set(14, U(17), COL.silver);           // dây chuyền bạc
      set(13, U(18), "#4cc38a"); set(13, U(19), "#1f8a55");            // charm tròn ngọc xanh lá
      span(U(19), 9, 18, c.frill);
      for (let y = 20; y <= 23; y++) { span(U(y), 10, 17, c.top); set(16, U(y), c.topSh); set(17, U(y), c.topSh); }
      span(U(24), 10, 17, COL.gold); set(13, U(24), COL.gem);
      // mặt
      const face = { 6: [10, 17], 7: [9, 18], 8: [9, 18], 9: [9, 18], 10: [9, 18], 11: [9, 18], 12: [9, 18], 13: [9, 18], 14: [10, 18], 15: [11, 17], 16: [12, 16] };
      for (const y in face) span(U(+y), face[y][0], face[y][1], COL.skin);
      for (let y = 11; y <= 14; y++) set(9, U(y), COL.skinSh);
      span(U(16), 12, 13, COL.skinSh);
      // lông mày, mắt (kẻ đuôi + lens), má hồng, môi
      set(11, U(8), c.brow); set(12, U(8), c.brow); set(15, U(8), c.brow); set(16, U(8), c.brow); set(17, U(8), c.brow);
      eye(11, U(9), c.iris, false);
      eye(15, U(9), c.iris, true);
      set(10, U(12), COL.blush); set(17, U(12), COL.blush); set(18, U(12), COL.blush);
      set(18, U(11), COL.skinSh);                                     // sống mũi
      if (happy || o.state === "jump") { set(15, U(14), "#a33246"); set(16, U(14), "#a33246"); set(15, U(15), "#ff8fa0"); }
      else { set(15, U(14), c.lip); set(16, U(14), c.lip); }
      // tóc phía trước: mái lệch dày + lọn trước vai
      ell(13, U(6.5), 7, 4.2, c.hair, (x, y) => y <= U(7));
      span(U(7), 7, 15, c.hair);
      span(U(8), 7, 10, c.hair);
      for (let y = 8; y <= 15; y++) { set(7, U(y), c.hair); set(8, U(y), c.hair); }
      for (let y = 8; y <= 19; y++) { set(19, U(y), c.hair); if (y > 9) set(20, U(y), c.hair); }
      span(U(4), 10, 13, c.hairHi); set(9, U(5), c.hairHi); set(14, U(5), c.hairHi);
      // vương miện nhỏ
      span(U(2), 10, 15, COL.gold); set(11, U(1), COL.gold); set(13, U(0), COL.gold); set(13, U(1), COL.gem); set(15, U(1), COL.gold);
      // tay trước (vai phía người xem, vẽ đè lên thân) — trước đây để nhầm bên nên thân trông như quay ngược với mặt
      if (happy) {                                                  // reo mừng: hai tay giơ chữ V ra hai bên, vẽ sau tóc cho khỏi bị che
        const wig = p.upF - 2.75;
        arm(16, 2.2 + wig, 0.3, COL.skin, COL.skin);
        arm(10, -2.2 - wig, -0.3, COL.skin, COL.skin);
      } else if (air) {                                            // nhảy: tay giơ lên · rơi: dang tay ra (như bản cũ), vẽ sau tóc
        arm(16, p.upF, p.foF, COL.skin, COL.skin, null, o.state === "jump" ? 5 : 4);
        arm(10, p.upB, p.foB, COL.skin, COL.skin);
      } else if (shoot) {                                           // bắn: hai tay cùng duỗi ra trước, hai bàn tay chụm lại
        for (let x = 18; x <= 21; x++) { set(x, U(19), COL.skin); set(x, U(20), COL.skinSh); }        // tay xa (viền bóng dưới tách 2 tay)
        line(10, U(19), 14, U(21), COL.skin);                                                          // tay gần vắt qua ngực
        for (let x = 14; x <= 21; x++) { set(x, U(21), COL.skin); set(x, U(22), COL.skinSh); }
        for (const y of [19, 21]) { set(22, U(y), COL.skin); set(23, U(y), COL.skin); }               // hai bàn tay chụm
        for (const y of [20, 22]) { set(22, U(y), COL.skinSh); set(23, U(y), COL.skinSh); }
      } else {
        clipX = 18; arm(18, p.upB, p.foB, COL.skinSh, COL.skinSh); clipX = -1;   // tay xa: chỉ hiện phần thò ra ngoài mép thân
        arm(10, p.upF, p.foF, COL.skin, COL.skin);
      }
      set(9, U(19), c.top); set(10, U(19), c.top);                                   // tay áo bồng
      if (shoot) { set(16, U(19), c.top); set(17, U(19), c.top); set(16, U(20), c.topSh); set(17, U(20), c.topSh); }
      else { set(17, U(19), c.topSh); set(18, U(19), c.topSh); }
    } else {
      const c = NAM;
      // áo choàng bay phía sau
      const fl = o.state === "run" ? 3 + Math.round(Math.sin(o.t * 14)) : ["jump", "fall", "cheer"].includes(o.state) ? 2 : (Math.sin(o.t * 2) > 0 ? 1 : 0);
      for (let y = 18; y <= 36; y++) {
        const k = (y - 18) / 18;
        span(U(y), 9 - (3 + fl) * k, 15 - 2 * k, c.cape);
        set(9 - (3 + fl) * k, U(y), c.capeSh);
      }
      // tóc sau đầu + đuôi mullet dài sau gáy
      ell(11.5, U(6.5), 6, 5, c.hair);
      for (let y = 8; y <= 11; y++) span(U(y), 7, 9, c.hair);            // hai bên ngắn
      for (let y = 12; y <= 14; y++) span(U(y), 7, 10, c.hair);          // đuôi mullet ngắn sau gáy
      set(8, U(15), c.hair); set(9, U(15), c.hair);
      set(8, U(13), c.hairHi);
      // tay sau
      arm(7, p.upB, p.foB, OUTLINE, OUTLINE);                        // viền tay sau cho nổi trên áo choàng
      arm(8, p.upB, p.foB, c.topSh, COL.white);
      // chân: quần trắng + bốt nâu
      for (const [hx, th, kn, dark] of [[11, p.thB, p.knB, true], [15, p.thF, p.knF, false]]) {
        const [kx, ky] = end(hx, U(28), th, 5), [fx, fy] = end(kx, ky, th - kn, 5.5);
        line(hx - 1, U(28), kx - 1, ky, OUTLINE); line(kx - 1, ky, fx - 1, fy, OUTLINE);
        if (dark) { line(hx + 1, U(28), kx + 1, ky, OUTLINE); line(kx + 1, ky, fx + 1, fy, OUTLINE); }   // viền trái mỗi chân để tách khỏi áo choàng / chân kia
        line(hx, U(28), kx, ky, dark ? c.pantsSh : c.pants);
        line(kx, ky, fx, fy, dark ? c.bootsSh : c.boots);
        set(fx + 2, fy + 0.5, dark ? c.bootsSh : c.boots);            // mũi giày
        set(kx, ky, COL.gold);                                         // viền bốt
      }
      // áo hoàng tử
      rect(12, U(16), 3, 2, COL.skin);
      span(U(18), 9, 18, c.top);
      for (let y = 19; y <= 25; y++) { span(U(y), 10, 17, c.top); set(16, U(y), c.topSh); set(17, U(y), c.topSh); }
      span(U(26), 9, 18, c.top); span(U(27), 9, 18, c.topSh);
      set(13, U(17), COL.white); set(14, U(17), COL.white); set(13, U(18), COL.white); set(14, U(18), COL.white);   // cổ áo trắng
      for (let i = 0; i <= 6; i++) { set(10 + i, U(19 + i), c.sash); set(11 + i, U(19 + i), c.sash); }              // dải băng chéo
      set(14, U(21), COL.gold); set(14, U(23), COL.gold);
      span(U(25), 10, 17, COL.gold);                                  // thắt lưng
      span(U(18), 8, 10, COL.gold); span(U(18), 17, 19, COL.gold);    // cầu vai
      set(8, U(19), COL.goldSh); set(10, U(19), COL.goldSh); set(17, U(19), COL.goldSh); set(19, U(19), COL.goldSh);
      // mặt
      const face = { 6: [10, 17], 7: [9, 18], 8: [9, 18], 9: [9, 18], 10: [9, 18], 11: [9, 18], 12: [9, 18], 13: [9, 18], 14: [9, 18], 15: [10, 17], 16: [11, 16] };
      for (const y in face) span(U(+y), face[y][0], face[y][1], COL.skin);
      set(8, U(10), COL.skin); set(8, U(11), COL.skin); set(9, U(11), COL.skinSh);   // tai lộ ra (hai bên cắt ngắn)
      span(U(15), 10, 11, COL.skinSh); set(9, U(13), COL.skinSh);
      // lông mày + mắt (không kính)
      span(U(8), 10, 11, c.hair); span(U(8), 15, 16, c.hair);
      eye(11, U(9), c.iris, false);
      eye(15, U(9), c.iris, false);
      set(18, U(11), COL.skinSh);                                     // sống mũi
      set(18, U(13), c.mole);                                         // nốt ruồi lệ
      if (happy || o.state === "jump") { set(15, U(14), "#a33246"); set(16, U(14), "#a33246"); }
      else { set(15, U(14), c.lip); set(16, U(14), c.lip); }
      // tóc trước: ngôi lệch, mái vuốt chéo một bên, lộ trán (không mái ngố)
      ell(13, U(4.2), 7, 3.8, c.hair, (x, y) => y <= U(5));
      span(U(5), 7, 18, c.hair);
      span(U(6), 7, 9, c.hair); span(U(6), 13, 18, c.hair);           // trán lộ ở bên ngôi
      span(U(7), 7, 8, c.hair); span(U(7), 16, 18, c.hair);           // mái vuốt xuống thái dương
      set(18, U(8), c.hair);
      set(11, U(3), OUTLINE); set(11, U(4), OUTLINE); set(11, U(5), OUTLINE); set(12, U(6), OUTLINE);   // đường ngôi lệch
      span(U(2), 12, 15, c.hairHi); set(13, U(4), c.hairHi); set(14, U(4), c.hairHi); set(15, U(5), c.hairHi); set(16, U(5), c.hairHi); set(17, U(6), c.hairHi);
      set(9, U(3), c.hairHi);
      // vương miện
      span(U(1), 10, 15, COL.gold); set(10, U(0), COL.gold); set(12, U(-1), COL.gold); set(12, U(0), COL.gem); set(15, U(0), COL.gold); set(14, U(0), COL.gold);
      // tay trước
      arm(17, p.upF, p.foF, c.top, COL.white);
    }

    // viền nét quanh dáng người
    const out = G.map(r => r.slice());
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (G[y][x]) continue;
      if ((y > 0 && G[y - 1][x]) || (y < H - 1 && G[y + 1][x]) || (x > 0 && G[y][x - 1]) || (x < W - 1 && G[y][x + 1])) out[y][x] = OUTLINE;
    }
    return out;
  }

  // Vẽ lưới điểm ảnh vào một canvas nhỏ 24x42 (dùng ImageData: nhanh hơn ~1000 lần fillRect)
  const rgbCache = {};
  const rgb = c => rgbCache[c] || (rgbCache[c] = [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]);
  function paint(canvas, grid) {
    const g = canvas.getContext("2d"), img = g.createImageData(W, H), d = img.data;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const c = grid[y][x]; if (!c) continue;
      const [r, gg, b] = rgb(c), i = (y * W + x) * 4;
      d[i] = r; d[i + 1] = gg; d[i + 2] = b; d[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
  }
  function blit(ctx, sprite, x, feetY, size, face) {
    const px = size / (H - OY);
    if (ctx.getTransform) {                           // bám đúng điểm ảnh màn hình: chạy không bị rung viền
      const m = ctx.getTransform();
      if (m.a) { x = (Math.round(m.a * x + m.e) - m.e) / m.a; feetY = (Math.round(m.d * feetY + m.f) - m.f) / m.d; }
    }
    ctx.save();
    ctx.translate(x, feetY);
    ctx.scale(face, 1);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(sprite, -W / 2 * px, -H * px, W * px, H * px);
    ctx.restore();
  }
  const newCanvas = () => { const c = document.createElement("canvas"); c.width = W; c.height = H; return c; };

  // Mỗi nhân vật chỉ dựng lại hình ~15 lần/giây (đủ mượt cho pixel art), các khung hình giữa dùng lại
  const FRAME = 1 / 15;
  const live = {};
  function draw(ctx, who, x, feetY, opt = {}) {
    const o = { face: 1, state: "idle", t: 0, size: 56, powered: false, ...opt };
    if (o.phase === undefined) o.phase = o.t * 12;
    ctx.fillStyle = "rgba(120,40,70,.18)";                             // bóng dưới chân
    ctx.beginPath(); ctx.ellipse(x, feetY, o.size * 0.17, o.size * 0.04, 0, 0, Math.PI * 2); ctx.fill();
    let sprite;
    if (o.still) { sprite = newCanvas(); paint(sprite, build(who, o)); }
    else {
      const key = o.state + "|" + o.powered;
      const m = live[who] || (live[who] = { canvas: newCanvas(), key: null, t: -1 });
      if (m.key !== key || Math.abs(o.t - m.t) >= FRAME) { paint(m.canvas, build(who, o)); m.key = key; m.t = o.t; }
      sprite = m.canvas;
    }
    blit(ctx, sprite, x, feetY + o.size / 40, o.size, o.face);
  }

  function portrait(who, px, state = "idle", face = 1, powered = false) {
    const c = document.createElement("canvas");
    const d = devicePixelRatio || 1;
    const w = px * 0.7;
    c.width = w * d; c.height = px * d;
    const g = c.getContext("2d");
    g.scale(d, d);
    draw(g, who, w / 2, px * 0.93, { size: px * 0.82, state, face, t: state === "cheer" ? 0 : 0.6, phase: 1.2, powered, still: true });
    return `<img class="char-portrait" src="${c.toDataURL()}" style="width:${w}px;height:${px}px;image-rendering:pixelated" alt="">`;
  }

  return { draw, portrait };
})();
