/* ===== START: ACCOUNT PAGE INTERACTIONS ===== */
(() => {
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = matchMedia("(pointer: fine)").matches;

  /* ===== START: SITE-WIDE CURSOR ===== */
  const cursorDot = document.querySelector(".cursor-dot");
  const cursorRing = document.querySelector(".cursor-ring");
  const cursorLabel = cursorRing && cursorRing.querySelector("span");
  if (finePointer && cursorDot && cursorRing) {
    const root = document.documentElement;
    root.classList.add("has-cursor");
    let targetX = -100;
    let targetY = -100;
    let ringX = -100;
    let ringY = -100;
    let cursorOn = false;
    let pointerFrame = 0;
    let previousPointerFrame = 0;

    function renderCursor(now) {
      pointerFrame = 0;
      if (!cursorOn) return;
      const dt = previousPointerFrame
        ? Math.min((now - previousPointerFrame) / 1000, 0.05)
        : 1 / 60;
      previousPointerFrame = now;
      const easing = reducedMotion ? 1 : 1 - Math.exp(-24 * dt);
      ringX += (targetX - ringX) * easing;
      ringY += (targetY - ringY) * easing;
      cursorDot.style.transform = `translate3d(${targetX}px, ${targetY}px, 0)`;
      cursorRing.style.transform = `translate3d(${ringX}px, ${ringY}px, 0) translate(-50%, -50%)`;
      if (Math.abs(targetX - ringX) > 0.1 || Math.abs(targetY - ringY) > 0.1) {
        pointerFrame = requestAnimationFrame(renderCursor);
      }
    }

    addEventListener(
      "pointermove",
      (event) => {
        if (event.pointerType === "touch") return;
        targetX = event.clientX;
        targetY = event.clientY;
        if (!cursorOn) {
          cursorOn = true;
          ringX = targetX;
          ringY = targetY;
          cursorDot.classList.add("on");
          cursorRing.classList.add("on");
        }
        if (!pointerFrame) pointerFrame = requestAnimationFrame(renderCursor);
      },
      { passive: true },
    );
    document.documentElement.addEventListener("pointerleave", () => {
      cursorOn = false;
      cursorDot.classList.remove("on");
      cursorRing.classList.remove("on");
      cancelAnimationFrame(pointerFrame);
      pointerFrame = 0;
      previousPointerFrame = 0;
    });
    addEventListener("pointerdown", () => cursorRing.classList.add("down"));
    addEventListener("pointerup", () => cursorRing.classList.remove("down"));
    document.addEventListener("pointerover", (event) => {
      const target = event.target instanceof Element ? event.target : null;
      if (!target) return;
      const labelled = target.closest("[data-cursor]");
      const interactive = target.closest(
        'a, button, [role="button"], summary, label, select',
      );
      cursorRing.classList.toggle("link", !!(interactive || labelled));
      cursorRing.classList.toggle("has-label", !!labelled);
      if (labelled && cursorLabel) {
        cursorLabel.textContent = labelled.dataset.cursor;
      }
      cursorRing.classList.toggle(
        "text",
        !!target.closest("input, textarea"),
      );
    });
  }
  /* ===== END: SITE-WIDE CURSOR ===== */

  /* ===== START: LAMP AND ACCOUNT FORM CONTROLS ===== */
  const stage = document.querySelector("[data-account-stage]");
  const card = document.querySelector("[data-account-card]");
  const rope = document.querySelector("[data-lamp-rope]");
  const hint = document.querySelector("[data-lamp-hint]");
  const title = document.querySelector("[data-account-title]");
  const intro = document.querySelector("[data-account-intro]");
  const status = document.querySelector(".account-status");
  const forms = [...document.querySelectorAll("[data-account-form]")];
  const copy = {
    login: {
      title: "Welcome <em>back.</em>",
      intro: "Sign in to your Mind Intelligence Lab account.",
    },
    register: {
      title: "Create your <em>account.</em>",
      intro: "Get started with Mind Intelligence Lab.",
    },
  };
  let pointerId = null;
  let pointerStartY = 0;
  let pullDistance = 0;
  let isLit = false;

  function showForm(view, moveFocus) {
    const nextCopy = copy[view];
    if (!nextCopy) return;
    forms.forEach((form) => {
      form.hidden = form.dataset.accountForm !== view;
    });
    title.innerHTML = nextCopy.title;
    intro.textContent = nextCopy.intro;
    status.textContent = "";
    if (moveFocus) {
      const input = card.querySelector(
        `[data-account-form="${view}"] input`,
      );
      if (input) input.focus({ preventScroll: true });
    }
  }

  function turnOnLamp() {
    if (isLit) return;
    isLit = true;
    stage.classList.add("is-lit");
    card.inert = false;
    card.setAttribute("aria-hidden", "false");
    rope.setAttribute("aria-pressed", "true");
    if (hint) hint.textContent = "Light on";
    window.setTimeout(() => {
      const input = card.querySelector('[data-account-form="login"] input');
      if (input) input.focus({ preventScroll: true });
    }, 650);
  }

  rope.addEventListener("pointerdown", (event) => {
    pointerId = event.pointerId;
    pointerStartY = event.clientY;
    pullDistance = 0;
    rope.classList.add("is-pulling");
    rope.setPointerCapture(event.pointerId);
  });
  rope.addEventListener("pointermove", (event) => {
    if (event.pointerId !== pointerId) return;
    pullDistance = Math.max(0, Math.min(70, event.clientY - pointerStartY));
    rope.style.setProperty("--cord-length", `${58 + pullDistance}px`);
  });
  rope.addEventListener("pointerup", (event) => {
    if (event.pointerId !== pointerId) return;
    if (pullDistance > 10) turnOnLamp();
    pointerId = null;
    rope.classList.remove("is-pulling");
    rope.style.setProperty("--cord-length", "58px");
  });
  rope.addEventListener("pointercancel", () => {
    pointerId = null;
    rope.classList.remove("is-pulling");
    rope.style.setProperty("--cord-length", "58px");
  });
  rope.addEventListener("click", turnOnLamp);

  document.querySelectorAll("[data-account-switch]").forEach((button) => {
    button.addEventListener("click", () => {
      showForm(button.dataset.accountSwitch, true);
    });
  });

  forms.forEach((form) => {
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      status.textContent =
        "This prototype is not connected to an account service, so your information has not been sent.";
    });
  });
  /* ===== END: LAMP AND ACCOUNT FORM CONTROLS ===== */

  /* ===== START: CANVAS NETWORK BACKGROUND ===== */
  const canvas = document.querySelector(".account-background");
  const context = canvas.getContext("2d");
  if (!context) return;

  const points = Array.from({ length: innerWidth < 640 ? 36 : 58 }, () => ({
    x: Math.random() * 2 - 1,
    y: Math.random() * 2 - 1,
    z: Math.random() * 2 - 1,
    phase: Math.random() * Math.PI * 2,
    risk: Math.random() < 0.1,
  }));
  let width = 0;
  let height = 0;
  let frame = 0;
  let time = 0;

  function resizeCanvas() {
    width = innerWidth;
    height = innerHeight;
    const scale = Math.min(devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    context.setTransform(scale, 0, 0, scale, 0, 0);
  }

  function drawBackground() {
    frame = 0;
    if (document.hidden) return;
    context.clearRect(0, 0, width, height);
    const radius = Math.min(width, height) * 0.42;
    const centerX = width * (width < 640 ? 0.65 : 0.7);
    const centerY = height * 0.52;
    const angle = reducedMotion ? 0.22 : time * 0.12;
    const projected = points.map((point) => {
      const x = point.x * Math.cos(angle) - point.z * Math.sin(angle);
      const z = point.x * Math.sin(angle) + point.z * Math.cos(angle);
      const perspective = 1 / (1.7 - z * 0.3);
      return {
        x: centerX + x * radius * 0.84 * perspective,
        y: centerY + point.y * radius * 0.58 * perspective,
        scale: perspective,
        point,
      };
    });

    projected.forEach((point, index) => {
      for (let otherIndex = index + 1; otherIndex < projected.length; otherIndex++) {
        const other = projected[otherIndex];
        const distance = Math.hypot(point.x - other.x, point.y - other.y);
        if (distance > 112) continue;
        const alpha = (1 - distance / 112) * 0.17;
        context.beginPath();
        context.moveTo(point.x, point.y);
        context.lineTo(other.x, other.y);
        context.strokeStyle = `rgba(198, 243, 107, ${alpha})`;
        context.lineWidth = 0.7;
        context.stroke();
      }
    });

    projected.forEach(({ x, y, scale, point }) => {
      const pulse = 0.65 + Math.sin(time * 1.4 + point.phase) * 0.2;
      const size = point.risk ? 2.2 : 1.2;
      context.beginPath();
      context.arc(x, y, size * scale, 0, Math.PI * 2);
      context.fillStyle = point.risk
        ? `rgba(255, 122, 89, ${pulse})`
        : `rgba(198, 243, 107, ${pulse * 0.72})`;
      context.shadowBlur = point.risk ? 14 : 8;
      context.shadowColor = point.risk ? "#ff7a59" : "#c6f36b";
      context.fill();
      context.shadowBlur = 0;
    });

    if (!reducedMotion) {
      time += 0.012;
      frame = requestAnimationFrame(drawBackground);
    }
  }

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      cancelAnimationFrame(frame);
      frame = 0;
    } else if (!reducedMotion && !frame) {
      frame = requestAnimationFrame(drawBackground);
    }
  });
  addEventListener("resize", resizeCanvas);
  resizeCanvas();
  drawBackground();
  /* ===== END: CANVAS NETWORK BACKGROUND ===== */
})();
/* ===== END: ACCOUNT PAGE INTERACTIONS ===== */
