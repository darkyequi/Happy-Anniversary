(() => {
  // ═══════════════════════════════════════════
  // ✏️  EDIT YOUR CONTENT HERE
  //
  //  Flow:  tree  →  message pages  →  Treasure Memories (photos)  →  video
  //  Tap anywhere to go to the next step. The "Back" button (upper left) goes back one step.
  // ═══════════════════════════════════════════

  // 1) Your message — each item is one screen.
  const PAGES = [
    {
      title: "My Dearest,",
      text: "From the moment you walked into my life, everything became brighter, warmer, and a little more magical.",
    },
    {
      title: "It's our 1st Anniversary",
      text: "And it's a liitle bit sad because we can't celeberate it together but i promise i will make it up to you, once you go back.",
    },
    {
      title: "I Hope You",
      text: "Always safe and don't forget to eat. I hope you enjoy your vacation there. I miss you.",
    },
    {
      title: "Thank You",
      text: "Thank you for every smile, every laugh, and every moment we share. You make ordinary days feel extraordinary.",
    },
    {
      title: "Thank You",
      text: "Thank you for your understanding, kahit na minsan lang tayo makapag usap at makapag bonding. You always choose to stay with me.",
    },
    {
      title: "Remember",
      text: "That i always love you forever and ever.",
    },
    {
      title: "Always",
      text: "I promise to keep choosing you today, tomorrow, and for all the days to come. I love you, always. ❤",
    },
    {
      title: "I Hope You",
      text: "Enjoy this little present.",
    },
  ];

  // 2) Treasure Memories — put your pictures in a folder called "photos" next to index.html
  //    (or change the paths below). Every 6 photos make one page, so add as many as you like.
  //    A photo that can't be found shows a heart placeholder instead.
  const MEMORIES_TITLE = "Treasure Memories";
  const PHOTOS_PER_PAGE = 6;
  const PHOTOS = [
    "photos/ani1.jpg", "photos/ani2.jpg", "photos/ani3.jpg",
    "photos/ani4.jpg", "photos/ani5.jpg", "photos/ani6.jpg",
    "photos/ani7.jpg", "photos/ani8.jpg", "photos/ani9.jpg",
    "photos/ani10.jpg", "photos/ani11.jpg", "photos/ani12.jpg",
    "photos/ani13.jpg", "photos/ani14.jpg", "photos/ani15.jpg",
    "photos/ani16.jpg", "photos/ani17.jpg", "photos/ani18.jpg",
    "photos/ani19.jpg", "photos/ani20.jpg", "photos/ani20.jpg",
    "photos/ani21.jpg", "photos/ani22.jpg", "photos/ani24.jpg",
    "photos/ani25.jpg", "photos/ani26.jpg", "photos/ani27.jpg",
    "photos/ani28.jpg", "photos/ani29.jpg", "photos/ani30.jpg",
  ];

  // 3) The video: paste your Google Drive share link here.
  //    In Drive, set Share → General access → "Anyone with the link".
  const VIDEO_LINK = "https://drive.google.com/file/d/1HTcp9RbFK7GspPK2LYPzF_CjmEQyks9R/view?usp=sharing";
  const VIDEO_ID = (VIDEO_LINK.match(/(?:\/d\/|[?&]id=)([\w-]+)/) || [])[1] || "";
  const VIDEO_TITLE = "One last thing... please watch this";

  // 4) Background music: put an MP3 in a folder called "music" next to index.html
  const MUSIC_SRC = "music/song.mp3";
  const MUSIC_VOLUME = 0.5; // 0 to 1 (iPhones ignore this and use the phone's volume)

  const MESSAGE = "Happy Anniversary Adii"; // typed inside the crown
  const SUBTEXT = "You are my everything, I love you ❤";
  const COLORS = ["#ff1744", "#ff4d79", "#ff6b9d", "#f50057", "#ff8aae", "#d81b60", "#ff5c8d"];

  const MEMORY_PAGES = Math.ceil(PHOTOS.length / PHOTOS_PER_PAGE);

  // ───────── Elements ─────────
  const canvas = document.getElementById("scene");
  const ctx = canvas.getContext("2d");
  const overlay = document.getElementById("overlay");
  const messageEl = document.getElementById("message");
  const subEl = document.getElementById("sub");
  const card = document.getElementById("card");
  const cardTitle = document.getElementById("card-title");
  const cardText = document.getElementById("card-text");
  const dotsEl = document.getElementById("dots");
  const gallery = document.getElementById("gallery");
  const galleryTitle = document.getElementById("gallery-title");
  const grid = document.getElementById("grid");
  const galleryDots = document.getElementById("gallery-dots");
  const videoPanel = document.getElementById("video-panel");
  const videoTitle = document.getElementById("video-title");
  const videoFrame = document.getElementById("video-frame");
  const videoLink = document.getElementById("video-link");
  const restartBtn = document.getElementById("restart");
  const backBtn = document.getElementById("back");
  const hint = document.getElementById("hint");

  // Laptop / desktop layout starts at 900px wide (matches the CSS media query).
  const desktopMQ = window.matchMedia("(min-width: 900px)");
  const isDesktop = () => desktopMQ.matches;

  // Pre-rendered heart sprites (with glow) — much cheaper than drawing
  // shadowed paths for hundreds of hearts every frame, so it stays smooth on phones.
  const SPR = 192;
  const HEART = 112;
  const sprites = {};

  let W = 0, H = 0, DPR = 1;
  let branches = [];
  let hearts = [];
  let falling = [];
  let meta = { groundY: 0, treeEnd: 0, treeW: 0, S: 1, baseX: 0, textCx: 0, textCy: 0 };
  let startTime = 0;
  let lastFrame = 0;
  let typed = false;
  let ready = false; // tree finished -> taps are accepted
  let instantMode = false;
  let rafId = null;
  let typingTimer = null;
  let lastSpawn = 0;

  // Steps: "tree" → "message" (pages) → "memories" (photo pages) → "video"
  let stage = "tree";
  let page = 0;
  let p = 0; // 0 = tree centred, 1 = tree moved aside (message / memories / video)
  let q = 0; // 0 = tree visible, 1 = tree gone on laptops (memories / video)
  let lastE = -1;
  let lastQ = -1;
  let lastTap = 0;
  let alphaMul = 1; // fades the tree out

  // ───────── Utilities ─────────
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
  const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const easeOutBack = (t) => {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  };
  const approach = (v, target, step) => (v < target ? Math.min(target, v + step) : Math.max(target, v - step));

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }

  // ───────── Heart sprites ─────────
  function pathHeart(g) {
    g.beginPath();
    g.moveTo(0, 0.35);
    g.bezierCurveTo(-0.05, 0.3, -0.5, 0.05, -0.5, -0.25);
    g.bezierCurveTo(-0.5, -0.5, -0.15, -0.6, 0, -0.32);
    g.bezierCurveTo(0.15, -0.6, 0.5, -0.5, 0.5, -0.25);
    g.bezierCurveTo(0.5, 0.05, 0.05, 0.3, 0, 0.35);
    g.closePath();
  }

  function makeSprites() {
    COLORS.forEach((color) => {
      const c = document.createElement("canvas");
      c.width = c.height = SPR;
      const g = c.getContext("2d");
      g.translate(SPR / 2, SPR / 2 + 0.04 * HEART);
      g.scale(HEART, HEART);
      g.shadowColor = color;
      g.shadowBlur = 22; // shadow size is in device px, unaffected by scale()
      g.fillStyle = color;
      pathHeart(g);
      g.fill();
      g.shadowBlur = 0;
      g.fillStyle = "rgba(255,255,255,0.35)";
      g.beginPath();
      g.ellipse(-0.24, -0.27, 0.11, 0.06, -0.6, 0, Math.PI * 2);
      g.fill();
      sprites[color] = c;
    });
  }

  // `size` is the heart's width in CSS pixels
  function drawHeart(x, y, size, color, rot, alpha) {
    const spr = sprites[color];
    const d = size * (SPR / HEART);
    ctx.globalAlpha = alpha * alphaMul;
    if (rot) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.drawImage(spr, -d / 2, -d / 2, d, d);
      ctx.restore();
    } else {
      ctx.drawImage(spr, x - d / 2, y - d / 2, d, d);
    }
  }

  // ───────── Tree generation ─────────
  // Shrinks the text if it would be wider than 90% of the screen
  function fitText(el, text, weight, size) {
    const font = `${weight} ${size}px "Dancing Script"`;
    const apply = () => {
      ctx.save();
      ctx.font = `${font}, cursive`;
      const width = ctx.measureText(text).width;
      ctx.restore();
      el.style.fontSize = size * Math.min(1, (W * 0.9) / width) + "px";
    };
    apply();
    document.fonts.load(font).then(apply); // measure again once the web font is ready
  }

  function buildTree() {
    branches = [];
    hearts = [];
    falling = [];

    const baseX = W / 2;
    const groundY = H * 0.93;
    const maxH = Math.min(H * 0.84, 1000);
    const maxW = Math.min(W * 0.96, 1400);

    // 1) Grow a "unit" tree at the origin (trunk length = 100, pointing up).
    const raw = [];
    (function grow(x, y, angle, len, width, depth, start) {
      const dur = Math.max(650 - depth * 80, 240);
      const ex = x + Math.cos(angle) * len;
      const ey = y + Math.sin(angle) * len;
      raw.push({
        x, y, ex, ey, width, depth, start, dur,
        cx: (x + ex) / 2 + rand(-5, 5),
        cy: (y + ey) / 2 + rand(-3, 3),
      });
      if (depth >= 5) return;
      const next = start + dur * 0.8;
      const kids = depth < 2 ? 2 : Math.random() < 0.8 ? 2 : 3;
      for (let i = 0; i < kids; i++) {
        const spread = depth < 3 ? rand(0.4, 0.75) : rand(0.3, 0.6);
        const dir = kids === 2 ? (i === 0 ? -1 : 1) : i - 1;
        grow(
          ex, ey,
          angle + dir * spread + rand(-0.1, 0.1),
          len * rand(0.7, 0.8),
          Math.max(width * 0.7, 0.9),
          depth + 1,
          next
        );
      }
    })(0, 0, -Math.PI / 2, 100, 9, 0, 150);

    // 2) Scale the whole tree to fit THIS device's screen.
    //    Width-limited screens (phones in portrait) stretch the tree upward too
    //    (up to 2.1x), so it fills the available height instead of staying short.
    let minX = 0, maxX = 0, minY = 0;
    raw.forEach((b) => {
      minX = Math.min(minX, b.x, b.ex);
      maxX = Math.max(maxX, b.x, b.ex);
      minY = Math.min(minY, b.y, b.ey);
    });
    const fx0 = maxW / (maxX - minX);
    const fy0 = maxH / -minY;
    const fx = Math.min(fx0, fy0);
    const fy = Math.min(fy0, fx * 2.1);
    const offX = baseX - ((minX + maxX) / 2) * fx;

    branches = raw.map((b) => ({
      x: offX + b.x * fx,
      y: groundY + b.y * fy,
      ex: offX + b.ex * fx,
      ey: groundY + b.ey * fy,
      cx: offX + b.cx * fx,
      cy: groundY + b.cy * fy,
      width: Math.max(b.width * fx, 1.6),
      depth: b.depth,
      start: b.start,
      dur: b.dur,
    }));

    const treeTop = groundY + minY * fy;
    const treeH = groundY - treeTop;
    const treeW = (maxX - minX) * fx;
    const treeEnd = Math.max(...branches.map((b) => b.start + b.dur));

    // 3) Fit the heart-shaped crown to the top of the tree.
    //    Implicit heart spans x ±1.14, y from -1.0 (point) to +1.22 (lobes) in units of k.
    const top = treeTop - treeH * 0.03;
    const bottom = groundY - treeH * 0.26;
    const kH = (bottom - top) / 2.22; // heart size if limited by height
    const kW = (W * 0.96) / 2.28; // heart size if limited by width
    const k = Math.min(kH, kW);
    // On tall, narrow screens the crown is stretched vertically (a taller heart)
    // so it uses the whole height rather than staying small.
    const sy = clamp(kH / k, 1, 2.1);
    const ky = k * sy;
    const centerY = (top + bottom) / 2 + 0.11 * ky;
    const S = clamp(k / 165, 0.4, 1.6); // device scale factor for heart sizes

    // "I Love You" lives in the crown; keep most hearts out of its way for legibility.
    const textCx = baseX;
    const textCy = centerY - 0.2 * ky;
    const textRx = 0.74 * k;
    const textRy = 0.3 * k;
    const inTextZone = (x, y) => {
      const dx = (x - textCx) / textRx;
      const dy = (y - textCy) / textRy;
      return dx * dx + dy * dy < 1;
    };

    fitText(messageEl, MESSAGE, 700, Math.max(k * 0.3, 22));
    fitText(subEl, SUBTEXT, 600, Math.max(k * 0.115, 11));

    // 4) Hearts growing along EVERY branch (trunk, limbs and twigs).
    branches.forEach((b) => {
      const n = b.depth <= 1 ? 2 : 3;
      const dx = b.ex - b.x;
      const dy = b.ey - b.y;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;
      for (let i = 0; i < n; i++) {
        const s = rand(0.25, 1);
        const px = (1 - s) * (1 - s) * b.x + 2 * (1 - s) * s * b.cx + s * s * b.ex;
        const py = (1 - s) * (1 - s) * b.y + 2 * (1 - s) * s * b.cy + s * s * b.ey;
        const off = rand(-1, 1) * (b.width * 0.5 + 10 * S);
        const x = px + nx * off;
        const y = py + ny * off;
        if (inTextZone(x, y) && Math.random() < 0.8) continue;
        hearts.push({
          x, y,
          size: rand(10, 20) * S,
          color: COLORS[(Math.random() * COLORS.length) | 0],
          rot: rand(-0.6, 0.6),
          delay: b.start + b.dur * s + rand(150, 500),
          phase: rand(0, Math.PI * 2),
          speed: rand(0.0008, 0.0018),
        });
      }
    });

    // 5) Dense heart-shaped crown that blooms from the center outward.
    const count = Math.round(clamp((k * ky) / 70, 160, 520));
    for (let i = 0; i < count; i++) {
      let px = 0, py = 0, ok = false;
      for (let tries = 0; tries < 40 && !ok; tries++) {
        const nx = rand(-1.25, 1.25);
        const ny = rand(-1.1, 1.3);
        // implicit heart curve: (x²+y²-1)³ - x²y³ <= 0
        const v = Math.pow(nx * nx + ny * ny - 1, 3) - nx * nx * Math.pow(ny, 3);
        if (v <= 0) {
          px = nx;
          py = -ny; // flip y for canvas
          ok = true;
        }
      }
      if (!ok) continue;

      const x = baseX + px * k;
      const y = centerY + py * ky;
      if (inTextZone(x, y) && Math.random() < 0.8) continue;

      hearts.push({
        x, y,
        size: rand(11, 24) * S,
        color: COLORS[(Math.random() * COLORS.length) | 0],
        rot: rand(-0.5, 0.5),
        delay: treeEnd * 0.55 + Math.hypot(px, py) * 900 + rand(0, 700),
        phase: rand(0, Math.PI * 2),
        speed: rand(0.0008, 0.0018),
      });
    }

    // lower hearts first -> nicer layering
    hearts.sort((a, b) => a.y - b.y);

    return { groundY, treeEnd, treeW, S, baseX, textCx, textCy };
  }

  // How the tree is moved while we step through the content:
  //   laptop: slides left and shrinks a little;  phone: sinks a little (and fades out)
  function treeXform(e, desktop) {
    if (desktop) return { sc: 1 - 0.1 * e, dx: -e * W * 0.23, dy: 0 };
    return { sc: 1, dx: 0, dy: e * H * 0.06 };
  }

  // ───────── Drawing ─────────
  function drawGround(t) {
    const g = meta.groundY;
    const grow = easeOutCubic(clamp(t / 700, 0, 1));
    const w = Math.min(W * 0.48, meta.treeW * 0.55) * grow;
    if (w < 1) return;

    ctx.globalAlpha = alphaMul;
    const grad = ctx.createRadialGradient(W / 2, g, 0, W / 2, g, w);
    grad.addColorStop(0, "rgba(255, 60, 110, 0.35)");
    grad.addColorStop(1, "rgba(255, 60, 110, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(W / 2, g + 6, w, 22 * meta.S * grow, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#2a0d1c";
    ctx.beginPath();
    ctx.ellipse(W / 2, g + 8, w * 0.75, 12 * meta.S * grow, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawBranches(t) {
    ctx.lineCap = "round";
    ctx.globalAlpha = alphaMul;
    for (const b of branches) {
      const pr = clamp((t - b.start) / b.dur, 0, 1);
      if (pr <= 0) continue;
      const e = easeOutCubic(pr);

      // point at parameter e on the quadratic curve
      const qx = (1 - e) * (1 - e) * b.x + 2 * (1 - e) * e * b.cx + e * e * b.ex;
      const qy = (1 - e) * (1 - e) * b.y + 2 * (1 - e) * e * b.cy + e * e * b.ey;
      // control point of the partial curve (de Casteljau subdivision)
      const pcx = b.x + (b.cx - b.x) * e;
      const pcy = b.y + (b.cy - b.y) * e;

      ctx.strokeStyle = b.depth < 2 ? "#5a2a3a" : b.depth < 4 ? "#7a3a4e" : "#9c4a62";
      ctx.lineWidth = b.width * (0.6 + 0.4 * e);
      ctx.beginPath();
      ctx.moveTo(b.x, b.y);
      ctx.quadraticCurveTo(pcx, pcy, qx, qy);
      ctx.stroke();
    }
  }

  function drawHearts(t) {
    for (const h of hearts) {
      const pr = clamp((t - h.delay) / 700, 0, 1);
      if (pr <= 0) continue;
      const s = easeOutBack(pr);
      const pulse = 1 + Math.sin(t * h.speed * 3 + h.phase) * 0.08;
      const sway = Math.sin(t * h.speed + h.phase) * 2.2 * meta.S;
      drawHeart(h.x + sway, h.y, h.size * s * pulse, h.color, h.rot + sway * 0.01, clamp(pr * 1.4, 0, 1));
    }
    ctx.globalAlpha = 1;
  }

  // Hearts drifting down from the tree (positions are converted to screen space,
  // so they keep falling in the right place even while the tree slides aside).
  function spawnFalling(t, xf) {
    if (hearts.length === 0) return;
    const src = hearts[(Math.random() * hearts.length) | 0];
    if (t < src.delay + 700) return;
    falling.push({
      x: meta.baseX + xf.dx + (src.x - meta.baseX) * xf.sc,
      y: meta.groundY + xf.dy + (src.y - meta.groundY) * xf.sc,
      size: src.size * rand(0.6, 0.9) * xf.sc,
      color: src.color,
      vy: rand(0.4, 1.1) * clamp(meta.S, 0.6, 1.4),
      vx: rand(-0.3, 0.3),
      rot: rand(-0.6, 0.6),
      vr: rand(-0.02, 0.02),
      phase: rand(0, Math.PI * 2),
      life: 1,
      floor: meta.groundY + xf.dy,
    });
  }

  // No tree on screen: hearts rain from the top of the screen instead
  function spawnRain() {
    falling.push({
      x: rand(0, W),
      y: -20,
      size: rand(10, 24) * clamp(meta.S, 0.6, 1.4),
      color: COLORS[(Math.random() * COLORS.length) | 0],
      vy: rand(1.2, 2.4) * clamp(meta.S, 0.7, 1.3),
      vx: rand(-0.25, 0.25),
      rot: rand(-0.6, 0.6),
      vr: rand(-0.02, 0.02),
      phase: rand(0, Math.PI * 2),
      life: 1,
      floor: H + 30,
    });
  }

  function drawFalling() {
    for (let i = falling.length - 1; i >= 0; i--) {
      const f = falling[i];
      f.y += f.vy;
      f.x += f.vx + Math.sin(f.y * 0.02 + f.phase) * 0.5;
      f.rot += f.vr;

      if (f.y > f.floor) {
        f.life -= 0.04;
        f.y = f.floor;
        f.vy = 0;
      }
      if (f.life <= 0) {
        falling.splice(i, 1);
        continue;
      }
      drawHeart(f.x, f.y, f.size, f.color, f.rot, f.life);
    }
    ctx.globalAlpha = 1;
  }

  // ───────── Typing effect ("I Love You" in the crown) ─────────
  function typeMessage() {
    if (typed) return;
    typed = true;
    messageEl.classList.remove("done");

    const finish = () => {
      messageEl.classList.add("done");
      subEl.textContent = SUBTEXT;
      subEl.classList.add("show");
      ready = true;
      updateHint();
    };

    if (instantMode) {
      messageEl.textContent = MESSAGE;
      finish();
      return;
    }

    let i = 0;
    const tick = () => {
      messageEl.textContent = MESSAGE.slice(0, i++);
      if (i <= MESSAGE.length) {
        typingTimer = setTimeout(tick, 170);
      } else {
        finish();
      }
    };
    tick();
  }

  // ───────── Message card ─────────
  function fillDots(el, n) {
    const spans = [];
    for (let i = 0; i < n; i++) spans.push(document.createElement("span"));
    el.replaceChildren(...spans);
  }

  function markDot(el, i) {
    Array.from(el.children).forEach((d, idx) => d.classList.toggle("active", idx === i));
  }

  function renderPage(i, animate) {
    const apply = () => {
      const pg = PAGES[i];
      cardTitle.textContent = pg.title || "";
      cardTitle.style.display = pg.title ? "" : "none";
      cardText.textContent = pg.text || "";
      markDot(dotsEl, i);
    };
    if (!animate) {
      apply();
      return;
    }
    card.classList.add("swap");
    setTimeout(() => {
      apply();
      card.classList.remove("swap");
    }, 250);
  }

  // ───────── Treasure Memories (photos) ─────────
  function renderPhotos(j, animate) {
    const apply = () => {
      const first = j * PHOTOS_PER_PAGE;
      // the first time the gallery opens, wait for the panel to fade in before the photos pop in
      gallery.style.setProperty("--base", animate ? "0.05s" : "0.55s");
      const figs = PHOTOS.slice(first, first + PHOTOS_PER_PAGE).map((src, idx) => {
        const fig = document.createElement("figure");
        fig.className = "photo";
        fig.style.setProperty("--i", String(idx));
        fig.dataset.label = "Photo " + (first + idx + 1);
        const img = document.createElement("img");
        img.alt = "Memory " + (first + idx + 1);
        img.decoding = "async";
        img.onerror = () => fig.classList.add("missing");
        img.src = src;
        fig.appendChild(img);
        return fig;
      });
      grid.replaceChildren(...figs);
      markDot(galleryDots, j);
      // warm up the next page so it appears instantly
      PHOTOS.slice(first + PHOTOS_PER_PAGE, first + 2 * PHOTOS_PER_PAGE).forEach((s) => {
        const im = new Image();
        im.src = s;
      });
    };
    if (!animate) {
      apply();
      return;
    }
    gallery.classList.add("swap");
    setTimeout(() => {
      apply();
      gallery.classList.remove("swap");
    }, 250);
  }

  // ───────── Video ─────────
  // The player is only loaded while the video step is open (so it stops when you go back),
  // and a resize/rotate doesn't reload it.
  function setVideo(on) {
    if (on && videoFrame.dataset.loaded !== "1") {
      videoFrame.src = "https://drive.google.com/file/d/" + VIDEO_ID + "/preview";
      videoFrame.dataset.loaded = "1";
    } else if (!on && videoFrame.dataset.loaded === "1") {
      videoFrame.src = "about:blank";
      videoFrame.dataset.loaded = "";
    }
  }

  // ───────── Background music ─────────
  const music = new Audio(MUSIC_SRC);
  music.loop = true;
  music.volume = MUSIC_VOLUME;

  // Plays on every step except the video, so the two sounds don't overlap.
  // If the browser blocks autoplay, play() fails quietly and the first tap starts it.
  function syncMusic() {
    if (stage === "video") music.pause();
    else if (music.paused) music.play().catch(() => { });
  }
  ["click", "touchend", "keydown"].forEach((type) => window.addEventListener(type, syncMusic, true));

  // ───────── Steps: next / back ─────────
  function updateHint() {
    hint.classList.toggle("show", ready && stage !== "video");
  }

  // show the panel that belongs to the current step
  function syncPanels(animate) {
    card.classList.toggle("show", stage === "message");
    gallery.classList.toggle("show", stage === "memories");
    videoPanel.classList.toggle("show", stage === "video");
    if (stage === "message") renderPage(page, animate);
    if (stage === "memories") renderPhotos(page, animate);
    setVideo(stage === "video");
    syncMusic();
    backBtn.classList.toggle("show", stage !== "tree");
    updateHint();
  }

  function go(nextStage, nextPage) {
    const sameStage = nextStage === stage;
    stage = nextStage;
    page = nextPage;
    syncPanels(sameStage);
  }

  function nextStep() {
    if (stage === "tree") return ["message", 0];
    if (stage === "message") {
      if (page < PAGES.length - 1) return ["message", page + 1];
      return MEMORY_PAGES > 0 ? ["memories", 0] : ["video", 0];
    }
    if (stage === "memories") {
      return page < MEMORY_PAGES - 1 ? ["memories", page + 1] : ["video", 0];
    }
    return null; // video: nothing after it
  }

  function prevStep() {
    if (stage === "video") {
      return MEMORY_PAGES > 0 ? ["memories", MEMORY_PAGES - 1] : ["message", PAGES.length - 1];
    }
    if (stage === "memories") {
      return page > 0 ? ["memories", page - 1] : ["message", PAGES.length - 1];
    }
    if (stage === "message") {
      return page > 0 ? ["message", page - 1] : ["tree", 0];
    }
    return null; // tree: nothing before it
  }

  // short lock so a double-tap can't skip a step
  function locked() {
    const now = performance.now();
    if (now - lastTap < 450) return true;
    lastTap = now;
    return false;
  }

  function onTap() {
    if (!ready || stage === "video") return; // the video step is controlled by the player
    if (locked()) return;
    const n = nextStep();
    if (n) go(n[0], n[1]);
  }

  function goBack() {
    if (!ready || locked()) return;
    const b = prevStep();
    if (b) go(b[0], b[1]);
  }

  function restart() {
    stage = "tree";
    page = 0;
    syncPanels(false);
    start(false); // replay the growing tree
  }

  // Keep the crown text glued to the tree while it slides (laptop) or fades (phone)
  function updateOverlay(e, qe, desktop) {
    const xf = treeXform(e, desktop);
    overlay.style.left = meta.baseX + xf.dx + (meta.textCx - meta.baseX) * xf.sc + "px";
    overlay.style.top = meta.groundY + xf.dy + (meta.textCy - meta.groundY) * xf.sc + "px";
    overlay.style.transform = `translate(-50%, -50%) scale(${xf.sc})`;
    overlay.style.opacity = String(desktop ? 1 - qe : 1 - e);
  }

  // ───────── Main loop ─────────
  function frame(now) {
    const t = now - startTime;
    const dt = Math.min(now - lastFrame, 50);
    lastFrame = now;

    // animate the tree <-> content transitions (about 0.9s each)
    const step = dt / 900;
    p = approach(p, stage !== "tree" ? 1 : 0, step);
    q = approach(q, stage === "memories" || stage === "video" ? 1 : 0, step);
    const e = easeInOut(p);
    const qe = easeInOut(q);
    const desktop = isDesktop();

    if (e !== lastE || qe !== lastQ) {
      updateOverlay(e, qe, desktop);
      lastE = e;
      lastQ = qe;
    }

    const xf = treeXform(e, desktop);
    const treeAlpha = desktop ? 1 - qe : 1 - e;

    ctx.clearRect(0, 0, W, H);

    if (treeAlpha > 0.01) {
      ctx.save();
      ctx.translate(meta.baseX + xf.dx, meta.groundY + xf.dy);
      ctx.scale(xf.sc, xf.sc);
      ctx.translate(-meta.baseX, -meta.groundY);
      alphaMul = treeAlpha;
      drawGround(t);
      drawBranches(t);
      drawHearts(t);
      alphaMul = 1;
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    drawFalling();

    if (t > meta.treeEnd * 0.6 + 600) typeMessage();

    // hearts keep falling: from the tree while it is on screen, otherwise as rain
    const rain = stage === "memories" || stage === "video" || (!desktop && stage === "message");
    const interval = rain ? (stage === "video" ? 400 : 110) : 220;
    if (t - lastSpawn > interval) {
      if (rain) spawnRain();
      else if (treeAlpha > 0.3) spawnFalling(t, xf);
      lastSpawn = t;
    }

    rafId = requestAnimationFrame(frame);
  }

  // instant = true -> jump straight to the finished state (used on resize / rotate)
  function start(instant = false) {
    cancelAnimationFrame(rafId);
    clearTimeout(typingTimer);
    resize();
    meta = buildTree();
    typed = false;
    ready = false;
    instantMode = instant;
    lastSpawn = 0;
    p = instant && stage !== "tree" ? 1 : 0;
    q = instant && (stage === "memories" || stage === "video") ? 1 : 0;
    lastE = -1;
    lastQ = -1;
    messageEl.textContent = "";
    messageEl.classList.remove("done");
    subEl.classList.remove("show");
    subEl.textContent = "";
    syncPanels(false);
    const now = performance.now();
    startTime = now - (instant ? 60000 : 0);
    lastFrame = now;
    rafId = requestAnimationFrame(frame);
  }

  // Rebuild (without replaying the animation) when the screen size or orientation changes.
  let resizeTimer = null;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (window.innerWidth !== W || window.innerHeight !== H) start(true);
    }, 200);
  });

  // Tap / click anywhere (or press Space / Enter / →) = next. Back button / ← / Esc = back.
  window.addEventListener("click", onTap);
  window.addEventListener("keydown", (ev) => {
    if (ev.target && ev.target.closest && ev.target.closest("button, a")) return; // let focused buttons act normally
    if (ev.key === " " || ev.key === "Enter" || ev.key === "ArrowRight") {
      ev.preventDefault();
      onTap();
    } else if (ev.key === "ArrowLeft" || ev.key === "Escape") {
      ev.preventDefault();
      goBack();
    }
  });
  backBtn.addEventListener("click", (ev) => {
    ev.stopPropagation(); // don't also count as a "next" tap
    goBack();
  });
  restartBtn.addEventListener("click", (ev) => {
    ev.stopPropagation();
    restart();
  });

  // static content
  galleryTitle.textContent = MEMORIES_TITLE;
  videoTitle.textContent = VIDEO_TITLE;
  videoLink.href = VIDEO_LINK;
  fillDots(dotsEl, PAGES.length);
  fillDots(galleryDots, MEMORY_PAGES);

  makeSprites();
  start(false);
})();
// Scales the Drive player to fit its frame on phones
new ResizeObserver(([entry]) => {
  entry.target.style.setProperty("--scale", entry.contentRect.width / 480);
}).observe(document.querySelector(".player"));
