// 360° virtual tour — a walkable WebGL museum built at real gallery scale:
// 6 m ceilings with skylights, free-standing partitions that stop short of the
// ceiling, black-box screening rooms and a tambour-panelled central hall.
// The four rooms match the floor plan (museum.js) and hang every work the room
// interiors (room.js) show, in the same order. Units are metres; up is +y.
(() => {
    if (!window.THREE) return;
    const T = THREE;
    const W = 27.6, // building width (x)
        D = 21.6, // building depth (z)
        H = 6, // ceiling height
        P = 0.25, // partition thickness
        PH = 4.6, // free-standing partition height in the daylit rooms
        EYE = 1.6, // eye height; screens are hung so their centre meets it
        RADIUS = 0.32;
    const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
    const hallIndex = (h) => halls.indexOf(h);
    const TITLES = ["Graphic Studio", "Web Gallery", "Motion Hall", "Media Chamber"];
    // Room numbers by hall index (Media Chamber is No. 3, Motion Hall No. 4),
    // and the order rooms are listed and visited in.
    const NUM = [1, 2, 4, 3, 5];
    const ORDER = [0, 1, 3, 2];
    const no = (i) => String(NUM[i] ?? i + 1).padStart(2, "0");
    const ROOMS = [
        { x0: 0, x1: 12, z0: 0, z1: 9 },
        { x0: 15.6, x1: W, z0: 0, z1: 9 },
        { x0: 0, x1: 12, z0: 12.6, z1: D },
        { x0: 15.6, x1: W, z0: 12.6, z1: D },
    ];
    const J = { x: 13.8, z: 10.8 }; // where the two halls of the cross meet
    // A screening room beyond the north end of the main hall, for the portfolio film.
    // North of the building a 3.6 m corridor runs east–west; the screening room sits
    // beyond it, with a garden on either side.
    const THEATER = { x0: 7.8, x1: 19.8, z0: -16.6, z1: -3.6 };
    const FILM = { src: "media/portfolio.mp4", poster: "media/portfolio.png", title: "Portfolio Film" };
    const VIEWS = [
        { x: 8.8, z: 6.2, look: [1.5, 1.5] },
        { x: 18.8, z: 6.2, look: [26, 1.5] },
        { x: 8.4, z: 15.6, look: [1.5, 20.5] },
        { x: 21.6, z: 15.3, look: [21.6, 21] },
    ];
    // Where a visit begins: the crossing, under the chandelier, facing the screening room.
    const LOBBY = { x: J.x, z: J.z + 0.9, look: [J.x, 0] };
    const SEAT_VIEW = { x: J.x, z: THEATER.z1 - 3.4, look: [J.x, THEATER.z0] };
    // The sweet spot in the centre aisle, framed so the screen fills the view.
    const VIEW_SPOT = { x: J.x, z: THEATER.z1 - 7.2 };
    const SPOT_PITCH = Math.atan((3.25 - EYE) / 6.5);
    function theaterViewSpot() {
        if (innerWidth > 760) return { x: VIEW_SPOT.x, z: VIEW_SPOT.z, pitch: SPOT_PITCH };
        const z = Math.min(THEATER.z1 - 0.8, VIEW_SPOT.z + 2.6),
            screenZ = THEATER.z0 + 0.06;
        return { x: VIEW_SPOT.x, z, pitch: Math.atan((3.25 - EYE) / (z - screenZ)) };
    }
    // Each room's way in: a point inside and its partner out in the hall.
    const GATES = [
        [
            { x: 10, z: 7.2 },
            { x: 12.6, z: 9.6 },
        ],
        [
            { x: 17.6, z: 7.2 },
            { x: 15, z: 9.6 },
        ],
        [
            { x: 10, z: 14.4 },
            { x: 12.6, z: 12 },
        ],
        [
            { x: 17.6, z: 14.4 },
            { x: 15, z: 12 },
        ],
        [
            { x: J.x, z: THEATER.z1 - 3.3 },
            { x: J.x, z: THEATER.z1 + 1.6 },
        ],
        [
            { x: 3.75, z: THEATER.z1 - 1.4 },
            { x: 3.75, z: THEATER.z1 + 1.6 },
        ],
        [
            { x: W - 3.75, z: THEATER.z1 - 1.4 },
            { x: W - 3.75, z: THEATER.z1 + 1.6 },
        ],
    ];
    const AROUND = [
        { x: J.x - 1.25, z: J.z - 1.25 },
        { x: J.x + 1.25, z: J.z - 1.25 },
        { x: J.x - 1.25, z: J.z + 1.25 },
        { x: J.x + 1.25, z: J.z + 1.25 },
    ];
    // Where each room hangs its works, in visiting order. `at` is the wall face.
    const LAYOUT = [
        {
            size: [2.4, 2.0],
            walls: [
                { run: "z", at: 0, a0: 0, a1: 9, n: [1, 0], count: 3, rev: true },
                { run: "x", at: 0, a0: 0, a1: 12, n: [0, 1], count: 3 },
            ],
        },
        {
            size: [2.2, 1.4],
            walls: [
                { run: "z", at: 15.6 + P, a0: 0, a1: 5, n: [1, 0], count: 2, rev: true },
                { run: "x", at: 0, a0: 15.6 + P, a1: W, n: [0, 1], count: 4 },
                { run: "x", at: 9 - P, a0: 19.1, a1: W, n: [0, -1], count: 3, rev: true },
            ],
        },
        {
            size: [3.2, 1.8],
            walls: [
                { run: "z", at: 0, a0: 12.6 + P, a1: D, n: [1, 0], count: 2 },
                { run: "x", at: D, a0: 0, a1: 12 - P, n: [0, -1], count: 3 },
            ],
        },
        {
            size: [0.95, 1.65],
            walls: [
                { run: "x", at: 12.6 + P, a0: 19.1, a1: W, n: [0, 1], count: 6 },
                { run: "x", at: D - 0.95, a0: 15.6 + P, a1: W, n: [0, -1], count: 6, kiosk: true, rev: true },
            ],
        },
    ];

    /* ------------------------------------------------------------ overlay */
    const tour = document.createElement("section");
    tour.className = "tour";
    tour.hidden = true;
    tour.tabIndex = -1;
    tour.setAttribute("role", "dialog");
    tour.setAttribute("aria-modal", "true");
    tour.setAttribute("aria-label", "360° 가상 투어");
    tour.innerHTML = `
        <canvas class="tour-canvas" tabindex="0" aria-label="360도 전시장. 드래그해 둘러보고, 바닥을 눌러 이동하고, 작품을 눌러 다가갑니다. W, A, S, D 또는 방향키로 걷고 Enter로 정면 작품을 엽니다."></canvas>
        <div class="tour-vignette" aria-hidden="true"></div>
        <div class="tour-site" hidden><iframe title="웹사이트 미리보기" loading="lazy" referrerpolicy="no-referrer"></iframe></div>
        <div class="tour-top">
            <div class="tour-heading">
                <p class="tour-eyebrow">360° Virtual Tour</p>
                <h2 class="tour-room"><span></span><small></small></h2>
            </div>
            <button class="tour-close" type="button" aria-label="투어 나가기, 전체 지도로 돌아가기"><em>Exit</em><span aria-hidden="true"></span></button>
        </div>
        <div class="tour-tip" aria-hidden="true"><strong></strong><small></small></div>
        <div class="tour-toast" role="status" aria-live="polite"></div>
        <div class="tour-caption" aria-live="polite"><small></small><strong></strong><span></span></div>
        <div class="tour-read" hidden>
            <span class="tour-read-title"></span>
            <span class="tour-read-hint">휠로 스크롤</span>
            <button class="tour-read-open" type="button"></button>
            <button class="tour-read-exit" type="button">나가기 <span aria-hidden="true">×</span></button>
        </div>
        <div class="tour-bottom">
            <div class="tour-map">
                <div class="tour-controls-hint" aria-hidden="true">
                    <div class="tour-keyboard">
                        <kbd>W</kbd>
                        <div><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></div>
                    </div>
                    <span>키보드로 이동</span>
                </div>
                <canvas width="330" height="496" aria-label="미니맵. 전시실 이름을 눌러 그 방으로 이동합니다."></canvas>
                <span class="tour-map-here" aria-hidden="true">현위치</span>
                <div class="tour-map-keys"><button class="tour-map-lang" type="button" aria-label="미니맵 영문으로 보기">EN</button><button class="tour-map-zoom" type="button" data-step="1" aria-label="미니맵 크게">+</button><button class="tour-map-zoom" type="button" data-step="-1" aria-label="미니맵 작게">−</button></div>
            </div>
            <button class="tour-goto" type="button" aria-expanded="false" aria-label="전시실 이동 목록 열기"><i aria-hidden="true"></i>전시실</button>
            <nav class="tour-rooms" aria-label="전시실 이동"></nav>
            <div class="tour-actions">
                <span class="tour-hint">드래그 · 둘러보기　바닥 클릭 · 이동　작품 클릭 · 감상</span>
                <div class="tour-extras">
                    <button class="tour-music is-extra" type="button" aria-pressed="false">♪ 음악 켜기</button>
                    <button class="tour-snow is-extra" type="button" aria-pressed="true" hidden>❄ 눈 끄기</button>
                    <button class="tour-rate is-extra" type="button" aria-label="이동 속도 1배">속도 1.0×</button>
                    <button class="tour-view is-extra" type="button" aria-pressed="false" aria-label="3인칭 시점으로 보기">시점 · 1인칭</button>
                    <button class="tour-full is-extra" type="button" aria-label="전체 화면">⤢</button>
                </div>
                <button class="tour-film-full" type="button" hidden>⛶ 영화 전체화면</button>
                <button class="tour-jump" type="button" aria-label="점프">점프</button>
                <button class="tour-auto" type="button" aria-pressed="false">▶ 자동 관람</button>
                <button class="tour-more" type="button" aria-expanded="false" aria-label="버튼 더 보기"><span aria-hidden="true"></span></button>
            </div>
        </div>
        <div class="tour-loading"><span>공간을 밝히는 중</span><i></i></div>`;
    document.body.append(tour);
    const canvas = tour.querySelector(".tour-canvas");
    const roomName = tour.querySelector(".tour-room span"),
        roomSub = tour.querySelector(".tour-room small");
    const tip = tour.querySelector(".tour-tip");
    const mapCanvas = tour.querySelector(".tour-map canvas"),
        mapPen = mapCanvas.getContext("2d");
    const loading = tour.querySelector(".tour-loading");
    const controlsHint = tour.querySelector(".tour-controls-hint");
    const autoButton = tour.querySelector(".tour-auto");
    const roomNav = tour.querySelector(".tour-rooms");
    const site = tour.querySelector(".tour-site"),
        siteFrame = site.querySelector("iframe");
    const readBar = tour.querySelector(".tour-read");
    const toast = tour.querySelector(".tour-toast");
    let toastTimer = 0;
    let controlsHintTimer = 0;
    function showToast(text, ms = 1000) {
        toast.textContent = text;
        toast.classList.add("is-on");
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => toast.classList.remove("is-on"), ms);
    }
    function showControlsHint() {
        controlsHint.classList.add("is-visible");
        clearTimeout(controlsHintTimer);
        controlsHintTimer = setTimeout(() => controlsHint.classList.remove("is-visible"), 3000);
    }
    ORDER.forEach((i) => {
        const h = halls[i];
        const b = document.createElement("button");
        b.type = "button";
        b.dataset.room = i;
        b.innerHTML = `<span>${TITLES[i]}</span><small>${h.name}</small>`;
        b.onclick = () => {
            stopCinema();
            exitReading();
            visitHall(i);
        };
        roomNav.append(b);
    });
    const cinemaChip = document.createElement("button");
    cinemaChip.type = "button";
    cinemaChip.dataset.room = 4;
    cinemaChip.innerHTML = "<span>Screening Room</span><small>상영관</small>";
    cinemaChip.onclick = () => {
        stopCinema();
        exitReading();
        visitTheater();
    };
    roomNav.append(cinemaChip);

    /* ------------------------------------------------------------ state */
    // "overview": the cutaway model on the floor-plan page; "tour": walking inside;
    // "descent"/"ascent": the camera flying between the two.
    let mode = "closed";
    const musicButtons = [];
    const sound = { ctx: null, on: true, playing: false, timer: 0, next: 0, step: 0, duck: false };
    const host = document.querySelector("#museum .scene");
    let renderer,
        scene,
        camera,
        built = false,
        raf = 0,
        opener = null;
    const pos = { x: LOBBY.x, z: LOBBY.z };
    let yaw = 0,
        pitch = 0,
        fov = 68;
    const floors = [],
        blockers = [],
        solids = [],
        arts = [],
        obstacles = [],
        hotspots = [],
        walls2D = [];
    let ring,
        film = null,
        filmTexture = null,
        filmArt = null;
    const material = (opts) => new T.MeshStandardMaterial(opts);

    /* ------------------------------------------------------------ textures */
    function canvasTexture(w, h, paint, { repeat = true, color = true } = {}) {
        const c = document.createElement("canvas");
        c.width = w;
        c.height = h;
        paint(c.getContext("2d"), w, h);
        const t = new T.CanvasTexture(c);
        if (repeat) t.wrapS = t.wrapT = T.RepeatWrapping;
        if (color) t.encoding = T.sRGBEncoding;
        t.anisotropy = renderer.capabilities.getMaxAnisotropy();
        return t;
    }
    // Deterministic noise keeps every visit identical.
    let seed = 7;
    const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    function speckle(g, w, h, count, alpha, light) {
        for (let i = 0; i < count; i++) {
            const v = light ? 255 : 0;
            g.fillStyle = `rgba(${v},${v},${v},${alpha * rand()})`;
            const s = rand() * 2 + 0.5;
            g.fillRect(rand() * w, rand() * h, s, s);
        }
    }
    function clouds(g, w, h, count, alpha) {
        for (let i = 0; i < count; i++) {
            const x = rand() * w,
                y = rand() * h,
                r = (0.08 + rand() * 0.25) * w;
            const grad = g.createRadialGradient(x, y, 0, x, y, r);
            grad.addColorStop(0, rand() > 0.5 ? `rgba(0,0,0,${alpha})` : `rgba(255,255,255,${alpha})`);
            grad.addColorStop(1, "rgba(0,0,0,0)");
            g.fillStyle = grad;
            for (const dx of [-w, 0, w])
                for (const dy of [-h, 0, h]) {
                    g.save();
                    g.translate(dx, dy);
                    g.fillRect(x - r, y - r, 2 * r, 2 * r);
                    g.restore();
                }
        }
    }
    const plaster = (base) =>
        canvasTexture(512, 512, (g, w, h) => {
            g.fillStyle = base;
            g.fillRect(0, 0, w, h);
            clouds(g, w, h, 26, 0.03);
            speckle(g, w, h, 9000, 0.05, false);
            speckle(g, w, h, 5000, 0.05, true);
        });
    // Large-format stone in a running bond, 256 px per metre over 4 m.
    const stone = (tones, grout, vein = 0.05) =>
        canvasTexture(1024, 1024, (g, w, h) => {
            const unit = w / 4;
            for (let row = 0; row < 8; row++)
                for (let col = -1; col < 4; col++) {
                    const x = (col + (row % 2) * 0.5) * unit,
                        y = row * unit * 0.5;
                    g.fillStyle = tones[Math.floor(rand() * tones.length)];
                    g.fillRect(x, y, unit, unit * 0.5);
                    g.save();
                    g.beginPath();
                    g.rect(x, y, unit, unit * 0.5);
                    g.clip();
                    for (let v = 0; v < 3; v++) {
                        g.strokeStyle = `rgba(255,255,255,${vein * (0.6 + rand())})`;
                        g.lineWidth = 0.6 + rand() * 1.4;
                        g.beginPath();
                        let px = x + rand() * unit,
                            py = y;
                        g.moveTo(px, py);
                        while (py < y + unit * 0.5) {
                            px += (rand() - 0.5) * 30;
                            py += 10 + rand() * 18;
                            g.lineTo(px, py);
                        }
                        g.stroke();
                    }
                    g.restore();
                }
            clouds(g, w, h, 30, 0.04);
            speckle(g, w, h, 16000, 0.07, false);
            speckle(g, w, h, 4000, 0.05, true);
            g.fillStyle = grout;
            for (let row = 0; row <= 8; row++) g.fillRect(0, row * unit * 0.5 - 1, w, 2);
            for (let row = 0; row < 8; row++)
                for (let col = 0; col <= 4; col++)
                    g.fillRect((col + (row % 2) * 0.5) * unit - 1, row * unit * 0.5, 2, unit * 0.5);
        });
    const oak = (light) =>
        canvasTexture(1024, 1024, (g, w, h) => {
            const plank = w / 20; // 20 cm boards over 4 m
            for (let i = 0; i < 20; i++) {
                let y = -rand() * h;
                while (y < h) {
                    const len = h * (0.3 + rand() * 0.35);
                    // "smoked": a muted mid-brown oak; true: pale; false: dark.
                    const smoked = light === "smoked",
                        pale = light === "pale";
                    const l = pale
                        ? 72 + rand() * 8
                        : smoked
                          ? 31 + rand() * 7
                          : light
                            ? (92 + rand() * 18) * 0.62
                            : (38 + rand() * 12) * 0.5;
                    g.fillStyle = `hsl(${pale ? 36 : smoked ? 30 : 28}, ${pale ? 16 : smoked ? 15 : light ? 28 : 22}%, ${l}%)`;
                    g.fillRect(i * plank, y, plank, len);
                    for (let k = 0; k < 14; k++) {
                        g.strokeStyle = `rgba(0,0,0,${0.05 + rand() * 0.08})`;
                        g.lineWidth = 0.5 + rand();
                        const gx = i * plank + rand() * plank;
                        g.beginPath();
                        g.moveTo(gx, y);
                        g.bezierCurveTo(
                            gx + (rand() - 0.5) * 6,
                            y + len / 3,
                            gx + (rand() - 0.5) * 6,
                            y + (2 * len) / 3,
                            gx,
                            y + len,
                        );
                        g.stroke();
                    }
                    g.fillStyle = "rgba(0,0,0,.45)";
                    g.fillRect(i * plank, y, plank, 1.5);
                    y += len;
                }
                g.fillStyle = "rgba(0,0,0,.4)";
                g.fillRect(i * plank, 0, 1.5, h);
            }
            speckle(g, w, h, 6000, 0.05, false);
        });
    const concrete = (base) =>
        canvasTexture(512, 512, (g, w, h) => {
            g.fillStyle = base;
            g.fillRect(0, 0, w, h);
            clouds(g, w, h, 40, 0.06);
            speckle(g, w, h, 12000, 0.09, true);
            speckle(g, w, h, 8000, 0.12, false);
        });
    // Tambour: vertical walnut flutes, 32 per 1.2 m tile, with a matching normal map.
    function tambour() {
        const FL = 16;
        const map = canvasTexture(512, 512, (g, w, h) => {
            g.fillStyle = "#5b3d29";
            g.fillRect(0, 0, w, h);
            for (let i = 0; i < 900; i++) {
                g.strokeStyle = `rgba(${rand() > 0.5 ? "20,10,4" : "150,105,70"},${0.08 + rand() * 0.12})`;
                g.lineWidth = 0.5 + rand() * 1.2;
                const x = rand() * w;
                g.beginPath();
                g.moveTo(x, 0);
                g.bezierCurveTo(x + (rand() - 0.5) * 4, h / 3, x + (rand() - 0.5) * 4, (2 * h) / 3, x, h);
                g.stroke();
            }
            for (let x = 0; x < w; x += FL) {
                const grad = g.createLinearGradient(x, 0, x + FL, 0);
                grad.addColorStop(0, "rgba(0,0,0,.42)");
                grad.addColorStop(0.18, "rgba(0,0,0,.08)");
                grad.addColorStop(0.5, "rgba(255,225,190,.10)");
                grad.addColorStop(0.82, "rgba(0,0,0,.08)");
                grad.addColorStop(1, "rgba(0,0,0,.42)");
                g.fillStyle = grad;
                g.fillRect(x, 0, FL, h);
            }
        });
        const normal = canvasTexture(
            512,
            4,
            (g, w, h) => {
                const img = g.createImageData(w, h);
                for (let x = 0; x < w; x++) {
                    const a = ((x % FL) / FL - 0.5) * 2.4;
                    const nx = Math.sin(a),
                        nz = Math.cos(a);
                    for (let y = 0; y < h; y++) {
                        const i = (y * w + x) * 4;
                        img.data[i] = (nx * 0.5 + 0.5) * 255;
                        img.data[i + 1] = 128;
                        img.data[i + 2] = (nz * 0.5 + 0.5) * 255;
                        img.data[i + 3] = 255;
                    }
                }
                g.putImageData(img, 0, 0);
            },
            { color: false },
        );
        normal.repeat.set(1, 128);
        return material({
            map,
            normalMap: normal,
            normalScale: new T.Vector2(1.2, 1.2),
            roughness: 0.5,
            envMapIntensity: 0.55,
        });
    }

    // UVs from world position so every surface shares one texel scale.
    function worldUV(geometry, tile) {
        const p = geometry.attributes.position,
            n = geometry.attributes.normal;
        const uv = new Float32Array(p.count * 2);
        for (let i = 0; i < p.count; i++) {
            const ax = Math.abs(n.getX(i)),
                ay = Math.abs(n.getY(i));
            const [u, v] =
                ay > 0.5 ? [p.getX(i), p.getZ(i)] : ax > 0.5 ? [p.getZ(i), p.getY(i)] : [p.getX(i), p.getY(i)];
            uv[i * 2] = u / tile;
            uv[i * 2 + 1] = v / tile;
        }
        geometry.setAttribute("uv", new T.BufferAttribute(uv, 2));
        return geometry;
    }
    const roomAt = (x, z) => ROOMS.findIndex((r) => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1);
    const inTheater = (x, z) => x >= THEATER.x0 && x <= THEATER.x1 && z >= THEATER.z0 && z < THEATER.z1;
    // 0–3 the rooms, 4 the screening room, -1 the halls.
    // A walled garden in the empty ground west of the screening room.
    // A third garden runs behind the screening room and joins the two side gardens.
    const GARDENS = [
        { x0: 0, x1: THEATER.x0 - 0.3, z0: THEATER.z0 - 0.3, z1: THEATER.z1, view: "mountain" },
        { x0: THEATER.x1 + 0.3, x1: W, z0: THEATER.z0 - 0.3, z1: THEATER.z1, view: "ocean" },
        { x0: 0, x1: W, z0: THEATER.z0 - 6.3, z1: THEATER.z0 - 0.3, view: "north" },
    ];
    const NORTH_EDGE = THEATER.z0 - 6.3;
    const gardenAt = (x, z) => GARDENS.findIndex((g) => x >= g.x0 && x <= g.x1 && z >= g.z0 && z <= g.z1);
    const inNorthHall = (x, z) => x >= 0 && x <= W && z < 0 && z >= THEATER.z1;
    // 0–3 rooms, 4 screening room, 5/6 the side gardens, 7 the garden behind the
    // screening room, -1 the halls and the north corridor.
    const spaceAt = (x, z) => {
        const gi = gardenAt(x, z);
        return gi >= 0 ? 5 + gi : inTheater(x, z) ? 4 : roomAt(x, z);
    };
    function regionAt(x, z) {
        if (inTheater(x, z)) return "theater";
        if (inNorthHall(x, z)) return "corridor";
        if (x < 0 || x > W || z < 0 || z > D) return "outside";
        const i = roomAt(x, z);
        return i >= 0 ? galleryFinish(halls[i]) : "corridor";
    }
    const isDark = (f) => f === "cinema" || f === "media";

    /* ------------------------------------------------------------ build */
    let mats;
    function buildMaterials() {
        const wall = (base, rough = 0.92) => {
            const map = plaster(base);
            return material({ map, bumpMap: map, bumpScale: 0.002, roughness: rough, envMapIntensity: 0.3 });
        };
        mats = {
            wall: {
                paper: wall("#f1ece3"),
                web: wall("#eeebe5"),
                cinema: wall("#24211e", 0.85),
                media: wall("#27231f", 0.85),
                corridor: tambour(),
                theater: wall("#1c1a18", 0.97),
                outside: material({
                    map: stone(["#cdb894", "#c7b18c", "#d3bf9c", "#c2ab85"], "rgba(80,60,35,.35)", 0.04),
                    roughness: 0.75,
                    envMapIntensity: 0.4,
                }),
            },
            floor: {
                paper: material({
                    map: stone(["#d9d0bd", "#d4c9b4", "#ddd5c3", "#d0c6b0"], "rgba(70,58,40,.3)"),
                    roughness: 0.3,
                    envMapIntensity: 0.6,
                }),
                web: material({ map: oak("pale"), roughness: 0.4, envMapIntensity: 0.45 }),
                cinema: material({
                    map: concrete("#1b1916"),
                    roughness: 0.2,
                    envMapIntensity: 0.15,
                    transparent: true,
                    opacity: 0.82,
                }),
                media: material({
                    map: concrete("#1e1b17"),
                    roughness: 0.2,
                    envMapIntensity: 0.15,
                    transparent: true,
                    opacity: 0.82,
                }),
                theater: material({ map: concrete("#1d1917"), roughness: 0.96, envMapIntensity: 0.04 }),
                corridor: material({
                    map: stone(["#3b3732", "#36322d", "#403b35", "#33302b"], "rgba(0,0,0,.45)", 0.07),
                    roughness: 0.22,
                    envMapIntensity: 0.7,
                }),
            },
            ceiling: {
                // Matte black throughout: the ceiling disappears and only the light lines read.
                light: material({ color: "#0b0a09", roughness: 0.95 }),
                dark: material({ color: "#0e0d0b", roughness: 0.95 }),
            },
            skirting: {
                light: material({ color: "#dcd5c9", roughness: 0.6 }),
                dark: material({ color: "#121110", roughness: 0.5 }),
            },
            cove: new T.MeshBasicMaterial({ color: "#ffd9a6" }),
            sky: new T.MeshBasicMaterial({ color: "#fff3dc", toneMapped: false }),
            brass: material({ color: "#b8976a", metalness: 1, roughness: 0.3 }),
            black: material({ color: "#0b0b0b", roughness: 0.45, metalness: 0.2 }),
            bezel: material({ color: "#020202", roughness: 0.55, metalness: 0, envMapIntensity: 0.08 }),
            leather: material({ color: "#2b1f17", roughness: 0.55 }),
            velvet: material({ color: "#cdbb9c", roughness: 0.82, envMapIntensity: 0.1 }),
            wood: material({ map: oak(false), roughness: 0.5 }),
            travertine: material({
                map: stone(["#e3dccd", "#ddd5c4", "#e7e0d2"], "rgba(0,0,0,0)", 0.08),
                roughness: 0.6,
            }),
        };
    }
    // One axis-aligned wall slab. Each face takes the finish of the space it
    // faces; faces into rooms get a skirting, faces into the hall an LED cove.
    function wallBox(x0, x1, z0, z1, y0, y1) {
        const w = x1 - x0,
            h = y1 - y0,
            d = z1 - z0;
        if (w < 0.001 || h < 0.001 || d < 0.001) return;
        const g = new T.BoxGeometry(w, h, d);
        g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
        worldUV(g, ((x0 + x1) / 2 > 0 && regionAt((x0 + x1) / 2, (z0 + z1) / 2) === "corridor") || true ? 2.6 : 2.6);
        const sides = [
            { p: [x1 + 0.05, (z0 + z1) / 2], axis: "z", at: x1, n: 1, len: [z0, z1] },
            { p: [x0 - 0.05, (z0 + z1) / 2], axis: "z", at: x0, n: -1, len: [z0, z1] },
            null,
            null,
            { p: [(x0 + x1) / 2, z1 + 0.05], axis: "x", at: z1, n: 1, len: [x0, x1] },
            { p: [(x0 + x1) / 2, z0 - 0.05], axis: "x", at: z0, n: -1, len: [x0, x1] },
        ];
        const regions = sides.map((s) => (s ? regionAt(...s.p) : "outside"));
        const mesh = new T.Mesh(
            g,
            regions.map((r) => mats.wall[r]),
        );
        // Tambour flutes need their own, finer UV scale on the hall faces.
        if (regions.includes("corridor")) {
            const fine = g.clone();
            worldUV(fine, 1.2);
            const uv = g.attributes.uv,
                fuv = fine.attributes.uv;
            sides.forEach((s, f) => {
                if (regions[f] !== "corridor") return;
                for (let v = f * 4; v < f * 4 + 4; v++) uv.setXY(v, fuv.getX(v), fuv.getY(v));
            });
        }
        mesh.castShadow = mesh.receiveShadow = true;
        scene.add(mesh);
        blockers.push(mesh);
        if (y0 < 1) walls2D.push({ x0, x1, z0, z1 });
        if (y0 > 0.01) return;
        sides.forEach((s, f) => {
            if (!s || s.len[1] - s.len[0] < 0.3) return;
            const r = regions[f];
            if (r === "outside") return;
            const hall = r === "corridor";
            const len = s.len[1] - s.len[0];
            const along = (s.len[0] + s.len[1]) / 2;
            const t = hall ? 0.02 : 0.012,
                hgt = hall ? 0.022 : 0.09,
                y = hall ? 0.05 : 0.045;
            const geo = s.axis === "x" ? new T.BoxGeometry(len, hgt, t) : new T.BoxGeometry(t, hgt, len);
            const m = new T.Mesh(geo, hall ? mats.cove : isDark(r) ? mats.skirting.dark : mats.skirting.light);
            const off = s.at + s.n * (hall ? 0.03 : 0.006);
            s.axis === "x" ? m.position.set(along, y, off) : m.position.set(off, y, along);
            scene.add(m);
        });
    }
    // A straight wall with optional openings: [{c, w, y0, y1}].
    function wall(axis, a0, a1, b0, b1, openings = [], top = H) {
        const piece = (s, e, y0, y1) => (axis === "x" ? wallBox(s, e, b0, b1, y0, y1) : wallBox(b0, b1, s, e, y0, y1));
        let start = a0;
        for (const o of openings.slice().sort((p, q) => p.c - q.c)) {
            piece(start, o.c - o.w / 2, 0, top);
            if (o.y0 > 0) piece(o.c - o.w / 2, o.c + o.w / 2, 0, o.y0);
            if (o.y1 < top) piece(o.c - o.w / 2, o.c + o.w / 2, o.y1, top);
            start = o.c + o.w / 2;
        }
        piece(start, a1, 0, top);
    }
    function floorPlane(x0, x1, z0, z1, mat) {
        const g = new T.PlaneGeometry(x1 - x0, z1 - z0);
        g.rotateX(-Math.PI / 2);
        g.translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
        worldUV(g, 4);
        const m = new T.Mesh(g, mat);
        m.receiveShadow = true;
        scene.add(m);
        floors.push(m);
    }
    function ceilingPlane(x0, x1, z0, z1, mat, cast) {
        const g = new T.PlaneGeometry(x1 - x0, z1 - z0);
        g.rotateX(Math.PI / 2);
        g.translate((x0 + x1) / 2, H, (z0 + z1) / 2);
        const m = new T.Mesh(g, mat);
        m.receiveShadow = true;
        // Daylit ceilings let the skylight sun through; black boxes block it.
        m.castShadow = cast;
        scene.add(m);
        blockers.push(m);
    }
    // A coffered skylight: a glowing diffuser recessed between deep reveals.
    // Slim linear LED in a black channel; a square bay gets a ring of four.
    function lightLine(x0, x1, z0, z1) {
        const w = x1 - x0,
            d = z1 - z0;
        const housing = new T.Mesh(new T.BoxGeometry(w + 0.06, 0.05, d + 0.06), mats.black);
        housing.position.set((x0 + x1) / 2, H - 0.025, (z0 + z1) / 2);
        scene.add(housing);
        const led = new T.Mesh(new T.PlaneGeometry(w, d), mats.sky);
        led.rotation.x = Math.PI / 2;
        led.position.set((x0 + x1) / 2, H - 0.052, (z0 + z1) / 2);
        scene.add(led);
    }
    function skylight(x0, x1, z0, z1) {
        const w = x1 - x0,
            d = z1 - z0,
            cx = (x0 + x1) / 2,
            cz = (z0 + z1) / 2,
            t = 0.05;
        if (Math.abs(w - d) < 0.5) {
            lightLine(x0, x1, z0, z0 + t);
            lightLine(x0, x1, z1 - t, z1);
            lightLine(x0, x0 + t, z0 + t, z1 - t);
            lightLine(x1 - t, x1, z0 + t, z1 - t);
        } else if (w > d) lightLine(x0, x1, cz - t / 2, cz + t / 2);
        else lightLine(cx - t / 2, cx + t / 2, z0, z1);
    }
    function textTexture(lines, w, h, ink, bg) {
        return canvasTexture(
            w,
            h,
            (g) => {
                if (bg) {
                    g.fillStyle = bg;
                    g.fillRect(0, 0, w, h);
                }
                g.fillStyle = ink;
                for (const l of lines) {
                    g.globalAlpha = l.alpha ?? 1;
                    if (l.rule) {
                        g.fillStyle = l.rule;
                        g.fillRect(l.x - l.w / 2, l.y, l.w, l.h || 2);
                        g.fillStyle = ink;
                        continue;
                    }
                    g.font = l.font;
                    g.textAlign = "left";
                    const sp = l.spacing || 0;
                    if ("letterSpacing" in g) g.letterSpacing = sp + "px";
                    // Tracking adds space after the last glyph too; remove it so centred lines sit true.
                    let width = g.measureText(l.text).width - ("letterSpacing" in g ? sp : 0);
                    // Never run off the edge: shrink a line that is wider than the canvas allows.
                    const room = w * 0.92;
                    if (width > room) {
                        const size = parseFloat(l.font.match(/(\d+(?:\.\d+)?)px/)[1]);
                        g.font = l.font.replace(/\d+(?:\.\d+)?px/, Math.floor((size * room) / width) + "px");
                        width = g.measureText(l.text).width - ("letterSpacing" in g ? sp : 0);
                    }
                    const x = l.align === "center" ? l.x - width / 2 : l.x;
                    g.fillText(l.text, x, l.y);
                }
            },
            { repeat: false },
        );
    }
    function decal(texture, w, h, x, y, z, rotY, opts = {}) {
        const m = new T.Mesh(
            new T.PlaneGeometry(w, h),
            material({
                map: texture,
                transparent: true,
                roughness: opts.rough ?? 0.7,
                metalness: opts.metal ?? 0,
                envMapIntensity: opts.env ?? 1,
                // Metal lettering glows faintly so it reads against dark timber.
                emissive: (opts.metal ?? 0) > 0.5 || opts.glow ? new T.Color("#ffffff") : new T.Color("#000000"),
                emissiveMap: (opts.metal ?? 0) > 0.5 || opts.glow ? texture : null,
                emissiveIntensity: opts.glowStrength ?? (opts.glow ? 0.75 : 0.62),
            }),
        );
        m.position.set(x, y, z);
        m.rotation.y = rotY;
        m.userData.decal = true;
        scene.add(m);
        return m;
    }
    // Brass gallery signage on the hall side of each room.
    // Gallery signage: a centred stack — numeral, title, hairline, Korean — on one axis.
    function signTexture(no, title, sub, ink, rule) {
        return textTexture(
            [
                { text: no, font: '600 46px "Cormorant Garamond", serif', x: 700, y: 92, align: "center", spacing: 16 },
                {
                    text: title,
                    font: '500 176px "Cormorant Garamond", serif',
                    x: 700,
                    y: 292,
                    align: "center",
                    spacing: 3,
                },
                { rule, x: 700, y: 352, w: 120, h: 2, alpha: 0.9 },
                { text: sub, font: '500 46px "Noto Serif KR", serif', x: 700, y: 444, align: "center", spacing: 14 },
            ],
            1400,
            500,
            ink,
        );
    }
    // Sign lighting: a recessed ceiling spot on the face, and a warm halo glowing
    // from behind the plaque (back-lit signage).
    function signLight(w, h, x, y, z, rotY, power = 5, { halo: withHalo = true, lit = false } = {}) {
        const n = [Math.sin(rotY), Math.cos(rotY)];
        // The fixture only: the sign's own glow and halo carry the light, keeping
        // the real-time light count low enough for every graphics card.
        const from = [x + n[0] * 1.3, H - 0.08, z + n[1] * 1.3];
        const can = new T.Mesh(new T.CylinderGeometry(0.05, 0.06, 0.18, 20), mats.black);
        can.position.set(...from);
        can.lookAt(x, y, z);
        can.rotateX(Math.PI / 2);
        const lens = new T.Mesh(new T.CircleGeometry(0.045, 20), new T.MeshBasicMaterial({ color: "#fff6e4" }));
        lens.position.y = 0.091;
        lens.rotation.x = -Math.PI / 2;
        can.add(lens);
        can.userData.overhead = true;
        scene.add(can);
        // Dark lettering on a pale wall can't glow; it gets a real spot from the fixture.
        if (lit) spot(from, [x, y, z], power, 0.32, "#fff1dc", false, false);
        if (!withHalo) return;
        const halo = new T.Mesh(
            new T.PlaneGeometry(w + 1.1, h + 0.9),
            new T.MeshBasicMaterial({
                map: frameGlow(w, h, 0.5, 0.25, 1),
                transparent: true,
                opacity: 0.16,
                blending: T.AdditiveBlending,
                depthWrite: false,
                toneMapped: false,
            }),
        );
        halo.position.set(x + n[0] * 0.004, y, z + n[1] * 0.004);
        halo.rotation.y = rotY;
        halo.userData.decal = true;
        scene.add(halo);
    }
    function floorInlay(i, x, z, toX, toZ, scale = 1) {
        const h = halls[i];
        const tex = textTexture(
            [
                {
                    text: "N° " + no(i),
                    font: '600 54px "Cormorant Garamond", serif',
                    x: 700,
                    y: 92,
                    align: "center",
                    spacing: 18,
                },
                {
                    text: TITLES[i],
                    font: '500 170px "Cormorant Garamond", serif',
                    x: 700,
                    y: 290,
                    align: "center",
                    spacing: 4,
                },
                { rule: "#e2c48e", x: 700, y: 340, w: 150, h: 4 },
                {
                    text: h.name.replace("·", " · ") + " 전시실",
                    font: '500 56px "Noto Serif KR", serif',
                    x: 700,
                    y: 440,
                    align: "center",
                    spacing: 14,
                },
            ],
            1400,
            500,
            "#e2c48e",
        );
        const m = new T.Mesh(
            new T.PlaneGeometry(2.6 * scale, 0.93 * scale),
            material({
                map: tex,
                transparent: true,
                metalness: 0.9,
                roughness: 0.28,
                envMapIntensity: 1.6,
                emissive: new T.Color("#ffffff"),
                emissiveMap: tex,
                emissiveIntensity: 0.32,
                polygonOffset: true,
                polygonOffsetFactor: -2,
                depthWrite: false,
            }),
        );
        m.rotation.x = -Math.PI / 2;
        const group = new T.Group();
        group.add(m);
        group.position.set(x, 0.004, z);
        // The top of the lettering points into the room.
        group.rotation.y = yawTo(toX, toZ);
        group.userData.decal = true;
        scene.add(group);
    }
    function innerSign(i, x, z, rotY, y = 3.3) {
        const theater = i === 4;
        // Lettering straight on the wall, nothing around it to pull focus from the works:
        // self-lit ivory in the dark rooms, deep charcoal in the daylit ones.
        const dark = theater || isDark(galleryFinish(halls[i]));
        const ink = dark ? "#e9e1d2" : "#2a2520";
        const tex = signTexture(
            "N° " + no(i),
            theater ? "Screening Room" : TITLES[i],
            theater ? "상영관 · 포트폴리오 필름" : halls[i].name.replace("·", " · ") + " 전시실",
            ink,
            "#b8976a",
        );
        decal(tex, 3.4, 1.21, x, y, z, rotY, { rough: 0.5, glow: dark });
        // A gentle wash from a ceiling can. Its strength follows the distance, so a sign
        // hung lower is lit just as much as one high on the wall.
        const n = [Math.sin(rotY), Math.cos(rotY)];
        const reach = Math.hypot(2, H - 0.12 - y),
            ref = Math.hypot(2, H - 0.12 - 3.3);
        spot([x + n[0] * 2, H - 0.12, z + n[1] * 2], [x, y, z], (dark ? 7 : 14) * (reach / ref) ** 2, 0.5, "#fff1dc");
    }
    function signPlate(w, h, x, y, z, rotY) {
        const plate = new T.Group();
        const panel = new T.Mesh(
            new T.BoxGeometry(w, h, 0.02),
            material({ color: "#0e0c0a", roughness: 0.75, envMapIntensity: 0.2 }),
        );
        plate.add(panel);
        for (const [bw, bh, bx, by] of [
            [w, 0.012, 0, h / 2],
            [w, 0.012, 0, -h / 2],
            [0.012, h, -w / 2, 0],
            [0.012, h, w / 2, 0],
        ]) {
            const edge = new T.Mesh(new T.BoxGeometry(bw + 0.012, bh, 0.026), mats.brass);
            edge.position.set(bx, by, 0);
            plate.add(edge);
        }
        plate.position.set(x, y, z);
        plate.rotation.y = rotY;
        plate.userData.decal = true;
        scene.add(plate);
    }
    // The museum's line, set on the Graphic Studio's inner partition.
    function museumMotto(x, z, rotY) {
        const tex = textTexture(
            [
                {
                    text: "MUSE DESIGN MUSEUM",
                    font: '600 30px "Cormorant Garamond", serif',
                    x: 900,
                    y: 70,
                    align: "center",
                    spacing: 18,
                    alpha: 0.7,
                },
                {
                    text: "Every idea deserves to move.",
                    font: 'italic 300 132px "Cormorant Garamond", serif',
                    x: 900,
                    y: 270,
                    align: "center",
                    spacing: 1,
                },
                { rule: "#b8976a", x: 900, y: 335, w: 120, h: 3 },
                {
                    text: "모든 생각은 움직일 자격이 있다.",
                    font: '300 48px "Noto Serif KR", serif',
                    x: 900,
                    y: 430,
                    align: "center",
                    spacing: 12,
                    alpha: 0.85,
                },
            ],
            1800,
            520,
            "#2b2620",
        );
        decal(tex, 3.8, 1.1, x, 1.95, z, rotY, { rough: 0.6 });
        // Lit like the works: one track spot from 1.5 m out at 4.4 m, wide enough for the line.
        const n = [Math.sin(rotY), Math.cos(rotY)];
        spot([x + n[0] * 2, H - 0.12, z + n[1] * 2], [x, 1.95, z], 44, 0.55);
    }
    // Credits: the AI tools the museum was made with, on the Motion Hall's inner partition.
    // Official logo files dropped into assets/logos/ (chatgpt, claude, gemini, higgsfield;
    // .svg or transparent .png) replace the names, set in one ivory tone.
    const COLLABORATORS = [
        { name: "ChatGPT", file: "chatgpt" },
        { name: "Claude", file: "claude" },
        { name: "Gemini", file: "gemini" },
        { name: "Higgsfield", file: "higgsfield" },
    ];
    function collaborators(x, z, rotY) {
        const W2 = 2200,
            H2 = 520,
            ink = "#e9e1d2";
        const c = document.createElement("canvas");
        c.width = W2;
        c.height = H2;
        const g = c.getContext("2d");
        const logos = COLLABORATORS.map(() => null);
        const tex = new T.CanvasTexture(c);
        tex.encoding = T.sRGBEncoding;
        tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
        const centered = (text, font, y, spacing = 0, alpha = 1) => {
            g.font = font;
            if ("letterSpacing" in g) g.letterSpacing = spacing + "px";
            g.globalAlpha = alpha;
            const w = g.measureText(text).width - ("letterSpacing" in g ? spacing : 0);
            g.fillText(text, (W2 - w) / 2, y);
            g.globalAlpha = 1;
        };
        // A logo recoloured to the wall's ivory, fitted inside its slot.
        const tinted = (img, w, h) => {
            const t = document.createElement("canvas");
            t.width = w;
            t.height = h;
            const tg = t.getContext("2d");
            const k = Math.min(w / img.width, h / img.height);
            const dw = img.width * k,
                dh = img.height * k;
            tg.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
            tg.globalCompositeOperation = "source-in";
            tg.fillStyle = ink;
            tg.fillRect(0, 0, w, h);
            return t;
        };
        const paint = () => {
            g.clearRect(0, 0, W2, H2);
            g.fillStyle = ink;
            centered("IN COLLABORATION WITH", '600 34px "Cormorant Garamond", serif', 80, 20, 0.75);
            const slot = 460,
                x0 = (W2 - slot * COLLABORATORS.length) / 2;
            COLLABORATORS.forEach((cl, k) => {
                const sx = x0 + slot * k;
                if (logos[k]) g.drawImage(tinted(logos[k], slot - 120, 130), sx + 60, 175);
                else {
                    g.font = '300 92px "Cormorant Garamond", serif';
                    if ("letterSpacing" in g) g.letterSpacing = "2px";
                    const w = g.measureText(cl.name).width;
                    g.fillText(cl.name, sx + (slot - w) / 2, 268);
                }
                if (k) {
                    g.globalAlpha = 0.6;
                    g.beginPath();
                    g.arc(sx, 238, 5, 0, Math.PI * 2);
                    g.fill();
                    g.globalAlpha = 1;
                }
            });
            g.fillStyle = "#c4a374";
            g.fillRect(W2 / 2 - 70, 335, 140, 3);
            g.fillStyle = ink;
            centered("이 미술관은 AI와 함께 만들었습니다.", '300 50px "Noto Serif KR", serif', 440, 12, 0.85);
            tex.needsUpdate = true;
        };
        paint();
        COLLABORATORS.forEach((cl, k) => {
            const tryLoad = (exts) => {
                if (!exts.length) return;
                const img = new Image();
                img.onload = () => {
                    logos[k] = img;
                    paint();
                };
                img.onerror = () => tryLoad(exts.slice(1));
                img.src = "assets/logos/" + cl.file + "." + exts[0];
            };
            tryLoad(["svg", "png"]);
        });
        // Brighter self-lit lettering, plus a faint wash from the ceiling.
        decal(tex, 4.6, 1.09, x, 2.0, z, rotY, { rough: 0.5, glow: true, glowStrength: 1.05 });
        const n = [Math.sin(rotY), Math.cos(rotY)];
        spot([x + n[0] * 2, H - 0.12, z + n[1] * 2], [x, 2.0, z], 5, 0.55, "#fff1dc");
    }
    function bench(cx, cz, alongX) {
        const group = new T.Group();
        const seat = new T.Mesh(new T.BoxGeometry(1.8, 0.09, 0.5), mats.leather);
        seat.position.y = 0.44;
        const base = new T.Mesh(new T.BoxGeometry(1.7, 0.05, 0.44), mats.wood);
        base.position.y = 0.375;
        group.add(seat, base);
        for (const sx of [-0.78, 0.78]) {
            const leg = new T.Mesh(new T.BoxGeometry(0.05, 0.36, 0.42), mats.brass);
            leg.position.set(sx, 0.18, 0);
            group.add(leg);
        }
        group.traverse((o) => (o.castShadow = o.receiveShadow = true));
        group.position.set(cx, 0, cz);
        if (!alongX) group.rotation.y = Math.PI / 2;
        scene.add(group);
        solids.push(seat, base);
        seat.userData.bench = base.userData.bench = true;
        const hw = alongX ? 0.9 : 0.25,
            hd = alongX ? 0.25 : 0.9;
        obstacles.push({ x0: cx - hw, x1: cx + hw, z0: cz - hd, z1: cz + hd, top: 0.485 });
    }
    // A classic crystal chandelier: scrolled gilt arms carrying candles in tiers,
    // faceted crystal drops, bead garlands swagged between the arms, a crystal crown
    // above and a crystal ball and tassel below.
    function chandelier(x, z) {
        const group = new T.Group();
        const gold = material({ color: "#c9a14f", metalness: 1, roughness: 0.15, envMapIntensity: 1.7 });
        const crystal = new T.MeshPhysicalMaterial({
            color: "#ffffff",
            metalness: 0,
            roughness: 0,
            clearcoat: 1,
            clearcoatRoughness: 0,
            envMapIntensity: 4.5,
            transparent: true,
            opacity: 0.62,
            flatShading: true,
            emissive: new T.Color("#ffe2b0"),
            emissiveIntensity: 0.12,
        });
        const ivory = material({ color: "#f3ead8", roughness: 0.5 });
        const flame = new T.MeshBasicMaterial({ color: "#fff1cf", toneMapped: false });
        // A faceted teardrop hanging from its tip.
        const drop = new T.LatheGeometry(
            [
                [0, 0],
                [0.012, -0.012],
                [0.026, -0.042],
                [0.022, -0.075],
                [0.01, -0.095],
                [0, -0.1],
            ].map(([r, y]) => new T.Vector2(r, y)),
            6,
        );
        const bead = new T.IcosahedronGeometry(0.011, 0);
        const flameGeo = new T.SphereGeometry(0.018, 10, 8).scale(1, 1.7, 1);
        const lists = { cups: [], candles: [], flames: [], beads: [], drops: [] };
        const tiers = [
            { r: 0.3, y: 5.2, arms: 6 },
            { r: 0.52, y: 4.88, arms: 8 },
            { r: 0.74, y: 4.54, arms: 12 },
            { r: 0.96, y: 4.18, arms: 15 },
            { r: 1.18, y: 3.82, arms: 19 },
        ];
        for (const t of tiers) {
            const ring = new T.Mesh(new T.TorusGeometry(t.r * 0.82, 0.012, 8, 96), gold);
            ring.rotation.x = Math.PI / 2;
            ring.position.y = t.y - 0.08;
            group.add(ring);
            const ends = [];
            for (let k = 0; k < t.arms; k++) {
                const ang = (k / t.arms) * Math.PI * 2 + t.r * 3;
                const c = Math.cos(ang),
                    sn = Math.sin(ang);
                const at = (rad, y) => new T.Vector3(c * rad, y, sn * rad);
                // S-scroll: out and down from the column, then sweeping up to the candle.
                const curve = new T.CatmullRomCurve3([
                    at(0.07, t.y + 0.02),
                    at(t.r * 0.35, t.y - 0.13),
                    at(t.r * 0.75, t.y - 0.1),
                    at(t.r, t.y - 0.01),
                ]);
                group.add(new T.Mesh(new T.TubeGeometry(curve, 18, 0.009, 6), gold));
                const end = at(t.r, t.y);
                ends.push(end);
                lists.cups.push([end.x, end.y, end.z]);
                lists.candles.push([end.x, end.y + 0.055, end.z]);
                lists.flames.push([end.x, end.y + 0.125, end.z]);
                // Drops hanging from each cup.
                lists.drops.push([end.x, end.y - 0.02, end.z, 1.1]);
            }
            // Bead garlands swagged between neighbouring candles.
            for (let k = 0; k < ends.length; k++) {
                const p = ends[k],
                    q = ends[(k + 1) % ends.length];
                const n = 9;
                for (let j = 1; j < n; j++) {
                    const u = j / n;
                    const sag = Math.sin(u * Math.PI) * 0.09;
                    lists.beads.push([p.x + (q.x - p.x) * u, p.y - 0.03 - sag, p.z + (q.z - p.z) * u]);
                }
                // A drop at the low point of each swag.
                const m = { x: (p.x + q.x) / 2, z: (p.z + q.z) / 2 };
                lists.drops.push([m.x, p.y - 0.13, m.z, 0.9]);
            }
            // A curtain of crystal strands under the ring.
            const strands = Math.round(t.r * 26);
            for (let k = 0; k < strands; k++) {
                const ang = (k / strands) * Math.PI * 2;
                const rr = t.r * 0.82;
                const len = t.r > 1 ? 4 : 2;
                for (let j = 0; j < len; j++)
                    lists.beads.push([Math.cos(ang) * rr, t.y - 0.1 - j * 0.03, Math.sin(ang) * rr]);
                lists.drops.push([Math.cos(ang) * rr, t.y - 0.1 - len * 0.03, Math.sin(ang) * rr, 0.75]);
            }
        }
        const place = (geo, mat, list, scaleOf) => {
            const inst = new T.InstancedMesh(geo, mat, list.length);
            const m = new T.Matrix4(),
                q = new T.Quaternion(),
                sc = new T.Vector3(),
                p = new T.Vector3();
            list.forEach((v, i) => {
                const k = scaleOf ? scaleOf(v) : 1;
                m.compose(p.set(v[0], v[1], v[2]), q, sc.set(k, k, k));
                inst.setMatrixAt(i, m);
            });
            group.add(inst);
        };
        place(new T.CylinderGeometry(0.032, 0.016, 0.02, 14), gold, lists.cups);
        place(new T.CylinderGeometry(0.011, 0.011, 0.09, 10), ivory, lists.candles);
        place(flameGeo, flame, lists.flames);
        place(bead, crystal, lists.beads);
        place(drop, crystal, lists.drops, (v) => v[3]);
        // Warm halos around each flame.
        const halo = canvasTexture(
            64,
            64,
            (g) => {
                const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
                grad.addColorStop(0, "rgba(255,226,170,1)");
                grad.addColorStop(0.35, "rgba(255,210,140,.35)");
                grad.addColorStop(1, "rgba(255,200,130,0)");
                g.fillStyle = grad;
                g.fillRect(0, 0, 64, 64);
            },
            { repeat: false },
        );
        const glowGeo = new T.BufferGeometry().setAttribute(
            "position",
            new T.Float32BufferAttribute(lists.flames.flat(), 3),
        );
        group.add(
            new T.Points(
                glowGeo,
                new T.PointsMaterial({
                    map: halo,
                    size: 0.2,
                    transparent: true,
                    depthWrite: false,
                    blending: T.AdditiveBlending,
                    toneMapped: false,
                }),
            ),
        );
        // Gilt column of knops and collars.
        const column = [
            [0, 3.42],
            [0.03, 3.44],
            [0.05, 3.52],
            [0.03, 3.6],
            [0.06, 3.7],
            [0.035, 3.85],
            [0.07, 4.0],
            [0.04, 4.1],
            [0.06, 4.3],
            [0.035, 4.45],
            [0.08, 4.62],
            [0.04, 4.78],
            [0.06, 4.95],
            [0.035, 5.1],
            [0.07, 5.3],
            [0.11, 5.42],
            [0.16, 5.5],
            [0.12, 5.56],
            [0.05, 5.62],
            [0.03, 5.8],
            [0.025, H],
        ].map(([r, y]) => new T.Vector2(r, y));
        group.add(new T.Mesh(new T.LatheGeometry(column, 36), gold));
        // Crown: a ring of upright crystal spires.
        const crownRing = new T.Mesh(new T.TorusGeometry(0.2, 0.014, 8, 64), gold);
        crownRing.rotation.x = Math.PI / 2;
        crownRing.position.y = 5.5;
        group.add(crownRing);
        for (let k = 0; k < 14; k++) {
            const ang = (k / 14) * Math.PI * 2;
            const spire = new T.Mesh(new T.ConeGeometry(0.014, 0.16, 6), crystal);
            spire.position.set(Math.cos(ang) * 0.2, 5.59, Math.sin(ang) * 0.2);
            group.add(spire);
        }
        // Crystal ball and tassel below.
        const ball = new T.Mesh(new T.IcosahedronGeometry(0.075, 1), crystal);
        ball.position.y = 3.34;
        group.add(ball);
        const tassel = [];
        for (let k = 0; k < 10; k++) {
            const ang = (k / 10) * Math.PI * 2;
            tassel.push([Math.cos(ang) * 0.03, 3.26, Math.sin(ang) * 0.03, 1.2]);
        }
        place(drop, crystal, tassel, (v) => v[3]);
        group.position.set(x, 0, z);
        // Hangs from the ceiling: hidden on the model and during the flight down.
        group.userData.overhead = true;
        scene.add(group);
        const light = new T.PointLight("#ffdca4", 13, 12, 2);
        light.position.set(x, 4.4, z);
        scene.add(light);
        const fill = new T.PointLight("#ffe6c0", 4, 8, 2);
        fill.position.set(x, 3.5, z);
        scene.add(fill);
    }
    let beamTex = null;
    // Brightest at the lamp, fading toward the floor.
    function beamTexture() {
        return (beamTex ||= canvasTexture(
            8,
            256,
            (g) => {
                const grad = g.createLinearGradient(0, 0, 0, 256);
                grad.addColorStop(0, "rgba(255,240,215,1)");
                grad.addColorStop(1, "rgba(255,240,215,0)");
                g.fillStyle = grad;
                g.fillRect(0, 0, 8, 256);
            },
            { repeat: false },
        ));
    }
    function sculpture(x, z, kind) {
        // Black marble plinth with a brass band.
        const marble = material({ color: "#0b0b0c", roughness: 0.18, metalness: 0.1, envMapIntensity: 0.9 });
        const pw = 0.86,
            ph = 0.9;
        const plinth = new T.Mesh(new T.BoxGeometry(pw, ph, pw), marble);
        plinth.position.set(x, ph / 2, z);
        plinth.castShadow = plinth.receiveShadow = true;
        scene.add(plinth);
        const band = new T.Mesh(new T.BoxGeometry(pw + 0.012, 0.035, pw + 0.012), mats.brass);
        band.position.set(x, ph - 0.06, z);
        scene.add(band);
        solids.push(plinth);
        obstacles.push({ x0: x - pw / 2, x1: x + pw / 2, z0: z - pw / 2, z1: z + pw / 2 });
        const group = new T.Group();
        group.position.set(x, ph, z);
        if (kind === "twist") {
            // Slabs of travertine, black marble and brass, each turned a little further,
            // narrowing as they climb round a slim brass spine: a rising spiral.
            const n = 38,
                step = 0.058;
            const spine = new T.Mesh(new T.CylinderGeometry(0.018, 0.018, n * step + 0.1, 12), mats.brass);
            spine.position.y = (n * step + 0.1) / 2;
            group.add(spine);
            for (let k = 0; k < n; k++) {
                const kind3 = k % 4;
                const mat = kind3 === 3 ? mats.brass : kind3 === 1 ? marble : mats.travertine;
                const t = k / n;
                const slab = new T.Mesh(
                    new T.BoxGeometry(0.78 * (1 - t * 0.55), kind3 === 3 ? 0.022 : 0.045, 0.22 * (1 - t * 0.35)),
                    mat,
                );
                slab.position.y = 0.03 + k * step;
                slab.rotation.y = k * 0.13;
                slab.castShadow = slab.receiveShadow = true;
                group.add(slab);
            }
            const crown = new T.Mesh(new T.SphereGeometry(0.11, 32, 24), mats.brass);
            crown.position.y = n * step + 0.14;
            crown.castShadow = true;
            group.add(crown);
        } else {
            // An armillary sphere: nested brass rings on different axes round a polished
            // black core, wound with a fine knot, raised on a tapered stem.
            const cy = 1.05;
            const stem = new T.Mesh(new T.CylinderGeometry(0.03, 0.09, cy - 0.5, 20), mats.brass);
            stem.position.y = (cy - 0.5) / 2;
            group.add(stem);
            const foot = new T.Mesh(new T.CylinderGeometry(0.22, 0.26, 0.05, 32), mats.brass);
            foot.position.y = 0.025;
            group.add(foot);
            const core = new T.Mesh(
                new T.SphereGeometry(0.17, 40, 28),
                material({ color: "#0d0d0e", roughness: 0.08, metalness: 0.4, envMapIntensity: 1.6 }),
            );
            core.position.y = cy;
            group.add(core);
            const knot = new T.Mesh(new T.TorusKnotGeometry(0.25, 0.018, 320, 12, 3, 5), mats.brass);
            knot.position.y = cy;
            knot.rotation.set(0.35, 0.6, 0);
            group.add(knot);
            [
                [0.5, 0.026, [Math.PI / 2, 0, 0]],
                [0.5, 0.026, [0, 0, 0]],
                [0.43, 0.02, [Math.PI / 2, 0, 0.42]],
                [0.43, 0.02, [0.4, Math.PI / 2, 0]],
                [0.36, 0.016, [1.1, 0.5, 0.2]],
            ].forEach(([r, tube, rot]) => {
                const ring = new T.Mesh(new T.TorusGeometry(r, tube, 14, 120), mats.brass);
                ring.position.y = cy;
                ring.rotation.set(...rot);
                group.add(ring);
            });
            // The meridian ring rests in a fork on the stem.
            const fork = new T.Mesh(new T.TorusGeometry(0.56, 0.02, 10, 80, Math.PI), mats.brass);
            fork.position.y = cy;
            fork.rotation.z = Math.PI;
            group.add(fork);
            group.traverse((o) => o.isMesh && (o.castShadow = true));
        }
        scene.add(group);
        // A tight key light from above, and a wash down the tambour behind.
        const toward = x < W / 2 ? 1 : -1;
        // Straight down from a ceiling can, with a faint visible beam.
        spot([x, H - 0.12, z], [x, ph + 0.9, z], 60, 0.24, "#fff1dc", true, true);
        const beamH = H - 0.2 - ph;
        const beam = new T.Mesh(
            new T.CylinderGeometry(0.06, Math.tan(0.24) * beamH + 0.06, beamH, 40, 1, true),
            new T.MeshBasicMaterial({
                map: beamTexture(),
                transparent: true,
                opacity: 0.16,
                blending: T.AdditiveBlending,
                depthWrite: false,
                side: T.DoubleSide,
                toneMapped: false,
            }),
        );
        beam.position.set(x, ph + beamH / 2, z);
        beam.userData.overhead = true;
        scene.add(beam);
        spot([x + toward * 0.9, H - 0.1, z], [x - toward * 1.1, 0.4, z], 12, 0.42, "#ffd9a6", false, false);
    }
    function spot(from, to, intensity, angle, color = "#ffe9cc", shadow = false, can = true, stem = false) {
        const s = new T.SpotLight(color, intensity, 14, angle, 0.7, 2);
        s.position.set(...from);
        s.target.position.set(...to);
        if (shadow) {
            s.castShadow = true;
            s.shadow.mapSize.set(1024, 1024);
            s.shadow.bias = -0.0004;
            // Spots only ever light still sculpture: render the shadow map once, not every frame.
            s.shadow.autoUpdate = false;
            s.shadow.needsUpdate = true;
        }
        scene.add(s, s.target);
        if (!can) return s;
        // A track-light can, aimed at its subject.
        const body = new T.Mesh(new T.CylinderGeometry(0.05, 0.06, 0.18, 20), mats.black);
        body.position.set(...from);
        body.lookAt(...to);
        body.rotateX(Math.PI / 2);
        const lens = new T.Mesh(new T.CircleGeometry(0.045, 20), new T.MeshBasicMaterial({ color: "#fff6e4" }));
        lens.position.y = 0.091;
        lens.rotation.x = -Math.PI / 2;
        body.add(lens);
        scene.add(body);
        // A can with no track above it hangs from the ceiling on a slim rod.
        if (stem && H - from[1] > 0.2) {
            const len = H - from[1];
            const rod = new T.Mesh(new T.CylinderGeometry(0.007, 0.007, len, 8), mats.black);
            rod.position.set(from[0], from[1] + len / 2, from[2]);
            rod.userData.overhead = true;
            scene.add(rod);
        }
        return s;
    }
    // Suspended lighting track on slim rods, as in tall galleries.
    function track(axis, a0, a1, b, y) {
        const g = axis === "x" ? new T.BoxGeometry(a1 - a0, 0.035, 0.045) : new T.BoxGeometry(0.045, 0.035, a1 - a0);
        const m = new T.Mesh(g, mats.black);
        axis === "x" ? m.position.set((a0 + a1) / 2, y, b) : m.position.set(b, y, (a0 + a1) / 2);
        scene.add(m);
        if (H - y < 0.2) return;
        for (let a = a0 + 0.4; a <= a1 - 0.3; a += 2.8) {
            const rod = new T.Mesh(new T.CylinderGeometry(0.006, 0.006, H - y, 6), mats.black);
            axis === "x" ? rod.position.set(a, (H + y) / 2, b) : rod.position.set(b, (H + y) / 2, a);
            scene.add(rod);
        }
    }

    const loader = new T.TextureLoader();
    let pending = 0,
        loaded = 0;
    function progress() {
        loading.querySelector("i").style.setProperty("--p", pending ? loaded / pending : 1);
        if (built && loaded >= pending) loading.classList.add("is-done");
    }
    function loadTexture(src, done) {
        pending++;
        progress();
        const finish = () => {
            loaded++;
            progress();
        };
        loader.load(
            src,
            (t) => {
                t.encoding = T.sRGBEncoding;
                t.anisotropy = renderer.capabilities.getMaxAnisotropy();
                done(t);
                finish();
            },
            undefined,
            finish,
        );
    }
    // A still frame for videos that have no poster image.
    function videoStill(src, done) {
        const v = document.createElement("video");
        v.muted = true;
        v.playsInline = true;
        v.preload = "auto";
        v.src = src;
        v.addEventListener("loadedmetadata", () => (v.currentTime = Math.min(1, v.duration / 3)), { once: true });
        v.addEventListener(
            "seeked",
            () => {
                const t = new T.VideoTexture(v);
                t.encoding = T.sRGBEncoding;
                done(t, v.videoWidth / v.videoHeight);
            },
            { once: true },
        );
    }

    /* ------------------------------------------------------------ ambient light */
    // Screens bleed their own colour onto the wall behind and the floor below.
    let glowTex, haloTex;
    function glowTextures() {
        glowTex = canvasTexture(
            512,
            512,
            (g) => {
                g.shadowColor = "#fff";
                g.shadowBlur = 90;
                g.fillStyle = "#fff";
                for (let i = 0; i < 3; i++) g.fillRect(128, 128, 256, 256);
            },
            { repeat: false },
        );
        haloTex = canvasTexture(
            256,
            256,
            (g) => {
                const grad = g.createRadialGradient(128, 128, 0, 128, 128, 128);
                grad.addColorStop(0, "rgba(255,255,255,.9)");
                grad.addColorStop(0.45, "rgba(255,255,255,.3)");
                grad.addColorStop(1, "rgba(255,255,255,0)");
                g.fillStyle = grad;
                g.fillRect(0, 0, 256, 256);
            },
            { repeat: false },
        );
    }
    const glowMaterial = (tex, opacity) =>
        new T.MeshBasicMaterial({
            map: tex,
            transparent: true,
            opacity,
            blending: T.AdditiveBlending,
            depthWrite: false,
            toneMapped: false,
            color: "#000",
        });
    const sampler = document.createElement("canvas");
    sampler.width = sampler.height = 8;
    const samplePen = sampler.getContext("2d", { willReadFrequently: true });
    function averageColor(source) {
        try {
            samplePen.drawImage(source, 0, 0, 8, 8);
            const d = samplePen.getImageData(0, 0, 8, 8).data;
            let r = 0,
                g = 0,
                b = 0;
            for (let i = 0; i < d.length; i += 4) ((r += d[i]), (g += d[i + 1]), (b += d[i + 2]));
            const c = new T.Color(r / 16320, g / 16320, b / 16320);
            const hsl = {};
            c.getHSL(hsl);
            // Richer and never fully dark, like a bias light.
            return c.setHSL(hsl.h, Math.min(1, hsl.s * 1.35), Math.max(0.32, Math.min(0.62, hsl.l)));
        } catch {
            return new T.Color("#8a8f9c");
        }
    }
    function setGlow(art, color) {
        if (!art.glow) return;
        art.glow.material.color.copy(color);
        if (art.halo) art.halo.material.color.copy(color);
    }

    /* ------------------------------------------------------------ works */
    // Wall label: sized to be read from where the guided walk stands.
    const PLACARD_W = 0.52,
        PLACARD_H = 0.152;
    function placard(art) {
        const { s } = art;
        const dark = isDark(galleryFinish(s.hall));
        const kind = s.work.kind === "video" ? "Moving image" : s.work.kind === "website" ? "Website" : "Print";
        const tex = textTexture(
            [
                // media stands: centred in the label; wall labels: set flush left
                {
                    text: s.work.name,
                    font: '600 84px "Noto Serif KR", serif',
                    x: s.kiosk ? 512 : 44,
                    y: 130,
                    align: s.kiosk ? "center" : undefined,
                },
                {
                    text: (s.work.room || "웹") + "  ·  " + kind,
                    font: '500 46px "Pretendard", sans-serif',
                    align: s.kiosk ? "center" : undefined,
                    x: s.kiosk ? 512 : 48,
                    y: 228,
                    alpha: 0.72,
                    spacing: "5px",
                },
            ],
            1024,
            300,
            dark ? "#f2ebdf" : "#1e1a15",
            dark ? "#1b1916" : "#f7f3ec",
        );
        tex.anisotropy = 8;
        const m = new T.Mesh(new T.BoxGeometry(PLACARD_W, PLACARD_H, 0.008), [
            mats.black,
            mats.black,
            mats.black,
            mats.black,
            material({ map: tex, roughness: 0.6 }),
            mats.black,
        ]);
        art.group.add(m);
        art.placard = m;
        m.userData.art = art;
    }
    // Fit the picture inside its slot like a framed print or a screen.
    function fitArt(art, aspect) {
        const { s } = art;
        let w = s.w,
            h = s.h;
        if (aspect > w / h) h = w / aspect;
        else w = h * aspect;
        art.size = { w, h };
        art.picture.scale.set(w, h, 1);
        const b = art.screen ? 0.04 : 0.03;
        art.frame.scale.set(w + 2 * b, h + 2 * b, 1);
        if (art.mirror) art.mirror.scale.set(w, -h, 1);
        if (art.glow) art.glow.scale.set(w * 1.5 + 0.3, h * 1.5 + 0.3, 1);
        if (art.halo) art.halo.scale.set(w * 1.8 + 0.6, 1.9, 1);
        if (art.placard && s.kiosk) {
            // Media stands: the label sits on the stand itself, centred under the screen.
            art.placard.position.set(0, -h / 2 - 0.14 - PLACARD_H / 2, -0.004);
        } else if (art.placard) {
            const beside = s.labelRight || (s.slot - w) / 2 > PLACARD_W + 0.3;
            art.placard.position.set(
                beside ? w / 2 + 0.16 + PLACARD_W / 2 : w / 2 - PLACARD_W / 2,
                // Graphic Studio: a little below the print's middle.
                s.labelRight ? -h / 4 : beside ? 1.32 - art.centerY : -h / 2 - 0.1 - PLACARD_H / 2,
                -0.026,
            );
        }
    }
    function setPicture(art, t) {
        const m = art.picture.material;
        m.map = t;
        m.color.set(art.screen ? "#f2f2f2" : "#ffffff");
        m.needsUpdate = true;
        if (art.mirror) {
            art.mirror.material.map = t;
            art.mirror.material.needsUpdate = true;
        }
    }
    function addArt(s) {
        const finish = galleryFinish(s.hall);
        const screen = s.work.kind !== "image";
        const { x, z, normal } = s;
        const rotY = Math.atan2(normal[0], normal[1]);
        const centerY = EYE;
        const group = new T.Group();
        group.position.set(x, centerY, z);
        group.rotation.y = rotY;
        if (s.kiosk) {
            // A tall free-standing media monolith with the screen at eye height.
            const top = centerY + s.h / 2 + 0.22;
            const body = new T.Mesh(new T.BoxGeometry(s.w + 0.18, top, 0.24), mats.black);
            body.position.set(0, top / 2 - centerY, -0.13);
            body.castShadow = body.receiveShadow = true;
            const plinth = new T.Mesh(new T.BoxGeometry(s.w + 0.34, 0.04, 0.52), mats.brass);
            plinth.position.set(0, 0.02 - centerY, -0.13);
            group.add(body, plinth);
            const front = z + normal[1] * 0.12,
                back = z - normal[1] * 0.4;
            obstacles.push({
                x0: x - s.w / 2 - 0.17,
                x1: x + s.w / 2 + 0.17,
                z0: Math.min(front, back),
                z1: Math.max(front, back),
            });
            blockers.push(body);
            solids.push(body);
        }
        const frame = new T.Mesh(new T.BoxGeometry(1, 1, 0.04), screen ? mats.bezel : mats.black);
        frame.position.z = -0.008;
        frame.castShadow = true;
        const pictureMat = screen
            ? new T.MeshBasicMaterial({ color: "#1a1a1a", toneMapped: false })
            : material({ color: "#ffffff", roughness: 0.42, envMapIntensity: 0.2 });
        const picture = new T.Mesh(new T.PlaneGeometry(1, 1), pictureMat);
        picture.position.z = 0.0125;
        group.add(frame, picture);
        scene.add(group);
        const art = { s, group, frame, picture, screen, normal, centerY, x, z, size: { w: s.w, h: s.h } };
        if (screen && isDark(finish)) {
            // The polished floor of the dark rooms mirrors each glowing screen.
            const mirror = new T.Mesh(
                new T.PlaneGeometry(1, 1),
                new T.MeshBasicMaterial({ color: "#4a4a4a", toneMapped: false, side: T.DoubleSide }),
            );
            mirror.position.set(x + normal[0] * 0.02, -centerY, z + normal[1] * 0.02);
            mirror.rotation.y = rotY;
            scene.add(mirror);
            art.mirror = mirror;
        }
        if (screen) {
            const dark = isDark(finish);
            art.glow = new T.Mesh(new T.PlaneGeometry(1, 1), glowMaterial(glowTex, dark ? 0.32 : 0.14));
            art.glow.position.z = s.kiosk ? -0.004 : -0.027;
            art.glow.renderOrder = 2;
            group.add(art.glow);
            if (dark) {
                art.halo = new T.Mesh(new T.PlaneGeometry(1, 1), glowMaterial(haloTex, 0.28));
                art.halo.rotation.set(-Math.PI / 2, 0, rotY);
                art.halo.position.set(x + normal[0] * 0.9, 0.006, z + normal[1] * 0.9);
                art.halo.renderOrder = 3;
                scene.add(art.halo);
            }
        }
        placard(art);
        fitArt(art, s.w / s.h);
        const work = s.work;
        // Prints load their full-size source; a very tall page scrolls inside its frame.
        const src = work.kind === "image" ? work.src || work.poster : work.poster;
        if (src)
            loadTexture(src, (t) => {
                const aspect = t.image.width / t.image.height;
                art.poster = t;
                art.tone = averageColor(t.image);
                setGlow(art, art.tone);
                if (aspect < 0.5) {
                    art.scroll = { view: 0.75, fraction: aspect / 0.75, pos: 0 };
                    t.repeat.set(1, art.scroll.fraction);
                    t.offset.set(0, 1 - art.scroll.fraction);
                    setPicture(art, t);
                    fitArt(art, 0.75);
                } else if (work.kind === "website") {
                    // Every site hangs on the same 16:10 display; crop odd captures to fit.
                    const screenAspect = 1.6;
                    if (aspect > screenAspect) {
                        t.repeat.set(screenAspect / aspect, 1);
                        t.offset.set((1 - t.repeat.x) / 2, 0);
                    } else {
                        t.repeat.set(1, aspect / screenAspect);
                        t.offset.set(0, 1 - t.repeat.y);
                    }
                    setPicture(art, t);
                    fitArt(art, screenAspect);
                } else {
                    setPicture(art, t);
                    fitArt(art, aspect);
                }
            });
        else if (work.src && work.kind === "video")
            videoStill(work.src, (t, aspect) => {
                art.poster = t;
                art.tone = averageColor(t.image);
                setGlow(art, art.tone);
                setPicture(art, t);
                fitArt(art, aspect);
            });
        frame.userData.art = picture.userData.art = art;
        arts.push(art);
        if (!screen) spot([x + normal[0] * 1.9, 5.38, z + normal[1] * 1.9], [x, centerY, z], 52, 0.4);
        return art;
    }
    function hangWorks() {
        halls.forEach((hall, i) => {
            const list = exhibitionRoute(hall).map((item) => item.work);
            // Curated hang in the Web Gallery: these pairs trade places.
            for (const [a, b] of [
                ["site-1-2_Marshall", "site-15_DessertReact"],
                ["site-on_and_on", "site-1-3_car"],
            ]) {
                const ia = list.findIndex((w) => w.slug === a),
                    ib = list.findIndex((w) => w.slug === b);
                if (ia >= 0 && ib >= 0) [list[ia], list[ib]] = [list[ib], list[ia]];
            }
            const plan = LAYOUT[i];
            const counts = plan.walls.map((w) => w.count);
            const total = () => counts.reduce((a, b) => a + b, 0);
            // Match the room's actual list, adding slots to the roomiest wall.
            while (total() < list.length) {
                let best = 0;
                plan.walls.forEach((w, k) => {
                    if (
                        (w.a1 - w.a0) / (counts[k] + 1) >
                        (plan.walls[best].a1 - plan.walls[best].a0) / (counts[best] + 1)
                    )
                        best = k;
                });
                counts[best]++;
            }
            for (let k = counts.length - 1; total() > list.length; k = (k - 1 + counts.length) % counts.length)
                if (counts[k]) counts[k]--;
            let next = 0;
            plan.walls.forEach((w, k) => {
                const n = counts[k];
                if (!n) return;
                const margin = w.kiosk ? 0.3 : 0.55;
                const slot = (w.a1 - w.a0 - margin * 2) / n;
                const offset = w.kiosk ? 0 : 0.03;
                for (let j = 0; j < n; j++) {
                    const work = list[next++];
                    if (!work) return;
                    const idx = w.rev ? n - 1 - j : j;
                    let along = w.a0 + margin + slot * (idx + 0.5);
                    const at = w.at + (w.kiosk ? 0 : w.n[0] * offset + w.n[1] * offset);
                    // Graphic Studio: the label hangs to the right of each print, so the
                    // print shifts left within its slot to make room for it.
                    const labelRight = i === 0 && !w.kiosk;
                    let maxW = w.kiosk ? plan.size[0] : Math.min(plan.size[0], slot * 0.84);
                    if (labelRight) {
                        const shift = (0.16 + PLACARD_W) / 2;
                        // Viewer's right along the wall: +x for a wall facing +z, etc.
                        along -= (w.run === "x" ? w.n[1] : -w.n[0]) * shift;
                        maxW = Math.min(maxW, slot - 2 * shift - 0.2);
                    }
                    addArt({
                        hall,
                        work,
                        order: next,
                        x: w.run === "x" ? along : at,
                        z: w.run === "x" ? at : along,
                        normal: w.n,
                        w: maxW,
                        h: plan.size[1],
                        slot,
                        kiosk: !!w.kiosk,
                        labelRight,
                    });
                }
            });
        });
    }

    /* ------------------------------------------------------------ scenery */
    let waterMat = null;
    function scenery() {
        // An ocean view beyond the Web Gallery's east window: the horizon sits at eye
        // height, a low sun lays a glittering path across the water.
        const sea = canvasTexture(
            2048,
            1024,
            (g, w, h) => {
                const horizon = Math.round(h * 0.72);
                const sky = g.createLinearGradient(0, 0, 0, horizon);
                sky.addColorStop(0, "#5f9fd3");
                sky.addColorStop(0.55, "#a8d0ea");
                sky.addColorStop(0.9, "#efe4cf");
                sky.addColorStop(1, "#f8e8cc");
                g.fillStyle = sky;
                g.fillRect(0, 0, w, horizon);
                // Soft clouds.
                g.save();
                g.shadowColor = "rgba(255,255,255,.9)";
                g.shadowBlur = 60;
                for (let i = 0; i < 26; i++) {
                    const cx = rand() * w,
                        cy = horizon * (0.15 + rand() * 0.55),
                        rw = 120 + rand() * 260;
                    g.fillStyle = `rgba(255,255,255,${0.18 + rand() * 0.22})`;
                    g.beginPath();
                    g.ellipse(cx, cy, rw, rw * (0.18 + rand() * 0.12), 0, 0, Math.PI * 2);
                    g.fill();
                }
                g.restore();
                // Low sun and its glow.
                const sunX = w * 0.62,
                    sunY = horizon - 70;
                const glow = g.createRadialGradient(sunX, sunY, 0, sunX, sunY, 420);
                glow.addColorStop(0, "rgba(255,246,220,1)");
                glow.addColorStop(0.12, "rgba(255,236,196,.85)");
                glow.addColorStop(1, "rgba(255,226,180,0)");
                g.fillStyle = glow;
                g.fillRect(0, 0, w, horizon + 40);
                // A hazy headland far off to the left.
                g.fillStyle = "rgba(120,150,170,.45)";
                g.beginPath();
                g.moveTo(0, horizon);
                g.bezierCurveTo(w * 0.08, horizon - 70, w * 0.16, horizon - 40, w * 0.26, horizon);
                g.closePath();
                g.fill();
                // Water: hazy at the horizon, deep teal toward the shore.
                const water = g.createLinearGradient(0, horizon, 0, h);
                water.addColorStop(0, "#9cc3cf");
                water.addColorStop(0.18, "#3f8aa3");
                water.addColorStop(0.6, "#1f6a83");
                water.addColorStop(1, "#2a8098");
                g.fillStyle = water;
                g.fillRect(0, horizon, w, h - horizon);
                // Wave streaks, closer together toward the horizon.
                for (let i = 0; i < 520; i++) {
                    const t = Math.pow(rand(), 1.8);
                    const y = horizon + 2 + t * (h - horizon);
                    const len = 20 + t * 220;
                    g.strokeStyle = `rgba(255,255,255,${0.06 + rand() * 0.12})`;
                    g.lineWidth = 1 + t * 3;
                    const x = rand() * w;
                    g.beginPath();
                    g.moveTo(x, y);
                    g.lineTo(x + len, y + (rand() - 0.5) * 2);
                    g.stroke();
                }
                // The sun's glitter path.
                for (let i = 0; i < 420; i++) {
                    const t = Math.pow(rand(), 1.4);
                    const y = horizon + 3 + t * (h - horizon);
                    const spread = 30 + t * 260;
                    const x = sunX + (rand() - 0.5) * spread * 2;
                    g.fillStyle = `rgba(255,244,214,${0.35 + rand() * 0.5})`;
                    g.fillRect(x, y, 6 + t * 40, 1.5 + t * 3);
                }
                g.fillStyle = "rgba(255,255,255,.55)";
                g.fillRect(0, horizon - 1, w, 2);
            },
            { repeat: false },
        );
        // Far beyond the water; the plane spans 200 m high with eye height (1.6 m) 72% of the way down.
        const backdrop = new T.Mesh(
            new T.PlaneGeometry(400, 200),
            new T.MeshBasicMaterial({ map: sea, toneMapped: false }),
        );
        backdrop.position.set(W + 96, 45.6, 4.5);
        backdrop.rotation.y = -Math.PI / 2;
        backdrop.userData.exterior = true;
        scene.add(backdrop);
        // A pale stone terrace with a glass balustrade, then the sea.
        const terrace = new T.Mesh(
            new T.PlaneGeometry(3.2, 12),
            material({ map: stone(["#e6dfd1", "#e1d9ca", "#ebe4d7"], "rgba(0,0,0,.15)"), roughness: 0.55 }),
        );
        terrace.rotation.x = -Math.PI / 2;
        terrace.position.set(W + 0.3 + 1.6, -0.02, 4.5);
        terrace.userData.exterior = true;
        scene.add(terrace);
        // Live water: rolling swells, glinting crests and a shimmering path toward the sun.
        waterMat = new T.ShaderMaterial({
            uniforms: {
                uTime: { value: 0 },
                uCam: { value: new T.Vector3() },
                uSun: { value: new T.Vector2(1, 0.25).normalize() },
            },
            vertexShader: `
                varying vec3 vW;
                void main() {
                    vW = (modelMatrix * vec4(position, 1.0)).xyz;
                    gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
                }`,
            fragmentShader: `
                uniform float uTime;
                uniform vec3 uCam;
                uniform vec2 uSun;
                varying vec3 vW;
                float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
                void main() {
                    vec2 p = vW.xz;
                    float d = length(p - uCam.xz);
                    float far = clamp(d / 85.0, 0.0, 1.0);
                    float swell = sin(p.x * 0.55 + uTime * 0.9) * 0.5
                        + sin(p.y * 0.9 - uTime * 0.7 + p.x * 0.3) * 0.35
                        + sin((p.x + p.y) * 2.1 + uTime * 1.8) * 0.15;
                    vec3 deep = vec3(0.10, 0.40, 0.49);
                    vec3 haze = vec3(0.64, 0.78, 0.82);
                    vec3 col = mix(deep, haze, pow(far, 0.55));
                    col += swell * 0.045 * (1.0 - far);
                    float crest = smoothstep(0.78, 0.97, sin(p.x * 2.4 + uTime * 1.6 + sin(p.y * 1.3 + uTime * 0.8) * 1.6) * 0.5 + 0.5);
                    col += crest * 0.09 * (1.0 - far);
                    vec2 dir = normalize(p - uCam.xz);
                    float side = abs(dir.x * uSun.y - dir.y * uSun.x);
                    float path = smoothstep(0.14, 0.0, side) * step(0.0, dot(dir, uSun));
                    float glint = step(0.86, hash(floor(p * 5.0 + vec2(uTime * 1.3, uTime * 0.6))));
                    col += path * (0.14 + glint * 0.85);
                    gl_FragColor = vec4(col, 1.0);
                }`,
        });
        const water = new T.Mesh(new T.PlaneGeometry(94.5, 180), waterMat);
        water.userData.sea = true;
        water.rotation.x = -Math.PI / 2;
        water.position.set(W + 47.25, -1, 4.5);
        water.userData.exterior = true;
        scene.add(water);
        const edge = new T.Mesh(new T.BoxGeometry(0.2, 1, 12), material({ color: "#d9d1c2", roughness: 0.6 }));
        edge.position.set(W + 3.5, -0.52, 4.5);
        edge.userData.exterior = true;
        scene.add(edge);
        const rail = new T.Mesh(new T.BoxGeometry(0.05, 0.05, 12), mats.brass);
        rail.position.set(W + 3.5, 1.1, 4.5);
        rail.userData.exterior = true;
        scene.add(rail);
        const balustrade = new T.Mesh(
            new T.PlaneGeometry(12, 1.08),
            material({
                color: "#e8f2f4",
                roughness: 0.05,
                transparent: true,
                opacity: 0.16,
                envMapIntensity: 1.2,
                side: T.DoubleSide,
            }),
        );
        balustrade.rotation.y = -Math.PI / 2;
        balustrade.position.set(W + 3.5, 0.54, 4.5);
        balustrade.userData.exterior = true;
        scene.add(balustrade);
        const glass = new T.Mesh(
            new T.PlaneGeometry(6.4, 5.35),
            material({
                color: "#dfe8ea",
                roughness: 0.04,
                metalness: 0.1,
                transparent: true,
                opacity: 0.1,
                envMapIntensity: 1.2,
            }),
        );
        glass.position.set(W + 0.12, 0.05 + 5.35 / 2, 4.5);
        glass.rotation.y = -Math.PI / 2;
        scene.add(glass);
        for (const zz of [1.3, 2.9, 4.5, 6.1, 7.7]) {
            const m = new T.Mesh(new T.BoxGeometry(0.06, 5.35, 0.06), mats.black);
            m.position.set(W + 0.1, 0.05 + 5.35 / 2, zz);
            scene.add(m);
        }
        for (const yy of [0.08, 2.9, 5.35]) {
            const m = new T.Mesh(new T.BoxGeometry(0.08, 0.06, 6.4), mats.black);
            m.position.set(W + 0.1, yy, 4.5);
            scene.add(m);
        }
        // The glazed front doors open onto a bright forecourt.
        const outside = new T.Mesh(
            new T.PlaneGeometry(8, 6),
            new T.MeshBasicMaterial({ color: "#f8f1e4", toneMapped: false }),
        );
        outside.position.set(J.x, 3, D + 2.5);
        outside.rotation.y = Math.PI;
        outside.userData.exterior = true;
        scene.add(outside);
        const court = new T.Mesh(new T.PlaneGeometry(6, 3), material({ color: "#cfc6b4", roughness: 0.9 }));
        court.rotation.x = -Math.PI / 2;
        court.position.set(J.x, -0.01, D + 1.5);
        court.userData.exterior = true;
        scene.add(court);
        const head = new T.Mesh(new T.BoxGeometry(2.66, 0.08, 0.34), mats.brass);
        head.position.set(J.x, 3.42, D + 0.15);
        scene.add(head);
        exitSign(J.x, 3.82, D - 0.05);
        for (const side of [-1, 1]) {
            const jamb = new T.Mesh(new T.BoxGeometry(0.04, 3.4, 0.34), mats.brass);
            jamb.position.set(J.x + side * 1.3, 1.7, D + 0.15);
            scene.add(jamb);
        }
    }
    // A lit green emergency-exit sign: a running figure heading for a doorway.
    function exitSign(x, y, z, rotY = Math.PI) {
        const tex = canvasTexture(
            900,
            300,
            (g, w, h) => {
                const bg = g.createLinearGradient(0, 0, 0, h);
                bg.addColorStop(0, "#2fd47e");
                bg.addColorStop(1, "#17b863");
                g.fillStyle = bg;
                g.fillRect(0, 0, w, h);
                g.strokeStyle = "rgba(255,255,255,.85)";
                g.lineWidth = 6;
                g.strokeRect(10, 10, w - 20, h - 20);
                // Doorway.
                g.fillStyle = "#ffffff";
                g.fillRect(470, 46, 150, 210);
                g.fillStyle = "#1fc46e";
                g.fillRect(492, 66, 106, 190);
                // Running figure, mid-stride toward the door.
                g.strokeStyle = "#ffffff";
                g.fillStyle = "#ffffff";
                g.lineCap = "round";
                g.lineJoin = "round";
                g.lineWidth = 30;
                g.beginPath();
                g.arc(410, 78, 24, 0, Math.PI * 2);
                g.fill();
                const line = (pts) => {
                    g.beginPath();
                    pts.forEach(([px, py], i) => (i ? g.lineTo(px, py) : g.moveTo(px, py)));
                    g.stroke();
                };
                line([
                    [392, 118],
                    [362, 190],
                ]); // torso
                line([
                    [386, 132],
                    [430, 150],
                    [452, 128],
                ]); // front arm
                line([
                    [386, 132],
                    [345, 140],
                    [322, 172],
                ]); // back arm
                line([
                    [362, 190],
                    [404, 214],
                    [400, 256],
                ]); // front leg
                line([
                    [362, 190],
                    [330, 226],
                    [292, 232],
                ]); // back leg
                g.font = '700 54px "Pretendard", sans-serif';
                g.textBaseline = "middle";
                g.fillText("비상구", 652, 120);
                g.font = '800 58px "Pretendard", sans-serif';
                g.fillText("EXIT", 652, 190);
                g.font = '700 44px "Pretendard", sans-serif';
                g.fillText("⟶", 80, 150);
            },
            { repeat: false },
        );
        const box = new T.Group();
        const body = new T.Mesh(
            new T.BoxGeometry(0.96, 0.34, 0.07),
            material({ color: "#d9dcd8", roughness: 0.4, metalness: 0.3 }),
        );
        box.add(body);
        const face = new T.Mesh(
            new T.PlaneGeometry(0.9, 0.3),
            new T.MeshBasicMaterial({ map: tex, toneMapped: false }),
        );
        face.position.z = 0.036;
        box.add(face);
        const halo = new T.Mesh(
            new T.PlaneGeometry(2.1, 1.2),
            new T.MeshBasicMaterial({
                map: frameGlow(0.96, 0.34, 0.55, 0.6, 3),
                color: "#4dff9a",
                transparent: true,
                opacity: 0.35,
                blending: T.AdditiveBlending,
                depthWrite: false,
                toneMapped: false,
            }),
        );
        halo.position.z = -0.03;
        box.add(halo);
        box.position.set(x, y, z);
        box.rotation.y = rotY;
        scene.add(box);
    }
    function environment() {
        // A neutral studio box, prefiltered for reflections on stone, brass and glass.
        const env = new T.Scene();
        const room = new T.Mesh(
            new T.BoxGeometry(20, 8, 20),
            new T.MeshBasicMaterial({ color: "#3a3631", side: T.BackSide }),
        );
        room.position.y = 3;
        env.add(room);
        const panel = (x, y, z, w, d, c) => {
            const m = new T.Mesh(new T.PlaneGeometry(w, d), new T.MeshBasicMaterial({ color: c, side: T.DoubleSide }));
            m.position.set(x, y, z);
            m.rotation.x = Math.PI / 2;
            env.add(m);
        };
        panel(0, 6.9, 0, 12, 2, "#ffffff");
        panel(0, 6.9, -4, 12, 1.5, "#fff6ea");
        panel(0, 6.9, 4, 12, 1.5, "#fff6ea");
        const side = new T.Mesh(new T.PlaneGeometry(6, 4), new T.MeshBasicMaterial({ color: "#e9f1f5" }));
        side.position.set(9.9, 3, 0);
        side.rotation.y = -Math.PI / 2;
        env.add(side);
        const pm = new T.PMREMGenerator(renderer);
        scene.environment = pm.fromScene(env, 0.04).texture;
        pm.dispose();
    }
    let theaterFilm = null,
        theaterTexture = null,
        theaterScreen = null,
        theaterPoster = null;
    let theaterSpill = null,
        theaterGlow = null,
        theaterHalo = null;
    function tintTheater(c) {
        theaterGlow.material.color.copy(c);
        theaterHalo.material.color.copy(c);
        theaterSpill.color.copy(c).lerp(new T.Color("#ffffff"), 0.4);
    }
    function buildTheater() {
        const { x0, x1, z0, z1 } = THEATER;
        floorPlane(x0, x1, z0, z1, mats.floor.theater);
        ceilingPlane(x0, x1, z0, z1, mats.ceiling.dark, true);
        wall("z", z0 - 0.3, z1 - 0.3, x0 - 0.3, x0);
        wall("z", z0 - 0.3, z1 - 0.3, x1, x1 + 0.3);
        wall("x", x0 - 0.3, x1 + 0.3, z0 - 0.3, z0);
        // Facing the north corridor, with the portal.
        wall("x", x0 - 0.3, x1 + 0.3, z1 - 0.3, z1, [{ c: J.x, w: 3, y0: 0, y1: 3.6 }]);
        // Brass portal from the main hall.
        for (const side of [-1, 1]) {
            const jamb = new T.Mesh(new T.BoxGeometry(0.035, 3.6, 0.33), mats.brass);
            jamb.position.set(J.x + side * 1.483, 1.8, z1 - 0.15);
            scene.add(jamb);
        }
        const head = new T.Mesh(new T.BoxGeometry(3, 0.035, 0.33), mats.brass);
        head.position.set(J.x, 3.6, z1 - 0.15);
        scene.add(head);
        // Ambient light around the portal: an LED line inside the casing and a warm
        // glow spilling onto the timber around it.
        const led = new T.MeshBasicMaterial({ color: "#ffd9a6", toneMapped: false, transparent: true, opacity: 0 });
        for (const [w, h, x, y] of [
            [0.018, 3.56, J.x - 1.455, 1.78],
            [0.018, 3.56, J.x + 1.455, 1.78],
            [2.93, 0.018, J.x, 3.57],
        ]) {
            const strip = new T.Mesh(new T.BoxGeometry(w, h, 0.01), led);
            strip.position.set(x, y, z1 + 0.02);
            scene.add(strip);
        }
        const portalGlow = new T.Mesh(
            new T.PlaneGeometry(3 + 1.6, 3.6 + 1.6),
            new T.MeshBasicMaterial({
                map: frameGlow(3, 3.6, 0.8, 0.5, 3),
                color: "#ffcf96",
                transparent: true,
                opacity: 0.5,
                blending: T.AdditiveBlending,
                depthWrite: false,
                toneMapped: false,
            }),
        );
        portalGlow.position.set(J.x, 1.8, z1 + 0.006);
        portalGlow.userData.decal = true;
        portalGlow.material.opacity = 0;
        scene.add(portalGlow);
        portalLights.push({ led, glow: portalGlow, cx: J.x, z: z1, reach: 5.5, level: 0 });
        // "CINEMA" in brass over the doors, on the corridor side.
        const cinemaSign = textTexture(
            [
                {
                    text: "CINEMA",
                    font: '600 150px "Cormorant Garamond", serif',
                    x: 600,
                    y: 140,
                    align: "center",
                    spacing: 40,
                },
            ],
            1200,
            200,
            "#dcc092",
        );
        decal(cinemaSign, 1.8, 0.3, J.x, 3.98, z1 + 0.014, 0, { rough: 0.3, metal: 0.75, glowStrength: 1.05 });
        // Wayfinding to the gardens, either side of the doors: west to the mountains, east to the sea.
        const gardenSign = (dir, en) =>
            canvasTexture(
                900,
                300,
                (g, w, h) => {
                    g.clearRect(0, 0, w, h);
                    g.fillStyle = "#dcc092";
                    g.strokeStyle = "#dcc092";
                    // The arrow: a shaft and an open chevron.
                    const ax = dir < 0 ? 120 : w - 120,
                        ay = 150;
                    g.lineWidth = 14;
                    g.lineCap = "round";
                    g.lineJoin = "round";
                    g.beginPath();
                    g.moveTo(ax - dir * 90, ay);
                    g.lineTo(ax + dir * 70, ay);
                    g.moveTo(ax + dir * 20, ay - 50);
                    g.lineTo(ax + dir * 70, ay);
                    g.lineTo(ax + dir * 20, ay + 50);
                    g.stroke();
                    const tx = dir < 0 ? 270 : w - 270;
                    g.textAlign = dir < 0 ? "left" : "right";
                    g.font = '500 92px "Noto Serif KR", serif';
                    g.fillText("정원 가는 길", tx, 140);
                    g.font = '600 50px "Cormorant Garamond", serif';
                    if ("letterSpacing" in g) g.letterSpacing = "8px";
                    g.fillText(en.toUpperCase(), tx, 222);
                },
                { repeat: false },
            );
        for (const [dir, en] of [
            [-1, "Mountain Garden"],
            [1, "Ocean Garden"],
        ])
            decal(gardenSign(dir, en), 1.8, 0.6, J.x + dir * 3.75, 2.1, z1 + 0.014, 0, {
                rough: 0.3,
                metal: 0.75,
                glowStrength: 1.05,
            });
        // At each end of the corridor, on a tall plinth under crossed spotlights: a bronze
        // knot at the west end, a marble statue at the east.
        const bronze = material({ color: "#8a6a45", metalness: 0.9, roughness: 0.3, envMapIntensity: 1.5 });
        const marble = material({ color: "#f1ece3", roughness: 0.28, envMapIntensity: 0.9 });
        // The statue: the same jointed figure as the visitors, carved whole in marble and
        // robed, weight on the right leg, the left arm raised with a laurel wreath.
        const statue = () => {
            const stone = "#f1ece3";
            const g = buildHuman({
                skin: stone,
                top: stone,
                coat: stone,
                coatLen: 0.55,
                trousers: stone,
                shoes: stone,
                hair: stone,
                brows: stone,
            });
            const marbleBoth = marble.clone();
            marbleBoth.side = T.DoubleSide;
            g.traverse((o) => o.isMesh && (o.material = o.material.side === T.DoubleSide ? marbleBoth : marble));
            const rig = g.userData.rig;
            walkPose(rig, 0, 0);
            rig.legL.rotation.set(0.14, 0, -0.04);
            rig.kneeL.rotation.x = -0.28;
            rig.legR.rotation.z = 0.03;
            rig.hips.rotation.z = 0.06;
            rig.spine.rotation.set(0.02, -0.08, -0.08);
            rig.head.rotation.set(-0.12, 0.35, 0.05);
            rig.shL.rotation.set(0.15, 0, -2.75);
            rig.elL.rotation.set(0, 0, -0.3);
            rig.shR.rotation.set(0.05, 0, 0.14);
            rig.elR.rotation.x = 0.45;
            const wreath = new T.Mesh(new T.TorusGeometry(0.13, 0.022, 10, 32), marble);
            wreath.position.set(0, -0.37, 0);
            wreath.rotation.x = Math.PI / 2;
            rig.elL.add(wreath);
            for (let i = 0; i < 14; i++) {
                const a = (i / 14) * Math.PI * 2;
                const leaf = new T.Mesh(new T.SphereGeometry(0.03, 8, 6), marble);
                leaf.scale.set(0.5, 1, 0.3);
                leaf.position.set(Math.cos(a) * 0.13, 0, Math.sin(a) * 0.13);
                leaf.rotation.y = -a;
                leaf.rotation.z = 0.6;
                wreath.add(leaf);
            }
            g.scale.setScalar(1.12);
            g.traverse((o) => o.isMesh && (o.castShadow = o.receiveShadow = true));
            return g;
        };
        for (const [sx, form] of [
            [1.3, 0],
            [W - 1.3, 1],
        ]) {
            const sz = z1 / 2;
            const plinth = new T.Mesh(new T.BoxGeometry(0.85, 1.0, 0.85), mats.travertine);
            plinth.position.set(sx, 0.5, sz);
            plinth.castShadow = plinth.receiveShadow = true;
            scene.add(plinth);
            solids.push(plinth);
            if (form === 0) {
                const knot = new T.Mesh(new T.TorusKnotGeometry(0.42, 0.12, 220, 24, 2, 3), bronze);
                knot.position.set(sx, 1.0 + 0.9, sz);
                knot.scale.set(1, 1.3, 1);
                knot.castShadow = knot.receiveShadow = true;
                scene.add(knot);
                solids.push(knot);
            } else {
                const fig = statue();
                fig.position.set(sx, 1.0, sz);
                // Turned a little toward the visitor walking up the corridor.
                fig.rotation.y = Math.PI / 2 + 0.35; // facing down the corridor (-x), turned toward the hall entrance
                scene.add(fig);
                fig.traverse((o) => o.isMesh && solids.push(o));
            }
            obstacles.push({ x0: sx - 0.43, x1: sx + 0.43, z0: sz - 0.43, z1: sz + 0.43 });
            // A spot from the corridor side, and a pool of light around the plinth.
            const inward = sx < W / 2 ? 1 : -1;
            spot([sx + inward * 2.2, H - 0.1, sz], [sx, 1.9, sz], 46, 0.34, "#fff1dc");
            const pool = new T.Mesh(new T.PlaneGeometry(2.6, 2.6), glowMaterial(haloTex, 0.35));
            pool.material.color.set("#ffdcaa");
            pool.rotation.x = -Math.PI / 2;
            pool.position.set(sx, 0.007, sz);
            scene.add(pool);
        }
        // The big screen, masked in black.
        const sw = 9.6,
            sh = 5.4,
            sy = 3.25,
            sz = z0 + 0.06;
        const mask = new T.Mesh(new T.BoxGeometry(sw + 0.5, sh + 0.5, 0.06), mats.black);
        mask.position.set(J.x, sy, sz - 0.02);
        scene.add(mask);
        theaterScreen = new T.Mesh(
            new T.PlaneGeometry(sw, sh),
            new T.MeshBasicMaterial({ color: "#ffffff", toneMapped: false }),
        );
        theaterScreen.position.set(J.x, sy, sz + 0.012);
        theaterScreen.userData.theater = true;
        scene.add(theaterScreen);
        // Title card shown until the film rolls, and again whenever it stops.
        theaterPoster = textTexture(
            [
                {
                    text: "MUSE",
                    font: '300 300px "Cormorant Garamond", serif',
                    x: 960,
                    y: 560,
                    align: "center",
                    spacing: 70,
                },
                { rule: "#c4a374", x: 960, y: 640, w: 160, h: 3 },
                {
                    text: "PORTFOLIO FILM  ·  2026",
                    font: '500 46px "Cormorant Garamond", serif',
                    x: 960,
                    y: 730,
                    align: "center",
                    spacing: 18,
                    alpha: 0.75,
                },
            ],
            1920,
            1080,
            "#ece6da",
            "#0d0c0a",
        );
        theaterScreen.material.map = theaterPoster;
        theaterScreen.material.needsUpdate = true;
        theaterSpill = new T.PointLight("#e4e8ff", 3.5, 14, 2);
        theaterSpill.position.set(J.x, 2.6, z0 + 2.5);
        scene.add(theaterSpill);
        theaterGlow = new T.Mesh(new T.PlaneGeometry(sw * 1.45, sh * 1.55), glowMaterial(glowTex, 0.22));
        theaterGlow.position.set(J.x, sy, z0 + 0.004);
        theaterGlow.material.color.set("#8d8f96");
        scene.add(theaterGlow);
        theaterHalo = new T.Mesh(new T.PlaneGeometry(sw * 1.5, 4), glowMaterial(haloTex, 0.22));
        theaterHalo.rotation.x = -Math.PI / 2;
        theaterHalo.position.set(J.x, 0.006, z0 + 1.6);
        theaterHalo.material.color.set("#8d8f96");
        scene.add(theaterHalo);
        // Two rows of velvet lounge seats either side of a centre aisle.
        const seat = (cx, cz) => {
            const g = new T.Group();
            const base = new T.Mesh(new T.BoxGeometry(0.7, 0.42, 0.66), mats.velvet);
            base.position.y = 0.21;
            const back = new T.Mesh(new T.BoxGeometry(0.7, 0.62, 0.14), mats.velvet);
            back.position.set(0, 0.62, 0.3);
            back.rotation.x = -0.12;
            for (const ax of [-0.38, 0.38]) {
                const arm = new T.Mesh(new T.BoxGeometry(0.07, 0.6, 0.66), mats.black);
                arm.position.set(ax, 0.3, 0.02);
                g.add(arm);
            }
            g.add(base, back);
            g.traverse((o) => (o.castShadow = o.receiveShadow = true));
            g.position.set(cx, 0, cz);
            scene.add(g);
            solids.push(base, back);
            base.userData.bench = back.userData.bench = true;
        };
        for (const rz of [z1 - 9.4, z1 - 7.2 + 0.4]) {
            for (let k = 0; k < 4; k++) {
                seat(J.x - 1.3 - k * 0.86, rz);
                seat(J.x + 1.3 + k * 0.86, rz);
            }
            obstacles.push(
                { x0: J.x - 4.4, x1: J.x - 0.85, z0: rz - 0.4, z1: rz + 0.45 },
                { x0: J.x + 0.85, x1: J.x + 4.4, z0: rz - 0.4, z1: rz + 0.45 },
            );
            // Step lights at the ends of each row.
            for (const ex of [J.x - 0.9, J.x + 0.9]) {
                const led = new T.Mesh(new T.BoxGeometry(0.12, 0.03, 0.03), mats.cove);
                led.position.set(ex, 0.08, rz + 0.36);
                scene.add(led);
            }
        }
        for (let z = z0 + 2.5; z < z1 - 1; z += 4.2) {
            spot([x0 + 0.7, H - 0.08, z], [x0, 0.2, z], 5.5, 0.6, "#ffcf9c", false, false);
            spot([x1 - 0.7, H - 0.08, z], [x1, 0.2, z], 5.5, 0.6, "#ffcf9c", false, false);
        }
        buildDoors();
        GARDENS.forEach((gd, k) => (k < 2 ? buildGarden(gd, k) : buildBackGarden(gd)));
        buildGardenDoors();
        buildFestive();
        buildSnow();
        buildNorthHall();
        // The way out, signed over the doors on the theater side.
        exitSign(J.x, 3.95, z1 - 0.36);
        // Viewing point: a brass ring in the aisle under its own pin light.
        const ringTex = canvasTexture(
            512,
            512,
            (g) => {
                g.strokeStyle = "#e2c28c";
                g.lineWidth = 10;
                g.beginPath();
                g.arc(256, 256, 236, 0, 7);
                g.stroke();
                g.lineWidth = 3;
                g.beginPath();
                g.arc(256, 256, 200, 0, 7);
                g.stroke();
                const grad = g.createRadialGradient(256, 256, 0, 256, 256, 190);
                grad.addColorStop(0, "rgba(255,226,170,.55)");
                grad.addColorStop(1, "rgba(255,226,170,0)");
                g.fillStyle = grad;
                g.beginPath();
                g.arc(256, 256, 190, 0, 7);
                g.fill();
            },
            { repeat: false },
        );
        spotMarker = new T.Mesh(
            new T.PlaneGeometry(0.9, 0.9),
            new T.MeshBasicMaterial({
                map: ringTex,
                transparent: true,
                depthWrite: false,
                toneMapped: false,
                polygonOffset: true,
                polygonOffsetFactor: -4,
            }),
        );
        spotMarker.rotation.x = -Math.PI / 2;
        const viewSpot = theaterViewSpot();
        spotMarker.position.set(viewSpot.x, 0.006, viewSpot.z);
        spotMarker.renderOrder = 4;
        scene.add(spotMarker);
        const label = textTexture(
            [
                {
                    text: "VIEWING POINT",
                    font: '500 64px "Cormorant Garamond", serif',
                    x: 512,
                    y: 92,
                    align: "center",
                    spacing: 22,
                },
            ],
            1024,
            128,
            "#e2c28c",
        );
        spotTag = new T.Mesh(
            new T.PlaneGeometry(1.4, 0.175),
            new T.MeshBasicMaterial({
                map: label,
                transparent: true,
                depthWrite: false,
                toneMapped: false,
                opacity: 0.85,
            }),
        );
        spotTag.rotation.x = -Math.PI / 2;
        spotTag.position.set(viewSpot.x, 0.006, viewSpot.z + 0.75);
        scene.add(spotTag);
        spot([viewSpot.x, H - 0.1, viewSpot.z], [viewSpot.x, 0, viewSpot.z], 7, 0.16, "#ffe2b8", false, false);
    }
    let spotMarker = null,
        spotTag = null;
    const nearSpot = (p) => {
        const spot = theaterViewSpot();
        return Math.hypot(p.x - spot.x, p.z - spot.z) < 0.85;
    };
    function watchFromSpot() {
        const spot = theaterViewSpot();
        return moveTo(spot.x, spot.z, 0, spot.pitch, null, {
            exact: Math.hypot(pos.x - spot.x, pos.z - spot.z) < 0.05,
        }).then((ok) => {
            if (!ok) return;
            setFov(64);
            playTheater(true);
        });
    }
    // Automatic sliding doors in the screening-room portal: they part as you approach.
    let doors = null,
        theaterDoor = null;
    /* ------------------------------------------------------------ Santa */
    // Santa strolls the garden loop: down the mountain garden, along the back garden past
    // the tree, up the ocean garden, then back again, waving at each end.
    // Two sets of Santa with Rudolph walk the garden loop in opposite directions.
    const sets = [];
    const santaMeshes = [];
    /* ------------------------------------------------------------ figures */
    // A jointed human figure: hips, knees, shoulders and elbows on pivots so it can walk.
    // `look` sets the clothes; front is -z, feet at the origin, about 1.76 m tall.
    function buildHuman(look) {
        const g = new T.Group();
        const M = (c, r = 0.75, extra = {}) => material({ color: c, roughness: r, ...extra });
        const skin = M(look.skin || "#e2b896", 0.62);
        const top = M(look.top, 0.8),
            legs = M(look.trousers, 0.82),
            shoe = M(look.shoes, 0.45);
        const sleeve = look.coat ? M(look.coat, 0.78) : top;
        const mesh = (geo, mat, x, y, z, parent) => {
            const m = new T.Mesh(geo, mat);
            m.position.set(x, y, z);
            parent.add(m);
            return m;
        };
        const capsule = (r, len, mat, parent, y) =>
            mesh(new T.CapsuleGeometry(r, Math.max(0.01, len - 2 * r), 6, 16), mat, 0, y, 0, parent);
        const pivot = (parent, x, y, z = 0) => {
            const p = new T.Group();
            p.position.set(x, y, z);
            parent.add(p);
            return p;
        };
        const hipY = look.hip || 0.92;
        const hips = pivot(g, 0, hipY);
        mesh(new T.SphereGeometry(0.16, 20, 14), legs, 0, 0.01, 0, hips).scale.set(
            look.belly ? 1.5 : 1.05,
            0.7,
            look.belly ? 0.95 : 0.75,
        );
        // Legs: thigh, knee, shin and shoe.
        const leg = (side) => {
            const hip = pivot(hips, side * (look.belly ? 0.13 : 0.095), -0.02);
            capsule(look.belly ? 0.09 : 0.072, 0.44, legs, hip, -0.22);
            const knee = pivot(hip, 0, -0.43);
            capsule(look.belly ? 0.068 : 0.056, 0.44, legs, knee, -0.21);
            const foot = mesh(new T.CapsuleGeometry(0.052, 0.17, 4, 12), shoe, 0, -0.43, -0.05, knee);
            foot.rotation.x = Math.PI / 2;
            foot.scale.set(1.05, 1, 0.75);
            if (look.boots) mesh(new T.CylinderGeometry(0.066, 0.062, 0.2, 16), shoe, 0, -0.33, 0, knee);
            if (look.soles) {
                const sole = mesh(new T.BoxGeometry(0.11, 0.025, 0.27), M(look.soles, 0.6), 0, -0.47, -0.05, knee);
                sole.scale.x = 0.95;
            }
            return { hip, knee };
        };
        const L = leg(-1),
            R = leg(1);
        // Torso, shaped from a profile: waist, chest, shoulders.
        const spine = pivot(hips, 0, 0.1);
        const profile = look.belly
            ? [
                  [0.001, -0.06],
                  [0.25, -0.04],
                  [0.35, 0.07],
                  [0.385, 0.19],
                  [0.35, 0.31],
                  [0.27, 0.41],
                  [0.18, 0.48],
                  [0.07, 0.53],
                  [0.001, 0.54],
              ]
            : [
                  [0.001, -0.06],
                  [0.15, -0.04],
                  [0.14, 0.1],
                  [0.165, 0.26],
                  [0.195, 0.38],
                  [0.2, 0.44],
                  [0.15, 0.5],
                  [0.06, 0.535],
                  [0.001, 0.54],
              ];
        const torso = mesh(
            new T.LatheGeometry(
                profile.map(([x, y]) => new T.Vector2(x, y)),
                32,
            ),
            look.coat ? sleeve : top,
            0,
            0,
            0,
            spine,
        );
        torso.scale.z = look.belly ? 0.94 : 0.68;
        // A coat's skirt hangs from the waist, open a little at the front.
        if (look.coat) {
            const skirt = new T.LatheGeometry(
                [
                    [0.17, 0.1],
                    [0.19, 0],
                    [0.22, -0.18],
                    [0.25, -(look.coatLen || 0.3)],
                ].map(([x, y]) => new T.Vector2(x, y)),
                32,
                0.25,
                Math.PI * 2 - 0.5,
            );
            const sk = mesh(skirt, sleeve, 0, 0, 0, spine);
            sk.material = sleeve.clone();
            sk.material.side = T.DoubleSide;
            if (look.belly) sk.scale.set(1.5, 1, 1.3);
            else sk.scale.z = 0.78;
            sk.rotation.y = Math.PI; // the opening to the front
            if (look.collar) {
                const lapel = mesh(new T.TorusGeometry(0.11, 0.035, 8, 24, Math.PI * 1.3), sleeve, 0, 0.5, 0.0, spine);
                lapel.rotation.set(Math.PI / 2 + 0.25, 0, Math.PI * 0.85);
                lapel.scale.set(1.15, 0.8, 1);
            }
        }
        // Arms: upper arm, elbow, forearm, hand.
        const sx = look.belly ? 0.3 : 0.205;
        const arm = (side) => {
            const sh = pivot(spine, side * sx, 0.44);
            mesh(new T.SphereGeometry(0.058, 14, 10), sleeve, 0, 0, 0, sh);
            capsule(look.belly ? 0.065 : 0.05, 0.31, sleeve, sh, -0.15);
            const el = pivot(sh, 0, -0.29);
            capsule(look.belly ? 0.055 : 0.042, 0.28, sleeve, el, -0.13);
            if (look.cuffs) mesh(new T.CylinderGeometry(0.05, 0.05, 0.05, 14), M(look.cuffs, 0.95), 0, -0.25, 0, el);
            const hand = mesh(
                new T.SphereGeometry(0.048, 14, 10),
                look.gloves ? M(look.gloves, 0.6) : skin,
                0,
                -0.31,
                -0.005,
                el,
            );
            hand.scale.set(0.8, 1.25, 0.55);
            sh.rotation.z = side * 0.07;
            return { sh, el };
        };
        const AL = arm(-1),
            AR = arm(1);
        // Neck and head: face, ears, nose, eyes and brows.
        mesh(new T.CylinderGeometry(0.045, 0.055, 0.12, 14), skin, 0, 0.57, 0, spine);
        const head = pivot(spine, 0, 0.62);
        mesh(new T.SphereGeometry(0.1, 28, 20), skin, 0, 0.1, 0, head).scale.set(0.92, 1.14, 1.02);
        mesh(new T.SphereGeometry(0.07, 20, 14), skin, 0, 0.045, -0.03, head).scale.set(1, 0.8, 1.05);
        for (const ex of [-1, 1]) {
            mesh(new T.SphereGeometry(0.022, 10, 8), skin, ex * 0.094, 0.1, 0.005, head).scale.set(0.5, 1, 0.8);
            mesh(new T.SphereGeometry(0.012, 10, 8), M("#1d1712", 0.3), ex * 0.035, 0.115, -0.088, head);
            const brow = mesh(
                new T.BoxGeometry(0.035, 0.008, 0.01),
                M(look.brows || look.hair || "#2a211b", 0.9),
                ex * 0.035,
                0.137,
                -0.088,
                head,
            );
            brow.rotation.z = -ex * 0.12;
        }
        const nose = mesh(new T.ConeGeometry(0.016, 0.045, 10), skin, 0, 0.088, -0.1, head);
        nose.rotation.x = -Math.PI / 2 - 0.35;
        mesh(new T.BoxGeometry(0.035, 0.006, 0.008), M("#a8665a", 0.6), 0, 0.048, -0.093, head);
        if (look.hair) {
            const hair = M(look.hair, 0.9);
            mesh(
                new T.SphereGeometry(0.106, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.56),
                hair,
                0,
                0.115,
                0.008,
                head,
            ).scale.set(0.95, 1.05, 1.06);
            mesh(new T.SphereGeometry(0.1, 20, 12), hair, 0, 0.11, 0.035, head).scale.set(0.93, 1.02, 0.95);
            const fringe = mesh(new T.CapsuleGeometry(0.03, 0.1, 4, 10), hair, -0.02, 0.18, -0.085, head);
            fringe.rotation.set(0, 0, Math.PI / 2 + 0.25);
        }
        look.extras?.({ g, head, spine, hips, mesh, M, skin });
        g.traverse((o) => o.isMesh && (o.castShadow = true));
        g.userData.rig = {
            hips,
            spine,
            head,
            hipY,
            legL: L.hip,
            kneeL: L.knee,
            legR: R.hip,
            kneeR: R.knee,
            shL: AL.sh,
            elL: AL.el,
            shR: AR.sh,
            elR: AR.el,
            amt: 0,
            phase: 0,
        };
        return g;
    }
    // A walk cycle: legs swing from the hip with the knee folding on the forward swing,
    // arms counter-swing with soft elbows, the body rises over each step and sways a little.
    function walkPose(rig, phase, amt) {
        const s = Math.sin(phase),
            c = Math.cos(phase);
        rig.legL.rotation.x = s * 0.48 * amt;
        rig.legR.rotation.x = -s * 0.48 * amt;
        rig.kneeL.rotation.x = -(Math.max(0, c) * 0.85 * amt + 0.04);
        rig.kneeR.rotation.x = -(Math.max(0, -c) * 0.85 * amt + 0.04);
        rig.shL.rotation.x = -s * 0.42 * amt;
        rig.shR.rotation.x = s * 0.42 * amt;
        rig.elL.rotation.x = 0.18 + Math.max(0, -s) * 0.4 * amt;
        rig.elR.rotation.x = 0.18 + Math.max(0, s) * 0.4 * amt;
        rig.hips.position.y = rig.hipY + (Math.abs(c) - 0.5) * 0.035 * amt;
        rig.hips.rotation.y = -s * 0.07 * amt;
        rig.spine.rotation.y = s * 0.12 * amt;
        rig.spine.rotation.x = 0.04 * amt;
    }
    // Two different Santas. The first: bright red, round white beard, gold spectacles, a
    // brown sack. The second: deep burgundy with gold trim, a long pointed beard, bushy
    // brows, a tall hat with a bell, a green velvet sack; shorter and stouter still.
    function buildSanta(variant = 0) {
        const v = variant === 1;
        const gold = material({ color: "#d4a640", roughness: 0.25, metalness: 0.9 });
        const suit = v ? "#7a0f1c" : "#b3121b";
        const g = buildHuman({
            skin: v ? "#d39d7a" : "#efc4a4",
            top: suit,
            coat: suit,
            coatLen: 0.32,
            belly: true,
            trousers: v ? "#6a0d18" : "#a51019",
            shoes: v ? "#4a2c1a" : "#141210",
            boots: true,
            cuffs: v ? "#d4a640" : "#f4f1ea",
            gloves: v ? "#3a2418" : "#f4f1ea",
            brows: "#f1ede6",
            extras: ({ head, spine, mesh, M }) => {
                const fur = M("#f4f1ea", 0.95),
                    black = M(v ? "#3a2418" : "#141210", 0.45),
                    red = M(suit, 0.75);
                // Fur hem and front placket, a wide belt with a buckle.
                const hem = mesh(new T.TorusGeometry(0.37, 0.05, 10, 40), fur, 0, -0.32, 0, spine);
                hem.rotation.x = Math.PI / 2;
                hem.scale.y = 0.88;
                mesh(new T.BoxGeometry(0.1, 0.84, 0.05), fur, 0, 0.1, -0.345, spine).rotation.x = -0.1;
                mesh(new T.CylinderGeometry(0.375, 0.375, 0.09, 36), black, 0, 0.12, 0, spine).scale.z = 0.94;
                mesh(new T.BoxGeometry(v ? 0.2 : 0.16, v ? 0.13 : 0.11, 0.03), gold, 0, 0.12, -0.36, spine);
                mesh(new T.BoxGeometry(0.09, 0.05, 0.035), black, 0, 0.12, -0.365, spine);
                if (v)
                    for (const yy of [0.32, 0.42]) mesh(new T.SphereGeometry(0.02, 10, 8), gold, 0, yy, -0.33, spine);
                // Face: rosy cheeks and nose, moustache, beard.
                for (const ex of [-1, 1]) {
                    mesh(new T.SphereGeometry(0.024, 10, 8), M("#e88f86", 0.6), ex * 0.055, 0.075, -0.075, head);
                    mesh(new T.SphereGeometry(0.048, 14, 10), fur, ex * 0.037, 0.05, -0.088, head).scale.set(
                        v ? 1.6 : 1.3,
                        0.55,
                        0.7,
                    );
                    if (v) {
                        // Bushy brows.
                        mesh(new T.SphereGeometry(0.028, 10, 8), fur, ex * 0.038, 0.14, -0.088, head).scale.set(
                            1.4,
                            0.6,
                            0.6,
                        );
                    } else {
                        mesh(new T.TorusGeometry(0.024, 0.0035, 8, 24), gold, ex * 0.036, 0.115, -0.098, head);
                    }
                }
                if (!v) mesh(new T.BoxGeometry(0.022, 0.003, 0.003), gold, 0, 0.117, -0.1, head);
                mesh(new T.SphereGeometry(v ? 0.034 : 0.03, 12, 10), M("#e0857a", 0.6), 0, 0.085, -0.108, head);
                if (v) {
                    // A long beard tapering to a point over the belly.
                    mesh(new T.SphereGeometry(0.1, 22, 16), fur, 0, 0.0, -0.05, head).scale.set(1.05, 1.1, 0.8);
                    const point = mesh(new T.ConeGeometry(0.1, 0.42, 20), fur, 0, -0.2, -0.09, head);
                    point.rotation.x = Math.PI - 0.15;
                    point.scale.z = 0.7;
                } else {
                    mesh(new T.SphereGeometry(0.12, 22, 16), fur, 0, -0.01, -0.045, head).scale.set(1.1, 1.25, 0.82);
                    mesh(new T.ConeGeometry(0.09, 0.15, 18), fur, 0, -0.12, -0.06, head).rotation.x = Math.PI;
                }
                // The hat.
                mesh(new T.TorusGeometry(0.1, 0.032, 12, 32), fur, 0, 0.165, 0.005, head).rotation.x = Math.PI / 2;
                const hat = mesh(
                    new T.ConeGeometry(0.1, v ? 0.42 : 0.3, 24),
                    red,
                    0,
                    v ? 0.33 : 0.29,
                    v ? 0.09 : 0.06,
                    head,
                );
                hat.rotation.x = v ? 0.9 : 0.7;
                if (v) mesh(new T.SphereGeometry(0.035, 14, 10), gold, 0, 0.38, 0.27, head);
                else mesh(new T.SphereGeometry(0.04, 14, 10), fur, 0, 0.36, 0.17, head);
                // The sack over his shoulder, tied at the neck.
                const sack = M(v ? "#1f4a2c" : "#7a5a3a", v ? 0.6 : 0.95);
                mesh(new T.SphereGeometry(0.28, 20, 16), sack, 0.1, 0.36, 0.38, spine).scale.set(0.95, 1.1, 0.8);
                mesh(new T.CylinderGeometry(0.05, 0.09, 0.12, 14), sack, 0.14, 0.66, 0.35, spine);
                mesh(new T.TorusGeometry(0.055, 0.012, 8, 18), M("#c9a14f", 0.5), 0.14, 0.64, 0.35, spine).rotation.x =
                    Math.PI / 2;
            },
        });
        if (v) g.scale.set(1.06, 0.93, 1.06);
        g.traverse((o) => o.isMesh && ((o.userData.santa = true), santaMeshes.push(o)));
        scene.add(g);
        return g;
    }
    // Rudolph paces the back garden between the screening room and the walk, his red
    // nose glowing, and stops at each end to graze.
    function buildRudolph() {
        const g = new T.Group();
        const M = (c, r = 0.8) => material({ color: c, roughness: r });
        const coat = M("#7b5234"),
            belly = M("#c9a27a"),
            antler = M("#d8c3a0", 0.6),
            hoof = M("#2a211b", 0.5),
            dark = M("#140f0c", 0.3);
        const mesh = (geo, mat, x, y, z, parent = g) => {
            const m = new T.Mesh(geo, mat);
            m.position.set(x, y, z);
            parent.add(m);
            return m;
        };
        const pivot = (parent, x, y, z) => {
            const p = new T.Group();
            p.position.set(x, y, z);
            parent.add(p);
            return p;
        };
        const torso = mesh(new T.CapsuleGeometry(0.21, 0.55, 6, 16), coat, 0, 0.95, 0);
        torso.rotation.x = Math.PI / 2;
        torso.scale.set(0.9, 1, 1);
        mesh(new T.SphereGeometry(0.2, 16, 12), belly, 0, 0.86, 0.02).scale.set(0.85, 0.6, 1.6);
        mesh(new T.SphereGeometry(0.06, 10, 8), M("#f2ece2", 0.9), 0, 1.02, 0.5);
        // Four legs: upper, knee, lower, hoof.
        const legs = [];
        for (const [lx, lz] of [
            [-0.12, -0.3],
            [0.12, -0.3],
            [-0.12, 0.3],
            [0.12, 0.3],
        ]) {
            const hip = pivot(g, lx, 0.86, lz);
            mesh(new T.CapsuleGeometry(0.055, 0.3, 4, 10), coat, 0, -0.19, 0, hip);
            const knee = pivot(hip, 0, -0.39, 0);
            mesh(new T.CapsuleGeometry(0.035, 0.32, 4, 10), coat, 0, -0.19, 0, knee);
            mesh(new T.CylinderGeometry(0.04, 0.045, 0.06, 10), hoof, 0, -0.4, 0, knee);
            legs.push({ hip, knee });
        }
        // Neck and head, on a pivot so he can lift and lower it.
        const neck = pivot(g, 0, 1.08, -0.38);
        mesh(new T.CapsuleGeometry(0.085, 0.3, 6, 12), coat, 0, 0.14, -0.05, neck).rotation.x = -0.45;
        const collar = mesh(new T.TorusGeometry(0.1, 0.022, 8, 24), M("#b3121b", 0.5), 0, 0.06, -0.02, neck);
        collar.rotation.x = Math.PI / 2 - 0.45;
        mesh(
            new T.SphereGeometry(0.035, 12, 10),
            material({ color: "#d4a640", roughness: 0.25, metalness: 0.9 }),
            0,
            -0.01,
            -0.12,
            neck,
        );
        const head = pivot(neck, 0, 0.32, -0.14);
        mesh(new T.SphereGeometry(0.11, 18, 14), coat, 0, 0, 0, head).scale.set(0.85, 0.9, 1.15);
        mesh(new T.SphereGeometry(0.075, 16, 12), belly, 0, -0.04, -0.13, head).scale.set(0.8, 0.75, 1.15);
        for (const ex of [-1, 1]) {
            mesh(new T.SphereGeometry(0.016, 10, 8), dark, ex * 0.065, 0.035, -0.08, head);
            const ear = mesh(new T.ConeGeometry(0.03, 0.11, 10), coat, ex * 0.09, 0.07, 0.02, head);
            ear.rotation.z = -ex * 1.15;
            // Antlers: a beam sweeping up and out with three tines.
            const a = pivot(head, ex * 0.045, 0.09, 0.02);
            a.rotation.set(-0.25, 0, -ex * 0.45);
            mesh(new T.CylinderGeometry(0.012, 0.018, 0.34, 8), antler, 0, 0.17, 0, a);
            for (const [ty, tilt] of [
                [0.1, 0.9],
                [0.2, 0.8],
                [0.3, 0.7],
            ]) {
                const tine = mesh(new T.CylinderGeometry(0.008, 0.012, 0.13, 8), antler, 0, ty + 0.05, -0.04, a);
                tine.rotation.x = -tilt;
            }
        }
        // The nose: bright red, with a soft glow round it.
        const nose = mesh(
            new T.SphereGeometry(0.038, 14, 10),
            new T.MeshBasicMaterial({ color: "#ff2416", toneMapped: false }),
            0,
            -0.04,
            -0.215,
            head,
        );
        const glow = new T.Sprite(
            new T.SpriteMaterial({
                map: glowTex,
                color: "#ff3b2a",
                transparent: true,
                opacity: 0.85,
                blending: T.AdditiveBlending,
                depthWrite: false,
                toneMapped: false,
            }),
        );
        glow.scale.set(0.4, 0.4, 1);
        nose.add(glow);
        g.traverse((o) => o.isMesh && ((o.castShadow = true), (o.userData.rudolph = true), santaMeshes.push(o)));
        scene.add(g);
        return { g, legs, neck, phase: 0, amt: 0, graze: 0, yaw: 0 };
    }
    // The loop: down the mountain garden, along the back garden, up the ocean garden.
    // Each set keeps to its own side of the path (Santa inside, Rudolph outside), so the
    // two sets pass each other cleanly.
    function laneOf(offset) {
        const mid = (NORTH_EDGE + THEATER.z0 - 0.3) / 2;
        const path = [
            [3.75, THEATER.z1 - 1.8],
            [3.75, mid],
            [W - 3.75, mid],
            [W - 3.75, THEATER.z1 - 1.8],
        ];
        // Offset each point along its mitred normal (to the right of the forward direction).
        const pts = path.map((q, i) => {
            const nrm = (a, b) => {
                const dx = b[0] - a[0],
                    dz = b[1] - a[1],
                    l = Math.hypot(dx, dz);
                return [-dz / l, dx / l];
            };
            const n0 = i > 0 ? nrm(path[i - 1], q) : null,
                n1 = i < path.length - 1 ? nrm(q, path[i + 1]) : null;
            let nx = (n0 ? n0[0] : 0) + (n1 ? n1[0] : 0),
                nz = (n0 ? n0[1] : 0) + (n1 ? n1[1] : 0);
            const l = Math.hypot(nx, nz),
                k = n0 && n1 ? (1 / (1 + n0[0] * n1[0] + n0[1] * n1[1])) * 2 : 1;
            ((nx /= l), (nz /= l));
            const m = n0 && n1 ? Math.sqrt(k / 2) * Math.SQRT2 : 1;
            return [q[0] + nx * offset * m, q[1] + nz * offset * m];
        });
        const segs = pts.slice(1).map((q, i) => Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1]));
        return { pts, segs, total: segs.reduce((x, y) => x + y, 0) };
    }
    function laneAt(lane, u) {
        let d = Math.max(0, Math.min(1, u)) * lane.total,
            i = 0;
        while (i < lane.segs.length - 1 && d > lane.segs[i]) d -= lane.segs[i++];
        const [ax, az] = lane.pts[i],
            [bx, bz] = lane.pts[i + 1],
            t = Math.min(1, d / lane.segs[i]);
        return { x: ax + (bx - ax) * t, z: az + (bz - az) * t, dx: bx - ax, dz: bz - az };
    }
    function buildSets() {
        for (const [side, u, dir] of [
            [1, 0.12, 1],
            [-1, 0.88, -1],
        ]) {
            const st = {
                santa: buildSanta(side < 0 ? 1 : 0),
                rudolph: buildRudolph(),
                u,
                dir,
                pause: 0,
                lead: dir * 0.45,
                sYaw: 0,
                rYaw: 0,
            };
            st.sLane = laneOf(side * 0.2);
            st.rLane = laneOf(side * 0.55);
            st.santa.traverse((o) => o.isMesh && (o.userData.santa = st));
            st.rudolph.g.traverse((o) => o.isMesh && (o.userData.rudolph = st));
            sets.push(st);
        }
    }
    const steer = (from, dx, dz, dt, rate) => {
        const want = Math.atan2(-dx, -dz);
        return from + Math.atan2(Math.sin(want - from), Math.cos(want - from)) * Math.min(1, dt * rate);
    };
    function updateSanta(dt) {
        for (const st of sets) {
            const total = st.sLane.total;
            let walking = false;
            if (st.pause > 0) st.pause -= dt;
            else {
                // Both stop for anyone standing in their way.
                const s1 = laneAt(st.sLane, st.u + (st.dir * 1.0) / total),
                    r1 = laneAt(st.rLane, st.u + (st.dir * 1.5) / total);
                const clear =
                    mode !== "tour" ||
                    (Math.hypot(pos.x - s1.x, pos.z - s1.z) > 0.9 && Math.hypot(pos.x - r1.x, pos.z - r1.z) > 0.9);
                if (clear) {
                    st.u += (st.dir * 0.75 * dt) / total;
                    walking = true;
                    if (st.u >= 1 || st.u <= 0) {
                        st.u = Math.max(0, Math.min(1, st.u));
                        st.dir *= -1;
                        st.pause = 3.5;
                    }
                }
            }
            // Rudolph walks half a step ahead, leading; at the turn he comes round.
            st.lead += (st.dir * 0.45 - st.lead) * Math.min(1, dt * 1.2);
            const sp = laneAt(st.sLane, st.u),
                rp = laneAt(st.rLane, st.u + st.lead / total);
            const sg = st.santa,
                rg = st.rudolph.g;
            sg.position.x = sp.x;
            sg.position.z = sp.z;
            st.sYaw = steer(st.sYaw, sp.dx * st.dir, sp.dz * st.dir, dt, 4);
            sg.rotation.y = st.sYaw;
            rg.position.x = rp.x;
            rg.position.z = rp.z;
            st.rYaw = steer(st.rYaw, rp.dx * st.dir, rp.dz * st.dir, dt, 3);
            rg.rotation.y = st.rYaw;
            // Santa: walk, and a wave at each end.
            const rig = sg.userData.rig;
            rig.amt += ((walking ? 1 : 0) - rig.amt) * Math.min(1, dt * 5);
            if (walking) rig.phase += dt * 0.75 * 4.6;
            walkPose(rig, rig.phase, rig.amt * 0.85);
            rig.wave = (rig.wave || 0) + ((st.pause > 0 ? 1 : 0) - (rig.wave || 0)) * Math.min(1, dt * 5);
            if (rig.wave > 0.01) {
                const w = rig.wave,
                    t = performance.now() / 170;
                rig.shR.rotation.z = 0.07 + w * 2.55;
                rig.shR.rotation.x *= 1 - w;
                rig.elR.rotation.x = 0.18 * (1 - w);
                rig.elR.rotation.z = w * (0.5 + Math.sin(t) * 0.35);
            } else ((rig.shR.rotation.z = 0.07), (rig.elR.rotation.z = 0));
            // Rudolph: diagonal pairs of legs together; grazes while Santa waves.
            const r = st.rudolph;
            r.amt += ((walking ? 1 : 0) - r.amt) * Math.min(1, dt * 5);
            if (walking) r.phase += dt * 0.75 * 6;
            const sn = Math.sin(r.phase),
                cs = Math.cos(r.phase);
            r.legs.forEach(({ hip, knee }, i) => {
                const sign = i === 0 || i === 3 ? 1 : -1;
                hip.rotation.x = sign * sn * 0.42 * r.amt;
                knee.rotation.x = (i < 2 ? 1 : -1) * Math.max(0, sign * cs) * 0.55 * r.amt;
            });
            r.graze += ((st.pause > 0.8 ? 1 : 0) - r.graze) * Math.min(1, dt * 2.5);
            r.neck.rotation.x =
                -r.graze * (1.05 + Math.sin(performance.now() / 260) * 0.05) + Math.sin(r.phase * 2) * 0.04 * r.amt;
            rg.position.y = Math.abs(cs) * 0.02 * r.amt;
        }
    }
    const doorMeshes = [];
    // Hold the screening-room doors open for a while; they close once nobody is in the way.
    function openTheaterDoor(ms = 4000) {
        if (theaterDoor) theaterDoor.openUntil = Math.max(theaterDoor.openUntil, performance.now() + ms);
        wake();
    }
    const inDoorway = (d, x, z, pad = 0) => Math.abs(x - d.cx) < d.leafW + pad && Math.abs(z - d.z) < 0.6 + pad;
    // A pine: a tapering trunk under tiers of dark needles, lightly frosted at the tips.
    // Every other one is dressed as a Christmas tree with baubles.
    const pineMats = {};
    function pineTree(x, z, h, dressed) {
        if (!pineMats.bark) {
            pineMats.bark = material({ color: "#4a3426", roughness: 0.9 });
            pineMats.fir = [
                material({ color: "#1d4a2b", roughness: 0.85, flatShading: true }),
                material({ color: "#24573a", roughness: 0.85, flatShading: true }),
            ];
            pineMats.frost = material({ color: "#eef3f2", roughness: 0.7, flatShading: true });
            pineMats.balls = ["#b3121b", "#d4a640", "#e9e4dc", "#1f4f8a"].map((c) =>
                material({ color: c, roughness: 0.2, metalness: 0.6, envMapIntensity: 1.4 }),
            );
        }
        const g = new T.Group();
        const base = h * 0.24;
        const trunk = new T.Mesh(new T.CylinderGeometry(0.06, 0.13, h * 0.3, 10), pineMats.bark);
        trunk.position.y = h * 0.15;
        g.add(trunk);
        const fir = pineMats.fir[Math.floor(rand() * 2)];
        const tiers = 4;
        for (let i = 0; i < tiers; i++) {
            const r = base * (1 - i * 0.2),
                th = h * 0.3;
            const cone = new T.Mesh(new T.ConeGeometry(r, th, 14), fir);
            cone.position.y = h * 0.2 + i * h * 0.17 + th / 2;
            cone.rotation.y = rand() * Math.PI;
            g.add(cone);
            // A little frost on the upper edge of each tier.
            const snow = new T.Mesh(new T.ConeGeometry(r * 0.42, th * 0.34, 14), pineMats.frost);
            snow.position.y = cone.position.y + th * 0.33;
            g.add(snow);
        }
        if (dressed) {
            for (let i = 0; i < 16; i++) {
                const t = rand() * 0.8,
                    a = rand() * Math.PI * 2;
                const r = base * (1 - t) * 0.9 + 0.06;
                const ball = new T.Mesh(new T.SphereGeometry(0.055 + rand() * 0.02, 12, 8), pineMats.balls[i % 4]);
                ball.position.set(Math.cos(a) * r, h * (0.22 + t * 0.7), Math.sin(a) * r);
                g.add(ball);
            }
            const star = new T.Mesh(
                new T.OctahedronGeometry(0.1),
                new T.MeshBasicMaterial({ color: "#ffd56a", toneMapped: false }),
            );
            star.position.y = h + 0.08;
            g.add(star);
        }
        g.position.set(x, 0, z);
        g.userData.tree = h;
        g.userData.pine = true;
        obstacles.push({ x0: x - base * 0.6, x1: x + base * 0.6, z0: z - base * 0.6, z1: z + base * 0.6 });
        return g;
    }
    // A walled garden on either side of the screening room, opening off the north
    // corridor: mountains beyond the west one, the sea beyond the east one.
    function buildGarden(gd, k) {
        const { x0, x1, z0, z1 } = gd;
        const cx = (x0 + x1) / 2,
            cz = (z0 + z1) / 2;
        const ocean = gd.view === "ocean";
        // u is measured from the garden's outer edge, so the two gardens mirror.
        const X = (u) => (k === 0 ? x0 + u : x1 - u);
        const width = x1 - x0;
        const keep = (o) => {
            o.userData.garden = true;
            o.traverse((c) => (c.castShadow = c.receiveShadow = true));
            scene.add(o);
            return o;
        };
        const lawnGeo = new T.PlaneGeometry(width, z1 - z0);
        lawnGeo.rotateX(-Math.PI / 2);
        lawnGeo.translate(cx, 0.001, cz);
        worldUV(lawnGeo, 3);
        const lawn = new T.Mesh(
            lawnGeo,
            material({
                map: canvasTexture(512, 512, (g, w, h) => {
                    g.fillStyle = "#47603a";
                    g.fillRect(0, 0, w, h);
                    clouds(g, w, h, 40, 0.08);
                    for (let i = 0; i < 26000; i++) {
                        g.fillStyle = `rgba(${rand() > 0.5 ? "120,160,90" : "30,50,25"},${0.15 + rand() * 0.25})`;
                        g.fillRect(rand() * w, rand() * h, 1, 2 + rand() * 3);
                    }
                }),
                roughness: 0.95,
            }),
        );
        floors.push(keep(lawn));
        // A gravel walk straight through, from the corridor door to the back garden.
        const walkLen = z1 - z0;
        const walk = new T.Mesh(
            new T.PlaneGeometry(1.2, walkLen),
            material({ map: concrete("#cfc6b4"), roughness: 0.9 }),
        );
        walk.rotation.x = -Math.PI / 2;
        walk.position.set(cx, 0.004, z1 - walkLen / 2);
        floors.push(keep(walk));
        // Reflecting pool off the walk, along the building side, long axis north–south.
        const pw = 1.3,
            pd = 3.2,
            pz = cz,
            px = X(width - 1.95);
        const rim = new T.Mesh(new T.BoxGeometry(pw + 0.3, 0.32, pd + 0.3), mats.travertine);
        rim.position.set(px, 0.16, pz);
        keep(rim);
        const pool = new T.Mesh(
            new T.PlaneGeometry(pw, pd),
            material({ color: "#0e2a33", roughness: 0.05, metalness: 0.3, envMapIntensity: 1.6 }),
        );
        pool.rotation.x = -Math.PI / 2;
        pool.position.set(px, 0.3, pz);
        keep(pool);
        obstacles.push({
            x0: px - pw / 2 - 0.15,
            x1: px + pw / 2 + 0.15,
            z0: pz - pd / 2 - 0.15,
            z1: pz + pd / 2 + 0.15,
            top: 0.32,
        });
        solids.push(rim);
        // A bench against the screening-room wall, looking across the pool.
        bench(X(width - 0.4), pz, false);
        for (let j = 0; j < 6; j++) {
            const st = new T.Mesh(new T.CylinderGeometry(0.3, 0.32, 0.04, 18), mats.travertine);
            st.position.set(cx + (j % 2 ? 0.25 : -0.25) + (k === 0 ? -1.9 : 1.9), 0.02, pz - 1.4 - j * 1.05);
            keep(st);
        }
        // Trees kept well clear of every wall, crowns compact.
        const bark = material({ color: "#4a3a2c", roughness: 0.9 });
        const leaf = (c) => material({ color: c, roughness: 0.85, flatShading: true });
        const leaves = [leaf("#3f6a35"), leaf("#4f7d3e"), leaf("#5b8a45")];
        let nth = 0;
        const tree = (u, z, hgt) => keep(pineTree(X(u), z, hgt, nth++ % 2 === k));
        tree(1.7, z0 + 1.8, 4.4);
        tree(width - 2.2, z0 + 2.4, 3.8);
        tree(1.7, cz + 0.4, 3.6);
        tree(width - 2.2, z1 - 2.3, 3.6);
        tree(1.8, z1 - 2.1, 4.0);
        // Low clipped hedges keep the view open; the ocean garden ends in a glass rail.
        const hedgeMat = material({ color: "#36552e", roughness: 0.95 });
        // The north edge stays open: it runs on into the garden behind the screening room.
        const hedges = [];
        if (!ocean) hedges.push([x0 - 0.35, x0, z0, z1]);
        for (const [hx0, hx1, hz0, hz1] of hedges) {
            const hedge = new T.Mesh(new T.BoxGeometry(hx1 - hx0, 1.2, hz1 - hz0), hedgeMat);
            hedge.position.set((hx0 + hx1) / 2, 0.6, (hz0 + hz1) / 2);
            keep(hedge);
            walls2D.push({ x0: hx0, x1: hx1, z0: hz0, z1: hz1 });
            blockers.push(hedge);
        }
        if (ocean) {
            // Glass balustrade on the garden's edge, a stone ledge, then open water.
            const rail = new T.Mesh(new T.BoxGeometry(0.05, 0.05, z1 - z0), mats.brass);
            rail.position.set(x1, 1.1, cz);
            keep(rail);
            const glass = new T.Mesh(
                new T.PlaneGeometry(z1 - z0, 1.08),
                material({
                    color: "#e8f2f4",
                    roughness: 0.05,
                    transparent: true,
                    opacity: 0.16,
                    envMapIntensity: 1.2,
                    side: T.DoubleSide,
                }),
            );
            glass.rotation.y = -Math.PI / 2;
            glass.position.set(x1, 0.54, cz);
            keep(glass);
            walls2D.push({ x0: x1 - 0.02, x1: x1 + 0.3, z0, z1 });
            // A dark stone kerb, straight down to the water.
            const kerb = new T.Mesh(new T.BoxGeometry(0.3, 1, z1 - z0), material({ color: "#3b3832", roughness: 0.8 }));
            kerb.position.set(x1 + 0.15, -0.5, cz);
            keep(kerb);
        }
        // Low garden lights along the walk.
        const bollardTop = new T.MeshBasicMaterial({ color: "#ffe2b4", toneMapped: false });
        for (let j = 0; j < 3; j++)
            for (const sx of [-0.85, 0.85]) {
                const b = new T.Group();
                const post = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 0.55, 12), mats.black);
                post.position.y = 0.275;
                const cap = new T.Mesh(new T.CylinderGeometry(0.055, 0.055, 0.06, 12), bollardTop);
                cap.position.y = 0.58;
                b.add(post, cap);
                b.position.set(cx + sx, 0, z1 - 0.9 - (j * (walkLen - 1.4)) / 2);
                keep(b);
            }
    }
    // The garden behind the screening room: a long gravel walk joining the two side
    // gardens, trees along a hedge on the far side, benches facing the view.
    function buildBackGarden(gd) {
        const { x0, x1, z0, z1 } = gd;
        const cx = (x0 + x1) / 2,
            cz = (z0 + z1) / 2;
        const keep = (o) => {
            o.userData.garden = true;
            o.traverse((c) => (c.castShadow = c.receiveShadow = true));
            scene.add(o);
            return o;
        };
        const lawnGeo = new T.PlaneGeometry(x1 - x0, z1 - z0);
        lawnGeo.rotateX(-Math.PI / 2);
        lawnGeo.translate(cx, 0.001, cz);
        worldUV(lawnGeo, 3);
        const lawn = new T.Mesh(
            lawnGeo,
            material({
                map: canvasTexture(512, 512, (g, w, h) => {
                    g.fillStyle = "#47603a";
                    g.fillRect(0, 0, w, h);
                    clouds(g, w, h, 40, 0.08);
                    for (let i = 0; i < 26000; i++) {
                        g.fillStyle = `rgba(${rand() > 0.5 ? "120,160,90" : "30,50,25"},${0.15 + rand() * 0.25})`;
                        g.fillRect(rand() * w, rand() * h, 1, 2 + rand() * 3);
                    }
                }),
                roughness: 0.95,
            }),
        );
        floors.push(keep(lawn));
        // The walk, from one side garden's path to the other's, with short legs up to them.
        const gravel = material({ map: concrete("#cfc6b4"), roughness: 0.9 });
        const ends = [3.75, W - 3.75];
        const walk = new T.Mesh(new T.PlaneGeometry(ends[1] - ends[0] + 1.2, 1.2), gravel);
        walk.rotation.x = -Math.PI / 2;
        walk.position.set(cx, 0.004, cz);
        floors.push(keep(walk));
        for (const ex of ends) {
            const len = z1 - cz;
            const leg = new T.Mesh(new T.PlaneGeometry(1.2, len), gravel);
            leg.rotation.x = -Math.PI / 2;
            leg.position.set(ex, 0.003, cz + len / 2);
            floors.push(keep(leg));
        }
        // Hedge on the far side and the west end; the east end opens onto the sea.
        const hedgeMat = material({ color: "#36552e", roughness: 0.95 });
        for (const [hx0, hx1, hz0, hz1] of [
            [x0 - 0.35, x1, z0 - 0.35, z0],
            [x0 - 0.35, x0, z0, z1],
        ]) {
            const hedge = new T.Mesh(new T.BoxGeometry(hx1 - hx0, 1.2, hz1 - hz0), hedgeMat);
            hedge.position.set((hx0 + hx1) / 2, 0.6, (hz0 + hz1) / 2);
            keep(hedge);
            walls2D.push({ x0: hx0, x1: hx1, z0: hz0, z1: hz1 });
            blockers.push(hedge);
        }
        const rail = new T.Mesh(new T.BoxGeometry(0.05, 0.05, z1 - z0), mats.brass);
        rail.position.set(x1, 1.1, cz);
        keep(rail);
        const glass = new T.Mesh(
            new T.PlaneGeometry(z1 - z0, 1.08),
            material({
                color: "#e8f2f4",
                roughness: 0.05,
                transparent: true,
                opacity: 0.16,
                envMapIntensity: 1.2,
                side: T.DoubleSide,
            }),
        );
        glass.rotation.y = -Math.PI / 2;
        glass.position.set(x1, 0.54, cz);
        keep(glass);
        walls2D.push({ x0: x1 - 0.02, x1: x1 + 0.3, z0, z1 });
        // The garden ends at a dark stone kerb, straight down to the water.
        const kerb = new T.Mesh(
            new T.BoxGeometry(0.3, 1, z1 - z0 + 0.35),
            material({ color: "#3b3832", roughness: 0.8 }),
        );
        kerb.position.set(x1 + 0.15, -0.5, cz - 0.175);
        keep(kerb);
        // Trees along the far hedge, kept clear of the walk.
        const bark = material({ color: "#4a3a2c", roughness: 0.9 });
        const leaf = (c) => material({ color: c, roughness: 0.85, flatShading: true });
        const leaves = [leaf("#3f6a35"), leaf("#4f7d3e"), leaf("#5b8a45")];
        for (let tx = 2.2; tx < x1 - 1.5; tx += 3.4) {
            if (Math.abs(tx - J.x) < 2.2) continue;
            const hgt = 3.6 + rand() * 1.2,
                tz = z0 + 1.3;
            keep(pineTree(tx, tz, hgt, Math.round(tx / 3.4) % 2 === 0));
        }
        // Low planting along the back of the screening room.
        for (let sx = THEATER.x0 + 0.6; sx < THEATER.x1 - 0.4; sx += 0.9) {
            const shrub = new T.Mesh(new T.IcosahedronGeometry(0.32 + rand() * 0.1, 1), leaves[Math.floor(rand() * 3)]);
            if (Math.abs(Math.abs(sx - J.x) - 3) < 1.1) continue;
            shrub.position.set(sx, 0.28, z1 - 0.45);
            keep(shrub);
        }
        obstacles.push({ x0: THEATER.x0, x1: THEATER.x1, z0: z1 - 0.8, z1 });
        // Benches against the back wall of the screening room, looking out over the garden.
        bench(J.x - 3, z1 - 0.55, true);
        bench(J.x + 3, z1 - 0.55, true);
        // Garden lights along the walk.
        const bollardTop = new T.MeshBasicMaterial({ color: "#ffe2b4", toneMapped: false });
        for (let bx = ends[0] + 2; bx < ends[1] - 1; bx += 3.2)
            for (const sz of [-0.85, 0.85]) {
                if (sz < 0 && Math.abs(bx - J.x) < 2.2) continue; // clear of the Christmas tree
                const b = new T.Group();
                const post = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 0.55, 12), mats.black);
                post.position.y = 0.275;
                const cap = new T.Mesh(new T.CylinderGeometry(0.055, 0.055, 0.06, 12), bollardTop);
                cap.position.y = 0.58;
                b.add(post, cap);
                b.position.set(bx, 0, cz + sz);
                keep(b);
            }
    }
    // The gardens dressed for Christmas: warm string lights swagged along the screening
    // room's walls, lights wound through every tree, a decorated tree with gifts in the
    // back garden, and wreaths over the garden doors.
    function buildFestive() {
        const bulbs = [];
        const warm = new T.Color("#ffd9a0");
        const merry = ["#ff4a3d", "#ffd36b", "#4ad66d", "#4aa8ff", "#ffffff"].map((c) => new T.Color(c));
        const { x0, x1, z0, z1 } = THEATER;
        // Swags along the top of each garden wall, hung from hooks every 2.2 m.
        const faces = [
            [
                [x0 - 0.36, z1 - 0.4],
                [x0 - 0.36, z0 - 0.36],
            ],
            [
                [x0 - 0.36, z0 - 0.36],
                [x1 + 0.36, z0 - 0.36],
            ],
            [
                [x1 + 0.36, z0 - 0.36],
                [x1 + 0.36, z1 - 0.4],
            ],
        ];
        for (const tier of [5.6, 4.9]) {
            for (const [[ax, az], [bx, bz]] of faces) {
                const len = Math.hypot(bx - ax, bz - az),
                    spans = Math.max(1, Math.round(len / 2.2));
                const n = Math.round(len / 0.16);
                for (let i = 0; i <= n; i++) {
                    const t = i / n,
                        local = (t * spans) % 1;
                    bulbs.push([
                        ax + (bx - ax) * t,
                        tier - 0.42 * Math.sin(Math.PI * local),
                        az + (bz - az) * t,
                        tier > 5 ? warm : merry[i % merry.length],
                    ]);
                }
            }
        }
        // Lights spiralling round the crown of every garden tree.
        scene.traverse((o) => {
            const h = o.userData.tree;
            if (!h) return;
            const turns = 6,
                n = 100;
            for (let i = 0; i < n; i++) {
                const t = i / n,
                    a = t * turns * Math.PI * 2;
                const r = h * 0.24 * (1 - t * 0.88) + 0.04;
                bulbs.push([
                    o.position.x + Math.cos(a) * r,
                    h * (0.22 + t * 0.74),
                    o.position.z + Math.sin(a) * r,
                    i % 3 ? warm : merry[i % merry.length],
                ]);
            }
        });
        // The Christmas tree: stacked tiers of fir, baubles, lights and a star.
        const tx = J.x,
            tz = NORTH_EDGE + 1.35,
            th = 4.4,
            base = 1.0;
        const fir = material({ color: "#1d4a2b", roughness: 0.85, flatShading: true });
        const tree = new T.Group();
        const trunk = new T.Mesh(
            new T.CylinderGeometry(0.1, 0.14, 0.5, 12),
            material({ color: "#4a3426", roughness: 0.9 }),
        );
        trunk.position.y = 0.25;
        tree.add(trunk);
        const tiers = 5;
        for (let k = 0; k < tiers; k++) {
            const r = base * (1 - k * 0.17),
                hk = 1.3 - k * 0.1;
            const cone = new T.Mesh(new T.ConeGeometry(r, hk, 18), fir);
            cone.position.y = 0.4 + k * 0.72 + hk / 2;
            tree.add(cone);
        }
        const ornament = [
            material({ color: "#b3121b", roughness: 0.2, metalness: 0.5, envMapIntensity: 1.4 }),
            material({ color: "#d4a640", roughness: 0.2, metalness: 0.9, envMapIntensity: 1.6 }),
            material({ color: "#e9e4dc", roughness: 0.15, metalness: 0.6 }),
        ];
        // Points on the fir's outline, from the foot up: radius tapers with height.
        const surface = (t, a) => {
            const y = 0.5 + t * (th - 0.9);
            const r = base * (1 - t) * 0.92 + 0.08;
            return [Math.cos(a) * r, y, Math.sin(a) * r];
        };
        for (let i = 0; i < 46; i++) {
            const [ox, oy, oz] = surface(rand() * 0.85, rand() * Math.PI * 2);
            const ball = new T.Mesh(new T.SphereGeometry(0.06 + rand() * 0.03, 14, 10), ornament[i % 3]);
            ball.position.set(ox, oy - 0.08, oz);
            tree.add(ball);
        }
        for (let i = 0; i < 160; i++) {
            const t = i / 160,
                [ox, oy, oz] = surface(t * 0.9, t * 9 * Math.PI * 2);
            bulbs.push([tx + ox * 1.04, oy, tz + oz * 1.04, merry[i % merry.length]]);
        }
        const star = new T.Shape();
        for (let i = 0; i < 10; i++) {
            const a = Math.PI / 2 + (i * Math.PI) / 5,
                r = i % 2 ? 0.1 : 0.25;
            i ? star.lineTo(Math.cos(a) * r, Math.sin(a) * r) : star.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        const topper = new T.Mesh(
            new T.ExtrudeGeometry(star, { depth: 0.05, bevelEnabled: false }),
            new T.MeshBasicMaterial({ color: "#ffd56a", toneMapped: false }),
        );
        topper.position.set(0, th + 0.12, -0.025);
        tree.add(topper);
        const starGlow = new T.Mesh(new T.PlaneGeometry(1.6, 1.6), glowMaterial(glowTex, 0.55));
        starGlow.material.color.set("#ffcf70");
        starGlow.position.set(0, th + 0.12, 0.05);
        tree.add(starGlow);
        tree.traverse((o) => o.isMesh && o !== starGlow && (o.castShadow = true));
        tree.position.set(tx, 0, tz);
        scene.add(tree);
        obstacles.push({ x0: tx - base, x1: tx + base, z0: tz - base, z1: tz + base });
        // Gifts round the foot of the tree.
        const wraps = [
            ["#9e1b22", "#e6c36a"],
            ["#1f5a3a", "#e9e4dc"],
            ["#e9e4dc", "#b3121b"],
            ["#203a6b", "#d4a640"],
            ["#b3121b", "#e9e4dc"],
        ];
        [
            [-0.85, 0.6, 0.42],
            [0.7, 0.7, 0.34],
            [1.15, 0.15, 0.3],
            [-1.25, -0.05, 0.36],
            [0.05, 0.75, 0.28],
        ].forEach(([gx, gz, sz], i) => {
            const [paper, ribbon] = wraps[i];
            const g = new T.Group();
            const box = new T.Mesh(new T.BoxGeometry(sz, sz * 0.85, sz), material({ color: paper, roughness: 0.55 }));
            box.position.y = (sz * 0.85) / 2;
            const rib = material({ color: ribbon, roughness: 0.35, metalness: 0.3 });
            const r1 = new T.Mesh(new T.BoxGeometry(sz + 0.01, sz * 0.85 + 0.01, 0.05), rib);
            const r2 = new T.Mesh(new T.BoxGeometry(0.05, sz * 0.85 + 0.01, sz + 0.01), rib);
            r1.position.y = r2.position.y = (sz * 0.85) / 2;
            const bow = new T.Mesh(new T.TorusGeometry(0.06, 0.02, 8, 20), rib);
            bow.position.y = sz * 0.85 + 0.04;
            g.add(box, r1, r2, bow);
            g.traverse((o) => o.isMesh && (o.castShadow = o.receiveShadow = true));
            g.position.set(tx + gx, 0, tz + gz);
            g.rotation.y = rand() * 0.8;
            scene.add(g);
            obstacles.push({ x0: tx + gx - sz / 2, x1: tx + gx + sz / 2, z0: tz + gz - sz / 2, z1: tz + gz + sz / 2 });
        });
        // Wreaths with red bows over each garden door, on the garden side.
        const pine = material({ color: "#24502f", roughness: 0.85, flatShading: true });
        const bowMat = material({ color: "#b3121b", roughness: 0.4 });
        for (const cx of [3.75, W - 3.75]) {
            const g = new T.Group();
            g.add(new T.Mesh(new T.TorusGeometry(0.36, 0.11, 10, 28), pine));
            for (let i = 0; i < 10; i++) {
                const a = (i / 10) * Math.PI * 2;
                const berry = new T.Mesh(new T.SphereGeometry(0.035, 10, 8), i % 2 ? bowMat : ornament[1]);
                berry.position.set(Math.cos(a) * 0.36, Math.sin(a) * 0.36, 0.1);
                g.add(berry);
            }
            for (const side of [-1, 1]) {
                const loop = new T.Mesh(new T.TorusGeometry(0.07, 0.025, 8, 16), bowMat);
                loop.position.set(side * 0.08, -0.36, 0.12);
                loop.scale.set(1.3, 0.8, 1);
                g.add(loop);
            }
            g.position.set(cx, 4.15, THEATER.z1 - 0.3 - 0.12);
            g.rotation.y = Math.PI;
            scene.add(g);
            for (let i = 0; i <= 18; i++)
                bulbs.push([
                    cx - 1.3 + (i / 18) * 2.6,
                    3.5 + 0.06 * Math.sin((i / 18) * Math.PI * 6),
                    THEATER.z1 - 0.38,
                    merry[i % merry.length],
                ]);
        }
        // "Merry Christmas" in self-lit gold on the wall facing the back garden.
        const greeting = textTexture(
            [
                {
                    text: "Merry Christmas",
                    font: 'italic 500 220px "Cormorant Garamond", serif',
                    x: 1200,
                    y: 250,
                    align: "center",
                    spacing: 4,
                },
                { rule: "#e6c36a", x: 1200, y: 330, w: 160, h: 4 },
                {
                    text: "MUSE DESIGN MUSEUM  ·  2026",
                    font: '600 54px "Cormorant Garamond", serif',
                    x: 1200,
                    y: 420,
                    align: "center",
                    spacing: 18,
                    alpha: 0.85,
                },
            ],
            2400,
            480,
            "#e6c36a",
        );
        decal(greeting, 7.5, 1.5, (x0 + x1) / 2, 3.2, z0 - 0.3 - 0.014, Math.PI, {
            rough: 0.3,
            metal: 0.75,
            glowStrength: 1.2,
        });
        // And on both side walls, facing the mountain and ocean gardens.
        const sideZ = (z0 - 0.3 + z1 - 0.3) / 2;
        decal(greeting, 7.5, 1.5, x0 - 0.3 - 0.014, 3.2, sideZ, -Math.PI / 2, {
            rough: 0.3,
            metal: 0.75,
            glowStrength: 1.2,
        });
        decal(greeting, 7.5, 1.5, x1 + 0.3 + 0.014, 3.2, sideZ, Math.PI / 2, {
            rough: 0.3,
            metal: 0.75,
            glowStrength: 1.2,
        });
        buildSets();
        // Every bulb in one instanced mesh.
        const mesh = new T.InstancedMesh(
            new T.SphereGeometry(0.035, 8, 6),
            new T.MeshBasicMaterial({ toneMapped: false }),
            bulbs.length,
        );
        const m = new T.Matrix4();
        bulbs.forEach(([bx, by, bz, c], i) => {
            mesh.setMatrixAt(i, m.makeTranslation(bx, by, bz));
            mesh.setColorAt(i, c);
        });
        mesh.userData.garden = true;
        scene.add(mesh);
        // Twinkle: each bulb gets its own phase and speed. Worked out on the GPU from
        // one time uniform, so no per-bulb colour upload each frame.
        const tw = new Float32Array(bulbs.length * 2);
        for (let i = 0; i < bulbs.length; i++) {
            tw[i * 2] = Math.random() * Math.PI * 2;
            tw[i * 2 + 1] = 1.6 + Math.random() * 3.2;
        }
        mesh.geometry.setAttribute("aTwinkle", new T.InstancedBufferAttribute(tw, 2));
        const uniforms = { uTime: { value: 0 }, uTwinkle: { value: 1 } };
        mesh.material.onBeforeCompile = (shader) => {
            Object.assign(shader.uniforms, uniforms);
            shader.vertexShader = shader.vertexShader
                .replace(
                    "#include <common>",
                    "#include <common>\nattribute vec2 aTwinkle;\nuniform float uTime;\nuniform float uTwinkle;",
                )
                .replace(
                    "#include <color_vertex>",
                    `#include <color_vertex>
                    {
                        // Mostly lit with a soft shimmer, dropping briefly dark for a blink.
                        float s = sin(uTime * aTwinkle.y + aTwinkle.x);
                        float b = s > -0.55 ? 0.75 + 0.45 * s : 0.08;
                        vColor.xyz *= mix(1.0, b, uTwinkle);
                    }`,
                );
        };
        twinkle = { uniforms };
    }
    // Snow over the gardens only: flakes drift down inside the garden bounds and
    // wrap back to the top; any that wander over a roof are parked out of sight.
    let snow = null,
        snowOn = true;
    // Each flake's path is a closed-form function of time, worked out in the vertex
    // shader: the same fall, sway and drift as before, a fresh random spot each time it
    // reaches the ground, and hidden wherever it is not over a garden. The CPU only
    // advances one time uniform per frame.
    function buildSnow() {
        const count = 2600,
            top = 9,
            minZ = NORTH_EDGE,
            maxZ = THEATER.z1;
        const seed = new Float32Array(count * 3), // fall, sway, phase
            start = new Float32Array(count * 3); // starting height, two random keys
        for (let i = 0; i < count; i++) {
            seed[i * 3] = 0.45 + Math.random() * 0.5;
            seed[i * 3 + 1] = 0.15 + Math.random() * 0.3;
            seed[i * 3 + 2] = Math.random() * Math.PI * 2;
            start[i * 3] = Math.random() * top;
            start[i * 3 + 1] = Math.random();
            start[i * 3 + 2] = Math.random();
        }
        const geo = new T.BufferGeometry();
        geo.setAttribute("position", new T.BufferAttribute(new Float32Array(count * 3), 3));
        geo.setAttribute("aSeed", new T.BufferAttribute(seed, 3));
        geo.setAttribute("aStart", new T.BufferAttribute(start, 3));
        const gardens = GARDENS.map((g) => new T.Vector4(g.x0, g.x1, g.z0, g.z1));
        const material = new T.ShaderMaterial({
            uniforms: {
                uTime: { value: 0 },
                uScale: { value: 400 },
                uSize: { value: 0.07 },
                uTop: { value: top },
                uW: { value: W },
                uZ: { value: new T.Vector2(minZ, maxZ) },
                uGardens: { value: gardens },
            },
            vertexShader: `
                attribute vec3 aSeed;
                attribute vec3 aStart;
                uniform float uTime, uScale, uSize, uTop, uW;
                uniform vec2 uZ;
                uniform vec4 uGardens[3];
                float hash(float n) { return fract(sin(n) * 43758.5453123); }
                void main() {
                    float fall = aSeed.x, sway = aSeed.y, phase = aSeed.z, t = uTime;
                    // Height wraps back to the top; each wrap is a new "life" with a new spot.
                    float yRaw = aStart.x - fall * t;
                    float life = floor(yRaw / uTop);
                    float y = yRaw - life * uTop;
                    float x0 = life == 0.0 ? aStart.y : hash(aStart.y * 91.7 + life * 13.37);
                    float z0 = life == 0.0 ? aStart.z : hash(aStart.z * 57.3 + life * 7.91);
                    // Integrated sway: the same drift the per-frame version accumulated.
                    float x = mod(x0 * uW + sway * (cos(phase) - cos(t * 0.8 + phase)) / 0.8 + 0.08 * t, uW);
                    float z = uZ.x + z0 * (uZ.y - uZ.x) + sway * (sin(t * 0.6 + phase) - sin(phase));
                    bool inside = false;
                    for (int i = 0; i < 3; i++) {
                        vec4 g = uGardens[i];
                        if (x >= g.x && x <= g.y && z >= g.z && z <= g.w) inside = true;
                    }
                    vec4 mv = modelViewMatrix * vec4(x, inside ? y : -50.0, z, 1.0);
                    gl_Position = projectionMatrix * mv;
                    gl_PointSize = inside ? uSize * (uScale / -mv.z) : 0.0;
                }`,
            fragmentShader: `
                void main() {
                    // Soft round flake: opaque core, fading out to the rim.
                    float r = length(gl_PointCoord - 0.5) * 2.0;
                    float a = r < 0.45 ? mix(1.0, 0.8, r / 0.45) : mix(0.8, 0.0, (r - 0.45) / 0.55);
                    if (r > 1.0) discard;
                    gl_FragColor = vec4(1.0, 1.0, 1.0, a);
                    #include <tonemapping_fragment>
                    #include <encodings_fragment>
                }`,
            transparent: true,
            depthWrite: false,
        });
        const points = new T.Points(geo, material);
        points.frustumCulled = false;
        points.userData.garden = true;
        scene.add(points);
        points.material.visible = snowOn;
        snow = { points, t: 0 };
    }
    function updateSnow(dt) {
        if (!snow || !snowOn || !snow.points.visible) return;
        if (reduceMotion.matches) dt *= 0.25;
        snow.t += dt;
        const u = snow.points.material.uniforms;
        u.uTime.value = snow.t;
        // Size attenuation as PointsMaterial does it: half the drawing-buffer height.
        u.uScale.value = renderer.domElement.height * 0.5;
    }
    // Only Santa, Rudolph, the doors and the walking figure move under the sun, so
    // its shadow map is redrawn at up to 30 fps rather than on every frame.
    let sunLight = null,
        lastShadow = 0;
    function tickShadows(now) {
        if (!sunLight || now - lastShadow < 32) return;
        lastShadow = now;
        sunLight.shadow.needsUpdate = true;
    }
    let twinkle = null;
    function updateBulbs(now) {
        if (!twinkle) return;
        // Reduced motion: bulbs stay steadily lit, as before.
        twinkle.uniforms.uTwinkle.value = reduceMotion.matches ? 0 : 1;
        twinkle.uniforms.uTime.value = now / 1000;
    }
    // Glass sliding doors between the north corridor and each side garden.
    function buildGardenDoors() {
        const z = THEATER.z1,
            leafW = 1.3,
            leafH = 3.4;
        wall("x", -0.3, THEATER.x0 - 0.3, z - 0.3, z, [{ c: 3.75, w: 2.6, y0: 0, y1: leafH }]);
        wall("x", THEATER.x1 + 0.3, W + 0.3, z - 0.3, z, [{ c: W - 3.75, w: 2.6, y0: 0, y1: leafH }]);
        const glass = material({
            color: "#dfe9ea",
            roughness: 0.05,
            metalness: 0.1,
            transparent: true,
            opacity: 0.22,
            envMapIntensity: 1.3,
        });
        for (const cx of [3.75, W - 3.75]) {
            const make = (side) => {
                const g = new T.Group();
                g.add(new T.Mesh(new T.BoxGeometry(leafW, leafH, 0.02), glass));
                for (const [w, h, x, y] of [
                    [leafW, 0.05, 0, leafH / 2 - 0.025],
                    [leafW, 0.05, 0, -leafH / 2 + 0.025],
                    [0.05, leafH, -leafW / 2 + 0.025, 0],
                    [0.05, leafH, leafW / 2 - 0.025, 0],
                ]) {
                    if (x * side < 0) continue;
                    const bar = new T.Mesh(new T.BoxGeometry(w, h, 0.05), mats.brass);
                    bar.position.set(x, y, 0);
                    g.add(bar);
                }
                g.position.set(cx + (side * leafW) / 2, leafH / 2, z - 0.15);
                scene.add(g);
                return g;
            };
            const head = new T.Mesh(new T.BoxGeometry(2.6, 0.035, 0.33), mats.brass);
            head.position.set(cx, leafH, z - 0.15);
            scene.add(head);
            doors.push({ left: make(-1), right: make(1), open: 0, leafW, cx, z: z - 0.15, reach: 2.4 });
        }
    }
    // The north corridor: stone floor, a black ceiling with one light line, tambour walls.
    function buildNorthHall() {
        const z1 = THEATER.z1;
        floorPlane(0, W, z1, 0, mats.floor.corridor);
        ceilingPlane(0, W, z1, 0, mats.ceiling.light, false);
        skylight(0.8, W - 0.8, z1 / 2 - 0.03, z1 / 2 + 0.03);
        wall("z", z1, 0, -0.3, 0);
        wall("z", z1, 0, W, W + 0.3);
        const inlay = new T.Mesh(new T.PlaneGeometry(W - 0.6, 0.04), mats.brass);
        inlay.rotation.x = -Math.PI / 2;
        inlay.position.set(W / 2, 0.002, z1 / 2);
        scene.add(inlay);
        buildSky();
    }
    // Open sky and a landscape all round: clouds, layered ridges, a forest band.
    function buildSky() {
        // Open sky and a landscape all around the garden: soft clouds, layered blue
        // ridges and a band of forest rising over the hedges.
        const sky = new T.Mesh(
            new T.SphereGeometry(190, 48, 24),
            new T.MeshBasicMaterial({
                side: T.BackSide,
                toneMapped: false,
                map: canvasTexture(
                    2048,
                    1024,
                    (g, w, h) => {
                        const eq = h / 2;
                        const air = g.createLinearGradient(0, 0, 0, eq);
                        air.addColorStop(0, "#4f8cc2");
                        air.addColorStop(0.6, "#9cc6e3");
                        air.addColorStop(1, "#e9e6d8");
                        g.fillStyle = air;
                        g.fillRect(0, 0, w, eq);
                        g.save();
                        g.shadowColor = "rgba(255,255,255,.9)";
                        g.shadowBlur = 40;
                        for (let i = 0; i < 40; i++) {
                            const x = rand() * w,
                                y = eq * (0.25 + rand() * 0.5),
                                rw = 60 + rand() * 180;
                            g.fillStyle = `rgba(255,255,255,${0.2 + rand() * 0.25})`;
                            g.beginPath();
                            g.ellipse(x, y, rw, rw * 0.22, 0, 0, Math.PI * 2);
                            g.fill();
                        }
                        g.restore();
                        // Ridges, farthest and palest first; each wraps seamlessly round the dome.
                        const ridge = (base, amp, color, seedShift) => {
                            g.fillStyle = color;
                            g.beginPath();
                            g.moveTo(0, eq + 4);
                            for (let x = 0; x <= w; x += 8) {
                                const t = (x / w) * Math.PI * 2;
                                const y =
                                    base -
                                    amp *
                                        (0.55 +
                                            0.25 * Math.sin(t * 3 + seedShift) +
                                            0.15 * Math.sin(t * 7 + seedShift * 2) +
                                            0.05 * Math.sin(t * 17 + seedShift));
                                g.lineTo(x, y);
                            }
                            g.lineTo(w, eq + 4);
                            g.closePath();
                            g.fill();
                        };
                        ridge(eq - 10, 110, "rgba(150,175,195,.85)", 0.3);
                        ridge(eq - 6, 80, "rgba(112,140,150,.9)", 1.7);
                        ridge(eq - 2, 52, "#5f7e6a", 3.1);
                        // A forest band of tree crowns along the horizon.
                        g.fillStyle = "#3d5a3c";
                        for (let x = -20; x < w + 20; x += 9) {
                            const r = 10 + rand() * 12;
                            g.beginPath();
                            g.arc(x, eq - 6 - rand() * 10, r, 0, Math.PI * 2);
                            g.fill();
                        }
                        g.fillRect(0, eq - 8, w, 12);
                        const ground = g.createLinearGradient(0, eq, 0, h);
                        ground.addColorStop(0, "#405a3a");
                        ground.addColorStop(1, "#2a3626");
                        g.fillStyle = ground;
                        g.fillRect(0, eq + 4, w, h - eq);
                    },
                    { repeat: false },
                ),
            }),
        );
        sky.userData.exterior = true;
        scene.add(sky);
    }
    function buildDoors() {
        const leafW = 1.5,
            leafH = 3.6;
        // Solid dark-bronze leaves: the room beyond stays hidden until they part.
        const glassMat = material({ color: "#1b1713", roughness: 0.32, metalness: 0.75, envMapIntensity: 1.1 });
        const make = (side) => {
            const g = new T.Group();
            g.add(new T.Mesh(new T.BoxGeometry(leafW, leafH, 0.03), glassMat));
            for (const [w, h, x, y] of [
                [leafW, 0.05, 0, leafH / 2 - 0.025],
                [leafW, 0.05, 0, -leafH / 2 + 0.025],
                [0.05, leafH, -leafW / 2 + 0.025, 0],
                [0.05, leafH, leafW / 2 - 0.025, 0],
            ]) {
                // No brass where the two leaves meet: a clean centre seam.
                if (x * side < 0) continue;
                const bar = new T.Mesh(new T.BoxGeometry(w, h, 0.05), mats.brass);
                bar.position.set(x, y, 0);
                g.add(bar);
            }
            g.position.set(J.x + (side * leafW) / 2, leafH / 2, THEATER.z1 - 0.15);
            scene.add(g);
            return g;
        };
        // The screening-room doors open only when pressed, and close by themselves.
        doors = [
            {
                left: make(-1),
                right: make(1),
                open: 0,
                leafW,
                cx: J.x,
                z: THEATER.z1 - 0.15,
                reach: 3.2,
                click: true,
                openUntil: 0,
            },
        ];
        theaterDoor = doors[0];
        for (const leaf of [theaterDoor.left, theaterDoor.right])
            leaf.traverse((o) => o.isMesh && ((o.userData.door = "theater"), doorMeshes.push(o)));
        // The screening room's name on the hall side of its closed doors, split across
        // the two leaves so it reads whole until they part.
        const name = textTexture(
            [
                {
                    text: "N° " + no(4),
                    font: '600 60px "Cormorant Garamond", serif',
                    x: 700,
                    y: 84,
                    align: "center",
                    spacing: 16,
                },
                {
                    text: "Screening Room",
                    font: '500 178px "Cormorant Garamond", serif',
                    x: 700,
                    y: 262,
                    align: "center",
                    spacing: 3,
                },
                // Clear of the title's descenders, with even space above and below.
                { rule: "#dcc092", x: 700, y: 360, w: 130, h: 3 },
                {
                    text: "상영관 · 포트폴리오 필름",
                    font: '500 66px "Noto Serif KR", serif',
                    x: 700,
                    y: 468,
                    align: "center",
                    spacing: 10,
                },
            ],
            1400,
            500,
            "#e6c991",
        );
        const nameW = 2.95,
            nameH = 1.05;
        for (const [leaf, side, face] of [
            [doors[0].left, -1, 1],
            [doors[0].right, 1, 1],
            [doors[0].left, -1, -1],
            [doors[0].right, 1, -1],
        ]) {
            const half = name.clone();
            half.needsUpdate = true;
            half.repeat.set(0.5, 1);
            // Seen from inside, the left leaf is on the right: it carries the other half.
            half.offset.set(side * face < 0 ? 0 : 0.5, 0);
            const plate = new T.Mesh(
                new T.PlaneGeometry(nameW / 2, nameH),
                material({
                    map: half,
                    transparent: true,
                    metalness: 0.7,
                    roughness: 0.35,
                    emissive: new T.Color("#ffffff"),
                    emissiveMap: half,
                    emissiveIntensity: 0.8,
                }),
            );
            plate.position.set(
                side < 0 ? leafW / 2 - nameW / 4 : -leafW / 2 + nameW / 4,
                1.95 - leafH / 2,
                face * 0.018,
            );
            if (face < 0) plate.rotation.y = Math.PI;
            leaf.add(plate);
        }
        // The front door: the same bronze leaves, opening onto the forecourt.
        const frontW = 1.3,
            frontH = 3.4;
        const front = (side) => {
            const g = new T.Group();
            g.add(new T.Mesh(new T.BoxGeometry(frontW, frontH, 0.03), glassMat));
            for (const [w, h, x, y] of [
                [frontW, 0.05, 0, frontH / 2 - 0.025],
                [frontW, 0.05, 0, -frontH / 2 + 0.025],
                [0.05, frontH, -frontW / 2 + 0.025, 0],
                [0.05, frontH, frontW / 2 - 0.025, 0],
            ]) {
                if (x * side < 0) continue;
                const bar = new T.Mesh(new T.BoxGeometry(w, h, 0.05), mats.brass);
                bar.position.set(x, y, 0);
                g.add(bar);
            }
            g.position.set(J.x + (side * frontW) / 2, frontH / 2, D + 0.15);
            scene.add(g);
            return g;
        };
        doors.push({ left: front(-1), right: front(1), open: 0, leafW: frontW, cx: J.x, z: D, reach: 1.7, exit: true });
        for (const leaf of [doors[1].left, doors[1].right])
            leaf.traverse((o) => o.isMesh && ((o.userData.door = "exit"), doorMeshes.push(o)));
        // A parting word on the hall side of the front doors, split across the leaves.
        const farewell = textTexture(
            [
                {
                    text: "MUSE DESIGN MUSEUM",
                    font: '600 46px "Cormorant Garamond", serif',
                    x: 700,
                    y: 84,
                    align: "center",
                    spacing: 18,
                },
                {
                    text: "Thank you for visiting",
                    font: 'italic 400 150px "Cormorant Garamond", serif',
                    x: 700,
                    y: 262,
                    align: "center",
                    spacing: 2,
                },
                { rule: "#dcc092", x: 700, y: 352, w: 130, h: 3 },
                {
                    text: "관람해 주셔서 감사합니다",
                    font: '500 64px "Noto Serif KR", serif',
                    x: 700,
                    y: 460,
                    align: "center",
                    spacing: 10,
                },
            ],
            1400,
            500,
            "#e6c991",
        );
        const fw = 2.5,
            fh = 0.89;
        for (const [leaf, side] of [
            [doors[1].left, -1],
            [doors[1].right, 1],
        ]) {
            const half = farewell.clone();
            half.needsUpdate = true;
            half.repeat.set(0.5, 1);
            // The hall faces these doors from the north, so the halves swap.
            half.offset.set(side < 0 ? 0.5 : 0, 0);
            const plate = new T.Mesh(
                new T.PlaneGeometry(fw / 2, fh),
                material({
                    map: half,
                    transparent: true,
                    metalness: 0.7,
                    roughness: 0.35,
                    emissive: new T.Color("#ffffff"),
                    emissiveMap: half,
                    emissiveIntensity: 0.8,
                }),
            );
            plate.position.set(side < 0 ? frontW / 2 - fw / 4 : -frontW / 2 + fw / 4, 1.85 - frontH / 2, -0.018);
            plate.rotation.y = Math.PI;
            leaf.add(plate);
        }
        // Ambient light around the front portal, as at the screening room.
        const frontLed = new T.MeshBasicMaterial({
            color: "#ffd9a6",
            toneMapped: false,
            transparent: true,
            opacity: 0,
        });
        for (const [w, h, x, y] of [
            [0.018, 3.36, J.x - 1.27, 1.68],
            [0.018, 3.36, J.x + 1.27, 1.68],
            [2.52, 0.018, J.x, 3.37],
        ]) {
            const strip = new T.Mesh(new T.BoxGeometry(w, h, 0.01), frontLed);
            strip.position.set(x, y, D - 0.02);
            scene.add(strip);
        }
        const frontGlow = new T.Mesh(
            new T.PlaneGeometry(2.6 + 1.6, 3.4 + 1.6),
            new T.MeshBasicMaterial({
                map: frameGlow(2.6, 3.4, 0.8, 0.5, 3),
                color: "#ffcf96",
                transparent: true,
                opacity: 0.5,
                blending: T.AdditiveBlending,
                depthWrite: false,
                toneMapped: false,
            }),
        );
        frontGlow.position.set(J.x, 1.7, D - 0.006);
        frontGlow.rotation.y = Math.PI;
        frontGlow.userData.decal = true;
        frontGlow.material.opacity = 0;
        scene.add(frontGlow);
        portalLights.push({ led: frontLed, glow: frontGlow, cx: J.x, z: D, reach: 3.2, level: 0 });
    }
    // Walking up to the front door lets you out: a few steps through, then back to the plan.
    let leaving = false;
    function leaveByFrontDoor(d) {
        if (leaving) return;
        setTimeout(() => {
            if (!d.wasNear || mode !== "tour" || cinema || leaving) return;
            leaving = true;
            stopFilm();
            exitReading();
            moveTo(J.x, D + 1.7, Math.PI, 0, null, { exact: true, duration: 1700 }).then((ok) => {
                leaving = false;
                if (!ok || mode !== "tour") return;
                // Out of the building means back to the whole map, even when the tour was
                // opened from a room page: close that page first, so the camera rises out of
                // the building onto the floor plan instead of returning to the room.
                if (!roomView.hidden && typeof exitHall === "function") {
                    history.replaceState(null, "", "#museum");
                    exitHall();
                }
                closeTour();
            });
        }, 650);
    }
    // Door-frame lights come up as you approach and fade as you walk away.
    const portalLights = [];
    function updatePortalLights(dt) {
        for (const p of portalLights) {
            const near = mode === "tour" && Math.hypot(pos.x - p.cx, pos.z - p.z) < p.reach;
            p.level += ((near ? 1 : 0) - p.level) * Math.min(1, dt * (near ? 2.4 : 1.2));
            p.led.opacity = p.level;
            p.glow.material.opacity = 0.5 * p.level;
        }
    }
    function updateDoors(dt) {
        updatePortalLights(dt);
        if (!doors) return;
        for (const d of doors) {
            let near;
            if (d.click) {
                const now = performance.now();
                // Held open while someone is in the doorway; once they are through, it closes
                // two seconds later, whatever opened it.
                const inDoor = inDoorway(d, pos.x, pos.z, 0.4) && d.open > 0.05;
                if (inDoor) d.openUntil = Math.max(d.openUntil, now + 2000);
                else if (d.wasInDoor) d.openUntil = now + 2000;
                d.wasInDoor = inDoor;
                near = now < d.openUntil;
            } else
                near =
                    d.axis === "z"
                        ? Math.hypot(pos.x - d.px, pos.z - d.cx) < d.reach
                        : Math.hypot(pos.x - d.cx, pos.z - d.z) < d.reach;
            if (near !== d.wasNear) {
                if (mode === "tour" && d.wasNear !== undefined) doorSound(near);
                if (d.exit && near && mode === "tour" && !cinema && d.wasNear !== undefined) leaveByFrontDoor(d);
                d.wasNear = near;
            }
            d.open += ((near ? 1 : 0) - d.open) * Math.min(1, dt * (near ? (d.click ? 4.5 : 3.2) : 1.8));
            const shift = d.open * (d.leafW + 0.07);
            const k = d.axis === "z" ? "z" : "x";
            d.left.position[k] = d.cx - d.leafW / 2 - shift;
            d.right.position[k] = d.cx + d.leafW / 2 + shift;
        }
    }
    function makeTheaterFilm() {
        if (theaterFilm) return;
        theaterFilm = document.createElement("video");
        theaterFilm.muted = true;
        theaterFilm.loop = true;
        theaterFilm.playsInline = true;
        theaterFilm.preload = "metadata";
        theaterFilm.src = FILM.src;
        theaterTexture = new T.VideoTexture(theaterFilm);
        theaterTexture.encoding = T.sRGBEncoding;
        theaterTexture.anisotropy = renderer.capabilities.getMaxAnisotropy();
    }
    function theaterFrame() {
        if (!theaterScreen) return;
        const inside = spaceAt(pos.x, pos.z) === 4 && !dialog.open && !document.hidden;
        if (filmFullButton.hidden === inside) filmFullButton.hidden = !inside;
        // The player is made quietly after loading; once the doors part, buffer the film.
        if (theaterFilm && theaterFilm.preload !== "auto" && theaterDoor && theaterDoor.open > 0.01)
            theaterFilm.preload = "auto";
        if (inside || theaterWant) {
            makeTheaterFilm();
            if (!theaterFilm.paused && theaterScreen.material.map !== theaterTexture && theaterFilm.readyState >= 2) {
                theaterScreen.material.map = theaterTexture;
                theaterScreen.material.needsUpdate = true;
            }
        }
        if (!inside && theaterFilm && !theaterFilm.paused) {
            theaterWant = false;
            theaterFilm.pause();
            theaterFilm.currentTime = 0;
            theaterScreen.material.map = theaterPoster;
            theaterScreen.material.needsUpdate = true;
        }
    }
    let theaterWant = false;
    function playTheater(on, withSound = true) {
        theaterWant = on;
        theaterFrame();
        if (!theaterFilm) return;
        if (on) {
            theaterFilm.muted = !withSound;
            theaterFilm.play().catch(() => {
                theaterFilm.muted = true;
                theaterFilm.play().catch(() => {});
            });
        } else theaterFilm.pause();
    }
    function toggleTheaterSound() {
        if (spaceAt(pos.x, pos.z) !== 4) return visitTheater();
        playTheater(!(theaterFilm && !theaterFilm.paused));
    }
    function visitTheater() {
        const spot = theaterViewSpot();
        return moveTo(spot.x, spot.z, 0, spot.pitch);
    }
    function build() {
        renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
        renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
        renderer.outputEncoding = T.sRGBEncoding;
        renderer.toneMapping = T.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.0;
        renderer.physicallyCorrectLights = true;
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = T.PCFSoftShadowMap;
        scene = new T.Scene();
        scene.background = new T.Color("#121110");
        camera = new T.PerspectiveCamera(fov, 1, 0.05, 220);
        camera.rotation.order = "YXZ";
        buildMaterials();
        glowTextures();
        environment();

        // Floors and ceilings.
        ROOMS.forEach((r, i) => {
            const f = galleryFinish(halls[i]);
            floorPlane(r.x0, r.x1, r.z0, r.z1, mats.floor[f]);
            ceilingPlane(r.x0, r.x1, r.z0, r.z1, isDark(f) ? mats.ceiling.dark : mats.ceiling.light, isDark(f));
            if (isDark(f)) {
                // Under the translucent polish: darkness, and the screens' reflections.
                // A closed black well under the polished floor: only the screens' reflections
                // show through it, never anything outside the building.
                const pit = new T.Mesh(
                    new T.BoxGeometry(r.x1 - r.x0, 4, r.z1 - r.z0),
                    new T.MeshBasicMaterial({ color: "#000", side: T.BackSide }),
                );
                pit.position.set((r.x0 + r.x1) / 2, -2.001, (r.z0 + r.z1) / 2);
                scene.add(pit);
            }
        });
        floorPlane(12, 15.6, 0, D, mats.floor.corridor);
        floorPlane(0, 12, 9, 12.6, mats.floor.corridor);
        floorPlane(15.6, W, 9, 12.6, mats.floor.corridor);
        ceilingPlane(12, 15.6, 0, D, mats.ceiling.light, false);
        ceilingPlane(0, 12, 9, 12.6, mats.ceiling.light, false);
        ceilingPlane(15.6, W, 9, 12.6, mats.ceiling.light, false);
        // Brass inlays run down both halls.
        for (const [x0, x1, z0, z1] of [
            [13.78, 13.82, 0.3, 9.4],
            [13.78, 13.82, 12.2, D - 0.3],
            [0.3, 12.4, 10.78, 10.82],
            [15.2, W - 0.3, 10.78, 10.82],
        ]) {
            const m = new T.Mesh(new T.PlaneGeometry(x1 - x0, z1 - z0), mats.brass);
            m.rotation.x = -Math.PI / 2;
            m.position.set((x0 + x1) / 2, 0.002, (z0 + z1) / 2);
            scene.add(m);
        }

        // Perimeter, split where the halls meet so every stretch takes its own finish.
        for (const [a0, a1] of [
            [-0.3, THEATER.x0],
            [THEATER.x0, 12],
            [12, 15.6],
            [15.6, THEATER.x1],
            [THEATER.x1, W + 0.3],
        ])
            wall("x", a0, a1, -0.3, 0, a0 === 12 ? [{ c: J.x, w: 3, y0: 0, y1: 3.6 }] : []);
        for (const [a0, a1] of [
            [-0.3, 12],
            [12, 15.6],
            [15.6, W + 0.3],
        ])
            wall("x", a0, a1, D, D + 0.3, a0 === 12 ? [{ c: J.x, w: 2.6, y0: 0, y1: 3.4 }] : []);
        for (const [a0, a1] of [
            [0, 9],
            [9, 12.6],
            [12.6, D],
        ]) {
            wall("z", a0, a1, -0.3, 0);
            wall("z", a0, a1, W, W + 0.3, a0 === 0 ? [{ c: 4.5, w: 6.4, y0: 0.05, y1: 5.4 }] : []);
        }
        // Daylit rooms: free-standing partitions, open at the corner toward the hall.
        wall("z", 0, 5, 12 - P, 12, [], PH);
        wall("x", 0, 8.5, 9 - P, 9, [], PH);
        wall("z", 0, 5, 15.6, 15.6 + P, [], PH);
        wall("x", 19.1, W, 9 - P, 9, [], PH);
        // Screening rooms: the same free-standing partitions, open at the corner toward the hall.
        wall("x", 0, 8.5, 12.6, 12.6 + P, [], PH);
        wall("z", 16.6, D, 12 - P, 12, [], PH);
        wall("x", 19.1, W, 12.6, 12.6 + P, [], PH);
        wall("z", 16.6, D, 15.6, 15.6 + P, [], PH);
        // Skylights: long coffers over the daylit rooms and the halls, a square lantern at the crossing.
        for (const r of [ROOMS[0], ROOMS[1]])
            for (const dz of [1.7, 4.5, 7.3]) skylight(r.x0 + 1.4, r.x1 - 1.4, r.z0 + dz - 0.5, r.z0 + dz + 0.5);
        skylight(13.25, 14.35, 0.8, 9.3);
        skylight(13.25, 14.35, 12.3, D - 0.8);
        skylight(0.8, 12.3, 10.25, 11.35);
        skylight(15.3, W - 0.8, 10.25, 11.35);
        skylight(12.5, 15.1, 9.5, 12.1);

        // Name wall at the far end of the main hall, front doors at the near end.
        // Name over the screening-room portal at the far end of the main hall.
        const name = textTexture(
            [
                {
                    text: "MUSE",
                    font: '500 262px "Cormorant Garamond", serif',
                    x: 640,
                    y: 262,
                    align: "center",
                    spacing: 52,
                },
                { rule: "#dcc092", x: 640, y: 318, w: 130, h: 3 },
                {
                    text: "DESIGN MUSEUM",
                    font: '700 68px "Cormorant Garamond", serif',
                    x: 640,
                    y: 414,
                    align: "center",
                    spacing: 16,
                },
            ],
            1280,
            480,
            "#dcc092",
        );
        // Brass lettering straight onto the timber, self-lit, over a soft shade with no edge.
        const shade = new T.Mesh(
            new T.PlaneGeometry(4.2, 1.9),
            new T.MeshBasicMaterial({
                map: canvasTexture(
                    256,
                    128,
                    (g) => {
                        const grad = g.createRadialGradient(128, 64, 8, 128, 64, 128);
                        grad.addColorStop(0, "rgba(8,6,4,.72)");
                        grad.addColorStop(0.6, "rgba(8,6,4,.4)");
                        grad.addColorStop(1, "rgba(8,6,4,0)");
                        g.fillStyle = grad;
                        g.fillRect(0, 0, 256, 128);
                    },
                    { repeat: false },
                ),
                transparent: true,
                depthWrite: false,
            }),
        );
        shade.position.set(J.x, 4.25, 0.008);
        shade.userData.decal = true;
        scene.add(shade);
        decal(name, 3.2, 1.2, J.x, 4.25, 0.014, 0, { rough: 0.3, metal: 0.75, glowStrength: 1.05 });
        spot([J.x, H - 0.1, 2.2], [J.x, 4.2, 0], 20, 0.4, "#fff1dc");
        buildTheater();

        // Signage, benches and objects.
        // Each room's name hangs from the ceiling over its way in.
        // Each room's name is inlaid in brass in the hall floor at its way in,
        // reading the right way up as you walk toward the room.
        // Around the crossing, each name lies at 45° toward its room: together they form
        // a diamond, with the hall's brass inlay lines as its diagonals.
        // Out along the diagonals toward each room, stopping short of its corner.
        const d = 1.35;
        floorInlay(0, J.x - d, J.z - d, -1, -1, 0.85);
        floorInlay(1, J.x + d, J.z - d, 1, -1, 0.85);
        floorInlay(2, J.x - d, J.z + d, -1, 1, 0.85);
        floorInlay(3, J.x + d, J.z + d, 1, 1, 0.85);
        // One room-name sign per space, all alike: same size, same height above the works,
        // same track spot; only the ink changes so it reads on pale or dark walls.
        innerSign(0, 4.25, 9 - P - 0.008, Math.PI, 2.35);
        innerSign(1, (15.6 + P + W) / 2, 0.008, 0, 4.2); // level with the Graphic Studio sign on the same wall line
        // and the Graphic Studio named again high on its long north wall, above the prints
        innerSign(0, 6, 0.008, 0, 4.2);
        // Motion Hall and Media Chamber named the same way on the south wall, either side of
        // the exit: same height, each centred on its room, mirroring the two signs opposite
        innerSign(2, 6, D - 0.008, Math.PI, 4.2);
        innerSign(3, (15.6 + P + W) / 2, D - 0.008, Math.PI, 4.2);
        museumMotto(12 - P - 0.008, 2.6, -Math.PI / 2);
        collaborators(4.25, 12.6 + P + 0.008, 0);
        innerSign(2, 12 - P - 0.008, 18.9, -Math.PI / 2, 2.6);
        innerSign(3, W - 0.008, 17, -Math.PI / 2);
        bench(5.6, 5.2, true);
        bench(21.6, 5, true);
        bench(6.4, 17.4, true);
        chandelier(J.x, J.z);
        sculpture(1.1, J.z, "twist");
        sculpture(W - 1.1, J.z, "knot");

        // Light: soft overhead daylight through the skylights, tracks for the prints,
        // wall-washers in the screening rooms.
        scene.add(new T.HemisphereLight("#fff8ee", "#3b3227", 0.35));
        const sun = new T.DirectionalLight("#fff4e6", 2.4);
        sun.position.set(J.x + 7, 30, J.z + 5);
        sun.target.position.set(J.x, 0, J.z);
        sun.castShadow = true;
        sun.shadow.mapSize.set(2048, 2048);
        Object.assign(sun.shadow.camera, { left: -19, right: 19, top: 19, bottom: -19, near: 5, far: 60 });
        sun.shadow.bias = -0.0005;
        sun.shadow.normalBias = 0.03;
        sun.shadow.radius = 3;
        scene.add(sun, sun.target);
        // The sun's shadow map is redrawn at most 30 times a second (see tickShadows).
        sun.shadow.autoUpdate = false;
        sun.shadow.needsUpdate = true;
        sunLight = sun;
        track("x", 2.1, 11.4, 1.9, 5.4);
        track("z", 2.2, 8.4, 1.9, 5.4);
        for (let z = 13.9; z < D - 0.5; z += 2.2) spot([0.9, H - 0.08, z], [0, 1.4, z], 9, 0.5, "#ffd6a8");
        for (let x = 1.6; x < 11.5; x += 2.2) spot([x, H - 0.08, D - 0.9], [x, 1.4, D], 9, 0.5, "#ffd6a8");
        for (let x = 19.8; x < W - 0.5; x += 2.2) spot([x, H - 0.08, 13.7], [x, 1.4, 12.6 + P], 7, 0.5, "#ffd6a8");
        for (let x = 17; x < W - 0.5; x += 2.2) spot([x, H - 0.08, D - 0.9], [x, 1.4, D], 7, 0.5, "#ffd6a8");
        track("z", 13.2, D - 0.4, 0.9, H - 0.05);
        track("x", 1.6, 11.4, D - 0.9, H - 0.05);
        track("x", 19.4, W - 0.4, 13.7, H - 0.05);
        track("x", 16.2, W - 0.4, D - 0.9, H - 0.05);

        hangWorks();
        scenery();

        // Show-flat style hotspots and the floor cursor.
        const ringTex = canvasTexture(
            256,
            256,
            (g) => {
                g.strokeStyle = "#fff";
                g.lineWidth = 10;
                g.beginPath();
                g.arc(128, 128, 104, 0, 7);
                g.stroke();
                const grad = g.createRadialGradient(128, 128, 0, 128, 128, 100);
                grad.addColorStop(0, "rgba(255,255,255,.35)");
                grad.addColorStop(1, "rgba(255,255,255,.08)");
                g.fillStyle = grad;
                g.beginPath();
                g.arc(128, 128, 98, 0, 7);
                g.fill();
            },
            { repeat: false },
        );
        const ringMat = new T.MeshBasicMaterial({
            map: ringTex,
            transparent: true,
            depthWrite: false,
            toneMapped: false,
            polygonOffset: true,
            polygonOffsetFactor: -4,
        });
        ring = new T.Mesh(new T.PlaneGeometry(0.55, 0.55), ringMat);
        ring.rotation.x = -Math.PI / 2;
        ring.renderOrder = 5;
        ring.visible = false;
        scene.add(ring);
        // The crossing's marker sits dead centre under the chandelier.
        const nodes = [
            ...VIEWS,
            { x: J.x, z: J.z },
            SEAT_VIEW,
            { x: J.x, z: 1.6 },
            { x: 2.6, z: J.z },
            { x: W - 2.6, z: J.z },
        ];
        for (const n of nodes) {
            const m = new T.Mesh(new T.PlaneGeometry(0.46, 0.46), ringMat.clone());
            m.rotation.x = -Math.PI / 2;
            m.position.set(n.x, 0.004, n.z);
            m.renderOrder = 4;
            scene.add(m);
            hotspots.push(m);
        }
        avatar = buildAvatar();
        built = true;
        setTimeout(makeTheaterFilm, 2500);
        collectOutdoors();
        progress();
        // Never hold the visitor at the door for a slow or missing picture.
        setTimeout(() => loading.classList.add("is-done"), 4500);
    }

    /* ------------------------------------------------------------ movement */
    const near = (r, x, z, pad) => x > r.x0 - pad && x < r.x1 + pad && z > r.z0 - pad && z < r.z1 + pad;
    function canStand(x, z) {
        const building = x > RADIUS && x < W - RADIUS && z > RADIUS && z < D - RADIUS;
        const annex =
            x > THEATER.x0 + RADIUS && x < THEATER.x1 - RADIUS && z > THEATER.z0 + RADIUS && z < THEATER.z1 + 0.5;
        const north = x > RADIUS && x < W - RADIUS && z > THEATER.z1 - 0.5 && z < 0.5;
        const garden = GARDENS.some(
            (g) => x > g.x0 + RADIUS && x < g.x1 - RADIUS && z > g.z0 + RADIUS && z < g.z1 + 0.5,
        );
        if (!building && !annex && !north && !garden) return false;
        if (doorShut(x, z, RADIUS)) return false;
        // Something with a top (a bench, a pool rim) only blocks you while your feet are below it.
        return (
            !walls2D.some((r) => near(r, x, z, RADIUS)) &&
            !obstacles.some((o) => near(o, x, z, RADIUS) && !(o.top !== undefined && jumpY >= o.top - 0.03))
        );
    }
    // The height of whatever you are standing on: a bench seat, a pool rim, or the floor.
    function groundAt(x, z) {
        let h = 0;
        for (const o of obstacles)
            if (
                o.top !== undefined &&
                o.top > h &&
                x > o.x0 - 0.12 &&
                x < o.x1 + 0.12 &&
                z > o.z0 - 0.12 &&
                z < o.z1 + 0.12
            )
                h = o.top;
        return h;
    }
    // The screening-room doors are solid until they have mostly parted.
    const doorShut = (x, z, pad) =>
        !!theaterDoor &&
        theaterDoor.open < 0.55 &&
        Math.abs(x - theaterDoor.cx) < theaterDoor.leafW &&
        Math.abs(z - theaterDoor.z) < pad;
    // Gliding: walls and closed doors stop the body (furniture is routed around instead).
    const wallAt = (x, z) => doorShut(x, z, RADIUS * 0.6) || walls2D.some((r) => near(r, x, z, RADIUS * 0.6));
    // Whether the screening-room doors, still closed, stand between here and there
    // (looking a little further ahead, so the walk eases to a stop short of the glass).
    function doorAhead(x0, z0, x1, z1) {
        if (!theaterDoor || theaterDoor.open >= 0.55) return false;
        const d = Math.hypot(x1 - x0, z1 - z0);
        if (d < 1e-4) return false;
        const ex = x1 + ((x1 - x0) / d) * 0.25,
            ez = z1 + ((z1 - z0) / d) * 0.25;
        const n = Math.max(1, Math.ceil(Math.hypot(ex - x0, ez - z0) / 0.05));
        for (let i = 1; i <= n; i++) {
            const x = x0 + ((ex - x0) * i) / n,
                z = z0 + ((ez - z0) * i) / n;
            if (Math.abs(x - theaterDoor.cx) < theaterDoor.leafW && Math.abs(z - theaterDoor.z) < RADIUS) return true;
        }
        return false;
    }
    function pathClear(x0, z0, x1, z1) {
        if (wallAt(x0, z0)) return true; // already pressed into one: let it free itself
        const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.08));
        for (let i = 1; i <= n; i++) if (wallAt(x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n)) return false;
        return true;
    }
    function routeWithinRoom(a, b, room) {
        const bounds = ROOMS[room],
            step = 0.4,
            inset = RADIUS + 0.12,
            minX = bounds.x0 + inset,
            minZ = bounds.z0 + inset,
            nx = Math.floor((bounds.x1 - inset - minX) / step) + 1,
            nz = Math.floor((bounds.z1 - inset - minZ) / step) + 1;
        const points = [],
            ids = Array.from({ length: nx }, () => Array(nz).fill(-1));
        for (let ix = 0; ix < nx; ix++)
            for (let iz = 0; iz < nz; iz++) {
                const point = { x: minX + ix * step, z: minZ + iz * step };
                if (!canStand(point.x, point.z) || spaceAt(point.x, point.z) !== room) continue;
                ids[ix][iz] = points.length;
                points.push(point);
            }
        const clearRoomPath = (from, to) => {
            const length = Math.hypot(to.x - from.x, to.z - from.z),
                samples = Math.ceil(length / (step / 2));
            for (let i = 1; i < samples; i++) {
                const t = i / samples,
                    x = from.x + (to.x - from.x) * t,
                    z = from.z + (to.z - from.z) * t;
                if (spaceAt(x, z) !== room || !canStand(x, z)) return false;
            }
            return pathClear(from.x, from.z, to.x, to.z);
        };
        const costs = new Float64Array(points.length).fill(Infinity),
            previous = new Int32Array(points.length).fill(-1),
            closed = new Uint8Array(points.length),
            open = new Set();
        for (let i = 0; i < points.length; i++) {
            const distance = Math.hypot(points[i].x - a.x, points[i].z - a.z);
            if (distance <= step * 1.5 && clearRoomPath(a, points[i])) {
                costs[i] = distance;
                open.add(i);
            }
        }
        let destination = -1;
        while (open.size) {
            let current = -1,
                best = Infinity;
            for (const id of open) {
                const point = points[id],
                    score = costs[id] + Math.hypot(point.x - b.x, point.z - b.z);
                if (score < best) ((best = score), (current = id));
            }
            open.delete(current);
            closed[current] = 1;
            if (clearRoomPath(points[current], b)) {
                destination = current;
                break;
            }
            const { x, z } = points[current],
                ix = Math.round((x - minX) / step),
                iz = Math.round((z - minZ) / step);
            for (let dx = -1; dx <= 1; dx++)
                for (let dz = -1; dz <= 1; dz++) {
                    if (!dx && !dz) continue;
                    const nextX = ix + dx,
                        nextZ = iz + dz;
                    if (nextX < 0 || nextX >= nx || nextZ < 0 || nextZ >= nz) continue;
                    const next = ids[nextX][nextZ];
                    if (next < 0 || closed[next] || !clearRoomPath(points[current], points[next])) continue;
                    const candidate = costs[current] + Math.hypot(points[next].x - x, points[next].z - z);
                    if (candidate < costs[next]) {
                        costs[next] = candidate;
                        previous[next] = current;
                        open.add(next);
                    }
                }
        }
        if (destination < 0) return null;
        const path = [b];
        for (let id = destination; id >= 0; id = previous[id]) path.push(points[id]);
        path.reverse();
        path.unshift(a);
        const taut = [path[0]];
        for (let i = 0; i < path.length - 1; ) {
            let j = path.length - 1;
            while (j > i + 1 && !clearRoomPath(path[i], path[j])) j--;
            taut.push(path[j]);
            i = j;
        }
        return taut;
    }
    function nearestStand(x, z) {
        if (canStand(x, z)) return { x, z };
        for (let r = 0.1; r < 4; r += 0.1)
            for (let a = 0; a < 24; a++) {
                const px = x + Math.cos((a / 24) * Math.PI * 2) * r,
                    pz = z + Math.sin((a / 24) * Math.PI * 2) * r;
                if (canStand(px, pz)) return { x: px, z: pz };
            }
        return null;
    }
    let glide = null,
        aim = null,
        focusArt = null,
        lastInput = performance.now();
    /* ------------------------------------------------------------ body: jump and third person */
    let jumpY = 0,
        jumpV = 0,
        thirdPerson = false,
        avatar = null,
        stride = 0;
    const camRay = new T.Raycaster();
    const lastStep = { x: 0, z: 0 };
    function jump() {
        if (jumpV !== 0 || jumpY > groundAt(pos.x, pos.z) + 0.01) return;
        jumpV = 4.4;
        wake();
    }
    // A plain figure for the third-person view: legs, coat, arms, head.
    function buildAvatar() {
        // A visitor in a camel trench coat over a black turtleneck, dark trousers, white trainers.
        const g = buildHuman({
            skin: "#e0b592",
            top: "#151515",
            coat: "#b88a5a",
            coatLen: 0.42,
            collar: true,
            trousers: "#1e1e22",
            shoes: "#f2f0ec",
            soles: "#d9d6d0",
            hair: "#1c1612",
            extras: ({ spine, mesh, M }) => {
                // Turtleneck collar at the throat and a belt tied at the waist.
                mesh(new T.CylinderGeometry(0.065, 0.075, 0.08, 18), M("#151515", 0.85), 0, 0.53, 0, spine);
                const belt = mesh(
                    new T.CylinderGeometry(0.168, 0.168, 0.045, 32),
                    M("#9c7448", 0.7),
                    0,
                    0.02,
                    0,
                    spine,
                );
                belt.scale.z = 0.72;
                const knot = mesh(new T.BoxGeometry(0.06, 0.05, 0.03), M("#9c7448", 0.7), 0.06, 0.0, -0.125, spine);
                knot.rotation.z = 0.3;
            },
        });
        g.visible = false;
        scene.add(g);
        return g;
    }
    // Inside the screening room nothing outdoors can be seen, yet the camera faces the
    // whole back garden beyond the screen wall. Hide the gardens and the sea while we are
    // in there, so the film room isn't drawing trees, lights and water it can't show.
    let outdoorParts = [],
        outdoorHidden = [];
    function collectOutdoors() {
        const box = new T.Box3(),
            c = new T.Vector3();
        outdoorParts = scene.children.filter((o) => {
            if (o === avatar || o.isLight || o.isCamera || o.userData.exterior) return false;
            if (o.userData.garden || o.userData.sea || sets.some((st) => st.santa === o || st.rudolph.g === o))
                return true;
            box.setFromObject(o);
            if (box.isEmpty()) return false;
            box.getCenter(c);
            return gardenAt(c.x, c.z) >= 0;
        });
    }
    function cullOutdoors() {
        const hide = mode === "tour" && inTheater(pos.x, pos.z) && inTheater(camera.position.x, camera.position.z);
        if (hide === outdoorHidden.length > 0) return;
        if (hide) {
            outdoorHidden = outdoorParts.filter((o) => o.visible);
            for (const o of outdoorHidden) o.visible = false;
            if (!outdoorHidden.length) outdoorHidden = [null];
        } else {
            for (const o of outdoorHidden) if (o) o.visible = true;
            outdoorHidden = [];
        }
    }
    // Places the camera each frame: at the eyes, or behind and above the figure.
    function placeCamera(dt) {
        // Gravity: rise and fall, land on whatever is underfoot, step off edges.
        const ground = groundAt(pos.x, pos.z);
        if (jumpY > ground + 0.001 || jumpV > 0) {
            jumpV -= 11 * dt;
            jumpY += jumpV * dt;
            // Land only on the way down; never snap up through something from below.
            if (jumpV <= 0 && jumpY <= ground) ((jumpY = ground), (jumpV = 0));
            if (jumpY < 0) ((jumpY = 0), (jumpV = 0));
        } else if (jumpY >= ground - 0.001) ((jumpY = ground), (jumpV = 0));
        const airborne = jumpV !== 0;
        const eye = EYE + jumpY;
        if (avatar) {
            avatar.visible = thirdPerson && mode === "tour";
            avatar.position.set(pos.x, jumpY, pos.z);
            avatar.rotation.y = yaw;
            // Legs and arms swing with the distance walked.
            const moved = Math.hypot(pos.x - lastStep.x, pos.z - lastStep.z);
            lastStep.x = pos.x;
            lastStep.z = pos.z;
            const walking = moved > 0.001 && moved < 0.5 && !airborne;
            const rig = avatar.userData.rig;
            rig.amt += ((walking ? 1 : 0) - rig.amt) * Math.min(1, dt * 6);
            if (walking) rig.phase += moved * 4.4;
            walkPose(rig, rig.phase, rig.amt);
            // In the air: knees tucked, arms out a little.
            if (airborne) {
                const k = Math.min(1, Math.max(0.3, Math.abs(jumpV) / 3));
                rig.kneeL.rotation.x = rig.kneeR.rotation.x = -0.7 * k;
                rig.legL.rotation.x = rig.legR.rotation.x = 0.35 * k;
                rig.shL.rotation.z = -0.07 - 0.35 * k;
                rig.shR.rotation.z = 0.07 + 0.35 * k;
            } else ((rig.shL.rotation.z = -0.07), (rig.shR.rotation.z = 0.07));
        }
        if (!thirdPerson || mode !== "tour") {
            camera.position.set(pos.x, eye, pos.z);
            camera.rotation.set(pitch, yaw, 0);
            return;
        }
        const head = new T.Vector3(pos.x, eye + 0.05, pos.z);
        const tilt = Math.min(1.1, Math.max(-0.15, 0.3 - pitch));
        const back = new T.Vector3(Math.sin(yaw) * Math.cos(tilt), Math.sin(tilt), Math.cos(yaw) * Math.cos(tilt));
        // Pulled in when a wall or ceiling would come between the camera and the figure.
        let dist = 3.4;
        camRay.set(head, back);
        camRay.far = dist + 0.3;
        const hit = camRay.intersectObjects(blockers, false)[0];
        if (hit) dist = Math.max(0.35, hit.distance - 0.3);
        camera.position.copy(head).addScaledVector(back, dist);
        camera.rotation.set(-tilt * 0.8, yaw, 0);
    }
    function setThirdPerson(on) {
        thirdPerson = on;
        viewButton.textContent = on ? "시점 · 3인칭" : "시점 · 1인칭";
        viewButton.setAttribute("aria-pressed", String(on));
        viewButton.setAttribute("aria-label", on ? "1인칭 시점으로 보기" : "3인칭 시점으로 보기");
        wake();
    }
    const ease = (t) => -(Math.cos(Math.PI * t) - 1) / 2;
    const shortest = (from, to) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from));
    // Turning to face a work. A small turn takes the short way round. A big one (turning to
    // the opposite wall) swings past the room's own far wall rather than out through its
    // opening toward the hall: of the two ways round, take the one whose halfway gaze
    // points away from the crossing at the centre of the museum.
    const turnTo = (from, to) => {
        const d = Math.atan2(Math.sin(to - from), Math.cos(to - from));
        if (Math.abs(d) < 2.1) return from + d;
        const alt = d > 0 ? d - Math.PI * 2 : d + Math.PI * 2;
        const awayX = pos.x - J.x,
            awayZ = pos.z - J.z;
        // gaze for a yaw is (-sin, -cos); score how far each halfway gaze faces away from J
        const facing = (dd) => {
            const m = from + dd / 2;
            return -Math.sin(m) * awayX - Math.cos(m) * awayZ;
        };
        return from + (facing(alt) > facing(d) ? alt : d);
    };
    const yawTo = (dx, dz) => Math.atan2(-dx, -dz);
    const raycaster = new T.Raycaster();
    function clearLine(a, b) {
        const d = Math.hypot(b.x - a.x, b.z - a.z);
        if (d < 0.01) return true;
        const dir = new T.Vector3((b.x - a.x) / d, 0, (b.z - a.z) / d);
        const side = new T.Vector3(-dir.z, 0, dir.x).multiplyScalar(RADIUS * 0.85);
        const targets = blockers.concat(solids);
        raycaster.far = d;
        const ok = [0.42, 1.2].every((y) =>
            [0, 1, -1].every((k) => {
                raycaster.set(new T.Vector3(a.x + side.x * k, y, a.z + side.z * k), dir);
                return raycaster.intersectObjects(targets, false).length === 0;
            }),
        );
        raycaster.far = Infinity;
        return ok;
    }
    // Waypoints through each room's gate and around the crossing, then pulled taut.
    // The north corridor meets the main hall through the opening under the MUSE sign.
    const NORTH_GATE = [
        { x: J.x, z: -1.6 },
        { x: J.x, z: 1.4 },
    ];
    function route(a, b) {
        if (clearLine(a, b)) return [a, b];
        const ra = spaceAt(a.x, a.z),
            rb = spaceAt(b.x, b.z);
        if (ra >= 0 && ra === rb) return routeWithinRoom(a, b, ra);
        const na = a.z < 0,
            nb = b.z < 0;
        if (na && !nb) return [...route(a, NORTH_GATE[0]), ...route(NORTH_GATE[1], b)];
        if (nb && !na) return [...route(a, NORTH_GATE[1]), ...route(NORTH_GATE[0], b)];
        // The back garden is reached through whichever side garden is nearer.
        if (ra === 7 && rb === 7)
            return [a, { x: a.x, z: (NORTH_EDGE + THEATER.z0) / 2 }, { x: b.x, z: (NORTH_EDGE + THEATER.z0) / 2 }, b];
        if (ra === 7 || rb === 7) {
            const other = ra === 7 ? b : a,
                r = ra === 7 ? rb : ra;
            const k = r === 5 ? 0 : r === 6 ? 1 : other.x < W / 2 ? 0 : 1;
            const ex = k === 0 ? 3.75 : W - 3.75,
                mid = (NORTH_EDGE + THEATER.z0) / 2;
            const join = [
                { x: ex, z: mid },
                { x: ex, z: THEATER.z0 + 1 },
            ];
            return ra === 7
                ? [a, { x: a.x, z: mid }, join[0], ...route(join[1], b)]
                : [...route(a, join[1]), join[0], { x: b.x, z: mid }, b];
        }
        const pts = [a];
        if (ra >= 0 && ra !== rb) pts.push(...GATES[ra]);
        const from = pts.at(-1),
            to = rb >= 0 && rb !== ra ? GATES[rb][1] : b;
        if (!clearLine(from, to)) {
            const via = AROUND.reduce(
                (best, c) => {
                    const cost = Math.hypot(c.x - from.x, c.z - from.z) + Math.hypot(to.x - c.x, to.z - c.z);
                    return cost < best.cost ? { c, cost } : best;
                },
                { c: AROUND[0], cost: Infinity },
            ).c;
            pts.push(via);
        }
        if (rb >= 0 && rb !== ra) pts.push(GATES[rb][1], GATES[rb][0]);
        pts.push(b);
        const taut = [pts[0]];
        for (let i = 0; i < pts.length - 1; ) {
            let j = pts.length - 1;
            while (j > i + 1 && !clearLine(pts[i], pts[j])) j--;
            taut.push(pts[j]);
            i = j;
        }
        return taut;
    }
    function settle(result) {
        if (glide?.resolve) glide.resolve(result);
        glide = null;
    }
    function moveTo(x, z, lookYaw = null, lookPitch = null, art = null, opts = {}) {
        const target = opts.exact ? { x, z } : nearestStand(x, z);
        if (!target) return Promise.resolve(false);
        const still = Math.hypot(target.x - pos.x, target.z - pos.z) < 0.02;
        const pts =
            opts.exact || (opts.strafe && !opts.followRoute) || still
                ? [{ ...pos }, target]
                : route({ ...pos }, target);
        if (!pts) {
            showToast("이 위치까지 이동할 수 없어요");
            return Promise.resolve(false);
        }
        const curve = still
            ? null
            : new T.CatmullRomCurve3(
                  pts.map((p) => new T.Vector3(p.x, 0, p.z)),
                  false,
                  "centripetal",
                  0.4,
              );
        const length = curve ? curve.getLength() : 0;
        const rate = cinemaRate;
        const speed = (opts.speed || (length > 8 ? 3.3 : 2.6)) * rate;
        const duration = reduceMotion.matches
            ? 10
            : opts.duration
              ? opts.duration / rate
              : Math.max(520 / rate, (length / speed) * 1000 + 420 / rate);
        // A walk that passes the screening-room doors opens them on the way.
        if (
            theaterDoor &&
            pts.some(
                (p, i) =>
                    i > 0 &&
                    (p.z - theaterDoor.z) * (pts[i - 1].z - theaterDoor.z) <= 0 &&
                    Math.abs((p.x + pts[i - 1].x) / 2 - theaterDoor.cx) < 3,
            )
        )
            openTheaterDoor(duration + 1500);
        settle(false);
        aim = null;
        return new Promise((resolve) => {
            glide = {
                curve,
                length,
                from: { yaw, pitch },
                to: { yaw: lookYaw, pitch: lookPitch ?? 0 },
                start: performance.now(),
                duration,
                linear: !!opts.linear,
                strafe: !!opts.strafe,
                turn: opts.turn,
                art,
                resolve,
            };
            focusArt = null;
            wake();
        });
    }
    const viewYaw = (v) => yawTo(v.look[0] - v.x, v.look[1] - v.z);
    function visitHall(i) {
        const v = VIEWS[i];
        return moveTo(v.x, v.z, viewYaw(v), 0);
    }
    function approachTheaterDoor() {
        if (!theaterDoor) return;
        const side = spaceAt(pos.x, pos.z) === 4 ? -1 : 1;
        const target = nearestStand(theaterDoor.cx, theaterDoor.z + side * 1.7);
        if (!target) {
            showToast("문 앞으로 이동할 수 없어요");
            return;
        }
        moveTo(target.x, target.z, yawTo(theaterDoor.cx - target.x, theaterDoor.z - target.z)).then((arrived) => {
            if (arrived && mode === "tour") openTheaterDoor(4000);
        });
    }
    function approachFrontDoor() {
        const target = nearestStand(J.x, D - 1.3);
        if (!target) {
            showToast("출구 앞으로 이동할 수 없어요");
            return;
        }
        moveTo(target.x, target.z, yawTo(J.x - target.x, D - target.z));
    }
    function approach(art, opts = {}) {
        if (filmArt && filmArt !== art) stopFilm();
        const { normal, size, centerY } = art;
        const half = (fov * Math.PI) / 360;
        const aspect = canvas.clientWidth / canvas.clientHeight || 1.6;
        // The work, centred and square, nearly filling the frame's height. On the guided
        // walk the camera eases sideways or steps back only as far as needed to keep the
        // placard in shot.
        let cx = 0;
        const tanH = Math.tan(half);
        // The guided walk stands a little further back, with wall around each work.
        // Stand well back: the work sits in the wall with room around it.
        const room = opts.withPlacard ? 1.52 : 1.35;
        let d = Math.max(
            1.6,
            Math.min(6.2, room * Math.max((size.h * 1.15) / (2 * tanH), (size.w * 1.12) / (2 * tanH * aspect))),
        );
        if (opts.withPlacard && art.placard) {
            const p = art.placard.position;
            // A placard below the work: step back until it is in shot, never look down.
            const low = -(p.y - PLACARD_H / 2 - 0.02);
            d = Math.min(6.2, Math.max(d, low / (tanH * 0.9)));
            const halfW = d * tanH * aspect * 0.9;
            const reach = Math.abs(p.x) + PLACARD_W / 2 + 0.02;
            if (reach > halfW) cx = Math.sign(p.x) * (reach - halfW);
        }
        // Local +x of a work turned to face `normal` is (normal.z, -normal.x).
        const rx = normal[1],
            rz = -normal[0];
        const sx = art.x + rx * cx + normal[0] * d,
            sz = art.z + rz * cx + normal[1] * d;
        // Every work is hung with its centre at eye height, so the gaze stays level.
        art.shotPitch = Math.atan2(centerY - EYE, d);
        return moveTo(sx, sz, yawTo(-normal[0], -normal[1]), art.shotPitch, art, opts);
    }
    let shownHall;
    function updateRoomLabel() {
        const i = spaceAt(pos.x, pos.z);
        if (i === shownHall) return;
        shownHall = i;
        // The snow switch only appears out in the gardens.
        tour.querySelector(".tour-snow").hidden = i < 5;
        roomName.textContent =
            i === 5
                ? "Mountain Garden"
                : i === 6
                  ? "Ocean Garden"
                  : i === 7
                    ? "Garden Walk"
                    : i === 4
                      ? "Screening Room"
                      : i >= 0
                        ? TITLES[i]
                        : "Grand Hall";
        roomSub.textContent =
            i === 5
                ? "정원 · 마운틴 뷰"
                : i === 6
                  ? "정원 · 오션 뷰"
                  : i === 7
                    ? "정원 · 산책로"
                    : i === 4
                      ? "상영관 · 포트폴리오 필름"
                      : i >= 0
                        ? halls[i].name + " 전시실"
                        : "중앙 홀";
        [...roomNav.children].forEach((b) => b.setAttribute("aria-current", String(Number(b.dataset.room) === i)));
    }

    /* ------------------------------------------------------------ reading */
    // Standing at a website or a long page, a click lets it scroll in place.
    let reading = null;
    function enterReading(art) {
        const w = art.s.work;
        stopCinema();
        reading = { art, kind: w.kind === "website" ? "site" : "scroll", auto: true };
        readBar.querySelector(".tour-read-title").textContent = w.name;
        readBar.querySelector(".tour-read-open").textContent = w.kind === "website" ? "새 탭에서 열기 ↗" : "상세 보기";
        readBar.hidden = false;
        tip.classList.remove("is-on");
        ring.visible = false;
        if (reading.kind === "site") {
            siteFrame.src = w.url;
            site.hidden = false;
            placeSite();
        }
        wake();
    }
    function exitReading() {
        if (!reading) return;
        reading = null;
        readBar.hidden = true;
        site.hidden = true;
        siteFrame.src = "about:blank";
    }
    readBar.querySelector(".tour-read-exit").onclick = () => {
        exitReading();
        canvas.focus({ preventScroll: true });
    };
    readBar.querySelector(".tour-read-open").onclick = () => {
        const art = reading?.art;
        if (!art) return;
        if (art.s.work.kind === "website") window.open(art.s.work.url, "_blank", "noopener");
        else openWork(art.s);
    };
    const corner = new T.Vector3();
    function placeSite() {
        if (reading?.kind !== "site") return;
        // Lay the live page exactly over the screen it replaces.
        const pic = reading.art.picture;
        pic.updateWorldMatrix(true, false);
        camera.updateMatrixWorld();
        let x0 = Infinity,
            y0 = Infinity,
            x1 = -Infinity,
            y1 = -Infinity,
            behind = false;
        const cw = canvas.clientWidth,
            chh = canvas.clientHeight;
        for (const [u, v] of [
            [-0.5, -0.5],
            [0.5, -0.5],
            [0.5, 0.5],
            [-0.5, 0.5],
        ]) {
            corner.set(u, v, 0).applyMatrix4(pic.matrixWorld).project(camera);
            if (corner.z > 1 || corner.z < -1) behind = true;
            const px = (corner.x * 0.5 + 0.5) * cw,
                py = (-corner.y * 0.5 + 0.5) * chh;
            x0 = Math.min(x0, px);
            x1 = Math.max(x1, px);
            y0 = Math.min(y0, py);
            y1 = Math.max(y1, py);
        }
        // Only once the view has settled squarely on the screen.
        site.style.visibility = behind || glide || aim || x1 - x0 < 40 ? "hidden" : "visible";
        const vw = 1440,
            vh = (vw * (y1 - y0)) / (x1 - x0),
            k = (x1 - x0) / vw;
        siteFrame.style.width = vw + "px";
        siteFrame.style.height = vh + "px";
        site.style.transform = `translate(${x0}px, ${y0}px) scale(${k})`;
    }
    function scrollPage(art, delta) {
        const sc = art.scroll;
        const img = art.poster.image;
        const travel = img.height - img.width / sc.view;
        sc.pos = Math.max(0, Math.min(1, sc.pos + delta / travel));
        art.poster.offset.y = (1 - sc.fraction) * (1 - sc.pos);
    }

    /* ------------------------------------------------------------ input */
    const pointer = new T.Vector2();
    let drag = null;
    const pinch = new Map();
    function pick(clientX, clientY) {
        const r = canvas.getBoundingClientRect();
        pointer.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
        raycaster.setFromCamera(pointer, camera);
        const targets = [
            ...floors,
            ...blockers,
            ...solids,
            ...doorMeshes,
            ...santaMeshes,
            theaterScreen,
            ...arts.flatMap((a) => [a.picture, a.frame, a.placard].filter(Boolean)),
        ];
        const hit = raycaster.intersectObjects(targets, false)[0];
        if (!hit) return null;
        if (hit.object.userData.door === "theater" && theaterDoor.open < 0.5) return { door: "theater" };
        if (hit.object.userData.door === "exit") return { door: "exit" };
        if (hit.object.userData.rudolph) return { rudolph: hit.object.userData.rudolph };
        if (hit.object.userData.santa) return { santa: hit.object.userData.santa };
        if (hit.object.userData.theater) return { theater: true };
        if (hit.object.userData.bench) return { bench: true, room: roomAt(hit.point.x, hit.point.z) };
        if (hit.object.userData.art) return { art: hit.object.userData.art };
        if (floors.includes(hit.object)) return { floor: hit.point };
        return null;
    }
    // Gold ring cursors instead of the system crosshair and hand.
    const svgCursor = (body, hot = 16) =>
        `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='32' height='32'>${body}</svg>`)}") ${hot} ${hot}`;
    const CURSORS = {
        crosshair:
            svgCursor(
                "<circle cx='16' cy='16' r='11' fill='none' stroke='rgba(0,0,0,.45)' stroke-width='3'/><circle cx='16' cy='16' r='11' fill='none' stroke='#e2c28c' stroke-width='1.4'/><circle cx='16' cy='16' r='1.6' fill='#f3e6cc'/>",
            ) + ", crosshair",
        pointer:
            svgCursor(
                "<circle cx='16' cy='16' r='13' fill='none' stroke='rgba(0,0,0,.45)' stroke-width='3'/><circle cx='16' cy='16' r='13' fill='rgba(226,194,140,.12)' stroke='#e2c28c' stroke-width='1.4'/><circle cx='16' cy='16' r='3.4' fill='#e2c28c'/>",
            ) + ", pointer",
        grab:
            svgCursor(
                "<circle cx='16' cy='16' r='6' fill='none' stroke='rgba(0,0,0,.5)' stroke-width='3'/><circle cx='16' cy='16' r='6' fill='none' stroke='#f3e6cc' stroke-width='1.4'/>",
            ) + ", grab",
        grabbing:
            svgCursor(
                "<circle cx='16' cy='16' r='5' fill='rgba(0,0,0,.4)'/><circle cx='16' cy='16' r='4' fill='#f3e6cc'/>",
            ) + ", grabbing",
    };
    const cur = (name) => CURSORS[name] || name;
    const readable = (art) => art.s.work.kind === "website" || !!art.scroll;
    // Sound only while the pointer rests on the playing screen.
    function duckMusic() {
        const speaking =
            !!(film && filmArt && !film.paused && !film.muted) ||
            !!(theaterFilm && !theaterFilm.paused && !theaterFilm.muted);
        if (speaking !== sound.duck) {
            sound.duck = speaking;
            musicLevel();
        }
    }
    function showHover(clientX, clientY) {
        const result = built && !drag && !reading ? pick(clientX, clientY) : null;
        if (cinema) return;
        ring.visible = !!result?.floor && !glide;
        if (result?.floor) ring.position.set(result.floor.x, 0.006, result.floor.z);
        if (result?.theater) {
            const inside = spaceAt(pos.x, pos.z) === 4;
            tip.querySelector("strong").textContent = FILM.title;
            tip.querySelector("small").textContent = !inside
                ? "눌러서 상영관으로"
                : theaterFilm && !theaterFilm.paused
                  ? "눌러서 정지"
                  : "눌러서 재생";
            const r = tour.getBoundingClientRect();
            tip.style.transform = `translate(${clientX - r.left + 16}px, ${clientY - r.top + 18}px)`;
            tip.classList.add("is-on");
            canvas.style.cursor = cur("pointer");
            return wake();
        }
        if (result?.door === "exit") {
            tip.querySelector("strong").textContent = "Exit";
            tip.querySelector("small").textContent = "눌러서 출구로 이동";
            const r = tour.getBoundingClientRect();
            tip.style.transform = `translate(${clientX - r.left + 16}px, ${clientY - r.top + 18}px)`;
            tip.classList.add("is-on");
            ring.visible = false;
            canvas.style.cursor = cur("pointer");
            return wake();
        }
        if (result?.santa || result?.rudolph) {
            tip.querySelector("strong").textContent = result.rudolph ? "Rudolph" : "Santa Claus";
            tip.querySelector("small").textContent = result.rudolph ? "루돌프 · 눌러서 인사하기" : "눌러서 인사하기";
            const r = tour.getBoundingClientRect();
            tip.style.transform = `translate(${clientX - r.left + 16}px, ${clientY - r.top + 18}px)`;
            tip.classList.add("is-on");
            ring.visible = false;
            canvas.style.cursor = cur("pointer");
            return wake();
        }
        if (result?.door === "theater") {
            tip.querySelector("strong").textContent = "Screening Room";
            tip.querySelector("small").textContent = "눌러서 다가가 문 열기";
            const r = tour.getBoundingClientRect();
            tip.style.transform = `translate(${clientX - r.left + 16}px, ${clientY - r.top + 18}px)`;
            tip.classList.add("is-on");
            ring.visible = false;
            canvas.style.cursor = cur("pointer");
            return wake();
        }
        if (result?.bench) {
            tip.querySelector("strong").textContent = "자동 관람";
            tip.querySelector("small").textContent = "앉아서 전시를 차례로 감상하기";
            const r = tour.getBoundingClientRect();
            tip.style.transform = `translate(${clientX - r.left + 16}px, ${clientY - r.top + 18}px)`;
            tip.classList.add("is-on");
            ring.visible = false;
            canvas.style.cursor = cur("pointer");
            return wake();
        }
        if (result?.floor && nearSpot(result.floor)) {
            tip.querySelector("strong").textContent = "Viewing Point";
            tip.querySelector("small").textContent = "눌러서 이 자리에서 시청하기";
            const r = tour.getBoundingClientRect();
            tip.style.transform = `translate(${clientX - r.left + 16}px, ${clientY - r.top + 18}px)`;
            tip.classList.add("is-on");
            ring.visible = false;
            canvas.style.cursor = cur("pointer");
            return wake();
        }
        canvas.style.cursor = cur(result?.art ? "pointer" : result?.floor ? "crosshair" : drag ? "grabbing" : "grab");
        if (result?.art) {
            const art = result.art,
                work = art.s.work;
            tip.querySelector("strong").textContent = work.name;
            tip.querySelector("small").textContent =
                focusArt !== art
                    ? "눌러서 작품 앞으로"
                    : work.kind === "video"
                      ? filmPlaying(art)
                          ? "눌러서 정지 · Enter 상세 보기"
                          : "눌러서 재생"
                      : work.kind === "website"
                        ? "눌러서 사이트 스크롤하기"
                        : art.scroll
                          ? "눌러서 페이지 스크롤하기"
                          : "눌러서 상세 보기";
            const r = tour.getBoundingClientRect();
            tip.style.transform = `translate(${clientX - r.left + 16}px, ${clientY - r.top + 18}px)`;
            tip.classList.add("is-on");
        } else tip.classList.remove("is-on");
        wake();
    }
    canvas.addEventListener("pointerdown", (e) => {
        if (mode !== "tour") return;
        pinch.set(e.pointerId, { x: e.clientX, y: e.clientY });
        canvas.setPointerCapture(e.pointerId);
        drag = { x: e.clientX, y: e.clientY, moved: 0, yaw, pitch };
        lastInput = performance.now();
        stopCinema();
        if (!sound.playing && sound.on) startMusic();
    });
    canvas.addEventListener("pointermove", (e) => {
        if (mode !== "tour") return;
        if (pinch.has(e.pointerId) && pinch.size === 2) {
            const [a, b] = [...pinch.values()];
            const before = Math.hypot(a.x - b.x, a.y - b.y);
            pinch.set(e.pointerId, { x: e.clientX, y: e.clientY });
            const [c, d] = [...pinch.values()];
            setFov(fov * (before / Math.hypot(c.x - d.x, c.y - d.y) || 1));
            drag = null;
            return;
        }
        if (pinch.has(e.pointerId)) pinch.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (drag) {
            const dx = e.clientX - drag.x,
                dy = e.clientY - drag.y;
            drag.moved = Math.max(drag.moved, Math.hypot(dx, dy));
            if (drag.moved > 4) {
                // Drag to look, as in a game: right looks right, down looks down.
                const k = ((fov / 68) * 2.6) / canvas.clientHeight;
                if (glide || aim || reading) {
                    settle(false);
                    aim = null;
                    exitReading();
                    drag.yaw = yaw + dx * k;
                    drag.pitch = pitch + dy * k;
                }
                yaw = drag.yaw - dx * k;
                pitch = Math.max(-1.1, Math.min(1.1, drag.pitch - dy * k));
                focusArt = null;
                ring.visible = false;
                tip.classList.remove("is-on");
                canvas.style.cursor = cur("grabbing");
                lastInput = performance.now();
                wake();
                return;
            }
        }
        showHover(e.clientX, e.clientY);
    });
    let lastPointerType = "mouse";
    function endPointer(e) {
        if (mode !== "tour") return;
        lastPointerType = e.pointerType;
        pinch.delete(e.pointerId);
        if (!drag) return;
        const tap = drag.moved <= 4;
        drag = null;
        if (!tap || e.type === "pointercancel") return showHover(e.clientX, e.clientY);
        lastInput = performance.now();
        if (reading) {
            // A tap on the page itself keeps reading; anywhere else steps back.
            const hit = pick(e.clientX, e.clientY);
            if (hit?.art === reading.art) return;
            exitReading();
        }
        const result = pick(e.clientX, e.clientY);
        if (result?.door === "theater") return approachTheaterDoor();
        if (result?.door === "exit") return approachFrontDoor();
        if (result?.rudolph) {
            result.rudolph.pause = Math.max(result.rudolph.pause, 2.5);
            return showToast("Rudolph the Red-Nosed Reindeer!", 1800);
        }
        if (result?.santa) {
            result.santa.pause = Math.max(result.santa.pause, 2.5);
            return showToast("Ho Ho Ho! Merry Christmas!", 1800);
        }
        if (result?.theater) return toggleTheaterSound();
        if (result?.bench) {
            const room = result.room;
            setTimeout(() => {
                if (mode === "tour" && !cinema) startCinema(room >= 0 && room < halls.length ? room : null);
            }, 900);
            return;
        }
        if (result?.art) {
            const art = result.art;
            if (focusArt !== art) approach(art);
            else if (art.s.work.kind === "video" && art.s.work.src) toggleArt(art);
            else if (readable(art)) enterReading(art);
            else openWork(art.s);
        } else if (result?.floor) {
            if (nearSpot(result.floor)) watchFromSpot();
            else moveTo(result.floor.x, result.floor.z);
        }
    }
    canvas.addEventListener("pointerup", endPointer);
    canvas.addEventListener("pointercancel", endPointer);
    canvas.addEventListener("pointerleave", () => {
        ring.visible = false;
        tip.classList.remove("is-on");
    });
    function setFov(v) {
        fov = Math.max(30, Math.min(82, v));
        wake();
    }
    canvas.addEventListener(
        "wheel",
        (e) => {
            if (mode !== "tour") return;
            e.preventDefault();
            lastInput = performance.now();
            if (reading?.kind === "scroll") {
                reading.auto = false;
                scrollPage(reading.art, e.deltaY * 1.2);
                return wake();
            }
            setFov(fov * Math.exp(e.deltaY * 0.0012));
        },
        { passive: false },
    );
    // On the floor plan inside the homepage, the wheel belongs to the page's own smooth
    // scroll. Left alone it chains out of this frame as a native scroll that fights the
    // smoothing, and the page shudders over the map. (The 360° tour, rooms and open dialogs
    // keep their own wheel.)
    if (window.parent !== window)
        document.addEventListener(
            "wheel",
            (e) => {
                if (e.defaultPrevented || e.ctrlKey || mode === "tour") return;
                if (dialog.open || !roomView.hidden || document.body.classList.contains("in-room")) return;
                e.preventDefault();
                const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1;
                window.parent.postMessage({ type: "muse-gallery-scroll", delta: e.deltaY * unit }, location.origin);
            },
            { passive: false },
        );
    const keys = new Set();
    tour.addEventListener("keydown", (e) => {
        if (dialog.open) return;
        e.stopPropagation();
        if (e.key === "Escape") {
            e.preventDefault();
            if (reading) return exitReading();
            return closeTour();
        }
        if (e.target !== canvas) return;
        if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "w", "a", "s", "d"].includes(e.key)) {
            e.preventDefault();
            if (reading?.kind === "scroll" && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
                reading.auto = false;
                scrollPage(reading.art, e.key === "ArrowDown" ? 160 : -160);
                return wake();
            }
            exitReading();
            keys.add(e.key);
            settle(false);
            aim = null;
            stopCinema();
            lastInput = performance.now();
            wake();
        } else if (e.key === "Enter") {
            const ahead = facingArt();
            if (!ahead) return;
            if (focusArt !== ahead) approach(ahead);
            else if (readable(ahead)) enterReading(ahead);
            else openWork(ahead.s);
        } else if (e.key === " ") {
            // Space plays a video you are standing at; anywhere else it jumps.
            e.preventDefault();
            if (focusArt?.s.work.kind === "video" && focusArt.s.work.src) toggleArt(focusArt);
            else jump();
        } else if (e.key === "v" || e.key === "V") setThirdPerson(!thirdPerson);
        else if (e.key === "+" || e.key === "=") setFov(fov * 0.9);
        else if (e.key === "-") setFov(fov / 0.9);
    });
    tour.addEventListener("keyup", (e) => keys.delete(e.key));
    canvas.addEventListener("blur", () => keys.clear());
    function facingArt() {
        let best = null,
            score = 0.86;
        const fx = -Math.sin(yaw),
            fz = -Math.cos(yaw);
        for (const a of arts) {
            const dx = a.x - pos.x,
                dz = a.z - pos.z,
                d = Math.hypot(dx, dz);
            if (d > 8) continue;
            const s = (dx * fx + dz * fz) / d;
            if (s > score) ((score = s), (best = a));
        }
        return best;
    }
    tour.querySelector(".tour-close").onclick = () => closeTour();
    autoButton.onclick = () => (cinema ? stopCinema() : startCinema());
    const viewButton = tour.querySelector(".tour-view");
    // The portfolio film, full screen: a real player with controls, picking up where the
    // screen in the room had got to, and handing its place back when it closes.
    const filmFullButton = tour.querySelector(".tour-film-full");
    filmFullButton.onclick = () => {
        const v = document.createElement("video");
        v.className = "tour-fullfilm";
        v.src = FILM.src;
        v.poster = FILM.poster;
        v.controls = true;
        v.playsInline = true;
        const from = theaterFilm ? theaterFilm.currentTime : 0;
        v.addEventListener("loadedmetadata", () => (v.currentTime = from), { once: true });
        if (theaterFilm && !theaterFilm.paused) playTheater(false);
        tour.append(v);
        v.play().catch(() => {});
        let closed = false;
        const close = () => {
            if (closed) return;
            closed = true;
            if (theaterFilm) theaterFilm.currentTime = v.currentTime;
            v.pause();
            v.remove();
            document.removeEventListener("fullscreenchange", onFs);
            removeEventListener("keydown", onKey, true);
            canvas.focus();
        };
        const onFs = () => document.fullscreenElement !== v && close();
        // Without real full screen (some phones), the player still fills the tour; Esc closes it.
        const onKey = (e) => {
            if (e.key === "Escape") {
                e.stopPropagation();
                e.preventDefault();
                close();
            }
        };
        document.addEventListener("fullscreenchange", onFs);
        addEventListener("keydown", onKey, true);
        v.addEventListener("webkitendfullscreen", close);
        v.addEventListener("ended", close);
        (v.requestFullscreen?.() || Promise.reject()).catch(() => v.webkitEnterFullscreen?.());
    };
    // On touch screens there is no Space bar, so jumping gets its own button.
    tour.querySelector(".tour-jump").onclick = () => jump();
    viewButton.onclick = () => setThirdPerson(!thirdPerson);
    // Movement speed for everything — walking, room buttons, keys and the guided walk
    // (which also shortens its pauses): 1.0× up to 3.0×.
    const RATES = [1, 1.25, 1.5, 2, 3];
    let cinemaRate = 1;
    const rateButton = tour.querySelector(".tour-rate");
    rateButton.onclick = () => {
        cinemaRate = RATES[(RATES.indexOf(cinemaRate) + 1) % RATES.length];
        rateButton.textContent = "속도 " + { 1: "1.0×", 1.25: "1.25×", 1.5: "1.5×", 2: "2.0×", 3: "3.0×" }[cinemaRate];
        rateButton.setAttribute("aria-label", "이동 속도 " + cinemaRate + "배");
    };
    // Phones: the less-used buttons fold behind "+"; tapping it unfolds them above.
    const moreButton = tour.querySelector(".tour-more"),
        actions = tour.querySelector(".tour-actions");
    function setMore(open) {
        actions.classList.toggle("is-open", open);
        moreButton.setAttribute("aria-expanded", String(open));
        moreButton.setAttribute("aria-label", open ? "버튼 접기" : "버튼 더 보기");
    }
    moreButton.onclick = () => {
        setGoto(false);
        setMore(!actions.classList.contains("is-open"));
    };
    // Wide screens: the Enter bar spans exactly the hint row beneath it (hint + auto-tour),
    // so the two read as one right-hand column. The hint text changes, so keep watching.
    const enterBar = document.getElementById("enterTour"),
        walkTools = document.querySelector("#museum .walk-tools");
    if (enterBar && walkTools && "ResizeObserver" in window) {
        const syncEnter = () => {
            const w = walkTools.offsetWidth;
            enterBar.style.width = innerWidth > 900 && w ? Math.max(220, w) + "px" : "";
        };
        new ResizeObserver(syncEnter).observe(walkTools);
        addEventListener("resize", syncEnter);
        syncEnter();
    }
    // Phones: one "전시실" key at the left; tapping it raises the room list above it.
    const gotoButton = tour.querySelector(".tour-goto"),
        tourBottom = tour.querySelector(".tour-bottom");
    function setGoto(open) {
        tourBottom.classList.toggle("rooms-open", open);
        gotoButton.setAttribute("aria-expanded", String(open));
        gotoButton.setAttribute("aria-label", open ? "전시실 이동 목록 닫기" : "전시실 이동 목록 열기");
    }
    gotoButton.onclick = () => {
        setMore(false);
        setGoto(!tourBottom.classList.contains("rooms-open"));
    };
    roomNav.addEventListener("click", (e) => {
        if (e.target.closest("button")) setGoto(false);
    });
    // Snow on/off, remembered for this viewer.
    const snowButton = tour.querySelector(".tour-snow");
    function setSnow(on) {
        snowOn = on;
        snowButton.setAttribute("aria-pressed", String(on));
        snowButton.textContent = on ? "❄ 눈 끄기" : "❄ 눈 켜기";
        if (snow) snow.points.material.visible = on;
        try {
            localStorage.setItem("muse-snow", on ? "1" : "0");
        } catch {}
        wake();
    }
    try {
        if (localStorage.getItem("muse-snow") === "0") snowOn = false;
    } catch {}
    setSnow(snowOn);
    snowButton.onclick = () => setSnow(!snowOn);
    const tourMusic = tour.querySelector(".tour-music");
    tourMusic.onclick = toggleMusic;
    musicButtons.push(tourMusic);
    tour.querySelector(".tour-full").onclick = () => {
        if (document.fullscreenElement) document.exitFullscreen();
        else tour.requestFullscreen?.().catch(() => {});
    };
    function mapPoint(e) {
        const r = mapCanvas.getBoundingClientRect(),
            { s, ox, oz } = mapFrame();
        return {
            x: ((e.clientX - r.left) * (mapCanvas.width / r.width) - ox) / s,
            z: ((e.clientY - r.top) * (mapCanvas.height / r.height) - oz) / s,
        };
    }
    mapCanvas.addEventListener("pointermove", (e) => {
        const { x, z } = mapPoint(e),
            region = spaceAt(x, z),
            next = region >= 0 ? region : -1;
        if (next === mapHover) return;
        mapHover = next;
        mapCanvas.style.cursor = cur(next >= 0 ? "pointer" : "grab");
        drawMap();
    });
    mapCanvas.addEventListener("pointerleave", () => {
        if (mapHover < 0) return;
        mapHover = -1;
        mapCanvas.style.cursor = cur("grab");
        drawMap();
    });
    mapCanvas.addEventListener("click", (e) => {
        const { x, z } = mapPoint(e);
        stopCinema();
        exitReading();
        const i = spaceAt(x, z);
        if (i === 4) visitTheater();
        else if (i >= 0 && i < 4) visitHall(i);
        else moveTo(x, z);
    });

    /* ------------------------------------------------------------ guided walk */
    // A slow, unbroken film through every room: walk in, pause on each work
    // with a gentle push-in, then carry on through the next opening.
    let cinema = 0;
    const caption = tour.querySelector(".tour-caption");
    let captionTimer = 0;
    function title(small, strong, span) {
        clearTimeout(captionTimer);
        caption.classList.remove("is-on");
        if (!strong) return;
        captionTimer = setTimeout(() => {
            caption.querySelector("small").textContent = small;
            caption.querySelector("strong").textContent = strong;
            caption.querySelector("span").textContent = span;
            caption.classList.add("is-on");
        }, 450);
    }
    const hold = (ms, token) =>
        new Promise((r) => {
            const end = performance.now() + ms / cinemaRate;
            const check = () => (cinema !== token || performance.now() >= end ? r() : setTimeout(check, 120));
            check();
        });
    // Where the guided walk stops to read the wall texts, square to each.
    const WALL_TEXTS = {
        0: {
            x: 12 - P - 3.4,
            z: 2.6,
            yaw: -Math.PI / 2,
            title: "Every idea deserves to move.",
            sub: "모든 생각은 움직일 자격이 있다",
        },
        2: {
            x: 4.25,
            z: 12.6 + P + 3.8,
            yaw: 0,
            title: "In collaboration with",
            sub: "ChatGPT · Claude · Gemini · Higgsfield",
        },
    };
    const hallArts = (h) => {
        const list = arts.filter((a) => a.s.hall === h).sort((a, b) => a.s.order - b.s.order);
        // The Motion Hall is walked clockwise: from the far end of the south wall back up the west wall.
        return h === halls[2] ? list.reverse() : list;
    };
    async function startCinema(onlyRoom = null) {
        if (reduceMotion.matches || !built) return;
        const roomOnly = Number.isInteger(onlyRoom) && onlyRoom >= 0 && onlyRoom < halls.length ? onlyRoom : null;
        exitReading();
        const token = (cinema = performance.now());
        tour.classList.add("is-cinema");
        autoButton.setAttribute("aria-pressed", "true");
        autoButton.textContent = "■ 관람 멈추기";
        ring.visible = false;
        tip.classList.remove("is-on");
        // A welcome in the subtitle bar in place of the floor-sign notice, before the walk.
        clearTimeout(toastTimer);
        toast.classList.remove("is-on");
        // phones show only the title line, so it is kept to one short word there
        title(
            "Welcome",
            innerWidth <= 600 ? "WELCOME" : "MUSE 디자인 미술관에 오신 것을 환영합니다",
            "천천히 둘러보시길 바랍니다",
        );
        await hold(3600, token);
        if (cinema !== token) return;
        let step = roomOnly === null ? Math.max(0, ORDER.indexOf(roomAt(pos.x, pos.z))) : ORDER.indexOf(roomOnly);
        let i = ORDER[step];
        while (cinema === token) {
            const h = halls[i];
            title("Room " + no(i), TITLES[i], h.name + " 전시실");
            await visitHall(i);
            if (cinema !== token) break;
            await hold(1800, token);
            let prev = null;
            for (const art of hallArts(h)) {
                if (cinema !== token) break;
                title(h.en, "", "");
                // Along the same wall, glide sideways with the gaze held on the wall;
                // only a change of wall (a corner) turns the head.
                const sameWall = prev && prev.normal[0] === art.normal[0] && prev.normal[1] === art.normal[1];
                // The shorts room moves a little briskly: twelve works, each short.
                const brisk = h === halls[3] ? 1.3 : 1;
                // Turn on the spot before crossing to a different wall.
                const turnRight = prev && !sameWall;
                if (turnRight) {
                    await moveTo(pos.x, pos.z, yawTo(art.x - pos.x, art.z - pos.z), 0, null, {
                        exact: true,
                        strafe: true,
                        turn: "right",
                        duration: 1700,
                    });
                    if (cinema !== token) break;
                }
                await approach(
                    art,
                    sameWall
                        ? { strafe: true, speed: 1.75 * brisk, withPlacard: true }
                        : {
                              strafe: true,
                              followRoute: true,
                              turn: "right",
                              speed: 2.1 * brisk,
                              withPlacard: true,
                          },
                );
                prev = art;
                if (cinema !== token) break;
                // Let the gaze settle square to the work before the push-in begins.
                const face = yawTo(-art.normal[0], -art.normal[1]);
                const facePitch = art.shotPitch ?? pitch;
                aim = { yaw: face, pitch: facePitch };
                await hold(500, token);
                if (cinema !== token) break;
                const w = art.s.work;
                title(h.en, w.name, w.kind === "video" ? "Moving image" : w.kind === "website" ? "Website" : "Print");
                // The view holds still while the work is on screen.
                const ms = h === halls[3] ? 5000 : w.kind === "video" ? 7000 : 4800;
                if (w.kind === "video" && w.src) playArt(art, { sound: false });
                await hold(ms, token);
                if (filmArt === art) stopFilm();
                if (h === halls[2] && w.slug === "team") break;
            }
            // Pause at the wall texts too: the motto, and the AI credits.
            const feature = WALL_TEXTS[i];
            if (feature && cinema === token) {
                title(h.en, "", "");
                const options =
                    i === 2 ? { speed: 2.1, linear: true, turn: "right" } : { speed: 2.1 };
                await moveTo(feature.x, feature.z, feature.yaw, 0, null, options);
                if (cinema !== token) break;
                title(h.en, feature.title, feature.sub);
                await hold(3600, token);
            }
            title(h.en, "", "");
            if (roomOnly !== null) {
                stopCinema();
                return;
            }
            step++;
            i = ORDER[step];
            if (step === ORDER.length) {
                title("Room 05", "Screening Room", "상영관 · 포트폴리오 필름");
                await visitTheater();
                if (cinema !== token) break;
                playTheater(true, false);
                await hold(16000, token);
                playTheater(false);
                if (cinema !== token) break;
                // Out through the hall and the front door, into the daylight.
                title("Thank you", "관람해 주셔서 감사합니다", "MUSE Design Museum");
                await moveTo(J.x, D - 1.1, Math.PI, -0.03);
                if (cinema !== token) break;
                await hold(900, token);
                if (cinema !== token) break;
                await moveTo(J.x, D + 1.9, Math.PI, -0.02, null, { exact: true, duration: 2800 });
                if (cinema !== token) break;
                stopCinema();
                closeTour();
                return;
            }
        }
    }
    function stopCinema() {
        if (!cinema) return;
        cinema = 0;
        clearTimeout(captionTimer);
        settle(false);
        tour.classList.remove("is-cinema");
        title("", "");
        autoButton.setAttribute("aria-pressed", "false");
        autoButton.textContent = "▶ 자동 관람";
    }

    /* ------------------------------------------------------------ minimap */
    let mapLang = "ko",
        mapHover = -1;
    const langKey = tour.querySelector(".tour-map-lang");
    langKey.onclick = (e) => {
        e.stopPropagation();
        mapLang = mapLang === "ko" ? "en" : "ko";
        langKey.textContent = mapLang === "ko" ? "EN" : "한";
        langKey.setAttribute("aria-label", mapLang === "ko" ? "미니맵 영문으로 보기" : "미니맵 한글로 보기");
        drawMap();
    };
    // Start the tour with the smallest map; viewers can enlarge it as needed.
    const MAP_SIZES = [170, 190, 225, 270];
    let mapSize = 0;
    const zoomKeys = [...tour.querySelectorAll(".tour-map-zoom")];
    function setMapSize(n, redraw = true) {
        mapSize = Math.max(0, Math.min(MAP_SIZES.length - 1, n));
        tour.style.setProperty("--map-w", MAP_SIZES[mapSize] + "px");
        zoomKeys.forEach(
            (b) => (b.disabled = Number(b.dataset.step) > 0 ? mapSize === MAP_SIZES.length - 1 : mapSize === 0),
        );
        if (redraw) drawMap();
    }
    zoomKeys.forEach(
        (b) =>
            (b.onclick = (e) => {
                e.stopPropagation();
                setMapSize(mapSize + Number(b.dataset.step));
            }),
    );
    setMapSize(mapSize, false);
    function mapFrame() {
        const pad = 6 * (mapCanvas.width / 200),
            top = NORTH_EDGE,
            span = D - top,
            availableHeight = mapCanvas.height - pad * 2;
        const s = Math.min((mapCanvas.width - pad * 2) / W, availableHeight / span);
        return {
            s,
            ox: (mapCanvas.width - W * s) / 2,
            oz: pad + (availableHeight - span * s) / 2 - top * s,
        };
    }
    function drawMap() {
        const g = mapPen,
            { s, ox, oz } = mapFrame();
        g.clearRect(0, 0, mapCanvas.width, mapCanvas.height);
        g.save();
        g.translate(ox, oz);
        g.fillStyle = "rgba(236,230,218,.05)";
        g.fillRect(0, 0, W * s, D * s);
        const here = spaceAt(pos.x, pos.z);
        g.fillStyle =
            here === 4
                ? "rgba(196,163,116,.42)"
                : mapHover === 4
                  ? "rgba(196,163,116,.3)"
                  : "rgba(236,230,218,.08)";
        g.fillRect(THEATER.x0 * s, THEATER.z0 * s, (THEATER.x1 - THEATER.x0) * s, (THEATER.z1 - THEATER.z0) * s);
        GARDENS.forEach((gd, k) => {
            g.fillStyle =
                here === 5 + k
                    ? "rgba(196,163,116,.42)"
                    : mapHover === 5 + k
                      ? "rgba(196,163,116,.38)"
                      : "rgba(120,150,110,.28)";
            g.fillRect(gd.x0 * s, gd.z0 * s, (gd.x1 - gd.x0) * s, (gd.z1 - gd.z0) * s);
        });
        g.fillStyle = "rgba(236,230,218,.9)";
        const q = mapCanvas.width / 200;
        g.fillRect((J.x - 2.4) * s, (THEATER.z0 + 0.1) * s, 4.8 * s, 2 * q);
        ROOMS.forEach((r, i) => {
            const light = !isDark(galleryFinish(halls[i]));
            g.fillStyle =
                i === here
                    ? "rgba(196,163,116,.26)"
                    : i === mapHover
                      ? "rgba(196,163,116,.2)"
                      : light
                        ? "rgba(236,230,218,.14)"
                        : "rgba(236,230,218,.07)";
            g.fillRect(r.x0 * s, r.z0 * s, (r.x1 - r.x0) * s, (r.z1 - r.z0) * s);
        });
        g.fillStyle = "rgba(236,230,218,.75)";
        for (const w of walls2D)
            g.fillRect(w.x0 * s, w.z0 * s, Math.max(q, (w.x1 - w.x0) * s), Math.max(q, (w.z1 - w.z0) * s));
        g.fillStyle = "rgba(196,163,116,.95)";
        for (const a of arts) g.fillRect(a.x * s - 1.5 * q, a.z * s - 1.5 * q, 3 * q, 3 * q);
        // Each room outlined, the one you're in traced in lit brass, and its name written
        // inside it (where the map is shown large enough to read), so the map is also the
        // way to move between rooms.
        const spaces = [...ROOMS, THEATER];
        const showNames = mapCanvas.clientWidth >= 150;
        spaces.forEach((r, i) => {
            const x0 = r.x0 * s,
                z0 = r.z0 * s,
                w = (r.x1 - r.x0) * s,
                d = (r.z1 - r.z0) * s;
            const on = i === here,
                over = i === mapHover;
            g.save();
            if (on) {
                // the room you're in: a lit brass double line
                g.shadowColor = "rgba(240,200,130,.85)";
                g.shadowBlur = 12 * q;
                g.strokeStyle = "#f0cf94";
                g.lineWidth = 2 * q;
                g.strokeRect(x0 + q, z0 + q, w - 2 * q, d - 2 * q);
                g.shadowBlur = 0;
                g.strokeStyle = "rgba(240,207,148,.45)";
                g.lineWidth = 0.8 * q;
                g.strokeRect(x0 + 4.5 * q, z0 + 4.5 * q, w - 9 * q, d - 9 * q);
            } else if (over) {
                g.shadowColor = "rgba(240,200,130,.65)";
                g.shadowBlur = 8 * q;
                g.strokeStyle = "#e2c897";
                g.lineWidth = 1.5 * q;
                g.strokeRect(x0 + q, z0 + q, w - 2 * q, d - 2 * q);
            } else {
                g.strokeStyle = "rgba(196,163,116,.32)";
                g.lineWidth = 0.8 * q;
                g.strokeRect(x0 + 0.5 * q, z0 + 0.5 * q, w - q, d - q);
            }
            g.restore();
            if (!showNames) return;
            // One name per room, in the language chosen with the map's 한/EN key.
            const label = mapLang === "en" ? (i < 4 ? TITLES[i] : "Screening Room") : i < 4 ? halls[i].name : "상영관";
            const cx = x0 + w / 2,
                cz = z0 + d / 2;
            g.save();
            g.textAlign = "center";
            g.textBaseline = "middle";
            g.shadowColor = "rgba(20,16,10,.75)";
            g.shadowBlur = 5 * q;
            const font = (px) =>
                mapLang === "en"
                    ? `600 ${px}px "Cormorant Garamond", Georgia, serif`
                    : `700 ${px}px Pretendard, "Malgun Gothic", sans-serif`;
            let size = (mapLang === "en" ? 18 : 15) * q;
            g.font = font(size);
            while (g.measureText(label).width > w - 10 * q && size > 9 * q) {
                size -= 0.25 * q;
                g.font = font(size);
            }
            g.fillStyle = on ? "#ffe2a8" : over ? "#f1d8aa" : "#f4efe6";
            g.fillText(label, cx, cz - 3 * q);
            // a short brass rule beneath, like a museum label
            g.shadowBlur = 0;
            g.fillStyle = on ? "#f0cf94" : over ? "#e2c897" : "rgba(196,163,116,.85)";
            g.fillRect(cx - 8 * q, cz + size / 2 + 2 * q, 16 * q, 0.9 * q);
            g.restore();
        });
        const px = pos.x * s,
            pz = pos.z * s,
            half = ((fov * Math.PI) / 360) * (canvas.clientWidth / canvas.clientHeight || 1.6);
        const dir = Math.atan2(-Math.cos(yaw), -Math.sin(yaw));
        const grad = g.createRadialGradient(px, pz, 0, px, pz, 34 * q);
        grad.addColorStop(0, "rgba(236,230,218,.55)");
        grad.addColorStop(1, "rgba(236,230,218,0)");
        g.fillStyle = grad;
        g.beginPath();
        g.moveTo(px, pz);
        g.arc(px, pz, 34 * q, dir - Math.min(half, 1.2), dir + Math.min(half, 1.2));
        g.closePath();
        g.fill();
        // the visitor's own dot, drawn larger when the map is shown small (phones)
        const k = Math.max(q * 0.9, (mapCanvas.width / (mapCanvas.clientWidth || mapCanvas.width)) * 0.75);
        g.fillStyle = "#ece6da";
        g.beginPath();
        g.arc(px, pz, 3.5 * k, 0, 7);
        g.fill();
        g.strokeStyle = "#c4a374";
        g.lineWidth = 1.5 * k;
        g.beginPath();
        g.arc(px, pz, 6.5 * k, 0, 7);
        g.stroke();
        g.restore();
    }

    /* ------------------------------------------------------------ video */
    // A video work plays only when clicked (with sound) and stops on a second
    // click, when the visitor walks away, or when another work is chosen.
    function playArt(art, { sound: withSound = true } = {}) {
        stopFilm();
        if (!film) {
            film = document.createElement("video");
            film.loop = true;
            film.playsInline = true;
        }
        // A fresh texture per film, so a new clip never inherits the last one's size.
        if (filmTexture) filmTexture.dispose();
        filmTexture = new T.VideoTexture(film);
        filmTexture.encoding = T.sRGBEncoding;
        filmTexture.anisotropy = renderer.capabilities.getMaxAnisotropy();
        art.filmReady = false;
        filmArt = art;
        art.nearest = Infinity;
        film.muted = !withSound;
        film.src = art.s.work.src;
        film.play().catch(() => {
            film.muted = true;
            film.play().catch(() => {});
        });
        // Keep the poster up until the first real frame is ready, then swap: no black flash.
        film.onloadedmetadata = () => {
            if (filmArt !== art) return;
            const a = film.videoWidth / film.videoHeight,
                cur = art.size.w / art.size.h;
            if (Math.abs(a - cur) / cur > 0.03) fitArt(art, a);
        };
        const swap = () => {
            if (filmArt !== art) return;
            art.filmReady = true;
            if (art.picture.material.map !== filmTexture) setPicture(art, filmTexture);
        };
        if (film.requestVideoFrameCallback) film.requestVideoFrameCallback(swap);
        else film.addEventListener("playing", swap, { once: true });
    }
    function stopFilm() {
        if (!filmArt) return;
        film.pause();
        setPicture(filmArt, filmArt.poster || null);
        if (filmArt.tone) setGlow(filmArt, filmArt.tone);
        filmArt = null;
    }
    const filmPlaying = (art) => filmArt === art && film && !film.paused;
    function toggleArt(art) {
        if (filmPlaying(art)) stopFilm();
        else playArt(art);
    }
    function updateFilm() {
        if (!filmArt) return;
        const dx = filmArt.x - pos.x,
            dz = filmArt.z - pos.z,
            d = Math.hypot(dx, dz);
        const facing = (dx * -Math.sin(yaw) + dz * -Math.cos(yaw)) / (d || 1);
        if (d > 6 || facing < 0.15 || dialog.open || document.hidden) return stopFilm();
        // In the Motion Hall and the Media Chamber (shorts), a film stops as soon as you
        // step away from it, turn away from it, or leave the room.
        const room = spaceAt(
            filmArt.x + (filmArt.normal?.[0] || 0) * 0.5,
            filmArt.z + (filmArt.normal?.[1] || 0) * 0.5,
        );
        if (room !== 2 && room !== 3) return;
        filmArt.nearest = Math.min(filmArt.nearest ?? d, d);
        const arriving = glide && glide.art === filmArt;
        if (spaceAt(pos.x, pos.z) !== room || d > filmArt.nearest + 1.2 || (!arriving && facing < 0.55)) stopFilm();
    }

    /* ------------------------------------------------------------ loop */
    let last = 0,
        lastSample = 0;
    function chase(toYaw, toPitch, dt, rate) {
        const k = Math.min(1, dt * rate);
        yaw += (shortest(yaw, toYaw) - yaw) * k;
        pitch += (toPitch - pitch) * k;
        return Math.abs(shortest(yaw, toYaw) - yaw) < 0.002 && Math.abs(toPitch - pitch) < 0.002;
    }
    function frame(now) {
        raf = 0;
        if (mode === "closed") return;
        const dt = Math.min(0.05, (now - (last || now)) / 1000);
        last = now;
        // On the plan, an up/down swipe scrolls the page (only a sideways drag turns the
        // model); inside the tour every touch belongs to the view.
        const touchMode = mode === "overview" ? "pan-y" : "none";
        if (canvas.style.touchAction !== touchMode) canvas.style.touchAction = touchMode;
        if (mode === "overview") return overviewFrame(now, dt);
        if (mode === "descent" || mode === "ascent") return travelFrame(now, dt);
        if (glide) {
            // The body follows the path; the gaze is steered toward where we walk
            // and then toward the destination, always the short way round.
            const g = glide;
            const t = Math.min(1, (now - g.start) / g.duration),
                k = g.linear ? t : ease(t);
            if (g.curve) {
                // Never through a wall or a closed door: slide along it, or wait.
                const p = g.curve.getPointAt(k);
                if (doorAhead(pos.x, pos.z, p.x, p.z)) {
                    // Closed doors ahead: hold the walk's clock until they part, then carry on.
                    g.start += dt * 1000;
                    openTheaterDoor(1500);
                } else if (pathClear(pos.x, pos.z, p.x, p.z)) ((pos.x = p.x), (pos.z = p.z));
                else if (pathClear(pos.x, pos.z, p.x, pos.z)) pos.x = p.x;
                else if (pathClear(pos.x, pos.z, pos.x, p.z)) pos.z = p.z;
            }
            const remaining = g.length * (1 - k);
            let toYaw = g.to.yaw ?? yaw,
                toPitch = g.to.pitch;
            if (g.linear) ((toYaw = g.to.yaw ?? g.from.yaw), (toPitch = g.to.pitch ?? g.from.pitch));
            else if (g.curve && !g.strafe && g.length > 1.5 && remaining > 1.8) {
                const ahead = g.curve.getPointAt(Math.min(1, k + 1.8 / g.length));
                if (Math.hypot(ahead.x - pos.x, ahead.z - pos.z) > 0.05)
                    toYaw = yawTo(ahead.x - pos.x, ahead.z - pos.z);
                toPitch = 0;
            }
            if (g.strafe || g.linear) {
                // Sideways glides and push-ins: the gaze is tied to progress, square at arrival.
                // the way round is chosen once, so it can't flip as the camera moves
                if (g.y1 === undefined) {
                    if (g.turn === "right") {
                        const clockwise = (((g.from.yaw - toYaw) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
                        g.y1 =
                            clockwise <= Math.PI
                                ? g.from.yaw - clockwise
                                : g.from.yaw + (Math.PI * 2 - clockwise);
                    } else g.y1 = turnTo(g.from.yaw, toYaw);
                }
                const y1 = g.y1;
                yaw = g.from.yaw + (y1 - g.from.yaw) * k;
                pitch = g.from.pitch + (toPitch - g.from.pitch) * k;
            } else if (g.to.yaw != null && (remaining <= 1.8 || g.length <= 1.5)) {
                // Final stretch: the gaze is tied to progress so it arrives exactly square,
                // however slowly frames come.
                if (!g.settle) g.settle = { t0: t, yaw: yaw, pitch: pitch };
                const span = Math.max(0.001, 1 - g.settle.t0);
                const kk = ease(Math.min(1, (t - g.settle.t0) / span));
                if (g.settle.y1 === undefined) g.settle.y1 = turnTo(g.settle.yaw, g.to.yaw);
                const y1 = g.settle.y1;
                yaw = g.settle.yaw + (y1 - g.settle.yaw) * kk;
                pitch = g.settle.pitch + (g.to.pitch - g.settle.pitch) * kk;
            } else chase(toYaw, toPitch, dt, g.length > 1.5 ? 2.6 : 3.4);
            if (t >= 1) {
                glide = null;
                focusArt = g.art;
                if (g.to.yaw != null) aim = { yaw: g.to.yaw, pitch: g.to.pitch };
                g.resolve?.(true);
            }
        } else if (aim && !drag) {
            if (chase(aim.yaw, aim.pitch, dt, 4)) aim = null;
        }
        if (keys.size) {
            const turn = (keys.has("ArrowLeft") ? 1 : 0) - (keys.has("ArrowRight") ? 1 : 0);
            const fwd =
                (keys.has("ArrowUp") || keys.has("w") ? 1 : 0) - (keys.has("ArrowDown") || keys.has("s") ? 1 : 0);
            const strafe = (keys.has("d") ? 1 : 0) - (keys.has("a") ? 1 : 0);
            yaw += turn * 1.6 * dt;
            const sp = 3.4 * cinemaRate * dt;
            const nx = pos.x + (-Math.sin(yaw) * fwd + Math.cos(yaw) * strafe) * sp;
            const nz = pos.z + (-Math.cos(yaw) * fwd - Math.sin(yaw) * strafe) * sp;
            if (canStand(nx, nz)) ((pos.x = nx), (pos.z = nz));
            else if (canStand(nx, pos.z)) pos.x = nx;
            else if (canStand(pos.x, nz)) pos.z = nz;
        }
        if (reading?.kind === "scroll" && reading.auto && !reduceMotion.matches) {
            const img = reading.art.poster.image;
            scrollPage(reading.art, dt * img.height * 0.028);
            if (reading.art.scroll.pos >= 1) reading.auto = false;
        }
        updateDoors(dt);
        updateSanta(dt);
        updateBulbs(performance.now());
        tickShadows(performance.now());
        updateSnow(dt);
        if (waterMat) {
            waterMat.uniforms.uTime.value = now / 1000;
            waterMat.uniforms.uCam.value.copy(camera.position);
        }
        camera.fov += (fov - camera.fov) * Math.min(1, dt * 10);
        camera.updateProjectionMatrix();
        placeCamera(dt);
        cullOutdoors();
        const pulse = 0.38 + Math.sin(now / 600) * 0.12;
        for (const h of hotspots) {
            const d = Math.hypot(h.position.x - pos.x, h.position.z - pos.z);
            h.visible = d > 1 && !cinema && !reading;
            h.material.opacity = pulse * Math.min(1, (d - 1) / 1.5);
        }
        if (spotMarker) {
            const spot = theaterViewSpot(),
                d = Math.hypot(spot.x - pos.x, spot.z - pos.z);
            spotMarker.position.set(spot.x, 0.006, spot.z);
            if (spotTag) spotTag.position.set(spot.x, 0.006, spot.z + 0.75);
            spotMarker.visible = d > 0.6;
            spotMarker.material.opacity = 0.65 + Math.sin(now / 500) * 0.3;
        }
        updateRoomLabel();
        updateFilm();
        theaterFrame();
        duckMusic();
        if (now - lastSample > 700) {
            lastSample = now;
            if (filmArt?.filmReady && filmArt.glow) {
                const c = averageColor(film);
                filmArt.glow.material.color.lerp(c, 0.25);
                if (filmArt.halo) filmArt.halo.material.color.lerp(c, 0.25);
            }
            if (theaterFilm && !theaterFilm.paused && theaterFilm.readyState >= 2)
                tintTheater(averageColor(theaterFilm));
        }
        dimNeighbours(dt);
        if (!dialog.open) renderer.render(scene, camera);
        placeSite();
        drawMap();
        if (!raf) raf = requestAnimationFrame(frame); // one frame queued at a time, even if something woke us mid-frame
    }
    function wake() {
        if (!raf && mode !== "closed" && built) raf = requestAnimationFrame(frame);
    }
    // Guided walk: while one work is being shown, the works around it sink a little into
    // shadow, fading slowly so the eye isn't pulled; they come back as the walk moves on.
    const DIM_TO = 0.45;
    const BASE_SCREEN = new T.Color("#f2f2f2"),
        BASE_PRINT = new T.Color("#ffffff");
    function dimNeighbours(dt) {
        const focus = cinema ? glide?.art || focusArt : null;
        const k = 1 - Math.exp(-dt * 2.2);
        for (const a of arts) {
            const target = focus && a !== focus ? DIM_TO : 1;
            const d = a.dim ?? 1;
            if (d === target) continue;
            a.dim = Math.abs(target - d) < 0.003 ? target : d + (target - d) * k;
            const m = a.picture.material;
            if (m.map) m.color.copy(a.screen ? BASE_SCREEN : BASE_PRINT).multiplyScalar(a.dim);
            if (a.glow) {
                a.glowBase ??= a.glow.material.opacity;
                a.glow.material.opacity = a.glowBase * a.dim;
            }
            if (a.mirror) {
                a.mirrorBase ??= a.mirror.material.color.clone();
                a.mirror.material.color.copy(a.mirrorBase).multiplyScalar(a.dim);
            }
        }
    }
    function resize() {
        if (!built || mode === "closed") return;
        const w = canvas.clientWidth,
            h = canvas.clientHeight;
        if (!w || !h) return;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        if (mode === "overview")
            // Wide: the model sits a little higher, clear of the bottom controls. Phones: centred
            // in the band between the title and the Enter bar, which is the middle of the screen.
            camera.setViewOffset(w, h, innerWidth > 900 ? -w * 0.07 : 0, innerWidth <= 700 ? 0 : h * 0.075, w, h);
        else camera.clearViewOffset();
        camera.updateProjectionMatrix();
        wake();
    }
    new ResizeObserver(resize).observe(canvas);
    document.addEventListener("visibilitychange", wake);

    /* ------------------------------------------------------------ sound */
    // A quiet chamber piece written in Web Audio (Pachelbel's Canon progression,
    // piano arpeggios over a string pad in a long hall reverb), and door effects.
    function audio() {
        if (sound.ctx) return sound.ctx;
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        const ctx = (sound.ctx = new AC());
        sound.master = ctx.createGain();
        sound.master.connect(ctx.destination);
        const reverb = ctx.createConvolver();
        const len = ctx.sampleRate * 3.4,
            ir = ctx.createBuffer(2, len, ctx.sampleRate);
        for (let ch = 0; ch < 2; ch++) {
            const d = ir.getChannelData(ch);
            for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.4);
        }
        reverb.buffer = ir;
        const wet = ctx.createGain();
        wet.gain.value = 0.5;
        reverb.connect(wet).connect(sound.master);
        sound.music = ctx.createGain();
        sound.music.gain.value = 0;
        sound.music.connect(sound.master);
        sound.music.connect(reverb);
        sound.sfx = ctx.createGain();
        sound.sfx.gain.value = 0.55;
        sound.sfx.connect(sound.master);
        sound.sfx.connect(reverb);
        return ctx;
    }
    const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
    // Bar by bar: bass, then the chord the arpeggio walks through.
    const CANON = [
        [38, [62, 66, 69]],
        [33, [61, 64, 69]],
        [35, [62, 66, 71]],
        [30, [61, 66, 69]],
        [31, [62, 67, 71]],
        [26, [62, 66, 69]],
        [31, [59, 62, 67]],
        [33, [61, 64, 69]],
    ];
    const MELODY = [78, 76, 74, 73, 71, 69, 71, 73];
    function piano(t, m, vel, dur) {
        const ctx = sound.ctx,
            g = ctx.createGain(),
            f = ctx.createBiquadFilter();
        f.type = "lowpass";
        f.frequency.setValueAtTime(2600 + vel * 2000, t);
        f.frequency.exponentialRampToValueAtTime(700, t + dur);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(vel, t + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        f.connect(g).connect(sound.music);
        for (const [type, mul, amp] of [
            ["sine", 1, 1],
            ["triangle", 2.001, 0.18],
            ["sine", 3.002, 0.06],
        ]) {
            const o = ctx.createOscillator(),
                a = ctx.createGain();
            o.type = type;
            o.frequency.value = hz(m) * mul;
            a.gain.value = amp;
            o.connect(a).connect(f);
            o.start(t);
            o.stop(t + dur + 0.05);
        }
    }
    function strings(t, notes, dur) {
        const ctx = sound.ctx,
            g = ctx.createGain(),
            f = ctx.createBiquadFilter();
        f.type = "lowpass";
        f.frequency.value = 820;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.022, t + dur * 0.35);
        g.gain.linearRampToValueAtTime(0.0001, t + dur * 1.05);
        f.connect(g).connect(sound.music);
        for (const m of notes)
            for (const detune of [-6, 6]) {
                const o = ctx.createOscillator();
                o.type = "sawtooth";
                o.frequency.value = hz(m);
                o.detune.value = detune;
                o.connect(f);
                o.start(t);
                o.stop(t + dur * 1.1);
            }
    }
    const BEAT = 60 / 62;
    function scheduleMusic() {
        const ctx = sound.ctx;
        while (sound.next < ctx.currentTime + 0.4) {
            const t = sound.next,
                s8 = sound.step % 128,
                bar = Math.floor(s8 / 8) % 8,
                e = s8 % 8;
            const pass = Math.floor(s8 / 64);
            const [bass, chord] = CANON[bar];
            if (e === 0) {
                piano(t, bass, 0.2, BEAT * 4);
                piano(t, bass + 12, 0.08, BEAT * 3);
                strings(t, [bass + 12, ...chord.map((c) => c - 12)], BEAT * 4);
            }
            const run = [chord[0], chord[1], chord[2], chord[0] + 12, chord[2], chord[1], chord[2], chord[1]];
            piano(t, run[e], e % 2 ? 0.045 : 0.06, BEAT * 1.6);
            if (pass === 1 && (e === 0 || e === 4)) piano(t, MELODY[bar] - (e === 4 ? 2 : 0), 0.1, BEAT * 2.4);
            sound.step++;
            sound.next += BEAT / 2;
        }
    }
    function musicLevel() {
        if (!sound.ctx) return;
        const quiet = !sound.on || document.hidden || dialog.open;
        sound.music.gain.setTargetAtTime(
            quiet ? 0 : sound.duck ? 0.06 : 0.32,
            sound.ctx.currentTime,
            quiet ? 0.3 : 1.2,
        );
    }
    // Starts on a user gesture (browsers keep audio silent until then).
    function startMusic() {
        const ctx = audio();
        if (!ctx) return;
        ctx.resume().catch(() => {});
        if (!sound.playing && sound.on) {
            sound.playing = true;
            sound.next = ctx.currentTime + 0.2;
            sound.timer = setInterval(scheduleMusic, 100);
        }
        musicLevel();
        syncMusicButtons();
    }
    function toggleMusic() {
        sound.on = !sound.on;
        if (sound.on) startMusic();
        else musicLevel();
        syncMusicButtons();
    }
    function syncMusicButtons() {
        for (const b of musicButtons) {
            const playing = sound.on && sound.playing;
            b.setAttribute("aria-pressed", String(playing));
            b.setAttribute("aria-label", playing ? "음악 끄기" : "음악 켜기");
            b.textContent = playing ? "♪ 음악 끄기" : "♪ 음악 켜기";
        }
    }
    document.addEventListener("visibilitychange", musicLevel);
    new MutationObserver(musicLevel).observe(dialog, { attributes: true, attributeFilter: ["open"] });
    // Automatic doors: an air-seal whoosh over a soft motor, a tick as they settle.
    let doorNoise = null;
    function doorSound(opening) {
        const ctx = sound.ctx;
        if (!ctx || ctx.state !== "running") return;
        const t = ctx.currentTime;
        // One second of noise, made once and reused for every door.
        if (!doorNoise || doorNoise.sampleRate !== ctx.sampleRate) {
            doorNoise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
            const d = doorNoise.getChannelData(0);
            for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        }
        const buf = doorNoise;
        const src = ctx.createBufferSource(),
            bp = ctx.createBiquadFilter(),
            g = ctx.createGain();
        src.buffer = buf;
        bp.type = "bandpass";
        bp.Q.value = 0.9;
        bp.frequency.setValueAtTime(opening ? 320 : 1500, t);
        bp.frequency.exponentialRampToValueAtTime(opening ? 1500 : 320, t + 0.75);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(opening ? 0.4 : 0.28, t + 0.12);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
        src.connect(bp).connect(g).connect(sound.sfx);
        src.start(t);
        src.stop(t + 1);
        const motor = ctx.createOscillator(),
            mg = ctx.createGain();
        motor.type = "triangle";
        motor.frequency.setValueAtTime(68, t);
        motor.frequency.linearRampToValueAtTime(opening ? 92 : 58, t + 0.8);
        mg.gain.setValueAtTime(0.0001, t);
        mg.gain.exponentialRampToValueAtTime(0.07, t + 0.1);
        mg.gain.exponentialRampToValueAtTime(0.0001, t + 0.85);
        motor.connect(mg).connect(sound.sfx);
        motor.start(t);
        motor.stop(t + 0.9);
        const tick = ctx.createOscillator(),
            tg = ctx.createGain();
        tick.frequency.value = opening ? 1760 : 1320;
        tg.gain.setValueAtTime(0.0001, t + 0.78);
        tg.gain.exponentialRampToValueAtTime(0.06, t + 0.785);
        tg.gain.exponentialRampToValueAtTime(0.0001, t + 0.86);
        tick.connect(tg).connect(sound.sfx);
        tick.start(t + 0.77);
        tick.stop(t + 0.9);
    }

    /* ------------------------------------------------------------ the model */
    // The floor plan becomes an architectural model of this same building:
    // ceilings lifted off, walls cut at half height, set on a dark plinth.
    const MODEL_CUT = 0.5;
    const CENTER = new T.Vector3(W / 2, 0, (NORTH_EDGE + D) / 2);
    const PLAN = { yaw: 0, pitch: 1.18 },
        MODEL = { yaw: 0.62, pitch: 0.86 };
    // The map opens on the 3D model.
    const ov = {
        yaw: MODEL.yaw,
        pitch: MODEL.pitch,
        dist: 1.13,
        goal: null,
        hover: -2,
        drag: null,
        highlights: [],
        labels: [],
        rows: [],
        blocks: [],
        edges: [],
        members: [],
        lift: [],
    };
    const LIFT = 1.1;
    let cutK = 1;
    const cutOf = new Map();
    // A soft glowing outline: bright on the rectangle's edge, fading outward.
    function frameGlow(w, d, margin, line, passes = 3) {
        const cw = 512,
            ch = Math.max(64, Math.round((cw * (d + 2 * margin)) / (w + 2 * margin)));
        const ppm = cw / (w + 2 * margin);
        return canvasTexture(
            cw,
            ch,
            (g) => {
                g.shadowColor = "rgba(255,206,130,1)";
                g.shadowBlur = margin * ppm * 0.9;
                g.strokeStyle = "rgba(255,226,170,.9)";
                g.lineWidth = Math.max(2, line * ppm * 0.18);
                for (let k = 0; k < passes; k++) g.strokeRect(margin * ppm, margin * ppm, w * ppm, d * ppm);
            },
            { repeat: false },
        );
    }
    function placeLifted() {
        ov.members.forEach((list, i) => {
            for (const o of list) {
                const c = cutOf.get(o);
                o.position.y = (c ? c.y * cutK : o.userData.baseY) + (ov.lift[i] || 0);
            }
        });
    }
    function settleLifts() {
        ov.lift = ov.lift.map(() => 0);
        ov.edges.forEach((m) => (m.opacity = 0));
        ov.highlights.forEach((m) => (m.material.opacity = 0));
        placeLifted();
    }
    let interiorLights = null;
    let cutList = [],
        hideList = [],
        plinth = null,
        travel = null,
        ovVisible = true,
        ovLayer = null;
    function prepareModel() {
        for (const o of scene.children) {
            if (o.isLight || o === ring || o.userData.model || o.userData.garden) continue;
            if (o.userData.exterior || o.userData.decal || o.userData.overhead) {
                hideList.push(o);
                continue;
            }
            const box = new T.Box3().setFromObject(o);
            if (box.isEmpty()) continue;
            if (box.min.y >= 2.95) hideList.push(o);
            else if (box.max.y > 3.05 && box.min.y > -0.5) {
                const entry = { o, y: o.position.y, s: o.scale.y };
                cutList.push(entry);
                cutOf.set(o, entry);
            }
        }
        hideList.push(...hotspots);
        // Plinth with a brass lip, and a pool of light on the table beneath it.
        plinth = new T.Group();
        plinth.userData.model = true;
        const goldLine = new T.MeshBasicMaterial({ color: "#f3d59c", toneMapped: false });
        const pw = W + 1.2,
            pd = D - NORTH_EDGE + 1.2; // whole site, garden included: matches CENTER
        const slab = new T.Mesh(
            new T.BoxGeometry(pw, 0.8, pd),
            material({ color: "#020202", roughness: 0.6, metalness: 0, envMapIntensity: 0.12 }),
        );
        slab.position.set(CENTER.x, -0.53, CENTER.z);
        slab.receiveShadow = true;
        plinth.add(slab);
        for (const [w, d, x, z] of [
            [pw, 0.05, CENTER.x, CENTER.z - pd / 2],
            [pw, 0.05, CENTER.x, CENTER.z + pd / 2],
            [0.05, pd, CENTER.x - pw / 2, CENTER.z],
            [0.05, pd, CENTER.x + pw / 2, CENTER.z],
        ]) {
            const lip = new T.Mesh(new T.BoxGeometry(w + 0.02, 0.05, d + 0.02), goldLine);
            lip.position.set(x, -0.15, z);
            plinth.add(lip);
        }
        const poolTex = canvasTexture(
            512,
            512,
            (g) => {
                const grad = g.createRadialGradient(256, 256, 0, 256, 256, 256);
                grad.addColorStop(0, "rgba(70,58,44,.9)");
                grad.addColorStop(0.5, "rgba(36,30,24,.6)");
                grad.addColorStop(1, "rgba(11,10,8,0)");
                g.fillStyle = grad;
                g.fillRect(0, 0, 512, 512);
            },
            { repeat: false },
        );
        const pool = new T.Mesh(
            new T.PlaneGeometry(pw * 2.4, pd * 2.4),
            new T.MeshBasicMaterial({ map: poolTex, transparent: true, depthWrite: false }),
        );
        pool.rotation.x = -Math.PI / 2;
        pool.position.set(CENTER.x, -0.84, CENTER.z);
        plinth.add(pool);
        // Gold ambient light spilling from the plinth's edge onto the table.
        const halo = new T.Mesh(
            new T.PlaneGeometry(pw + 8, pd + 8),
            new T.MeshBasicMaterial({
                map: frameGlow(pw, pd, 4, 1.1),
                transparent: true,
                opacity: 0.9,
                blending: T.AdditiveBlending,
                depthWrite: false,
                toneMapped: false,
            }),
        );
        halo.rotation.x = -Math.PI / 2;
        halo.position.set(CENTER.x, -0.8, CENTER.z);
        plinth.add(halo);
        scene.add(plinth);
        // Each space can rise out of the model as a block, its edges lit in gold.
        const spaces = [...ROOMS, THEATER];
        const blockMat = material({ color: "#030303", roughness: 0.7 });
        const members = spaces.map(() => []);
        spaces.forEach((r, i) => {
            const w = r.x1 - r.x0,
                d = r.z1 - r.z0,
                cx = (r.x0 + r.x1) / 2,
                cz = (r.z0 + r.z1) / 2;
            const glow = new T.Mesh(
                new T.PlaneGeometry(w + 4.6, d + 4.6),
                new T.MeshBasicMaterial({
                    map: frameGlow(w + 0.7, d + 0.7, 1.95, 1.2, 6),
                    transparent: true,
                    opacity: 0,
                    blending: T.AdditiveBlending,
                    depthWrite: false,
                    toneMapped: false,
                }),
            );
            glow.rotation.x = -Math.PI / 2;
            glow.position.set(cx, 0.012, cz);
            glow.userData.model = true;
            glow.renderOrder = 6;
            scene.add(glow);
            ov.highlights.push(glow);
            // Widen only where the space meets the outside, never into a neighbour.
            const outer = i === 4 ? [true, true, true, false] : [r.x0 === 0, r.x1 === W, r.z0 === 0, r.z1 === D];
            const [ex0, ex1, ez0, ez1] = outer.map((o) => (o ? 0.36 : 0));
            const block = new T.Mesh(new T.BoxGeometry(w + ex0 + ex1, 0.6, d + ez0 + ez1), blockMat);
            block.position.set(cx + (ex1 - ex0) / 2, -0.36, cz + (ez1 - ez0) / 2);
            block.userData.model = true;
            scene.add(block);
            const edge = new T.Group();
            edge.userData.model = true;
            const edgeMat = new T.MeshBasicMaterial({
                color: "#f3d59c",
                transparent: true,
                opacity: 0,
                toneMapped: false,
            });
            // Gold rim around the block's top, just outside the walls.
            const bx0 = r.x0 - ex0 - 0.01,
                bx1 = r.x1 + ex1 + 0.01,
                bz0 = r.z0 - ez0 - 0.01,
                bz1 = r.z1 + ez1 + 0.01;
            for (const [ew, ed, ex, ez] of [
                [bx1 - bx0, 0.06, (bx0 + bx1) / 2, bz0],
                [bx1 - bx0, 0.06, (bx0 + bx1) / 2, bz1],
                [0.06, bz1 - bz0, bx0, (bz0 + bz1) / 2],
                [0.06, bz1 - bz0, bx1, (bz0 + bz1) / 2],
            ]) {
                const line = new T.Mesh(new T.BoxGeometry(ew, 0.06, ed), edgeMat);
                line.position.set(ex, -0.07, ez);
                edge.add(line);
            }
            scene.add(edge);
            ov.blocks.push(block);
            ov.edges.push(edgeMat);
            members[i].push(block, edge);
        });
        // Everything standing in a space rises with it.
        for (const o of scene.children) {
            if (o.isLight || o === plinth || o.userData.model || o === ring) continue;
            // Garden pieces never rise with a room. The string lights and the snow are single
            // instanced/point meshes whose bounds read as the origin, the Graphic Studio's
            // corner, so they used to lift whenever that room was hovered.
            if (o.userData.garden) continue;
            const box = new T.Box3().setFromObject(o);
            if (box.isEmpty()) continue;
            const c = box.getCenter(new T.Vector3()),
                size = box.getSize(new T.Vector3());
            const owners = spaces
                .map((r, k) =>
                    c.x > r.x0 - 0.35 &&
                    c.x < r.x1 + 0.35 &&
                    c.z > r.z0 - 0.35 &&
                    c.z < r.z1 + 0.35 &&
                    size.x < r.x1 - r.x0 + 1 &&
                    size.z < r.z1 - r.z0 + 1
                        ? k
                        : -1,
                )
                .filter((k) => k >= 0);
            // A wall two spaces share (the theater's south wall is the rooms' north wall) stays put.
            if (owners.length === 1) members[owners[0]].push(o);
        }
        for (const list of members) for (const o of list) o.userData.baseY ??= o.position.y;
        ov.members = members;
        ov.lift = spaces.map(() => 0);
        // Labels floating over each room, set in the signage type.
        ovLayer = document.createElement("div");
        ovLayer.className = "ov-labels";
        host.append(ovLayer);
        spaces.forEach((r, i) => {
            const b = document.createElement("button");
            b.type = "button";
            b.className = "ov-label";
            b.innerHTML =
                `<small>N° ${no(i)}</small><strong>${i < 4 ? TITLES[i] : "Screening Room"}</strong>` +
                `<span>${i < 4 ? halls[i].name : "상영관"}</span>`;
            b.setAttribute("aria-label", (i < 4 ? TITLES[i] : "Screening Room") + " 360도로 들어가기");
            b.onmouseenter = b.onfocus = () => (ov.hover = i);
            b.onmouseleave = b.onblur = () => (ov.hover = -2);
            b.onclick = () => descend(i);
            ovLayer.append(b);
            ov.labels.push({ el: b, at: new T.Vector3((r.x0 + r.x1) / 2, 0.4, (r.z0 + r.z1) / 2) });
        });
        const index = document.createElement("ol");
        index.className = "ov-index";
        index.setAttribute("aria-label", "전시실 목록");
        [...ORDER, 4].forEach((i) => {
            const li = document.createElement("li");
            const b = document.createElement("button");
            b.type = "button";
            b.innerHTML =
                `<i>${no(i)}</i><strong>${i < 4 ? TITLES[i] : "Screening Room"}</strong>` +
                `<span>${i < 4 ? halls[i].name : "상영관"}</span>`;
            b.onmouseenter = b.onfocus = () => (ov.hover = i);
            b.onmouseleave = b.onblur = () => (ov.hover = -2);
            b.onclick = () => descend(i);
            li.append(b);
            index.append(li);
            ov.rows[i] = b;
        });
        host.parentNode.append(index);
    }
    function applyCut(k) {
        if (!plinth) return;
        cutK = k;
        for (const c of cutList) {
            c.o.scale.y = c.s * k;
            c.o.position.y = c.y * k;
        }
        const whole = k > 0.999;
        for (const o of hideList) o.visible = whole;
        // Interior spots, the chandelier and screen halos pool on the floor once the
        // ceiling is lifted; on the model only daylight remains.
        if (!interiorLights) {
            interiorLights = [];
            scene.traverse((o) => {
                if (o.isSpotLight || o.isPointLight) interiorLights.push({ o, i: o.intensity });
            });
        }
        for (const l of interiorLights) l.o.intensity = whole ? l.i : 0;
        for (const a of arts) {
            if (a.halo) a.halo.visible = whole;
            if (a.glow) a.glow.visible = whole;
        }
        if (theaterHalo) theaterHalo.visible = theaterGlow.visible = whole;
        plinth.visible = !whole;
        for (const m of ov.highlights) m.visible = !whole;
        for (const b of ov.blocks) b.visible = !whole;
        if (ov.members.length) placeLifted();
    }
    function overviewPose() {
        const aspect = canvas.clientWidth / canvas.clientHeight || 1.6;
        const half = (30 * Math.PI) / 360;
        const fit = 20.5 / Math.tan(Math.min(half, Math.atan(Math.tan(half) * aspect)));
        const c = Math.cos(ov.pitch);
        // On narrow (portrait) screens the round-figure fit above lets the corners of the
        // building and gardens run off the sides. Also work out the distance at which all
        // eight corners of the whole site fit the frame, and stand at least that far back.
        // The view is offset up by 10% of its height (clear of the bottom controls), which
        // takes 20% off the room above the centre. Wide screens keep their framing as is.
        const tanV = Math.tan(half) * (innerWidth <= 700 ? 0.6 : 0.8), // phones: fit between title and Enter
            tanH = Math.tan(half) * aspect;
        const dir = new T.Vector3(Math.sin(ov.yaw) * c, Math.sin(ov.pitch), Math.cos(ov.yaw) * c);
        const right = new T.Vector3(dir.z, 0, -dir.x).normalize();
        const up = new T.Vector3().crossVectors(dir, right).normalize().negate();
        let need = 0;
        for (const x of [-0.4, W + 0.4])
            for (const y of [0, H])
                for (const z of [NORTH_EDGE - 0.4, D + 0.4]) {
                    const rx = x - CENTER.x,
                        ry = y - CENTER.y,
                        rz = z - CENTER.z;
                    const along = rx * dir.x + ry * dir.y + rz * dir.z;
                    const sx = Math.abs(rx * right.x + rz * right.z);
                    const sy = Math.abs(rx * up.x + ry * up.y + rz * up.z);
                    need = Math.max(need, along + sx / tanH, along + sy / tanV);
                }
        // phones stand a little closer, so the plan fills more of the narrow frame; larger
        // screens a little further back, so the model sits with more air around it
        const r =
            (aspect < 1.2 ? Math.max(fit * 1.1, need * 1.04) : fit * 1.1) * ov.dist * (innerWidth <= 700 ? 0.86 : 1.1);
        return new T.Vector3(
            CENTER.x + Math.sin(ov.yaw) * c * r,
            Math.sin(ov.pitch) * r,
            CENTER.z + Math.cos(ov.yaw) * c * r,
        );
    }
    const projected = new T.Vector3();
    function overviewFrame(now, dt) {
        cullOutdoors();
        if (avatar) avatar.visible = false;
        if (!ovVisible || document.hidden || dialog.open || !roomView.hidden) return;
        if (ov.goal) {
            const k = Math.min(1, dt * 4);
            ov.yaw = shortest(ov.yaw, ov.goal.yaw) * k + ov.yaw * (1 - k);
            ov.pitch += (ov.goal.pitch - ov.pitch) * k;
            if (Math.abs(ov.goal.pitch - ov.pitch) < 0.002 && Math.abs(shortest(ov.yaw, ov.goal.yaw) - ov.yaw) < 0.002)
                ov.goal = null;
        }
        camera.fov = 30;
        camera.near = 2;
        camera.position.copy(overviewPose());
        camera.up.set(0, 1, 0);
        camera.lookAt(CENTER);
        camera.updateProjectionMatrix();
        const ease6 = Math.min(1, dt * 6);
        ov.highlights.forEach((m, i) => {
            const on = i === ov.hover;
            m.material.opacity += ((on ? 1 : 0) - m.material.opacity) * ease6;
            ov.edges[i].opacity += ((on ? 1 : 0) - ov.edges[i].opacity) * ease6;
            ov.lift[i] += ((on ? LIFT : 0) - ov.lift[i]) * ease6;
        });
        placeLifted();
        updateDoors(dt);
        updateSanta(dt);
        updateBulbs(performance.now());
        tickShadows(performance.now());
        updateSnow(dt);
        renderer.render(scene, camera);
        const w = canvas.clientWidth,
            h = canvas.clientHeight;
        for (const [i, l] of ov.labels.entries()) {
            projected.copy(l.at);
            projected.y += ov.lift[i] || 0;
            projected.project(camera);
            l.el.style.transform = `translate(${(projected.x * 0.5 + 0.5) * w}px, ${(-projected.y * 0.5 + 0.5) * h}px) translate(-50%, -50%)`;
            l.el.classList.toggle("is-hover", i === ov.hover);
            ov.rows[i]?.classList.toggle("is-hover", i === ov.hover);
        }
        if (!raf) raf = requestAnimationFrame(frame);
    }
    function showModel() {
        if (canvas.parentNode !== host) host.prepend(canvas);
        mode = "overview";
        applyCut(MODEL_CUT);
        ring.visible = false;
        tip.classList.remove("is-on");
        document.querySelector("#museum")?.classList.add("has-model");
        canvas.style.cursor = cur("grab");
        resize();
        wake();
    }
    // Fly from the model down to eye level inside the chosen room (or back up).
    function descend(i, point = null) {
        if (!built || mode !== "overview") return Promise.resolve();
        startMusic();
        const viewSpot = theaterViewSpot(),
            v = point || (i === 4 ? { ...viewSpot, look: [viewSpot.x, -13] } : i >= 0 ? VIEWS[i] : LOBBY);
        opener = document.activeElement;
        const from = { pos: camera.position.clone(), quat: camera.quaternion.clone(), fov: camera.fov };
        tour.hidden = false;
        tour.classList.add("is-arriving");
        loading.classList.add("is-done");
        document.documentElement.classList.add("tour-open");
        tour.prepend(canvas);
        ov.hover = -2;
        settleLifts();
        mode = "descent";
        camera.clearViewOffset();
        resize();
        pos.x = v.x;
        pos.z = v.z;
        yaw = viewYaw(v);
        pitch = i === 4 ? viewSpot.pitch : 0;
        fov = innerWidth < 650 ? 78 : 70;
        settle(false);
        aim = null;
        focusArt = null;
        shownHall = undefined;
        const to = {
            pos: new T.Vector3(pos.x, EYE, pos.z),
            quat: new T.Quaternion().setFromEuler(new T.Euler(pitch, yaw, 0, "YXZ")),
            fov,
        };
        return new Promise((resolve) => {
            travel = {
                from,
                to,
                start: performance.now(),
                duration: reduceMotion.matches ? 10 : 2600,
                down: true,
                resolve,
                welcome: i === -1 && !point,
            };
            wake();
        });
    }
    function ascend() {
        const from = { pos: camera.position.clone(), quat: camera.quaternion.clone(), fov: camera.fov };
        // Where the model camera sits, with the same framing it will have on the page.
        const cam = camera.clone();
        cam.position.copy(overviewPose());
        cam.up.set(0, 1, 0);
        cam.lookAt(CENTER);
        tour.classList.add("is-arriving");
        mode = "ascent";
        travel = {
            from,
            to: { pos: cam.position.clone(), quat: cam.quaternion.clone(), fov: 30 },
            start: performance.now(),
            duration: 2200,
            down: false,
        };
        stopFilm();
        if (theaterFilm) playTheater(false);
        keys.clear();
        wake();
    }
    function travelFrame(now, dt) {
        cullOutdoors();
        if (avatar) avatar.visible = false;
        const t = Math.min(1, (now - travel.start) / travel.duration),
            k = ease(t);
        const { from, to, down } = travel;
        // Swoop: a curve that drops steeply over the destination rather than gliding diagonally.
        const mid = down
            ? new T.Vector3(to.pos.x, to.pos.y + 7, to.pos.z)
            : new T.Vector3(from.pos.x, from.pos.y + 7, from.pos.z);
        const a = from.pos.clone().lerp(mid, k),
            b = mid.clone().lerp(to.pos, k);
        camera.position.copy(a.lerp(b, k));
        camera.quaternion.slerpQuaternions(from.quat, to.quat, ease(Math.min(1, t * 1.15)));
        camera.fov = from.fov + (to.fov - from.fov) * k;
        camera.updateProjectionMatrix();
        const smoothK = (x) => x * x * (3 - 2 * x);
        const open = down ? smoothK(Math.max(0, (t - 0.5) / 0.5)) : 1 - smoothK(Math.min(1, t / 0.45));
        applyCut(t >= 1 && down ? 1 : MODEL_CUT + (1 - MODEL_CUT) * Math.min(0.999, open));
        updateDoors(dt);
        updateSanta(dt);
        updateBulbs(performance.now());
        tickShadows(performance.now());
        updateSnow(dt);
        renderer.render(scene, camera);
        camera.near = Math.max(0.05, 2 * (1 - k) * (travel.down ? 1 : 0) + 2 * k * (travel.down ? 0 : 1));
        camera.updateProjectionMatrix();
        if (t >= 1) {
            const done = travel;
            travel = null;
            if (done.down) {
                if (done.welcome) showToast("바닥에 각 전시관 이름이 안내되어 있어요");
                mode = "tour";
                camera.near = 0.05;
                camera.updateProjectionMatrix();
                tour.classList.remove("is-arriving");
                applyCut(1);
                lastInput = performance.now();
                canvas.focus({ preventScroll: true });
                showControlsHint();
                done.resolve?.();
            } else {
                finishClose();
                return;
            }
        }
        if (!raf) raf = requestAnimationFrame(frame);
    }
    // Pointer on the model: drag to orbit, hover to light a room, click to go in.
    canvas.addEventListener("pointerdown", (e) => {
        if (mode !== "overview") return;
        canvas.setPointerCapture(e.pointerId);
        ov.drag = { x: e.clientX, y: e.clientY, yaw: ov.yaw, pitch: ov.pitch, moved: 0 };
    });
    canvas.addEventListener("pointermove", (e) => {
        if (mode !== "overview") return;
        if (ov.drag) {
            const dx = e.clientX - ov.drag.x,
                dy = e.clientY - ov.drag.y;
            ov.drag.moved = Math.max(ov.drag.moved, Math.hypot(dx, dy));
            ov.yaw = ov.drag.yaw - dx * 0.006;
            ov.pitch = Math.max(0.42, Math.min(1.38, ov.drag.pitch + dy * 0.004));
            canvas.style.cursor = cur("grabbing");
            return;
        }
        const r = canvas.getBoundingClientRect();
        pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
        raycaster.setFromCamera(pointer, camera);
        const hit = raycaster.intersectObjects(floors, false)[0];
        ov.hover = hit ? spaceAt(hit.point.x, hit.point.z) : -2;
        ov.hoverPoint = hit?.point || null;
        canvas.style.cursor = cur(hit ? "pointer" : "grab");
    });
    canvas.addEventListener("pointerup", (e) => {
        if (mode !== "overview" || !ov.drag) return;
        const tap = ov.drag.moved < 5;
        ov.drag = null;
        canvas.style.cursor = cur("grab");
        if (!tap || ov.hover === -2) return;
        // The halls and the garden: fly down to the point clicked.
        if ((ov.hover === -1 || ov.hover >= 5) && ov.hoverPoint) {
            const p = nearestStand(ov.hoverPoint.x, ov.hoverPoint.z);
            if (p) descend(-1, { x: p.x, z: p.z, look: [CENTER.x, CENTER.z] });
        } else descend(ov.hover);
    });
    canvas.addEventListener("pointercancel", () => (ov.drag = null));
    async function startModel() {
        if (!host) return;
        try {
            await Promise.race([
                Promise.all([
                    document.fonts?.load('300 80px "Cormorant Garamond"'),
                    document.fonts?.load('300 40px "Noto Serif KR"'),
                    document.fonts?.load('600 30px "Pretendard"'),
                ]),
                new Promise((r) => setTimeout(r, 1500)),
            ]);
        } catch {}
        if (!built) build();
        prepareModel();
        if (mode === "closed") showModel();
        // The floor-plan controls now drive the model.
        const q = (sel) => document.querySelector(sel);
        const viewToggle = document.createElement("button");
        viewToggle.type = "button";
        viewToggle.id = "modelView";
        const setView = (v) => {
            ov.goal = v === "plan" ? { ...PLAN } : { ...MODEL };
            ov.view = v;
            viewToggle.textContent = v === "plan" ? "3D로 보기" : "평면으로 보기";
            viewToggle.setAttribute("aria-label", viewToggle.textContent);
            viewToggle.setAttribute("aria-pressed", String(v !== "plan"));
            wake();
        };
        // Once the visitor picks a view themselves, a change of screen width leaves it alone.
        let viewPicked = false;
        viewToggle.onclick = () => {
            viewPicked = true;
            setView(ov.view === "plan" ? "model" : "plan");
        };
        q("#overview")?.after(viewToggle);
        const planMusic = document.createElement("button");
        planMusic.type = "button";
        planMusic.id = "museMusic";
        planMusic.onclick = () => (sound.playing ? toggleMusic() : ((sound.on = true), startMusic()));
        q("#museum .room-controls")?.prepend(planMusic);
        musicButtons.push(planMusic);
        syncMusicButtons();
        // Phones: music, reset and plan/3D fold behind "⋯"; tour and zoom stay out.
        const planControls = q("#museum .room-controls");
        if (planControls) {
            [planMusic, q("#overview"), viewToggle].forEach((b) => b?.classList.add("is-extra"));
            const planMore = document.createElement("button");
            planMore.type = "button";
            planMore.className = "plan-more";
            planMore.setAttribute("aria-expanded", "false");
            planMore.setAttribute("aria-label", "버튼 더 보기");
            planMore.innerHTML = '<span aria-hidden="true">⋯</span>';
            planMore.onclick = () => {
                const open = planControls.classList.toggle("is-open");
                planMore.setAttribute("aria-expanded", String(open));
                planMore.setAttribute("aria-label", open ? "버튼 접기" : "버튼 더 보기");
            };
            planControls.append(planMore);
        }
        // Phones (700px and narrower) open on the top-down plan, which reads best on a
        // narrow screen; tablets and desktops keep the 3D model. Rotating or resizing across
        // that width switches the view too, unless the visitor has picked one.
        const phoneQuery = matchMedia("(max-width: 700px)");
        setView(
            params.get("view") === "plan" || (phoneQuery.matches && params.get("view") !== "model") ? "plan" : "model",
        );
        phoneQuery.addEventListener("change", (e) => {
            if (!viewPicked && !params.get("view")) setView(e.matches ? "plan" : "model");
        });
        const resetModel = () => {
            ov.dist = 1.13;
            viewPicked = false;
            setView(phoneQuery.matches ? "plan" : "model");
        };
        if (q("#overview")) q("#overview").onclick = resetModel;
        if (q("#zoomIn")) q("#zoomIn").onclick = () => (ov.dist = Math.max(0.5, ov.dist / 1.15));
        if (q("#zoomOut")) q("#zoomOut").onclick = () => (ov.dist = Math.min(1.5, ov.dist * 1.15));
        if (q("#nearby")) {
            q("#nearby").textContent = "자동 관람";
            q("#nearby").onclick = () => descend(-1).then(() => startCinema());
        }
        if (q("#walkHint")) q("#walkHint").textContent = "드래그 · 회전　 전시실 클릭 · 360° 입장";
        // Test hook: ?descend=1 flies into that room once the model is up.
        if (params.has("descend")) setTimeout(() => descend(Number(params.get("descend"))), 600);
        if (params.has("hover")) {
            const h = Number(params.get("hover"));
            canvas.addEventListener("pointermove", () => (ov.hover = h));
            ov.hover = h;
        }
        new IntersectionObserver(([entry]) => {
            ovVisible = entry.isIntersecting;
            wake();
        }).observe(host);
    }

    /* ------------------------------------------------------------ open / close */
    async function openTour(hall = null) {
        opener = document.activeElement;
        tour.hidden = false;
        document.documentElement.classList.add("tour-open");
        if (canvas.parentNode !== tour) tour.prepend(canvas);
        mode = "tour";
        if (!built) {
            loading.classList.remove("is-done");
            try {
                await Promise.race([
                    Promise.all([
                        document.fonts?.load('italic 300 80px "Cormorant Garamond"'),
                        document.fonts?.load('400 40px "Noto Serif KR"'),
                        document.fonts?.load('600 30px "Pretendard"'),
                    ]),
                    new Promise((r) => setTimeout(r, 1500)),
                ]);
            } catch {}
            build();
        }
        applyCut(1);
        const i = hall === "theater" ? 4 : hallIndex(hall);
        const viewSpot = theaterViewSpot(),
            v =
                i === 4 && innerWidth <= 760
                    ? { ...viewSpot, look: [viewSpot.x, THEATER.z0] }
                    : i === 4
                      ? SEAT_VIEW
                      : i >= 0
                        ? VIEWS[i]
                        : LOBBY;
        pos.x = v.x;
        pos.z = v.z;
        yaw = viewYaw(v);
        pitch = 0;
        fov = camera.fov = innerWidth < 650 ? 78 : 70;
        settle(false);
        aim = null;
        focusArt = null;
        lastInput = performance.now();
        shownHall = undefined;
        resize();
        canvas.focus({ preventScroll: true });
        wake();
        showControlsHint();
        if (i < 0) setTimeout(() => showToast("바닥에 각 전시관 이름이 안내되어 있어요"), 500);
    }
    function closeTour() {
        stopCinema();
        exitReading();
        settle(false);
        aim = null;
        // With the model on the page, rise back out of the building to it.
        if (host && built && roomView.hidden && !reduceMotion.matches) return ascend();
        finishClose();
    }
    function finishClose() {
        tour.hidden = true;
        tour.classList.remove("is-arriving");
        document.documentElement.classList.remove("tour-open");
        if (host && built) showModel();
        else mode = "closed";
        stopFilm();
        if (theaterFilm) playTheater(false);
        keys.clear();
        if (document.fullscreenElement === tour) document.exitFullscreen();
        if (opener?.isConnected) opener.focus({ preventScroll: true });
    }
    window.openTour = openTour;

    // Entry points: the floor plan controls and every room interior.
    document
        .querySelector("#tour360")
        ?.addEventListener("click", () => (mode === "overview" ? descend(-1) : openTour(active || null)));
    const roomFooter = document.querySelector(".room-view .room-footer");
    if (roomFooter) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "room-tour";
        b.textContent = "360° 둘러보기";
        b.onclick = () => openTour(roomHall);
        roomFooter.prepend(b);
    }
    const params = new URLSearchParams(location.search);
    const asked = params.get("tour");
    if (asked === null) startModel();
    else
        openTour(asked === "4" ? "theater" : halls[Number(asked)] || null).then(() => {
            if (host) {
                prepareModel();
                applyCut(1);
            }
        });
    if (asked !== null)
        Promise.resolve().then(async () => {
            while (!built || mode !== "tour") await new Promise((r) => setTimeout(r, 100));
            if (params.has("cinema")) startCinema();
            const at = params.get("at")?.split(",").map(Number);
            if (at?.length >= 2 && at.every(Number.isFinite)) {
                pos.x = at[0];
                pos.z = at[1];
                if (at.length > 2) yaw = (at[2] * Math.PI) / 180;
                if (at.length > 3) pitch = (at[3] * Math.PI) / 180;
            }
            // Test hook: ?tour=1&read=3 stands at that work of the room and opens it.
            const read = params.get("read");
            if (read !== null) {
                const pool = hallArts(halls[Number(asked)] || halls[0]);
                const art = Number.isFinite(Number(read))
                    ? pool[Number(read)]
                    : arts.find((a) => a.s.work.slug === read);
                if (art)
                    // &shot frames it exactly as the guided walk does.
                    approach(art, params.has("shot") ? { withPlacard: true } : {}).then(() => {
                        if (!params.has("shot") && readable(art)) enterReading(art);
                    });
            }
        });
})();
