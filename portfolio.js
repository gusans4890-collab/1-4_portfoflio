const projectButtons = [];
function crossfade(element) {
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
        element.animate(
            [
                { opacity: 0.4, transform: "translateY(5px)" },
                { opacity: 1, transform: "translateY(0)" },
            ],
            { duration: 290, easing: "ease-out" },
        );
}
function selectSite(i, scroll = false) {
    const p = projects[i];
    $("#siteImage").src = p.image;
    $("#siteImage").alt = p.title + " 배포 사이트 화면";
    $("#siteName").textContent = p.title;
    $("#siteDesc").textContent = p.description;
    $("#hostName").textContent = new URL(p.url).host;
    $("#visitSite").href = p.url;
    $("#visitRepo").href = p.repo;
    projectButtons.forEach((b, j) => b.setAttribute("aria-pressed", String(i === j)));
    crossfade($("#siteImage"));
    if (scroll && matchMedia("(max-width:760px)").matches) $(".live-preview").scrollIntoView({ block: "start" });
}
projects.forEach((p, i) => {
    const b = node("button");
    b.className = "project-row";
    b.append(node("span", p.title), node("small", p.category));
    b.onclick = () => selectSite(i, true);
    $("#siteList").append(b);
    projectButtons.push(b);
});
selectSite(0);
const features = [
    { title: "Marshall", type: "브랜드 웹 디자인", src: "assets/sites/1-2_Marshall.jpg", to: "#web" },
    { title: "Lamborghini", type: "그래픽 아트워크", src: "media/lamborghini.jpg", to: "#work/lamborghini" },
    { title: "MUSINSA", type: "모션 디자인", src: "media/musinsa.jpg", to: "#work/musinsa" },
];
let featureIndex = 0;
function featureMove(delta) {
    featureIndex = (featureIndex + delta + features.length) % features.length;
    const f = features[featureIndex];
    $("#featureImage").src = f.src;
    $("#featureImage").alt = f.title + " 대표 작업";
    $("#featureLink").href = f.to;
    $("#featureTitle").textContent = f.title;
    $("#featureKind").textContent = f.type;
    $("#featureNumber").textContent = String(featureIndex + 1).padStart(2, "0") + " / 03";
    crossfade($("#featureImage"));
}
$("#featurePrev").onclick = () => featureMove(-1);
$("#featureNext").onclick = () => featureMove(1);
$("#featureLink").addEventListener("click", () => {
    if (featureIndex === 0) selectSite(0);
});
let touchStart = null;
$(".feature-frame").addEventListener("touchstart", (e) => (touchStart = e.touches[0].clientX), { passive: true });
$(".feature-frame").addEventListener(
    "touchend",
    (e) => {
        if (touchStart === null) return;
        const dx = e.changedTouches[0].clientX - touchStart;
        if (Math.abs(dx) > 55) {
            e.preventDefault();
            featureMove(dx < 0 ? 1 : -1);
        }
        touchStart = null;
    },
    { passive: false },
);
$("#exhibit").addEventListener("toggle", () => {
    $(".ex-action").textContent = $("#exhibit").open ? "전시 닫기" : "전시 열기";
    if ($("#exhibit").open) {
        fitInterior();
        wake();
    }
});
function openExhibitionLink() {
    if (["#museum", "#entrance"].includes(location.hash)) $("#exhibit").open = true;
}
window.addEventListener("hashchange", openExhibitionLink);
openExhibitionLink();
const archiveToggle = node("button", "작품 24점 모두 보기");
archiveToggle.className = "archive-toggle";
$("#collection").append(archiveToggle);
function resetArchive() {
    const compact = $(".grid").children.length > 6;
    $(".grid").classList.toggle("compact", compact);
    archiveToggle.hidden = !compact;
    archiveToggle.textContent = "작품 " + $(".grid").children.length + "점 모두 보기";
    archiveToggle.setAttribute("aria-expanded", "false");
}
archiveToggle.onclick = () => {
    const compact = $(".grid").classList.toggle("compact");
    archiveToggle.textContent = compact ? "작품 " + $(".grid").children.length + "점 모두 보기" : "접기";
    archiveToggle.setAttribute("aria-expanded", String(!compact));
};
new MutationObserver(resetArchive).observe($(".grid"), { childList: true });
resetArchive();

