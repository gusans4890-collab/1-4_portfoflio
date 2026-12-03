const descriptions = {
    banner1: "네이버페이 단말기 혜택을 알리는 배너",
    banner2: "네이버페이 적립 혜택을 소개하는 배너",
    banner3: "네이버 멤버십 적립 혜택을 소개하는 배너",
    event: "B&W 이벤트 페이지의 다섯 장면. 상세 보기에서는 페이지 전체를 이어서 볼 수 있습니다.",
    tamburins: "템버린즈를 주제로 제작한 브랜드 일러스트레이션",
    lamborghini: "람보르기니를 주제로 제작한 자동차 아트웍",
    chatgpt: "ChatGPT를 주제로 제작한 인트로 영상",
    arang: "영상 속 대사에 자막을 입힌 작업",
};
const graphicOrder = ["event", "tamburins", "lamborghini", "banner1", "banner2", "banner3"];
const groups = {
    graphic: works
        .filter((w) => ["배너", "이벤트", "아트웍", "일러스트"].includes(w.room))
        .sort((a, b) => graphicOrder.indexOf(a.slug) - graphicOrder.indexOf(b.slug)),
    web: projects.map((project) => ({ ...project, poster: project.image })),
    motion: works.filter((w) => w.kind === "video" && !["musinsa", "tesla", "team"].includes(w.slug)),
};
const groupCopy = {
    selected: "그래픽·웹·모션에서 두 작품씩 골랐습니다.",
    graphic: "네이버 배너를 비롯해 이벤트 페이지와 브랜드 그래픽 작업을 소개합니다.",
    web: "브랜드와 라이프스타일을 주제로 제작한 웹사이트입니다. 선택하면 실제 사이트가 열립니다.",
    motion: "브랜드와 이야기를 움직이는 이미지로 표현한 영상 작업입니다.",
};
const grid = document.querySelector("#workGrid"),
    more = document.querySelector("#showMore");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const entryChapter = new URLSearchParams(location.search).get("chapter");
groups.selected = [
    groups.graphic.find((item) => item.slug === "event"),
    groups.web.find((item) => item.id === "1-2_Marshall"),
    groups.motion.find((item) => item.slug === "arang"),
    groups.graphic.find((item) => item.slug === "tamburins"),
    groups.web.find((item) => item.id === "17_Mountain-React"),
    groups.motion.find((item) => item.slug === "chatgpt"),
];
let activeGroup = Object.hasOwn(groups, entryChapter) ? entryChapter : "selected",
    expanded = false;
