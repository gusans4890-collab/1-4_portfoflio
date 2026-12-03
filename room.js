const roomView = document.createElement("section");
roomView.className = "room-view";
roomView.tabIndex = -1;
roomView.hidden = true;
roomView.setAttribute("role", "dialog");
roomView.setAttribute("aria-modal", "true");
roomView.setAttribute("aria-labelledby", "roomTitle");
roomView.innerHTML =
    '<div class="room-header"><div id="roomTitle" class="room-title"></div><button class="room-exit" type="button">전체맵으로 돌아가기</button></div><div class="room-panorama"><div class="room-scroll" tabindex="0" aria-label="전시실 둘러보기"><div class="room-strip"></div></div></div><div class="room-footer"><span class="room-help">드래그·휠·좌우 버튼으로 둘러보세요</span><span class="room-counter"></span><div class="room-nav"><button class="room-move room-left" type="button" aria-label="왼쪽으로 둘러보기">←</button><button class="room-move room-right" type="button" aria-label="오른쪽으로 둘러보기">→</button></div></div>';
document.body.append(roomView);
const roomScroll = roomView.querySelector(".room-scroll"),
    roomStrip = roomView.querySelector(".room-strip");
const roomTitle = roomView.querySelector("#roomTitle"),
    roomCounter = roomView.querySelector(".room-counter");
const roomExit = roomView.querySelector(".room-exit");
// The way back lives in the bottom bar with the other room controls.
roomView.querySelector(".room-footer").prepend(roomExit);
const roomArchive = document.createElement("a");
roomArchive.className = "page-link room-archive";
roomView.querySelector(".room-footer").insertBefore(roomArchive, roomView.querySelector(".room-nav"));
const hallNavigation = document.createElement("nav");
hallNavigation.className = "hall-navigation";
hallNavigation.setAttribute("aria-label", "전시실 이동");
const previousHall = document.createElement("button");
const nextHall = document.createElement("button");
previousHall.type = nextHall.type = "button";
hallNavigation.append(previousHall, nextHall);
roomView.querySelector(".room-footer").insertBefore(hallNavigation, roomArchive);
let roomHall = null,
    roomOpener = null,
    roomDragging = null,
    roomDragged = false,
    roomObserver = null,
    roomPreview = null;
