// Trackpad inertia belongs to the same gesture until the wheel goes quiet.
function bindArtworkWheel(element, step, enabled = () => true) {
    let last = -Infinity,
        amount = 0,
        latched = false;
    element.addEventListener(
        "wheel",
        (event) => {
            if (event.ctrlKey || !enabled()) return;
            const horizontal = Math.abs(event.deltaX) > Math.abs(event.deltaY);
            const delta = horizontal ? event.deltaX : event.deltaY;
            if (!delta) return;
            if (!horizontal && element.tagName === "DIALOG" && element.scrollHeight > element.clientHeight + 2) {
                if (
                    delta > 0
                        ? element.scrollTop + element.clientHeight < element.scrollHeight - 2
                        : element.scrollTop > 2
                )
                    return;
            }
            event.preventDefault();
            const now = performance.now();
            if (now - last > 170) {
                amount = 0;
                latched = false;
            }
            last = now;
            amount += delta * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? element.clientHeight : 1);
            if (!latched && Math.abs(amount) >= 18) {
                latched = true;
                step(Math.sign(amount));
            }
        },
        { passive: false },
    );
}
function slideArtwork(element, direction) {
    if (!element || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    element.getAnimations().forEach((a) => a.cancel());
    element.animate(
        [
            {
                transform:
                    "perspective(1000px) translateX(" +
                    direction * 60 +
                    "%) translateZ(-100px) rotateY(" +
                    direction * -7 +
                    "deg)",
                opacity: 0.45,
            },
            { transform: "perspective(1000px) translateX(0) translateZ(0) rotateY(0deg)", opacity: 1 },
        ],
        { duration: 350, easing: "cubic-bezier(.16,.78,.19,1)" },
    );
}
