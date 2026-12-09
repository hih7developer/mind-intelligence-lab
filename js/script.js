import * as THREE from "https://cdnjs.cloudflare.com/ajax/libs/three.js/0.187.0/three.module.min.js";

/* ===== START: LANDING PAGE INTERACTIONS ===== */
(() => {
  const root = document.documentElement;
  root.classList.add("js");
  document.getElementById("yr").textContent = new Date().getFullYear();

  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = matchMedia("(pointer: fine)").matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  /* ===== START: Shared state read by the 3D scene ===== */
  /* --- Shared state read by the 3D scene --- */
  const state = (window.__MIL = {
    progress: 0,
    keys: [0, 0.33, 0.66, 1],
    mouseX: 0,
    mouseY: 0,
    reduced,
  });

  /* ===== END: Shared state read by the 3D scene ===== */
  /* ===== START: Fade-in reveals (low threshold so tall blocks still fire on phones) ===== */
  /* --- Fade-in reveals (low threshold so tall blocks still fire on phones) --- */
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add("in");
          io.unobserve(e.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -5% 0px" },
  );
  document
    .querySelectorAll(".reveal, .r3")
    .forEach((el) => io.observe(el));

  /* ===== END: Fade-in reveals (low threshold so tall blocks still fire on phones) ===== */
  /* ===== START: Lenis-style momentum scroll (wheel only; touch + reduced motion stay native) ===== */
  /* --- Lenis-style momentum scroll (wheel only; touch + reduced motion stay native) --- */
  let current = scrollY,
    target = scrollY,
    smoothing = false;
  const maxScroll = () =>
    document.documentElement.scrollHeight - innerHeight;
  if (!reduced && finePointer) {
    addEventListener(
      "wheel",
      (e) => {
        if (e.ctrlKey || document.querySelector("dialog[open]")) return;
        e.preventDefault();
        const delta = e.deltaY * (e.deltaMode === 1 ? 16 : 1);
        if (!smoothing) current = scrollY;
        target = clamp(target + delta, 0, maxScroll());
        smoothing = true;
      },
      { passive: false },
    );
  }
  addEventListener(
    "scroll",
    () => {
      // Native scroll (keyboard, scrollbar, programmatic) that we didn't cause cancels the glide
      if (smoothing && Math.abs(scrollY - current) > 60)
        smoothing = false;
      if (!smoothing) current = target = scrollY;
    },
    { passive: true },
  );
  ["keydown", "pointerdown", "touchstart"].forEach((ev) =>
    addEventListener(
      ev,
      () => {
        smoothing = false;
      },
      { passive: true },
    ),
  );

  /* Anchor links glide with the same easing */
  document.querySelectorAll('a[href^="#"]').forEach((a) =>
    a.addEventListener("click", (e) => {
      if (a.dataset.openModal) {
        e.preventDefault();
        openModal(a.dataset.openModal);
        return;
      }
      const el = document.querySelector(a.getAttribute("href"));
      if (!el) return;
      e.preventDefault();
      closeMenu();
      const y =
        el.getBoundingClientRect().top +
        scrollY -
        (el.id === "top" ? 0 : 20);
      if (reduced || !finePointer) {
        scrollTo({ top: y, behavior: reduced ? "auto" : "smooth" });
        return;
      }
      current = scrollY;
      target = clamp(y, 0, maxScroll());
      smoothing = true;
    }),
  );

  /* ===== END: Lenis-style momentum scroll (wheel only; touch + reduced motion stay native) ===== */
  /* ===== START: Section key positions in scroll space (for camera keyframes + HUD) ===== */
  /* --- Section key positions in scroll space (for camera keyframes + HUD) --- */
  const sections = [...document.querySelectorAll("[data-key]")];
  function measure() {
    const max = Math.max(1, maxScroll());
    state.keys = sections.map((s, i) =>
      i === sections.length - 1 ? 1 : clamp(s.offsetTop / max, 0, 1),
    );
  }
  measure();
  addEventListener("resize", measure);
  addEventListener("load", measure);

  /* ===== END: Section key positions in scroll space (for camera keyframes + HUD) ===== */
  /* ===== START: Pointer tracking (normalised -1..1) ===== */
  /* --- Pointer tracking (normalised -1..1) --- */
  addEventListener(
    "pointermove",
    (e) => {
      state.mouseX = (e.clientX / innerWidth) * 2 - 1;
      state.mouseY = (e.clientY / innerHeight) * 2 - 1;
    },
    { passive: true },
  );

  /* ===== END: Pointer tracking (normalised -1..1) ===== */
  /* ===== START: Magnetic buttons ===== */
  /* --- Magnetic buttons --- */
  if (finePointer && !reduced)
    document.querySelectorAll(".magnetic").forEach((btn) => {
      btn.addEventListener("pointermove", (e) => {
        const r = btn.getBoundingClientRect();
        btn.style.setProperty(
          "--mx",
          (e.clientX - r.left - r.width / 2) * 0.25 + "px",
        );
        btn.style.setProperty(
          "--my",
          (e.clientY - r.top - r.height / 2) * 0.35 + "px",
        );
      });
      btn.addEventListener("pointerleave", () => {
        btn.style.setProperty("--mx", "0px");
        btn.style.setProperty("--my", "0px");
      });
    });

  /* ===== END: Magnetic buttons ===== */
  /* ===== START: Bento spotlight follows cursor ===== */
  /* --- Bento spotlight follows cursor --- */
  document.querySelectorAll(".card").forEach((c) =>
    c.addEventListener("pointermove", (e) => {
      const r = c.getBoundingClientRect();
      c.style.setProperty("--cx", e.clientX - r.left + "px");
      c.style.setProperty("--cy", e.clientY - r.top + "px");
    }),
  );

  /* ===== END: Bento spotlight follows cursor ===== */
  /* ===== START: Photo spotlight follows cursor ===== */
  /* --- Photo spotlight follows cursor --- */
  const photo = document.querySelector(".photo");
  photo.addEventListener("pointermove", (e) => {
    const r = photo.getBoundingClientRect();
    photo.style.setProperty(
      "--sx",
      ((e.clientX - r.left) / r.width) * 100 + "%",
    );
    photo.style.setProperty(
      "--sy",
      ((e.clientY - r.top) / r.height) * 100 + "%",
    );
  });

  const securityVideo = photo.querySelector("video");
  if (securityVideo) {
    window.setTimeout(async () => {
      try {
        await securityVideo.play();
        photo.classList.add("video-playing");
      } catch {
        photo.classList.remove("video-playing");
      }
    }, 1800);
  }

  /* ===== END: Photo spotlight follows cursor ===== */
  /* ===== START: Mobile menu ===== */
  /* --- Mobile menu --- */
  const menuBtn = document.querySelector(".menu-btn"),
    menu = document.querySelector(".mobile-menu");
  function closeMenu() {
    menu.classList.remove("open");
    menuBtn.setAttribute("aria-expanded", "false");
  }
  menuBtn.addEventListener("click", () => {
    const open = menu.classList.toggle("open");
    menuBtn.setAttribute("aria-expanded", String(open));
  });

  /* ===== END: Mobile menu ===== */
  /* ===== START: Account and demo modal ===== */
  /* --- Account and demo modal --- */
  const accountDialog = document.querySelector(".account-dialog"),
    modalTitle = document.getElementById("modal-title"),
    modalIntro = document.querySelector("[data-modal-intro]"),
    modalStatus = document.querySelector(".modal-status");
  const modalCopy = {
    login: ["Welcome back.", "Sign in to your account to continue."],
    register: ["Create your account.", "Get started with Mind Intelligence Lab."],
    demo: [
      "See HALO in action.",
      "Tell us a little about your team and what you'd like to explore.",
    ],
  };
  function setModalView(view) {
    if (!modalCopy[view]) return;
    accountDialog.querySelectorAll("[data-modal-view]").forEach((form) => {
      form.hidden = form.dataset.modalView !== view;
    });
    const [title, intro] = modalCopy[view];
    modalTitle.innerHTML = title.replace(
      /(back|account|action)\./,
      "<em>$1.</em>",
    );
    modalIntro.textContent = intro;
    modalStatus.textContent = "";
    const firstField = accountDialog.querySelector(
      `[data-modal-view="${view}"] input`,
    );
    if (firstField) firstField.focus({ preventScroll: true });
  }
  function openModal(view) {
    closeMenu();
    setModalView(view);
    if (!accountDialog.open) accountDialog.showModal();
  }
  document.querySelectorAll("[data-open-modal]").forEach((trigger) => {
    if (
      trigger.tagName === "A" &&
      trigger.getAttribute("href").startsWith("#")
    )
      return;
    trigger.addEventListener("click", (event) => {
      if (trigger.tagName === "A") event.preventDefault();
      openModal(trigger.dataset.openModal);
    });
  });
  accountDialog.querySelectorAll("[data-switch-modal]").forEach((trigger) =>
    trigger.addEventListener("click", () =>
      setModalView(trigger.dataset.switchModal),
    ),
  );
  accountDialog.querySelectorAll("[data-close-modal]").forEach((trigger) =>
    trigger.addEventListener("click", () => accountDialog.close()),
  );
  accountDialog.addEventListener("click", (event) => {
    if (event.target === accountDialog) accountDialog.close();
  });
  accountDialog.querySelectorAll(".modal-form").forEach((form) =>
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      modalStatus.textContent =
        "This prototype is not connected to an account or booking service, so your information has not been sent.";
    }),
  );

  /* ===== END: Account and demo modal ===== */
  /* ===== START: Dialog state (native cursor inside dialogs) ===== */
  /* --- Dialog state (native cursor inside dialogs) --- */
  const signalDialog = document.querySelector(".signal-dialog");
  const syncDialogState = () =>
    root.classList.toggle(
      "dlg",
      [accountDialog, signalDialog].some((dialog) => dialog && dialog.open),
    );
  [accountDialog, signalDialog].forEach((d) => {
    if (!d) return;
    d.addEventListener("close", syncDialogState);
  });
  const origShowModal = HTMLDialogElement.prototype.showModal;
  HTMLDialogElement.prototype.showModal = function (...args) {
    const result = origShowModal.apply(this, args);
    syncDialogState();
    return result;
  };

  /* ===== END: Dialog state (native cursor inside dialogs) ===== */
  /* ===== START: Site-wide cursor: dot + trailing ring, grows on interactive things ===== */
  /* --- Site-wide cursor: dot + trailing ring, grows on interactive things --- */
  const cDot = document.querySelector(".cursor-dot"),
    cRing = document.querySelector(".cursor-ring"),
    cLabel = cRing && cRing.querySelector("span");
  let cx = -100,
    cy = -100,
    rx = -100,
    ry = -100,
    cursorOn = false;
  if (finePointer && cDot && cRing) {
    root.classList.add("has-cursor");
    addEventListener(
      "pointermove",
      (e) => {
        if (e.pointerType === "touch") return;
        cx = e.clientX;
        cy = e.clientY;
        if (!cursorOn) {
          cursorOn = true;
          rx = cx;
          ry = cy;
          cDot.classList.add("on");
          cRing.classList.add("on");
        }
      },
      { passive: true },
    );
    document.documentElement.addEventListener("pointerleave", () => {
      cursorOn = false;
      cDot.classList.remove("on");
      cRing.classList.remove("on");
    });
    addEventListener("pointerdown", () => cRing.classList.add("down"));
    addEventListener("pointerup", () => cRing.classList.remove("down"));
    const hotSel = 'a, button, [role="button"], summary, label, select, .pbtn';
    document.addEventListener("pointerover", (e) => {
      const t = e.target.closest ? e.target : e.target.parentElement;
      if (!t) return;
      const labelled = t.closest("[data-cursor]");
      const hot = t.closest(hotSel);
      cRing.classList.toggle("link", !!(hot || labelled));
      cRing.classList.toggle("has-label", !!labelled);
      if (labelled) cLabel.textContent = labelled.dataset.cursor;
      cRing.classList.toggle("text", !!t.closest("input, textarea"));
    });
  }
  function moveCursor(dt) {
    if (!cursorOn) return;
    const k = reduced ? 1 : 1 - Math.exp(-24 * dt);
    rx += (cx - rx) * k;
    ry += (cy - ry) * k;
    cDot.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
    cRing.style.transform = `translate3d(${rx}px, ${ry}px, 0) translate(-50%, -50%)`;
  }

  /* ===== END: Site-wide cursor: dot + trailing ring, grows on interactive things ===== */
  /* ===== START: HALO method: always-running signal wave ===== */
  /* --- HALO method: always-running signal wave --- */
  const wavePaths = [...document.querySelectorAll(".wave path")];
  const waveCard = document.querySelector(".c-a");
  let waveVisible = true;
  const waveDefs = [
    { base: 68, a1: 20, f1: 0.032, s1: 1.6, a2: 11, f2: 0.075, s2: -1.1, spike: 34, off: 0 },
    { base: 94, a1: 8, f1: 0.025, s1: 1.0, a2: 5, f2: 0.06, s2: -0.8, spike: 12, off: -140 },
  ];
  function drawWave(t) {
    const N = 72,
      W = 400;
    wavePaths.forEach((path, k) => {
      const d = waveDefs[k] || waveDefs[0];
      const px = ((((t * 80 + d.off) % 540) + 540) % 540) - 70;
      let out = "";
      for (let i = 0; i <= N; i++) {
        const x = (i / N) * W;
        const y =
          d.base +
          Math.sin(x * d.f1 + t * d.s1) * d.a1 +
          Math.sin(x * d.f2 + t * d.s2) * d.a2 -
          d.spike * Math.exp(-((x - px) * (x - px)) / 420);
        out += (i ? "L" : "M") + x.toFixed(1) + " " + y.toFixed(1) + " ";
      }
      path.setAttribute("d", out);
    });
  }
  if (waveCard) {
    new IntersectionObserver((es) =>
      es.forEach((e) => (waveVisible = e.isIntersecting)),
    ).observe(waveCard);
    drawWave(0);
  }

  /* ===== END: HALO method: always-running signal wave ===== */
  /* ===== START: HALO method: assess graph grows from 0 to its set point ===== */
  /* --- HALO method: assess graph grows from 0 to its set point --- */
  const meterCard = document.querySelector(".c-b");
  const meterNum = meterCard && meterCard.querySelector("[data-count]");
  let counterRaf = 0;
  function runMeter(on) {
    cancelAnimationFrame(counterRaf);
    if (!on) {
      meterCard.classList.remove("run");
      meterNum.textContent = "0";
      return;
    }
    meterCard.classList.add("run");
    const target = +meterNum.dataset.count,
      t0 = performance.now(),
      dur = 1800;
    const step = (now) => {
      const k = clamp((now - t0) / dur, 0, 1);
      meterNum.textContent = Math.round(target * (1 - Math.pow(1 - k, 3)));
      if (k < 1) counterRaf = requestAnimationFrame(step);
    };
    counterRaf = requestAnimationFrame(step);
  }
  if (meterCard && meterNum)
    new IntersectionObserver(
      (es) =>
        es.forEach((e) => {
          if (e.intersectionRatio >= 0.5) {
            if (!meterCard.classList.contains("run")) runMeter(true);
          } else if (!e.isIntersecting) runMeter(false);
        }),
      { threshold: [0, 0.5] },
    ).observe(meterCard);

  /* ===== END: HALO method: assess graph grows from 0 to its set point ===== */
  /* ===== START: HALO method: live view items open a details modal ===== */
  /* --- HALO method: live view items open a details modal --- */
  const stageNames = ["Identify", "Assess", "Prioritise", "Act", "Follow up"];
  const signals = [
    {
      title: "Unusual access pattern",
      team: "Finance team",
      status: "Assessing",
      stage: 1,
      meta: [["Severity", "Elevated"], ["Confidence", "Medium"], ["Team", "Finance"]],
      summary:
        "Access to shared finance records is drifting outside normal working patterns for a small group of accounts. HALO is weighing whether this reflects a process change or an emerging concern.",
      evidence: [
        "Access outside usual hours for three accounts",
        "New record types opened compared with the prior period",
        "No linked change request found yet",
      ],
      next: "Confirm the context with the team lead, then reassess the pattern over the next review cycle.",
    },
    {
      title: "Training gap identified",
      team: "Field ops",
      status: "Prioritised",
      stage: 2,
      meta: [["Severity", "Moderate"], ["Confidence", "High"], ["Team", "Field ops"]],
      summary:
        "Several field operations staff completed required modules late or only in part, leaving a consistent gap around handling sensitive information.",
      evidence: [
        "Completion lags behind the rest of the organisation",
        "Repeated questions about how to report a concern",
        "Gap concentrated in one regional group",
      ],
      next: "Schedule a short, targeted briefing and track completion over the coming month.",
    },
    {
      title: "Policy friction signal",
      team: "Remote staff",
      status: "Monitoring",
      stage: 4,
      meta: [["Severity", "Low"], ["Confidence", "Medium"], ["Team", "Remote staff"]],
      summary:
        "Remote staff are working around a policy step that adds delay, which can lead to inconsistent handling over time.",
      evidence: [
        "Workarounds mentioned in several informal check-ins",
        "The step has the highest skip rate among remote teams",
        "No incident linked to date",
      ],
      next: "Keep monitoring, review the policy step with its owners and reassess if the pattern grows.",
    },
  ];
  const $sig = (q) => signalDialog && signalDialog.querySelector(q);
  function openSignal(i) {
    const d = signals[i];
    if (!d || !signalDialog) return;
    $sig("#signal-title").textContent = `${d.title} · ${d.team}`;
    $sig("[data-signal-summary]").textContent = d.summary;
    $sig("[data-signal-stages]").innerHTML = stageNames
      .map(
        (n, k) =>
          `<span class="${k < d.stage ? "done" : k === d.stage ? "on" : ""}">${n}</span>`,
      )
      .join("");
    $sig("[data-signal-meta]").innerHTML = d.meta
      .map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`)
      .join("");
    $sig("[data-signal-evidence]").innerHTML = d.evidence
      .map((t) => `<li>${t}</li>`)
      .join("");
    $sig("[data-signal-next]").textContent = d.next;
    closeMenu();
    if (!signalDialog.open) signalDialog.showModal();
  }
  document.querySelectorAll("[data-signal]").forEach((el) => {
    const open = () => openSignal(+el.dataset.signal);
    el.addEventListener("click", open);
    el.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        open();
      }
    });
  });
  if (signalDialog) {
    signalDialog
      .querySelectorAll("[data-close-signal]")
      .forEach((b) => b.addEventListener("click", () => signalDialog.close()));
    signalDialog.addEventListener("click", (e) => {
      if (e.target === signalDialog) signalDialog.close();
    });
    signalDialog
      .querySelector("[data-signal-demo]")
      .addEventListener("click", () => {
        signalDialog.close();
        openModal("demo");
      });
  }

  /* ===== END: HALO method: live view items open a details modal ===== */
  /* ===== START: A new approach: click a card to reveal its details ===== */
  /* --- A new approach: click a card to reveal its details --- */
  document.querySelectorAll(".acard").forEach((c) => {
    const toggle = () =>
      c.setAttribute("aria-expanded", String(c.classList.toggle("open")));
    c.addEventListener("click", toggle);
    c.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        toggle();
      }
    });
  });

  /* ===== END: A new approach: click a card to reveal its details ===== */
  /* ===== START: Outcomes + steps: tap to open on touch screens ===== */
  /* --- Outcomes + steps: tap to open on touch screens --- */
  if (!matchMedia("(hover: hover)").matches)
    document.querySelectorAll(".ocard, .step").forEach((c) =>
      c.addEventListener("click", () => c.classList.toggle("open")),
    );

  /* ===== END: Outcomes + steps: tap to open on touch screens ===== */
  /* ===== START: Research: hovered card takes the wide size, others shrink ===== */
  /* --- Research: hovered card takes the wide size, others shrink --- */
  const evCards = [...document.querySelectorAll(".ev-card")];
  const setEv = (i) =>
    evCards.forEach((c, k) => c.classList.toggle("active", k === i));
  evCards.forEach((c, i) => {
    c.addEventListener("pointerenter", () => setEv(i));
    c.addEventListener("focus", () => setEv(i));
    c.addEventListener("click", () => setEv(i));
  });

  /* ===== END: Research: hovered card takes the wide size, others shrink ===== */
  /* ===== START: Footer: social icons are one connected chain ===== */
  /* --- Footer: social icons are one connected chain --- */
  const chain = document.querySelector(".footer-social-icons");
  if (chain) {
    chain.querySelectorAll("a").forEach((a) => {
      const fill = () =>
        chain.style.setProperty(
          "--fill",
          a.offsetLeft + a.offsetWidth / 2 - 16 + "px",
        );
      a.addEventListener("pointerenter", fill);
      a.addEventListener("focus", fill);
    });
    const reset = () => chain.style.setProperty("--fill", "0px");
    chain.addEventListener("pointerleave", reset);
    chain.addEventListener("focusout", reset);
  }

  /* ===== END: Footer: social icons are one connected chain ===== */
  /* ===== START: 3D layer for the new sections ===== */
  /* ===== 3D layer for the new sections ===== */
  const s3d = [...document.querySelectorAll(".s3d")];
  const depthEls = [...document.querySelectorAll("[data-depth]")];

  /* ===== END: 3D layer for the new sections ===== */
  /* ===== START: CARD DECKS ===== */
  /* ===== CARD DECKS =====
     Every card group first sits stacked in ONE spot (a 3D deck). As the group scrolls
     into view the cards deal out, one after another, to their real grid positions
     with a swing + lift in 3D. Fully scrubbed by scroll, so it re-stacks when you scroll back up.
     Uses the individual `translate` / `rotate` / `scale` properties so it never fights the
     existing reveal (transform) and pointer-tilt (transform) effects. */
  const deckDefs = [
    [".bento", ".card"],
    [".tri", ":scope > div"],
    [".steps", ".step"],
    [".ogrid", ":scope > div"],
    [".pr-grid", ".r3"],
  ];
  const decks = deckDefs.flatMap(([g, it]) =>
    [...document.querySelectorAll(g)].map((el) => {
      const items = [...el.querySelectorAll(it)];
      el.classList.add("deck");
      items.forEach((n) => n.classList.add("deck-item"));
      return { el, items, last: -1 };
    }),
  );
  const easeIO = (t) =>
    t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

  function poseDeck(d, p) {
    const n = d.items.length,
      mid = (n - 1) / 2;
    const sx = d.el.clientWidth / 2,
      sy = Math.min(d.el.clientHeight / 2, 300); // where the stack sits (capped so tall mobile grids still show it)
    const stag = n > 1 ? Math.min(0.12, 0.4 / (n - 1)) : 0;
    // read pass (layout positions are not affected by our transforms)
    const geo = d.items.map((it) => [
      it.offsetLeft + it.offsetWidth / 2,
      it.offsetTop + it.offsetHeight / 2,
    ]);
    d.items.forEach((it, i) => {
      const e = easeIO(clamp((p - i * stag) / (1 - (n - 1) * stag), 0, 1));
      const st = it.style;
      if (e >= 1) {
        st.translate = st.rotate = st.scale = st.zIndex = st.filter = "";
        return;
      }
      const q = 1 - e,
        o = i - mid,
        swing = Math.sin(Math.PI * e),
        side = geo[i][0] >= sx ? 1 : -1;
      const x = (sx - geo[i][0]) * q + o * 22 * q;
      const y = (sy - geo[i][1]) * q - o * 7 * q;
      const z = -i * 46 * q + swing * 90;
      const rx = 22 * q - swing * 9,
        ry = -o * 15 * q - side * swing * 20,
        rz = o * 5 * q;
      const mag = Math.hypot(rx, ry, rz);
      st.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px ${z.toFixed(1)}px`;
      st.rotate = mag > 0.01 ? `${rx} ${ry} ${rz} ${mag.toFixed(2)}deg` : "";
      st.scale = (1 - 0.05 * q).toFixed(3);
      st.zIndex = String(n - i);
      st.filter = i > 0 && q > 0.02 ? `brightness(${(1 - 0.5 * q).toFixed(2)})` : "";
    });
  }

  const redeck = () => decks.forEach((d) => (d.last = -1));
  addEventListener("resize", redeck);
  addEventListener("load", redeck);

  function deck3d(vh) {
    for (const d of decks) {
      const top = d.el.getBoundingClientRect().top;
      const anchor = top + Math.min(d.el.clientHeight / 2, 300);
      const p = clamp((vh * 0.92 - anchor) / (vh * 0.42), 0, 1);
      if (Math.abs(p - d.last) < 0.0004) continue;
      d.last = p;
      poseDeck(d, p);
    }
  }

  // Scroll-scrubbed 3D: each section tips back as it enters and as it leaves; depth layers drift at their own speed
  function scroll3d() {
    if (reduced) return;
    const vh = innerHeight;
    for (const sec of s3d) {
      const r = sec.getBoundingClientRect();
      if (r.bottom < -vh * 0.2 || r.top > vh * 1.2) continue;
      const enter = clamp(r.top / vh, 0, 1);
      const leave = clamp((vh - r.bottom) / vh, 0, 1);
      sec.firstElementChild.style.transform = `perspective(1400px) rotateX(${(enter * 7 - leave * 7).toFixed(2)}deg) translateZ(${(-(enter + leave) * 70).toFixed(1)}px)`;
    }
    deck3d(vh);
    for (const el of depthEls) {
      const r = el.parentElement.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) continue;
      el.style.translate = `0 ${(((r.top + r.height / 2 - vh / 2) / vh) * parseFloat(el.dataset.depth)).toFixed(1)}px`;
    }
  }

  // Pointer tilt + moving glare on every .tilt element
  if (finePointer && !reduced)
    document.querySelectorAll(".tilt").forEach((el) => {
      const max = parseFloat(el.dataset.tilt || 8);
      el.addEventListener("pointerenter", () => {
        el.style.transition = "transform .18s ease-out";
      });
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width,
          py = (e.clientY - r.top) / r.height;
        el.style.transform = `perspective(900px) rotateX(${((0.5 - py) * max).toFixed(2)}deg) rotateY(${((px - 0.5) * max * 1.2).toFixed(2)}deg)`;
        el.style.setProperty("--gx", px * 100 + "%");
        el.style.setProperty("--gy", py * 100 + "%");
      });
      el.addEventListener("pointerleave", () => {
        el.style.transition = "transform .8s cubic-bezier(.2,.8,.2,1)";
        el.style.transform = "";
      });
    });

  // Product selection stays clickable and also advances through the scroll sequence.
  const pitems = [...document.querySelectorAll(".pitem")];
  const pimgs = [...document.querySelectorAll(".pshot .frame img")];
  const pbadge = document.getElementById("pbadge");
  const productSection = document.querySelector(".product");
  const productWrap = productSection && productSection.querySelector(".wrap");
  let activeProduct = -1;
  let productImageTimer;
  let manualProductSelection = false;
  let lastProductScrollY = scrollY;
  const pnames = [
    "MataHari · Behavioural insight",
    "Sentinel · Ongoing monitoring",
    "Dechefr · Threat assessment",
    "Executive Protection · Protective intelligence",
  ];
  function selectProduct(i) {
    if (i === activeProduct) return;
    pimgs.forEach((image) => image.classList.remove("fly-out"));
    clearTimeout(productImageTimer);
    if (activeProduct >= 0 && pimgs[activeProduct]) {
      const previousImage = pimgs[activeProduct];
      previousImage.classList.add("fly-out");
      productImageTimer = setTimeout(
        () => previousImage.classList.remove("fly-out"),
        900,
      );
    }
    pitems.forEach((it, k) => {
      it.classList.toggle("on", k === i);
      it.querySelector(".pbtn").setAttribute(
        "aria-expanded",
        String(k === i),
      );
      it.querySelector(".ppanel").inert = k !== i;
    });
    pimgs.forEach((im, k) => im.classList.toggle("on", k === i));
    activeProduct = i;
    if (pbadge) pbadge.textContent = pnames[i];
  }
  pitems.forEach((it, i) =>
    it.querySelector(".pbtn").addEventListener("click", () => {
      manualProductSelection = true;
      lastProductScrollY = scrollY;
      selectProduct(i);
    }),
  );
  pimgs.forEach((im) => {
    im.loading = "eager";
    if (im.decode) im.decode().catch(() => { });
  });
  if (pitems.length) selectProduct(2);

  function scrollProductSequence() {
    if (!productSection || !productWrap || !pitems.length) return;
    if (Math.abs(scrollY - lastProductScrollY) > 0.5) {
      lastProductScrollY = scrollY;
      manualProductSelection = false;
    }
    if (manualProductSelection) return;

    const sectionRect = productSection.getBoundingClientRect();
    if (sectionRect.bottom < 0 || sectionRect.top > innerHeight) return;

    let progress;
    if (innerWidth > 960 && innerHeight > 700) {
      const travel = Math.max(
        1,
        productSection.offsetHeight - productWrap.offsetHeight,
      );
      progress = clamp((innerHeight * 0.08 - sectionRect.top) / travel, 0, 1);
    } else {
      progress = clamp(
        (innerHeight - sectionRect.top) /
        (innerHeight + productSection.offsetHeight),
        0,
        1,
      );
    }
    const index = Math.min(
      pitems.length - 1,
      Math.floor(progress * pitems.length),
    );
    selectProduct(index);
  }

  const siteFooter = document.querySelector(".site-footer");
  const footerContact = siteFooter?.querySelector(".footer-contact-frame");
  const footerColumns = [
    ...(siteFooter?.querySelectorAll(".footer-column") || []),
  ];
  function scrollFooterMotion() {
    if (reduced || !siteFooter || !footerContact) return;
    const rect = siteFooter.getBoundingClientRect();
    const enter = clamp((innerHeight - rect.top) / (innerHeight * 0.9), 0, 1);
    const leave = clamp((innerHeight - rect.bottom) / (innerHeight * 0.9), 0, 1);
    const progress = Math.min(enter, 1 - leave);
    document.body.classList.toggle("footer-active", progress > 0.04);
    const contactProgress = clamp(progress / 0.72, 0, 1);
    const depth = 1 - contactProgress;

    footerContact.style.opacity = String(contactProgress);
    footerContact.style.transform =
      `perspective(1300px) translate3d(0, ${(depth * 48).toFixed(1)}px, ${(-depth * 90).toFixed(1)}px) ` +
      `rotateX(${(depth * 9).toFixed(2)}deg)`;
    footerColumns.forEach((column, index) => {
      const direction = column.dataset.footerSide === "right" ? 1 : -1;
      const columnProgress = clamp((progress - index * 0.035) / 0.52, 0, 1);
      const remaining = 1 - columnProgress;
      column.style.opacity = String(columnProgress);
      column.style.transform =
        `perspective(1000px) translate3d(${(direction * remaining * 82).toFixed(1)}px, ${(remaining * 14).toFixed(1)}px, ${(-remaining * 90).toFixed(1)}px) ` +
        `rotateY(${(direction * remaining * 20).toFixed(2)}deg)`;

      column.querySelectorAll(".footer-links li").forEach((item, itemIndex) => {
        const itemProgress = clamp(
          (columnProgress - 0.12 - itemIndex * 0.075) / 0.4,
          0,
          1,
        );
        const itemRemaining = 1 - itemProgress;
        const itemDirection = itemIndex % 2 === 0 ? direction : -direction;
        item.style.opacity = String(itemProgress);
        item.style.transform =
          `translate3d(${(itemDirection * itemRemaining * 34).toFixed(1)}px, 0, ${(-itemRemaining * 28).toFixed(1)}px) ` +
          `rotateY(${(itemDirection * itemRemaining * 8).toFixed(2)}deg)`;
      });
    });
  }

  // "How it works": steps light up 1 to 5 as you scroll
  // "How it works": steps light up 1 to 5 as you scroll
  const stepsGrid = document.querySelector(".steps");
  const stepEls = [...document.querySelectorAll(".step")];
  function updateSteps() {
    if (!stepsGrid) return;
    const r = stepsGrid.getBoundingClientRect(),
      vh = innerHeight;
    if (r.bottom < -150 || r.top > vh + 150) return;
    const p = clamp((vh * 0.88 - r.top) / (vh * 0.62), 0, 1);
    stepEls.forEach((st, i) =>
      st.classList.toggle("lit", i === 0 ? p > 0.02 : p >= i / 4),
    );
  }

  // On touch screens, tap a step to show its description
  if (!matchMedia("(hover: hover)").matches)
    stepEls.forEach((c) => c.addEventListener("click", () => c.classList.toggle("open")));

  /* ===== END: CARD DECKS ===== */
  /* ===== START: One rAF loop for all DOM motion ===== */
  /* --- One rAF loop for all DOM motion --- */
  const heroContent = document.querySelector(".hero-content");
  const hudCount = document.querySelector(".hud-count");
  const hudBars = [...document.querySelectorAll(".hud-bars b")];
  let domFrame = 0;
  let previousFrame = 0;
  function tick(now) {
    domFrame = 0;
    if (document.hidden) return;
    const dt = previousFrame
      ? Math.min((now - previousFrame) / 1000, 0.05)
      : 1 / 60;
    previousFrame = now;
    if (smoothing) {
      current += (target - current) * (1 - Math.exp(-10 * dt));
      if (Math.abs(target - current) < 0.4) {
        current = target;
        smoothing = false;
      }
      scrollTo(0, current);
    }
    const y = scrollY,
      max = Math.max(1, maxScroll());
    state.progress = y / max;

    // Hero parallax + fade as it leaves
    const hp = clamp(y / innerHeight, 0, 1);
    if (!reduced)
      heroContent.style.transform = `translate3d(0, ${hp * -90}px, 0)`;
    heroContent.style.opacity = String(1 - hp * 1.1);

    // HUD bars
    const k = state.keys;
    let idx = 0;
    for (let i = 0; i < k.length - 1; i++)
      if (state.progress >= k[i]) idx = i;
    if (state.progress >= 0.999) idx = k.length - 1;
    hudCount.textContent = `${String(idx + 1).padStart(2, "0")} / ${String(k.length).padStart(2, "0")}`;
    hudBars.forEach((b, i) => {
      let f = 0;
      if (i < idx) f = 1;
      else if (i === idx)
        f =
          i === k.length - 1
            ? 1
            : clamp(
              (state.progress - k[i]) /
              Math.max(0.0001, k[i + 1] - k[i]),
              0,
              1,
            );
      b.style.transform = `scaleX(${f})`;
    });

    moveCursor(dt);
    if (waveCard && waveVisible && !reduced) drawWave(performance.now() / 1000);
    updateSteps();
    scroll3d();
    scrollProductSequence();
    scrollFooterMotion();
    domFrame = requestAnimationFrame(tick);
  }
  function scheduleTick() {
    if (document.hidden) {
      cancelAnimationFrame(domFrame);
      domFrame = 0;
      previousFrame = 0;
      return;
    }
    if (!domFrame) domFrame = requestAnimationFrame(tick);
  }
  document.addEventListener("visibilitychange", scheduleTick);
  scheduleTick();
  /* ===== END: One rAF loop for all DOM motion ===== */
})();
/* ===== END: LANDING PAGE INTERACTIONS ===== */