function render() {
    const items = groups[activeGroup],
        copy = groupCopy[activeGroup];

    document.querySelector("#collectionDescription").textContent = copy;
    const hallLink = document.querySelector("#collectionHall");
    const hallsByGroup = { graphic: "paper", web: "web", motion: "cinema" };
    hallLink.href =
        activeGroup === "selected"
            ? "exhibition.html?embedded=1#museum"
            : "exhibition.html?embedded=1#room/" + hallsByGroup[activeGroup];
    hallLink.textContent =
        activeGroup === "selected" ? "전시관 입장" : activeGroup === "motion" ? "모션 전시실" : "전시실에서 보기";
    document.querySelector("#shortHall").hidden = activeGroup !== "motion";
    const chapterOrder = ["graphic", "web", "motion"];
    const nextChapter = chapterOrder[(chapterOrder.indexOf(activeGroup) + 1) % chapterOrder.length];
    const nextLink = document.querySelector("#nextChapter");
    nextLink.href = "?chapter=" + nextChapter + "#projects";
    nextLink.textContent = "다음 챕터 · " + nextChapter[0].toUpperCase() + nextChapter.slice(1);
    document.querySelectorAll(".tabs button").forEach((button) => {
        const group = button.dataset.filter;
        button.setAttribute("aria-pressed", String(group === activeGroup));
        button.querySelector("span").textContent = String(groups[group].length).padStart(2, "0");
    });
    grid.replaceChildren(
        ...(expanded ? items : items.slice(0, 6)).map((item) => {
            const link = document.createElement("a");
            link.className = "work";
            if (item.id === "1-2_Marshall") {
                link.href = "#work/marshall";
                link.addEventListener("click", (event) => {
                    event.preventDefault();
                    openWork(
                        works.find((work) => work.slug === "marshall"),
                        link,
                    );
                });
            } else if (item.url) {
                link.href = item.url;
                link.target = "_blank";
                link.rel = "noopener";
            } else {
                link.href = "#work/" + item.slug;
                link.addEventListener("click", (event) => {
                    event.preventDefault();
                    openWork(item, link);
                });
            }
            const frame = document.createElement("div");
            frame.className = "work-image";
            if (item.slug?.startsWith("short-")) frame.classList.add("is-short");
            if (item.poster) {
                const img = document.createElement("img");
                img.src = item.poster;
                img.alt = item.title || item.name;
                img.loading = "lazy";
                img.addEventListener("load", () =>
                    frame.classList.toggle("portrait", img.naturalWidth / img.naturalHeight < 0.8),
                );
                frame.append(img);
            } else if (item.slug === "short-12") {
                const preview = document.createElement("video");
                preview.src = item.src;
                preview.muted = true;
                preview.playsInline = true;
                preview.preload = "metadata";
                preview.addEventListener("loadedmetadata", () => {
                    preview.currentTime = Math.min(1, preview.duration / 3);
                });
                frame.append(preview);
            } else {
                const label = document.createElement("span");
                label.textContent = item.name;
                frame.append(label);
            }
            const title = document.createElement("h3");
            title.className = "register-caption";
            title.textContent = item.title || item.name;
            const description = document.createElement("p");
            description.textContent =
                item.description ||
                descriptions[item.slug] ||
                (item.slug?.startsWith("short-") ? "세로형 숏폼 영상" : item.room + " · 작품 보기");
            const discipline = document.createElement("small");
            discipline.className = "project-discipline";
            discipline.textContent = item.url ? "Web" : item.kind === "video" ? "Motion" : "Graphic";
            link.append(frame, title);
            if (activeGroup === "selected") link.append(discipline);
            link.append(description);
            if (item.slug === "event") attachEventSlideshow(link, frame.querySelector("img"));
            if (item.kind === "video") {
                let hoverVideo = null,
                    hoverImage = null,
                    existing = false;
                const stop = () => {
                    if (!hoverVideo) return;
                    hoverVideo.pause();
                    if (!existing) {
                        hoverVideo.removeAttribute("src");
                        hoverVideo.load();
                        hoverVideo.remove();
                    }
                    if (hoverImage) hoverImage.hidden = false;
                    hoverVideo = null;
                };
                const start = () => {
                    if (hoverVideo || reduced.matches || document.querySelector(".viewer").open) return;
                    hoverImage = frame.querySelector("img");
                    hoverVideo = frame.querySelector("video");
                    existing = !!hoverVideo;
                    if (!hoverVideo) {
                        hoverVideo = document.createElement("video");
                        hoverVideo.src = item.src;
                        hoverVideo.preload = "metadata";
                        frame.append(hoverVideo);
                        if (hoverImage) hoverImage.hidden = true;
                    }
                    hoverVideo.muted = true;
                    hoverVideo.loop = true;
                    hoverVideo.playsInline = true;
                    hoverVideo.play().catch(stop);
                };
                link.addEventListener("pointerenter", (e) => {
                    if (e.pointerType === "mouse") start();
                });
                link.addEventListener("pointerleave", stop);
                link.addEventListener("focus", start);
                link.addEventListener("blur", stop);
                link.addEventListener("click", stop);
            }
            return link;
        }),
    );
    if (activeGroup === "motion") {
        let previousRoom = "";
        for (const [index, card] of Array.from(grid.children).entries()) {
            const room = items[index].room;
            if (room === previousRoom) continue;
            const heading = document.createElement("h3");
            heading.className = "archive-subgroup";
            heading.textContent = room === "미디어" ? "숏폼" : "모션 영상";
            card.before(heading);
            previousRoom = room;
        }
    }
    more.hidden = items.length <= 6;
    more.textContent = expanded ? "접기" : "작품 더 보기 (" + (items.length - 6) + ")";
    more.setAttribute("aria-expanded", String(expanded));
}
document.querySelectorAll(".tabs button").forEach((button) =>
    button.addEventListener("click", () => {
        activeGroup = button.dataset.filter;
        expanded = false;
        render();
    }),
);
more.addEventListener("click", () => {
    expanded = !expanded;
    render();
    if (!expanded) document.querySelector("#projects").scrollIntoView();
});
const viewer = document.querySelector(".viewer"),
    viewerMedia = document.querySelector("#viewerMedia");
let opener = null,
    currentItem = null;
