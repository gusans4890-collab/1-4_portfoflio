const projection = document.querySelector(".projection");
const surface = document.querySelector(".projection-content");
const projectionWorks = ["musinsa", "tesla", "lamborghini", "tamburins", "chatgpt", "team", "short-1"]
    .map((slug) => works.find((w) => w.slug === slug))
    .filter(Boolean);
let screenIndex = 0,
    projected = false;
function displayProjection() {
    const w = projectionWorks[screenIndex];
    document.querySelector("#screenTitle").textContent = w.name;
    document.querySelector("#screenRoom").textContent =
        w.room +
        "　 /　" +
        String(screenIndex + 1).padStart(2, "0") +
        " — " +
        String(projectionWorks.length).padStart(2, "0");
    document.querySelector("#projectWork").textContent = projected ? "작품 상세 보기" : "벽면 상영";
    projection.setAttribute("aria-label", w.name + (projected ? " 상세 보기" : " 벽면 상영"));
    surface.replaceChildren();
    if (!projected) return;
    const el = document.createElement(w.kind === "video" ? "video" : "img");
    if (w.kind === "video") {
        el.muted = true;
        el.loop = true;
        el.playsInline = true;
        el.poster = w.poster;
        el.src = w.src;
        el.play().catch(() => {});
    } else {
        el.src = w.src;
        el.alt = w.name;
    }
    surface.append(el);
}
function projectOrOpen() {
    if (!projected) {
        projected = true;
        displayProjection();
        return;
    }
    history.pushState({ museumDetail: true }, "", "#work/" + projectionWorks[screenIndex].slug);
    showRoute();
}
function changeProjection(delta) {
    screenIndex = (screenIndex + delta + projectionWorks.length) % projectionWorks.length;
    projected = true;
    displayProjection();
}
projection.onclick = projectOrOpen;
document.querySelector("#projectWork").onclick = projectOrOpen;
document.querySelector("#screenPrev").onclick = () => changeProjection(-1);
document.querySelector("#screenNext").onclick = () => changeProjection(1);
const stage = document.querySelector(".interior-stage"),
    photo = document.querySelector(".interior-photo");
function fitInterior() {
    const mobile = stage.clientWidth < 650,
        w = Math.max(stage.clientWidth, (stage.clientHeight * 1672) / 941),
        h = (w * 941) / 1672;
    photo.style.width = w + "px";
    photo.style.height = h + "px";
    photo.style.left = (stage.clientWidth - w) * (mobile ? 0.65 : 0.5) + "px";
    photo.style.top = (stage.clientHeight - h) * 0.5 + "px";
}
new ResizeObserver(fitInterior).observe(stage);
fitInterior();
displayProjection();
let visible = true;
function syncProjection() {
    const v = surface.querySelector("video");
    if (!v) return;
    if (!visible || dialog.open || document.hidden) v.pause();
    else v.play().catch(() => {});
}
new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    syncProjection();
}).observe(stage);
new MutationObserver(syncProjection).observe(dialog, { attributes: true, attributeFilter: ["open"] });
document.addEventListener("visibilitychange", syncProjection);