/* ===== START: THREE.JS BACKGROUND SCENE ===== */
const S = window.__MIL;
const canvas = document.getElementById("scene");
const LIME = new THREE.Color("#c6f36b");
const RISK = new THREE.Color("#ff7a59");
const WHITE = new THREE.Color("#eef3e6");

/* ===== START: Renderer / scene / camera ===== */
/* ---------- Renderer / scene / camera ---------- */
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  alpha: false,
  powerPreference: "high-performance",
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2)); // cap DPR at 2
renderer.setSize(innerWidth, innerHeight, false);
renderer.setClearColor("#07090a", 1);

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2("#07090a", 0.045); // depth fog
const camera = new THREE.PerspectiveCamera(
  48,
  innerWidth / innerHeight,
  0.05,
  200,
);

/* ===== END: Renderer / scene / camera ===== */
/* ===== START: Shared uniforms so every point cloud animates from one clock ===== */
/* Shared uniforms so every point cloud animates from one clock */
const U = {
  uTime: { value: 0 },
  uPR: { value: renderer.getPixelRatio() },
  uRisk: { value: 0 }, // how "awake" the risk nodes are (driven by scroll)
  uRiskColor: { value: RISK },
};

/* ===== END: Shared uniforms so every point cloud animates from one clock ===== */
/* ===== START: Glowing point material (nodes, particles, stars, packets) ===== */
/* ---------- Glowing point material (nodes, particles, stars, packets) ---------- */
function pointMaterial({ drift = 0, opacity = 1, scale = 220 } = {}) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      ...U,
      uDrift: { value: drift },
      uOpacity: { value: opacity },
      uScale: { value: scale },
    },
    vertexShader: /* glsl */ `
      attribute float aSize; attribute float aPhase; attribute float aRisk; attribute vec3 aColor;
      uniform float uTime, uPR, uRisk, uDrift, uScale; uniform vec3 uRiskColor;
      varying vec3 vColor;
      void main(){
        vec3 p = position;
        p.y += sin(uTime * .6 + aPhase) * uDrift;            // idle drift
        p.x += cos(uTime * .4 + aPhase * 1.3) * uDrift * .6;
        vec4 mv = modelViewMatrix * vec4(p, 1.);
        float pulse = 1. + aRisk * uRisk * (.7 + .7 * sin(uTime * 3. + aPhase));
        gl_PointSize = min(aSize * pulse * uPR * (uScale / -mv.z), 70. * uPR);
        gl_Position = projectionMatrix * mv;
        vColor = mix(aColor, uRiskColor, aRisk * uRisk);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uOpacity; varying vec3 vColor;
      void main(){
        float d = length(gl_PointCoord - .5);
        if (d > .5) discard;
        float glow = pow(1. - d * 2., 2.4);
        float core = smoothstep(.14, 0., d);
        gl_FragColor = vec4(vColor * (glow + core), (glow * .75 + core) * uOpacity);
      }`,
  });
}

