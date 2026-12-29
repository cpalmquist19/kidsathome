// Mathematical Geometry, Topology, Minimal Surfaces, Knots, 4D Polytopes,
// and 18 Real ODE/Map Strange Attractors for Ultimate Infinitly Stupid Arras.io.
// Expensive curves and attractors are cached onto offscreen canvases so 60 FPS stays smooth.

window.ARRAS_GEOMETRY = (() => {
    const TAU = Math.PI * 2;
    const cache = new Map();

    // Rotate 3D point (x, y, z) for clean iconic viewing angle
    function rot(x, y, z, rx, ry) {
        const cy = Math.cos(ry), sy = Math.sin(ry);
        const x1 = x * cy + z * sy;
        const z1 = -x * sy + z * cy;
        const cx = Math.cos(rx), sx = Math.sin(rx);
        const y2 = y * cx - z1 * sx;
        const z2 = y * sx + z1 * cx;
        return [x1, y2, z2];
    }

    function drawPointsOnCanvas(pts, size, colorA, colorB, lineWidth = 2.0, dotsOnly = false) {
        const c = document.createElement('canvas');
        c.width = c.height = size;
        const ctx = c.getContext('2d');
        if (!pts.length) return c;

        let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
        for (const p of pts) {
            if (!isFinite(p[0]) || !isFinite(p[1])) continue;
            if (p[0] < minX) minX = p[0];
            if (p[0] > maxX) maxX = p[0];
            if (p[1] < minY) minY = p[1];
            if (p[1] > maxY) maxY = p[1];
        }
        const span = Math.max(maxX - minX, maxY - minY, 1e-6);
        const cx = (minX + maxX) * 0.5;
        const cy = (minY + maxY) * 0.5;
        const scale = (size * 0.82) / span;
        const off = size * 0.5;

        // Subtle dark circular backdrop so thin glowing attractors pop on the grey grid
        const bg = ctx.createRadialGradient(off, off, size * 0.08, off, off, size * 0.46);
        bg.addColorStop(0, 'rgba(15, 23, 42, 0.82)');
        bg.addColorStop(0.76, 'rgba(15, 23, 42, 0.48)');
        bg.addColorStop(1, 'rgba(15, 23, 42, 0)');
        ctx.fillStyle = bg;
        ctx.beginPath(); ctx.arc(off, off, size * 0.46, 0, TAU); ctx.fill();

        const grad = ctx.createLinearGradient(size * 0.1, size * 0.1, size * 0.9, size * 0.9);
        grad.addColorStop(0, colorA);
        grad.addColorStop(1, colorB);

        if (dotsOnly) {
            ctx.fillStyle = colorA;
            ctx.globalAlpha = 0.34;
            for (let i = 0; i < pts.length; i++) {
                const px = off + (pts[i][0] - cx) * scale;
                const py = off + (pts[i][1] - cy) * scale;
                ctx.fillStyle = (i & 1) ? colorA : colorB;
                ctx.fillRect(px, py, 1.35, 1.35);
            }
            ctx.globalAlpha = 1;
        } else {
            ctx.strokeStyle = grad;
            ctx.lineJoin = 'round';
            ctx.lineCap = 'round';
            ctx.globalAlpha = 0.25;
            ctx.lineWidth = lineWidth * 2.8;
            ctx.beginPath();
            for (let i = 0; i < pts.length; i++) {
                const px = off + (pts[i][0] - cx) * scale;
                const py = off + (pts[i][1] - cy) * scale;
                if (i === 0) ctx.moveTo(px, py);
                else ctx.lineTo(px, py);
            }
            ctx.stroke();

            ctx.globalAlpha = 0.92;
            ctx.lineWidth = lineWidth;
            ctx.stroke();
            ctx.globalAlpha = 1;
        }
        return c;
    }

    // RK4 integrator for 3D ODE attractors
    function integrate(deriv, x0, y0, z0, dt, warmup, steps, rx, ry, stride = 1) {
        let x = x0, y = y0, z = z0;
        const pts = [];
        const step = () => {
            const k1 = deriv(x, y, z);
            const k2 = deriv(x + k1[0] * dt * 0.5, y + k1[1] * dt * 0.5, z + k1[2] * dt * 0.5);
            const k3 = deriv(x + k2[0] * dt * 0.5, y + k2[1] * dt * 0.5, z + k2[2] * dt * 0.5);
            const k4 = deriv(x + k3[0] * dt, y + k3[1] * dt, z + k3[2] * dt);
            const nx = x + (dt / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]);
            const ny = y + (dt / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]);
            const nz = z + (dt / 6) * (k1[2] + 2 * k2[2] + 2 * k3[2] + k4[2]);
            if (isFinite(nx) && isFinite(ny) && isFinite(nz) && Math.abs(nx) < 1e4 && Math.abs(ny) < 1e4 && Math.abs(nz) < 1e4) {
                x = nx; y = ny; z = nz;
                return true;
            }
            return false;
        };
        for (let i = 0; i < warmup; i++) if (!step()) break;
        for (let i = 0; i < steps; i++) {
            if (!step()) break;
            if (i % stride === 0) pts.push(rot(x, y, z, rx, ry));
        }
        return pts;
    }

    function iterateMap2D(fn, x0, y0, warmup, steps) {
        let x = x0, y = y0;
        const pts = [];
        for (let i = 0; i < warmup; i++) [x, y] = fn(x, y);
        for (let i = 0; i < steps; i++) {
            [x, y] = fn(x, y);
            if (isFinite(x) && isFinite(y)) pts.push([x, y, 0]);
        }
        return pts;
    }

    const ATTRACTOR_SPECS = {
        attr_lorenz: {
            c1: '#38bdf8', c2: '#f472b6', lw: 1.5,
            gen: () => integrate((x, y, z) => [10 * (y - x), x * (28 - z) - y, x * y - (8 / 3) * z], 0.1, 0, 0, 0.008, 400, 4200, 1.55, 0.05, 2),
        },
        attr_rossler: {
            c1: '#fbbf24', c2: '#ef4444', lw: 1.45,
            gen: () => integrate((x, y, z) => [-y - z, x + 0.2 * y, 0.2 + z * (x - 5.7)], 0.1, 0, 0, 0.03, 500, 4600, 0.85, 0.2, 2),
        },
        attr_aizawa: {
            c1: '#22d3ee', c2: '#a855f7', lw: 1.35,
            gen: () => integrate((x, y, z) => [
                (z - 0.7) * x - 3.5 * y,
                3.5 * x + (z - 0.7) * y,
                0.6 + 0.95 * z - (z * z * z) / 3 - (x * x + y * y) * (1 + 0.25 * z) + 0.1 * z * x * x * x,
            ], 0.1, 0, 0, 0.015, 500, 5200, 1.15, 0.35, 2),
        },
        attr_thomas: {
            c1: '#34d399', c2: '#38bdf8', lw: 1.45,
            gen: () => integrate((x, y, z) => [Math.sin(y) - 0.208186 * x, Math.sin(z) - 0.208186 * y, Math.sin(x) - 0.208186 * z], 1.1, 1.1, -0.01, 0.08, 400, 5600, 0.65, 0.75, 2),
        },
        attr_halvorsen: {
            c1: '#f43f5e', c2: '#fde047', lw: 1.35,
            gen: () => integrate((x, y, z) => [
                -1.4 * x - 4 * y - 4 * z - y * y,
                -1.4 * y - 4 * z - 4 * x - z * z,
                -1.4 * z - 4 * x - 4 * y - x * x,
            ], -1.48, -1.51, 2.04, 0.005, 400, 4800, 0.7, 0.78, 2),
        },
        attr_chen: {
            c1: '#a78bfa', c2: '#22d3ee', lw: 1.4,
            gen: () => integrate((x, y, z) => [35 * (y - x), -7 * x - x * z + 28 * y, x * y - 3 * z], -0.1, 0.5, -0.6, 0.003, 500, 5200, 0.35, 0.35, 2),
        },
        attr_dadras: {
            c1: '#fb923c', c2: '#ec4899', lw: 1.3,
            gen: () => integrate((x, y, z) => [
                y - 3 * x + 2.7 * y * z,
                1.7 * y - x * z + z,
                2 * x * y - 9 * z,
            ], 1.1, 2.1, -2.0, 0.006, 400, 4800, 0.6, 0.4, 2),
        },
        attr_sprott: {
            c1: '#4ade80', c2: '#facc15', lw: 1.45,
            gen: () => integrate((x, y, z) => [y * z, x - y, 1 - x * y], 0.63, 0.47, -0.54, 0.025, 600, 5400, 0.75, 0.55, 2),
        },
        attr_four_wing: {
            c1: '#60a5fa', c2: '#34d399', lw: 1.35,
            gen: () => integrate((x, y, z) => [0.2 * x + y * z, 0.01 * x - 0.4 * y - x * z, -z - x * y], 1.3, -0.18, 0.01, 0.04, 600, 5200, 0.5, 0.4, 2),
        },
        attr_rabinovich: {
            c1: '#e879f9', c2: '#38bdf8', lw: 1.35,
            gen: () => integrate((x, y, z) => [
                y * (z - 1 + x * x) + 0.1 * x,
                x * (3 * z + 1 - x * x) + 0.1 * y,
                -2 * z * (0.14 + x * y),
            ], -1, 0, 0.5, 0.01, 600, 5000, 0.9, 0.3, 2),
        },
        attr_burke_shaw: {
            c1: '#fb7185', c2: '#fb923c', lw: 1.35,
            gen: () => integrate((x, y, z) => [-10 * (x + y), -y - 10 * x * z, 10 * x * y + 4.272], 1, 0, 0, 0.008, 400, 4800, 0.75, 0.35, 2),
        },
        attr_arneodo: {
            c1: '#facc15', c2: '#4ade80', lw: 1.45,
            gen: () => integrate((x, y, z) => [y, z, 5.5 * x - 3.5 * y - z - x * x * x], -0.2, 0.5, 0.2, 0.015, 500, 5200, 0.5, 0.3, 2),
        },
        attr_lu_chen: {
            c1: '#2dd4bf', c2: '#818cf8', lw: 1.4,
            gen: () => integrate((x, y, z) => [36 * (y - x), -15 * x - x * z + 20 * y, x * y - 3 * z], 0.1, 0.3, -0.6, 0.003, 500, 4800, 0.4, 0.35, 2),
        },
        attr_qi_chen: {
            c1: '#f472b6', c2: '#fde047', lw: 1.3,
            gen: () => integrate((x, y, z) => [38 * (y - x) + y * z, 80 * x + y - x * z, x * y - 8 / 3 * z], 0.1, 0.1, 0.1, 0.002, 500, 4800, 0.45, 0.3, 2),
        },
        attr_shimizu: {
            c1: '#93c5fd', c2: '#c084fc', lw: 1.45,
            gen: () => integrate((x, y, z) => [y, x - 0.75 * y - x * z, -0.45 * z + x * x], 0.1, 0.2, 0.1, 0.025, 500, 5200, 0.55, 0.3, 2),
        },
        attr_tsucs2: {
            c1: '#fb923c', c2: '#22d3ee', lw: 1.35,
            gen: () => integrate((x, y, z) => [40 * (y - x) + 0.16 * x * z, 55 * x - x * z + 20 * y, 1.833 * z + x * y - 0.65 * x * x], 0.1, 0, 0.1, 0.0015, 400, 4600, 0.35, 0.3, 2),
        },
        attr_dejong: {
            c1: '#38bdf8', c2: '#a855f7', dotsOnly: true,
            gen: () => iterateMap2D((x, y) => [Math.sin(1.4 * y) - Math.cos(1.6 * x), Math.sin(1.0 * x) - Math.cos(1.7 * y)], 0.1, 0.1, 100, 9000),
        },
        attr_clifford: {
            c1: '#34d399', c2: '#f472b6', dotsOnly: true,
            gen: () => iterateMap2D((x, y) => [Math.sin(-1.4 * y) + 1.0 * Math.cos(-1.4 * x), Math.sin(1.6 * x) + 0.7 * Math.cos(1.6 * y)], 0.1, 0.1, 100, 9000),
        },
    };

    function getAttractorCanvas(kind) {
        if (cache.has(kind)) return cache.get(kind);
        const spec = ATTRACTOR_SPECS[kind];
        if (!spec) return null;
        const c = drawPointsOnCanvas(spec.gen(), 220, spec.c1, spec.c2, spec.lw || 1.4, !!spec.dotsOnly);
        cache.set(kind, c);
        return c;
    }

    // Helper: draw a 3D projected closed curve with depth-sorted glow segments
    function drawRibbon3D(ctx, pts, r, strokeMain, strokeHi, lw) {
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.strokeStyle = strokeMain;
        ctx.lineWidth = lw;
        ctx.beginPath();
        for (let i = 0; i < pts.length; i++) {
            const px = pts[i][0] * r, py = pts[i][1] * r;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();

        ctx.strokeStyle = strokeHi;
        ctx.lineWidth = Math.max(1.2, lw * 0.42);
        ctx.stroke();
        ctx.restore();
    }

    function drawParametricMesh(ctx, r, uSteps, vSteps, ptFn, stroke, fillA, fillB, sw) {
        const quads = [];
        for (let iu = 0; iu < uSteps; iu++) {
            const u0 = iu / uSteps, u1 = (iu + 1) / uSteps;
            for (let iv = 0; iv < vSteps; iv++) {
                const v0 = iv / vSteps, v1 = (iv + 1) / vSteps;
                const p00 = ptFn(u0, v0), p10 = ptFn(u1, v0), p11 = ptFn(u1, v1), p01 = ptFn(u0, v1);
                const zAvg = (p00[2] + p10[2] + p11[2] + p01[2]) * 0.25;
                quads.push({ p: [p00, p10, p11, p01], z: zAvg, u: u0, v: v0 });
            }
        }
        quads.sort((a, b) => a.z - b.z);
        ctx.lineWidth = Math.max(0.7, sw * 0.26);
        ctx.strokeStyle = stroke;
        for (const q of quads) {
            ctx.beginPath();
            ctx.moveTo(q.p[0][0] * r, q.p[0][1] * r);
            ctx.lineTo(q.p[1][0] * r, q.p[1][1] * r);
            ctx.lineTo(q.p[2][0] * r, q.p[2][1] * r);
            ctx.lineTo(q.p[3][0] * r, q.p[3][1] * r);
            ctx.closePath();
            ctx.fillStyle = (Math.floor(q.u * uSteps) + Math.floor(q.v * vSteps)) % 2 === 0 ? fillA : fillB;
            ctx.fill();
            ctx.stroke();
        }
    }

    function draw(ctx, kind, r, time, hitFlash, sw, def) {
        const t = time || 0;
        const fill = hitFlash > 0 ? '#ffffff' : (def.fill || '#38bdf8');
        const stroke = hitFlash > 0 ? '#ffffff' : (def.stroke || '#0f172a');

        if (ATTRACTOR_SPECS[kind]) {
            const spr = getAttractorCanvas(kind);
            const d = r * 2.25;
            ctx.save();
            if (hitFlash > 0) ctx.filter = 'brightness(2.4)';
            ctx.drawImage(spr, -d / 2, -d / 2, d, d);
            ctx.restore();
            ctx.strokeStyle = hitFlash > 0 ? '#ffffff' : (def.glow || def.fill || '#38bdf8');
            ctx.lineWidth = Math.max(1.5, r * 0.045);
            ctx.globalAlpha = 0.72;
            ctx.beginPath(); ctx.arc(0, 0, r * 0.98, 0, TAU); ctx.stroke();
            ctx.globalAlpha = 1;
            return true;
        }

        if (kind === 'all_attractors') {
            // Superposition of multiple real attractors orbiting inside a cosmic prism ring!
            const keys = ['attr_lorenz', 'attr_aizawa', 'attr_halvorsen', 'attr_rossler', 'attr_thomas', 'attr_four_wing'];
            const d = r * 2.2;
            ctx.save();
            const bg = ctx.createRadialGradient(0, 0, r * 0.08, 0, 0, r * 1.08);
            bg.addColorStop(0, 'rgba(30, 27, 75, 0.94)');
            bg.addColorStop(0.7, 'rgba(15, 23, 42, 0.78)');
            bg.addColorStop(1, 'rgba(15, 23, 42, 0)');
            ctx.fillStyle = bg;
            ctx.beginPath(); ctx.arc(0, 0, r * 1.08, 0, TAU); ctx.fill();
            ctx.globalCompositeOperation = 'screen';
            for (let i = 0; i < keys.length; i++) {
                ctx.save();
                ctx.rotate(t * (0.28 + i * 0.07) * (i % 2 === 0 ? 1 : -1) + (i * TAU) / keys.length);
                ctx.globalAlpha = 0.36;
                ctx.drawImage(getAttractorCanvas(keys[i]), -d / 2, -d / 2, d, d);
                ctx.restore();
            }
            ctx.restore();
            ctx.strokeStyle = hitFlash > 0 ? '#ffffff' : `hsl(${(t * 70) % 360}, 95%, 68%)`;
            ctx.lineWidth = Math.max(2.5, r * 0.045);
            ctx.beginPath(); ctx.arc(0, 0, r * 0.98, 0, TAU); ctx.stroke();
            return true;
        }

        if (kind === 'mobius_strip') {
            drawParametricMesh(ctx, r * 0.98, 28, 4, (u, v) => {
                const a = u * TAU;
                const w = (v - 0.5) * 0.62;
                const x = (0.72 + w * Math.cos(a * 0.5)) * Math.cos(a);
                const y = (0.72 + w * Math.cos(a * 0.5)) * Math.sin(a);
                const z = w * Math.sin(a * 0.5);
                return rot(x, y, z, 0.85, 0.25 + t * 0.25);
            }, stroke, hitFlash > 0 ? '#fff' : '#f472b6', hitFlash > 0 ? '#fff' : '#38bdf8', sw);
            return true;
        }

        if (kind === 'boys_surface') {
            // Apéry's Boy's Surface (immersion of RP² with 3-fold symmetry)
            drawParametricMesh(ctx, r * 0.56, 26, 8, (u, v) => {
                const a = (u - 0.5) * Math.PI;
                const b = v * Math.PI;
                const s2 = Math.SQRT2;
                const ca = Math.cos(a), sa = Math.sin(a);
                const denom = 2 - s2 * Math.sin(3 * b) * Math.sin(2 * a);
                const x = (s2 * Math.cos(2 * b) * ca * ca + Math.cos(b) * Math.sin(2 * a)) / denom;
                const y = (s2 * Math.sin(2 * b) * ca * ca - Math.sin(b) * Math.sin(2 * a)) / denom;
                const z = (3 * ca * ca) / denom - 1.0;
                return rot(x, y, z, 1.32, t * 0.22);
            }, stroke, hitFlash > 0 ? '#fff' : 'rgba(251, 191, 36, 0.9)', hitFlash > 0 ? '#fff' : 'rgba(236, 72, 153, 0.88)', sw);
            return true;
        }

        if (kind === 'roman_surface') {
            drawParametricMesh(ctx, r * 1.15, 20, 10, (u, v) => {
                const a = u * Math.PI, b = v * Math.PI;
                const x = Math.sin(2 * a) * Math.cos(b) * Math.cos(b);
                const y = Math.sin(a) * Math.sin(2 * b);
                const z = Math.cos(a) * Math.sin(2 * b);
                return rot(x, y, z, 0.6, 0.5 + t * 0.2);
            }, stroke, hitFlash > 0 ? '#fff' : 'rgba(167, 139, 250, 0.88)', hitFlash > 0 ? '#fff' : 'rgba(45, 212, 191, 0.88)', sw);
            return true;
        }

        if (kind === 'cross_cap') {
            drawParametricMesh(ctx, r * 0.92, 20, 10, (u, v) => {
                const a = u * TAU, b = v * Math.PI * 0.5;
                const x = Math.cos(a) * Math.sin(2 * b);
                const y = Math.sin(a) * Math.sin(2 * b);
                const z = Math.cos(b) * Math.cos(b) - Math.cos(a) * Math.cos(a) * Math.sin(b) * Math.sin(b);
                return rot(x, y, z - 0.3, 0.78, 0.3 + t * 0.22);
            }, stroke, hitFlash > 0 ? '#fff' : '#fb923c', hitFlash > 0 ? '#fff' : '#f43f5e', sw);
            return true;
        }

        if (kind === 'torus_3d') {
            drawParametricMesh(ctx, r * 0.88, 22, 10, (u, v) => {
                const a = u * TAU, b = v * TAU;
                const R = 0.74, rr = 0.32;
                return rot((R + rr * Math.cos(b)) * Math.cos(a), (R + rr * Math.cos(b)) * Math.sin(a), rr * Math.sin(b), 0.78, 0.2 + t * 0.2);
            }, stroke, hitFlash > 0 ? '#fff' : '#38bdf8', hitFlash > 0 ? '#fff' : '#0284c7', sw);
            return true;
        }

        if (kind === 'double_torus' || kind === 'triple_torus') {
            const n = kind === 'double_torus' ? 2 : 3;
            const g = ctx.createLinearGradient(-r, -r * 0.6, r, r * 0.6);
            g.addColorStop(0, fill);
            g.addColorStop(1, def.glow || stroke);
            ctx.fillStyle = g;
            ctx.strokeStyle = stroke;
            ctx.lineWidth = sw;
            const sep = n === 2 ? r * 0.48 : r * 0.46;
            const rad = n === 2 ? r * 0.56 : r * 0.44;
            ctx.beginPath();
            for (let i = 0; i < n; i++) {
                const cx = n === 2 ? (i === 0 ? -sep : sep) : Math.cos((i * TAU) / 3 - Math.PI / 2) * sep;
                const cy = n === 2 ? 0 : Math.sin((i * TAU) / 3 - Math.PI / 2) * sep;
                ctx.moveTo(cx + rad, cy);
                ctx.arc(cx, cy, rad, 0, TAU);
            }
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = 'rgba(205,205,205,0.92)';
            for (let i = 0; i < n; i++) {
                const cx = n === 2 ? (i === 0 ? -sep : sep) : Math.cos((i * TAU) / 3 - Math.PI / 2) * sep;
                const cy = n === 2 ? 0 : Math.sin((i * TAU) / 3 - Math.PI / 2) * sep;
                ctx.beginPath(); ctx.arc(cx, cy, rad * 0.36, 0, TAU); ctx.fill(); ctx.stroke();
            }
            return true;
        }

        if (kind === 'horn_torus') {
            drawParametricMesh(ctx, r * 0.92, 20, 10, (u, v) => {
                const a = u * TAU, b = v * TAU;
                const R = 0.52;
                return rot((R + R * Math.cos(b)) * Math.cos(a), (R + R * Math.cos(b)) * Math.sin(a), R * Math.sin(b), 0.72, 0.25 + t * 0.22);
            }, stroke, hitFlash > 0 ? '#fff' : '#fde047', hitFlash > 0 ? '#fff' : '#f97316', sw);
            return true;
        }

        if (kind === 'enneper_surface') {
            drawParametricMesh(ctx, r * 0.32, 16, 16, (u, v) => {
                const x0 = (u - 0.5) * 2.4, y0 = (v - 0.5) * 2.4;
                const x = x0 - (x0 * x0 * x0) / 3 + x0 * y0 * y0;
                const y = y0 - (y0 * y0 * y0) / 3 + y0 * x0 * x0;
                const z = x0 * x0 - y0 * y0;
                return rot(x, y, z, 0.85, 0.4 + t * 0.22);
            }, stroke, hitFlash > 0 ? '#fff' : 'rgba(52, 211, 153, 0.88)', hitFlash > 0 ? '#fff' : 'rgba(14, 165, 233, 0.88)', sw);
            return true;
        }

        if (kind === 'catenoid') {
            drawParametricMesh(ctx, r * 0.62, 18, 8, (u, v) => {
                const a = u * TAU, vv = (v - 0.5) * 2.1;
                const c = Math.cosh(vv) * 0.6;
                return rot(c * Math.cos(a), vv * 0.82, c * Math.sin(a), 0.42, t * 0.2);
            }, stroke, hitFlash > 0 ? '#fff' : '#67e8f9', hitFlash > 0 ? '#fff' : '#0891b2', sw);
            return true;
        }

        if (kind === 'helicoid') {
            drawParametricMesh(ctx, r * 0.72, 22, 6, (u, v) => {
                const a = (u - 0.5) * TAU * 1.4;
                const w = (v - 0.5) * 1.65;
                return rot(w * Math.cos(a), (u - 0.5) * 2.2, w * Math.sin(a), 0.35, t * 0.32);
            }, stroke, hitFlash > 0 ? '#fff' : '#f472b6', hitFlash > 0 ? '#fff' : '#a855f7', sw);
            return true;
        }

        if (kind === 'costa_surface') {
            drawParametricMesh(ctx, r * 0.78, 22, 8, (u, v) => {
                const a = u * TAU, vv = (v - 0.5) * 1.75;
                const flare = 0.38 + 0.55 * vv * vv;
                const saddle = 0.22 * Math.cos(2 * a) * (1 - Math.abs(vv) * 0.5);
                return rot((flare + saddle) * Math.cos(a), vv * 0.92, (flare - saddle) * Math.sin(a), 0.48, t * 0.22);
            }, stroke, hitFlash > 0 ? '#fff' : '#facc15', hitFlash > 0 ? '#fff' : '#ea580c', sw);
            return true;
        }

        if (kind === 'gyroid') {
            ctx.beginPath(); ctx.arc(0, 0, r * 0.96, 0, TAU);
            ctx.fillStyle = hitFlash > 0 ? '#fff' : '#0f172a'; ctx.fill(); ctx.stroke();
            ctx.save();
            ctx.beginPath(); ctx.arc(0, 0, r * 0.92, 0, TAU); ctx.clip();
            const n = 5;
            for (let iy = -n; iy <= n; iy++) {
                ctx.beginPath();
                for (let ix = -28; ix <= 28; ix++) {
                    const x = (ix / 28) * r;
                    const y = (iy / n) * r * 0.95 + Math.sin((ix / 28) * Math.PI * 2 + iy * 1.15 + t) * r * 0.22;
                    if (ix === -28) ctx.moveTo(x, y); else ctx.lineTo(x, y);
                }
                ctx.strokeStyle = iy % 2 === 0 ? '#2dd4bf' : '#818cf8';
                ctx.lineWidth = Math.max(2.5, r * 0.09);
                ctx.stroke();
            }
            ctx.restore();
            return true;
        }

        if (kind === 'gabriels_horn') {
            const g = ctx.createLinearGradient(-r, 0, r, 0);
            g.addColorStop(0, fill);
            g.addColorStop(1, def.glow || '#fde68a');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.moveTo(-r * 0.85, -r * 0.72);
            ctx.quadraticCurveTo(-r * 0.25, -r * 0.08, r * 1.05, -r * 0.03);
            ctx.lineTo(r * 1.05, r * 0.03);
            ctx.quadraticCurveTo(-r * 0.25, r * 0.08, -r * 0.85, r * 0.72);
            ctx.closePath();
            ctx.fill(); ctx.stroke();
            ctx.beginPath(); ctx.ellipse(-r * 0.85, 0, r * 0.22, r * 0.72, 0, 0, TAU);
            ctx.fillStyle = '#fef3c7'; ctx.fill(); ctx.stroke();
            return true;
        }

        if (kind === 'trefoil_knot' || kind === 'cinquefoil_knot') {
            const q = kind === 'trefoil_knot' ? 3 : 5;
            const pts = [];
            for (let i = 0; i < 120; i++) {
                const a = (i / 120) * TAU;
                const x = (Math.sin(a) + 2 * Math.sin((q - 1) * a)) * 0.31;
                const y = (Math.cos(a) - 2 * Math.cos((q - 1) * a)) * 0.31;
                const z = -Math.sin(q * a) * 0.3;
                pts.push(rot(x, y, z, 0.35, t * 0.25));
            }
            drawRibbon3D(ctx, pts, r, stroke, fill, Math.max(6, r * 0.22));
            return true;
        }

        if (kind === 'figure_eight_knot') {
            const pts = [];
            for (let i = 0; i < 120; i++) {
                const a = (i / 120) * TAU;
                const x = (2 + Math.cos(2 * a)) * Math.cos(3 * a) * 0.3;
                const y = (2 + Math.cos(2 * a)) * Math.sin(3 * a) * 0.3;
                const z = Math.sin(4 * a) * 0.3;
                pts.push(rot(x, y, z, 0.4, t * 0.22));
            }
            drawRibbon3D(ctx, pts, r, stroke, fill, Math.max(6, r * 0.2));
            return true;
        }

        if (kind === 'borromean_rings') {
            const cols = ['#ef4444', '#22c55e', '#3b82f6'];
            ctx.lineWidth = Math.max(4, r * 0.14);
            for (let i = 0; i < 3; i++) {
                const a = (i * TAU) / 3 - Math.PI / 2;
                ctx.strokeStyle = hitFlash > 0 ? '#fff' : cols[i];
                ctx.beginPath();
                ctx.arc(Math.cos(a) * r * 0.34, Math.sin(a) * r * 0.34, r * 0.52, 0, TAU);
                ctx.stroke();
            }
            return true;
        }

        if (kind === 'hopf_link') {
            ctx.lineWidth = Math.max(5, r * 0.16);
            ctx.strokeStyle = hitFlash > 0 ? '#fff' : fill;
            ctx.beginPath(); ctx.ellipse(-r * 0.26, 0, r * 0.56, r * 0.4, 0.4, 0, TAU); ctx.stroke();
            ctx.strokeStyle = hitFlash > 0 ? '#fff' : (def.glow || '#f472b6');
            ctx.beginPath(); ctx.ellipse(r * 0.26, 0, r * 0.4, r * 0.56, -0.4, 0, TAU); ctx.stroke();
            return true;
        }

        if (kind === 'lissajous_knot') {
            const pts = [];
            for (let i = 0; i < 140; i++) {
                const a = (i / 140) * TAU;
                pts.push(rot(Math.cos(3 * a + 0.4) * 0.85, Math.cos(4 * a + 0.2) * 0.85, Math.cos(5 * a) * 0.85, 0.45, t * 0.22));
            }
            drawRibbon3D(ctx, pts, r, stroke, fill, Math.max(4, r * 0.14));
            return true;
        }

        if (kind === 'cell_24' || kind === 'cell_120' || kind === 'cell_600') {
            const n = kind === 'cell_24' ? 8 : (kind === 'cell_120' ? 12 : 15);
            const inner = kind === 'cell_24' ? 0.52 : (kind === 'cell_120' ? 0.62 : 0.45);
            ctx.fillStyle = hitFlash > 0 ? '#fff' : 'rgba(15, 23, 42, 0.26)';
            ctx.strokeStyle = hitFlash > 0 ? '#fff' : fill;
            ctx.lineWidth = Math.max(1.2, sw * 0.42);
            const outerPts = [], innerPts = [];
            for (let i = 0; i < n; i++) {
                const a = (i * TAU) / n + t * 0.15;
                outerPts.push([Math.cos(a) * r, Math.sin(a) * r]);
                innerPts.push([Math.cos(a + Math.PI / n) * r * inner, Math.sin(a + Math.PI / n) * r * inner]);
            }
            ctx.beginPath();
            for (let i = 0; i < n; i++) {
                const a = outerPts[i], b = innerPts[i];
                ctx.moveTo(a[0], a[1]); ctx.lineTo(outerPts[(i + 1) % n][0], outerPts[(i + 1) % n][1]);
                ctx.moveTo(b[0], b[1]); ctx.lineTo(innerPts[(i + 1) % n][0], innerPts[(i + 1) % n][1]);
                ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]);
                ctx.moveTo(a[0], a[1]); ctx.lineTo(innerPts[(i + n - 1) % n][0], innerPts[(i + n - 1) % n][1]);
                if (kind === 'cell_600') {
                    ctx.moveTo(b[0], b[1]); ctx.lineTo(innerPts[(i + 3) % n][0], innerPts[(i + 3) % n][1]);
                }
            }
            ctx.fill(); ctx.stroke();
            ctx.strokeStyle = def.glow || '#e9d5ff';
            ctx.lineWidth = Math.max(1.8, sw * 0.65);
            ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke();
            return true;
        }

        if (kind === 'rhombicuboctahedron') {
            ctx.beginPath();
            for (let i = 0; i < 8; i++) {
                const a = (i * TAU) / 8 + Math.PI / 8;
                const x = Math.cos(a) * r, y = Math.sin(a) * r;
                if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
            }
            ctx.closePath();
            ctx.fillStyle = fill; ctx.fill(); ctx.stroke();
            const s = r * 0.48;
            ctx.fillStyle = hitFlash > 0 ? '#fff' : (def.glow || '#fef3c7');
            ctx.fillRect(-s, -s, s * 2, s * 2); ctx.strokeRect(-s, -s, s * 2, s * 2);
            for (let i = 0; i < 4; i++) {
                const a = (i * TAU) / 4;
                const sx = Math.cos(a + Math.PI / 4) * s * 1.414, sy = Math.sin(a + Math.PI / 4) * s * 1.414;
                ctx.beginPath();
                ctx.moveTo(sx, sy); ctx.lineTo(Math.cos(a + Math.PI / 8) * r, Math.sin(a + Math.PI / 8) * r);
                ctx.moveTo(sx, sy); ctx.lineTo(Math.cos(a + 3 * Math.PI / 8) * r, Math.sin(a + 3 * Math.PI / 8) * r);
                ctx.stroke();
            }
            return true;
        }

        return false;
    }

    return { draw, getAttractorCanvas, ATTRACTOR_SPECS };
})();