const motionQuery = matchMedia("(prefers-reduced-motion: reduce)");
const motionNodes = document.querySelectorAll(
    ".section-head,.live-preview,#siteList,.collection-title,.filters,.grid,#experience",
);
if ("IntersectionObserver" in window && !motionQuery.matches) {
    const observer = new IntersectionObserver(
        (entries) => {
            for (const entry of entries) {
                if (entry.isIntersecting) {
                    entry.target.classList.add("is-visible");
                    observer.unobserve(entry.target);
                }
            }
        },
        { threshold: 0.08 },
    );
    motionNodes.forEach((el) => {
        el.classList.add("reveal-motion");
        observer.observe(el);
    });
}
const heroVideo = document.querySelector(".lead-visual video");
const heroObserver = new IntersectionObserver(
    ([entry]) => {
        if (entry.isIntersecting && !document.hidden && !motionQuery.matches) heroVideo.play().catch(() => {});
        else heroVideo.pause();
    },
    { threshold: 0.05 },
);
heroObserver.observe(document.querySelector(".lead"));
document.addEventListener("visibilitychange", () => {
    if (document.hidden) heroVideo.pause();
});
const stories = [
    { title: "Marshall", description: "브랜드의 분위기를 웹 경험으로 풀어낸 프로젝트", link: "#web" },
    { title: "Lamborghini", description: "색과 형태를 조합한 그래픽 아트워크", link: "#work/lamborghini" },
    { title: "MUSINSA", description: "움직임과 리듬으로 완성한 모션 디자인", link: "#work/musinsa" },
];
let currentStory = 0;
function setStory(index) {
    if (index === currentStory) return;
    currentStory = index;
    const story = stories[index];
    document.querySelectorAll(".story-image").forEach((image, i) => image.classList.toggle("is-active", i === index));
    document.querySelectorAll(".story-dot").forEach((dot, i) => {
        dot.classList.toggle("active", i === index);
        dot.setAttribute("aria-pressed", String(i === index));
    });
    document.querySelector("#storyTitle").textContent = story.title;
    document.querySelector("#storyDescription").textContent = story.description;
    document.querySelector("#storyLink").href = story.link;
    document.querySelector("#storyCount").textContent = String(index + 1).padStart(2, "0") + " / 03";
    if (!motionQuery.matches)
        document.querySelector(".story-copy").animate(
            [
                { opacity: 0, transform: "translateY(18px)" },
                { opacity: 1, transform: "translateY(0)" },
            ],
            { duration: 600, easing: "ease-out" },
        );
}
const narrative = document.querySelector(".narrative");
let storyFrame = 0;
function updateStory() {
    storyFrame = 0;
    if (motionQuery.matches) return;
    const rect = narrative.getBoundingClientRect(),
        travel = rect.height - innerHeight;
    const progress = Math.max(0, Math.min(0.9999, -rect.top / Math.max(travel, 1)));
    setStory(Math.floor(progress * stories.length));
}
window.addEventListener(
    "scroll",
    () => {
        if (!storyFrame) storyFrame = requestAnimationFrame(updateStory);
    },
    { passive: true },
);
document.querySelectorAll(".story-dot").forEach((dot, index) =>
    dot.addEventListener("click", () => {
        if (motionQuery.matches) {
            setStory(index);
            return;
        }
        const travel = narrative.offsetHeight - innerHeight;
        window.scrollTo({ top: narrative.offsetTop + ((index + 0.2) * travel) / stories.length, behavior: "smooth" });
    }),
);
const galleryTrack = document.querySelector(".gallery-track");
projects.forEach((project, index) => {
    const card = node("a");
    card.className = "gallery-card";
    card.href = "#web";
    const imageWrap = node("div");
    imageWrap.className = "gallery-image";
    const image = node("img");
    image.src = project.image;
    image.alt = project.title + " 웹사이트 화면";
    image.loading = "lazy";
    imageWrap.append(image);
    card.append(imageWrap, node("h3", project.title), node("p", project.category));
    card.onclick = () => selectSite(index);
    galleryTrack.append(card);
});
function slideGallery(direction) {
    galleryTrack.scrollBy({ left: direction * galleryTrack.clientWidth * 0.75, behavior: "smooth" });
}
document.querySelector(".gallery-prev").onclick = () => slideGallery(-1);
document.querySelector(".gallery-next").onclick = () => slideGallery(1);
let dragStart = null,
    dragMoved = false;