function pointCloud(positions, { colors, sizes, phases, risks }, opts) {
  const g = new THREE.BufferGeometry();
  const n = positions.length / 3;
  g.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  g.setAttribute("aColor", new THREE.BufferAttribute(colors, 3));
  g.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
  g.setAttribute(
    "aPhase",
    new THREE.BufferAttribute(
      phases || new Float32Array(n).map(() => Math.random() * 6.28),
      1,
    ),
  );
  g.setAttribute(
    "aRisk",
    new THREE.BufferAttribute(risks || new Float32Array(n), 1),
  );
  return new THREE.Points(g, pointMaterial(opts));
}

/* ===== END: Glowing point material (nodes, particles, stars, packets) ===== */
/* ===== START: Groups: tilt (mouse) > spin (idle) ===== */
/* ---------- Groups: tilt (mouse) > spin (idle) ---------- */
const tilt = new THREE.Group();
const spin = new THREE.Group();
tilt.add(spin);
scene.add(tilt);

/* ===== END: Groups: tilt (mouse) > spin (idle) ===== */
/* ===== START: 1. Human risk network: nodes on a head-like ellipsoid ===== */
/* ---------- 1. Human risk network: nodes on a head-like ellipsoid ---------- */
const NODE_COUNT = innerWidth < 640 ? 130 : 190;
const nodes = [];
const golden = Math.PI * (3 - Math.sqrt(5));
for (let i = 0; i < NODE_COUNT; i++) {
  const y = 1 - (i / (NODE_COUNT - 1)) * 2;
  const r = Math.sqrt(1 - y * y);
  const th = golden * i;
  const R = 3 + (Math.random() - 0.5) * 0.7;
  nodes.push(
    new THREE.Vector3(
      Math.cos(th) * r * R,
      y * R * 1.12,
      Math.sin(th) * r * R * 0.92,
    ),
  );
}
const nodePos = new Float32Array(NODE_COUNT * 3);
const nodeCol = new Float32Array(NODE_COUNT * 3);
const nodeSize = new Float32Array(NODE_COUNT);
const nodeRisk = new Float32Array(NODE_COUNT);
nodes.forEach((v, i) => {
  v.toArray(nodePos, i * 3);
  const isRisk = Math.random() < 0.11;
  nodeRisk[i] = isRisk ? 1 : 0;
  const c = Math.random() < 0.35 ? WHITE : LIME;
  c.toArray(nodeCol, i * 3);
  nodeSize[i] = isRisk ? 1.5 : 0.55 + Math.random() * 0.7;
});
const nodeCloud = pointCloud(
  nodePos,
  { colors: nodeCol, sizes: nodeSize, risks: nodeRisk },
  { drift: 0, scale: 240 },
);
spin.add(nodeCloud);

