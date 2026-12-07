import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { site } from "../../content/site";
import { prefersReducedMotion } from "../../lib/motion";

/**
 * The Press Run — first-visit introduction.
 *
 * The real hero is already rendered and accessible underneath. This overlay
 * stages a print run over a clone of that hero: the sheet is registered, ink
 * floods from the orange system rule, the name is set with two type sorts, and
 * the portrait plate is pulled — until the printed sheet is the live page.
 *
 * It runs once per session, is skippable by any gesture, and never renders for
 * reduced motion. All motion is transform / opacity / clip-path.
 */

const STORAGE_KEY = "husain-portfolio:intro-press:v1";
const NOOP = () => {};

function shouldPlay(): boolean {
  if (typeof window === "undefined") return false;
  if (prefersReducedMotion()) return false;
  if (window.location.pathname !== "/" || window.location.hash) return false;
  if (window.scrollY > 0) return false;

  const [nav] = performance.getEntriesByType(
    "navigation",
  ) as PerformanceNavigationTiming[];
  if (nav?.type === "back_forward") return false;

  try {
    if (sessionStorage.getItem(STORAGE_KEY)) return false;
  } catch {
    // Private mode / storage disabled — play rather than punish the visit.
  }
  return true;
}

interface Timings {
  rule: number;
  ruleDur: number;
  flood: number;
  floodDur: number;
  sheet: number;
  sheetDur: number;
  hydrate: number;
  eyebrow: number;
  sort1: number;
  sort2: number;
  secondary: number;
  portrait: number | null;
  settle: number;
  fade: number;
  end: number;
}

const DESKTOP: Timings = {
  rule: 0.1,
  ruleDur: 0.9,
  flood: 1.05,
  floodDur: 0.9,
  sheet: 2.75,
  sheetDur: 1.1,
  hydrate: 1.55,
  eyebrow: 3.3,
  sort1: 3.95,
  sort2: 4.65,
  secondary: 5.45,
  portrait: 5.9,
  settle: 6.3,
  fade: 6.8,
  end: 7.0,
};

const MOBILE: Timings = {
  rule: 0.08,
  ruleDur: 0.6,
  flood: 0.75,
  floodDur: 0.7,
  sheet: 1.95,
  sheetDur: 0.85,
  hydrate: 1.25,
  eyebrow: 2.45,
  sort1: 2.95,
  sort2: 3.5,
  secondary: 4.15,
  portrait: null,
  settle: 4.65,
  fade: 5.15,
  end: 5.35,
};

/** Paint a text layer with the exact metrics of an existing element. */
const TYPE_PROPS = [
  "font-family",
  "font-size",
  "font-weight",
  "line-height",
  "letter-spacing",
  "font-feature-settings",
  "font-variation-settings",
];

