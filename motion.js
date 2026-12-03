// MUSE motion layer
// Marshall 사이트(1-1_Marshall motion.js, 1-2_Marshall home-fx.js)의 모션 언어를
// 포트폴리오에 맞게 옮겼습니다. 기존 new-portfolio.js의 기능은 건드리지 않고
// 그 위에 부드러운 스크롤, 스크롤 스크럽, 마스크 리빌, 포인터, 마그네틱 효과만 더합니다.
(() => {
    "use strict";

    const gsap = window.gsap;
    const ScrollTrigger = window.ScrollTrigger;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    if (!gsap || !ScrollTrigger || reduce.matches) return;

    gsap.registerPlugin(ScrollTrigger);
    const root = document.documentElement;
    root.classList.add("has-motion");

    const $ = (s, r = document) => r.querySelector(s);
    const $$ = (s, r = document) => [...r.querySelectorAll(s)];
    const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
    const finePointer = matchMedia("(hover: hover) and (pointer: fine)");
    const desktop = matchMedia("(min-width: 761px)");
    const viewer = $(".viewer");

    // ------------------------------------------------------------ Lenis smooth scroll
    let lenis = null;
    if (window.Lenis && finePointer.matches) {
        lenis = new Lenis({
            lerp: 0.11,
            smoothWheel: true,
            syncTouch: false,
            anchors: false,
            prevent: (node) => !!node.closest("dialog"),
        });
        window.__museLenis = lenis;
        lenis.on("scroll", ScrollTrigger.update);
        gsap.ticker.add((time) => lenis.raf(time * 1000));
        gsap.ticker.lagSmoothing(0);

        // 상세 보기(dialog)가 열려 있는 동안 배경 스크롤을 멈춤
        const syncLock = () => (viewer?.open ? lenis.stop() : lenis.start());
        if (viewer) new MutationObserver(syncLock).observe(viewer, { attributes: true, attributeFilter: ["open"] });
    }

    function scrollToTarget(target) {
        if (lenis) lenis.scrollTo(target, { duration: 1.25, offset: 0 });
        else
            typeof target === "number"
                ? scrollTo({ top: target, behavior: "smooth" })
                : target.scrollIntoView({ behavior: "smooth" });
    }

    // 같은 페이지 앵커(#about, #projects, #top…)는 같은 스크롤 시계로 이동
    document.addEventListener("click", (event) => {
        if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey) return;
        const link = event.target.closest('a[href^="#"]');
        if (!link || link.target) return;
        const id = link.getAttribute("href").slice(1);
        const target = id === "top" || id === "" ? 0 : document.getElementById(id);
        if (target === null) return;
        event.preventDefault();
        scrollToTarget(target);
        history.replaceState(null, "", "#" + (id || "top"));
    });

    // ------------------------------------------------------------ text splitting helpers
    function splitLines(el) {
        const lines = [[]];
        [...el.childNodes].forEach((node) => {
            if (node.nodeName === "BR") lines.push([]);
            else lines[lines.length - 1].push(node);
        });
        el.replaceChildren(
            ...lines.map((nodes) => {
                const line = document.createElement("span");
                const inner = document.createElement("span");
                line.className = "mx-line";
                inner.className = "mx-inner";
                inner.append(...nodes);
                line.append(inner);
                return line;
            }),
        );
        return $$(".mx-inner", el);
    }

    function splitWords(el) {
        const walk = (node) => {
            [...node.childNodes].forEach((child) => {
                if (child.nodeType === 3) {
                    const parts = child.textContent.split(/(\s+)/);
                    const frag = document.createDocumentFragment();
                    parts.forEach((part) => {
                        if (!part) return;
                        if (/^\s+$/.test(part)) frag.append(part);
                        else {
                            const w = document.createElement("span");
                            w.className = "mx-word";
                            w.textContent = part;
                            frag.append(w);
                        }
                    });
                    child.replaceWith(frag);
                } else if (child.nodeType === 1 && child.nodeName !== "BR") walk(child);
            });
        };
        walk(el);
        return $$(".mx-word", el);
    }

    function splitChars(el) {
        const text = el.textContent;
        el.setAttribute("aria-label", text);
        const mask = document.createElement("span");
        mask.className = "mx-mask";
        mask.setAttribute("aria-hidden", "true");
        [...text].forEach((ch) => {
            const c = document.createElement("span");
            c.className = "mx-char";
            c.textContent = ch === " " ? " " : ch;
            mask.append(c);
        });
        el.replaceChildren(mask);
        return $$(".mx-char", el);
    }

    // ------------------------------------------------------------ hero
    const hero = $(".studio-reel");
    if (hero) {
        const title = $(".studio-title", hero);
        const lines = splitLines($("h1", title));
        const video = $(".hero-video", hero);
        const chrome = [$(".studio-title p", hero), $(".reel-caption", hero), $(".hero-controls", hero)];

        gsap.timeline({ defaults: { ease: "expo.out" } })
            .from(video, { scale: 1.18, duration: 2.4, ease: "power3.out" }, 0)
            .from(lines, { yPercent: 115, rotation: 2.5, duration: 1.5, stagger: 0.14 }, 0.15)
            .from(chrome, { y: 26, opacity: 0, duration: 1.1, stagger: 0.1 }, 0.6);

        const scrub = { trigger: hero, start: "top top", end: "bottom top", scrub: 0.6 };
        gsap.to(video, { yPercent: 16, ease: "none", scrollTrigger: scrub });
        gsap.to(title, {
            y: () => -innerHeight * 0.22,
            opacity: 0.1,
            ease: "none",
            scrollTrigger: { ...scrub, invalidateOnRefresh: true },
        });
        gsap.to([$(".reel-caption", hero), $(".hero-controls", hero)], {
            opacity: 0,
            y: -20,
            ease: "none",
            scrollTrigger: { trigger: hero, start: "top top", end: "45% top", scrub: 0.4 },
        });
    }

    // ------------------------------------------------------------ studio
    const profile = $(".studio-profile");
    if (profile) {
        const heading = $("h2", profile);
        const headChars = splitChars(heading);
        gsap.from(headChars, {
            yPercent: 110,
            duration: 0.9,
            stagger: 0.04,
            ease: "power3.out",
            scrollTrigger: { trigger: profile, start: "top 80%", once: true },
        });

        // Marshall title fill: 스크롤 진행에 따라 단어가 하나씩 진해짐
        const statement = $("p", profile);
        const words = splitWords(statement);
        ScrollTrigger.create({
            trigger: statement,
            start: "top 85%",
            end: "bottom 45%",
            scrub: true,
            onUpdate: ({ progress }) => {
                const n = words.length;
                words.forEach((w, i) =>
                    w.style.setProperty("--o", (0.14 + 0.86 * clamp(progress * (n + 2) - i)).toFixed(3)),
                );
            },
        });

        $$(".practice-list a", profile).forEach((row, i) => {
            gsap.timeline({ scrollTrigger: { trigger: row, start: "top 92%", once: true } })
                .fromTo(row, { "--line": 0 }, { "--line": 1, duration: 1.1, ease: "expo.out" }, i * 0.08)
                .from(
                    $$("strong, span", row),
                    {
                        y: 24,
                        opacity: 0,
                        duration: 0.9,
                        stagger: 0.08,
                        ease: "power3.out",
                        clearProps: "transform,translate,rotate,scale,opacity",
                    },
                    i * 0.08 + 0.1,
                );
        });
    }

    // ------------------------------------------------------------ projects
    const projects = $("#projects");
    const grid = $("#workGrid");
    if (projects) {
        const heading = $(".section-heading h2", projects);
        const chars = splitChars(heading);
        gsap.from(chars, {
            yPercent: 110,
            rotation: 6,
            duration: 1,
            stagger: 0.045,
            ease: "expo.out",
            scrollTrigger: { trigger: projects, start: "top 78%", once: true },
        });
        gsap.fromTo(
            heading,
            { x: () => (desktop.matches ? -40 : 0) },
            {
                x: () => (desktop.matches ? 40 : 0),
                ease: "none",
                scrollTrigger: {
                    trigger: projects,
                    start: "top bottom",
                    end: "top top",
                    scrub: 0.6,
                    invalidateOnRefresh: true,
                },
            },
        );
        gsap.from($(".archive-layout aside", projects), {
            y: 20,
            opacity: 0,
            duration: 0.9,
            ease: "power3.out",
            scrollTrigger: { trigger: projects, start: "top 70%", once: true },
        });
    }

    let workTriggers = [];
    function setupWorks() {
        workTriggers.forEach((t) => t.kill());
        workTriggers = [];
        if (!grid) return;
        const cards = $$(".work", grid);
        gsap.set(cards, { clipPath: "inset(14% 8% 0% 8%)", y: 70, opacity: 0 });
        const reveal = (batch) =>
            gsap.to(batch, {
                clipPath: "inset(0% 0% 0% 0%)",
                y: 0,
                opacity: 1,
                duration: 1.15,
                stagger: 0.09,
                ease: "expo.out",
                overwrite: true,
                clearProps: "clipPath,transform",
            });
        // 이미 지나친 카드(해시로 진입, 빠른 스크롤)도 반드시 보이도록 onLeave에서도 공개
        workTriggers.push(
            ...ScrollTrigger.batch(cards, { start: "top 94%", once: true, onEnter: reveal, onLeave: reveal }),
        );
        cards.forEach((card) => {
            const img = $(".work-image > img", card);
            if (!img) return;
            const tween = gsap.fromTo(
                img,
                { scale: 1.12, yPercent: -3 },
                {
                    scale: 1,
                    yPercent: 3,
                    ease: "none",
                    scrollTrigger: { trigger: card, start: "top bottom", end: "bottom top", scrub: 0.6 },
                },
            );
            workTriggers.push(tween.scrollTrigger);
        });
        $$(".archive-subgroup", grid).forEach((h) => {
            const t = gsap.from(h, {
                x: -24,
                opacity: 0,
                duration: 0.8,
                ease: "power3.out",
                scrollTrigger: { trigger: h, start: "top 92%", once: true },
            });
            workTriggers.push(t.scrollTrigger);
        });
        bindMagnetic();
    }

    let refreshQueued = false;
    const queueRefresh = () => {
        if (refreshQueued) return;
        refreshQueued = true;
        requestAnimationFrame(() => {
            refreshQueued = false;
            ScrollTrigger.refresh();
        });
    };
    if (grid) {
        new MutationObserver(() => {
            setupWorks();
            queueRefresh();
        }).observe(grid, { childList: true });
    }

    // ------------------------------------------------------------ exhibition: 좁은 마스크가 화면 전체로 열림
    const experience = $("#experience");
    if (experience) {
        gsap.fromTo(
            experience,
            { clipPath: "inset(0% 7% 0% 7% round 24px)" },
            {
                clipPath: "inset(0% 0% 0% 0% round 0px)",
                ease: "none",
                scrollTrigger: { trigger: experience, start: "top bottom", end: "top 12%", scrub: 0.5 },
            },
        );
    }

    const footer = $("body > footer");
    if (footer) {
        gsap.from(footer.children, {
            y: 18,
            opacity: 0,
            duration: 0.8,
            stagger: 0.08,
            ease: "power3.out",
            scrollTrigger: { trigger: footer, start: "top 98%", once: true },
        });
    }

    // ------------------------------------------------------------ header / progress / dots
    const nav = $(".folio-nav");
    const progress = document.createElement("div");
    progress.className = "scroll-progress";
    progress.setAttribute("aria-hidden", "true");
    document.body.append(progress);

    const sections = [
        [hero, "Reel", "top"],
        [profile, "Studio", "about"],
        [projects, "Projects", "projects"],
        [experience, "Exhibition", "experience"],
    ].filter(([el]) => el);

    const dots = document.createElement("nav");
    dots.className = "scroll-dots";
    dots.setAttribute("aria-label", "페이지 구간");
    sections.forEach(([el, label, id]) => {
        const a = document.createElement("a");
        a.href = "#" + id;
        a.innerHTML = `<em>${label}</em><span></span>`;
        a.setAttribute("aria-label", label);
        dots.append(a);
    });
    document.body.append(dots);
    const dotLinks = $$("a", dots);
    const navLinks = $$("nav a", nav || document.createElement("div"));

    let lastY = scrollY;
    function onScroll() {
        const y = scrollY;
        const max = document.documentElement.scrollHeight - innerHeight;
        progress.style.transform = `scaleX(${max > 0 ? clamp(y / max).toFixed(4) : 0})`;

        if (nav) {
            const down = y > lastY + 2;
            const up = y < lastY - 2;
            if (down && y > innerHeight * 0.35 && !nav.contains(document.activeElement)) nav.classList.add("is-hidden");
            else if (up || y < 80) nav.classList.remove("is-hidden");
            nav.classList.toggle("is-floating", y > 10);
        }
        lastY = y;

        let active = 0;
        sections.forEach(([el], i) => {
            if (el.getBoundingClientRect().top <= innerHeight * 0.4) active = i;
        });
        dotLinks.forEach((a, i) => a.classList.toggle("is-active", i === active));
        const activeId = sections[active][2];
        navLinks.forEach((a) => a.classList.toggle("is-current", a.getAttribute("href") === "#" + activeId));
    }
    addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    // ------------------------------------------------------------ magnetic buttons
    const magnetSelector = "#previous, #next, #heroOpen, .more, .page-link, .tabs button, .folio-home, #closeViewer";
    function bindMagnetic() {
        if (!finePointer.matches) return;
        $$(magnetSelector).forEach((el) => {
            if (el.dataset.magnetic) return;
            el.dataset.magnetic = "1";
            el.classList.add("mx-magnetic");
            const xTo = gsap.quickTo(el, "x", { duration: 0.45, ease: "power3.out" });
            const yTo = gsap.quickTo(el, "y", { duration: 0.45, ease: "power3.out" });
            el.addEventListener("pointermove", (e) => {
                if (e.pointerType !== "mouse") return;
                const r = el.getBoundingClientRect();
                xTo(clamp((e.clientX - r.left - r.width / 2) * 0.25, -8, 8));
                yTo(clamp((e.clientY - r.top - r.height / 2) * 0.25, -8, 8));
            });
            el.addEventListener("pointerleave", () => {
                xTo(0);
                yTo(0);
            });
        });
    }

    // ------------------------------------------------------------ custom pointer
    if (finePointer.matches) {
        root.classList.add("has-pointer");
        const pointer = document.createElement("div");
        pointer.className = "flow-pointer";
        pointer.setAttribute("aria-hidden", "true");
        pointer.innerHTML =
            '<div class="flow-pointer-dot"></div><div class="flow-pointer-trail"><i class="flow-pointer-outline"></i><span class="flow-pointer-label"></span></div>';
        document.body.append(pointer);
        const dot = $(".flow-pointer-dot", pointer);
        const trail = $(".flow-pointer-trail", pointer);
        const label = $(".flow-pointer-label", pointer);
        const dotX = gsap.quickSetter(dot, "x", "px");
        const dotY = gsap.quickSetter(dot, "y", "px");
        const trailX = gsap.quickTo(trail, "x", { duration: 0.32, ease: "power3.out" });
        const trailY = gsap.quickTo(trail, "y", { duration: 0.32, ease: "power3.out" });
        let shown = false;

        const hide = () => {
            shown = false;
            pointer.classList.remove("is-visible", "is-pressed");
        };
        const modeFor = (target) => {
            const work = target.closest(".work");
            if (work) return ["action", work.target === "_blank" ? "OPEN ↗" : "VIEW"];
            if (target.closest("#heroOpen")) return ["action", "PLAY"];
            if (target.closest("a, button")) return ["link", ""];
            return ["", ""];
        };

        document.addEventListener(
            "pointermove",
            (e) => {
                if (e.pointerType !== "mouse" || viewer?.open) return hide();
                dotX(e.clientX);
                dotY(e.clientY);
                if (!shown) {
                    gsap.set(trail, { x: e.clientX, y: e.clientY });
                    shown = true;
                    pointer.classList.add("is-visible");
                }
                trailX(e.clientX);
                trailY(e.clientY);
                const [mode, text] = modeFor(e.target);
                if (pointer.dataset.mode !== mode) pointer.dataset.mode = mode;
                if (label.textContent !== text) label.textContent = text;
            },
            { passive: true },
        );
        document.addEventListener("pointerdown", () => pointer.classList.add("is-pressed"), { passive: true });
        document.addEventListener("pointerup", () => pointer.classList.remove("is-pressed"), { passive: true });
        root.addEventListener("pointerleave", hide);
        addEventListener("blur", hide);
        $$("iframe").forEach((frame) => frame.addEventListener("pointerenter", hide));
        if (viewer) new MutationObserver(hide).observe(viewer, { attributes: true, attributeFilter: ["open"] });
    }

    // ------------------------------------------------------------ boot
    setupWorks();
    bindMagnetic();
    addEventListener("load", () => ScrollTrigger.refresh());
    const main = $("main");
    if (main && "ResizeObserver" in window) {
        let lastH = 0;
        new ResizeObserver(([entry]) => {
            const h = Math.round(entry.contentRect.height);
            if (Math.abs(h - lastH) > 4) {
                lastH = h;
                queueRefresh();
            }
        }).observe(main);
    }
})();
