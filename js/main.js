const App = (() => {
  const stage = document.getElementById("stage");
  const progress = document.getElementById("progress");
  const musicBtn = document.getElementById("music-btn");

  // ---------- nhạc: mp3 trong máy, dự phòng YouTube ----------
  function stopUnlock() { ["click", "touchend", "keydown"].forEach(ev => document.removeEventListener(ev, onFirstTapRef, true)); }
  let onFirstTapRef = null;
  let musicOn = false;
  let mode = "audio";          // "audio" | "youtube" | "none"
  let ytPlayer = null, ytReady = false, wantPlay = false;

  const audio = new Audio(CONFIG.music);
  audio.loop = true;
  audio.addEventListener("error", () => {
    if (CONFIG.youtubeId) { mode = "youtube"; loadYouTube(); }
    else { mode = "none"; musicBtn.style.display = "none"; }
  });

  function loadYouTube() {
    const holder = Utils.el("div");
    holder.id = "yt-holder";
    holder.style.cssText = "position:fixed;left:-9999px;top:0;width:200px;height:200px;";
    holder.appendChild(Utils.el("div")).id = "yt-player";
    document.body.appendChild(holder);
    window.onYouTubeIframeAPIReady = () => {
      ytPlayer = new YT.Player("yt-player", {
        width: 200, height: 200, videoId: CONFIG.youtubeId,
        playerVars: { start: CONFIG.youtubeStart || 0, playsinline: 1, controls: 0, loop: 1, playlist: CONFIG.youtubeId },
        events: {
          onReady: () => { ytReady = true; if (wantPlay) ytPlayer.playVideo(); },
          onError: () => { mode = "none"; musicOn = false; musicBtn.style.display = "none"; }
        }
      });
    };
    const s = document.createElement("script");
    s.src = "https://www.youtube.com/iframe_api";
    s.onerror = () => { mode = "none"; musicBtn.style.display = "none"; };
    document.head.appendChild(s);
  }

  function setMusic(on) {
    musicOn = on;
    wantPlay = on;
    if (mode === "audio") {
      if (on) audio.play().then(stopUnlock).catch(() => { musicOn = false; updateBtn(); });
      else audio.pause();
    } else if (mode === "youtube" && ytReady) {
      on ? ytPlayer.playVideo() : ytPlayer.pauseVideo();
    }
    updateBtn();
  }
  function updateBtn() { musicBtn.innerHTML = musicOn ? Icons.soundOn : Icons.soundOff; musicBtn.classList.toggle("on", musicOn); }
  updateBtn();
  musicBtn.onclick = () => { stopUnlock(); setMusic(!musicOn); };   // người chơi tự chọn thì thôi tự bật nhạc

  // ---------- thanh tiến trình ----------
  Scenes.forEach(() => progress.appendChild(Utils.el("span", "", "❤️")));
  function markProgress(n) {
    [...progress.children].forEach((s, k) => s.classList.toggle("on", k < n));
  }

  // ---------- chạy màn ----------
  let current = -1, nav = 0;
  async function goTo(i) {
    const tok = ++nav;                          // bấm liên tiếp: chỉ lần chuyển màn cuối cùng có hiệu lực
    stage.querySelectorAll(".scene:not(.leaving)").forEach(old => old.classList.add("leaving"));
    if (stage.querySelector(".scene")) await Utils.wait(450);
    if (tok !== nav) return;
    stage.querySelectorAll(".scene.leaving").forEach(old => old.remove());
    current = i;
    checkOrientation();
    const scene = Utils.el("section", "scene");
    stage.appendChild(scene);
    let finished = false;
    saveProgress(i);
    Scenes[i].init(scene, CONFIG, () => {
      if (finished) return;
      finished = true;
      markProgress(i + 1);
      if (i + 1 < Scenes.length) goTo(i + 1);
    });
  }

  // ---------- bắt buộc xoay ngang trên điện thoại ở các màn trò chơi ----------
  const rotateEl = document.getElementById("rotate");
  const isTouch = matchMedia("(pointer: coarse)").matches;
  function checkOrientation() {
    const scene = Scenes[current];
    const portrait = innerHeight > innerWidth;
    const small = Math.min(innerWidth, innerHeight) < 600;   // iPad dọc vẫn đủ rộng để chơi
    const block = isTouch && small && portrait && !!(scene && scene.landscape);
    GameState.blocked = block;
    rotateEl.classList.toggle("show", block);
  }
  addEventListener("resize", checkOrientation);
  addEventListener("orientationchange", () => setTimeout(checkOrientation, 200));

  // Toàn màn hình + khoá xoay ngang (Android Chrome hỗ trợ; iPhone thì người dùng tự xoay)
  const fsBtn = document.getElementById("fs-btn");
  const canFs = !!(document.fullscreenEnabled && document.documentElement.requestFullscreen);
  if (!canFs) fsBtn.style.display = "none";
  async function goFullscreenLandscape() {
    try {
      if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
      if (screen.orientation && screen.orientation.lock) await screen.orientation.lock("landscape");
    } catch (e) { /* không hỗ trợ thì thôi */ }
    setTimeout(checkOrientation, 300);
  }
  const updateFsBtn = () => { fsBtn.innerHTML = document.fullscreenElement ? Icons.shrink : Icons.expand; };
  updateFsBtn(); document.addEventListener("fullscreenchange", updateFsBtn);
  fsBtn.onclick = () => document.fullscreenElement ? document.exitFullscreen() : goFullscreenLandscape();
  const rotateFs = document.getElementById("rotate-fs");
  if (!canFs) rotateFs.style.display = "none";
  rotateFs.onclick = goFullscreenLandscape;

  // ---------- web app: đăng ký service worker + nút cài app ----------
  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
  }
  const installBtn = document.getElementById("install-btn");
  const installTip = document.getElementById("install-tip");
  const standalone = matchMedia("(display-mode: standalone), (display-mode: fullscreen)").matches || navigator.standalone;
  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  installBtn.innerHTML = Icons.install;
  let deferredPrompt = null;
  addEventListener("beforeinstallprompt", e => { e.preventDefault(); deferredPrompt = e; installBtn.hidden = false; });
  addEventListener("appinstalled", () => { installBtn.hidden = true; deferredPrompt = null; });
  if (!standalone && isIOS) installBtn.hidden = false;      // iPhone không có nút cài tự động, chỉ hướng dẫn
  installBtn.onclick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      await deferredPrompt.userChoice.catch(() => {});
      deferredPrompt = null; installBtn.hidden = true;
    } else {
      document.getElementById("install-tip-text").innerHTML = isIOS
        ? "Mở bằng <b>Safari</b>, bấm nút <b>Chia sẻ</b> ⬆️ rồi chọn <b>Thêm vào MH chính</b> ➕"
        : "Mở menu ⋮ của trình duyệt rồi chọn <b>Cài đặt ứng dụng</b> hoặc <b>Thêm vào màn hình chính</b>";
      installTip.hidden = false;
    }
  };
  document.getElementById("install-tip-ok").onclick = () => { installTip.hidden = true; };

  // ---------- menu chọn màn (cạnh nút loa): nhảy tới bất kỳ phần nào, kể cả phần không phải màn chơi ----------
  const LEVELS = {
    intro:       ["💌", "Mở đầu", "Phong thư nhỏ"],
    catchHearts: ["🧺", (CONFIG.catchHearts && CONFIG.catchHearts.title) || "Màn 1: Hứng anh", "Hứng tim trong 30 giây"],
    quiz:        ["💭", "Màn 2: Hiểu nhau không?", "Đố vui về hai đứa"],
    memories:    ["🖼️", "Màn 3: Hộp kỷ niệm", "Lật thẻ tìm cặp ảnh"],
    puzzle:      ["🧩", "Màn 4: Ghép hình", "Ghép lại bức ảnh"],
    rescue:      ["🏰", "Màn 5: Giải cứu hoàng tử", "Vượt ải, hạ Rồng Chia Ly"],
    confess:     ["💖", "Bất ngờ cuối cùng", "Điều anh muốn nói"]
  };
  const levelsBtn = document.getElementById("levels-btn");
  const levelsEl = document.getElementById("levels");
  const levelsList = levelsEl.querySelector(".levels-list");
  levelsBtn.innerHTML = Icons.levels;
  function openLevels() {
    const reached = Math.max(loadProgress(), current);
    levelsList.innerHTML = "";
    Scenes.forEach((sc, i) => {
      const [ic, title, sub] = LEVELS[sc.name] || ["❤️", "Phần " + (i + 1), ""];
      const b = Utils.el("button", "level" + (i === current ? " current" : "") + (i < reached ? " done" : ""),
        `<span class="lv-ic">${ic}</span><span class="lv-t"><b>${Utils.t(title)}</b><small>${i === current ? "Đang chơi" : Utils.t(sub)}</small></span><span class="lv-ok">${i < reached ? "✓" : ""}</span>`);
      b.onclick = () => { closeLevels(); if (i !== current) { markProgress(i); goTo(i); } };
      levelsList.appendChild(b);
    });
    const rs = Utils.el("button", "level restart", `<span class="lv-ic">${Icons.replay}</span><span class="lv-t"><b>Chơi lại từ đầu</b><small>Về phong thư, xoá tiến trình</small></span>`);
    rs.onclick = () => { closeLevels(); restart(); };
    levelsList.appendChild(rs);
    levelsEl.hidden = false;
    GameState.menuOpen = true;
    dispatchEvent(new Event("blur"));                 // màn đang chơi thả hết nút đang giữ
  }
  function closeLevels() { levelsEl.hidden = true; GameState.menuOpen = false; }
  levelsBtn.onclick = () => levelsEl.hidden ? openLevels() : closeLevels();
  levelsEl.querySelector(".levels-x").onclick = closeLevels;
  levelsEl.onclick = e => { if (e.target === levelsEl) closeLevels(); };     // chạm ra ngoài thì đóng
  addEventListener("keydown", e => { if (e.key === "Escape" && !levelsEl.hidden) closeLevels(); });

  // ---------- lưu tiến trình (tải lại trang vẫn ở màn đang chơi) ----------
  const SAVE_KEY = "love-journey-progress";
  function saveProgress(i) { try { localStorage.setItem(SAVE_KEY, String(i)); } catch (e) {} }
  function loadProgress() { try { return parseInt(localStorage.getItem(SAVE_KEY)) || 0; } catch (e) { return 0; } }
  function restart() {
    saveProgress(0); markProgress(0); GameState.setDeaths(0);
    if (location.hash) history.replaceState(null, "", location.pathname + location.search);   // bỏ #manN để tải lại không nhảy về màn cũ
    goTo(0);
  }

  // #manN trên địa chỉ để nhảy tới màn khi test (vd #man5), không có thì lấy màn đã lưu
  const hashN = parseInt((location.hash.match(/\d+/) || [])[0]);
  const start = Math.min(Math.max(isNaN(hashN) ? loadProgress() : hashN, 0), Scenes.length - 1);
  markProgress(start);
  FX.startBackgroundHearts();
  goTo(start);
  addEventListener("hashchange", () => {
    const n = parseInt((location.hash.match(/\d+/) || [])[0]);
    if (!isNaN(n) && n < Scenes.length) { markProgress(n); goTo(n); }
  });

  // Vào giữa chừng thì không có phong thư: lần chạm đầu tiên sẽ bật nhạc.
  // Dùng click/touchend/keydown (trên điện thoại pointerdown không được tính là thao tác cho phép phát nhạc);
  // chỉ gỡ khi nhạc đã phát thật, chạm hụt thì lần sau thử lại.
  const startMusic = () => { if (!musicOn && mode !== "none") setMusic(true); };
  const onFirstTap = e => {
    if (musicBtn.contains(e.target)) return;
    if (musicOn || mode === "none") return stopUnlock();
    startMusic();
  };
  onFirstTapRef = onFirstTap;
  ["click", "touchend", "keydown"].forEach(ev => document.addEventListener(ev, onFirstTap, true));

  // ẩn app / khoá máy thì tạm dừng nhạc, quay lại thì phát tiếp
  let pausedByHide = false;
  document.addEventListener("visibilitychange", () => {
    if (mode !== "audio") return;
    if (document.hidden) { if (musicOn && !audio.paused) { audio.pause(); pausedByHide = true; } }
    else if (pausedByHide) { pausedByHide = false; if (musicOn) audio.play().catch(() => {}); }
  });

  return { startMusic, restart };
})();