galleryTrack.addEventListener("pointerdown", (event) => {
    if (event.pointerType !== "mouse") return;
    dragStart = { x: event.clientX, left: galleryTrack.scrollLeft };
    dragMoved = false;
});
window.addEventListener("pointermove", (event) => {
    if (!dragStart) return;
    const delta = event.clientX - dragStart.x;
    if (Math.abs(delta) > 5) {
        dragMoved = true;
        galleryTrack.classList.add("is-dragging");
        galleryTrack.scrollLeft = dragStart.left - delta;
    }
});
window.addEventListener("pointerup", () => {
    dragStart = null;
    galleryTrack.classList.remove("is-dragging");
});
galleryTrack.addEventListener(
    "click",
    (event) => {
        if (dragMoved) {
            event.preventDefault();
            event.stopPropagation();
            dragMoved = false;
        }
    },
    { capture: true },
);
updateStory();
const categorySets = {
    web: projects.map((project, index) => ({
        title: project.title,
        meta: project.category,
        image: project.image,
        link: "#web",
        projectIndex: index,
    })),
    graphic: works
        .filter((work) => ["일러스트", "아트웍", "배너", "이벤트"].includes(work.room))
        .sort(
            (a, b) =>
                ({ 배너: 0, 이벤트: 1, 아트웍: 2, 일러스트: 3 })[a.room] -
                { 배너: 0, 이벤트: 1, 아트웍: 2, 일러스트: 3 }[b.room],
        )
        .map((work) => ({ title: work.name, meta: work.room, image: work.poster, link: "#work/" + work.slug })),
    motion: works
        .filter((work) => work.kind === "video")
        .map((work) => ({ title: work.name, meta: work.room, image: work.poster, link: "#work/" + work.slug })),
};
let categoryName = "graphic",
    categoryIndex = 0,
    categoryTouchStart = null;
const categoryImage = document.querySelector("#categoryImage");
function showCategory() {
    const set = categorySets[categoryName],
        item = set[categoryIndex];
    categoryImage.src = item.image || "media/arang-placeholder.jpg";
    categoryImage.alt = item.title + " 작품 미리보기";
    categoryImage.hidden = !item.image;
    document.querySelector("#categoryTitle").textContent = item.title;
    document.querySelector("#categoryMeta").textContent = item.meta;
    document.querySelector("#categoryCount").textContent =
        String(categoryIndex + 1).padStart(2, "0") + " / " + String(set.length).padStart(2, "0");
    const list = document.querySelector("#categoryList");
    list.replaceChildren(
        ...set.map((work, index) => {
            const button = document.createElement("button");
            button.type = "button";
            button.textContent = work.title;
            button.classList.toggle("is-current", index === categoryIndex);
            button.setAttribute("aria-current", index === categoryIndex ? "true" : "false");
            button.addEventListener("click", () => {
                categoryIndex = index;
                showCategory();
            });
            return button;
        }),
    );
    const selected = list.querySelector(".is-current");
    if (selected) {
        const y = selected.offsetTop - list.offsetTop - list.clientHeight / 2 + selected.offsetHeight / 2;
        list.scrollTo({ top: y, behavior: motionQuery.matches ? "instant" : "smooth" });
    }
    const link = document.querySelector("#categoryOpen");
    link.href = item.link;
    link.dataset.projectIndex = item.projectIndex ?? "";
    document
        .querySelectorAll(".category-tabs button")
        .forEach((button) => button.setAttribute("aria-selected", String(button.dataset.category === categoryName)));
    if (!motionQuery.matches && item.image)
        categoryImage.animate(
            [
                { opacity: 0.3, transform: "scale(1.04)" },
                { opacity: 1, transform: "scale(1)" },
            ],
            { duration: 550, easing: "ease-out" },
        );
}
function moveCategory(direction) {
    categoryIndex = (categoryIndex + direction + categorySets[categoryName].length) % categorySets[categoryName].length;
    showCategory();
}
document.querySelectorAll(".category-tabs button").forEach((button) => {
    button.addEventListener("click", () => {
        categoryName = button.dataset.category;
        categoryIndex = 0;
        showCategory();
    });
    button.addEventListener("keydown", (event) => {
        if (!["ArrowRight", "ArrowLeft"].includes(event.key)) return;
        event.preventDefault();
        const tabs = [...document.querySelectorAll(".category-tabs button")];
        const offset = event.key === "ArrowRight" ? 1 : -1;
        const next = tabs[(tabs.indexOf(button) + offset + tabs.length) % tabs.length];
        next.focus();
        next.click();
    });
});
document.querySelector("#categoryPrev").onclick = () => moveCategory(-1);
document.querySelector("#categoryNext").onclick = () => moveCategory(1);
document.querySelector("#categoryOpen").addEventListener("click", (event) => {
    if (event.currentTarget.dataset.projectIndex !== "") selectSite(Number(event.currentTarget.dataset.projectIndex));
});
document.querySelector(".category-surface").addEventListener(
    "touchstart",
    (event) => {
        categoryTouchStart = event.touches[0].clientX;
    },
    { passive: true },
);
document.querySelector(".category-surface").addEventListener(
    "touchend",
    (event) => {
        if (categoryTouchStart === null) return;
        const delta = event.changedTouches[0].clientX - categoryTouchStart;
        if (Math.abs(delta) > 55) moveCategory(delta < 0 ? 1 : -1);
        categoryTouchStart = null;
    },
    { passive: true },
);
showCategory();

