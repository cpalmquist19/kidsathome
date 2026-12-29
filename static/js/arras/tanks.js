// Comprehensive Arras.io Tank Roster for Ultimate Infinitly Stupid Arras.io
// Organized by classic Arras.io upgrade branches + Special/Boss/Sandbox classes.
// Barrel coordinates use tank-radius units: l=length, w=width, aspect=tip taper, x=forward, y=side, a=deg, d=delay (0..1).

window.ARRAS_TANKS = (() => {
    const BRANCHES = [
        { id: 'all', name: 'All', color: '#3ca4cb' },
        { id: 'custom', name: 'Custom / Stupid', color: '#38bdf8' },
        { id: 'basic', name: 'Basic', color: '#3ca4cb' },
        { id: 'twin', name: 'Twin', color: '#45b7d1' },
        { id: 'sniper', name: 'Sniper', color: '#6c8cff' },
        { id: 'machine', name: 'Machine Gun', color: '#f59e0b' },
        { id: 'flank', name: 'Flank Guard', color: '#f43f5e' },
        { id: 'director', name: 'Director', color: '#a855f7' },
        { id: 'pounder', name: 'Pounder', color: '#ef4444' },
        { id: 'trapper', name: 'Trapper', color: '#10b981' },
        { id: 'desmos', name: 'Desmos', color: '#ec4899' },
        { id: 'smasher', name: 'Smasher', color: '#64748b' },
        { id: 'special', name: 'Special / Boss', color: '#eab308' },
    ];

    // Gun builder helper
    function g(l, w, aspect = 1, x = 0, y = 0, a = 0, d = 0, type = 'bullet', stats = {}) {
        return {
            l, w, aspect, x, y, a, d, type,
            reload: stats.reload ?? 0.48,
            speed: stats.speed ?? 540,
            size: stats.size ?? 0.38,
            dmg: stats.dmg ?? 16,
            hp: stats.hp ?? 24,
            recoil: stats.recoil ?? 1.0,
            life: stats.life ?? 1.75,
            spread: stats.spread ?? 0.04,
            max: stats.max ?? 0,
            color: stats.color ?? null,
            noShoot: type === 'decor',
            waveAmp: stats.waveAmp ?? 0,
            waveDir: stats.waveDir ?? 1,
            trapezoid: !!stats.trapezoid,
            tipCap: !!stats.tipCap,
        };
    }

    // Trapper nozzle (barrel + flared tip cap)
    function trapGun(l, w, a = 0, y = 0, d = 0, stats = {}) {
        const s = {
            reload: 0.92, speed: 390, size: 0.46, dmg: 26, hp: 55, recoil: 0.7, life: 9.0, spread: 0.08, max: 14,
            ...stats,
        };
        return [
            g(l, w, 1, 0, y, a, 0, 'decor'),
            g(0.32, w, 1.55, l, y, a, d, s.type || 'trap', s),
        ];
    }

    // Drone spawner flared nozzle
    function droneGun(l, w, a = 0, d = 0, stats = {}) {
        return g(l, w, 1.65, 0, 0, a, d, stats.type || 'drone', {
            reload: 1.15, speed: 290, size: 0.42, dmg: 24, hp: 38, recoil: 0.25, life: 99, max: 8, spread: 0.08,
            ...stats,
        });
    }

    // Swarm mini-drone spawner
    function swarmGun(l, w, a = 0, y = 0, d = 0, stats = {}) {
        return g(l, w, 0.72, 0, y, a, d, 'swarm', {
            reload: 0.55, speed: 400, size: 0.28, dmg: 14, hp: 16, recoil: 0.2, life: 5.5, max: 18, spread: 0.14,
            ...stats,
        });
    }

    // Auto-turret definition mounted on top/around tank
    function tur(x = 0, y = 0, r = 0.44, a = 0, gunList = null, independent = true) {
        return {
            x, y, r, a, independent,
            guns: gunList || [g(1.15, 0.5, 1, 0, 0, 0, 0, 'bullet', { reload: 0.46, speed: 560, size: 0.30, dmg: 12, hp: 16, recoil: 0 })],
        };
    }

    function radial(count, fn, startDeg = 0) {
        const out = [];
        for (let i = 0; i < count; i++) {
            const res = fn(startDeg + (i * 360) / count, i);
            if (Array.isArray(res)) out.push(...res);
            else out.push(res);
        }
        return out;
    }

    const flat = (arr) => arr.flat(Infinity);

    // Preset gun stat profiles
    const SNIPER_S = { reload: 0.72, speed: 780, size: 0.35, dmg: 28, hp: 34, recoil: 1.4, life: 1.9, spread: 0.015 };
    const ASSASSIN_S = { reload: 0.90, speed: 880, size: 0.36, dmg: 38, hp: 44, recoil: 1.8, life: 2.1, spread: 0.01 };
    const RANGER_S = { reload: 0.96, speed: 940, size: 0.36, dmg: 44, hp: 52, recoil: 2.0, life: 2.25, spread: 0.006 };
    const MG_S = { reload: 0.25, speed: 520, size: 0.36, dmg: 12, hp: 18, recoil: 0.75, life: 1.45, spread: 0.24 };
    const SPRAY_S = { reload: 0.20, speed: 510, size: 0.26, dmg: 10, hp: 14, recoil: 0.45, life: 1.4, spread: 0.28 };
    const GUNNER_S = { reload: 0.30, speed: 560, size: 0.22, dmg: 9, hp: 13, recoil: 0.35, life: 1.45, spread: 0.08 };
    const POUNDER_S = { reload: 0.78, speed: 490, size: 0.60, dmg: 34, hp: 48, recoil: 2.2, life: 2.0, spread: 0.04 };
    const DESTROYER_S = { reload: 1.12, speed: 460, size: 0.78, dmg: 60, hp: 82, recoil: 3.6, life: 2.2, spread: 0.03 };
    const ANNIHILATOR_S = { reload: 1.24, speed: 445, size: 0.98, dmg: 86, hp: 120, recoil: 4.8, life: 2.35, spread: 0.025 };
    const MINI_S = { reload: 0.32, speed: 690, size: 0.32, dmg: 15, hp: 20, recoil: 0.55, life: 1.7, spread: 0.03 };
    const STREAM_S = { reload: 0.26, speed: 700, size: 0.31, dmg: 13, hp: 18, recoil: 0.32, life: 1.75, spread: 0.03 };
    const DESMOS_S = { reload: 0.50, speed: 560, size: 0.36, dmg: 18, hp: 26, recoil: 0.85, life: 1.9, spread: 0.02, waveAmp: 1 };

    const LIST = [
        // ==================== CUSTOM / STUPID TANKS ====================
        { id: 'neutron', name: 'Neutron', branch: 'custom', tier: 3, color: '#38bdf8', stroke: '#0c4a6e', bodyScale: 1.08, fov: 1.18,
          maxHp: Infinity, hpLabel: '∞',
          guns: [
            g(1.98, 0.80, 1.15, 0, -0.52, -10, 0, 'neutron_star', { reload: 1.05, speed: 430, size: 0.54, dmg: 2.2222222222222224e24, hp: 1e30, life: 5.5, spread: 0, color: '#7dd3fc' }),
            g(1.98, 0.80, 1.15, 0, 0.52, 10, 0, 'neutron_star', { reload: 1.05, speed: 430, size: 0.54, dmg: 2.2222222222222224e24, hp: 1e30, life: 5.5, spread: 0, color: '#7dd3fc' }),
          ] },

        { id: 'oblivion_abyss', name: 'Oblivion Abyss', branch: 'custom', tier: 3, color: '#1e1b4b', stroke: '#a855f7', bodyScale: 1.32, fov: 1.48, chargeDuration: 10.0,
          maxHp: 8.429102e303, hpLabel: '8.429102 Centillion',
          guns: [
            g(1.45, 1.55, 1.25, 0, 0, 0, 0, 'decor'),
            g(1.95, 1.28, 1.52, 0, 0, 0, 0, 'oblivion_orb', { reload: 10.0, speed: 62, size: 4.2, dmg: 4.49723e58, hp: Infinity, life: 45, spread: 0, color: '#4f46e5' }),
          ] },

        { id: 'chrono_star', name: 'Chrono Star', branch: 'custom', tier: 3, color: '#10b981', stroke: '#064e3b', bodyScale: 1.15, fov: 1.28, chronoCycle: true,
          maxHp: 1e305, hpLabel: '337 Micrillion',
          guns: [
            g(1.92, 0.56, 1.18, 0, -0.35, -18, 0, 'chrono_orb', { reload: 1.15, speed: 135, size: 0.85, dmg: 3.7e24, hp: Infinity, life: 12, spread: 0, color: '#34d399' }),
            g(1.92, 0.56, 1.18, 0, 0.35, 18, 0, 'chrono_orb', { reload: 1.15, speed: 135, size: 0.85, dmg: 3.7e24, hp: Infinity, life: 12, spread: 0, color: '#34d399' }),
            g(2.08, 0.62, 1.18, 0, 0, 0, 0, 'chrono_orb', { reload: 1.15, speed: 135, size: 0.85, dmg: 3.7e24, hp: Infinity, life: 12, spread: 0, color: '#34d399' }),
          ] },

        { id: 'void_destroyer', name: 'Void Destroyer', branch: 'custom', tier: 3, color: '#0f172a', stroke: '#22d3ee', bodyScale: 1.38, fov: 1.52, voidBeam: true,
          maxHp: 1e305, hpLabel: '6.2 Vecillion',
          guns: [
            g(3.15, 1.72, 1.25, 0, 0, 0, 0, 'decor'),
            g(2.90, 1.05, 1.0, 0, 0, 0, 0, 'decor'),
          ] },

        { id: 'shockwave', name: 'Shockwave', branch: 'custom', tier: 3, color: '#06b6d4', stroke: '#083344', bodyScale: 1.12, fov: 1.24,
          maxHp: 1e305, hpLabel: '46.87 Xonillion',
          guns: [
            g(1.55, 0.96, 1.0, 0, 0, 0, 0, 'decor'),
            g(2.05, 1.24, 1.52, 0, 0, 0, 0, 'shockwave', { reload: 0.58, speed: 620, size: 1.35, dmg: 3.2e39, hp: Infinity, recoil: 2.2, life: 1.35, spread: 0, color: '#22d3ee' }),
          ] },

        { id: 'tesseract_tank', name: 'The Tesseract', branch: 'custom', tier: 3, color: '#8b5cf6', stroke: '#2e1065', bodyScale: 1.18, fov: 1.28,
          tesseractTank: true, maxHp: 1e305, hpLabel: '4.44 Octillion',
          guns: [
            g(1.45, 1.15, 0.8, 0, 0, 0, 0, 'decor'),
            g(1.92, 0.72, 1.38, 0, 0, 0, 0, 'slice_4d', { reload: 0.46, speed: 640, size: 0.56, dmg: 1.4e18, hp: Infinity, recoil: 0.8, life: 2.4, spread: 0.02, color: '#a855f7' }),
          ] },

        { id: 'hawking_radiator', name: 'The Hawking Radiator', branch: 'custom', tier: 3, color: '#0ea5e9', stroke: '#1e1b4b', bodyScale: 1.14, fov: 1.26,
          hawkingTank: true, maxHp: 1e305, hpLabel: '1.37 Nonillion',
          guns: [
            g(1.88, 0.58, 1.15, 0, -0.48, 0, 0, 'entangled_bullet', { reload: 0.62, speed: 580, size: 0.36, dmg: 6.4e17, hp: 1e12, recoil: 0.6, life: 2.3, spread: 0, color: '#22d3ee' }),
            g(1.88, 0.58, 1.15, 0, 0.48, 0, 0, 'entangled_bullet', { reload: 0.62, speed: 580, size: 0.36, dmg: 6.4e17, hp: 1e12, recoil: 0.6, life: 2.3, spread: 0, color: '#f472b6' }),
          ] },

        { id: 'string_weaver', name: 'The String Weaver', branch: 'custom', tier: 3, color: '#f59e0b', stroke: '#164e63', bodyScale: 1.12, fov: 1.28,
          stringWeaver: true, maxHp: 1e305, hpLabel: '8.88 Septillion',
          guns: [
            g(2.08, 0.24, 0.9, 0, -0.42, 0, 0, 'decor'),
            g(2.08, 0.24, 0.9, 0, 0.42, 0, 0, 'decor'),
            g(1.25, 0.96, 1.2, 0, 0, 0, 0, 'decor'),
          ] },

        { id: 'false_vacuum', name: 'The False Vacuum', branch: 'custom', tier: 3, color: '#6366f1', stroke: '#1e1b4b', bodyScale: 1.16, fov: 1.32,
          falseVacuum: true, maxHp: 1e305, hpLabel: '2.71 Decillion',
          guns: [
            g(1.75, 0.92, 1.48, 0, 0, 0, 0, 'vacuum_bubble', { reload: 0.95, speed: 215, size: 0.36, dmg: 4.5e24, hp: 1, recoil: 0.4, life: 6.5, spread: 0, color: '#c084fc' }),
          ] },

        { id: 'pulsar', name: 'The Pulsar', branch: 'custom', tier: 3, color: '#38bdf8', stroke: '#082f49', bodyScale: 1.18, fov: 1.36,
          pulsarTank: true, maxHp: 1e305, hpLabel: '9.12 Undecillion',
          guns: [
            g(2.15, 0.72, 1.22, 0, 0, 0, 0, 'pulsar_shot', { reload: 0.24, speed: 740, size: 0.36, dmg: 8.5e16, hp: 1e12, recoil: 0, life: 1.8, spread: 0.02, color: '#7dd3fc' }),
            g(2.15, 0.72, 1.22, 0, 0, 180, 0, 'pulsar_shot', { reload: 0.24, speed: 740, size: 0.36, dmg: 8.5e16, hp: 1e12, recoil: 0, life: 1.8, spread: 0.02, color: '#e879f9' }),
          ] },

        { id: 'dyson_swarm', name: 'The Dyson Swarm', branch: 'custom', tier: 3, color: '#facc15', stroke: '#7c2d12', bodyScale: 1.22, fov: 1.38,
          dysonSwarm: true, maxHp: 1e305, hpLabel: '7.45 Tredecillion',
          guns: [
            g(1.38, 0.85, 1.45, 0, 0, 0, 0, 'decor'),
          ] },

        { id: 'boltzmann_brain', name: 'The Boltzmann Brain', branch: 'custom', tier: 3, color: '#c084fc', stroke: '#3b0764', bodyScale: 1.15, fov: 1.32,
          boltzmannBrain: true, maxHp: 1e305, hpLabel: '5.55 Quindecillion',
          guns: [
            g(1.72, 0.54, 1.3, 0, 0, 0, 0, 'schrodinger_orb', { reload: 0.72, speed: 560, size: 0.42, dmg: 8.8e20, hp: 1e14, recoil: 0.4, life: 2.6, spread: 0.04, color: '#e879f9' }),
          ] },

        { id: 'alcubierre_warp', name: 'The Alcubierre Warp', branch: 'custom', tier: 3, color: '#0ea5e9', stroke: '#0c4a6e', bodyScale: 1.16, fov: 1.36,
          alcubierreWarp: true, maxHp: 1e305, hpLabel: '3.14 Sexdecillion',
          guns: [
            g(2.25, 0.34, 0.65, 0, 0, 0, 0, 'decor'),
            g(1.72, 0.42, 1.35, -0.1, -0.78, 0, 0, 'decor'),
            g(1.72, 0.42, 1.35, -0.1, 0.78, 0, 0, 'decor'),
          ] },

        { id: 'klein_gordon', name: 'The Klein-Gordon', branch: 'custom', tier: 3, color: '#22d3ee', stroke: '#701a75', bodyScale: 1.14, fov: 1.28,
          kleinGordon: true, maxHp: 1e305, hpLabel: '2.71 Septendecillion',
          guns: [
            g(1.92, 0.62, 1.25, 0, -0.35, 0, 0, 'parity_bolt', { reload: 0.34, speed: 640, size: 0.34, dmg: 1.9e19, hp: 1e12, recoil: 0.3, life: 2.2, spread: 0, color: '#22d3ee', waveAmp: 1, waveDir: 1 }),
            g(1.92, 0.62, 1.25, 0, 0.35, 0, 0, 'parity_bolt', { reload: 0.34, speed: 640, size: 0.34, dmg: 1.9e19, hp: 1e12, recoil: 0.3, life: 2.2, spread: 0, color: '#f472b6', waveAmp: 1, waveDir: -1 }),
            g(1.45, 0.56, 1.4, 0, 0, 180, 0, 'decor'),
          ] },

        { id: 'hulk_snot', name: 'Hulk Snot', branch: 'custom', tier: 3, color: '#84cc16', stroke: '#1a2e05', bodyScale: 1.24, fov: 1.32,
          hulkSnot: true, maxHp: 1e305, hpLabel: '7.77 Octodecillion',
          guns: [
            g(1.95, 0.72, 1.0, 0, -0.68, 0, 0, 'rad_snot', { reload: 0.44, speed: 600, size: 0.44, dmg: 6.9e20, hp: 1e12, recoil: 1.2, life: 2.2, spread: 0.05, color: '#a3e635' }),
            g(1.95, 0.72, 1.0, 0, 0.68, 0, 0.5, 'rad_snot', { reload: 0.44, speed: 600, size: 0.44, dmg: 6.9e20, hp: 1e12, recoil: 1.2, life: 2.2, spread: 0.05, color: '#a3e635' }),
          ] },

        // ==================== BASIC ====================
        { id: 'basic', name: 'Basic', branch: 'basic', tier: 0, body: 'circle', fov: 1.0,
          guns: [g(1.85, 0.85)], upgrades: ['twin', 'sniper', 'machine_gun', 'flank_guard', 'director', 'pounder', 'trapper', 'desmos', 'smasher'] },

        // ==================== TWIN BRANCH ====================
        { id: 'twin', name: 'Twin', branch: 'twin', tier: 1,
          guns: [g(1.88, 0.75, 1, 0, -0.5, 0, 0, 'bullet', { reload: 0.44, dmg: 13, size: 0.33 }), g(1.88, 0.75, 1, 0, 0.5, 0, 0.5, 'bullet', { reload: 0.44, dmg: 13, size: 0.33 })],
          upgrades: ['double_twin', 'triple_shot', 'hewn_double', 'gunner', 'bulwark'] },

        { id: 'triple_shot', name: 'Triple Shot', branch: 'twin', tier: 2,
          guns: [g(1.85, 0.75, 1, 0, -0.2, -32, 0.33, 'bullet', { reload: 0.46, dmg: 13, size: 0.33 }), g(1.85, 0.75, 1, 0, 0.2, 32, 0.66, 'bullet', { reload: 0.46, dmg: 13, size: 0.33 }), g(1.98, 0.78, 1, 0, 0, 0, 0, 'bullet', { reload: 0.46, dmg: 14, size: 0.34 })],
          upgrades: ['triplet', 'penta_shot', 'spreadshot', 'bent_double', 'bent_hybrid'] },

        { id: 'double_twin', name: 'Double Twin', branch: 'twin', tier: 2,
          guns: [
            g(1.88, 0.72, 1, 0, -0.5, 0, 0, 'bullet', { reload: 0.48, dmg: 12, size: 0.31 }),
            g(1.88, 0.72, 1, 0, 0.5, 0, 0.5, 'bullet', { reload: 0.48, dmg: 12, size: 0.31 }),
            g(1.88, 0.72, 1, 0, -0.5, 180, 0, 'bullet', { reload: 0.48, dmg: 12, size: 0.31 }),
            g(1.88, 0.72, 1, 0, 0.5, 180, 0.5, 'bullet', { reload: 0.48, dmg: 12, size: 0.31 }),
          ],
          upgrades: ['triple_twin', 'auto_double', 'hewn_double', 'bent_double'] },

        { id: 'hewn_double', name: 'Hewn Double', branch: 'twin', tier: 2,
          guns: [
            g(1.68, 0.72, 1, 0, -0.45, 22, 0.5, 'bullet', { reload: 0.50, dmg: 12, size: 0.31 }),
            g(1.68, 0.72, 1, 0, 0.45, -22, 0.5, 'bullet', { reload: 0.50, dmg: 12, size: 0.31 }),
            g(1.88, 0.72, 1, 0, -0.5, 180, 0, 'bullet', { reload: 0.50, dmg: 12, size: 0.31 }),
            g(1.88, 0.72, 1, 0, 0.5, 180, 0.5, 'bullet', { reload: 0.50, dmg: 12, size: 0.31 }),
            g(1.88, 0.72, 1, 0, -0.5, 0, 0, 'bullet', { reload: 0.50, dmg: 12, size: 0.31 }),
            g(1.88, 0.72, 1, 0, 0.5, 0, 0.5, 'bullet', { reload: 0.50, dmg: 12, size: 0.31 }),
          ] },

        { id: 'triplet', name: 'Triplet', branch: 'twin', tier: 3,
          guns: [
            g(1.82, 0.72, 1, 0, -0.62, 0, 0.5, 'bullet', { reload: 0.42, dmg: 13, size: 0.31, recoil: 0.75 }),
            g(1.82, 0.72, 1, 0, 0.62, 0, 0.5, 'bullet', { reload: 0.42, dmg: 13, size: 0.31, recoil: 0.75 }),
            g(2.08, 0.78, 1, 0, 0, 0, 0, 'bullet', { reload: 0.42, dmg: 14, size: 0.34, recoil: 0.85 }),
          ] },

        { id: 'penta_shot', name: 'Penta Shot', branch: 'twin', tier: 3,
          guns: [
            g(1.56, 0.72, 1, 0, 0, -45, 0.66, 'bullet', { reload: 0.52, dmg: 12, size: 0.31, recoil: 0.7 }),
            g(1.56, 0.72, 1, 0, 0, 45, 0.66, 'bullet', { reload: 0.52, dmg: 12, size: 0.31, recoil: 0.7 }),
            g(1.82, 0.74, 1, 0, 0, -22, 0.33, 'bullet', { reload: 0.52, dmg: 12, size: 0.32, recoil: 0.7 }),
            g(1.82, 0.74, 1, 0, 0, 22, 0.33, 'bullet', { reload: 0.52, dmg: 12, size: 0.32, recoil: 0.7 }),
            g(2.05, 0.78, 1, 0, 0, 0, 0, 'bullet', { reload: 0.52, dmg: 14, size: 0.34, recoil: 0.8 }),
          ] },

        { id: 'spreadshot', name: 'Spreadshot', branch: 'twin', tier: 3,
          guns: [
            ...[-75, -60, -45, -30, -15, 15, 30, 45, 60, 75].map((ang, idx) =>
                g(1.92 - Math.abs(ang) * 0.0082, 0.46, 1, 0, 0, ang, (Math.abs(ang) / 75) * 0.85, 'bullet', { reload: 0.58, dmg: 9, size: 0.22, recoil: 0.16, spread: 0.02 })),
            g(2.08, 0.78, 1, 0, 0, 0, 0, 'bullet', { reload: 0.58, dmg: 15, size: 0.34, recoil: 0.55 }),
          ] },

        { id: 'triple_twin', name: 'Triple Twin', branch: 'twin', tier: 3,
          guns: radial(3, (ang) => [
            g(1.88, 0.68, 1, 0, -0.48, ang, 0, 'bullet', { reload: 0.52, dmg: 11, size: 0.30, recoil: 0.5 }),
            g(1.88, 0.68, 1, 0, 0.48, ang, 0.5, 'bullet', { reload: 0.52, dmg: 11, size: 0.30, recoil: 0.5 }),
          ]) },

        { id: 'auto_double', name: 'Auto-Double', branch: 'twin', tier: 3,
          guns: [
            g(1.88, 0.72, 1, 0, -0.5, 0, 0, 'bullet', { reload: 0.50, dmg: 12, size: 0.31 }),
            g(1.88, 0.72, 1, 0, 0.5, 0, 0.5, 'bullet', { reload: 0.50, dmg: 12, size: 0.31 }),
            g(1.88, 0.72, 1, 0, -0.5, 180, 0, 'bullet', { reload: 0.50, dmg: 12, size: 0.31 }),
            g(1.88, 0.72, 1, 0, 0.5, 180, 0.5, 'bullet', { reload: 0.50, dmg: 12, size: 0.31 }),
          ],
          turrets: [tur(0, 0, 0.48)] },

        { id: 'bent_double', name: 'Bent Double', branch: 'twin', tier: 3,
          guns: radial(2, (ang) => [
            g(1.82, 0.70, 1, 0, 0, ang - 28, 0.33, 'bullet', { reload: 0.55, dmg: 11, size: 0.30 }),
            g(1.82, 0.70, 1, 0, 0, ang + 28, 0.66, 'bullet', { reload: 0.55, dmg: 11, size: 0.30 }),
            g(2.00, 0.74, 1, 0, 0, ang, 0, 'bullet', { reload: 0.55, dmg: 12, size: 0.31 }),
          ]) },

        { id: 'bent_hybrid', name: 'Bent Hybrid', branch: 'twin', tier: 3,
          guns: [
            g(1.82, 0.72, 1, 0, 0, -28, 0.33, 'bullet', { reload: 0.50, dmg: 13, size: 0.32 }),
            g(1.82, 0.72, 1, 0, 0, 28, 0.66, 'bullet', { reload: 0.50, dmg: 13, size: 0.32 }),
            g(2.00, 0.76, 1, 0, 0, 0, 0, 'bullet', { reload: 0.50, dmg: 14, size: 0.34 }),
            droneGun(1.65, 1.0, 180, 0, { max: 3 }),
          ] },

        { id: 'bulwark', name: 'Bulwark', branch: 'twin', tier: 3,
          guns: flat([
            trapGun(1.55, 0.62, 180, -0.45, 0),
            trapGun(1.55, 0.62, 180, 0.45, 0.5),
            g(1.88, 0.72, 1, 0, -0.5, 0, 0, 'bullet', { reload: 0.46, dmg: 13, size: 0.32 }),
            g(1.88, 0.72, 1, 0, 0.5, 0, 0.5, 'bullet', { reload: 0.46, dmg: 13, size: 0.32 }),
          ]) },

        { id: 'dual', name: 'Dual', branch: 'twin', tier: 3,
          guns: [
            g(1.75, 0.64, 1, 0, -0.55, 0, 0, 'bullet', { reload: 0.55, speed: 680, dmg: 14, size: 0.28 }),
            g(1.75, 0.64, 1, 0, 0.55, 0, 0.5, 'bullet', { reload: 0.55, speed: 680, dmg: 14, size: 0.28 }),
            g(2.10, 0.78, 1, 0, -0.55, 0, 0.25, 'bullet', { reload: 0.55, speed: 680, dmg: 16, size: 0.34 }),
            g(2.10, 0.78, 1, 0, 0.55, 0, 0.75, 'bullet', { reload: 0.55, speed: 680, dmg: 16, size: 0.34 }),
          ] },

        { id: 'musket', name: 'Musket', branch: 'twin', tier: 3,
          guns: [
            g(2.35, 0.68, 1, 0, -0.45, 0, 0, 'bullet', SNIPER_S),
            g(2.35, 0.68, 1, 0, 0.45, 0, 0.5, 'bullet', SNIPER_S),
          ] },

        // ==================== SNIPER BRANCH ====================
        { id: 'sniper', name: 'Sniper', branch: 'sniper', tier: 1, fov: 1.18,
          guns: [g(2.30, 0.80, 1, 0, 0, 0, 0, 'bullet', SNIPER_S)],
          upgrades: ['assassin', 'hunter', 'minigun', 'rifle', 'overseer', 'bushwhacker', 'dual', 'musket'] },

        { id: 'assassin', name: 'Assassin', branch: 'sniper', tier: 2, fov: 1.32,
          guns: [g(2.68, 0.80, 1, 0, 0, 0, 0, 'bullet', ASSASSIN_S)],
          upgrades: ['ranger', 'stalker', 'auto_assassin', 'falcon', 'marksman'] },

        { id: 'ranger', name: 'Ranger', branch: 'sniper', tier: 3, fov: 1.48,
          guns: [g(2.68, 0.80, 1, 0, 0, 0, 0, 'bullet', RANGER_S), g(0.95, 0.92, 0.78, 0, 0, 0, 0, 'decor')] },

        { id: 'stalker', name: 'Stalker', branch: 'sniper', tier: 3, fov: 1.35, invisible: true,
          guns: [g(2.68, 0.80, 0.65, 0, 0, 0, 0, 'bullet', ASSASSIN_S)] },

        { id: 'auto_assassin', name: 'Auto-Assassin', branch: 'sniper', tier: 3, fov: 1.32,
          guns: [g(2.68, 0.80, 1, 0, 0, 0, 0, 'bullet', ASSASSIN_S)],
          turrets: [tur(0, 0, 0.48)] },

        { id: 'marksman', name: 'Marksman', branch: 'sniper', tier: 3, fov: 1.38,
          guns: [g(2.90, 0.80, 1, 0, 0, 0, 0, 'bullet', { ...RANGER_S, speed: 1020, dmg: 50 }), g(0.7, 0.98, 0.72, 0.9, 0, 0, 0, 'decor')] },

        { id: 'hunter', name: 'Hunter', branch: 'sniper', tier: 2, fov: 1.24,
          guns: [
            g(2.38, 0.68, 1, 0, 0, 0, 0, 'bullet', { reload: 0.92, speed: 780, size: 0.30, dmg: 24, hp: 30, recoil: 1.0 }),
            g(2.00, 0.92, 1, 0, 0, 0, 0.14, 'bullet', { reload: 0.92, speed: 710, size: 0.42, dmg: 30, hp: 36, recoil: 1.2 }),
          ],
          upgrades: ['predator', 'x_hunter', 'poacher', 'sidewinder', 'armsman'] },

        { id: 'predator', name: 'Predator', branch: 'sniper', tier: 3, fov: 1.36,
          guns: [
            g(2.45, 0.62, 1, 0, 0, 0, 0, 'bullet', { reload: 0.92, speed: 820, size: 0.28, dmg: 22, hp: 28 }),
            g(2.14, 0.84, 1, 0, 0, 0, 0.10, 'bullet', { reload: 0.92, speed: 770, size: 0.38, dmg: 26, hp: 32 }),
            g(1.85, 1.04, 1, 0, 0, 0, 0.20, 'bullet', { reload: 0.92, speed: 720, size: 0.48, dmg: 32, hp: 40 }),
          ] },

        { id: 'x_hunter', name: 'X-Hunter', branch: 'sniper', tier: 3, fov: 1.32,
          guns: [
            g(2.45, 0.60, 1, 0, 0, 0, 0, 'bullet', { reload: 0.88, speed: 800, size: 0.28, dmg: 22 }),
            g(2.10, 0.82, 1, 0, 0, 0, 0.12, 'bullet', { reload: 0.88, speed: 740, size: 0.36, dmg: 26 }),
            g(1.75, 1.02, 1, 0, 0, 0, 0.24, 'bullet', { reload: 0.88, speed: 680, size: 0.44, dmg: 30 }),
          ] },

        { id: 'poacher', name: 'Poacher', branch: 'sniper', tier: 3, fov: 1.24,
          guns: [
            g(2.38, 0.68, 1, 0, 0, 0, 0, 'bullet', { reload: 0.95, speed: 780, size: 0.30, dmg: 24 }),
            g(2.00, 0.92, 1, 0, 0, 0, 0.14, 'bullet', { reload: 0.95, speed: 710, size: 0.42, dmg: 30 }),
            droneGun(1.62, 0.98, 180, 0, { max: 3 }),
          ] },

        { id: 'armsman', name: 'Armsman', branch: 'sniper', tier: 3, fov: 1.24,
          guns: [
            g(2.38, 0.68, 1, 0, 0, 0, 0, 'bullet', { reload: 0.92, speed: 780, size: 0.30, dmg: 24 }),
            g(2.00, 0.92, 1, 0, 0, 0, 0.14, 'bullet', { reload: 0.92, speed: 710, size: 0.42, dmg: 30 }),
          ],
          turrets: [tur(0, 0, 0.46)] },

        { id: 'minigun', name: 'Minigun', branch: 'sniper', tier: 2, fov: 1.08,
          guns: [
            g(2.05, 0.72, 1, 0, 0, 0, 0, 'bullet', MINI_S),
            g(1.85, 0.72, 1, 0, 0, 0, 0.33, 'bullet', MINI_S),
            g(1.65, 0.72, 1, 0, 0, 0, 0.66, 'bullet', MINI_S),
          ],
          upgrades: ['streamliner', 'nailgun', 'crop_duster', 'barricade', 'auto_minigun'] },

        { id: 'streamliner', name: 'Streamliner', branch: 'sniper', tier: 3, fov: 1.15,
          guns: [
            g(2.35, 0.68, 1, 0, 0, 0, 0.0, 'bullet', STREAM_S),
            g(2.15, 0.68, 1, 0, 0, 0, 0.2, 'bullet', STREAM_S),
            g(1.95, 0.68, 1, 0, 0, 0, 0.4, 'bullet', STREAM_S),
            g(1.75, 0.68, 1, 0, 0, 0, 0.6, 'bullet', STREAM_S),
            g(1.55, 0.68, 1, 0, 0, 0, 0.8, 'bullet', STREAM_S),
          ] },

        { id: 'crop_duster', name: 'Crop Duster', branch: 'sniper', tier: 3, fov: 1.08,
          guns: flat([
            g(2.05, 0.72, 1, 0, 0, 0, 0, 'bullet', MINI_S),
            g(1.85, 0.72, 1, 0, 0, 0, 0.33, 'bullet', MINI_S),
            trapGun(1.65, 0.72, 180, 0, 0),
          ]) },

        { id: 'auto_minigun', name: 'Auto-Minigun', branch: 'sniper', tier: 3, fov: 1.08,
          guns: [
            g(2.05, 0.72, 1, 0, 0, 0, 0, 'bullet', MINI_S),
            g(1.85, 0.72, 1, 0, 0, 0, 0.33, 'bullet', MINI_S),
            g(1.65, 0.72, 1, 0, 0, 0, 0.66, 'bullet', MINI_S),
          ],
          turrets: [tur(0, 0, 0.48)] },

        { id: 'rifle', name: 'Rifle', branch: 'sniper', tier: 2, fov: 1.24,
          guns: [
            g(2.05, 0.72, 1, 0, 0, 0, 0, 'bullet', { reload: 0.65, speed: 780, size: 0.32, dmg: 26, hp: 32 }),
            g(1.38, 0.56, 1, 0, -0.45, 0, 0.5, 'bullet', { reload: 0.65, speed: 700, size: 0.22, dmg: 13, hp: 18 }),
            g(1.38, 0.56, 1, 0, 0.45, 0, 0.5, 'bullet', { reload: 0.65, speed: 700, size: 0.22, dmg: 13, hp: 18 }),
          ],
          upgrades: ['crossbow', 'musket', 'marksman'] },

        { id: 'crossbow', name: 'Crossbow', branch: 'sniper', tier: 3, fov: 1.28,
          guns: [
            g(2.38, 0.64, 1, 0, 0, 0, 0, 'bullet', { reload: 0.72, speed: 820, size: 0.30, dmg: 28 }),
            g(1.85, 0.52, 1, 0, -0.4, -18, 0.25, 'bullet', { reload: 0.72, speed: 740, size: 0.22, dmg: 14 }),
            g(1.85, 0.52, 1, 0, 0.4, 18, 0.25, 'bullet', { reload: 0.72, speed: 740, size: 0.22, dmg: 14 }),
            g(1.50, 0.44, 1, 0, -0.6, -34, 0.5, 'bullet', { reload: 0.72, speed: 680, size: 0.18, dmg: 10 }),
            g(1.50, 0.44, 1, 0, 0.6, 34, 0.5, 'bullet', { reload: 0.72, speed: 680, size: 0.18, dmg: 10 }),
          ] },

        { id: 'bushwhacker', name: 'Bushwhacker', branch: 'sniper', tier: 2, fov: 1.22,
          guns: flat([
            g(2.32, 0.76, 1, 0, 0, 0, 0, 'bullet', SNIPER_S),
            trapGun(1.60, 0.78, 180, 0, 0),
          ]) },

        { id: 'falcon', name: 'Falcon', branch: 'sniper', tier: 3, fov: 1.25,
          guns: [
            g(2.55, 0.78, 1, 0, 0, 0, 0, 'bullet', ASSASSIN_S),
            g(1.65, 0.76, 1, 0, 0, 152, 0, 'bullet', { reload: 0.28, speed: 460, dmg: 9, recoil: 2.2, life: 0.65, spread: 0.14 }),
            g(1.65, 0.76, 1, 0, 0, -152, 0, 'bullet', { reload: 0.28, speed: 460, dmg: 9, recoil: 2.2, life: 0.65, spread: 0.14 }),
          ] },

        // ==================== MACHINE GUN BRANCH ====================
        { id: 'machine_gun', name: 'Machine Gun', branch: 'machine', tier: 1,
          guns: [g(1.55, 0.85, 1.48, 0, 0, 0, 0, 'bullet', MG_S)],
          upgrades: ['sprayer', 'gunner', 'artillery', 'blaster', 'focused_mg'] },

        { id: 'sprayer', name: 'Sprayer', branch: 'machine', tier: 2,
          guns: [
            g(2.12, 0.68, 1, 0, 0, 0, 0, 'bullet', { reload: 0.42, speed: 580, size: 0.34, dmg: 16, hp: 22, recoil: 0.6, spread: 0.04 }),
            g(1.55, 0.88, 1.48, 0, 0, 0, 0.5, 'bullet', SPRAY_S),
          ],
          upgrades: ['machine_gunner', 'focal'] },

        { id: 'focused_mg', name: 'Machine Gunner', branch: 'machine', tier: 2,
          guns: [g(1.85, 0.78, 1.32, 0, 0, 0, 0, 'bullet', { ...MG_S, reload: 0.20, spread: 0.15, speed: 580 })] },

        { id: 'machine_gunner', name: 'Gatling Gun', branch: 'machine', tier: 3,
          guns: [
            g(2.05, 0.76, 1.15, 0, -0.25, 0, 0, 'bullet', { ...SPRAY_S, reload: 0.18, spread: 0.16 }),
            g(2.05, 0.76, 1.15, 0, 0.25, 0, 0.5, 'bullet', { ...SPRAY_S, reload: 0.18, spread: 0.16 }),
          ] },

        { id: 'focal', name: 'Focal', branch: 'machine', tier: 3,
          guns: [
            g(2.22, 0.70, 1, 0, 0, 0, 0, 'bullet', { reload: 0.36, speed: 630, size: 0.34, dmg: 18, hp: 26, spread: 0.02 }),
            g(1.62, 0.86, 1.48, 0, 0, 0, 0.5, 'bullet', { ...SPRAY_S, spread: 0.12 }),
          ] },

        { id: 'gunner', name: 'Gunner', branch: 'machine', tier: 2,
          guns: [
            g(1.25, 0.38, 1, 0, -0.68, 0, 0.0, 'bullet', GUNNER_S),
            g(1.25, 0.38, 1, 0, 0.68, 0, 0.5, 'bullet', GUNNER_S),
            g(1.62, 0.38, 1, 0, -0.34, 0, 0.25, 'bullet', GUNNER_S),
            g(1.62, 0.38, 1, 0, 0.34, 0, 0.75, 'bullet', GUNNER_S),
          ],
          upgrades: ['auto_gunner', 'gunner_trapper', 'nailgun', 'machine_gunner_g'] },

        { id: 'auto_gunner', name: 'Auto-Gunner', branch: 'machine', tier: 3,
          guns: [
            g(1.25, 0.38, 1, 0, -0.68, 0, 0.0, 'bullet', GUNNER_S),
            g(1.25, 0.38, 1, 0, 0.68, 0, 0.5, 'bullet', GUNNER_S),
            g(1.62, 0.38, 1, 0, -0.34, 0, 0.25, 'bullet', GUNNER_S),
            g(1.62, 0.38, 1, 0, 0.34, 0, 0.75, 'bullet', GUNNER_S),
          ],
          turrets: [tur(0, 0, 0.48)] },

        { id: 'gunner_trapper', name: 'Gunner Trapper', branch: 'machine', tier: 3,
          guns: flat([
            g(1.88, 0.38, 1, 0, -0.36, 0, 0, 'bullet', GUNNER_S),
            g(1.88, 0.38, 1, 0, 0.36, 0, 0.5, 'bullet', GUNNER_S),
            trapGun(1.65, 0.88, 180, 0, 0),
          ]) },

        { id: 'nailgun', name: 'Nailgun', branch: 'machine', tier: 3,
          guns: [
            g(1.68, 0.32, 1, 0, -0.45, 0, 0.0, 'bullet', { ...GUNNER_S, reload: 0.22, speed: 690, size: 0.19, spread: 0.03 }),
            g(1.68, 0.32, 1, 0, 0.45, 0, 0.33, 'bullet', { ...GUNNER_S, reload: 0.22, speed: 690, size: 0.19, spread: 0.03 }),
            g(1.92, 0.32, 1, 0, 0, 0, 0.66, 'bullet', { ...GUNNER_S, reload: 0.22, speed: 690, size: 0.20, spread: 0.03 }),
          ] },

        { id: 'machine_gunner_g', name: 'Machine Gunner (G)', branch: 'machine', tier: 3,
          guns: [
            g(1.65, 0.90, 1.38, 0, 0, 0, 0, 'bullet', { ...SPRAY_S, reload: 0.22 }),
            g(1.25, 0.36, 1, 0, -0.58, 0, 0.25, 'bullet', GUNNER_S),
            g(1.25, 0.36, 1, 0, 0.58, 0, 0.75, 'bullet', GUNNER_S),
          ] },

        { id: 'blaster', name: 'Blaster', branch: 'machine', tier: 2,
          guns: [g(1.62, 0.88, 1.65, 0, 0, 0, 0, 'bullet', { ...MG_S, reload: 0.44, dmg: 18, size: 0.44, spread: 0.36, speed: 470 })] },

        // ==================== FLANK GUARD BRANCH ====================
        { id: 'flank_guard', name: 'Flank Guard', branch: 'flank', tier: 1,
          guns: [g(1.85, 0.82), g(1.60, 0.82, 1, 0, 0, 180, 0)],
          upgrades: ['tri_angle', 'hexa_tank', 'auto_3', 'twin_flank', 'trap_guard'] },

        { id: 'tri_angle', name: 'Tri-Angle', branch: 'flank', tier: 2,
          guns: [
            g(1.90, 0.82),
            g(1.65, 0.78, 1, 0, 0, 150, 0.1, 'bullet', { reload: 0.36, speed: 480, dmg: 11, recoil: 2.3, life: 0.8, spread: 0.1 }),
            g(1.65, 0.78, 1, 0, 0, -150, 0.1, 'bullet', { reload: 0.36, speed: 480, dmg: 11, recoil: 2.3, life: 0.8, spread: 0.1 }),
          ],
          upgrades: ['fighter', 'booster', 'surfer', 'auto_tri_angle', 'eagle', 'vulture'] },

        { id: 'booster', name: 'Booster', branch: 'flank', tier: 3,
          guns: [
            g(1.92, 0.82),
            g(1.42, 0.70, 1, 0, 0, 138, 0.25, 'bullet', { reload: 0.30, speed: 470, dmg: 9, recoil: 2.2, life: 0.65, spread: 0.12 }),
            g(1.42, 0.70, 1, 0, 0, -138, 0.25, 'bullet', { reload: 0.30, speed: 470, dmg: 9, recoil: 2.2, life: 0.65, spread: 0.12 }),
            g(1.75, 0.76, 1, 0, 0, 154, 0, 'bullet', { reload: 0.30, speed: 490, dmg: 10, recoil: 2.6, life: 0.72, spread: 0.10 }),
            g(1.75, 0.76, 1, 0, 0, -154, 0, 'bullet', { reload: 0.30, speed: 490, dmg: 10, recoil: 2.6, life: 0.72, spread: 0.10 }),
          ] },

        { id: 'fighter', name: 'Fighter', branch: 'flank', tier: 3,
          guns: [
            g(1.92, 0.82),
            g(1.68, 0.74, 1, 0, 0, 90, 0.1, 'bullet', { reload: 0.38, speed: 540, dmg: 14, recoil: 0.4 }),
            g(1.68, 0.74, 1, 0, 0, -90, 0.1, 'bullet', { reload: 0.38, speed: 540, dmg: 14, recoil: 0.4 }),
            g(1.68, 0.78, 1, 0, 0, 150, 0, 'bullet', { reload: 0.34, speed: 480, dmg: 11, recoil: 2.3, life: 0.78 }),
            g(1.68, 0.78, 1, 0, 0, -150, 0, 'bullet', { reload: 0.34, speed: 480, dmg: 11, recoil: 2.3, life: 0.78 }),
          ] },

        { id: 'surfer', name: 'Surfer', branch: 'flank', tier: 3,
          guns: [
            g(1.92, 0.82),
            g(1.68, 0.78, 1, 0, 0, 150, 0, 'bullet', { reload: 0.34, speed: 480, dmg: 11, recoil: 2.3, life: 0.78 }),
            g(1.68, 0.78, 1, 0, 0, -150, 0, 'bullet', { reload: 0.34, speed: 480, dmg: 11, recoil: 2.3, life: 0.78 }),
            swarmGun(1.30, 0.60, 115, 0, 0.2, { max: 6 }),
            swarmGun(1.30, 0.60, -115, 0, 0.6, { max: 6 }),
          ] },

        { id: 'auto_tri_angle', name: 'Auto-Tri-Angle', branch: 'flank', tier: 3,
          guns: [
            g(1.90, 0.82),
            g(1.65, 0.78, 1, 0, 0, 150, 0, 'bullet', { reload: 0.34, speed: 480, dmg: 11, recoil: 2.3, life: 0.8 }),
            g(1.65, 0.78, 1, 0, 0, -150, 0, 'bullet', { reload: 0.34, speed: 480, dmg: 11, recoil: 2.3, life: 0.8 }),
          ],
          turrets: [tur(0, 0, 0.48)] },

        { id: 'eagle', name: 'Eagle', branch: 'flank', tier: 3,
          guns: [
            g(1.92, 0.82),
            g(1.55, 0.70, 1, 0, 0, 130, 0, 'bullet', { reload: 0.36, speed: 460, recoil: 2.1, life: 0.7 }),
            g(1.55, 0.70, 1, 0, 0, -130, 0, 'bullet', { reload: 0.36, speed: 460, recoil: 2.1, life: 0.7 }),
            g(1.75, 0.76, 1, 0, 0, 160, 0.3, 'bullet', { reload: 0.36, speed: 460, recoil: 2.1, life: 0.7 }),
            g(1.75, 0.76, 1, 0, 0, -160, 0.3, 'bullet', { reload: 0.36, speed: 460, recoil: 2.1, life: 0.7 }),
          ],
          turrets: [tur(0, 0, 0.44)] },

        { id: 'vulture', name: 'Vulture', branch: 'flank', tier: 3,
          guns: [
            g(2.05, 0.82, 1, 0, 0, 0, 0, 'bullet', { reload: 0.48, speed: 620, dmg: 20 }),
            g(1.65, 0.78, 1, 0, 0, 150, 0, 'bullet', { reload: 0.34, recoil: 2.2, life: 0.78 }),
            g(1.65, 0.78, 1, 0, 0, -150, 0, 'bullet', { reload: 0.34, recoil: 2.2, life: 0.78 }),
            droneGun(1.45, 0.90, 180, 0, { max: 3 }),
          ] },

        { id: 'hexa_tank', name: 'Hexa Tank', branch: 'flank', tier: 2,
          guns: radial(6, (ang, i) => g(1.82, 0.74, 1, 0, 0, ang, (i % 2) * 0.5, 'bullet', { reload: 0.52, dmg: 12, size: 0.32, recoil: 0.45 })),
          upgrades: ['octo_tank', 'cyclone', 'hexa_trapper', 'vortex'] },

        { id: 'octo_tank', name: 'Octo Tank', branch: 'flank', tier: 3,
          guns: radial(8, (ang, i) => g(1.82, 0.72, 1, 0, 0, ang, (i % 2) * 0.5, 'bullet', { reload: 0.52, dmg: 12, size: 0.31, recoil: 0.3 })) },

        { id: 'cyclone', name: 'Cyclone', branch: 'flank', tier: 3,
          guns: radial(12, (ang, i) => g(1.78, 0.56, 1, 0, 0, ang, (i % 3) * 0.33, 'bullet', { reload: 0.54, dmg: 10, size: 0.25, recoil: 0.18 })) },

        { id: 'vortex', name: 'Vortex', branch: 'flank', tier: 3,
          guns: radial(6, (ang, i) => g(1.88, 0.72, 1, 0, 0, ang + 14, (i % 2) * 0.5, 'bullet', { reload: 0.48, dmg: 13, size: 0.31, recoil: 0.35 })),
          turrets: [tur(0, 0, 0.46)] },

        { id: 'auto_3', name: 'Auto-3', branch: 'flank', tier: 2,
          guns: [],
          turrets: radial(3, (ang) => tur(Math.cos((ang * Math.PI) / 180) * 0.85, Math.sin((ang * Math.PI) / 180) * 0.85, 0.42, ang)),
          upgrades: ['auto_5', 'auto_4', 'banshee', 'mega_3'] },

        { id: 'auto_5', name: 'Auto-5', branch: 'flank', tier: 3,
          guns: [],
          turrets: radial(5, (ang) => tur(Math.cos((ang * Math.PI) / 180) * 0.86, Math.sin((ang * Math.PI) / 180) * 0.86, 0.40, ang)) },

        { id: 'auto_4', name: 'Auto-4', branch: 'flank', tier: 3,
          guns: [],
          turrets: radial(4, (ang) => tur(Math.cos((ang * Math.PI) / 180) * 0.90, Math.sin((ang * Math.PI) / 180) * 0.90, 0.46, ang,
            [g(1.25, 0.44, 1, 0, -0.22, 0, 0, 'bullet', { reload: 0.44, size: 0.28 }), g(1.25, 0.44, 1, 0, 0.22, 0, 0.5, 'bullet', { reload: 0.44, size: 0.28 })])) },

        { id: 'mega_3', name: 'Mega-3', branch: 'flank', tier: 3,
          guns: [],
          turrets: radial(3, (ang) => tur(Math.cos((ang * Math.PI) / 180) * 0.85, Math.sin((ang * Math.PI) / 180) * 0.85, 0.50, ang,
            [g(1.38, 0.68, 1, 0, 0, 0, 0, 'bullet', { reload: 0.62, speed: 580, size: 0.40, dmg: 22 })])) },

        { id: 'twin_flank', name: 'Twin Flank', branch: 'flank', tier: 2,
          guns: [
            g(1.88, 0.72, 1, 0, -0.5, 0, 0, 'bullet', { reload: 0.48, dmg: 12 }),
            g(1.88, 0.72, 1, 0, 0.5, 0, 0.5, 'bullet', { reload: 0.48, dmg: 12 }),
            g(1.88, 0.72, 1, 0, -0.5, 180, 0, 'bullet', { reload: 0.48, dmg: 12 }),
            g(1.88, 0.72, 1, 0, 0.5, 180, 0.5, 'bullet', { reload: 0.48, dmg: 12 }),
          ],
          upgrades: ['triple_twin', 'auto_double', 'battleship'] },

        { id: 'banshee', name: 'Banshee', branch: 'flank', tier: 3, body: 'hexagon',
          guns: radial(3, (ang) => droneGun(1.60, 0.96, ang + 60, 0, { max: 6 })),
          turrets: radial(3, (ang) => tur(Math.cos((ang * Math.PI) / 180) * 0.82, Math.sin((ang * Math.PI) / 180) * 0.82, 0.40, ang)) },

        // ==================== DIRECTOR / DRONE BRANCH ====================
        { id: 'director', name: 'Director', branch: 'director', tier: 1,
          guns: [droneGun(1.62, 1.05, 0, 0, { max: 6 })],
          upgrades: ['overseer', 'cruiser', 'underseer', 'spawner', 'big_cheese'] },

        { id: 'overseer', name: 'Overseer', branch: 'director', tier: 2,
          guns: [droneGun(1.62, 1.05, 90, 0, { max: 8 }), droneGun(1.62, 1.05, -90, 0.5, { max: 8 })],
          upgrades: ['overlord', 'manager', 'overtrapper', 'battleship', 'auto_overseer', 'overgunner', 'overdrive'] },

        { id: 'overlord', name: 'Overlord', branch: 'director', tier: 3,
          guns: radial(4, (ang, i) => droneGun(1.62, 1.05, ang, (i % 2) * 0.5, { max: 8, reload: 0.95 })) },

        { id: 'manager', name: 'Manager', branch: 'director', tier: 3, invisible: true,
          guns: [droneGun(1.62, 1.05, 0, 0, { max: 8, reload: 0.72 })] },

        { id: 'auto_overseer', name: 'Auto-Overseer', branch: 'director', tier: 3,
          guns: [droneGun(1.62, 1.05, 90, 0, { max: 8 }), droneGun(1.62, 1.05, -90, 0.5, { max: 8 })],
          turrets: [tur(0, 0, 0.48)] },

        { id: 'overdrive', name: 'Overdrive', branch: 'director', tier: 3,
          guns: radial(4, (ang, i) => droneGun(1.62, 1.02, ang, (i % 2) * 0.5, { max: 8, dmg: 26 })),
          turrets: [tur(0, 0, 0.44)] },

        { id: 'overtrapper', name: 'Overtrapper', branch: 'director', tier: 3,
          guns: flat([
            droneGun(1.62, 1.02, 120, 0, { max: 4 }),
            droneGun(1.62, 1.02, -120, 0.5, { max: 4 }),
            trapGun(1.62, 0.85, 0, 0, 0),
          ]) },

        { id: 'overgunner', name: 'Overgunner', branch: 'director', tier: 3,
          guns: [
            g(1.88, 0.38, 1, 0, -0.38, 0, 0, 'bullet', GUNNER_S),
            g(1.88, 0.38, 1, 0, 0.38, 0, 0.5, 'bullet', GUNNER_S),
            droneGun(1.62, 1.02, 180, 0, { max: 5 }),
          ] },

        { id: 'cruiser', name: 'Cruiser', branch: 'director', tier: 2,
          guns: [swarmGun(1.55, 0.62, 90, -0.3, 0, { max: 14 }), swarmGun(1.55, 0.62, -90, 0.3, 0.5, { max: 14 })],
          upgrades: ['battleship', 'carrier', 'fortress', 'auto_cruiser', 'surfer'] },

        { id: 'battleship', name: 'Battleship', branch: 'director', tier: 3,
          guns: [
            swarmGun(1.58, 0.56, 90, -0.42, 0, { max: 20, reload: 0.42 }),
            swarmGun(1.58, 0.56, 90, 0.42, 0.5, { max: 20, reload: 0.42 }),
            swarmGun(1.58, 0.56, -90, -0.42, 0.25, { max: 20, reload: 0.42 }),
            swarmGun(1.58, 0.56, -90, 0.42, 0.75, { max: 20, reload: 0.42 }),
          ] },

        { id: 'carrier', name: 'Carrier', branch: 'director', tier: 3,
          guns: [
            swarmGun(1.70, 0.58, 0, -0.36, 0, { max: 18, reload: 0.42 }),
            swarmGun(1.70, 0.58, 0, 0.36, 0.33, { max: 18, reload: 0.42 }),
            swarmGun(1.85, 0.62, 0, 0, 0.66, { max: 18, reload: 0.42 }),
          ] },

        { id: 'auto_cruiser', name: 'Auto-Cruiser', branch: 'director', tier: 3,
          guns: [swarmGun(1.55, 0.62, 90, 0, 0, { max: 14 }), swarmGun(1.55, 0.62, -90, 0, 0.5, { max: 14 })],
          turrets: [tur(0, 0, 0.48)] },

        { id: 'fortress', name: 'Fortress', branch: 'director', tier: 3, body: 'hexagon',
          guns: flat([
            radial(3, (ang) => swarmGun(1.52, 0.58, ang, 0, 0, { max: 12 })),
            radial(3, (ang) => trapGun(1.52, 0.72, ang + 60, 0, 0.5, { max: 9 })),
          ]) },

        { id: 'underseer', name: 'Underseer', branch: 'director', tier: 2, body: 'square',
          guns: [droneGun(1.48, 1.15, 90, 0, { type: 'sunchip', max: 14, color: '#ffe869', reload: 0.78 }), droneGun(1.48, 1.15, -90, 0.5, { type: 'sunchip', max: 14, color: '#ffe869', reload: 0.78 })],
          upgrades: ['necromancer', 'maleficitor', 'infestor'] },

        { id: 'necromancer', name: 'Necromancer', branch: 'director', tier: 3, body: 'square',
          guns: radial(4, (ang, i) => droneGun(1.48, 1.15, ang, (i % 2) * 0.5, { type: 'sunchip', max: 22, color: '#ffe869', reload: 0.65, dmg: 20, hp: 30 })) },

        { id: 'maleficitor', name: 'Maleficitor', branch: 'director', tier: 3, body: 'square', invisible: true,
          guns: [droneGun(1.52, 1.25, 0, 0, { type: 'sunchip', max: 20, color: '#a855f7', reload: 0.68 })] },

        { id: 'infestor', name: 'Infestor', branch: 'director', tier: 3, body: 'pentagon',
          guns: radial(3, (ang, i) => droneGun(1.48, 1.18, ang, i * 0.33, { type: 'sunchip', max: 20, color: '#768dfc', reload: 0.62, size: 0.48, dmg: 28 })) },

        { id: 'spawner', name: 'Spawner', branch: 'director', tier: 2,
          guns: [g(1.62, 1.15, 1, 0, 0, 0, 0, 'minion', { reload: 1.5, speed: 240, size: 0.58, dmg: 24, hp: 62, max: 4 })],
          upgrades: ['factory', 'auto_spawner', 'engineer'] },

        { id: 'factory', name: 'Factory', branch: 'director', tier: 3,
          guns: [g(1.62, 1.18, 1, 0, 0, 0, 0, 'minion', { reload: 1.25, speed: 260, size: 0.62, dmg: 28, hp: 74, max: 6 })] },

        { id: 'auto_spawner', name: 'Auto-Spawner', branch: 'director', tier: 3,
          guns: [g(1.62, 1.15, 1, 0, 0, 0, 0, 'minion', { reload: 1.4, speed: 240, size: 0.58, dmg: 24, hp: 62, max: 4 })],
          turrets: [tur(0, 0, 0.48)] },

        { id: 'big_cheese', name: 'Big Cheese', branch: 'director', tier: 2,
          guns: [droneGun(1.68, 1.38, 0, 0, { max: 1, size: 0.92, dmg: 85, hp: 140, reload: 1.8, speed: 270 })] },

        // ==================== POUNDER BRANCH ====================
        { id: 'pounder', name: 'Pounder', branch: 'pounder', tier: 1,
          guns: [g(1.92, 1.12, 1, 0, 0, 0, 0, 'bullet', POUNDER_S)],
          upgrades: ['destroyer', 'artillery', 'launcher', 'builder', 'shotgun'] },

        { id: 'destroyer', name: 'Destroyer', branch: 'pounder', tier: 2,
          guns: [g(1.96, 1.38, 1, 0, 0, 0, 0, 'bullet', DESTROYER_S)],
          upgrades: ['annihilator', 'hybrid', 'construct', 'conqueror'] },

        { id: 'annihilator', name: 'Annihilator', branch: 'pounder', tier: 3,
          guns: [g(1.96, 1.66, 1, 0, 0, 0, 0, 'bullet', ANNIHILATOR_S)] },

        { id: 'hybrid', name: 'Hybrid', branch: 'pounder', tier: 3,
          guns: [
            g(1.96, 1.38, 1, 0, 0, 0, 0, 'bullet', DESTROYER_S),
            droneGun(1.60, 1.0, 180, 0, { max: 3 }),
          ] },

        { id: 'conqueror', name: 'Conqueror', branch: 'pounder', tier: 3,
          guns: flat([
            g(1.96, 1.38, 1, 0, 0, 0, 0, 'bullet', DESTROYER_S),
            trapGun(1.65, 1.08, 180, 0, 0, { size: 0.62, dmg: 42 }),
          ]) },

        { id: 'artillery', name: 'Artillery', branch: 'pounder', tier: 2,
          guns: [
            g(1.62, 0.56, 1, 0, -0.58, -10, 0.25, 'bullet', { reload: 0.72, speed: 540, size: 0.28, dmg: 14 }),
            g(1.62, 0.56, 1, 0, 0.58, 10, 0.75, 'bullet', { reload: 0.72, speed: 540, size: 0.28, dmg: 14 }),
            g(1.95, 1.10, 1, 0, 0, 0, 0, 'bullet', POUNDER_S),
          ],
          upgrades: ['mortar', 'ordnance', 'field_gun'] },

        { id: 'mortar', name: 'Mortar', branch: 'pounder', tier: 3,
          guns: [
            g(1.48, 0.50, 1, 0, -0.68, -12, 0.4, 'bullet', { reload: 0.68, dmg: 13, size: 0.26 }),
            g(1.48, 0.50, 1, 0, 0.68, 12, 0.8, 'bullet', { reload: 0.68, dmg: 13, size: 0.26 }),
            g(1.75, 0.58, 1, 0, -0.34, -5, 0.2, 'bullet', { reload: 0.68, dmg: 15, size: 0.28 }),
            g(1.75, 0.58, 1, 0, 0.34, 5, 0.6, 'bullet', { reload: 0.68, dmg: 15, size: 0.28 }),
            g(2.02, 1.12, 1, 0, 0, 0, 0, 'bullet', POUNDER_S),
          ] },

        { id: 'ordnance', name: 'Ordnance', branch: 'pounder', tier: 3, fov: 1.18,
          guns: [
            g(2.28, 1.08, 1, 0, 0, 0, 0, 'bullet', { ...POUNDER_S, speed: 690 }),
            g(1.78, 0.54, 1, 0, -0.58, 0, 0.33, 'bullet', { reload: 0.68, speed: 660, size: 0.26, dmg: 14 }),
            g(1.78, 0.54, 1, 0, 0.58, 0, 0.66, 'bullet', { reload: 0.68, speed: 660, size: 0.26, dmg: 14 }),
          ] },

        { id: 'field_gun', name: 'Field Gun', branch: 'pounder', tier: 3,
          guns: [
            g(1.98, 1.12, 1, 0, 0, 0, 0, 'bullet', POUNDER_S),
            g(1.62, 0.56, 1, 0, -0.58, -10, 0.3, 'bullet', { reload: 0.72, size: 0.28 }),
            g(1.62, 0.56, 1, 0, 0.58, 10, 0.6, 'bullet', { reload: 0.72, size: 0.28 }),
          ],
          turrets: [tur(0, 0, 0.48)] },

        { id: 'launcher', name: 'Launcher', branch: 'pounder', tier: 2,
          guns: [
            g(1.75, 1.25, 1.15, 0, 0, 0, 0, 'missile', { reload: 1.28, speed: 430, size: 0.62, dmg: 44, hp: 70, life: 3.0, recoil: 2.5 }),
            g(1.05, 1.18, 0.78, 0.7, 0, 0, 0, 'decor'),
          ],
          upgrades: ['skimmer', 'twister', 'rocketeer', 'sidewinder', 'swarmer'] },

        { id: 'skimmer', name: 'Skimmer', branch: 'pounder', tier: 3,
          guns: [
            g(1.88, 1.28, 1, 0, 0, 0, 0, 'skimmer', { reload: 1.25, speed: 390, size: 0.66, dmg: 48, hp: 82, life: 3.5, recoil: 2.4 }),
            g(1.15, 1.26, 0.85, 0, 0, 0, 0, 'decor'),
          ] },

        { id: 'twister', name: 'Twister', branch: 'pounder', tier: 3,
          guns: [
            g(1.88, 1.28, 0.78, 0, 0, 0, 0, 'twister', { reload: 1.25, speed: 410, size: 0.66, dmg: 46, hp: 78, life: 3.5, recoil: 2.4 }),
          ] },

        { id: 'rocketeer', name: 'Rocketeer', branch: 'pounder', tier: 3,
          guns: [
            g(1.92, 1.25, 0.82, 0, 0, 0, 0, 'rocketeer', { reload: 1.18, speed: 500, size: 0.60, dmg: 52, hp: 76, life: 3.2, recoil: 2.8 }),
            g(1.05, 1.22, 0.72, 0.85, 0, 0, 0, 'decor'),
          ] },

        { id: 'sidewinder', name: 'Sidewinder', branch: 'pounder', tier: 3, fov: 1.18,
          guns: [
            g(2.05, 1.18, 1, 0, 0, 0, 0, 'missile', { reload: 1.12, speed: 520, size: 0.56, dmg: 44, hp: 68, life: 3.0, waveAmp: 1.5, recoil: 2.2 }),
          ] },

        { id: 'swarmer', name: 'Swarmer', branch: 'pounder', tier: 3,
          guns: [
            g(1.82, 1.16, 1.18, 0, 0, 0, 0, 'skimmer', { reload: 1.15, speed: 420, size: 0.58, dmg: 34, hp: 64, life: 3.2 }),
            swarmGun(1.38, 0.52, -32, 0, 0.3, { max: 8 }),
            swarmGun(1.38, 0.52, 32, 0, 0.7, { max: 8 }),
          ] },

        { id: 'shotgun', name: 'Shotgun', branch: 'pounder', tier: 2,
          guns: [
            g(1.62, 1.45, 0.85, 0, 0, 0, 0, 'decor'),
            ...[-18, -11, -4, 4, 11, 18].map((a) => g(1.68, 0.42, 1, 0, 0, a, 0, 'bullet', { reload: 1.05, speed: 620, size: 0.28, dmg: 14, hp: 20, recoil: 0.65, spread: 0.10, life: 1.1 })),
          ] },

        // ==================== TRAPPER BRANCH ====================
        { id: 'trapper', name: 'Trapper', branch: 'trapper', tier: 1,
          guns: trapGun(1.62, 0.88, 0, 0, 0),
          upgrades: ['tri_trapper', 'builder', 'trap_guard', 'mega_trapper', 'auto_trapper', 'overtrapper', 'gunner_trapper'] },

        { id: 'tri_trapper', name: 'Tri-Trapper', branch: 'trapper', tier: 2,
          guns: flat(radial(3, (ang) => trapGun(1.62, 0.88, ang, 0, 0, { max: 18 }))),
          upgrades: ['hexa_trapper', 'septa_trapper', 'fortress'] },

        { id: 'hexa_trapper', name: 'Hexa Trapper', branch: 'trapper', tier: 3,
          guns: flat(radial(6, (ang) => trapGun(1.55, 0.74, ang, 0, 0, { max: 24, size: 0.40 }))) },

        { id: 'septa_trapper', name: 'Septa Trapper', branch: 'trapper', tier: 3,
          guns: flat(radial(7, (ang) => trapGun(1.52, 0.68, ang, 0, 0, { max: 28, size: 0.38 }))) },

        { id: 'builder', name: 'Builder', branch: 'trapper', tier: 2,
          guns: trapGun(1.68, 1.18, 0, 0, 0, { size: 0.66, dmg: 38, hp: 90, max: 10, reload: 1.05 }),
          upgrades: ['constructor', 'boomer', 'architect', 'auto_builder', 'engineer'] },

        { id: 'constructor', name: 'Constructor', branch: 'trapper', tier: 3,
          guns: trapGun(1.75, 1.48, 0, 0, 0, { size: 0.84, dmg: 55, hp: 140, max: 10, reload: 1.18 }) },

        { id: 'boomer', name: 'Boomer', branch: 'trapper', tier: 3,
          guns: trapGun(1.68, 1.24, 0, 0, 0, { type: 'boomerang', size: 0.68, dmg: 44, hp: 95, speed: 520, life: 3.4, max: 6 }) },

        { id: 'architect', name: 'Architect', branch: 'trapper', tier: 3,
          guns: flat(radial(3, (ang) => trapGun(1.58, 1.02, ang, 0, 0, { size: 0.60, hp: 85, max: 12 }))) },

        { id: 'auto_builder', name: 'Auto-Builder', branch: 'trapper', tier: 3,
          guns: trapGun(1.68, 1.18, 0, 0, 0, { size: 0.66, dmg: 38, hp: 90, max: 10 }),
          turrets: [tur(0, 0, 0.48)] },

        { id: 'engineer', name: 'Engineer', branch: 'trapper', tier: 3,
          guns: trapGun(1.65, 1.15, 0, 0, 0, { type: 'pillbox', size: 0.66, dmg: 22, hp: 95, max: 4, reload: 1.5, life: 16 }) },

        { id: 'construct', name: 'Construct', branch: 'trapper', tier: 3,
          guns: flat([
            trapGun(1.68, 1.28, 0, 0, 0, { size: 0.72, dmg: 46, hp: 110, max: 10 }),
            g(1.88, 0.76, 1, 0, 0, 180, 0, 'bullet', POUNDER_S),
          ]) },

        { id: 'trap_guard', name: 'Trap Guard', branch: 'trapper', tier: 2,
          guns: flat([g(1.90, 0.80), trapGun(1.60, 0.84, 180, 0, 0)]),
          upgrades: ['bushwhacker', 'barricade', 'auto_trap_guard'] },

        { id: 'auto_trap_guard', name: 'Auto-Trap Guard', branch: 'trapper', tier: 3,
          guns: flat([g(1.90, 0.80), trapGun(1.60, 0.84, 180, 0, 0)]),
          turrets: [tur(0, 0, 0.48)] },

        { id: 'mega_trapper', name: 'Mega Trapper', branch: 'trapper', tier: 2,
          guns: trapGun(1.75, 1.38, 0, 0, 0, { size: 0.78, dmg: 50, hp: 120, max: 10, reload: 1.18 }) },

        { id: 'auto_trapper', name: 'Auto-Trapper', branch: 'trapper', tier: 2,
          guns: trapGun(1.62, 0.88, 0, 0, 0),
          turrets: [tur(0, 0, 0.48)] },

        { id: 'barricade', name: 'Barricade', branch: 'trapper', tier: 3,
          guns: flat([
            trapGun(1.60, 0.76, 0, -0.45, 0, { max: 20 }),
            trapGun(1.60, 0.76, 0, 0.45, 0.5, { max: 20 }),
          ]) },

        // ==================== DESMOS BRANCH ====================
        { id: 'desmos', name: 'Desmos', branch: 'desmos', tier: 1,
          guns: [g(1.88, 0.76, 0.65, 0, 0, 0, 0, 'wave', DESMOS_S), g(0.95, 0.56, 1.35, 0.55, 0, 0, 0, 'decor')],
          upgrades: ['helix', 'side_desmos', 'undertow', 'repeater', 'volute', 'auto_desmos'] },

        { id: 'helix', name: 'Helix', branch: 'desmos', tier: 2,
          guns: [
            g(1.90, 0.72, 0.65, 0, -0.36, 0, 0, 'wave', { ...DESMOS_S, waveDir: 1 }),
            g(1.90, 0.72, 0.65, 0, 0.36, 0, 0, 'wave', { ...DESMOS_S, waveDir: -1 }),
          ],
          upgrades: ['double_helix', 'triple_helix'] },

        { id: 'double_helix', name: 'Double Helix', branch: 'desmos', tier: 3,
          guns: radial(2, (ang) => [
            g(1.90, 0.70, 0.65, 0, -0.36, ang, 0, 'wave', { ...DESMOS_S, waveDir: 1 }),
            g(1.90, 0.70, 0.65, 0, 0.36, ang, 0, 'wave', { ...DESMOS_S, waveDir: -1 }),
          ]) },

        { id: 'triple_helix', name: 'Triple Helix', branch: 'desmos', tier: 3,
          guns: [
            g(1.96, 0.70, 0.65, 0, 0, 0, 0, 'wave', { ...DESMOS_S, waveAmp: 1.3, waveDir: 1 }),
            g(1.86, 0.68, 0.65, 0, -0.42, -24, 0.33, 'wave', { ...DESMOS_S, waveDir: -1 }),
            g(1.86, 0.68, 0.65, 0, 0.42, 24, 0.66, 'wave', { ...DESMOS_S, waveDir: 1 }),
          ] },

        { id: 'undertow', name: 'Undertow', branch: 'desmos', tier: 2,
          guns: [g(2.02, 1.08, 0.68, 0, 0, 0, 0, 'wave', { ...DESMOS_S, size: 0.54, dmg: 30, waveAmp: 1.6, reload: 0.72 })] },

        { id: 'repeater', name: 'Repeater', branch: 'desmos', tier: 2,
          guns: [
            g(2.10, 0.72, 0.65, 0, 0, 0, 0, 'wave', { ...DESMOS_S, reload: 0.32, waveDir: 1 }),
            g(1.75, 0.72, 0.65, 0, 0, 0, 0.5, 'wave', { ...DESMOS_S, reload: 0.32, waveDir: -1 }),
          ] },

        { id: 'volute', name: 'Volute', branch: 'desmos', tier: 2,
          guns: radial(4, (ang, i) => g(1.88, 0.74, 0.65, 0, 0, ang, (i % 2) * 0.5, 'wave', { ...DESMOS_S, waveDir: i % 2 === 0 ? 1 : -1 })) },

        { id: 'side_desmos', name: 'Side-Desmos', branch: 'desmos', tier: 2,
          guns: [
            g(1.92, 0.74, 0.65, 0, 0, 0, 0, 'wave', DESMOS_S),
            g(1.72, 0.68, 0.65, 0, 0, 90, 0.5, 'wave', { ...DESMOS_S, waveDir: -1 }),
            g(1.72, 0.68, 0.65, 0, 0, -90, 0.5, 'wave', { ...DESMOS_S, waveDir: 1 }),
          ] },

        { id: 'auto_desmos', name: 'Auto-Desmos', branch: 'desmos', tier: 2,
          guns: [g(1.88, 0.76, 0.65, 0, 0, 0, 0, 'wave', DESMOS_S)],
          turrets: [tur(0, 0, 0.48)] },

        // ==================== SMASHER BRANCH ====================
        { id: 'smasher', name: 'Smasher', branch: 'smasher', tier: 1, body: 'hexagon', speedMult: 1.24, guns: [],
          upgrades: ['mega_smasher', 'spike', 'landmine', 'auto_smasher'] },

        { id: 'mega_smasher', name: 'Mega Smasher', branch: 'smasher', tier: 2, body: 'hexagon', speedMult: 1.28, bodyScale: 1.12, guns: [] },

        { id: 'spike', name: 'Spike', branch: 'smasher', tier: 2, body: 'spike', speedMult: 1.26, guns: [] },

        { id: 'landmine', name: 'Landmine', branch: 'smasher', tier: 2, body: 'hexagon', invisible: true, speedMult: 1.18, guns: [] },

        { id: 'auto_smasher', name: 'Auto-Smasher', branch: 'smasher', tier: 2, body: 'hexagon', speedMult: 1.20, guns: [],
          turrets: [tur(0, 0, 0.50)] },

        // ==================== SPECIAL / BOSS / SANDBOX ====================
        { id: 'healer', name: 'Healer', branch: 'special', tier: 3, color: '#38e59b', stroke: '#1d9a66',
          guns: [
            g(1.85, 0.78, 1, 0, 0, 0, 0, 'heal', { reload: 0.44, speed: 580, size: 0.36, dmg: 0, hp: 30, color: '#38e59b' }),
            g(0.7, 1.0, 0.85, 0.6, 0, 0, 0, 'decor'),
          ] },

        { id: 'surgeon', name: 'Surgeon', branch: 'special', tier: 3, color: '#38e59b', stroke: '#1d9a66',
          guns: [
            g(1.85, 0.70, 1, 0, -0.45, 0, 0, 'heal', { reload: 0.44, speed: 580, size: 0.32, color: '#38e59b' }),
            g(1.85, 0.70, 1, 0, 0.45, 0, 0.5, 'heal', { reload: 0.44, speed: 580, size: 0.32, color: '#38e59b' }),
          ] },

        { id: 'single', name: 'Single', branch: 'special', tier: 2,
          guns: [g(1.92, 0.90, 1, 0, 0, 0, 0, 'bullet', { reload: 0.38, speed: 620, size: 0.42, dmg: 26, hp: 38 })] },

        { id: 'arena_closer', name: 'Arena Closer', branch: 'special', tier: 3, color: '#ffe869', stroke: '#b89f2e', bodyScale: 1.45, speedMult: 1.35, fov: 1.4,
          guns: [g(1.65, 0.90, 1, 0, 0, 0, 0, 'bullet', { reload: 0.22, speed: 920, size: 0.46, dmg: 120, hp: 999, recoil: 0.1, color: '#ffe869', life: 3.0 })] },

        { id: 'mothership', name: 'Mothership', branch: 'special', tier: 3, color: '#f177dd', stroke: '#a83c96', body: 'star16', bodyScale: 2.15, speedMult: 0.55, fov: 1.55,
          guns: radial(16, (ang, i) => droneGun(1.22, 0.36, ang, (i % 4) * 0.25, { max: 32, reload: 1.4, size: 0.28, color: '#f177dd' })) },

        { id: 'dominator_gunner', name: 'Dominator (Gunner)', branch: 'special', tier: 3, color: '#b4b4ff', stroke: '#5d5dae', body: 'hexagon', bodyScale: 1.85, speedMult: 0.45, fov: 1.45,
          guns: [
            g(1.62, 0.42, 1, 0, -0.45, 0, 0, 'bullet', { reload: 0.24, speed: 700, size: 0.26, dmg: 24, hp: 48 }),
            g(1.62, 0.42, 1, 0, 0.45, 0, 0.5, 'bullet', { reload: 0.24, speed: 700, size: 0.26, dmg: 24, hp: 48 }),
            g(1.85, 0.46, 1, 0, 0, 0, 0.25, 'bullet', { reload: 0.24, speed: 700, size: 0.30, dmg: 28, hp: 56 }),
          ] },

        { id: 'dominator_destroyer', name: 'Dominator (Destroyer)', branch: 'special', tier: 3, color: '#ff8a7a', stroke: '#a84237', body: 'hexagon', bodyScale: 1.85, speedMult: 0.45, fov: 1.45,
          guns: [g(1.85, 1.05, 1, 0, 0, 0, 0, 'bullet', { reload: 1.25, speed: 580, size: 0.62, dmg: 140, hp: 200, recoil: 0.3, life: 2.8 })] },

        { id: 'dominator_trapper', name: 'Dominator (Trapper)', branch: 'special', tier: 3, color: '#6ee7b7', stroke: '#2c8f68', body: 'hexagon', bodyScale: 1.85, speedMult: 0.45, fov: 1.45,
          guns: flat(radial(8, (ang) => trapGun(1.32, 0.42, ang, 0, 0, { max: 28, size: 0.34, dmg: 45, hp: 140 }))) },

        { id: 'celestial_nova', name: 'Celestial (Boss)', branch: 'special', tier: 3, color: '#f472b6', stroke: '#9d174d', body: 'star9', bodyScale: 1.95, speedMult: 0.65, fov: 1.5,
          guns: flat([
            radial(9, (ang, i) => trapGun(1.22, 0.44, ang, 0, (i % 3) * 0.33, { max: 18, size: 0.30, reload: 1.5 })),
          ]),
          turrets: [
            ...radial(3, (ang) => tur(Math.cos((ang * Math.PI) / 180) * 0.72, Math.sin((ang * Math.PI) / 180) * 0.72, 0.34, ang,
              [g(1.45, 0.68, 1, 0, 0, 0, 0, 'bullet', { reload: 0.65, speed: 620, size: 0.32, dmg: 24 })])),
            tur(0, 0, 0.38, 0, [g(1.5, 0.72, 1, 0, -0.35, 0, 0, 'bullet', { reload: 0.45, dmg: 18 }), g(1.5, 0.72, 1, 0, 0.35, 0, 0.5, 'bullet', { reload: 0.45, dmg: 18 })]),
          ] },

        { id: 'fallen_booster', name: 'Fallen Booster', branch: 'special', tier: 3, color: '#8f939a', stroke: '#55585f', bodyScale: 1.55, speedMult: 1.25, fov: 1.35,
          guns: [
            g(1.92, 0.82, 1, 0, 0, 0, 0, 'bullet', { reload: 0.28, speed: 580, dmg: 20, color: '#8f939a' }),
            g(1.42, 0.70, 1, 0, 0, 138, 0.25, 'bullet', { reload: 0.28, recoil: 2.0, life: 0.7, color: '#8f939a' }),
            g(1.42, 0.70, 1, 0, 0, -138, 0.25, 'bullet', { reload: 0.28, recoil: 2.0, life: 0.7, color: '#8f939a' }),
            g(1.75, 0.76, 1, 0, 0, 154, 0, 'bullet', { reload: 0.28, recoil: 2.4, life: 0.75, color: '#8f939a' }),
            g(1.75, 0.76, 1, 0, 0, -154, 0, 'bullet', { reload: 0.28, recoil: 2.4, life: 0.75, color: '#8f939a' }),
          ] },

        { id: 'fallen_overlord', name: 'Fallen Overlord', branch: 'special', tier: 3, color: '#8f939a', stroke: '#55585f', bodyScale: 1.60, speedMult: 0.78, fov: 1.4,
          guns: radial(4, (ang, i) => droneGun(1.62, 1.05, ang, (i % 2) * 0.5, { max: 12, reload: 0.72, color: '#8f939a', size: 0.44, dmg: 30 })) },

        { id: 'guardian', name: 'Guardian', branch: 'special', tier: 3, color: '#f177dd', stroke: '#a83c96', body: 'triangle', bodyScale: 1.60, speedMult: 0.85, fov: 1.4,
          guns: [swarmGun(1.45, 0.72, 180, 0, 0, { max: 18, reload: 0.35, color: '#f177dd', dmg: 18 })] },

        { id: 'summoner', name: 'Summoner', branch: 'special', tier: 3, color: '#ffe869', stroke: '#b59d2a', body: 'square', bodyScale: 1.65, speedMult: 0.75, fov: 1.4,
          guns: radial(4, (ang, i) => droneGun(1.42, 0.98, ang, (i % 2) * 0.5, { type: 'sunchip', max: 20, color: '#ffe869', reload: 0.55 })) },

        { id: 'defender', name: 'Defender', branch: 'special', tier: 3, color: '#fc7677', stroke: '#b54647', body: 'triangle', bodyScale: 1.68, speedMult: 0.72, fov: 1.4,
          guns: flat(radial(3, (ang) => trapGun(1.45, 0.72, ang + 60, 0, 0, { max: 18 }))),
          turrets: radial(3, (ang) => tur(Math.cos((ang * Math.PI) / 180) * 0.74, Math.sin((ang * Math.PI) / 180) * 0.74, 0.34, ang)) },

        { id: 'quintuple_shot', name: 'Quintuple Shot', branch: 'special', tier: 3,
          guns: [-44, -22, 0, 22, 44].map((ang, i) => g(2.12 - Math.abs(ang) * 0.01, 0.68, 1, 0, 0, ang, (i % 2) * 0.33, 'bullet', { reload: 0.38, dmg: 16, speed: 620, recoil: 0.45 })) },

        { id: 'auto_tank', name: 'Auto-Tank', branch: 'special', tier: 3,
          guns: [], turrets: [tur(0, 0, 0.52, 0, [g(1.42, 0.66, 1, 0, 0, 0, 0, 'bullet', { reload: 0.36, dmg: 18, size: 0.38 })])] },

        { id: 'minishot', name: 'Minishot', branch: 'special', tier: 3,
          guns: [g(1.92, 0.62, 1, 0, -0.35, 0, 0, 'bullet', MINI_S), g(1.92, 0.62, 1, 0, 0.35, 0, 0.33, 'bullet', MINI_S), g(2.12, 0.66, 1, 0, 0, 0, 0.66, 'bullet', MINI_S)] },

        { id: 'mega_destroyer', name: 'Big Destroyer', branch: 'special', tier: 3, color: '#ff5d5d', stroke: '#a82d2d', bodyScale: 1.25,
          guns: [g(1.95, 1.85, 1, 0, 0, 0, 0, 'bullet', { reload: 1.45, speed: 430, size: 1.15, dmg: 130, hp: 200, recoil: 5.5, life: 2.6 })] },

        { id: 'beekeeper', name: 'Beekeeper', branch: 'special', tier: 3, color: '#fbbf24', stroke: '#9f700c',
          guns: radial(6, (ang, i) => swarmGun(1.48, 0.52, ang, 0, (i % 2) * 0.5, { max: 24, color: '#fbbf24' })) },

        { id: 'orchid', name: 'Orchid', branch: 'special', tier: 3, color: '#ec4899', stroke: '#9d174d',
          guns: flat([
            radial(4, (ang) => g(1.88, 0.72, 1, 0, 0, ang, 0, 'wave', { ...DESMOS_S, color: '#f472b6', waveDir: 1 })),
            radial(4, (ang) => g(1.62, 0.62, 1, 0, 0, ang + 45, 0.5, 'wave', { ...DESMOS_S, color: '#fbcfe8', waveDir: -1 })),
          ]) },

        { id: 'alloy', name: 'Alloy', branch: 'special', tier: 3, color: '#94a3b8', stroke: '#475569', body: 'hexagon',
          guns: [g(2.05, 0.90, 1, 0, 0, 0, 0, 'bullet', POUNDER_S)],
          turrets: radial(2, (ang) => tur(Math.cos((ang * Math.PI) / 180) * 0.72, Math.sin((ang * Math.PI) / 180) * 0.72, 0.36, ang)) },

        { id: 'gale', name: 'Gale', branch: 'special', tier: 3,
          guns: [
            g(1.92, 0.80),
            g(1.70, 0.72, 1, 0, 0, 150, 0, 'bullet', { reload: 0.25, speed: 520, recoil: 2.5, life: 0.65 }),
            g(1.70, 0.72, 1, 0, 0, -150, 0, 'bullet', { reload: 0.25, speed: 520, recoil: 2.5, life: 0.65 }),
            g(1.55, 0.68, 1, 0, 0, 180, 0.5, 'bullet', { reload: 0.25, speed: 520, recoil: 2.5, life: 0.65 }),
          ] },

        { id: 'tempest', name: 'Tempest', branch: 'special', tier: 3,
          guns: radial(16, (ang, i) => g(1.72, 0.44, 1, 0, 0, ang, (i % 4) * 0.25, 'bullet', { reload: 0.52, dmg: 9, size: 0.22, recoil: 0.12 })) },

        { id: 'phoenix', name: 'Phoenix', branch: 'special', tier: 3, color: '#f97316', stroke: '#9a3412',
          guns: [
            g(2.05, 0.84, 1, 0, 0, 0, 0, 'missile', { reload: 0.95, speed: 560, size: 0.46, dmg: 32, hp: 50, life: 2.6, recoil: 1.5, color: '#fb923c' }),
            g(1.62, 0.72, 1, 0, 0, 145, 0, 'bullet', { reload: 0.30, recoil: 2.2, life: 0.7, color: '#fdba74' }),
            g(1.62, 0.72, 1, 0, 0, -145, 0, 'bullet', { reload: 0.30, recoil: 2.2, life: 0.7, color: '#fdba74' }),
          ] },

        { id: 'wark', name: 'Wark', branch: 'special', tier: 3,
          guns: flat([
            g(1.88, 0.70, 1, 0, -0.45, 0, 0, 'bullet', { reload: 0.45, dmg: 14 }),
            g(1.88, 0.70, 1, 0, 0.45, 0, 0.5, 'bullet', { reload: 0.45, dmg: 14 }),
            trapGun(1.62, 0.82, 140, 0, 0),
            trapGun(1.62, 0.82, -140, 0, 0.5),
          ]) },

        { id: 'copter', name: 'Copter', branch: 'special', tier: 3,
          guns: radial(4, (ang, i) => [
            g(1.92, 0.52, 1, 0, -0.3, ang, (i % 2) * 0.5, 'bullet', { reload: 0.48, dmg: 12 }),
            g(1.92, 0.52, 1, 0, 0.3, ang, ((i + 1) % 2) * 0.5, 'bullet', { reload: 0.48, dmg: 12 }),
          ]) },

        { id: 'flock', name: 'Flock', branch: 'special', tier: 3,
          guns: radial(5, (ang, i) => swarmGun(1.48, 0.52, ang, 0, (i % 2) * 0.5, { max: 20 })) },

        { id: 'pelleter', name: 'Pelleter', branch: 'special', tier: 3,
          guns: [
            g(2.05, 0.65, 1.25, 0, -0.32, 0, 0, 'bullet', { ...GUNNER_S, reload: 0.24 }),
            g(2.05, 0.65, 1.25, 0, 0.32, 0, 0.5, 'bullet', { ...GUNNER_S, reload: 0.24 }),
          ] },

        { id: 'borer', name: 'Borer', branch: 'special', tier: 3,
          guns: [
            g(2.15, 0.82, 0.65, 0, 0, 0, 0, 'bullet', { reload: 0.55, speed: 680, dmg: 26, hp: 50 }),
            g(1.40, 1.15, 0.72, 0.5, 0, 0, 0, 'decor'),
          ] },

        { id: 'volley', name: 'Volley', branch: 'special', tier: 3,
          guns: [-18, -9, 0, 9, 18].map((a, i) => g(1.95 - Math.abs(a) * 0.012, 0.44, 1, 0, 0, a, 0, 'bullet', { reload: 0.62, speed: 600, size: 0.26, dmg: 13, recoil: 0.35 })) },

        { id: 'side_tri', name: 'Side-Tri', branch: 'special', tier: 3,
          guns: [
            g(1.92, 0.78, 1, 0, 0, 90, 0, 'bullet', { reload: 0.44, dmg: 14 }),
            g(1.92, 0.78, 1, 0, 0, -90, 0, 'bullet', { reload: 0.44, dmg: 14 }),
            g(1.92, 0.80, 1, 0, 0, 180, 0.5, 'bullet', { reload: 0.44, dmg: 14 }),
          ] },

        { id: 'auto_hexa', name: 'Auto-Hexa', branch: 'flank', tier: 3,
          guns: radial(6, (ang, i) => g(1.82, 0.72, 1, 0, 0, ang, (i % 2) * 0.5, 'bullet', { reload: 0.52, dmg: 12, size: 0.31, recoil: 0.4 })),
          turrets: [tur(0, 0, 0.48)] },

        { id: 'auto_octo', name: 'Auto-Octo', branch: 'flank', tier: 3,
          guns: radial(8, (ang, i) => g(1.82, 0.70, 1, 0, 0, ang, (i % 2) * 0.5, 'bullet', { reload: 0.54, dmg: 11, size: 0.30, recoil: 0.25 })),
          turrets: [tur(0, 0, 0.48)] },

        { id: 'auto_overlord', name: 'Auto-Overlord', branch: 'director', tier: 3,
          guns: radial(4, (ang, i) => droneGun(1.62, 1.02, ang, (i % 2) * 0.5, { max: 8 })),
          turrets: [tur(0, 0, 0.48)] },

        { id: 'auto_annihilator', name: 'Auto-Annihilator', branch: 'pounder', tier: 3,
          guns: [g(1.96, 1.66, 1, 0, 0, 0, 0, 'bullet', ANNIHILATOR_S)],
          turrets: [tur(0, 0, 0.52)] },

        { id: 'auto_penta', name: 'Auto-Penta', branch: 'twin', tier: 3,
          guns: [-45, -22, 0, 22, 45].map((ang, i) => g(1.98 - Math.abs(ang) * 0.008, 0.72, 1, 0, 0, ang, (Math.abs(ang) / 45) * 0.6, 'bullet', { reload: 0.52, dmg: 12, size: 0.31, recoil: 0.5 })),
          turrets: [tur(0, 0, 0.46)] },

        { id: 'auto_spread', name: 'Auto-Spread', branch: 'twin', tier: 3,
          guns: [
            ...[-60, -40, -20, 20, 40, 60].map((a) => g(1.88 - Math.abs(a) * 0.008, 0.48, 1, 0, 0, a, (Math.abs(a) / 60) * 0.7, 'bullet', { reload: 0.58, dmg: 9, size: 0.24, recoil: 0.2 })),
            g(2.05, 0.78, 1, 0, 0, 0, 0, 'bullet', { reload: 0.58, dmg: 15, size: 0.34, recoil: 0.5 }),
          ],
          turrets: [tur(0, 0, 0.46)] },

        { id: 'mega_builder', name: 'Mega Builder', branch: 'trapper', tier: 3,
          guns: trapGun(1.82, 1.62, 0, 0, 0, { size: 0.92, dmg: 70, hp: 180, max: 10, reload: 1.35 }) },

        { id: 'trap_flank', name: 'Trap Flank', branch: 'trapper', tier: 2,
          guns: flat([trapGun(1.62, 0.86, 0, 0, 0), trapGun(1.62, 0.86, 180, 0, 0.5)]) },

        { id: 'octo_trapper', name: 'Octo Trapper', branch: 'trapper', tier: 3,
          guns: flat(radial(8, (ang) => trapGun(1.48, 0.62, ang, 0, 0, { max: 28, size: 0.36 }))) },

        { id: 'machine_trapper', name: 'Machine Trapper', branch: 'trapper', tier: 2,
          guns: flat([g(1.55, 0.85, 1.48, 0, 0, 0, 0, 'bullet', MG_S), trapGun(1.62, 0.86, 180, 0, 0)]) },

        { id: 'triple_flank', name: 'Quad Tank', branch: 'flank', tier: 2,
          guns: radial(4, (ang, i) => g(1.84, 0.78, 1, 0, 0, ang, (i % 2) * 0.5, 'bullet', { reload: 0.50, dmg: 13, size: 0.34, recoil: 0.5 })),
          upgrades: ['octo_tank', 'hexa_tank', 'auto_4'] },

        { id: 'auto_quad', name: 'Auto-Quad', branch: 'flank', tier: 3,
          guns: radial(4, (ang, i) => g(1.84, 0.76, 1, 0, 0, ang, (i % 2) * 0.5, 'bullet', { reload: 0.50, dmg: 13, size: 0.34, recoil: 0.4 })),
          turrets: [tur(0, 0, 0.48)] },

        { id: 'double_flank', name: 'Double Guard', branch: 'flank', tier: 2,
          guns: [g(1.88, 0.82), g(1.62, 0.78, 1, 0, 0, 120, 0.33), g(1.62, 0.78, 1, 0, 0, -120, 0.66)] },

        { id: 'twin_sniper', name: 'Twin Sniper', branch: 'sniper', tier: 2, fov: 1.24,
          guns: [g(2.30, 0.68, 1, 0, -0.44, 0, 0, 'bullet', SNIPER_S), g(2.30, 0.68, 1, 0, 0.44, 0, 0.5, 'bullet', SNIPER_S)] },

        { id: 'twin_machine', name: 'Twin Machine', branch: 'machine', tier: 2,
          guns: [g(1.58, 0.74, 1.44, 0, -0.46, 0, 0, 'bullet', MG_S), g(1.58, 0.74, 1.44, 0, 0.46, 0, 0.5, 'bullet', MG_S)] },

        { id: 'tri_machine', name: 'Tri-Machine', branch: 'machine', tier: 3,
          guns: radial(3, (ang) => g(1.55, 0.80, 1.44, 0, 0, ang, 0, 'bullet', MG_S)) },

        { id: 'triple_director', name: 'Tri-Director', branch: 'director', tier: 2,
          guns: radial(3, (ang, i) => droneGun(1.60, 1.0, ang, i * 0.33, { max: 9 })) },

        { id: 'double_destroyer', name: 'Twin Destroyer', branch: 'pounder', tier: 3,
          guns: [g(1.92, 1.15, 1, 0, -0.58, 0, 0, 'bullet', DESTROYER_S), g(1.92, 1.15, 1, 0, 0.58, 0, 0.5, 'bullet', DESTROYER_S)] },

        { id: 'destroyer_guard', name: 'Destroyer Guard', branch: 'pounder', tier: 3,
          guns: [g(1.96, 1.38, 1, 0, 0, 0, 0, 'bullet', DESTROYER_S), g(1.68, 0.82, 1, 0, 0, 180, 0, 'bullet', POUNDER_S)] },

        { id: 'smasher_swarm', name: 'Hivemind Smasher', branch: 'smasher', tier: 3, body: 'hexagon', speedMult: 1.22,
          guns: radial(3, (ang) => swarmGun(1.38, 0.52, ang, 0, 0, { max: 12 })) },

        { id: 'tri_angle_desmos', name: 'Desmos-Tri', branch: 'desmos', tier: 3,
          guns: [
            g(1.94, 0.78, 0.65, 0, 0, 0, 0, 'wave', { ...DESMOS_S, waveAmp: 1.3 }),
            g(1.65, 0.74, 1, 0, 0, 150, 0, 'bullet', { reload: 0.34, recoil: 2.3, life: 0.78 }),
            g(1.65, 0.74, 1, 0, 0, -150, 0, 'bullet', { reload: 0.34, recoil: 2.3, life: 0.78 }),
          ] },

        { id: 'desmos_trap', name: 'Wave Trapper', branch: 'desmos', tier: 3,
          guns: flat([g(1.90, 0.76, 0.65, 0, 0, 0, 0, 'wave', DESMOS_S), trapGun(1.62, 0.86, 180, 0, 0)]) },

        { id: 'hexa_desmos', name: 'Hexa Desmos', branch: 'desmos', tier: 3,
          guns: radial(6, (ang, i) => g(1.82, 0.68, 0.65, 0, 0, ang, (i % 2) * 0.5, 'wave', { ...DESMOS_S, waveDir: i % 2 === 0 ? 1 : -1 })) },
    ];

    const BY_ID = new Map(LIST.map((t) => [t.id, t]));

    return {
        BRANCHES,
        LIST,
        BY_ID,
        get(id) { return BY_ID.get(id) || BY_ID.get('basic'); },
    };
})();