/* ===== END: 1. Human risk network: nodes on a head-like ellipsoid ===== */
/* ===== START: Edges: connect each node to its 3 nearest neighbours ===== */
/* Edges: connect each node to its 3 nearest neighbours */
const edges = [];
const seen = new Set();
nodes.forEach((a, i) => {
  nodes
    .map((b, j) => [j, a.distanceToSquared(b)])
    .filter(([j]) => j !== i)
    .sort((p, q) => p[1] - q[1])
    .slice(0, 3)
    .forEach(([j]) => {
      const key = i < j ? `${i}-${j}` : `${j}-${i}`;
      if (!seen.has(key)) {
        seen.add(key);
        edges.push([i, j]);
      }
    });
});
function edgeLines(list, color, opacity) {
  const arr = new Float32Array(list.length * 6);
  list.forEach(([i, j], k) => {
    nodes[i].toArray(arr, k * 6);
    nodes[j].toArray(arr, k * 6 + 3);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(arr, 3));
  return new THREE.LineSegments(
    g,
    new THREE.LineBasicMaterial({
      color,
      transparent: true,
      opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
}
const riskEdges = edges.filter(([i, j]) => nodeRisk[i] || nodeRisk[j]);
const calmEdges = edges.filter(([i, j]) => !(nodeRisk[i] || nodeRisk[j]));
const calmLines = edgeLines(calmEdges, LIME, 0.22);
const riskLines = edgeLines(riskEdges, RISK, 0);
spin.add(calmLines, riskLines);

/* ===== END: Edges: connect each node to its 3 nearest neighbours ===== */
/* ===== START: Data packets travelling along edges ===== */
/* Data packets travelling along edges */
const PACKETS = 80;
const packetEdge = new Uint16Array(PACKETS);
const packetT = new Float32Array(PACKETS);
const packetSpeed = new Float32Array(PACKETS);
const packetPos = new Float32Array(PACKETS * 3);
for (let i = 0; i < PACKETS; i++) {
  packetEdge[i] = Math.floor(Math.random() * edges.length);
  packetT[i] = Math.random();
  packetSpeed[i] = 0.25 + Math.random() * 0.5;
}
const packetCloud = pointCloud(
  packetPos,
  {
    colors: new Float32Array(PACKETS * 3).map(
      (_, k) => WHITE.toArray()[k % 3],
    ),
    sizes: new Float32Array(PACKETS).fill(0.7),
  },
  { scale: 200 },
);
spin.add(packetCloud);

/* ===== END: Data packets travelling along edges ===== */
/* ===== START: 2. Core: faceted metal "mind" + wire shell + fresnel aura ===== */
/* ---------- 2. Core: faceted metal "mind" + wire shell + fresnel aura ---------- */
const core = new THREE.Mesh(
  new THREE.IcosahedronGeometry(0.95, 1),
  new THREE.MeshStandardMaterial({
    color: "#10160f",
    metalness: 0.85,
    roughness: 0.28,
    flatShading: true,
    emissive: "#1d2e0b",
    emissiveIntensity: 0.6,
  }),
);
const shell = new THREE.LineSegments(
  new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(1.75, 1)),
  new THREE.LineBasicMaterial({
    color: LIME,
    transparent: true,
    opacity: 0.28,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }),
);
const aura = new THREE.Mesh(
  new THREE.SphereGeometry(1.35, 48, 48),
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uColor: { value: LIME }, uTime: U.uTime },
    vertexShader: `varying vec3 vN; varying vec3 vV;
      void main(){ vec4 mv = modelViewMatrix * vec4(position,1.); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 uColor; uniform float uTime; varying vec3 vN; varying vec3 vV;
      void main(){ float f = pow(1. - max(dot(vN, vV), 0.), 2.6); f *= .85 + .15 * sin(uTime * 1.6); gl_FragColor = vec4(uColor * f * 1.3, f); }`,
  }),
);
spin.add(core, shell, aura);