export function PortfolioIntro() {
  const [playing, setPlaying] = useState(shouldPlay);
  const [mobile] = useState(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(max-width: 767px)").matches,
  );

  const stageRef = useRef<HTMLDivElement>(null);
  const maskRef = useRef<HTMLDivElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const sortsRef = useRef<HTMLDivElement>(null);
  const flecksRef = useRef<HTMLDivElement>(null);
  const ruleRef = useRef<HTMLSpanElement>(null);
  const regRef = useRef<HTMLSpanElement>(null);
  const eyebrowRef = useRef<HTMLParagraphElement>(null);
  const skipRef = useRef<HTMLButtonElement>(null);

  const finishRef = useRef<() => void>(NOOP);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);

  useEffect(() => {
    if (!playing) return;

    const stage = stageRef.current;
    const mask = maskRef.current;
    const wrap = wrapRef.current;
    const host = hostRef.current;
    const sorts = sortsRef.current;
    const flecks = flecksRef.current;
    const rule = ruleRef.current;
    const reg = regRef.current;
    const skip = skipRef.current;
    if (!stage || !mask || !wrap || !host || !sorts || !flecks || !rule) return;

    const t = mobile ? MOBILE : DESKTOP;
    const ruleAxis = mobile ? "scaleX" : "scaleY";
    const startWidth = window.innerWidth;
    const startHeight = window.innerHeight;
    let closed = false;
    let hydrated = false;

    try {
      sessionStorage.setItem(STORAGE_KEY, "1");
    } catch {
      // Ignored: the intro is already running.
    }

    /* Stage anchor: the live header keeps its own layer and interaction. */
    const header = document.querySelector("header");
    stage.style.setProperty(
      "--intro-top",
      `${header?.getBoundingClientRect().height ?? (mobile ? 60 : 72)}px`,
    );

    const stageRect = stage.getBoundingClientRect();
    let ruleX = 0;

    if (!mobile) {
      const panel = document.querySelector<HTMLElement>(".hero-panel");
      if (panel) {
        const rect = panel.getBoundingClientRect();
        ruleX = rect.left - stageRect.left;
        stage.style.setProperty("--intro-rule-x", `${ruleX}px`);
        stage.style.setProperty("--intro-rule-h", `${rect.height}px`);
      }
    }

    const realEyebrow = document.querySelector<HTMLElement>(
      "main .hero-grid .text-mono-label",
    );
    if (realEyebrow) {
      const rect = realEyebrow.getBoundingClientRect();
      const top = stage.getBoundingClientRect().top;
      stage.style.setProperty("--intro-eyebrow-x", `${rect.left}px`);
      stage.style.setProperty("--intro-eyebrow-y", `${rect.top - top}px`);
      stage.style.setProperty("--intro-eyebrow-w", `${rect.width}px`);
    }

    /* Reset after a StrictMode remount or a killed run. */
    host.replaceChildren();
    sorts.replaceChildren();
    flecks.replaceChildren();
    gsap.set(stage, { opacity: 1 });
    gsap.set(wrap, { clearProps: "transform" });
    gsap.set(rule, { [ruleAxis]: 0 });
    gsap.set(reg, { opacity: 0, scale: 0.6 });
    if (skip) gsap.set(skip, { opacity: 1 });
    gsap.set(mask, {
      clipPath: mobile ? "inset(100% 0 0 0)" : "inset(0 100% 0 0)",
    });
    gsap.set(stage.querySelectorAll(".intro-crop"), { opacity: 0, scale: 0.6 });
    gsap.set(stage.querySelectorAll(".intro-flood--left, .intro-flood--right"), {
      scaleX: 0,
      scaleY: 1,
    });
    gsap.set(stage.querySelector(".intro-flood--up"), {
      scaleX: 1,
      scaleY: 0,
    });

    const tl = gsap.timeline({ defaults: { ease: "power2.out" } });
    timelineRef.current = tl;
    if (import.meta.env.DEV) {
      (window as unknown as { __introTl?: gsap.core.Timeline }).__introTl = tl;
    }

    const close = () => {
      if (closed) return;
      closed = true;
      tl.kill();
      timelineRef.current = null;
      setPlaying(false);
    };
    finishRef.current = close;

    /* ---- Paper debris ---------------------------------------------------- */
    /* Fibres torn from the sheet lie on the ink bed while it settles, then the
       laid sheet sweeps over them. They sit below the sheet mask, so they can
       never survive to the seam. Composition is seeded, not random per run. */
    const stageWidth = stage.clientWidth;
    const stageHeight = stage.clientHeight;
    const fleckCount = mobile ? 16 : 26;
    let seed = mobile ? 0x2f6e2b1 : 0x1a2b3c4d;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const paper = ["#faf6ec", "#f5eddd", "#eadfc8"];
    const burstCount = mobile ? 9 : 12;

    for (let i = 0; i < fleckCount; i += 1) {
      const ambient = i >= burstCount;
      const big = i % 7 === 0;
      const fleck = document.createElement("span");
      fleck.className = "intro-fleck";
      fleck.style.width = big ? `${9 + rand() * 6}px` : `${2.5 + rand() * 6}px`;
      fleck.style.height = big ? `${4 + rand() * 3}px` : `${1.5 + rand() * 3.5}px`;
      fleck.style.backgroundColor = paper[i % paper.length];

      let x: number;
      let y: number;
      let dx: number;
      let dy: number;
      let delay: number;
      let life: number;

      if (ambient) {
        /* Dust already loose in the press: it keeps the ink bed alive while
           the flood settles, then the sheet sweeps it away. */
        x = 8 + rand() * (stageWidth - 16);
        y = stageHeight * (0.08 + rand() * 0.7);
        dx = (rand() - 0.5) * 90;
        dy = 30 + rand() * 130;
        delay =
          t.flood + t.floodDur * 0.9 + rand() * (mobile ? 0.45 : 0.7);
        life = 1.3 + rand() * 0.9;
      } else if (mobile) {
        x = 6 + rand() * (stageWidth - 12);
        y = stageHeight - 2 - rand() * 6;
        dx = (rand() - 0.5) * 220;
        dy = -(90 + rand() * 250);
        delay =
          t.flood + t.floodDur * 0.72 + rand() * (mobile ? 0.5 : 0.65);
        life = 1.2 + rand() * 0.9;
      } else {
        const side = i % 3 === 0 ? 1 : -1;
        const room = side < 0 ? ruleX : stageWidth - ruleX;
        x = ruleX + (rand() - 0.5) * 10;
        y = stageHeight * (0.05 + rand() * 0.9);
        dx = side * Math.min(room - 24, 100 + rand() * 380);
        dy = 20 + rand() * 150;
        delay = t.flood + t.floodDur * 0.68 + rand() * 0.6;
        life = 1.2 + rand() * 0.9;
      }

      const rot = -70 + rand() * 140;
      const spin = (rand() - 0.5) * 320;
      const fromScale = 0.55 + rand() * 0.5;
      const toScale = 0.85 + rand() * 0.45;

      gsap.set(fleck, {
        x,
        y,
        rotation: rot,
        scale: fromScale,
        opacity: 0,
      });
      flecks.appendChild(fleck);

      tl.to(
        fleck,
        { opacity: 1, duration: ambient ? 0.24 : 0.09, ease: "none" },
        delay,
      );
      tl.to(
        fleck,
        {
          x: x + dx,
          y: y + dy,
          rotation: rot + spin,
          scale: toScale,
          duration: life,
          ease: ambient ? "sine.inOut" : "power2.out",
        },
        delay,
      );
      tl.to(
        fleck,
        {
          opacity: 0,
          duration: Math.max(0.3, life * 0.36),
          ease: "power1.in",
        },
        delay + life * 0.62,
      );
    }

    /* ---- B1 — register the sheet ---------------------------------------- */
    tl.to(
      stage.querySelectorAll(".intro-crop"),
      { opacity: 1, scale: 1, duration: 0.3, stagger: 0.045 },
      0,
    );
    tl.to(
      rule,
      { [ruleAxis]: 1, duration: t.ruleDur, ease: "power2.inOut" },
      t.rule,
    );
    tl.to(
      reg,
      { opacity: 1, scale: 1, duration: 0.3, ease: "power2.out" },
      t.rule + t.ruleDur * 0.6,
    );
    if (eyebrowRef.current) {
      gsap.set(eyebrowRef.current, { opacity: 1 });
      tl.to(
        eyebrowRef.current,
        { opacity: 0, duration: 0.26, ease: "none" },
        mobile ? 0.52 : 0.76,
      );
    }

    /* ---- B2 — ink floods from the rule ---------------------------------- */
    if (mobile) {
      tl.to(
        stage.querySelector(".intro-flood--up"),
        { scaleY: 1, duration: t.floodDur, ease: "power4.inOut" },
        t.flood,
      );
    } else {
      tl.to(
        stage.querySelectorAll(".intro-flood--left, .intro-flood--right"),
        { scaleX: 1, duration: t.floodDur, ease: "power4.inOut" },
        t.flood,
      );
    }

    /* ---- B3 — lay the sheet --------------------------------------------- */
    tl.to(
      mask,
      {
        clipPath: mobile ? "inset(0% 0 0 0)" : "inset(0 0% 0 0)",
        duration: t.sheetDur,
        ease: "power3.inOut",
      },
      t.sheet,
    );

    /* ---- Hydrate the hero clone and add its beats ------------------------ */
    const hydrate = async () => {
      if (closed || hydrated) return;
      hydrated = true;
      await Promise.race([
        document.fonts.ready,
        new Promise((resolve) => window.setTimeout(resolve, 350)),
      ]);
      if (closed) return;

      const real = document.querySelector<HTMLElement>(".hero-grid");
      if (!real) {
        close();
        return;
      }

      const clone = real.cloneNode(true) as HTMLElement;
      clone.querySelectorAll("[id]").forEach((node) => {
        node.removeAttribute("id");
      });
      clone
        .querySelectorAll<HTMLElement>(
          "a, button, input, select, textarea",
        )
        .forEach((node) => node.setAttribute("tabindex", "-1"));
      clone.setAttribute("aria-hidden", "true");
      clone.style.pointerEvents = "none";
      host.setAttribute("inert", "");
      host.replaceChildren(clone);
      host.style.visibility = "hidden";

      const h1 = clone.querySelector<HTMLElement>("h1");
      const panel = clone.querySelector<HTMLElement>(".hero-panel");
      if (!h1 || !panel) {
        close();
        return;
      }

      const letters = Array.from(
        clone.querySelectorAll<HTMLElement>(".hero-name-letter"),
      );
      letters.forEach((letter) => {
        letter.style.transform = "none";
        const heat = letter.querySelector<HTMLElement>(".hero-name-heat");
        if (heat) heat.style.opacity = "0";
      });

      const column = h1.parentElement;
      const kids = column
        ? (Array.from(column.children) as HTMLElement[])
        : [];
      const eyebrow = kids[0] ?? null;
      const role = kids[2] ?? null;
      const philosophy = kids[3] ?? null;
      const cta = kids[4] ?? null;
      const meta = kids[5] ?? null;
      const secondary = [role, philosophy, cta, meta].filter(
        (node): node is HTMLElement => Boolean(node),
      );

      const img = panel.querySelector<HTMLImageElement>("img");
      const plate = img?.parentElement ?? null;
      const caption = panel.querySelector<HTMLElement>("p") ?? null;

      panel.style.clipPath = "none";
      if (plate) gsap.set(plate, { clipPath: "inset(0 100% 0 0)" });
      if (caption) gsap.set(caption, { opacity: 0 });

      const wrapBox = wrap.getBoundingClientRect();
      const firstLine = Math.min(6, letters.length);
      const lineRanges = [
        { start: 0, end: firstLine },
        { start: firstLine, end: letters.length },
      ];

      const h1Style = getComputedStyle(h1);
      const padX = mobile ? 12 : 22;
      const padY = mobile ? 10 : 16;
      const sortNodes: Array<{ node: HTMLElement; fromY: number }> = [];

      lineRanges.forEach(({ start, end }) => {
        const rects = letters
          .slice(start, end)
          .map((letter) => letter.getBoundingClientRect());
        if (!rects.length) return;

        const left = Math.min(...rects.map((rect) => rect.left));
        const right = Math.max(...rects.map((rect) => rect.right));
        const top = Math.min(...rects.map((rect) => rect.top));
        const bottom = Math.max(...rects.map((rect) => rect.bottom));
        const w = right - left;
        const h = bottom - top;

        const sort = document.createElement("div");
        sort.className = "intro-sort";
        sort.style.left = `${left - wrapBox.left - padX}px`;
        const pieceTop = top - wrapBox.top - padY;
        const pieceHeight = h + padY * 2;
        sort.style.top = `${pieceTop}px`;
        sort.style.width = `${w + padX * 2}px`;
        sort.style.height = `${pieceHeight}px`;
        const fromY = -(pieceTop + pieceHeight + 8);

        const edge = document.createElement("span");
        edge.className = "intro-sort-edge";
        const face = document.createElement("span");
        face.className = "intro-sort-face";

        const glyphs = document.createElement("span");
        glyphs.className = "intro-sort-glyphs";
        glyphs.style.left = `${padX}px`;
        glyphs.style.top = `${padY}px`;
        TYPE_PROPS.forEach((property) => {
          glyphs.style.setProperty(property, h1Style.getPropertyValue(property));
        });

        letters.slice(start, end).forEach((letter) => {
          const copy = letter.cloneNode(true) as HTMLElement;
          copy.style.opacity = "1";
          copy.style.transform = "none";
          const heat = copy.querySelector<HTMLElement>(".hero-name-heat");
          if (heat) heat.style.opacity = "0";
          glyphs.appendChild(copy);
        });

        sort.append(edge, face, glyphs);
        sorts.appendChild(sort);
        gsap.set(sort, {
          y: fromY,
          z: -340,
          rotateX: 34,
          opacity: 0,
          transformPerspective: 900,
        });
        sortNodes.push({ node: sort, fromY });
      });

      gsap.set(h1, { opacity: 1 });
      gsap.set(letters, { opacity: 0 });
      if (eyebrow) gsap.set(eyebrow, { opacity: 0 });
      gsap.set(secondary, { opacity: 0 });

      gsap.set(wrap, {
        y: 4,
        scale: 1.006,
        transformOrigin: "50% 100%",
      });
      host.style.visibility = "visible";

      const hideLine = (index: number) => {
        const range = lineRanges[index];
        gsap.set(letters.slice(range.start, range.end), { opacity: 1 });
      };

      if (eyebrow) {
        tl.fromTo(
          eyebrow,
          { opacity: 0, clipPath: "inset(0 100% 0 0)" },
          {
            opacity: 1,
            clipPath: "inset(0 0% 0 0)",
            duration: 0.26,
            ease: "power2.out",
          },
          t.eyebrow,
        );
      }

      sortNodes.forEach(({ node: sort, fromY }, index) => {
        const at = index === 0 ? t.sort1 : t.sort2;
        const drop = mobile ? 0.6 : 0.75;
        const press = at + drop;
        tl.set(
          sort,
          { y: fromY, z: -340, rotateX: 34, transformPerspective: 900 },
          0,
        );
        tl.set(sort, { opacity: 1 }, at);
        tl.to(
          sort,
          { y: 0, z: 0, rotateX: 0, duration: drop, ease: "power3.in" },
          at,
        );
        tl.to(
          sort,
          { scaleY: 0.93, scaleX: 1.02, duration: 0.07, ease: "power2.out" },
          press,
        );
        tl.to(
          sort,
          { scaleY: 1, scaleX: 1, duration: 0.18, ease: "power2.out" },
          press + 0.07,
        );
        tl.call(() => hideLine(index), undefined, press + 0.03);
        tl.to(
          sort,
          {
            y: -14,
            z: 160,
            scale: 1.06,
            opacity: 0,
            duration: 0.34,
            ease: "power2.in",
          },
          press + 0.26,
        );
      });

      tl.fromTo(
        secondary,
        { opacity: 0, y: 10 },
        {
          opacity: 1,
          y: 0,
          duration: 0.24,
          stagger: 0.05,
          ease: "power2.out",
        },
        t.secondary,
      );

      if (t.portrait !== null && plate) {
        tl.to(
          plate,
          {
            clipPath: "inset(0 0% 0 0)",
            duration: 0.55,
            ease: "power3.inOut",
          },
          t.portrait,
        );
        if (caption) {
          tl.to(caption, { opacity: 1, duration: 0.28 }, t.portrait + 0.28);
        }
      }

      tl.to(
        wrap,
        { y: 0, scale: 1, duration: 0.45, ease: "power2.out" },
        t.settle,
      );
      tl.to(
        stage.querySelectorAll(".intro-crop, .intro-reg"),
        { opacity: 0, duration: 0.3, ease: "none" },
        t.settle,
      );
      if (skipRef.current) {
        tl.to(
          skipRef.current,
          { opacity: 0, duration: 0.2, ease: "none" },
          t.fade,
        );
      }
      tl.to(stage, { opacity: 0, duration: 0.2, ease: "none" }, t.fade);
      tl.call(() => window.setTimeout(close, 0), undefined, t.end);
    };

    tl.call(() => {
      void hydrate();
    }, undefined, t.hydrate);

    /* ---- Interruption and replay policy --------------------------------- */
    /* The gesture that dismisses the intro is the one that scrolls the page;
       swallowing it would make the page feel stuck for a beat. */
    const onWheel = () => close();
    const onTouchMove = () => close();
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        event.key === "Escape" ||
        event.key === " " ||
        event.key === "PageDown" ||
        event.key === "ArrowDown"
      ) {
        event.preventDefault();
        close();
      }
    };
    const onHeaderPointer = (event: PointerEvent) => {
      const target = event.target as Element | null;
      if (target?.closest("header")) close();
    };
    const onResize = () => {
      /* A scrollbar appearing changes the layout viewport by a few pixels and
         must not kill the run. A real window or orientation change must. */
      if (window.innerWidth !== startWidth) close();
      else if (Math.abs(window.innerHeight - startHeight) > 160) close();
    };
    const onScroll = () => {
      if (window.scrollY > 2) close();
    };
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) close();
    };
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onMotionChange = () => {
      if (motionQuery.matches) close();
    };

    window.addEventListener("wheel", onWheel, { passive: true, capture: true });
    window.addEventListener("touchmove", onTouchMove, {
      passive: true,
      capture: true,
    });
    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onHeaderPointer, true);
    window.addEventListener("resize", onResize);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pageshow", onPageShow);
    motionQuery.addEventListener("change", onMotionChange);

    /* If anything in the timeline throws, the page must never stay covered. */
    const safety = window.setTimeout(close, (t.end + 1.2) * 1000);

    return () => {
      closed = true;
      finishRef.current = NOOP;
      timelineRef.current?.kill();
      timelineRef.current = null;
      window.clearTimeout(safety);
      window.removeEventListener("wheel", onWheel, true);
      window.removeEventListener("touchmove", onTouchMove, true);
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onHeaderPointer, true);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pageshow", onPageShow);
      motionQuery.removeEventListener("change", onMotionChange);
      host.replaceChildren();
      sorts.replaceChildren();
      flecks.replaceChildren();
      if (import.meta.env.DEV) {
        delete (window as unknown as { __introTl?: gsap.core.Timeline }).__introTl;
      }
    };
  }, [playing, mobile]);

  if (!playing) return null;

  return (
    <>
      <div
        ref={stageRef}
        className="intro-stage"
        data-mobile={mobile || undefined}
        aria-hidden="true"
        onPointerDown={() => {
          /* The tap that dismisses the sheet must not also press a control on
             the hero that is revealed under the pointer. */
          const swallow = (event: MouseEvent) => {
            event.preventDefault();
            event.stopPropagation();
          };
          document.addEventListener("click", swallow, {
            capture: true,
            once: true,
          });
          window.setTimeout(() => {
            document.removeEventListener("click", swallow, true);
          }, 500);
          finishRef.current();
        }}
      >
        <div className="intro-flood intro-flood--left" />
        <div className="intro-flood intro-flood--right" />
        <div className="intro-flood intro-flood--up" />

        <div ref={flecksRef} className="intro-flecks" aria-hidden="true" />

        <div ref={maskRef} className="intro-sheet-mask">
          <div className="intro-sheet" />
          <div ref={wrapRef} className="intro-clone-wrap">
            <div ref={hostRef} className="intro-clone-host" />
            <div ref={sortsRef} className="intro-sorts" />
          </div>
        </div>

        <span
          ref={ruleRef}
          className="intro-rule intro-rule--desktop"
          aria-hidden="true"
        />
        <span
          className="intro-rule intro-rule--mobile"
          aria-hidden="true"
        />

        <p ref={eyebrowRef} className="intro-eyebrow text-mono-label">
          {site.heroEyebrow}
        </p>

        <span ref={regRef} className="intro-reg" aria-hidden="true" />

        <span className="intro-crops" aria-hidden="true">
          <span className="intro-crop intro-crop--tl" />
          <span className="intro-crop intro-crop--tr" />
          <span className="intro-crop intro-crop--bl" />
          <span className="intro-crop intro-crop--br" />
        </span>
      </div>

      <button
        ref={skipRef}
        type="button"
        className="intro-skip"
        onClick={() => finishRef.current()}
      >
        Skip intro <span aria-hidden="true">ESC</span>
      </button>
    </>
  );
}
