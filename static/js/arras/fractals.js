// Cached high-detail procedural generators for 18 famous fractals in Ultimate Infinitly Stupid Arras.io.
// Each fractal renders once onto an offscreen canvas and is cached forever for smooth 60 FPS gameplay.

window.ARRAS_FRACTALS = (() => {
    const TAU = Math.PI * 2;
    const cache = new Map();

    function makeCanvas(size = 256) {
        const cv = document.createElement('canvas');
        cv.width = size;
        cv.height = size;
        return cv;
    }

    function escapeRenderer(key, opts) {
        if (cache.has(key)) return cache.get(key);
        const size = 256;
        const cv = makeCanvas(size);
        const ctx = cv.getContext('2d');
        const img = ctx.createImageData(size, size);
        const data = img.data;
        const maxIter = opts.maxIter || 64;
        const { xMin, xMax, yMin, yMax, step, color, bgCutoff = 3.2 } = opts;

        for (let py = 0; py < size; py++) {
            const y0 = yMin + (py / size) * (yMax - yMin);
            for (let px = 0; px < size; px++) {
                const x0 = xMin + (px / size) * (xMax - xMin);
                const res = step(x0, y0, maxIter);
                const idx = (py * size + px) * 4;
                if (res.inside) {
                    const ic = opts.interior || [12, 8, 30];
                    data[idx] = ic[0]; data[idx + 1] = ic[1]; data[idx + 2] = ic[2]; data[idx + 3] = 255;
                } else if (res.smooth >= bgCutoff) {
                    const rgb = color(res.smooth, res.extra || 0);
                    data[idx] = rgb[0]; data[idx + 1] = rgb[1]; data[idx + 2] = rgb[2];
                    data[idx + 3] = Math.min(255, Math.round((res.smooth - bgCutoff) * 200));
                }
            }
        }
        ctx.putImageData(img, 0, 0);
        cache.set(key, cv);
        return cv;
    }

    function smoothIter(x, y, iter, maxIter) {
        const logZn = Math.log(Math.max(1e-6, x * x + y * y)) / 2;
        const nu = Math.log(Math.max(1e-6, logZn / Math.LN2)) / Math.LN2;
        return iter + 1 - nu;
    }

    function paletteWave(t, rPh = 0, gPh = 0.33, bPh = 0.67) {
        return [
            Math.round(128 + 127 * Math.sin(TAU * (t + rPh))),
            Math.round(128 + 127 * Math.sin(TAU * (t + gPh))),
            Math.round(128 + 127 * Math.sin(TAU * (t + bPh))),
        ];
    }

    function getFractalCanvas(id) {
        if (cache.has(id)) return cache.get(id);

        if (id === 'julia') {
            return escapeRenderer(id, {
                xMin: -1.65, xMax: 1.65, yMin: -1.55, yMax: 1.55, maxIter: 68, bgCutoff: 3.8,
                interior: [16, 6, 38],
                step(x, y, maxIter) {
                    const cx = -0.745, cy = 0.186;
                    let i = 0;
                    while (x * x + y * y <= 4 && i < maxIter) {
                        const xt = x * x - y * y + cx;
                        y = 2 * x * y + cy; x = xt; i++;
                    }
                    return i === maxIter ? { inside: true } : { inside: false, smooth: smoothIter(x, y, i, maxIter) };
                },
                color: (s) => paletteWave((s * 0.065) % 1, 0.55, 0.72, 0.05),
            });
        }

        if (id === 'burning_ship') {
            return escapeRenderer(id, {
                xMin: -1.95, xMax: 1.25, yMin: -1.85, yMax: 1.05, maxIter: 64, bgCutoff: 3.0,
                interior: [18, 4, 4],
                step(x0, y0, maxIter) {
                    let x = 0, y = 0, i = 0;
                    while (x * x + y * y <= 4 && i < maxIter) {
                        const xt = x * x - y * y + x0;
                        y = Math.abs(2 * x * y) + y0; x = Math.abs(xt); i++;
                    }
                    return i === maxIter ? { inside: true } : { inside: false, smooth: smoothIter(x, y, i, maxIter) };
                },
                color(s) {
                    const t = Math.min(1, s / 26);
                    return [Math.min(255, Math.round(90 + t * 165)), Math.round(t * t * 235), Math.round(Math.pow(t, 4) * 180)];
                },
            });
        }

        if (id === 'tricorn') {
            return escapeRenderer(id, {
                xMin: -1.85, xMax: 1.65, yMin: -1.7, yMax: 1.7, maxIter: 64, bgCutoff: 3.2,
                interior: [10, 4, 24],
                step(x0, y0, maxIter) {
                    let x = 0, y = 0, i = 0;
                    while (x * x + y * y <= 4 && i < maxIter) {
                        const xt = x * x - y * y + x0;
                        y = -2 * x * y + y0; x = xt; i++;
                    }
                    return i === maxIter ? { inside: true } : { inside: false, smooth: smoothIter(x, y, i, maxIter) };
                },
                color: (s) => paletteWave((s * 0.08) % 1, 0.78, 0.12, 0.45),
            });
        }

        if (id === 'multibrot3' || id === 'multibrot5') {
            const p = id === 'multibrot3' ? 3 : 5;
            return escapeRenderer(id, {
                xMin: -1.55, xMax: 1.55, yMin: -1.55, yMax: 1.55, maxIter: 56, bgCutoff: 3.2,
                interior: [6, 18, 22],
                step(x0, y0, maxIter) {
                    let x = 0, y = 0, i = 0;
                    while (x * x + y * y <= 4 && i < maxIter) {
                        const r = Math.hypot(x, y);
                        const a = Math.atan2(y, x);
                        const rp = Math.pow(r, p);
                        x = rp * Math.cos(p * a) + x0;
                        y = rp * Math.sin(p * a) + y0;
                        i++;
                    }
                    return i === maxIter ? { inside: true } : { inside: false, smooth: i + 1 };
                },
                color: (s) => id === 'multibrot3'
                    ? paletteWave((s * 0.07) % 1, 0.35, 0.62, 0.88)
                    : paletteWave((s * 0.075) % 1, 0.92, 0.25, 0.58),
            });
        }

        if (id === 'newton') {
            return escapeRenderer(id, {
                xMin: -1.55, xMax: 1.55, yMin: -1.55, yMax: 1.55, maxIter: 32, bgCutoff: 0,
                step(x, y, maxIter) {
                    const r2 = x * x + y * y;
                    if (r2 > 2.25) return { inside: false, smooth: 0 };
                    const roots = [[1, 0], [-0.5, 0.866], [-0.5, -0.866]];
                    let i = 0;
                    while (i < maxIter) {
                        const x2 = x * x, y2 = y * y;
                        const z3r = x * (x2 - 3 * y2) - 1;
                        const z3i = y * (3 * x2 - y2);
                        const dr = 3 * (x2 - y2);
                        const di = 6 * x * y;
                        const den = Math.max(1e-8, dr * dr + di * di);
                        x -= (z3r * dr + z3i * di) / den;
                        y -= (z3i * dr - z3r * di) / den;
                        for (let k = 0; k < 3; k++) {
                            if ((x - roots[k][0]) ** 2 + (y - roots[k][1]) ** 2 < 0.002) {
                                return { inside: false, smooth: Math.max(3.5, 16 - i * 0.4), extra: k };
                            }
                        }
                        i++;
                    }
                    return { inside: true };
                },
                color(s, k) {
                    const bright = Math.min(1, s / 13);
                    const bases = [[255, 75, 120], [56, 229, 155], [77, 166, 255]];
                    const b = bases[k % 3];
                    return [Math.round(b[0] * bright), Math.round(b[1] * bright), Math.round(b[2] * bright)];
                },
            });
        }

        if (id === 'phoenix') {
            return escapeRenderer(id, {
                xMin: -1.45, xMax: 1.45, yMin: -1.45, yMax: 1.45, maxIter: 56, bgCutoff: 3.6,
                interior: [22, 6, 12],
                step(x, y, maxIter) {
                    let px = 0, py = 0, i = 0;
                    const cx = 0.5667, p = -0.5;
                    while (x * x + y * y <= 4 && i < maxIter) {
                        const nx = x * x - y * y + cx + p * px;
                        const ny = 2 * x * y + p * py;
                        px = x; py = y; x = nx; y = ny; i++;
                    }
                    return i === maxIter ? { inside: true } : { inside: false, smooth: smoothIter(x, y, i, maxIter) };
                },
                color: (s) => paletteWave((s * 0.07) % 1, 0.02, 0.18, 0.55),
            });
        }

        if (id === 'sorcerer_mandala') {
            // Pure emerald-and-gold sacred geometry escape-time mandala fractal (no characters/masks!)
            if (cache.has(id)) return cache.get(id);
            const size = 256;
            const cv = makeCanvas(size);
            const ctx = cv.getContext('2d');
            const img = ctx.createImageData(size, size);
            const data = img.data;
            const maxIter = 46;

            for (let py = 0; py < size; py++) {
                const ry = ((py / size) - 0.5) * 2.5;
                for (let px = 0; px < size; px++) {
                    const rx = ((px / size) - 0.5) * 2.5;
                    const r0 = Math.hypot(rx, ry);
                    if (r0 > 1.18) continue;
                    // 8-fold dihedral kaleidoscope symmetry fold
                    let a = Math.atan2(ry, rx);
                    const sector = TAU / 8;
                    a = Math.abs(((a % sector) + sector) % sector - sector / 2);
                    let x = r0 * Math.cos(a * 2.0);
                    let y = r0 * Math.sin(a * 2.0);
                    const cx = -0.48, cy = 0.54;
                    let i = 0;
                    while (x * x + y * y <= 4.2 && i < maxIter) {
                        const xt = Math.abs(x * x - y * y) + cx;
                        const yt = 2 * x * y + cy;
                        x = xt; y = yt; i++;
                    }
                    const idx = (py * size + px) * 4;
                    if (i === maxIter) {
                        // Deep glowing jade-black interior heart
                        data[idx] = 6; data[idx + 1] = 44; data[idx + 2] = 30; data[idx + 3] = 255;
                    } else {
                        const s = smoothIter(x, y, i, maxIter);
                        if (s >= 2.2) {
                            const t = Math.min(1, s / 22);
                            // Deep emerald -> electric jade -> bright lime -> subtle gold crest!
                            const r = Math.round(10 + Math.pow(t, 2.2) * 235);
                            const g = Math.round(115 + Math.sin(t * Math.PI) * 140);
                            const b = Math.round(70 + (1 - t) * 95);
                            const edgeFade = Math.min(1, Math.max(0, (1.18 - r0) * 6));
                            data[idx] = Math.min(255, r);
                            data[idx + 1] = Math.min(255, g);
                            data[idx + 2] = Math.min(255, b);
                            data[idx + 3] = Math.round(Math.min(255, (s - 2.2) * 180) * edgeFade);
                        }
                    }
                }
            }
            ctx.putImageData(img, 0, 0);

            // Delicate crisp recursive sacred-geometry overlay matching the other fractal shapes
            ctx.save();
            ctx.translate(128, 128);
            ctx.strokeStyle = 'rgba(110, 231, 183, 0.72)';
            ctx.lineWidth = 2.0;
            ctx.beginPath(); ctx.arc(0, 0, 114, 0, TAU); ctx.stroke();
            ctx.beginPath(); ctx.arc(0, 0, 98, 0, TAU); ctx.stroke();
            for (let k = 0; k < 2; k++) {
                ctx.save();
                ctx.rotate(k * Math.PI / 4);
                ctx.strokeStyle = k === 0 ? 'rgba(52, 211, 153, 0.75)' : 'rgba(253, 224, 71, 0.65)';
                ctx.lineWidth = 1.8;
                ctx.strokeRect(-68, -68, 136, 136);
                ctx.restore();
            }
            for (let k = 0; k < 8; k++) {
                const ang = (k * TAU) / 8;
                ctx.strokeStyle = 'rgba(167, 243, 208, 0.55)';
                ctx.beginPath();
                ctx.moveTo(Math.cos(ang) * 98, Math.sin(ang) * 98);
                ctx.lineTo(Math.cos(ang) * 114, Math.sin(ang) * 114);
                ctx.stroke();
            }
            ctx.restore();

            cache.set(id, cv);
            return cv;
        }

        // Vector / Chaos-Game cached sprites
        const cv = makeCanvas(256);
        const ctx = cv.getContext('2d');
        ctx.translate(128, 128);

        if (id === 'barnsley_fern') {
            let x = 0, y = 0;
            for (let i = 0; i < 42000; i++) {
                const r = Math.random();
                let nx, ny;
                if (r < 0.01) { nx = 0; ny = 0.16 * y; }
                else if (r < 0.86) { nx = 0.85 * x + 0.04 * y; ny = -0.04 * x + 0.85 * y + 1.6; }
                else if (r < 0.93) { nx = 0.2 * x - 0.26 * y; ny = 0.23 * x + 0.22 * y + 1.6; }
                else { nx = -0.15 * x + 0.28 * y; ny = 0.26 * x + 0.24 * y + 0.44; }
                x = nx; y = ny;
                const hue = 115 + y * 5.2;
                ctx.fillStyle = `hsl(${hue}, 88%, 48%)`;
                ctx.fillRect(x * 38, 114 - y * 22.5, 1.5, 1.5);
            }
        } else if (id === 'dragon_curve') {
            let pts = [[-72, 16], [72, 16]];
            for (let iter = 0; iter < 12; iter++) {
                const next = [pts[0]];
                for (let i = 0; i < pts.length - 1; i++) {
                    const [x1, y1] = pts[i], [x2, y2] = pts[i + 1];
                    const dir = i % 2 === 0 ? 1 : -1;
                    const mx = (x1 + x2) / 2 - dir * (y2 - y1) / 2;
                    const my = (y1 + y2) / 2 + dir * (x2 - x1) / 2;
                    next.push([mx, my], [x2, y2]);
                }
                pts = next;
            }
            ctx.lineWidth = 3.2; ctx.lineCap = 'round';
            for (let i = 0; i < pts.length - 1; i++) {
                ctx.strokeStyle = `hsl(${(i / pts.length) * 320}, 92%, 56%)`;
                ctx.beginPath(); ctx.moveTo(pts[i][0], pts[i][1]); ctx.lineTo(pts[i + 1][0], pts[i + 1][1]); ctx.stroke();
            }
        } else if (id === 'koch_snowflake') {
            const sub = (x1, y1, x2, y2, d) => {
                if (d === 0) return [[x1, y1], [x2, y2]];
                const dx = (x2 - x1) / 3, dy = (y2 - y1) / 3;
                const ax = x1 + dx, ay = y1 + dy;
                const bx = x1 + dx * 2, by = y1 + dy * 2;
                const px = ax + dx * 0.5 - dy * 0.866, py = ay + dy * 0.5 + dx * 0.866;
                return [...sub(x1, y1, ax, ay, d - 1), ...sub(ax, ay, px, py, d - 1), ...sub(px, py, bx, by, d - 1), ...sub(bx, by, x2, y2, d - 1)];
            };
            const r = 104;
            const v = [0, 1, 2].map((i) => [Math.cos(-Math.PI / 2 + (i * TAU) / 3) * r, Math.sin(-Math.PI / 2 + (i * TAU) / 3) * r]);
            const poly = [...sub(...v[0], ...v[2], 3), ...sub(...v[2], ...v[1], 3), ...sub(...v[1], ...v[0], 3)];
            ctx.beginPath(); poly.forEach(([px, py], i) => i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)); ctx.closePath();
            ctx.fillStyle = '#bae6fd'; ctx.strokeStyle = '#0284c7'; ctx.lineWidth = 4; ctx.fill(); ctx.stroke();
        } else if (id === 'sierpinski_carpet') {
            const draw = (x, y, s, d) => {
                if (d === 0) return;
                const t = s / 3;
                ctx.fillStyle = d === 3 ? '#1e1b4b' : d === 2 ? '#a855f7' : '#fde047';
                ctx.fillRect(x + t, y + t, t, t);
                for (let ix = 0; ix < 3; ix++) for (let iy = 0; iy < 3; iy++) if (ix !== 1 || iy !== 1) draw(x + ix * t, y + iy * t, t, d - 1);
            };
            ctx.fillStyle = '#312e81'; ctx.strokeStyle = '#facc15'; ctx.lineWidth = 4;
            ctx.fillRect(-102, -102, 204, 204); ctx.strokeRect(-102, -102, 204, 204);
            draw(-102, -102, 204, 3);
        } else if (id === 'apollonian') {
            ctx.beginPath(); ctx.arc(0, 0, 108, 0, TAU);
            ctx.fillStyle = '#0f172a'; ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 5; ctx.fill(); ctx.stroke();
            const pack = (x, y, r, d) => {
                if (d <= 0 || r < 3) return;
                ctx.beginPath(); ctx.arc(x, y, r, 0, TAU);
                ctx.fillStyle = `hsl(${185 + d * 42}, 86%, ${52 + d * 5}%)`;
                ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1.6; ctx.fill(); ctx.stroke();
                const nr = r * 0.464;
                for (let i = 0; i < 3; i++) {
                    const a = (i * TAU) / 3 + d * 0.5;
                    pack(x + Math.cos(a) * (r - nr), y + Math.sin(a) * (r - nr), nr, d - 1);
                }
                pack(x, y, r * 0.21, d - 1);
            };
            pack(0, 0, 102, 4);
        } else if (id === 'menger_sponge') {
            const iso = (x, y, s, d) => {
                if (d === 0) {
                    const dx = s * 0.86, dy = s * 0.5;
                    ctx.beginPath(); ctx.moveTo(x, y - s); ctx.lineTo(x + dx, y - dy); ctx.lineTo(x, y); ctx.lineTo(x - dx, y - dy); ctx.closePath();
                    ctx.fillStyle = '#fde68a'; ctx.fill(); ctx.stroke();
                    ctx.beginPath(); ctx.moveTo(x - dx, y - dy); ctx.lineTo(x, y); ctx.lineTo(x, y + s); ctx.lineTo(x - dx, y + dy); ctx.closePath();
                    ctx.fillStyle = '#f59e0b'; ctx.fill(); ctx.stroke();
                    ctx.beginPath(); ctx.moveTo(x + dx, y - dy); ctx.lineTo(x, y); ctx.lineTo(x, y + s); ctx.lineTo(x + dx, y + dy); ctx.closePath();
                    ctx.fillStyle = '#b45309'; ctx.fill(); ctx.stroke();
                    return;
                }
                const ns = s / 3;
                for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
                    if (a === 0 && b === 0) continue;
                    iso(x + (a - b) * ns * 0.86, y + (a + b) * ns * 0.5 - s * 0.33, ns, d - 1);
                }
                for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
                    if (a === 0 && b === 0) continue;
                    iso(x + (a - b) * ns * 0.86, y + (a + b) * ns * 0.5 + s * 0.33, ns, d - 1);
                }
            };
            ctx.strokeStyle = '#451a03'; ctx.lineWidth = 1.6;
            iso(0, 0, 92, 2);
        } else if (id === 'pythagoras_tree') {
            const branch = (x, y, size, ang, d) => {
                if (d === 0) return;
                ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
                ctx.fillStyle = `hsl(${30 + (8 - d) * 18}, 90%, ${48 + (8 - d) * 3}%)`;
                ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 1.4;
                ctx.fillRect(-size / 2, -size, size, size); ctx.strokeRect(-size / 2, -size, size, size);
                const ns = size * 0.7071;
                branch(-size / 2 + ns * 0.353, -size - ns * 0.353, ns, -Math.PI / 4, d - 1);
                branch(size / 2 - ns * 0.353, -size - ns * 0.353, ns, Math.PI / 4, d - 1);
                ctx.restore();
            };
            branch(0, 102, 46, 0, 8);
        } else if (id === 'vicsek') {
            const draw = (x, y, s, d) => {
                if (d === 0) {
                    ctx.fillStyle = '#38bdf8'; ctx.strokeStyle = '#0c4a6e'; ctx.lineWidth = 1.2;
                    ctx.fillRect(x - s / 2, y - s / 2, s, s); ctx.strokeRect(x - s / 2, y - s / 2, s, s);
                    return;
                }
                const t = s / 3;
                draw(x, y, t, d - 1);
                draw(x - t, y, t, d - 1);
                draw(x + t, y, t, d - 1);
                draw(x, y - t, t, d - 1);
                draw(x, y + t, t, d - 1);
            };
            draw(0, 0, 206, 3);
        } else if (id === 'levy_c') {
            let pts = [[-54, 42], [54, 42]];
            for (let iter = 0; iter < 11; iter++) {
                const next = [pts[0]];
                for (let i = 0; i < pts.length - 1; i++) {
                    const [x1, y1] = pts[i], [x2, y2] = pts[i + 1];
                    const mx = (x1 + x2) / 2 - (y2 - y1) / 2;
                    const my = (y1 + y2) / 2 + (x2 - x1) / 2;
                    next.push([mx, my], [x2, y2]);
                }
                pts = next;
            }
            ctx.lineWidth = 2.6;
            for (let i = 0; i < pts.length - 1; i++) {
                ctx.strokeStyle = `hsl(${260 + (i / pts.length) * 140}, 92%, 62%)`;
                ctx.beginPath(); ctx.moveTo(pts[i][0], pts[i][1]); ctx.lineTo(pts[i + 1][0], pts[i + 1][1]); ctx.stroke();
            }
        } else if (id === 'gosper_curve') {
            let x = -72, y = 48, ang = 0;
            let seq = 'A';
            for (let i = 0; i < 3; i++) {
                seq = seq.replace(/A|B/g, (m) => m === 'A' ? 'A-B--B+A++AA+B-' : '+A-BB--B-A++A+B');
            }
            const stepLen = 10.5, turn = Math.PI / 3;
            ctx.lineWidth = 3.2; ctx.lineCap = 'round';
            const total = seq.replace(/[^AB]/g, '').length;
            let k = 0;
            for (const ch of seq) {
                if (ch === '+') ang += turn;
                else if (ch === '-') ang -= turn;
                else {
                    const nx = x + Math.cos(ang) * stepLen, ny = y + Math.sin(ang) * stepLen;
                    ctx.strokeStyle = `hsl(${(k / total) * 360}, 92%, 56%)`;
                    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(nx, ny); ctx.stroke();
                    x = nx; y = ny; k++;
                }
            }
        } else if (id === 'hilbert_curve') {
            const pts = [];
            const hilb = (x0, y0, xi, xj, yi, yj, n) => {
                if (n <= 0) { pts.push([x0 + (xi + yi) / 2, y0 + (xj + yj) / 2]); return; }
                hilb(x0, y0, yi / 2, yj / 2, xi / 2, xj / 2, n - 1);
                hilb(x0 + xi / 2, y0 + xj / 2, xi / 2, xj / 2, yi / 2, yj / 2, n - 1);
                hilb(x0 + xi / 2 + yi / 2, y0 + xj / 2 + yj / 2, xi / 2, xj / 2, yi / 2, yj / 2, n - 1);
                hilb(x0 + xi / 2 + yi, y0 + xj / 2 + yj, -yi / 2, -yj / 2, -xi / 2, -xj / 2, n - 1);
            };
            hilb(-100, -100, 200, 0, 0, 200, 4);
            ctx.lineWidth = 4.2; ctx.lineCap = 'round';
            for (let i = 0; i < pts.length - 1; i++) {
                ctx.strokeStyle = `hsl(${165 + (i / pts.length) * 200}, 92%, 58%)`;
                ctx.beginPath(); ctx.moveTo(pts[i][0], pts[i][1]); ctx.lineTo(pts[i + 1][0], pts[i + 1][1]); ctx.stroke();
            }
        }

        cache.set(id, cv);
        return cv;
    }

    return { getFractalCanvas };
})();
