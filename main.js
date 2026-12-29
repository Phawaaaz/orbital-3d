import "@fontsource-variable/manrope";
import "./style.css";
import { animate as reveal } from "motion";
import { animate, stagger } from "animejs";
import Lenis from "lenis";
import planets from "./data";
import { select, resize, render, rotate } from "./scene";
const $ = (s) => document.querySelector(s);
const modal = $("dialog"),
  nav = $("nav");
let current = 5,
  target = 5,
  paused = matchMedia("(prefers-reduced-motion: reduce)").matches;
let px = 0,
  py = 0,
  x = 0,
  y = 0,
  travel = 0,
  last = 0,
  drag,
  locked = false;
history.scrollRestoration = "manual";
const lenis = new Lenis({
  autoRaf: false,
  virtualScroll: ({ event, deltaY }) => {
    if (modal.open) {
      if (event.type === "wheel" && !modal.contains(event.target))
        event.preventDefault();
      return false;
    }
    if (event.type === "wheel") {
      event.preventDefault();
      if (Math.abs(deltaY) > 4 && !locked) go(target + Math.sign(deltaY));
    }
    return false;
  },
});
planets.forEach(([name, file, , , , , , , , size], i) => {
  const button = document.createElement("button");
  button.ariaLabel = name;
  button.innerHTML =
    '<b style="width:' +
    size * 100 +
    "%;aspect-ratio:1;background-image:url(/maps/" +
    file +
    '.jpg)"></b><span>' +
    name +
    "</span>";
  button.onclick = () => go(i);
  nav.append(button);
});
function display(i) {
  current = i;
  const [name, file, type, desc, , , , , color] = planets[i];
  select(i, file, color);
  $("h1").textContent = name;
  $(".tag").textContent = "0" + (i + 1) + "  /  " + type;
  $("#intro").textContent = desc;
  Array.from(nav.children).forEach((btn, k) =>
    k === i
      ? btn.setAttribute("aria-current", "true")
      : btn.removeAttribute("aria-current"),
  );
  if (!paused)
    reveal(
      "section > *",
      { opacity: [0, 1], y: [16, 0] },
      { duration: 0.54, delay: (j) => j * 0.055, ease: "easeOut" },
    );
}
function sync() {
  resize();
  lenis.resize();
  lenis.scrollTo(target * innerHeight, { immediate: true, force: true });
  locked = false;
  travel = 0;
  display(target);
}
sync();
if (!paused)
  animate("nav button", {
    opacity: [0, 1],
    translateY: [12, 0],
    delay: stagger(55),
    duration: 600,
  });