/* ===== END: 2. Core: faceted metal "mind" + wire shell + fresnel aura ===== */
/* ===== START: Orbit "scanner" rings ===== */
/* Orbit "scanner" rings */
const ringMat = new THREE.MeshBasicMaterial({
  color: LIME,
  transparent: true,
  opacity: 0.45,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
});
const ring1 = new THREE.Mesh(
  new THREE.TorusGeometry(4.1, 0.008, 6, 220),
  ringMat,
);
const ring2 = new THREE.Mesh(
  new THREE.TorusGeometry(4.7, 0.005, 6, 220),
  ringMat.clone(),
);
ring2.material.opacity = 0.2;
ring1.rotation.x = Math.PI / 2.3;
ring2.rotation.x = Math.PI / 1.8;
ring2.rotation.y = 0.5;
tilt.add(ring1, ring2);

/* ===== END: Orbit "scanner" rings ===== */
/* ===== START: 3. Data particles: drifting disc of signals ===== */
/* ---------- 3. Data particles: drifting disc of signals ---------- */
const P = innerWidth < 640 ? 1600 : 3200;
const pPos = new Float32Array(P * 3),
  pCol = new Float32Array(P * 3),
  pSize = new Float32Array(P);
for (let i = 0; i < P; i++) {
  const r = 4.5 + Math.pow(Math.random(), 0.7) * 11;
  const a = Math.random() * Math.PI * 2;
  pPos[i * 3] = Math.cos(a) * r;
  pPos[i * 3 + 1] = (Math.random() - 0.5) * (1.2 + r * 0.18);
  pPos[i * 3 + 2] = Math.sin(a) * r;
  (Math.random() < 0.25 ? LIME : WHITE).toArray(pCol, i * 3);
  pSize[i] = 0.12 + Math.random() * 0.3;
}
const particles = pointCloud(
  pPos,
  { colors: pCol, sizes: pSize },
  { drift: 0.18, opacity: 0.7, scale: 200 },
);
scene.add(particles);

