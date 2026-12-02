(() => {
  "use strict";

  const deck = document.querySelector("#deck");
  const slides = [...deck.querySelectorAll(".slide")];
  const script = document.querySelector("#script");
  const reading = window.matchMedia("(max-width: 700px) and (orientation: portrait)");
  const previous = document.querySelector("#previous");
  const next = document.querySelector("#next");
  const counter = document.querySelector("#counter");
  const notes = document.querySelector("#notes");
  const fullscreen = document.querySelector("#fullscreen");
  let current = 0;

  function fromHash() {
    const match = location.hash.match(/^#(?:(?:slide|note)-)?(\d+)$/);
    return match ? Math.min(slides.length, Math.max(1, Number(match[1]))) - 1 : 0;
  }

  if (new URLSearchParams(location.search).has("notes")) {
    document.body.classList.add("script-view");
    deck.hidden = true;
    script.hidden = false;
    for (const [index, slide] of slides.entries()) {
      const note = slide.querySelector(".speaker-note");
      const section = document.createElement("section");
      section.id = `note-${index + 1}`;
      section.className = "script-section";
      const time = document.createElement("p");
      time.className = "script-time";
      time.textContent = `${index + 1} / ${slides.length} · ${note.dataset.start}–${note.dataset.end}`;
      const title = document.createElement("h2");
      title.textContent = [...slide.querySelector("h1, h2").childNodes]
        .map(node => node.nodeName === "BR" ? " " : node.textContent).join("").trim();
      section.append(time, title, note.content.cloneNode(true));
      script.append(section);
    }
    document.title = "Speaker notes · Taiwan’s digital ID wallet · Metagov";
    if (location.hash) {
      requestAnimationFrame(() => document.querySelector(`#note-${fromHash() + 1}`).scrollIntoView());
    }
    return;
  }

  function show(index, scroll = true) {
    current = Math.min(slides.length - 1, Math.max(0, index));
    slides.forEach((slide, i) => {
      slide.classList.toggle("active", i === current);
      slide.inert = !reading.matches && i !== current;
      slide.setAttribute("aria-hidden", String(slide.inert));
    });
    counter.value = `${current + 1} / ${slides.length}`;
    previous.disabled = current === 0;
    next.disabled = current === slides.length - 1;
    notes.href = `?notes=1#note-${current + 1}`;
    history.replaceState(null, "", `#${current + 1}`);
    if (reading.matches && scroll) slides[current].scrollIntoView({ block: "start" });
  }

  function layout(index) {
    document.body.classList.toggle("reading", reading.matches);
    document.body.classList.toggle("presenting", !reading.matches);
    show(index);
  }

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch { /* Some embedded browsers do not offer fullscreen. */ }
  }

  previous.addEventListener("click", () => show(current - 1));
  next.addEventListener("click", () => show(current + 1));
  fullscreen.hidden = !document.fullscreenEnabled;
  fullscreen.addEventListener("click", toggleFullscreen);
  document.addEventListener("fullscreenchange", () => {
    fullscreen.textContent = document.fullscreenElement ? "Exit fullscreen" : "Fullscreen";
  });
  window.addEventListener("keydown", event => {
    if (event.altKey || event.metaKey || event.ctrlKey || event.shiftKey) return;
    if (event.key === " " && event.target.closest("button, a")) return;
    switch (event.key.toLowerCase()) {
      case "arrowright": case "pagedown": case " ":
        event.preventDefault(); show(current + 1); break;
      case "arrowleft": case "pageup":
        event.preventDefault(); show(current - 1); break;
      case "home": event.preventDefault(); show(0); break;
      case "end": event.preventDefault(); show(slides.length - 1); break;
      case "f": if (!fullscreen.hidden) toggleFullscreen(); break;
      case "n": notes.click(); break;
    }
  });

  let touch;
  deck.addEventListener("touchstart", event => {
    touch = event.changedTouches[0];
  }, { passive: true });
  deck.addEventListener("touchend", event => {
    if (!touch || reading.matches) return;
    const dx = event.changedTouches[0].clientX - touch.clientX;
    const dy = event.changedTouches[0].clientY - touch.clientY;
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.4) show(current + (dx < 0 ? 1 : -1));
    touch = null;
  }, { passive: true });

  let scrollQueued = false;
  window.addEventListener("scroll", () => {
    if (!reading.matches || scrollQueued) return;
    scrollQueued = true;
    requestAnimationFrame(() => {
      scrollQueued = false;
      if (!reading.matches) return;
      const atEnd = window.scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
      const index = atEnd ? slides.length - 1 : slides.findIndex(s => s.getBoundingClientRect().bottom > innerHeight * .28);
      if (index >= 0 && index !== current) show(index, false);
    });
  }, { passive: true });
  reading.addEventListener("change", () => layout(current));
  window.addEventListener("hashchange", () => show(fromHash()));
  window.addEventListener("beforeprint", () => {
    document.body.classList.remove("reading");
    slides.forEach(slide => {
      slide.inert = false;
      slide.removeAttribute("aria-hidden");
    });
  });
  window.addEventListener("afterprint", () => layout(current));
  layout(fromHash());
})();