const storyStage = document.querySelector(".narrative-sticky");
const storyProgress = document.querySelector(".story-progress span");
let visualFrame = 0;
function updateStoryVisual() {
    visualFrame = 0;
    const rect = narrative.getBoundingClientRect();
    const travel = Math.max(1, rect.height - innerHeight);
    const progress = Math.max(0, Math.min(1, -rect.top / travel));
    storyProgress.style.setProperty("--story-progress", String(progress));
}
window.addEventListener(
    "scroll",
    () => {
        if (!visualFrame) visualFrame = requestAnimationFrame(updateStoryVisual);
    },
    { passive: true },
);
storyStage.addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse" || motionQuery.matches) return;
    const rect = storyStage.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    storyStage.style.setProperty("--pointer-x", (x * 18).toFixed(1) + "px");
    storyStage.style.setProperty("--pointer-y", (y * 14).toFixed(1) + "px");
});
storyStage.addEventListener("pointerleave", () => {
    storyStage.style.setProperty("--pointer-x", "0px");
    storyStage.style.setProperty("--pointer-y", "0px");
});
updateStoryVisual();
const typeReel = document.querySelector(".type-reel");
const typeVideo = typeReel.querySelector("video");
let typeReelVisible = false;
const reelScenes = [
    {
        word: "DESIGN",
        caption: "Design in motion",
        src: "media/team.mp4",
        poster: "media/team.jpg",
        slug: "team",
        name: "팀 프로젝트",
    },
    {
        word: "MOTION",
        caption: "Motion graphics",
        src: "media/tesla.mp4",
        poster: "media/tesla.jpg",
        slug: "tesla",
        name: "TESLA",
    },
    {
        word: "VISUAL",
        caption: "Visual stories",
        src: "media/musinsa.mp4",
        poster: "media/musinsa.jpg",
        slug: "musinsa",
        name: "MUSINSA",
    },
];
const typeMask = typeReel.querySelector(".type-video-mask");
const previewVideo = typeReel.querySelector(".reel-preview video");
const maskMeasure = document.createElement("canvas").getContext("2d");
let reelIndex = 0,
    reelTimer = null,
    reelTransition = null,
    reelZoomTimer = null,
    reelRevealTimer = null;
