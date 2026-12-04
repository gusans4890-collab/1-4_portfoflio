// MUSE — homepage controller. The museum (exhibition.html, embedded) holds every work;
// this page is its front of house: facade → studio → rooms → screening → museum → contact.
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
    const reelSlugs = ["hand", "musinsa", "arang"];
    const scenes = reelSlugs.map((slug) => works.find((w) => w.slug === slug)).filter(Boolean);
    const screenVideo = $(".screen-video");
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
    const frameTop = () => {
        const section = frameEl.parentElement;
        return section.getBoundingClientRect().top + scrollY + parseFloat(getComputedStyle(section).paddingTop);
    };
    document.addEventListener("click", (e) => {
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey) return;
        const a = e.target.closest("a");
        if (!a) return;
        // Anything aimed at the museum frame (room pills, room cards, the reel) also
        // brings the museum into view.
        if (a.target === "exhibitionFrame") {
            const room = a.getAttribute("href");
            $$(".ex-rooms a").forEach((r) => r.classList.toggle("is-active", r.getAttribute("href") === room));
            goTo(frameTop());
            return;
        }
        const href = a.getAttribute("href") || "";
        if (!href.startsWith("#") || a.target) return;
        const id = href.slice(1);
        // "Museum" and "Enter" land on the floor plan itself, not on its heading.
        const t = id === "top" || id === "" ? 0 : id === "exhibition" ? frameTop() : document.getElementById(id);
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
                lenis.scrollTo(frameTop(), {
                    duration: 0.8,
                    force: true,
                    onComplete: () => museumHold && lenis.stop(),
                });
            else goTo(frameTop());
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

    // ------------------------------------------------------------------ menu (narrow screens)
    // The three-line button opens a panel under the bar; picking a link closes it and the
    // page's own anchor handling scrolls there.
    const menuButton = $(".bar-menu"),
        menuPanel = $("#menu-panel");
    function setMenu(open) {
        if (!menuButton || !menuPanel || open === !menuPanel.hidden) return;
        root.style.setProperty("--bar-h", bar.offsetHeight + "px");
        menuPanel.hidden = !open;
        menuButton.setAttribute("aria-expanded", String(open));
        menuButton.setAttribute("aria-label", open ? "메뉴 닫기" : "메뉴 열기");
        root.classList.toggle("menu-open", open);
        $("main").inert = open;
        if (open) {
            lenis?.stop();
            $$(".menu-panel-link").forEach((a) =>
                a.classList.toggle("is-current", a.getAttribute("href") === "#" + (sections.find((s) => s.dataset.label === lastLabel)?.id || "")),
            );
        } else lenis?.start();
    }
    menuButton?.addEventListener("click", () => setMenu(menuPanel.hidden));
    menuPanel?.addEventListener("click", (e) => e.target.closest("a") && setMenu(false));
    addEventListener("keydown", (e) => e.key === "Escape" && setMenu(false));
    matchMedia("(min-width: 901px)").addEventListener("change", (e) => e.matches && setMenu(false));

    // ------------------------------------------------------------------ back to top
    // Near the end of the page a brass ring pops in, filled as far as the visitor has
    // scrolled. Pressed, its arrow launches upward, the page glides home and the button
    // bows out; it stays away until the visitor comes back down to the end.
    const toTop = $(".to-top");
    const ringFill = $(".ring-fill", toTop);
    let toTopGone = false;
    const contactEl = $("#contact");
    const footEl = $(".foot");
    function syncToTop() {
        const max = document.documentElement.scrollHeight - innerHeight;
        // It appears once the Contact page is on screen, and steps up off the footer line
        // when the very bottom of the page is reached.
        const nearEnd = max > 0 && contactEl.getBoundingClientRect().top < innerHeight * 0.6;
        const footShown = footEl ? Math.max(0, innerHeight - footEl.getBoundingClientRect().top) : 0;
        toTop.style.setProperty("--lift", (footShown ? footShown + 10 : 0) + "px");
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
        if (node) goTo(id === "exhibition" ? frameTop() : node, true);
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
        $$(".reel-nav button, .ex-rooms a, .contact-link, .mark, .bar-enter, .enter-ring").forEach(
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

    // ------------------------------------------------------------------ loading screen: real progress, 1% → 100%
    // Four stages, weighted by how long each usually takes: the document, the web
    // fonts, the page's images and scripts, and the embedded 3D museum (three.js and
    // the tour). Between stages the figure creeps on so it never looks stuck; after
    // 20 s the site opens regardless.
    const loader = $(".loader");
    const arrivingDeep =
        new URLSearchParams(location.search).has("chapter") ||
        /^#(projects|experience|exhibition|studio|about|contact|rooms|screening)$/.test(location.hash);
    const showLoader = !!loader && !arrivingDeep;
    function trackLoading(onDone) {
        const count = $(".loader-num"),
            rule = $(".loader-rule"),
            museumFrame = $('iframe[name="exhibitionFrame"]');
        const steps = { dom: 10, fonts: 15, page: 30, museum: 45 };
        const done = new Set(["dom"]);
        (document.fonts?.ready || Promise.resolve()).then(() => done.add("fonts"));
        if (document.readyState === "complete") done.add("page");
        else addEventListener("load", () => done.add("page"), { once: true });
        if (!museumFrame) done.add("museum");
        else {
            museumFrame.addEventListener("load", () => done.add("museum"), { once: true });
            try {
                const d = museumFrame.contentDocument;
                if (d && d.readyState === "complete" && d.URL !== "about:blank") done.add("museum");
            } catch (e) {}
        }
        const start = performance.now();
        let shown = 1,
            creep = 0;
        const tick = (now) => {
            let target = 0,
                pending = 0;
            for (const k in steps) done.has(k) ? (target += steps[k]) : (pending += steps[k]);
            const finished = !pending || now - start > 20000;
            if (finished) target = 100;
            else {
                creep = Math.min(pending * 0.85, creep + pending * 0.003);
                target += creep;
            }
            shown += (target - shown) * (finished ? 0.16 : 0.06);
            if (finished && shown > 99.5) shown = 100;
            count.textContent = Math.max(1, Math.floor(shown));
            rule?.style.setProperty("--progress", (shown / 100).toFixed(3));
            if (shown >= 100) setTimeout(onDone, 220);
            else requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
    }

    if (!motion) {
        if (showLoader) trackLoading(() => loader.remove());
        else loader?.remove();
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
            .timeline({ scrollTrigger: { trigger: ".facade", start: "top top", end: "bottom bottom", scrub: true } })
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

    if (showLoader) {
        lenis?.stop();
        // The percentage rises into view and the bar draws in while loading runs underneath.
        gsap.timeline()
            .from(".loader-count", { opacity: 0, y: 24, duration: 0.9, ease: "power3.out" }, 0)
            .from(".loader-rule", { scaleX: 0, duration: 1.2, ease: "expo.inOut" }, 0.2);
        // At 100%: the figure lifts away, the curtain rises, and the site appears.
        // The transition: the figure lifts away, the brass bar drops to the middle of the
        // screen and runs out to both edges, then the screen parts along that line like
        // a pair of doors, top half up and bottom half down, onto the site.
        trackLoading(() => {
            const rule = $(".loader-rule");
            const r = rule.getBoundingClientRect();
            const halves = ["top", "bottom"].map((side) => {
                const p = el("i", "loader-panel loader-panel--" + side);
                loader.prepend(p);
                return p;
            });
            loader.classList.add("is-parting");
            gsap.timeline({ onComplete: () => (loader.remove(), lenis?.start()) })
                .to(".loader-count", { opacity: 0, y: -40, duration: 0.6, ease: "power2.in" }, 0)
                .to(".loader-meta", { opacity: 0, duration: 0.4, ease: "power2.in" }, 0)
                .to(rule, { y: innerHeight / 2 - (r.top + r.height / 2), duration: 0.7, ease: "expo.inOut" }, 0.3)
                .to(rule, { scaleX: (innerWidth / r.width) * 1.02, duration: 0.8, ease: "expo.inOut" }, 0.8)
                .to(halves[0], { yPercent: -100, duration: 1.2, ease: "expo.inOut" }, 1.55)
                .to(halves[1], { yPercent: 100, duration: 1.2, ease: "expo.inOut" }, 1.55)
                .to(rule, { opacity: 0, duration: 0.5, ease: "power2.out" }, 1.65)
                .add(() => facadeIntro(0), 1.75);
        });
    } else {
        loader?.remove();
        facadeIntro(0.1);
    }

    // ------------------------------------------------------------------ museum: the floor plan opens out of an arch
    // The whole plan stays in view while it arrives: it rises in slightly small with
    // rounded corners, then settles to full bleed. Nothing is cropped away first.
    gsap.fromTo(
        frameEl,
        // (no animated clip-path: re-clipping the live 3D frame every scroll step stuttered)
        { scale: 0.86, y: 60, "--dim": 0.45 },
        {
            scale: 1,
            y: 0,
            "--dim": 0,
            ease: "power2.out",
            // Tied directly to the scroll position (Lenis already smooths it): a lagging
            // scrub kept the plan moving after the page stopped, so it seemed to bounce.
            scrollTrigger: { trigger: frameEl, start: "top bottom", end: "top 10%", scrub: true },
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

    // ------------------------------------------------------------------ rooms: the picture follows the text
    {
        const stageImgs = $$(".room-stage-frame img");
        const steps = $$(".room-step");
        const count = $(".room-stage-count b");
        const caption = $(".room-stage-title");
        const show = (i) => {
            stageImgs.forEach((im, k) => im.classList.toggle("is-active", k === i));
            steps.forEach((st, k) => st.classList.toggle("is-active", k === i));
            if (count) count.textContent = String(i + 1).padStart(2, "0");
            if (caption && stageImgs[i]) caption.textContent = stageImgs[i].dataset.title || "";
        };
        // Whichever room's title sits nearest the middle of the open screen is the one shown,
        // measured live on every scroll, so the picture and the clear text always agree. On
        // one-column screens the picture pins over the top, so "the middle" is the space below it.
        const stage = $(".room-stage");
        const titles = steps.map((st) => $("h3", st));
        let current = 0,
            queued = 0,
            pinnedAt = 0;
        const pick = () => {
            queued = 0;
            const one = matchMedia("(max-width: 900px)").matches;
            const phone = matchMedia("(max-width: 700px)").matches;
            const stageRect = stage.getBoundingClientRect();
            const stickyTop = phone ? 6 : 0;
            if (one && stageRect.top > stickyTop) {
                pinnedAt = 0;
                if (current !== 0) show((current = 0));
                return;
            }
            if (one) {
                if (!pinnedAt) {
                    pinnedAt = performance.now();
                    return;
                }
                if (performance.now() - pinnedAt < 250) return;
            }
            const top = one ? stageRect.bottom : 64;
            const mid = (top + innerHeight) / 2;
            let best = 0,
                gap = Infinity;
            titles.forEach((t, i) => {
                const r = t.getBoundingClientRect();
                const d = Math.abs(r.top + r.height / 2 - mid);
                if (d < gap) (gap = d), (best = i);
            });
            if (best !== current) show((current = best));
        };
        const queue = () => queued || (queued = requestAnimationFrame(pick));
        addEventListener("scroll", queue, { passive: true });
        addEventListener("resize", queue);
        pick();
    }

    // ------------------------------------------------------------------ screening: title first, then the film
    // The screen arrives veiled, the film only glimmering through behind its title. Pinned in
    // place, it swells up to the header line, the title lifts away and the veil clears to the
    // film, then the screen settles back to its size.
    {
        const frame = $(".screen-frame");
        const screenTitle = $(".screen-title");
        if (motion) {
            gsap.from(screenTitle.children, {
                opacity: 0,
                y: 26,
                stagger: 0.15,
                ease: "power2.out",
                scrollTrigger: { trigger: ".screen", start: "top 85%", end: "top 35%", scrub: true },
            });
            // The screen holds centred in the space below the header and swells only until it
            // meets the header's bottom line (or the page edges), never cropped.
            const barH = () => $(".bar").offsetHeight;
            const fill = () =>
                Math.max(
                    1,
                    Math.min(innerWidth / frame.offsetWidth, (innerHeight - barH()) / frame.offsetHeight),
                );
            gsap.timeline({
                scrollTrigger: {
                    trigger: ".screen",
                    start: () => "center " + (innerHeight + barH()) / 2 + "px",
                    // a shorter hold on phones, where the screen is small
                    end: () => (innerWidth <= 700 ? "+=100%" : "+=170%"),
                    pin: true,
                    scrub: true,
                    invalidateOnRefresh: true,
                },
            })
                .to(frame, { scale: fill, borderRadius: 0, duration: 0.35, ease: "power2.inOut" }, 0)
                // explicit from-values: a dark, blurred veil the film only glimmers through,
                // and a sharp title, both set from the start
                .fromTo(
                    screenTitle,
                    { opacity: 1, filter: "blur(0px)" },
                    { opacity: 0, filter: "blur(10px)", duration: 0.14, ease: "power1.in" },
                    0.3,
                )
                .fromTo(
                    frame,
                    { "--dim": 0.62, "--blur": 14 },
                    { "--dim": 0, "--blur": 0, duration: 0.16, ease: "power1.inOut" },
                    0.32,
                )
                .to(frame, { scale: 1, borderRadius: 3, duration: 0.35, ease: "power2.inOut" }, 0.65);
        } else screenTitle.remove();
    }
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
        // a sentence break after the comma, so the line reads as two clauses
        if (i < words.length - 1) statement.append(/[,.]$/.test(w) ? document.createElement("br") : " ");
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
    // The title's letters rise into place one after another with the scroll (and sink back
    // when scrolling up), each tipping upright as it lands.
    if (motion) {
        const title = $(".contact-title");
        const label = title.textContent.replace(/\s+/g, " ").trim();
        const chars = [];
        const walk = (node) => {
            for (const n of [...node.childNodes]) {
                if (n.nodeType === 1) {
                    walk(n);
                    continue;
                }
                if (n.nodeType !== 3 || !n.textContent.trim()) continue;
                const frag = document.createDocumentFragment();
                for (const c of n.textContent) {
                    if (c === " ") {
                        frag.append(" ");
                        continue;
                    }
                    const s = el("span", "ch", c);
                    s.setAttribute("aria-hidden", "true");
                    chars.push(s);
                    frag.append(s);
                }
                n.replaceWith(frag);
            }
        };
        walk(title);
        title.setAttribute("aria-label", label);
        gsap.fromTo(
            chars,
            { yPercent: 115, rotate: 8, opacity: 0 },
            {
                yPercent: 0,
                rotate: 0,
                opacity: 1,
                stagger: 0.05,
                ease: "power3.out",
                scrollTrigger: { trigger: title, start: "top 92%", end: "top 30%", scrub: true },
            },
        );
    }

    // ------------------------------------------------------------------ a gentle catch at the floor plan
    // When scrolling comes to rest with the floor plan nearly filling the screen, the page
    // eases the last little way so the plan sits squarely in view. Only here, and only once
    // the wheel has settled, so it never tugs against a scroll still under way.
    if (lenis) {
        let catchTimer = 0,
            catching = false;
        addEventListener("scroll", () => {
            clearTimeout(catchTimer);
            if (catching || museumHold || Math.abs(lenis.velocity || 0) > 0.5) return;
            catchTimer = setTimeout(() => {
                // where the plan sits at rest (its own box is still mid-zoom while arriving)
                const section = frameEl.parentElement;
                const rest =
                    section.getBoundingClientRect().top + scrollY + parseFloat(getComputedStyle(section).paddingTop);
                const top = rest - scrollY;
                if (museumHold || Math.abs(top) < 2 || Math.abs(top) > innerHeight * 0.28) return;
                catching = true;
                lenis.scrollTo(rest, {
                    duration: 0.9,
                    easing: (t) => 1 - Math.pow(1 - t, 3),
                    onComplete: () => (catching = false),
                });
                setTimeout(() => (catching = false), 1100);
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
