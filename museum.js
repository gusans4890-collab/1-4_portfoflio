// Cutaway exhibition model. World units are metres; screens, hit testing and
// walking routes all use the same floor coordinates.
const canvas = document.querySelector("#gallery"),
    pen = canvas.getContext("2d");
const halls = [
    {
        name: "이미지·디자인",
        en: "GRAPHIC STUDIO",
        x: 0,
        y: 0,
        groups: ["일러스트", "아트웍", "배너", "이벤트"],
        light: "#8bc9d6",
        bench: [7.38, 4.28],
    },
    { name: "웹사이트", en: "WEB GALLERY", x: 9, y: 0, groups: ["웹"], light: "#63cc7e", bench: [7.38, 3.98] },
    { name: "모션", en: "MOTION HALL", x: 0, y: 7, groups: ["모션"], light: "#d6bad0", bench: [6.18, 5.38] },
    { name: "미디어", en: "MEDIA CHAMBER", x: 9, y: 7, groups: ["미디어"], light: "#e7a66f", bench: [6.18, 5.38] },
];
const width = 8,
    depth = 6,
    screens = [],
    pictures = new Map(),
    hits = [],
    labels = [];
const galleryFinishes = {
    // Travertine and plaster for the paper/web rooms, smoked stone for the screening rooms.
    paper: {
        wall: ["#d6cfc2", "#f0ebe1", "#d9d2c5"],
        floor: ["#b3a893", "#d2c8b4", "#a59a86"],
        ink: "#2b2620",
        light: true,
    },
    web: {
        wall: ["#d2cdc4", "#ebe7df", "#d4cfc6"],
        floor: ["#a8a092", "#c7bfb0", "#9b9385"],
        ink: "#2b2620",
        light: true,
    },
    cinema: {
        wall: ["#221f1c", "#33302b", "#201e1b"],
        floor: ["#1d1b18", "#38332c", "#1a1815"],
        ink: "#ece6da",
        light: false,
    },
    media: {
        wall: ["#26221e", "#38332c", "#24201c"],
        floor: ["#201d19", "#3b352d", "#1d1a17"],
        ink: "#ece6da",
        light: false,
    },
};
const BRASS = "#b8976a";
function galleryFinish(hall) {
    if (hall.groups.includes("웹")) return "web";
    if (hall.groups.includes("모션")) return "cinema";
    if (hall.groups.includes("미디어")) return "media";
    return "paper";
}
const junction = { x: 8.5, y: 6.5 };
const entrances = new Map([
    [halls[0], { x: junction.x, y: 3.2 }],
    [halls[1], { x: 13, y: junction.y }],
    [halls[2], { x: 4, y: junction.y }],
    [halls[3], { x: junction.x, y: 10.3 }],
]);
const initialMapView = {
    angle: (48.5 * Math.PI) / 180,
    pitch: (28 * Math.PI) / 180,
    camera: { ...junction, zoom: 1 },
    visitor: { x: junction.x, y: 12.55 },
};
const visitor = { ...initialMapView.visitor },
    camera = { ...initialMapView.camera },
    keys = new Set();
const overviewCamera = { ...camera };
let pitch = initialMapView.pitch;
let active = null,
    angle = initialMapView.angle,
    scale = 1,
    cx = 0,
    cy = 0,
    cw = 0,
    ch = 0,
    path = [],
    last = 0,
    raf = 0,
    press = null,
    step = 0,
    facing = 1,
    walking = false;
let destination = null,
    pendingRoom = null,
    arrivalTime = null,
    approachSpeed = 15,
    hoveredHall = null;
