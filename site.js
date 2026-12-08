/* ==========================================================================
   Rose City Variety Hour — Black & White Linocut Rose Borders & Live Editor
   ========================================================================== */

(function () {
  if (
    window.location.protocol !== "file:" &&
    window.history &&
    typeof window.history.replaceState === "function" &&
    /\.html$/i.test(window.location.pathname)
  ) {
    const cleanPath = window.location.pathname
      .replace(/\/index\.html$/i, "/")
      .replace(/\.html$/i, "");
    window.history.replaceState(
      null,
      "",
      cleanPath + window.location.search + window.location.hash
    );
  }

  const prefersReduced =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ------------------------------------------------------------------------
     1. Mobile Navigation Toggle & Floating Hero Header Scroll State
     ------------------------------------------------------------------------ */
  const siteHeader = document.querySelector(".site-header");
  const navToggle = document.querySelector(".nav-toggle");
  const siteNav = document.querySelector(".site-nav");
  if (navToggle && siteNav) {
    function setNavOpen(open) {
      siteNav.classList.toggle("is-open", open);
      if (siteHeader) {
        siteHeader.classList.toggle("is-menu-open", open);
      }
      navToggle.setAttribute("aria-expanded", String(open));
      navToggle.textContent = open ? "Close" : "Menu";
    }

    navToggle.addEventListener("click", function () {
      setNavOpen(!siteNav.classList.contains("is-open"));
    });

    document.addEventListener("click", function (e) {
      if (!siteNav.classList.contains("is-open")) return;
      if (siteNav.contains(e.target) || navToggle.contains(e.target)) return;
      setNavOpen(false);
      if (!e.target.closest(".site-brand")) {
        e.preventDefault();
        e.stopPropagation();
      }
    }, true);

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && siteNav.classList.contains("is-open")) {
        setNavOpen(false);
      }
    });
  }

  if (siteHeader && document.body.classList.contains("has-hero-video")) {
    function syncHeaderScroll() {
      siteHeader.classList.toggle("is-scrolled", window.scrollY > 40);
    }
    syncHeaderScroll();
    window.addEventListener("scroll", syncHeaderScroll, { passive: true });
  }

  /* ------------------------------------------------------------------------
     2. Motion State & Subtle Falling Linocut Petals (Canvas)
     ------------------------------------------------------------------------ */
  const MOTION_KEY = "rcvh_motion_paused";
  let savedPause = false;
  try {
    savedPause = sessionStorage.getItem(MOTION_KEY) === "1";
  } catch (err) {}
  let manualMotionPaused = savedPause;
  let petalsPaused = prefersReduced || manualMotionPaused;
  if (petalsPaused) {
    document.body.classList.add("reduce-motion");
  }

  const canvas = document.getElementById("petal-canvas");
  let startPetalLoop = function () {};
  let stopPetalLoop = function () {};

  if (canvas && !prefersReduced) {
    const ctx = canvas.getContext("2d");
    let width = 0;
    let height = 0;
    let petalRafId = null;
    const PETAL_COUNT = 12;
    const petals = [];

    function resizeCanvas() {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    }

    function createPetal(randomY) {
      return {
        x: Math.random() * width,
        y: randomY ? Math.random() * height : -20 - Math.random() * 80,
        size: 5.5 + Math.random() * 5,
        speedY: 0.28 + Math.random() * 0.42,
        swayAmp: 0.35 + Math.random() * 0.65,
        swayFreq: 0.006 + Math.random() * 0.008,
        angle: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 0.016,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.35 + Math.random() * 0.28
      };
    }

    resizeCanvas();
    for (let i = 0; i < PETAL_COUNT; i++) {
      petals.push(createPetal(true));
    }
    window.addEventListener("resize", resizeCanvas);

    function drawPetal(p) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      ctx.globalAlpha = p.alpha + 0.16;
      ctx.fillStyle = "#6e0a24";
      ctx.strokeStyle = "#f2d4df";
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(0, -p.size * 0.5);
      ctx.bezierCurveTo(p.size * 0.85, -p.size * 0.72, p.size * 1.05, p.size * 0.4, 0, p.size * 0.72);
      ctx.bezierCurveTo(-p.size * 0.88, p.size * 0.38, -p.size * 0.78, -p.size * 0.58, 0, -p.size * 0.5);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -p.size * 0.22);
      ctx.lineTo(0, p.size * 0.42);
      ctx.lineWidth = 0.75;
      ctx.stroke();
      ctx.restore();
    }

    function tick() {
      if (petalsPaused || document.hidden) {
        petalRafId = null;
        return;
      }
      ctx.clearRect(0, 0, width, height);
      for (let i = 0; i < petals.length; i++) {
        const p = petals[i];
        p.y += p.speedY;
        p.phase += p.swayFreq;
        p.x += Math.sin(p.phase) * p.swayAmp;
        p.angle += p.spin;
        drawPetal(p);
        if (p.y > height + 30) {
          petals[i] = createPetal(false);
        }
      }
      petalRafId = requestAnimationFrame(tick);
    }

    startPetalLoop = function () {
      if (!petalsPaused && !document.hidden && petalRafId === null) {
        petalRafId = requestAnimationFrame(tick);
      }
    };

    stopPetalLoop = function () {
      if (petalRafId !== null) {
        cancelAnimationFrame(petalRafId);
        petalRafId = null;
      }
      ctx.clearRect(0, 0, width, height);
    };

    document.addEventListener("visibilitychange", function () {
      if (document.hidden) {
        if (petalRafId !== null) {
          cancelAnimationFrame(petalRafId);
          petalRafId = null;
        }
      } else {
        startPetalLoop();
      }
    });

    startPetalLoop();
  }

  function updateMotionButtons() {
    document.querySelectorAll("[data-motion-toggle], #toggle-motion-btn").forEach(function (btn) {
      btn.textContent = petalsPaused ? "Enable motion" : "Pause motion";
      btn.setAttribute("aria-pressed", String(petalsPaused));
    });
  }

  function setMotionPaused(nextPaused) {
    manualMotionPaused = Boolean(nextPaused);
    petalsPaused = manualMotionPaused;
    document.body.classList.toggle("reduce-motion", petalsPaused);
    try {
      sessionStorage.setItem(MOTION_KEY, petalsPaused ? "1" : "0");
    } catch (err) {}
    if (petalsPaused) {
      stopPetalLoop();
      // Finish any in-progress vine frames cleanly so nothing freezes half-drawn
      if (typeof window._rcvhFinishVines === "function") {
        window._rcvhFinishVines();
      }
    } else {
      startPetalLoop();
    }
    if (typeof window._rcvhSyncPromoMotion === "function") {
      window._rcvhSyncPromoMotion(petalsPaused);
    }
    updateMotionButtons();
  }

  document.querySelectorAll("[data-motion-toggle], #toggle-motion-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      setMotionPaused(!petalsPaused);
    });
  });
  updateMotionButtons();

  /* ------------------------------------------------------------------------
     3. Black & White Linocut Climbing Rosevine Borders + Upturned Roses
     ------------------------------------------------------------------------ */
  const SVG_NS = "http://www.w3.org/2000/svg";
  const INK = "#0b0512";
  const CARVE = "#f2d4df";
  // Deepest crimson-red fill with crisp white carved linocut lines
  const ROSE_INK = "#6e0a24";
  const ROSE_CARVE = "#f2d4df";

  function createSvgEl(tag, attrs) {
    const el = document.createElementNS(SVG_NS, tag);
    Object.keys(attrs).forEach(function (k) {
      el.setAttribute(k, String(attrs[k]));
    });
    return el;
  }

  function createLinoThorn(cx, cy, dirDeg, delaySec) {
    const holder = createSvgEl("g", {
      transform: "translate(" + cx + " " + cy + ") rotate(" + dirDeg + ")"
    });
    const g = createSvgEl("g", {
      class: "lino-thorn",
      style: "transition-delay: " + delaySec + "s;"
    });
    g.appendChild(
      createSvgEl("path", {
        d: "M -1 -3.4 C 2.4 -2.4, 6 -1, 9.2 1.8 C 5.4 0.9, 2.2 1.8, -1 3.3 Z",
        fill: INK,
        stroke: CARVE,
        "stroke-width": "1.25",
        "stroke-linejoin": "round"
      })
    );
    holder.appendChild(g);
    return holder;
  }

  function createLinoSerratedLeaflet(scale) {
    const g = createSvgEl("g", { transform: "scale(" + (scale || 1) + ")" });
    // Bold serrated linocut leaflet silhouette (solid black fill + crisp carved white border)
    g.appendChild(
      createSvgEl("path", {
        d:
          "M 0 0 " +
          "L 3.8 -3.8 L 5.2 -2.6 L 8.2 -6.2 L 9.6 -4.8 L 13 -7.6 L 14.2 -5.9 " +
          "L 18 -7.8 L 19 -5.9 L 22.8 -6.4 L 23.4 -4.5 L 27.2 -3.3 L 30.2 0 " +
          "L 27.2 3.3 L 23.4 4.5 L 22.8 6.4 L 19 5.9 L 18 7.8 " +
          "L 14.2 5.9 L 13 7.6 L 9.6 4.8 L 8.2 6.2 L 5.2 2.6 L 3.8 3.8 Z",
        fill: INK,
        stroke: CARVE,
        "stroke-width": "1.3",
        "stroke-linejoin": "round"
      })
    );
    // Bold carved white central midrib + rhythmic feathered linocut vein gouges
    g.appendChild(
      createSvgEl("path", {
        d:
          "M 1.2 0 L 27.8 0 " +
          "M 6 0 L 10.5 -4.4 M 6 0 L 10.5 4.4 " +
          "M 11 0 L 15.8 -5.4 M 11 0 L 15.8 5.4 " +
          "M 16.2 0 L 20.8 -5 M 16.2 0 L 20.8 5 " +
          "M 21.4 0 L 25 -3.4 M 21.4 0 L 25 3.4",
        fill: "none",
        stroke: CARVE,
        "stroke-width": "1.05",
        "stroke-linecap": "round"
      })
    );
    return g;
  }

  function createLinoLeafCluster(cx, cy, rotDeg, delaySec, scale) {
    const s = scale || 1;
    const holder = createSvgEl("g", {
      transform: "translate(" + cx + " " + cy + ") rotate(" + rotDeg + ") scale(" + s + ")"
    });
    const cluster = createSvgEl("g", {
      class: "lino-leaf-cluster",
      style: "transition-delay: " + delaySec + "s;"
    });
    // Short carved petiole stem
    cluster.appendChild(
      createSvgEl("path", {
        d: "M 0 0 L 10 0",
        stroke: CARVE,
        "stroke-width": "2.4",
        "stroke-linecap": "round"
      })
    );
    cluster.appendChild(
      createSvgEl("path", {
        d: "M 0 0 L 10 0",
        stroke: INK,
        "stroke-width": "1.1",
        "stroke-linecap": "round"
      })
    );
    // 3-leaflet serrated linocut cluster
    const centerLeaf = createSvgEl("g", { transform: "translate(9 0)" });
    centerLeaf.appendChild(createLinoSerratedLeaflet(1));
    cluster.appendChild(centerLeaf);

    const topLeaf = createSvgEl("g", { transform: "translate(5 -1) rotate(-52)" });
    topLeaf.appendChild(createLinoSerratedLeaflet(0.75));
    cluster.appendChild(topLeaf);

    const botLeaf = createSvgEl("g", { transform: "translate(5 1) rotate(52)" });
    botLeaf.appendChild(createLinoSerratedLeaflet(0.75));
    cluster.appendChild(botLeaf);

    holder.appendChild(cluster);
    return holder;
  }

  function addCarvedPetal(parent, petalD, gougeLinesD, strokeW, gougeW, fillCol, carveCol) {
    const f = fillCol || ROSE_INK;
    const c = carveCol || ROSE_CARVE;
    parent.appendChild(
      createSvgEl("path", {
        d: petalD,
        fill: f,
        stroke: c,
        "stroke-width": String(strokeW || 1.08),
        "stroke-linejoin": "round"
      })
    );
    if (gougeLinesD) {
      parent.appendChild(
        createSvgEl("path", {
          d: gougeLinesD,
          fill: "none",
          stroke: c,
          "stroke-width": String(gougeW || 0.75),
          "stroke-linecap": "round"
        })
      );
    }
  }

  // Full multi-petalled black & white linocut rose (~19 smaller overlapping petals)
  function createLinoUpturnedRose(cx, cy, tiltDeg, delaySec, scale) {
    const s = scale || 1;
    const outer = createSvgEl("g", {
      transform: "translate(" + cx + " " + cy + ") rotate(" + (tiltDeg || 0) + ") scale(" + s + ")"
    });
    const g = createSvgEl("g", {
      class: "lino-bloom",
      style: "transition-delay: " + delaySec + "s;"
    });

    // Short thorny pedicel stem connecting to calyx
    g.appendChild(
      createSvgEl("path", {
        d: "M 0 8 L 0 -5",
        stroke: CARVE,
        "stroke-width": "3.0",
        "stroke-linecap": "round"
      })
    );
    g.appendChild(
      createSvgEl("path", {
        d: "M 0 8 L 0 -5",
        stroke: INK,
        "stroke-width": "1.4",
        "stroke-linecap": "round"
      })
    );

    // Small pointed sepals peeking beneath the base (kept in B&W linocut ink to match the vine)
    addCarvedPetal(
      g,
      "M -3 -5 C -9 -6, -15 -9, -18 -14 C -13 -11, -8 -9, -4 -7 Z",
      "",
      0.95,
      0.7,
      INK,
      CARVE
    );
    addCarvedPetal(
      g,
      "M 3 -5 C 9 -6, 15 -9, 18 -14 C 13 -11, 8 -9, 4 -7 Z",
      "",
      0.95,
      0.7,
      INK,
      CARVE
    );

    // --- LAYER 1: High back crown & flared outer petals (smaller, scalloped tips) ---
    // Top-center high arched petal
    addCarvedPetal(
      g,
      "M -8 -36 C -10 -45, -3 -51, 3 -50 C 10 -50, 14 -44, 12 -35 Z",
      "M -4 -39 L -5 -47 M 0 -40 L 1 -48 M 5 -39 L 7 -47 M 9 -38 L 10 -44"
    );
    // Upper-left pointed back petal
    addCarvedPetal(
      g,
      "M -15 -31 C -19 -38, -17 -46, -10 -48 C -5 -47, -2 -42, -4 -34 Z",
      "M -13 -35 L -14 -43 M -9 -36 L -10 -45 M -6 -37 L -7 -43"
    );
    // Upper-right ruffled back petal
    addCarvedPetal(
      g,
      "M 8 -34 C 12 -42, 18 -45, 22 -40 C 24 -35, 21 -29, 14 -27 Z",
      "M 12 -33 L 17 -40 M 14 -30 L 20 -36 M 16 -28 L 21 -32"
    );
    // Far-left pointed outer guard petal
    addCarvedPetal(
      g,
      "M -14 -23 C -23 -25, -27 -33, -24 -40 C -19 -39, -15 -36, -11 -30 Z",
      "M -16 -27 L -22 -34 M -14 -29 L -21 -37 M -12 -31 L -17 -37"
    );
    // Far-right ruffled outer petal
    addCarvedPetal(
      g,
      "M 12 -21 C 21 -22, 28 -27, 27 -34 C 24 -37, 19 -36, 13 -30 Z",
      "M 15 -24 L 23 -28 M 16 -27 L 24 -31 M 15 -29 L 22 -34"
    );

    // --- LAYER 2: Lower skirt petals (distinct overlapping petals around base) ---
    // Lower-left flaring petal
    addCarvedPetal(
      g,
      "M -6 -9 C -16 -9, -24 -14, -25 -21 C -21 -25, -14 -24, -8 -18 Z",
      "M -10 -12 L -19 -16 M -11 -15 L -21 -19 M -10 -18 L -18 -21"
    );
    // Lower-right broad fanned base petal (matching the bottom-right fan in reference)
    addCarvedPetal(
      g,
      "M 1 -7 C 9 -4, 18 -6, 21 -13 C 22 -18, 17 -22, 9 -20 C 5 -16, 2 -11, 1 -7 Z",
      "M 5 -10 L 14 -8 M 7 -13 L 17 -11 M 8 -16 L 18 -15 M 8 -18 L 16 -18"
    );
    // Mid-right sweeping cupped petal (prominent right cheek petal in reference)
    addCarvedPetal(
      g,
      "M 6 -16 C 15 -14, 24 -18, 26 -24 C 23 -29, 15 -30, 8 -24 Z",
      "M 10 -18 L 20 -20 M 11 -21 L 22 -23 M 10 -24 L 20 -26 M 9 -26 L 16 -27"
    );
    // Lower-left secondary side cheek petal
    addCarvedPetal(
      g,
      "M -11 -17 C -19 -18, -24 -23, -22 -30 C -17 -32, -11 -30, -7 -23 Z",
      "M -13 -21 L -20 -25 M -12 -24 L -20 -28 M -10 -27 L -16 -29"
    );

    // --- LAYER 3: Mid-cup overlapping petals (smaller, tighter, cupped upward) ---
    // Prominent cupped lower-left/front petal with sweeping carved fan lines
    addCarvedPetal(
      g,
      "M -1 -8 C -10 -7, -18 -12, -17 -20 C -12 -24, -3 -22, 4 -15 C 3 -11, 1 -9, -1 -8 Z",
      "M -12 -11 C -13 -15, -13 -18, -12 -20 " +
      "M -8 -10 C -9 -14, -9 -18, -8 -21 " +
      "M -4 -10 C -4 -14, -4 -18, -3 -20 " +
      "M 0 -11 C 0 -14, 0 -16, 1 -18"
    );
    // Center-right cupped mid petal overlapping toward front
    addCarvedPetal(
      g,
      "M 2 -15 C 10 -15, 17 -20, 17 -28 C 12 -31, 5 -29, 0 -22 Z",
      "M 5 -18 L 13 -21 M 6 -21 L 14 -24 M 5 -24 L 13 -27 M 4 -26 L 10 -28"
    );
    // Left-mid hugging collar petal
    addCarvedPetal(
      g,
      "M -13 -22 C -16 -29, -12 -36, -5 -36 C -1 -34, 0 -29, -4 -23 Z",
      "M -12 -26 L -12 -33 M -9 -26 L -8 -34 M -6 -26 L -5 -33"
    );
    // Right-mid hugging collar petal
    addCarvedPetal(
      g,
      "M 13 -23 C 16 -30, 13 -37, 6 -37 C 2 -35, 1 -29, 5 -23 Z",
      "M 12 -27 L 12 -33 M 9 -27 L 9 -35 M 6 -27 L 6 -33"
    );
    // Front-center curving lip petal tucking under the heart
    addCarvedPetal(
      g,
      "M -11 -22 C -6 -19, 4 -19, 10 -23 C 8 -28, 3 -31, -3 -30 C -8 -29, -11 -26, -11 -22 Z",
      "M -7 -22 L -6 -28 M -3 -21 L -2 -28 M 1 -21 L 2 -28 M 5 -22 L 6 -27"
    );

    // --- LAYER 4: Tightly nested multi-petal inner rosebud heart (6 tiny layers) ---
    // Back-left heart petal
    addCarvedPetal(
      g,
      "M -9 -32 C -11 -39, -5 -44, 2 -43 C 5 -40, 4 -35, -1 -32 Z",
      "M -7 -35 L -6 -41 M -3 -35 L -2 -41",
      0.95,
      0.65
    );
    // Back-right heart petal
    addCarvedPetal(
      g,
      "M 9 -32 C 11 -39, 6 -44, -1 -43 C -4 -40, -3 -35, 2 -32 Z",
      "M 7 -35 L 6 -41 M 3 -35 L 3 -41",
      0.95,
      0.65
    );
    // Inner left-front wrap petal
    addCarvedPetal(
      g,
      "M -8 -29 C -9 -35, -4 -39, 3 -38 C 5 -35, 3 -31, -2 -29 Z",
      "M -5 -32 L -4 -36 M -1 -32 L 0 -36",
      0.95,
      0.6
    );
    // Inner right-front wrap petal
    addCarvedPetal(
      g,
      "M 8 -29 C 9 -35, 4 -39, -2 -37 C -4 -34, -2 -30, 3 -29 Z",
      "M 5 -32 L 4 -36 M 2 -32 L 1 -35",
      0.95,
      0.6
    );
    // Tight core spiral bud (tiny overlapping center petals)
    addCarvedPetal(
      g,
      "M -5 -33 C -6 -38, 0 -41, 4.5 -38 C 6 -34.5, 3 -31.5, -1.5 -31.5 C -4 -31.5, -5 -32, -5 -33 Z",
      "",
      0.95
    );
    g.appendChild(
      createSvgEl("path", {
        d:
          "M -3.5 -35.5 C -3 -38.5, 2 -39, 3.2 -36 " +
          "C 3.8 -34, 1 -32.8, -1.2 -33.4 " +
          "C -2.6 -34, -2 -36.8, 0.2 -37 " +
          "C 1.8 -37, 2 -35, 0.4 -34.5",
        fill: "none",
        stroke: ROSE_CARVE,
        "stroke-width": "0.95",
        "stroke-linecap": "round"
      })
    );

    outer.appendChild(g);
    return outer;
  }

  function createLinoBud(cx, cy, rotDeg, delaySec, scale) {
    const s = scale || 1;
    const outer = createSvgEl("g", {
      transform: "translate(" + cx + " " + cy + ") rotate(" + rotDeg + ") scale(" + s + ")"
    });
    const g = createSvgEl("g", {
      class: "lino-bloom",
      style: "transition-delay: " + delaySec + "s;"
    });
    // Pointed carved black-and-white rosebud
    addCarvedPetal(
      g,
      "M -6 0 C -7.5 -9, -3.2 -16.5, 0 -21 C 3.2 -16.5, 7.5 -9, 6 0 C 3 3, -3 3, -6 0 Z",
      "M -2.2 -1 C -2.8 -7.5, -0.8 -13.5, 1.5 -17.5 M 1.8 -1 C 2.6 -6, 2.2 -11, 0.8 -14.5"
    );
    // Clasping white-outlined sepals
    g.appendChild(
      createSvgEl("path", {
        d: "M -4.2 2 C -7.8 -2, -8.6 -9, -6 -13.5 C -5 -8.5, -4.4 -4, -2.2 1 Z M 4.2 2 C 7.8 -2, 8.6 -9, 6 -13.5 C 5 -8.5, 4.4 -4, 2.2 1 Z",
        fill: INK,
        stroke: CARVE,
        "stroke-width": "1.15",
        "stroke-linejoin": "round"
      })
    );
    outer.appendChild(g);
    return outer;
  }

  function sampleHalfPerimeter(side, u, w, h, pad) {
    // side = -1 (left half: bottom-center -> bottom-left -> top-left -> top-center)
    // side = +1 (right half: bottom-center -> bottom-right -> top-right -> top-center)
    const x0 = pad;
    const x1 = w - pad;
    const y0 = pad;
    const y1 = h - pad;
    const midX = w / 2;
    const halfW = (x1 - x0) / 2;
    const sideH = y1 - y0;
    const overlap = 18;
    const seg1 = halfW;
    const seg2 = sideH;
    const seg3 = halfW + overlap;
    const total = seg1 + seg2 + seg3;
    const d = Math.max(0, Math.min(1, u)) * total;

    if (d <= seg1) {
      // Bottom edge moving outward from bottom-center
      return {
        x: midX + side * d,
        y: y1,
        nx: 0,
        ny: 1,
        tx: side,
        ty: 0
      };
    }
    if (d <= seg1 + seg2) {
      // Left or right vertical edge climbing upward
      const dy = d - seg1;
      return {
        x: side < 0 ? x0 : x1,
        y: y1 - dy,
        nx: side,
        ny: 0,
        tx: 0,
        ty: -1
      };
    }
    // Top edge reaching inward toward top-center (+ slight crossover)
    const dx = d - seg1 - seg2;
    return {
      x: (side < 0 ? x0 : x1) - side * dx,
      y: y0,
      nx: 0,
      ny: -1,
      tx: -side,
      ty: 0
    };
  }

  function buildTwistingPathD(side, w, h, pad, phase, amp, twistCycles, seed) {
    const steps = 110;
    const pts = [];
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const base = sampleHalfPerimeter(side, u, w, h, pad);
      // Taper twist amplitude smoothly near the root knot at u=0
      const env = Math.min(1, u * 10);
      const helix = Math.sin(u * Math.PI * 2 * twistCycles + phase) * amp * env;
      const meander = Math.sin(u * Math.PI * 3.4 + seed) * 1.4 * env;
      const off = helix + meander;
      pts.push({
        x: base.x + base.nx * off,
        y: base.y + base.ny * off
      });
    }
    // Smooth quadratic spline through sampled helical points
    let d = "M " + pts[0].x.toFixed(1) + " " + pts[0].y.toFixed(1);
    for (let i = 1; i < pts.length - 1; i++) {
      const mx = (pts[i].x + pts[i + 1].x) / 2;
      const my = (pts[i].y + pts[i + 1].y) / 2;
      d += " Q " + pts[i].x.toFixed(1) + " " + pts[i].y.toFixed(1) + " " + mx.toFixed(1) + " " + my.toFixed(1);
    }
    const last = pts[pts.length - 1];
    d += " L " + last.x.toFixed(1) + " " + last.y.toFixed(1);
    return d;
  }

  function createStemLayer(parent, d, carveClass, inkClass) {
    const carve = createSvgEl("path", { class: carveClass, d: d });
    const ink = createSvgEl("path", { class: inkClass, d: d });
    parent.appendChild(carve);
    parent.appendChild(ink);
    return { carve: carve, ink: ink, len: 0 };
  }

  function detectRowNeighbors(box) {
    const r = box.getBoundingClientRect();
    let hasLeft = false;
    let hasRight = false;
    const parent = box.parentElement;
    if (!parent) return { hasLeft: false, hasRight: false };

    const siblings = parent.querySelectorAll(":scope > .vine-box[data-vine='true']:not([hidden])");
    siblings.forEach(function (sib) {
      if (sib === box || sib.closest("[hidden]")) return;
      const sr = sib.getBoundingClientRect();
      // Check if sibling is on roughly the same horizontal row
      const verticalOverlap = Math.min(r.bottom, sr.bottom) - Math.max(r.top, sr.top);
      if (verticalOverlap > 40) {
        if (sr.right <= r.left + 8 && r.left - sr.right < 80) hasLeft = true;
        if (sr.left >= r.right - 8 && sr.left - r.right < 80) hasRight = true;
      }
    });
    return { hasLeft: hasLeft, hasRight: hasRight };
  }

  function buildLinoVineBorder(box, boxIndex) {
    if (box._growRaf) {
      cancelAnimationFrame(box._growRaf);
      box._growRaf = null;
    }
    const existing = box.querySelector(".lino-vine-svg");
    if (existing) existing.remove();

    const rect = box.getBoundingClientRect();
    const neighbors = detectRowNeighbors(box);
    const pad = 18;
    const w = Math.max(Math.round(rect.width) + pad * 2, 180);
    const h = Math.max(Math.round(rect.height) + pad * 2, 110);
    const perimHalf = (w - pad * 2) + (h - pad * 2);
    const twistCycles = Math.max(4.5, Math.round(perimHalf / 78));
    const seed = (boxIndex || 0) * 1.7 + 0.6;

    const svg = createSvgEl("svg", {
      class: "lino-vine-svg",
      viewBox: "0 0 " + w + " " + h,
      preserveAspectRatio: "none",
      "aria-hidden": "true"
    });

    // Render crisp linocut paths directly without heavy per-frame displacement filters for 60fps growth
    const art = createSvgEl("g", {});
    svg.appendChild(art);

    // Braided double-helix stems for left half & right half covering ALL 4 sides of the box
    const leftMainD = buildTwistingPathD(-1, w, h, pad, 0, 3.6, twistCycles, seed);
    const leftTendrilD = buildTwistingPathD(-1, w, h, pad, Math.PI, 4.4, twistCycles + 1.2, seed + 1.1);

    const rightMainD = buildTwistingPathD(1, w, h, pad, 0.4, 3.6, twistCycles + 0.3, seed + 2.2);
    const rightTendrilD = buildTwistingPathD(1, w, h, pad, Math.PI + 0.4, 4.4, twistCycles + 1.5, seed + 3.1);

    const leftTendril = createStemLayer(art, leftTendrilD, "lino-tendril-carve", "lino-tendril-ink");
    const leftMain = createStemLayer(art, leftMainD, "lino-stem-carve", "lino-stem-ink");
    const rightTendril = createStemLayer(art, rightTendrilD, "lino-tendril-carve", "lino-tendril-ink");
    const rightMain = createStemLayer(art, rightMainD, "lino-stem-carve", "lino-stem-ink");

    // Live curling shoot tips that wriggle at the advancing front while growing
    const leftTip = createSvgEl("path", { class: "lino-tip", d: "M 0 0 C 5 -4, 11 4, 15 -2" });
    const rightTip = createSvgEl("path", { class: "lino-tip", d: "M 0 0 C 5 -4, 11 4, 15 -2" });
    art.appendChild(leftTip);
    art.appendChild(rightTip);

    // Sequenced botanical attachments: each item pops in right when the growing vine reaches `u`
    const popItems = [];
    const bloomOrigins = [];

    function registerAttachment(side, u, el) {
      const target = el.querySelector(".lino-thorn, .lino-leaf-cluster, .lino-bloom") || el;
      target.style.transitionDelay = "0s";
      popItems.push({ side: side, u: u, target: target, popped: false });
      art.appendChild(el);
    }

    // Simple deterministic PRNG per box so each frame has unique organic asymmetry (stable on resize)
    let rngState = ((boxIndex || 0) + 1) * 9301 + 49297;
    function rand() {
      rngState = (rngState * 16807) % 2147483647;
      return (rngState - 1) / 2147483646;
    }

    // Exact corner normalized positions along the half-perimeter
    const halfW = (w - pad * 2) / 2;
    const sideH = h - pad * 2;
    const totalHalf = halfW + sideH + halfW + 18;
    const uBottomCorner = halfW / totalHalf;
    const uTopCorner = (halfW + sideH) / totalHalf;

    // Helpers to map horizontal percentage (0 = left edge, 1 = right edge) onto the actual growing vine half
    function placeOnTop(xFrac, kind, tiltDeg, scale) {
      const side = xFrac <= 0.5 ? -1 : 1;
      const distFromCorner = side < 0 ? xFrac * (w - pad * 2) : (1 - xFrac) * (w - pad * 2);
      const u = Math.min(0.97, uTopCorner + distFromCorner / totalHalf);
      const pt = sampleHalfPerimeter(side, u, w, h, pad);
      // Seated directly on the top vine (zero floating gap)
      const el =
        kind === "bud"
          ? createLinoBud(pt.x, pt.y + 1, tiltDeg, 0, scale)
          : createLinoUpturnedRose(pt.x, pt.y + 2, tiltDeg, 0, scale);
      registerAttachment(side, u, el);
      if (kind !== "bud") bloomOrigins.push({ x: pt.x, y: pt.y - 18 });
    }

    function placeOnBottom(xFrac, kind, tiltDeg, scale) {
      const side = xFrac <= 0.5 ? -1 : 1;
      const distFromCenter = Math.abs(xFrac - 0.5) * (w - pad * 2);
      const u = Math.max(0.03, Math.min(uBottomCorner - 0.02, distFromCenter / totalHalf));
      const pt = sampleHalfPerimeter(side, u, w, h, pad);
      // Seated directly on the bottom vine pointing outward/downward
      const el =
        kind === "bud"
          ? createLinoBud(pt.x, pt.y - 1, tiltDeg, 0, scale)
          : createLinoUpturnedRose(pt.x, pt.y - 1, tiltDeg, 0, scale);
      registerAttachment(side, u, el);
      if (kind !== "bud") bloomOrigins.push({ x: pt.x, y: pt.y + 18 });
    }

    function placeOnOuterSide(side, yFracFromBottom, kind, tiltDeg, scale) {
      const sharedSeam = side < 0 ? neighbors.hasLeft : neighbors.hasRight;
      if (sharedSeam) return;
      const u = uBottomCorner + (uTopCorner - uBottomCorner) * yFracFromBottom;
      const pt = sampleHalfPerimeter(side, u, w, h, pad);
      // Seated tightly onto the side cane
      const el =
        kind === "bud"
          ? createLinoBud(pt.x + side * 1, pt.y, tiltDeg, 0, scale)
          : createLinoUpturnedRose(pt.x + side * 2, pt.y + 2, tiltDeg, 0, scale);
      registerAttachment(side, u, el);
      if (kind !== "bud") bloomOrigins.push({ x: pt.x + side * 4, y: pt.y - 14 });
    }

    function placeOnOuterCorner(side, isTop, kind, tiltDeg, scale) {
      const sharedSeam = side < 0 ? neighbors.hasLeft : neighbors.hasRight;
      if (sharedSeam) return;
      const u = isTop ? uTopCorner : uBottomCorner;
      const pt = sampleHalfPerimeter(side, u, w, h, pad);
      // Tightly attached to the corner vine (fixing the detached offset!)
      const ox = side * 2;
      const oy = isTop ? 2 : -1;
      const el =
        kind === "bud"
          ? createLinoBud(pt.x + ox, pt.y + oy, tiltDeg, 0, scale)
          : createLinoUpturnedRose(pt.x + ox, pt.y + oy, tiltDeg, 0, scale);
      registerAttachment(side, u, el);
      if (kind !== "bud") bloomOrigins.push({ x: pt.x + ox, y: pt.y - 18 });
    }

    // --- 1. Asymmetrical thorns & serrated leaf clusters (independently varied per side) ---
    [-1, 1].forEach(function (side) {
      const sharedSeam = side < 0 ? neighbors.hasLeft : neighbors.hasRight;

      // Irregularly spaced thorns along bottom, side, and top
      const thornCount = w >= 460 ? 6 : 4;
      for (let i = 0; i < thornCount; i++) {
        const u = Math.min(0.95, Math.max(0.05, (i + 0.35 + rand() * 0.45) / thornCount));
        const isSideEdge = u > uBottomCorner && u < uTopCorner;
        if (sharedSeam && isSideEdge) continue;
        const pt = sampleHalfPerimeter(side, u, w, h, pad);
        const baseAngle = Math.atan2(pt.ny, pt.nx) * (180 / Math.PI);
        const sideFlip = rand() > 0.45 ? -24 : 184;
        registerAttachment(side, u, createLinoThorn(pt.x, pt.y, baseAngle + sideFlip, 0));
      }

      // Asymmetrical serrated 3-leaflet clusters (varied positions, angles, scales per side)
      const botLeafU = Math.max(0.08, uBottomCorner * (0.28 + rand() * 0.5));
      const botPt = sampleHalfPerimeter(side, botLeafU, w, h, pad);
      registerAttachment(
        side,
        botLeafU,
        createLinoLeafCluster(botPt.x, botPt.y, 90 + (rand() - 0.5) * 52, 0, 0.7 + rand() * 0.16)
      );

      if (!sharedSeam) {
        const sideLeafU = uBottomCorner + (uTopCorner - uBottomCorner) * (0.22 + rand() * 0.56);
        const sidePt = sampleHalfPerimeter(side, sideLeafU, w, h, pad);
        const normAng = side < 0 ? 180 : 0;
        registerAttachment(
          side,
          sideLeafU,
          createLinoLeafCluster(sidePt.x, sidePt.y, normAng + (side < 0 ? 22 : -22) + (rand() - 0.5) * 32, 0, 0.74 + rand() * 0.16)
        );
      }

      const topLeaf1U = uTopCorner + (1 - uTopCorner) * (0.14 + rand() * 0.32);
      const tl1 = sampleHalfPerimeter(side, topLeaf1U, w, h, pad);
      registerAttachment(
        side,
        topLeaf1U,
        createLinoLeafCluster(tl1.x, tl1.y, -90 + (rand() - 0.5) * 56, 0, 0.72 + rand() * 0.18)
      );

      if (w >= 460 || rand() > 0.45) {
        const topLeaf2U = uTopCorner + (1 - uTopCorner) * (0.58 + rand() * 0.28);
        const tl2 = sampleHalfPerimeter(side, topLeaf2U, w, h, pad);
        registerAttachment(
          side,
          topLeaf2U,
          createLinoLeafCluster(tl2.x, tl2.y, -90 + (rand() - 0.5) * 50, 0, 0.68 + rand() * 0.14)
        );
      }
    });

    // --- 2. Asymmetrical Flower & Bud Arrangements (zero left-right mirroring!) ---
    if (w >= 460) {
      // Cycle 3 distinct asymmetrical compositions across wide frames (hero, about, banner)
      const wideVariant = (boxIndex || 0) % 3;
      if (wideVariant === 0) {
        // Variant 0: Strong top-left corner rose, off-center top-right rose, bud on top-right corner; 3 staggered bottom roses
        placeOnOuterCorner(-1, true, "rose", -10, 1.06);
        placeOnTop(0.28, "bud", 14, 0.88);
        placeOnTop(0.68, "rose", 6, 0.86);
        placeOnOuterCorner(1, true, "bud", 22, 0.92);

        placeOnBottom(0.18, "rose", -162, 0.82);
        placeOnBottom(0.54, "rose", 168, 0.9);
        placeOnBottom(0.83, "rose", 156, 0.78);
        placeOnBottom(0.36, "bud", -144, 0.84);
        placeOnOuterCorner(1, false, "bud", 136, 0.82);
        if (h > 195) {
          placeOnOuterSide(-1, 0.42, "bud", -34, 0.86);
          placeOnOuterSide(1, 0.62, "rose", 18, 0.88);
        }
      } else if (wideVariant === 1) {
        // Variant 1: Opposite weight — big top-right corner rose, off-center top-left rose, bottom roses skewed left & right
        placeOnOuterCorner(-1, true, "bud", -20, 0.9);
        placeOnTop(0.33, "rose", -7, 0.88);
        placeOnTop(0.74, "bud", -16, 0.86);
        placeOnOuterCorner(1, true, "rose", 10, 1.04);

        placeOnBottom(0.24, "rose", -164, 0.88);
        placeOnBottom(0.64, "rose", 162, 0.82);
        placeOnBottom(0.87, "bud", 146, 0.84);
        placeOnOuterCorner(-1, false, "rose", -142, 0.76);
        if (h > 195) {
          placeOnOuterSide(-1, 0.58, "rose", -18, 0.86);
          placeOnOuterSide(1, 0.35, "bud", 32, 0.84);
        }
      } else {
        // Variant 2: Top-left rose + near-center rose + right-side rose; 3 asymmetrical bottom blooms
        placeOnOuterCorner(-1, true, "rose", -8, 1.0);
        placeOnTop(0.56, "rose", 8, 0.88);
        placeOnTop(0.82, "bud", 18, 0.84);

        placeOnBottom(0.15, "bud", -142, 0.86);
        placeOnBottom(0.34, "rose", -168, 0.86);
        placeOnBottom(0.72, "rose", 160, 0.84);
        placeOnOuterCorner(1, false, "rose", 142, 0.78);
        if (h > 195) {
          placeOnOuterSide(1, 0.52, "rose", 16, 0.86);
        }
      }
    } else {
      // Multi-column grid cards: pick distinct non-mirrored arrangements based on actual row position
      if (!neighbors.hasLeft && neighbors.hasRight) {
        // Leftmost card (free left edge): big top-left corner rose, off-center top bud, lower-left side bud, off-center bottom rose
        placeOnOuterCorner(-1, true, "rose", -10, 1.02);
        placeOnTop(0.64, "bud", 16, 0.88);
        if (h > 195) placeOnOuterSide(-1, 0.34, "bud", -30, 0.84);
        placeOnBottom(0.36, "rose", -164, 0.84);
        placeOnBottom(0.76, "bud", 148, 0.82);
      } else if (neighbors.hasLeft && neighbors.hasRight) {
        // Middle card (both side seams shared): asymmetrical top & bottom blooms
        placeOnTop(0.34, "rose", -6, 0.94);
        placeOnTop(0.76, "bud", 18, 0.86);
        placeOnBottom(0.66, "rose", 162, 0.84);
        placeOnBottom(0.26, "bud", -146, 0.82);
      } else if (neighbors.hasLeft && !neighbors.hasRight) {
        // Rightmost card (NOT a mirror of leftmost!): off-center top rose, top-right bud, mid-right outer rose, bottom-right bud + bottom-left-ish rose
        placeOnTop(0.34, "rose", -8, 0.94);
        placeOnOuterCorner(1, true, "bud", 20, 0.9);
        if (h > 195) placeOnOuterSide(1, 0.56, "rose", 16, 0.9);
        placeOnOuterCorner(1, false, "bud", 138, 0.82);
        placeOnBottom(0.58, "rose", 168, 0.82);
      } else {
        // Standalone narrow card (e.g., stacked on mobile)
        placeOnOuterCorner(-1, true, "rose", -9, 0.98);
        placeOnTop(0.68, "bud", 16, 0.86);
        if (h > 195) placeOnOuterSide(1, 0.52, "rose", 15, 0.86);
        placeOnBottom(0.42, "rose", -166, 0.82);
      }
    }

    box._bloomSpots = bloomOrigins;
    box.appendChild(svg);

    // Measure true path lengths and hide completely (blank state!)
    const stems = [
      { layer: leftMain, side: -1, lag: 0 },
      { layer: leftTendril, side: -1, lag: 0.045 },
      { layer: rightMain, side: 1, lag: 0.03 },
      { layer: rightTendril, side: 1, lag: 0.075 }
    ];
    stems.forEach(function (s) {
      const len = s.layer.carve.getTotalLength();
      s.layer.len = len;
      [s.layer.carve, s.layer.ink].forEach(function (p) {
        p.style.strokeDasharray = String(len);
        p.style.strokeDashoffset = String(len);
        p.style.visibility = "hidden";
      });
    });

    box._vineState = {
      stems: stems,
      leftMain: leftMain,
      rightMain: rightMain,
      leftTip: leftTip,
      rightTip: rightTip,
      popItems: popItems,
      grown: false
    };
  }

  function setBoxProgress(box, rawProgress, elapsedMs) {
    const st = box._vineState;
    if (!st) return;

    // Organic time-lapse plant growth easing with slight natural growth surges
    const p = Math.max(0, Math.min(1, rawProgress));
    const smooth = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
    const pulse = Math.sin(p * Math.PI * 5) * 0.012 * (1 - p);
    const baseProg = Math.max(0, Math.min(1, smooth + pulse));

    st.stems.forEach(function (s) {
      const localP = Math.max(0, Math.min(1, (baseProg - s.lag) / (1 - s.lag)));
      const offset = s.layer.len * (1 - localP);
      const vis = localP > 0.002 ? "visible" : "hidden";
      s.layer.carve.style.visibility = vis;
      s.layer.ink.style.visibility = vis;
      s.layer.carve.style.strokeDashoffset = String(offset);
      s.layer.ink.style.strokeDashoffset = String(offset);
    });

    // Update live wriggling shoot tips while actively growing
    [
      { main: st.leftMain, tip: st.leftTip, lag: 0, phase: 0 },
      { main: st.rightMain, tip: st.rightTip, lag: 0.03, phase: 2.1 }
    ].forEach(function (item) {
      const localP = Math.max(0, Math.min(1, (baseProg - item.lag) / (1 - item.lag)));
      if (localP > 0.01 && localP < 0.985) {
        const dist = localP * item.main.len;
        const pt = item.main.carve.getPointAtLength(dist);
        const prev = item.main.carve.getPointAtLength(Math.max(0, dist - 5));
        const ang = Math.atan2(pt.y - prev.y, pt.x - prev.x) * (180 / Math.PI);
        const wiggle = Math.sin(elapsedMs * 0.018 + item.phase) * 28;
        item.tip.style.opacity = "1";
        item.tip.setAttribute(
          "transform",
          "translate(" + pt.x.toFixed(1) + " " + pt.y.toFixed(1) + ") rotate(" + (ang + wiggle).toFixed(1) + ")"
        );
      } else {
        item.tip.style.opacity = "0";
      }
    });

    // Trigger thorns, leaves, buds, and roses only when their popped state changes
    st.popItems.forEach(function (item) {
      const sideLag = item.side < 0 ? 0 : 0.03;
      const sideP = Math.max(0, Math.min(1, (baseProg - sideLag) / (1 - sideLag)));
      const shouldPop = sideP >= item.u;
      if (shouldPop !== item.popped) {
        item.popped = shouldPop;
        item.target.classList.toggle("lino-popped", shouldPop);
      }
    });
  }

  function animateBoxGrow(box, durationMs) {
    if (!box._vineState) return;
    if (box._growRaf) cancelAnimationFrame(box._growRaf);
    const dur = durationMs || 3000;
    const start = performance.now();
    box._vineState.grown = false;
    box._vineState.growing = true;
    box.classList.remove("vine-grown");

    function step(now) {
      const elapsed = now - start;
      const p = Math.min(1, elapsed / dur);
      setBoxProgress(box, p, elapsed);
      if (p < 1) {
        box._growRaf = requestAnimationFrame(step);
      } else {
        box._growRaf = null;
        box._vineState.growing = false;
        box._vineState.grown = true;
        box.classList.add("vine-grown");
      }
    }

    box._growRaf = requestAnimationFrame(step);
  }

  function dropPetalFromBox(box) {
    if (petalsPaused || !box.classList.contains("vine-grown") || !box._bloomSpots || !box._bloomSpots.length) return;
    const spot = box._bloomSpots[Math.floor(Math.random() * box._bloomSpots.length)];
    const petal = document.createElement("span");
    petal.className = "border-petal";
    petal.style.left = (spot.x - 18) + "px";
    petal.style.top = (spot.y - 14) + "px";
    const drift1 = (Math.random() > 0.5 ? 1 : -1) * (16 + Math.random() * 24);
    const drift2 = drift1 + (Math.random() > 0.5 ? 1 : -1) * (12 + Math.random() * 22);
    petal.style.setProperty("--drift-x", drift1.toFixed(0) + "px");
    petal.style.setProperty("--drift-x-end", drift2.toFixed(0) + "px");
    box.appendChild(petal);
    setTimeout(function () {
      petal.remove();
    }, 4900);
  }

  const vineBoxes = Array.from(document.querySelectorAll(".vine-box[data-vine='true']")).filter(function (box) {
    return !box.closest("[hidden]");
  });
  if (vineBoxes.length > 0) {
    function ensureBuilt(box, idx) {
      if (!box._vineState) {
        buildLinoVineBorder(box, idx);
      }
    }

    let boxObserver = null;
    if ("IntersectionObserver" in window && !prefersReduced) {
      boxObserver = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              const targetBox = entry.target;
              const idx = vineBoxes.indexOf(targetBox);
              boxObserver.unobserve(targetBox);
              ensureBuilt(targetBox, idx);
              if (petalsPaused) {
                setBoxProgress(targetBox, 1, 0);
                targetBox._vineState.grown = true;
                targetBox.classList.add("vine-grown");
              } else {
                setTimeout(function () {
                  animateBoxGrow(targetBox, 3100);
                }, 240);
              }
            }
          });
        },
        { rootMargin: "120px 0px", threshold: 0.08 }
      );
      vineBoxes.forEach(function (box) {
        boxObserver.observe(box);
      });
    } else {
      vineBoxes.forEach(function (box, idx) {
        ensureBuilt(box, idx);
        setBoxProgress(box, 1, 0);
        if (box._vineState) box._vineState.grown = true;
        box.classList.add("vine-grown");
      });
    }

    window._rcvhFinishVines = function () {
      vineBoxes.forEach(function (box, idx) {
        if (box._growRaf) {
          cancelAnimationFrame(box._growRaf);
          box._growRaf = null;
        }
        if (box._vineState && !box._vineState.grown) {
          box._vineState.growing = false;
          setBoxProgress(box, 1, 0);
          box._vineState.grown = true;
          box.classList.add("vine-grown");
        }
      });
    };

    window._rcvhReplayGrow = function () {
      vineBoxes.forEach(function (box, idx) {
        if (box._growRaf) {
          cancelAnimationFrame(box._growRaf);
          box._growRaf = null;
        }
        box.classList.remove("vine-grown");
        const r = box.getBoundingClientRect();
        if (r.top < window.innerHeight && r.bottom > 0) {
          buildLinoVineBorder(box, idx);
        } else {
          const oldSvg = box.querySelector(".lino-vine-svg");
          if (oldSvg) oldSvg.remove();
          box._vineState = null;
        }
      });
      setTimeout(function () {
        vineBoxes.forEach(function (box) {
          const r = box.getBoundingClientRect();
          if (r.top < window.innerHeight && r.bottom > 0) {
            animateBoxGrow(box, 3100);
          } else if (boxObserver) {
            boxObserver.observe(box);
          }
        });
      }, 240);
    };

    if (!prefersReduced) {
      setInterval(function () {
        if (petalsPaused || document.hidden) return;
        const visible = vineBoxes.filter(function (box) {
          const r = box.getBoundingClientRect();
          return r.top < window.innerHeight && r.bottom > 0 && box.classList.contains("vine-grown");
        });
        if (visible.length > 0) {
          const pick = visible[Math.floor(Math.random() * visible.length)];
          dropPetalFromBox(pick);
        }
      }, 3000);
    }

    // Only rebuild frames on meaningful horizontal width changes (ignores mobile address-bar scroll resize)
    let lastViewportWidth = window.innerWidth;
    let resizeTimer = null;
    window.addEventListener("resize", function () {
      const currentWidth = window.innerWidth;
      if (Math.abs(currentWidth - lastViewportWidth) < 8) return;
      lastViewportWidth = currentWidth;

      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        vineBoxes.forEach(function (box, idx) {
          if (!box._vineState) return;
          const wasGrown = box.classList.contains("vine-grown");
          const wasGrowing = Boolean(box._vineState.growing);
          buildLinoVineBorder(box, idx);
          if (wasGrown) {
            setBoxProgress(box, 1, 0);
            box._vineState.grown = true;
            box.classList.add("vine-grown");
          } else if (wasGrowing) {
            animateBoxGrow(box, 2200);
          }
        });
      }, 240);
    });
  }

  /* ------------------------------------------------------------------------
     3b. Responsive Silent Promo Video (Desktop 16:9 / Mobile 9:16)
     ------------------------------------------------------------------------ */
  const promoVideo = document.querySelector("video[data-promo]");
  if (promoVideo) {
    const promoWrap = promoVideo.closest(".promo-video");
    const promoToggle = promoWrap ? promoWrap.querySelector(".promo-video__toggle") : null;
    const mobileMq = window.matchMedia ? window.matchMedia("(max-width: 820px)") : null;
    const saveData = Boolean(navigator.connection && navigator.connection.saveData);
    const debugVideo =
      typeof URLSearchParams !== "undefined" &&
      new URLSearchParams(window.location.search).get("debug") === "video";

    let loadedVariant = null;
    let userPaused = false;
    let isVisible = false;
    let playInFlight = false;
    let lastPlayError = "";

    let debugBox = null;
    if (debugVideo) {
      debugBox = document.createElement("pre");
      debugBox.id = "video-debug-box";
      debugBox.style.cssText =
        "position:fixed;left:8px;bottom:8px;z-index:9999;margin:0;padding:8px 10px;" +
        "max-width:calc(100vw - 16px);background:rgba(11,5,18,0.9);color:#f8e8ee;" +
        "border:1px solid rgba(242,212,223,0.4);border-radius:6px;font:11px/1.35 monospace;" +
        "white-space:pre-wrap;pointer-events:none;";
      document.body.appendChild(debugBox);
    }

    function getVariant() {
      return mobileMq && mobileMq.matches ? "mobile" : "desktop";
    }

    function applyPoster(variant) {
      const nextPoster = variant === "mobile" ? promoVideo.dataset.mobilePoster : promoVideo.dataset.desktopPoster;
      if (nextPoster && promoVideo.getAttribute("poster") !== nextPoster) {
        promoVideo.setAttribute("poster", nextPoster);
      }
    }

    function canAutoplay() {
      return !manualMotionPaused && !saveData && !userPaused;
    }

    function getExpectedSrc(variant) {
      return variant === "mobile" ? promoVideo.dataset.mobileH264 || "" : promoVideo.dataset.desktopH264 || "";
    }

    function matchesVariant(variant) {
      const expected = getExpectedSrc(variant);
      const active = promoVideo.currentSrc || promoVideo.getAttribute("src") || "";
      return Boolean(expected && active.endsWith(expected));
    }

    function updateDebugBox() {
      if (!debugBox) return;
      const activeSrc = promoVideo.currentSrc || promoVideo.getAttribute("src") || "";
      const srcBasename = activeSrc ? activeSrc.split("/").pop() : "(none)";
      debugBox.textContent =
        "variant: " + getVariant() + "\n" +
        "paused: " + promoVideo.paused + " | time: " + promoVideo.currentTime.toFixed(2) + "\n" +
        "readyState: " + promoVideo.readyState + " | netState: " + promoVideo.networkState + "\n" +
        "muted: " + promoVideo.muted + " | playsInline: " + promoVideo.playsInline + "\n" +
        "prefersReduced: " + prefersReduced + " | petalsPaused: " + petalsPaused + "\n" +
        "saveData: " + saveData + " | isVisible: " + isVisible + "\n" +
        "src: " + srcBasename + "\n" +
        "lastError: " + (lastPlayError || "(none)");
    }

    function ensureInlineMutedProps(allowAutoplay) {
      promoVideo.muted = true;
      promoVideo.defaultMuted = true;
      promoVideo.playsInline = true;
      promoVideo.loop = true;
      promoVideo.setAttribute("muted", "");
      promoVideo.setAttribute("playsinline", "");
      promoVideo.setAttribute("webkit-playsinline", "");
      promoVideo.autoplay = Boolean(allowAutoplay);
      if (allowAutoplay) {
        promoVideo.setAttribute("autoplay", "");
      } else {
        promoVideo.removeAttribute("autoplay");
      }
    }

    function loadVariant(variant) {
      ensureInlineMutedProps(canAutoplay());
      if (matchesVariant(variant)) {
        loadedVariant = variant;
        updateDebugBox();
        return;
      }
      const expectedSrc = getExpectedSrc(variant);
      while (promoVideo.firstChild) {
        promoVideo.removeChild(promoVideo.firstChild);
      }
      promoVideo.preload = "auto";
      if (expectedSrc) {
        promoVideo.src = expectedSrc;
      }
      promoVideo.load();
      loadedVariant = variant;
      updateDebugBox();
    }

    function syncButton() {
      if (promoToggle) {
        const paused = promoVideo.paused;
        promoToggle.textContent = paused ? "Play" : "Pause";
        promoToggle.setAttribute("aria-pressed", String(paused));
        promoToggle.setAttribute("aria-label", paused ? "Play promo video" : "Pause promo video");
      }
      updateDebugBox();
    }

    function attemptPlay() {
      ensureInlineMutedProps(canAutoplay());
      const variant = getVariant();
      if (loadedVariant !== variant || !matchesVariant(variant)) {
        loadVariant(variant);
      }
      if (playInFlight || !promoVideo.paused) {
        syncButton();
        return;
      }
      playInFlight = true;
      let p;
      try {
        p = promoVideo.play();
      } catch (err) {
        playInFlight = false;
        lastPlayError = err && err.name ? err.name + ": " + err.message : String(err);
        syncButton();
        return;
      }
      if (p && typeof p.then === "function") {
        p.then(function () {
          playInFlight = false;
          syncButton();
        }).catch(function (err) {
          playInFlight = false;
          lastPlayError = err && err.name ? err.name + ": " + err.message : String(err);
          syncButton();
        });
      } else {
        playInFlight = false;
        syncButton();
      }
    }

    function onFirstGestureUnlock() {
      if (promoVideo.paused && isVisible && canAutoplay()) {
        attemptPlay();
      }
    }

    const unlockEvents = ["touchend", "pointerup", "click", "keydown"];
    function removeGestureUnlockListeners() {
      unlockEvents.forEach(function (evt) {
        document.removeEventListener(evt, onFirstGestureUnlock);
      });
    }

    unlockEvents.forEach(function (evt) {
      document.addEventListener(evt, onFirstGestureUnlock, { passive: true });
    });

    promoVideo.addEventListener("loadedmetadata", function () {
      if (promoVideo.paused && isVisible && canAutoplay()) {
        attemptPlay();
      } else {
        updateDebugBox();
      }
    });

    promoVideo.addEventListener("canplay", function () {
      if (promoVideo.paused && isVisible && canAutoplay()) {
        attemptPlay();
      } else {
        updateDebugBox();
      }
    });

    promoVideo.addEventListener("error", function () {
      const mediaErr = promoVideo.error;
      lastPlayError = mediaErr ? "MediaError(" + mediaErr.code + ")" : "VideoError";
      updateDebugBox();
    });

    promoVideo.addEventListener("playing", function () {
      lastPlayError = "";
      removeGestureUnlockListeners();
      syncButton();
    });

    promoVideo.addEventListener("pause", function () {
      syncButton();
    });

    promoVideo.addEventListener("click", function () {
      if (promoVideo.paused) {
        userPaused = false;
        isVisible = true;
        attemptPlay();
      }
    });

    applyPoster(getVariant());
    ensureInlineMutedProps(canAutoplay());

    if (!canAutoplay()) {
      promoVideo.pause();
      syncButton();
    } else {
      syncButton();
      const initialRect = promoVideo.getBoundingClientRect();
      if (initialRect.bottom > 0 && initialRect.top < (window.innerHeight || document.documentElement.clientHeight)) {
        isVisible = true;
        attemptPlay();
      }
    }

    if (debugVideo) {
      setInterval(updateDebugBox, 500);
    }

    if ("IntersectionObserver" in window) {
      const promoObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            isVisible = true;
            if (canAutoplay()) {
              attemptPlay();
            } else {
              promoVideo.pause();
              syncButton();
            }
          } else {
            isVisible = false;
            promoVideo.pause();
            syncButton();
          }
        });
      }, { threshold: 0.15 });
      promoObserver.observe(promoVideo);
    } else {
      isVisible = true;
      if (canAutoplay()) {
        attemptPlay();
      }
    }

    document.addEventListener("visibilitychange", function () {
      if (document.hidden) {
        promoVideo.pause();
        syncButton();
      } else if (isVisible && canAutoplay()) {
        attemptPlay();
      }
    });

    if (promoToggle) {
      promoToggle.addEventListener("click", function () {
        if (promoVideo.paused) {
          userPaused = false;
          attemptPlay();
        } else {
          userPaused = true;
          promoVideo.pause();
          syncButton();
        }
      });
    }

    window._rcvhSyncPromoMotion = function (paused) {
      if (paused) {
        promoVideo.pause();
        syncButton();
      } else if (isVisible && !userPaused && !saveData) {
        attemptPlay();
      }
    };

    if (mobileMq && typeof mobileMq.addEventListener === "function") {
      mobileMq.addEventListener("change", function () {
        const nextVariant = getVariant();
        applyPoster(nextVariant);
        if (loadedVariant && loadedVariant !== nextVariant) {
          const shouldResume = !promoVideo.paused || (isVisible && canAutoplay());
          loadedVariant = null;
          if (shouldResume) {
            attemptPlay();
          }
        }
      });
    }
  }

  /* ------------------------------------------------------------------------
     3c. Photo Gallery Navigation Arrows
     ------------------------------------------------------------------------ */
  document.querySelectorAll(".photo-scroller").forEach(function (scroller) {
    let wrap = scroller.closest(".photo-scroller-wrap");
    if (!wrap) {
      wrap = document.createElement("div");
      wrap.className = "photo-scroller-wrap";
      scroller.parentNode.insertBefore(wrap, scroller);
      wrap.appendChild(scroller);
    }

    function makeArrow(dir) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "photo-nav-btn photo-nav-btn--" + dir;
      btn.setAttribute("aria-label", dir === "next" ? "Next photos" : "Previous photos");
      const points = dir === "next" ? "9 6 15 12 9 18" : "15 6 9 12 15 18";
      btn.innerHTML =
        '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="' +
        points +
        '"></polyline></svg>';
      return btn;
    }

    const prevBtn = makeArrow("prev");
    const nextBtn = makeArrow("next");
    wrap.appendChild(prevBtn);
    wrap.appendChild(nextBtn);

    function getStep() {
      const slide = scroller.querySelector(".photo-slide");
      if (!slide) return 316;
      const gap = parseFloat(window.getComputedStyle(scroller).gap) || 16;
      return slide.getBoundingClientRect().width + gap;
    }

    function syncArrows() {
      const maxScroll = scroller.scrollWidth - scroller.clientWidth;
      const canPrev = scroller.scrollLeft > 4;
      const canNext = maxScroll > 4 && scroller.scrollLeft < maxScroll - 4;
      prevBtn.classList.toggle("is-hidden", !canPrev);
      prevBtn.disabled = !canPrev;
      nextBtn.classList.toggle("is-hidden", !canNext);
      nextBtn.disabled = !canNext;
    }

    prevBtn.addEventListener("click", function () {
      scroller.scrollBy({
        left: -getStep(),
        behavior: prefersReduced ? "auto" : "smooth"
      });
    });

    nextBtn.addEventListener("click", function () {
      scroller.scrollBy({
        left: getStep(),
        behavior: prefersReduced ? "auto" : "smooth"
      });
    });

    scroller.addEventListener("scroll", syncArrows, { passive: true });
    window.addEventListener("resize", syncArrows, { passive: true });
    syncArrows();
  });

  /* ------------------------------------------------------------------------
     3d. Contact Form AJAX Submission
     ------------------------------------------------------------------------ */
  const contactForm = document.getElementById("contact-form");
  if (contactForm) {
    const contactStatus = document.getElementById("contact-status");
    const submitBtn = contactForm.querySelector(".contact-form__submit");
    const defaultSubmitLabel = submitBtn ? submitBtn.innerHTML : "Send Message &rarr;";
    const ajaxAction = contactForm.getAttribute("data-ajax-action") || contactForm.action;

    function setContactStatus(text, variant) {
      if (!contactStatus) return;
      contactStatus.textContent = text;
      contactStatus.classList.remove("contact-form__status--success", "contact-form__status--error");
      if (variant) {
        contactStatus.classList.add("contact-form__status--" + variant);
      }
    }

    contactForm.addEventListener("submit", async function (e) {
      e.preventDefault();
      if (!contactForm.reportValidity()) return;

      const botcheck = contactForm.querySelector('input[name="botcheck"]');
      if (botcheck && botcheck.checked) {
        contactForm.reset();
        setContactStatus(
          "Thanks for reaching out to us! Your message has been sent and we'll reply from rosecityvarietyhour@gmail.com.",
          "success"
        );
        return;
      }

      const topicSelect = contactForm.querySelector("#contact-topic");
      const subjectInput = contactForm.querySelector('input[name="subject"]');
      if (subjectInput && topicSelect && topicSelect.value) {
        subjectInput.value = "Rose City Variety Hour (" + topicSelect.value + ")";
      }

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = "Sending...";
      }
      setContactStatus("", "");

      const formData = new FormData(contactForm);
      const payload = {};
      formData.forEach(function (val, key) {
        if (key !== "botcheck") {
          payload[key] = val;
        }
      });

      const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
      const timeoutId = controller
        ? window.setTimeout(function () {
            controller.abort();
          }, 12000)
        : null;

      try {
        const fetchOpts = {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify(payload)
        };
        if (controller) {
          fetchOpts.signal = controller.signal;
        }
        const res = await fetch(ajaxAction, fetchOpts);
        let data = {};
        try {
          data = await res.json();
        } catch (parseErr) {}

        if (res.ok && data.success === true) {
          contactForm.reset();
          setContactStatus(
            "Thanks for reaching out to us! Your message has been sent and we'll reply from rosecityvarietyhour@gmail.com.",
            "success"
          );
        } else {
          console.error("Contact form error:", res.status, data);
          const apiReason = data && typeof data.message === "string" && data.message.trim() ? data.message.trim() : "";
          setContactStatus(
            apiReason
              ? "Could not send (" + apiReason + "). Please try again or email rosecityvarietyhour@gmail.com directly."
              : "Could not send right now. Please try again or email rosecityvarietyhour@gmail.com directly.",
            "error"
          );
        }
      } catch (err) {
        if (err && err.name === "AbortError") {
          setContactStatus(
            "Sending took too long. Please try again or email rosecityvarietyhour@gmail.com directly.",
            "error"
          );
        } else {
          console.error("Contact form network error:", err);
          const reason = err && err.message ? err.message : "Network blocked";
          setContactStatus(
            "Could not reach the email service (" + reason + "). Check browser privacy shields or email rosecityvarietyhour@gmail.com directly.",
            "error"
          );
        }
      } finally {
        if (timeoutId !== null) {
          clearTimeout(timeoutId);
        }
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = defaultSubmitLabel;
        }
      }
    });
  }

  /* ------------------------------------------------------------------------
     4. Localhost-Only Live In-Browser Copy Editor + Save to GitHub + Replay
     ------------------------------------------------------------------------ */
  const isLocalHost =
    window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1" ||
    window.location.protocol === "file:";

  const isMobilePreviewFrame =
    window.self !== window.top &&
    window.location.search.indexOf("preview=mobile") !== -1;

  const fields = document.querySelectorAll(".editable-copy[data-key]");
  const editorBar = document.getElementById("editor-bar");

  if (!isLocalHost || isMobilePreviewFrame) {
    fields.forEach(function (el) {
      el.setAttribute("contenteditable", "false");
    });
    document.body.classList.add("hide-hints");
    if (editorBar) editorBar.hidden = true;
    return;
  }

  if (editorBar) {
    editorBar.hidden = false;
    if (!document.getElementById("replay-grow-btn")) {
      const replayBtn = document.createElement("button");
      replayBtn.type = "button";
      replayBtn.id = "replay-grow-btn";
      replayBtn.className = "editor-btn";
      replayBtn.textContent = "Replay grow";
      replayBtn.addEventListener("click", function () {
        if (typeof window._rcvhReplayGrow === "function") {
          window._rcvhReplayGrow();
        }
      });
      editorBar.appendChild(replayBtn);
    }

    if (!document.getElementById("mobile-preview-btn")) {
      const mobileBtn = document.createElement("button");
      mobileBtn.type = "button";
      mobileBtn.id = "mobile-preview-btn";
      mobileBtn.className = "editor-btn";
      mobileBtn.textContent = "Mobile view";

      let previewModal = null;

      function closeMobilePreview() {
        if (!previewModal) return;
        previewModal.remove();
        previewModal = null;
        document.body.classList.remove("mobile-preview-open");
        document.removeEventListener("keydown", onPreviewKey);
        if (typeof window._rcvhSyncPromoMotion === "function" && !manualMotionPaused) {
          window._rcvhSyncPromoMotion(false);
        }
      }

      function onPreviewKey(e) {
        if (e.key === "Escape") closeMobilePreview();
      }

      function openMobilePreview() {
        if (previewModal) return;
        if (typeof window._rcvhSyncPromoMotion === "function") {
          window._rcvhSyncPromoMotion(true);
        }

        const url = new URL(window.location.href);
        url.searchParams.set("preview", "mobile");

        const modal = document.createElement("div");
        modal.className = "mobile-preview-modal";
        modal.setAttribute("role", "dialog");
        modal.setAttribute("aria-modal", "true");
        modal.setAttribute("aria-label", "Mobile viewport preview");
        modal.innerHTML =
          '<div class="mobile-preview-bar">' +
          '<span class="mobile-preview-title">Mobile Preview</span>' +
          '<div class="mobile-preview-sizes" role="group" aria-label="Viewport size">' +
          '<button type="button" class="editor-btn is-active" data-w="390" data-h="844">Phone (390px)</button>' +
          '<button type="button" class="editor-btn" data-w="360" data-h="780">Small (360px)</button>' +
          '<button type="button" class="editor-btn" data-w="768" data-h="1024">Tablet (768px)</button>' +
          '</div>' +
          '<button type="button" class="editor-btn editor-btn--github" data-close>Close</button>' +
          '</div>' +
          '<div class="mobile-preview-device">' +
          '<iframe class="mobile-preview-frame" title="Mobile site preview"></iframe>' +
          '</div>';

        const device = modal.querySelector(".mobile-preview-device");
        const frame = modal.querySelector(".mobile-preview-frame");
        frame.src = url.toString();

        function setSize(w, h) {
          device.style.setProperty("--preview-w", w + "px");
          device.style.setProperty("--preview-h", h + "px");
        }
        setSize(390, 844);

        modal.querySelectorAll(".mobile-preview-sizes button").forEach(function (btn) {
          btn.addEventListener("click", function () {
            modal.querySelectorAll(".mobile-preview-sizes button").forEach(function (b) {
              b.classList.remove("is-active");
            });
            btn.classList.add("is-active");
            setSize(btn.getAttribute("data-w"), btn.getAttribute("data-h"));
          });
        });

        modal.querySelector("[data-close]").addEventListener("click", closeMobilePreview);
        modal.addEventListener("click", function (e) {
          if (e.target === modal) closeMobilePreview();
        });

        document.body.appendChild(modal);
        document.body.classList.add("mobile-preview-open");
        document.addEventListener("keydown", onPreviewKey);
        previewModal = modal;
      }

      mobileBtn.addEventListener("click", openMobilePreview);
      editorBar.appendChild(mobileBtn);
    }
  }

  const pagePath =
    document.body.getAttribute("data-page") ||
    window.location.pathname.replace(/^\/+/, "") ||
    "index.html";
  const STORAGE_KEY = "rcvh_copy_" + pagePath;
  const PENDING_KEY = "rcvh_pending_" + pagePath;
  const statusEl = document.getElementById("save-status");
  const githubBtn = document.getElementById("save-github-btn");
  const toggleHintsBtn = document.getElementById("toggle-hints-btn");
  let saveTimer = null;

  try {
    if (localStorage.getItem(PENDING_KEY) === "1") {
      const cached = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
      fields.forEach(function (el) {
        const k = el.getAttribute("data-key");
        if (typeof cached[k] === "string") {
          el.innerText = cached[k];
        }
      });
    }
  } catch (err) {}

  function collectCopy() {
    const data = {};
    fields.forEach(function (el) {
      data[el.getAttribute("data-key")] = el.innerText.replace(/\r\n/g, "\n").trimEnd();
    });
    return data;
  }

  function saveCopy() {
    const data = collectCopy();
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (err) {}

    fetch("/save", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ page: pagePath, updates: data })
    })
      .then(function (res) {
        if (res.ok) {
          try {
            localStorage.setItem(PENDING_KEY, "0");
          } catch (e) {}
          if (statusEl) statusEl.textContent = "Saved to " + pagePath;
        } else {
          try {
            localStorage.setItem(PENDING_KEY, "1");
          } catch (e) {}
          if (statusEl) statusEl.textContent = "Saved in browser";
        }
      })
      .catch(function () {
        try {
          localStorage.setItem(PENDING_KEY, "1");
        } catch (e) {}
        if (statusEl) statusEl.textContent = "Saved in browser";
      });
  }

  fields.forEach(function (el) {
    el.setAttribute("contenteditable", "true");
    el.setAttribute("spellcheck", "true");
    el.addEventListener("input", function () {
      if (statusEl) statusEl.textContent = "Saving...";
      clearTimeout(saveTimer);
      saveTimer = setTimeout(saveCopy, 350);
    });
  });

  if (toggleHintsBtn) {
    toggleHintsBtn.addEventListener("click", function () {
      const hidden = document.body.classList.toggle("hide-hints");
      toggleHintsBtn.textContent = hidden ? "Show box notes" : "Hide box notes";
    });
  }

  if (githubBtn) {
    githubBtn.addEventListener("click", function () {
      clearTimeout(saveTimer);
      const data = collectCopy();
      githubBtn.disabled = true;
      if (statusEl) statusEl.textContent = "Pushing to GitHub...";

      fetch("/push-github", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ page: pagePath, updates: data })
      })
        .then(function (res) {
          return res.json().catch(function () {
            return { ok: false };
          });
        })
        .then(function (result) {
          githubBtn.disabled = false;
          if (result && result.ok) {
            try {
              localStorage.setItem(PENDING_KEY, "0");
            } catch (e) {}
            if (statusEl) statusEl.textContent = result.message || "Saved to GitHub";
          } else {
            if (statusEl) {
              statusEl.textContent =
                result && result.error ? "GitHub error: " + result.error : "GitHub push failed";
            }
          }
        })
        .catch(function () {
          githubBtn.disabled = false;
          if (statusEl) statusEl.textContent = "Start local server to push";
        });
    });
  }
})();