function stopRoomPreview() {
    if (!roomPreview) return;
    const { video, image, existing } = roomPreview;
    video.pause();
    if (!existing) {
        video.removeAttribute("src");
        video.load();
        video.remove();
    }
    if (image) image.hidden = false;
    roomPreview = null;
}
function startRoomPreview(button) {
    if (
        dialog.open ||
        roomView.hidden ||
        document.hidden ||
        button.dataset.type !== "video" ||
        matchMedia("(prefers-reduced-motion: reduce)").matches
    )
        return;
    if (roomPreview?.button === button) return;
    stopRoomPreview();
    const image = button.querySelector("img"),
        existing = button.querySelector("video");
    const video = existing || document.createElement("video");
    video.muted = true;
    video.loop = true;
    video.playsInline = true;
    video.preload = "metadata";
    if (!existing) {
        video.src = button.dataset.src;
        if (image) {
            image.hidden = true;
            image.after(video);
        } else button.querySelector(".room-art-image").append(video);
    }
    roomPreview = { button, video, image, existing: !!existing };
    video.play().catch(() => {
        if (roomPreview?.video === video) stopRoomPreview();
    });
}
let wallPosition = 0;
// All exhibits are stationary. The inverse camera pose moves the entire room,
// including the tiled floor and ceiling, through a single perspective viewport.
let viewpoints = [];
let roomArtworks = [];
let graphicOverview = false;
let focalLength = 800;
function setRoomViewpoint({ x, z, yaw }) {
    roomStrip.style.transform = `translateZ(${focalLength}px) rotateY(${-yaw}deg) translate3d(${-x}px, 0, ${-z}px)`;
    updateRoomPosition();
}
function layoutGallery() {
    if (roomView.hidden || !roomStrip.children.length) return;
    const walls = [...roomStrip.children];
    if (roomStrip.classList.contains("graphic-room")) {
        const unit = (roomScroll.clientHeight * 0.78) / 2.55;
        focalLength = Math.min(960, roomScroll.clientWidth * 0.76);
        roomScroll.style.perspective = focalLength + "px";
        roomStrip.style.setProperty("--floor-width", width * unit + "px");
        roomStrip.style.setProperty("--floor-depth", depth * unit + "px");
        for (const wall of walls) {
            const left = wall.dataset.surface === "left";
            const span = (left ? depth : width) * unit;
            wall.style.setProperty("--bay", span + "px");
            wall.style.transform = left
                ? "translateZ(" + span / 2 + "px) rotateY(90deg)"
                : "translateX(" + span / 2 + "px)";
        }
        // Stand close to the wall so the current work fills the view, as in the other rooms.
        const distance = focalLength * 1.02;
        viewpoints = roomArtworks.map((art) => {
            const frame = screens.find((s) => s.hall === roomHall && s.work.slug === art.dataset.slug);
            const x = (frame.x - roomHall.x) * unit;
            const z = (frame.y - roomHall.y) * unit;
            const along = frame.back ? x : depth * unit - z;
            art.style.left = along - (frame.w * unit) / 2 + "px";
            art.style.top = (2.55 - frame.z - frame.h) * unit + "px";
            art.style.width = frame.w * unit + "px";
            return { x: x + (frame.back ? 0 : distance), z: z + (frame.back ? distance : 0), yaw: frame.back ? 0 : 90 };
        });
        if (graphicOverview) {
            const yaw = (40 * Math.PI) / 180;
            const midpoint = ((width * Math.cos(yaw) - depth * Math.sin(yaw)) * unit) / 2;
            const halfSpan = ((width * Math.cos(yaw) + depth * Math.sin(yaw)) * unit) / 2;
            const retreat =
                Math.max(width * Math.sin(yaw), depth * Math.cos(yaw)) * unit +
                (halfSpan * focalLength) / (roomScroll.clientWidth * 0.45);
            setRoomViewpoint({
                x: midpoint * Math.cos(yaw) + retreat * Math.sin(yaw),
                z: -midpoint * Math.sin(yaw) + retreat * Math.cos(yaw),
                yaw: 40,
            });
        } else setRoomViewpoint(viewpoints[wallPosition]);
        return;
    }
    const portraitRow = walls.every((wall) => wall.classList.contains("shorts-wall"));
    const bay = portraitRow
        ? Math.min(roomScroll.clientWidth * 0.84, roomScroll.clientHeight * 0.48, 400)
        : Math.max(250, Math.min(1120, roomScroll.clientWidth * 0.91));
    const leftCount = walls.filter((wall) => wall.dataset.surface === "left").length;
    focalLength = Math.min(960, roomScroll.clientWidth * 0.76);
    const setback = focalLength * 1.13;
    roomScroll.style.perspective = focalLength + "px";
    roomStrip.style.setProperty("--bay", bay + "px");
    roomStrip.style.setProperty("--floor-width", Math.max(3, walls.length - leftCount + 1) * bay + "px");
    roomStrip.style.setProperty("--floor-depth", Math.max(3, leftCount + 1) * bay + "px");
    viewpoints = walls.flatMap((wall, i) => {
        const left = wall.dataset.surface === "left";
        const x = left ? 0 : (i - leftCount + 0.5) * bay;
        const z = left ? (leftCount - i - 0.5) * bay : 0;
        const yaw = left ? 90 : 0;
        wall.style.transform = "translate3d(" + x + "px,0," + z + "px) rotateY(" + yaw + "deg)";
        return [...wall.querySelectorAll(".room-art")].map((art) => {
            const offset = art.offsetLeft + art.offsetWidth / 2 - wall.clientWidth / 2;
            return { x: x + (left ? setback : offset), z: z + (left ? -offset : setback), yaw };
        });
    });
    setRoomViewpoint(viewpoints[wallPosition]);
}
let measuredWidth = 0,
    measuredHeight = 0;
