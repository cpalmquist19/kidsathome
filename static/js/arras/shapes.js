// Complete Arras.io Shape Catalog for Ultimate Infinitly Stupid Arras.io
// Includes Classic, Beta/Alpha, Labyrinth (Hexagon/Septagon/Octagon/Nonagon/Icosagon/Omega),
// Rare Variants (Shiny/Legendary/Shadow/Rainbow/Trans), AND Deleted / Removed / Legacy /
// Seasonal / 3D Test Shapes!

window.ARRAS_SHAPES = (() => {
    const CATEGORIES = [
        { id: 'all', name: 'All', color: '#ffe869' },
        { id: 'boss', name: 'Bosses (1qa+ HP)', color: '#ef4444' },
        { id: 'photo_rare', name: 'Photo Rare / Cosmic', color: '#ff5ce8' },
        { id: 'woomy', name: 'Photo Woomy / Meme', color: '#fb923c' },
        { id: 'classic', name: 'Classic', color: '#ffe869' },
        { id: 'labyrinth', name: 'Labyrinth', color: '#3de3a6' },
        { id: 'variant', name: 'Rare Variants', color: '#5ce1e6' },
        { id: 'albino', name: 'Albino', color: '#f8fafc' },
        { id: 'epilepsy', name: 'Epilepsy (Removed)', color: '#ef4444' },
        { id: 'relic', name: 'Relics & Armored', color: '#94a3b8' },
        { id: 'deleted', name: 'Deleted / Legacy', color: '#f43f5e' },
        { id: 'solid3d', name: '3D / Platonic', color: '#a855f7' },
        { id: 'attractor', name: 'Attractors', color: '#22d3ee' },
        { id: 'seasonal', name: 'Seasonal', color: '#f97316' },
    ];

    // Weight controls natural spawn frequency in the arena (higher = more common).
    const LIST = [
        // ==================== CLASSIC ====================
        { id: 'egg', name: 'Egg', cat: 'classic', render: 'circle', radius: 13, hp: 5, score: 1, fill: '#f2f2f2', stroke: '#b8b8b8', weight: 14 },
        { id: 'beta_egg', name: 'Beta Egg', cat: 'labyrinth', render: 'circle', radius: 22, hp: 25, score: 12, fill: '#f2f2f2', stroke: '#b8b8b8', weight: 3.0 },
        { id: 'alpha_egg', name: 'Alpha Egg', cat: 'labyrinth', render: 'circle', radius: 38, hp: 140, score: 120, fill: '#f2f2f2', stroke: '#b8b8b8', weight: 1.5 },
        { id: 'omega_egg', name: 'Omega Egg', cat: 'labyrinth', render: 'omega_circle', radius: 56, hp: 480, score: 650, fill: '#f2f2f2', stroke: '#94a3b8', weight: 0.7 },
        { id: 'square', name: 'Square', cat: 'classic', render: 'poly', sides: 4, radius: 22, hp: 20, score: 10, fill: '#ffe869', stroke: '#bfae4e', weight: 28 },
        { id: 'triangle', name: 'Triangle', cat: 'classic', render: 'poly', sides: 3, radius: 25, hp: 45, score: 25, fill: '#fc7677', stroke: '#bd5859', weight: 18 },
        { id: 'pentagon', name: 'Pentagon', cat: 'classic', render: 'poly', sides: 5, radius: 34, hp: 130, score: 130, fill: '#768dfc', stroke: '#5869bd', weight: 10 },
        { id: 'beta_pentagon', name: 'Beta Pentagon', cat: 'classic', render: 'poly', sides: 5, radius: 48, hp: 420, score: 450, fill: '#768dfc', stroke: '#5869bd', weight: 3.5 },
        { id: 'alpha_pentagon', name: 'Alpha Pentagon', cat: 'classic', render: 'poly', sides: 5, radius: 74, hp: 1800, score: 2200, fill: '#768dfc', stroke: '#5869bd', weight: 1.5 },

        // ==================== LABYRINTH / HIGHER POLYGONS ====================
        { id: 'hexagon', name: 'Hexagon', cat: 'labyrinth', render: 'poly', sides: 6, radius: 38, hp: 260, score: 300, fill: '#3de3a6', stroke: '#2aa678', weight: 5 },
        { id: 'beta_hexagon', name: 'Beta Hexagon', cat: 'labyrinth', render: 'poly', sides: 6, radius: 52, hp: 720, score: 900, fill: '#3de3a6', stroke: '#2aa678', weight: 2 },
        { id: 'alpha_hexagon', name: 'Alpha Hexagon', cat: 'labyrinth', render: 'poly', sides: 6, radius: 78, hp: 2400, score: 3500, fill: '#3de3a6', stroke: '#2aa678', weight: 0.9 },
        { id: 'omega_hexagon', name: 'Omega Hexagon', cat: 'labyrinth', render: 'omega', sides: 6, radius: 92, hp: 4200, score: 7000, fill: '#3de3a6', stroke: '#1e7857', weight: 0.35 },

        { id: 'septagon', name: 'Septagon', cat: 'labyrinth', render: 'poly', sides: 7, radius: 42, hp: 420, score: 550, fill: '#f7a440', stroke: '#b5762b', weight: 3.5 },
        { id: 'beta_septagon', name: 'Beta Septagon', cat: 'labyrinth', render: 'poly', sides: 7, radius: 56, hp: 1100, score: 1500, fill: '#f7a440', stroke: '#b5762b', weight: 1.4 },
        { id: 'alpha_septagon', name: 'Alpha Septagon', cat: 'labyrinth', render: 'poly', sides: 7, radius: 82, hp: 3200, score: 5000, fill: '#f7a440', stroke: '#b5762b', weight: 0.7 },
        { id: 'omega_septagon', name: 'Omega Septagon', cat: 'labyrinth', render: 'omega', sides: 7, radius: 96, hp: 5200, score: 9500, fill: '#f7a440', stroke: '#8c5a1e', weight: 0.3 },

        { id: 'octagon', name: 'Octagon', cat: 'labyrinth', render: 'poly', sides: 8, radius: 46, hp: 620, score: 850, fill: '#5f6caf', stroke: '#414b7d', weight: 2.5 },
        { id: 'beta_octagon', name: 'Beta Octagon', cat: 'labyrinth', render: 'poly', sides: 8, radius: 60, hp: 1500, score: 2200, fill: '#5f6caf', stroke: '#414b7d', weight: 1.0 },
        { id: 'alpha_octagon', name: 'Alpha Octagon', cat: 'labyrinth', render: 'poly', sides: 8, radius: 86, hp: 4100, score: 6500, fill: '#5f6caf', stroke: '#414b7d', weight: 0.5 },

        { id: 'nonagon', name: 'Nonagon', cat: 'labyrinth', render: 'poly', sides: 9, radius: 52, hp: 900, score: 1400, fill: '#ff78b9', stroke: '#bd5285', weight: 1.8 },
        { id: 'decagon', name: 'Decagon (10-gon)', cat: 'labyrinth', render: 'poly', sides: 10, radius: 54, hp: 1200, score: 1900, fill: '#38bdf8', stroke: '#0284c7', weight: 1.3 },
        { id: 'hendecagon', name: 'Hendecagon (11-gon)', cat: 'labyrinth', render: 'poly', sides: 11, radius: 57, hp: 1550, score: 2500, fill: '#fbbf24', stroke: '#b45309', weight: 1.0 },
        { id: 'dodecagon', name: 'Dodecagon (12-gon)', cat: 'labyrinth', render: 'poly', sides: 12, radius: 60, hp: 1900, score: 3200, fill: '#c084fc', stroke: '#7e22ce', weight: 0.9 },
        { id: 'beta_square', name: 'Beta Square', cat: 'labyrinth', render: 'poly', sides: 4, radius: 38, hp: 140, score: 120, fill: '#ffe869', stroke: '#bfae4e', weight: 1.8 },
        { id: 'beta_triangle', name: 'Beta Triangle', cat: 'labyrinth', render: 'poly', sides: 3, radius: 44, hp: 260, score: 260, fill: '#fc7677', stroke: '#bd5859', weight: 1.6 },
        { id: 'omega_square', name: 'Omega Square', cat: 'labyrinth', render: 'omega', sides: 4, radius: 84, hp: 2800, score: 4200, fill: '#ffe869', stroke: '#9c8c33', weight: 0.45 },
        { id: 'omega_triangle', name: 'Omega Triangle', cat: 'labyrinth', render: 'omega', sides: 3, radius: 86, hp: 3200, score: 5000, fill: '#fc7677', stroke: '#963b3c', weight: 0.45 },
        { id: 'omega_pentagon', name: 'Omega Pentagon', cat: 'labyrinth', render: 'omega', sides: 5, radius: 88, hp: 3600, score: 6000, fill: '#768dfc', stroke: '#4658a6', weight: 0.45 },
        { id: 'omega_octagon', name: 'Omega Octagon', cat: 'labyrinth', render: 'omega', sides: 8, radius: 98, hp: 6200, score: 12000, fill: '#5f6caf', stroke: '#313961', weight: 0.25 },
        { id: 'icosagon', name: 'Icosagon (20-gon)', cat: 'labyrinth', render: 'poly', sides: 20, radius: 62, hp: 2200, score: 4200, fill: '#a78bfa', stroke: '#6d28d9', weight: 0.7 },
        { id: 'mega_hyper_gon', name: 'trihectotetracontapentatrihectononacontaeicosaenneapentahectoicosahexacontahexadihectotetracontadidihectotriacontadihectaenneacontaenneapentahectadecacontatetrahexahectotetracontaenneaheptadecacontaheptadecacontatetrahexahectoenneacontaenneaheptahectohexacontaheptaheptahectoenneacontaenneatetrahectoenneacontienneatrihectohexacontahenenneahectotriacontatetrahexaheptohexacontapentatetrahectotriacontaheptaenneahectohexacontaheptatetrahectononacontadiheptahectohexacontahexadecacontatetratrihectoenneacontaeptatrihectotetracontaoctagon', shortName: 'The 70-Digit Mega-Hyper-Gon', cat: 'labyrinth', render: 'megagon', sides: 120, radius: 210, hp: 5.55555e15, hpLabel: '5.55555 qa', score: 8.22474175e24, scoreLabel: '8.22474175 septillion', rarity: '1/2.4444 qi', rarityFormula: '1/2.4444 quintillion · ~3.45×10^69 sides!', fill: '#a855f7', stroke: '#ffffff', glow: '#38bdf8', rainbow: true, auraHalo: true, alwaysShowHp: true, knockbackResist: 0, weight: 0.03 },

        // ==================== RARE VARIANTS (SHINY / LEGENDARY / SHADOW / RAINBOW / TRANS) ====================
        { id: 'shiny_egg', name: 'Shiny Egg', cat: 'variant', render: 'circle', radius: 13, hp: 18, score: 50, fill: '#85e37d', stroke: '#5aa654', glow: '#85e37d', weight: 1.6 },
        { id: 'shiny_square', name: 'Shiny Square', cat: 'variant', render: 'poly', sides: 4, radius: 22, hp: 45, score: 150, fill: '#85e37d', stroke: '#5aa654', glow: '#85e37d', weight: 1.8 },
        { id: 'shiny_triangle', name: 'Shiny Triangle', cat: 'variant', render: 'poly', sides: 3, radius: 25, hp: 90, score: 300, fill: '#85e37d', stroke: '#5aa654', glow: '#85e37d', weight: 1.4 },
        { id: 'shiny_pentagon', name: 'Shiny Pentagon', cat: 'variant', render: 'poly', sides: 5, radius: 34, hp: 260, score: 900, fill: '#85e37d', stroke: '#5aa654', glow: '#85e37d', weight: 1.0 },
        { id: 'shiny_beta_pentagon', name: 'Shiny Beta Pentagon', cat: 'variant', render: 'poly', sides: 5, radius: 48, hp: 620, score: 3200, fill: '#85e37d', stroke: '#5aa654', glow: '#85e37d', weight: 0.55 },
        { id: 'shiny_alpha_pentagon', name: 'Shiny Alpha Pentagon', cat: 'variant', render: 'poly', sides: 5, radius: 74, hp: 2600, score: 12000, fill: '#85e37d', stroke: '#5aa654', glow: '#85e37d', weight: 0.3 },
        { id: 'shiny_hexagon', name: 'Shiny Hexagon', cat: 'variant', render: 'poly', sides: 6, radius: 38, hp: 480, score: 2100, fill: '#85e37d', stroke: '#5aa654', glow: '#85e37d', weight: 0.6 },

        { id: 'legendary_egg', name: 'Legendary Egg', cat: 'variant', render: 'circle', radius: 13, hp: 36, score: 180, fill: '#5ce1e6', stroke: '#349ea3', glow: '#5ce1e6', weight: 1.0 },
        { id: 'legendary_square', name: 'Legendary Square', cat: 'variant', render: 'poly', sides: 4, radius: 22, hp: 90, score: 500, fill: '#5ce1e6', stroke: '#349ea3', glow: '#5ce1e6', weight: 1.0 },
        { id: 'legendary_triangle', name: 'Legendary Triangle', cat: 'variant', render: 'poly', sides: 3, radius: 25, hp: 160, score: 950, fill: '#5ce1e6', stroke: '#349ea3', glow: '#5ce1e6', weight: 0.8 },
        { id: 'legendary_pentagon', name: 'Legendary Pentagon', cat: 'variant', render: 'poly', sides: 5, radius: 34, hp: 420, score: 2500, fill: '#5ce1e6', stroke: '#349ea3', glow: '#5ce1e6', weight: 0.6 },
        { id: 'legendary_beta_pentagon', name: 'Legendary Beta Pentagon', cat: 'variant', render: 'poly', sides: 5, radius: 48, hp: 980, score: 7500, fill: '#5ce1e6', stroke: '#349ea3', glow: '#5ce1e6', weight: 0.35 },
        { id: 'legendary_alpha_pentagon', name: 'Legendary Alpha Pentagon', cat: 'variant', render: 'poly', sides: 5, radius: 74, hp: 3800, score: 25000, fill: '#5ce1e6', stroke: '#349ea3', glow: '#5ce1e6', weight: 0.2 },
        { id: 'legendary_hexagon', name: 'Legendary Hexagon', cat: 'variant', render: 'poly', sides: 6, radius: 38, hp: 780, score: 6500, fill: '#5ce1e6', stroke: '#349ea3', glow: '#5ce1e6', weight: 0.4 },

        { id: 'shadow_egg', name: 'Shadow Egg', cat: 'variant', render: 'circle', radius: 13, hp: 50, score: 300, fill: '#3f4654', stroke: '#1e222a', alpha: 0.48, weight: 0.85 },
        { id: 'shadow_square', name: 'Shadow Square', cat: 'variant', render: 'poly', sides: 4, radius: 22, hp: 120, score: 800, fill: '#3f4654', stroke: '#1e222a', alpha: 0.48, weight: 0.9 },
        { id: 'shadow_triangle', name: 'Shadow Triangle', cat: 'variant', render: 'poly', sides: 3, radius: 25, hp: 200, score: 1300, fill: '#3f4654', stroke: '#1e222a', alpha: 0.48, weight: 0.7 },
        { id: 'shadow_pentagon', name: 'Shadow Pentagon', cat: 'variant', render: 'poly', sides: 5, radius: 34, hp: 480, score: 3200, fill: '#3f4654', stroke: '#1e222a', alpha: 0.48, weight: 0.5 },
        { id: 'shadow_beta_pentagon', name: 'Shadow Beta Pentagon', cat: 'variant', render: 'poly', sides: 5, radius: 48, hp: 1100, score: 9000, fill: '#3f4654', stroke: '#1e222a', alpha: 0.48, weight: 0.3 },
        { id: 'shadow_alpha_pentagon', name: 'Shadow Alpha Pentagon', cat: 'variant', render: 'poly', sides: 5, radius: 74, hp: 4200, score: 30000, fill: '#3f4654', stroke: '#1e222a', alpha: 0.48, weight: 0.2 },
        { id: 'shadow_hexagon', name: 'Shadow Hexagon', cat: 'variant', render: 'poly', sides: 6, radius: 38, hp: 820, score: 7800, fill: '#3f4654', stroke: '#1e222a', alpha: 0.48, weight: 0.35 },

        { id: 'rainbow_egg', name: 'Rainbow Egg', cat: 'variant', render: 'circle', radius: 13, hp: 65, score: 600, fill: '#ff5c8a', stroke: '#ffffff', rainbow: true, weight: 0.75 },
        { id: 'rainbow_square', name: 'Rainbow Square', cat: 'variant', render: 'poly', sides: 4, radius: 22, hp: 150, score: 1500, fill: '#ff5c8a', stroke: '#ffffff', rainbow: true, weight: 0.8 },
        { id: 'rainbow_triangle', name: 'Rainbow Triangle', cat: 'variant', render: 'poly', sides: 3, radius: 25, hp: 260, score: 2500, fill: '#ff5c8a', stroke: '#ffffff', rainbow: true, weight: 0.65 },
        { id: 'rainbow_pentagon', name: 'Rainbow Pentagon', cat: 'variant', render: 'poly', sides: 5, radius: 34, hp: 600, score: 6000, fill: '#ff5c8a', stroke: '#ffffff', rainbow: true, weight: 0.45 },
        { id: 'rainbow_beta_pentagon', name: 'Rainbow Beta Pentagon', cat: 'variant', render: 'poly', sides: 5, radius: 48, hp: 1400, score: 16000, fill: '#ff5c8a', stroke: '#ffffff', rainbow: true, weight: 0.25 },
        { id: 'rainbow_alpha_pentagon', name: 'Rainbow Alpha Pentagon', cat: 'variant', render: 'poly', sides: 5, radius: 74, hp: 5000, score: 50000, fill: '#ff5c8a', stroke: '#ffffff', rainbow: true, weight: 0.2 },
        { id: 'rainbow_hexagon', name: 'Rainbow Hexagon', cat: 'variant', render: 'poly', sides: 6, radius: 38, hp: 960, score: 14000, fill: '#ff5c8a', stroke: '#ffffff', rainbow: true, weight: 0.3 },

        { id: 'trans_egg', name: 'Trans Egg', cat: 'variant', render: 'circle', radius: 13, hp: 60, score: 450, fill: '#55cdfc', stroke: '#f7a8b8', trans: true, weight: 0.65 },
        { id: 'trans_square', name: 'Trans Square', cat: 'variant', render: 'poly', sides: 4, radius: 22, hp: 140, score: 1200, fill: '#55cdfc', stroke: '#f7a8b8', trans: true, weight: 0.7 },
        { id: 'trans_triangle', name: 'Trans Triangle', cat: 'variant', render: 'poly', sides: 3, radius: 25, hp: 220, score: 2200, fill: '#f7a8b8', stroke: '#55cdfc', trans: true, weight: 0.55 },
        { id: 'trans_pentagon', name: 'Trans Pentagon', cat: 'variant', render: 'poly', sides: 5, radius: 34, hp: 520, score: 5200, fill: '#ffffff', stroke: '#55cdfc', trans: true, weight: 0.4 },
        { id: 'trans_beta_pentagon', name: 'Trans Beta Pentagon', cat: 'variant', render: 'poly', sides: 5, radius: 48, hp: 1250, score: 14000, fill: '#55cdfc', stroke: '#f7a8b8', trans: true, weight: 0.25 },
        { id: 'trans_alpha_pentagon', name: 'Trans Alpha Pentagon', cat: 'variant', render: 'poly', sides: 5, radius: 74, hp: 4600, score: 42000, fill: '#f7a8b8', stroke: '#55cdfc', trans: true, weight: 0.18 },
        { id: 'trans_hexagon', name: 'Trans Hexagon', cat: 'variant', render: 'poly', sides: 6, radius: 38, hp: 860, score: 11000, fill: '#55cdfc', stroke: '#f7a8b8', trans: true, weight: 0.28 },

        // ==================== ALBINO (ULTRA-RARE PURE WHITE) ====================
        { id: 'albino_egg', name: 'Albino Egg', cat: 'albino', render: 'circle', radius: 13, hp: 85, score: 1200, fill: '#ffffff', stroke: '#94a3b8', glow: '#ffffff', weight: 0.6 },
        { id: 'albino_square', name: 'Albino Square', cat: 'albino', render: 'poly', sides: 4, radius: 22, hp: 200, score: 4000, fill: '#ffffff', stroke: '#94a3b8', glow: '#ffffff', weight: 0.65 },
        { id: 'albino_triangle', name: 'Albino Triangle', cat: 'albino', render: 'poly', sides: 3, radius: 25, hp: 340, score: 7500, fill: '#ffffff', stroke: '#94a3b8', glow: '#ffffff', weight: 0.55 },
        { id: 'albino_pentagon', name: 'Albino Pentagon', cat: 'albino', render: 'poly', sides: 5, radius: 34, hp: 780, score: 18000, fill: '#ffffff', stroke: '#94a3b8', glow: '#ffffff', weight: 0.45 },
        { id: 'albino_beta_pentagon', name: 'Albino Beta Pentagon', cat: 'albino', render: 'poly', sides: 5, radius: 48, hp: 1800, score: 45000, fill: '#ffffff', stroke: '#94a3b8', glow: '#ffffff', weight: 0.25 },
        { id: 'albino_alpha_pentagon', name: 'Albino Alpha Pentagon', cat: 'albino', render: 'poly', sides: 5, radius: 74, hp: 6200, score: 150000, fill: '#ffffff', stroke: '#94a3b8', glow: '#ffffff', weight: 0.18 },
        { id: 'albino_hexagon', name: 'Albino Hexagon', cat: 'albino', render: 'poly', sides: 6, radius: 38, hp: 1250, score: 32000, fill: '#ffffff', stroke: '#94a3b8', glow: '#ffffff', weight: 0.3 },

        // ==================== EPILEPSY (REMOVED RED-BLUE LEGACY — SAFE SLOW FADE) ====================
        { id: 'epilepsy_egg', name: 'Epilepsy Egg (Removed)', cat: 'epilepsy', render: 'circle', radius: 13, hp: 80, score: 1000, fill: '#ef4444', stroke: '#1d4ed8', epilepsy: true, weight: 0.55 },
        { id: 'epilepsy_square', name: 'Epilepsy Square (Removed)', cat: 'epilepsy', render: 'poly', sides: 4, radius: 22, hp: 180, score: 3500, fill: '#ef4444', stroke: '#1d4ed8', epilepsy: true, weight: 0.6 },
        { id: 'epilepsy_triangle', name: 'Epilepsy Triangle (Removed)', cat: 'epilepsy', render: 'poly', sides: 3, radius: 25, hp: 320, score: 6500, fill: '#ef4444', stroke: '#1d4ed8', epilepsy: true, weight: 0.5 },
        { id: 'epilepsy_pentagon', name: 'Epilepsy Pentagon (Removed)', cat: 'epilepsy', render: 'poly', sides: 5, radius: 34, hp: 720, score: 16000, fill: '#ef4444', stroke: '#1d4ed8', epilepsy: true, weight: 0.4 },
        { id: 'epilepsy_alpha_pentagon', name: 'Epilepsy Alpha Pentagon', cat: 'epilepsy', render: 'poly', sides: 5, radius: 74, hp: 5600, score: 120000, fill: '#ef4444', stroke: '#1d4ed8', epilepsy: true, weight: 0.16 },
        { id: 'epilepsy_hexagon', name: 'Epilepsy Hexagon (Removed)', cat: 'epilepsy', render: 'poly', sides: 6, radius: 38, hp: 1100, score: 28000, fill: '#ef4444', stroke: '#1d4ed8', epilepsy: true, weight: 0.25 },

        // ==================== RELICS (MAGIC MAZE) & ARMORED ====================
        { id: 'relic_square', name: 'Relic Square', cat: 'relic', render: 'relic_poly', sides: 4, radius: 28, hp: 520, score: 300000, fill: '#ffe869', stroke: '#475569', weight: 0.55 },
        { id: 'relic_triangle', name: 'Relic Triangle', cat: 'relic', render: 'relic_poly', sides: 3, radius: 32, hp: 820, score: 750000, fill: '#fc7677', stroke: '#475569', weight: 0.45 },
        { id: 'relic_pentagon', name: 'Relic Pentagon', cat: 'relic', render: 'relic_poly', sides: 5, radius: 42, hp: 1600, score: 2500000, fill: '#768dfc', stroke: '#475569', weight: 0.35 },
        { id: 'relic_beta_pentagon', name: 'Relic Beta Pentagon', cat: 'relic', render: 'relic_poly', sides: 5, radius: 56, hp: 3200, score: 10000000, fill: '#768dfc', stroke: '#475569', weight: 0.2 },
        { id: 'relic_alpha_pentagon', name: 'Relic Alpha Pentagon', cat: 'relic', render: 'relic_poly', sides: 5, radius: 80, hp: 8500, score: 50000000, fill: '#768dfc', stroke: '#475569', weight: 0.12 },
        { id: 'armored_square', name: 'Armored Square', cat: 'relic', render: 'poly', sides: 4, radius: 25, hp: 180, score: 180, fill: '#ffe869', stroke: '#64748b', armored: true, weight: 1.4 },
        { id: 'armored_triangle', name: 'Armored Triangle', cat: 'relic', render: 'poly', sides: 3, radius: 28, hp: 320, score: 380, fill: '#fc7677', stroke: '#64748b', armored: true, weight: 1.1 },
        { id: 'armored_pentagon', name: 'Armored Pentagon', cat: 'relic', render: 'poly', sides: 5, radius: 38, hp: 780, score: 1200, fill: '#768dfc', stroke: '#64748b', armored: true, weight: 0.8 },
        { id: 'armored_hexagon', name: 'Armored Hexagon', cat: 'relic', render: 'poly', sides: 6, radius: 42, hp: 1350, score: 2400, fill: '#3de3a6', stroke: '#64748b', armored: true, weight: 0.55 },

        // ==================== DELETED / REMOVED / LEGACY ====================
        { id: 'old_square', name: 'Old Square (Legacy)', cat: 'deleted', render: 'poly', sides: 4, radius: 23, hp: 25, score: 15, fill: '#ffeb3b', stroke: '#a18f17', sharp: true, weight: 2.0 },
        { id: 'old_triangle', name: 'Old Triangle (Legacy)', cat: 'deleted', render: 'poly', sides: 3, radius: 26, hp: 55, score: 35, fill: '#ff5e5e', stroke: '#9e2e2e', sharp: true, weight: 1.8 },
        { id: 'alpha_square', name: 'Alpha Square (Deleted)', cat: 'deleted', render: 'poly', sides: 4, radius: 68, hp: 1400, score: 1800, fill: '#ffe869', stroke: '#bfae4e', weight: 0.6 },
        { id: 'alpha_triangle', name: 'Alpha Triangle (Deleted)', cat: 'deleted', render: 'poly', sides: 3, radius: 72, hp: 1600, score: 2000, fill: '#fc7677', stroke: '#bd5859', weight: 0.6 },
        { id: 'green_square', name: 'Old Green Square', cat: 'deleted', render: 'poly', sides: 4, radius: 22, hp: 80, score: 1000, fill: '#00ff55', stroke: '#009933', glow: '#00ff55', weight: 1.1 },
        { id: 'green_triangle', name: 'Old Green Triangle', cat: 'deleted', render: 'poly', sides: 3, radius: 25, hp: 150, score: 2500, fill: '#00ff55', stroke: '#009933', glow: '#00ff55', weight: 0.85 },
        { id: 'green_pentagon', name: 'Old Green Pentagon', cat: 'deleted', render: 'poly', sides: 5, radius: 34, hp: 400, score: 13000, fill: '#00ff55', stroke: '#009933', glow: '#00ff55', weight: 0.6 },

        { id: 'crasher', name: 'Crasher', cat: 'deleted', render: 'poly', sides: 3, radius: 18, hp: 55, score: 75, fill: '#f177dd', stroke: '#a84497', chase: true, weight: 3.0 },
        { id: 'beta_crasher', name: 'Beta Crasher', cat: 'deleted', render: 'poly', sides: 3, radius: 26, hp: 120, score: 180, fill: '#f177dd', stroke: '#a84497', chase: true, weight: 1.2 },
        { id: 'old_crasher', name: 'Big Old Crasher', cat: 'deleted', render: 'poly', sides: 3, radius: 32, hp: 180, score: 260, fill: '#f177dd', stroke: '#a84497', chase: true, weight: 1.0 },
        { id: 'alpha_crasher', name: 'Alpha Crasher', cat: 'deleted', render: 'poly', sides: 3, radius: 46, hp: 460, score: 850, fill: '#f177dd', stroke: '#a84497', chase: true, weight: 0.55 },
        { id: 'sentry_gun', name: 'Old Sentry (Gun)', cat: 'deleted', render: 'sentry', radius: 30, hp: 220, score: 450, fill: '#f177dd', stroke: '#a84497', sentryType: 'gun', weight: 1.0 },
        { id: 'sentry_swarm', name: 'Old Sentry (Swarm)', cat: 'deleted', render: 'sentry', radius: 30, hp: 220, score: 450, fill: '#f177dd', stroke: '#a84497', sentryType: 'swarm', weight: 0.8 },
        { id: 'sentry_trap', name: 'Old Sentry (Trap)', cat: 'deleted', render: 'sentry', radius: 30, hp: 240, score: 500, fill: '#f177dd', stroke: '#a84497', sentryType: 'trap', weight: 0.8 },

        { id: 'gem', name: 'Gem (Small Cyan Hex)', cat: 'deleted', render: 'gem', radius: 17, hp: 45, score: 666, fill: '#5ce1e6', stroke: '#0e7490', glow: '#5ce1e6', weight: 1.5 },
        { id: 'jewel', name: 'Jewel (Deleted Yellow Hex)', cat: 'deleted', render: 'gem', radius: 19, hp: 90, score: 13000, fill: '#ffe869', stroke: '#a18f17', glow: '#ffe869', weight: 1.0 },
        { id: 'relic', name: 'Old Relic (Deleted)', cat: 'deleted', render: 'relic', radius: 38, hp: 500, score: 1200, fill: '#5eead4', stroke: '#0f766e', weight: 0.7 },
        { id: 'splitter', name: 'Splitter (Deleted)', cat: 'deleted', render: 'splitter', sides: 6, radius: 34, hp: 180, score: 320, fill: '#2dd4bf', stroke: '#0f766e', splitInto: 'triangle', splitCount: 3, weight: 1.2 },
        { id: 'rock', name: 'Rock (Removed)', cat: 'deleted', render: 'rock', radius: 36, hp: 380, score: 150, fill: '#9ca3af', stroke: '#4b5563', weight: 1.6 },
        { id: 'boulder', name: 'Boulder (Removed)', cat: 'deleted', render: 'rock', radius: 56, hp: 900, score: 400, fill: '#8b8378', stroke: '#4a433b', weight: 0.9 },
        { id: 'maze_wall', name: 'Old Maze Wall', cat: 'deleted', render: 'wall', radius: 44, hp: 1500, score: 500, fill: '#8f939a', stroke: '#55585f', weight: 0.7 },
        { id: 'star_shape', name: 'Old Star (Deleted)', cat: 'deleted', render: 'star', points: 5, radius: 32, hp: 220, score: 650, fill: '#fde047', stroke: '#ca8a04', weight: 1.1 },
        { id: 'big_egg', name: 'Giant Egg (Deleted)', cat: 'deleted', render: 'circle', radius: 50, hp: 600, score: 900, fill: '#f8fafc', stroke: '#94a3b8', weight: 0.7 },
        { id: 'egg_cluster', name: 'Egg Trio (Deleted)', cat: 'deleted', render: 'egg_trio', radius: 26, hp: 60, score: 90, fill: '#f2f2f2', stroke: '#9ca3af', weight: 1.1 },
        { id: 'donut', name: 'Donut Ring (Deleted)', cat: 'deleted', render: 'donut', radius: 32, hp: 200, score: 420, fill: '#fbbf24', stroke: '#b45309', weight: 0.9 },
        { id: 'glitch_shape', name: 'Glitch Cube (Dev)', cat: 'deleted', render: 'glitch', radius: 28, hp: 300, score: 1337, fill: '#ff00ff', stroke: '#000000', weight: 0.65 },
        { id: 'void_shape', name: 'Void Singularity (Dev)', cat: 'deleted', render: 'void', radius: 36, hp: 900, score: 3000, fill: '#0b0417', stroke: '#a855f7', weight: 0.45 },

        // ==================== 3D / PLATONIC & FRACTAL SHAPES ====================
        { id: 'tetrahedron', name: 'Tetrahedron (Platonic)', cat: 'solid3d', render: 'tetrahedron', radius: 32, hp: 380, score: 1400, fill: '#fb7185', stroke: '#9f1239', weight: 1.0 },
        { id: 'cube_3d', name: '3D Cube (Platonic)', cat: 'solid3d', render: 'cube3d', radius: 32, hp: 420, score: 1600, fill: '#38bdf8', stroke: '#0369a1', weight: 1.0 },
        { id: 'shiny_cube_3d', name: 'Shiny 3D Cube', cat: 'solid3d', render: 'cube3d', radius: 32, hp: 820, score: 18000, fill: '#85e37d', stroke: '#3f8a3a', glow: '#85e37d', weight: 0.4 },
        { id: 'epilepsy_cube_3d', name: 'Epilepsy Cube (Removed)', cat: 'solid3d', render: 'cube3d', radius: 32, hp: 1100, score: 120000, fill: '#ef4444', stroke: '#1d4ed8', epilepsy: true, weight: 0.25 },
        { id: 'tesseract', name: 'Tesseract 4D', cat: 'solid3d', render: 'tesseract', radius: 40, hp: 1200, score: 5000, fill: '#c084fc', stroke: '#581c87', glow: '#c084fc', weight: 0.55 },
        { id: 'albino_tesseract', name: 'Albino Tesseract', cat: 'solid3d', render: 'tesseract', radius: 40, hp: 2400, score: 250000, fill: '#ffffff', stroke: '#94a3b8', glow: '#ffffff', weight: 0.18 },
        { id: 'octahedron', name: 'Octahedron (Platonic)', cat: 'solid3d', render: 'octahedron', radius: 34, hp: 500, score: 1900, fill: '#f472b6', stroke: '#9d174d', weight: 0.85 },
        { id: 'icosahedron', name: 'Icosahedron (Platonic)', cat: 'solid3d', render: 'icosahedron', radius: 38, hp: 760, score: 2800, fill: '#34d399', stroke: '#047857', weight: 0.7 },
        { id: 'rainbow_icosahedron', name: 'Rainbow Icosahedron', cat: 'solid3d', render: 'icosahedron', radius: 38, hp: 1800, score: 95000, fill: '#ff5c8a', stroke: '#ffffff', rainbow: true, weight: 0.2 },
        { id: 'dodecahedron', name: 'Dodecahedron (Platonic)', cat: 'solid3d', render: 'dodecahedron', radius: 40, hp: 880, score: 3200, fill: '#fbbf24', stroke: '#92400e', weight: 0.65 },
        { id: 'legendary_dodecahedron', name: 'Legendary Dodecahedron', cat: 'solid3d', render: 'dodecahedron', radius: 40, hp: 2100, score: 85000, fill: '#5ce1e6', stroke: '#0e7490', glow: '#5ce1e6', weight: 0.2 },
        { id: 'klein_bottle', name: 'Klein Bottle', cat: 'solid3d', render: 'klein_bottle', radius: 46, hp: 4850, score: 17300, fill: '#22d3ee', stroke: '#0e7490', glow: '#818cf8', weight: 0.45 },
        { id: 'hexa_sphericon', name: 'Hexa Sphericon', cat: 'solid3d', render: 'hexa_sphericon', radius: 42, hp: 2740, score: 9650, fill: '#f59e0b', stroke: '#78350f', weight: 0.55 },
        { id: 'oloid', name: 'Oloid', cat: 'solid3d', render: 'oloid', radius: 44, hp: 1620, score: 6180, fill: '#e2e8f0', stroke: '#475569', glow: '#cbd5e1', weight: 0.6 },
        { id: 'gomboc', name: 'Gömböc', cat: 'solid3d', render: 'gomboc', radius: 40, hp: 3390, score: 11111, fill: '#fb7185', stroke: '#881337', weight: 0.5 },
        { id: 'pseudosphere', name: 'Pseudosphere', cat: 'solid3d', render: 'pseudosphere', radius: 48, hp: 5120, score: 21400, fill: '#14b8a6', stroke: '#115e59', glow: '#2dd4bf', weight: 0.42 },
        { id: 'hypersphere', name: 'Hypersphere (4D)', cat: 'solid3d', render: 'hypersphere', radius: 52, hp: 8888, score: 44444, fill: '#8b5cf6', stroke: '#3b0764', glow: '#c084fc', auraHalo: true, weight: 0.35 },
        // ---- Topology & Non-Orientable Surfaces ----
        { id: 'mobius_strip', name: 'Möbius Strip', cat: 'solid3d', render: 'mobius_strip', radius: 46, hp: 2340, score: 8765, fill: '#f472b6', stroke: '#0f172a', glow: '#38bdf8' },
        { id: 'boys_surface', name: "Boy's Surface", cat: 'solid3d', render: 'boys_surface', radius: 48, hp: 6420, score: 29100, fill: '#fbbf24', stroke: '#4c0519', glow: '#ec4899' },
        { id: 'roman_surface', name: 'Roman Surface', cat: 'solid3d', render: 'roman_surface', radius: 46, hp: 5790, score: 24680, fill: '#a78bfa', stroke: '#1e1b4b', glow: '#2dd4bf' },
        { id: 'cross_cap', name: 'Cross-Cap', cat: 'solid3d', render: 'cross_cap', radius: 44, hp: 3180, score: 13200, fill: '#fb923c', stroke: '#7c2d12' },
        { id: 'torus_3d', name: 'Torus (3D)', cat: 'solid3d', render: 'torus_3d', radius: 44, hp: 1920, score: 7400, fill: '#38bdf8', stroke: '#0c4a6e' },
        { id: 'double_torus', name: 'Double Torus (Genus-2)', cat: 'solid3d', render: 'double_torus', radius: 50, hp: 3650, score: 15800, fill: '#818cf8', stroke: '#1e1b4b', glow: '#c084fc' },
        { id: 'triple_torus', name: 'Triple Torus (Genus-3)', cat: 'solid3d', render: 'triple_torus', radius: 52, hp: 7210, score: 31415, fill: '#2dd4bf', stroke: '#134e4a', glow: '#38bdf8' },
        { id: 'horn_torus', name: 'Horn Torus', cat: 'solid3d', render: 'horn_torus', radius: 45, hp: 4120, score: 18400, fill: '#fde047', stroke: '#78350f' },
        // ---- Minimal Surfaces & Curved Manifolds ----
        { id: 'enneper_surface', name: 'Enneper Surface', cat: 'solid3d', render: 'enneper_surface', radius: 47, hp: 4560, score: 19200, fill: '#34d399', stroke: '#064e3b', glow: '#0ea5e9' },
        { id: 'catenoid', name: 'Catenoid', cat: 'solid3d', render: 'catenoid', radius: 44, hp: 2890, score: 11900, fill: '#67e8f9', stroke: '#164e63' },
        { id: 'helicoid', name: 'Helicoid', cat: 'solid3d', render: 'helicoid', radius: 46, hp: 3340, score: 14700, fill: '#f472b6', stroke: '#581c87' },
        { id: 'costa_surface', name: 'Costa Surface', cat: 'solid3d', render: 'costa_surface', radius: 48, hp: 6880, score: 27300, fill: '#facc15', stroke: '#7c2d12' },
        { id: 'gyroid', name: 'Gyroid', cat: 'solid3d', render: 'gyroid', radius: 48, hp: 7777, score: 33333, fill: '#2dd4bf', stroke: '#0f172a', glow: '#818cf8' },
        { id: 'gabriels_horn', name: "Gabriel's Horn", cat: 'solid3d', render: 'gabriels_horn', radius: 46, hp: 9120, score: 41500, fill: '#fbbf24', stroke: '#78350f', glow: '#fde68a' },
        // ---- Mathematical Knots & Links ----
        { id: 'trefoil_knot', name: 'Trefoil Knot', cat: 'solid3d', render: 'trefoil_knot', radius: 44, hp: 2630, score: 10800, fill: '#f472b6', stroke: '#831843' },
        { id: 'figure_eight_knot', name: 'Figure-Eight Knot', cat: 'solid3d', render: 'figure_eight_knot', radius: 45, hp: 3480, score: 13900, fill: '#60a5fa', stroke: '#1e3a8a' },
        { id: 'cinquefoil_knot', name: 'Cinquefoil Knot', cat: 'solid3d', render: 'cinquefoil_knot', radius: 46, hp: 4390, score: 18100, fill: '#4ade80', stroke: '#14532d' },
        { id: 'borromean_rings', name: 'Borromean Rings', cat: 'solid3d', render: 'borromean_rings', radius: 44, hp: 5250, score: 22222, fill: '#3b82f6', stroke: '#0f172a' },
        { id: 'hopf_link', name: 'Hopf Link', cat: 'solid3d', render: 'hopf_link', radius: 43, hp: 2980, score: 12345, fill: '#38bdf8', stroke: '#0c4a6e', glow: '#f472b6' },
        { id: 'lissajous_knot', name: 'Lissajous Knot', cat: 'solid3d', render: 'lissajous_knot', radius: 46, hp: 6040, score: 25600, fill: '#a78bfa', stroke: '#3b0764' },
        // ---- Higher-Dimensional & Archimedean Polytopes ----
        { id: 'cell_24', name: '24-Cell (4D)', cat: 'solid3d', render: 'cell_24', radius: 50, hp: 12400, score: 62400, fill: '#38bdf8', stroke: '#082f49', glow: '#bae6fd' },
        { id: 'cell_120', name: '120-Cell (4D)', cat: 'solid3d', render: 'cell_120', radius: 56, hp: 28500, score: 120000, fill: '#c084fc', stroke: '#2e1065', glow: '#e9d5ff' },
        { id: 'cell_600', name: '600-Cell (4D)', cat: 'solid3d', render: 'cell_600', radius: 58, hp: 44600, score: 600000, fill: '#fbbf24', stroke: '#451a03', glow: '#fde68a' },
        { id: 'rhombicuboctahedron', name: 'Rhombicuboctahedron', cat: 'solid3d', render: 'rhombicuboctahedron', radius: 44, hp: 3820, score: 16400, fill: '#f97316', stroke: '#7c2d12', glow: '#fef3c7' },
        // ---- Paradox, Extra-Dimensional & Contagious Shapes ----
        { id: 'penrose_triangle', name: 'The Penrose Triangle', cat: 'solid3d', render: 'penrose_triangle', radius: 56, hp: 16500, score: 125000, fill: '#38bdf8', stroke: '#0c4a6e', glow: '#fde047', penrose: true },
        { id: 'godelian_paradox', name: 'The Gödelian Paradox', cat: 'solid3d', render: 'godelian_paradox', radius: 52, hp: 28000, score: 250000, fill: '#0f172a', stroke: '#22d3ee', glow: '#f43f5e', godelian: true },
        { id: 'calabi_yau', name: 'The Calabi-Yau Manifold (6D)', cat: 'solid3d', render: 'calabi_yau', radius: 62, hp: 42000, score: 480000, fill: '#a855f7', stroke: '#3b0764', glow: '#f5d0fe', calabiYau: true },
        { id: 'strangelet', name: 'The Strangelet', cat: 'deleted', render: 'strangelet', radius: 19, hp: 190, score: 4200, fill: '#d946ef', stroke: '#4a044e', glow: '#e879f9', strangelet: true, chase: true },
        { id: 'hyperbolic_tiling', name: 'The Hyperbolic Tiling', cat: 'solid3d', render: 'hyperbolic_tiling', radius: 68, hp: 31500, score: 320000, fill: '#2dd4bf', stroke: '#0f172a', glow: '#2dd4bf', hyperbolic: true },
        // ---- 18 Real ODE / Map Strange Attractors ----
        { id: 'attr_lorenz', name: 'Lorenz Attractor', cat: 'attractor', render: 'attr_lorenz', radius: 64, hp: 18400, score: 94200, fill: '#38bdf8', stroke: '#0f172a', glow: '#f472b6' },
        { id: 'attr_rossler', name: 'Rössler Attractor', cat: 'attractor', render: 'attr_rossler', radius: 60, hp: 14700, score: 71300, fill: '#fbbf24', stroke: '#0f172a', glow: '#ef4444' },
        { id: 'attr_aizawa', name: 'Aizawa Attractor', cat: 'attractor', render: 'attr_aizawa', radius: 62, hp: 23900, score: 118500, fill: '#22d3ee', stroke: '#0f172a', glow: '#a855f7' },
        { id: 'attr_thomas', name: 'Thomas Attractor', cat: 'attractor', render: 'attr_thomas', radius: 60, hp: 16800, score: 82400, fill: '#34d399', stroke: '#0f172a', glow: '#38bdf8' },
        { id: 'attr_halvorsen', name: 'Halvorsen Attractor', cat: 'attractor', render: 'attr_halvorsen', radius: 64, hp: 27600, score: 134000, fill: '#f43f5e', stroke: '#0f172a', glow: '#fde047' },
        { id: 'attr_chen', name: 'Chen Attractor', cat: 'attractor', render: 'attr_chen', radius: 62, hp: 21300, score: 103700, fill: '#a78bfa', stroke: '#0f172a', glow: '#22d3ee' },
        { id: 'attr_dadras', name: 'Dadras Attractor', cat: 'attractor', render: 'attr_dadras', radius: 64, hp: 29400, score: 148200, fill: '#fb923c', stroke: '#0f172a', glow: '#ec4899' },
        { id: 'attr_sprott', name: 'Sprott-Linz B Attractor', cat: 'attractor', render: 'attr_sprott', radius: 58, hp: 12900, score: 63800, fill: '#4ade80', stroke: '#0f172a', glow: '#facc15' },
        { id: 'attr_four_wing', name: 'Four-Wing Attractor', cat: 'attractor', render: 'attr_four_wing', radius: 64, hp: 31800, score: 162000, fill: '#60a5fa', stroke: '#0f172a', glow: '#34d399' },
        { id: 'attr_rabinovich', name: 'Rabinovich–Fabrikant', cat: 'attractor', render: 'attr_rabinovich', radius: 66, hp: 35600, score: 184500, fill: '#e879f9', stroke: '#0f172a', glow: '#38bdf8' },
        { id: 'attr_burke_shaw', name: 'Burke–Shaw Attractor', cat: 'attractor', render: 'attr_burke_shaw', radius: 62, hp: 19900, score: 98100, fill: '#fb7185', stroke: '#0f172a', glow: '#fb923c' },
        { id: 'attr_arneodo', name: 'Arneodo Attractor', cat: 'attractor', render: 'attr_arneodo', radius: 60, hp: 15200, score: 74900, fill: '#facc15', stroke: '#0f172a', glow: '#4ade80' },
        { id: 'attr_lu_chen', name: 'Lü–Chen Attractor', cat: 'attractor', render: 'attr_lu_chen', radius: 62, hp: 24800, score: 126400, fill: '#2dd4bf', stroke: '#0f172a', glow: '#818cf8' },
        { id: 'attr_qi_chen', name: 'Qi–Chen Attractor', cat: 'attractor', render: 'attr_qi_chen', radius: 64, hp: 38200, score: 199000, fill: '#f472b6', stroke: '#0f172a', glow: '#fde047' },
        { id: 'attr_shimizu', name: 'Shimizu–Morioka', cat: 'attractor', render: 'attr_shimizu', radius: 60, hp: 17500, score: 86700, fill: '#93c5fd', stroke: '#0f172a', glow: '#c084fc' },
        { id: 'attr_tsucs2', name: 'TSUCS2 Attractor', cat: 'attractor', render: 'attr_tsucs2', radius: 66, hp: 41100, score: 214000, fill: '#fb923c', stroke: '#0f172a', glow: '#22d3ee' },
        { id: 'attr_dejong', name: 'De Jong Attractor', cat: 'attractor', render: 'attr_dejong', radius: 64, hp: 33333, score: 172000, fill: '#38bdf8', stroke: '#0f172a', glow: '#a855f7' },
        { id: 'attr_clifford', name: 'Clifford Attractor', cat: 'attractor', render: 'attr_clifford', radius: 64, hp: 36900, score: 191500, fill: '#34d399', stroke: '#0f172a', glow: '#f472b6' },
        // ---- Bonus Cosmic Merged Attractor Boss ----
        { id: 'all_attractors', name: 'All 18 Quadrillion Infinity Attractors', shortName: 'All Attractors ∞', cat: 'attractor', render: 'all_attractors', radius: 165, hp: 1.8e48, hpLabel: '1.8 quindecillion', score: 9.99e39, scoreLabel: '9.99 duodecillion', rarity: '1/18qa∞', rarityFormula: 'Superposition of every chaotic attractor in phase space (joke tier)', fill: '#a855f7', stroke: '#ffffff', glow: '#22d3ee', auraHalo: true, alwaysShowHp: true, knockbackResist: 0 },
        { id: 'ouanth_cuararan', name: "'Ouanth Cuararan", cat: 'boss', render: 'ouanth_cuararan', radius: 220, hp: 1e305, hpLabel: '9.42 Orillion', score: 1e305, scoreDaeillion: 44.867231, scoreLabel: '44.867231 Daeillion', rarity: '1/366.87 Yauillion', rarityFormula: "1 in 366.87 Yauillion (1 yauillion = 1 sextillion × Bowers' last -illion; 1 orillion = 1 million×; 1 daeillion = 1 quadrillion×) — blue fractal that glitches into extra dimensions!", fill: '#0284c7', stroke: '#e0f2fe', glow: '#38bdf8', auraHalo: true, alwaysShowHp: true, knockbackResist: 0, weight: 0 },
        { id: 'mirror_cathedral', name: 'Mirror-Dimension Cathedral', cat: 'boss', render: 'mirror_cathedral', radius: 195, hp: 7.77e54, hpLabel: '7.77 septendecillion', score: 5.55e42, scoreLabel: '5.55 tredecillion', rarity: '1/7^7^7^55', rarityFormula: 'Spiral Gothic cathedral folding through the Mirror Dimension; cycles 7 colors every 5.5s', fill: '#e879f9', stroke: '#ffffff', glow: '#fbbf24', auraHalo: true, alwaysShowHp: true, knockbackResist: 0, weight: 0 },
        { id: 'sierpinski', name: 'Sierpinski Fractal', cat: 'fractal', render: 'sierpinski', radius: 195, hp: 4.21e44, hpLabel: '421 tredecillion', score: 9.81e34, scoreLabel: '98.1 decillion', rarity: '1/10^10^42', rarityFormula: '1/3^3^3^3 (pure stupid triangle recursion)', fill: '#fb7185', stroke: '#9f1239', alwaysShowHp: true, knockbackResist: 0, weight: 0.04 },
        { id: 'mandelbrot_fractal', name: 'Mandelbrot Fractal', rarity: '1/10^10^10^10^2466', rarityFormula: '1/8^4^8^4^8^4 = 1/8^(4^(8^(4^4096))) ≈ 1/10^(10^(10^(10^2,465.99)))', cat: 'fractal', render: 'mandelbrot', radius: 260, hp: 1.112e38, hpLabel: '111.2 undecillion', score: 8.842e28, scoreLabel: '88.42 octillion', fill: '#312e81', stroke: '#38bdf8', glow: '#a855f7', auraHalo: true, alwaysShowHp: true, knockbackResist: 0, weight: 0.04 },
        { id: 'julia_fractal', name: 'Julia Set Fractal', cat: 'fractal', render: 'fractal_img', fractalId: 'julia', radius: 235, hp: 6.94e53, hpLabel: '694 sexdecillion', score: 4.20e39, scoreLabel: '4.20 duodecillion', rarity: '1/10^10^10^99', rarityFormula: '1/(7^7^7^7) — beyond googolplex by a mile!', glow: '#818cf8', auraHalo: true, alwaysShowHp: true, knockbackResist: 0, weight: 0.03 },
        { id: 'burning_ship_fractal', name: 'Burning Ship Fractal', cat: 'fractal', render: 'fractal_img', fractalId: 'burning_ship', radius: 250, hp: 9.99e63, hpLabel: '9.99 vigintillion', score: 7.77e45, scoreLabel: '7.77 quattuordecillion', rarity: '1/10^10^10^666', rarityFormula: '1/(666^666^666^666) — forged inside a star!', glow: '#f97316', auraHalo: true, alwaysShowHp: true, knockbackResist: 0, weight: 0.03 },
        { id: 'tricorn_fractal', name: 'Tricorn (Mandelbar)', cat: 'fractal', render: 'fractal_img', fractalId: 'tricorn', radius: 240, hp: 3.14e48, hpLabel: '3.14 quindecillion', score: 1.618e36, scoreLabel: '1.62 undecillion', rarity: '1/10^10^10^314', rarityFormula: '1/((π×10^9)^9^9^9)', glow: '#c084fc', auraHalo: true, alwaysShowHp: true, knockbackResist: 0, weight: 0.03 },
        { id: 'multibrot3_fractal', name: 'Multibrot (z³ + c)', cat: 'fractal', render: 'fractal_img', fractalId: 'multibrot3', radius: 240, hp: 8.08e56, hpLabel: '808 septendecillion', score: 3.33e41, scoreLabel: '333 duodecillion', rarity: '1/10^10^3^3^3^3', rarityFormula: '1/3^(3^(3^(3^(3^3))))', glow: '#2dd4bf', auraHalo: true, alwaysShowHp: true, knockbackResist: 0, weight: 0.03 },
        { id: 'multibrot5_fractal', name: 'Multibrot (z⁵ + c)', cat: 'fractal', render: 'fractal_img', fractalId: 'multibrot5', radius: 255, hp: 5.55e72, hpLabel: '5.55 tresvigintillion', score: 5.55e55, scoreLabel: '55.5 septendecillion', rarity: '1/10↑↑5(5)', rarityFormula: '1/(5^5^5^5^5) — pentational nonsense!', glow: '#f472b6', auraHalo: true, alwaysShowHp: true, knockbackResist: 0, weight: 0.03 },
        { id: 'newton_fractal', name: 'Newton Fractal (z³−1)', cat: 'fractal', render: 'fractal_img', fractalId: 'newton', radius: 240, hp: 1.23e42, hpLabel: '1.23 tredecillion', score: 9.87e31, scoreLabel: '98.7 nonillion', rarity: '1/10^10^10^1687', rarityFormula: '1/(1687^1687^1687) — Sir Isaac Newton approves!', glow: '#38e59b', auraHalo: true, alwaysShowHp: true, knockbackResist: 0, weight: 0.03 },
        { id: 'phoenix_fractal', name: 'Phoenix Fractal', cat: 'fractal', render: 'fractal_img', fractalId: 'phoenix', radius: 245, hp: 8.88e60, hpLabel: '888 novemdecillion', score: 6.18e46, scoreLabel: '61.8 quattuordecillion', rarity: '1/10^10^10^2026', rarityFormula: '1/(99^99^99^99) — rises from the ashes!', glow: '#fb7185', auraHalo: true, alwaysShowHp: true, knockbackResist: 0, weight: 0.03 },
        { id: 'barnsley_fern', name: 'Barnsley Fern', cat: 'fractal', render: 'fractal_img', fractalId: 'barnsley_fern', radius: 240, hp: 4.44e35, hpLabel: '444 decillion', score: 2.71e27, scoreLabel: '2.71 octillion', rarity: '1/10^10^420', rarityFormula: '1/2^(2^(2^(420))) — infinite jungle leaf!', glow: '#4ade80', auraHalo: true, alwaysShowHp: true, knockbackResist: 0, weight: 0.03 },
        { id: 'dragon_curve', name: 'Heighway Dragon Curve', cat: 'fractal', render: 'fractal_img', fractalId: 'dragon_curve', radius: 245, hp: 9.99e81, hpLabel: '999 sexvigintillion', score: 1.99e62, scoreLabel: '199 novemdecillion', rarity: '1/10↑↑12', rarityFormula: '1/(10^10^10^10^10^10^10^10^10^10^10^10)', glow: '#facc15', auraHalo: true, alwaysShowHp: true, knockbackResist: 0, weight: 0.03 },
        { id: 'koch_snowflake', name: 'Koch Snowflake', cat: 'fractal', render: 'fractal_img', fractalId: 'koch_snowflake', radius: 235, hp: 6.66e39, hpLabel: '6.66 duodecillion', score: 7.77e30, scoreLabel: '7.77 nonillion', rarity: '1/10^10^10^12', rarityFormula: 'Infinite perimeter, finite area, absurd HP!', glow: '#38bdf8', auraHalo: true, alwaysShowHp: true, knockbackResist: 0, weight: 0.03 },
        { id: 'sierpinski_carpet', name: 'Sierpinski Carpet', cat: 'fractal', render: 'fractal_img', fractalId: 'sierpinski_carpet', radius: 225, hp: 8.18e51, hpLabel: '818 quindecillion', score: 6.46e40, scoreLabel: '64.6 duodecillion', rarity: '1/8^8^8^8^8', rarityFormula: '1/(8^8^8^8^8) — 8 holes forever!', glow: '#facc15', auraHalo: true, alwaysShowHp: true, knockbackResist: 0, weight: 0.03 },
        { id: 'apollonian_gasket', name: 'Apollonian Gasket', cat: 'fractal', render: 'fractal_img', fractalId: 'apollonian', radius: 235, hp: 3.60e69, hpLabel: '3.60 duovigintillion', score: 3.60e51, scoreLabel: '3.60 sexdecillion', rarity: '1/10^10^10^3600', rarityFormula: '1/(∞ circles tangent forever)', glow: '#38bdf8', auraHalo: true, alwaysShowHp: true, knockbackResist: 0, weight: 0.03 },
        { id: 'menger_sponge', name: 'Menger Sponge', cat: 'fractal', render: 'fractal_img', fractalId: 'menger_sponge', radius: 235, hp: 2.02e90, hpLabel: '2.02 novemvigintillion', score: 2.02e69, scoreLabel: '2.02 duovigintillion', rarity: '1/20↑↑20', rarityFormula: '1/20^(20^(20^(...))) — shatters recursively into 8 smaller Menger Sponges!', glow: '#fbbf24', auraHalo: true, alwaysShowHp: true, knockbackResist: 0, mengerSplit: true, weight: 0.03 },
        { id: 'pythagoras_tree', name: 'Pythagoras Tree', cat: 'fractal', render: 'fractal_img', fractalId: 'pythagoras_tree', radius: 245, hp: 1.41e45, hpLabel: '1.41 quattuordecillion', score: 3.14e35, scoreLabel: '314 decillion', rarity: '1/10^10^10^1414', rarityFormula: '1/((√2)^(√2)^...)^999999', glow: '#fb923c', auraHalo: true, alwaysShowHp: true, knockbackResist: 0, weight: 0.03 },
        { id: 'vicsek_fractal', name: 'Vicsek Cross Fractal', cat: 'fractal', render: 'fractal_img', fractalId: 'vicsek', radius: 220, hp: 5.05e57, hpLabel: '5.05 octodecillion', score: 5.05e43, scoreLabel: '50.5 tredecillion', rarity: '1/5^5^5^5^5^5', rarityFormula: '1/5↑↑6 — pure cross-grid infinity!', glow: '#38bdf8', auraHalo: true, alwaysShowHp: true, knockbackResist: 0, weight: 0.03 },
        { id: 'levy_c_curve', name: 'Lévy C Curve', cat: 'fractal', render: 'fractal_img', fractalId: 'levy_c', radius: 230, hp: 7.37e54, hpLabel: '737 sexdecillion', score: 4.54e39, scoreLabel: '4.54 duodecillion', rarity: '1/10^10^10^9999', rarityFormula: '1/10^(10^(10^9,999)) — lacework madness!', glow: '#a855f7', auraHalo: true, alwaysShowHp: true, knockbackResist: 0, weight: 0.03 },
        { id: 'gosper_curve', name: 'Gosper Flowsnake', cat: 'fractal', render: 'fractal_img', fractalId: 'gosper_curve', radius: 245, hp: 7.77e77, hpLabel: '777 quattuorvigintillion', score: 7.77e59, scoreLabel: '777 octodecillion', rarity: '1/7^7^7^7^7^7', rarityFormula: '1/7↑↑6 — hexagonal space-filling snake!', glow: '#34d399', auraHalo: true, alwaysShowHp: true, knockbackResist: 0, weight: 0.03 },
        { id: 'hilbert_curve', name: 'Hilbert Space Curve', cat: 'fractal', render: 'fractal_img', fractalId: 'hilbert_curve', radius: 225, hp: 9.87e100, hpLabel: '9.87 googol', score: 1.00e85, scoreLabel: '10^85 (stupid XP)', rarity: '1/GOOGOLPLEX^GOOGOL', rarityFormula: '1/(10^10^100)^(10^100) — fills the whole universe!', glow: '#22d3ee', auraHalo: true, alwaysShowHp: true, knockbackResist: 0, weight: 0.02 },
        { id: 'sorcerer_mandala_fractal', name: 'Sorcerer Mandala Fractal', cat: 'fractal', render: 'fractal_img', fractalId: 'sorcerer_mandala', radius: 245, hp: 1.44e65, hpLabel: '144 vigintillion', score: 8.88e47, scoreLabel: '888 quattuordecillion', rarity: '1/10^10^14000605', rarityFormula: '1 in 10^(10^14,000,605) — absorbs 7% of incoming dmg and reflects it back as an emerald spell bolt!', glow: '#34d399', auraHalo: true, alwaysShowHp: true, knockbackResist: 0, reflectPct: 0.07, weight: 0.03 },
        { id: 'radiant_pentagon', name: 'Radiant Pentagon', cat: 'variant', render: 'poly', sides: 5, radius: 42, hp: 1400, score: 45000, fill: '#fef08a', stroke: '#f59e0b', glow: '#fde047', weight: 0.45 },
        { id: 'golden_pentagon', name: 'Golden Pentagon', cat: 'variant', render: 'poly', sides: 5, radius: 38, hp: 900, score: 20000, fill: '#facc15', stroke: '#a16207', glow: '#facc15', weight: 0.5 },
        { id: 'obsidian_hexagon', name: 'Obsidian Hexagon', cat: 'variant', render: 'poly', sides: 6, radius: 42, hp: 1600, score: 38000, fill: '#1e1b4b', stroke: '#6366f1', glow: '#6366f1', weight: 0.35 },
        { id: 'crimson_square', name: 'Blood / Crimson Square', cat: 'variant', render: 'poly', sides: 4, radius: 24, hp: 260, score: 6500, fill: '#dc2626', stroke: '#7f1d1d', glow: '#ef4444', weight: 0.5 },
        { id: 'monochrome_pentagon', name: 'Monochrome Pentagon', cat: 'variant', render: 'poly', sides: 5, radius: 36, hp: 680, score: 12000, fill: '#64748b', stroke: '#0f172a', weight: 0.45 },
        { id: 'beta_nonagon', name: 'Beta Nonagon', cat: 'labyrinth', render: 'poly', sides: 9, radius: 66, hp: 2200, score: 3800, fill: '#ff78b9', stroke: '#bd5285', weight: 0.8 },
        { id: 'alpha_nonagon', name: 'Alpha Nonagon', cat: 'labyrinth', render: 'poly', sides: 9, radius: 88, hp: 5400, score: 9500, fill: '#ff78b9', stroke: '#bd5285', weight: 0.4 },
        { id: 'omega_nonagon', name: 'Omega Nonagon', cat: 'labyrinth', render: 'omega', sides: 9, radius: 102, hp: 9200, score: 22000, fill: '#ff78b9', stroke: '#8c2d5c', weight: 0.2 },

        // ==================== SEASONAL (REMOVED EVENT SHAPES) ====================
        { id: 'heart', name: 'Heart (Valentine)', cat: 'seasonal', render: 'heart', radius: 28, hp: 120, score: 350, fill: '#fb7185', stroke: '#be123c', weight: 0.9 },
        { id: 'pumpkin', name: 'Pumpkin (Halloween)', cat: 'seasonal', render: 'pumpkin', radius: 34, hp: 260, score: 666, fill: '#fb923c', stroke: '#9a3412', weight: 0.85 },
        { id: 'gift', name: 'Gift Box (Winter)', cat: 'seasonal', render: 'gift', radius: 30, hp: 200, score: 500, fill: '#ef4444', stroke: '#991b1b', weight: 0.85 },
        { id: 'snowflake', name: 'Snowflake (Winter)', cat: 'seasonal', render: 'snowflake', radius: 32, hp: 180, score: 450, fill: '#e0f2fe', stroke: '#38bdf8', weight: 0.85 },
        { id: 'clover', name: 'Clover (Lucky)', cat: 'seasonal', render: 'clover', radius: 28, hp: 150, score: 777, fill: '#4ade80', stroke: '#15803d', weight: 0.85 },

        // ==================== PHOTO PACK: COSMIC / RARE / BIRD-STYLE ====================
        { id: 'shiny_dodecahedron_p', name: 'Shiny Dodecahedron', rarity: '1/25t', cat: 'photo_rare', render: 'dodecahedron', radius: 40, hp: 1900, score: 95000, fill: '#85e37d', stroke: '#4d9645', glow: '#85e37d', weight: 0.35 },
        { id: 'luminous_epilepsy_beta_pent', name: 'Luminous Epilepsy Beta Pentagon', rarity: '1/3.3qa', cat: 'photo_rare', render: 'poly', sides: 5, nest: 1, auraRays: 5, auraHalo: true, radius: 50, hp: 4200, score: 350000, fill: '#ef4444', stroke: '#334155', epilepsy: true, weight: 0.2 },
        { id: 'rainbow_omega_tri_relic', name: 'Rainbow Omega Triangle Relic', rarity: '1/1.8t', cat: 'photo_rare', render: 'omega_relic', sides: 3, nest: 2, radius: 66, hp: 6500, score: 1200000, fill: '#ff5c8a', stroke: '#475569', rainbow: true, weight: 0.2 },
        { id: 'highly_radiant_trans_omega_dodec', name: 'Highly Radiant Trans Omega Dodecahedron', rarity: '1/2sp', cat: 'photo_rare', render: 'dodecahedron', nest: 2, auraRays: 6, auraLong: true, auraHalo: true, radius: 58, hp: 14000, score: 9000000, fill: '#55cdfc', stroke: '#ffffff', trans: true, glow: '#f7a8b8', weight: 0.12 },
        { id: 'gleaming_asc_albino_hex_relic', name: 'Gleaming Ascended Albino Hexagon Relic', rarity: '1/230qa', cat: 'photo_rare', render: 'omega_relic', sides: 6, nest: 1, auraHalo: true, radius: 58, hp: 9000, score: 4500000, fill: '#ffffff', stroke: '#94a3b8', glow: '#ffffff', weight: 0.15 },
        { id: 'mythical_beta_square', name: 'Mythical Beta Square', rarity: '1/15t', cat: 'photo_rare', render: 'poly', sides: 4, nest: 1, radius: 36, hp: 1200, score: 120000, fill: '#ff3b30', stroke: '#8b0000', glow: '#ff3b30', weight: 0.35 },
        { id: 'parabolic_omega_pentagon', name: 'Parabolic Omega Pentagon', rarity: '1/125qi', cat: 'photo_rare', render: 'poly', sides: 5, nest: 3, radius: 64, hp: 8000, score: 2500000, fill: '#8b5cf6', stroke: '#1e1b4b', glow: '#a78bfa', weight: 0.18 },
        { id: 'foggy_alpha_egg', name: 'Foggy Alpha Egg', rarity: '1/180t', cat: 'photo_rare', render: 'concentric_egg', radius: 44, hp: 1800, score: 180000, fill: '#d1d5db', stroke: '#4b5563', alpha: 0.85, weight: 0.3 },
        { id: 'otherworldly_pent_relic', name: 'Otherworldly Pentagon Relic', rarity: '1/2qu', cat: 'photo_rare', render: 'omega_relic', sides: 5, nest: 1, radius: 54, hp: 7200, score: 2100000, fill: '#1e1b4b', stroke: '#334155', glow: '#6366f1', weight: 0.18 },
        { id: 'lustrous_divine_hex', name: 'Lustrous Divine Hexagon', rarity: '1/250sx', cat: 'photo_rare', render: 'poly', sides: 6, auraRays: 6, auraJagged: true, auraHalo: true, radius: 48, hp: 9500, score: 6500000, fill: '#7f1d1d', stroke: '#2b0606', auraColor: '#991b1b', weight: 0.15 },
        { id: 'astral_dodec_relic', name: 'Astral Dodecahedron Relic', rarity: '1/5e258', cat: 'photo_rare', render: 'astral_dodec_relic', radius: 62, hp: 16000, score: 18000000, fill: '#e0f2fe', stroke: '#bae6fd', glow: '#ffffff', weight: 0.12 },
        { id: 'supernova_beta_cube', name: 'Supernova Beta Cube', rarity: '1/3.75e1016', cat: 'photo_rare', render: 'cube3d', specialFill: 'supernova', nest: 1, radius: 44, hp: 18000, score: 35000000, fill: '#334155', stroke: '#cbd5e1', glow: '#38bdf8', weight: 0.1 },
        { id: 'asc_luminous_foggy_beta_pent', name: 'Ascended Luminous Foggy Beta Pentagon', rarity: '1/298qi', cat: 'photo_rare', render: 'poly', sides: 5, nest: 1, auraRays: 5, auraHalo: true, radius: 48, hp: 6200, score: 1800000, fill: '#d1d5db', stroke: '#4b5563', auraColor: '#f8fafc', glow: '#ffffff', weight: 0.18 },
        { id: 'lustrous_divine_omega_sq_relic', name: 'Lustrous Divine Omega Square Relic', rarity: '1/1.8d', cat: 'photo_rare', render: 'omega_relic', sides: 4, nest: 3, auraRays: 7, auraJagged: true, auraHalo: true, radius: 62, hp: 19000, score: 42000000, fill: '#7f1d1d', stroke: '#2b0606', auraColor: '#7f1d1d', weight: 0.1 },
        { id: 'asc_hr_supernova_omega_icosa_relic', name: 'Ascended Highly Radiant Supernova Omega Icosahedron Relic', rarity: '1/5.66e3133', cat: 'photo_rare', render: 'mega_relic_icosa', specialFill: 'supernova', auraRays: 6, auraLong: true, auraHalo: true, radius: 68, hp: 45000, score: 250000000, fill: '#0ea5e9', stroke: '#1e293b', glow: '#fbbf24', weight: 0.08 },
        { id: 'omega_triangle_relic', name: 'Omega Triangle Relic', rarity: '1/1,440', cat: 'photo_rare', render: 'omega_relic', sides: 3, nest: 2, radius: 62, hp: 4200, score: 650000, fill: '#fb923c', stroke: '#9a3412', weight: 0.35 },
        { id: 'albino_pentagon_relic', name: 'Albino Pentagon Relic', rarity: '1/5t', cat: 'photo_rare', render: 'omega_relic', sides: 5, nest: 1, radius: 54, hp: 5600, score: 1500000, fill: '#ffffff', stroke: '#94a3b8', glow: '#ffffff', weight: 0.25 },
        { id: 'ancient_beta_hexagon', name: 'Ancient Beta Hexagon', rarity: '1/1.6qa', cat: 'photo_rare', render: 'poly', sides: 6, nest: 1, radius: 48, hp: 4500, score: 850000, fill: '#b8a9c9', stroke: '#5b4b6e', alpha: 0.85, weight: 0.22 },
        { id: 'asc_omega_abyssal_tri', name: 'Ascended Omega Abyssal Triangle', rarity: '1/216qi', cat: 'photo_rare', render: 'poly', sides: 3, nest: 3, specialFill: 'abyssal', radius: 60, hp: 9200, score: 3800000, fill: '#450a0a', stroke: '#1f2937', glow: '#ef4444', weight: 0.16 },
        { id: 'demonic_alpha_pentagon', name: 'Demonic Alpha Pentagon', rarity: '1/667t', cat: 'photo_rare', render: 'poly', sides: 5, nest: 2, specialFill: 'demonic', radius: 58, hp: 6400, score: 1100000, fill: '#b91c1c', stroke: '#450a0a', glow: '#dc2626', weight: 0.22 },
        { id: 'evolved_shiny_omega_hex', name: 'Evolved Shiny Omega Hexagon', rarity: '1/8.89qa', cat: 'photo_rare', render: 'poly', sides: 6, nest: 3, auraHalo: true, radius: 62, hp: 8200, score: 2600000, fill: '#bef264', stroke: '#4d7c0f', glow: '#a3e635', weight: 0.2 },
        { id: 'armored_omega_pentagon', name: 'Armored Omega Pentagon', rarity: '1/8.89b', cat: 'photo_rare', render: 'poly', sides: 5, nest: 3, armored: true, radius: 60, hp: 5200, score: 420000, fill: '#8b5cf6', stroke: '#1e1b4b', weight: 0.3 },
        { id: 'poison_alpha_square', name: 'Poison Alpha Square', rarity: '1/3.35t', cat: 'photo_rare', render: 'poly', sides: 4, nest: 2, radius: 46, hp: 3200, score: 260000, fill: '#86efac', stroke: '#3f6212', glow: '#4ade80', weight: 0.28 },
        { id: 'sunburnt_beta_pent_relic', name: 'Sunburnt Beta Pentagon Relic', rarity: '1/20sx', cat: 'photo_rare', render: 'omega_relic', sides: 5, nest: 1, radius: 54, hp: 6800, score: 2800000, fill: '#ff8a00', stroke: '#9a3412', weight: 0.2 },
        { id: 'glitch_beta_tri_relic', name: 'Glitch Beta Triangle Relic', rarity: '1/80t', cat: 'photo_rare', render: 'omega_relic', sides: 3, nest: 1, specialFill: 'glitch_green', radius: 56, hp: 6400, score: 1750000, fill: '#22c55e', stroke: '#052e16', orbitOrbs: 4, weight: 0.2 },
        { id: 'hr54_omega_hex', name: 'Highly Radiant (54) Omega Hexagon', rarity: '1/2.74e57', cat: 'photo_rare', render: 'poly', sides: 6, nest: 3, auraRays: 6, auraLong: true, auraHalo: true, radius: 56, hp: 13000, score: 12000000, fill: '#5eead4', stroke: '#134e4a', auraColor: '#5eead4', glow: '#5eead4', weight: 0.14 },
        { id: 'hr79_evolved_alpha_tri', name: 'Highly Radiant (79) Evolved Alpha Triangle', rarity: '1/1.47e88', cat: 'photo_rare', render: 'poly', sides: 3, nest: 2, auraRays: 3, auraLong: true, auraHalo: true, radius: 52, hp: 15000, score: 16000000, fill: '#fb923c', stroke: '#9a3412', auraColor: '#fb923c', glow: '#a3e635', weight: 0.12 },
        { id: 'hypernova_alpha_dodec', name: 'Hypernova Alpha Dodecahedron', rarity: '1/9.38e2017', cat: 'photo_rare', render: 'dodecahedron', nest: 2, specialFill: 'supernova', radius: 54, hp: 22000, score: 65000000, fill: '#0ea5e9', stroke: '#e2e8f0', glow: '#38bdf8', weight: 0.1 },
        { id: 'armored_kilonova_hex_relic', name: 'Armored Kilonova Hexagon Relic', rarity: '1/3.6e3018', cat: 'photo_rare', render: 'omega_relic', sides: 6, armored: true, specialFill: 'kilonova', radius: 64, hp: 28000, score: 95000000, fill: '#38bdf8', stroke: '#1e293b', glow: '#fbbf24', weight: 0.1 },
        { id: 'asc_hr100_kilonova_icosa_relic', name: 'Ascended Highly Radiant (100) Evolved Armored Kilonova Omega Icosahedron Relic', rarity: '1/5.66e3133', cat: 'photo_rare', render: 'mega_relic_icosa', armored: true, specialFill: 'kilonova', auraRays: 6, auraLong: true, auraHalo: true, radius: 72, hp: 60000, score: 500000000, fill: '#38bdf8', stroke: '#0f172a', glow: '#38bdf8', weight: 0.06 },
        { id: 'black_giga_pentagon', name: 'Black Giga-Pentagon (Alpha)', rarity: '1/2∞', cat: 'photo_rare', render: 'poly', sides: 5, radius: 92, hp: 12000, score: 80000000, fill: '#050507', stroke: '#000000', weight: 0.1 },
        { id: 'shadow_pentagon_swarm', name: 'Shadow Pentagon Swarm', rarity: '1/5∞', cat: 'photo_rare', render: 'swarm_cluster', sides: 5, radius: 48, hp: 2400, score: 600000, fill: '#475569', stroke: '#1e293b', alpha: 0.52, weight: 0.25 },
        { id: 'giant_white_nonagon', name: 'Giant White Nonagon', rarity: 'Undoc.', cat: 'photo_rare', render: 'poly', sides: 9, radius: 98, hp: 3500, score: 250000, fill: '#f1f5f9', stroke: '#64748b', glow: '#ffffff', weight: 0.16 },
        { id: 'artificially_grown_square', name: 'Artificially-Grown Square', rarity: 'Undoc.', cat: 'photo_rare', render: 'poly', sides: 4, radius: 28, hp: 600, score: 100000, fill: '#eab308', stroke: '#854d0e', growOnHit: true, weight: 0.4 },

        // ==================== PHOTO PACK: WOOMY / MEME / DELETED ====================
        { id: 'protected_pentagon', name: 'Protected Pentagon', cat: 'woomy', render: 'protected_pent', sides: 5, radius: 38, hp: 500, score: 1200, fill: '#7c3aed', stroke: '#4c1d95', weight: 0.8 },
        { id: 'green_square_w', name: 'Green Square', cat: 'woomy', render: 'poly', sides: 4, radius: 22, hp: 40, score: 200, fill: '#86efac', stroke: '#22c55e', weight: 1.0 },
        { id: 'green_triangle_w', name: 'Green Triangle', cat: 'woomy', render: 'poly', sides: 3, radius: 25, hp: 80, score: 450, fill: '#86efac', stroke: '#22c55e', weight: 0.85 },
        { id: 'green_pentagon_w', name: 'Green Pentagon', cat: 'woomy', render: 'poly', sides: 5, radius: 34, hp: 200, score: 1500, fill: '#86efac', stroke: '#22c55e', weight: 0.7 },
        { id: 'green_beta_pent_w', name: 'Green Beta Pentagon', cat: 'woomy', render: 'poly', sides: 5, radius: 48, hp: 520, score: 5000, fill: '#86efac', stroke: '#22c55e', weight: 0.4 },
        { id: 'orange_square', name: 'Orange Square', cat: 'woomy', render: 'poly', sides: 4, radius: 22, hp: 50, score: 120, fill: '#ff8a00', stroke: '#b45309', weight: 1.0 },
        { id: 'orange_triangle', name: 'Orange Triangle', cat: 'woomy', render: 'poly', sides: 3, radius: 25, hp: 100, score: 240, fill: '#ff8a00', stroke: '#b45309', weight: 0.85 },
        { id: 'orange_pentagon', name: 'Orange Pentagon', cat: 'woomy', render: 'poly', sides: 5, radius: 34, hp: 240, score: 700, fill: '#ff8a00', stroke: '#b45309', weight: 0.7 },
        { id: 'orange_beta_pent', name: 'Orange Beta Pentagon', cat: 'woomy', render: 'poly', sides: 5, radius: 48, hp: 580, score: 2200, fill: '#ff8a00', stroke: '#b45309', weight: 0.4 },
        { id: 'lavender_square', name: 'Lavender Square', cat: 'woomy', render: 'poly', sides: 4, radius: 22, hp: 60, score: 180, fill: '#a855f7', stroke: '#581c87', weight: 0.9 },
        { id: 'lavender_triangle', name: 'Lavender Triangle', cat: 'woomy', render: 'poly', sides: 3, radius: 25, hp: 110, score: 340, fill: '#a855f7', stroke: '#581c87', weight: 0.8 },
        { id: 'lavender_pentagon', name: 'Lavender Pentagon', cat: 'woomy', render: 'poly', sides: 5, radius: 34, hp: 260, score: 900, fill: '#a855f7', stroke: '#581c87', weight: 0.65 },
        { id: 'cranberry_pentagon', name: 'Cranberry Pentagon', cat: 'woomy', render: 'poly', sides: 5, auraHalo: true, radius: 38, hp: 460, score: 4500, fill: '#e11d48', stroke: '#881337', glow: '#fb7185', weight: 0.6 },
        { id: 'mystic_square', name: 'Mystic Square', cat: 'woomy', render: 'poly', sides: 4, radius: 22, hp: 90, score: 320, fill: '#7e22ce', stroke: '#3b0764', weight: 0.8 },
        { id: 'mystic_triangle', name: 'Mystic Triangle', cat: 'woomy', render: 'poly', sides: 3, radius: 25, hp: 150, score: 620, fill: '#7e22ce', stroke: '#3b0764', weight: 0.7 },
        { id: 'mystic_pentagon', name: 'Mystic Pentagon', cat: 'woomy', render: 'poly', sides: 5, radius: 34, hp: 360, score: 1800, fill: '#7e22ce', stroke: '#3b0764', weight: 0.6 },
        { id: 'mystic_beta_pent', name: 'Mystic Beta Pentagon', cat: 'woomy', render: 'poly', sides: 5, radius: 48, hp: 820, score: 4800, fill: '#7e22ce', stroke: '#3b0764', weight: 0.4 },
        { id: 'splitter_hexagon', name: 'Splitter Hexagon', cat: 'woomy', render: 'splitter_lines', sides: 6, slices: 2, radius: 40, hp: 280, score: 500, fill: '#eab308', stroke: '#854d0e', splitInto: 'triangle', splitCount: 2, weight: 0.8 },
        { id: 'splitter_dodecagon', name: 'Splitter Dodecagon', cat: 'woomy', render: 'splitter_lines', sides: 12, slices: 2, radius: 46, hp: 480, score: 1100, fill: '#a5b4fc', stroke: '#4338ca', splitInto: 'hexagon', splitCount: 2, weight: 0.55 },
        { id: 'splitter_decagon', name: 'Splitter Decagon', cat: 'woomy', render: 'splitter_pie', sides: 10, radius: 48, hp: 620, score: 1600, fill: '#f9a8d4', stroke: '#9d174d', splitInto: 'triangle', splitCount: 5, weight: 0.5 },
        { id: 'boom_square', name: 'Boom Square', cat: 'woomy', render: 'poly', sides: 4, radius: 22, hp: 35, score: 140, fill: '#ef4444', stroke: '#7f1d1d', boom: true, weight: 0.9 },
        { id: 'boom_triangle', name: 'Boom Triangle', cat: 'woomy', render: 'poly', sides: 3, radius: 26, hp: 65, score: 280, fill: '#ef4444', stroke: '#7f1d1d', boom: true, weight: 0.8 },
        { id: 'boom_pentagon', name: 'Boom Pentagon', cat: 'woomy', render: 'poly', sides: 5, radius: 34, hp: 160, score: 750, fill: '#ef4444', stroke: '#7f1d1d', boom: true, weight: 0.65 },
        { id: 'golden_egg', name: 'Golden Egg', cat: 'woomy', render: 'circle', radius: 20, hp: 140, score: 2200, fill: '#ca8a04', stroke: '#713f12', weight: 0.7 },
        { id: 'golden_nonagon', name: 'Golden Nonagon', cat: 'woomy', render: 'poly', sides: 9, radius: 66, hp: 2600, score: 18000, fill: '#ca8a04', stroke: '#713f12', weight: 0.3 },
        { id: 'golden_icosagon', name: 'Golden Icosagon', cat: 'woomy', render: 'poly', sides: 20, radius: 80, hp: 5400, score: 45000, fill: '#ca8a04', stroke: '#713f12', weight: 0.2 },
        { id: 'black_pentagon', name: 'Black Pentagon', cat: 'woomy', render: 'poly', sides: 5, radius: 38, hp: 820, score: 9500, fill: '#111114', stroke: '#000000', weight: 0.5 },
        { id: 'senior_pentagon', name: 'senior pentagon', cat: 'woomy', render: 'senior', sides: 5, radius: 42, hp: 500, score: 1999, fill: '#7c93ff', stroke: '#556bc7', weight: 0.7 },
        { id: 'cage_pentagon', name: 'Cage Pentagon', cat: 'woomy', render: 'poly', sides: 5, radius: 38, hp: 600, score: 1600, fill: '#f97316', stroke: '#9a3412', weight: 0.65 },
        { id: 'hardshell_egg', name: 'Hardshell Egg', cat: 'woomy', render: 'hardshell_egg', radius: 24, hp: 260, score: 450, fill: '#e2e8f0', stroke: '#475569', weight: 0.9 },
        { id: 'fried_egg', name: 'Fried Egg', cat: 'woomy', render: 'fried_egg', radius: 26, hp: 180, score: 600, fill: '#ffffff', stroke: '#94a3b8', weight: 0.85 },
        { id: 'fried_hardshell_egg', name: 'Fried Hardshell Egg', cat: 'woomy', render: 'fried_hardshell', radius: 42, hp: 460, score: 1800, fill: '#ffffff', stroke: '#94a3b8', weight: 0.55 },
        { id: 'ribbon_shape', name: 'Ribbon', cat: 'woomy', render: 'ribbon', radius: 38, hp: 520, score: 2400, fill: '#eab308', stroke: '#713f12', weight: 0.55 },
        { id: 'ascended_square', name: 'Ascended Square', cat: 'woomy', render: 'asc_square', radius: 34, hp: 680, score: 6500, fill: '#ffffff', stroke: '#1e293b', glow: '#f8fafc', weight: 0.5 },
        { id: 'ascended_splitter_square', name: 'Ascended Splitter Square', cat: 'woomy', render: 'asc_splitter', radius: 38, hp: 820, score: 9000, fill: '#ffffff', stroke: '#1e293b', glow: '#c084fc', splitInto: 'ascended_square', splitCount: 4, weight: 0.4 },
        { id: 'flair_e', name: 'Flair (E)', cat: 'woomy', render: 'flair_e', radius: 34, hp: 380, score: 3333, fill: '#f28b66', stroke: '#7a3e28', weight: 0.65 },
        { id: 'pink_hexagon_p', name: 'Pink Hexagon', cat: 'woomy', render: 'poly', sides: 6, radius: 58, hp: 400, score: 25000, fill: '#b8477e', stroke: '#6b2246', weight: 0.4 },
        { id: 'blue_octagon_p', name: 'Blue Octagon', cat: 'woomy', render: 'poly', sides: 8, radius: 66, hp: 900, score: 50000, fill: '#b497f0', stroke: '#5c488f', weight: 0.35 },
        { id: 'alpha_decagon_p', name: 'Alpha Decagon', cat: 'woomy', render: 'poly', sides: 10, radius: 74, hp: 3400, score: 9000, fill: '#e2e8f0', stroke: '#64748b', weight: 0.35 },
    ];

    // Real Arras.io / Woomy-Arras.io rarities (denominator X in "1/X").
    // Every shape gets a displayed rarity badge, tooltip formula, AND real spawn weight (1/X).
    const REAL_RARITY = {
        // Classic (standard Arras.io baseline)
        egg: [2, 'Base Egg spawn rate (~1/2)'],
        beta_egg: [25, 'Beta Egg (~1/25)'],
        alpha_egg: [120, 'Alpha Egg (~1/120)'],
        omega_egg: [2500, 'Omega Egg (~1/2,500)'],
        square: [3, 'Base Square spawn rate (~1/3)'],
        triangle: [9, 'Base Triangle spawn rate (~1/9)'],
        pentagon: [20, 'Base Pentagon spawn rate (~1/20)'],
        beta_pentagon: [100, 'Beta Pentagon (~1/100)'],
        alpha_pentagon: [500, 'Alpha Pentagon (~1/500)'],

        // Labyrinth / Higher polygons
        beta_square: [40, 'Beta Square (~1/40)'],
        beta_triangle: [60, 'Beta Triangle (~1/60)'],
        omega_square: [5000, 'Omega Square (~1/5,000)'],
        omega_triangle: [7500, 'Omega Triangle (~1/7,500)'],
        omega_pentagon: [10000, 'Omega Pentagon (~1/10,000)'],
        hexagon: [60, 'Old Dreadnoughts / Labyrinth Hexagon (~1/60)'],
        beta_hexagon: [250, 'Beta Hexagon (~1/250)'],
        alpha_hexagon: [1200, 'Alpha Hexagon (~1/1,200)'],
        omega_hexagon: [18000, 'Omega Hexagon (~1/18,000)'],
        septagon: [120, 'Old Dreadnoughts Septagon (~1/120)'],
        beta_septagon: [500, 'Beta Septagon (~1/500)'],
        alpha_septagon: [2400, 'Alpha Septagon (~1/2,400)'],
        omega_septagon: [32000, 'Omega Septagon (~1/32,000)'],
        octagon: [240, 'Old Dreadnoughts Octagon (~1/240)'],
        beta_octagon: [1000, 'Beta Octagon (~1/1,000)'],
        alpha_octagon: [4800, 'Alpha Octagon (~1/4,800)'],
        omega_octagon: [64000, 'Omega Octagon (~1/64,000)'],
        nonagon: [500, 'Old Dreadnoughts Nonagon (~1/500)'],
        beta_nonagon: [2000, 'Beta Nonagon (~1/2,000)'],
        alpha_nonagon: [10000, 'Alpha Nonagon (~1/10,000)'],
        omega_nonagon: [120000, 'Omega Nonagon (~1/120,000)'],
        decagon: [1000, '10-gon (~1/1,000)'],
        hendecagon: [2000, '11-gon (~1/2,000)'],
        dodecagon: [4000, '12-gon (~1/4,000)'],
        icosagon: [25000, '20-gon (~1/25,000)'],

        // Relics (Magic Maze) & Armored
        armored_square: [30, 'Square (1/3) × Armored (1/10)'],
        armored_triangle: [90, 'Triangle (1/9) × Armored (1/10)'],
        armored_pentagon: [200, 'Pentagon (1/20) × Armored (1/10)'],
        armored_hexagon: [600, 'Hexagon (1/60) × Armored (1/10)'],
        relic_square: [500000, 'Magic Maze Relic Square (~1/500k)'],
        relic_triangle: [1500000, 'Magic Maze Relic Triangle (~1/1.5m)'],
        relic_pentagon: [4000000, 'Magic Maze Relic Pentagon (~1/4m)'],
        relic_beta_pentagon: [20000000, 'Magic Maze Relic Beta Pentagon (~1/20m)'],
        relic_alpha_pentagon: [100000000, 'Magic Maze Relic Alpha Pentagon (~1/100m)'],

        // Deleted / Removed / Legacy
        old_square: [12, 'Legacy Square (removed)'],
        old_triangle: [36, 'Legacy Triangle (removed)'],
        alpha_square: [250, 'Deleted Alpha Square'],
        alpha_triangle: [350, 'Deleted Alpha Triangle'],
        green_square: [150000, 'Old Green (Shiny) Square = 1/3 × 1/50k'],
        green_triangle: [450000, 'Old Green (Shiny) Triangle = 1/9 × 1/50k'],
        green_pentagon: [1000000, 'Old Green (Shiny) Pentagon = 1/20 × 1/50k'],
        crasher: [15, 'Nest Crasher (~1/15)'],
        beta_crasher: [80, 'Beta Crasher (~1/80)'],
        old_crasher: [150, 'Big Old Crasher (~1/150)'],
        alpha_crasher: [600, 'Alpha Crasher (~1/600)'],
        sentry_gun: [350, 'Old Gun Sentry (~1/350)'],
        sentry_swarm: [450, 'Old Swarm Sentry (~1/450)'],
        sentry_trap: [450, 'Old Trap Sentry (~1/450)'],
        gem: [111111, 'Official Arras.io Gem (~1/111,111)'],
        jewel: [2500000, 'Deleted Yellow Jewel (~1/2.5m)'],
        relic: [100000, 'Deleted Old Relic (~1/100k)'],
        splitter: [200, 'Deleted Splitter (~1/200)'],
        rock: [40, 'Removed Rock (~1/40)'],
        boulder: [150, 'Removed Boulder (~1/150)'],
        maze_wall: [500, 'Old Maze Wall (~1/500)'],
        star_shape: [100, 'Deleted Old Star (~1/100)'],
        big_egg: [250, 'Deleted Giant Egg (~1/250)'],
        egg_cluster: [60, 'Deleted Egg Trio (~1/60)'],
        donut: [200, 'Deleted Donut Ring (~1/200)'],
        glitch_shape: [100000000, 'Dev Glitch Cube (~1/100m)'],
        void_shape: [500000000, 'Dev Void Singularity (~1/500m)'],

        // 3D / Platonic (official Arras.io wiki values for Cube, Icosahedron, Dodecahedron)
        tetrahedron: [1710000000, 'Undocumented Platonic solid (~1/1.71b)'],
        cube_3d: [3420000000, 'Arras.io 3D Cube (official ~1/3.42b)'],
        shiny_cube_3d: [3420000000 * 50000, 'Cube (1/3.42b) × Shiny (1/50k)'],
        epilepsy_cube_3d: [3420000000 * 250000000, 'Cube (1/3.42b) × Epilepsy (1/250m)'],
        octahedron: [3420000000, 'Undocumented Platonic solid (~1/3.42b)'],
        icosahedron: [6840000000, 'Arras.io Icosahedron (official ~1/6.84b)'],
        rainbow_icosahedron: [6840000000 * 76000000, 'Icosahedron (1/6.84b) × Rainbow (1/76m)'],
        dodecahedron: [13680000000, 'Arras.io Dodecahedron (official ~1/13.68b)'],
        legendary_dodecahedron: [13680000000 * 1000000, 'Dodecahedron (1/13.68b) × Legendary (1/1m)'],
        tesseract: [50000000000, '4D Hypercube (~1/50b)'],
        albino_tesseract: [50000000000 * 500000000, 'Tesseract (1/50b) × Albino (1/500m)'],
        oloid: [20000000000, 'Developable 3D solid (~1/20b)'],
        hexa_sphericon: [35000000000, 'Twisted hexagonal 3D solid (~1/35b)'],
        gomboc: [75000000000, 'Mono-monostatic 3D solid (~1/75b)'],
        klein_bottle: [250000000000, 'Non-orientable 4D-immersed surface (~1/250b)'],
        pseudosphere: [500000000000, 'Constant negative curvature surface (~1/500b)'],
        hypersphere: [1500000000000, '4D S³ sphere (~1/1.5t)'],
        // Topology & minimal surfaces
        mobius_strip: [120000000000, 'Non-orientable Möbius band (~1/120b)'],
        boys_surface: [900000000000, "Boy's Surface immersion of RP² (~1/900b)"],
        roman_surface: [600000000000, 'Steiner Roman Surface (~1/600b)'],
        cross_cap: [300000000000, 'Pinched projective plane (~1/300b)'],
        torus_3d: [15000000000, '3D Torus (~1/15b)'],
        double_torus: [80000000000, 'Genus-2 Double Torus (~1/80b)'],
        triple_torus: [400000000000, 'Genus-3 Triple Torus (~1/400b)'],
        horn_torus: [45000000000, 'Zero-hole Horn Torus (~1/45b)'],
        enneper_surface: [280000000000, 'Minimal Enneper surface (~1/280b)'],
        catenoid: [110000000000, 'Minimal Catenoid surface (~1/110b)'],
        helicoid: [140000000000, 'Minimal Helicoid surface (~1/140b)'],
        costa_surface: [750000000000, 'Genus-1 Costa minimal surface (~1/750b)'],
        gyroid: [1200000000000, 'Triply periodic Gyroid (~1/1.2t)'],
        gabriels_horn: [2000000000000, "Infinite-area Gabriel's Horn (~1/2t)"],
        // Knots & links
        trefoil_knot: [25000000000, '(2,3) Trefoil knot (~1/25b)'],
        figure_eight_knot: [65000000000, '4₁ Figure-Eight knot (~1/65b)'],
        cinquefoil_knot: [130000000000, '(2,5) Cinquefoil knot (~1/130b)'],
        borromean_rings: [180000000000, 'Borromean link (~1/180b)'],
        hopf_link: [40000000000, 'Hopf link (~1/40b)'],
        lissajous_knot: [220000000000, '3D Lissajous knot (~1/220b)'],
        // 4D & Archimedean polytopes
        cell_24: [3500000000000, '4D Regular 24-Cell (~1/3.5t)'],
        cell_120: [24000000000000, '4D Regular 120-Cell (~1/24t)'],
        cell_600: [120000000000000, '4D Regular 600-Cell (~1/120t)'],
        rhombicuboctahedron: [90000000000, 'Archimedean solid (~1/90b)'],
        penrose_triangle: [420000000000, 'Impossible Penrose Triangle (~1/420b)'],
        godelian_paradox: [1800000000000, 'Self-referential observer glitch (~1/1.8t)'],
        calabi_yau: [6500000000000, '6D Calabi-Yau manifold (~1/6.5t)'],
        strangelet: [85000, 'Contagious strange quark matter (~1/85k)'],
        hyperbolic_tiling: [920000000000, 'Poincaré Escher hyperbolic disk (~1/920b)'],
        // 18 Strange Attractors
        attr_lorenz: [5000000000000, 'Chaos theory Lorenz attractor (~1/5t)'],
        attr_rossler: [4200000000000, 'Rössler strange attractor (~1/4.2t)'],
        attr_aizawa: [9500000000000, 'Aizawa torus attractor (~1/9.5t)'],
        attr_thomas: [6100000000000, 'Thomas cyclically symmetric attractor (~1/6.1t)'],
        attr_halvorsen: [11000000000000, 'Halvorsen strange attractor (~1/11t)'],
        attr_chen: [8400000000000, 'Chen double-scroll attractor (~1/8.4t)'],
        attr_dadras: [14000000000000, 'Dadras 4-wing attractor (~1/14t)'],
        attr_sprott: [3800000000000, 'Sprott-Linz B attractor (~1/3.8t)'],
        attr_four_wing: [16500000000000, 'Four-Wing chaotic attractor (~1/16.5t)'],
        attr_rabinovich: [21000000000000, 'Rabinovich–Fabrikant attractor (~1/21t)'],
        attr_burke_shaw: [7200000000000, 'Burke–Shaw strange attractor (~1/7.2t)'],
        attr_arneodo: [5800000000000, 'Arneodo chaotic attractor (~1/5.8t)'],
        attr_lu_chen: [12500000000000, 'Lü–Chen attractor (~1/12.5t)'],
        attr_qi_chen: [19000000000000, 'Qi–Chen hyperchaotic attractor (~1/19t)'],
        attr_shimizu: [6900000000000, 'Shimizu–Morioka attractor (~1/6.9t)'],
        attr_tsucs2: [26000000000000, 'TSUCS2 chaotic attractor (~1/26t)'],
        attr_dejong: [17500000000000, 'Peter de Jong map attractor (~1/17.5t)'],
        attr_clifford: [23000000000000, 'Clifford strange attractor (~1/23t)'],

        // Seasonal
        heart: [250, 'Valentine Event shape (~1/250)'],
        pumpkin: [250, 'Halloween Event shape (~1/250)'],
        gift: [250, 'Winter Event shape (~1/250)'],
        snowflake: [250, 'Winter Event shape (~1/250)'],
        clover: [777, 'Lucky Event shape (~1/777)'],

        // Photo Woomy / Meme
        protected_pentagon: [1200, 'Woomy Protected Pentagon (~1/1,200)'],
        green_square_w: [3 * 50000, 'Square (1/3) × Green (1/50k)'],
        green_triangle_w: [9 * 50000, 'Triangle (1/9) × Green (1/50k)'],
        green_pentagon_w: [20 * 50000, 'Pentagon (1/20) × Green (1/50k)'],
        green_beta_pent_w: [100 * 50000, 'Beta Pentagon (1/100) × Green (1/50k)'],
        orange_square: [3 * 1000, 'Square (1/3) × Orange (1/1k)'],
        orange_triangle: [9 * 1000, 'Triangle (1/9) × Orange (1/1k)'],
        orange_pentagon: [20 * 1000, 'Pentagon (1/20) × Orange (1/1k)'],
        orange_beta_pent: [100 * 1000, 'Beta Pentagon (1/100) × Orange (1/1k)'],
        lavender_square: [3 * 5000, 'Square (1/3) × Lavender (1/5k)'],
        lavender_triangle: [9 * 5000, 'Triangle (1/9) × Lavender (1/5k)'],
        lavender_pentagon: [20 * 5000, 'Pentagon (1/20) × Lavender (1/5k)'],
        cranberry_pentagon: [20 * 12000, 'Pentagon (1/20) × Cranberry (1/12k)'],
        mystic_square: [3 * 25000, 'Square (1/3) × Mystic (1/25k)'],
        mystic_triangle: [9 * 25000, 'Triangle (1/9) × Mystic (1/25k)'],
        mystic_pentagon: [20 * 25000, 'Pentagon (1/20) × Mystic (1/25k)'],
        mystic_beta_pent: [100 * 25000, 'Beta Pentagon (1/100) × Mystic (1/25k)'],
        splitter_hexagon: [350, 'Woomy Splitter Hexagon (~1/350)'],
        splitter_dodecagon: [800, 'Woomy Splitter Dodecagon (~1/800)'],
        splitter_decagon: [1200, 'Woomy Splitter Decagon (~1/1,200)'],
        boom_square: [3 * 100, 'Square (1/3) × Boom (1/100)'],
        boom_triangle: [9 * 100, 'Triangle (1/9) × Boom (1/100)'],
        boom_pentagon: [20 * 100, 'Pentagon (1/20) × Boom (1/100)'],
        golden_egg: [2 * 500000, 'Egg (1/2) × Golden (1/500k)'],
        golden_nonagon: [500 * 500000, 'Nonagon (1/500) × Golden (1/500k)'],
        golden_icosagon: [25000 * 500000, 'Icosagon (1/25k) × Golden (1/500k)'],
        black_pentagon: [20000000, 'Black Pentagon (~1/20m)'],
        senior_pentagon: [1999, 'senior pentagon (~1/1,999)'],
        cage_pentagon: [1600, 'Cage Pentagon (~1/1,600)'],
        hardshell_egg: [50, 'Hardshell Egg (~1/50)'],
        fried_egg: [120, 'Fried Egg (~1/120)'],
        fried_hardshell_egg: [500, 'Fried Hardshell Egg (~1/500)'],
        ribbon_shape: [2400, 'Ribbon (~1/2,400)'],
        ascended_square: [3 * 250000, 'Square (1/3) × Ascended (1/250k)'],
        ascended_splitter_square: [3 * 600000, 'Square (1/3) × Ascended Splitter (1/600k)'],
        flair_e: [3333, 'Flair (E) (~1/3,333)'],
        pink_hexagon_p: [25000, 'Pink Hexagon (~1/25k)'],
        blue_octagon_p: [50000, 'Blue Octagon (~1/50k)'],
        alpha_decagon_p: [9000, 'Alpha Decagon (~1/9,000)'],
    };

    const MUT_MULT = {
        shiny: [50000, 'Shiny (1/50k)'],
        legendary: [1000000, 'Legendary (1/1m)'],
        shadow: [3000000, 'Shadow (1/3m)'],
        rainbow: [76000000, 'Rainbow (1/76m)'],
        trans: [150000000, 'Trans (1/150m)'],
        albino: [500000000, 'Albino (1/500m)'],
        epilepsy: [250000000, 'Epilepsy (1/250m)'],
        radiant: [2000000, 'Radiant (1/2m)'],
        golden: [500000, 'Golden (1/500k)'],
        obsidian: [10000000, 'Obsidian (1/10m)'],
        crimson: [250000, 'Crimson (1/250k)'],
        monochrome: [100000, 'Monochrome (1/100k)'],
    };

    const SUFFIX_MULT = {
        k: 1e3, m: 1e6, b: 1e9, t: 1e12, qa: 1e15, qu: 1e18, qi: 1e18,
        sx: 1e21, sp: 1e24, oc: 1e27, no: 1e30, d: 1e33,
    };

    function fmtRarity(denom) {
        if (!isFinite(denom) || denom <= 0) return '1/∞';
        if (denom < 1000) return `1/${Math.round(denom).toLocaleString()}`;
        const units = [[1e33, 'd'], [1e30, 'no'], [1e27, 'oc'], [1e24, 'sp'], [1e21, 'sx'], [1e18, 'qi'], [1e15, 'qa'], [1e12, 't'], [1e9, 'b'], [1e6, 'm'], [1e3, 'k']];
        for (const [val, suf] of units) {
            if (denom >= val) {
                const n = denom / val;
                const txt = n >= 100 ? n.toFixed(0) : (n >= 10 ? n.toFixed(1) : n.toFixed(2));
                return `1/${txt.replace(/\.0+$/, '').replace(/(\.\d)0$/, '$1')}${suf}`;
            }
        }
        return `1/${denom.toExponential(2)}`;
    }

    function parseRarityDenom(str) {
        if (!str || typeof str !== 'string') return null;
        if (str === 'Undoc.') return 1e7;
        if (/[∞↑^]|GOOGOL/i.test(str)) return Infinity;
        const m = /^1\/\s*([0-9][0-9.,]*(?:e[+-]?\d+)?)\s*([a-z]+)?$/i.exec(str.trim());
        if (!m) return null;
        const num = parseFloat(m[1].replace(/,/g, ''));
        if (num <= 0 || Number.isNaN(num)) return null;
        if (!isFinite(num)) return Infinity;          // e.g. 1/3.75e1016 overflows doubles -> weight 0
        const suf = (m[2] || '').toLowerCase();
        if (suf && SUFFIX_MULT[suf]) return num * SUFFIX_MULT[suf];
        if (suf) return Infinity;                     // unknown googology -illion suffix (e.g. Yauillion) -> weight 0
        return num;
    }

    // Apply real rarity labels, tooltips, and true 1/X spawn weights to ALL shapes.
    for (const s of LIST) {
        let denom = null;
        if (s.rarity) {
            denom = parseRarityDenom(s.rarity);
        } else if (REAL_RARITY[s.id]) {
            denom = REAL_RARITY[s.id][0];
            s.rarity = fmtRarity(denom);
            s.rarityFormula = REAL_RARITY[s.id][1];
        } else {
            const mm = /^(shiny|legendary|shadow|rainbow|trans|albino|epilepsy|radiant|golden|obsidian|crimson|monochrome)_(.+)$/.exec(s.id);
            if (mm && REAL_RARITY[mm[2]]) {
                const [bDenom] = REAL_RARITY[mm[2]];
                const [mMult, mLabel] = MUT_MULT[mm[1]];
                denom = bDenom * mMult;
                s.rarity = fmtRarity(denom);
                s.rarityFormula = `${fmtRarity(bDenom)} base × ${mLabel}`;
            }
        }
        if (denom !== null) {
            s.rarityDenom = denom;
            s.weight = isFinite(denom) && denom > 0 ? (1 / denom) : 0;
        }
        // Any absurd shape with at least 1 qa (1e15) HP belongs in the Bosses category!
        if (s.hp >= 1e15) {
            s.origCat = s.cat;
            s.cat = 'boss';
        }
    }

    const BY_ID = new Map(LIST.map((s) => [s.id, s]));
    const TOTAL_WEIGHT = LIST.reduce((acc, s) => acc + (s.weight ?? 1), 0);

    function pickWeighted() {
        let r = Math.random() * TOTAL_WEIGHT;
        for (const s of LIST) {
            r -= (s.weight ?? 1);
            if (r <= 0) return s;
        }
        return BY_ID.get('square') || LIST[1]; // square
    }

    // Size tiers & mutation modifiers so ANY shape can be spawned in ANY Arras.io combination!
    const TIERS = [
        { id: 'normal', label: 'Normal', rMult: 1.0, hpMult: 1, scoreMult: 1 },
        { id: 'beta', label: 'Beta', rMult: 1.42, hpMult: 3, scoreMult: 4 },
        { id: 'alpha', label: 'Alpha', rMult: 2.1, hpMult: 11, scoreMult: 18 },
        { id: 'omega', label: 'Omega', rMult: 2.5, hpMult: 24, scoreMult: 45, omegaRing: true },
    ];
    const MUTATIONS = [
        { id: 'none', label: 'Default' },
        { id: 'shiny', label: 'Shiny', fill: '#85e37d', stroke: '#5aa654', glow: '#85e37d', hpMult: 2, scoreMult: 15 },
        { id: 'legendary', label: 'Legendary', fill: '#5ce1e6', stroke: '#349ea3', glow: '#5ce1e6', hpMult: 4, scoreMult: 50 },
        { id: 'shadow', label: 'Shadow', fill: '#3f4654', stroke: '#1e222a', alpha: 0.48, hpMult: 5, scoreMult: 80 },
        { id: 'rainbow', label: 'Rainbow', fill: '#ff5c8a', stroke: '#ffffff', rainbow: true, hpMult: 6, scoreMult: 150 },
        { id: 'trans', label: 'Trans', fill: '#55cdfc', stroke: '#f7a8b8', trans: true, hpMult: 5, scoreMult: 120 },
        { id: 'albino', label: 'Albino', fill: '#ffffff', stroke: '#94a3b8', glow: '#ffffff', hpMult: 8, scoreMult: 350 },
        { id: 'epilepsy', label: 'Epilepsy', fill: '#ef4444', stroke: '#1d4ed8', epilepsy: true, hpMult: 7, scoreMult: 300 },
        { id: 'green', label: 'Old Green', fill: '#00ff55', stroke: '#009933', glow: '#00ff55', hpMult: 4, scoreMult: 100 },
        { id: 'radiant', label: 'Radiant', fill: '#fef08a', stroke: '#f59e0b', glow: '#fde047', hpMult: 9, scoreMult: 420 },
        { id: 'golden', label: 'Golden', fill: '#facc15', stroke: '#a16207', glow: '#facc15', hpMult: 6, scoreMult: 200 },
        { id: 'armored', label: 'Armored', armored: true, hpMult: 3.5, scoreMult: 6 },
        { id: 'relic', label: 'Relic', render: 'relic_poly', hpMult: 12, scoreMult: 1000 },
        { id: 'glitch', label: 'Glitch', render: 'glitch', hpMult: 10, scoreMult: 500 },
        { id: 'void', label: 'Void', render: 'void', hpMult: 14, scoreMult: 900 },
    ];

    function buildVariant(baseId, tierId = 'normal', mutId = 'none') {
        const base = BY_ID.get(baseId) || BY_ID.get('square');
        const tier = TIERS.find((t) => t.id === tierId) || TIERS[0];
        const mut = MUTATIONS.find((m) => m.id === mutId) || MUTATIONS[0];
        if (tier.id === 'normal' && mut.id === 'none') return base;
        const out = { ...base };
        const prefix = [mut.id !== 'none' ? mut.label : '', tier.id !== 'normal' ? tier.label : ''].filter(Boolean).join(' ');
        out.id = `${base.id}__${tier.id}__${mut.id}`;
        out.name = `${prefix} ${base.name}`.trim();
        out.radius = Math.min(360, Math.round(base.radius * tier.rMult));
        out.hp = Math.round(base.hp * tier.hpMult * (mut.hpMult || 1));
        out.score = Math.round(base.score * tier.scoreMult * (mut.scoreMult || 1));
        out.scoreLabel = null;
        out.hpLabel = null;
        if (tier.omegaRing && out.render === 'poly') out.render = 'omega';
        if (tier.omegaRing && out.render === 'circle') out.render = 'omega_circle';
        if (mut.fill) out.fill = mut.fill;
        if (mut.stroke) out.stroke = mut.stroke;
        if (mut.glow) out.glow = mut.glow;
        if (mut.alpha !== undefined) out.alpha = mut.alpha;
        if (mut.rainbow) out.rainbow = true;
        if (mut.trans) out.trans = true;
        if (mut.epilepsy) out.epilepsy = true;
        if (mut.armored) out.armored = true;
        if (mut.render) out.render = mut.render;
        return out;
    }

    return {
        CATEGORIES,
        TIERS,
        MUTATIONS,
        LIST,
        BY_ID,
        get(id) { return BY_ID.get(id) || BY_ID.get('square'); },
        buildVariant,
        pickWeighted,
    };
})();
