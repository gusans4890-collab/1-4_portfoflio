const $ = (selector) => document.querySelector(selector);
const roomNames = ["전체", "일러스트", "아트웍", "배너", "이벤트", "모션", "웹", "미디어"];
const catalogOrder = new Map(roomNames.map((r, i) => [r, i]));
works.sort((a, b) => catalogOrder.get(a.room) - catalogOrder.get(b.room));
let currentRoom = "전체",
    currentWork = null,
    opener = null;
const dialog = $("dialog");
function node(tag, text) {
    const e = document.createElement(tag);
    if (text) e.textContent = text;
    return e;
}
function selectRoom(room) {
    currentRoom = room;
    document
        .querySelectorAll(".filters button")
        .forEach((b) => b.setAttribute("aria-pressed", String(b.textContent === room)));
    const list = works.filter((w) => room === "전체" || w.room === room);
    $("#count").textContent = list.length + "점";
    $(".grid").replaceChildren(
        ...list.map((w) => {
            const card = node("a");
            card.className = "card";
            card.href = "#work/" + w.slug;
            const thumb = node("div");
            thumb.className = "thumb " + w.slug + (w.kind === "video" ? " film" : "");
            const img = node("img");
            if (w.poster) img.src = w.poster;
            img.alt = "";
            img.loading = "lazy";
            if (w.poster) thumb.append(img);
            else thumb.append(node("span", w.name));
            if (w.kind === "video") {
                const play = node("span", "▶");
                play.className = "play";
                thumb.append(play);
            }
            card.append(thumb, node("h3", w.name), node("small", w.room));
            return card;
        }),
    );
}
roomNames.forEach((r) => {
    const b = node("button", r);
    b.onclick = () => selectRoom(r);
    $(".filters").append(b);
});
selectRoom("전체");
function closeDetails() {
    if (history.state?.museumDetail) history.back();
    else location.replace("#collection");
}
function showRoute() {
    const hash = location.hash;
    const w = works.find((item) => hash === "#work/" + item.slug);
    const about = hash === "#about";
    if (!w && !about) {
        if (dialog.open) {
            dialog.close();
            $("#media").replaceChildren();
            opener?.focus({ preventScroll: true });
        }
        currentWork = null;
        return;
    }
    if (!dialog.open) {
        opener = document.activeElement;
        dialog.showModal();
    }
    currentWork = w;
    const archiveLink = $("#detailArchive");
    const destination = chapterDestination(w?.room);
    archiveLink.href = w ? "index.html?chapter=" + destination.chapter + "#projects" : "index.html#about";
    archiveLink.textContent = w ? destination.label + " 작품 목록" : "작가 소개";
    dialog.scrollTop = 0;
    $("#detail-name").textContent = w?.name || "장현문";
    $("#detail-room").textContent = w?.room || "장현문 소개";
    $("#detail-source").textContent = w?.source || "일러스트, 그래픽 디자인, 웹 프로젝트와 영상 작업을 전시합니다.";
    const media = $("#media");
    media.replaceChildren();
    media.classList.toggle("is-short", w?.slug?.startsWith("short-") || false);
    const link = $("#original");
    link.hidden = !w?.original || w?.kind === "video";
    link.href = w?.original || "#";
    $(".detail-nav").hidden = about || w?.slug === "marshall";
    if (about) return;
    if (w.kind === "video") {
        const v = node("video");
        v.controls = true;
        v.playsInline = true;
        v.preload = "metadata";
        v.poster = w.poster;
        v.src = w.src;
        media.append(v);
    } else if (w.kind === "slides") {
        const img = node("img");
        let page = 1;
        const total = 15;
        const bar = node("div");
        bar.className = "slides-bar";
        const back = node("button", "이전 슬라이드"),
            forward = node("button", "다음 슬라이드"),
            position = node("span");
        function flip() {
            img.src = "media/marshall-slides/slide-" + String(page).padStart(2, "0") + ".jpg";
            img.alt = w.name + " 슬라이드 " + page;
            position.textContent = page + " / " + total;
            back.disabled = page === 1;
            forward.disabled = page === total;
        }
        back.onclick = () => {
            page--;
            flip();
        };
        forward.onclick = () => {
            page++;
            flip();
        };
        flip();
        bar.append(back, position, forward);
        media.append(img, bar);
        const a = node("a", "발표 자료 다운로드 (.pptx)");
        a.href = w.src;
        a.download = w.file;
        media.append(a);
        const site = node("a", "Marshall 사이트 열기");
        site.href = "https://gusans4890-collab.github.io/1-2_Marshall/";
        site.target = "_blank";
        site.rel = "noopener";
        media.append(site);
    } else {
        const img = node("img");
        img.src = w.src;
        img.alt = w.name;
        media.append(img);
    }
}
document.addEventListener("click", (event) => {
    const a = event.target.closest('a[href^="#work/"]');
    if (!a || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    history.pushState({ museumDetail: true }, "", a.hash);
    showRoute();
});
function stepWork(offset) {
    const group =
        roomHall && !roomView.hidden
            ? exhibitionRoute(roomHall)
                  .map((stop) => stop.work)
                  .filter((work) => work.kind !== "website")
            : works.filter((w) => currentRoom === "전체" || w.room === currentRoom || w === currentWork);
    const index = (group.indexOf(currentWork) + offset + group.length) % group.length;
    history.replaceState(history.state, "", "#work/" + group[index].slug);
    showRoute();
    slideArtwork($("#media"), offset);
    if (roomHall && !roomView.hidden) alignRoomWork(group[index].slug);
}
bindArtworkWheel(dialog, stepWork, () => !!currentWork);
$("#prev").onclick = () => stepWork(-1);
$("#next").onclick = () => stepWork(1);
$("#close").onclick = closeDetails;
dialog.oncancel = (e) => {
    e.preventDefault();
    closeDetails();
};
dialog.onclick = (e) => {
    if (e.target === dialog) {
        const r = dialog.getBoundingClientRect();
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) closeDetails();
    }
};
window.addEventListener("hashchange", showRoute);
showRoute();