new ResizeObserver(() => {
    if (roomView.hidden) return;
    if (measuredWidth !== roomScroll.clientWidth || measuredHeight !== roomScroll.clientHeight) {
        measuredWidth = roomScroll.clientWidth;
        measuredHeight = roomScroll.clientHeight;
        layoutGallery();
    }
}).observe(roomScroll);
function updateRoomPosition() {
    const target = roomArtworks[wallPosition];
    for (const wall of roomStrip.children) wall.inert = !graphicOverview && !wall.contains(target);
    for (const art of roomArtworks) {
        art.inert = !graphicOverview && art !== target;
        art.classList.toggle("is-current", !graphicOverview && art === target);
    }
    if (typeof updateGallerySound === "function") updateGallerySound();
    roomCounter.textContent = graphicOverview
        ? "작품 " + roomArtworks.length + "점"
        : wallPosition + 1 + " / " + roomArtworks.length;
}
function scheduleRoomPosition() {
    requestAnimationFrame(updateRoomPosition);
}
function exhibitionRoute(hall) {
    const frames = screens.filter((frame) => frame.hall === hall);
    const surface = (frame) => (frame.freestanding ? "stand" : frame.back ? "back" : "left");
    // Walking to the right along the left wall leads into the back wall.
    frames.sort((a, b) => Number(a.back) - Number(b.back) || (a.back ? a.x - b.x : b.y - a.y));
    const route = frames.map((frame) => ({
        work: frame.work,
        surface: surface(frame),
        frameRatio: frame.w / frame.h,
    }));
    const mounted = new Set(frames.map((frame) => frame.work.slug));
    const remaining = hallWorks(hall).filter((work) => !mounted.has(work.slug));
    const continuation = route.at(-1)?.surface || "back";
    return route.concat(remaining.map((work) => ({ work, surface: continuation })));
}
function enterHall(hall, fromDoor = false, restore = false) {
    if (!hall) return;
    roomStrip.classList.remove("is-moving");
    if (roomView.hidden) roomOpener = document.activeElement;
    const embedded = document.documentElement.classList.contains("embedded-gallery");
    roomExit.textContent = fromDoor && !embedded ? "← 입구로 돌아가기" : "← 지도로 돌아가기";
    const destination = chapterDestination(hall.groups[0]);
    roomArchive.href = "index.html?chapter=" + destination.chapter + "#projects";
    roomArchive.textContent = destination.label + " 작품 목록";
    if (!restore) history.pushState({ galleryRoom: true, fromDoor }, "", "#room/" + galleryFinish(hall));
    roomHall = hall;
    const hallIndex = halls.indexOf(hall);
    previousHall.disabled = hallIndex === 0;
    nextHall.disabled = hallIndex === halls.length - 1;
    previousHall.textContent = hallIndex > 0 ? "이전 전시실 · " + halls[hallIndex - 1].name : "이전 전시실";
    nextHall.textContent = hallIndex < halls.length - 1 ? "다음 전시실 · " + halls[hallIndex + 1].name : "다음 전시실";
    roomView.dataset.finish = galleryFinish(hall);
    const finish = galleryFinishes[roomView.dataset.finish];
    for (const [surface, tones] of Object.entries(finish)) {
        if (!Array.isArray(tones)) continue;
        tones.forEach((color, index) => roomView.style.setProperty("--" + surface + "-" + index, color));
    }
    document.documentElement.classList.toggle(
        "room-no-scroll",
        hall.groups.includes("웹") || hall.groups.includes("미디어"),
    );
    setHoveredHall(null);
    roomView.hidden = false;
    document.body.classList.add("in-room");
    path = [];
    keys.clear();
    if (film) film.pause();
    playingScreen = null;
    stopRoomPreview();
    roomStrip.replaceChildren();
    roomTitle.replaceChildren(document.createTextNode(hall.en));
    const sub = document.createElement("small");
    sub.textContent = hall.name + " 전시실";
    roomTitle.append(sub);
    const list = exhibitionRoute(hall);
    // The graphic room keeps its corner-wall layout but, like every other room,
    // opens on the first work instead of a whole-room overview.
    const graphicRoom = hall.groups.includes("배너") && list.every((item) => item.frameRatio);
    graphicOverview = false;
    roomStrip.classList.toggle("graphic-room", graphicRoom);
    const surfaces = new Map();
    for (const { work, surface, frameRatio } of list) {
        const wall = surfaces.get(surface) || document.createElement("div");
        wall.className = "room-wall";
        wall.dataset.surface = surface;
        if (graphicRoom) surfaces.set(surface, wall);
        const isShort = work.slug.startsWith("short-");
        if (isShort) wall.classList.add("shorts-wall");
        const button = document.createElement("button");
        button.type = "button";
        button.className = "room-art";
        if (frameRatio && hall.groups.includes("배너")) {
            button.classList.add("graphic-frame");
            button.style.setProperty("--frame-ratio", frameRatio);
        }
        if (isShort) button.classList.add("is-short");
        button.dataset.slug = work.slug;
        button.dataset.type = work.kind;
        button.dataset.src = work.src || "";
        button.dataset.poster = work.poster || "";
        button.setAttribute(
            "aria-label",
            work.name + (work.kind === "website" ? " 사이트 새 탭에서 열기" : " 작품 열기"),
        );
        const frame = document.createElement("span");
        frame.className = "room-art-image";
        if (work.poster) {
            const img = document.createElement("img");
            img.src = work.poster;
            img.alt = "";
            img.loading = "lazy";
            frame.append(img);
        } else if (work.slug === "short-12") {
            const preview = document.createElement("video");
            preview.src = work.src;
            preview.muted = true;
            preview.playsInline = true;
            preview.preload = "metadata";
            preview.addEventListener("loadedmetadata", () => {
                preview.currentTime = Math.min(1, preview.duration / 3);
            });
            frame.append(preview);
        } else {
            const placeholder = document.createElement("span");
            placeholder.className = "room-placeholder";
            placeholder.textContent = work.name;
            frame.append(placeholder);
        }
        const label = document.createElement("span");
        label.className = "room-art-label";
        label.append(document.createTextNode(work.name));
        const detail = document.createElement("small");
        detail.textContent =
            work.slug === "site-1-2_Marshall"
                ? "상세 보기"
                : work.kind === "website"
                  ? "사이트 열기"
                  : work.kind === "video"
                    ? "영상 보기"
                    : "작품 보기";
        label.append(detail);
        button.append(frame, label);
        if (work.slug === "event") attachEventSlideshow(button, frame.querySelector("img"));
        if (work.kind === "video") {
            button.addEventListener("pointerenter", (event) => {
                if (event.pointerType === "mouse" && !roomDragging) startRoomPreview(button);
            });
            button.addEventListener("pointerleave", () => {
                if (roomPreview?.button === button) stopRoomPreview();
            });
            button.addEventListener("focus", () => startRoomPreview(button));
            button.addEventListener("blur", () => {
                if (roomPreview?.button === button) stopRoomPreview();
            });
        }
        button.addEventListener("click", (event) => {
            if (roomDragged) {
                event.preventDefault();
                roomDragged = false;
                return;
            }
            stopRoomPreview();
            openWork({ work });
        });
        wall.append(button);
        if (!wall.parentNode) roomStrip.append(wall);
    }
    roomArtworks = [...roomStrip.querySelectorAll(".room-art")];
    wallPosition = 0;
    roomStrip.style.setProperty("--accent", hall.light);
    updateRoomPosition();
    measuredWidth = roomScroll.clientWidth;
    measuredHeight = roomScroll.clientHeight;
    layoutGallery();
    roomView.focus({ preventScroll: true });
    scheduleRoomPosition();
}
function exitHall() {
    stopRoomPreview();
    roomView.hidden = true;
    document.documentElement.classList.remove("room-no-scroll");
    document.body.classList.remove("in-room");
    roomHall = null;
    focusHall(null);
    if (roomOpener && roomOpener.isConnected) roomOpener.focus({ preventScroll: true });
}
function returnFromHall() {
    if (history.state?.galleryRoom) history.back();
    else {
        history.replaceState(null, "", "#experience");
        exitHall();
    }
}
roomExit.onclick = returnFromHall;
function changeHall(direction) {
    const hall = halls[halls.indexOf(roomHall) + direction];
    if (!hall) return;
    history.replaceState({ galleryRoom: true, fromDoor: false }, "", "#room/" + galleryFinish(hall));
    enterHall(hall, false, true);
    const focusTarget = direction > 0 ? nextHall : previousHall;
    (focusTarget.disabled ? roomExit : focusTarget).focus({ preventScroll: true });
}
previousHall.onclick = () => changeHall(-1);
nextHall.onclick = () => changeHall(1);
function restoreRoomRoute() {
    const hall = halls.find((item) => location.hash === "#room/" + galleryFinish(item));
    if (hall && hall !== roomHall) enterHall(hall, history.state?.fromDoor ?? true, true);
    else if (!hall && roomHall && !location.hash.startsWith("#work/")) exitHall();
}
window.addEventListener("hashchange", restoreRoomRoute);
restoreRoomRoute();
function showRoomWall(index) {
    stopRoomPreview();
    const next = Math.max(0, Math.min(roomArtworks.length - 1, index));
    if (next === wallPosition && !graphicOverview) return;
    graphicOverview = false;
    wallPosition = next;
    roomStrip.classList.add("is-moving");
    setRoomViewpoint(viewpoints[next]);
}
function alignRoomWork(slug) {
    const index = roomArtworks.findIndex((art) => art.dataset.slug === slug);
    if (index >= 0) showRoomWall(index);
}
function moveRoom(direction) {
    showRoomWall(graphicOverview ? (direction > 0 ? 0 : roomArtworks.length - 1) : wallPosition + direction);
}
roomView.querySelector(".room-left").onclick = () => moveRoom(-1);
roomView.querySelector(".room-right").onclick = () => moveRoom(1);