/* ===== END: 3. Data particles: drifting disc of signals ===== */
/* ===== START: 4. Background starfield ===== */
/* ---------- 4. Background starfield ---------- */
const ST = 1400;
const sPos = new Float32Array(ST * 3),
  sCol = new Float32Array(ST * 3),
  sSize = new Float32Array(ST);
for (let i = 0; i < ST; i++) {
  const v = new THREE.Vector3()
    .randomDirection()
    .multiplyScalar(30 + Math.random() * 40);
  v.toArray(sPos, i * 3);
  WHITE.toArray(sCol, i * 3);
  sSize[i] = 0.3 + Math.random() * 0.6;
}
const stars = pointCloud(
  sPos,
  { colors: sCol, sizes: sSize },
  { opacity: 0.55, scale: 160 },
);
stars.material.fog = false;
scene.add(stars);

/* ===== END: 4. Background starfield ===== */
/* ===== START: Lighting: soft ambient + orbiting lime key + cursor light ===== */
/* ---------- Lighting: soft ambient + orbiting lime key + cursor light ---------- */
scene.add(new THREE.AmbientLight("#cfd8c4", 0.35));
const keyLight = new THREE.PointLight(LIME, 6, 0, 0);
const cursorLight = new THREE.PointLight("#ffffff", 3.5, 0, 0);
const rimLight = new THREE.DirectionalLight("#9fb6ff", 0.6);
rimLight.position.set(-6, 3, -4);
scene.add(keyLight, cursorLight, rimLight);

