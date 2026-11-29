// The portfolio's motion for the Streamlit page: boot screen, camcorder layer, scramble headings,
// rolling numbers, scroll reveals. streamlit_app.py injects this into the page itself (not the
// component frame), so its observers survive Streamlit rebuilding the frame on reruns.
(function () {
  const win = window;
  const doc = document;
  const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*+<>/";

  function scramble(el) {
    const text = el.dataset.scrText || el.textContent;
    if (!text.trim() || el.dataset.scrDone === text) return;
    el.dataset.scrText = text;
    el.dataset.scrDone = text;
    const node = Array.from(el.childNodes).find((n) => n.nodeType === 3 && n.textContent.trim()) || el;
    let frame = 0;
    const timer = win.setInterval(() => {
      frame += 1;
      node.textContent = Array.from(text, (ch, i) =>
        ch === " " || frame > 6 + i * 1.4 ? ch : GLYPHS[Math.floor(Math.random() * GLYPHS.length)]).join("");
      if (frame > 6 + text.length * 1.4) { node.textContent = text; win.clearInterval(timer); }
    }, 34);
  }

  // counts the real metric value up from zero, keeping its format ("7/11" rolls both numbers)
  function roll(el) {
    const text = el.textContent;
    // while rolling, the text is mid-count; the mutations that causes must not restart it
    if (el.dataset.rolling || el.dataset.rolled === text || !/\d/.test(text)) return;
    el.dataset.rolled = text;
    el.dataset.rolling = "1";
    const start = win.performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - start) / 900);
      const ease = 1 - Math.pow(1 - t, 3);
      el.textContent = text.replace(/\d+/g, (n) => String(Math.round(Number(n) * ease)));
      if (t < 1) return win.requestAnimationFrame(step);
      el.textContent = text;
      delete el.dataset.rolling;
    };
    win.requestAnimationFrame(step);
  }

  if (!win.__forgeFx) {
    win.__forgeFx = true;
    const layer = doc.createElement("div");
    layer.innerHTML = '<div class="floor" aria-hidden="true"></div>' +
      '<div class="crt" aria-hidden="true"><div class="crt-grain"></div><div class="crt-band"></div></div>';
    while (layer.firstChild) doc.body.appendChild(layer.firstChild);

    let booted = false;
    try { booted = win.sessionStorage.getItem("forgeai-booted") === "1"; } catch (e) { /* storage blocked: boot again */ }
    if (!booted) {
      const boot = doc.createElement("div");
      boot.className = "boot";
      boot.setAttribute("aria-hidden", "true");
      boot.innerHTML = "<div><b>ForgeAI</b><small>BOOTING THE FORGE LINE _</small><i></i></div>";
      doc.body.appendChild(boot);
      scramble(boot.querySelector("b"));
      const began = win.performance.now();
      doc.fonts.ready.then(() => win.setTimeout(() => {
        boot.classList.add("fading");
        try { win.sessionStorage.setItem("forgeai-booted", "1"); } catch (e) { /* ignore */ }
        win.setTimeout(() => boot.remove(), 600);
      }, Math.max(0, 1100 - (win.performance.now() - began))));
    }

    const seen = new win.IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("in"); seen.unobserve(e.target); }
    }), { threshold: 0, rootMargin: "0px 0px -8% 0px" }); // any sliver counts, so tall blocks still reveal

    const sweep = () => {
      doc.querySelectorAll('[data-testid="stMain"] h1, [data-testid="stMain"] h2, [data-testid="stMain"] h3').forEach(scramble);
      doc.querySelectorAll('[data-testid="stMetricValue"] div, [data-testid="stMetricValue"]:not(:has(div))').forEach(roll);
      doc.querySelectorAll('[data-testid="stMain"] [data-testid="stElementContainer"]:not(.reveal)').forEach((el) => {
        // chat messages appear in a scrolling box as they arrive; hiding them until scrolled would hide answers
        if (el.closest('[data-testid="stChatMessage"], [data-testid="stVerticalBlockBorderWrapper"]')) return;
        el.classList.add("reveal");
        seen.observe(el);
      });
    };
    new win.MutationObserver(sweep).observe(doc.body, { childList: true, subtree: true });
    sweep();
  }
})();
