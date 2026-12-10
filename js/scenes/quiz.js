window.Scenes = window.Scenes || [];

Scenes.push({
  name: "quiz",
  landscape: true,
  init(root, cfg, done) {
    const TEASE = ["Sai rồi nha 😤", "Hong phải đâu 🙅", "Nghĩ kỹ lại coi 🤔", "Quên rồi hả? 😢", "Chọn lại đi mà 😝"];
    const qs = cfg.quiz;
    let i = 0;

    root.innerHTML = `
      <h2>Màn 2: Hiểu nhau không?</h2>
      <p class="hint qnum"></p>
      <div class="card">
        <div class="quiz-q"></div>
        <div class="quiz-opts"></div>
        <div class="sweet"></div>
      </div>
      <div class="next-slot" style="min-height:52px"></div>
    `;
    const qEl = root.querySelector(".quiz-q");
    const opts = root.querySelector(".quiz-opts");
    const sweet = root.querySelector(".sweet");
    const num = root.querySelector(".qnum");
    const slot = root.querySelector(".next-slot");

    function render() {
      const q = qs[i];
      num.textContent = `Câu ${i + 1}/${qs.length}`;
      qEl.textContent = Utils.t(q.q);
      sweet.textContent = "";
      slot.innerHTML = "";
      opts.innerHTML = "";
      let solved = false;
      const shownAt = Date.now();          // chạm đôi vào "Câu tiếp" không được chọn luôn đáp án của câu mới
      q.options.forEach((o, idx) => {
        const b = Utils.el("button", "", Utils.t(o));
        b.onclick = () => {
          if (solved || Date.now() - shownAt < 300) return;
          if (idx === q.answer) {
            solved = true;
            b.classList.add("right");
            const r = b.getBoundingClientRect();
            FX.burstAt(r.left + r.width / 2, r.top, "💖", 10);
            sweet.textContent = Utils.t(q.sweet || "Đúng rồi! 💯");
            const last = i === qs.length - 1;
            const nb = Utils.el("button", "btn pulse", last ? "Qua màn ➜" : "Câu tiếp ➜");
            nb.onclick = () => { if (last) done(); else { i++; render(); } };
            slot.appendChild(nb);
            nb.scrollIntoView({ block: "nearest", behavior: "smooth" });
          } else {
            b.classList.remove("wrong");
            void b.offsetWidth; // chạy lại animation rung
            b.classList.add("wrong");
            Utils.toast(TEASE[Math.floor(Math.random() * TEASE.length)]);
          }
        };
        opts.appendChild(b);
      });
    }
    render();
  }
});