/* ===== END: Lighting: soft ambient + orbiting lime key + cursor light ===== */
/* ===== START: Scroll camera path (one keyframe per section) ===== */
/* ---------- Scroll camera path (one keyframe per section) ---------- */
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const desktopKeys = [
  { pos: V(0, 0.3, 10), look: V(-3, 0, 0) }, // 01 hero: network sits right of the title
  { pos: V(-6.5, 1.6, 6), look: V(0.8, 0, 0) }, // 02 gap: orbit to the side
  { pos: V(0.4, 0.2, 1.3), look: V(-0.6, -0.2, -6) }, // 03 method: fly *inside* the network
  { pos: V(5.5, 1.2, 7), look: V(-0.5, 0, 0) }, // 04 approach: swing out to the right
  { pos: V(-3.2, -1.5, 8.5), look: V(1, 0.4, 0) }, // 05 product: low angle from the left
  { pos: V(0, 4.8, 9), look: V(0, 0, 0) }, // 06 how it works: look down on the orbits
  { pos: V(6.5, -1, 4.5), look: V(0, 0, -1) }, // 07 outcomes: close pass on the right
  { pos: V(0.2, 0.1, 2.4), look: V(0.5, -0.3, -6) }, // 08 evidence: dive back inside
  { pos: V(-5, 3, 9), look: V(0, 0, 0) }, // 09 proof: high, from the left
  { pos: V(0, 7, 13), look: V(0, -0.4, 0) }, // 10 cta: pull back above
];
const mobileKeys = [
  { pos: V(0, -1.2, 14), look: V(0, -2.6, 0) }, // object rises above the copy
  { pos: V(-5, 1, 10), look: V(0, 0, 0) },
  { pos: V(0.3, 0.2, 1.6), look: V(-0.4, -0.2, -6) },
  { pos: V(4.5, 1, 11), look: V(0, 0, 0) },
  { pos: V(-3, -1, 12), look: V(0, 0.3, 0) },
  { pos: V(0, 5, 12), look: V(0, 0, 0) },
  { pos: V(5, -0.8, 9), look: V(0, 0, -1) },
  { pos: V(0.3, 0.1, 2.2), look: V(-0.4, -0.2, -6) },
  { pos: V(-4, 2.5, 12), look: V(0, 0, 0) },
  { pos: V(0, 8, 16), look: V(0, -0.4, 0) },
];
let KEYS = innerWidth < 640 ? mobileKeys : desktopKeys;