function startReelSequence() {
    clearTimeout(reelZoomTimer);
    clearTimeout(reelRevealTimer);
    typeReel.classList.remove("reel-zoom", "reel-full");
    if (!typeReelVisible || document.hidden || motionQuery.matches) return;
    reelZoomTimer = setTimeout(() => typeReel.classList.add("reel-zoom"), 1400);
    reelRevealTimer = setTimeout(() => typeReel.classList.add("reel-full"), 2400);
}
function setReelScene(index) {
    reelIndex = (index + reelScenes.length) % reelScenes.length;
    const scene = reelScenes[reelIndex];
    maskMeasure.font = "900 200px Arial, sans-serif";
    const width = Math.ceil(maskMeasure.measureText(scene.word).width) + 12;
    const svg =
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' +
        width +
        ' 235"><text x="6" y="188" font-family="Arial,sans-serif" font-weight="900" font-size="200" fill="white">' +
        scene.word +
        "</text></svg>";
    const mask = 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")';
    typeMask.style.maskImage = mask;
    typeMask.style.webkitMaskImage = mask;
    typeMask.style.aspectRatio = width + " / 235";
    typeMask.style.backgroundImage = 'url("' + scene.poster + '")';
    typeVideo.poster = scene.poster;
    typeVideo.src = scene.src;
    typeVideo.load();
    previewVideo.poster = scene.poster;
    previewVideo.src = scene.src;
    previewVideo.load();
    document.querySelector("#reelWorkName").textContent = scene.name;
    document.querySelector("#reelCaption").textContent = scene.caption;
    document.querySelector("#reelCount").textContent =
        String(reelIndex + 1).padStart(2, "0") + " / " + String(reelScenes.length).padStart(2, "0");
    if (typeReelVisible && !document.hidden && !motionQuery.matches) {
        typeVideo.play().catch(() => {});
        previewVideo.play().catch(() => {});
    }
    startReelSequence();
}
function changeReel(direction) {
    clearTimeout(reelTransition);
    if (motionQuery.matches) {
        setReelScene(reelIndex + direction);
        return;
    }
    typeMask.classList.add("reel-changing");
    reelTransition = setTimeout(() => {
        setReelScene(reelIndex + direction);
        typeMask.classList.remove("reel-changing");
    }, 300);
}
function syncTypeVideo() {
    clearInterval(reelTimer);
    reelTimer = null;
    if (typeReelVisible && !document.hidden && !motionQuery.matches) {
        typeVideo.play().catch(() => {});
        previewVideo.play().catch(() => {});
        startReelSequence();
        reelTimer = setInterval(() => changeReel(1), 8500);
    } else {
        typeVideo.pause();
        previewVideo.pause();
        clearTimeout(reelZoomTimer);
        clearTimeout(reelRevealTimer);
        typeReel.classList.remove("reel-zoom", "reel-full");
    }
}
document.querySelector("#reelOpen").onclick = () => {
    history.pushState({ museumDetail: true }, "", "#work/" + reelScenes[reelIndex].slug);
    showRoute();
};
document.querySelector("#reelPrev").onclick = () => {
    changeReel(-1);
    syncTypeVideo();
};
document.querySelector("#reelNext").onclick = () => {
    changeReel(1);
    syncTypeVideo();
};
setReelScene(0);
new IntersectionObserver(
    ([entry]) => {
        typeReelVisible = entry.isIntersecting;
        syncTypeVideo();
    },
    { threshold: 0.1 },
).observe(typeReel);
document.addEventListener("visibilitychange", syncTypeVideo);
motionQuery.addEventListener("change", syncTypeVideo);
const scrollMotionNodes = {
    hero: document.querySelector(".lead"),
    reel: document.querySelector(".type-reel"),
    category: document.querySelector(".category-explorer"),
    narrative: document.querySelector(".narrative"),
    gallery: document.querySelector(".project-gallery"),
};
let motionFrame = 0;
function sectionPosition(element) {
    const rect = element.getBoundingClientRect();
    return Math.max(
        -1,
        Math.min(1, (innerHeight / 2 - (rect.top + rect.height / 2)) / (innerHeight / 2 + rect.height / 2)),
    );
}
function paintScrollMotion() {
    motionFrame = 0;
    if (motionQuery.matches) return;
    const hero = sectionPosition(scrollMotionNodes.hero);
    const reel = sectionPosition(scrollMotionNodes.reel);
    const category = sectionPosition(scrollMotionNodes.category);
    const story = sectionPosition(scrollMotionNodes.narrative);
    const gallery = sectionPosition(scrollMotionNodes.gallery);
    scrollMotionNodes.hero.style.setProperty("--hero-shift", (hero * 28).toFixed(1) + "px");
    scrollMotionNodes.hero.style.setProperty("--hero-scale", (1.08 + Math.max(0, hero) * 0.04).toFixed(3));
    scrollMotionNodes.reel.style.setProperty("--reel-shift", (reel * -28).toFixed(1) + "px");
    scrollMotionNodes.reel.style.setProperty("--reel-scale", (1 - Math.abs(reel) * 0.025).toFixed(3));
    scrollMotionNodes.reel.style.setProperty("--reel-text-shift", (reel * 15).toFixed(1) + "px");
    scrollMotionNodes.category.style.setProperty("--category-title-shift", (category * -15).toFixed(1) + "px");
    scrollMotionNodes.narrative.style.setProperty("--story-shift", (story * -18).toFixed(1) + "px");
    scrollMotionNodes.narrative.style.setProperty("--story-scale", (1 + Math.max(0, story) * 0.025).toFixed(3));
    scrollMotionNodes.gallery.style.setProperty("--gallery-title-shift", (gallery * -18).toFixed(1) + "px");
}
function scheduleScrollMotion() {
    if (!motionFrame) motionFrame = requestAnimationFrame(paintScrollMotion);
}
window.addEventListener("scroll", scheduleScrollMotion, { passive: true });
window.addEventListener("resize", scheduleScrollMotion, { passive: true });
motionQuery.addEventListener("change", scheduleScrollMotion);
if (!motionQuery.matches && "IntersectionObserver" in window) {
    const revealObserver = new IntersectionObserver(
        (entries) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                entry.target.classList.add("scroll-enter-visible");
                revealObserver.unobserve(entry.target);
            });
        },
        { threshold: 0.1, rootMargin: "0px 0px -3% 0px" },
    );
    document
        .querySelectorAll(
            ".category-head,.category-tabs,.category-stage,.gallery-heading,.gallery-card,.collection-title,.card,#exhibit>summary",
        )
        .forEach((element) => {
            element.classList.add("scroll-enter");
            revealObserver.observe(element);
        });
}
scheduleScrollMotion();

