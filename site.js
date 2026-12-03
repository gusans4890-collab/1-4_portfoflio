// MUSE — homepage controller. The museum (exhibition.html, embedded) holds every work;
// this page is its front of house: facade → museum → rooms → screening → studio → contact.
(() => {
    "use strict";
    const $ = (s, r = document) => r.querySelector(s);
    const $$ = (s, r = document) => [...r.querySelectorAll(s)];
    const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
    const pad2 = (n) => String(n).padStart(2, "0");
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
    const wide = () => innerWidth > 760;
    const gsap = window.gsap;
    const ST = window.ScrollTrigger;
    const motion = !!(gsap && ST) && !reduce;
    const root = document.documentElement;
    const el = (tag, cls, text) => {
        const n = document.createElement(tag);
        if (cls) n.className = cls;
        if (text != null) n.textContent = text;
        return n;
    };

    // ------------------------------------------------------------------ the reel, on the screening-room screen
    const reelSlugs = ["musinsa", "team", "tesla"];
    const scenes = reelSlugs.map((slug) => works.find((w) => w.slug === slug)).filter(Boolean);
    const screenVideo = $(".screen-video");
    const screenOpen = $("#screenOpen");
    const bars = $$(".reel-bars i");
    const SCENE_MS = 9000;
    let sceneIndex = 0,
        screenVisible = false,
        timer = 0,
        barRaf = 0;
    function fillBar(b) {
        cancelAnimationFrame(barRaf);
        const t0 = performance.now();
        const tick = (now) => {
            b.style.setProperty("--fill", clamp((now - t0) / SCENE_MS).toFixed(4));
            if (now - t0 < SCENE_MS) barRaf = requestAnimationFrame(tick);
        };
        barRaf = requestAnimationFrame(tick);
    }
    function showScene(index) {
        const next = (index + scenes.length) % scenes.length;
        const scene = scenes[next];
        if (next !== sceneIndex) {
            if (motion) gsap.fromTo(screenVideo, { opacity: 0 }, { opacity: 1, duration: 1.2, ease: "power2.out" });
            screenVideo.poster = scene.poster;
            screenVideo.src = scene.src;
        }
        sceneIndex = next;
        $("#sceneName").textContent = scene.slug === "team" ? "Team Project" : scene.name;
        $("#slideCount").textContent = pad2(next + 1) + " / " + pad2(scenes.length);
        screenOpen.href = "exhibition.html?embedded=1#work/" + scene.slug;
        syncReel();
    }
    function syncReel() {
        clearTimeout(timer);
        cancelAnimationFrame(barRaf);
        const playing = screenVisible && !document.hidden && !reduce;
        bars.forEach((b, i) => b.style.setProperty("--fill", i < sceneIndex ? 1 : 0));
        if (!playing) return screenVideo.pause();
        fillBar(bars[sceneIndex]);
        screenVideo.play().catch(() => {});
        timer = setTimeout(() => showScene(sceneIndex + 1), SCENE_MS);
    }
    $("#previous").onclick = () => showScene(sceneIndex - 1);
    $("#next").onclick = () => showScene(sceneIndex + 1);
    new IntersectionObserver(
        ([en]) => {
            screenVisible = en.isIntersecting;
            syncReel();
        },
        { threshold: 0.25 },
    ).observe($(".screen"));
    document.addEventListener("visibilitychange", syncReel);

    // ------------------------------------------------------------------ smooth scroll + links
    let lenis = null;
    if (motion && fine && window.Lenis) {
        lenis = new Lenis({ lerp: 0.1, smoothWheel: true, syncTouch: false, anchors: false });
        lenis.on("scroll", ST.update);
        gsap.ticker.add((t) => lenis.raf(t * 1000));
        gsap.ticker.lagSmoothing(0);
    }
    const goTo = (target, immediate = false) => {
        if (lenis) lenis.scrollTo(target, { duration: 1.4, immediate, force: immediate });
        else if (typeof target === "number")
            scrollTo({ top: target, behavior: immediate || reduce ? "instant" : "smooth" });
        else target.scrollIntoView({ behavior: immediate || reduce ? "instant" : "smooth" });
    };
    const frameEl = $(".ex-frame");
    document.addEventListener("click", (e) => {
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey) return;
        const a = e.target.closest("a");
        if (!a) return;
        // Anything aimed at the museum frame (room pills, room cards, the reel) also
        // brings the museum into view.
        if (a.target === "exhibitionFrame") {
            const room = a.getAttribute("href");
            $$(".ex-rooms a").forEach((r) => r.classList.toggle("is-active", r.getAttribute("href") === room));
            goTo(frameEl);
            return;
        }
        const href = a.getAttribute("href") || "";
        if (!href.startsWith("#") || a.target) return;
        const id = href.slice(1);
        // "Museum" and "Enter" land on the floor plan itself, not on its heading.
        const t = id === "top" || id === "" ? 0 : id === "exhibition" ? frameEl : document.getElementById(id);
        if (t === null) return;
        e.preventDefault();
        goTo(t);
    });
    // The gallery canvas forwards wheel deltas so the page keeps scrolling over it.
    // Once the visitor clicks inside, the museum "catches" the page: it snaps to fill the
    // screen and the page stops scrolling until the museum lets go (Esc, release, click outside).
    let museumHold = false;
    function holdMuseum(on) {
        if (museumHold === on) return;
        museumHold = on;
        root.classList.toggle("museum-hold", on);
        if (on) {
            if (lenis)
                lenis.scrollTo(frameEl, { duration: 0.8, force: true, onComplete: () => museumHold && lenis.stop() });
            else frameEl.scrollIntoView({ behavior: reduce ? "instant" : "smooth" });
        } else lenis?.start();
    }
    addEventListener("message", (e) => {
        const frame = $('iframe[name="exhibitionFrame"]');
        if (e.source !== frame.contentWindow || e.origin !== location.origin) return;
        if (e.data?.type === "muse-gallery-engaged") return holdMuseum(!!e.data.on);
        if (e.data?.type !== "muse-gallery-scroll" || !Number.isFinite(e.data.delta) || museumHold) return;
        if (lenis) lenis.scrollTo(lenis.targetScroll + e.data.delta);
        else scrollBy(0, e.data.delta);
    });

    // ------------------------------------------------------------------ header state
    const sections = $$("main > section[data-label]");
    const navLinks = $$(".bar-nav a");
    const bar = $(".bar");
    let lastLabel = "";
    function onScroll() {
        const mid = innerHeight * 0.5;
        let idx = 0;
        sections.forEach((s, i) => {
            if (s.getBoundingClientRect().top <= mid) idx = i;
        });
        const s = sections[idx];
        // While the museum fills the screen, step the page chrome out of the way.
        const fr = frameEl.getBoundingClientRect();
        bar.classList.toggle("is-tucked", fr.top < 90 && fr.bottom > innerHeight * 0.6);
        bar.classList.toggle("is-solid", scrollY > innerHeight * 0.5);
        if (s.dataset.label !== lastLabel) {
            lastLabel = s.dataset.label;
            navLinks.forEach((a) => a.classList.toggle("is-current", a.getAttribute("href") === "#" + s.id));
        }
    }
    addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    // ------------------------------------------------------------------ back to top
    // Near the end of the page a brass ring pops in, filled as far as the visitor has
    // scrolled. Pressed, its arrow launches upward, the page glides home and the button
    // bows out; it stays away until the visitor comes back down to the end.
    const toTop = $(".to-top");
    const ringFill = $(".ring-fill", toTop);
    let toTopGone = false;
    function syncToTop() {
        const max = document.documentElement.scrollHeight - innerHeight;
        const nearEnd = max > 0 && max - scrollY < innerHeight * 1.1;
        if (!nearEnd) toTopGone = false;
        // The ring fills with how far down the page the visitor has come.
        ringFill.style.strokeDashoffset = (1 - (max > 0 ? clamp(scrollY / max) : 0)).toFixed(3);
        toTop.classList.toggle("is-on", nearEnd && !toTopGone);
        toTop.tabIndex = nearEnd && !toTopGone ? 0 : -1;
    }
    toTop.addEventListener("click", () => {
        toTopGone = true;
        toTop.classList.add("is-launch");
        setTimeout(() => {
            toTop.classList.remove("is-on");
            goTo(0);
        }, 380);
        setTimeout(() => toTop.classList.remove("is-launch"), 1300);
    });
    addEventListener("scroll", syncToTop, { passive: true });
    addEventListener("resize", syncToTop);
    syncToTop();

    // Old links (?chapter=…, #projects, #about) all lead into the museum now.
    function deepLink() {
        const q = new URLSearchParams(location.search).get("chapter");
        const hall = { graphic: "paper", web: "web", motion: "cinema" }[q];
        const frame = $('iframe[name="exhibitionFrame"]');
        if (hall) frame.src = "exhibition.html?embedded=1#room/" + hall;
        const hash = location.hash.slice(1);
        const id =
            hall || hash === "projects" || hash === "experience" ? "exhibition" : hash === "about" ? "studio" : hash;
        const node = id && document.getElementById(id);
        if (node) goTo(id === "exhibition" ? frameEl : node, true);
    }

    // ------------------------------------------------------------------ pointer + magnetic
    if (fine && gsap && !reduce) {
        root.classList.add("has-pointer");
        const pointer = $(".pointer");
        const dot = $(".pointer-dot");
        const ring = $(".pointer-ring");
        const label = $(".pointer-label");
        const dx = gsap.quickSetter(dot, "x", "px"),
            dy = gsap.quickSetter(dot, "y", "px");
        const rx = gsap.quickTo(ring, "x", { duration: 0.35, ease: "power3.out" }),
            ry = gsap.quickTo(ring, "y", { duration: 0.35, ease: "power3.out" });
        let shown = false;
        const hide = () => {
            shown = false;
            pointer.classList.remove("is-visible");
        };
        document.addEventListener(
            "pointermove",
            (e) => {
                if (e.pointerType !== "mouse") return hide();
                dx(e.clientX);
                dy(e.clientY);
                if (!shown) {
                    gsap.set(ring, { x: e.clientX, y: e.clientY });
                    pointer.classList.add("is-visible");
                    shown = true;
                }
                rx(e.clientX);
                ry(e.clientY);
                const labelled = e.target.closest("[data-cursor]");
                const mode = labelled ? "label" : e.target.closest("a, button") ? "link" : "";
                const text = labelled ? labelled.dataset.cursor : "";
                if (pointer.dataset.mode !== mode) pointer.dataset.mode = mode;
                if (label.textContent !== text) label.textContent = text;
            },
            { passive: true },
        );
        root.addEventListener("pointerleave", hide);
        $$("iframe").forEach((f) => f.addEventListener("pointerenter", hide));
        $$(".reel-nav button, .screen-open, .ex-rooms a, .contact-link, .mark, .bar-enter, .enter-ring").forEach(
            (b) => {
                const mx = gsap.quickTo(b, "x", { duration: 0.5, ease: "power3.out" }),
                    my = gsap.quickTo(b, "y", { duration: 0.5, ease: "power3.out" });
                b.addEventListener("pointermove", (e) => {
                    const r = b.getBoundingClientRect();
                    mx(clamp((e.clientX - r.left - r.width / 2) * 0.3, -10, 10));
                    my(clamp((e.clientY - r.top - r.height / 2) * 0.3, -10, 10));
                });
                b.addEventListener("pointerleave", () => (mx(0), my(0)));
            },
        );
    }

    if (!motion) {
        $(".loader")?.remove();
        addEventListener("load", deepLink);
        return;
    }
    gsap.registerPlugin(ST);

    // ------------------------------------------------------------------ facade: the doorway draws itself, the name rises
    const archPaths = $$(".facade-arch path");
    archPaths.forEach((p) => {
        const len = p.getTotalLength();
        p.style.strokeDasharray = len;
        p.style.strokeDashoffset = len;
    });
    function facadeIntro(delay = 0) {
        gsap.timeline({ delay, defaults: { ease: "expo.out" } })
            .to(archPaths, { strokeDashoffset: 0, duration: 2.4, stagger: 0.25, ease: "power2.inOut" }, 0)
            .from(".facade-light", { opacity: 0, duration: 2.2, ease: "power2.out" }, 0.2)
            .from(".facade-copy .kicker", { opacity: 0, y: 14, duration: 1.2 }, 0.5)
            .from(".ft-line > span", { yPercent: 110, duration: 1.7 }, 0.6)
            .from(".facade-rule", { scaleX: 0, duration: 1.4, ease: "expo.inOut" }, 1.0)
            .from(".facade-sub, .facade-kr", { opacity: 0, y: 14, duration: 1.2, stagger: 0.1 }, 1.2)
            .from(".facade-foot > *", { opacity: 0, y: 16, duration: 1.2, stagger: 0.1, clearProps: "transform" }, 1.4)
            .fromTo(
                ".bar",
                { opacity: 0 },
                { opacity: 1, duration: 1.2, ease: "power2.out", clearProps: "opacity" },
                1.4,
            )
            .add(() => buildFacadeScroll());
    }
    // Scrolling, you walk through the doorway: the letters of MUSE part to either side,
    // the arch swells past the edges of the screen, the light inside grows, then the
    // stage dims into the museum. Built once the intro has finished, so it starts from
    // the settled, visible state rather than the intro's hidden one.
    const pin = $(".facade-pin");
    const letters = $$(".facade-title .l");
    let facadeScroll = null;
    const buildFacadeScroll = () => {
        if (facadeScroll) return;
        facadeScroll = gsap
            .timeline({ scrollTrigger: { trigger: ".facade", start: "top top", end: "bottom bottom", scrub: 0.7 } })
            .to(".facade-foot", { opacity: 0, y: 30, duration: 0.25, ease: "power1.in" }, 0)
            .to(
                ".facade-copy .kicker, .facade-sub, .facade-kr, .facade-rule",
                { opacity: 0, y: -24, duration: 0.3, stagger: 0.02, ease: "power1.in" },
                0.05,
            )
            .to(
                letters,
                {
                    x: (i) => (i - 1.5) * (wide() ? 16 : 22) + "vw",
                    opacity: 0,
                    filter: "blur(6px)",
                    duration: 0.6,
                    ease: "power2.in",
                },
                0.1,
            )
            .to(
                ".facade-arch",
                { scale: wide() ? 3.4 : 4.2, transformOrigin: "50% 62%", duration: 0.85, ease: "power2.in" },
                0.1,
            )
            .to(".arch-outer", { opacity: 1, duration: 0.5 }, 0.1)
            .to(".facade-light", { scale: 1.8, opacity: 1, duration: 0.85, ease: "power1.in" }, 0.1)
            .to(pin, { "--fade": 1, duration: 0.25, ease: "none" }, 0.75);
    };
    // At rest, the doorway and its light drift a little with the pointer.
    if (fine) {
        const ax = gsap.quickTo(".facade-arch", "x", { duration: 1.2, ease: "power3.out" });
        const lx = gsap.quickTo(".facade-light", "x", { duration: 1.6, ease: "power3.out" });
        const ly = gsap.quickTo(".facade-light", "y", { duration: 1.6, ease: "power3.out" });
        pin.addEventListener("pointermove", (e) => {
            const nx = e.clientX / innerWidth - 0.5,
                ny = e.clientY / innerHeight - 0.5;
            ax(-nx * 18);
            lx(nx * 60);
            ly(ny * 40);
        });
    }

    const loader = $(".loader");
    const arrivingDeep =
        new URLSearchParams(location.search).has("chapter") ||
        /^#(projects|experience|exhibition|studio|about|contact|rooms|screening)$/.test(location.hash);
    if (loader && !root.classList.contains("intro-seen") && !arrivingDeep) {
        try {
            sessionStorage.setItem("muse-intro", "1");
        } catch (e) {}
        lenis?.stop();
        const count = $(".loader-count");
        const n = { v: 0 };
        gsap.timeline({ onComplete: () => (loader.remove(), lenis?.start()) })
            .from(".loader-word span", { yPercent: 110, duration: 1, stagger: 0.07, ease: "expo.out" }, 0)
            .from(".loader-rule", { scaleX: 0, duration: 1.2, ease: "expo.inOut" }, 0.2)
            .to(
                n,
                {
                    v: 100,
                    duration: 1.5,
                    ease: "power2.inOut",
                    onUpdate: () => (count.textContent = String(Math.round(n.v)).padStart(3, "0")),
                },
                0,
            )
            .to(".loader-word span", { yPercent: -110, duration: 0.7, stagger: 0.05, ease: "expo.in" }, 1.55)
            .to(".loader-rule", { scaleX: 0, duration: 0.6, ease: "expo.in" }, 1.6)
            .to(loader, { yPercent: -100, duration: 1, ease: "expo.inOut" }, 2.05)
            .add(() => facadeIntro(0), 2.15);
    } else {
        loader?.remove();
        facadeIntro(0.1);
    }

    // ------------------------------------------------------------------ museum: the floor plan opens out of an arch
    // The whole plan stays in view while it arrives: it rises in slightly small with
    // rounded corners, then settles to full bleed. Nothing is cropped away first.
    gsap.fromTo(
        frameEl,
        { scale: 0.86, y: 60, clipPath: "inset(0% 0% 0% 0% round 28px)", filter: "brightness(.55)" },
        {
            scale: 1,
            y: 0,
            clipPath: "inset(0% 0% 0% 0% round 0px)",
            filter: "brightness(1)",
            ease: "power2.out",
            scrollTrigger: { trigger: frameEl, start: "top bottom", end: "top 10%", scrub: 0.6 },
        },
    );

    // ------------------------------------------------------------------ titles + copy
    $$("[data-split]").forEach((t) => {
        t.setAttribute("aria-label", t.textContent.replace(/\s+/g, " ").trim());
        const mask = el("span", "mask");
        mask.setAttribute("aria-hidden", "true");
        // Keep the italic word italic: split each child node's characters separately.
        t.childNodes.forEach((node) => {
            const italic = node.nodeType === 1 && node.tagName === "EM";
            const holder = italic ? el("em") : mask;
            [...node.textContent].forEach((ch) => holder.append(el("span", "c", ch === " " ? " " : ch)));
            if (italic) mask.append(holder);
        });
        t.replaceChildren(mask);
        gsap.from($$(".c", t), {
            yPercent: 108,
            duration: 1.3,
            stagger: 0.04,
            ease: "expo.out",
            scrollTrigger: { trigger: t, start: "top 85%", once: true },
        });
    });
    $$(
        ".section-head .no, .lede, .museum-head, .statement .no, .statement-foot, .contact .no, .contact-foot, .screen-foot",
    ).forEach((n) => {
        gsap.from(n, {
            y: 24,
            opacity: 0,
            duration: 1.1,
            ease: "power3.out",
            scrollTrigger: { trigger: n, start: "top 92%", once: true },
        });
    });

    // ------------------------------------------------------------------ rooms: cards rise in turn
    ST.batch($$(".room-card"), {
        start: "top 90%",
        once: true,
        onEnter: (b) =>
            gsap.from(b, {
                y: 60,
                opacity: 0,
                duration: 1.3,
                stagger: 0.1,
                ease: "expo.out",
                clearProps: "transform,opacity",
            }),
    });

    // ------------------------------------------------------------------ screening: the screen lights up
    gsap.fromTo(
        ".screen-frame",
        { scale: 0.9, filter: "brightness(.35)" },
        {
            scale: 1,
            filter: "brightness(1)",
            ease: "power2.out",
            scrollTrigger: { trigger: ".screen", start: "top 90%", end: "top 30%", scrub: 0.6 },
        },
    );
    gsap.fromTo(
        ".screen-spill",
        { opacity: 0 },
        {
            opacity: 1,
            ease: "none",
            scrollTrigger: { trigger: ".screen", start: "top 70%", end: "top 30%", scrub: true },
        },
    );

    // ------------------------------------------------------------------ studio: words fill in with the scroll
    const statement = $(".statement-text");
    const words = statement.textContent.trim().split(/\s+/);
    statement.replaceChildren();
    words.forEach((w, i) => {
        statement.append(el("span", "w", w));
        if (i < words.length - 1) statement.append(" ");
    });
    const wordEls = $$(".w", statement);
    wordEls.forEach((w) => w.style.setProperty("--o", 0.12));
    ST.create({
        trigger: statement,
        start: "top 82%",
        end: "bottom 42%",
        scrub: true,
        onUpdate: ({ progress }) =>
            wordEls.forEach((w, i) =>
                w.style.setProperty("--o", (0.12 + 0.88 * clamp(progress * (wordEls.length + 1.5) - i)).toFixed(3)),
            ),
    });
    ST.batch($$(".visit li"), {
        start: "top 90%",
        once: true,
        onEnter: (b) => gsap.from(b, { y: 40, opacity: 0, duration: 1.2, stagger: 0.12, ease: "expo.out" }),
    });

    // ------------------------------------------------------------------ contact
    gsap.from(".ct-line > span", {
        yPercent: 110,
        duration: 1.4,
        stagger: 0.12,
        ease: "expo.out",
        scrollTrigger: { trigger: ".contact-title", start: "top 85%", once: true },
    });

    // ------------------------------------------------------------------ a gentle catch at each section
    // When scrolling comes to rest close to where a section begins, the page eases the
    // last little way so that section sits squarely on screen.
    if (lenis) {
        const stops = () =>
            [$("#rooms"), $("#screening"), $("#studio"), $("#contact"), frameEl].map(
                (n) => n.getBoundingClientRect().top + scrollY,
            );
        let settleTimer = 0,
            settling = false;
        lenis.on("scroll", ({ velocity }) => {
            clearTimeout(settleTimer);
            if (settling || museumHold || Math.abs(velocity) > 0.4) return;
            settleTimer = setTimeout(() => {
                if (museumHold) return;
                const y = lenis.scroll,
                    range = innerHeight * 0.22;
                let best = null;
                for (const t of stops())
                    if (Math.abs(t - y) < range && (best === null || Math.abs(t - y) < Math.abs(best - y))) best = t;
                if (best === null || Math.abs(best - y) < 2) return;
                settling = true;
                lenis.scrollTo(best, {
                    duration: 0.9,
                    easing: (t) => 1 - Math.pow(1 - t, 3),
                    onComplete: () => (settling = false),
                });
                setTimeout(() => (settling = false), 1100);
            }, 160);
        });
    }

    const refresh = () => ST.refresh();
    document.fonts?.ready.then(refresh);
    addEventListener("load", () => {
        refresh();
        deepLink();
    });
})();