const ease = (t) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; // easeInOutCubic
const camPos = new THREE.Vector3(),
  camLook = new THREE.Vector3();
const tmpPos = new THREE.Vector3(),
  tmpLook = new THREE.Vector3();
function sampleCamera(p) {
  const k = S.keys;
  let i = 0;
  while (i < k.length - 2 && p > k[i + 1]) i++;
  const u = ease(
    THREE.MathUtils.clamp(
      (p - k[i]) / Math.max(1e-4, k[i + 1] - k[i]),
      0,
      1,
    ),
  );
  tmpPos.lerpVectors(KEYS[i].pos, KEYS[i + 1].pos, u);
  tmpLook.lerpVectors(KEYS[i].look, KEYS[i + 1].look, u);
}
sampleCamera(0);
camPos.copy(tmpPos);
camLook.copy(tmpLook);

/* ===== END: Scroll camera path (one keyframe per section) ===== */
/* ===== START: Resize ===== */
/* ---------- Resize ---------- */
function onResize() {
  const w = innerWidth,
    h = innerHeight;
  renderer.setPixelRatio(
    Math.min(window.devicePixelRatio || 1, w < 640 ? 1.5 : 2),
  );
  renderer.setSize(w, h, false);
  U.uPR.value = renderer.getPixelRatio();
  camera.aspect = w / h;
  camera.fov = w < 640 ? 58 : 48;
  camera.updateProjectionMatrix();
  KEYS = w < 640 ? mobileKeys : desktopKeys;
}
addEventListener("resize", onResize);
onResize();

/* ===== END: Resize ===== */
/* ===== START: Animation loop ===== */
/* ---------- Animation loop ---------- */
const timeScale = S.reduced ? 0.12 : 1; // prefers-reduced-motion: near-still
let previousTime = performance.now();
let t = 0,
  smoothP = 0,
  mx = 0,
  my = 0;
const intro = { v: 0 }; // 0 → 1 signature entrance
let sceneFrame = 0;

function frame() {
  sceneFrame = 0;
  if (document.hidden) return;
  const now = performance.now();
  const dt = Math.min((now - previousTime) / 1000, 1 / 30);
  previousTime = now;
  t += dt * timeScale;
  U.uTime.value = t;

  // Signature entrance: network expands from a point while the curtain opens
  intro.v += (1 - intro.v) * (S.reduced ? 1 : Math.min(1, dt * 1.6));
  const s = 0.25 + 0.75 * ease(Math.min(1, intro.v * 1.05));
  spin.scale.setScalar(s);

  // Damped scroll progress → camera path
  smoothP += (S.progress - smoothP) * Math.min(1, dt * 4);
  sampleCamera(smoothP);
  camPos.lerp(tmpPos, Math.min(1, dt * 5));
  camLook.lerp(tmpLook, Math.min(1, dt * 5));

  // Mouse: gentle tilt toward the cursor + subtle camera parallax
  mx += (S.mouseX - mx) * Math.min(1, dt * 3);
  my += (S.mouseY - my) * Math.min(1, dt * 3);
  tilt.rotation.y = mx * 0.35;
  tilt.rotation.x = my * 0.22;
  camera.position.set(
    camPos.x + mx * 0.35,
    camPos.y - my * 0.25,
    camPos.z,
  );
  camera.lookAt(camLook);

  // Idle motion
  spin.rotation.y += dt * 0.08 * timeScale;
  spin.position.y = Math.sin(t * 0.7) * 0.12;
  core.rotation.x += dt * 0.25 * timeScale;
  core.rotation.y -= dt * 0.18 * timeScale;
  shell.rotation.y -= dt * 0.05 * timeScale;
  ring1.rotation.z += dt * 0.12 * timeScale;
  ring2.rotation.z -= dt * 0.07 * timeScale;
  particles.rotation.y += dt * 0.025 * timeScale;
  stars.rotation.y += dt * 0.004 * timeScale;

  // Risk nodes "wake up" as the story moves past the hero
  const k1 = S.keys[1] || 0.33;
  U.uRisk.value = THREE.MathUtils.smoothstep(
    smoothP,
    k1 * 0.35,
    k1 * 1.05,
  );
  riskLines.material.opacity = 0.05 + U.uRisk.value * 0.55;

  // Packets travel along random edges
  for (let i = 0; i < PACKETS; i++) {
    packetT[i] += dt * packetSpeed[i] * timeScale;
    if (packetT[i] > 1) {
      packetT[i] = 0;
      packetEdge[i] = Math.floor(Math.random() * edges.length);
    }
    const [a, b] = edges[packetEdge[i]];
    tmpPos
      .lerpVectors(nodes[a], nodes[b], packetT[i])
      .toArray(packetPos, i * 3);
  }
  packetCloud.geometry.attributes.position.needsUpdate = true;

  // Lights: orbiting key light + light that follows the cursor
  keyLight.position.set(
    Math.cos(t * 0.5) * 5,
    2 + Math.sin(t * 0.3) * 1.5,
    Math.sin(t * 0.5) * 5,
  );
  cursorLight.position.set(mx * 6, -my * 4, 4);

  renderer.render(scene, camera);
  sceneFrame = requestAnimationFrame(frame);
}
function scheduleSceneFrame() {
  if (document.hidden) {
    cancelAnimationFrame(sceneFrame);
    sceneFrame = 0;
    return;
  }
  if (!sceneFrame) sceneFrame = requestAnimationFrame(frame);
}
document.addEventListener("visibilitychange", scheduleSceneFrame);
scheduleSceneFrame();
/* ===== END: Animation loop ===== */
/* ===== END: THREE.JS BACKGROUND SCENE ===== */