const film = document.createElement("video");
film.muted = true;
film.loop = true;
film.playsInline = true;
film.preload = "none";
let playingScreen = null;
const websiteWorks = projects.map((project) => ({
    slug: "site-" + project.id,
    kind: "website",
    name: project.title,
    poster: project.image,
    url: project.url,
}));
function hallWorks(hall) {
    const items = works.filter((work) => hall.groups.includes(work.room) && work.slug !== "marshall");
    return hall.groups.includes("웹") ? [...websiteWorks, ...items] : items;
}
function prepareScreens() {
    for (const hall of halls) {
        const matching = hallWorks(hall).filter((w) => w.poster || w.slug === "short-12");
        const freestanding = hall.x > 0 && hall.y > 0;
        const corner = hall.x === 0 && hall.y === 0;
        const items = matching.slice(0, corner ? 6 : freestanding ? 5 : hall.y === 0 ? 3 : 4);
        if (corner) {
            // The left wall is visited from its highest y coordinate toward the corner.
            const series = ["banner3", "banner2", "banner1"];
            const placement = (work) => (series.includes(work.slug) ? series.indexOf(work.slug) + 1 : 0);
            items.sort((a, b) => placement(a) - placement(b));
        }
        items.forEach((work, index) => {
            const back = freestanding || (hall.y === 0 && (!corner || index < 3));
            const count = corner ? (back ? Math.min(items.length, 3) : items.length - 3) : items.length;
            const slot = corner && !back ? index - 3 : index;
            const span = (back ? width : depth) - 0.7;
            const along = 0.35 + (span * (slot + 0.5)) / count;
            const x = hall.x + (back ? along : 0.16);
            const y = hall.y + (back ? (freestanding ? 0.7 : 0.16) : along);
            const w = Math.min((span / count) * 0.89, freestanding ? 1.1 : 2.45);
            const h = freestanding ? 1.6 : Math.min(1.72, w * 1.14);
            const s = {
                hall,
                work,
                back,
                x,
                y,
                w,
                h,
                freestanding,
                z: freestanding ? 0.12 : 0.6,
                stand: { x: x + (back ? 0 : 0.84), y: y + (back ? 0.84 : 0) },
            };
            screens.push(s);
            if (work.poster) {
                const img = new Image();
                img.onload = () => {
                    pictures.set(work.slug, img);
                    wake();
                };
                img.src = work.poster;
            } else if (work.slug === "short-12") {
                const preview = document.createElement("video");
                preview.muted = true;
                preview.preload = "auto";
                preview.src = work.src;
                preview.addEventListener("loadedmetadata", () => {
                    preview.currentTime = Math.min(1, preview.duration / 3);
                });
                preview.addEventListener(
                    "seeked",
                    () => {
                        pictures.set(work.slug, preview);
                        wake();
                    },
                    { once: true },
                );
            }
        });
    }
}
const quietMap = matchMedia("(prefers-reduced-motion: reduce)");
let drawingHeight = 0;
function hallHeight(hall) {
    if (quietMap.matches) return 0;
    // Keep neighboring rims level in the two axis-aligned views.
    const fromAxis = Math.min(angle, Math.PI / 2 - angle);
    const t = Math.min(1, fromAxis / ((4 * Math.PI) / 180));
    return (hall?.hoverLevel || 0) * 0.16 * t * t * (3 - 2 * t);
}
function drawAtHall(hall, drawPart) {
    drawingHeight = hallHeight(hall);
    drawPart(hall);
    drawingHeight = 0;
}
const view = (x, y, z = 0) => {
    z += drawingHeight;
    const dx = x - camera.x,
        dy = y - camera.y,
        c = Math.cos(angle),
        s = Math.sin(angle);
    return [cx + scale * (dx * c - dy * s), cy + scale * ((dx * s + dy * c) * Math.sin(pitch) - z * Math.cos(pitch))];
};
function poly(points, fill, line) {
    pen.beginPath();
    points.forEach(([x, y], i) => (i ? pen.lineTo(x, y) : pen.moveTo(x, y)));
    pen.closePath();
    pen.fillStyle = fill;
    pen.fill();
    if (line) {
        pen.strokeStyle = line;
        pen.lineWidth = 0.7;
        pen.stroke();
    }
}
function face(pts, color, edge) {
    poly(
        pts.map((p) => view(...p)),
        color,
        edge,
    );
}
function box(x, y, z, w, d, h, top, front, side) {
    face(
        [
            [x, y + d, z],
            [x + w, y + d, z],
            [x + w, y + d, z + h],
            [x, y + d, z + h],
        ],
        front,
    );
    face(
        [
            [x + w, y, z],
            [x + w, y + d, z],
            [x + w, y + d, z + h],
            [x + w, y, z + h],
        ],
        side,
    );
    face(
        [
            [x, y, z + h],
            [x + w, y, z + h],
            [x + w, y + d, z + h],
            [x, y + d, z + h],
        ],
        top,
    );
}
function glow(x, y, r, color) {
    const g = pen.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, "transparent");
    pen.fillStyle = g;
    pen.fillRect(x - r, y - r, 2 * r, 2 * r);
}
function wall(h, back) {
    const x = h.x,
        y = h.y,
        H = 2.55;
    const thickness = 0.13;
    const joined = h.x === 0 && h.y === 0;
    const start = joined ? thickness : 0;
    const length = (back ? width : depth) - start;
    const origin = view(x + (back ? start : thickness), y + (back ? thickness : start), 0);
    const along = view(x + (back ? start + 1 : thickness), y + (back ? thickness : start + 1), 0);
    const up = view(x + (back ? start : thickness), y + (back ? thickness : start), 1);
    pen.save();
    pen.transform(along[0] - origin[0], along[1] - origin[1], up[0] - origin[0], up[1] - origin[1], ...origin);
    const paint = pen.createLinearGradient(0, H, 0, 0);
    const finish = galleryFinishes[galleryFinish(h)];
    paint.addColorStop(0, finish.wall[0]);
    paint.addColorStop(0.44, finish.wall[1]);
    paint.addColorStop(1, finish.wall[2]);
    pen.fillStyle = paint;
    pen.fillRect(0, 0, length, H);
    const light = pen.createLinearGradient(0, H, 0, 0);
    light.addColorStop(0, "#fff9e355");
    light.addColorStop(0.32, "#fff8e81c");
    light.addColorStop(1, "#1717132b");
    pen.fillStyle = light;
    pen.fillRect(0, 0, length, H);
    if (!back) {
        pen.fillStyle = "#13121317";
        pen.fillRect(0, 0, length, H);
    }
    pen.fillStyle = "#16140f";
    pen.fillRect(0, H - 0.06, length, 0.06);
    // A shadow-gap reveal and a fine brass line under the cornice.
    pen.fillStyle = "#00000022";
    pen.fillRect(0, 0, length, 0.05);
    pen.fillStyle = BRASS + "88";
    pen.fillRect(0, 0.05, length, 0.012);
    if (joined) {
        const shade = pen.createLinearGradient(0, 0, 0.48, 0);
        shade.addColorStop(0, "#25262230");
        shade.addColorStop(1, "#25262200");
        pen.fillStyle = shade;
        pen.fillRect(0, 0, 0.48, H);
    }
    pen.restore();
    const w = back ? width : thickness;
    const d = back ? thickness : depth;
    const capStart = !back && joined ? thickness : 0;
    face(
        [
            [x, y + capStart, H],
            [x + w, y + capStart, H],
            [x + w, y + d, H],
            [x, y + d, H],
        ],
        "#8a7150",
    );
    const endX = x + w,
        endY = y + d;
    const edgeX = back ? endX : x,
        edgeY = back ? y : endY;
    face(
        [
            [edgeX, edgeY, 0],
            [endX, endY, 0],
            [endX, endY, H],
            [edgeX, edgeY, H],
        ],
        "#1a1815",
    );
    if (back) return;
    const foot = view(x + 0.14, y + depth - 0.1, 0.12);
    const top = view(x + 0.14, y + depth - 0.1, H - 0.12);
    pen.save();
    pen.strokeStyle = BRASS;
    pen.shadowColor = "#e7cf9f";
    pen.shadowBlur = (h.hoverLevel || 0) * scale * 0.2;
    pen.lineWidth = Math.max(0.8, scale * 0.025);
    pen.beginPath();
    pen.moveTo(...foot);
    pen.lineTo(...top);
    pen.stroke();
    pen.restore();
}
function screen(s) {
    const { back, x, y, z, w, h, work } = s;
    if (s.freestanding) box(x - w / 2 - 0.05, y - 0.1, 0, w + 0.1, 0.08, z + h + 0.05, "#8a7150", "#15130f", "#100f0c");
    const corners = [
        [-0.5, 1],
        [0.5, 1],
        [0.5, 0],
        [-0.5, 0],
    ].map(([u, v]) => view(x + (back ? w * u : 0), y + (back ? 0 : -w * u), z + h * v));
    const [a, b, , d] = corners;
    const image = playingScreen === s && film.readyState >= 2 ? film : pictures.get(work.slug);
    pen.save();
    pen.transform(b[0] - a[0], b[1] - a[1], d[0] - a[0], d[1] - a[1], a[0], a[1]);
    // soft cast shadow on the wall, then a slim gilt-edged black frame
    pen.fillStyle = "#0000001f";
    pen.fillRect(0.02, -0.06, 1.04, 1.06);
    pen.fillStyle = "#0b0a08";
    pen.fillRect(-0.03, -0.035, 1.06, 1.07);
    pen.fillStyle = BRASS + "aa";
    pen.fillRect(-0.03, 1.025, 1.06, 0.01);
    // A recessed diffuser follows the frame even when the camera rotates.
    const strip = pen.createLinearGradient(0, 1.038, 0, 1);
    strip.addColorStop(0, "#fff2d800");
    strip.addColorStop(0.28, "#fff2d8dc");
    strip.addColorStop(0.52, "#f4d4a36b");
    strip.addColorStop(1, "#f4d4a300");
    pen.fillStyle = strip;
    pen.fillRect(0.1, 1, 0.8, 0.038);
    pen.fillStyle = "#262521";
    pen.fillRect(0, 0, 1, 1);
    if (image) {
        const iw = image.videoWidth || image.naturalWidth,
            ih = image.videoHeight || image.naturalHeight;
        const ratio = iw / ih / (w / h);
        const dw = Math.min(1, ratio),
            dh = Math.min(1, 1 / ratio);
        pen.fillStyle = "#101010";
        pen.fillRect(0, 0, 1, 1);
        pen.drawImage(image, (1 - dw) / 2, (1 - dh) / 2, dw, dh);
    } else {
        pen.fillStyle = "#e7e2d8";
        pen.font = ".22px sans-serif";
        pen.fillText(work.name, 0.08, 0.56, 0.84);
    }
    pen.restore();
    hits.push({ s, corners });
}
function floor(h) {
    const near = view(h.x, h.y),
        far = view(h.x + width, h.y + depth);
    const stone = pen.createLinearGradient(...near, ...far);
    const tones = galleryFinishes[galleryFinish(h)].floor;
    stone.addColorStop(0, tones[0]);
    stone.addColorStop(0.5, tones[1]);
    stone.addColorStop(1, tones[2]);
    box(h.x, h.y, -0.28, width, depth, 0.28, stone, "#191714", "#12110e");
    const brightness = h.hoverLevel || 0;
    const floorTint = "#e2c999";
    if (brightness > 0) {
        pen.save();
        pen.strokeStyle = floorTint;
        pen.shadowColor = floorTint;
        pen.shadowBlur = scale * 0.06;
        pen.lineJoin = "round";
        pen.beginPath();
        pen.moveTo(...view(h.x, h.y + depth, -0.26));
        pen.lineTo(...view(h.x + width, h.y + depth, -0.26));
        pen.lineTo(...view(h.x + width, h.y, -0.26));
        pen.globalAlpha = brightness * 0.48;
        pen.lineWidth = Math.max(0.8, scale * 0.027);
        pen.stroke();
        pen.restore();
    }
    pen.save();
    const corners = [
        [0, 0],
        [width, 0],
        [width, depth],
        [0, depth],
    ];
    pen.beginPath();
    corners.forEach(([dx, dy], i) => {
        const point = view(h.x + dx, h.y + dy);
        if (i) pen.lineTo(...point);
        else pen.moveTo(...point);
    });
    pen.closePath();
    pen.strokeStyle = BRASS + "40";
    pen.lineWidth = Math.max(0.6, scale * 0.01);
    pen.stroke();
    pen.restore();
    // Paint light and contact shadows in floor coordinates so they follow the camera.
    const along = view(h.x + 1, h.y);
    const across = view(h.x, h.y + 1);
    pen.save();
    pen.transform(along[0] - near[0], along[1] - near[1], across[0] - near[0], across[1] - near[1], ...near);
    // Large-format stone slabs: a few hairline joints instead of a tile grid.
    const finish = galleryFinishes[galleryFinish(h)];
    pen.fillStyle = finish.light ? "#5a4c3a14" : "#00000030";
    for (let x = 2; x < width; x += 2) pen.fillRect(x, 0, 0.008, depth);
    for (let y = 3; y < depth; y += 3) pen.fillRect(0, y, width, 0.008);
    // Gallery lighting: warm pools in front of the hung walls and a polished sheen.
    const pool = pen.createRadialGradient(width * 0.45, 0.4, 0, width * 0.45, 0.4, width * 0.75);
    pool.addColorStop(0, finish.light ? "#fff6e035" : "#f3d9a524");
    pool.addColorStop(1, "#fff6e000");
    pen.fillStyle = pool;
    pen.fillRect(0, 0, width, depth);
    const sheen = pen.createLinearGradient(0, depth, width, 0);
    sheen.addColorStop(0, "#ffffff00");
    sheen.addColorStop(0.55, finish.light ? "#ffffff1c" : "#ffffff0d");
    sheen.addColorStop(0.62, "#ffffff00");
    pen.fillStyle = sheen;
    pen.fillRect(0, 0, width, depth);
    for (const back of [true, false]) {
        if (back ? h.y !== 0 : h.x !== 0) continue;
        const fade = pen.createLinearGradient(0, 0, back ? 0 : 0.85, back ? 0.85 : 0);
        fade.addColorStop(0, "#090908c4");
        fade.addColorStop(0.45, "#09090845");
        fade.addColorStop(1, "#09090800");
        pen.fillStyle = fade;
        pen.fillRect(0, 0, back ? width : 0.85, back ? 0.85 : depth);
    }
    pen.restore();
}
// The visitor is a quiet "you are here" marker: a lit disc on the floor with a slim beacon.
function avatar() {
    const [x, y] = view(visitor.x, visitor.y, -0.26);
    const [, top] = view(visitor.x, visitor.y, 0.55);
    const k = scale / 40;
    const pulse = walking ? 0.5 + 0.5 * Math.sin(step * 0.8) : 0;
    pen.save();
    const halo = pen.createRadialGradient(x, y, 0, x, y, 16 * k);
    halo.addColorStop(0, "#f0d9a866");
    halo.addColorStop(1, "#f0d9a800");
    pen.fillStyle = halo;
    pen.beginPath();
    pen.ellipse(x, y, 16 * k, 16 * k * Math.sin(pitch), 0, 0, 7);
    pen.fill();
    pen.strokeStyle = BRASS;
    pen.lineWidth = Math.max(0.8, 0.9 * k);
    pen.beginPath();
    pen.ellipse(x, y, (7 + pulse * 2) * k, (7 + pulse * 2) * k * Math.sin(pitch), 0, 0, 7);
    pen.stroke();
    const beam = pen.createLinearGradient(x, top, x, y);
    beam.addColorStop(0, "#f4e6c800");
    beam.addColorStop(1, "#f4e6c8cc");
    pen.strokeStyle = beam;
    pen.lineWidth = Math.max(1, 1.4 * k);
    pen.beginPath();
    pen.moveTo(x, y);
    pen.lineTo(x, top);
    pen.stroke();
    pen.fillStyle = "#f6efe2";
    pen.beginPath();
    pen.arc(x, top, Math.max(2, 2.6 * k), 0, 7);
    pen.fill();
    pen.restore();
}
function drawBench(x, y, across) {
    function part(along, inset, z, length, breadth, height, colors) {
        box(
            x + (across ? along : inset),
            y + (across ? inset : along),
            z,
            across ? length : breadth,
            across ? breadth : length,
            height,
            ...colors,
        );
    }
    // A single monolithic stone bench on a recessed plinth.
    part(0.08, 0.06, 0, 1.34, 0.3, 0.3, ["#0f0e0c", "#0d0c0a", "#0b0a09"]);
    part(0, 0, 0.3, 1.5, 0.42, 0.09, ["#3a352e", "#211e1a", "#1a1815"]);
}
function sign(h) {
    // Reserve a strip beside both aisles for the projected walking figure.
    const aisleMargin = 1.75;
    const outerMargin = 0.16;
    const innerWidth = width - aisleMargin - outerMargin;
    const innerDepth = depth - aisleMargin - outerMargin;
    const centerX = h.x + (h.x === 0 ? outerMargin : aisleMargin) + innerWidth / 2;
    const centerY = h.y + (h.y === 0 ? outerMargin : aisleMargin) + innerDepth / 2;
    const [x, y] = view(centerX, centerY);
    const small = cw < 650;
    const titleSize = small ? 17 : 27;
    const height = small ? 40 : 60;
    const en = h.en.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
    const serif = '"Cormorant Garamond", "Noto Serif KR", Georgia, serif';
    pen.save();
    pen.font = "italic 300 " + titleSize + "px " + serif;
    const naturalWidth = Math.ceil(pen.measureText(en).width) + 16;
    // Invert the floor projection to keep all four plaque corners inside this hall.
    const halfX = (innerWidth * scale) / 2,
        halfY = (innerDepth * scale) / 2;
    const c = Math.cos(angle),
        s = Math.sin(angle);
    const fit = Math.min(
        1,
        halfX / ((naturalWidth * c) / 2 + (height * s) / (2 * Math.sin(pitch))),
        halfY / ((naturalWidth * s) / 2 + (height * c) / (2 * Math.sin(pitch))),
    );
    const w = naturalWidth;
    pen.translate(x, y);
    pen.scale(fit, fit);
    pen.translate(-x, -y);
    // Typographic floor inscription: serif title, hairline, letter-spaced Korean name.
    const finish = galleryFinishes[galleryFinish(h)];
    const hot = h === hoveredHall;
    const lift = (h.hoverLevel || 0) * 3;
    pen.textAlign = "center";
    pen.textBaseline = "alphabetic";
    pen.fillStyle = hot ? (finish.light ? "#7a5c32" : "#e2c48f") : finish.ink;
    pen.globalAlpha = 0.92;
    pen.fillText(en, x, y - 4 - lift);
    pen.globalAlpha = 1;
    const rule = (small ? 18 : 28) * (1 + (h.hoverLevel || 0) * 0.8);
    pen.fillStyle = BRASS;
    pen.fillRect(x - rule / 2, y + 2 - lift, rule, 1);
    pen.font = "400 " + (small ? 9 : 11) + 'px "Pretendard", "Noto Serif KR", sans-serif';
    if ("letterSpacing" in pen) pen.letterSpacing = small ? "2px" : "3px";
    pen.fillStyle = finish.light ? "#6d6253" : "#a49b8c";
    pen.fillText(h.name, x, y + (small ? 15 : 20) - lift);
    if ("letterSpacing" in pen) pen.letterSpacing = "0px";
    pen.restore();
    labels.push({ x, y, w: w * fit, height: height * fit, hall: h });
}
function draw() {
    cw = canvas.clientWidth;
    ch = canvas.clientHeight;
    if (!cw || !ch) return;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(cw * dpr) || canvas.height !== Math.round(ch * dpr)) {
        canvas.width = Math.round(cw * dpr);
        canvas.height = Math.round(ch * dpr);
    }
    pen.setTransform(dpr, 0, 0, dpr, 0, 0);
    const background = pen.createRadialGradient(cw * 0.54, ch * 0.48, 0, cw * 0.54, ch * 0.48, Math.max(cw, ch) * 0.72);
    background.addColorStop(0, "#221f1b");
    background.addColorStop(0.55, "#13120f");
    background.addColorStop(1, "#0b0a08");
    pen.fillStyle = background;
    pen.fillRect(0, 0, cw, ch);
    const floorWidth = 17 * Math.cos(angle) + 13 * Math.sin(angle);
    const floorSpan = 17 * Math.sin(angle) + 13 * Math.cos(angle);
    const projectedHeight = floorSpan * Math.sin(pitch) + 3.1 * Math.cos(pitch);
    scale = Math.min((cw * (cw < 650 ? 0.88 : 0.512)) / floorWidth, (ch * 0.88) / projectedHeight) * camera.zoom;
    cx = cw * (cw < 650 ? 0.5 : 0.548);
    cy = ch * 0.5 + scale * Math.cos(pitch) * 1.04 + Math.min(9, ch * 0.012);
    glow(cx, cy + scale * 3, Math.max(cw, ch) * 0.31, "#00000078");
    hits.length = 0;
    labels.length = 0;
    box(0, 0, -0.48, 17, 13, 0.21, "#1c1a16", "#100f0d", "#0c0b09");
    drawAisles();
    halls.forEach((h) => drawAtHall(h, floor));
    const objects = [];
    const add = (x, y, hall, fn) => objects.push({ hall, d: x * Math.sin(angle) + y * Math.cos(angle), fn });
    for (const h of halls) {
        // A wall and its mounted works share draw order, so rear rooms occlude correctly.
        add(h.x + 0.03, h.y + 0.02, h, () => {
            if (h.y === 0) wall(h, true);
            if (h.x === 0) wall(h, false);
        });
        const bx = h.x + h.bench[0],
            by = h.y + h.bench[1];
        const across = h.y > 0;
        add(bx + (across ? 0.75 : 0.21), by + (across ? 0.21 : 0.75), h, () => drawBench(bx, by, across));
        for (const frame of screens.filter((s) => s.hall === h)) add(frame.x, frame.y, h, () => screen(frame));
    }
    if (destination) {
        const p = view(destination.x, destination.y, -0.26);
        pen.strokeStyle = BRASS;
        pen.lineWidth = 1;
        pen.beginPath();
        pen.ellipse(...p, scale * 0.17, scale * 0.17 * Math.sin(pitch), 0, 0, 7);
        pen.stroke();
    }
    const underVisitor = halls.find(
        (h) => visitor.x >= h.x && visitor.x <= h.x + width && visitor.y >= h.y && visitor.y <= h.y + depth,
    );
    add(visitor.x, visitor.y, underVisitor, avatar);
    objects.sort((a, b) => a.d - b.d).forEach((o) => drawAtHall(o.hall, o.fn));
    if (!active) halls.forEach((h) => drawAtHall(h, sign));
}
function allowed(x, y) {
    const horizontal = Math.abs(y - junction.y) <= 0.17 && x >= 0.3 && x <= 16.7;
    const vertical = Math.abs(x - junction.x) <= 0.17 && y >= 0.3 && y <= 12.7;
    return horizontal || vertical;
}
function aislePoint(x, y) {
    return Math.abs(y - junction.y) <= Math.abs(x - junction.x)
        ? { x: Math.max(0.3, Math.min(16.7, x)), y: junction.y }
        : { x: junction.x, y: Math.max(0.3, Math.min(12.7, y)) };
}
function route(x, y) {
    const start = aislePoint(visitor.x, visitor.y);
    const end = aislePoint(x, y);
    const points = [start];
    if (start.x !== end.x && start.y !== end.y) points.push(junction);
    points.push(end);
    return points.filter((p, i) => {
        const prev = i ? points[i - 1] : visitor;
        return Math.hypot(p.x - prev.x, p.y - prev.y) > 0.001;
    });
}
function drawAisles() {
    pen.save();
    pen.strokeStyle = BRASS + "55";
    pen.lineWidth = Math.max(0.6, scale * 0.012);
    pen.setLineDash([scale * 0.12, scale * 0.12]);
    pen.beginPath();
    pen.moveTo(...view(0.3, junction.y, -0.26));
    pen.lineTo(...view(16.7, junction.y, -0.26));
    pen.moveTo(...view(junction.x, 0.3, -0.26));
    pen.lineTo(...view(junction.x, 12.7, -0.26));
    pen.stroke();
    pen.restore();
}
function walk(x, y) {
    if (pendingRoom) focusHall(null);
    path = route(x, y);
    destination = path.at(-1) || null;
    wake();
}
function focusHall(h, slug = null) {
    arrivalTime = null;
    keys.clear();
    active = h;
    if (h) setHoveredHall(null);
    pendingRoom = null;
    path = [];
    destination = null;
    document.querySelector("#viewTitle").textContent = h ? h.en + "　/　" + h.name : "장현문 디자인 미술관";
    document
        .querySelectorAll("#overview, .scene-links button")
        .forEach((b, i) => b.setAttribute("aria-pressed", String(i === halls.indexOf(h) + 1)));
    if (h) {
        const entry = entrances.get(h);
        walk(entry.x, entry.y);
        let previous = visitor;
        const distance = path.reduce((total, point) => {
            const segment = Math.hypot(point.x - previous.x, point.y - previous.y);
            previous = point;
            return total + segment;
        }, 0);
        approachSpeed = Math.min(15, distance / 0.72);
        pendingRoom = () => {
            pendingRoom = null;
            enterHall(h);
            if (slug) alignRoomWork(slug);
        };
    }
    wake();
}
function openWork(s) {
    if (pendingRoom) focusHall(null);
    path = [];
    destination = null;
    if (s.work.slug === "site-1-2_Marshall") {
        history.pushState({ museumDetail: true }, "", "#work/marshall");
        showRoute();
        return;
    }
    if (s.work.kind === "website") {
        window.open(s.work.url, "_blank", "noopener");
        return;
    }
    history.pushState({ museumDetail: true }, "", "#work/" + s.work.slug);
    showRoute();
    wake();
}
function closest() {
    return screens.reduce((best, s) =>
        Math.hypot(visitor.x - s.stand.x, visitor.y - s.stand.y) <
        Math.hypot(visitor.x - best.stand.x, visitor.y - best.stand.y)
            ? s
            : best,
    );
}
function preview() {
    const s = closest();
    const next =
        !dialog.open &&
        !document.hidden &&
        s.work.kind === "video" &&
        s.work.poster &&
        Math.hypot(visitor.x - s.stand.x, visitor.y - s.stand.y) < 2
            ? s
            : null;
    if (next === playingScreen) return;
    film.pause();
    playingScreen = next;
    if (next) {
        film.src = next.work.src;
        film.play().catch(() => {});
    }
}
function tick(now) {
    raf = 0;
    const dt = Math.min(0.055, (now - last) / 1000);
    last = now;
    const previous = { ...visitor };
    let moving = false;
    if (keys.size) {
        let x = 0,
            y = 0;
        for (const k of keys) {
            if (["w", "ArrowUp"].includes(k)) y--;
            if (["s", "ArrowDown"].includes(k)) y++;
            if (["a", "ArrowLeft"].includes(k)) x--;
            if (["d", "ArrowRight"].includes(k)) x++;
        }
        const n = Math.hypot(x, y) || 1,
            dx = ((x * Math.cos(angle) + y * Math.sin(angle)) * dt * 4) / n,
            dy = ((-x * Math.sin(angle) + y * Math.cos(angle)) * dt * 4) / n;
        if (allowed(visitor.x + dx, visitor.y)) visitor.x += dx;
        if (allowed(visitor.x, visitor.y + dy)) visitor.y += dy;
        moving = true;
    } else if (path.length) {
        let budget = dt * (pendingRoom ? approachSpeed : 7);
        while (path.length && budget > 0) {
            const p = path[0],
                dx = p.x - visitor.x,
                dy = p.y - visitor.y;
            const length = Math.hypot(dx, dy);
            if (length <= budget) {
                Object.assign(visitor, p);
                path.shift();
                budget -= length;
            } else {
                visitor.x += (dx * budget) / length;
                visitor.y += (dy * budget) / length;
                budget = 0;
            }
        }
        moving = true;
        if (!path.length) destination = null;
    }
    walking = moving && !quietMap.matches;
    if (moving) {
        step += dt * (pendingRoom ? 22 : 14);
        const horizontal = (visitor.x - previous.x) * Math.cos(angle) - (visitor.y - previous.y) * Math.sin(angle);
        if (Math.abs(horizontal) > 0.002) facing = Math.sign(horizontal);
    }
    if (pendingRoom && !path.length) {
        walking = false;
        if (arrivalTime === null) arrivalTime = now;
        if (now - arrivalTime >= 240) pendingRoom();
    }
    const target =
        pendingRoom && quietMap.matches
            ? overviewCamera
            : pendingRoom
              ? { x: (visitor.x + 8.5) / 2, y: (visitor.y + 6.5) / 2, zoom: 1.08 }
              : active
                ? { x: active.x + 4, y: active.y + 3, zoom: cw < 650 ? 1.9 : 1.78 }
                : overviewCamera;
    let anim = false;
    for (const k of ["x", "y", "zoom"]) {
        const diff = target[k] - camera[k];
        if (Math.abs(diff) > 0.002) {
            camera[k] += diff * Math.min(1, dt * 7);
            anim = true;
        } else camera[k] = target[k];
    }
    let hoverChanging = false;
    for (const hall of halls) {
        const goal = hall === hoveredHall ? 1 : 0;
        const current = hall.hoverLevel || 0;
        const next = quietMap.matches ? goal : current + (goal - current) * Math.min(1, dt * 13);
        hall.hoverLevel = Math.abs(goal - next) < 0.005 ? goal : next;
        if (hall.hoverLevel !== goal) hoverChanging = true;
    }
    if (!document.body.classList.contains("in-room")) preview();
    draw();
    if (typeof updateGallerySound === "function") updateGallerySound();
    if (keys.size || path.length || pendingRoom || anim || hoverChanging) wake();
}
function wake() {
    if (!raf) raf = requestAnimationFrame(tick);
}
function inside(x, y, pts) {
    let yes = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [a, b] = pts[i],
            [c, d] = pts[j];
        if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) yes = !yes;
    }
    return yes;
}
function pick(x, y) {
    const hall = hallAt(x, y);
    if (hall) {
        const plaque = labels.some((l) => Math.abs(l.x - x) < l.w / 2 && Math.abs(l.y - y) < l.height / 2);
        const frame =
            !plaque &&
            hits
                .slice()
                .reverse()
                .find((hit) => hit.s.hall === hall && inside(x, y, hit.corners));
        focusHall(hall, frame ? frame.s.work.slug : null);
        return;
    }
    const u = (x - cx) / scale,
        v = ((y - cy) / scale - 0.26 * Math.cos(pitch)) / Math.sin(pitch);
    walk(camera.x + u * Math.cos(angle) + v * Math.sin(angle), camera.y - u * Math.sin(angle) + v * Math.cos(angle));
}
function zoomMap(factor) {
    if (active || pendingRoom) return;
    overviewCamera.zoom = Math.max(0.65, Math.min(2.8, overviewCamera.zoom * factor));
    wake();
}
document.querySelector("#zoomIn").onclick = () => zoomMap(1.2);
document.querySelector("#zoomOut").onclick = () => zoomMap(1 / 1.2);
if (document.documentElement.classList.contains("embedded-gallery")) {
    // Embedded on the homepage:
    //  · floor plan — the wheel passes through, so the page scrolls up and down freely;
    //  · inside a room, a work detail or the 360° tour — the museum holds the page so looking
    //    around never slides it to another section. Going back to the floor plan lets go.
    const target = location.origin === "null" ? "*" : location.origin;
    const root = document.documentElement;
    let engaged = false;
    const lock = document.createElement("div");
    lock.className = "museum-lock";
    lock.setAttribute("aria-live", "polite");
    lock.innerHTML =
        '<span class="museum-lock-dot" aria-hidden="true"></span><span class="museum-lock-text">전시실 관람 중 · 지도로 돌아가면 페이지 스크롤이 풀려요</span>';
    document.body.append(lock);
    const viewing = () =>
        document.body.classList.contains("in-room") || dialog.open || root.classList.contains("tour-open");
    function setEngaged(on) {
        if (engaged === on) return;
        engaged = on;
        root.classList.toggle("museum-engaged", on);
        window.parent.postMessage({ type: "muse-gallery-engaged", on }, target);
    }
    const sync = () => setEngaged(viewing());
    new MutationObserver(sync).observe(document.body, { attributes: true, attributeFilter: ["class"] });
    new MutationObserver(sync).observe(dialog, { attributes: true, attributeFilter: ["open"] });
    new MutationObserver(sync).observe(root, { attributes: true, attributeFilter: ["class"] });
    // Clicking the page outside lets go; coming back into a room holds again.
    window.addEventListener("blur", () => setEngaged(false));
    document.addEventListener("pointerdown", sync, true);
    // While held nothing inside may chain a scroll out to the page
    // (a scrollable detail dialog still scrolls itself).
    document.addEventListener(
        "wheel",
        (event) => {
            if (engaged && !event.ctrlKey && !event.target.closest("dialog")) event.preventDefault();
        },
        { passive: false },
    );
    canvas.addEventListener(
        "wheel",
        (event) => {
            if (event.ctrlKey) return;
            event.preventDefault();
            if (engaged) return;
            const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? window.innerHeight : 1;
            window.parent.postMessage({ type: "muse-gallery-scroll", delta: event.deltaY * unit }, target);
        },
        { passive: false },
    );
}
canvas.onpointerdown = (e) => {
    canvas.focus({ preventScroll: true });
    canvas.setPointerCapture(e.pointerId);
    press = { x: e.clientX, y: e.clientY, angle, pitch, moved: false };
};
function hallAt(px, py) {
    const label = labels.find((l) => Math.abs(l.x - px) < l.w / 2 && Math.abs(l.y - py) < l.height / 2);
    if (label) return label.hall;
    const hit = hits
        .slice()
        .reverse()
        .find((h) => inside(px, py, h.corners));
    if (hit?.s.hall) return hit.s.hall;
    return (
        halls
            .slice()
            .sort((a, b) => b.x + b.y - (a.x + a.y))
            .find((h) => {
                const x = h.x,
                    y = h.y,
                    H = 2.55;
                const regions = [
                    [
                        [x, y, 0],
                        [x + width, y, 0],
                        [x + width, y + depth, 0],
                        [x, y + depth, 0],
                    ],
                    [
                        [x, y, 0],
                        [x + width, y, 0],
                        [x + width, y, H],
                        [x, y, H],
                    ],
                    [
                        [x, y, 0],
                        [x, y + depth, 0],
                        [x, y + depth, H],
                        [x, y, H],
                    ],
                ];
                return regions
                    .filter((_, i) => i === 0 || (i === 1 ? h.y === 0 : h.x === 0))
                    .some((region) =>
                        inside(
                            px,
                            py,
                            region.map(([x, y, z]) => view(x, y, z + hallHeight(h))),
                        ),
                    );
            }) || null
    );
}
function setHoveredHall(hall) {
    if (active) hall = null;
    if (hoveredHall === hall) return;
    if (hall && hoveredHall) hoveredHall.hoverLevel = 0;
    if (hall) for (const other of halls) if (other !== hall) other.hoverLevel = 0;
    hoveredHall = hall;
    wake();
}
canvas.onpointermove = (e) => {
    if (press) {
        const dx = e.clientX - press.x,
            dy = e.clientY - press.y;
        if (Math.hypot(dx, dy) > 5) press.moved = true;
        if (press.moved) {
            setHoveredHall(null);
            const rad = Math.PI / 180;
            const yaw = Math.max(0, Math.min(Math.PI / 2, press.angle - (dx * 2.4) / cw));
            angle = yaw < 2 * rad ? 0 : yaw > 88 * rad ? Math.PI / 2 : yaw;
            pitch = Math.max(8 * rad, Math.min(85 * rad, press.pitch + (dy * 1.7) / ch));
            draw();
        }
        return;
    }
    if (e.pointerType === "touch") return;
    const rect = canvas.getBoundingClientRect();
    const hall = hallAt(((e.clientX - rect.left) * cw) / rect.width, ((e.clientY - rect.top) * ch) / rect.height);
    canvas.style.cursor = hall ? "pointer" : "grab";
    setHoveredHall(hall);
};
canvas.onpointerleave = () => {
    if (!press) setHoveredHall(null);
};
canvas.onpointerup = (e) => {
    if (press && !press.moved) {
        const r = canvas.getBoundingClientRect();
        pick(e.clientX - r.left, e.clientY - r.top);
    }
    press = null;
};
canvas.onpointercancel = () => (press = null);
canvas.onkeydown = (e) => {
    if (["w", "a", "s", "d", "ArrowLeft", "ArrowRight", "ArrowDown", "ArrowUp"].includes(e.key)) {
        e.preventDefault();
        if (pendingRoom) focusHall(null);
        path = [];
        destination = null;
        keys.add(e.key);
        wake();
    } else if (e.key === "Enter") {
        openWork(closest());
    }
};
canvas.onkeyup = (e) => keys.delete(e.key);
canvas.onblur = () => keys.clear();
document.querySelector("#overview").onclick = () => {
    angle = initialMapView.angle;
    pitch = initialMapView.pitch;
    Object.assign(visitor, initialMapView.visitor);
    walking = false;
    facing = 1;
    step = 0;
    Object.assign(camera, initialMapView.camera);
    Object.assign(overviewCamera, initialMapView.camera);
    setHoveredHall(null);
    focusHall(null);
};
document.querySelector("#nearby").onclick = () => openWork(closest());
new MutationObserver(() => wake()).observe(dialog, { attributes: true, attributeFilter: ["open"] });
document.addEventListener("visibilitychange", () => wake());
if (film.requestVideoFrameCallback) {
    const refresh = () => {
        if (playingScreen) draw();
        film.requestVideoFrameCallback(refresh);
    };
    film.requestVideoFrameCallback(refresh);
}
prepareScreens();
new ResizeObserver(() => wake()).observe(canvas);
focusHall(null);
wake();

// Floor inscriptions use web fonts; redraw once they are ready.
document.fonts?.ready.then(() => wake());