function go(n) {
  n = (n + 8) % 8;
  if (n === target || modal.open) return;
  const start = lenis.scroll,
    end = n * innerHeight,
    dir = (n - current + 8) % 8 <= 4 ? 1 : -1;
  target = n;
  locked = true;
  if (start === end || paused) {
    sync();
    return;
  }
  lenis.scrollTo(end, {
    duration: 0.85,
    easing: (t) => t * t * (3 - 2 * t),
    force: true,
    onComplete: () => {
      locked = false;
      travel = 0;
      if (current !== target) display(target);
    },
  });
  function move() {
    if (!locked || target !== n) return;
    const t = (lenis.scroll - start) / (end - start);
    if (t >= 0.5 && current !== n) display(n);
    travel = dir * (t < 0.5 ? t * 2 : t * 2 - 2);
    requestAnimationFrame(move);
  }
  move();
}
window.addEventListener("resize", sync);
$("#prev").onclick = () => go(target - 1);
$("#next").onclick = () => go(target + 1);
window.addEventListener("keydown", (e) => {
  if (modal.open) return;
  if (
    ["ArrowLeft", "ArrowUp", "ArrowRight", "ArrowDown", "Home", "End"].includes(
      e.key,
    )
  ) {
    e.preventDefault();
    go(
      e.key === "Home"
        ? 0
        : e.key === "End"
          ? 7
          : target + (["ArrowLeft", "ArrowUp"].includes(e.key) ? -1 : 1),
    );
  }
});
const canvas = $("canvas");
canvas.onpointerdown = (e) => {
  canvas.setPointerCapture(e.pointerId);
  drag = { x: e.clientX, y: e.clientY, start: e.clientY };
};
window.onpointermove = (e) => {
  if (drag) {
    rotate(e.clientX - drag.x, e.clientY - drag.y);
    drag.x = e.clientX;
    drag.y = e.clientY;
  } else if (!paused) {
    px = e.clientX / innerWidth - 0.5;
    py = 0.5 - e.clientY / innerHeight;
  }
};
canvas.onlostpointercapture = () => (drag = null);
canvas.onpointerup = (e) => {
  if (
    drag &&
    e.pointerType === "touch" &&
    Math.abs(drag.start - e.clientY) > 80
  )
    go(target + Math.sign(drag.start - e.clientY));
  drag = null;
};
function tick(ms) {
  lenis.raf(ms);
  const dt = Math.min((ms - last) / 1000, 0.05);
  last = ms;
  if (!paused) {
    x += (px - x) * 0.06;
    y += (py - y) * 0.06;
  }
  render(paused || drag ? 0 : dt, travel, x, y);
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
function pauseIcon() {
  $("#pause").ariaLabel = paused ? "Resume motion" : "Pause motion";
  $("#pause").innerHTML =
    '<svg viewBox="0 0 24 24"><path d="' +
    (paused ? "M6 4l13 8-13 8Z" : "M8 4v16M16 4v16") +
    '"/></svg>';
}
pauseIcon();
$("#pause").onclick = () => {
  paused = !paused;
  pauseIcon();
};
if (!document.fullscreenEnabled) $("#full").hidden = true;
$("#full").onclick = () =>
  document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen();
document.onfullscreenchange = () =>
  ($("#full").ariaLabel = document.fullscreenElement
    ? "Exit fullscreen"
    : "Enter fullscreen");
function open(html) {
  $("article").innerHTML = html;
  modal.showModal();
  if (!paused)
    reveal(modal, { opacity: [0, 1], scale: [0.94, 1] }, { duration: 0.28 });
}
$("#explore").onclick = () => {
  const [name, , , , fact, diameter, orbit, year] = planets[current];
  open(
    "<h2>" +
      name +
      "</h2><p>" +
      fact +
      "</p><dl><div><dt>Diameter</dt><dd>" +
      diameter +
      " km</dd></div><div><dt>Distance from Sun</dt><dd>" +
      orbit +
      " million km</dd></div><div><dt>Orbital period</dt><dd>" +
      year +
      ' days</dd></div></dl><a href="https://science.nasa.gov/' +
      (current === 2 ? "earth/" : "planets/" + name.toLowerCase() + "/") +
      '" target="_blank" rel="noopener">Visit NASA ↗</a>',
  );
};
$("#about").onclick = () =>
  open(
    `<h2>Orbital</h2><p>Explore the eight planets of our solar system. Drag a world to turn it. Scroll, swipe vertically or use the arrow keys to travel between planets.</p><p>Sizes, lighting, colors and motion are illustrative. Only Saturn’s rings are shown.</p><small>Data from the <a href="https://nssdc.gsfc.nasa.gov/planetary/factsheet/">NASA Planetary Fact Sheet</a>. Planet and star maps by <a href="https://www.solarsystemscope.com/textures/">Solar System Scope</a> under <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>, rendered with custom lighting.</small>`,
  );
$("#close").onclick = () => modal.close();
modal.onclick = (e) => {
  if (e.target === modal) modal.close();
};
let audio,
  volume,
  on = false;
$("#audio").onclick = () => {
  if (!audio) {
    audio = new AudioContext();
    const source = audio.createBufferSource(),
      noise = audio.createBuffer(1, audio.sampleRate * 5, audio.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    source.buffer = noise;
    source.loop = true;
    const filter = audio.createBiquadFilter();
    filter.frequency.value = 240;
    volume = audio.createGain();
    volume.gain.value = 0;
    source.connect(filter).connect(volume).connect(audio.destination);
    source.start();
  }
  audio.resume();
  on = !on;
  volume.gain.setTargetAtTime(on ? 0.35 : 0, audio.currentTime, 0.18);
  $("#audio").lastChild.textContent = on ? "Sound on" : "Sound off";
  $("#wave").classList.toggle("on", on);
};