bindArtworkWheel(roomScroll, moveRoom, () => !dialog.open);
roomScroll.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    roomDragging = { id: event.pointerId, x: event.clientX };
    roomDragged = false;
});
window.addEventListener("pointermove", (event) => {
    if (roomDragging?.id !== event.pointerId) return;
    const distance = roomDragging.x - event.clientX;
    if (Math.abs(distance) < 6 && !roomDragged) return;
    if (!roomDragged) {
        stopRoomPreview();
        roomScroll.setPointerCapture(event.pointerId);
        roomScroll.classList.add("is-dragging");
    }
    roomDragged = true;
});
function finishRoomDrag(event) {
    if (roomDragging?.id !== event.pointerId) return;
    const distance = roomDragging.x - event.clientX;
    roomDragging = null;
    roomScroll.classList.remove("is-dragging");
    if (roomDragged) {
        if (event.type !== "pointercancel" && Math.abs(distance) >= 32) moveRoom(Math.sign(distance));
        setTimeout(() => {
            roomDragged = false;
        }, 0);
    }
}
window.addEventListener("pointerup", finishRoomDrag);
window.addEventListener("pointercancel", finishRoomDrag);
roomView.addEventListener("keydown", (event) => {
    if (dialog.open) return;
    if (event.key === "Escape") {
        event.preventDefault();
        returnFromHall();
    } else if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
        event.preventDefault();
        moveRoom(event.key === "ArrowRight" ? 1 : -1);
    } else if (event.key === "Tab") {
        const controls = [
            roomExit,
            ...roomStrip.querySelectorAll(".room-art"),
            ...hallNavigation.querySelectorAll("button:not(:disabled)"),
            roomArchive,
            ...roomView.querySelectorAll(".room-move"),
        ];
        const first = controls[0],
            last = controls[controls.length - 1];
        if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
        }
    }
});
new MutationObserver(() => {
    if (dialog.open) stopRoomPreview();
    else if (!roomView.hidden) scheduleRoomPosition();
}).observe(dialog, { attributes: true, attributeFilter: ["open"] });
document.addEventListener("visibilitychange", () => {
    if (document.hidden) stopRoomPreview();
    else if (!roomView.hidden) scheduleRoomPosition();
});
