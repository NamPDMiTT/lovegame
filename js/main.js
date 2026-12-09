const App = (() => {
  const stage = document.getElementById("stage");
  const progress = document.getElementById("progress");
  const musicBtn = document.getElementById("music-btn");

  // ---------- nhạc: mp3 trong máy, dự phòng YouTube ----------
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
      if (on) audio.play().catch(() => { musicOn = false; updateBtn(); });
      else audio.pause();
    } else if (mode === "youtube" && ytReady) {
      on ? ytPlayer.playVideo() : ytPlayer.pauseVideo();
    }
    updateBtn();
  }
  function updateBtn() { musicBtn.textContent = musicOn ? "🔊" : "🔇"; }
  musicBtn.onclick = () => setMusic(!musicOn);

  // ---------- thanh tiến trình ----------
  Scenes.forEach(() => progress.appendChild(Utils.el("span", "", "❤️")));
  function markProgress(n) {
    [...progress.children].forEach((s, k) => s.classList.toggle("on", k < n));
  }

  // ---------- chạy màn ----------
  let current = -1;
  async function goTo(i) {
    const old = stage.querySelector(".scene");
    if (old) {
      old.classList.add("leaving");
      await Utils.wait(450);
      old.remove();
    }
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
    const block = isTouch && portrait && !!(scene && scene.landscape);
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
  fsBtn.onclick = () => document.fullscreenElement ? document.exitFullscreen() : goFullscreenLandscape();
  const rotateFs = document.getElementById("rotate-fs");
  if (!canFs) rotateFs.style.display = "none";
  rotateFs.onclick = goFullscreenLandscape;

  // ---------- lưu tiến trình (tải lại trang vẫn ở màn đang chơi) ----------
  const SAVE_KEY = "love-journey-progress";
  function saveProgress(i) { try { localStorage.setItem(SAVE_KEY, String(i)); } catch (e) {} }
  function loadProgress() { try { return parseInt(localStorage.getItem(SAVE_KEY)) || 0; } catch (e) { return 0; } }
  function restart() { saveProgress(0); markProgress(0); goTo(0); }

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

  // Vào giữa chừng thì không có phong thư: lần chạm đầu tiên sẽ bật nhạc
  const startMusic = () => { if (!musicOn && mode !== "none") setMusic(true); };
  document.addEventListener("pointerdown", function once(e) {
    if (e.target === musicBtn) return;
    document.removeEventListener("pointerdown", once);
    startMusic();
  });

  return { startMusic, restart };
})();