const categoryIntroductions = {
    graphic: {
        label: "FEATURED GRAPHIC",
        title: "Naver Pay<br>Design Series",
        text: "네이버페이의 혜택을 주제로 제작한 세 가지 배너 디자인입니다. 각 배너를 선택하면 원본을 자세히 볼 수 있습니다.",
    },
    web: {
        label: "SELECTED WEBSITES",
        title: "Web<br>Projects",
        text: "브랜드, 문화, 라이프스타일을 주제로 제작한 웹사이트입니다. 프로젝트를 선택하면 실제 사이트가 열립니다.",
    },
    motion: {
        label: "MOTION & VIDEO",
        title: "Moving<br>Images",
        text: "브랜드와 이야기를 움직이는 이미지로 표현한 영상 작업입니다. 작품을 선택하면 영상을 볼 수 있습니다.",
    },
};
const bannerDescriptions = {
    "네이버 배너 1": "네이버페이 단말기 지원 혜택을 알리는 배너",
    "네이버 배너 2": "네이버페이 적립 혜택을 소개하는 배너",
    "네이버 배너 3": "네이버 멤버십 적립 혜택을 소개하는 배너",
};
const worksGrid = document.querySelector("#worksGrid");
const moreWorks = document.querySelector("#moreWorks");
let gridCategory = "graphic",
    gridExpanded = false;
