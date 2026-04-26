const header = document.querySelector("[data-header]");
const nav = document.querySelector("[data-nav]");
const navToggle = document.querySelector("[data-nav-toggle]");
const navLinks = Array.from(document.querySelectorAll(".site-nav a"));
const sections = navLinks
  .map((link) => document.querySelector(link.getAttribute("href")))
  .filter(Boolean);

const setNavOpen = (isOpen) => {
  nav.classList.toggle("is-open", isOpen);
  document.body.classList.toggle("nav-open", isOpen);
  navToggle.setAttribute("aria-expanded", String(isOpen));
  navToggle.setAttribute("aria-label", isOpen ? "Close navigation" : "Open navigation");
};

navToggle.addEventListener("click", () => {
  setNavOpen(!nav.classList.contains("is-open"));
});

navLinks.forEach((link) => {
  link.addEventListener("click", () => setNavOpen(false));
});

window.addEventListener("scroll", () => {
  header.classList.toggle("is-scrolled", window.scrollY > 8);
});

const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const activeLink = navLinks.find((link) => link.getAttribute("href") === `#${entry.target.id}`);
      navLinks.forEach((link) => link.classList.toggle("is-active", link === activeLink));
    });
  },
  { rootMargin: "-38% 0px -54% 0px", threshold: 0 }
);

sections.forEach((section) => observer.observe(section));

const canvas = document.getElementById("heroCanvas");
const ctx = canvas.getContext("2d");
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

let width = 0;
let height = 0;
let deviceScale = 1;
let nodes = [];
let codeBlocks = [];
let animationFrame = 0;
let pointer = { x: 0, y: 0, active: false };

const snippets = [
  "streamlit.run(app)",
  "query = sqlite.connect()",
  "voice -> rephrase -> audio",
  "REST API + Python",
  "Data Structures",
  "ML Fundamentals",
  "gTTS.save(output)",
];

function createCodeBlock(index) {
  const w = 132 + Math.random() * 92;
  const minX = width < 720 ? width * 0.44 : width * 0.5;
  const maxX = Math.max(18, width - w - 22);

  return {
    x: Math.min(maxX, minX + Math.random() * Math.max(12, maxX - minX)),
    y: height * (0.12 + Math.random() * 0.78),
    text: snippets[index % snippets.length],
    speed: 0.12 + Math.random() * 0.2,
    w,
  };
}

function resizeCanvas() {
  const rect = canvas.getBoundingClientRect();
  width = Math.max(1, rect.width);
  height = Math.max(1, rect.height);
  deviceScale = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(width * deviceScale);
  canvas.height = Math.floor(height * deviceScale);
  ctx.setTransform(deviceScale, 0, 0, deviceScale, 0, 0);

  const nodeCount = Math.max(24, Math.floor((width * height) / 24000));
  nodes = Array.from({ length: nodeCount }, () => ({
    x: Math.random() * width,
    y: Math.random() * height,
    vx: (Math.random() - 0.5) * 0.38,
    vy: (Math.random() - 0.5) * 0.38,
    r: 1.5 + Math.random() * 2.8,
  }));

  const blockCount = width < 720 ? 3 : 7;
  codeBlocks = Array.from({ length: blockCount }, (_, index) => createCodeBlock(index));
}

function drawBackground() {
  ctx.clearRect(0, 0, width, height);

  ctx.fillStyle = "#f7f1e9";
  ctx.fillRect(0, 0, width, height);

  const bands = [
    ["rgba(19, 122, 117, 0.16)", width * 0.62, height * 0.12, width * 0.42],
    ["rgba(214, 95, 75, 0.12)", width * 0.84, height * 0.74, width * 0.34],
    ["rgba(189, 135, 38, 0.12)", width * 0.58, height * 0.88, width * 0.28],
  ];

  bands.forEach(([color, x, y, radius]) => {
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, color);
    gradient.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  });
}

function drawNodes() {
  const maxDistance = width < 720 ? 98 : 132;

  for (let i = 0; i < nodes.length; i += 1) {
    const node = nodes[i];

    if (!prefersReducedMotion) {
      node.x += node.vx;
      node.y += node.vy;
    }

    if (node.x < 0 || node.x > width) node.vx *= -1;
    if (node.y < 0 || node.y > height) node.vy *= -1;

    if (pointer.active) {
      const dx = pointer.x - node.x;
      const dy = pointer.y - node.y;
      const distance = Math.hypot(dx, dy);
      if (distance < 120 && distance > 1) {
        node.x -= dx * 0.002;
        node.y -= dy * 0.002;
      }
    }

    for (let j = i + 1; j < nodes.length; j += 1) {
      const other = nodes[j];
      const distance = Math.hypot(node.x - other.x, node.y - other.y);
      if (distance < maxDistance) {
        ctx.strokeStyle = `rgba(19, 122, 117, ${0.18 * (1 - distance / maxDistance)})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(node.x, node.y);
        ctx.lineTo(other.x, other.y);
        ctx.stroke();
      }
    }

    ctx.fillStyle = "rgba(19, 122, 117, 0.62)";
    ctx.beginPath();
    ctx.arc(node.x, node.y, node.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawCodeBlocks() {
  ctx.font = "700 13px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
  codeBlocks.forEach((block, index) => {
    if (!prefersReducedMotion) {
      block.y -= block.speed;
      if (block.y < -40) {
        block.y = height + 44;
        const refreshed = createCodeBlock(index);
        block.x = refreshed.x;
        block.w = refreshed.w;
      }
    }

    const alpha = index % 2 === 0 ? 0.72 : 0.58;
    ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
    ctx.strokeStyle = "rgba(21, 21, 21, 0.08)";
    ctx.lineWidth = 1;
    roundRect(ctx, block.x, block.y, block.w, 40, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = index % 3 === 0 ? "rgba(214, 95, 75, 0.9)" : "rgba(19, 122, 117, 0.9)";
    ctx.beginPath();
    ctx.arc(block.x + 18, block.y + 20, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "rgba(21, 21, 21, 0.72)";
    ctx.fillText(block.text, block.x + 32, block.y + 25);
  });
}

function roundRect(context, x, y, rectWidth, rectHeight, radius) {
  context.beginPath();
  context.moveTo(x + radius, y);
  context.arcTo(x + rectWidth, y, x + rectWidth, y + rectHeight, radius);
  context.arcTo(x + rectWidth, y + rectHeight, x, y + rectHeight, radius);
  context.arcTo(x, y + rectHeight, x, y, radius);
  context.arcTo(x, y, x + rectWidth, y, radius);
  context.closePath();
}

function animate() {
  drawBackground();
  drawCodeBlocks();
  drawNodes();

  if (!prefersReducedMotion) {
    animationFrame = window.requestAnimationFrame(animate);
  }
}

window.addEventListener("resize", resizeCanvas);
window.addEventListener("pointermove", (event) => {
  const rect = canvas.getBoundingClientRect();
  pointer = {
    x: event.clientX - rect.left,
    y: event.clientY - rect.top,
    active: true,
  };
});
window.addEventListener("pointerleave", () => {
  pointer.active = false;
});

resizeCanvas();
animate();

if (prefersReducedMotion && animationFrame) {
  window.cancelAnimationFrame(animationFrame);
}
