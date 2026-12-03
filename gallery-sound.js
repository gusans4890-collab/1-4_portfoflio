// Diffuse gallery air, four localized emitters, and a short stereo room response.
const mapSoundButton = document.querySelector(".gallery-sound");
const roomSoundButton = mapSoundButton.cloneNode(true);
roomExit.before(roomSoundButton);
let galleryAudio,
    galleryVolume,
    emitters = [],
    soundEnabled = false;
function buildGallerySound() {
    galleryAudio = new AudioContext();
    const ctx = galleryAudio;
    galleryVolume = ctx.createGain();
    galleryVolume.gain.value = 0;
    galleryVolume.connect(ctx.destination);
    const reverb = ctx.createConvolver();
    const impulse = ctx.createBuffer(2, ctx.sampleRate * 1.2, ctx.sampleRate);
    for (let channel = 0; channel < 2; channel++) {
        const samples = impulse.getChannelData(channel);
        for (let i = 0; i < samples.length; i++)
            samples[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / samples.length, 4);
    }
    reverb.buffer = impulse;
    const reflections = ctx.createGain();
    reflections.gain.value = 0.2;
    reverb.connect(reflections).connect(galleryVolume);
    emitters = halls.map((hall, i) => {
        const air = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
        const samples = air.getChannelData(0);
        for (let j = 0; j < samples.length; j++) samples[j] = Math.random() * 2 - 1;
        const source = ctx.createBufferSource();
        source.buffer = air;
        source.loop = true;
        const filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.value = [620, 850, 420, 520][i];
        const pan = ctx.createPanner();
        pan.panningModel = "HRTF";
        pan.refDistance = 2;
        pan.rolloffFactor = 0.6;
        source.connect(filter).connect(pan);
        pan.connect(galleryVolume);
        pan.connect(reverb);
        source.start();
        return pan;
    });
}
function updateGallerySound() {
    if (!galleryAudio || !soundEnabled) return;
    const now = galleryAudio.currentTime;
    galleryVolume.gain.setTargetAtTime(document.hidden || dialog.open ? 0 : 0.16, now, 0.18);
    emitters.forEach((pan, i) => {
        const dx = halls[i].x + 4 - camera.x,
            dy = halls[i].y + 3 - camera.y;
        const near = roomHall === halls[i];
        const side = near ? Math.sin(wallPosition * 0.8) * 1.3 : dx * Math.cos(angle) - dy * Math.sin(angle);
        const depth = near ? -1.7 : dx * Math.sin(angle) + dy * Math.cos(angle) - 4;
        pan.positionX.setTargetAtTime(side, now, 0.25);
        pan.positionY.setTargetAtTime(near ? 0.2 : -1.4, now, 0.25);
        pan.positionZ.setTargetAtTime(depth, now, 0.25);
    });
}
async function toggleGallerySound() {
    if (!galleryAudio) buildGallerySound();
    soundEnabled = !soundEnabled;
    for (const b of [mapSoundButton, roomSoundButton]) {
        b.setAttribute("aria-pressed", String(soundEnabled));
        b.textContent = soundEnabled ? "공간음 끄기" : "공간음 켜기";
    }
    if (soundEnabled) {
        await galleryAudio.resume();
        updateGallerySound();
    } else galleryVolume.gain.setTargetAtTime(0, galleryAudio.currentTime, 0.08);
}
for (const b of [mapSoundButton, roomSoundButton]) {
    b.hidden = !window.AudioContext;
    b.onclick = toggleGallerySound;
}
document.addEventListener("visibilitychange", updateGallerySound);
new MutationObserver(updateGallerySound).observe(dialog, { attributes: true, attributeFilter: ["open"] });