function renderWorks() {
    const set = categorySets[gridCategory],
        visible = gridExpanded ? set : set.slice(0, 6);
    worksGrid.dataset.category = gridCategory;
    const intro = categoryIntroductions[gridCategory];
    document.querySelector("#categoryEyebrow").textContent = intro.label;
    document.querySelector("#categorySummary").innerHTML = intro.title;
    document.querySelector("#categoryDescription").textContent = intro.text;
    worksGrid.replaceChildren(
        ...visible.map((item) => {
            const tile = document.createElement("a");
            tile.className = "work-tile";
            if (item.projectIndex !== undefined) {
                tile.href = projects[item.projectIndex].url;
                tile.target = "_blank";
                tile.rel = "noopener";
            } else tile.href = item.link;
            const frame = document.createElement("div");
            frame.className = "work-image";
            if (item.image) {
                const image = document.createElement("img");
                image.src = item.image;
                image.alt = item.title + " 작품";
                image.loading = "lazy";
                image.addEventListener("load", () => {
                    const ratio = image.naturalWidth / image.naturalHeight;
                    frame.classList.toggle("is-portrait", ratio < 0.8);
                    frame.classList.toggle("is-tall", ratio < 0.35);
                });
                frame.append(image);
            } else {
                const label = document.createElement("span");
                label.textContent = item.title;
                frame.append(label);
            }
            const title = document.createElement("h3");
            title.textContent = item.title;
            const meta = document.createElement("p");
            meta.textContent =
                bannerDescriptions[item.title] ||
                item.meta + (item.projectIndex !== undefined ? " · 사이트 열기" : " · 작품 보기");
            tile.append(frame, title, meta);
            return tile;
        }),
    );
    moreWorks.hidden = set.length <= 6;
    moreWorks.textContent = gridExpanded ? "작품 접기" : "작품 더 보기 (" + (set.length - 6) + ")";
    moreWorks.setAttribute("aria-expanded", String(gridExpanded));
}
document.querySelectorAll(".category-tabs button").forEach((button) =>
    button.addEventListener("click", () => {
        gridCategory = button.dataset.category;
        gridExpanded = false;
        renderWorks();
    }),
);
moreWorks.addEventListener("click", () => {
    gridExpanded = !gridExpanded;
    renderWorks();
    if (!gridExpanded)
        document.querySelector("#categories").scrollIntoView({ behavior: motionQuery.matches ? "instant" : "smooth" });
});
renderWorks();
const workMotionQuery = matchMedia("(prefers-reduced-motion: reduce)");
const workReveal = new IntersectionObserver(
    (entries) => {
        for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            entry.target.classList.add("is-visible");
            workReveal.unobserve(entry.target);
        }
    },
    { threshold: 0.08, rootMargin: "0px 0px -2% 0px" },
);
function observeWorkTiles() {
    if (workMotionQuery.matches) return;
    document.querySelectorAll(".work-tile:not(.scroll-work)").forEach((tile) => {
        tile.classList.add("scroll-work");
        workReveal.observe(tile);
    });
}
new MutationObserver(observeWorkTiles).observe(worksGrid, { childList: true });
observeWorkTiles();
let workMotionFrame = 0;
function paintWorkMotion() {
    workMotionFrame = 0;
    if (workMotionQuery.matches) return;
    const viewport = window.innerHeight;
    document.querySelectorAll(".work-tile").forEach((tile) => {
        const rect = tile.getBoundingClientRect();
        if (rect.bottom < 0 || rect.top > viewport) return;
        const offset = Math.max(
            -1,
            Math.min(1, (viewport / 2 - (rect.top + rect.height / 2)) / (viewport / 2 + rect.height / 2)),
        );
        tile.style.setProperty("--work-parallax", (offset * -12).toFixed(1) + "px");
    });
    const intro = document.querySelector(".portfolio-intro");
    const rect = intro.getBoundingClientRect();
    const offset = Math.max(
        -1,
        Math.min(1, (viewport / 2 - (rect.top + rect.height / 2)) / (viewport / 2 + rect.height / 2)),
    );
    intro.style.setProperty("--intro-shift", (offset * -22).toFixed(1) + "px");
}
function scheduleWorkMotion() {
    if (!workMotionFrame) workMotionFrame = requestAnimationFrame(paintWorkMotion);
}
window.addEventListener("scroll", scheduleWorkMotion, { passive: true });
window.addEventListener("resize", scheduleWorkMotion, { passive: true });
worksGrid.addEventListener("load", scheduleWorkMotion, true);
workMotionQuery.addEventListener("change", () => {
    observeWorkTiles();
    scheduleWorkMotion();
});
scheduleWorkMotion();
document.querySelectorAll("[data-intro-category]").forEach((link) => {
    link.addEventListener("click", () => {
        const category = link.dataset.introCategory;
        document.querySelector('.category-tabs button[data-category="' + category + '"]').click();
    });
});
