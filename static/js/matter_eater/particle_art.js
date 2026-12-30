// Procedural sprites for the quark surfaces and the Calabi–Yau visualization.
window.MATTER_EATER_ART = (() => {
    const TAU = 2 * Math.PI;
    const clamp = value => Math.max(0, Math.min(1, value));
    const mix = (a, b, t) => a + (b - a) * t;
    const smooth = t => t * t * (3 - 2 * t);
    const marbleColors = {
        s: [[117, 38, 166], [239, 132, 255], [143, 120, 33], [255, 245, 140]],
        c: [[22, 43, 141], [90, 200, 255], [136, 84, 10], [255, 232, 84]],
        b: [[123, 21, 30], [255, 133, 104], [14, 101, 57], [112, 255, 166]],
    };

    function hash(x, y, seed) {
        const n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + seed;
        const bits = Math.imul(n ^ (n >>> 13), 1274126177);
        return ((bits ^ (bits >>> 16)) >>> 0) / 4294967295;
    }

    function noise(x, y, seed) {
        const i = Math.floor(x), j = Math.floor(y);
        const fx = smooth(x - i), fy = smooth(y - j);
        return mix(mix(hash(i, j, seed), hash(i + 1, j, seed), fx),
            mix(hash(i, j + 1, seed), hash(i + 1, j + 1, seed), fx), fy);
    }

    function marblePixel(x, y, seed, colors, light, pixels, idx) {
        const warpX = x + 0.5 * (noise(x * 3, y * 3, seed) - 0.5);
        const warpY = y + 0.5 * (noise(x * 3, y * 3, seed + 9) - 0.5);
        const coarse = 0.73 * noise(warpX * 3.5, warpY * 3.5, seed + 27)
            + 0.21 * noise(warpX * 9, warpY * 9, seed + 41)
            + 0.06 * noise(x * 33, y * 33, seed);
        const band = smooth(clamp((coarse - 0.44) * 11));
        const fine = noise(warpX * 19, warpY * 19, seed + 71) + 0.4 * noise(x * 52, y * 52, seed);
        const glow = clamp((fine - 0.25) * 1.12 + 0.19 * (1 - Math.abs(band * 2 - 1)));
        for (let channel = 0; channel < 3; channel++) {
            const cool = mix(colors[0][channel], colors[1][channel], glow);
            const warm = mix(colors[2][channel], colors[3][channel], glow);
            pixels[idx + channel] = light * mix(cool, warm, band);
        }
    }

    function spongePixel(x, y, light, pixels, idx) {
        const u = x * 3.5 + 1.1 * (noise(x * 4.5, y * 4.5, 103) - 0.5);
        const v = y * 4.1 + 1.1 * (noise(x * 4.5, y * 4.5, 491) - 0.5);
        const col = Math.floor(u), row = Math.floor(v);
        let nearest = Infinity, next = Infinity;
        for (let j = row - 1; j <= row + 1; j++) {
            for (let i = col - 1; i <= col + 1; i++) {
                const dx = u - i - 0.15 - 0.7 * hash(i, j, 123);
                const dy = v - j - 0.15 - 0.7 * hash(i, j, 849);
                const distance = dx * dx + dy * dy;
                if (distance < nearest) {
                    next = nearest;
                    nearest = distance;
                } else if (distance < next) {
                    next = distance;
                }
            }
        }
        const grain = noise(x * 35, y * 35, 67);
        const ridge = Math.exp(-(2.4 + 1.35 * grain) * (Math.sqrt(next) - Math.sqrt(nearest)));
        pixels[idx] = (52 + 204 * ridge) * light;
        pixels[idx + 1] = (11 + (137 + 39 * grain) * ridge) * light;
        pixels[idx + 2] = (28 + (113 + 27 * grain) * ridge) * light;
    }

    function makeQuarkSurface(symbol, lowPower) {
        const sprite = document.createElement('canvas');
        const size = lowPower ? 88 : 164;
        sprite.width = sprite.height = size;
        const paint = sprite.getContext('2d');
        const image = paint.createImageData(size, size);
        const pixels = image.data;
        const seed = symbol.charCodeAt(0) * 101;
        for (let row = 0; row < size; row++) {
            for (let col = 0; col < size; col++) {
                const x = 2.06 * (col + 0.5) / size - 1.03, y = 2.06 * (row + 0.5) / size - 1.03;
                const radius = Math.hypot(x, y);
                const angle = Math.atan2(y, x);
                const edge = symbol === 't' ? 0.975 + 0.038 * Math.cos(7 * angle) + 0.018 * Math.sin(19 * angle)
                    : 0.993 + 0.009 * Math.sin(17 * angle);
                if (radius > edge + 0.012) continue;
                const depth = Math.sqrt(Math.max(0, 1 - radius * radius));
                const light = 0.73 + 0.32 * depth - 0.10 * y - 0.08 * x;
                const idx = (row * size + col) * 4;
                if (symbol === 't') spongePixel(x, y, light, pixels, idx);
                else marblePixel(x, y, seed, marbleColors[symbol], light, pixels, idx);
                pixels[idx + 3] = 255 * clamp((edge - radius + 0.012) * size / 2.06);
            }
        }
        paint.putImageData(image, 0, 0);
        return sprite;
    }

    function makeManifoldFrame(phase, lowPower) {
        const sprite = document.createElement('canvas');
        const size = lowPower ? 96 : 176;
        sprite.width = sprite.height = size;
        const paint = sprite.getContext('2d');
        paint.translate(size / 2, size / 2);
        paint.scale(size / 3.3, size / 3.3);
        const halo = paint.createRadialGradient(0, 0, 0, 0, 0, 1.62);
        halo.addColorStop(0, '#7332ff91');
        halo.addColorStop(0.54, '#5e26f347');
        halo.addColorStop(1, '#5622ff00');
        paint.fillStyle = halo;
        paint.fillRect(-1.65, -1.65, 3.3, 3.3);
        paint.globalCompositeOperation = 'lighter';
        const sheetGlow = paint.createLinearGradient(-0.8, -0.9, 0.8, 1.1);
        sheetGlow.addColorStop(0, '#8373ffef');
        sheetGlow.addColorStop(0.5, '#6444ffa8');
        sheetGlow.addColorStop(1, '#a879ffd8');
        paint.fillStyle = sheetGlow;

        // Contours of translucent sheets, layered from the floating tendrils up.
        const sheets = lowPower ? 6 : 9, contours = lowPower ? 5 : 10;
        for (let sheet = sheets - 1; sheet >= 0; sheet--) {
            const twist = sheet * 2.39996;
            const cy = -0.84 + sheet * 1.72 / (sheets - 1);
            const width = 0.51 + 0.43 * Math.sin(Math.PI * (sheet + 1) / (sheets + 1));
            paint.strokeStyle = sheet % 3 === 0 ? '#b1a9ff' : '#8c67ff';
            for (let line = 0; line < contours; line++) {
                const cross = line / (contours - 1);
                paint.globalAlpha = line === 0 || line === contours - 1 ? 0.47 : 0.18;
                paint.lineWidth = line === 0 || line === contours - 1 ? 0.017 : 0.011;
                paint.beginPath();
                for (let i = 0; i <= 56; i++) {
                    const angle = i * TAU / 56;
                    const drift = twist + phase;
                    const fold = Math.cos(angle * 3 + drift) * 0.17 + Math.sin(angle * 5 - drift) * 0.065;
                    const x = (width + fold - cross * 0.31) * Math.cos(angle) + 0.14 * Math.cos(drift);
                    const y = cy + (0.32 - cross * 0.11) * Math.sin(angle)
                        + (0.18 + cross * 0.08) * Math.sin(2 * angle + twist)
                        + 0.23 * Math.cos(angle + drift) + 0.09 * Math.sin(angle * 4 + phase);
                    if (i === 0) paint.moveTo(x, y);
                    else paint.lineTo(x, y);
                }
                paint.closePath();
                if (line === 0) {
                    paint.globalAlpha = 0.13;
                    paint.fill();
                    paint.globalAlpha = 0.47;
                }
                paint.stroke();
            }
        }

        paint.strokeStyle = '#b398ff';
        paint.globalAlpha = 0.34;
        paint.lineWidth = 0.012;
        for (let i = 0; i < (lowPower ? 9 : 16); i++) {
            const a = i * 2.39996, side = Math.cos(a);
            paint.beginPath();
            paint.moveTo(side * 0.55, -0.39 + Math.sin(a) * 0.17);
            paint.bezierCurveTo(-side * 0.98, 0.19, side * 1.37, 0.69,
                side * 1.1 + 0.15 * Math.sin(phase + a), 1.08 + 0.23 * Math.cos(phase + a));
            paint.stroke();
        }
        return sprite;
    }

    const RACTON_LOOP_COUNT = 10;

    function getRactonLoopMeta(l) {
        const seed = l * 2.39996 + 0.4;
        const innerLoop = l % 3 === 2;
        const baseA = (l / RACTON_LOOP_COUNT) * TAU + 0.14 * Math.sin(seed);
        const spread = innerLoop ? 0.56 + 0.12 * Math.sin(seed * 2) : 0.42 + 0.10 * Math.cos(seed * 1.7);
        const rStart = 0.23;
        const reach = (innerLoop ? 0.60 : 0.80) + 0.055 * Math.sin(seed * 3);
        const dir = l % 2 === 0 ? 1 : -1;
        const band = innerLoop ? 0.16 : 0.20;
        return { seed, innerLoop, baseA, spread, rStart, reach, dir, band };
    }

    // Draws the Racton's 10 wavy purple Calabi–Yau loops in normalized [-1, 1] space.
    // loopVisibilities is an optional 10-element array of [0..1] life values (1 = intact,
    // 0..1 = unraveling/fading out as its Calabi–Yau manifold emerges, 0 = gone).
    function drawRactonLoops(paint, phase, lowPower, loopVisibilities) {
        let visSum = 0;
        for (let l = 0; l < RACTON_LOOP_COUNT; l++) {
            const v = loopVisibilities ? clamp(loopVisibilities[l] ?? 1) : 1;
            visSum += v;
        }
        const avgVis = visSum / RACTON_LOOP_COUNT;
        if (avgVis <= 0.002) return;

        const aura = paint.createRadialGradient(0, 0, 0.28, 0, 0, 0.98);
        aura.addColorStop(0, '#7834ff00');
        aura.addColorStop(0.32, '#7d38ff42');
        aura.addColorStop(0.7, '#6424e828');
        aura.addColorStop(1, '#5622ff00');
        paint.save();
        paint.globalAlpha *= avgVis;
        paint.fillStyle = aura;
        paint.fillRect(-1, -1, 2, 2);
        paint.restore();

        const sheetFill = paint.createRadialGradient(0, 0, 0.22, 0, 0, 0.96);
        sheetFill.addColorStop(0, '#5a22ee88');
        sheetFill.addColorStop(0.55, '#823cffc8');
        sheetFill.addColorStop(1, '#ae6bffa8');

        const contours = lowPower ? 4 : 7;
        const steps = lowPower ? 22 : 34;
        paint.lineCap = 'round';
        paint.lineJoin = 'round';

        for (let l = 0; l < RACTON_LOOP_COUNT; l++) {
            const vis = loopVisibilities ? clamp(loopVisibilities[l] ?? 1) : 1;
            if (vis <= 0.005) continue;
            const dissolving = vis < 0.995 ? 1 - vis : 0;
            const alphaScale = Math.pow(vis, 0.85);
            const { seed, baseA, spread, rStart, reach: baseReach, dir, band } = getRactonLoopMeta(l);
            const reach = (baseReach + 0.035 * Math.sin(phase + seed)) * (1 + dissolving * 0.22);
            const wobble = 1 + dissolving * 0.65;
            const phaseShift = phase + dissolving * 2.4;

            paint.save();
            paint.fillStyle = sheetFill;
            paint.globalAlpha *= 0.34 * alphaScale;
            paint.beginPath();
            for (let s = 0; s <= steps; s++) {
                const t = s / steps, arch = Math.sin(t * Math.PI), env = Math.pow(arch, 0.88);
                const foldR = wobble * (0.075 * Math.sin(t * Math.PI * 5 + dir * phaseShift + seed)
                    + 0.036 * Math.cos(t * Math.PI * 9 - dir * phaseShift * 2 + seed * 1.7));
                const foldA = wobble * (0.22 * Math.sin(t * Math.PI * 3 - dir * phaseShift + seed * 2.1)
                    + 0.09 * Math.sin(t * Math.PI * 7 + dir * phaseShift + seed));
                const r = rStart + env * (reach - rStart + foldR);
                const a = baseA + (t * 2 - 1) * spread + env * foldA;
                if (s === 0) paint.moveTo(Math.cos(a) * r, Math.sin(a) * r);
                else paint.lineTo(Math.cos(a) * r, Math.sin(a) * r);
            }
            for (let s = steps; s >= 0; s--) {
                const t = s / steps, arch = Math.sin(t * Math.PI), env = Math.pow(arch, 0.88);
                const foldR = wobble * (0.075 * Math.sin(t * Math.PI * 5 + dir * phaseShift + seed)
                    + 0.036 * Math.cos(t * Math.PI * 9 - dir * phaseShift * 2 + seed * 1.7));
                const foldA = wobble * (0.22 * Math.sin(t * Math.PI * 3 - dir * phaseShift + seed * 2.1)
                    + 0.09 * Math.sin(t * Math.PI * 7 + dir * phaseShift + seed));
                const r = rStart + env * Math.max(0.08, reach - rStart + foldR - band);
                const a = baseA + (t * 2 - 1) * spread + env * (foldA + 0.14 * Math.cos(t * Math.PI * 2 + seed));
                paint.lineTo(Math.cos(a) * r, Math.sin(a) * r);
            }
            paint.closePath();
            paint.fill();
            paint.restore();

            paint.save();
            const baseAlpha = paint.globalAlpha;
            for (let c = 0; c < contours; c++) {
                const cross = c / (contours - 1);
                const edge = c === 0 || c === contours - 1;
                paint.strokeStyle = dissolving > 0.25 && edge ? '#f0dcff'
                    : edge ? '#c29eff' : c % 2 === 0 ? '#975eff' : '#7338f5';
                paint.globalAlpha = Math.min(1, baseAlpha * (edge ? 0.85 : 0.42) * alphaScale * (1 + dissolving * 0.28));
                paint.lineWidth = (edge ? 0.013 : 0.008) * (1 + dissolving * 0.25);
                paint.beginPath();
                for (let s = 0; s <= steps; s++) {
                    const t = s / steps, arch = Math.sin(t * Math.PI), env = Math.pow(arch, 0.88);
                    const foldR = wobble * (0.075 * Math.sin(t * Math.PI * 5 + dir * phaseShift + seed)
                        + 0.036 * Math.cos(t * Math.PI * 9 - dir * phaseShift * 2 + seed * 1.7));
                    const foldA = wobble * (0.22 * Math.sin(t * Math.PI * 3 - dir * phaseShift + seed * 2.1)
                        + 0.09 * Math.sin(t * Math.PI * 7 + dir * phaseShift + seed));
                    const r = rStart + env * Math.max(0.06, reach - rStart + foldR - cross * band);
                    const a = baseA + (t * 2 - 1) * spread + env * (foldA + cross * 0.14 * Math.cos(t * Math.PI * 2 + seed));
                    if (s === 0) paint.moveTo(Math.cos(a) * r, Math.sin(a) * r);
                    else paint.lineTo(Math.cos(a) * r, Math.sin(a) * r);
                }
                paint.stroke();
            }
            paint.restore();
        }
    }

    function makeRactonLoopsFrame(phase, lowPower) {
        const sprite = document.createElement('canvas');
        const size = lowPower ? 256 : 512;
        sprite.width = sprite.height = size;
        const paint = sprite.getContext('2d');
        paint.translate(size / 2, size / 2);
        paint.scale(size / 2, size / 2);
        drawRactonLoops(paint, phase, lowPower, null);
        return sprite;
    }

    // =====================================================================
    // Tau, Muon, and Neutrino procedural sprites & oscillation wake
    // =====================================================================
    const TAU_EXTENT = 1.72;
    const MUON_EXTENT = 1.52;
    const NEUTRINO_EXTENT = 1.62;

    const NEUTRINO_PALETTES = {
        e: {
            core: '#ecffff', bright: '#33f0ff', mid: '#0084ff', deep: '#051a4a',
            darkCore: '#030d29', accent: '#8e7dff', glow: 'rgba(30, 215, 255, 0.55)',
            wake: ['#38f2ff', '#a855ff', '#ffb830'], sub: 'e',
        },
        mu: {
            core: '#fdf0ff', bright: '#e86bff', mid: '#9a22ff', deep: '#2b0656',
            darkCore: '#14022c', accent: '#56dcff', glow: 'rgba(205, 85, 255, 0.55)',
            wake: ['#e466ff', '#ff9e2c', '#38e8ff'], sub: 'μ',
        },
        tau: {
            core: '#fffce6', bright: '#ffd954', mid: '#ff7e12', deep: '#4a1903',
            darkCore: '#220a01', accent: '#ff8ad4', glow: 'rgba(255, 180, 45, 0.55)',
            wake: ['#ffd24c', '#df5eff', '#38e8ff'], sub: 'τ',
        },
    };

    function drawTauOrbitArc(paint, rx, ry, tilt, tStart, tEnd, phase, lowPower, seed, front, isAnti) {
        const steps = lowPower ? 32 : 54;
        const cTilt = Math.cos(tilt), sTilt = Math.sin(tilt);
        const ptAt = (t, dr, dn) => {
            const ex = (rx + dr) * Math.cos(t);
            const ey = (ry + dn) * Math.sin(t);
            return [ex * cTilt - ey * sTilt, ex * sTilt + ey * cTilt];
        };

        paint.save();
        paint.globalCompositeOperation = 'lighter';
        paint.lineCap = 'round';

        // Soft outer fiery orange-amber bloom along the ring arc
        paint.strokeStyle = isAnti ? '#ff8424' : '#ff5e00';
        paint.globalAlpha = front ? 0.34 : 0.19;
        paint.lineWidth = 0.125;
        paint.beginPath();
        for (let i = 0; i <= steps; i++) {
            const t = tStart + (tEnd - tStart) * (i / steps);
            const [x, y] = ptAt(t, 0, 0);
            if (i === 0) paint.moveTo(x, y); else paint.lineTo(x, y);
        }
        paint.stroke();

        // Braided liquid-fire plasma filaments
        const strands = lowPower ? 2 : 3;
        const strandColors = isAnti ? ['#ff7714', '#ffd058', '#e8ffff'] : ['#ff7300', '#ffbe32', '#fff6c4'];
        for (let s = 0; s < strands; s++) {
            const sSeed = seed + s * 2.094;
            paint.strokeStyle = strandColors[s];
            paint.globalAlpha = (front ? 0.84 : 0.48) * (s === strands - 1 ? 0.92 : 0.76);
            paint.lineWidth = s === strands - 1 ? 0.022 : 0.036;
            paint.beginPath();
            for (let i = 0; i <= steps; i++) {
                const t = tStart + (tEnd - tStart) * (i / steps);
                const dr = 0.024 * Math.sin(t * 7 + phase * 2 + sSeed) + 0.011 * Math.cos(t * 13 - phase * 3 + sSeed);
                const dn = 0.022 * Math.cos(t * 6 - phase * 2 + sSeed * 1.3);
                const [x, y] = ptAt(t, dr, dn);
                if (i === 0) paint.moveTo(x, y); else paint.lineTo(x, y);
            }
            paint.stroke();
        }

        // Travelling white-gold spark beads and tangential ember sprays near the outer apices
        const emberCount = lowPower ? 4 : 8;
        for (let k = 0; k < emberCount; k++) {
            const u = ((k / emberCount) + phase / TAU * 0.35 + seed * 0.13) % 1;
            const t = u * TAU;
            if (t < tStart || t > tEnd) continue;
            const apex = Math.abs(Math.cos(t));
            const [bx, by] = ptAt(t, 0.012 * Math.sin(k * 3.7 + phase), 0);
            const rDot = (0.024 + 0.022 * apex) * (front ? 1 : 0.75);
            const g = paint.createRadialGradient(bx, by, 0, bx, by, rDot * 3.1);
            g.addColorStop(0, '#ffffff');
            g.addColorStop(0.32, '#ffd866');
            g.addColorStop(1, 'rgba(255, 110, 0, 0)');
            paint.globalAlpha = front ? 0.95 : 0.55;
            paint.fillStyle = g;
            paint.beginPath();
            paint.arc(bx, by, rDot * 3.1, 0, TAU);
            paint.fill();

            if (apex > 0.52) {
                const [tx, ty] = ptAt(t - 0.16, 0.055 * (0.5 + hash(k, Math.round(seed * 10), 31)), 0.025 * (hash(k, 7, 91) - 0.5));
                paint.strokeStyle = '#ffbe3b';
                paint.globalAlpha = (front ? 0.72 : 0.38) * apex;
                paint.lineWidth = 0.014;
                paint.beginPath();
                paint.moveTo(bx, by);
                paint.lineTo(tx, ty);
                paint.stroke();
            }
        }
        paint.restore();
    }

    function makeTauFrame(phase, lowPower, isAnti = false) {
        const sprite = document.createElement('canvas');
        const size = lowPower ? 124 : 236;
        sprite.width = sprite.height = size;
        const paint = sprite.getContext('2d');
        const scale = size / (2 * TAU_EXTENT);
        paint.translate(size / 2, size / 2);
        paint.scale(scale, scale);

        // Three intersecting tilted golden-orange fiery elliptical rings (6 outer lobes, matching tau.jpg)
        const rings = [
            { rx: 1.56, ry: 0.58, tilt: -0.60, seed: 1.1, split: 0.0 },
            { rx: 1.56, ry: 0.58, tilt: 0.60, seed: 3.4, split: -0.15 },
            { rx: 1.61, ry: 0.42, tilt: -0.08, seed: 5.7, split: 0.08 },
        ];

        // 1. Back halves of the 3 fiery golden rings (behind the crimson-magenta sphere)
        for (const rg of rings) {
            drawTauOrbitArc(paint, rg.rx, rg.ry, rg.tilt, Math.PI + rg.split, TAU + rg.split, phase, lowPower, rg.seed, false, isAnti);
        }

        // 2. Outer hot-magenta atmospheric glow around the central sphere
        const R = 0.92;
        const aura = paint.createRadialGradient(0, 0, R * 0.65, 0, 0, R * 1.32);
        aura.addColorStop(0, isAnti ? 'rgba(255, 45, 175, 0.52)' : 'rgba(255, 25, 138, 0.55)');
        aura.addColorStop(0.55, isAnti ? 'rgba(170, 30, 220, 0.24)' : 'rgba(180, 10, 95, 0.24)');
        aura.addColorStop(1, 'rgba(90, 0, 45, 0)');
        paint.fillStyle = aura;
        paint.beginPath();
        paint.arc(0, 0, R * 1.32, 0, TAU);
        paint.fill();

        // 3. Dark wine-crimson 3D sphere base + clipped hot-pink filament web
        paint.save();
        paint.beginPath();
        paint.arc(0, 0, R, 0, TAU);
        const baseGrad = paint.createRadialGradient(-0.22, -0.24, 0.06, 0, 0, R);
        baseGrad.addColorStop(0, '#5a0734');
        baseGrad.addColorStop(0.56, '#2b0318');
        baseGrad.addColorStop(1, '#12000a');
        paint.fillStyle = baseGrad;
        paint.fill();
        paint.clip();

        paint.globalCompositeOperation = 'lighter';
        paint.lineCap = 'round';
        const webCount = lowPower ? 30 : 58;
        for (let i = 0; i < webCount; i++) {
            const s1 = hash(i, 1, 701), s2 = hash(i, 2, 701), s3 = hash(i, 3, 701), s4 = hash(i, 4, 701);
            const a1 = s1 * TAU + 0.22 * Math.sin(phase + i * 0.7);
            const a2 = a1 + 1.15 + s2 * 2.3;
            const r1 = R * (0.35 + 0.65 * Math.sqrt(s3));
            const r2 = R * (0.42 + 0.58 * Math.sqrt(s4));
            const x1 = Math.cos(a1) * r1, y1 = Math.sin(a1) * r1;
            const x2 = Math.cos(a2) * r2, y2 = Math.sin(a2) * r2;
            const bend = (hash(i, 5, 701) - 0.5) * 0.68;
            const mx = (x1 + x2) * 0.5 + (y2 - y1) * bend + 0.08 * Math.cos(phase + i);
            const my = (y1 + y2) * 0.5 - (x2 - x1) * bend + 0.08 * Math.sin(phase + i);

            const bright = i % 5 === 0;
            paint.strokeStyle = bright ? '#ffb5e4' : i % 2 === 0 ? '#ff2a92' : '#c8106e';
            paint.globalAlpha = (bright ? 0.62 : 0.36) * (0.78 + 0.22 * Math.sin(phase * 2 + i * 1.3));
            paint.lineWidth = bright ? 0.024 : 0.015;
            paint.beginPath();
            paint.moveTo(x1, y1);
            paint.quadraticCurveTo(mx, my, x2, y2);
            paint.stroke();
        }

        // Bright white-pink starburst nodes across the magenta filament sphere
        const hotspots = [
            [-0.46, -0.52], [0.54, -0.42], [0.64, 0.14],
            [0.24, 0.68], [-0.58, 0.28], [-0.15, -0.68], [0.42, 0.48],
        ];
        for (let i = 0; i < (lowPower ? 5 : hotspots.length); i++) {
            const wobble = 0.035 * Math.sin(phase + i * 1.9);
            const hx = hotspots[i][0] + wobble, hy = hotspots[i][1] - wobble;
            const pulse = 0.78 + 0.22 * Math.sin(phase * 2 + i * 1.4);
            const hr = 0.19 * pulse;
            const hg = paint.createRadialGradient(hx, hy, 0, hx, hy, hr);
            hg.addColorStop(0, '#ffffff');
            hg.addColorStop(0.26, '#ff9ce0');
            hg.addColorStop(0.6, 'rgba(255, 36, 145, 0.42)');
            hg.addColorStop(1, 'rgba(255, 36, 145, 0)');
            paint.globalAlpha = 0.92;
            paint.fillStyle = hg;
            paint.beginPath();
            paint.arc(hx, hy, hr, 0, TAU);
            paint.fill();
        }
        paint.restore();

        // Organic fibrous hot-pink rim arcs around the sphere (instead of a rigid geometric circle)
        paint.save();
        paint.globalCompositeOperation = 'lighter';
        paint.lineCap = 'round';
        const rimArcs = lowPower ? 10 : 18;
        for (let i = 0; i < rimArcs; i++) {
            const a0 = (i / rimArcs) * TAU + 0.15 * Math.sin(phase + i);
            const span = 0.45 + 0.45 * hash(i, 9, 733);
            const rr = R * (0.94 + 0.045 * Math.sin(i * 2.1 + phase));
            paint.strokeStyle = i % 3 === 0 ? '#ffc2ea' : (isAnti ? '#ff7af0' : '#ff3da0');
            paint.globalAlpha = i % 3 === 0 ? 0.65 : 0.46;
            paint.lineWidth = i % 3 === 0 ? 0.018 : 0.028;
            paint.beginPath();
            for (let s = 0; s <= 10; s++) {
                const t = a0 + span * (s / 10);
                const rw = rr + 0.014 * Math.sin(t * 9 + phase * 2 + i);
                const x = Math.cos(t) * rw, y = Math.sin(t) * rw;
                if (s === 0) paint.moveTo(x, y); else paint.lineTo(x, y);
            }
            paint.stroke();
        }
        paint.restore();

        // 4. Front halves of the 3 braided fiery golden-orange rings (crossing over the pink sphere)
        for (const rg of rings) {
            drawTauOrbitArc(paint, rg.rx, rg.ry, rg.tilt, rg.split, Math.PI + rg.split, phase, lowPower, rg.seed, true, isAnti);
        }

        // 5. Subtle dark contrast cushion + golden fire backlight + molten-gold italic τ
        const cushion = paint.createRadialGradient(0, 0.02, 0.04, 0, 0.02, 0.50);
        cushion.addColorStop(0, 'rgba(26, 2, 15, 0.58)');
        cushion.addColorStop(1, 'rgba(26, 2, 15, 0)');
        paint.fillStyle = cushion;
        paint.beginPath();
        paint.arc(0, 0.02, 0.50, 0, TAU);
        paint.fill();

        paint.save();
        paint.globalCompositeOperation = 'lighter';
        const tauHalo = paint.createRadialGradient(0, 0.02, 0.02, 0, 0.02, 0.48);
        tauHalo.addColorStop(0, 'rgba(255, 185, 40, 0.62)');
        tauHalo.addColorStop(0.5, 'rgba(255, 95, 0, 0.22)');
        tauHalo.addColorStop(1, 'rgba(255, 50, 0, 0)');
        paint.fillStyle = tauHalo;
        paint.beginPath();
        paint.arc(0, 0.02, 0.48, 0, TAU);
        paint.fill();
        paint.restore();

        paint.save();
        paint.font = 'italic bold 1.0px Georgia, "Times New Roman", serif';
        paint.textAlign = 'center';
        paint.textBaseline = 'middle';
        paint.lineJoin = 'round';
        paint.lineCap = 'round';

        paint.strokeStyle = 'rgba(255, 102, 0, 0.62)';
        paint.lineWidth = 0.10;
        paint.strokeText('τ', -0.01, 0.03);

        paint.strokeStyle = 'rgba(255, 198, 58, 0.92)';
        paint.lineWidth = 0.038;
        paint.strokeText('τ', -0.01, 0.03);

        const tg = paint.createLinearGradient(0, -0.34, 0, 0.38);
        tg.addColorStop(0, '#ffffff');
        tg.addColorStop(0.52, '#fff4b8');
        tg.addColorStop(1, '#ffbe32');
        paint.fillStyle = tg;
        paint.fillText('τ', -0.01, 0.03);

        if (isAnti) {
            paint.strokeStyle = 'rgba(255, 140, 30, 0.85)';
            paint.lineWidth = 0.08;
            paint.beginPath();
            paint.moveTo(-0.22, -0.36);
            paint.lineTo(0.22, -0.36);
            paint.stroke();
            paint.strokeStyle = '#fff8d6';
            paint.lineWidth = 0.04;
            paint.beginPath();
            paint.moveTo(-0.22, -0.36);
            paint.lineTo(0.22, -0.36);
            paint.stroke();
        }
        paint.restore();

        return sprite;
    }

    function makeMuonFrame(phase, lowPower, isAnti = false) {
        const sprite = document.createElement('canvas');
        const size = lowPower ? 116 : 220;
        sprite.width = sprite.height = size;
        const paint = sprite.getContext('2d');
        const scale = size / (2 * MUON_EXTENT);
        paint.translate(size / 2, size / 2);
        paint.scale(scale, scale);

        // 1. Deep sapphire-cyan outer glow (feathered smoothly to zero) + glittering blue/pink stardust cloud
        const outer = paint.createRadialGradient(0, 0, 0.35, 0, 0, 1.48);
        outer.addColorStop(0, 'rgba(0, 170, 255, 0.38)');
        outer.addColorStop(0.42, 'rgba(30, 95, 240, 0.14)');
        outer.addColorStop(0.76, 'rgba(20, 45, 160, 0.03)');
        outer.addColorStop(1, 'rgba(10, 20, 90, 0)');
        paint.fillStyle = outer;
        paint.beginPath();
        paint.arc(0, 0, 1.48, 0, TAU);
        paint.fill();

        paint.save();
        paint.globalCompositeOperation = 'lighter';
        const dustCount = lowPower ? 22 : 46;
        for (let i = 0; i < dustCount; i++) {
            const a = hash(i, 1, 911) * TAU + phase * (i % 2 ? 0.12 : -0.12);
            const r = 0.94 + 0.48 * hash(i, 2, 911);
            const sx = Math.cos(a) * r, sy = Math.sin(a) * r;
            const twinkle = 0.45 + 0.55 * Math.sin(phase * 2 + i * 1.7);
            paint.fillStyle = i % 4 === 0 ? '#ff7ae0' : i % 3 === 0 ? '#ffffff' : '#58e8ff';
            paint.globalAlpha = 0.65 * twinkle;
            paint.beginPath();
            paint.arc(sx, sy, 0.014 + 0.014 * hash(i, 3, 911), 0, TAU);
            paint.fill();
        }
        paint.restore();

        // Diagonal sweeping pink-to-cyan elliptical rings (back halves)
        const muonRings = [
            { rx: 1.32, ry: 0.44, tilt: -0.44, colA: '#ff44c8', colB: '#38f0ff' },
            { rx: 1.26, ry: 0.52, tilt: 0.58, colA: '#2ee6ff', colB: '#b44cff' },
            { rx: 1.18, ry: 0.68, tilt: -1.08, colA: '#48a8ff', colB: '#ff58c8' },
        ];
        const drawMuonRingHalf = (rg, t0, t1, alpha) => {
            const steps = lowPower ? 26 : 44;
            const ct = Math.cos(rg.tilt), st = Math.sin(rg.tilt);
            paint.save();
            paint.globalCompositeOperation = 'lighter';
            paint.lineCap = 'round';
            const lg = paint.createLinearGradient(-rg.rx * ct, -rg.rx * st, rg.rx * ct, rg.rx * st);
            lg.addColorStop(0, rg.colA);
            lg.addColorStop(0.5, '#e8fcff');
            lg.addColorStop(1, rg.colB);
            paint.strokeStyle = lg;
            paint.globalAlpha = alpha;
            paint.lineWidth = 0.024;
            paint.beginPath();
            for (let i = 0; i <= steps; i++) {
                const t = t0 + (t1 - t0) * (i / steps);
                const wobble = 0.016 * Math.sin(t * 5 + phase * 2);
                const ex = (rg.rx + wobble) * Math.cos(t), ey = (rg.ry + wobble) * Math.sin(t);
                const x = ex * ct - ey * st, y = ex * st + ey * ct;
                if (i === 0) paint.moveTo(x, y); else paint.lineTo(x, y);
            }
            paint.stroke();
            paint.restore();
        };
        for (const rg of muonRings) drawMuonRingHalf(rg, Math.PI, TAU, 0.42);

        // 2. Dark cosmic-indigo spherical core base
        const R = 0.96;
        const sphereBase = paint.createRadialGradient(-0.15, -0.15, 0.05, 0, 0, R);
        sphereBase.addColorStop(0, '#230a38');
        sphereBase.addColorStop(0.62, '#0c0622');
        sphereBase.addColorStop(1, '#05081a');
        paint.fillStyle = sphereBase;
        paint.beginPath();
        paint.arc(0, 0, R, 0, TAU);
        paint.fill();

        // 3. Innermost fiery orange-gold -> hot-pink-crimson core flare (just beneath μ, matching muon.jpg!)
        paint.save();
        paint.beginPath();
        paint.arc(0, 0, R * 1.03, 0, TAU);
        paint.clip();
        paint.globalCompositeOperation = 'lighter';
        paint.lineCap = 'round';

        const coreFire = paint.createRadialGradient(0.02, 0.14, 0.02, 0, 0.06, 0.78);
        coreFire.addColorStop(0, 'rgba(255, 238, 175, 0.88)');
        coreFire.addColorStop(0.24, 'rgba(255, 132, 36, 0.72)');
        coreFire.addColorStop(0.54, 'rgba(255, 32, 128, 0.52)');
        coreFire.addColorStop(0.84, 'rgba(138, 24, 225, 0.24)');
        coreFire.addColorStop(1, 'rgba(30, 10, 120, 0)');
        paint.fillStyle = coreFire;
        paint.beginPath();
        paint.arc(0, 0.05, 0.82, 0, TAU);
        paint.fill();

        // Inner fiery orange-crimson & magenta crackling plasma filaments
        const innerStrands = lowPower ? 16 : 30;
        for (let i = 0; i < innerStrands; i++) {
            const a1 = hash(i, 1, 503) * TAU + 0.35 * Math.sin(phase + i);
            const a2 = a1 + 1.2 + hash(i, 2, 503) * 2.0;
            const r1 = 0.14 + 0.48 * hash(i, 3, 503);
            const r2 = 0.22 + 0.52 * hash(i, 4, 503);
            const mx = (Math.cos(a1) * r1 + Math.cos(a2) * r2) * 0.45 + 0.18 * Math.sin(phase * 2 + i);
            const my = (Math.sin(a1) * r1 + Math.sin(a2) * r2) * 0.45 + 0.08 + 0.16 * Math.cos(phase * 2 + i);
            paint.strokeStyle = i % 3 === 0 ? '#ffb53b' : i % 3 === 1 ? '#ff3468' : '#ff2eb8';
            paint.globalAlpha = 0.46;
            paint.lineWidth = i % 4 === 0 ? 0.024 : 0.015;
            paint.beginPath();
            paint.moveTo(Math.cos(a1) * r1, Math.sin(a1) * r1);
            paint.quadraticCurveTo(mx, my, Math.cos(a2) * r2, Math.sin(a2) * r2);
            paint.stroke();
        }

        // Mid-layer vivid neon magenta & electric violet spherical ribbons
        const midArcs = lowPower ? 14 : 26;
        for (let i = 0; i < midArcs; i++) {
            const tilt = hash(i, 1, 617) * Math.PI;
            const rx = 0.62 + 0.26 * hash(i, 2, 617);
            const ry = 0.20 + 0.36 * hash(i, 3, 617);
            const start = hash(i, 4, 617) * TAU + phase * (i % 2 ? 0.5 : -0.5);
            const span = 1.5 + 1.3 * hash(i, 5, 617);
            const ct = Math.cos(tilt), st = Math.sin(tilt);
            paint.strokeStyle = i % 2 === 0 ? '#ff38c4' : '#a644ff';
            paint.globalAlpha = 0.44;
            paint.lineWidth = 0.018;
            paint.beginPath();
            for (let s = 0; s <= 18; s++) {
                const t = start + span * (s / 18);
                const ex = rx * Math.cos(t), ey = ry * Math.sin(t);
                const x = ex * ct - ey * st, y = ex * st + ey * ct;
                if (s === 0) paint.moveTo(x, y); else paint.lineTo(x, y);
            }
            paint.stroke();
        }

        // Outer spherical cage of electric cyan & ice-blue plasma arcs (defining the glowing blue shell!)
        const cyanArcs = lowPower ? 22 : 42;
        for (let i = 0; i < cyanArcs; i++) {
            const tilt = (i / cyanArcs) * Math.PI + 0.2 * Math.sin(i * 2.3);
            const rx = 0.86 + 0.12 * hash(i, 1, 809);
            const ry = 0.30 + 0.66 * hash(i, 2, 809);
            const start = hash(i, 3, 809) * TAU + phase * (i % 2 === 0 ? 0.65 : -0.65);
            const span = 1.6 + 1.6 * hash(i, 4, 809);
            const ct = Math.cos(tilt), st = Math.sin(tilt);
            const hi = i % 5 === 0;
            paint.strokeStyle = hi ? '#d6fcff' : i % 2 === 0 ? '#00e1ff' : '#247bff';
            paint.globalAlpha = hi ? 0.68 : 0.44;
            paint.lineWidth = hi ? 0.024 : 0.016;
            paint.beginPath();
            for (let s = 0; s <= 22; s++) {
                const t = start + span * (s / 22);
                const ripple = 0.018 * Math.sin(t * 6 + phase * 2 + i);
                const ex = (rx + ripple) * Math.cos(t), ey = (ry + ripple) * Math.sin(t);
                const x = ex * ct - ey * st, y = ex * st + ey * ct;
                if (s === 0) paint.moveTo(x, y); else paint.lineTo(x, y);
            }
            paint.stroke();
        }
        paint.restore();

        // Crisp electric-cyan outer rim glow
        paint.save();
        paint.globalCompositeOperation = 'lighter';
        paint.strokeStyle = isAnti ? '#8cf8ff' : '#1ee4ff';
        paint.globalAlpha = 0.72;
        paint.lineWidth = 0.032;
        paint.beginPath();
        paint.arc(0, 0, R * 0.97, 0, TAU);
        paint.stroke();
        paint.restore();

        // 4. Front halves of the sweeping pink-cyan orbital arcs jutting past the sphere
        for (const rg of muonRings) drawMuonRingHalf(rg, 0, Math.PI, 0.78);

        // 5. Blazing white-pink italic μ in the center with warm orange-magenta core burst below
        paint.save();
        paint.globalCompositeOperation = 'lighter';
        const muUnder = paint.createRadialGradient(0.01, 0.22, 0.01, 0.01, 0.16, 0.36);
        muUnder.addColorStop(0, 'rgba(255, 240, 175, 0.72)');
        muUnder.addColorStop(0.45, 'rgba(255, 118, 42, 0.42)');
        muUnder.addColorStop(1, 'rgba(255, 36, 130, 0)');
        paint.fillStyle = muUnder;
        paint.beginPath();
        paint.arc(0.01, 0.16, 0.36, 0, TAU);
        paint.fill();

        const muGlow = paint.createRadialGradient(0, 0.0, 0.02, 0, 0.0, 0.46);
        muGlow.addColorStop(0, 'rgba(255, 200, 245, 0.52)');
        muGlow.addColorStop(0.55, 'rgba(255, 42, 160, 0.24)');
        muGlow.addColorStop(1, 'rgba(255, 42, 160, 0)');
        paint.fillStyle = muGlow;
        paint.beginPath();
        paint.arc(0, 0.0, 0.46, 0, TAU);
        paint.fill();
        paint.restore();

        paint.save();
        paint.font = 'italic bold 0.96px Georgia, "Times New Roman", serif';
        paint.textAlign = 'center';
        paint.textBaseline = 'middle';
        paint.lineJoin = 'round';
        paint.lineCap = 'round';

        paint.strokeStyle = 'rgba(255, 38, 155, 0.65)';
        paint.lineWidth = 0.095;
        paint.strokeText('μ', 0, -0.01);

        paint.strokeStyle = 'rgba(255, 185, 238, 0.88)';
        paint.lineWidth = 0.036;
        paint.strokeText('μ', 0, -0.01);

        paint.fillStyle = '#ffffff';
        paint.fillText('μ', 0, -0.01);

        if (isAnti) {
            paint.strokeStyle = 'rgba(56, 235, 255, 0.85)';
            paint.lineWidth = 0.08;
            paint.beginPath();
            paint.moveTo(-0.23, -0.40);
            paint.lineTo(0.23, -0.40);
            paint.stroke();
            paint.strokeStyle = '#ffffff';
            paint.lineWidth = 0.04;
            paint.beginPath();
            paint.moveTo(-0.23, -0.40);
            paint.lineTo(0.23, -0.40);
            paint.stroke();
        }
        paint.restore();

        return sprite;
    }

    function makeNeutrinoFrame(flavor, phase, lowPower, isAnti = false) {
        const pal = NEUTRINO_PALETTES[flavor] || NEUTRINO_PALETTES.e;
        const sprite = document.createElement('canvas');
        const size = lowPower ? 104 : 196;
        sprite.width = sprite.height = size;
        const paint = sprite.getContext('2d');
        const scale = size / (2 * NEUTRINO_EXTENT);
        paint.translate(size / 2, size / 2);
        paint.scale(scale, scale);

        // 1. Soft flavor-colored quantum halo (feathered smoothly to zero) + sparkling stardust
        const halo = paint.createRadialGradient(0, 0, 0.32, 0, 0, 1.56);
        halo.addColorStop(0, pal.glow);
        halo.addColorStop(0.45, pal.mid + '22');
        halo.addColorStop(0.78, pal.mid + '07');
        halo.addColorStop(1, pal.mid + '00');
        paint.fillStyle = halo;
        paint.beginPath();
        paint.arc(0, 0, 1.56, 0, TAU);
        paint.fill();

        paint.save();
        paint.globalCompositeOperation = 'lighter';
        const sparks = lowPower ? 18 : 36;
        for (let i = 0; i < sparks; i++) {
            const a = hash(i, 1, 313) * TAU + phase * (i % 2 ? 0.16 : -0.16);
            const r = 0.88 + 0.62 * hash(i, 2, 313);
            const tw = 0.4 + 0.6 * Math.sin(phase * 2 + i * 1.9);
            paint.fillStyle = i % 4 === 0 ? pal.accent : i % 3 === 0 ? '#ffffff' : pal.bright;
            paint.globalAlpha = 0.68 * tw;
            paint.beginPath();
            paint.arc(Math.cos(a) * r, Math.sin(a) * r, 0.017 + 0.015 * hash(i, 3, 313), 0, TAU);
            paint.fill();
        }
        paint.restore();

        // Outer swirling quantum wave-orbit loops (matching the sweeping glowing loops around each orb in neutrinos.jpg)
        const loops = [
            { rx: 1.44, ry: 0.56, tilt: -0.54, seed: 0.8 },
            { rx: 1.38, ry: 0.64, tilt: 0.64, seed: 2.7 },
            { rx: 1.48, ry: 0.42, tilt: 0.08, seed: 4.5 },
        ];
        const drawWaveLoopHalf = (lp, t0, t1, alpha) => {
            const steps = lowPower ? 26 : 44;
            const ct = Math.cos(lp.tilt), st = Math.sin(lp.tilt);
            paint.save();
            paint.globalCompositeOperation = 'lighter';
            paint.lineCap = 'round';
            for (let pass = 0; pass < 2; pass++) {
                paint.strokeStyle = pass === 0 ? pal.mid : pal.core;
                paint.globalAlpha = alpha * (pass === 0 ? 0.48 : 0.82);
                paint.lineWidth = pass === 0 ? 0.065 : 0.022;
                paint.beginPath();
                for (let i = 0; i <= steps; i++) {
                    const t = t0 + (t1 - t0) * (i / steps);
                    const wave = 0.055 * Math.sin(t * 3 + phase + lp.seed) + 0.022 * Math.cos(t * 7 - phase * 2);
                    const ex = (lp.rx + wave) * Math.cos(t);
                    const ey = (lp.ry + wave * 0.65) * Math.sin(t);
                    const x = ex * ct - ey * st, y = ex * st + ey * ct;
                    if (i === 0) paint.moveTo(x, y); else paint.lineTo(x, y);
                }
                paint.stroke();
            }
            paint.restore();
        };
        for (const lp of loops) drawWaveLoopHalf(lp, Math.PI, TAU, 0.52);

        // 2. Dark translucent flavor-tinted sphere interior so white ν_e / ν_μ / ν_τ stays crystal clear
        const R = 0.90;
        const coreBase = paint.createRadialGradient(0, 0, 0.08, 0, 0, R);
        coreBase.addColorStop(0, pal.darkCore);
        coreBase.addColorStop(0.68, pal.deep);
        coreBase.addColorStop(1, pal.mid + 'cc');
        paint.fillStyle = coreBase;
        paint.beginPath();
        paint.arc(0, 0, R, 0, TAU);
        paint.fill();

        // 3. Swirling luminous plasma-filament shell inside the sphere
        paint.save();
        paint.beginPath();
        paint.arc(0, 0, R * 1.02, 0, TAU);
        paint.clip();
        paint.globalCompositeOperation = 'lighter';
        paint.lineCap = 'round';
        const arcs = lowPower ? 18 : 34;
        for (let i = 0; i < arcs; i++) {
            const tilt = (i / arcs) * Math.PI + 0.25 * Math.cos(i * 1.9);
            const rx = 0.72 + 0.18 * hash(i, 1, 419);
            const ry = 0.34 + 0.54 * hash(i, 2, 419);
            const start = hash(i, 3, 419) * TAU + phase * (i % 2 ? 0.7 : -0.7);
            const span = 1.5 + 1.5 * hash(i, 4, 419);
            const ct = Math.cos(tilt), st = Math.sin(tilt);
            const hi = i % 4 === 0;
            paint.strokeStyle = hi ? pal.core : i % 2 === 0 ? pal.bright : pal.mid;
            paint.globalAlpha = hi ? 0.65 : 0.40;
            paint.lineWidth = hi ? 0.028 : 0.018;
            paint.beginPath();
            for (let s = 0; s <= 18; s++) {
                const t = start + span * (s / 18);
                const ex = rx * Math.cos(t), ey = ry * Math.sin(t);
                const x = ex * ct - ey * st, y = ex * st + ey * ct;
                if (s === 0) paint.moveTo(x, y); else paint.lineTo(x, y);
            }
            paint.stroke();
        }
        paint.restore();

        // Bright glowing shell rim + front wave-orbit loops
        paint.save();
        paint.globalCompositeOperation = 'lighter';
        paint.strokeStyle = pal.bright;
        paint.globalAlpha = 0.82;
        paint.lineWidth = 0.038;
        paint.beginPath();
        paint.arc(0, 0, R * 0.97, 0, TAU);
        paint.stroke();
        paint.restore();

        for (const lp of loops) drawWaveLoopHalf(lp, 0, Math.PI, 0.88);

        // 4. Crisp bold white ν + lowered subscript (e, μ, or τ) in the center (matching neutrinos.jpg)
        const darkRead = paint.createRadialGradient(0, 0.02, 0.04, 0, 0.02, 0.56);
        darkRead.addColorStop(0, 'rgba(4, 6, 18, 0.58)');
        darkRead.addColorStop(1, 'rgba(4, 6, 18, 0)');
        paint.fillStyle = darkRead;
        paint.beginPath();
        paint.arc(0, 0.02, 0.56, 0, TAU);
        paint.fill();

        paint.save();
        paint.textAlign = 'center';
        paint.textBaseline = 'middle';
        paint.lineJoin = 'round';
        paint.lineCap = 'round';

        // Main bold 'ν'
        paint.font = 'bold 0.78px system-ui, "Segoe UI", sans-serif';
        paint.strokeStyle = pal.mid;
        paint.lineWidth = 0.11;
        paint.strokeText('ν', -0.13, -0.02);
        paint.fillStyle = '#ffffff';
        paint.fillText('ν', -0.13, -0.02);

        // Lowered subscript ('e', 'μ', or 'τ')
        paint.font = `${pal.sub === 'e' ? 'bold' : 'italic bold'} 0.50px ${pal.sub === 'e' ? 'system-ui, sans-serif' : 'Georgia, serif'}`;
        paint.lineWidth = 0.09;
        paint.strokeText(pal.sub, 0.23, 0.20);
        paint.fillText(pal.sub, 0.23, 0.20);

        if (isAnti) {
            paint.strokeStyle = pal.mid;
            paint.lineWidth = 0.085;
            paint.beginPath();
            paint.moveTo(-0.34, -0.39);
            paint.lineTo(0.28, -0.39);
            paint.stroke();
            paint.strokeStyle = '#ffffff';
            paint.lineWidth = 0.044;
            paint.beginPath();
            paint.moveTo(-0.34, -0.39);
            paint.lineTo(0.28, -0.39);
            paint.stroke();
        }
        paint.restore();

        return sprite;
    }

    // Intertwined double-helix oscillation wave wake ("PARTICLES CHANGE IDENTITY!")
    function drawNeutrinoWake(ctx, x, y, r, vx, vy, flavor, time, lowPower) {
        const speed = Math.hypot(vx, vy);
        if (speed < 3) return;
        const pal = NEUTRINO_PALETTES[flavor] || NEUTRINO_PALETTES.e;
        const length = Math.min(r * 7.5, r * 3.6 + speed * 0.38);
        const amp = r * 0.68;
        const phase = time / 140 + x * 0.01 + y * 0.01;
        const steps = lowPower ? 20 : 36;

        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(Math.atan2(vy, vx));
        ctx.globalCompositeOperation = 'lighter';
        const baseAlpha = Math.min(0.94, (speed - 3) / 22);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        // Central luminous identity-oscillation core beam
        const beam = ctx.createLinearGradient(-r * 0.45, 0, -length, 0);
        beam.addColorStop(0, '#ffffffd8');
        beam.addColorStop(0.28, pal.wake[0] + '98');
        beam.addColorStop(0.65, pal.wake[1] + '44');
        beam.addColorStop(1, pal.wake[2] + '00');
        ctx.globalAlpha = baseAlpha * 0.72;
        ctx.strokeStyle = beam;
        ctx.lineWidth = r * 0.16;
        ctx.beginPath();
        ctx.moveTo(-r * 0.48, 0);
        ctx.lineTo(-length * 0.92, 0);
        ctx.stroke();

        // Two opposite-phase intertwined sine-wave helix ribbons shifting across all 3 neutrino colors
        const glowGrad = ctx.createLinearGradient(-r * 0.45, 0, -length, 0);
        glowGrad.addColorStop(0, pal.wake[0]);
        glowGrad.addColorStop(0.46, pal.wake[1]);
        glowGrad.addColorStop(0.86, pal.wake[2] + '88');
        glowGrad.addColorStop(1, pal.wake[2] + '00');

        const coreGrad = ctx.createLinearGradient(-r * 0.45, 0, -length, 0);
        coreGrad.addColorStop(0, '#ffffff');
        coreGrad.addColorStop(0.35, pal.core);
        coreGrad.addColorStop(0.75, pal.wake[1] + 'cc');
        coreGrad.addColorStop(1, pal.wake[2] + '00');

        for (const sign of [-1, 1]) {
            const traceHelix = () => {
                ctx.beginPath();
                for (let i = 0; i <= steps; i++) {
                    const u = i / steps;
                    const wx = -r * 0.48 - (length - r * 0.48) * u;
                    const env = Math.sin(Math.min(1, u * 1.32) * Math.PI * 0.86) * (1 - u * 0.36);
                    const wy = sign * amp * env * Math.sin(u * Math.PI * 3.0 - phase);
                    if (i === 0) ctx.moveTo(wx, wy); else ctx.lineTo(wx, wy);
                }
            };
            // Soft outer neon ribbon glow
            ctx.globalAlpha = baseAlpha * 0.42;
            ctx.strokeStyle = glowGrad;
            ctx.lineWidth = r * 0.21;
            traceHelix();
            ctx.stroke();

            // Crisp razor-thin luminous inner filament
            ctx.globalAlpha = baseAlpha * (sign === 1 ? 0.92 : 0.78);
            ctx.strokeStyle = coreGrad;
            ctx.lineWidth = r * 0.062;
            traceHelix();
            ctx.stroke();
        }

        // Sparkling quantum stardust flecks inside the oscillation helix
        const dustN = lowPower ? 5 : 11;
        for (let k = 0; k < dustN; k++) {
            const u = ((k / dustN) + (time / 1100)) % 1;
            const wx = -r * 0.55 - (length - r * 0.65) * u;
            const wy = (hash(k, 3, 211) - 0.5) * amp * 1.35 * (1 - u * 0.45);
            ctx.globalAlpha = baseAlpha * (1 - u) * 0.75;
            ctx.fillStyle = k % 3 === 0 ? '#ffffff' : k % 2 === 0 ? pal.wake[0] : pal.wake[1];
            ctx.beginPath();
            ctx.arc(wx, wy, Math.max(0.7, r * 0.042 * (1 - u * 0.4)), 0, TAU);
            ctx.fill();
        }
        ctx.restore();
    }

    // =====================================================================
    // Omierion: 3D translucent cyan faceted crystal dodecahedron with 60
    // chrome magnetic spheres (3 clustered at each of the 20 3-way vertices)
    // matching the faceted turquoise magnetic pentagon-tile ball reference.
    // =====================================================================
    const OMIERION_EXTENT = 1.22;
    const OM_GEOM = (() => {
        const phi = (1 + Math.sqrt(5)) / 2;
        const invPhi = 1 / phi;
        const invR = 1 / Math.sqrt(3);
        const rawVerts = [];
        for (const sx of [-1, 1]) {
            for (const sy of [-1, 1]) {
                for (const sz of [-1, 1]) rawVerts.push([sx * invR, sy * invR, sz * invR]);
            }
        }
        for (const s1 of [-1, 1]) {
            for (const s2 of [-1, 1]) {
                rawVerts.push([0, s1 * phi * invR, s2 * invPhi * invR]);
                rawVerts.push([s1 * invPhi * invR, 0, s2 * phi * invR]);
                rawVerts.push([s1 * phi * invR, s2 * invPhi * invR, 0]);
            }
        }
        const rawNormals = [];
        const nLen = Math.hypot(1, phi);
        for (const s1 of [-1, 1]) {
            for (const s2 of [-1, 1]) {
                rawNormals.push([0, s1 / nLen, (s2 * phi) / nLen]);
                rawNormals.push([s1 / nLen, (s2 * phi) / nLen, 0]);
                rawNormals.push([(s1 * phi) / nLen, 0, s2 / nLen]);
            }
        }
        const vAdd = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
        const vSub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
        const vScale = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
        const vLerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
        const vDot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
        const vCross = (a, b) => [
            a[1] * b[2] - a[2] * b[1],
            a[2] * b[0] - a[0] * b[2],
            a[0] * b[1] - a[1] * b[0],
        ];
        const vNorm = (a) => {
            const l = Math.hypot(a[0], a[1], a[2]) || 1;
            return [a[0] / l, a[1] / l, a[2] / l];
        };

        const faces = rawNormals.map((n) => {
            const scored = rawVerts
                .map((v, idx) => ({ v, idx, d: vDot(v, n) }))
                .sort((a, b) => b.d - a.d)
                .slice(0, 5);
            const c = scored.reduce((acc, it) => vAdd(acc, vScale(it.v, 0.2)), [0, 0, 0]);
            const ref = Math.abs(n[0]) < 0.8 ? [1, 0, 0] : [0, 1, 0];
            const t1 = vNorm(vCross(ref, n));
            const t2 = vCross(n, t1);
            const verts = scored
                .map(it => {
                    const rel = vSub(it.v, c);
                    return { v: it.v, ang: Math.atan2(vDot(rel, t2), vDot(rel, t1)) };
                })
                .sort((a, b) => a.ang - b.ang)
                .map(it => it.v);

            // Sculpted pentagonal tile geometry matching the turquoise magnetic ball
            const outer = verts.map(v => vLerp(c, v, 0.962));
            const frameIn = verts.map(v => vAdd(vLerp(c, v, 0.675), vScale(n, 0.030)));
            const sockets = verts.map(v => vAdd(vLerp(c, v, 0.806), vScale(n, 0.026)));
            const midOuter = [];
            for (let i = 0; i < 5; i++) {
                const m = vLerp(frameIn[i], frameIn[(i + 1) % 5], 0.5);
                midOuter.push(vAdd(m, vScale(n, 0.014)));
            }
            const crown = verts.map(v => vAdd(vLerp(c, v, 0.375), vScale(n, 0.094)));
            const innerStar = [];
            for (let i = 0; i < 5; i++) {
                const m = vLerp(verts[i], verts[(i + 1) % 5], 0.5);
                innerStar.push(vAdd(vLerp(c, m, 0.185), vScale(n, 0.064)));
            }
            const apex = vAdd(c, vScale(n, 0.082));

            // Pre-build 3D jewel triangles (CCW from outside -> outward normal)
            const facets = [];
            const pushTri = (a, b, d, tier) => {
                let fn = vNorm(vCross(vSub(b, a), vSub(d, a)));
                if (vDot(fn, n) < 0) fn = vScale(fn, -1);
                facets.push({ pts: [a, b, d], fn, tier });
            };
            for (let i = 0; i < 5; i++) {
                const ni = (i + 1) % 5;
                // Frame bevel strip (outer tile edge -> inner frame ridge)
                pushTri(outer[i], outer[ni], frameIn[ni], 0);
                pushTri(outer[i], frameIn[ni], frameIn[i], 0);
                // Stepped outer crystal pyramid facets (3 triangles per side)
                pushTri(frameIn[i], midOuter[i], crown[i], 1);
                pushTri(midOuter[i], frameIn[ni], crown[ni], 1);
                pushTri(midOuter[i], crown[ni], crown[i], 2);
                // Inner rotated star-pentagon jewel dish
                pushTri(crown[i], crown[ni], innerStar[i], 2);
                pushTri(crown[ni], innerStar[ni], innerStar[i], 1);
                pushTri(innerStar[i], innerStar[ni], apex, 3);
            }
            return { n, c, verts, outer, frameIn, sockets, crown, innerStar, facets };
        });
        return { faces, verts: rawVerts };
    })();

    function makeOmierionFrame(phase, lowPower) {
        const sprite = document.createElement('canvas');
        const size = lowPower ? 184 : 304;
        sprite.width = sprite.height = size;
        const paint = sprite.getContext('2d');
        const scaleR = size / (2 * OMIERION_EXTENT);
        paint.translate(size / 2, size / 2);
        paint.scale(scaleR, scaleR);

        // Seamless 2π-periodic 3D tumbling rotation
        const ay = phase;
        const ax = 0.46 + 0.24 * Math.sin(phase);
        const az = 0.24 * Math.cos(phase);
        const cy = Math.cos(ay), sy = Math.sin(ay);
        const cx = Math.cos(ax), sx = Math.sin(ax);
        const cz = Math.cos(az), sz = Math.sin(az);

        const rot3 = (p) => {
            // Y -> X -> Z
            const x1 = p[0] * cy + p[2] * sy;
            const y1 = p[1];
            const z1 = -p[0] * sy + p[2] * cy;
            const x2 = x1;
            const y2 = y1 * cx - z1 * sx;
            const z2 = y1 * sx + z1 * cx;
            return [
                x2 * cz - y2 * sz,
                x2 * sz + y2 * cz,
                z2,
            ];
        };
        const proj = (p3) => {
            const k = 3.45 / (3.45 - p3[2]);
            return [p3[0] * k, p3[1] * k, p3[2], k];
        };

        // Key light (top-left-front) + cool cyan internal rim light (bottom-right)
        const L1 = [-0.46, -0.55, 0.697];
        const L2 = [0.54, 0.42, 0.729];
        const H1 = [-0.264, -0.315, 0.912]; // normalized(L1 + [0,0,1])

        // 1. Subtle turquoise crystal aura around the ball
        const aura = paint.createRadialGradient(0, 0, 0.62, 0, 0, OMIERION_EXTENT);
        aura.addColorStop(0, 'rgba(12, 225, 245, 0.34)');
        aura.addColorStop(0.55, 'rgba(6, 175, 208, 0.14)');
        aura.addColorStop(1, 'rgba(0, 140, 180, 0)');
        paint.fillStyle = aura;
        paint.beginPath();
        paint.arc(0, 0, OMIERION_EXTENT, 0, TAU);
        paint.fill();

        // 2. Deep translucent teal-cyan core interior
        const coreGrad = paint.createRadialGradient(-0.22, -0.26, 0.06, 0, 0, 0.98);
        coreGrad.addColorStop(0, '#3cf4ff');
        coreGrad.addColorStop(0.35, '#079fb8');
        coreGrad.addColorStop(0.75, '#035268');
        coreGrad.addColorStop(1, '#012432');
        paint.fillStyle = coreGrad;
        paint.beginPath();
        paint.arc(0, 0, 0.945, 0, TAU);
        paint.fill();

        // Transform all 12 faces and sort back-to-front by Z
        const xFaces = OM_GEOM.faces.map((f) => {
            const c3 = rot3(f.c);
            const n3 = rot3(f.n);
            return {
                f,
                z: c3[2],
                n3,
                outerP: f.outer.map(v => proj(rot3(v))),
                frameP: f.frameIn.map(v => proj(rot3(v))),
                crownP: f.crown.map(v => proj(rot3(v))),
                starP: f.innerStar.map(v => proj(rot3(v))),
                socketsP: f.sockets.map(v => proj(rot3(v))),
            };
        }).sort((a, b) => a.z - b.z);

        const tracePoly = (pts) => {
            paint.beginPath();
            for (let i = 0; i < pts.length; i++) {
                if (i === 0) paint.moveTo(pts[i][0], pts[i][1]);
                else paint.lineTo(pts[i][0], pts[i][1]);
            }
            paint.closePath();
        };

        const drawChromeMagnet = (sp, alpha) => {
            const [bx, by, bz, bk] = sp;
            const sr = 0.067 * bk;
            const sockR = 0.090 * bk;
            paint.save();
            paint.globalAlpha = alpha;
            // Molded translucent turquoise socket pocket around the magnet ball
            paint.fillStyle = 'rgba(1, 44, 58, 0.62)';
            paint.beginPath();
            paint.arc(bx, by, sockR, 0, TAU);
            paint.fill();
            paint.strokeStyle = 'rgba(130, 250, 255, 0.45)';
            paint.lineWidth = 0.011 * bk;
            paint.stroke();

            // 3D metallic silver/chrome ball bearing with dark reflection & white glint
            const mg = paint.createRadialGradient(
                bx - sr * 0.34, by - sr * 0.36, sr * 0.06,
                bx, by, sr
            );
            mg.addColorStop(0, '#ffffff');
            mg.addColorStop(0.24, '#e9eff5');
            mg.addColorStop(0.54, '#8d9ba8');
            mg.addColorStop(0.80, '#2a3540');
            mg.addColorStop(1, '#5cd6e8'); // cyan bounce-light reflection from crystal socket!
            paint.fillStyle = mg;
            paint.beginPath();
            paint.arc(bx, by, sr, 0, TAU);
            paint.fill();

            // Crisp specular pinpoint on the silver sphere
            paint.fillStyle = 'rgba(255, 255, 255, 0.92)';
            paint.beginPath();
            paint.arc(bx - sr * 0.32, by - sr * 0.34, sr * 0.23, 0, TAU);
            paint.fill();
            paint.restore();
        };

        // 3. Refracted back-facing tiles seen dimly through the translucent crystal interior
        for (const xf of xFaces) {
            if (xf.n3[2] > 0.02) continue;
            paint.save();
            tracePoly(xf.outerP);
            paint.fillStyle = 'rgba(8, 178, 204, 0.18)';
            paint.fill();
            paint.strokeStyle = 'rgba(110, 245, 255, 0.19)';
            paint.lineWidth = 0.014;
            paint.stroke();
            tracePoly(xf.crownP);
            paint.strokeStyle = 'rgba(160, 252, 255, 0.15)';
            paint.lineWidth = 0.010;
            paint.stroke();
            paint.restore();
            if (!lowPower) {
                for (const sp of xf.socketsP) drawChromeMagnet(sp, 0.22);
            }
        }

        // Internal luminous aqua refraction glow between back and front crystal shells
        paint.save();
        paint.globalCompositeOperation = 'lighter';
        const caustic = paint.createRadialGradient(-0.14, -0.18, 0.02, 0, 0, 0.78);
        caustic.addColorStop(0, 'rgba(165, 255, 255, 0.36)');
        caustic.addColorStop(0.5, 'rgba(18, 220, 242, 0.18)');
        caustic.addColorStop(1, 'rgba(0, 160, 195, 0)');
        paint.fillStyle = caustic;
        paint.beginPath();
        paint.arc(0, 0, 0.80, 0, TAU);
        paint.fill();
        paint.restore();

        // 4. Front-facing translucent faceted crystal tiles + 3-way corner silver magnets
        paint.lineJoin = 'round';
        for (const xf of xFaces) {
            if (xf.n3[2] <= -0.16) continue;
            const edgeFade = clamp((xf.n3[2] + 0.16) / 0.26);

            // Base dark-teal seam backing & translucent cyan tile body
            paint.save();
            paint.globalAlpha = edgeFade;
            tracePoly(xf.outerP);
            paint.fillStyle = 'rgba(3, 88, 110, 0.56)';
            paint.fill();
            paint.strokeStyle = 'rgba(1, 34, 46, 0.88)';
            paint.lineWidth = 0.022;
            paint.stroke();

            // Render every 3D jewel triangle facet with true Blinn-Phong crystal shading
            for (const tri of xf.f.facets) {
                const fn = rot3(tri.fn);
                const p0 = proj(rot3(tri.pts[0]));
                const p1 = proj(rot3(tri.pts[1]));
                const p2 = proj(rot3(tri.pts[2]));
                const diff1 = Math.max(0, fn[0] * L1[0] + fn[1] * L1[1] + fn[2] * L1[2]);
                const diff2 = Math.max(0, fn[0] * L2[0] + fn[1] * L2[1] + fn[2] * L2[2]);
                const specDot = Math.max(0, fn[0] * H1[0] + fn[1] * H1[1] + fn[2] * H1[2]);
                const spec = Math.pow(specDot, 24);
                const fresnel = Math.pow(1 - Math.max(0, fn[2]), 2.2);

                const lit = clamp(0.18 + diff1 * 0.68 + diff2 * 0.24 + (tri.tier === 2 ? 0.07 : 0));
                const rCol = Math.round(clamp(mix(2, 58, lit) + spec * 215 + fresnel * 28 * 0.01) * 1);
                const gCol = Math.round(Math.min(255, mix(66, 224, lit) + spec * 165 + fresnel * 35));
                const bCol = Math.round(Math.min(255, mix(88, 242, lit) + spec * 140 + fresnel * 42));
                const alpha = clamp(0.54 + spec * 0.38 + fresnel * 0.18);

                paint.beginPath();
                paint.moveTo(p0[0], p0[1]);
                paint.lineTo(p1[0], p1[1]);
                paint.lineTo(p2[0], p2[1]);
                paint.closePath();
                paint.fillStyle = `rgba(${Math.min(255, rCol)}, ${gCol}, ${bCol}, ${alpha.toFixed(3)})`;
                paint.fill();
                if (!lowPower || tri.tier >= 2) {
                    paint.strokeStyle = spec > 0.28
                        ? `rgba(230, 255, 255, ${(0.32 + spec * 0.52).toFixed(3)})`
                        : 'rgba(95, 238, 252, 0.22)';
                    paint.lineWidth = 0.0075;
                    paint.stroke();
                }
            }

            // Crisp jewel ridge outlines (outer tile bevel, inner frame, raised pentagon crown, center star)
            tracePoly(xf.outerP);
            paint.strokeStyle = 'rgba(135, 250, 255, 0.62)';
            paint.lineWidth = 0.011;
            paint.stroke();

            tracePoly(xf.frameP);
            paint.strokeStyle = 'rgba(165, 252, 255, 0.48)';
            paint.lineWidth = 0.009;
            paint.stroke();

            tracePoly(xf.crownP);
            paint.strokeStyle = 'rgba(220, 255, 255, 0.72)';
            paint.lineWidth = 0.011;
            paint.stroke();

            tracePoly(xf.starP);
            paint.strokeStyle = 'rgba(185, 255, 255, 0.52)';
            paint.lineWidth = 0.008;
            paint.stroke();
            paint.restore();

            // Draw the 5 silver/chrome magnetic spheres in the corners of this tile (sorted by Z)
            const sortedBalls = xf.socketsP.slice().sort((a, b) => a[2] - b[2]);
            for (const sp of sortedBalls) drawChromeMagnet(sp, edgeFade);
        }

        return sprite;
    }

    // =========================================================================
    // Jarion: translucent magenta-and-clear hourglass liquid-motion capsule
    // lying strictly on its side (poles along ±X). Matches the reference design:
    //   - Rounded glossy berry/magenta translucent dome caps at both poles
    //   - Clear curved acrylic hourglass waist showing internal liquid refraction
    //   - Central magenta rod/spindle axis running pole to pole
    //   - Horizontal/helical pink flange discs & tiny bubbles inside the waist
    //   - Crisp seam collars where the pink domes meet the flared waist
    // =========================================================================
    const JARION_EXTENT = 1.34;
    const JARION_POLE_OFFSET = 1.12;

    function traceJarionOuter(paint, collarX, tipX, collarY, waistY) {
        // Closed hourglass + twin rounded dome silhouette oriented horizontally (±X poles)
        paint.beginPath();
        paint.moveTo(-tipX, 0);
        // Left dome (top half)
        paint.bezierCurveTo(-tipX, -collarY * 0.62, -collarX - 0.16, -collarY * 0.98, -collarX, -collarY);
        // Upper concave hourglass waist
        paint.bezierCurveTo(-collarX * 0.42, -waistY * 0.88, collarX * 0.42, -waistY * 0.88, collarX, -collarY);
        // Right dome (top half)
        paint.bezierCurveTo(collarX + 0.16, -collarY * 0.98, tipX, -collarY * 0.62, tipX, 0);
        // Right dome (bottom half)
        paint.bezierCurveTo(tipX, collarY * 0.62, collarX + 0.16, collarY * 0.98, collarX, collarY);
        // Lower concave hourglass waist
        paint.bezierCurveTo(collarX * 0.42, waistY * 0.88, -collarX * 0.42, waistY * 0.88, -collarX, collarY);
        // Left dome (bottom half)
        paint.bezierCurveTo(-collarX - 0.16, collarY * 0.98, -tipX, collarY * 0.62, -tipX, 0);
        paint.closePath();
    }

    function traceJarionDome(paint, sign, collarX, tipX, collarY) {
        const cx = sign * collarX;
        const tx = sign * tipX;
        paint.beginPath();
        paint.moveTo(cx, -collarY);
        paint.bezierCurveTo(cx + sign * 0.16, -collarY * 0.98, tx, -collarY * 0.62, tx, 0);
        paint.bezierCurveTo(tx, collarY * 0.62, cx + sign * 0.16, collarY * 0.98, cx, collarY);
        // Subtle inward curve along the collar interface for 3D cylindrical volume
        paint.quadraticCurveTo(cx - sign * 0.08, 0, cx, -collarY);
        paint.closePath();
    }

    function traceJarionWaist(paint, collarX, collarY, waistY) {
        paint.beginPath();
        paint.moveTo(-collarX, -collarY);
        paint.bezierCurveTo(-collarX * 0.42, -waistY * 0.88, collarX * 0.42, -waistY * 0.88, collarX, -collarY);
        paint.quadraticCurveTo(collarX - 0.08, 0, collarX, collarY);
        paint.bezierCurveTo(collarX * 0.42, waistY * 0.88, -collarX * 0.42, waistY * 0.88, -collarX, collarY);
        paint.quadraticCurveTo(-collarX + 0.08, 0, -collarX, -collarY);
        paint.closePath();
    }

    function makeJarionFrame(phase, lowPower) {
        const sprite = document.createElement('canvas');
        const size = lowPower ? 184 : 304;
        sprite.width = sprite.height = size;
        const paint = sprite.getContext('2d');
        const scaleR = size / (2 * JARION_EXTENT);
        paint.translate(size / 2, size / 2);
        paint.scale(scaleR, scaleR);

        const collarX = 0.62;
        const tipX = JARION_POLE_OFFSET;
        const collarY = 0.50;
        const waistY = 0.34;
        const shimmer = Math.sin(phase);
        const shimmer2 = Math.cos(phase);

        // 0. Soft magenta-violet gravitational glow behind the horizontal hourglass
        const aura = paint.createRadialGradient(0, 0, 0.25, 0, 0, JARION_EXTENT);
        aura.addColorStop(0, 'rgba(255, 90, 178, 0.34)');
        aura.addColorStop(0.55, 'rgba(186, 48, 165, 0.16)');
        aura.addColorStop(0.84, 'rgba(130, 56, 235, 0.07)');
        aura.addColorStop(1, 'rgba(130, 56, 235, 0)');
        paint.fillStyle = aura;
        paint.beginPath();
        paint.arc(0, 0, JARION_EXTENT, 0, TAU);
        paint.fill();

        // 1. Subtle polar lens glow right at the left and right pole tips (never the middle!)
        for (const sign of [-1, 1]) {
            const pg = paint.createRadialGradient(sign * (tipX - 0.02), 0, 0.01, sign * (tipX + 0.02), 0, 0.34);
            pg.addColorStop(0, 'rgba(255, 220, 248, 0.72)');
            pg.addColorStop(0.35, 'rgba(218, 110, 255, 0.36)');
            pg.addColorStop(1, 'rgba(145, 70, 255, 0)');
            paint.fillStyle = pg;
            paint.beginPath();
            paint.arc(sign * (tipX + 0.01), 0, 0.34, 0, TAU);
            paint.fill();
        }

        // 2. Clear curved hourglass waist base (glassy transparent acrylic)
        paint.save();
        traceJarionWaist(paint, collarX, collarY, waistY);
        const waistGrad = paint.createLinearGradient(0, -collarY, 0, collarY);
        waistGrad.addColorStop(0, 'rgba(255, 226, 242, 0.48)');
        waistGrad.addColorStop(0.18, 'rgba(245, 240, 255, 0.18)');
        waistGrad.addColorStop(0.50, 'rgba(220, 232, 255, 0.10)');
        waistGrad.addColorStop(0.80, 'rgba(255, 198, 232, 0.16)');
        waistGrad.addColorStop(1, 'rgba(165, 28, 98, 0.46)');
        paint.fillStyle = waistGrad;
        paint.fill();
        paint.clip();

        // Subtle refractive inner curves showing clear liquid lens thickness at the waist sides
        const innerRefractTop = paint.createLinearGradient(0, -collarY, 0, -waistY * 0.25);
        innerRefractTop.addColorStop(0, 'rgba(255, 255, 255, 0.42)');
        innerRefractTop.addColorStop(0.6, 'rgba(255, 200, 236, 0.14)');
        innerRefractTop.addColorStop(1, 'rgba(255, 255, 255, 0)');
        paint.fillStyle = innerRefractTop;
        paint.fillRect(-collarX - 0.05, -collarY, (collarX + 0.05) * 2, collarY * 0.72);

        // Refracted berry-pink bounce along lower glass wall
        const innerRefractBot = paint.createLinearGradient(0, waistY * 0.25, 0, collarY);
        innerRefractBot.addColorStop(0, 'rgba(190, 20, 100, 0)');
        innerRefractBot.addColorStop(1, 'rgba(195, 22, 108, 0.34)');
        paint.fillStyle = innerRefractBot;
        paint.fillRect(-collarX - 0.05, waistY * 0.22, (collarX + 0.05) * 2, collarY * 0.8);

        // Back halves of the magenta helical flange discs inside the clear chamber
        const flangeXs = [-0.46, -0.22, 0.02, 0.26, 0.48];
        for (let i = 0; i < flangeXs.length; i++) {
            const fx = flangeXs[i] + 0.025 * Math.sin(phase + i * 1.15);
            const t = Math.abs(fx) / collarX;
            const halfW = (waistY * 0.72 + (collarY - waistY) * 0.42 * t * t) * 0.94;
            const tilt = 0.055 * (i % 2 === 0 ? 1 : -1) + 0.015 * shimmer;
            paint.strokeStyle = 'rgba(148, 8, 72, 0.78)';
            paint.lineWidth = 0.042;
            paint.beginPath();
            paint.ellipse(fx, 0, 0.058, halfW, tilt, Math.PI * 0.5, Math.PI * 1.5);
            paint.stroke();
        }

        // Central magenta spindle rod running straight through the waist pole-to-pole
        const rodH = 0.092;
        const rodGrad = paint.createLinearGradient(0, -rodH, 0, rodH);
        rodGrad.addColorStop(0, '#5a0228');
        rodGrad.addColorStop(0.26, '#e61a7d');
        rodGrad.addColorStop(0.45, '#ff8fd0');
        rodGrad.addColorStop(0.62, '#c80f68');
        rodGrad.addColorStop(1, '#4b0122');
        paint.fillStyle = rodGrad;
        paint.fillRect(-collarX - 0.04, -rodH, (collarX + 0.04) * 2, rodH * 2);

        // Inner glossy rod collar beads (like the molded segments in the photo!)
        for (const bx of [-0.36, -0.09, 0.14, 0.39]) {
            paint.fillStyle = 'rgba(255, 165, 218, 0.45)';
            paint.fillRect(bx - 0.022, -rodH * 1.28, 0.044, rodH * 2.56);
            paint.strokeStyle = 'rgba(130, 6, 62, 0.65)';
            paint.lineWidth = 0.018;
            paint.strokeRect(bx - 0.022, -rodH * 1.28, 0.044, rodH * 2.56);
        }

        // Front halves of the pink helical discs/flanges wrapping in front of the central rod
        for (let i = 0; i < flangeXs.length; i++) {
            const fx = flangeXs[i] + 0.025 * Math.sin(phase + i * 1.15);
            const t = Math.abs(fx) / collarX;
            const halfW = (waistY * 0.72 + (collarY - waistY) * 0.42 * t * t) * 0.94;
            const tilt = 0.055 * (i % 2 === 0 ? 1 : -1) + 0.015 * shimmer;
            paint.strokeStyle = i % 2 === 0 ? 'rgba(232, 30, 128, 0.90)' : 'rgba(255, 92, 174, 0.85)';
            paint.lineWidth = 0.046;
            paint.beginPath();
            paint.ellipse(fx, 0, 0.058, halfW, tilt, -Math.PI * 0.5, Math.PI * 0.5);
            paint.stroke();

            // Specular catchlight edge on each pink disc
            paint.strokeStyle = 'rgba(255, 224, 244, 0.72)';
            paint.lineWidth = 0.014;
            paint.beginPath();
            paint.ellipse(fx - 0.008, 0, 0.054, halfW * 0.96, tilt, -Math.PI * 0.42, Math.PI * 0.12);
            paint.stroke();
        }

        // Delicate liquid shimmer bubbles drifting gently inside the clear waist
        const bubbles = [
            [-0.40, -0.22, 0.032], [-0.14, 0.18, 0.024], [0.10, -0.17, 0.028],
            [0.34, 0.21, 0.030], [0.22, -0.26, 0.020], [-0.28, 0.24, 0.022],
        ];
        for (let i = 0; i < bubbles.length; i++) {
            const [bx, by, br] = bubbles[i];
            const ox = Math.sin(phase + i * 1.9) * 0.032;
            const oy = Math.cos(phase + i * 1.3) * 0.024;
            paint.fillStyle = 'rgba(255, 242, 252, 0.55)';
            paint.beginPath();
            paint.arc(bx + ox, by + oy, br, 0, TAU);
            paint.fill();
            paint.strokeStyle = 'rgba(255, 165, 215, 0.55)';
            paint.lineWidth = 0.01;
            paint.stroke();
        }

        // Clear-glass specular ribbon curving across the top side of the hourglass waist
        paint.strokeStyle = 'rgba(255, 255, 255, 0.78)';
        paint.lineWidth = 0.042;
        paint.lineCap = 'round';
        paint.beginPath();
        paint.moveTo(-collarX * 0.88, -collarY * 0.66 + 0.02 * shimmer2);
        paint.bezierCurveTo(-collarX * 0.36, -waistY * 0.66, collarX * 0.36, -waistY * 0.66, collarX * 0.88, -collarY * 0.66 - 0.02 * shimmer2);
        paint.stroke();

        // Thinner secondary glass reflection along the lower waist edge
        paint.strokeStyle = 'rgba(255, 214, 240, 0.44)';
        paint.lineWidth = 0.024;
        paint.beginPath();
        paint.moveTo(-collarX * 0.78, collarY * 0.58);
        paint.bezierCurveTo(-collarX * 0.32, waistY * 0.64, collarX * 0.32, waistY * 0.64, collarX * 0.78, collarY * 0.58);
        paint.stroke();
        paint.restore();

        // 3. Translucent magenta/berry dome end caps (left & right poles)
        for (const sign of [-1, 1]) {
            paint.save();
            traceJarionDome(paint, sign, collarX, tipX, collarY);
            const dg = paint.createLinearGradient(sign * collarX, -collarY, sign * tipX, collarY);
            dg.addColorStop(0, 'rgba(255, 118, 188, 0.82)');
            dg.addColorStop(0.28, 'rgba(218, 22, 114, 0.84)');
            dg.addColorStop(0.64, 'rgba(136, 10, 74, 0.88)');
            dg.addColorStop(1, 'rgba(72, 4, 42, 0.92)');
            paint.fillStyle = dg;
            paint.fill();
            paint.clip();

            // Inner glowing translucent chamber & pole hub visible through the pink acrylic dome
            const innerHub = paint.createRadialGradient(sign * (collarX + 0.16), -0.05, 0.03, sign * (collarX + 0.22), 0, 0.42);
            innerHub.addColorStop(0, 'rgba(255, 204, 238, 0.68)');
            innerHub.addColorStop(0.36, 'rgba(255, 62, 152, 0.42)');
            innerHub.addColorStop(0.75, 'rgba(125, 8, 68, 0.18)');
            innerHub.addColorStop(1, 'rgba(40, 0, 26, 0)');
            paint.fillStyle = innerHub;
            paint.beginPath();
            paint.arc(sign * (collarX + 0.20), 0, 0.42, 0, TAU);
            paint.fill();

            // Continuation of central magenta rod into the dome cap
            paint.fillStyle = 'rgba(255, 92, 174, 0.52)';
            paint.fillRect(sign > 0 ? collarX - 0.04 : -collarX - 0.28, -0.085, 0.32, 0.17);
            paint.strokeStyle = 'rgba(255, 215, 240, 0.55)';
            paint.lineWidth = 0.018;
            paint.beginPath();
            paint.ellipse(sign * (collarX + 0.22), 0, 0.06, 0.20, 0, 0, TAU);
            paint.stroke();

            // Bold curved plastic/glass specular highlight streaks on each dome (just like the photo!)
            paint.strokeStyle = 'rgba(255, 246, 252, 0.82)';
            paint.lineWidth = 0.052;
            paint.lineCap = 'round';
            paint.beginPath();
            paint.moveTo(sign * (collarX + 0.06), -collarY * 0.72);
            paint.quadraticCurveTo(sign * (collarX + 0.28), -collarY * 0.66, sign * (tipX - 0.09), -collarY * 0.28);
            paint.stroke();

            paint.strokeStyle = 'rgba(255, 255, 255, 0.52)';
            paint.lineWidth = 0.022;
            paint.beginPath();
            paint.moveTo(sign * (collarX + 0.08), -collarY * 0.50);
            paint.quadraticCurveTo(sign * (collarX + 0.24), -collarY * 0.42, sign * (tipX - 0.12), -collarY * 0.10);
            paint.stroke();

            // Subtle pink bottom rim caustics
            paint.strokeStyle = 'rgba(255, 130, 200, 0.52)';
            paint.lineWidth = 0.028;
            paint.beginPath();
            paint.moveTo(sign * (collarX + 0.08), collarY * 0.74);
            paint.quadraticCurveTo(sign * (collarX + 0.28), collarY * 0.68, sign * (tipX - 0.10), collarY * 0.28);
            paint.stroke();

            // Crisp bright polar aperture dot at the very tip where gravitons emerge!
            const tipGlow = paint.createRadialGradient(sign * (tipX - 0.04), 0, 0.01, sign * (tipX - 0.04), 0, 0.13);
            tipGlow.addColorStop(0, 'rgba(255, 245, 255, 0.92)');
            tipGlow.addColorStop(0.5, 'rgba(215, 125, 255, 0.52)');
            tipGlow.addColorStop(1, 'rgba(180, 70, 255, 0)');
            paint.fillStyle = tipGlow;
            paint.beginPath();
            paint.arc(sign * (tipX - 0.04), 0, 0.13, 0, TAU);
            paint.fill();
            paint.restore();

            // Raised collar seam ring where the pink dome meets the clear waist
            paint.save();
            paint.strokeStyle = 'rgba(255, 206, 236, 0.85)';
            paint.lineWidth = 0.032;
            paint.beginPath();
            paint.moveTo(sign * collarX, -collarY * 1.01);
            paint.quadraticCurveTo(sign * (collarX - 0.08), 0, sign * collarX, collarY * 1.01);
            paint.stroke();
            paint.strokeStyle = 'rgba(160, 12, 86, 0.72)';
            paint.lineWidth = 0.016;
            paint.beginPath();
            paint.moveTo(sign * (collarX + 0.024), -collarY * 0.99);
            paint.quadraticCurveTo(sign * (collarX - 0.055), 0, sign * (collarX + 0.024), collarY * 0.99);
            paint.stroke();
            paint.restore();
        }

        // 4. Crisp outer acrylic rim outline around the full horizontal hourglass silhouette
        paint.save();
        traceJarionOuter(paint, collarX, tipX, collarY, waistY);
        paint.strokeStyle = 'rgba(255, 175, 224, 0.82)';
        paint.lineWidth = 0.026;
        paint.stroke();
        paint.restore();

        return sprite;
    }

    let jarionThumbUrl = null;
    function getJarionThumbUrl() {
        if (jarionThumbUrl !== null) return jarionThumbUrl;
        const cv = makeJarionFrame(0.35, false);
        jarionThumbUrl = `url("${cv.toDataURL('image/png')}")`;
        return jarionThumbUrl;
    }

    // =========================================================================
    // Ickratic Docrickacara: hinged black-framed iridescent magnetic octahedron
    // / transforming cube (matching the reference photo):
    //   - Thick matte-black bevelled triangular frames with visible double-seam
    //     hinge grooves dividing the 4 interlocking wedges
    //   - Gleaming tiny silver/chrome hinge pins along every black edge
    //   - Glittering holographic metallic emerald-teal, aqua & sapphire-blue
    //     textured triangular faces that shimmer with iridescent sheen in 3D
    //
    // Ickratic Piece: one of the 4 decay pieces — unmistakably TWO 3D
    // triangles (matte-black-framed holographic tetrahedral prisms) stuck
    // together edge-to-edge along a silver-pinned hinge seam!
    // =========================================================================
    const ICKRATIC_EXTENT = 1.24;
    const ICKRATIC_PIECE_EXTENT = 1.26;

    // Shared 3D facet painter for matte-black framed holographic teal/blue triangles
    function drawHolographicFacet(paint, pts2d, normalZ, lightDot, isBlueSide, seed, shimmerPhase, lowPower) {
        const cx = (pts2d[0][0] + pts2d[1][0] + pts2d[2][0]) / 3;
        const cy = (pts2d[0][1] + pts2d[1][1] + pts2d[2][1]) / 3;

        // 1. Thick matte-black plastic frame outer face
        paint.beginPath();
        paint.moveTo(pts2d[0][0], pts2d[0][1]);
        paint.lineTo(pts2d[1][0], pts2d[1][1]);
        paint.lineTo(pts2d[2][0], pts2d[2][1]);
        paint.closePath();
        const frameLit = Math.max(0, Math.min(1, lightDot * 0.65 + 0.35));
        const fBase = Math.round(14 + frameLit * 28);
        paint.fillStyle = `rgb(${fBase}, ${fBase + 2}, ${fBase + 7})`;
        paint.fill();
        paint.strokeStyle = `rgba(75, 86, 108, ${0.42 + frameLit * 0.35})`;
        paint.lineWidth = 0.024;
        paint.lineJoin = 'round';
        paint.stroke();

        // 2. Inset iridescent holographic metallic panel (emerald-teal <-> sapphire-blue!)
        const inset = 0.72;
        const inner = pts2d.map(p => [cx + (p[0] - cx) * inset, cy + (p[1] - cy) * inset]);
        paint.save();
        paint.beginPath();
        paint.moveTo(inner[0][0], inner[0][1]);
        paint.lineTo(inner[1][0], inner[1][1]);
        paint.lineTo(inner[2][0], inner[2][1]);
        paint.closePath();
        paint.clip();

        const gx0 = inner[0][0], gy0 = inner[0][1];
        const gx1 = (inner[1][0] + inner[2][0]) * 0.5;
        const gy1 = (inner[1][1] + inner[2][1]) * 0.5;
        const grad = paint.createLinearGradient(gx0, gy0, gx1, gy1);
        const shift = 0.5 + 0.5 * Math.sin(shimmerPhase + seed * 1.37);
        const b = 0.62 + 0.38 * lightDot;
        if (isBlueSide) {
            grad.addColorStop(0, `rgb(${Math.round((12 + shift * 22) * b)}, ${Math.round((152 + shift * 48) * b)}, ${Math.round((245) * b)})`);
            grad.addColorStop(0.5, `rgb(${Math.round((8 + shift * 16) * b)}, ${Math.round((102 + shift * 62) * b)}, ${Math.round((224) * b)})`);
            grad.addColorStop(1, `rgb(${Math.round((18 + shift * 20) * b)}, ${Math.round((68 + shift * 48) * b)}, ${Math.round((168) * b)})`);
        } else {
            grad.addColorStop(0, `rgb(${Math.round((10 + shift * 42) * b)}, ${Math.round((238) * b)}, ${Math.round((182 + shift * 40) * b)})`);
            grad.addColorStop(0.5, `rgb(${Math.round((6 + shift * 24) * b)}, ${Math.round((192 + shift * 30) * b)}, ${Math.round((168 + shift * 45) * b)})`);
            grad.addColorStop(1, `rgb(${Math.round((4 + shift * 18) * b)}, ${Math.round((128 + shift * 36) * b)}, ${Math.round((152 + shift * 44) * b)})`);
        }
        paint.fillStyle = grad;
        paint.fill();

        // Diagonal holographic rainbow-teal foil specular ribbon sweeping across panel
        const ribShift = Math.sin(shimmerPhase * 1.4 + seed * 2.1) * 0.28;
        paint.strokeStyle = isBlueSide ? 'rgba(170, 240, 255, 0.42)' : 'rgba(185, 255, 232, 0.46)';
        paint.lineWidth = 0.16;
        paint.beginPath();
        paint.moveTo(cx - 0.8 + ribShift, cy - 0.8);
        paint.lineTo(cx + 0.8 + ribShift, cy + 0.8);
        paint.stroke();

        // Glittering micro-foil metallic sparkles matching the textured sticker in the photo
        const sparkleCount = lowPower ? 8 : 16;
        for (let k = 0; k < sparkleCount; k++) {
            const h1 = ((Math.sin((k + 1) * 12.9898 + seed * 78.233) * 43758.5453) % 1 + 1) % 1;
            const h2 = ((Math.sin((k + 1) * 45.164 + seed * 19.19) * 24634.6345) % 1 + 1) % 1;
            const u = h1 * h2, v = (1 - h1) * 0.85, w = Math.max(0, 1 - u - v);
            const sx = inner[0][0] * w + inner[1][0] * u + inner[2][0] * v;
            const sy = inner[0][1] * w + inner[1][1] * u + inner[2][1] * v;
            const tw = 0.25 + 0.75 * Math.max(0, Math.sin(shimmerPhase * 2.2 + k * 2.1 + seed));
            paint.fillStyle = `rgba(225, 255, 252, ${0.28 + 0.55 * tw})`;
            paint.fillRect(sx - 0.015, sy - 0.015, 0.03, 0.03);
        }
        paint.restore();

        // Subtle crisp bevel outline around the inner colored panel
        paint.strokeStyle = 'rgba(0, 0, 0, 0.58)';
        paint.lineWidth = 0.018;
        paint.beginPath();
        paint.moveTo(inner[0][0], inner[0][1]);
        paint.lineTo(inner[1][0], inner[1][1]);
        paint.lineTo(inner[2][0], inner[2][1]);
        paint.closePath();
        paint.stroke();

        // 3. Gleaming silver/chrome hinge pins along each outer black edge (just like the photo!)
        for (let e = 0; e < 3; e++) {
            const a = pts2d[e], bPt = pts2d[(e + 1) % 3];
            for (const t of [0.33, 0.67]) {
                const px = a[0] + (bPt[0] - a[0]) * t;
                const py = a[1] + (bPt[1] - a[1]) * t;
                // Dark hinge groove pocket
                paint.fillStyle = '#07090d';
                paint.beginPath();
                paint.arc(px, py, 0.034, 0, TAU);
                paint.fill();
                // Metallic silver pin glint
                paint.fillStyle = `rgba(224, 236, 250, ${0.55 + 0.45 * frameLit})`;
                paint.beginPath();
                paint.arc(px - 0.006, py - 0.006, 0.021, 0, TAU);
                paint.fill();
            }
        }
    }

    // Regular octahedron vertices (slightly boxy aspect matching the hinged cube-octahedron in the photo!)
    const ICKRATIC_VERTS = [
        [ 0.96,  0,     0   ], // 0: +X (front/right)
        [-0.96,  0,     0   ], // 1: -X (rear/"butt")
        [ 0,     0.92,  0   ], // 2: +Y
        [ 0,    -0.92,  0   ], // 3: -Y
        [ 0,     0,     0.92], // 4: +Z
        [ 0,     0,    -0.92], // 5: -Z
    ];
    const ICKRATIC_FACES = [
        { v: [0, 2, 4], blue: false, seed: 1 },
        { v: [0, 4, 3], blue: true,  seed: 2 },
        { v: [0, 3, 5], blue: false, seed: 3 },
        { v: [0, 5, 2], blue: true,  seed: 4 },
        { v: [1, 4, 2], blue: true,  seed: 5 },
        { v: [1, 3, 4], blue: false, seed: 6 },
        { v: [1, 5, 3], blue: true,  seed: 7 },
        { v: [1, 2, 5], blue: false, seed: 8 },
    ];

    function makeIckraticFrame(phase, lowPower) {
        const sprite = document.createElement('canvas');
        const size = lowPower ? 184 : 304;
        sprite.width = sprite.height = size;
        const paint = sprite.getContext('2d');
        const scaleR = size / (2 * ICKRATIC_EXTENT);
        paint.translate(size / 2, size / 2);
        paint.scale(scaleR, scaleR);

        // Soft holographic teal-blue aura
        const aura = paint.createRadialGradient(0, 0, 0.35, 0, 0, ICKRATIC_EXTENT);
        aura.addColorStop(0, 'rgba(20, 238, 198, 0.28)');
        aura.addColorStop(0.58, 'rgba(24, 148, 255, 0.14)');
        aura.addColorStop(1, 'rgba(20, 120, 255, 0)');
        paint.fillStyle = aura;
        paint.beginPath();
        paint.arc(0, 0, ICKRATIC_EXTENT, 0, TAU);
        paint.fill();

        const ay = phase;
        const ax = 0.50 + 0.24 * Math.sin(phase);
        const az = 0.26 * Math.cos(phase);
        const cy = Math.cos(ay), sy = Math.sin(ay);
        const cx = Math.cos(ax), sx = Math.sin(ax);
        const cz = Math.cos(az), sz = Math.sin(az);

        const rot = (p) => {
            const x1 = p[0] * cy + p[2] * sy;
            const y1 = p[1];
            const z1 = -p[0] * sy + p[2] * cy;
            const x2 = x1;
            const y2 = y1 * cx - z1 * sx;
            const z2 = y1 * sx + z1 * cx;
            return [x2 * cz - y2 * sz, x2 * sz + y2 * cz, z2];
        };

        const rv = ICKRATIC_VERTS.map(rot);
        const lx = -0.38, ly = -0.58, lz = 0.72;
        const drawn = [];
        for (const f of ICKRATIC_FACES) {
            const a = rv[f.v[0]], b = rv[f.v[1]], c = rv[f.v[2]];
            const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
            const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
            const nx = uy * vz - uz * vy;
            const ny = uz * vx - ux * vz;
            const nz = ux * vy - uy * vx;
            const nLen = Math.hypot(nx, ny, nz) || 1;
            if (nz < -0.04) continue;
            const zMid = (a[2] + b[2] + c[2]) / 3;
            const lightDot = Math.max(0.05, Math.min(1, (nx * lx + ny * ly + nz * lz) / nLen * 0.55 + 0.55));
            drawn.push({ pts: [[a[0], a[1]], [b[0], b[1]], [c[0], c[1]]], nz, zMid, lightDot, blue: f.blue, seed: f.seed });
        }
        drawn.sort((a, b) => a.zMid - b.zMid);
        for (const d of drawn) {
            drawHolographicFacet(paint, d.pts, d.nz, d.lightDot, d.blue, d.seed, phase, lowPower);
        }
        return sprite;
    }

    // One of the 4 decay pieces: literally TWO 3D triangles (tetrahedra) stuck together along a hinge edge!
    const PIECE_VERTS = [
        // Shared hinged base spine
        [-0.08, -0.78,  0.00], // 0: spine top
        [-0.08,  0.78,  0.00], // 1: spine bottom
        // Left 3D triangle (tetrahedron A)
        [-0.98,  0.00,  0.22], // 2: left wing tip
        [-0.36,  0.00, -0.62], // 3: left rear apex
        // Right 3D triangle (tetrahedron B)
        [ 0.96,  0.00,  0.20], // 4: right wing tip
        [ 0.36,  0.00, -0.58], // 5: right rear apex
        // Slight front ridges giving both triangles chunky 3D depth!
        [-0.38,  0.00,  0.54], // 6: left front ridge
        [ 0.38,  0.00,  0.50], // 7: right front ridge
    ];
    const PIECE_FACES = [
        // Left 3D triangle wedge (teal-emerald front)
        { v: [0, 2, 6], blue: false, seed: 11 },
        { v: [1, 6, 2], blue: true,  seed: 12 },
        { v: [0, 6, 1], blue: false, seed: 13 },
        { v: [0, 3, 2], blue: true,  seed: 14 },
        { v: [1, 2, 3], blue: false, seed: 15 },
        { v: [0, 1, 3], blue: true,  seed: 16 },
        // Right 3D triangle wedge (sapphire-blue front)
        { v: [0, 7, 4], blue: true,  seed: 21 },
        { v: [1, 4, 7], blue: false, seed: 22 },
        { v: [0, 1, 7], blue: true,  seed: 23 },
        { v: [0, 4, 5], blue: false, seed: 24 },
        { v: [1, 5, 4], blue: true,  seed: 25 },
        { v: [0, 5, 1], blue: false, seed: 26 },
    ];

    function makeIckraticPieceFrame(phase, lowPower) {
        const sprite = document.createElement('canvas');
        const size = lowPower ? 140 : 220;
        sprite.width = sprite.height = size;
        const paint = sprite.getContext('2d');
        const scaleR = size / (2 * ICKRATIC_PIECE_EXTENT);
        paint.translate(size / 2, size / 2);
        paint.scale(scaleR, scaleR);

        const aura = paint.createRadialGradient(0, 0, 0.15, 0, 0, ICKRATIC_PIECE_EXTENT);
        aura.addColorStop(0, 'rgba(20, 238, 198, 0.25)');
        aura.addColorStop(0.6, 'rgba(26, 132, 255, 0.11)');
        aura.addColorStop(1, 'rgba(20, 100, 255, 0)');
        paint.fillStyle = aura;
        paint.beginPath();
        paint.arc(0, 0, ICKRATIC_PIECE_EXTENT, 0, TAU);
        paint.fill();

        const ay = phase;
        const ax = 0.42 + 0.34 * Math.sin(phase);
        const az = 0.30 * Math.cos(phase);
        const cy = Math.cos(ay), sy = Math.sin(ay);
        const cx = Math.cos(ax), sx = Math.sin(ax);
        const cz = Math.cos(az), sz = Math.sin(az);
        const rot = (p) => {
            const x1 = p[0] * cy + p[2] * sy;
            const y1 = p[1];
            const z1 = -p[0] * sy + p[2] * cy;
            const x2 = x1;
            const y2 = y1 * cx - z1 * sx;
            const z2 = y1 * sx + z1 * cx;
            return [x2 * cz - y2 * sz, x2 * sz + y2 * cz, z2];
        };

        const rv = PIECE_VERTS.map(rot);
        const lx = -0.35, ly = -0.60, lz = 0.72;
        const drawn = [];
        for (const f of PIECE_FACES) {
            const a = rv[f.v[0]], b = rv[f.v[1]], c = rv[f.v[2]];
            const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
            const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
            const nx = uy * vz - uz * vy;
            const ny = uz * vx - ux * vz;
            const nz = ux * vy - uy * vx;
            const nLen = Math.hypot(nx, ny, nz) || 1;
            if (nz < -0.04) continue;
            const zMid = (a[2] + b[2] + c[2]) / 3;
            const lightDot = Math.max(0.05, Math.min(1, (nx * lx + ny * ly + nz * lz) / nLen * 0.55 + 0.55));
            drawn.push({ pts: [[a[0], a[1]], [b[0], b[1]], [c[0], c[1]]], nz, zMid, lightDot, blue: f.blue, seed: f.seed });
        }
        drawn.sort((a, b) => a.zMid - b.zMid);
        for (const d of drawn) {
            drawHolographicFacet(paint, d.pts, d.nz, d.lightDot, d.blue, d.seed, phase, lowPower);
        }
        return sprite;
    }

    let ickraticThumbUrl = null;
    function getIckraticThumbUrl() {
        if (ickraticThumbUrl !== null) return ickraticThumbUrl;
        const cv = makeIckraticFrame(0.55, false);
        ickraticThumbUrl = `url("${cv.toDataURL('image/png')}")`;
        return ickraticThumbUrl;
    }

    let ickraticPieceThumbUrl = null;
    function getIckraticPieceThumbUrl() {
        if (ickraticPieceThumbUrl !== null) return ickraticPieceThumbUrl;
        const cv = makeIckraticPieceFrame(0.45, false);
        ickraticPieceThumbUrl = `url("${cv.toDataURL('image/png')}")`;
        return ickraticPieceThumbUrl;
    }

    let omierionThumbUrl = null;
    function getOmierionThumbUrl() {
        if (omierionThumbUrl !== null) return omierionThumbUrl;
        const cv = makeOmierionFrame(0.55, false);
        omierionThumbUrl = `url("${cv.toDataURL('image/png')}")`;
        return omierionThumbUrl;
    }

    // Hackton: luminous coral-pink / salmon-peach sphere with glowing horizontal
    // latitude bands and fine spiky radial filaments, inspired by Hacktons.jpg.
    const HACKTON_EXTENT = 1.9;
    function makeHacktonFrame(phase, lowPower) {
        const sprite = document.createElement('canvas');
        const size = lowPower ? 128 : 224;
        sprite.width = sprite.height = size;
        const paint = sprite.getContext('2d');
        paint.translate(size / 2, size / 2);
        const u = size / (HACKTON_EXTENT * 2); // world radius in sprite px

        // Soft outer coral-orange glow halo
        const halo = paint.createRadialGradient(0, 0, u * 0.45, 0, 0, u * 1.85);
        halo.addColorStop(0, 'rgba(255, 198, 174, 0.58)');
        halo.addColorStop(0.35, 'rgba(255, 118, 92, 0.34)');
        halo.addColorStop(0.68, 'rgba(220, 62, 58, 0.14)');
        halo.addColorStop(1, 'rgba(180, 40, 48, 0)');
        paint.fillStyle = halo;
        paint.beginPath();
        paint.arc(0, 0, u * 1.85, 0, TAU);
        paint.fill();

        // Spiky coral-peach hair-like filaments sticking out around the sphere
        const spikeCount = lowPower ? 44 : 78;
        paint.save();
        paint.lineCap = 'round';
        paint.globalCompositeOperation = 'lighter';
        for (let i = 0; i < spikeCount; i++) {
            const seed = i * 2.39996 + 0.3;
            const a = (i / spikeCount) * TAU + 0.04 * Math.sin(seed * 3.1);
            const isLong = i % 9 === 0 || (i % 7 === 3 && Math.sin(seed) > 0.25);
            const pulse = 0.88 + 0.18 * Math.sin(phase * 2 + seed * 1.9);
            const len = u * (isLong ? (1.36 + 0.28 * Math.abs(Math.sin(seed * 5.7))) : (1.10 + 0.17 * Math.abs(Math.cos(seed * 4.3)))) * pulse;
            const r0 = u * 0.72;
            const bend = 0.08 * Math.sin(phase + seed * 2.3);
            const x0 = Math.cos(a) * r0, y0 = Math.sin(a) * r0;
            const x1 = Math.cos(a + bend) * len, y1 = Math.sin(a + bend) * len;
            const sg = paint.createLinearGradient(x0, y0, x1, y1);
            sg.addColorStop(0, 'rgba(255, 224, 206, 0.75)');
            sg.addColorStop(0.45, 'rgba(255, 134, 98, 0.58)');
            sg.addColorStop(1, 'rgba(255, 86, 68, 0)');
            paint.strokeStyle = sg;
            paint.lineWidth = (isLong ? 0.055 : 0.032) * u;
            paint.beginPath();
            paint.moveTo(x0, y0);
            paint.lineTo(x1, y1);
            paint.stroke();
        }
        paint.restore();

        // Sphere base body (warm glowing salmon-coral with bright peach crown)
        const tilt = 0.18 + 0.04 * Math.sin(phase);
        paint.save();
        paint.beginPath();
        paint.arc(0, 0, u, 0, TAU);
        paint.clip();

        const body = paint.createRadialGradient(-u * 0.26, -u * 0.30, u * 0.06, 0, 0, u * 1.05);
        body.addColorStop(0, '#fff7f0');
        body.addColorStop(0.28, '#ffc8b2');
        body.addColorStop(0.62, '#ff856d');
        body.addColorStop(0.88, '#e84c45');
        body.addColorStop(1, '#a4232c');
        paint.fillStyle = body;
        paint.fillRect(-u, -u, u * 2, u * 2);

        // Glowing horizontal latitude bands curving around the 3D sphere
        paint.rotate(-0.16);
        const latBands = [-0.72, -0.44, -0.14, 0.18, 0.48, 0.74];
        for (let bi = 0; bi < latBands.length; bi++) {
            const lat = latBands[bi];
            const bandY = lat * u;
            const radX = Math.sqrt(Math.max(0.05, 1 - lat * lat)) * u * 1.02;
            const radY = Math.max(0.06, Math.abs(tilt) * radX * 0.75 + 0.05 * u);
            const shimmer = 0.72 + 0.28 * Math.sin(phase * 2 + bi * 1.15);

            // Outer warm coral band glow
            paint.strokeStyle = `rgba(255, 240, 228, ${(0.52 * shimmer).toFixed(3)})`;
            paint.lineWidth = u * (bi === 2 || bi === 3 ? 0.12 : 0.085);
            paint.beginPath();
            paint.ellipse(0, bandY, radX, radY, 0, 0, Math.PI);
            paint.stroke();

            // Crisp bright white-peach inner filament stripe
            paint.strokeStyle = `rgba(255, 252, 246, ${(0.88 * shimmer).toFixed(3)})`;
            paint.lineWidth = u * (bi === 2 || bi === 3 ? 0.048 : 0.032);
            paint.beginPath();
            paint.ellipse(0, bandY, radX, radY, 0, 0, Math.PI);
            paint.stroke();
        }
        // Subtle specular sheen near top-left
        const spec = paint.createRadialGradient(-u * 0.34, -u * 0.36, 0, -u * 0.34, -u * 0.36, u * 0.48);
        spec.addColorStop(0, 'rgba(255, 255, 252, 0.62)');
        spec.addColorStop(1, 'rgba(255, 232, 218, 0)');
        paint.fillStyle = spec;
        paint.beginPath();
        paint.arc(-u * 0.34, -u * 0.36, u * 0.48, 0, TAU);
        paint.fill();
        paint.restore();

        // Crisp rim ring around the front edge of the glowing bands
        paint.save();
        paint.globalCompositeOperation = 'lighter';
        paint.strokeStyle = 'rgba(255, 204, 182, 0.55)';
        paint.lineWidth = u * 0.05;
        paint.beginPath();
        paint.arc(0, 0, u * 0.99, 0, TAU);
        paint.stroke();
        paint.restore();

        return sprite;
    }

    let hacktonThumbUrl = null;
    function getHacktonThumbUrl() {
        if (hacktonThumbUrl !== null) return hacktonThumbUrl;
        const size = 96;
        const cv = document.createElement('canvas');
        cv.width = cv.height = size;
        const g = cv.getContext('2d');
        // Deep sapphire space + cyan-blue & orange-coral gravitational wave ripples behind the icon
        const bg = g.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size * 0.58);
        bg.addColorStop(0, '#092448');
        bg.addColorStop(0.65, '#041226');
        bg.addColorStop(1, '#020710');
        g.fillStyle = bg;
        g.fillRect(0, 0, size, size);
        g.lineWidth = 1.6;
        for (let r = 18; r <= 44; r += 8) {
            g.strokeStyle = r % 16 === 2 ? 'rgba(92, 198, 255, 0.65)' : 'rgba(255, 118, 66, 0.5)';
            g.beginPath();
            g.ellipse(size / 2, size / 2 + 4, r, r * 0.62, -0.25, 0, TAU);
            g.stroke();
        }
        const sp = makeHacktonFrame(0.35, true);
        g.drawImage(sp, 6, 4, size - 12, size - 12);
        hacktonThumbUrl = `url("${cv.toDataURL('image/png')}")`;
        return hacktonThumbUrl;
    }

    // Positron: crackling multi-color plasma sphere (electric cyan, hot magenta,
    // violet, and fiery orange-gold lightning web) with a blazing concentric cyan-white
    // bullseye core and radial forked tendrils in all directions — NO polar beams/jets!
    const POSITRON_EXTENT = 1.95;
    function makePositronFrame(phase, lowPower) {
        const sprite = document.createElement('canvas');
        const size = lowPower ? 128 : 224;
        sprite.width = sprite.height = size;
        const paint = sprite.getContext('2d');
        paint.translate(size / 2, size / 2);
        const u = size / (POSITRON_EXTENT * 2); // particle body radius in sprite px

        // Deterministic PRNG helper for rich repeatable crackling bolts
        let seed = 4219;
        const prnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
        const drawBolt = (x0, y0, x1, y1, segs, jitter, colGlow, colCore, wGlow, wCore, alpha = 1) => {
            const dx = x1 - x0, dy = y1 - y0;
            const len = Math.hypot(dx, dy) || 1;
            const nx = -dy / len, ny = dx / len;
            const pts = [[x0, y0]];
            for (let s = 1; s < segs; s++) {
                const t = s / segs;
                const env = Math.sin(t * Math.PI);
                const off = (prnd() * 2 - 1) * jitter * env;
                pts.push([x0 + dx * t + nx * off, y0 + dy * t + ny * off]);
            }
            pts.push([x1, y1]);
            paint.save();
            paint.lineCap = 'round';
            paint.lineJoin = 'round';
            paint.globalAlpha *= alpha;
            paint.beginPath();
            paint.moveTo(pts[0][0], pts[0][1]);
            for (let s = 1; s < pts.length; s++) paint.lineTo(pts[s][0], pts[s][1]);
            paint.strokeStyle = colGlow;
            paint.lineWidth = wGlow;
            paint.stroke();
            paint.strokeStyle = colCore;
            paint.lineWidth = wCore;
            paint.stroke();
            paint.restore();
            return pts;
        };

        const palette = [
            ['rgba(52, 206, 255, 0.72)', '#e8fbff'],   // electric cyan-blue
            ['rgba(255, 58, 224, 0.72)', '#ffe6fb'],   // hot magenta-pink
            ['rgba(255, 148, 36, 0.72)', '#fff2d0'],   // fiery orange-gold
            ['rgba(156, 82, 255, 0.68)', '#f2e6ff'],   // glowing violet
        ];

        // 1. Soft multi-hue radial plasma aura (NO horizontal jets!)
        const aura = paint.createRadialGradient(0, 0, u * 0.25, 0, 0, u * 1.9);
        aura.addColorStop(0, 'rgba(64, 198, 255, 0.45)');
        aura.addColorStop(0.45, 'rgba(138, 62, 255, 0.28)');
        aura.addColorStop(0.72, 'rgba(255, 72, 184, 0.12)');
        aura.addColorStop(1, 'rgba(30, 12, 80, 0)');
        paint.fillStyle = aura;
        paint.beginPath();
        paint.arc(0, 0, u * 1.9, 0, TAU);
        paint.fill();

        // 2. Outer jagged forked lightning tendrils radiating evenly in ALL directions
        paint.save();
        paint.globalCompositeOperation = 'lighter';
        const tendrilCount = lowPower ? 18 : 30;
        for (let i = 0; i < tendrilCount; i++) {
            const baseA = (i / tendrilCount) * TAU + 0.12 * Math.sin(i * 3.7 + phase);
            const col = palette[(i + Math.floor(prnd() * 2)) % palette.length];
            const isLong = i % 3 === 0;
            const pulse = 0.88 + 0.16 * Math.sin(phase * 2 + i * 1.7);
            const r0 = u * 0.86;
            const r1 = u * (isLong ? 1.56 + prnd() * 0.30 : 1.24 + prnd() * 0.22) * pulse;
            const a1 = baseA + (prnd() - 0.5) * 0.26 + 0.06 * Math.sin(phase + i);
            const pts = drawBolt(
                Math.cos(baseA) * r0, Math.sin(baseA) * r0,
                Math.cos(a1) * r1, Math.sin(a1) * r1,
                lowPower ? 5 : 7, u * 0.17,
                col[0], col[1], u * (isLong ? 0.07 : 0.05), u * (isLong ? 0.024 : 0.016),
                isLong ? 0.92 : 0.72
            );
            // Tiny side fork on longer tendrils
            if (isLong && !lowPower && pts.length >= 4) {
                const mid = pts[2 + Math.floor(prnd() * 2)];
                const fa = a1 + (prnd() < 0.5 ? -1 : 1) * (0.45 + prnd() * 0.4);
                const fl = u * (0.28 + prnd() * 0.22);
                drawBolt(mid[0], mid[1], mid[0] + Math.cos(fa) * fl, mid[1] + Math.sin(fa) * fl,
                    4, u * 0.09, col[0], col[1], u * 0.042, u * 0.015, 0.72);
            }
        }
        paint.restore();

        // 3. Dark cosmic translucent plasma sphere interior
        paint.save();
        paint.beginPath();
        paint.arc(0, 0, u, 0, TAU);
        paint.clip();
        const body = paint.createRadialGradient(0, 0, u * 0.08, 0, 0, u * 1.05);
        body.addColorStop(0, '#102e78');
        body.addColorStop(0.42, '#1d145e');
        body.addColorStop(0.76, '#2a0d5c');
        body.addColorStop(1, '#090724');
        paint.fillStyle = body;
        paint.fillRect(-u, -u, u * 2, u * 2);

        // Soft glowing plasma blotches (cyan, magenta, orange) around the inside rim
        paint.globalCompositeOperation = 'lighter';
        const blotches = 8;
        for (let b = 0; b < blotches; b++) {
            const ba = (b / blotches) * TAU + phase * 0.25;
            const br = u * 0.72;
            const bx = Math.cos(ba) * br, by = Math.sin(ba) * br;
            const bCol = b % 3 === 0 ? 'rgba(48, 206, 255, 0.34)'
                : b % 3 === 1 ? 'rgba(255, 58, 212, 0.34)'
                : 'rgba(255, 140, 32, 0.28)';
            const bg = paint.createRadialGradient(bx, by, 0, bx, by, u * 0.56);
            bg.addColorStop(0, bCol);
            bg.addColorStop(1, 'rgba(0,0,0,0)');
            paint.fillStyle = bg;
            paint.beginPath();
            paint.arc(bx, by, u * 0.56, 0, TAU);
            paint.fill();
        }

        // Dense tangled web of glowing lightning filaments crisscrossing inside the sphere
        const nodeCount = lowPower ? 10 : 16;
        const nodes = [];
        for (let n = 0; n < nodeCount; n++) {
            const na = (n / nodeCount) * TAU + 0.18 * Math.sin(n * 2.1 + phase * 0.5);
            const nr = u * (n % 2 === 0 ? 0.88 : 0.62 + 0.12 * Math.cos(n * 1.9 + phase));
            nodes.push([Math.cos(na) * nr, Math.sin(na) * nr]);
        }
        for (let n = 0; n < nodeCount; n++) {
            const [x0, y0] = nodes[n];
            const [x1, y1] = nodes[(n + 1) % nodeCount];
            const colA = palette[n % palette.length];
            // Rim ring arc segment
            drawBolt(x0, y0, x1, y1, lowPower ? 4 : 6, u * 0.11,
                colA[0], colA[1], u * 0.085, u * 0.028, 0.92);
            // Cross-sphere radial/chord filament connecting into core area or opposite side
            const target = n % 2 === 0
                ? nodes[(n + Math.floor(nodeCount / 3)) % nodeCount]
                : [x0 * 0.32, y0 * 0.32];
            const colB = palette[(n + 2) % palette.length];
            drawBolt(x0, y0, target[0], target[1], lowPower ? 4 : 6, u * 0.14,
                colB[0], colB[1], u * 0.068, u * 0.022, 0.78);
        }
        paint.restore();

        // 4. Electric multi-hue glowing shell rim + bright hot intersection flares
        paint.save();
        paint.globalCompositeOperation = 'lighter';
        const rimGrad = paint.createLinearGradient(-u, -u, u, u);
        rimGrad.addColorStop(0, '#44d8ff');
        rimGrad.addColorStop(0.35, '#ff4cf0');
        rimGrad.addColorStop(0.68, '#ffaa30');
        rimGrad.addColorStop(1, '#44d8ff');
        paint.strokeStyle = rimGrad;
        paint.lineWidth = u * 0.095;
        paint.beginPath();
        paint.arc(0, 0, u * 0.95, 0, TAU);
        paint.stroke();

        // Bright spark knots around the rim where magenta, cyan & orange arcs meet
        const flareCount = lowPower ? 6 : 10;
        for (let f = 0; f < flareCount; f++) {
            const fa = (f / flareCount) * TAU + phase * 0.3 + 0.25 * Math.sin(f * 3.1);
            const fx = Math.cos(fa) * u * 0.92, fy = Math.sin(fa) * u * 0.92;
            const fc = palette[f % palette.length][0];
            const fr = u * (0.20 + 0.08 * Math.sin(phase * 2 + f * 1.9));
            const fg = paint.createRadialGradient(fx, fy, 0, fx, fy, fr);
            fg.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
            fg.addColorStop(0.42, fc);
            fg.addColorStop(1, 'rgba(0,0,0,0)');
            paint.fillStyle = fg;
            paint.beginPath();
            paint.arc(fx, fy, fr, 0, TAU);
            paint.fill();
        }

        // 5. Blazing concentric electric-cyan & white bullseye core right in the middle
        const coreOuter = paint.createRadialGradient(0, 0, 0, 0, 0, u * 0.50);
        coreOuter.addColorStop(0, 'rgba(255, 255, 255, 1)');
        coreOuter.addColorStop(0.24, 'rgba(182, 255, 255, 0.96)');
        coreOuter.addColorStop(0.50, 'rgba(34, 212, 255, 0.72)');
        coreOuter.addColorStop(0.78, 'rgba(30, 120, 255, 0.28)');
        coreOuter.addColorStop(1, 'rgba(20, 60, 220, 0)');
        paint.fillStyle = coreOuter;
        paint.beginPath();
        paint.arc(0, 0, u * 0.50, 0, TAU);
        paint.fill();

        // Crisp concentric cyan inner ring around the blazing core dot
        paint.strokeStyle = 'rgba(130, 250, 255, 0.92)';
        paint.lineWidth = u * 0.055;
        paint.beginPath();
        paint.arc(0, 0, u * 0.30, 0, TAU);
        paint.stroke();

        paint.fillStyle = '#ffffff';
        paint.beginPath();
        paint.arc(0, 0, u * 0.14, 0, TAU);
        paint.fill();

        // 6. Delicate micro-sparks around the outer halo
        const sparks = lowPower ? 12 : 24;
        for (let s = 0; s < sparks; s++) {
            const sa = (s / sparks) * TAU + phase * 0.4 + 0.3 * Math.sin(s * 5.1);
            const sr = u * (1.16 + prnd() * 0.56);
            const sx = Math.cos(sa) * sr, sy = Math.sin(sa) * sr;
            const sc = s % 3 === 0 ? '#ffc95c' : s % 3 === 1 ? '#ff64eb' : '#5ee4ff';
            paint.fillStyle = sc;
            paint.globalAlpha = 0.55 + 0.4 * Math.sin(phase * 3 + s * 2.1);
            paint.beginPath();
            paint.arc(sx, sy, u * (0.022 + prnd() * 0.022), 0, TAU);
            paint.fill();
        }
        paint.restore();
        return sprite;
    }

    // Themed procedural sprite generator for ALL hypothetical particles (SUSY, strings/gravity,
    // dark matter, GUT/monopoles, cosmology/inflation, preons/exotics, quasiparticles, and
    // historical/sci-fi oddities). Deterministic per particle id so every particle has a
    // unique, recognizable silhouette inspired by what it actually does!
    const HYPO_EXTENT = 1.75;
    function hypoHashStr(str) {
        let h = 2166136261;
        for (let i = 0; i < str.length; i++) {
            h ^= str.charCodeAt(i);
            h = Math.imul(h, 16777619);
        }
        return h >>> 0;
    }
    function makeHypoFrame(spec, phase, lowPower) {
        const sprite = document.createElement('canvas');
        const size = lowPower ? 72 : 104;
        sprite.width = sprite.height = size;
        const g = sprite.getContext('2d');
        g.translate(size / 2, size / 2);
        const u = size / (HYPO_EXTENT * 2);
        const id = spec.id || 'hypo';
        const cat = spec.category || 'hypo_odd';
        const col = spec.color || '#a78bfa';
        const glow = spec.glow || '#e9d5ff';
        const hSeed = hypoHashStr(id);
        let rndS = (hSeed % 2147483640) + 7;
        const prnd = () => (rndS = (rndS * 16807) % 2147483647) / 2147483647;
        const rot0 = (hSeed % 360) * Math.PI / 180;
        const sym = spec.sym || '?';

        // Qualiton: a single soft white-gray rounded pixel representing a Planck-length grain of detail.
        if (id === 'qualiton') {
            const half = u * 1.12;
            const cr = half * 0.14;
            const tracePixelRect = (s, r) => {
                g.beginPath();
                g.moveTo(-s + r, -s);
                g.lineTo(s - r, -s);
                g.quadraticCurveTo(s, -s, s, -s + r);
                g.lineTo(s, s - r);
                g.quadraticCurveTo(s, s, s - r, s);
                g.lineTo(-s + r, s);
                g.quadraticCurveTo(-s, s, -s, s - r);
                g.lineTo(-s, -s + r);
                g.quadraticCurveTo(-s, -s, -s + r, -s);
                g.closePath();
            };

            // Subtle pale outer glow so the pixel stays readable against dark space.
            const shift = 0.08 * Math.sin(phase);
            const pGlow = g.createRadialGradient(0, 0, half * 0.45, 0, 0, half * 1.48);
            pGlow.addColorStop(0, 'rgba(220, 224, 222, 0.34)');
            pGlow.addColorStop(0.65, 'rgba(150, 154, 152, 0.14)');
            pGlow.addColorStop(1, 'rgba(120, 124, 122, 0)');
            g.fillStyle = pGlow;
            g.fillRect(-u * 1.75, -u * 1.75, u * 3.5, u * 3.5);

            g.save();
            tracePixelRect(half, cr);
            g.clip();

            // Base vertical-diagonal white-gray pixel wash.
            const base = g.createLinearGradient(-half, -half, half, half);
            base.addColorStop(0, '#4f514a');
            base.addColorStop(0.42, '#7d807b');
            base.addColorStop(0.74, '#b8bcb9');
            base.addColorStop(1, '#9da4a3');
            g.fillStyle = base;
            g.fillRect(-half, -half, half * 2, half * 2);

            // Soft upper-right taupe tint matching the reference pixel.
            const warm = g.createRadialGradient(half * 0.72, -half * 0.82, 0, half * 0.72, -half * 0.82, half * 1.35);
            warm.addColorStop(0, 'rgba(152, 140, 142, 0.62)');
            warm.addColorStop(1, 'rgba(152, 140, 142, 0)');
            g.fillStyle = warm;
            g.fillRect(-half, -half, half * 2, half * 2);

            // Soft bright white-gray center-bottom bloom.
            const bright = g.createRadialGradient(
                half * (-0.06 + shift), half * (0.48 - shift * 0.4), half * 0.05,
                half * (-0.06 + shift), half * (0.48 - shift * 0.4), half * 1.48
            );
            bright.addColorStop(0, 'rgba(232, 235, 233, 0.84)');
            bright.addColorStop(0.48, 'rgba(196, 200, 196, 0.42)');
            bright.addColorStop(1, 'rgba(120, 122, 118, 0)');
            g.fillStyle = bright;
            g.fillRect(-half, -half, half * 2, half * 2);

            // Darker top-left corner shade for gentle volumetric depth.
            const shadeTL = g.createRadialGradient(-half * 0.92, -half * 0.92, 0, -half * 0.92, -half * 0.92, half * 1.38);
            shadeTL.addColorStop(0, 'rgba(58, 60, 53, 0.70)');
            shadeTL.addColorStop(1, 'rgba(58, 60, 53, 0)');
            g.fillStyle = shadeTL;
            g.fillRect(-half, -half, half * 2, half * 2);

            g.restore();

            // Delicate pale pixel edge so the square silhouette reads cleanly.
            tracePixelRect(half, cr);
            g.strokeStyle = 'rgba(230, 234, 232, 0.46)';
            g.lineWidth = Math.max(1, u * 0.055);
            g.stroke();
            return sprite;
        }

        // Soft outer aura
        const aura = g.createRadialGradient(0, 0, u * 0.18, 0, 0, u * 1.65);
        aura.addColorStop(0, glow + '99');
        aura.addColorStop(0.45, col + '44');
        aura.addColorStop(1, col + '00');
        g.fillStyle = aura;
        g.beginPath(); g.arc(0, 0, u * 1.65, 0, TAU); g.fill();

        g.save();
        g.globalCompositeOperation = 'lighter';

        // ----- SPECIAL SILHOUETTES BY WHAT THE PARTICLE DOES -----
        if (id === 'micro_bh' || id === 'planck_part' || id === 'maximon' || id === 'planck_relic') {
            // Event horizon black core + blazing tilted Hawking accretion disk + radiation jets!
            g.save();
            g.rotate(-0.35 + 0.08 * Math.sin(phase));
            const disk = g.createRadialGradient(0, 0, u * 0.52, 0, 0, u * 1.55);
            disk.addColorStop(0, '#ffffff');
            disk.addColorStop(0.28, '#ffb86b');
            disk.addColorStop(0.62, '#c084fc');
            disk.addColorStop(1, 'rgba(0,0,0,0)');
            g.fillStyle = disk;
            g.beginPath(); g.ellipse(0, 0, u * 1.48, u * 0.36, 0, 0, TAU); g.fill();
            g.restore();
            // Crisp Hawking rays
            for (let i = 0; i < 12; i++) {
                const a = (i / 12) * TAU + phase * 0.35;
                g.strokeStyle = i % 2 === 0 ? 'rgba(255,230,200,0.68)' : 'rgba(196,140,255,0.62)';
                g.lineWidth = u * 0.032;
                g.beginPath(); g.moveTo(Math.cos(a) * u * 0.78, Math.sin(a) * u * 0.78);
                g.lineTo(Math.cos(a) * u * (1.28 + 0.16 * Math.sin(phase + i)), Math.sin(a) * u * (1.28 + 0.16 * Math.sin(phase + i)));
                g.stroke();
            }
            g.restore();
            // Pitch-black shadow sphere
            g.fillStyle = '#03020a';
            g.beginPath(); g.arc(0, 0, u * 0.72, 0, TAU); g.fill();
            g.strokeStyle = '#ffd9a8';
            g.lineWidth = u * 0.06;
            g.beginPath(); g.arc(0, 0, u * 0.74, 0, TAU); g.stroke();
            return sprite;
        }

        if (id === 'monopole' || id === 'dyon') {
            // Iconic lone North/South magnetic starburst (intense straight radial Dirac field lines!)
            const rays = lowPower ? 14 : 22;
            for (let i = 0; i < rays; i++) {
                const a = (i / rays) * TAU + 0.05 * Math.sin(phase + i);
                const len = u * (i % 2 === 0 ? 1.56 : 1.24);
                const rg = g.createLinearGradient(0, 0, Math.cos(a) * len, Math.sin(a) * len);
                rg.addColorStop(0, '#ffffff');
                rg.addColorStop(0.45, glow);
                rg.addColorStop(1, 'rgba(255,60,60,0)');
                g.strokeStyle = rg;
                g.lineWidth = u * (i % 2 === 0 ? 0.065 : 0.038);
                g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * len, Math.sin(a) * len); g.stroke();
            }
            if (id === 'dyon') {
                // Electric charge halo ring for dyon (both E & B!)
                g.strokeStyle = '#67e8f9';
                g.lineWidth = u * 0.08;
                g.beginPath(); g.ellipse(0, 0, u * 1.18, u * 0.48, phase * 0.5, 0, TAU); g.stroke();
            }
        } else if (cat === 'hypo_susy') {
            // Supersymmetry: dual-mirror crystalline hexagon shield + orbiting partner ring!
            g.save();
            g.rotate(phase * 0.25 + rot0 * 0.1);
            for (let layer = 0; layer < 2; layer++) {
                const hr = u * (layer === 0 ? 1.18 : 0.86);
                g.strokeStyle = layer === 0 ? glow : col;
                g.lineWidth = u * (layer === 0 ? 0.065 : 0.05);
                g.beginPath();
                for (let k = 0; k <= 6; k++) {
                    const a = (k / 6) * TAU + (layer === 1 ? Math.PI / 6 : 0);
                    const px = Math.cos(a) * hr, py = Math.sin(a) * hr;
                    if (k === 0) g.moveTo(px, py); else g.lineTo(px, py);
                }
                g.stroke();
            }
            // Mirror spark dots at hexagon vertices
            for (let k = 0; k < 6; k++) {
                const a = (k / 6) * TAU;
                g.fillStyle = '#ffffff';
                g.beginPath(); g.arc(Math.cos(a) * u * 1.18, Math.sin(a) * u * 1.18, u * 0.075, 0, TAU); g.fill();
            }
            g.restore();
        } else if (cat === 'hypo_gravity') {
            // Quantum gravity / strings: vibrating closed string loops + warped curvature grid!
            const loops = lowPower ? 2 : 3;
            for (let l = 0; l < loops; l++) {
                g.strokeStyle = l % 2 === 0 ? glow : col;
                g.lineWidth = u * 0.055;
                g.beginPath();
                const steps = 40;
                for (let s = 0; s <= steps; s++) {
                    const a = (s / steps) * TAU;
                    const wave = 1 + 0.18 * Math.sin(a * (3 + l) + phase * 2 + l * 1.7);
                    const rx = u * (1.12 + l * 0.14) * wave;
                    const ry = u * (0.54 + l * 0.08) * wave;
                    const rot = rot0 + l * (Math.PI / loops) + phase * 0.18;
                    const px = Math.cos(a) * rx * Math.cos(rot) - Math.sin(a) * ry * Math.sin(rot);
                    const py = Math.cos(a) * rx * Math.sin(rot) + Math.sin(a) * ry * Math.cos(rot);
                    if (s === 0) g.moveTo(px, py); else g.lineTo(px, py);
                }
                g.closePath(); g.stroke();
            }
        } else if (cat === 'hypo_dm') {
            // Dark matter / hidden sector: eerie cloaked dashed orbital shells & faint ghostly corona!
            g.setLineDash([u * 0.22, u * 0.16]);
            g.lineDashOffset = -phase * u * 0.45;
            g.strokeStyle = glow;
            g.lineWidth = u * 0.065;
            g.beginPath(); g.arc(0, 0, u * 1.18, 0, TAU); g.stroke();
            g.setLineDash([u * 0.14, u * 0.2]);
            g.lineDashOffset = phase * u * 0.35;
            g.strokeStyle = col;
            g.lineWidth = u * 0.045;
            g.beginPath(); g.arc(0, 0, u * 1.44, 0, TAU); g.stroke();
            g.setLineDash([]);
            // Wispy dark-halo orbiting motes
            for (let k = 0; k < 5; k++) {
                const a = (k / 5) * TAU + phase * 0.65 + rot0;
                g.fillStyle = glow;
                g.beginPath(); g.arc(Math.cos(a) * u * 1.18, Math.sin(a) * u * 1.18, u * 0.075, 0, TAU); g.fill();
            }
        } else if (cat === 'hypo_gut') {
            // GUT / New Forces: crossed quark-lepton diamond energy rings & spark crown!
            for (let r = 0; r < 2; r++) {
                g.save();
                g.rotate(rot0 * 0.2 + (r === 0 ? 0.55 : -0.55) + phase * 0.22 * (r === 0 ? 1 : -1));
                g.strokeStyle = r === 0 ? glow : col;
                g.lineWidth = u * 0.07;
                g.beginPath(); g.ellipse(0, 0, u * 1.36, u * 0.44, 0, 0, TAU); g.stroke();
                g.restore();
            }
            for (let k = 0; k < 8; k++) {
                const a = (k / 8) * TAU + phase * 0.2;
                g.fillStyle = '#ffffff';
                g.beginPath(); g.arc(Math.cos(a) * u * 1.14, Math.sin(a) * u * 1.14, u * 0.048, 0, TAU); g.fill();
            }
        } else if (cat === 'hypo_cosmo') {
            // Cosmology & Inflation: expanding concentric Big-Bang shock shells!
            for (let k = 0; k < 3; k++) {
                const t = ((phase / TAU + k / 3) % 1);
                const rr = u * (0.65 + t * 0.92);
                g.strokeStyle = k === 0 ? glow : col;
                g.globalAlpha = Math.max(0, 1 - t) * 0.9;
                g.lineWidth = u * (0.09 - t * 0.05);
                g.beginPath(); g.arc(0, 0, rr, 0, TAU); g.stroke();
            }
            g.globalAlpha = 1;
        } else if (cat === 'hypo_preon') {
            // Preons & exotic matter: clustered glowing sub-cores or stretching flux tube!
            if (id === 'quirk') {
                g.strokeStyle = '#6ee7b7';
                g.lineWidth = u * 0.12;
                g.beginPath(); g.moveTo(-u * 1.1, 0);
                g.quadraticCurveTo(0, Math.sin(phase * 2) * u * 0.42, u * 1.1, 0); g.stroke();
                for (const sx of [-u * 1.1, u * 1.1]) {
                    g.fillStyle = '#ffffff';
                    g.beginPath(); g.arc(sx, 0, u * 0.22, 0, TAU); g.fill();
                }
            } else {
                const count = id === 'fl_298' || id === 'ubn_300' || id === 'ubh_310' ? 8 : (id === 'h_dibaryon' ? 6 : (id === 'heptaquark' ? 7 : 3));
                for (let k = 0; k < count; k++) {
                    const a = (k / count) * TAU + phase * 0.55 + rot0;
                    const rr = u * (count >= 6 ? 0.56 : 0.44);
                    g.fillStyle = k % 2 === 0 ? glow : col;
                    g.beginPath(); g.arc(Math.cos(a) * rr, Math.sin(a) * rr, u * 0.22, 0, TAU); g.fill();
                }
                g.strokeStyle = glow;
                g.lineWidth = u * 0.055;
                g.beginPath(); g.arc(0, 0, u * 1.02, 0, TAU); g.stroke();
            }
        } else if (cat === 'hypo_quasi') {
            // Quasiparticles: crystal/sound wave interference rings & braided curves!
            g.strokeStyle = glow;
            g.lineWidth = u * 0.06;
            g.beginPath();
            const steps = 42;
            for (let s = 0; s <= steps; s++) {
                const a = (s / steps) * TAU;
                const mod = 1 + 0.22 * Math.sin(a * 4 + phase * 2);
                const px = Math.cos(a) * u * 1.12 * mod;
                const py = Math.sin(a) * u * 1.12 * mod;
                if (s === 0) g.moveTo(px, py); else g.lineTo(px, py);
            }
            g.closePath(); g.stroke();
            if (id === 'cooper_pair') {
                for (const s of [-1, 1]) {
                    const a = phase + (s === -1 ? Math.PI : 0);
                    g.fillStyle = '#fff9ed';
                    g.beginPath(); g.arc(Math.cos(a) * u * 0.72, Math.sin(a) * u * 0.72, u * 0.24, 0, TAU); g.fill();
                }
            }
        } else {
            // Historical / Fringe / Sci-Fi: mystic/warp inverted metric rings & star sparkles!
            for (let k = 0; k < 2; k++) {
                const dir = k === 0 ? 1 : -1;
                g.strokeStyle = k === 0 ? glow : col;
                g.lineWidth = u * 0.055;
                g.beginPath();
                g.ellipse(0, 0, u * 1.28, u * 0.56, rot0 + dir * (0.5 + phase * 0.35), 0, TAU);
                g.stroke();
            }
            for (let k = 0; k < 4; k++) {
                const a = (k / 4) * TAU + phase * 0.5;
                g.fillStyle = '#ffffff';
                g.beginPath(); g.arc(Math.cos(a) * u * 1.38, Math.sin(a) * u * 1.38, u * 0.055, 0, TAU); g.fill();
            }
        }
        g.restore();

        // Main glossy inner sphere body (darkened stealth core for dark-matter class!)
        const isDark = cat === 'hypo_dm';
        const body = g.createRadialGradient(-u * 0.26, -u * 0.28, u * 0.06, 0, 0, u * 0.88);
        if (isDark) {
            body.addColorStop(0, glow);
            body.addColorStop(0.28, col);
            body.addColorStop(0.70, '#0f1024');
            body.addColorStop(1, '#04040c');
        } else if (spec.negativeMass) {
            body.addColorStop(0, '#14021e');
            body.addColorStop(0.48, col);
            body.addColorStop(0.84, glow);
            body.addColorStop(1, '#ffffff');
        } else {
            body.addColorStop(0, '#ffffff');
            body.addColorStop(0.26, glow);
            body.addColorStop(0.68, col);
            body.addColorStop(1, '#0b0c1f');
        }
        g.fillStyle = body;
        g.beginPath(); g.arc(0, 0, u * 0.80, 0, TAU); g.fill();

        // Delicate rim highlight & subtle tiny accent dots unique per particle id
        g.strokeStyle = glow + 'bb';
        g.lineWidth = u * 0.045;
        g.beginPath(); g.arc(0, 0, u * 0.80, 0, TAU); g.stroke();
        const dots = 2 + (hSeed % 3);
        for (let d = 0; d < dots; d++) {
            const da = prnd() * TAU, dr = u * (0.28 + prnd() * 0.32);
            g.fillStyle = 'rgba(255,255,255,0.45)';
            g.beginPath(); g.arc(Math.cos(da) * dr, Math.sin(da) * dr, u * 0.06, 0, TAU); g.fill();
        }
        return sprite;
    }

    const hypoThumbCache = new Map();
    function getHypoThumbUrl(spec) {
        if (!spec || !spec.id) return '';
        if (hypoThumbCache.has(spec.id)) return hypoThumbCache.get(spec.id);
        const cv = makeHypoFrame(spec, 0.45, true);
        const url = `url("${cv.toDataURL('image/png')}")`;
        hypoThumbCache.set(spec.id, url);
        return url;
    }

    const thumbCache = new Map();
    function getLeptonThumbUrl(id) {
        if (thumbCache.has(id)) return thumbCache.get(id);
        let canvas = null;
        if (id === 'positron') canvas = makePositronFrame(0.35, true);
        else if (id === 'tau' || id === 'antitau') canvas = makeTauFrame(0.4, true, id === 'antitau');
        else if (id === 'muon' || id === 'antimuon') canvas = makeMuonFrame(0.4, true, id === 'antimuon');
        else if (id === 'nue' || id === 'antinue') canvas = makeNeutrinoFrame('e', 0.4, true, id === 'antinue');
        else if (id === 'numu' || id === 'antinumu') canvas = makeNeutrinoFrame('mu', 0.4, true, id === 'antinumu');
        else if (id === 'nutau' || id === 'antinutau') canvas = makeNeutrinoFrame('tau', 0.4, true, id === 'antinutau');
        const url = canvas ? `url("${canvas.toDataURL('image/png')}")` : '';
        thumbCache.set(id, url);
        return url;
    }

    return {
        makeQuarkSurface,
        makeManifoldFrame,
        makeRactonLoopsFrame,
        drawRactonLoops,
        getRactonLoopMeta,
        RACTON_LOOP_COUNT,
        makeTauFrame,
        makeMuonFrame,
        makeNeutrinoFrame,
        drawNeutrinoWake,
        getLeptonThumbUrl,
        makeOmierionFrame,
        getOmierionThumbUrl,
        OMIERION_EXTENT,
        makeJarionFrame,
        getJarionThumbUrl,
        JARION_EXTENT,
        JARION_POLE_OFFSET,
        makeIckraticFrame,
        getIckraticThumbUrl,
        ICKRATIC_EXTENT,
        makeIckraticPieceFrame,
        getIckraticPieceThumbUrl,
        ICKRATIC_PIECE_EXTENT,
        makeHacktonFrame,
        getHacktonThumbUrl,
        HACKTON_EXTENT,
        makePositronFrame,
        POSITRON_EXTENT,
        makeHypoFrame,
        getHypoThumbUrl,
        HYPO_EXTENT,
        TAU_EXTENT,
        MUON_EXTENT,
        NEUTRINO_EXTENT,
    };
})();
