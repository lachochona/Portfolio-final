// ============ Carmen Valverde — Portfolio ============
const CONTACT_EMAIL = "c.valverdeart@gmail.com";

document.getElementById("year").textContent = new Date().getFullYear();

// --- Infinite loops (marquee + strip): fill the screen, then duplicate so it never ends ---
function makeLoop(track, pxPerSecond) {
  const base = track.innerHTML;
  let half = base;
  track.innerHTML = half;
  // repeat the content until one half is wider than the widest likely screen
  while (track.scrollWidth < Math.max(window.innerWidth, 1600) * 1.2) {
    half += base;
    track.innerHTML = half;
  }
  const halfWidth = track.scrollWidth;
  track.innerHTML = half + half;
  track.style.animationDuration = `${halfWidth / pxPerSecond}s`;
}
makeLoop(document.querySelector(".strip-track"), 50);

// --- Sliders with arrows ---
document.querySelectorAll(".slider").forEach((slider) => {
  const track = slider.querySelector(".slider-track");
  const prev = slider.querySelector(".prev");
  const next = slider.querySelector(".next");
  const step = () => track.clientWidth * 0.7;
  const update = () => {
    prev.disabled = track.scrollLeft <= 4;
    next.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 4;
  };
  prev.addEventListener("click", () => track.scrollBy({ left: -step(), behavior: "smooth" }));
  next.addEventListener("click", () => track.scrollBy({ left: step(), behavior: "smooth" }));
  track.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update);
  track.querySelectorAll("img, video").forEach((m) =>
    m.addEventListener(m.tagName === "IMG" ? "load" : "loadedmetadata", update)
  );
  update();
});

// --- Autoplay muted videos only while visible ---
const videoObserver = new IntersectionObserver((entries) => {
  entries.forEach(({ target, isIntersecting }) => {
    if (isIntersecting) target.play().catch(() => {});
    else target.pause();
  });
}, { threshold: 0.25 });
document.querySelectorAll("video.autoplay").forEach((v) => videoObserver.observe(v));

// --- Reveal on scroll ---
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("in"); revealObserver.unobserve(e.target); }
  });
}, { threshold: 0.15 });
document.querySelectorAll(".reveal").forEach((el) => revealObserver.observe(el));

// --- Lightbox ---
const lb = document.getElementById("lightbox");
const lbImg = lb.querySelector("img");
const closeLb = () => { lb.hidden = true; lbImg.src = ""; };
document.querySelectorAll(".slider-track img").forEach((img) => {
  img.addEventListener("click", () => {
    lbImg.src = img.src; lbImg.alt = img.alt; lb.hidden = false;
  });
});
lb.addEventListener("click", closeLb);
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !lb.hidden) closeLb(); });

// --- Contact form (FormSubmit: emails go to CONTACT_EMAIL) ---
const form = document.getElementById("contact-form");
const statusEl = form.querySelector(".form-status");
const sendBtn = form.querySelector(".send");

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (form._honey.value) return; // bot

  let ok = true;
  form.querySelectorAll("[required]").forEach((f) => {
    const valid = f.value.trim() && (f.type !== "email" || /^\S+@\S+\.\S+$/.test(f.value));
    f.classList.toggle("invalid", !valid);
    if (!valid) ok = false;
  });
  if (!ok) { statusEl.textContent = "Revisa los campos marcados, por favor."; return; }

  const data = Object.fromEntries(new FormData(form));
  data._replyto = data.email;
  if (data.asunto) data._subject = `Portfolio: ${data.asunto}`;

  sendBtn.disabled = true;
  statusEl.textContent = "Enviando…";

  // 1) Netlify Forms (cuando la web está publicada en Netlify)
  const sendNetlify = async () => {
    const body = new URLSearchParams(new FormData(form)).toString();
    const res = await fetch("/", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
    });
    if (!res.ok) throw new Error(`Netlify ${res.status}`);
  };
  // 2) FormSubmit como alternativa
  const sendFormSubmit = async () => {
    const res = await fetch(`https://formsubmit.co/ajax/${CONTACT_EMAIL}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(data),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || String(json.success) === "false") throw new Error(json.message || res.statusText);
  };

  try {
    const onNetlify = !["localhost", "127.0.0.1", ""].includes(location.hostname);
    if (onNetlify) {
      try { await sendNetlify(); } catch (e) { console.warn(e); await sendFormSubmit(); }
    } else {
      await sendFormSubmit();
    }
    form.reset();
    statusEl.textContent = "¡Gracias! Tu mensaje se ha enviado. Te responderé pronto.";
  } catch (err) {
    statusEl.innerHTML = `No se ha podido enviar. Escríbeme directamente a <a href="mailto:${CONTACT_EMAIL}" style="text-decoration:underline">${CONTACT_EMAIL}</a>.`;
    console.error(err);
  } finally {
    sendBtn.disabled = false;
  }
});