function openWork(work, source) {
    if (!viewer.open) opener = source;
    currentItem = work;
    viewerMedia.replaceChildren();
    viewerMedia.classList.toggle("is-short", work.slug?.startsWith("short-") || false);
    document.querySelector("#viewerTitle").textContent = work.name;
    const destination = chapterDestination(work.room);
    const hallButton = document.querySelector("#viewerHall");
    hallButton.href = "exhibition.html?embedded=1#room/" + destination.hall;
    hallButton.textContent = destination.roomLabel + "로";
    const label = document.querySelector("#viewerLabel");
    label.textContent = work.room;
    if (work.kind === "video") {
        const mediaLabel = work.slug.startsWith("short-") ? "세로형 영상" : "영상";
        label.textContent = work.room + " · " + mediaLabel;
    }
    const original = document.querySelector("#viewerOriginal");
    original.hidden = !work.original || work.kind === "video";
    original.href = work.original || "#";
    if (work.kind === "slides") {
        let page = 1;
        const image = document.createElement("img"),
            bar = document.createElement("div"),
            previous = document.createElement("button"),
            next = document.createElement("button"),
            position = document.createElement("span"),
            site = document.createElement("a");
        bar.className = "slides-bar";
        previous.textContent = "이전 슬라이드";
        next.textContent = "다음 슬라이드";
        site.textContent = "Marshall 사이트 열기";
        site.href = "https://gusans4890-collab.github.io/1-2_Marshall/";
        site.target = "_blank";
        site.rel = "noopener";
        function update() {
            image.src = "media/marshall-slides/slide-" + String(page).padStart(2, "0") + ".jpg";
            image.alt = "Marshall 발표 자료 " + page;
            position.textContent = page + " / 15";
            previous.disabled = page === 1;
            next.disabled = page === 15;
        }
        previous.onclick = () => {
            page--;
            update();
        };
        next.onclick = () => {
            page++;
            update();
        };
        bar.append(previous, position, next);
        viewerMedia.append(image, bar, site);
        update();
    } else if (work.kind === "video") {
        const video = document.createElement("video");
        video.controls = true;
        video.playsInline = true;
        video.preload = "metadata";
        video.poster = work.poster || "";
        video.src = work.src;
        video.addEventListener(
            "loadedmetadata",
            () => {
                if (currentItem !== work || !Number.isFinite(video.duration)) return;
                const seconds = Math.round(video.duration);
                label.textContent += " · " + Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
            },
            { once: true },
        );
        viewerMedia.append(video);
    } else {
        const image = document.createElement("img");
        image.src = work.src;
        image.alt = work.name;
        viewerMedia.append(image);
    }
    document.querySelector(".viewer-nav").hidden = !groups[activeGroup].some((item) => item.slug === work.slug);
    if (!viewer.open) viewer.showModal();
    syncHero();
}
function closeViewer() {
    viewer.close();
    viewerMedia.replaceChildren();
    syncHero();
    if (opener) opener.focus({ preventScroll: true });
}
document.querySelector("#closeViewer").onclick = closeViewer;
function stepViewer(direction) {
    const items = groups[activeGroup].filter((item) => !item.url);
    const index = items.findIndex((item) => item.slug === currentItem.slug);
    if (index < 0) return;
    openWork(items[(index + direction + items.length) % items.length], opener);
}
document.querySelector("#viewerPrev").onclick = () => stepViewer(-1);
document.querySelector("#viewerNext").onclick = () => stepViewer(1);
document.querySelectorAll('[target="exhibitionFrame"]').forEach((link) =>
    link.addEventListener("click", () => {
        if (viewer.open) closeViewer();
        document.querySelector("#experience").scrollIntoView({ behavior: reduced.matches ? "instant" : "smooth" });
    }),
);
viewer.addEventListener("cancel", (event) => {
    event.preventDefault();
    closeViewer();
});
viewer.addEventListener("click", (event) => {
    if (event.target !== viewer) return;
    const r = viewer.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom)
        closeViewer();
});
render();
const hero = document.querySelector(".hero");
const heroVideo = hero.querySelector("video");
const scenes = ["musinsa", "team", "tesla"].map((slug) => works.find((work) => work.slug === slug));
let sceneIndex = 0;
let visible = false;
let timer;

function showScene(index) {
    const next = (index + scenes.length) % scenes.length;
    const scene = scenes[next];
    if (sceneIndex !== next) {
        heroVideo.poster = scene.poster;
        heroVideo.src = scene.src;
    }
    sceneIndex = next;
    document.querySelector("#sceneName").textContent = scene.slug === "team" ? "팀 프로젝트" : scene.name;
    document.querySelector("#slideCount").textContent = String(next + 1).padStart(2, "0") + " / 03";
    syncHero();
}
function syncHero() {
    clearTimeout(timer);
    if (!visible || document.hidden || reduced.matches || viewer.open) {
        heroVideo.pause();
        return;
    }
    heroVideo.play().catch(() => {});
    timer = setTimeout(() => showScene(sceneIndex + 1), 9000);
}
document.querySelector("#heroOpen").onclick = (event) => openWork(scenes[sceneIndex], event.currentTarget);
document.querySelector("#previous").onclick = () => showScene(sceneIndex - 1);
document.querySelector("#next").onclick = () => showScene(sceneIndex + 1);
new IntersectionObserver(
    ([entry]) => {
        visible = entry.isIntersecting;
        syncHero();
    },
    { threshold: 0.2 },
).observe(hero);
document.addEventListener("visibilitychange", syncHero);
reduced.addEventListener("change", syncHero);
window.addEventListener("message", (event) => {
    if (
        event.source !== document.querySelector('iframe[name="exhibitionFrame"]').contentWindow ||
        event.origin !== location.origin ||
        event.data?.type !== "muse-gallery-scroll" ||
        !Number.isFinite(event.data.delta)
    )
        return;
    window.scrollBy(0, event.data.delta);
});
