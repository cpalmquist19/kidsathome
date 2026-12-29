// Core Arras.io-style rendering, shooting, drone/trap/missile physics, and camera engine.
// Cleanly separated from tanks.js so custom shapes & custom tanks can plug straight in.

window.ARRAS_ENGINE = (() => {
    const TAU = Math.PI * 2;
    const DEG = Math.PI / 180;
    const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
    const lerp = (a, b, t) => a + (b - a) * t;
    const rand = (a, b) => a + Math.random() * (b - a);

    // Classic Arras.io "normal" palette
    const PALETTE = {
        bg: '#cdcdcd',
        grid: '#c0c0c0',
        borderBg: '#b8b8b8',
        playerFill: '#3ca4cb',
        playerStroke: '#2d7b98',
        barrelFill: '#a7a7af',
        barrelStroke: '#74747d',
        squareFill: '#ffe869',
        squareStroke: '#bfae4e',
        triFill: '#fc7677',
        triStroke: '#bd5859',
        pentFill: '#768dfc',
        pentStroke: '#5869bd',
        hpBg: '#555555',
        hpFg: '#85e37d',
    };

    const ARENA_HALF = 2200;

    function darkenHex(hex, f = 0.72) {
        if (!hex || !hex.startsWith('#') || hex.length !== 7) return PALETTE.playerStroke;
        const r = Math.round(parseInt(hex.slice(1, 3), 16) * f);
        const g = Math.round(parseInt(hex.slice(3, 5), 16) * f);
        const b = Math.round(parseInt(hex.slice(5, 7), 16) * f);
        return `rgb(${r},${g},${b})`;
    }

    // ---------------- VECTOR SHAPE & TANK DRAWING ----------------
    function drawPolygon(ctx, r, sides, rot = 0) {
        ctx.beginPath();
        for (let i = 0; i < sides; i++) {
            const a = rot + (i * TAU) / sides;
            const px = Math.cos(a) * r;
            const py = Math.sin(a) * r;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
        }
        ctx.closePath();
    }

    function drawTrapShape(ctx, r, rot = 0) {
        ctx.beginPath();
        const pts = 6;
        for (let i = 0; i < pts; i++) {
            const a = rot + (i * TAU) / pts;
            const rad = i % 2 === 0 ? r * 1.18 : r * 0.48;
            const px = Math.cos(a) * rad;
            const py = Math.sin(a) * rad;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
        }
        ctx.closePath();
    }

    function drawStar(ctx, rOuter, rInner, points, rot = 0) {
        ctx.beginPath();
        for (let i = 0; i < points * 2; i++) {
            const a = rot + (i * Math.PI) / points;
            const rad = i % 2 === 0 ? rOuter : rInner;
            const px = Math.cos(a) * rad;
            const py = Math.sin(a) * rad;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
        }
        ctx.closePath();
    }

    function drawBarrel(ctx, gun, r, recoilAmt = 0, strokeW = 3.2) {
        ctx.save();
        ctx.rotate(gun.a * DEG);
        const kick = recoilAmt * r * 0.22;
        const x0 = (gun.x || 0) * r - kick;
        const len = gun.l * r;
        const w0 = (gun.w * r) / 2;
        const w1 = w0 * (gun.aspect ?? 1);
        const yOff = (gun.y || 0) * r;

        ctx.beginPath();
        ctx.moveTo(x0, yOff - w0);
        ctx.lineTo(x0 + len, yOff - w1);
        ctx.lineTo(x0 + len, yOff + w1);
        ctx.lineTo(x0, yOff + w0);
        ctx.closePath();

        ctx.fillStyle = PALETTE.barrelFill;
        ctx.strokeStyle = PALETTE.barrelStroke;
        ctx.lineWidth = strokeW;
        ctx.lineJoin = 'round';
        ctx.fill();
        ctx.stroke();
        ctx.restore();
    }

    function drawBody(ctx, bodyType, r, fill, stroke, strokeW = 3.6, spin = 0) {
        ctx.fillStyle = fill;
        ctx.strokeStyle = stroke;
        ctx.lineWidth = strokeW;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';

        if (bodyType === 'hexagon') {
            drawPolygon(ctx, r * 1.15, 6, spin);
        } else if (bodyType === 'square') {
            drawPolygon(ctx, r * 1.18, 4, Math.PI / 4 + spin);
        } else if (bodyType === 'pentagon') {
            drawPolygon(ctx, r * 1.18, 5, spin);
        } else if (bodyType === 'triangle') {
            drawPolygon(ctx, r * 1.24, 3, spin);
        } else if (bodyType === 'spike') {
            ctx.save();
            ctx.fillStyle = '#48484f';
            ctx.strokeStyle = '#333338';
            drawStar(ctx, r * 1.38, r * 0.90, 12, spin);
            ctx.fill();
            ctx.stroke();
            ctx.restore();
            ctx.beginPath();
            ctx.arc(0, 0, r * 0.96, 0, TAU);
        } else if (bodyType === 'star9') {
            drawStar(ctx, r * 1.14, r * 0.96, 9, spin);
        } else if (bodyType === 'star16') {
            drawPolygon(ctx, r * 1.04, 16, spin);
        } else {
            ctx.beginPath();
            ctx.arc(0, 0, r, 0, TAU);
        }
        ctx.fill();
        ctx.stroke();
    }

    function drawTank(ctx, tankDef, opts = {}) {
        const r = (opts.radius ?? 26) * (tankDef.bodyScale ?? 1);
        const angle = opts.angle ?? 0;
        const recoils = opts.recoils || [];
        const turretAngles = opts.turretAngles || [];
        const bodySpin = opts.bodySpin ?? 0;
        const alpha = opts.alpha ?? 1;
        const fill = tankDef.color || PALETTE.playerFill;
        const stroke = tankDef.stroke || (tankDef.color ? darkenHex(tankDef.color) : PALETTE.playerStroke);
        const sw = opts.strokeWidth ?? Math.max(2, r * 0.14);

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.rotate(angle);

        // Barrels behind body
        const guns = tankDef.guns || [];
        for (let i = 0; i < guns.length; i++) {
            drawBarrel(ctx, guns[i], r, recoils[i] || 0, sw * 0.92);
        }

        // Main tank body
        drawBody(ctx, tankDef.body || 'circle', r, fill, stroke, sw, bodySpin);

        // Mounted auto-turrets drawn on top!
        const turrets = tankDef.turrets || [];
        for (let i = 0; i < turrets.length; i++) {
            const tu = turrets[i];
            ctx.save();
            ctx.translate((tu.x || 0) * r, (tu.y || 0) * r);
            // turretAngles[i] is absolute world angle; subtract body angle
            const ta = turretAngles[i] !== undefined ? turretAngles[i] - angle : (tu.a || 0) * DEG;
            ctx.rotate(ta);
            const tr = (tu.r || 0.44) * r;
            for (const tg of (tu.guns || [])) {
                drawBarrel(ctx, tg, tr, 0, Math.max(1.4, sw * 0.7));
            }
            ctx.beginPath();
            ctx.arc(0, 0, tr, 0, TAU);
            ctx.fillStyle = PALETTE.barrelFill;
            ctx.strokeStyle = PALETTE.barrelStroke;
            ctx.lineWidth = Math.max(1.5, sw * 0.75);
            ctx.fill();
            ctx.stroke();
            ctx.restore();
        }

        ctx.restore();
    }

    function drawTankThumbnail(canvas, tankDef) {
        const ctx = canvas.getContext('2d');
        const w = canvas.width;
        const h = canvas.height;
        ctx.clearRect(0, 0, w, h);
        ctx.save();
        ctx.translate(w / 2, h / 2);
        const scale = tankDef.bodyScale ? Math.min(1, 1.15 / tankDef.bodyScale) : 1;
        drawTank(ctx, tankDef, {
            radius: Math.min(w, h) * 0.21 * scale,
            angle: -Math.PI * 0.14,
            strokeWidth: 2.1,
        });
        ctx.restore();
    }

    // ---------------- COMPLETE ARRAS.IO SHAPE RENDERING ----------------
    function drawSierpinski(ctx, ax, ay, bx, by, cx, cy, depth) {
        if (depth <= 0) {
            ctx.beginPath();
            ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.lineTo(cx, cy); ctx.closePath();
            ctx.fill(); ctx.stroke();
            return;
        }
        const abx = (ax + bx) / 2, aby = (ay + by) / 2;
        const bcx = (bx + cx) / 2, bcy = (by + cy) / 2;
        const cax = (cx + ax) / 2, cay = (cy + ay) / 2;
        drawSierpinski(ctx, ax, ay, abx, aby, cax, cay, depth - 1);
        drawSierpinski(ctx, abx, aby, bx, by, bcx, bcy, depth - 1);
        drawSierpinski(ctx, cax, cay, bcx, bcy, cx, cy, depth - 1);
    }

    function formatBigNum(n) {
        if (!Number.isFinite(n)) return '∞';
        if (Math.abs(n) < 1e6) return Math.floor(n).toLocaleString();
        const units = [
            [1e303, 'centillion'], [1e100, 'googol'], [1e90, 'novemvigintillion'], [1e87, 'octovigintillion'],
            [1e84, 'septenvigintillion'], [1e81, 'sexvigintillion'], [1e78, 'quinvigintillion'],
            [1e75, 'quattuorvigintillion'], [1e72, 'tresvigintillion'], [1e69, 'duovigintillion'],
            [1e66, 'unvigintillion'], [1e63, 'vigintillion'], [1e60, 'novemdecillion'],
            [1e57, 'octodecillion'], [1e54, 'septendecillion'], [1e51, 'sexdecillion'],
            [1e48, 'quindecillion'], [1e45, 'quattuordecillion'], [1e42, 'tredecillion'],
            [1e39, 'duodecillion'], [1e36, 'undecillion'], [1e33, 'decillion'],
            [1e30, 'nonillion'], [1e27, 'octillion'], [1e24, 'septillion'],
            [1e21, 'sextillion'], [1e18, 'quintillion'], [1e15, 'quadrillion'],
            [1e12, 'trillion'], [1e9, 'billion'], [1e6, 'million'],
        ];
        for (const [val, name] of units) {
            if (Math.abs(n) >= val) return `${(n / val).toFixed(2)} ${name}`;
        }
        return n.toExponential(2);
    }

    // Cached high-detail Mandelbrot Set fractal sprite (rendered once -> 60 FPS forever!)
    let cachedMandelbrot = null;
    function getMandelbrotCanvas() {
        if (cachedMandelbrot) return cachedMandelbrot;
        const size = 256;
        const cv = document.createElement('canvas');
        cv.width = size;
        cv.height = size;
        const cctx = cv.getContext('2d');
        const img = cctx.createImageData(size, size);
        const data = img.data;
        const maxIter = 72;

        // Classic colorful Mandelbrot frame centered at (-0.52, 0)
        for (let py = 0; py < size; py++) {
            const y0 = ((py / size) - 0.5) * 2.55;
            for (let px = 0; px < size; px++) {
                const x0 = ((px / size) - 0.5) * 2.75 - 0.52;
                let x = 0, y = 0, iter = 0;
                while (x * x + y * y <= 4 && iter < maxIter) {
                    const xt = x * x - y * y + x0;
                    y = 2 * x * y + y0;
                    x = xt;
                    iter++;
                }
                const idx = (py * size + px) * 4;
                if (iter === maxIter) {
                    // Deep cosmic black-indigo Mandelbrot cardioid interior!
                    data[idx] = 10;
                    data[idx + 1] = 6;
                    data[idx + 2] = 28;
                    data[idx + 3] = 255;
                } else {

                    // Smooth continuous escape coloring (only draw close radiant boundary bands!)
                    const logZn = Math.log(x * x + y * y) / 2;
                    const nu = Math.log(Math.max(1e-6, logZn / Math.LN2)) / Math.LN2;
                    const smooth = iter + 1 - nu;
                    if (smooth < 3.4) {
                        data[idx + 3] = 0; // transparent outer background so it floats seamlessly on the grid!
                    } else {

                        const t = (smooth * 0.085) % 1;
                        // Electric blue -> cyan -> gold -> magenta -> indigo gradient!
                        const r = Math.round(128 + 127 * Math.sin(TAU * (t + 0.0)));
                        const g = Math.round(128 + 127 * Math.sin(TAU * (t + 0.33)));
                        const b = Math.round(128 + 127 * Math.sin(TAU * (t + 0.67)));
                        data[idx] = r;
                        data[idx + 1] = g;
                        data[idx + 2] = b;
                        data[idx + 3] = Math.min(255, Math.round((smooth - 3.4) * 190));
                    }
                }
            }
        }
        cctx.putImageData(img, 0, 0);
        cachedMandelbrot = cv;
        return cv;
    }

    function makeSpecialFill(ctx, def, r, time, fallback) {
        if (def.rainbow) {
            const g = ctx.createLinearGradient(-r, -r, r, r);
            const h = (time * 95) % 360;
            g.addColorStop(0.0, `hsl(${h}, 92%, 58%)`);
            g.addColorStop(0.35, `hsl(${(h + 95) % 360}, 92%, 58%)`);
            g.addColorStop(0.7, `hsl(${(h + 195) % 360}, 92%, 58%)`);
            g.addColorStop(1.0, `hsl(${(h + 290) % 360}, 92%, 58%)`);
            return g;
        }
        if (def.trans) {
            const g = ctx.createLinearGradient(-r, -r, r, r);
            g.addColorStop(0.0, '#55cdfc');
            g.addColorStop(0.28, '#f7a8b8');
            g.addColorStop(0.5, '#ffffff');
            g.addColorStop(0.72, '#f7a8b8');
            g.addColorStop(1.0, '#55cdfc');
            return g;
        }
        if (def.specialFill === 'supernova') {
            const g = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r * 1.1);
            g.addColorStop(0.0, '#0f172a');
            g.addColorStop(0.38, '#166534');
            g.addColorStop(0.68, '#b45309');
            g.addColorStop(1.0, '#0284c7');
            return g;
        }
        if (def.specialFill === 'kilonova') {
            const g = ctx.createLinearGradient(-r, 0, r, 0);
            g.addColorStop(0.0, '#f97316');
            g.addColorStop(0.35, '#fde047');
            g.addColorStop(0.68, '#38bdf8');
            g.addColorStop(1.0, '#22d3ee');
            return g;
        }
        if (def.specialFill === 'abyssal') {
            const g = ctx.createLinearGradient(-r, -r, r, r);
            g.addColorStop(0.0, '#1f2937');
            g.addColorStop(0.55, '#374151');
            g.addColorStop(1.0, '#ef4444');
            return g;
        }
        if (def.specialFill === 'demonic') {
            const g = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 1.05);
            g.addColorStop(0.0, '#dc2626');
            g.addColorStop(0.65, '#991b1b');
            g.addColorStop(1.0, '#450a0a');
            return g;
        }
        if (def.specialFill === 'glitch_green') {
            const g = ctx.createLinearGradient(-r, -r, r, r);
            g.addColorStop(0.0, '#052e16');
            g.addColorStop(0.5, '#22c55e');
            g.addColorStop(1.0, '#0f172a');
            return g;
        }
        return fallback;
    }

    function drawNestedPolys(ctx, r, sides, nestCount) {
        for (let k = 1; k <= nestCount; k++) {
            const frac = Math.pow(0.76, k);
            const rot = k * (Math.PI / sides);
            drawPolygon(ctx, r * frac, sides, rot);
            ctx.stroke();
        }
    }

    function drawOmegaRelicShell(ctx, r, sides, fill, stroke, hitFlash, time, def) {
        const paint = hitFlash > 0 ? '#fff' : makeSpecialFill(ctx, def, r, time, fill);
        if (def.armored) {
            drawPolygon(ctx, r * 1.15, sides, 0);
            ctx.fillStyle = '#374151'; ctx.strokeStyle = '#111827'; ctx.fill(); ctx.stroke();
        }
        drawPolygon(ctx, r * 1.0, sides, 0);
        ctx.fillStyle = paint;
        ctx.strokeStyle = stroke;
        ctx.fill(); ctx.stroke();

        // Iconic double triangular Relic edge guards with colored gems!
        for (let i = 0; i < sides; i++) {
            const a0 = (i * TAU) / sides;
            const a1 = ((i + 1) * TAU) / sides;
            const edgeAng = Math.atan2(Math.sin(a1) - Math.sin(a0), Math.cos(a1) - Math.cos(a0));
            for (const tPos of [0.30, 0.70]) {
                const mx = lerp(Math.cos(a0), Math.cos(a1), tPos) * r * 0.96;
                const my = lerp(Math.sin(a0), Math.sin(a1), tPos) * r * 0.96;
                ctx.save();
                ctx.translate(mx, my);
                ctx.rotate(edgeAng);
                const gw = r * 0.22;
                ctx.beginPath();
                ctx.moveTo(-gw, -gw * 0.35); ctx.lineTo(gw, -gw * 0.35);
                ctx.lineTo(gw * 0.65, gw * 0.52); ctx.lineTo(-gw * 0.65, gw * 0.52);
                ctx.closePath();
                ctx.fillStyle = hitFlash > 0 ? '#fff' : '#9ca3af';
                ctx.strokeStyle = '#374151';
                ctx.fill(); ctx.stroke();
                ctx.beginPath();
                ctx.moveTo(0, -gw * 0.22); ctx.lineTo(gw * 0.42, gw * 0.36); ctx.lineTo(-gw * 0.42, gw * 0.36);
                ctx.closePath();
                ctx.fillStyle = paint; ctx.fill(); ctx.stroke();
                ctx.restore();
            }
        }

        // Crisp white inner band
        drawPolygon(ctx, r * 0.68, sides, 0);
        ctx.fillStyle = hitFlash > 0 ? '#fff' : '#f1f5f9';
        ctx.strokeStyle = stroke;
        ctx.fill(); ctx.stroke();

        // Inner nested core polygon!
        drawPolygon(ctx, r * 0.42, sides, 0);
        ctx.fillStyle = paint;
        ctx.fill(); ctx.stroke();
        if (def.nest) drawNestedPolys(ctx, r * 0.42, sides, Math.min(3, def.nest));
    }

    function drawShapeEntity(ctx, def, r, angle, time, hitFlash = 0, turretAngle = 0) {
        let fill = def.fill || '#ffe869';
        let stroke = def.stroke || '#bfae4e';
        if (def.rainbow) {
            const hue = (time * 140) % 360;
            fill = `hsl(${hue}, 92%, 62%)`;
            stroke = `hsl(${hue}, 92%, 38%)`;
        } else if (def.epilepsy) {
            // Safe slow smooth crossfade between classic red & blue (no rapid strobe!)
            const mix = 0.5 + 0.5 * Math.sin(time * 2.2);
            const r = Math.round(lerp(239, 59, mix));
            const g = Math.round(lerp(68, 130, mix));
            const b = Math.round(lerp(68, 246, mix));
            fill = `rgb(${r},${g},${b})`;
            stroke = mix < 0.5 ? '#1d4ed8' : '#b91c1c';
        }
        if (hitFlash > 0) {
            fill = '#ffffff';
            stroke = '#ffd0d0';
        }

        ctx.save();
        if (def.alpha !== undefined) ctx.globalAlpha = def.alpha;
        if (def.glow && hitFlash <= 0) {
            ctx.shadowColor = def.glow;
            ctx.shadowBlur = Math.min(24, r * 0.65);
        }
        ctx.lineJoin = def.sharp ? 'miter' : 'round';
        ctx.lineCap = 'round';
        const sw = Math.max(2.2, Math.min(5.2, r * 0.12));
        ctx.lineWidth = sw;
        ctx.fillStyle = fill;
        ctx.strokeStyle = stroke;

        const kind = def.render || 'poly';
        // Radiant / Luminous / Divine spiky aura behind shape!
        if ((def.auraRays || def.auraHalo) && hitFlash <= 0) {
            ctx.save();
            ctx.rotate(angle * 0.5 + time * 0.35);
            if (def.auraHalo) {
                const hg = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 1.9);
                const hc = def.auraColor || def.glow || fill;
                hg.addColorStop(0, hc);
                hg.addColorStop(1, 'rgba(255,255,255,0)');
                ctx.globalAlpha = (def.alpha ?? 1) * 0.48;
                ctx.fillStyle = hg;
                ctx.beginPath(); ctx.arc(0, 0, r * 1.9, 0, TAU); ctx.fill();
                ctx.globalAlpha = def.alpha ?? 1;
            }
            if (def.auraRays) {
                const rays = def.auraRays;
                ctx.fillStyle = def.auraColor || fill;
                ctx.globalAlpha = (def.alpha ?? 1) * 0.58;
                for (let i = 0; i < rays; i++) {
                    const a = (i * TAU) / rays;
                    const len = def.auraLong ? r * 2.15 : (def.auraJagged ? r * (1.45 + (i % 2) * 0.45) : r * 1.55);
                    ctx.beginPath();
                    ctx.moveTo(Math.cos(a - 0.22) * r * 0.5, Math.sin(a - 0.22) * r * 0.5);
                    ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
                    ctx.lineTo(Math.cos(a + 0.22) * r * 0.5, Math.sin(a + 0.22) * r * 0.5);
                    ctx.closePath();
                    ctx.fill();
                }
            }
            ctx.restore();
        }
        ctx.save();
        ctx.rotate(angle);

        if (kind === 'circle') {
            ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill(); ctx.stroke();
        } else if (kind === 'concentric_egg') {
            for (const f of [1.0, 0.66, 0.36]) {
                ctx.beginPath(); ctx.arc(0, 0, r * f, 0, TAU);
                ctx.fillStyle = hitFlash > 0 ? '#fff' : fill;
                ctx.strokeStyle = stroke;
                ctx.globalAlpha = (def.alpha ?? 1) * (0.45 + f * 0.35);
                ctx.fill(); ctx.stroke();
            }
        } else if (kind === 'hardshell_egg') {
            drawPolygon(ctx, r, 6, 0);
            ctx.fillStyle = hitFlash > 0 ? '#fff' : '#64748b'; ctx.strokeStyle = '#334155'; ctx.fill(); ctx.stroke();
            ctx.beginPath(); ctx.arc(0, 0, r * 0.62, 0, TAU);
            ctx.fillStyle = hitFlash > 0 ? '#fff' : '#e2e8f0'; ctx.strokeStyle = '#475569'; ctx.fill(); ctx.stroke();
        } else if (kind === 'fried_egg') {
            ctx.beginPath(); ctx.ellipse(0, 0, r * 1.08, r * 0.94, 0, 0, TAU);
            ctx.fillStyle = hitFlash > 0 ? '#fff' : '#ffffff'; ctx.strokeStyle = '#94a3b8'; ctx.fill(); ctx.stroke();
            ctx.beginPath(); ctx.arc(r * 0.08, -r * 0.04, r * 0.38, 0, TAU);
            ctx.fillStyle = hitFlash > 0 ? '#fff' : '#facc15'; ctx.strokeStyle = '#b45309'; ctx.fill(); ctx.stroke();
        } else if (kind === 'fried_hardshell') {
            ctx.beginPath(); ctx.arc(0, 0, r * 1.04, 0, TAU);
            ctx.fillStyle = hitFlash > 0 ? '#fff' : '#ffffff'; ctx.strokeStyle = '#94a3b8'; ctx.fill(); ctx.stroke();
            drawPolygon(ctx, r * 0.34, 6, 0);
            ctx.fillStyle = '#ca8a04'; ctx.strokeStyle = '#713f12'; ctx.fill(); ctx.stroke();
            ctx.beginPath(); ctx.arc(0, 0, r * 0.21, 0, TAU);
            ctx.fillStyle = '#fde047'; ctx.fill(); ctx.stroke();
        } else if (kind === 'ribbon') {
            ctx.strokeStyle = '#9f4e52'; ctx.fillStyle = hitFlash > 0 ? '#fff' : '#e38a8c';
            for (const off of [-r * 0.42, r * 0.42]) {
                ctx.fillRect(off - r * 0.4, off - r * 0.4, r * 0.8, r * 0.8);
                ctx.strokeRect(off - r * 0.4, off - r * 0.4, r * 0.8, r * 0.8);
            }
            ctx.fillStyle = '#eab308'; ctx.strokeStyle = '#713f12';
            ctx.fillRect(-r * 0.46, -r * 0.46, r * 0.92, r * 0.92);
            ctx.strokeRect(-r * 0.46, -r * 0.46, r * 0.92, r * 0.92);
            ctx.beginPath(); ctx.arc(0, 0, r * 0.32, 0, TAU);
            ctx.fillStyle = '#94a3b8'; ctx.strokeStyle = '#475569'; ctx.fill(); ctx.stroke();
        } else if (kind === 'senior') {
            drawPolygon(ctx, r, 5, 0); ctx.fill(); ctx.stroke();
            ctx.strokeStyle = '#334155'; ctx.fillStyle = '#334155'; ctx.lineWidth = Math.max(1.6, r * 0.06);
            ctx.beginPath();
            ctx.moveTo(-r * 0.38, -r * 0.14); ctx.lineTo(-r * 0.12, -r * 0.10);
            ctx.moveTo(r * 0.12, -r * 0.10); ctx.lineTo(r * 0.38, -r * 0.14);
            ctx.moveTo(-r * 0.18, r * 0.24); ctx.lineTo(r * 0.18, r * 0.24);
            ctx.moveTo(-r * 0.24, -r * 0.26); ctx.lineTo(r * 0.24, -r * 0.26);
            ctx.stroke();
            ctx.fillRect(-r * 0.26, -r * 0.05, r * 0.08, r * 0.08);
            ctx.fillRect(r * 0.18, -r * 0.05, r * 0.08, r * 0.08);
        } else if (kind === 'flair_e') {
            ctx.fillStyle = hitFlash > 0 ? '#fff' : fill; ctx.strokeStyle = stroke;
            const s = r * 0.95;
            ctx.beginPath();
            ctx.moveTo(-s * 0.65, -s); ctx.lineTo(s * 0.65, -s); ctx.lineTo(s * 0.65, -s * 0.56);
            ctx.lineTo(-s * 0.16, -s * 0.56); ctx.lineTo(-s * 0.16, -s * 0.22);
            ctx.lineTo(s * 0.45, -s * 0.22); ctx.lineTo(s * 0.45, s * 0.22);
            ctx.lineTo(-s * 0.16, s * 0.22); ctx.lineTo(-s * 0.16, s * 0.56);
            ctx.lineTo(s * 0.65, s * 0.56); ctx.lineTo(s * 0.65, s); ctx.lineTo(-s * 0.65, s);
            ctx.closePath(); ctx.fill(); ctx.stroke();
        } else if (kind === 'protected_pent') {
            ctx.strokeStyle = '#4b5563'; ctx.lineWidth = Math.max(2.5, r * 0.14);
            ctx.beginPath(); ctx.arc(0, 0, r * 1.15, 0, TAU); ctx.stroke();
            for (let i = 0; i < 5; i++) {
                const a = (i * TAU) / 5;
                ctx.beginPath(); ctx.arc(Math.cos(a) * r * 1.15, Math.sin(a) * r * 1.15, r * 0.28, 0, TAU);
                ctx.fillStyle = '#6b7280'; ctx.strokeStyle = '#374151'; ctx.fill(); ctx.stroke();
            }
            drawPolygon(ctx, r * 0.82, 5, 0);
            ctx.fillStyle = hitFlash > 0 ? '#fff' : fill; ctx.strokeStyle = stroke; ctx.fill(); ctx.stroke();
        } else if (kind === 'swarm_cluster') {
            const offs = [[-0.45, -0.32], [0.42, -0.26], [0, 0.05], [-0.36, 0.36], [0.38, 0.32]];
            for (const [ox, oy] of offs) {
                ctx.save(); ctx.translate(ox * r, oy * r); ctx.rotate(ox * 2);
                drawPolygon(ctx, r * 0.54, 5, 0); ctx.fill(); ctx.stroke();
                ctx.restore();
            }
        } else if (kind === 'splitter_lines') {
            drawPolygon(ctx, r, def.sides || 6, 0); ctx.fill(); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(-r, 0); ctx.lineTo(r, 0); ctx.stroke();
        } else if (kind === 'splitter_pie') {
            const n = def.sides || 10;
            for (let i = 0; i < n; i++) {
                const a0 = (i * TAU) / n + 0.05;
                const a1 = ((i + 1) * TAU) / n - 0.05;
                ctx.beginPath();
                ctx.moveTo(Math.cos((a0 + a1) / 2) * r * 0.14, Math.sin((a0 + a1) / 2) * r * 0.14);
                ctx.lineTo(Math.cos(a0) * r, Math.sin(a0) * r);
                ctx.lineTo(Math.cos(a1) * r, Math.sin(a1) * r);
                ctx.closePath(); ctx.fill(); ctx.stroke();
            }
        } else if (kind === 'asc_square') {
            for (let k = 0; k < 3; k++) {
                ctx.save(); ctx.rotate(k * 0.32);
                const s = r * (1.0 - k * 0.16);
                ctx.fillStyle = k === 1 ? '#1f2937' : '#ffffff';
                ctx.fillRect(-s * 0.72, -s * 0.72, s * 1.44, s * 1.44);
                ctx.strokeRect(-s * 0.72, -s * 0.72, s * 1.44, s * 1.44);
                ctx.restore();
            }
        } else if (kind === 'asc_splitter') {
            for (let k = 0; k < 4; k++) {
                const a = (k * TAU) / 4;
                ctx.save(); ctx.translate(Math.cos(a) * r * 0.42, Math.sin(a) * r * 0.42); ctx.rotate(Math.PI / 4);
                ctx.fillStyle = '#f8fafc'; ctx.strokeStyle = '#1e293b';
                ctx.fillRect(-r * 0.32, -r * 0.32, r * 0.64, r * 0.64);
                ctx.strokeRect(-r * 0.32, -r * 0.32, r * 0.64, r * 0.64);
                ctx.restore();
            }
            drawPolygon(ctx, r * 0.28, 4, Math.PI / 4);
            ctx.fillStyle = '#7e22ce'; ctx.fill(); ctx.stroke();
        } else if (kind === 'omega_relic') {
            drawOmegaRelicShell(ctx, r, def.sides || 5, fill, stroke, hitFlash, time, def);
            if (def.orbitOrbs) {
                for (let k = 0; k < def.orbitOrbs; k++) {
                    const a = time * 1.8 + (k * TAU) / def.orbitOrbs;
                    ctx.beginPath(); ctx.arc(Math.cos(a) * r * 1.25, Math.sin(a) * r * 1.25, r * 0.14, 0, TAU);
                    ctx.fillStyle = '#14532d'; ctx.fill();
                }
            }
        } else if (kind === 'astral_dodec_relic') {
            drawOmegaRelicShell(ctx, r, 5, '#e0f2fe', '#94a3b8', hitFlash, time, def);
            ctx.save();
            drawPolygon(ctx, r * 0.38, 10, time * 0.4);
            ctx.fillStyle = '#dbeafe'; ctx.strokeStyle = '#93c5fd'; ctx.fill(); ctx.stroke();
            drawPolygon(ctx, r * 0.22, 5, 0); ctx.stroke();
            ctx.restore();
        } else if (kind === 'mega_relic_icosa') {
            drawOmegaRelicShell(ctx, r * 1.02, 6, fill, stroke, hitFlash, time, def);
            ctx.save();
            drawPolygon(ctx, r * 0.48, 6, time * 0.3);
            ctx.fillStyle = hitFlash > 0 ? '#fff' : makeSpecialFill(ctx, def, r * 0.5, time, fill);
            ctx.strokeStyle = '#1e293b'; ctx.fill(); ctx.stroke();
            drawPolygon(ctx, r * 0.28, 3, Math.PI / 6); ctx.stroke();
            ctx.restore();
        } else if (kind === 'omega_circle') {
            ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fillStyle = stroke; ctx.fill(); ctx.stroke();
            ctx.beginPath(); ctx.arc(0, 0, r * 0.74, 0, TAU); ctx.fillStyle = fill; ctx.fill(); ctx.stroke();
            ctx.beginPath(); ctx.arc(0, 0, r * 0.42, 0, TAU); ctx.fillStyle = '#ffffff'; ctx.globalAlpha = (def.alpha ?? 1) * 0.35; ctx.fill();
        } else if (kind === 'tetrahedron') {
            // 5th Platonic solid: shaded 3D rotating triangular pyramid!
            const h = r * 1.05;
            const top = [0, -h];
            const left = [-h * 0.92, h * 0.56];
            const right = [h * 0.92, h * 0.56];
            const mid = [Math.sin(time * 1.6) * h * 0.22, h * 0.24];
            ctx.beginPath(); ctx.moveTo(...top); ctx.lineTo(...left); ctx.lineTo(...mid); ctx.closePath();
            ctx.fillStyle = hitFlash > 0 ? '#fff' : fill; ctx.fill(); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(...top); ctx.lineTo(...right); ctx.lineTo(...mid); ctx.closePath();
            ctx.fillStyle = hitFlash > 0 ? '#fff' : stroke; ctx.fill(); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(...left); ctx.lineTo(...right); ctx.lineTo(...mid); ctx.closePath();
            ctx.fillStyle = hitFlash > 0 ? '#fff' : fill; ctx.globalAlpha = (def.alpha ?? 1) * 0.85; ctx.fill(); ctx.stroke();
        } else if (kind === 'poly') {
            if (def.armored) {
                // Classic Arras.io grey steel outer armor shell!
                ctx.save();
                drawPolygon(ctx, r * 1.18, def.sides || 4, 0);
                ctx.fillStyle = '#94a3b8';
                ctx.strokeStyle = '#475569';
                ctx.fill(); ctx.stroke();
                ctx.restore();
            }
            if (def.specialFill && hitFlash <= 0) {
                ctx.fillStyle = makeSpecialFill(ctx, def, r, time, fill);
            }
            if (def.trans && hitFlash <= 0) {
                const grad = ctx.createLinearGradient(0, -r, 0, r);
                grad.addColorStop(0.0, '#55cdfc');
                grad.addColorStop(0.28, '#f7a8b8');
                grad.addColorStop(0.5, '#ffffff');
                grad.addColorStop(0.72, '#f7a8b8');
                grad.addColorStop(1.0, '#55cdfc');
                ctx.fillStyle = grad;
            }
            drawPolygon(ctx, def.armored ? r * 0.86 : r, def.sides || 4, 0);
            ctx.fill(); ctx.stroke();
            if (def.nest) drawNestedPolys(ctx, def.armored ? r * 0.86 : r, def.sides || 4, def.nest);
        } else if (kind === 'relic_poly') {
            // Magic Maze Relic: steel outer plate + inner colored polygon gems!
            const sides = def.sides || 4;
            drawPolygon(ctx, r, sides, 0);
            ctx.fillStyle = hitFlash > 0 ? '#fff' : '#8b95a5';
            ctx.strokeStyle = '#334155';
            ctx.fill(); ctx.stroke();
            drawPolygon(ctx, r * 0.64, sides, 0);
            ctx.fillStyle = hitFlash > 0 ? '#fff' : fill;
            ctx.strokeStyle = '#1e293b';
            ctx.fill(); ctx.stroke();
            const gemCols = ['#38bdf8', '#fb7185', '#fde047', '#4ade80', '#c084fc'];
            for (let i = 0; i < sides; i++) {
                const a = (i * TAU) / sides;
                ctx.fillStyle = gemCols[i % gemCols.length];
                ctx.beginPath();
                ctx.arc(Math.cos(a) * r * 0.78, Math.sin(a) * r * 0.78, Math.max(2.6, r * 0.11), 0, TAU);
                ctx.fill();
            }
        } else if (kind === 'omega') {
            drawPolygon(ctx, r * 1.02, def.sides || 6, 0);
            ctx.fillStyle = stroke; ctx.fill(); ctx.stroke();
            drawPolygon(ctx, r * 0.78, def.sides || 6, Math.PI / (def.sides || 6));
            ctx.fillStyle = fill; ctx.fill(); ctx.stroke();
            drawPolygon(ctx, r * 0.44, def.sides || 6, 0);
            ctx.fillStyle = '#ffffff'; ctx.globalAlpha = (def.alpha ?? 1) * 0.35; ctx.fill();
        } else if (kind === 'megagon') {
            // 120-vertex shimmering cosmic mega-gon representing ~3.45e69 sides!
            const paint = hitFlash > 0 ? '#fff' : makeSpecialFill(ctx, def, r, time, fill);
            drawPolygon(ctx, r, def.sides || 120, 0);
            ctx.fillStyle = paint;
            ctx.strokeStyle = '#1e1b4b';
            ctx.fill(); ctx.stroke();
            // Subtle prism facet spokes so you can feel the absurd vertex density!
            ctx.strokeStyle = 'rgba(255,255,255,0.42)';
            ctx.lineWidth = Math.max(1.0, r * 0.008);
            const spokes = 48;
            ctx.beginPath();
            for (let i = 0; i < spokes; i++) {
                const a = (i * TAU) / spokes;
                ctx.moveTo(Math.cos(a) * r * 0.56, Math.sin(a) * r * 0.56);
                ctx.lineTo(Math.cos(a) * r * 0.99, Math.sin(a) * r * 0.99);
            }
            ctx.stroke();
            // Inner rotating glowing rings
            drawPolygon(ctx, r * 0.72, 36, -time * 0.3);
            ctx.strokeStyle = 'rgba(255,255,255,0.75)';
            ctx.lineWidth = Math.max(1.8, r * 0.015);
            ctx.stroke();
            drawPolygon(ctx, r * 0.46, 24, time * 0.45);
            ctx.fillStyle = hitFlash > 0 ? '#fff' : 'rgba(15,23,42,0.55)';
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#ffffff';
            ctx.font = `900 ${Math.max(11, Math.round(r * 0.14))}px Ubuntu, system-ui, sans-serif`;
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.rotate(-angle);
            ctx.fillText('10⁶⁹-gon', 0, 1);
        } else if (kind === 'star') {
            drawStar(ctx, r * 1.12, r * 0.48, def.points || 5, 0);
            ctx.fill(); ctx.stroke();
        } else if (kind === 'gem') {
            drawPolygon(ctx, r, 6, 0);
            ctx.fill(); ctx.stroke();
            drawPolygon(ctx, r * 0.56, 6, 0);
            ctx.fillStyle = hitFlash > 0 ? '#fff' : '#cffafe';
            ctx.fill(); ctx.stroke();
            for (let i = 0; i < 6; i++) {
                const a = (i * TAU) / 6;
                ctx.beginPath();
                ctx.moveTo(Math.cos(a) * r * 0.56, Math.sin(a) * r * 0.56);
                ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
                ctx.stroke();
            }
        } else if (kind === 'relic') {
            drawPolygon(ctx, r, 8, 0); ctx.fill(); ctx.stroke();
            ctx.strokeStyle = hitFlash > 0 ? '#fff' : '#115e59';
            ctx.lineWidth = sw * 0.8;
            ctx.beginPath(); ctx.arc(0, 0, r * 0.55, 0, TAU); ctx.stroke();
            drawPolygon(ctx, r * 0.32, 4, Math.PI / 4);
            ctx.fillStyle = '#99f6e4'; ctx.fill(); ctx.stroke();
        } else if (kind === 'splitter') {
            drawPolygon(ctx, r, 6, 0); ctx.fill(); ctx.stroke();
            ctx.beginPath();
            for (let i = 0; i < 3; i++) {
                const a = (i * TAU) / 3;
                ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
            }
            ctx.stroke();
        } else if (kind === 'rock') {
            ctx.beginPath();
            const pts = 9;
            for (let i = 0; i < pts; i++) {
                const a = (i * TAU) / pts;
                const rad = r * (0.78 + ((i * 37) % 10) * 0.032);
                const px = Math.cos(a) * rad, py = Math.sin(a) * rad;
                if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
            }
            ctx.closePath(); ctx.fill(); ctx.stroke();
        } else if (kind === 'wall') {
            ctx.fillRect(-r * 0.9, -r * 0.9, r * 1.8, r * 1.8);
            ctx.strokeRect(-r * 0.9, -r * 0.9, r * 1.8, r * 1.8);
            ctx.fillStyle = 'rgba(255,255,255,0.16)';
            ctx.fillRect(-r * 0.65, -r * 0.65, r * 1.3, r * 1.3);
        } else if (kind === 'egg_trio') {
            for (let i = 0; i < 3; i++) {
                const a = (i * TAU) / 3;
                ctx.beginPath();
                ctx.arc(Math.cos(a) * r * 0.48, Math.sin(a) * r * 0.48, r * 0.42, 0, TAU);
                ctx.fill(); ctx.stroke();
            }
        } else if (kind === 'donut') {
            ctx.beginPath();
            ctx.arc(0, 0, r, 0, TAU);
            ctx.arc(0, 0, r * 0.46, 0, TAU, true);
            ctx.fill('evenodd');
            ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke();
            ctx.beginPath(); ctx.arc(0, 0, r * 0.46, 0, TAU); ctx.stroke();
        } else if (kind === 'glitch') {
            const half = r * 0.9;
            ctx.fillStyle = Math.sin(time * 24) > 0 ? '#ff00ff' : '#000000';
            ctx.fillRect(-half, -half, half, half);
            ctx.fillRect(0, 0, half, half);
            ctx.fillStyle = Math.sin(time * 24) > 0 ? '#000000' : '#ff00ff';
            ctx.fillRect(0, -half, half, half);
            ctx.fillRect(-half, 0, half, half);
            ctx.strokeStyle = '#ff66ff';
            ctx.strokeRect(-half, -half, half * 2, half * 2);
        } else if (kind === 'void') {
            const pulse = 1 + Math.sin(time * 5) * 0.08;
            const g = ctx.createRadialGradient(0, 0, r * 0.25, 0, 0, r * 1.25 * pulse);
            g.addColorStop(0, '#000000');
            g.addColorStop(0.55, '#3b0764');
            g.addColorStop(1, 'rgba(168,85,247,0)');
            ctx.fillStyle = g;
            ctx.beginPath(); ctx.arc(0, 0, r * 1.25 * pulse, 0, TAU); ctx.fill();
            ctx.fillStyle = '#07020e';
            ctx.strokeStyle = '#c084fc';
            ctx.beginPath(); ctx.arc(0, 0, r * 0.72, 0, TAU); ctx.fill(); ctx.stroke();
        } else if (kind === 'sentry') {
            drawPolygon(ctx, r, 3, 0); ctx.fill(); ctx.stroke();
        } else if (kind === 'cube3d') {
            const a = r * 0.95;
            const dx = a * 0.86, dy = a * 0.5;
            const sf = (def.specialFill || def.rainbow || def.trans) ? makeSpecialFill(ctx, def, r, time, fill) : null;
            ctx.beginPath(); ctx.moveTo(0, -a); ctx.lineTo(dx, -dy); ctx.lineTo(0, 0); ctx.lineTo(-dx, -dy); ctx.closePath();
            ctx.fillStyle = hitFlash > 0 ? '#fff' : (sf || '#7dd3fc'); ctx.fill(); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(-dx, -dy); ctx.lineTo(0, 0); ctx.lineTo(0, a); ctx.lineTo(-dx, dy); ctx.closePath();
            ctx.fillStyle = hitFlash > 0 ? '#fff' : (sf || '#38bdf8'); ctx.fill(); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(dx, -dy); ctx.lineTo(0, 0); ctx.lineTo(0, a); ctx.lineTo(dx, dy); ctx.closePath();
            ctx.fillStyle = hitFlash > 0 ? '#fff' : (sf || '#0284c7'); ctx.fill(); ctx.stroke();
            if (def.nest) {
                ctx.beginPath();
                ctx.moveTo(0, -a * 0.5); ctx.lineTo(dx * 0.5, dy * 0.5); ctx.lineTo(-dx * 0.5, dy * 0.5); ctx.closePath();
                ctx.stroke();
            }
        } else if (kind === 'tesseract') {
            const s1 = r * 0.82, s2 = r * 0.42 + Math.sin(time * 2.2) * r * 0.08;
            const ox = Math.cos(time * 1.8) * r * 0.14;
            const oy = Math.sin(time * 1.8) * r * 0.14;
            ctx.fillStyle = hitFlash > 0 ? '#fff' : 'rgba(192,132,252,0.28)';
            ctx.fillRect(-s1, -s1, s1 * 2, s1 * 2);
            ctx.strokeRect(-s1, -s1, s1 * 2, s1 * 2);
            ctx.fillStyle = hitFlash > 0 ? '#fff' : 'rgba(233,213,255,0.48)';
            ctx.fillRect(-s2 + ox, -s2 + oy, s2 * 2, s2 * 2);
            ctx.strokeRect(-s2 + ox, -s2 + oy, s2 * 2, s2 * 2);
            ctx.beginPath();
            for (const sx of [-1, 1]) {
                for (const sy of [-1, 1]) {
                    ctx.moveTo(sx * s1, sy * s1);
                    ctx.lineTo(sx * s2 + ox, sy * s2 + oy);
                }
            }
            ctx.stroke();
        } else if (kind === 'octahedron') {
            const rx = r * 0.78, ry = r * 1.08;
            ctx.beginPath(); ctx.moveTo(0, -ry); ctx.lineTo(rx, 0); ctx.lineTo(0, 0); ctx.closePath();
            ctx.fillStyle = hitFlash > 0 ? '#fff' : '#f9a8d4'; ctx.fill(); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(0, -ry); ctx.lineTo(-rx, 0); ctx.lineTo(0, 0); ctx.closePath();
            ctx.fillStyle = hitFlash > 0 ? '#fff' : '#f472b6'; ctx.fill(); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(0, ry); ctx.lineTo(rx, 0); ctx.lineTo(0, 0); ctx.closePath();
            ctx.fillStyle = hitFlash > 0 ? '#fff' : '#ec4899'; ctx.fill(); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(0, ry); ctx.lineTo(-rx, 0); ctx.lineTo(0, 0); ctx.closePath();
            ctx.fillStyle = hitFlash > 0 ? '#fff' : '#be185d'; ctx.fill(); ctx.stroke();
        } else if (kind === 'icosahedron') {
            drawPolygon(ctx, r, 6, 0); ctx.fill(); ctx.stroke();
            drawPolygon(ctx, r * 0.56, 3, Math.PI / 6);
            ctx.fillStyle = hitFlash > 0 ? '#fff' : '#a7f3d0'; ctx.fill(); ctx.stroke();
            for (let i = 0; i < 3; i++) {
                const a = Math.PI / 6 + (i * TAU) / 3;
                const ix = Math.cos(a) * r * 0.56, iy = Math.sin(a) * r * 0.56;
                const o1 = (i * 2) * (TAU / 6), o2 = ((i * 2 + 1) % 6) * (TAU / 6);
                ctx.beginPath();
                ctx.moveTo(ix, iy); ctx.lineTo(Math.cos(o1) * r, Math.sin(o1) * r);
                ctx.moveTo(ix, iy); ctx.lineTo(Math.cos(o2) * r, Math.sin(o2) * r);
                ctx.stroke();
            }
        } else if (kind === 'dodecahedron') {
            drawPolygon(ctx, r, 10, 0); ctx.fill(); ctx.stroke();
            drawPolygon(ctx, r * 0.58, 5, 0);
            ctx.fillStyle = hitFlash > 0 ? '#fff' : '#fde68a'; ctx.fill(); ctx.stroke();
            for (let i = 0; i < 5; i++) {
                const a = (i * TAU) / 5;
                ctx.beginPath();
                ctx.moveTo(Math.cos(a) * r * 0.58, Math.sin(a) * r * 0.58);
                ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
                ctx.stroke();
            }
        } else if (kind === 'klein_bottle') {
            // Translucent self-intersecting Klein bottle silhouette
            const bodyG = ctx.createLinearGradient(-r * 0.7, -r, r * 0.7, r);
            bodyG.addColorStop(0, hitFlash > 0 ? '#ffffff' : 'rgba(129, 140, 248, 0.85)');
            bodyG.addColorStop(0.5, hitFlash > 0 ? '#ffffff' : 'rgba(34, 211, 238, 0.78)');
            bodyG.addColorStop(1, hitFlash > 0 ? '#ffffff' : 'rgba(14, 116, 144, 0.92)');
            ctx.fillStyle = bodyG;
            // Bulbous lower flask body
            ctx.beginPath();
            ctx.moveTo(-r * 0.16, -r * 0.34);
            ctx.bezierCurveTo(-r * 0.62, -r * 0.14, -r * 0.82, r * 0.58, -r * 0.38, r * 0.86);
            ctx.quadraticCurveTo(0, r * 0.98, r * 0.38, r * 0.86);
            ctx.bezierCurveTo(r * 0.82, r * 0.58, r * 0.62, -r * 0.14, r * 0.16, -r * 0.34);
            ctx.closePath();
            ctx.fill(); ctx.stroke();
            // Looping neck curving up, over the top, and plunging back into the side
            ctx.beginPath();
            ctx.moveTo(-r * 0.16, -r * 0.34);
            ctx.bezierCurveTo(-r * 0.18, -r * 1.05, r * 0.76, -r * 1.02, r * 0.72, -r * 0.32);
            ctx.bezierCurveTo(r * 0.7, r * 0.04, r * 0.22, r * 0.08, r * 0.16, r * 0.42);
            ctx.lineTo(-r * 0.02, r * 0.38);
            ctx.bezierCurveTo(r * 0.04, r * -0.08, r * 0.5, -r * 0.08, r * 0.52, -r * 0.34);
            ctx.bezierCurveTo(r * 0.54, -r * 0.76, r * 0.06, -r * 0.76, r * 0.16, -r * 0.34);
            ctx.closePath();
            ctx.fillStyle = hitFlash > 0 ? '#ffffff' : 'rgba(165, 180, 252, 0.78)';
            ctx.fill(); ctx.stroke();
            // Self-intersection ring & inner flared mouth at base
            ctx.save();
            ctx.strokeStyle = hitFlash > 0 ? '#ffffff' : '#e0f2fe';
            ctx.lineWidth = Math.max(1.5, sw * 0.65);
            ctx.beginPath(); ctx.ellipse(r * 0.35, -r * 0.03, r * 0.16, r * 0.08, 0.4, 0, TAU); ctx.stroke();
            ctx.setLineDash([Math.max(2, r * 0.08), Math.max(2, r * 0.07)]);
            ctx.beginPath();
            ctx.moveTo(r * 0.07, r * 0.36);
            ctx.quadraticCurveTo(0, r * 0.64, -r * 0.26, r * 0.84);
            ctx.moveTo(r * 0.16, r * 0.4);
            ctx.quadraticCurveTo(r * 0.18, r * 0.68, r * 0.28, r * 0.84);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.beginPath(); ctx.ellipse(0, r * 0.84, r * 0.28, r * 0.1, 0, 0, TAU); ctx.stroke();
            // Glass specular arc
            ctx.beginPath();
            ctx.moveTo(-r * 0.45, r * 0.16);
            ctx.quadraticCurveTo(-r * 0.54, r * 0.48, -r * 0.36, r * 0.72);
            ctx.strokeStyle = 'rgba(255,255,255,0.65)';
            ctx.stroke();
            ctx.restore();
        } else if (kind === 'hexa_sphericon') {
            // Hexa sphericon: faceted hexagonal roller twisted between two halves
            const topPts = [];
            const botPts = [];
            for (let i = 0; i < 6; i++) {
                const a = (i * TAU) / 6;
                topPts.push([Math.cos(a) * r, Math.sin(a) * r * 0.48 - r * 0.18]);
                botPts.push([Math.cos(a + TAU / 12) * r * 0.96, Math.sin(a + TAU / 12) * r * 0.5 + r * 0.18]);
            }
            const topShades = ['#fef3c7', '#fde68a', '#fbbf24', '#f59e0b', '#d97706', '#b45309'];
            const botShades = ['#b45309', '#92400e', '#d97706', '#f59e0b', '#fbbf24', '#fde68a'];
            // Bottom cone facets
            for (let i = 0; i < 6; i++) {
                const p1 = botPts[i], p2 = botPts[(i + 1) % 6];
                ctx.beginPath();
                ctx.moveTo(0, r * 0.94); ctx.lineTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]);
                ctx.closePath();
                ctx.fillStyle = hitFlash > 0 ? '#ffffff' : botShades[i];
                ctx.fill(); ctx.stroke();
            }
            // Middle twisted hex band
            for (let i = 0; i < 6; i++) {
                const t1 = topPts[i], t2 = topPts[(i + 1) % 6];
                const b1 = botPts[i];
                ctx.beginPath();
                ctx.moveTo(t1[0], t1[1]); ctx.lineTo(t2[0], t2[1]); ctx.lineTo(b1[0], b1[1]);
                ctx.closePath();
                ctx.fillStyle = hitFlash > 0 ? '#ffffff' : (i % 2 === 0 ? '#fcd34d' : '#d97706');
                ctx.fill(); ctx.stroke();
            }
            // Top cone facets
            for (let i = 0; i < 6; i++) {
                const p1 = topPts[i], p2 = topPts[(i + 1) % 6];
                ctx.beginPath();
                ctx.moveTo(0, -r * 0.94); ctx.lineTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]);
                ctx.closePath();
                ctx.fillStyle = hitFlash > 0 ? '#ffffff' : topShades[i];
                ctx.fill(); ctx.stroke();
            }
            // Glowing twisted equatorial seam
            ctx.beginPath();
            ctx.moveTo(topPts[0][0], topPts[0][1]);
            for (let i = 1; i < 6; i++) ctx.lineTo(topPts[i][0], topPts[i][1]);
            ctx.closePath();
            ctx.strokeStyle = hitFlash > 0 ? '#ffffff' : '#fef08a';
            ctx.lineWidth = Math.max(2, sw * 0.85);
            ctx.stroke();
        } else if (kind === 'oloid') {
            // Oloid: convex hull of two perpendicular interlocking circles
            const og = ctx.createLinearGradient(-r, -r * 0.7, r, r * 0.7);
            og.addColorStop(0, hitFlash > 0 ? '#ffffff' : '#f8fafc');
            og.addColorStop(0.5, hitFlash > 0 ? '#ffffff' : '#cbd5e1');
            og.addColorStop(1, hitFlash > 0 ? '#ffffff' : '#64748b');
            ctx.fillStyle = og;
            ctx.beginPath();
            ctx.moveTo(-r * 0.42, -r * 0.72);
            ctx.bezierCurveTo(r * 0.16, -r * 0.95, r * 1.02, -r * 0.34, r * 0.98, 0);
            ctx.bezierCurveTo(r * 0.94, r * 0.42, r * 0.18, r * 0.94, -r * 0.42, r * 0.72);
            ctx.bezierCurveTo(-r * 1.05, r * 0.48, -r * 1.05, -r * 0.48, -r * 0.42, -r * 0.72);
            ctx.closePath();
            ctx.fill(); ctx.stroke();
            // Signature twisted saddle ridge + two perpendicular disc seams
            ctx.strokeStyle = hitFlash > 0 ? '#ffffff' : '#475569';
            ctx.lineWidth = Math.max(1.5, sw * 0.6);
            ctx.beginPath(); ctx.ellipse(-r * 0.24, 0, r * 0.56, r * 0.68, 0.18, 0, TAU); ctx.stroke();
            ctx.beginPath(); ctx.ellipse(r * 0.28, 0, r * 0.62, r * 0.3, -0.18, 0, TAU); ctx.stroke();
            // Bright ridge highlight curve
            ctx.beginPath();
            ctx.moveTo(-r * 0.8, 0);
            ctx.quadraticCurveTo(0, -r * 0.28, r * 0.86, 0);
            ctx.strokeStyle = 'rgba(255,255,255,0.8)';
            ctx.lineWidth = Math.max(1.8, sw * 0.7);
            ctx.stroke();
        } else if (kind === 'gomboc') {
            // Gömböc: convex mono-monostatic body with curved ridge and 2 equilibria
            const gg = ctx.createRadialGradient(-r * 0.28, -r * 0.28, r * 0.1, 0, 0, r * 1.05);
            gg.addColorStop(0, hitFlash > 0 ? '#ffffff' : '#fecdd3');
            gg.addColorStop(0.55, hitFlash > 0 ? '#ffffff' : '#fb7185');
            gg.addColorStop(1, hitFlash > 0 ? '#ffffff' : '#9f1239');
            ctx.fillStyle = gg;
            ctx.beginPath();
            ctx.moveTo(0, -r * 0.92);
            ctx.bezierCurveTo(r * 0.86, -r * 0.86, r * 1.06, r * 0.18, r * 0.58, r * 0.72);
            ctx.bezierCurveTo(r * 0.28, r * 1.02, -r * 0.42, r * 0.98, -r * 0.72, r * 0.62);
            ctx.bezierCurveTo(-r * 1.06, r * 0.18, -r * 0.78, -r * 0.82, 0, -r * 0.92);
            ctx.closePath();
            ctx.fill(); ctx.stroke();
            // Sculpted curved crest ridge
            ctx.beginPath();
            ctx.moveTo(0, -r * 0.92);
            ctx.bezierCurveTo(r * 0.36, -r * 0.32, -r * 0.34, r * 0.28, -r * 0.08, r * 0.94);
            ctx.strokeStyle = hitFlash > 0 ? '#ffffff' : '#fff1f2';
            ctx.lineWidth = Math.max(1.8, sw * 0.65);
            ctx.stroke();
            // Unstable top equilibrium (white/crimson) & stable bottom equilibrium (gold/emerald)
            ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#881337'; ctx.lineWidth = Math.max(1.4, sw * 0.5);
            ctx.beginPath(); ctx.arc(0, -r * 0.84, Math.max(3, r * 0.11), 0, TAU); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#34d399'; ctx.strokeStyle = '#064e3b';
            ctx.beginPath(); ctx.arc(-r * 0.08, r * 0.84, Math.max(3.2, r * 0.12), 0, TAU); ctx.fill(); ctx.stroke();
        } else if (kind === 'pseudosphere') {
            // Pseudosphere: double-flared hyperbolic trumpet tapering to sharp poles
            const pg = ctx.createLinearGradient(-r * 0.9, 0, r * 0.9, 0);
            pg.addColorStop(0, hitFlash > 0 ? '#ffffff' : '#0f766e');
            pg.addColorStop(0.35, hitFlash > 0 ? '#ffffff' : '#5eead4');
            pg.addColorStop(0.65, hitFlash > 0 ? '#ffffff' : '#14b8a6');
            pg.addColorStop(1, hitFlash > 0 ? '#ffffff' : '#115e59');
            ctx.fillStyle = pg;
            ctx.beginPath();
            ctx.moveTo(0, -r * 1.12);
            ctx.quadraticCurveTo(r * 0.16, -r * 0.28, r * 0.96, 0);
            ctx.quadraticCurveTo(r * 0.16, r * 0.28, 0, r * 1.12);
            ctx.quadraticCurveTo(-r * 0.16, r * 0.28, -r * 0.96, 0);
            ctx.quadraticCurveTo(-r * 0.16, -r * 0.28, 0, -r * 1.12);
            ctx.closePath();
            ctx.fill(); ctx.stroke();
            // Curved latitude rings & central waist seam
            ctx.strokeStyle = hitFlash > 0 ? '#ffffff' : '#ccfbf1';
            ctx.lineWidth = Math.max(1.3, sw * 0.55);
            ctx.beginPath(); ctx.ellipse(0, 0, r * 0.96, r * 0.18, 0, 0, TAU); ctx.stroke();
            ctx.beginPath(); ctx.ellipse(0, -r * 0.28, r * 0.44, r * 0.1, 0, 0, TAU); ctx.stroke();
            ctx.beginPath(); ctx.ellipse(0, r * 0.28, r * 0.44, r * 0.1, 0, 0, TAU); ctx.stroke();
            // Hyperbolic longitudinal geodesics
            ctx.beginPath();
            ctx.moveTo(0, -r * 1.12); ctx.quadraticCurveTo(r * 0.34, 0, 0, r * 1.12);
            ctx.moveTo(0, -r * 1.12); ctx.quadraticCurveTo(-r * 0.34, 0, 0, r * 1.12);
            ctx.stroke();
        } else if (kind === 'hypersphere') {
            // Hypersphere (4D S³): cosmic orb with rotating nested projected 3D spheres
            const hg = ctx.createRadialGradient(-r * 0.22, -r * 0.22, r * 0.08, 0, 0, r);
            hg.addColorStop(0, hitFlash > 0 ? '#ffffff' : '#f5d0fe');
            hg.addColorStop(0.45, hitFlash > 0 ? '#ffffff' : '#8b5cf6');
            hg.addColorStop(0.82, hitFlash > 0 ? '#ffffff' : '#4c1d95');
            hg.addColorStop(1, hitFlash > 0 ? '#ffffff' : '#1e1b4b');
            ctx.fillStyle = hg;
            ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill(); ctx.stroke();
            // Rotating great-circle wireframes representing 4D stereographic projection
            const ph = (time || 0) * 0.9;
            ctx.strokeStyle = hitFlash > 0 ? '#ffffff' : 'rgba(233, 213, 255, 0.82)';
            ctx.lineWidth = Math.max(1.5, sw * 0.55);
            for (let i = 0; i < 3; i++) {
                const a = ph + (i * Math.PI) / 3;
                const rx = r * (0.28 + 0.68 * Math.abs(Math.cos(a)));
                ctx.beginPath(); ctx.ellipse(0, 0, rx, r * 0.98, 0, 0, TAU); ctx.stroke();
                ctx.beginPath(); ctx.ellipse(0, 0, r * 0.98, rx, 0, 0, TAU); ctx.stroke();
            }
            // Inner nested 3-sphere shell pulsing subtly
            const innerR = r * (0.48 + 0.08 * Math.sin(ph * 1.4));
            ctx.fillStyle = 'rgba(245, 208, 254, 0.24)';
            ctx.strokeStyle = '#f0abfc';
            ctx.lineWidth = Math.max(1.6, sw * 0.65);
            ctx.beginPath(); ctx.arc(0, 0, innerR, 0, TAU); ctx.fill(); ctx.stroke();
        } else if (kind === 'sierpinski') {
            ctx.lineWidth = Math.max(1.2, sw * 0.48);
            const h = r * 1.1;
            drawSierpinski(ctx, 0, -h, -h * 0.96, h * 0.65, h * 0.96, h * 0.65, 2);
        } else if (window.ARRAS_GEOMETRY && window.ARRAS_GEOMETRY.draw(ctx, kind, r, time, hitFlash, sw, def)) {
            // Drawn by geometry.js (topology, minimal surfaces, knots, 4D polytopes, 18 attractors)
        } else if (kind === 'fractal_img') {
            const fracMod = window.ARRAS_FRACTALS;
            const spr = fracMod ? fracMod.getFractalCanvas(def.fractalId) : null;
            if (spr) {
                const d = r * 2.15;
                ctx.save();
                if (hitFlash > 0) ctx.filter = 'brightness(2.2)';
                ctx.drawImage(spr, -d / 2, -d / 2, d, d);
                ctx.restore();
            } else {

                drawPolygon(ctx, r, 6, 0); ctx.fill(); ctx.stroke();
            }
            ctx.strokeStyle = hitFlash > 0 ? '#ffffff' : (def.glow || 'rgba(168,85,247,0.55)');
            ctx.globalAlpha = (def.alpha ?? 1) * 0.55;
            ctx.lineWidth = Math.max(2, r * 0.018);
            ctx.beginPath(); ctx.arc(0, 0, r * 0.98, 0, TAU); ctx.stroke();
        } else if (kind === 'mandelbrot') {
            const spr = getMandelbrotCanvas();
            const d = r * 2.18;
            ctx.save();
            if (hitFlash > 0) {
                ctx.filter = 'brightness(2.2)';
            }
            ctx.drawImage(spr, -d / 2, -d / 2, d, d);
            ctx.restore();
            // Subtle crisp cosmic energy ring around the colossus
            ctx.strokeStyle = hitFlash > 0 ? '#ffffff' : 'rgba(168,85,247,0.55)';
            ctx.lineWidth = Math.max(2, r * 0.018);
            ctx.beginPath(); ctx.arc(0, 0, r * 0.98, 0, TAU); ctx.stroke();
        } else if (kind === 'heart') {
            ctx.beginPath();
            ctx.moveTo(0, r * 0.85);
            ctx.bezierCurveTo(-r * 1.15, r * 0.15, -r * 1.15, -r * 0.85, 0, -r * 0.28);
            ctx.bezierCurveTo(r * 1.15, -r * 0.85, r * 1.15, r * 0.15, 0, r * 0.85);
            ctx.closePath(); ctx.fill(); ctx.stroke();
        } else if (kind === 'pumpkin') {
            ctx.beginPath(); ctx.ellipse(-r * 0.36, 0.1 * r, r * 0.56, r * 0.78, 0, 0, TAU); ctx.fill(); ctx.stroke();
            ctx.beginPath(); ctx.ellipse(r * 0.36, 0.1 * r, r * 0.56, r * 0.78, 0, 0, TAU); ctx.fill(); ctx.stroke();
            ctx.beginPath(); ctx.ellipse(0, 0.1 * r, r * 0.52, r * 0.84, 0, 0, TAU); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#15803d'; ctx.strokeStyle = '#14532d';
            ctx.fillRect(-r * 0.14, -r * 0.96, r * 0.28, r * 0.32);
            ctx.strokeRect(-r * 0.14, -r * 0.96, r * 0.28, r * 0.32);
        } else if (kind === 'gift') {
            ctx.fillRect(-r * 0.82, -r * 0.82, r * 1.64, r * 1.64);
            ctx.strokeRect(-r * 0.82, -r * 0.82, r * 1.64, r * 1.64);
            ctx.fillStyle = hitFlash > 0 ? '#fff' : '#fde047';
            ctx.fillRect(-r * 0.18, -r * 0.82, r * 0.36, r * 1.64);
            ctx.fillRect(-r * 0.82, -r * 0.18, r * 1.64, r * 0.36);
        } else if (kind === 'snowflake') {
            ctx.strokeStyle = stroke;
            ctx.lineWidth = Math.max(2.6, r * 0.14);
            for (let i = 0; i < 6; i++) {
                const a = (i * TAU) / 6;
                const cx = Math.cos(a) * r, cy = Math.sin(a) * r;
                ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(cx, cy);
                const bx = cx * 0.62, by = cy * 0.62;
                ctx.moveTo(bx, by); ctx.lineTo(bx + Math.cos(a + 0.7) * r * 0.32, by + Math.sin(a + 0.7) * r * 0.32);
                ctx.moveTo(bx, by); ctx.lineTo(bx + Math.cos(a - 0.7) * r * 0.32, by + Math.sin(a - 0.7) * r * 0.32);
                ctx.stroke();
            }
            ctx.fillStyle = fill;
            ctx.beginPath(); ctx.arc(0, 0, r * 0.24, 0, TAU); ctx.fill(); ctx.stroke();
        } else if (kind === 'clover') {
            for (let i = 0; i < 4; i++) {
                const a = (i * TAU) / 4 + Math.PI / 4;
                ctx.beginPath();
                ctx.arc(Math.cos(a) * r * 0.42, Math.sin(a) * r * 0.42, r * 0.42, 0, TAU);
                ctx.fill(); ctx.stroke();
            }
        }
        ctx.restore();

        // Sentry mounted turret overlay (independent rotation!)
        if (kind === 'sentry') {
            ctx.save();
            ctx.rotate(turretAngle);
            const tr = r * 0.44;
            const aspect = def.sentryType === 'swarm' ? 0.72 : def.sentryType === 'trap' ? 1.5 : 1;
            drawBarrel(ctx, { l: 1.35, w: 0.64, aspect, x: 0, y: 0, a: 0 }, tr, 0, Math.max(1.8, sw * 0.7));
            ctx.beginPath(); ctx.arc(0, 0, tr, 0, TAU);
            ctx.fillStyle = PALETTE.barrelFill; ctx.strokeStyle = PALETTE.barrelStroke;
            ctx.lineWidth = Math.max(1.8, sw * 0.75);
            ctx.fill(); ctx.stroke();
            ctx.restore();
        }

        ctx.restore();
    }

    function drawShapeThumbnail(canvas, shapeDef) {
        const ctx = canvas.getContext('2d');
        const w = canvas.width, h = canvas.height;
        ctx.clearRect(0, 0, w, h);
        ctx.save();
        ctx.translate(w / 2, h / 2);
        const r = Math.min(w, h) * 0.30;
        drawShapeEntity(ctx, shapeDef, r, -Math.PI * 0.1, 0.3, 0, 0);
        ctx.restore();
    }

    // ---------------- GAMEPLAY ENGINE ----------------
    function createEngine(canvas, onStateChange) {
        const ctx = canvas.getContext('2d');
        const TANKS = window.ARRAS_TANKS;
        const SHAPES = window.ARRAS_SHAPES;
        let worldTime = 0;

        let tankDef = TANKS.get('basic');
        const player = {
            x: 0,
            y: 0,
            vx: 0,
            vy: 0,
            baseRadius: 26,
            angle: 0,
            bodySpin: 0,
            alpha: 1,
            score: 0,
            scoreDaeillion: 0,
            hp: 100,
            maxHp: 100,
            hitFlash: 0,
            invulnTimer: 0,
            timeSinceHit: 0,
            chargeTime: 0,
            eggsAbsorbed: 0,
            chronoShots: 0,
            chronoCooldown: 0,
            chronoMergeFlash: 0,
            voidBeamActive: false,
            voidBeamLocked: false,
            voidBeamHint: 0,
            hyperShiftTimer: 0,
            hyperShiftCd: 0,
            pulsarSpin: 0,
            pulsarAngle: 0,
            pulsarBeam: false,
            dysonCount: 4,
            dysonLaserTimer: 0,
            dysonLaserPower: 0,
            dysonLaserAngle: 0,
            stringTargetId: null,
            stringTimer: 0,
            stringMaxDist: 0,
            pierceTimer: 0,
            boltzTimer: 8.0,
            boltzFluctTimer: 0,
            boltzFluctMode: 0,
            warpTension: 0,
            warpPrevSpeed: 0,
            kleinFlipCd: 0,
            snotBlobCd: 0,
            gunTimers: [],
            gunRecoils: [],
            turretAngles: [],
            turretTimers: [],
        };

        let projectiles = []; // bullets, traps, drones, sunchips, swarm, minions, missiles, boomerangs, pillboxes, heal, neutron_star, black_hole
        let effects = [];     // short-lived kilonova merger rings
        let vacuumZones = []; // False Vacuum expanding True Vacuum zones
        let snotSplats = [];  // Hulk Snot radioactive goo splats & droplets
        let shapes = [];      // classic yellow squares, red triangles, blue pentagons
        let nextId = 1;
        let currentPairId = 0;

        const keys = new Set();
        const mouse = { x: window.innerWidth * 0.65, y: window.innerHeight * 0.5, down: false, right: false };
        // Multi-touch twin-stick virtual controls (left half = move, right half = aim & fire)
        const moveTouch = { id: null, ox: 0, oy: 0, x: 0, y: 0, dx: 0, dy: 0 };
        const aimTouch = { id: null, ox: 0, oy: 0, x: 0, y: 0, dx: 0, dy: 0, firing: false };
        let touchRepel = false;
        let isTouchDevice = false;
        let autoFire = false;
        let autoSpin = false;
        let bulletKnockback = true;
        let playerTakesDamage = true;
        let camZoom = 1.0;

        function setTank(id) {
            tankDef = TANKS.get(id);
            player.maxHp = tankDef.maxHp !== undefined ? tankDef.maxHp : 100;
            player.hp = player.maxHp;
            player.hpLabel = tankDef.hpLabel || null;
            player.gunTimers = (tankDef.guns || []).map((gun) => (gun.d || 0) * gun.reload);
            player.gunRecoils = (tankDef.guns || []).map(() => 0);
            player.turretAngles = (tankDef.turrets || []).map((tu) => (tu.a || 0) * DEG);
            player.turretTimers = (tankDef.turrets || []).map(() => 0);
            player.chargeTime = 0;
            player.eggsAbsorbed = 0;
            player.chronoShots = 0;
            player.chronoCooldown = 0;
            player.chronoMergeFlash = 0;
            player.voidBeamActive = false;
            player.voidBeamLocked = false;
            player.voidBeamHint = 0;
            player.hyperShiftTimer = 0;
            player.hyperShiftCd = 0;
            player.pulsarSpin = 0;
            player.pulsarAngle = 0;
            player.pulsarBeam = false;
            player.dysonCount = 4;
            player.dysonLaserTimer = 0;
            player.dysonLaserPower = 0;
            player.stringTargetId = null;
            player.stringTimer = 0;
            player.stringMaxDist = 0;
            player.boltzTimer = 8.0;
            player.boltzFluctTimer = 0;
            player.boltzFluctMode = 0;
            player.warpTension = 0;
            player.warpPrevSpeed = 0;
            player.kleinFlipCd = 0;
            player.snotBlobCd = 0;
            vacuumZones = [];
            snotSplats = [];
            // Clear owned drones/minions on tank switch so counts match cleanly
            projectiles = projectiles.filter((p) => !['drone', 'sunchip', 'swarm', 'minion', 'pillbox'].includes(p.type));
            if (onStateChange) onStateChange(getHudState());
        }

        function getHudState() {
            const isDrone = (tankDef.guns || []).some((gn) => ['drone', 'sunchip', 'swarm', 'minion'].includes(gn.type));
            return {
                tank: tankDef,
                autoFire,
                autoSpin,
                bulletKnockback,
                playerTakesDamage,
                isDroneClass: isDrone,
                isTouchDevice,
                touchRepel,
                hp: player.hp === Infinity ? '∞' : (player.hpLabel && player.hp === player.maxHp ? player.hpLabel : formatBigNum(player.hp)),
                maxHp: player.maxHp === Infinity ? '∞' : (player.hpLabel || formatBigNum(player.maxHp)),
                hpText: player.maxHp === Infinity ? '∞' : (player.hpLabel || formatBigNum(player.maxHp)),
                score: Math.floor(player.score),
                scoreText: player.scoreDaeillion > 0
                    ? `${player.scoreDaeillion.toFixed(6).replace(/\.?0+$/, '')} Daeillion`
                    : formatBigNum(Math.floor(player.score)),
                entityCount: projectiles.length,
            };
        }

        function makeShapeInstance(def, x, y) {
            return {
                id: nextId++,
                def,
                type: def.id,
                x, y,
                vx: rand(-16, 16),
                vy: rand(-16, 16),
                angle: rand(0, TAU),
                turretAngle: rand(0, TAU),
                spin: def.knockbackResist === 0 ? 0.04 : rand(-0.42, 0.42),
                radius: def.radius || 22,
                hp: def.hp || 20,
                maxHp: def.hp || 20,
                damageTaken: 0,
                score: def.score || 10,
                fill: def.fill,
                stroke: def.stroke,
                sides: def.sides || 4,
                hitFlash: 0,
            };
        }

        function spawnShape(initial = false) {
            const def = SHAPES ? SHAPES.pickWeighted() : { id: 'square', render: 'poly', sides: 4, radius: 22, hp: 20, score: 10, fill: PALETTE.squareFill, stroke: PALETTE.squareStroke };
            let x, y;
            if (initial) {
                const ang = rand(0, TAU);
                const dist = rand(180, ARENA_HALF - 160);
                x = Math.cos(ang) * dist;
                y = Math.sin(ang) * dist;
            } else {

                x = rand(-ARENA_HALF + 160, ARENA_HALF - 160);
                y = rand(-ARENA_HALF + 160, ARENA_HALF - 160);
            }
            shapes.push(makeShapeInstance(def, x, y));
        }

        function trimShapes(maxCount) {
            let i = 0;
            while (shapes.length > maxCount && i < shapes.length) {
                const s = shapes[i];
                const isBoss = (s.def && s.def.alwaysShowHp) || s.radius >= 120;
                if (!isBoss) shapes.splice(i, 1);
                else i++;
            }
        }

        function spawnShapeById(id, nearPlayer = true, tierId = 'normal', mutId = 'none') {
            if (!SHAPES) return;
            const def = SHAPES.buildVariant ? SHAPES.buildVariant(id, tierId, mutId) : SHAPES.get(id);
            const dist = nearPlayer ? (player.baseRadius * (tankDef.bodyScale ?? 1) + def.radius + 115) : rand(200, ARENA_HALF - 180);
            const ang = nearPlayer ? player.angle : rand(0, TAU);
            const x = clamp(player.x + Math.cos(ang) * dist, -ARENA_HALF + def.radius + 20, ARENA_HALF - def.radius - 20);
            const y = clamp(player.y + Math.sin(ang) * dist, -ARENA_HALF + def.radius + 20, ARENA_HALF - def.radius - 20);
            const inst = makeShapeInstance(def, x, y);
            if (def.knockbackResist === 0) { inst.vx = 0; inst.vy = 0; }
            shapes.push(inst);
            trimShapes(180);
        }

        function spawnShapeWave() {
            if (!SHAPES) return;
            const count = SHAPES.LIST.length;
            for (let i = 0; i < count; i++) {
                const def = SHAPES.LIST[i];
                const ring = 260 + Math.floor(i / 14) * 145;
                const ang = ((i % 14) / 14) * TAU + rand(-0.1, 0.1);
                const x = clamp(player.x + Math.cos(ang) * ring, -ARENA_HALF + def.radius + 20, ARENA_HALF - def.radius - 20);
                const y = clamp(player.y + Math.sin(ang) * ring, -ARENA_HALF + def.radius + 20, ARENA_HALF - def.radius - 20);
                const inst = makeShapeInstance(def, x, y);
                if (def.knockbackResist === 0) { inst.vx = 0; inst.vy = 0; }
                shapes.push(inst);
            }
            trimShapes(220);
        }

        function killShapeAt(idx) {
            const s = shapes[idx];
            if (!s) return;
            if (s.def && s.def.scoreDaeillion) {
                player.scoreDaeillion += s.def.scoreDaeillion;
            } else {
                player.score += s.score;
            }
            if (tankDef.dysonSwarm && player.dysonCount < 18) {
                player.dysonCount += 1;
            }
            // Penrose Triangle drop: 10 seconds of wall/intangible-piercing bullets!
            if (s.def && s.def.penrose) {
                player.pierceTimer = 10.0;
                effects.push({ x: s.x, y: s.y, rMax: s.radius * 3.0, age: 0, life: 0.45, color: '#fde047' });
            }
            // Hyperbolic Tiling drop: pull nearby shapes briefly toward player like XP magnet collapse!
            if (s.def && s.def.hyperbolic) {
                for (const o of shapes) {
                    if (o === s) continue;
                    const dx = player.x - o.x, dy = player.y - o.y;
                    const d = Math.hypot(dx, dy);
                    if (d > 10 && d < 360) { o.vx += (dx / d) * 180; o.vy += (dy / d) * 180; }
                }
            }
            // Menger Sponge recursive split: shatters into 8 smaller Menger Sponges (up to gen 2)!
            if (s.def && s.def.mengerSplit && (s.mengerGen || 0) < 2 && shapes.length < 180) {
                const nextGen = (s.mengerGen || 0) + 1;
                const childR = Math.max(38, Math.round(s.radius * 0.48));
                for (let k = 0; k < 8; k++) {
                    const a = (k * TAU) / 8;
                    const child = makeShapeInstance(s.def, s.x + Math.cos(a) * (s.radius * 0.65), s.y + Math.sin(a) * (s.radius * 0.65));
                    child.radius = childR;
                    child.hp = Math.max(1e6, s.maxHp * 0.25);
                    child.maxHp = child.hp;
                    child.mengerGen = nextGen;
                    child.vx = Math.cos(a) * 140;
                    child.vy = Math.sin(a) * 140;
                    shapes.push(child);
                }
            }
            shapes.splice(idx, 1);
            // Splitter polygon splits into 3 smaller triangles!
            if (s.def && s.def.splitInto && SHAPES) {
                const childDef = SHAPES.get(s.def.splitInto);
                const n = s.def.splitCount || 3;
                for (let k = 0; k < n; k++) {
                    const a = (k * TAU) / n + rand(-0.2, 0.2);
                    const child = makeShapeInstance(childDef, s.x + Math.cos(a) * 26, s.y + Math.sin(a) * 26);
                    child.vx = Math.cos(a) * 160;
                    child.vy = Math.sin(a) * 160;
                    shapes.push(child);
                }
            }
            if (shapes.length < 95) spawnShape(false);
        }

        for (let i = 0; i < 95; i++) spawnShape(true);

        function countOwned(type, groupKey) {
            let n = 0;
            for (const p of projectiles) {
                if (p.type === type && (!groupKey || p.groupKey === groupKey)) n++;
            }
            return n;
        }

        function fireGun(gun, originX, originY, baseAngle, bodyRadius, colorFallback, groupKey = null) {
            if (gun.noShoot) return;
            const ang = baseAngle + (gun.a || 0) * DEG + rand(-1, 1) * (gun.spread || 0);
            const dirX = Math.cos(ang);
            const dirY = Math.sin(ang);
            const perpX = -dirY;
            const perpY = dirX;
            const muzzleDist = ((gun.x || 0) + gun.l * 0.92) * bodyRadius;
            const sideOff = (gun.y || 0) * bodyRadius;
            const sx = originX + dirX * muzzleDist + perpX * sideOff;
            const sy = originY + dirY * muzzleDist + perpY * sideOff;

            // Enforce drone/trap/minion cap (for drones/sunchips/swarm/minions/pillboxes)
            if (gun.max > 0 && ['drone', 'sunchip', 'swarm', 'minion', 'pillbox'].includes(gun.type)) {
                if (countOwned(gun.type) >= gun.max) return;
            }
            if (gun.max > 0 && ['trap', 'boomerang'].includes(gun.type)) {
                const owned = projectiles.filter((p) => p.type === gun.type);
                if (owned.length >= gun.max) {
                    const idx = projectiles.indexOf(owned[0]);
                    if (idx >= 0) projectiles.splice(idx, 1);
                }
            }

            const pSize = (gun.size || 0.36) * bodyRadius;
            const pColor = gun.color || colorFallback;

            projectiles.push({
                id: nextId++,
                pairId: (gun.type === 'neutron_star' || gun.type === 'entangled_bullet') ? currentPairId : 0,
                type: gun.type,
                groupKey,
                x: sx,
                y: sy,
                vx: dirX * (gun.speed || 540),
                vy: dirY * (gun.speed || 540),
                angle: ang,
                radius: pSize,
                dmg: gun.dmg ?? 16,
                hp: gun.hp ?? 24,
                maxHp: gun.hp ?? 24,
                life: gun.life ?? 1.75,
                age: 0,
                color: pColor,
                stroke: darkenHex(pColor),
                waveAmp: gun.waveAmp || 0,
                waveDir: gun.waveDir || 1,
                baseDirX: dirX,
                baseDirY: dirY,
                fireTimer: 0.45,
                speed: gun.speed || 420,
                returning: false,
                curR: gun.type === 'shockwave' ? pSize * 0.75 : pSize,
                arcHalf: gun.type === 'shockwave' ? 0.72 : 0,
                hitIds: (gun.type === 'shockwave' || gun.type === 'slice_4d') ? new Set() : null,
                phasedIn: true,
                entangledUsed: false,
            });
            if (gun.type === 'shockwave') {
                effects.push({ x: sx, y: sy, rMax: pSize * 1.4, age: 0, life: 0.28, color: '#22d3ee' });
            }
        }

        function findNearestShape(x, y, maxDist = 520) {
            let best = null;
            let bestD2 = maxDist * maxDist;
            for (const s of shapes) {
                const d2 = (s.x - x) ** 2 + (s.y - y) ** 2;
                if (d2 < bestD2) { bestD2 = d2; best = s; }
            }
            return best;
        }

        function resize() {
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            canvas.width = Math.floor(window.innerWidth * dpr);
            canvas.height = Math.floor(window.innerHeight * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }

        function onMouseMove(e) { mouse.x = e.clientX; mouse.y = e.clientY; }
        function onMouseDown(e) {
            if (e.target !== canvas) return;
            if (e.button === 0) mouse.down = true;
            if (e.button === 2) mouse.right = true;
        }
        function onMouseUp(e) {
            if (e.button === 0) mouse.down = false;
            if (e.button === 2) mouse.right = false;
        }
        function onContextMenu(e) {
            if (e.target === canvas) e.preventDefault();
        }
        function onTouchStart(e) {
            if (e.target !== canvas) return;
            isTouchDevice = true;
            e.preventDefault();
            const half = window.innerWidth * 0.5;
            for (const t of e.changedTouches) {
                if (t.clientX < half && moveTouch.id === null) {
                    moveTouch.id = t.identifier;
                    moveTouch.ox = t.clientX; moveTouch.oy = t.clientY;
                    moveTouch.x = t.clientX; moveTouch.y = t.clientY;
                    moveTouch.dx = 0; moveTouch.dy = 0;
                } else if (aimTouch.id === null) {
                    aimTouch.id = t.identifier;
                    aimTouch.ox = t.clientX; aimTouch.oy = t.clientY;
                    aimTouch.x = t.clientX; aimTouch.y = t.clientY;
                    aimTouch.dx = 0; aimTouch.dy = 0;
                    aimTouch.firing = true;
                    mouse.x = t.clientX; mouse.y = t.clientY;
                }
            }
            if (onStateChange) onStateChange(getHudState());
        }
        function onTouchMove(e) {
            if (e.target !== canvas) return;
            e.preventDefault();
            const maxR = 54;
            for (const t of e.changedTouches) {
                if (t.identifier === moveTouch.id) {
                    moveTouch.x = t.clientX; moveTouch.y = t.clientY;
                    const vx = t.clientX - moveTouch.ox, vy = t.clientY - moveTouch.oy;
                    const d = Math.hypot(vx, vy);
                    const cl = Math.min(1, d / maxR);
                    moveTouch.dx = d > 4 ? (vx / d) * cl : 0;
                    moveTouch.dy = d > 4 ? (vy / d) * cl : 0;
                } else if (t.identifier === aimTouch.id) {
                    aimTouch.x = t.clientX; aimTouch.y = t.clientY;
                    const vx = t.clientX - aimTouch.ox, vy = t.clientY - aimTouch.oy;
                    const d = Math.hypot(vx, vy);
                    aimTouch.dx = d > 6 ? vx / d : aimTouch.dx;
                    aimTouch.dy = d > 6 ? vy / d : aimTouch.dy;
                    aimTouch.firing = true;
                    mouse.x = t.clientX; mouse.y = t.clientY;
                }
            }
        }
        function onTouchEnd(e) {
            for (const t of e.changedTouches) {
                if (t.identifier === moveTouch.id) {
                    moveTouch.id = null; moveTouch.dx = 0; moveTouch.dy = 0;
                } else if (t.identifier === aimTouch.id) {
                    aimTouch.id = null; aimTouch.firing = false; aimTouch.dx = 0; aimTouch.dy = 0;
                }
            }
        }
        function onKeyDown(e) {
            if (e.target && ['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
            const k = e.key.toLowerCase();
            if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'shift'].includes(k)) {
                keys.add(k);
                if (k === ' ') e.preventDefault();
            }
            if (k === 'e') { autoFire = !autoFire; if (onStateChange) onStateChange(getHudState()); }
            if (k === 'c') { autoSpin = !autoSpin; if (onStateChange) onStateChange(getHudState()); }
            if (k === 'k') { bulletKnockback = !bulletKnockback; if (onStateChange) onStateChange(getHudState()); }
            if (k === 'i') { playerTakesDamage = !playerTakesDamage; if (onStateChange) onStateChange(getHudState()); }
        }
        function onKeyUp(e) { keys.delete(e.key.toLowerCase()); }

        canvas.addEventListener('touchstart', onTouchStart, { passive: false });
        canvas.addEventListener('touchmove', onTouchMove, { passive: false });
        canvas.addEventListener('touchend', onTouchEnd, { passive: false });
        canvas.addEventListener('touchcancel', onTouchEnd, { passive: false });
        window.addEventListener('resize', resize);
        window.addEventListener('mousemove', onMouseMove);
        window.addEventListener('mousedown', onMouseDown);
        window.addEventListener('mouseup', onMouseUp);
        window.addEventListener('contextmenu', onContextMenu);
        window.addEventListener('keydown', onKeyDown);
        window.addEventListener('keyup', onKeyUp);
        resize();
        setTank('basic');

        let lastTs = performance.now();
        let uiTick = 0;

        function update(dt) {
            const w = window.innerWidth;
            const h = window.innerHeight;
            const bodyR = player.baseRadius * (tankDef.bodyScale ?? 1);
            const targetZoom = 1 / (tankDef.fov || 1.0);
            camZoom = lerp(camZoom, targetZoom, clamp(dt * 4.5, 0, 1));

            // World-space mouse position
            const mWorldX = player.x + (mouse.x - w / 2) / camZoom;
            const mWorldY = player.y + (mouse.y - h / 2) / camZoom;

            // Movement (keyboard + analog left virtual joystick!)
            let mx = 0, my = 0;
            if (keys.has('w') || keys.has('arrowup')) my -= 1;
            if (keys.has('s') || keys.has('arrowdown')) my += 1;
            if (keys.has('a') || keys.has('arrowleft')) mx -= 1;
            if (keys.has('d') || keys.has('arrowright')) mx += 1;
            if (moveTouch.id !== null) {
                mx += moveTouch.dx;
                my += moveTouch.dy;
            }
            const maxSpd = 290 * (tankDef.speedMult ?? 1);
            if (mx !== 0 || my !== 0) {
                const len = Math.max(1, Math.hypot(mx, my));
                player.vx += (mx / len) * maxSpd * dt * 6.5;
                player.vy += (my / len) * maxSpd * dt * 6.5;
            }
            const drag = Math.exp(-5.4 * dt);
            player.vx *= drag;
            player.vy *= drag;
            player.x = clamp(player.x + player.vx * dt, -ARENA_HALF + bodyR, ARENA_HALF - bodyR);
            player.y = clamp(player.y + player.vy * dt, -ARENA_HALF + bodyR, ARENA_HALF - bodyR);

            // Rotation (Auto-Spin, right touch stick, or aim at mouse)
            if (autoSpin) player.angle += dt * 1.15;
            else if (aimTouch.id !== null && (aimTouch.dx !== 0 || aimTouch.dy !== 0)) {
                player.angle = Math.atan2(aimTouch.dy, aimTouch.dx);
            } else if (tankDef.pulsarTank) {
                player.angle = player.pulsarAngle;
            } else {
                player.angle = Math.atan2(mWorldY - player.y, mWorldX - player.x);
            }

            if (tankDef.body === 'hexagon' || tankDef.body === 'spike') {
                player.bodySpin += dt * (tankDef.body === 'spike' ? 1.8 : 0.75);
            } else {
                player.bodySpin = 0;
            }

            // Shooting
            const firing = mouse.down || aimTouch.firing || keys.has(' ') || autoFire;
            const repelling = mouse.right || touchRepel || keys.has('shift');
            const isDroneClass = (tankDef.guns || []).some((gn) => ['drone', 'sunchip', 'swarm', 'minion'].includes(gn.type));

            const guns = tankDef.guns || [];
            player.pierceTimer = Math.max(0, player.pierceTimer - dt);
            player.kleinFlipCd = Math.max(0, player.kleinFlipCd - dt);
            player.snotBlobCd = Math.max(0, player.snotBlobCd - dt);

            // Hulk Snot Right-Click / Shift: shoot a BIG blob of radioactive snot at LIGHT SPEED!
            if (tankDef.hulkSnot && repelling && player.snotBlobCd <= 0) {
                player.snotBlobCd = 1.2;
                const dX = Math.cos(player.angle), dY = Math.sin(player.angle);
                projectiles.push({
                    id: nextId++, type: 'mega_snot',
                    x: player.x + dX * (bodyR * 1.9), y: player.y + dY * (bodyR * 1.9),
                    vx: dX * 1680, vy: dY * 1680, angle: player.angle,
                    radius: bodyR * 1.05, dmg: 8.8e23, hp: 1e14, maxHp: 1e14,
                    life: 1.4, age: 0, color: '#a3e635', stroke: '#1a2e05',
                });
                player.gunRecoils[0] = 1;
                player.gunRecoils[1] = 1;
                effects.push({ x: player.x + dX * bodyR * 1.8, y: player.y + dY * bodyR * 1.8, rMax: bodyR * 2.8, age: 0, life: 0.25, color: '#a3e635' });
            }

            // Boltzmann Brain: Spontaneous Fluctuation every 8s (3s random physics glitch!)
            if (tankDef.boltzmannBrain) {
                player.boltzTimer -= dt;
                if (player.boltzFluctTimer > 0) {
                    player.boltzFluctTimer = Math.max(0, player.boltzFluctTimer - dt);
                    if (player.boltzFluctMode === 1) {
                        for (const s of shapes) {
                            const dx = s.x - player.x, dy = s.y - player.y, d = Math.hypot(dx, dy);
                            if (d > 10 && d < 320) { s.vx += (dx / d) * 620 * dt; s.vy += (dy / d) * 620 * dt; }
                        }
                    } else if (player.boltzFluctMode === 0) {
                        for (const p of projectiles) {
                            if (p.type !== 'reflected_bolt') continue;
                            if (Math.hypot(p.x - player.x, p.y - player.y) < 320) { p.vx = -p.vx; p.vy = -p.vy; p.type = 'bullet'; p.color = '#e879f9'; }
                        }
                    }
                } else if (player.boltzTimer <= 0) {
                    player.boltzTimer = 8.0;
                    player.boltzFluctTimer = 3.0;
                    player.boltzFluctMode = Math.floor(Math.random() * 3);
                    effects.push({ x: player.x, y: player.y, rMax: 320, age: 0, life: 0.45, color: '#e879f9' });
                }
            }

            // Alcubierre Warp: Metric Distortion bubble + Warp Tension bow-shock release!
            if (tankDef.alcubierreWarp) {
                const spd = Math.hypot(player.vx, player.vy);
                const dX = Math.cos(player.angle), dY = Math.sin(player.angle);
                for (const s of shapes) {
                    const rx = s.x - player.x, ry = s.y - player.y, d = Math.hypot(rx, ry);
                    if (d < 20 || d > 420) continue;
                    const front = rx * dX + ry * dY;
                    if (front > 0) {
                        // Compress space ahead: pull shapes closer to nose
                        s.vx -= (rx / d) * 260 * dt;
                        s.vy -= (ry / d) * 260 * dt;
                    } else {
                        // Expand space behind: push shapes back
                        s.vx += (rx / d) * 260 * dt;
                        s.vy += (ry / d) * 260 * dt;
                    }
                }
                if (spd > 65) {
                    player.warpTension = Math.min(1, player.warpTension + dt * (spd / 420));
                }
                const stopped = player.warpTension > 0.25 && (spd < player.warpPrevSpeed - 55 || spd < 40);
                if (stopped || (firing && player.gunTimers[0] <= 0)) {
                    const tens = Math.max(0.25, player.warpTension);
                    projectiles.push({
                        id: nextId++, type: 'shockwave',
                        x: player.x + dX * (bodyR * 1.4), y: player.y + dY * (bodyR * 1.4),
                        vx: dX * 720, vy: dY * 720, angle: player.angle,
                        radius: bodyR * (1.2 + tens * 0.8), curR: bodyR * 0.9, arcHalf: 0.78,
                        dmg: 5.0e18 + tens * 6.0e22, hp: Infinity, maxHp: Infinity,
                        life: 0.9, age: 0, color: '#38bdf8', stroke: '#ffffff', hitIds: new Set(),
                    });
                    player.warpTension = 0;
                    player.gunTimers[0] = 0.35;
                }
                player.gunTimers[0] = Math.max(0, (player.gunTimers[0] || 0) - dt);
                player.warpPrevSpeed = spd;
            }

            // Klein-Gordon: Right-Click Topological Flip swaps positions with nearest reflected_bolt!
            if (tankDef.kleinGordon && repelling && player.kleinFlipCd <= 0) {
                player.kleinFlipCd = 1.6;
                let nearest = null, bestD = 650;
                for (const p of projectiles) {
                    if (p.type !== 'reflected_bolt') continue;
                    const d = Math.hypot(p.x - player.x, p.y - player.y);
                    if (d < bestD) { bestD = d; nearest = p; }
                }
                const ox = player.x, oy = player.y;
                if (nearest) {
                    player.x = nearest.x; player.y = nearest.y;
                    nearest.x = ox; nearest.y = oy;
                    nearest.vx = -nearest.vx; nearest.vy = -nearest.vy;
                } else {
                    player.x = clamp(player.x + Math.cos(player.angle) * 180, -ARENA_HALF + 40, ARENA_HALF - 40);
                    player.y = clamp(player.y + Math.sin(player.angle) * 180, -ARENA_HALF + 40, ARENA_HALF - 40);
                }
                effects.push({ x: ox, y: oy, rMax: 60, age: 0, life: 0.32, color: '#22d3ee' });
                effects.push({ x: player.x, y: player.y, rMax: 60, age: 0, life: 0.32, color: '#f472b6' });
            }

            // Tick Tesseract Hyper-Shift (Right-Click / Shift): inside-out 2s damage-to-healing!
            player.hyperShiftCd = Math.max(0, player.hyperShiftCd - dt);
            if (tankDef.tesseractTank) {
                player.hyperShiftTimer = Math.max(0, player.hyperShiftTimer - dt);
                if (repelling && player.hyperShiftCd <= 0) {
                    player.hyperShiftTimer = 2.0;
                    player.hyperShiftCd = 4.2;
                    effects.push({ x: player.x, y: player.y, rMax: bodyR * 3.8, age: 0, life: 0.45, color: '#22d3ee' });
                }
            }

            // Special 10-second charge mechanic for Oblivion Abyss!
            if (tankDef.chargeDuration) {
                const chargeDur = tankDef.chargeDuration;
                const orbGun = guns.find((gn) => gn.type === 'oblivion_orb');
                if (firing && orbGun) {
                    player.chargeTime += dt;
                    // Pull EVERY egg & egg variant across the entire arena straight into the charging vortex!
                    for (let j = shapes.length - 1; j >= 0; j--) {
                        const s = shapes[j];
                        const isEgg = s.type.includes('egg') || (s.def && s.def.render && s.def.render.includes('egg'));
                        if (!isEgg) continue;
                        const dx = player.x - s.x, dy = player.y - s.y;
                        const d = Math.max(1, Math.hypot(dx, dy));
                        const pullSpd = 540 + (player.chargeTime / chargeDur) * 900;
                        s.vx = (dx / d) * pullSpd;
                        s.vy = (dy / d) * pullSpd;
                        if (d < bodyR + s.radius + 14) {
                            player.score += s.score;
                            player.eggsAbsorbed += 1;
                            shapes.splice(j, 1);
                            if (shapes.length < 95) spawnShape(false);
                        }
                    }
                    // Visual charge kick on barrel
                    player.gunRecoils[1] = Math.min(1, player.chargeTime / chargeDur) * 0.4;
                    if (player.chargeTime >= chargeDur) {
                        // FIRE THE INSANELY HUGE, EXTREMELY SLOW BLUE & PURPLE OBLIVION ORB!
                        const ang = player.angle;
                        const dirX = Math.cos(ang), dirY = Math.sin(ang);
                        const orbR = Math.min(185, Math.max(145, bodyR * (orbGun.size || 4.2)));
                        projectiles.push({
                            id: nextId++,
                            type: 'oblivion_orb',
                            x: player.x + dirX * (bodyR + orbR * 0.55),
                            y: player.y + dirY * (bodyR + orbR * 0.55),
                            vx: dirX * (orbGun.speed || 62),
                            vy: dirY * (orbGun.speed || 62),
                            angle: ang,
                            radius: orbR,
                            dmg: orbGun.dmg || 4.49723e58,
                            hp: Infinity,
                            maxHp: Infinity,
                            life: orbGun.life || 45,
                            age: 0,
                            hitCooldowns: new Map(),
                            color: '#4f46e5',
                            stroke: '#38bdf8',
                        });
                        effects.push({ x: player.x + dirX * bodyR * 1.4, y: player.y + dirY * bodyR * 1.4, age: 0, life: 1.1, rMax: 230, color: '#a855f7' });
                        player.chargeTime = 0;
                        player.eggsAbsorbed = 0;
                        player.gunRecoils[1] = 1;
                    }
                } else if (!firing) {
                    player.chargeTime = Math.max(0, player.chargeTime - dt * 1.6);
                }
            } else if (tankDef.chronoCycle) {
                // Chrono Star: shots 1 & 2 fire 3 glowing green slow-time orbs; shot 3 merges cannons -> blue spiny star!
                player.chronoCooldown = Math.max(0, player.chronoCooldown - dt);
                player.chronoMergeFlash = Math.max(0, player.chronoMergeFlash - dt * 1.8);
                for (let i = 0; i < guns.length; i++) {
                    player.gunRecoils[i] = Math.max(0, (player.gunRecoils[i] || 0) - dt * 5.2);
                }
                if (firing && player.chronoCooldown <= 0) {
                    const isThird = (player.chronoShots % 3) === 2;
                    const baseDmg = 3.7e24; // 3.7 zillion / 5s
                    if (isThird) {
                        // MERGED SINGLE LARGE CANNON -> BLUE SPINY STAR!
                        const dirX = Math.cos(player.angle), dirY = Math.sin(player.angle);
                        projectiles.push({
                            id: nextId++,
                            type: 'spiny_star',
                            x: player.x + dirX * (bodyR * 2.1),
                            y: player.y + dirY * (bodyR * 2.1),
                            vx: dirX * 210,
                            vy: dirY * 210,
                            angle: player.angle,
                            radius: bodyR * 1.28,
                            dmg: baseDmg * 0.25,
                            hp: Infinity,
                            maxHp: Infinity,
                            life: 8.5,
                            age: 0,
                            fireTimer: 0.45,
                            color: '#38bdf8',
                            stroke: '#0369a1',
                        });
                        player.chronoMergeFlash = 1.0;
                        player.chronoCooldown = 1.25;
                        effects.push({ x: player.x + dirX * bodyR * 1.8, y: player.y + dirY * bodyR * 1.8, age: 0, life: 0.65, rMax: 110, color: '#38bdf8' });
                    } else {

                        // 3 GLOWING GREEN TIME-SLOWING ORBS (slow time by 30% in 2.5x radius!)
                        for (let i = 0; i < guns.length; i++) {
                            const gun = guns[i];
                            const ang = player.angle + (gun.a || 0) * DEG;
                            const dx = Math.cos(ang), dy = Math.sin(ang);
                            const px = -dy, py = dx;
                            projectiles.push({
                                id: nextId++,
                                type: 'chrono_orb',
                                x: player.x + dx * (gun.l * bodyR) + px * ((gun.y || 0) * bodyR),
                                y: player.y + dy * (gun.l * bodyR) + py * ((gun.y || 0) * bodyR),
                                vx: dx * 135,
                                vy: dy * 135,
                                angle: ang,
                                radius: bodyR * 0.85,
                                dmgPerSec: baseDmg / 5.0, // 3.7 zillion per 5 seconds while touching!
                                dmg: baseDmg / 5.0,
                                hp: Infinity,
                                maxHp: Infinity,
                                life: 12.0,
                                age: 0,
                                color: '#34d399',
                                stroke: '#064e3b',
                            });
                            player.gunRecoils[i] = 1;
                        }
                        player.chronoCooldown = 1.15;
                    }
                    player.chronoShots += 1;
                }
            } else if (tankDef.voidBeam) {
                // Void Destroyer: triggers when clicking a Void Singularity, then KEEPS FIRING until you let go!
                player.voidBeamHint = Math.max(0, player.voidBeamHint - dt);
                for (let i = 0; i < guns.length; i++) player.gunRecoils[i] = Math.max(0, (player.gunRecoils[i] || 0) - dt * 6);
                if (!firing) {
                    player.voidBeamActive = false;
                    player.voidBeamLocked = false;
                } else {
                    if (!player.voidBeamLocked) {
                        let targetVoid = null;
                        for (let j = 0; j < shapes.length; j++) {
                            const s = shapes[j];
                            const isVoid = s.type === 'void_shape' || (s.def && s.def.render === 'void');
                            if (!isVoid) continue;
                            const dx = mWorldX - s.x, dy = mWorldY - s.y;
                            const hitR = s.radius + 18;
                            if (dx * dx + dy * dy <= hitR * hitR) { targetVoid = s; break; }
                        }
                        if (targetVoid) {
                            player.voidBeamLocked = true;
                            player.voidBeamActive = true;
                        } else {
                            player.voidBeamHint = 1.4;
                        }
                    }
                    if (player.voidBeamLocked) {
                        player.voidBeamActive = true;
                        player.gunRecoils[0] = 0.25 + Math.sin(worldTime * 30) * 0.08;
                        const dirX = Math.cos(player.angle), dirY = Math.sin(player.angle);
                        const startX = player.x + dirX * (bodyR * 2.8);
                        const startY = player.y + dirY * (bodyR * 2.8);
                        const beamHalfW = bodyR * 0.92;
                        const beamDmg = (10 / 3) * 1e24 * dt; // 3.333... repeating septillion DPS!

                        // Damage everything along the entire piercing beam!
                        for (let j = shapes.length - 1; j >= 0; j--) {
                            const s = shapes[j];
                            const vx = s.x - startX, vy = s.y - startY;
                            const proj = vx * dirX + vy * dirY;
                            if (proj < -s.radius) continue;
                            const perp = Math.abs(vx * (-dirY) + vy * dirX);
                            if (perp <= beamHalfW + s.radius) {
                                const refPct = (s.def && s.def.reflectPct) || 0;
                                const applied = beamDmg * (1 - refPct);
                                s.hp -= applied;
                                s.damageTaken = (s.damageTaken || 0) + applied;
                                s.hitFlash = 0.1;
                                if (refPct > 0) {
                                    s.reflectTimer = (s.reflectTimer || 0) - dt;
                                    if (s.reflectTimer <= 0) {
                                        s.reflectTimer = 0.35;
                                        const ra = Math.atan2(player.y - s.y, player.x - s.x);
                                        projectiles.push({
                                            id: nextId++, type: 'reflected_bolt',
                                            x: s.x + Math.cos(ra) * (s.radius * 0.7),
                                            y: s.y + Math.sin(ra) * (s.radius * 0.7),
                                            vx: Math.cos(ra) * 440, vy: Math.sin(ra) * 440,
                                            angle: ra, radius: 13, dmg: beamDmg * refPct * 20,
                                            hp: 99, maxHp: 99, life: 3.5, age: 0,
                                            color: '#34d399', stroke: '#064e3b',
                                        });
                                    }
                                }
                                if (s.hp <= 0) killShapeAt(j);
                            }
                        }
                    }
                }
            } else if (tankDef.stringWeaver) {
                // String Weaver: fires a shimmering Cosmic String that tethers to the first shape hit
                for (let i = 0; i < guns.length; i++) player.gunRecoils[i] = Math.max(0, (player.gunRecoils[i] || 0) - dt * 6);
                let target = player.stringTargetId !== null ? shapes.find((s) => s.id === player.stringTargetId) : null;
                if (!firing) {
                    // Release after stretching -> snap-shut burst!
                    if (target && player.stringMaxDist > 340) {
                        target.hp -= 9.5e22;
                        target.hitFlash = 0.25;
                        effects.push({ x: target.x, y: target.y, rMax: Math.max(120, target.radius * 2.8), age: 0, life: 0.42, color: '#fbbf24' });
                        const ti = shapes.indexOf(target);
                        if (ti >= 0 && target.hp <= 0) killShapeAt(ti);
                    }
                    player.stringTargetId = null;
                    player.stringMaxDist = 0;
                    player.stringTimer = 0;
                } else {
                    if (!target) {
                        // Tether to the nearest shape along the aim line
                        const dxA = Math.cos(player.angle), dyA = Math.sin(player.angle);
                        let bestD = 560;
                        for (const s of shapes) {
                            const vx = s.x - player.x, vy = s.y - player.y;
                            const proj = vx * dxA + vy * dyA;
                            if (proj < 0 || proj > bestD) continue;
                            const perp = Math.abs(vx * -dyA + vy * dxA);
                            if (perp <= s.radius + 44) { bestD = proj; target = s; }
                        }
                        if (target) { player.stringTargetId = target.id; player.stringMaxDist = 0; }
                    }
                    if (target) {
                        const dist = Math.hypot(target.x - player.x, target.y - player.y);
                        if (dist > player.stringMaxDist) player.stringMaxDist = dist;
                        player.stringTimer += dt;
                        const dmg = dist < 240 ? 4.2e19 * dt : (dist < 520 ? 1.2e20 * dt : 9.5e22);
                        if (dist >= 520) {
                            // Over-stretched snap shut!
                            target.hp -= dmg;
                            target.hitFlash = 0.26;
                            effects.push({ x: target.x, y: target.y, rMax: Math.max(140, target.radius * 3), age: 0, life: 0.45, color: '#22d3ee' });
                            player.stringTargetId = null;
                            player.stringMaxDist = 0;
                        } else {
                            target.hp -= dmg;
                            target.hitFlash = 0.08;
                            // Medium range lightning arcs zap nearby shapes too
                            if (dist >= 240) {
                                for (let j = shapes.length - 1; j >= 0; j--) {
                                    const o = shapes[j];
                                    if (o === target) continue;
                                    if (Math.hypot(o.x - target.x, o.y - target.y) < 165) {
                                        o.hp -= 3.5e19 * dt;
                                        o.hitFlash = 0.07;
                                        if (o.hp <= 0) killShapeAt(j);
                                    }
                                }
                            }
                        }
                        const ti = shapes.indexOf(target);
                        if (ti >= 0 && target.hp <= 0) {
                            killShapeAt(ti);
                            player.stringTargetId = null;
                            player.stringMaxDist = 0;
                        }
                    }
                }
            } else if (tankDef.pulsarTank) {
                // Pulsar: spin up faster and faster while holding fire; max RPM emits dual gamma-ray beams!
                if (firing) {
                    player.pulsarSpin = Math.min(1, player.pulsarSpin + dt * 0.48);
                } else {
                    player.pulsarSpin = Math.max(0, player.pulsarSpin - dt * 0.35);
                }
                player.pulsarAngle += dt * (1.2 + player.pulsarSpin * player.pulsarSpin * 19.0);
                player.angle = player.pulsarAngle;
                player.pulsarBeam = firing && player.pulsarSpin >= 0.92;
                if (player.pulsarBeam) {
                    // Dual opposing piercing gamma-ray beams across the entire arena!
                    const dX = Math.cos(player.pulsarAngle), dY = Math.sin(player.pulsarAngle);
                    const beamW = bodyR * 0.72;
                    for (let j = shapes.length - 1; j >= 0; j--) {
                        const s = shapes[j];
                        const vx = s.x - player.x, vy = s.y - player.y;
                        const perp = Math.abs(vx * -dY + vy * dX);
                        if (perp <= beamW + s.radius) {
                            s.hp -= 1.8e20 * dt;
                            s.hitFlash = 0.09;
                            if (s.hp <= 0) killShapeAt(j);
                        }
                    }
                } else if (firing) {
                    for (let i = 0; i < guns.length; i++) {
                        const gun = guns[i];
                        player.gunTimers[i] -= dt * (1 + player.pulsarSpin * 2.2);
                        if (player.gunTimers[i] <= 0) {
                            fireGun(gun, player.x, player.y, player.angle, bodyR, tankDef.color || PALETTE.playerFill);
                            player.gunTimers[i] = gun.reload;
                        }
                    }
                }
            } else if (tankDef.dysonSwarm) {
                // Dyson Swarm: orbital collector nodes damage shapes & harvest mass; Right-Click fires Nicoll-Dyson Laser!
                player.dysonLaserTimer = Math.max(0, player.dysonLaserTimer - dt);
                if (repelling && player.dysonCount > 0 && player.dysonLaserTimer <= 0) {
                    player.dysonLaserPower = player.dysonCount;
                    player.dysonLaserAngle = player.angle;
                    player.dysonLaserTimer = 0.75;
                    player.dysonCount = 1;
                    effects.push({ x: player.x, y: player.y, rMax: bodyR * 4.5, age: 0, life: 0.45, color: '#facc15' });
                }
                if (player.dysonLaserTimer > 0) {
                    const dX = Math.cos(player.dysonLaserAngle), dY = Math.sin(player.dysonLaserAngle);
                    const beamW = bodyR * (0.65 + player.dysonLaserPower * 0.14);
                    const beamDmg = 2.5e22 * player.dysonLaserPower * dt;
                    for (let j = shapes.length - 1; j >= 0; j--) {
                        const s = shapes[j];
                        const vx = s.x - player.x, vy = s.y - player.y;
                        const proj = vx * dX + vy * dY;
                        const perp = Math.abs(vx * -dY + vy * dX);
                        if (proj >= 0 && perp <= beamW + s.radius) {
                            s.hp -= beamDmg;
                            s.hitFlash = 0.14;
                            if (s.hp <= 0) killShapeAt(j);
                        }
                    }
                }
                // Orbital collectors slice nearby shapes (and grow collector count when shapes die!)
                const nCol = player.dysonCount;
                for (let c = 0; c < nCol; c++) {
                    const ring = c < 6 ? 0 : (c < 12 ? 1 : 2);
                    const countInRing = ring === 0 ? Math.min(6, nCol) : (ring === 1 ? Math.min(6, nCol - 6) : nCol - 12);
                    const idxInRing = c - ring * 6;
                    const orbR = bodyR * (2.15 + ring * 1.15);
                    const ang = worldTime * (1.7 - ring * 0.35) * (ring % 2 === 0 ? 1 : -1) + (idxInRing * TAU) / Math.max(1, countInRing);
                    const cx = player.x + Math.cos(ang) * orbR;
                    const cy = player.y + Math.sin(ang) * orbR;
                    for (let j = shapes.length - 1; j >= 0; j--) {
                        const s = shapes[j];
                        if ((s.x - cx) ** 2 + (s.y - cy) ** 2 <= (14 + s.radius) ** 2) {
                            s.hp -= 5.5e18 * dt;
                            s.hitFlash = 0.09;
                            if (s.hp <= 0) killShapeAt(j);
                        }
                    }
                }
                // Hold fire to launch a short golden solar-pulse volley so collecting starts fast
                if (firing) {
                    player.gunTimers[0] = (player.gunTimers[0] || 0) - dt;
                    if (player.gunTimers[0] <= 0) {
                        projectiles.push({
                            id: nextId++, type: 'pulsar_shot',
                            x: player.x + Math.cos(player.angle) * (bodyR * 1.3),
                            y: player.y + Math.sin(player.angle) * (bodyR * 1.3),
                            vx: Math.cos(player.angle) * 620, vy: Math.sin(player.angle) * 620,
                            angle: player.angle, radius: 10, dmg: 1.5e17, hp: 1e10, maxHp: 1e10,
                            life: 1.4, age: 0, color: '#fde047', stroke: '#9a3412',
                        });
                        player.gunTimers[0] = 0.28;
                    }
                }
            } else {

                // Fire twin neutron stars / entangled pairs together with a shared pairId!
                const isNeutronVolley = guns.some((gn) => gn.type === 'neutron_star');
                const isEntangledVolley = guns.some((gn) => gn.type === 'entangled_bullet');
                let neutronFiredThisTick = false;
                if ((isNeutronVolley || isEntangledVolley) && firing && guns.every((gn, idx) => gn.noShoot || player.gunTimers[idx] <= 0)) {
                    currentPairId++;
                    neutronFiredThisTick = true;
                }
                for (let i = 0; i < guns.length; i++) {
                    const gun = guns[i];
                    player.gunRecoils[i] = Math.max(0, (player.gunRecoils[i] || 0) - dt * 5.2);
                    if (gun.noShoot) continue;
                    player.gunTimers[i] -= dt;
                    const autoSpawnDrone = ['drone', 'sunchip', 'swarm', 'minion'].includes(gun.type);
                    const ready = (isNeutronVolley || isEntangledVolley) ? neutronFiredThisTick : ((firing || autoSpawnDrone) && player.gunTimers[i] <= 0);
                    if (ready) {
                        const beforeLen = projectiles.length;
                        fireGun(gun, player.x, player.y, player.angle, bodyR, tankDef.color || PALETTE.playerFill);
                        if (projectiles.length > beforeLen) {
                            player.gunRecoils[i] = 1;
                        }
                        player.gunTimers[i] = gun.reload;
                    }
                }
            }

            // Auto-turrets track nearest shape (or mouse if none in range) and fire automatically!
            const turrets = tankDef.turrets || [];
            for (let i = 0; i < turrets.length; i++) {
                const tu = turrets[i];
                const tx = player.x + ((tu.x || 0) * Math.cos(player.angle) - (tu.y || 0) * Math.sin(player.angle)) * bodyR;
                const ty = player.y + ((tu.x || 0) * Math.sin(player.angle) + (tu.y || 0) * Math.cos(player.angle)) * bodyR;
                const target = findNearestShape(tx, ty, 580);
                const aim = target ? Math.atan2(target.y - ty, target.x - tx) : Math.atan2(mWorldY - ty, mWorldX - tx);
                player.turretAngles[i] = aim;
                player.turretTimers[i] -= dt;
                if ((target || firing) && player.turretTimers[i] <= 0) {
                    const tg = (tu.guns && tu.guns[0]) || { l: 1.1, w: 0.5, a: 0, type: 'bullet', reload: 0.48, speed: 560, size: 0.30, dmg: 12, hp: 16 };
                    fireGun(tg, tx, ty, aim, (tu.r || 0.44) * bodyR, tankDef.color || PALETTE.playerFill, `turret_${i}`);
                    player.turretTimers[i] = tg.reload || 0.48;
                }
            }

            // Invisibility fade for Stalker / Manager / Landmine / Maleficitor
            const speedNow = Math.hypot(player.vx, player.vy);
            if (tankDef.invisible && speedNow < 22 && !firing) {
                player.alpha = Math.max(0.16, player.alpha - dt * 1.1);
            } else {

                player.alpha = Math.min(1, player.alpha + dt * 3.5);
            }

            // Update projectiles
            for (let i = projectiles.length - 1; i >= 0; i--) {
                const p = projectiles[i];
                p.age += dt;
                if (p.age >= p.life || p.hp <= 0) {
                    projectiles.splice(i, 1);
                    continue;
                }

                if (p.type === 'wave') {
                    const perpX = -p.baseDirY;
                    const perpY = p.baseDirX;
                    const osc = Math.cos(p.age * 11) * p.waveAmp * p.waveDir * 240;
                    p.x += (p.vx + perpX * osc) * dt;
                    p.y += (p.vy + perpY * osc) * dt;
                    p.angle = Math.atan2(p.vy + perpY * osc, p.vx + perpX * osc);
                } else if (p.type === 'trap' || p.type === 'pillbox') {
                    const brake = Math.exp(-3.4 * dt);
                    p.vx *= brake;
                    p.vy *= brake;
                    p.x += p.vx * dt;
                    p.y += p.vy * dt;
                    if (p.type === 'trap') p.angle += dt * 0.45 * (Math.hypot(p.vx, p.vy) / 200);
                    if (p.type === 'pillbox') {
                        const tgt = findNearestShape(p.x, p.y, 440);
                        p.fireTimer -= dt;
                        if (tgt) {
                            p.angle = Math.atan2(tgt.y - p.y, tgt.x - p.x);
                            if (p.fireTimer <= 0) {
                                projectiles.push({
                                    id: nextId++, type: 'bullet', x: p.x + Math.cos(p.angle) * p.radius * 1.4, y: p.y + Math.sin(p.angle) * p.radius * 1.4,
                                    vx: Math.cos(p.angle) * 520, vy: Math.sin(p.angle) * 520, angle: p.angle,
                                    radius: p.radius * 0.34, dmg: 10, hp: 14, maxHp: 14, life: 1.1, age: 0,
                                    color: p.color, stroke: p.stroke,
                                });
                                p.fireTimer = 0.55;
                            }
                        }
                    }
                } else if (p.type === 'boomerang') {
                    if (!p.returning && p.age > 0.72) p.returning = true;
                    if (p.returning) {
                        const dx = player.x - p.x, dy = player.y - p.y;
                        const d = Math.max(1, Math.hypot(dx, dy));
                        p.vx += (dx / d) * 900 * dt;
                        p.vy += (dy / d) * 900 * dt;
                        if (d < bodyR + p.radius && p.age > 1.1) { projectiles.splice(i, 1); continue; }
                    }
                    p.x += p.vx * dt;
                    p.y += p.vy * dt;
                    p.angle += dt * 9;
                } else if (['drone', 'sunchip', 'swarm', 'minion'].includes(p.type)) {
                    const idxFrac = (p.id % 12) / 12;
                    let tx = player.x + Math.cos(idxFrac * TAU + p.age * 0.8) * (bodyR * 2.5 + 34);
                    let ty = player.y + Math.sin(idxFrac * TAU + p.age * 0.8) * (bodyR * 2.5 + 34);
                    if (repelling) {
                        const dx = p.x - mWorldX, dy = p.y - mWorldY;
                        const d = Math.max(1, Math.hypot(dx, dy));
                        tx = p.x + (dx / d) * 260;
                        ty = p.y + (dy / d) * 260;
                    } else if (firing || isDroneClass) {
                        if (firing) { tx = mWorldX; ty = mWorldY; }
                        else {
                            const tgt = findNearestShape(player.x, player.y, 440);
                            if (tgt) { tx = tgt.x; ty = tgt.y; }
                        }
                    }
                    const dx = tx - p.x, dy = ty - p.y;
                    const d = Math.max(1, Math.hypot(dx, dy));
                    const accel = p.type === 'swarm' ? 980 : 720;
                    p.vx = (p.vx + (dx / d) * accel * dt) * Math.exp(-2.8 * dt);
                    p.vy = (p.vy + (dy / d) * accel * dt) * Math.exp(-2.8 * dt);
                    p.x += p.vx * dt;
                    p.y += p.vy * dt;
                    p.angle = Math.atan2(dy, dx);

                    // Soft separation from sibling drones
                    if (p.type === 'drone' || p.type === 'sunchip' || p.type === 'minion') {
                        for (let j = i - 1; j >= Math.max(0, i - 10); j--) {
                            const o = projectiles[j];
                            if (o.type !== p.type) continue;
                            const sx = p.x - o.x, sy = p.y - o.y;
                            const sd = Math.hypot(sx, sy);
                            const minD = p.radius + o.radius + 4;
                            if (sd > 0.01 && sd < minD) {
                                const push = (minD - sd) * 0.5;
                                p.x += (sx / sd) * push; p.y += (sy / sd) * push;
                                o.x -= (sx / sd) * push; o.y -= (sy / sd) * push;
                            }
                        }
                    }

                    // Factory / Spawner minions shoot tiny bullets!
                    if (p.type === 'minion') {
                        p.fireTimer -= dt;
                        if (p.fireTimer <= 0 && (firing || d < 360)) {
                            projectiles.push({
                                id: nextId++, type: 'bullet', x: p.x + Math.cos(p.angle) * p.radius * 1.4, y: p.y + Math.sin(p.angle) * p.radius * 1.4,
                                vx: Math.cos(p.angle) * 480, vy: Math.sin(p.angle) * 480, angle: p.angle,
                                radius: p.radius * 0.34, dmg: 8, hp: 12, maxHp: 12, life: 0.9, age: 0,
                                color: p.color, stroke: p.stroke,
                            });
                            p.fireTimer = 0.48;
                        }
                    }
                } else if (['missile', 'skimmer', 'twister', 'rocketeer'].includes(p.type)) {
                    if (p.waveAmp) {
                        const perpX = -p.baseDirY, perpY = p.baseDirX;
                        const osc = Math.cos(p.age * 7) * p.waveAmp * 210;
                        p.x += (p.vx + perpX * osc) * dt;
                        p.y += (p.vy + perpY * osc) * dt;
                    } else {

                        p.x += p.vx * dt;
                        p.y += p.vy * dt;
                    }
                    p.angle += p.type === 'twister' ? dt * 9 : 0;
                    p.fireTimer -= dt;
                    if (p.fireTimer <= 0) {
                        const emitAngs = p.type === 'rocketeer' ? [p.angle + Math.PI]
                            : p.type === 'skimmer' ? [p.angle + Math.PI / 2, p.angle - Math.PI / 2]
                            : p.type === 'twister' ? [p.angle, p.angle + Math.PI]
                            : [p.angle + Math.PI + rand(-0.2, 0.2)];
                        for (const ea of emitAngs) {
                            projectiles.push({
                                id: nextId++, type: 'bullet', x: p.x, y: p.y,
                                vx: Math.cos(ea) * 340, vy: Math.sin(ea) * 340, angle: ea,
                                radius: p.radius * 0.42, dmg: 12, hp: 16, maxHp: 16, life: 0.72, age: 0,
                                color: p.color, stroke: p.stroke,
                            });
                        }
                        p.fireTimer = p.type === 'rocketeer' ? 0.14 : 0.24;
                    }
                } else if (p.type === 'neutron_star') {
                    // Spin super fast like a real pulsar and pull toward its binary partner!
                    p.angle += dt * 16;
                    let partner = null;
                    for (let j = 0; j < projectiles.length; j++) {
                        const o = projectiles[j];
                        if (o !== p && o.type === 'neutron_star' && o.pairId === p.pairId) { partner = o; break; }
                    }
                    if (partner) {
                        const dxp = partner.x - p.x, dyp = partner.y - p.y;
                        const dp = Math.max(1, Math.hypot(dxp, dyp));
                        // Binary gravitational inspiral attraction!
                        const pull = 1050 + p.age * 1100;
                        p.vx += (dxp / dp) * pull * dt;
                        p.vy += (dyp / dp) * pull * dt;
                        // Soft braking so they merge cleanly in view!
                        const brk = Math.exp(-0.55 * dt);
                        p.vx *= brk; p.vy *= brk;
                        p.x += p.vx * dt; p.y += p.vy * dt;

                        // COLLISION -> KILONOVA FLASH + INFINITE-DAMAGE BLACK HOLE!
                        if (dp <= p.radius + partner.radius + 10) {
                            const mx = (p.x + partner.x) * 0.5;
                            const my = (p.y + partner.y) * 0.5;
                            // Remove partner first safely, then replace with black hole!
                            const pidx = projectiles.indexOf(partner);
                            if (pidx > i) projectiles.splice(pidx, 1);
                            projectiles.splice(i, 1);
                            if (pidx >= 0 && pidx < i) { projectiles.splice(pidx, 1); i--; }
                            effects.push({ x: mx, y: my, age: 0, life: 0.95, rMax: 165, color: '#38bdf8' });
                            projectiles.push({
                                id: nextId++,
                                type: 'black_hole',
                                x: mx,
                                y: my,
                                vx: 0,
                                vy: 0,
                                angle: 0,
                                radius: 44,
                                dmg: Infinity,
                                hp: Infinity,
                                maxHp: Infinity,
                                life: 4.5,
                                age: 0,
                                color: '#090212',
                                stroke: '#c084fc',
                            });
                            continue;
                        }
                    } else {

                        p.x += p.vx * dt;
                        p.y += p.vy * dt;
                    }
                } else if (p.type === 'black_hole') {
                    p.angle += dt * 3.8;
                    // Gravitational vortex pulls nearby movable shapes gently inward!
                    for (let j = 0; j < shapes.length; j++) {
                        const s = shapes[j];
                        if (s.def && s.def.knockbackResist === 0) continue;
                        const dx = p.x - s.x, dy = p.y - s.y;
                        const d2 = dx * dx + dy * dy;
                        if (d2 > 16 && d2 < 360 * 360) {
                            const d = Math.sqrt(d2);
                            const massScale = Math.min(1, (26 / Math.max(26, s.radius)) ** 1.3);
                            const pull = (320 * massScale) * (1 - d / 360);
                            s.vx += (dx / d) * pull * dt * 6;
                            s.vy += (dy / d) * pull * dt * 6;
                        }
                    }
                } else if (p.type === 'chrono_orb') {
                    p.x += p.vx * dt;
                    p.y += p.vy * dt;
                    p.angle += dt * 1.8;
                } else if (p.type === 'spiny_star') {
                    p.x += p.vx * dt;
                    p.y += p.vy * dt;
                    p.angle += dt * 5.2;
                    p.fireTimer -= dt;
                    if (p.fireTimer <= 0) {
                        // Full 360° circle with 15° spread = 24 mini projectiles at 25% regular attack damage!
                        for (let deg = 0; deg < 360; deg += 15) {
                            const a = p.angle + deg * DEG;
                            projectiles.push({
                                id: nextId++,
                                type: 'bullet',
                                x: p.x + Math.cos(a) * p.radius * 0.85,
                                y: p.y + Math.sin(a) * p.radius * 0.85,
                                vx: Math.cos(a) * 430,
                                vy: Math.sin(a) * 430,
                                angle: a,
                                radius: 9,
                                dmg: p.dmg,
                                hp: 18,
                                maxHp: 18,
                                life: 1.6,
                                age: 0,
                                color: '#7dd3fc',
                                stroke: '#0284c7',
                            });
                        }
                        p.fireTimer = 0.65;
                    }
                } else if (p.type === 'reflected_bolt') {
                    // Slow enemy / reflected bullets by 30% when passing through any chrono_orb 2.5x time field!
                    let bScale = 1.0;
                    for (let k = 0; k < projectiles.length; k++) {
                        const o = projectiles[k];
                        if (o.type !== 'chrono_orb') continue;
                        const fieldR = o.radius * 2.5 + p.radius;
                        const ddx = p.x - o.x, ddy = p.y - o.y;
                        if (ddx * ddx + ddy * ddy <= fieldR * fieldR) {
                            bScale = 0.7;
                            break;
                        }
                    }
                    const bdt = dt * bScale;
                    p.x += p.vx * bdt;
                    p.y += p.vy * bdt;
                    p.angle += bdt * 8;
                    const dpx = player.x - p.x, dpy = player.y - p.y;
                    const distSq = dpx * dpx + dpy * dpy;
                    // Pulsar magnetic field deflects slow incoming reflected bolts sideways!
                    if (tankDef.pulsarTank && distSq < (bodyR * 4.5) ** 2 && distSq > (bodyR + p.radius) ** 2) {
                        const dLen = Math.max(1, Math.sqrt(distSq));
                        p.vx += (-dpy / dLen) * 820 * dt;
                        p.vy += (dpx / dLen) * 820 * dt;
                    }
                    // Hawking Radiator evaporates nearby reflected bolts into 2 homing virtual particles!
                    if (tankDef.hawkingTank && distSq < (bodyR * 4.2) ** 2) {
                        for (let vp = 0; vp < 2; vp++) {
                            const tgt = findNearestShape(p.x, p.y, 900);
                            const va = tgt ? Math.atan2(tgt.y - p.y, tgt.x - p.x) + (vp === 0 ? -0.25 : 0.25) : p.angle + (vp === 0 ? 1.2 : -1.2);
                            projectiles.push({
                                id: nextId++, type: 'virtual_particle',
                                x: p.x, y: p.y, vx: Math.cos(va) * 660, vy: Math.sin(va) * 660,
                                angle: va, radius: 6, dmg: 2.2e18, hp: 1e6, maxHp: 1e6,
                                life: 3.0, age: 0, color: vp === 0 ? '#22d3ee' : '#f472b6', stroke: '#0f172a',
                            });
                        }
                        effects.push({ x: p.x, y: p.y, rMax: 34, age: 0, life: 0.25, color: '#22d3ee' });
                        projectiles.splice(i, 1);
                        continue;
                    }
                    if (distSq < (bodyR + p.radius) ** 2) {
                        if (tankDef.tesseractTank && player.hyperShiftTimer > 0) {
                            // Hyper-Shift turns the tank inside-out: damage HEALS instead of hurting!
                            player.hp = Math.min(player.maxHp, player.hp + Math.max(8, p.dmg));
                            effects.push({ x: player.x, y: player.y, rMax: bodyR * 2.2, age: 0, life: 0.25, color: '#34d399' });
                            if (onStateChange) onStateChange(getHudState());
                        } else if (playerTakesDamage && player.invulnTimer <= 0 && player.maxHp !== Infinity) {
                            player.hp -= Math.min(player.maxHp, Math.max(8, p.dmg));
                            player.hitFlash = 0.18;
                            player.invulnTimer = 0.28;
                            player.timeSinceHit = 0;
                            if (player.hp <= 0) {
                                player.hp = player.maxHp; player.x = 0; player.y = 0; player.vx = 0; player.vy = 0;
                            }
                            if (onStateChange) onStateChange(getHudState());
                        }
                        projectiles.splice(i, 1);
                        continue;
                    }
                } else if (p.type === 'oblivion_orb') {
                    p.x += p.vx * dt;
                    p.y += p.vy * dt;
                    p.angle += dt * 1.1;
                    if (p.hitCooldowns) {
                        for (const [sid, cd] of p.hitCooldowns) {
                            if (cd - dt <= 0) p.hitCooldowns.delete(sid);
                            else p.hitCooldowns.set(sid, cd - dt);
                        }
                    }
                } else if (p.type === 'schrodinger_orb') {
                    // Boltzmann Brain wave function: collapses near a shape into a hyper-dense sniper round!
                    p.x += p.vx * dt;
                    p.y += p.vy * dt;
                    if (!p.collapsed) {
                        const near = findNearestShape(p.x, p.y, 150);
                        if (near) {
                            p.collapsed = true;
                            const a = Math.atan2(near.y - p.y, near.x - p.x) + rand(-0.08, 0.08);
                            p.vx = Math.cos(a) * 960;
                            p.vy = Math.sin(a) * 960;
                            p.angle = a;
                            p.radius *= 0.65;
                            p.color = '#facc15';
                            effects.push({ x: p.x, y: p.y, rMax: 34, age: 0, life: 0.22, color: '#e879f9' });
                        }
                    }
                } else if (p.type === 'rad_snot' || p.type === 'mega_snot') {
                    p.x += p.vx * dt;
                    p.y += p.vy * dt;
                    p.angle += dt * (p.type === 'mega_snot' ? 3.5 : 6.0);
                } else if (p.type === 'parity_bolt') {
                    // Helical spiraling Klein-Gordon twin beams
                    p.x += p.vx * dt;
                    p.y += p.vy * dt;
                    const px = -p.baseDirY, py = p.baseDirX;
                    const swv = Math.cos(p.age * 14) * 180 * (p.waveDir || 1);
                    p.x += px * swv * dt;
                    p.y += py * swv * dt;
                } else if (p.type === 'slice_4d') {
                    p.x += p.vx * dt;
                    p.y += p.vy * dt;
                    p.angle += dt * 4.5;
                    // Phase in and out of 2D reality every ~0.48s!
                    p.phasedIn = Math.sin(p.age * 13.0) >= -0.05;
                } else if (p.type === 'virtual_particle') {
                    const tgt = findNearestShape(p.x, p.y, 900);
                    if (tgt) {
                        const a = Math.atan2(tgt.y - p.y, tgt.x - p.x);
                        p.vx += (Math.cos(a) * 680 - p.vx) * Math.min(1, dt * 8);
                        p.vy += (Math.sin(a) * 680 - p.vy) * Math.min(1, dt * 8);
                        p.angle = Math.atan2(p.vy, p.vx);
                    }
                    p.x += p.vx * dt;
                    p.y += p.vy * dt;
                } else if (p.type === 'vacuum_bubble') {
                    p.x += p.vx * dt;
                    p.y += p.vy * dt;
                    // Fragile bubble pops harmlessly if an enemy reflected_bolt touches it!
                    let popped = false;
                    for (let k = projectiles.length - 1; k >= 0; k--) {
                        const o = projectiles[k];
                        if (o.type !== 'reflected_bolt') continue;
                        if ((o.x - p.x) ** 2 + (o.y - p.y) ** 2 <= (o.radius + p.radius) ** 2) {
                            effects.push({ x: p.x, y: p.y, rMax: 32, age: 0, life: 0.25, color: '#94a3b8' });
                            projectiles.splice(k, 1);
                            if (k < i) i--;
                            popped = true;
                            break;
                        }
                    }
                    if (popped) { projectiles.splice(i, 1); continue; }
                } else if (p.type === 'shockwave') {
                    p.x += p.vx * dt;
                    p.y += p.vy * dt;
                    const t = clamp(p.age / Math.max(0.01, p.life), 0, 1);
                    p.curR = p.radius * (0.75 + 2.15 * t);
                } else {

                    p.x += p.vx * dt;
                    p.y += p.vy * dt;
                }

                // Immediately discard projectiles that leave the arena so memory stays clean!
                const boundR = p.type === 'shockwave' ? (p.curR || p.radius) : p.radius;
                if (Math.abs(p.x) > ARENA_HALF + boundR || Math.abs(p.y) > ARENA_HALF + boundR) {
                    projectiles.splice(i, 1);
                    continue;
                }

                // Reflected spell bolts only hit the player, not shapes!
                if (p.type === 'reflected_bolt') continue;

                // Projectile vs shape collision
                for (let j = shapes.length - 1; j >= 0; j--) {
                    const s = shapes[j];
                    if (p.type === 'rad_snot' || p.type === 'mega_snot') {
                        if ((s.x - p.x) ** 2 + (s.y - p.y) ** 2 <= (s.radius + p.radius) ** 2) {
                            const isMega = p.type === 'mega_snot';
                            const splashR = isMega ? 210 : 95;
                            const dropCount = isMega ? 16 : 7;
                            // Explode into gooey radioactive snot splat + flying droplets!
                            const drops = [];
                            for (let d = 0; d < dropCount; d++) {
                                const da = (d / dropCount) * TAU + rand(-0.25, 0.25);
                                drops.push({ a: da, dist: rand(0.45, 1.18) * splashR, sz: rand(0.1, 0.24) * splashR });
                            }
                            if (snotSplats.length > 26) snotSplats.shift();
                            snotSplats.push({ x: p.x, y: p.y, r: splashR * 0.52, age: 0, life: isMega ? 2.4 : 1.35, drops });
                            effects.push({ x: p.x, y: p.y, rMax: splashR * 1.15, age: 0, life: 0.35, color: '#a3e635' });
                            // Splash damage to nearby shapes
                            for (let k = shapes.length - 1; k >= 0; k--) {
                                const o = shapes[k];
                                if ((o.x - p.x) ** 2 + (o.y - p.y) ** 2 <= (splashR + o.radius) ** 2) {
                                    o.hp -= p.dmg;
                                    o.hitFlash = 0.2;
                                    if (o.hp <= 0) killShapeAt(k);
                                }
                            }
                            projectiles.splice(i, 1);
                            break;
                        }
                        continue;
                    }
                    if (p.type === 'slice_4d') {
                        if (!p.phasedIn) continue; // Passes straight through while phased in the 4th dimension!
                        const hitSet = p.hitIds || (p.hitIds = new Set());
                        if (hitSet.has(s.id)) continue;
                        if ((s.x - p.x) ** 2 + (s.y - p.y) ** 2 <= (s.radius + p.radius) ** 2) {
                            hitSet.add(s.id);
                            s.hp -= p.dmg;
                            s.hitFlash = 0.2;
                            effects.push({ x: p.x, y: p.y, rMax: 44, age: 0, life: 0.24, color: '#e879f9' });
                            if (s.hp <= 0) killShapeAt(j);
                        }
                        continue;
                    }
                    if (p.type === 'vacuum_bubble') {
                        if ((s.x - p.x) ** 2 + (s.y - p.y) ** 2 <= (s.radius + p.radius) ** 2) {
                            // Trigger False Vacuum Decay chain reaction!
                            if (vacuumZones.length < 18) {
                                vacuumZones.push({ x: s.x, y: s.y, r: Math.max(18, s.radius), maxR: Math.max(150, s.radius * 3.8), age: 0, life: 0.95, hitIds: new Set([s.id]) });
                            }
                            s.hp -= p.dmg;
                            s.hitFlash = 0.22;
                            if (s.hp <= 0) killShapeAt(j);
                            projectiles.splice(i, 1);
                            break;
                        }
                        continue;
                    }
                    if (p.type === 'entangled_bullet') {
                        if ((s.x - p.x) ** 2 + (s.y - p.y) ** 2 <= (s.radius + p.radius) ** 2) {
                            s.hp -= p.dmg;
                            s.hitFlash = 0.16;
                            // Teleport entangled partner straight behind this same target to strike from behind!
                            if (!p.entangledUsed && p.pairId) {
                                const partner = projectiles.find((o) => o !== p && o.type === 'entangled_bullet' && o.pairId === p.pairId && !o.entangledUsed);
                                if (partner) {
                                    partner.entangledUsed = true;
                                    const ba = Math.atan2(s.y - p.y, s.x - p.x);
                                    partner.x = s.x + Math.cos(ba) * (s.radius + partner.radius + 6);
                                    partner.y = s.y + Math.sin(ba) * (s.radius + partner.radius + 6);
                                    partner.vx = -Math.cos(ba) * 620;
                                    partner.vy = -Math.sin(ba) * 620;
                                    partner.angle = ba + Math.PI;
                                    effects.push({ x: partner.x, y: partner.y, rMax: 36, age: 0, life: 0.24, color: '#f472b6' });
                                }
                            }
                            if (s.hp <= 0) killShapeAt(j);
                            projectiles.splice(i, 1);
                            break;
                        }
                        continue;
                    }
                    if (p.type === 'shockwave') {
                        const hitSet = p.hitIds || (p.hitIds = new Set());
                        if (hitSet.has(s.id)) continue;
                        const curR = p.curR || p.radius;
                        const dirX = Math.cos(p.angle), dirY = Math.sin(p.angle);
                        const cx = p.x - dirX * curR * 0.65;
                        const cy = p.y - dirY * curR * 0.65;
                        const sdx = s.x - cx, sdy = s.y - cy;
                        const dist = Math.hypot(sdx, sdy);
                        const bandHalf = 14 + curR * 0.14;
                        const radialHit = dist >= curR - bandHalf - s.radius && dist <= curR + bandHalf + s.radius;
                        const angDiff = Math.abs(Math.atan2(Math.sin(Math.atan2(sdy, sdx) - p.angle), Math.cos(Math.atan2(sdy, sdx) - p.angle)));
                        const angMargin = Math.asin(Math.min(1, s.radius / Math.max(dist, 1)));
                        const crestHit = radialHit && angDiff <= (p.arcHalf || 0.72) + angMargin;
                        const coreHit = (s.x - p.x) ** 2 + (s.y - p.y) ** 2 <= (p.radius * 0.6 + s.radius) ** 2;
                        if (crestHit || coreHit) {
                            hitSet.add(s.id);
                            const refPct = (s.def && s.def.reflectPct) || 0;
                            const applied = p.dmg * (1 - refPct);
                            s.hp -= applied;
                            s.damageTaken = (s.damageTaken || 0) + applied;
                            s.hitFlash = 0.18;
                            if (refPct > 0) {
                                const ra = Math.atan2(player.y - s.y, player.x - s.x);
                                projectiles.push({
                                    id: nextId++, type: 'reflected_bolt',
                                    x: s.x + Math.cos(ra) * (s.radius * 0.7),
                                    y: s.y + Math.sin(ra) * (s.radius * 0.7),
                                    vx: Math.cos(ra) * 440, vy: Math.sin(ra) * 440,
                                    angle: ra, radius: 13, dmg: p.dmg * refPct,
                                    hp: 99, maxHp: 99, life: 3.5, age: 0,
                                    color: '#22d3ee', stroke: '#083344',
                                });
                            }
                            if (bulletKnockback) {
                                const kbResist = (s.def && s.def.knockbackResist !== undefined) ? s.def.knockbackResist : 1;
                                const massScale = Math.min(1, (22 / Math.max(22, s.radius)) ** 2) * kbResist;
                                if (massScale > 0.001) {
                                    s.vx += dirX * 150 * massScale;
                                    s.vy += dirY * 150 * massScale;
                                }
                            }
                            if (s.hp <= 0) killShapeAt(j);
                        }
                        continue;
                    }
                    const dx = s.x - p.x, dy = s.y - p.y;
                    const minD = s.radius + p.radius;
                    if (dx * dx + dy * dy < minD * minD) {
                        if (p.type === 'chrono_orb') {
                            // 3.7 zillion damage per 5 seconds continuously while touching!
                            const tickDmg = (p.dmgPerSec || 7.4e23) * dt;
                            const refPct = (s.def && s.def.reflectPct) || 0;
                            const applied = tickDmg * (1 - refPct);
                            s.hp -= applied;
                            s.damageTaken = (s.damageTaken || 0) + applied;
                            s.hitFlash = 0.08;
                            if (refPct > 0) {
                                s.reflectTimer = (s.reflectTimer || 0) - dt;
                                if (s.reflectTimer <= 0) {
                                    s.reflectTimer = 0.45;
                                    const ra = Math.atan2(player.y - s.y, player.x - s.x);
                                    projectiles.push({
                                        id: nextId++, type: 'reflected_bolt',
                                        x: s.x + Math.cos(ra) * (s.radius * 0.7),
                                        y: s.y + Math.sin(ra) * (s.radius * 0.7),
                                        vx: Math.cos(ra) * 440, vy: Math.sin(ra) * 440,
                                        angle: ra, radius: 12, dmg: (p.dmgPerSec || 7.4e23) * 0.45 * refPct,
                                        hp: 99, maxHp: 99, life: 3.5, age: 0,
                                        color: '#34d399', stroke: '#064e3b',
                                    });
                                }
                            }
                            if (s.hp <= 0) killShapeAt(j);
                            continue;
                        }
                        if (p.type === 'oblivion_orb' || p.type === 'spiny_star') {
                            const hitMap = p.hitCooldowns || (p.hitCooldowns = new Map());
                            if (!hitMap.has(s.id)) {
                                hitMap.set(s.id, 0.2);
                                const refPct = (s.def && s.def.reflectPct) || 0;
                                const applied = p.dmg * (1 - refPct);
                                s.hp -= applied;
                                s.damageTaken = (s.damageTaken || 0) + applied;
                                s.hitFlash = 0.16;
                                if (refPct > 0) {
                                    const ra = Math.atan2(player.y - s.y, player.x - s.x);
                                    projectiles.push({
                                        id: nextId++, type: 'reflected_bolt',
                                        x: s.x + Math.cos(ra) * (s.radius * 0.7),
                                        y: s.y + Math.sin(ra) * (s.radius * 0.7),
                                        vx: Math.cos(ra) * 440, vy: Math.sin(ra) * 440,
                                        angle: ra, radius: 13, dmg: p.dmg * refPct,
                                        hp: 99, maxHp: 99, life: 3.5, age: 0,
                                        color: '#34d399', stroke: '#064e3b',
                                    });
                                }
                                if (s.hp <= 0) killShapeAt(j);
                            }
                            continue;
                        }
                        if (p.type !== 'heal') {
                            // Penrose Triangle: only 1 solid facing side (unless player has pierceTimer or wave/beam!)
                            if (s.def && s.def.penrose && player.pierceTimer <= 0 && p.type !== 'shockwave' && p.type !== 'slice_4d') {
                                const hitAng = Math.atan2(p.y - s.y, p.x - s.x);
                                const diff = Math.abs(Math.atan2(Math.sin(hitAng - (s.angle - Math.PI / 2)), Math.cos(hitAng - (s.angle - Math.PI / 2))));
                                if (diff > Math.PI / 3) continue; // Passes straight through the 2 intangible faces!
                            }
                            // Calabi-Yau Manifold: swallows up to 50 bullets, then unleashes a 360° nova!
                            if (s.def && s.def.calabiYau) {
                                s.storedBullets = (s.storedBullets || 0) + 1;
                                s.hitFlash = 0.08;
                                if (s.storedBullets >= 50) {
                                    for (let k = 0; k < 24; k++) {
                                        const na = (k / 24) * TAU;
                                        projectiles.push({
                                            id: nextId++, type: 'reflected_bolt',
                                            x: s.x + Math.cos(na) * s.radius, y: s.y + Math.sin(na) * s.radius,
                                            vx: Math.cos(na) * 680, vy: Math.sin(na) * 680,
                                            angle: na, radius: 10, dmg: Math.min(1e12, p.dmg * 0.05),
                                            hp: 99, maxHp: 99, life: 2.2, age: 0, color: '#e879f9', stroke: '#3b0764',
                                        });
                                    }
                                    effects.push({ x: s.x, y: s.y, rMax: s.radius * 3.8, age: 0, life: 0.45, color: '#e879f9' });
                                    s.hp = 0;
                                    killShapeAt(j);
                                }
                                p.hp = 0;
                                break;
                            }
                            // Gödelian Paradox: observer-effect 90% damage resistance while visible inside camera!
                            let dmgMult = 1;
                            if (s.def && s.def.godelian) {
                                const onScreen = Math.abs(s.x - player.x) < (window.innerWidth * 0.55) / camZoom && Math.abs(s.y - player.y) < (window.innerHeight * 0.55) / camZoom;
                                if (onScreen) dmgMult = 0.1;
                            }
                            // Klein-Gordon Parity Inversion: briefly reverses target velocity!
                            if (p.type === 'parity_bolt') {
                                s.vx = -s.vx; s.vy = -s.vy;
                                s.invertedTimer = 2.5;
                            }
                            const refPct = (s.def && s.def.reflectPct) || 0;
                            const applied = p.dmg * dmgMult * (1 - refPct);
                            s.hp -= applied;
                            s.damageTaken = (s.damageTaken || 0) + applied;
                            if (refPct > 0) {
                                const ra = Math.atan2(player.y - s.y, player.x - s.x);
                                projectiles.push({
                                    id: nextId++, type: 'reflected_bolt',
                                    x: s.x + Math.cos(ra) * (s.radius * 0.7),
                                    y: s.y + Math.sin(ra) * (s.radius * 0.7),
                                    vx: Math.cos(ra) * 460, vy: Math.sin(ra) * 460,
                                    angle: ra, radius: 12, dmg: p.dmg * refPct,
                                    hp: 99, maxHp: 99, life: 3.5, age: 0,
                                    color: '#34d399', stroke: '#064e3b',
                                });
                            }
                            if (p.type !== 'black_hole') p.hp -= 12;
                            s.hitFlash = 0.12;
                            if (s.def && s.def.growOnHit && s.radius < 110) {
                                s.radius += 1.6;
                            }
                            if (bulletKnockback && p.type !== 'black_hole') {
                                const kbResist = (s.def && s.def.knockbackResist !== undefined) ? s.def.knockbackResist : 1;
                                const massScale = Math.min(1, (22 / Math.max(22, s.radius)) ** 2) * kbResist;
                                if (massScale > 0.001) {
                                    const d = Math.max(1, Math.hypot(dx, dy));
                                    s.vx += (dx / d) * 85 * massScale;
                                    s.vy += (dy / d) * 85 * massScale;
                                }
                            }
                            if (s.hp <= 0) {
                                killShapeAt(j);
                            }
                            if (p.type === 'black_hole') continue; // keeps devouring everything it touches!
                        } else {

                            p.hp = 0;
                        }
                        break;
                    }
                }
            }

            // Strangelet contagion + Hyperbolic Tiling slowdown + Gödelian Paradox freeze/teleport
            let strangeletCount = 0;
            for (const s of shapes) if (s.def && s.def.strangelet) strangeletCount++;
            for (let i = shapes.length - 1; i >= 0; i--) {
                const s = shapes[i];
                if (s.invertedTimer > 0) s.invertedTimer = Math.max(0, s.invertedTimer - dt);
                if (s.def && s.def.godelian) {
                    const onScreen = Math.abs(s.x - player.x) < (window.innerWidth * 0.55) / camZoom && Math.abs(s.y - player.y) < (window.innerHeight * 0.55) / camZoom;
                    if (onScreen) { s.vx *= 0.85; s.vy *= 0.85; }
                    else if (Math.random() < dt * 0.55) {
                        s.x = clamp(s.x + rand(-220, 220), -ARENA_HALF + 80, ARENA_HALF - 80);
                        s.y = clamp(s.y + rand(-220, 220), -ARENA_HALF + 80, ARENA_HALF - 80);
                    }
                }
                if (s.def && s.def.hyperbolic) {
                    for (const o of shapes) {
                        if (o === s) continue;
                        const d = Math.hypot(o.x - s.x, o.y - s.y);
                        if (d < s.radius * 2.2) { o.vx *= 0.92; o.vy *= 0.92; }
                    }
                }
                if (s.def && s.def.strangelet && strangeletCount < 16) {
                    for (let j = shapes.length - 1; j >= 0; j--) {
                        const o = shapes[j];
                        if (o === s || (o.def && o.def.strangelet) || o.hp > 500) continue;
                        if ((o.x - s.x) ** 2 + (o.y - s.y) ** 2 <= (s.radius + o.radius) ** 2) {
                            const stDef = SHAPES.get('strangelet');
                            o.def = stDef; o.type = stDef.id; o.fill = stDef.fill; o.stroke = stDef.stroke;
                            o.radius = stDef.radius; o.hp = stDef.hp; o.maxHp = stDef.hp; o.score = stDef.score;
                            strangeletCount++;
                            if (strangeletCount >= 16) break;
                        }
                    }
                }
            }

            // Update radioactive snot splats
            for (let i = snotSplats.length - 1; i >= 0; i--) {
                snotSplats[i].age += dt;
                if (snotSplats[i].age >= snotSplats[i].life) snotSplats.splice(i, 1);
            }

            // Update False Vacuum expanding True Vacuum zones (screen-clearing chain reactions!)
            for (let i = vacuumZones.length - 1; i >= 0; i--) {
                const vz = vacuumZones[i];
                vz.age += dt;
                const frac = clamp(vz.age / vz.life, 0, 1);
                vz.r = vz.maxR * (1 - Math.pow(1 - frac, 2.0));
                for (let j = shapes.length - 1; j >= 0; j--) {
                    const s = shapes[j];
                    if (vz.hitIds.has(s.id)) continue;
                    if ((s.x - vz.x) ** 2 + (s.y - vz.y) ** 2 <= (vz.r + s.radius) ** 2) {
                        vz.hitIds.add(s.id);
                        s.hp -= 4.5e24;
                        s.hitFlash = 0.22;
                        if (vacuumZones.length < 18) {
                            vacuumZones.push({ x: s.x, y: s.y, r: Math.max(16, s.radius), maxR: Math.max(125, s.radius * 3.1), age: 0, life: 0.85, hitIds: new Set([s.id]) });
                        }
                        if (s.hp <= 0) killShapeAt(j);
                    }
                }
                if (vz.age >= vz.life) vacuumZones.splice(i, 1);
            }

            // Update kilonova merger flash rings
            for (let i = effects.length - 1; i >= 0; i--) {
                effects[i].age += dt;
                if (effects[i].age >= effects[i].life) effects.splice(i, 1);
            }

            // Update player damage flash, invulnerability & passive health regen
            player.hitFlash = Math.max(0, player.hitFlash - dt);
            player.invulnTimer = Math.max(0, player.invulnTimer - dt);
            player.timeSinceHit += dt;
            if (player.timeSinceHit > 3.0 && player.hp < player.maxHp) {
                player.hp = Math.min(player.maxHp, player.hp + 12 * dt);
            }

            // Update shapes (apply 30% time slow inside any chrono_orb 2.5x radius!)
            worldTime += dt;
            for (let i = shapes.length - 1; i >= 0; i--) {
                const s = shapes[i];
                let timeScale = 1.0;
                for (let k = 0; k < projectiles.length; k++) {
                    const p = projectiles[k];
                    if (p.type !== 'chrono_orb') continue;
                    const fieldR = p.radius * 2.5 + s.radius;
                    const ddx = s.x - p.x, ddy = s.y - p.y;
                    if (ddx * ddx + ddy * ddy <= fieldR * fieldR) {
                        timeScale = 0.7; // slow time by 30%!
                        break;
                    }
                }
                const sdt = dt * timeScale;
                const immovable = s.def && s.def.knockbackResist === 0;
                // Crashers softly chase player when nearby; Sentries aim turret toward player!
                if (s.def && s.def.chase) {
                    const dxp = player.x - s.x, dyp = player.y - s.y;
                    const dp = Math.hypot(dxp, dyp);
                    if (dp > 10 && dp < 480) {
                        s.vx += (dxp / dp) * 190 * sdt;
                        s.vy += (dyp / dp) * 190 * sdt;
                        s.angle = Math.atan2(dyp, dxp);
                    }
                } else {

                    s.angle += s.spin * sdt;
                }
                if (s.def && s.def.render === 'sentry') {
                    s.turretAngle = Math.atan2(player.y - s.y, player.x - s.x);
                }
                if (immovable) {
                    s.vx = 0;
                    s.vy = 0;
                } else {

                    s.x = clamp(s.x + s.vx * sdt, -ARENA_HALF + s.radius, ARENA_HALF - s.radius);
                    s.y = clamp(s.y + s.vy * sdt, -ARENA_HALF + s.radius, ARENA_HALF - s.radius);
                    s.vx *= Math.exp(-1.5 * sdt);
                    s.vy *= Math.exp(-1.5 * sdt);
                }
                s.hitFlash = Math.max(0, s.hitFlash - dt);

                // Player ramming collision (Smasher / Spike feel + optional Player Damage!)
                const dx = s.x - player.x, dy = s.y - player.y;
                const minD = s.radius + bodyR;
                if (dx * dx + dy * dy < minD * minD) {
                    const d = Math.max(1, Math.hypot(dx, dy));
                    const nx = dx / d, ny = dy / d;
                    const push = minD - d;
                    if (immovable) {
                        // Bounce the player cleanly off giant immovable shapes like Mandelbrot Fractal!
                        player.x = clamp(player.x - nx * push, -ARENA_HALF + bodyR, ARENA_HALF - bodyR);
                        player.y = clamp(player.y - ny * push, -ARENA_HALF + bodyR, ARENA_HALF - bodyR);
                        player.vx -= nx * 160;
                        player.vy -= ny * 160;
                    } else {

                        const massScale = Math.min(1, (22 / Math.max(22, s.radius)) ** 1.5);
                        s.x = clamp(s.x + nx * push * 0.7, -ARENA_HALF + s.radius, ARENA_HALF - s.radius);
                        s.y = clamp(s.y + ny * push * 0.7, -ARENA_HALF + s.radius, ARENA_HALF - s.radius);
                        s.vx += nx * 160 * massScale;
                        s.vy += ny * 160 * massScale;
                        player.x = clamp(player.x - nx * push * 0.3, -ARENA_HALF + bodyR, ARENA_HALF - bodyR);
                        player.y = clamp(player.y - ny * push * 0.3, -ARENA_HALF + bodyR, ARENA_HALF - bodyR);
                    }
                    const ramDmg = (tankDef.branch === 'smasher' ? 45 : 18) * dt * 8;
                    s.hp -= ramDmg;
                    s.damageTaken = (s.damageTaken || 0) + ramDmg;
                    s.hitFlash = 0.1;
                    if (s.hp <= 0) {
                        killShapeAt(i);
                    }

                    // Player takes damage when toggle is ON (and tank isn't ∞ HP!)
                    if (playerTakesDamage && player.invulnTimer <= 0 && player.maxHp !== Infinity) {
                        const dmg = (s.def && s.def.chase) ? 18 : s.radius >= 120 ? 20 : 10;
                        player.hp -= dmg;
                        player.hitFlash = 0.16;
                        player.invulnTimer = 0.32;
                        player.timeSinceHit = 0;
                        if (player.hp <= 0) {
                            player.hp = player.maxHp;
                            player.x = 0;
                            player.y = 0;
                            player.vx = 0;
                            player.vy = 0;
                        }
                        if (onStateChange) onStateChange(getHudState());
                    }
                }
            }

            uiTick += dt;
            if (uiTick >= 0.25) {
                uiTick = 0;
                if (onStateChange) onStateChange(getHudState());
            }
        }

        function drawWorld() {
            const w = window.innerWidth;
            const h = window.innerHeight;
            ctx.fillStyle = PALETTE.borderBg;
            ctx.fillRect(0, 0, w, h);

            ctx.save();
            ctx.translate(w / 2, h / 2);
            ctx.scale(camZoom, camZoom);
            ctx.translate(-player.x, -player.y);

            // Arena background + crisp grid
            ctx.fillStyle = PALETTE.bg;
            ctx.fillRect(-ARENA_HALF, -ARENA_HALF, ARENA_HALF * 2, ARENA_HALF * 2);

            const halfW = w / (2 * camZoom) + 60;
            const halfH = h / (2 * camZoom) + 60;
            const step = 42;
            const x0 = Math.max(-ARENA_HALF, Math.floor((player.x - halfW) / step) * step);
            const x1 = Math.min(ARENA_HALF, Math.ceil((player.x + halfW) / step) * step);
            const y0 = Math.max(-ARENA_HALF, Math.floor((player.y - halfH) / step) * step);
            const y1 = Math.min(ARENA_HALF, Math.ceil((player.y + halfH) / step) * step);

            ctx.strokeStyle = PALETTE.grid;
            ctx.lineWidth = 1;
            ctx.beginPath();
            for (let x = x0; x <= x1; x += step) { ctx.moveTo(x + 0.5, y0); ctx.lineTo(x + 0.5, y1); }
            for (let y = y0; y <= y1; y += step) { ctx.moveTo(x0, y + 0.5); ctx.lineTo(x1, y + 0.5); }
            ctx.stroke();

            // Arena outline
            ctx.strokeStyle = '#999999';
            ctx.lineWidth = 6;
            ctx.strokeRect(-ARENA_HALF, -ARENA_HALF, ARENA_HALF * 2, ARENA_HALF * 2);

            // All Arras.io shapes (Classic, Labyrinth, Variants, Deleted/Legacy, 3D, Seasonal!)
            for (const s of shapes) {
                if (Math.abs(s.x - player.x) > halfW + s.radius || Math.abs(s.y - player.y) > halfH + s.radius) continue;
                ctx.save();
                ctx.translate(s.x, s.y);
                drawShapeEntity(ctx, s.def || s, s.radius, s.angle, worldTime, s.hitFlash, s.turretAngle || 0);
                ctx.restore();

                const showHp = (s.def && s.def.alwaysShowHp) || s.radius >= 120 || s.hp < s.maxHp || (s.damageTaken || 0) > 0;
                if (showHp) {
                    const bw = Math.min(360, Math.max(30, s.radius * 1.9));
                    const by = s.y + s.radius + 10;
                    const barH = s.radius >= 120 ? 12 : 6;
                    ctx.fillStyle = PALETTE.hpBg;
                    ctx.fillRect(s.x - bw / 2, by, bw, barH);
                    ctx.fillStyle = PALETTE.hpFg;
                    ctx.fillRect(s.x - bw / 2 + 1, by + 1, Math.max(0, (bw - 2) * clamp(s.hp / s.maxHp, 0, 1)), barH - 2);
                    if (s.maxHp >= 1e9 || (s.def && s.def.alwaysShowHp)) {
                        ctx.font = '800 12px Ubuntu, system-ui, sans-serif';
                        ctx.textAlign = 'center';
                        ctx.fillStyle = '#1e293b';
                        const maxTxt = s.def && s.def.hpLabel ? s.def.hpLabel : formatBigNum(s.maxHp);
                        const dmgBit = s.damageTaken > 0 ? ` (${formatBigNum(s.damageTaken)} dmg)` : '';
                        ctx.fillText(`${s.def && (s.def.shortName || s.def.name) ? (s.def.shortName || s.def.name) : s.type} · ${maxTxt} HP${dmgBit}`, s.x, by + barH + 14);
                    }
                }
            }

            // Projectiles (bullets, traps, drones, sunchips, swarm, minions, missiles, pillboxes!)
            for (const p of projectiles) {
                if (Math.abs(p.x - player.x) > halfW || Math.abs(p.y - player.y) > halfH) continue;
                const fade = p.life < 90 && p.age > p.life - 0.25 ? clamp((p.life - p.age) / 0.25, 0, 1) : 1;
                ctx.save();
                ctx.globalAlpha = fade;
                ctx.translate(p.x, p.y);
                ctx.rotate(p.angle);
                ctx.fillStyle = p.color;
                ctx.strokeStyle = p.stroke;
                ctx.lineWidth = Math.max(2, p.radius * 0.24);
                ctx.lineJoin = 'round';

                if (p.type === 'trap' || p.type === 'boomerang') {
                    drawTrapShape(ctx, p.radius, 0);
                    ctx.fill(); ctx.stroke();
                } else if (p.type === 'drone' || p.type === 'swarm') {
                    drawPolygon(ctx, p.radius * 1.25, 3, 0);
                    ctx.fill(); ctx.stroke();
                } else if (p.type === 'sunchip') {
                    drawPolygon(ctx, p.radius * 1.15, 4, Math.PI / 4);
                    ctx.fill(); ctx.stroke();
                } else if (p.type === 'minion') {
                    drawBarrel(ctx, { l: 1.5, w: 0.72, aspect: 1, x: 0, y: 0, a: 0 }, p.radius, 0, 2.4);
                    ctx.beginPath(); ctx.arc(0, 0, p.radius, 0, TAU); ctx.fill(); ctx.stroke();
                } else if (p.type === 'pillbox') {
                    drawTrapShape(ctx, p.radius * 1.1, 0); ctx.fill(); ctx.stroke();
                    drawBarrel(ctx, { l: 1.25, w: 0.56, aspect: 1, x: 0, y: 0, a: 0 }, p.radius, 0, 2.2);
                    ctx.beginPath(); ctx.arc(0, 0, p.radius * 0.56, 0, TAU);
                    ctx.fillStyle = PALETTE.barrelFill; ctx.strokeStyle = PALETTE.barrelStroke; ctx.fill(); ctx.stroke();
                } else if (p.type === 'neutron_star') {
                    // Blazing cyan-white pulsar neutron star with twin rotating magnetic jets!
                    ctx.save();
                    const g = ctx.createRadialGradient(0, 0, p.radius * 0.2, 0, 0, p.radius * 2.2);
                    g.addColorStop(0, 'rgba(255,255,255,0.95)');
                    g.addColorStop(0.4, 'rgba(56,189,248,0.85)');
                    g.addColorStop(1, 'rgba(56,189,248,0)');
                    ctx.fillStyle = g;
                    ctx.beginPath(); ctx.arc(0, 0, p.radius * 2.2, 0, TAU); ctx.fill();
                    // Twin pulsar beam jets
                    ctx.fillStyle = 'rgba(186,230,253,0.75)';
                    ctx.beginPath();
                    ctx.moveTo(-p.radius * 0.25, 0); ctx.lineTo(-p.radius * 2.9, -p.radius * 0.42); ctx.lineTo(-p.radius * 2.9, p.radius * 0.42);
                    ctx.closePath(); ctx.fill();
                    ctx.beginPath();
                    ctx.moveTo(p.radius * 0.25, 0); ctx.lineTo(p.radius * 2.9, -p.radius * 0.42); ctx.lineTo(p.radius * 2.9, p.radius * 0.42);
                    ctx.closePath(); ctx.fill();
                    // Dense bright core
                    ctx.beginPath(); ctx.arc(0, 0, p.radius, 0, TAU);
                    ctx.fillStyle = '#e0f2fe'; ctx.strokeStyle = '#0284c7'; ctx.lineWidth = 3;
                    ctx.fill(); ctx.stroke();
                    ctx.restore();
                } else if (p.type === 'black_hole') {
                    // Swirling infinite-damage black hole with glowing accretion disk & lensing ring!
                    const pulse = 1 + Math.sin(worldTime * 8) * 0.06;
                    const g = ctx.createRadialGradient(0, 0, p.radius * 0.65, 0, 0, p.radius * 2.35 * pulse);
                    g.addColorStop(0, '#000000');
                    g.addColorStop(0.42, 'rgba(255,168,68,0.92)');
                    g.addColorStop(0.68, 'rgba(168,85,247,0.58)');
                    g.addColorStop(1, 'rgba(168,85,247,0)');
                    ctx.fillStyle = g;
                    ctx.beginPath(); ctx.arc(0, 0, p.radius * 2.35 * pulse, 0, TAU); ctx.fill();
                    // Swirling accretion arcs
                    ctx.strokeStyle = '#fde047';
                    ctx.lineWidth = 3.5;
                    for (let k = 0; k < 3; k++) {
                        const a0 = k * (TAU / 3);
                        ctx.beginPath(); ctx.arc(0, 0, p.radius * 1.28, a0, a0 + 1.15); ctx.stroke();
                    }
                    // Pitch-black event horizon
                    ctx.beginPath(); ctx.arc(0, 0, p.radius * 0.88, 0, TAU);
                    ctx.fillStyle = '#020105'; ctx.strokeStyle = '#e9d5ff'; ctx.lineWidth = 3;
                    ctx.fill(); ctx.stroke();
                    ctx.font = '900 13px Ubuntu, system-ui, sans-serif';
                    ctx.rotate(-p.angle);
                    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                    ctx.fillStyle = '#f5d0fe';
                    ctx.fillText('∞', 0, 1);
                } else if (p.type === 'chrono_orb') {
                    // Glowing green time-slowing field (2.5x radius!) + emerald orb core
                    const fieldR = p.radius * 2.5;
                    ctx.save();
                    ctx.rotate(-p.angle);
                    ctx.fillStyle = 'rgba(52, 211, 153, 0.14)';
                    ctx.strokeStyle = 'rgba(16, 185, 129, 0.65)';
                    ctx.lineWidth = 2.5;
                    ctx.setLineDash([7, 7]);
                    ctx.beginPath(); ctx.arc(0, 0, fieldR, worldTime * 0.6, worldTime * 0.6 + TAU); ctx.fill(); ctx.stroke();
                    ctx.setLineDash([]);
                    ctx.restore();
                    const g = ctx.createRadialGradient(0, 0, p.radius * 0.15, 0, 0, p.radius * 1.45);
                    g.addColorStop(0, '#d1fae5');
                    g.addColorStop(0.5, '#10b981');
                    g.addColorStop(1, 'rgba(16,185,129,0)');
                    ctx.fillStyle = g;
                    ctx.beginPath(); ctx.arc(0, 0, p.radius * 1.45, 0, TAU); ctx.fill();
                    ctx.fillStyle = '#34d399'; ctx.strokeStyle = '#064e3b'; ctx.lineWidth = 3.5;
                    ctx.beginPath(); ctx.arc(0, 0, p.radius, 0, TAU); ctx.fill(); ctx.stroke();
                    // Tiny clock hands inside orb!
                    ctx.strokeStyle = '#064e3b'; ctx.lineWidth = 2.2;
                    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -p.radius * 0.58);
                    ctx.moveTo(0, 0); ctx.lineTo(Math.cos(worldTime * 0.8) * p.radius * 0.42, Math.sin(worldTime * 0.8) * p.radius * 0.42);
                    ctx.stroke();
                } else if (p.type === 'spiny_star') {
                    // Spinning blue spiny star that shoots 24 mini projectiles (every 15°) in a 360° ring!
                    const g = ctx.createRadialGradient(0, 0, p.radius * 0.2, 0, 0, p.radius * 1.55);
                    g.addColorStop(0, 'rgba(186,230,253,0.95)');
                    g.addColorStop(0.5, 'rgba(56,189,248,0.55)');
                    g.addColorStop(1, 'rgba(56,189,248,0)');
                    ctx.fillStyle = g;
                    ctx.beginPath(); ctx.arc(0, 0, p.radius * 1.55, 0, TAU); ctx.fill();
                    drawStar(ctx, p.radius * 1.25, p.radius * 0.52, 8, 0);
                    ctx.fillStyle = '#38bdf8'; ctx.strokeStyle = '#0c4a6e'; ctx.lineWidth = 4;
                    ctx.fill(); ctx.stroke();
                    ctx.beginPath(); ctx.arc(0, 0, p.radius * 0.36, 0, TAU);
                    ctx.fillStyle = '#e0f2fe'; ctx.fill(); ctx.stroke();
                } else if (p.type === 'reflected_bolt') {
                    // Reflected emerald Sorcerer Mandala spell bolt!
                    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, p.radius * 1.6);
                    g.addColorStop(0, '#d1fae5');
                    g.addColorStop(0.6, '#10b981');
                    g.addColorStop(1, 'rgba(16,185,129,0)');
                    ctx.fillStyle = g;
                    ctx.beginPath(); ctx.arc(0, 0, p.radius * 1.6, 0, TAU); ctx.fill();
                    drawStar(ctx, p.radius, p.radius * 0.45, 4, 0);
                    ctx.fillStyle = '#6ee7b7'; ctx.strokeStyle = '#064e3b'; ctx.lineWidth = 2.4;
                    ctx.fill(); ctx.stroke();
                } else if (p.type === 'oblivion_orb') {
                    // INSANELY HUGE swirling blue & purple Oblivion Abyss orb!
                    const pulse = 1 + Math.sin(worldTime * 4.5) * 0.04;
                    const outer = ctx.createRadialGradient(0, 0, p.radius * 0.15, 0, 0, p.radius * 1.38 * pulse);
                    outer.addColorStop(0.0, 'rgba(15, 23, 42, 0.96)');
                    outer.addColorStop(0.45, 'rgba(37, 99, 235, 0.92)');
                    outer.addColorStop(0.76, 'rgba(168, 85, 247, 0.86)');
                    outer.addColorStop(1.0, 'rgba(168, 85, 247, 0)');
                    ctx.fillStyle = outer;
                    ctx.beginPath(); ctx.arc(0, 0, p.radius * 1.38 * pulse, 0, TAU); ctx.fill();

                    // Main cosmic sphere
                    const core = ctx.createRadialGradient(-p.radius * 0.25, -p.radius * 0.25, p.radius * 0.08, 0, 0, p.radius);
                    core.addColorStop(0.0, '#60a5fa');
                    core.addColorStop(0.42, '#4f46e5');
                    core.addColorStop(0.78, '#7e22ce');
                    core.addColorStop(1.0, '#1e1b4b');
                    ctx.fillStyle = core;
                    ctx.strokeStyle = '#38bdf8';
                    ctx.lineWidth = 6;
                    ctx.beginPath(); ctx.arc(0, 0, p.radius, 0, TAU); ctx.fill(); ctx.stroke();

                    // Swirling energy vortex arcs
                    for (let k = 0; k < 4; k++) {
                        const a0 = k * (TAU / 4);
                        ctx.strokeStyle = k % 2 === 0 ? 'rgba(56,189,248,0.85)' : 'rgba(216,180,254,0.85)';
                        ctx.lineWidth = 5;
                        ctx.beginPath(); ctx.arc(0, 0, p.radius * (0.48 + (k % 2) * 0.24), a0, a0 + 1.25); ctx.stroke();
                    }
                    ctx.rotate(-p.angle);
                    ctx.font = '900 13px Ubuntu, system-ui, sans-serif';
                    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                    ctx.fillStyle = '#e0f2fe';
                    ctx.fillText('44.97 OcD', 0, 0);
                } else if (p.type === 'schrodinger_orb') {
                    if (p.collapsed) {
                        ctx.fillStyle = '#facc15'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
                        ctx.beginPath(); ctx.arc(0, 0, p.radius * 1.15, 0, TAU); ctx.fill(); ctx.stroke();
                    } else {
                        // 4 ghostly overlapping superposition orbs!
                        ctx.globalAlpha = 0.52;
                        for (let g = 0; g < 4; g++) {
                            const a = worldTime * 11 + (g * TAU) / 4;
                            const ox = Math.cos(a) * p.radius * 0.55;
                            const oy = Math.sin(a) * p.radius * 0.55;
                            ctx.fillStyle = g % 2 === 0 ? '#e879f9' : '#38bdf8';
                            ctx.beginPath(); ctx.arc(ox, oy, p.radius * 0.68, 0, TAU); ctx.fill();
                        }
                        ctx.globalAlpha = 1;
                    }
                } else if (p.type === 'rad_snot' || p.type === 'mega_snot') {
                    const isMega = p.type === 'mega_snot';
                    // Light-speed glowing slime streak trail for the big right-click snot blob!
                    if (isMega) {
                        ctx.save();
                        const lg = ctx.createLinearGradient(-p.radius * 4.5, 0, 0, 0);
                        lg.addColorStop(0, 'rgba(163, 230, 53, 0)');
                        lg.addColorStop(1, 'rgba(163, 230, 53, 0.85)');
                        ctx.fillStyle = lg;
                        ctx.fillRect(-p.radius * 4.5, -p.radius * 0.72, p.radius * 4.5, p.radius * 1.44);
                        ctx.restore();
                    }
                    // Radioactive aura glow
                    const g = ctx.createRadialGradient(0, 0, p.radius * 0.1, 0, 0, p.radius * 1.65);
                    g.addColorStop(0, '#ecfccb');
                    g.addColorStop(0.5, '#a3e635');
                    g.addColorStop(1, 'rgba(132, 204, 22, 0)');
                    ctx.fillStyle = g;
                    ctx.beginPath(); ctx.arc(0, 0, p.radius * 1.65, 0, TAU); ctx.fill();
                    // Gooey wobbly round snot bullet
                    ctx.fillStyle = '#84cc16'; ctx.strokeStyle = '#1a2e05'; ctx.lineWidth = isMega ? 4 : 2.6;
                    ctx.beginPath();
                    for (let k = 0; k <= 14; k++) {
                        const a = (k / 14) * TAU;
                        const rr = p.radius * (1 + Math.sin(a * 3 + worldTime * 12) * 0.08);
                        if (k === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
                        else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
                    }
                    ctx.closePath(); ctx.fill(); ctx.stroke();
                    // Glossy slime bubbles inside
                    ctx.fillStyle = '#d9f99d';
                    ctx.beginPath(); ctx.arc(-p.radius * 0.3, -p.radius * 0.28, p.radius * 0.25, 0, TAU); ctx.fill();
                    if (isMega) {
                        ctx.beginPath(); ctx.arc(p.radius * 0.26, p.radius * 0.22, p.radius * 0.18, 0, TAU); ctx.fill();
                        ctx.beginPath(); ctx.arc(p.radius * 0.12, -p.radius * 0.32, p.radius * 0.13, 0, TAU); ctx.fill();
                    }
                } else if (p.type === 'parity_bolt') {
                    ctx.fillStyle = p.color; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.8;
                    ctx.beginPath(); ctx.arc(0, 0, p.radius, 0, TAU); ctx.fill(); ctx.stroke();
                } else if (p.type === 'slice_4d') {
                    // 4D Slice: rotating nested hypercube diamond phasing in & out of 2D reality
                    ctx.globalAlpha = p.phasedIn ? 0.96 : 0.22;
                    ctx.strokeStyle = p.phasedIn ? '#e879f9' : '#38bdf8';
                    ctx.fillStyle = p.phasedIn ? 'rgba(168, 85, 247, 0.72)' : 'rgba(56, 189, 248, 0.12)';
                    ctx.lineWidth = p.phasedIn ? 3.2 : 1.8;
                    const rr = p.radius;
                    ctx.beginPath(); ctx.rect(-rr, -rr, rr * 2, rr * 2); ctx.fill(); ctx.stroke();
                    ctx.rotate(Math.PI / 4);
                    ctx.beginPath(); ctx.rect(-rr * 0.62, -rr * 0.62, rr * 1.24, rr * 1.24); ctx.stroke();
                    ctx.globalAlpha = 1;
                } else if (p.type === 'entangled_bullet') {
                    const g = ctx.createRadialGradient(0, 0, 1, 0, 0, p.radius * 1.8);
                    g.addColorStop(0, '#ffffff');
                    g.addColorStop(0.5, p.color);
                    g.addColorStop(1, 'rgba(34, 211, 238, 0)');
                    ctx.fillStyle = g;
                    ctx.beginPath(); ctx.arc(0, 0, p.radius * 1.8, 0, TAU); ctx.fill();
                    ctx.fillStyle = p.color; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
                    ctx.beginPath(); ctx.arc(0, 0, p.radius, 0, TAU); ctx.fill(); ctx.stroke();
                } else if (p.type === 'virtual_particle') {
                    ctx.fillStyle = p.color; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.4;
                    ctx.beginPath(); ctx.arc(0, 0, p.radius, 0, TAU); ctx.fill(); ctx.stroke();
                } else if (p.type === 'vacuum_bubble') {
                    const pulse = 1 + Math.sin(worldTime * 9) * 0.12;
                    const g = ctx.createRadialGradient(0, 0, 1, 0, 0, p.radius * 1.8 * pulse);
                    g.addColorStop(0, '#0f0728');
                    g.addColorStop(0.65, 'rgba(192, 132, 252, 0.85)');
                    g.addColorStop(1, 'rgba(244, 114, 182, 0)');
                    ctx.fillStyle = g;
                    ctx.beginPath(); ctx.arc(0, 0, p.radius * 1.8 * pulse, 0, TAU); ctx.fill();
                    ctx.strokeStyle = '#f5d0fe'; ctx.lineWidth = 2;
                    ctx.beginPath(); ctx.arc(0, 0, p.radius * pulse, 0, TAU); ctx.stroke();
                } else if (p.type === 'pulsar_shot') {
                    ctx.fillStyle = p.color; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.8;
                    ctx.beginPath(); ctx.ellipse(0, 0, p.radius * 1.6, p.radius * 0.72, 0, 0, TAU); ctx.fill(); ctx.stroke();
                } else if (p.type === 'shockwave') {
                    // Expanding cyan sonic shockwave crescent shooting out of the cannon
                    const t = clamp(p.age / Math.max(0.01, p.life), 0, 1);
                    const curR = p.curR || p.radius;
                    const halfA = p.arcHalf || 0.72;
                    const alpha = t < 0.72 ? 1 : (1 - t) / 0.28;
                    const offX = -curR * 0.65;
                    ctx.globalAlpha = alpha;
                    ctx.lineCap = 'round';
                    // Wide soft outer cyan glow
                    ctx.strokeStyle = 'rgba(34, 211, 238, 0.32)';
                    ctx.lineWidth = Math.max(8, 22 * (1 - 0.35 * t));
                    ctx.beginPath(); ctx.arc(offX, 0, curR, -halfA, halfA); ctx.stroke();
                    // Trailing secondary cyan ripple
                    ctx.strokeStyle = 'rgba(6, 182, 212, 0.55)';
                    ctx.lineWidth = Math.max(3, 6 * (1 - 0.3 * t));
                    ctx.beginPath(); ctx.arc(offX - curR * 0.16, 0, curR * 0.9, -halfA * 0.88, halfA * 0.88); ctx.stroke();
                    // Main electric cyan wave crest
                    ctx.strokeStyle = '#22d3ee';
                    ctx.lineWidth = Math.max(4, 11 * (1 - 0.25 * t));
                    ctx.beginPath(); ctx.arc(offX, 0, curR, -halfA, halfA); ctx.stroke();
                    // Razor-bright white-cyan leading edge
                    ctx.strokeStyle = '#ecfeff';
                    ctx.lineWidth = Math.max(2, 4 * (1 - 0.2 * t));
                    ctx.beginPath(); ctx.arc(offX, 0, curR + 1.5, -halfA * 0.94, halfA * 0.94); ctx.stroke();
                } else if (p.type === 'heal') {
                    ctx.beginPath(); ctx.arc(0, 0, p.radius, 0, TAU); ctx.fill(); ctx.stroke();
                    ctx.fillStyle = '#ffffff';
                    const bar = p.radius * 0.34, len = p.radius * 1.15;
                    ctx.fillRect(-len / 2, -bar / 2, len, bar);
                    ctx.fillRect(-bar / 2, -len / 2, bar, len);
                } else {

                    ctx.beginPath(); ctx.arc(0, 0, p.radius, 0, TAU); ctx.fill(); ctx.stroke();
                }
                ctx.restore();
            }

            // Hawking quantum entanglement tethers between linked bullet pairs
            for (let i = 0; i < projectiles.length; i++) {
                const a = projectiles[i];
                if (a.type !== 'entangled_bullet' || !a.pairId || a.entangledUsed) continue;
                for (let j = i + 1; j < projectiles.length; j++) {
                    const b = projectiles[j];
                    if (b.type === 'entangled_bullet' && b.pairId === a.pairId && !b.entangledUsed) {
                        ctx.save();
                        ctx.strokeStyle = 'rgba(125, 211, 252, 0.82)';
                        ctx.lineWidth = 2.6;
                        ctx.setLineDash([6, 5]);
                        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
                        ctx.setLineDash([]);
                        ctx.restore();
                        break;
                    }
                }
            }

            // Gooey radioactive snot explosion splats
            for (const sp of snotSplats) {
                const t = clamp(sp.age / sp.life, 0, 1);
                const ease = Math.min(1, sp.age * 7);
                ctx.save();
                ctx.globalAlpha = t < 0.55 ? 0.92 : (1 - t) / 0.45 * 0.92;
                ctx.fillStyle = '#a3e635'; ctx.strokeStyle = '#365314'; ctx.lineWidth = 2.5;
                ctx.beginPath(); ctx.arc(sp.x, sp.y, sp.r * ease, 0, TAU); ctx.fill(); ctx.stroke();
                for (const d of sp.drops) {
                    const dx = sp.x + Math.cos(d.a) * d.dist * ease;
                    const dy = sp.y + Math.sin(d.a) * d.dist * ease;
                    ctx.fillStyle = '#84cc16';
                    ctx.beginPath(); ctx.arc(dx, dy, d.sz * (1 - t * 0.3), 0, TAU); ctx.fill(); ctx.stroke();
                }
                ctx.fillStyle = '#ecfccb';
                ctx.beginPath(); ctx.arc(sp.x - sp.r * 0.25, sp.y - sp.r * 0.2, sp.r * 0.26 * ease, 0, TAU); ctx.fill();
                ctx.restore();
            }

            // False Vacuum expanding True Vacuum zones
            for (const vz of vacuumZones) {
                const t = clamp(vz.age / vz.life, 0, 1);
                ctx.save();
                ctx.globalAlpha = (1 - t) * 0.88;
                const vg = ctx.createRadialGradient(vz.x, vz.y, vz.r * 0.1, vz.x, vz.y, vz.r);
                vg.addColorStop(0, 'rgba(9, 4, 24, 0.82)');
                vg.addColorStop(0.75, 'rgba(99, 102, 241, 0.55)');
                vg.addColorStop(1, 'rgba(244, 114, 182, 0.95)');
                ctx.fillStyle = vg;
                ctx.beginPath(); ctx.arc(vz.x, vz.y, vz.r, 0, TAU); ctx.fill();
                ctx.strokeStyle = '#ffffff';
                ctx.lineWidth = 4 * (1 - t) + 1.5;
                ctx.stroke();
                ctx.restore();
            }

            // Kilonova merger shockwave rings
            for (const ef of effects) {
                const t = clamp(ef.age / ef.life, 0, 1);
                const ease = 1 - Math.pow(1 - t, 2.5);
                ctx.save();
                ctx.globalAlpha = 1 - t;
                ctx.strokeStyle = ef.color;
                ctx.lineWidth = 10 * (1 - t) + 2;
                ctx.beginPath(); ctx.arc(ef.x, ef.y, ef.rMax * ease, 0, TAU); ctx.stroke();
                ctx.strokeStyle = '#ffffff';
                ctx.lineWidth = 5 * (1 - t);
                ctx.beginPath(); ctx.arc(ef.x, ef.y, ef.rMax * ease * 0.68, 0, TAU); ctx.stroke();
                ctx.restore();
            }

            // Void Destroyer colossal piercing cyan laser beam!
            if (tankDef.voidBeam && player.voidBeamActive) {
                const pr = player.baseRadius * (tankDef.bodyScale ?? 1);
                const dirX = Math.cos(player.angle), dirY = Math.sin(player.angle);
                const sx = player.x + dirX * (pr * 2.95);
                const sy = player.y + dirY * (pr * 2.95);
                const beamLen = ARENA_HALF * 2.6;
                const beamW = pr * 1.84;
                ctx.save();
                ctx.translate(sx, sy);
                ctx.rotate(player.angle);
                const flicker = 1 + Math.sin(worldTime * 42) * 0.08;
                // Outer electric cyan glow sheath
                ctx.fillStyle = 'rgba(34, 211, 238, 0.32)';
                ctx.fillRect(0, -beamW * 0.85 * flicker, beamLen, beamW * 1.7 * flicker);
                // Main piercing cyan beam
                ctx.fillStyle = 'rgba(6, 182, 212, 0.88)';
                ctx.fillRect(0, -beamW * 0.5 * flicker, beamLen, beamW * flicker);
                // Incandescent white-cyan inner core
                ctx.fillStyle = '#e0f2fe';
                ctx.fillRect(0, -beamW * 0.24 * flicker, beamLen, beamW * 0.48 * flicker);
                // Blazing muzzle flare
                const mg = ctx.createRadialGradient(0, 0, 4, 0, 0, beamW * 1.15);
                mg.addColorStop(0, '#ffffff');
                mg.addColorStop(0.45, '#22d3ee');
                mg.addColorStop(1, 'rgba(34,211,238,0)');
                ctx.fillStyle = mg;
                ctx.beginPath(); ctx.arc(0, 0, beamW * 1.15, 0, TAU); ctx.fill();
                ctx.restore();
            }

            // Player Tank! (Morphs Chrono Star's 3 cannons into 1 large merged blue cannon on every 3rd shot!)
            ctx.save();
            ctx.translate(player.x, player.y);
            const isMergedView = tankDef.chronoCycle && (player.chronoMergeFlash > 0.1 || (player.chronoShots % 3) === 2);
            const drawDef = player.hitFlash > 0
                ? { ...tankDef, color: '#ff4d4d', stroke: '#991b1b' }
                : isMergedView
                ? { ...tankDef, color: '#0284c7', stroke: '#0c4a6e', guns: [{ l: 2.18, w: 1.38, aspect: 1.15, x: 0, y: 0, a: 0 }] }
                : tankDef;
            drawTank(ctx, drawDef, {
                radius: player.baseRadius,
                angle: player.angle,
                recoils: isMergedView ? [player.chronoMergeFlash * 0.9] : player.gunRecoils,
                turretAngles: player.turretAngles,
                bodySpin: player.bodySpin,
                alpha: player.alpha,
                strokeWidth: 4.5,
            });
            ctx.restore();

            // Oblivion Abyss live 10-second charging orb & egg-suction vortex visual!
            if (tankDef.chargeDuration && player.chargeTime > 0.02) {
                const pr = player.baseRadius * (tankDef.bodyScale ?? 1);
                const frac = clamp(player.chargeTime / tankDef.chargeDuration, 0, 1);
                const ox = player.x + Math.cos(player.angle) * (pr * 2.1);
                const oy = player.y + Math.sin(player.angle) * (pr * 2.1);
                const orbR = 12 + frac * 128;

                // Growing blue/purple abyss orb in front of cannon
                ctx.save();
                const cg = ctx.createRadialGradient(ox, oy, 2, ox, oy, orbR * 1.25);
                cg.addColorStop(0, '#60a5fa');
                cg.addColorStop(0.5, '#6d28d9');
                cg.addColorStop(1, 'rgba(168,85,247,0)');
                ctx.fillStyle = cg;
                ctx.beginPath(); ctx.arc(ox, oy, orbR * 1.25, 0, TAU); ctx.fill();
                ctx.strokeStyle = '#38bdf8';
                ctx.lineWidth = 3;
                ctx.beginPath(); ctx.arc(ox, oy, orbR * 0.78, worldTime * 3, worldTime * 3 + Math.PI * 1.4); ctx.stroke();

                // Clean charge bar above tank
                const bw = 120;
                const by = player.y - pr - 26;
                ctx.fillStyle = 'rgba(15,23,42,0.75)';
                ctx.fillRect(player.x - bw / 2, by, bw, 10);
                const bg = ctx.createLinearGradient(player.x - bw / 2, 0, player.x + bw / 2, 0);
                bg.addColorStop(0, '#38bdf8'); bg.addColorStop(1, '#a855f7');
                ctx.fillStyle = bg;
                ctx.fillRect(player.x - bw / 2 + 1, by + 1, (bw - 2) * frac, 8);
                ctx.font = '800 11px Ubuntu, system-ui, sans-serif';
                ctx.textAlign = 'center';
                ctx.fillStyle = '#1e1b4b';
                const eggBit = player.eggsAbsorbed > 0 ? ` · ${player.eggsAbsorbed} egg${player.eggsAbsorbed === 1 ? '' : 's'}` : '';
                ctx.fillText(`Charging ${player.chargeTime.toFixed(1)}s / 10.0s${eggBit}`, player.x, by - 5);
                ctx.restore();
            }

            // String Weaver shimmering Cosmic String tether
            if (tankDef.stringWeaver && player.stringTargetId !== null) {
                const tgt = shapes.find((s) => s.id === player.stringTargetId);
                if (tgt) {
                    const dist = Math.hypot(tgt.x - player.x, tgt.y - player.y);
                    const modeCol = dist < 240 ? '#e879f9' : (dist < 520 ? '#22d3ee' : '#fbbf24');
                    const amp = dist < 240 ? 12 : 20;
                    const dx = tgt.x - player.x, dy = tgt.y - player.y;
                    const nx = -dy / Math.max(1, dist), ny = dx / Math.max(1, dist);
                    ctx.save();
                    ctx.strokeStyle = modeCol;
                    ctx.lineWidth = 5;
                    ctx.beginPath();
                    for (let s = 0; s <= 18; s++) {
                        const f = s / 18;
                        const wave = Math.sin(f * Math.PI) * Math.sin(f * (dist < 240 ? 22 : 10) + worldTime * 34) * amp;
                        const px = player.x + dx * f + nx * wave;
                        const py = player.y + dy * f + ny * wave;
                        if (s === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
                    }
                    ctx.stroke();
                    ctx.strokeStyle = '#ffffff';
                    ctx.lineWidth = 1.8;
                    ctx.stroke();
                    ctx.restore();
                }
            }

            // Pulsar dual relativistic gamma-ray lighthouse beams + heavy magnetic field rings!
            if (tankDef.pulsarTank) {
                const pr = player.baseRadius * (tankDef.bodyScale ?? 1);
                ctx.save();
                ctx.translate(player.x, player.y);
                ctx.rotate(player.pulsarAngle);
                ctx.strokeStyle = 'rgba(125, 211, 252, 0.52)';
                ctx.lineWidth = 3;
                ctx.beginPath(); ctx.ellipse(0, 0, pr * 2.2, pr * 0.8, 0.45, 0, TAU); ctx.stroke();
                ctx.strokeStyle = 'rgba(232, 121, 249, 0.52)';
                ctx.beginPath(); ctx.ellipse(0, 0, pr * 2.2, pr * 0.8, -0.45, 0, TAU); ctx.stroke();
                if (player.pulsarBeam) {
                    const L = ARENA_HALF * 2.4;
                    ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
                    ctx.fillRect(-L, -pr * 0.9, L * 2, pr * 1.8);
                    ctx.fillStyle = 'rgba(232, 121, 249, 0.72)';
                    ctx.fillRect(-L, -pr * 0.45, L * 2, pr * 0.9);
                    ctx.fillStyle = '#ffffff';
                    ctx.fillRect(-L, -pr * 0.16, L * 2, pr * 0.32);
                }
                ctx.restore();
            }

            // Dyson Swarm orbital collector rings + Nicoll-Dyson Solar Flare Laser!
            if (tankDef.dysonSwarm) {
                const pr = player.baseRadius * (tankDef.bodyScale ?? 1);
                if (player.dysonLaserTimer > 0) {
                    const f = player.dysonLaserTimer / 0.75;
                    const beamW = pr * (0.65 + player.dysonLaserPower * 0.14);
                    const L = ARENA_HALF * 2.4;
                    ctx.save();
                    ctx.translate(player.x, player.y);
                    ctx.rotate(player.dysonLaserAngle);
                    ctx.globalAlpha = Math.min(1, f * 1.5);
                    ctx.fillStyle = 'rgba(250, 204, 21, 0.38)';
                    ctx.fillRect(0, -beamW * 1.2, L, beamW * 2.4);
                    ctx.fillStyle = 'rgba(249, 115, 22, 0.82)';
                    ctx.fillRect(0, -beamW * 0.65, L, beamW * 1.3);
                    ctx.fillStyle = '#fefce8';
                    ctx.fillRect(0, -beamW * 0.25, L, beamW * 0.5);
                    ctx.restore();
                }
                const nCol = player.dysonCount;
                for (let c = 0; c < nCol; c++) {
                    const ring = c < 6 ? 0 : (c < 12 ? 1 : 2);
                    const countInRing = ring === 0 ? Math.min(6, nCol) : (ring === 1 ? Math.min(6, nCol - 6) : nCol - 12);
                    const idxInRing = c - ring * 6;
                    const orbR = pr * (2.15 + ring * 1.15);
                    const ang = worldTime * (1.7 - ring * 0.35) * (ring % 2 === 0 ? 1 : -1) + (idxInRing * TAU) / Math.max(1, countInRing);
                    const cx = player.x + Math.cos(ang) * orbR;
                    const cy = player.y + Math.sin(ang) * orbR;
                    ctx.save();
                    ctx.translate(cx, cy);
                    ctx.rotate(ang);
                    ctx.fillStyle = '#facc15'; ctx.strokeStyle = '#7c2d12'; ctx.lineWidth = 2.5;
                    drawPolygon(ctx, 11, 6, 0); ctx.fill(); ctx.stroke();
                    ctx.restore();
                }
            }

            // Tesseract Hyper-Shift inside-out glowing shield aura!
            if (tankDef.tesseractTank && player.hyperShiftTimer > 0) {
                const pr = player.baseRadius * (tankDef.bodyScale ?? 1);
                ctx.save();
                ctx.translate(player.x, player.y);
                ctx.rotate(-worldTime * 3.2);
                ctx.strokeStyle = '#34d399';
                ctx.fillStyle = 'rgba(52, 211, 153, 0.2)';
                ctx.lineWidth = 3.5;
                ctx.beginPath(); ctx.rect(-pr * 1.4, -pr * 1.4, pr * 2.8, pr * 2.8); ctx.fill(); ctx.stroke();
                ctx.rotate(Math.PI / 4);
                ctx.strokeStyle = '#22d3ee';
                ctx.beginPath(); ctx.rect(-pr * 1.1, -pr * 1.1, pr * 2.2, pr * 2.2); ctx.stroke();
                ctx.restore();
            }

            // Boltzmann Brain floating glitching barrels + Spontaneous Fluctuation ring!
            if (tankDef.boltzmannBrain) {
                const pr = player.baseRadius * (tankDef.bodyScale ?? 1);
                for (let b = 0; b < 3; b++) {
                    const a = worldTime * (1.8 + b * 0.4) + (b * TAU) / 3;
                    const ox = player.x + Math.cos(a) * pr * 1.65;
                    const oy = player.y + Math.sin(a) * pr * 1.65;
                    ctx.save();
                    ctx.translate(ox, oy);
                    ctx.rotate(a + Math.sin(worldTime * 9 + b) * 0.6);
                    ctx.fillStyle = (Math.floor(worldTime * 10 + b) % 2 === 0) ? '#e879f9' : '#38bdf8';
                    ctx.strokeStyle = '#1e1b4b'; ctx.lineWidth = 2;
                    ctx.fillRect(-10, -5, 20, 10); ctx.strokeRect(-10, -5, 20, 10);
                    ctx.restore();
                }
                if (player.boltzFluctTimer > 0) {
                    const labels = ['GLITCH: REVERSE BOLTS', 'GLITCH: SHAPE REPULSION', 'GLITCH: FORWARD RECOIL'];
                    ctx.save();
                    ctx.strokeStyle = 'rgba(232, 121, 249, 0.72)'; ctx.lineWidth = 3;
                    ctx.setLineDash([10, 8]);
                    ctx.beginPath(); ctx.arc(player.x, player.y, 320, worldTime * 2, worldTime * 2 + TAU); ctx.stroke();
                    ctx.setLineDash([]);
                    ctx.font = '800 12px Ubuntu, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#4a044e';
                    ctx.fillText(labels[player.boltzFluctMode], player.x, player.y - pr - 20);
                    ctx.restore();
                }
            }

            // Alcubierre Warp curved distortion bubble!
            if (tankDef.alcubierreWarp) {
                const pr = player.baseRadius * (tankDef.bodyScale ?? 1);
                ctx.save();
                ctx.translate(player.x, player.y);
                ctx.rotate(player.angle);
                ctx.strokeStyle = `rgba(56, 189, 248, ${0.35 + player.warpTension * 0.55})`;
                ctx.lineWidth = 3 + player.warpTension * 4;
                ctx.beginPath(); ctx.ellipse(0, 0, pr * 2.1, pr * 1.45, 0, 0, TAU); ctx.stroke();
                if (player.warpTension > 0.1) {
                    ctx.strokeStyle = '#ffffff';
                    ctx.lineWidth = 3 * player.warpTension;
                    ctx.beginPath(); ctx.arc(pr * 0.9, 0, pr * 1.25, -0.75, 0.75); ctx.stroke();
                }
                ctx.restore();
            }

            // Klein-Gordon twisted cyan/magenta figure-eight parity halo!
            if (tankDef.kleinGordon) {
                const pr = player.baseRadius * (tankDef.bodyScale ?? 1);
                ctx.save();
                ctx.translate(player.x, player.y);
                ctx.rotate(player.angle);
                ctx.strokeStyle = '#22d3ee'; ctx.lineWidth = 3;
                ctx.beginPath(); ctx.ellipse(pr * 0.55, 0, pr * 0.85, pr * 0.42, 0.35, 0, TAU); ctx.stroke();
                ctx.strokeStyle = '#f472b6';
                ctx.beginPath(); ctx.ellipse(-pr * 0.55, 0, pr * 0.85, pr * 0.42, -0.35, 0, TAU); ctx.stroke();
                ctx.restore();
            }

            // Hulk Snot: radioactive green aura + muscular Hulk arm cannons with clenched fists!
            if (tankDef.hulkSnot) {
                const pr = player.baseRadius * (tankDef.bodyScale ?? 1);
                const pulse = 1 + Math.sin(worldTime * 5.2) * 0.08;
                ctx.save();
                ctx.translate(player.x, player.y);
                // Glowing radioactive aura + trefoil-ish radiation arcs
                const ag = ctx.createRadialGradient(0, 0, pr * 0.5, 0, 0, pr * 2.15 * pulse);
                ag.addColorStop(0, 'rgba(163, 230, 53, 0.55)');
                ag.addColorStop(0.55, 'rgba(132, 204, 22, 0.28)');
                ag.addColorStop(1, 'rgba(132, 204, 22, 0)');
                ctx.fillStyle = ag;
                ctx.beginPath(); ctx.arc(0, 0, pr * 2.15 * pulse, 0, TAU); ctx.fill();
                ctx.strokeStyle = 'rgba(190, 242, 100, 0.72)';
                ctx.lineWidth = 3.5;
                for (let k = 0; k < 3; k++) {
                    const a0 = worldTime * 1.4 + (k * TAU) / 3;
                    ctx.beginPath(); ctx.arc(0, 0, pr * 1.55, a0, a0 + 1.05); ctx.stroke();
                }
                // Two muscular green Hulk arms flanking the tank with punching fists!
                ctx.rotate(player.angle);
                for (let side = -1; side <= 1; side += 2) {
                    const idx = side < 0 ? 0 : 1;
                    const rec = (player.gunRecoils[idx] || 0) * pr * 0.42;
                    const ay = side * pr * 0.72;
                    // Bulging bicep
                    ctx.fillStyle = '#65a30d'; ctx.strokeStyle = '#1a2e05'; ctx.lineWidth = 3.8;
                    ctx.beginPath(); ctx.ellipse(pr * 0.45 - rec * 0.5, ay, pr * 0.56, pr * 0.36, side * 0.14, 0, TAU); ctx.fill(); ctx.stroke();
                    // Thick forearm
                    ctx.fillStyle = '#84cc16';
                    ctx.beginPath(); ctx.ellipse(pr * 1.15 - rec, ay, pr * 0.62, pr * 0.38, 0, 0, TAU); ctx.fill(); ctx.stroke();
                    // Big clenched Hulk fist + knuckles
                    ctx.fillStyle = '#a3e635';
                    ctx.beginPath(); ctx.arc(pr * 1.78 - rec, ay, pr * 0.4, 0, TAU); ctx.fill(); ctx.stroke();
                    ctx.fillStyle = '#1a2e05';
                    for (let kn = -1; kn <= 1; kn++) {
                        ctx.beginPath(); ctx.arc(pr * 1.98 - rec, ay + kn * pr * 0.16, pr * 0.06, 0, TAU); ctx.fill();
                    }
                }
                ctx.restore();
            }

            // Penrose Triangle drop buff indicator: 10s wall/intangible piercing bullets!
            if (player.pierceTimer > 0) {
                const pr = player.baseRadius * (tankDef.bodyScale ?? 1);
                ctx.save();
                ctx.strokeStyle = '#fde047'; ctx.lineWidth = 3;
                ctx.beginPath(); ctx.arc(player.x, player.y, pr * 1.45, 0, TAU); ctx.stroke();
                ctx.font = '800 11px Ubuntu, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#713f12';
                ctx.fillText(`PIERCE ${player.pierceTimer.toFixed(1)}s`, player.x, player.y - pr - 20);
                ctx.restore();
            }

            // Void Destroyer helpful activation hint when clicking non-void targets
            if (tankDef.voidBeam && !player.voidBeamActive && player.voidBeamHint > 0) {
                const pr = player.baseRadius * (tankDef.bodyScale ?? 1);
                ctx.save();
                ctx.globalAlpha = Math.min(1, player.voidBeamHint);
                ctx.font = '800 12px Ubuntu, system-ui, sans-serif';
                ctx.textAlign = 'center';
                ctx.fillStyle = '#0f172a';
                ctx.fillText('Click directly on a Void Singularity to fire the Void Beam! ([G] → Deleted)', player.x, player.y - pr - 18);
                ctx.restore();
            }

            // Player healthbar when damaged
            if (player.hp < player.maxHp) {
                const pr = player.baseRadius * (tankDef.bodyScale ?? 1);
                const bw = Math.max(48, pr * 2.1);
                const by = player.y + pr + 14;
                ctx.fillStyle = PALETTE.hpBg;
                ctx.fillRect(player.x - bw / 2, by, bw, 7);
                ctx.fillStyle = '#85e37d';
                ctx.fillRect(player.x - bw / 2 + 1, by + 1, Math.max(0, (bw - 2) * clamp(player.hp / player.maxHp, 0, 1)), 5);
            }

            ctx.restore();

            // Draw translucent floating mobile twin-stick joysticks in screen space!
            const drawStick = (st, color) => {
                if (st.id === null) return;
                const maxR = 54;
                const dx = st.x - st.ox, dy = st.y - st.oy;
                const d = Math.hypot(dx, dy);
                const kx = d > maxR ? st.ox + (dx / d) * maxR : st.x;
                const ky = d > maxR ? st.oy + (dy / d) * maxR : st.y;
                ctx.save();
                ctx.fillStyle = 'rgba(30, 41, 59, 0.22)';
                ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
                ctx.lineWidth = 3;
                ctx.beginPath(); ctx.arc(st.ox, st.oy, maxR, 0, TAU); ctx.fill(); ctx.stroke();
                ctx.fillStyle = color;
                ctx.beginPath(); ctx.arc(kx, ky, 24, 0, TAU); ctx.fill(); ctx.stroke();
                ctx.restore();
            };
            drawStick(moveTouch, 'rgba(60, 164, 203, 0.65)');
            drawStick(aimTouch, 'rgba(244, 63, 94, 0.65)');
        }

        let rafId = null;
        function loop(now) {
            const dt = Math.min(0.05, (now - lastTs) / 1000);
            lastTs = now;
            update(dt);
            drawWorld();
            rafId = requestAnimationFrame(loop);
        }
        rafId = requestAnimationFrame(loop);

        return {
            setTank,
            getTank: () => tankDef,
            spawnShapeById,
            spawnShapeWave,
            toggleAutoFire() { autoFire = !autoFire; if (onStateChange) onStateChange(getHudState()); },
            toggleAutoSpin() { autoSpin = !autoSpin; if (onStateChange) onStateChange(getHudState()); },
            toggleKnockback() { bulletKnockback = !bulletKnockback; if (onStateChange) onStateChange(getHudState()); },
            toggleTakeDamage() { playerTakesDamage = !playerTakesDamage; if (onStateChange) onStateChange(getHudState()); },
            setTouchRepel(v) { touchRepel = !!v; if (onStateChange) onStateChange(getHudState()); },
            getState: getHudState,
        };
    }

    return {
        PALETTE,
        formatBigNum,
        drawTank,
        drawTankThumbnail,
        drawShapeEntity,
        drawShapeThumbnail,
        createEngine,
    };
})();
