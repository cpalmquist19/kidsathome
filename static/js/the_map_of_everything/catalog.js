/**
 * The Map of Everything — Cosmic Object Catalog & Arbitrary-Scale Math
 *
 * Complete hierarchical model of a Water Molecule (H2O):
 *   H2O Molecule (radius 165 pm)
 *    ├── Hydrogen Atom 1 (¹H) ── Proton (uud → 9 preons) + 1s Electron (T̄T̄T̄ → 3 preons)
 *    ├── Oxygen-16 Atom (¹⁶O) ── Oxygen-16 Nucleus (8 Protons + 8 Neutrons → 48 quarks → 144 preons)
 *    │                           + 8 Electrons (2 inner 1s + 6 outer 2s/2p → 24 preons)
 *    └── Hydrogen Atom 2 (¹H) ── Proton (uud → 9 preons) + 1s Electron (T̄T̄T̄ → 3 preons)
 *
 * Total: 279 individually visitable 3D objects spanning 10^-20 m to 10^-9 m.
 */
(function (global) {
    'use strict';

    const OBJECTS = [];

    // Helper: deterministic 16-nucleon non-overlapping 3D packing for Oxygen-16
    // Inner regular tetrahedron (4 nucleons at r = 1.15 fm) + outer icosahedron (12 nucleons at r = 2.38 fm)
    function buildOxygenNucleonOffsets() {
        const offsets = [];
        const rInner = 1.16e-15;
        const s = rInner / Math.sqrt(3);
        const tet = [
            [ s,  s,  s],
            [ s, -s, -s],
            [-s,  s, -s],
            [-s, -s,  s]
        ];
        tet.forEach(function (v, i) {
            offsets.push({ x: v[0], y: v[1], z: v[2], isProton: i % 2 === 0 });
        });

        const phi = (1 + Math.sqrt(5)) / 2;
        const icoRaw = [
            [0,  1,  phi], [0, -1,  phi], [0,  1, -phi], [0, -1, -phi],
            [ 1,  phi, 0], [-1,  phi, 0], [ 1, -phi, 0], [-1, -phi, 0],
            [ phi, 0,  1], [-phi, 0,  1], [ phi, 0, -1], [-phi, 0, -1]
        ];
        const rOuter = 2.68e-15;
        const norm = Math.hypot(1, phi);
        icoRaw.forEach(function (v, i) {
            offsets.push({
                x: (v[0] / norm) * rOuter,
                y: (v[1] / norm) * rOuter,
                z: (v[2] / norm) * rOuter,
                isProton: i % 2 === 0
            });
        });
        return offsets;
    }

    /**
     * Generates the 3 Rishon preons inside any Up or Down quark, strictly matching BOTH
     * the quark's flavor (Up = T+T+V -> +2/3 e; Down = T̄+V̄+V̄ -> -1/3 e) AND its QCD
     * color charge (Red, Green, or Blue):
     *   - Red Up    (u_R): T + T + V   (Red preons)
     *   - Green Up  (u_G): T + V + T   (Green preons)
     *   - Blue Up   (u_B): V + T + T   (Blue preons)
     *   - Red Down  (d_R): T̄ + V̄ + V̄  (Deep ruby-red anti-preons)
     *   - Green Down(d_G): V̄ + T̄ + V̄  (Deep viridian-green anti-preons)
     *   - Blue Down (d_B): V̄ + V̄ + T̄  (Deep cobalt-blue anti-preons)
     */
    function addPreonsForQuark(quarkId, quarkName, flavor, colorCharge, seed) {
        const isUp = flavor === 'up';
        const phaseBase = (seed * 0.73) % (Math.PI * 2);
        const tiltX = -0.45 + ((seed % 5) - 2) * 0.18;
        const tiltZ = 0.28 + ((seed % 4) - 1.5) * 0.16;

        // Per-color-charge palettes keeping Up (bright primary R/G/B) and Down (deep rich R/G/B anti-preons) distinct!
        const PALETTES = {
            up: {
                Red: {
                    hyper: 'Hypercolor Red',
                    T1: { accentHex: '#ff4d5a', coreColor: 0xef233c, rimColor: 0xffb4a2, secondaryColor: 0xff5e7e },
                    T2: { accentHex: '#f87171', coreColor: 0xdc2626, rimColor: 0xfecaca, secondaryColor: 0xf97316 },
                    V1: { accentHex: '#fb7185', coreColor: 0xf43f5e, rimColor: 0xffe4e6, secondaryColor: 0xfda4af }
                },
                Green: {
                    hyper: 'Hypercolor Green',
                    T1: { accentHex: '#22e58b', coreColor: 0x10b981, rimColor: 0xbbf7d0, secondaryColor: 0x34d399 },
                    T2: { accentHex: '#4ade80', coreColor: 0x16a34a, rimColor: 0xdcfce7, secondaryColor: 0x22c55e },
                    V1: { accentHex: '#6ee7b7', coreColor: 0x059669, rimColor: 0xecfdf5, secondaryColor: 0x2dd4bf }
                },
                Blue: {
                    hyper: 'Hypercolor Blue',
                    T1: { accentHex: '#38bdf8', coreColor: 0x0284c7, rimColor: 0xbae6fd, secondaryColor: 0x3b82f6 },
                    T2: { accentHex: '#60a5fa', coreColor: 0x2563eb, rimColor: 0xbfdbfe, secondaryColor: 0x0ea5e9 },
                    V1: { accentHex: '#7dd3fc', coreColor: 0x0ea5e9, rimColor: 0xe0f2fe, secondaryColor: 0x38bdf8 }
                }
            },
            down: {
                Red: {
                    hyper: 'Anti-Hypercolor Red',
                    T1: { accentHex: '#e11d48', coreColor: 0xbe123c, rimColor: 0xfda4af, secondaryColor: 0xf43f5e },
                    V1: { accentHex: '#fb7185', coreColor: 0x9f1239, rimColor: 0xffe4e6, secondaryColor: 0xe11d48 },
                    V2: { accentHex: '#fda4af', coreColor: 0x881337, rimColor: 0xfff1f2, secondaryColor: 0xf43f5e }
                },
                Green: {
                    hyper: 'Anti-Hypercolor Green',
                    T1: { accentHex: '#10b981', coreColor: 0x047857, rimColor: 0xa7f3d0, secondaryColor: 0x14b8a6 },
                    V1: { accentHex: '#34d399', coreColor: 0x065f46, rimColor: 0xd1fae5, secondaryColor: 0x0d9488 },
                    V2: { accentHex: '#5eead4', coreColor: 0x0f766e, rimColor: 0xccfbf1, secondaryColor: 0x10b981 }
                },
                Blue: {
                    hyper: 'Anti-Hypercolor Blue',
                    T1: { accentHex: '#3b82f6', coreColor: 0x1e3a8a, rimColor: 0x93c5fd, secondaryColor: 0x6366f1 },
                    V1: { accentHex: '#60a5fa', coreColor: 0x1e40af, rimColor: 0xbfdbfe, secondaryColor: 0x2563eb },
                    V2: { accentHex: '#93c5fd', coreColor: 0x1d4ed8, rimColor: 0xdbeafe, secondaryColor: 0x3b82f6 }
                }
            }
        };

        const pal = PALETTES[isUp ? 'up' : 'down'][colorCharge] || PALETTES.up.Red;
        let specs;

        if (isUp) {
            // Rishon permutations encode color charge: Red = TTV, Green = TVT, Blue = VTT
            const order = colorCharge === 'Red' ? ['T1', 'T2', 'V1']
                : (colorCharge === 'Green' ? ['T1', 'V1', 'T2'] : ['V1', 'T1', 'T2']);
            const permLabel = colorCharge === 'Red' ? 'T-T-V' : (colorCharge === 'Green' ? 'T-V-T' : 'V-T-T');
            let tIdx = 0;

            specs = order.map(function (slot, i) {
                const isT = slot !== 'V1';
                const c = pal[slot];
                if (isT) {
                    tIdx++;
                    const greek = tIdx === 1 ? 'Alpha' : 'Beta';
                    return {
                        suffix: 'p' + (i + 1),
                        name: colorCharge + ' Up T-Preon ' + greek + ' (T)',
                        symbol: 'T',
                        charge: '+1/3 e',
                        sub: 'Tohu Preon • Inside ' + quarkName,
                        cat: 'Preon (Rishon Model)',
                        comp: 'Fundamental T-preon (' + permLabel + ')',
                        colorCharge: pal.hyper,
                        accentHex: c.accentHex,
                        coreColor: c.coreColor,
                        rimColor: c.rimColor,
                        secondaryColor: c.secondaryColor,
                        desc: 'A positively charged ' + colorCharge + ' T-Preon (+1/3 e) orbiting inside ' + quarkName + ' in the ' + permLabel + ' permutation. Together with its two siblings (T + T + V), it builds a +2/3 e Up quark.',
                        fact: tIdx === 1
                            ? 'Rearranging the same two T-preons and one V-preon (T-T-V, T-V-T, V-T-T) produces the Red, Green, and Blue color charges of Up quarks!'
                            : 'At ~30 yoctometers across, a preon would be roughly 50,000 times smaller than the proton it lives inside!'
                    };
                }
                return {
                    suffix: 'p' + (i + 1),
                    name: colorCharge + ' Up V-Preon (V)',
                    symbol: 'V',
                    charge: '0 e (Neutral)',
                    sub: 'Vohu Preon • Inside ' + quarkName,
                    cat: 'Preon (Rishon Model)',
                    comp: 'Fundamental V-preon (' + permLabel + ')',
                    colorCharge: pal.hyper,
                    accentHex: c.accentHex,
                    coreColor: c.coreColor,
                    rimColor: c.rimColor,
                    secondaryColor: c.secondaryColor,
                    desc: 'The electrically neutral ' + colorCharge + ' V-Preon (0 e) completing the ' + permLabel + ' triplet inside ' + quarkName + '.',
                    fact: 'In the Rishon model, three neutral V-preons together (V-V-V) would form an electrically neutral neutrino!'
                };
            });
        } else {
            // Down quark anti-preon permutations: Red = T̄V̄V̄, Green = V̄T̄V̄, Blue = V̄V̄T̄
            const order = colorCharge === 'Red' ? ['T1', 'V1', 'V2']
                : (colorCharge === 'Green' ? ['V1', 'T1', 'V2'] : ['V1', 'V2', 'T1']);
            const permLabel = colorCharge === 'Red' ? 'T̄-V̄-V̄' : (colorCharge === 'Green' ? 'V̄-T̄-V̄' : 'V̄-V̄-T̄');
            let vIdx = 0;

            specs = order.map(function (slot, i) {
                const isTBar = slot === 'T1';
                const c = pal[slot];
                if (isTBar) {
                    return {
                        suffix: 'p' + (i + 1),
                        name: colorCharge + ' Down Anti-T Preon (T̄)',
                        symbol: 'T̄',
                        charge: '−1/3 e',
                        sub: 'Anti-Tohu Preon • Inside ' + quarkName,
                        cat: 'Anti-Preon (Rishon Model)',
                        comp: 'Fundamental T̄ anti-preon (' + permLabel + ')',
                        colorCharge: pal.hyper,
                        accentHex: c.accentHex,
                        coreColor: c.coreColor,
                        rimColor: c.rimColor,
                        secondaryColor: c.secondaryColor,
                        desc: 'The negatively charged ' + colorCharge + ' Anti-T preon (−1/3 e) inside ' + quarkName + ' (' + permLabel + '), providing the entire −1/3 e charge of this Down quark.',
                        fact: 'Three Anti-T preons (T̄-T̄-T̄) add up to −1 e — which in the Rishon model builds an electron! Visit any orbiting electron to see them!'
                    };
                }
                vIdx++;
                const greek = vIdx === 1 ? 'Alpha' : 'Beta';
                return {
                    suffix: 'p' + (i + 1),
                    name: colorCharge + ' Down Anti-V Preon ' + greek + ' (V̄)',
                    symbol: 'V̄',
                    charge: '0 e (Neutral)',
                    sub: 'Anti-Vohu Preon • Inside ' + quarkName,
                    cat: 'Anti-Preon (Rishon Model)',
                    comp: 'Fundamental V̄ anti-preon (' + permLabel + ')',
                    colorCharge: pal.hyper,
                    accentHex: c.accentHex,
                    coreColor: c.coreColor,
                    rimColor: c.rimColor,
                    secondaryColor: c.secondaryColor,
                    desc: 'A neutral ' + colorCharge + ' Anti-V preon (0 e) orbiting inside ' + quarkName + ' in the ' + permLabel + ' arrangement.',
                    fact: vIdx === 1
                        ? 'Down quarks are built from anti-preons (one T̄ and two V̄), giving them their −1/3 e electric charge and balancing Up quarks inside neutrons!'
                        : 'A neutron contains 1 Up + 2 Down quarks: 2 T (+2/3) + 1 V + 2 T̄ (−2/3) + 4 V̄ = 0 exact net charge!'
                };
            });
        }

        specs.forEach(function (sp, i) {
            OBJECTS.push({
                id: quarkId + '_' + sp.suffix,
                name: sp.name,
                symbol: sp.symbol,
                subtitle: sp.sub,
                category: sp.cat,
                parentId: quarkId,
                radiusMeters: 1.5e-20,
                auraRadiusMeters: 3.8e-20,
                recommendedLogScale: -20.02,
                electricCharge: sp.charge,
                colorCharge: sp.colorCharge,
                massLabel: 'Sub-quark scale',
                diameterLabel: '30 ym (3.0 × 10⁻²⁰ m)',
                composition: sp.comp,
                accentHex: sp.accentHex,
                coreColor: sp.coreColor,
                rimColor: sp.rimColor,
                secondaryColor: sp.secondaryColor,
                kind: 'preon',
                localOffset: { x: 0, y: 0, z: 0 },
                orbit: {
                    radius: 9.2e-20,
                    phase: phaseBase + (i * Math.PI * 2) / 3,
                    speed: 0.35 + (seed % 3) * 0.02,
                    tiltX: tiltX,
                    tiltZ: tiltZ,
                    bobAmp: 1.5e-20,
                    bobSpeed: 0.8 + i * 0.07
                },
                description: sp.desc,
                funFact: sp.fact
            });
        });
    }

    // Complete 6-state valence quark templates: every flavor (Up / Down) × every QCD color (Red / Green / Blue)
    const QUARK_TEMPLATES = {
        ru: { suffix: 'ru', name: 'Red Up Quark',    flavor: 'up',   color: 'Red',   sym: 'u', charge: '+2/3 e', comp: '3 Red Up Preons (T + T + V)',        accent: '#ff4d5a', core: 0xff2a3c, rim: 0xff9a62, sec: 0xff5e7e },
        gu: { suffix: 'gu', name: 'Green Up Quark',  flavor: 'up',   color: 'Green', sym: 'u', charge: '+2/3 e', comp: '3 Green Up Preons (T + V + T)',      accent: '#22e58b', core: 0x10d978, rim: 0x86efac, sec: 0x2dd4bf },
        bu: { suffix: 'bu', name: 'Blue Up Quark',   flavor: 'up',   color: 'Blue',  sym: 'u', charge: '+2/3 e', comp: '3 Blue Up Preons (V + T + T)',       accent: '#38bdf8', core: 0x0284c7, rim: 0x7dd3fc, sec: 0x3b82f6 },
        rd: { suffix: 'rd', name: 'Red Down Quark',  flavor: 'down', color: 'Red',   sym: 'd', charge: '−1/3 e', comp: '3 Red Anti-Preons (T̄ + V̄ + V̄)',   accent: '#f43f5e', core: 0xbe123c, rim: 0xfda4af, sec: 0xe11d48 },
        gd: { suffix: 'gd', name: 'Green Down Quark',flavor: 'down', color: 'Green', sym: 'd', charge: '−1/3 e', comp: '3 Green Anti-Preons (V̄ + T̄ + V̄)', accent: '#10b981', core: 0x047857, rim: 0x99f6e4, sec: 0x059669 },
        bd: { suffix: 'bd', name: 'Blue Down Quark', flavor: 'down', color: 'Blue',  sym: 'd', charge: '−1/3 e', comp: '3 Blue Anti-Preons (V̄ + V̄ + T̄)',  accent: '#3b82f6', core: 0x1d4ed8, rim: 0x93c5fd, sec: 0x2563eb }
    };

    // All 3 valid color-neutral (R+G+B) permutations for Protons (uud) and Neutrons (udd)
    const PROTON_QUARK_PERMS = [
        ['ru', 'gu', 'bd'],
        ['gu', 'bu', 'rd'],
        ['bu', 'ru', 'gd']
    ];
    const NEUTRON_QUARK_PERMS = [
        ['ru', 'gd', 'bd'],
        ['gu', 'bd', 'rd'],
        ['bu', 'rd', 'gd']
    ];

    /**
     * Generates a Proton (u u d) or Neutron (u d d) plus all 3 color-neutral quarks (R+G+B) and 9 preons.
     * `colorPermIdx` (0, 1, or 2) cycles color-flavor assignments so all 6 quark states (u_R, u_G, u_B,
     * d_R, d_G, d_B) are represented symmetrically across Oxygen-16 and H2O!
     */
    function addNucleon(id, name, isProton, parentId, localOffset, seed, colorPermIdx) {
        const permList = isProton ? PROTON_QUARK_PERMS : NEUTRON_QUARK_PERMS;
        const perm = permList[((colorPermIdx || 0) % 3 + 3) % 3];
        const quarkSpecs = perm.map(function (key) { return QUARK_TEMPLATES[key]; });
        const quarkSummary = quarkSpecs.map(function (q) { return q.color + ' ' + (q.flavor === 'up' ? 'Up' : 'Down'); }).join(' + ');

        OBJECTS.push({
            id: id,
            name: name,
            symbol: isProton ? 'p⁺' : 'n⁰',
            subtitle: isProton ? 'Proton (u u d) • +1 e' : 'Neutron (u d d) • Neutral',
            category: 'Baryon / Nucleon',
            parentId: parentId,
            radiusMeters: isProton ? 8.41e-16 : 8.6e-16,
            auraRadiusMeters: 1.05e-15,
            recommendedLogScale: -15.32,
            electricCharge: isProton ? '+1 e' : '0 e (Neutral)',
            colorCharge: 'Color-Neutral (R + G + B)',
            massLabel: isProton ? '938.27 MeV/c²' : '939.57 MeV/c²',
            diameterLabel: isProton ? '1.68 fm (1.68 × 10⁻¹⁵ m)' : '1.72 fm (1.72 × 10⁻¹⁵ m)',
            composition: quarkSummary + ' + Gluon Sea',
            accentHex: isProton ? '#fda4af' : '#93c5fd',
            coreColor: isProton ? 0xfda4af : 0x7dd3fc,
            rimColor: isProton ? 0xfef08a : 0xc7d2fe,
            secondaryColor: isProton ? 0x7dd3fc : 0x64748b,
            kind: isProton ? 'proton' : 'neutron',
            localOffset: localOffset,
            orbit: null,
            description: isProton
                ? 'A positively charged proton (+1 e) built from ' + quarkSummary + ' (9 preons total), bound by shimmering strong-force gluon flux tubes.'
                : 'An electrically neutral neutron (0 e) built from ' + quarkSummary + ' (9 preons total). Neutrons provide extra strong-force glue that stabilizes multi-proton nuclei like Oxygen-16.',
            funFact: isProton
                ? 'Over 99% of a proton’s mass comes from the binding energy of the gluon field holding its quarks together!'
                : 'Inside an Oxygen-16 nucleus, neutrons are completely stable — but a free neutron floating alone in space decays in about 15 minutes!'
        });

        const phaseBase = (seed * 0.91) % (Math.PI * 2);
        const tiltX = 0.34 + ((seed % 4) - 1.5) * 0.18;
        const tiltZ = -0.22 + ((seed % 3) - 1) * 0.16;

        quarkSpecs.forEach(function (q, qi) {
            const qId = id + '_' + q.suffix;
            OBJECTS.push({
                id: qId,
                name: q.name,
                symbol: q.sym,
                subtitle: 'Valence Quark • ' + q.color + ' Color Charge • ' + name,
                category: 'Quark (1st Generation)',
                parentId: id,
                radiusMeters: 4.0e-19,
                auraRadiusMeters: 2.15e-16,
                recommendedLogScale: -18.72,
                electricCharge: q.charge,
                colorCharge: q.color,
                massLabel: q.flavor === 'up' ? '~2.2 MeV/c²' : '~4.7 MeV/c²',
                diameterLabel: '~8 × 10⁻¹⁹ m (0.8 am)',
                composition: q.comp,
                accentHex: q.accent,
                coreColor: q.core,
                rimColor: q.rim,
                secondaryColor: q.sec,
                kind: 'quark',
                localOffset: { x: 0, y: 0, z: 0 },
                orbit: {
                    radius: 3.85e-16,
                    phase: phaseBase + (qi * Math.PI * 2) / 3,
                    speed: 0.22,
                    tiltX: tiltX,
                    tiltZ: tiltZ,
                    bobAmp: 0.42e-16,
                    bobSpeed: 0.5 + qi * 0.06
                },
                description:
                    'A ' + q.color + ' ' + (q.flavor === 'up' ? 'Up' : 'Down') + ' quark inside ' + name + '. Zoom inside its translucent ' + q.color.toLowerCase() + ' color-charge shell to explore the three ' + q.color.toLowerCase() + ' Rishon preons bound at its core.',
                funFact:
                    'Quarks can never exist alone in free space — their color charges constantly swap via gluons, always combining in Red + Green + Blue triads to make color-neutral particles!'
            });

            addPreonsForQuark(qId, q.name, q.flavor, q.color, seed * 7 + qi + 1);
        });
    }

    /**
     * Generates the 3 Rishon Anti-T preons (T̄ + T̄ + T̄ -> -1 e) inside an Electron.
     * In the Harari-Shupe Rishon model, an electron is composed of three identical
     * Anti-Tohu preons (T̄-T̄-T̄), each carrying -1/3 e electric charge and no QCD color charge.
     */
    let electronSeedCounter = 0;
    function addPreonsForElectron(electronId, electronName, seed) {
        const phaseBase = (seed * 0.89) % (Math.PI * 2);
        const tiltX = 0.36 + ((seed % 5) - 2) * 0.17;
        const tiltZ = -0.26 + ((seed % 4) - 1.5) * 0.16;

        const specs = [
            {
                suffix: 'p1',
                name: 'Electron Anti-T Preon Alpha (T̄)',
                accentHex: '#fbbf24',
                coreColor: 0xf59e0b,
                rimColor: 0xfef3c7,
                secondaryColor: 0xf97316,
                fact: 'Because all three preons in an electron are identical (T̄-T̄-T̄), there is only one possible ordering — which in the Rishon model explains why electrons carry no Red/Green/Blue color charge!'
            },
            {
                suffix: 'p2',
                name: 'Electron Anti-T Preon Beta (T̄)',
                accentHex: '#f59e0b',
                coreColor: 0xd97706,
                rimColor: 0xfde68a,
                secondaryColor: 0xfbbf24,
                fact: 'Swapping all three Anti-T preons (T̄-T̄-T̄) for three matter T-preons (T-T-T) builds a positron (e⁺, +1 e) — the electron’s antimatter twin!'
            },
            {
                suffix: 'p3',
                name: 'Electron Anti-T Preon Gamma (T̄)',
                accentHex: '#fcd34d',
                coreColor: 0xb45309,
                rimColor: 0xfffbeb,
                secondaryColor: 0x38bdf8,
                fact: 'At ~30 yoctometers across, each Anti-T preon would be billions of times smaller than the electron’s atomic orbital shell!'
            }
        ];

        specs.forEach(function (sp, i) {
            OBJECTS.push({
                id: electronId + '_' + sp.suffix,
                name: sp.name,
                symbol: 'T̄',
                subtitle: 'Anti-Tohu Preon • Inside ' + electronName,
                category: 'Anti-Preon (Rishon Model)',
                parentId: electronId,
                radiusMeters: 1.5e-20,
                auraRadiusMeters: 3.8e-20,
                recommendedLogScale: -20.02,
                electricCharge: '−1/3 e',
                colorCharge: 'None (Lepton Singlet)',
                massLabel: 'Sub-lepton scale',
                diameterLabel: '30 ym (3.0 × 10⁻²⁰ m)',
                composition: 'Fundamental T̄ anti-preon (T̄-T̄-T̄)',
                accentHex: sp.accentHex,
                coreColor: sp.coreColor,
                rimColor: sp.rimColor,
                secondaryColor: sp.secondaryColor,
                kind: 'preon',
                localOffset: { x: 0, y: 0, z: 0 },
                orbit: {
                    radius: 9.2e-20,
                    phase: phaseBase + (i * Math.PI * 2) / 3,
                    speed: 0.36 + (seed % 3) * 0.02,
                    tiltX: tiltX,
                    tiltZ: tiltZ,
                    bobAmp: 1.5e-20,
                    bobSpeed: 0.8 + i * 0.07
                },
                description:
                    'One of the three negatively charged Anti-T preons (−1/3 e) orbiting inside ' + electronName + '. Together, the three identical Anti-Tohu preons (T̄ + T̄ + T̄) combine to give the electron its exact −1 e electric charge.',
                funFact: sp.fact
            });
        });
    }

    function addElectron(id, name, parentId, shellLabel, orbitRadius, phase, speed, tiltX, tiltZ) {
        const orbitPm = (orbitRadius * 1e12).toFixed(1);
        electronSeedCounter++;
        OBJECTS.push({
            id: id,
            name: name,
            symbol: 'e⁻',
            subtitle: shellLabel + ' Lepton (T̄ T̄ T̄) • Orbit ' + orbitPm + ' pm',
            category: 'Lepton (1st Generation)',
            parentId: parentId,
            radiusMeters: 4.0e-19,
            auraRadiusMeters: 4.8e-12,
            recommendedLogScale: -18.72,
            electricCharge: '−1 e',
            colorCharge: 'None (Lepton)',
            massLabel: '0.511 MeV/c² (1/1836 p⁺)',
            diameterLabel: '~8 × 10⁻¹⁹ m (0.8 am) • Orbit ' + orbitPm + ' pm',
            composition: '3 Anti-T Preons (T̄ + T̄ + T̄)',
            accentHex: '#fbbf24',
            coreColor: 0xf59e0b,
            rimColor: 0xfff3c4,
            secondaryColor: 0x38bdf8,
            kind: 'electron',
            localOffset: { x: orbitRadius, y: 0, z: 0 },
            orbit: {
                radius: orbitRadius,
                phase: phase,
                speed: speed,
                tiltX: tiltX,
                tiltZ: tiltZ,
                bobAmp: 0,
                bobSpeed: 0
            },
            description:
                'A negatively charged lepton orbiting in the ' + shellLabel + ' at ' + orbitPm + ' picometers from the nucleus. In the Rishon preon model, an electron is built from three identical Anti-T preons (T̄ + T̄ + T̄, each −1/3 e) — zoom inside its translucent golden shell to explore them!',
            funFact:
                'Electrons feel electromagnetism and gravity, but ignore the strong nuclear force. In the Rishon model, having three identical T̄ preons (T̄-T̄-T̄) gives only one arrangement — which is why electrons have no color charge!'
        });

        addPreonsForElectron(id, name, 100 + electronSeedCounter);
    }

    // =========================================================================
    // 0. ASTRONOMICAL CONSTANTS & PLANETARY/OCEAN LAYERS (Re-rooted under Sun!)
    // =========================================================================
    const AU_METERS = 1.495978707e11;           // Exact IAU Astronomical Unit (m)
    const LY_METERS = 9.4607304725808e15;       // Exact IAU Julian Light-Year (m)
    const PC_METERS = 3.0856775814913673e16;    // Exact IAU Parsec (m)
    const EPOCH_JD_2026_12_11 = 2461385.5;      // 2026-12-11 00:00:00 TT/UTC
    const DAYS_SINCE_J2000 = 9840.5;
    const DEG2RAD = Math.PI / 180;
    const EARTH_RADIUS_M = 6.371e6;             // 6,371 km mean radius of Planet Earth

    OBJECTS.push({
        id: 'earth',
        name: 'Earth',
        symbol: '⊕',
        subtitle: 'Rocky Ocean Planet • 3rd Planet from the Sun',
        category: 'Terrestrial Planet',
        parentId: 'sun',
        radiusMeters: EARTH_RADIUS_M,
        auraRadiusMeters: EARTH_RADIUS_M * 1.12,
        recommendedLogScale: 6.55,
        electricCharge: '0 e (Neutral)',
        colorCharge: 'Color-Neutral',
        massLabel: '5.972 × 10²⁴ kg (1.0 M⊕)',
        diameterLabel: '12,742 km (1.27 × 10⁷ m)',
        orbitDistanceLabel: '1.000 AU (149.6M km)',
        orbitalPeriodLabel: '365.256 days • e = 0.0167',
        discoveryLabel: 'Home World • 1 Moon',
        composition: 'Iron Core • Rocky Mantle & Crust • Liquid Water Oceans • N₂/O₂ Atmosphere',
        accentHex: '#38bdf8',
        coreColor: 0x0284c7,
        rimColor: 0x7dd3fc,
        secondaryColor: 0x22c55e,
        kind: 'planet',
        textureKey: 'earth',
        axialTiltDeg: 23.439,
        rotationSpeed: 0.08,
        atmosphereColor: [0.24, 0.64, 1.0],
        atmosphereSunset: [1.0, 0.42, 0.16],
        atmosphereStrength: 0.85,
        localOffset: { x: AU_METERS, y: 0, z: 0 },
        orbit: {
            kepler: {
                aMeters: 1.00000011 * AU_METERS,
                e: 0.01671022,
                incDeg: 0.00005,
                nodeDeg: -11.26064,
                omegaDeg: 114.20783,
                M0Deg: 336.40, // Real heliocentric position on Dec 11, 2026!
                periodDays: 365.25636
            }
        },
        description:
            'Our home world — a living ocean planet orbiting the Sun at 1 AU and orbited by the Moon 384,400 km away. Zoom down into its Pacific Ocean to dive all the way to a single H₂O molecule and its subatomic preons, or zoom out to explore the entire Solar System!',
        funFact:
            'Earth and the Moon are separated by 30 Earth diameters — wide enough to line up every other planet in our Solar System end-to-end between them!'
    });

    OBJECTS.push({
        id: 'moon',
        name: 'Moon',
        symbol: '☾',
        subtitle: 'Earth’s Natural Satellite • 384,400 km Orbit',
        category: 'Natural Satellite',
        parentId: 'earth',
        radiusMeters: 1.7374e6,          // 1,737.4 km mean radius (3,474.8 km diameter)
        auraRadiusMeters: 2.2e6,
        recommendedLogScale: 6.02,
        electricCharge: '0 e (Neutral)',
        colorCharge: 'Color-Neutral',
        massLabel: '7.342 × 10²² kg (0.0123 M⊕)',
        diameterLabel: '3,475 km • Orbit 384,400 km',
        orbitDistanceLabel: '384,400 km from Earth',
        orbitalPeriodLabel: '27.32 days • Tidally Locked',
        discoveryLabel: 'Prehistoric (Earth I)',
        composition: 'Silicate Crust • Dark Basalt Maria • Ancient Cratered Highlands',
        accentHex: '#cbd5e1',
        coreColor: 0x94a3b8,
        rimColor: 0xf1f5f9,
        secondaryColor: 0x64748b,
        kind: 'moon',
        textureKey: 'moon',
        tidallyLocked: true,
        localOffset: { x: 3.844e8, y: 0, z: 0 },
        orbit: {
            radius: 3.844e8,             // Exact 384,400 km mean Earth-Moon distance!
            phase: 0.72,
            speed: 0.035,                // Gentle scenic orbit (pausable with P)
            tiltX: 0.0898,               // True 5.145° orbital inclination
            tiltZ: -0.035,
            bobAmp: 0,
            bobSpeed: 0
        },
        description:
            'Earth’s sole natural satellite, orbiting at its true real-life scale 384,400 km away. Tidally locked so its iconic Near Side — with the Sea of Tranquility, Ocean of Storms, and bright Tycho crater rays — always faces Earth. Turn around from here to spot Earth hanging in the black sky!',
        funFact:
            'The Moon’s gravity pulls on the Pacific Ocean and all of Earth’s seas, creating the twice-daily rhythm of ocean tides!'
    });

    OBJECTS.push({
        id: 'pacific_ocean',
        name: 'Pacific Ocean',
        symbol: '🌊',
        subtitle: 'Earth’s Largest Ocean • ~165 Million km²',
        category: 'Planetary Ocean Basin',
        parentId: 'earth',
        radiusMeters: 2.2e6,
        auraRadiusMeters: 3.4e6,
        recommendedLogScale: 5.55,
        electricCharge: '0 e (Neutral)',
        colorCharge: 'Color-Neutral',
        massLabel: '7.1 × 10²⁰ kg of water',
        diameterLabel: '~16,500 km wide (1.65 × 10⁷ m)',
        composition: '~2.4 × 10⁴⁶ H₂O Molecules + Dissolved Salts & Marine Life',
        accentHex: '#0ea5e9',
        coreColor: 0x0284c7,
        rimColor: 0x7dd3fc,
        secondaryColor: 0x06b6d4,
        kind: 'ocean_basin',
        localOffset: { x: 0, y: 0, z: EARTH_RADIUS_M }, // Equatorial Central Pacific (-155° W) facing +Z on real Earth!
        orbit: null,
        description:
            'Earth’s vastest ocean basin, holding more than half of all free water on our planet — roughly 2.4 × 10⁴⁶ individual H₂O molecules! Dive straight down through the waves into the sunlit Pacific waters, into a single seawater drop, and into one single Water molecule.',
        funFact:
            'The Pacific Ocean is wider than the Moon and deeper than Mount Everest is tall — down in the Mariana Trench it plunges nearly 11 kilometers deep!'
    });

    OBJECTS.push({
        id: 'pacific_waters',
        name: 'Sunlit Pacific Waters',
        symbol: '🐠',
        subtitle: 'Open Pacific Sunlight Zone • 18 m Underwater',
        category: 'Marine Habitat',
        parentId: 'pacific_ocean',
        radiusMeters: 45,                // 90 m sunlit underwater pelagic zone
        auraRadiusMeters: 68,
        recommendedLogScale: 1.05,
        electricCharge: '0 e (Neutral)',
        colorCharge: 'Color-Neutral',
        massLabel: '~3.8 × 10⁸ kg seawater',
        diameterLabel: '90 m sunlit pelagic zone',
        composition: 'Sunlit Seawater • Fish Schools • Manta Ray • Blue Whale',
        accentHex: '#22d3ee',
        coreColor: 0x0891b2,
        rimColor: 0xa5f3fc,
        secondaryColor: 0x0284c7,
        kind: 'ocean_zone',
        localOffset: { x: 0, y: 0, z: -18 }, // 18 m below the Pacific surface!
        orbit: null,
        description:
            'You are floating 18 meters beneath the rippling surface of the Pacific Ocean! Look up to see dancing waves and golden sunbeams piercing the water, fly around schools of Pacific fish, a gliding manta ray, and a cruising blue whale — or zoom in toward a single drop of seawater.',
        funFact:
            'Sunlight reaches down roughly 200 meters into the clear open Pacific — this sunlit “epipelagic” zone is where almost all ocean photosynthesis and most marine life thrive!'
    });

    OBJECTS.push({
        id: 'water_drop',
        name: 'Drop of Pacific Seawater',
        symbol: '💧',
        subtitle: 'Single 5 mm Ocean Droplet • ~1.5 Sextillion H₂O',
        category: 'Liquid Water Droplet',
        parentId: 'pacific_waters',
        radiusMeters: 2.5e-3,            // 2.5 mm radius (5 mm wide droplet)
        auraRadiusMeters: 3.4e-3,
        recommendedLogScale: -2.85,
        electricCharge: '0 e (Neutral)',
        colorCharge: 'Color-Neutral',
        massLabel: '~0.05 grams',
        diameterLabel: '5.0 mm (5.0 × 10⁻³ m)',
        composition: '~1.5 × 10²¹ H₂O Molecules + Sea Salt + Micro-Plankton',
        accentHex: '#38bdf8',
        coreColor: 0x0ea5e9,
        rimColor: 0xe0f2fe,
        secondaryColor: 0x22d3ee,
        kind: 'droplet',
        localOffset: { x: 0, y: 0, z: 0 },
        orbit: null,
        description:
            'A single sparkling 5-millimeter drop inside the Pacific Ocean, drifting past microscopic plankton and sea salt. Zoom deeper inside to watch the liquid resolve into a shimmering swarm of vibrating water molecules — right down to our single H₂O molecule!',
        funFact:
            'There are more water molecules in this single tiny drop of seawater than there are drops of water in the entire Atlantic Ocean!'
    });

    // =========================================================================
    // 1. H₂O (Water) Molecule — exact 104.45° bond angle, 95.84 pm O–H bond
    // =========================================================================
    const OH_BOND = 9.584e-11; // 95.84 pm
    const HALF_ANGLE = (104.45 * Math.PI) / 360;
    const H_DX = OH_BOND * Math.sin(HALF_ANGLE); // ~75.75 pm
    const H_DY = OH_BOND * Math.cos(HALF_ANGLE); // ~58.71 pm
    const O_Y = 1.4e-11;
    const H_Y = O_Y - H_DY;

    OBJECTS.push({
        id: 'h2o',
        name: 'Water Molecule (H₂O)',
        symbol: 'H₂O',
        subtitle: 'One Molecule of the Pacific Ocean • 104.45°',
        category: 'Molecule',
        parentId: 'water_drop',
        radiusMeters: 1.65e-10,          // ~165 pm molecular envelope (~3.3 Å across)
        auraRadiusMeters: 2.1e-10,
        recommendedLogScale: -9.82,
        electricCharge: '0 e (Polar Neutral)',
        colorCharge: 'Color-Neutral',
        massLabel: '18.015 Da',
        diameterLabel: '330 pm (3.30 × 10⁻¹⁰ m)',
        composition: '1 Oxygen-16 Atom + 2 Hydrogen-1 Atoms',
        accentHex: '#38bdf8',
        coreColor: 0x0ea5e9,
        rimColor: 0xbae6fd,
        secondaryColor: 0x22d3ee,
        kind: 'molecule',
        localOffset: { x: 0, y: 0, z: 0 },
        orbit: null,
        description:
            'One single molecule of the Pacific Ocean! Zoom in to explore its Oxygen-16 and two Hydrogen-1 atoms down to all 162 preons — or zoom out to watch neighboring water molecules appear, emerge into a sunlit drop of seawater, swim through the Pacific Ocean, and rise into space!',
        funFact:
            'A single drop of Pacific water contains more than 1.5 sextillion (1,500,000,000,000,000,000,000) H₂O molecules just like this one!'
    });

    // =========================================================================
    // 2. HYDROGEN ATOM 1 (¹H) — Left side of H₂O (contains our original Proton + Electron!)
    // =========================================================================
    OBJECTS.push({
        id: 'h1',
        name: 'Hydrogen Atom 1',
        symbol: '¹H',
        subtitle: 'Protium Atom • 1 Proton + 1 Electron',
        category: 'Atom (Element #1)',
        parentId: 'h2o',
        radiusMeters: 5.6e-11,           // ~56 pm atomic shell enclosing the 52.9 pm Bohr orbit
        auraRadiusMeters: 7.2e-11,
        recommendedLogScale: -10.42,
        electricCharge: '0 e (Neutral)',
        colorCharge: 'Color-Neutral',
        massLabel: '1.0078 Da',
        diameterLabel: '112 pm (1.12 × 10⁻¹⁰ m)',
        composition: '1 Proton (uud) + 1 Electron (1s¹)',
        accentHex: '#7dd3fc',
        coreColor: 0x38bdf8,
        rimColor: 0xe0f2fe,
        secondaryColor: 0x60a5fa,
        kind: 'atom',
        localOffset: { x: -H_DX, y: H_Y, z: 0 },
        orbit: null,
        description:
            'The first Hydrogen-1 atom bonded to Oxygen in our H₂O molecule. Inside its translucent azure atomic shell orbits a single 1s electron around a central Proton — zoom inside to explore its 3 quarks and 9 preons!',
        funFact:
            'Hydrogen is the lightest and most abundant element in the universe, making up about 75% of all normal matter!'
    });

    addNucleon('h1_p1', 'Hydrogen-1 Proton', true, 'h1', { x: 0, y: 0, z: 0 }, 1, 0);
    addElectron('h1_e1', 'Hydrogen-1 Electron', 'h1', '1s Shell', 5.29177e-11, 0.55, 0.42, 0.28, -0.18);

    // =========================================================================
    // 3. OXYGEN-16 ATOM (¹⁶O) — Center-Top of H₂O
    // =========================================================================
    OBJECTS.push({
        id: 'o16',
        name: 'Oxygen-16 Atom',
        symbol: '¹⁶O',
        subtitle: 'Oxygen Atom • 8 Protons, 8 Neutrons, 8 Electrons',
        category: 'Atom (Element #8)',
        parentId: 'h2o',
        radiusMeters: 6.6e-11,           // ~66 pm atomic shell enclosing K & L electron shells
        auraRadiusMeters: 8.6e-11,
        recommendedLogScale: -10.32,
        electricCharge: '0 e (Neutral)',
        colorCharge: 'Color-Neutral',
        massLabel: '15.995 Da',
        diameterLabel: '132 pm (1.32 × 10⁻¹⁰ m)',
        composition: '16-Nucleon Nucleus (8p⁺ 8n⁰) + 8 Electrons (1s² 2s² 2p⁴)',
        accentHex: '#fb7185',
        coreColor: 0xe11d48,
        rimColor: 0xffcdd6,
        secondaryColor: 0xf97316,
        kind: 'atom',
        localOffset: { x: 0, y: O_Y, z: 0 },
        orbit: null,
        description:
            'The central Oxygen-16 atom of our Water molecule, covalently sharing electrons with both Hydrogen atoms. Dive inside its rose-crimson atomic shell to fly past its 8 orbiting electrons and straight into its 16-nucleon nucleus!',
        funFact:
            'Every Oxygen atom in your body and in the water you drink was forged billions of years ago deep inside the core of a massive star!'
    });

    // Oxygen-16 Nucleus (8 Protons + 8 Neutrons = 16 Nucleons)
    OBJECTS.push({
        id: 'o16_nucleus',
        name: 'Oxygen-16 Nucleus',
        symbol: '¹⁶O⁸⁺',
        subtitle: 'Doubly-Magic Nucleus • 8 Protons + 8 Neutrons',
        category: 'Atomic Nucleus',
        parentId: 'o16',
        radiusMeters: 3.7e-15,          // ~3.70 fm nuclear shell enclosing all 16 non-overlapping nucleons
        auraRadiusMeters: 4.8e-15,
        recommendedLogScale: -14.68,
        electricCharge: '+8 e',
        colorCharge: 'Color-Neutral',
        massLabel: '14.899 GeV/c²',
        diameterLabel: '7.40 fm (7.40 × 10⁻¹⁵ m)',
        composition: '8 Protons + 8 Neutrons (48 Quarks • 144 Preons)',
        accentHex: '#f472b6',
        coreColor: 0xec4899,
        rimColor: 0xfde68a,
        secondaryColor: 0x60a5fa,
        kind: 'nucleus',
        localOffset: { x: 0, y: 0, z: 0 },
        orbit: null,
        description:
            'A super-stable “doubly magic” nucleus packing 8 Protons and 8 Neutrons into a tiny sphere just 6.9 femtometers wide — nearly 20,000 times smaller than the Oxygen atom around it! Click any individual Proton or Neutron to zoom inside its quarks and preons.',
        funFact:
            'Because both 8 protons and 8 neutrons are nuclear “magic numbers,” Oxygen-16 is one of the most tightly bound nuclei in the entire cosmos!'
    });

    const o16Offsets = buildOxygenNucleonOffsets();
    let pCount = 0;
    let nCount = 0;
    // Exact symmetric color-flavor distribution across Oxygen-16 (8p + 8n = 48 quarks):
    // Protons use perm (pIdx % 3): [0,1,2,0,1,2,0,1] -> 5 u_R, 6 u_G, 5 u_B, 3 d_R, 2 d_G, 3 d_B
    // Neutrons use perm ((nIdx + 2) % 3): [2,0,1,2,0,1,2,0] -> 3 u_R, 2 u_G, 3 u_B, 5 d_R, 6 d_G, 5 d_B
    // Sum across Oxygen-16 = EXACTLY 8 u_R, 8 u_G, 8 u_B, 8 d_R, 8 d_G, 8 d_B!
    o16Offsets.forEach(function (pos, idx) {
        if (pos.isProton) {
            pCount++;
            addNucleon(
                'o16_p' + pCount,
                'Oxygen Proton #' + pCount,
                true,
                'o16_nucleus',
                { x: pos.x, y: pos.y, z: pos.z },
                10 + idx,
                (pCount - 1) % 3
            );
        } else {
            nCount++;
            addNucleon(
                'o16_n' + nCount,
                'Oxygen Neutron #' + nCount,
                false,
                'o16_nucleus',
                { x: pos.x, y: pos.y, z: pos.z },
                40 + idx,
                (nCount - 1 + 2) % 3
            );
        }
    });

    // Oxygen's 8 Electrons: 2 Inner K-Shell (1s²) at 18 pm + 6 Outer L-Shell (2s² 2p⁴) at 56 pm
    addElectron('o16_e1', 'Oxygen 1s Electron #1', 'o16', 'Inner 1s Shell', 1.85e-11, 0.2, 0.78, 0.35, 0.12);
    addElectron('o16_e2', 'Oxygen 1s Electron #2', 'o16', 'Inner 1s Shell', 1.85e-11, 3.34, 0.78, -0.55, 0.65);

    const lShellOrbits = [
        { phase: 0.0,  speed: 0.44, tiltX:  0.22, tiltZ: -0.18 },
        { phase: 1.05, speed: 0.41, tiltX: -0.62, tiltZ:  0.34 },
        { phase: 2.1,  speed: 0.46, tiltX:  0.88, tiltZ:  0.52 },
        { phase: 3.15, speed: 0.39, tiltX: -0.25, tiltZ: -0.82 },
        { phase: 4.2,  speed: 0.45, tiltX:  1.15, tiltZ: -0.40 },
        { phase: 5.25, speed: 0.42, tiltX: -1.05, tiltZ:  0.75 }
    ];
    lShellOrbits.forEach(function (orb, i) {
        addElectron(
            'o16_e' + (i + 3),
            'Oxygen Valence Electron #' + (i + 1),
            'o16',
            'Outer 2s/2p Shell',
            5.6e-11,
            orb.phase,
            orb.speed,
            orb.tiltX,
            orb.tiltZ
        );
    });

    // =========================================================================
    // 4. HYDROGEN ATOM 2 (¹H) — Right side of H₂O
    // =========================================================================
    OBJECTS.push({
        id: 'h2',
        name: 'Hydrogen Atom 2',
        symbol: '¹H',
        subtitle: 'Protium Atom • 1 Proton + 1 Electron',
        category: 'Atom (Element #1)',
        parentId: 'h2o',
        radiusMeters: 5.6e-11,
        auraRadiusMeters: 7.2e-11,
        recommendedLogScale: -10.42,
        electricCharge: '0 e (Neutral)',
        colorCharge: 'Color-Neutral',
        massLabel: '1.0078 Da',
        diameterLabel: '112 pm (1.12 × 10⁻¹⁰ m)',
        composition: '1 Proton (uud) + 1 Electron (1s¹)',
        accentHex: '#7dd3fc',
        coreColor: 0x38bdf8,
        rimColor: 0xe0f2fe,
        secondaryColor: 0x60a5fa,
        kind: 'atom',
        localOffset: { x: H_DX, y: H_Y, z: 0 },
        orbit: null,
        description:
            'The second Hydrogen-1 atom bonded to Oxygen at the 104.45° angle of water. Just like Hydrogen 1, it has its own orbiting 1s electron, central Proton, 3 valence quarks, and 9 preons waiting to be explored.',
        funFact:
            'Because Oxygen pulls the shared electrons closer to itself than the two Hydrogens do, water has a slightly negative Oxygen side and slightly positive Hydrogen sides — making it a “polar” molecule!'
    });

    addNucleon('h2_p1', 'Hydrogen-2 Proton', true, 'h2', { x: 0, y: 0, z: 0 }, 2, 1);
    addElectron('h2_e1', 'Hydrogen-2 Electron', 'h2', '1s Shell', 5.29177e-11, 3.65, 0.42, -0.32, 0.24);

    // =========================================================================
    // SCALE BOUNDS, QUICK MARKS, HYPOTHETICALS FILTER & INDEX LOOKUPS
    // =========================================================================
    const REAL_MIN_LOG_SCALE = -20.9;
    const REAL_MAX_LOG_SCALE = 27.35;
    let adHierarchyMeta = null;
    const SPINE_CHILD_MAP = Object.create(null);

    const SCALE_MARKS = [
        // Micro Era (10^-48 m -> 10^5 m)
        { era: 'micro',  logScale: -20.02, label: 'Preon',     targetId: 'h1_p1_ru_p1' },
        { era: 'micro',  logScale: -18.72, label: 'Quark',     targetId: 'h1_p1_ru' },
        { era: 'micro',  logScale: -15.32, label: 'Nucleon',   targetId: 'h1_p1' },
        { era: 'micro',  logScale: -9.82,  label: 'H₂O',       targetId: 'h2o' },
        { era: 'micro',  logScale: -2.85,  label: 'Droplet',   targetId: 'water_drop' },
        { era: 'micro',  logScale: 1.05,   label: 'Ocean',     targetId: 'pacific_waters' },
        // Solar System Era (10^6 m -> 10^16 m)
        { era: 'solar',  logScale: 6.55,   label: 'Earth',     targetId: 'earth' },
        { era: 'solar',  logScale: 8.42,   label: 'Moon',      targetId: 'earth' },
        { era: 'solar',  logScale: 9.08,   label: 'Sun',       targetId: 'sun' },
        { era: 'solar',  logScale: 11.45,  label: 'Inner Sys', targetId: 'sun' },
        { era: 'solar',  logScale: 12.92,  label: 'Outer Sys', targetId: 'sun' },
        { era: 'solar',  logScale: 13.75,  label: 'Kuiper',    targetId: 'sun' },
        { era: 'solar',  logScale: 15.65,  label: 'Oort',      targetId: 'sun' },
        // Cosmic Era (10^16 m -> 10^27 m Observable Universe!)
        { era: 'cosmic', logScale: 16.55,  label: 'Alpha Cen', targetId: 'star_alpha_cen_a' },
        { era: 'cosmic', logScale: 18.85,  label: 'Nebulae',   targetId: 'nebula_orion' },
        { era: 'cosmic', logScale: 20.88,  label: 'Milky Way', targetId: 'milky_way' },
        { era: 'cosmic', logScale: 22.55,  label: 'Local Grp', targetId: 'local_group' },
        { era: 'cosmic', logScale: 24.35,  label: 'Laniakea',  targetId: 'laniakea' },
        { era: 'cosmic', logScale: 26.68,  label: 'Universe',  targetId: 'observable_universe' }
    ];

    const COVALENT_BONDS = [
        { a: 'o16', b: 'h1', colorA: 0xfb7185, colorB: 0x7dd3fc },
        { a: 'o16', b: 'h2', colorA: 0xfb7185, colorB: 0x7dd3fc }
    ];

    const STORAGE_KEY_HYP = 'moe_show_hypotheticals_v1';
    let showHypotheticals = true;
    try {
        const savedHyp = localStorage.getItem(STORAGE_KEY_HYP);
        if (savedHyp === '0' || savedHyp === 'false') showHypotheticals = false;
    } catch (_) {}

    const hypListeners = [];

    function getShowHypotheticals() {
        return showHypotheticals;
    }

    function syncScaleBounds() {
        if (!global.MOE_CATALOG) return;
        if (showHypotheticals && adHierarchyMeta) {
            global.MOE_CATALOG.MIN_LOG_SCALE = adHierarchyMeta.minLogScale;
            global.MOE_CATALOG.MAX_LOG_SCALE = adHierarchyMeta.maxLogScale;
        } else {
            global.MOE_CATALOG.MIN_LOG_SCALE = REAL_MIN_LOG_SCALE;
            global.MOE_CATALOG.MAX_LOG_SCALE = REAL_MAX_LOG_SCALE;
        }
    }

    function setShowHypotheticals(val) {
        const next = Boolean(val);
        if (next === showHypotheticals) return;
        showHypotheticals = next;
        syncScaleBounds();
        try {
            localStorage.setItem(STORAGE_KEY_HYP, next ? '1' : '0');
        } catch (_) {}
        for (let i = 0; i < hypListeners.length; i++) {
            try { hypListeners[i](showHypotheticals); } catch (_) {}
        }
    }

    function onHypotheticalsChange(fn) {
        if (typeof fn === 'function') hypListeners.push(fn);
    }

    const BY_ID = Object.create(null);
    const CHILDREN_BY_ID = Object.create(null);

    function rebuildIndex() {
        Object.keys(BY_ID).forEach(function (k) { delete BY_ID[k]; });
        Object.keys(CHILDREN_BY_ID).forEach(function (k) { delete CHILDREN_BY_ID[k]; });

        for (let i = 0; i < OBJECTS.length; i++) {
            const obj = OBJECTS[i];
            BY_ID[obj.id] = obj;
            CHILDREN_BY_ID[obj.id] = [];
        }
        for (let i = 0; i < OBJECTS.length; i++) {
            const obj = OBJECTS[i];
            if (obj.parentId && CHILDREN_BY_ID[obj.parentId]) {
                CHILDREN_BY_ID[obj.parentId].push(obj);
            }
        }
    }

    function registerObject(obj) {
        if (!obj || !obj.id) return null;
        if (BY_ID[obj.id]) {
            // Update in place
            const idx = OBJECTS.indexOf(BY_ID[obj.id]);
            if (idx >= 0) OBJECTS[idx] = obj;
        } else {
            OBJECTS.push(obj);
        }
        BY_ID[obj.id] = obj;
        if (!CHILDREN_BY_ID[obj.id]) CHILDREN_BY_ID[obj.id] = [];
        if (obj.parentId && CHILDREN_BY_ID[obj.parentId]) {
            if (CHILDREN_BY_ID[obj.parentId].indexOf(obj) === -1) {
                CHILDREN_BY_ID[obj.parentId].push(obj);
            }
        }
        return obj;
    }

    function registerObjects(list) {
        if (!Array.isArray(list)) return;
        for (let i = 0; i < list.length; i++) {
            const obj = list[i];
            if (!obj || !obj.id) continue;
            if (BY_ID[obj.id]) {
                const idx = OBJECTS.indexOf(BY_ID[obj.id]);
                if (idx >= 0) OBJECTS[idx] = obj;
            } else {
                OBJECTS.push(obj);
            }
        }
        rebuildIndex();
    }

    function removeObject(id) {
        const existing = BY_ID[id];
        if (!existing) return;
        const idx = OBJECTS.indexOf(existing);
        if (idx >= 0) OBJECTS.splice(idx, 1);
        rebuildIndex();
    }

    rebuildIndex();

    function getObject(id) {
        return BY_ID[id] || null;
    }

    function isObjectVisible(objOrId) {
        const obj = typeof objOrId === 'string' ? BY_ID[objOrId] : objOrId;
        if (!obj) return false;
        if (showHypotheticals) return true;
        if (obj.isHypothetical) return false;
        let cur = obj;
        let guard = 0;
        while (cur && guard < 256) {
            if (cur.isHypothetical) return false;
            // Real objects inside observable_universe remain 100% visible when Hypotheticals: OFF
            // even though observable_universe sits inside hypothetical All Dimensions tiers!
            if (cur.id === 'observable_universe') break;
            cur = cur.parentId ? BY_ID[cur.parentId] : null;
            guard++;
        }
        return true;
    }

    function getChildren(id, respectHypFilter) {
        const list = CHILDREN_BY_ID[id] || [];
        if (!respectHypFilter || showHypotheticals) return list;
        return list.filter(function (c) { return isObjectVisible(c); });
    }

    function getVisibleChildren(id) {
        return getChildren(id, true);
    }

    function getVisibleObjects() {
        if (showHypotheticals) return OBJECTS;
        return OBJECTS.filter(function (o) { return isObjectVisible(o); });
    }

    function getAncestors(id, includeHidden) {
        const chain = [];
        let cur = BY_ID[id];
        let guard = 0;
        while (cur && guard < 256) {
            if (!includeHidden && !showHypotheticals && !isObjectVisible(cur)) {
                break;
            }
            chain.unshift(cur);
            cur = cur.parentId ? BY_ID[cur.parentId] : null;
            guard++;
        }
        return chain;
    }

    function getScaleMarks() {
        if (showHypotheticals) return SCALE_MARKS;
        return SCALE_MARKS.filter(function (m) { return !m.hypOnly; });
    }

    function getSpineChildId(parentId) {
        return SPINE_CHILD_MAP[parentId] || null;
    }

    function registerAllDimensionsHierarchy(adObjects, meta) {
        if (!Array.isArray(adObjects)) return;
        adHierarchyMeta = meta || { minLogScale: -49.5, maxLogScale: 405.5 };
        registerObjects(adObjects);

        if (BY_ID.observable_universe && BY_ID.ad_our_universe) {
            BY_ID.observable_universe.parentId = 'ad_our_universe';
            rebuildIndex();
        }

        // Record exact spine descent links so zooming in from The Other World -> The Box -> Omniverse -> Our Multiverse -> Our Universe -> Observable Universe is seamless!
        Object.keys(SPINE_CHILD_MAP).forEach(function (k) { delete SPINE_CHILD_MAP[k]; });
        const spineIds = (meta && Array.isArray(meta.spineIds)) ? meta.spineIds : [];
        if (spineIds.length > 0 && BY_ID.observable_universe) {
            SPINE_CHILD_MAP[spineIds[0]] = 'observable_universe';
        }
        for (let i = 1; i < spineIds.length; i++) {
            SPINE_CHILD_MAP[spineIds[i]] = spineIds[i - 1];
        }
        const subIds = (meta && Array.isArray(meta.subSpineIds)) ? meta.subSpineIds : [];
        if (subIds.length > 0 && BY_ID.h1_p1_ru_p1) {
            SPINE_CHILD_MAP.h1_p1_ru_p1 = subIds[0];
        }
        for (let i = 0; i < subIds.length - 1; i++) {
            SPINE_CHILD_MAP[subIds[i]] = subIds[i + 1];
        }

        // Remove any previous hypOnly marks on hot-reload
        for (let i = SCALE_MARKS.length - 1; i >= 0; i--) {
            if (SCALE_MARKS[i].hypOnly) SCALE_MARKS.splice(i, 1);
        }

        function addHypMark(era, label, targetId, prepend) {
            const o = BY_ID[targetId];
            if (!o) return;
            const entry = {
                era: era,
                logScale: o.recommendedLogScale,
                label: label,
                targetId: targetId,
                hypOnly: true
            };
            if (prepend) SCALE_MARKS.unshift(entry);
            else SCALE_MARKS.push(entry);
        }

        // Sub-Planck string milestone at bottom of Micro Era
        addHypMark('micro', 'String', 'ad_string', true);

        // Multiverse -> Omniverse Era (logScale 27 -> 260)
        addHypMark('multiverse', 'Our Univ', 'ad_our_universe', false);
        addHypMark('multiverse', 'Multiverse', 'ad_our_multiverse', false);
        addHypMark('multiverse', 'Tremendous', 'ad_tremendous_1500', false);
        addHypMark('multiverse', 'Metaverse', 'ad_metaverse', false);
        addHypMark('multiverse', 'Hyperverse', 'ad_hyperverse', false);
        addHypMark('multiverse', 'Teraverse', 'ad_teraverse', false);
        addHypMark('multiverse', 'Petaverse', 'ad_petaverse', false);
        addHypMark('multiverse', 'Ultraverse', 'ad_ultraverse', false);
        addHypMark('multiverse', 'Dokaverse', 'ad_dokaverse', false);
        addHypMark('multiverse', 'Omniverse', 'ad_omniverse', false);

        // Beyond-Omniverse Transfinite Era (logScale 260 -> 405+)
        addHypMark('transfinite', 'Outside', 'ad_the_outside', false);
        addHypMark('transfinite', 'Arrasverse', 'ad_arrasverse', false);
        addHypMark('transfinite', 'The Barrel', 'ad_the_barrel', false);
        addHypMark('transfinite', 'The Box', 'ad_the_box', false);
        addHypMark('transfinite', 'Cetaverse', 'ad_cetaverse', false);
        addHypMark('transfinite', 'Mandelbrot', 'ad_mandelbrotverse', false);
        addHypMark('transfinite', 'Ultra-Box', 'ad_ultra_box', false);
        addHypMark('transfinite', 'True Box', 'ad_the_true_box', false);
        addHypMark('transfinite', 'The Clock', 'ad_the_clock', false);
        addHypMark('transfinite', 'Other World', 'ad_the_other_world', false);

        syncScaleBounds();
    }

    /**
     * Evaluates a 3D Keplerian orbit (elliptical e < 1 OR hyperbolic e > 1) in Float64 meters
     * at `simDays` days after the December 11, 2026 epoch (JD 2461385.5).
     * Three.js frame: X = Vernal Equinox, Y = Ecliptic North, Z = -Y_ecl (so prograde = CCW from +Y).
     */
    function evalKeplerOrbitMeters(k, simDays) {
        const e = k.e || 0;
        const inc = (k.incDeg || 0) * DEG2RAD;
        const node = (k.nodeDeg || 0) * DEG2RAD;
        const omega = (k.omegaDeg || 0) * DEG2RAD;

        // Precompute orbital plane rotation matrix elements (Euler Z-X-Z -> Three.js Y-up)
        const cosO = Math.cos(node), sinO = Math.sin(node);
        const cosI = Math.cos(inc), sinI = Math.sin(inc);
        const cosW = Math.cos(omega), sinW = Math.sin(omega);

        const Px = cosO * cosW - sinO * sinW * cosI;
        const Py = sinO * cosW + cosO * sinW * cosI;
        const Pz = sinW * sinI;

        const Qx = -cosO * sinW - sinO * cosW * cosI;
        const Qy = -sinO * sinW + cosO * cosW * cosI;
        const Qz = cosW * sinI;

        let xOrb, yOrb;
        const days = simDays || 0;

        if (e < 0.99999) {
            // Elliptical orbit
            const a = k.aMeters;
            const n = k.meanMotionRadPerDay !== undefined
                ? k.meanMotionRadPerDay
                : (k.periodDays ? (Math.PI * 2) / k.periodDays : 0);
            let M = (k.M0Deg || 0) * DEG2RAD + n * days;
            M = ((M % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);

            // Newton-Raphson solver for Kepler's equation M = E - e*sin(E)
            let E = e > 0.8 ? Math.PI : M + e * Math.sin(M);
            for (let it = 0; it < 7; it++) {
                const f = E - e * Math.sin(E) - M;
                const fp = 1 - e * Math.cos(E);
                const dE = f / fp;
                E -= dE;
                if (Math.abs(dE) < 1e-12) break;
            }
            xOrb = a * (Math.cos(E) - e);
            yOrb = a * Math.sqrt(Math.max(0, 1 - e * e)) * Math.sin(E);
        } else {
            // Hyperbolic trajectory (e > 1: interstellar objects 1I, 2I, 3I, or hyperbolic comets)
            // aMeters is positive magnitude |a|; q = |a| * (e - 1)
            const aMag = Math.abs(k.aMeters);
            const n = k.meanMotionRadPerDay || (0.01720209895 / Math.pow(aMag / AU_METERS, 1.5));
            const M = (k.M0Deg || 0) * DEG2RAD + n * days;

            // Solve M = e * sinh(H) - H
            let H = Math.asinh(M / Math.max(e, 1.0001));
            for (let it = 0; it < 8; it++) {
                const sH = Math.sinh(H);
                const cH = Math.cosh(H);
                const f = e * sH - H - M;
                const fp = e * cH - 1;
                const dH = f / fp;
                H -= dH;
                if (Math.abs(dH) < 1e-12) break;
            }
            xOrb = aMag * (e - Math.cosh(H));
            yOrb = aMag * Math.sqrt(Math.max(0, e * e - 1)) * Math.sinh(H);
        }

        // Ecliptic (xe, ye, ze) -> Three.js Y-up (X = xe, Y = ze, Z = -ye)
        const xe = Px * xOrb + Qx * yOrb;
        const ye = Py * xOrb + Qy * yOrb;
        const ze = Pz * xOrb + Qz * yOrb;
        return { x: xe, y: ze, z: -ye };
    }

    /**
     * Evaluates a linear/ballistic escape trajectory (e.g., Voyager 1/2, Pioneer, 1957 Manhole Cover).
     */
    function evalEscapeMeters(esc, simDays) {
        const dtSec = (simDays || 0) * 86400;
        const r = esc.distanceMetersEpoch + (esc.speedMS || 0) * dtSec;
        return {
            x: esc.dir.x * r,
            y: esc.dir.y * r,
            z: esc.dir.z * r
        };
    }

    /**
     * Samples 3D unit-free Float64 points (in meters relative to parent) along an orbit
     * for rendering crisp elliptical, inclined, hyperbolic, or escape trajectories.
     */
    function sampleOrbitPointsMeters(orb, segments) {
        segments = segments || 160;
        const pts = [];
        if (!orb) return pts;

        if (orb.kepler) {
            const k = orb.kepler;
            const e = k.e || 0;
            const inc = (k.incDeg || 0) * DEG2RAD;
            const node = (k.nodeDeg || 0) * DEG2RAD;
            const omega = (k.omegaDeg || 0) * DEG2RAD;

            const cosO = Math.cos(node), sinO = Math.sin(node);
            const cosI = Math.cos(inc), sinI = Math.sin(inc);
            const cosW = Math.cos(omega), sinW = Math.sin(omega);

            const Px = cosO * cosW - sinO * sinW * cosI;
            const Py = sinO * cosW + cosO * sinW * cosI;
            const Pz = sinW * sinI;
            const Qx = -cosO * sinW - sinO * cosW * cosI;
            const Qy = -sinO * sinW + cosO * cosW * cosI;
            const Qz = cosW * sinI;

            if (e < 0.99999) {
                const a = k.aMeters;
                const b = a * Math.sqrt(Math.max(0, 1 - e * e));
                for (let i = 0; i <= segments; i++) {
                    const E = (i / segments) * Math.PI * 2;
                    const xOrb = a * (Math.cos(E) - e);
                    const yOrb = b * Math.sin(E);
                    pts.push({
                        x: Px * xOrb + Qx * yOrb,
                        y: Pz * xOrb + Qz * yOrb,
                        z: -(Py * xOrb + Qy * yOrb)
                    });
                }
            } else {
                const aMag = Math.abs(k.aMeters);
                const bMag = aMag * Math.sqrt(Math.max(0, e * e - 1));
                const hMax = k.sampleHMax || 3.4;
                for (let i = 0; i <= segments; i++) {
                    const H = -hMax + (i / segments) * (hMax * 2);
                    const xOrb = aMag * (e - Math.cosh(H));
                    const yOrb = bMag * Math.sinh(H);
                    pts.push({
                        x: Px * xOrb + Qx * yOrb,
                        y: Pz * xOrb + Qz * yOrb,
                        z: -(Py * xOrb + Qy * yOrb)
                    });
                }
            }
            return pts;
        }

        if (orb.escape) {
            const esc = orb.escape;
            const rStart = esc.originMeters !== undefined ? esc.originMeters : AU_METERS;
            const rEnd = esc.distanceMetersEpoch * 1.15;
            const steps = Math.min(segments, 48);
            for (let i = 0; i <= steps; i++) {
                const f = i / steps;
                const r = rStart + (rEnd - rStart) * f;
                pts.push({
                    x: esc.dir.x * r,
                    y: esc.dir.y * r,
                    z: esc.dir.z * r
                });
            }
            return pts;
        }

        // Legacy circular/tilted orbit
        const cosX = Math.cos(orb.tiltX || 0);
        const sinX = Math.sin(orb.tiltX || 0);
        const cosZ = Math.cos(orb.tiltZ || 0);
        const sinZ = Math.sin(orb.tiltZ || 0);
        for (let i = 0; i <= segments; i++) {
            const angle = (i / segments) * Math.PI * 2;
            const cx = Math.cos(angle) * orb.radius;
            const cz = Math.sin(angle) * orb.radius;
            const y1 = -cz * sinX;
            const z1 = cz * cosX;
            pts.push({
                x: cx * cosZ - y1 * sinZ,
                y: cx * sinZ + y1 * cosZ,
                z: z1
            });
        }
        return pts;
    }

    /**
     * Computes an object's current Float64 position in meters relative to its parent.
     *  - `simTime`: scenic seconds (used for electrons, quarks, preons, and circular scenic orbits)
     *  - `simDays`: astronomical days elapsed since Dec 11, 2026 epoch (used for Kepler & escape orbits)
     */
    function getLocalPositionMeters(obj, simTime, simDays) {
        if (!obj) return { x: 0, y: 0, z: 0 };
        if (!obj.orbit) {
            const o = obj.localOffset || { x: 0, y: 0, z: 0 };
            return { x: o.x, y: o.y, z: o.z };
        }
        const orb = obj.orbit;
        if (orb.kepler) {
            return evalKeplerOrbitMeters(orb.kepler, simDays || 0);
        }
        if (orb.escape) {
            return evalEscapeMeters(orb.escape, simDays || 0);
        }

        const angle = orb.phase + (simTime || 0) * orb.speed;
        const cx = Math.cos(angle) * orb.radius;
        const cz = Math.sin(angle) * orb.radius;
        const bob = orb.bobAmp ? Math.sin((simTime || 0) * orb.bobSpeed + orb.phase * 1.7) * orb.bobAmp : 0;

        // 3D orbital plane tilt (X then Z)
        const cosX = Math.cos(orb.tiltX || 0);
        const sinX = Math.sin(orb.tiltX || 0);
        const y1 = bob * cosX - cz * sinX;
        const z1 = bob * sinX + cz * cosX;

        const cosZ = Math.cos(orb.tiltZ || 0);
        const sinZ = Math.sin(orb.tiltZ || 0);
        const x2 = cx * cosZ - y1 * sinZ;
        const y2 = cx * sinZ + y1 * cosZ;

        return { x: x2, y: y2, z: z1 };
    }

    // =========================================================================
    // OVERFLOW-PROOF FLOATING-EXPONENT 3D SCALE VECTOR ENGINE
    // Supports arbitrary logScale (-500 to +5000+) with ZERO Float64 overflow!
    // A scale vector `{ x, y, z, refLog }` represents `(x, y, z) * 10^refLog`.
    // =========================================================================
    function getObjectLogRadius(obj) {
        if (!obj) return 0;
        if (typeof obj.logRadius === 'number' && isFinite(obj.logRadius)) return obj.logRadius;
        return Math.log10(Math.max(1e-60, obj.radiusMeters || 1));
    }

    function getObjectLogAura(obj) {
        if (!obj) return 0;
        if (typeof obj.logRadius === 'number' && isFinite(obj.logRadius)) return obj.logRadius + 0.162;
        const r = obj.auraRadiusMeters || ((obj.radiusMeters || 1) * 2.5);
        return Math.log10(Math.max(1e-60, r));
    }

    function vecZero() {
        return { x: 0, y: 0, z: 0, refLog: 0 };
    }

    function isVecZero(v) {
        return !v || (v.x === 0 && v.y === 0 && v.z === 0);
    }

    function vecNorm(x, y, z, refLog) {
        if (!isFinite(x) || !isFinite(y) || !isFinite(z) || !isFinite(refLog)) {
            return vecZero();
        }
        let m = Math.max(Math.abs(x), Math.abs(y), Math.abs(z));
        if (m === 0) return vecZero();
        let extraLog = 0;
        if (m < 1e-150) {
            x *= 1e200; y *= 1e200; z *= 1e200;
            extraLog -= 200;
            m = Math.max(Math.abs(x), Math.abs(y), Math.abs(z));
        } else if (m > 1e150) {
            x *= 1e-200; y *= 1e-200; z *= 1e-200;
            extraLog += 200;
            m = Math.max(Math.abs(x), Math.abs(y), Math.abs(z));
        }
        if (m === 0) return vecZero();
        const shift = Math.log10(m);
        const inv = 1 / m;
        return {
            x: x * inv,
            y: y * inv,
            z: z * inv,
            refLog: refLog + extraLog + shift
        };
    }

    function vecClone(v) {
        if (isVecZero(v)) return vecZero();
        return { x: v.x, y: v.y, z: v.z, refLog: v.refLog };
    }

    function vecFromMeters(mVec) {
        if (!mVec) return vecZero();
        return vecNorm(mVec.x || 0, mVec.y || 0, mVec.z || 0, 0);
    }

    function vecFromUnits(ux, uy, uz, logScale) {
        return vecNorm(ux, uy, uz, logScale);
    }

    function vecNeg(v) {
        if (isVecZero(v)) return vecZero();
        return { x: -v.x, y: -v.y, z: -v.z, refLog: v.refLog };
    }

    function vecScale(v, scalar) {
        if (isVecZero(v) || !scalar) return vecZero();
        return vecNorm(v.x * scalar, v.y * scalar, v.z * scalar, v.refLog);
    }

    function vecAdd(a, b) {
        if (isVecZero(a)) return vecClone(b);
        if (isVecZero(b)) return vecClone(a);
        const hi = a.refLog >= b.refLog ? a : b;
        const lo = a.refLog >= b.refLog ? b : a;
        const diff = lo.refLog - hi.refLog;
        if (diff < -22) {
            return vecClone(hi);
        }
        const f = Math.pow(10, diff);
        return vecNorm(hi.x + lo.x * f, hi.y + lo.y * f, hi.z + lo.z * f, hi.refLog);
    }

    function vecSub(a, b) {
        return vecAdd(a, vecNeg(b));
    }

    function vecLerp(a, b, t) {
        if (t <= 0) return vecClone(a);
        if (t >= 1) return vecClone(b);
        return vecAdd(vecScale(a, 1 - t), vecScale(b, t));
    }

    function vecLogMag(v) {
        if (isVecZero(v)) return -Infinity;
        return v.refLog + Math.log10(Math.hypot(v.x, v.y, v.z));
    }

    function vecToUnits(v, logScale, maxLogDelta) {
        if (isVecZero(v)) return { x: 0, y: 0, z: 0 };
        const dLog = v.refLog - logScale;
        if (dLog < -32) return { x: 0, y: 0, z: 0 };
        const cap = maxLogDelta !== undefined ? maxLogDelta : 9.5;
        const mul = Math.pow(10, dLog > cap ? cap : dLog);
        return { x: v.x * mul, y: v.y * mul, z: v.z * mul };
    }

    function sampleScaleOrbitUnitPoints(so, segments) {
        segments = segments || 160;
        const pts = [];
        if (!so) return pts;
        const cosX = Math.cos(so.tiltX || 0);
        const sinX = Math.sin(so.tiltX || 0);
        const cosZ = Math.cos(so.tiltZ || 0);
        const sinZ = Math.sin(so.tiltZ || 0);
        for (let i = 0; i <= segments; i++) {
            const angle = (i / segments) * Math.PI * 2;
            const cx = Math.cos(angle);
            const cz = Math.sin(angle);
            const y1 = -cz * sinX;
            const z1 = cz * cosX;
            pts.push({
                x: cx * cosZ - y1 * sinZ,
                y: cx * sinZ + y1 * cosZ,
                z: z1
            });
        }
        return pts;
    }

    function getLocalPositionVec(obj, simTime, simDays) {
        if (!obj) return vecZero();
        if (obj.scaleOrbit) {
            const so = obj.scaleOrbit;
            const angle = (so.phase || 0) + (simTime || 0) * (so.speed || 0.05);
            const cx = Math.cos(angle);
            const cz = Math.sin(angle);
            const cosX = Math.cos(so.tiltX || 0);
            const sinX = Math.sin(so.tiltX || 0);
            const y1 = -cz * sinX;
            const z1 = cz * cosX;
            const cosZ = Math.cos(so.tiltZ || 0);
            const sinZ = Math.sin(so.tiltZ || 0);
            return vecNorm(
                cx * cosZ - y1 * sinZ,
                cx * sinZ + y1 * cosZ,
                z1,
                so.logRadius
            );
        }
        if (obj.scaleOffset) {
            const sf = obj.scaleOffset;
            return vecNorm(sf.ux || 0, sf.uy || 0, sf.uz || 0, sf.logDist);
        }
        return vecFromMeters(getLocalPositionMeters(obj, simTime, simDays));
    }

    function getRelativePositionVec(fromId, toId, simTime, simDays) {
        if (fromId === toId) return vecZero();
        const fromChain = getAncestors(fromId, true);
        const toChain = getAncestors(toId, true);
        if (!fromChain.length || !toChain.length) return vecZero();

        let common = 0;
        while (
            common < fromChain.length &&
            common < toChain.length &&
            fromChain[common].id === toChain[common].id
        ) {
            common++;
        }

        let acc = vecZero();
        for (let i = common; i < toChain.length; i++) {
            acc = vecAdd(acc, getLocalPositionVec(toChain[i], simTime, simDays));
        }
        for (let i = common; i < fromChain.length; i++) {
            acc = vecSub(acc, getLocalPositionVec(fromChain[i], simTime, simDays));
        }
        return acc;
    }

    /**
     * Overflow-proof O(N) anchor-rooted position solver across [-55, +415] logScale:
     * writes camera-space scene units (`1 unit = 10^logScale`) into `outUnitsMap[id]`.
     */
    function computeAllPositionsInUnits(anchorId, pivotVec, simTime, logScale, outUnitsMap, simDays, outVecMap) {
        const chain = getAncestors(anchorId, true);
        if (!chain.length) return outUnitsMap;
        const vecMap = outVecMap || Object.create(null);
        const visited = Object.create(null);

        const anchorNode = chain[chain.length - 1];
        vecMap[anchorNode.id] = vecNeg(pivotVec);
        outUnitsMap[anchorNode.id] = vecToUnits(vecMap[anchorNode.id], logScale, 9.5);
        visited[anchorNode.id] = true;

        // Walk UP from anchor to root
        for (let i = chain.length - 1; i > 0; i--) {
            const child = chain[i];
            const parent = chain[i - 1];
            const cVec = vecMap[child.id];
            const cLocal = getLocalPositionVec(child, simTime, simDays);
            const pVec = vecSub(cVec, cLocal);
            vecMap[parent.id] = pVec;
            outUnitsMap[parent.id] = vecToUnits(pVec, logScale, 9.5);
            visited[parent.id] = true;
        }

        // Propagate DOWN from root to all unvisited subtrees
        function fillDown(parentId) {
            const pVec = vecMap[parentId];
            const kids = CHILDREN_BY_ID[parentId] || [];
            for (let i = 0; i < kids.length; i++) {
                const kid = kids[i];
                if (!visited[kid.id]) {
                    const kLocal = getLocalPositionVec(kid, simTime, simDays);
                    const kVec = vecAdd(pVec, kLocal);
                    vecMap[kid.id] = kVec;
                    outUnitsMap[kid.id] = vecToUnits(kVec, logScale, 9.5);
                    visited[kid.id] = true;
                }
                if (CHILDREN_BY_ID[kid.id] && CHILDREN_BY_ID[kid.id].length > 0) {
                    fillDown(kid.id);
                }
            }
        }
        fillDown(chain[0].id);
        return outUnitsMap;
    }

    /**
     * Exact Float64 vector in meters from `fromId` to `toId` via their lowest common ancestor.
     */
    function getRelativePositionMeters(fromId, toId, simTime, simDays) {
        if (fromId === toId) return { x: 0, y: 0, z: 0 };

        const fromChain = getAncestors(fromId);
        const toChain = getAncestors(toId);
        if (!fromChain.length || !toChain.length) return { x: 0, y: 0, z: 0 };

        let common = 0;
        while (
            common < fromChain.length &&
            common < toChain.length &&
            fromChain[common].id === toChain[common].id
        ) {
            common++;
        }

        let rx = 0, ry = 0, rz = 0;
        for (let i = common; i < toChain.length; i++) {
            const p = getLocalPositionMeters(toChain[i], simTime, simDays);
            rx += p.x;
            ry += p.y;
            rz += p.z;
        }
        for (let i = common; i < fromChain.length; i++) {
            const p = getLocalPositionMeters(fromChain[i], simTime, simDays);
            rx -= p.x;
            ry -= p.y;
            rz -= p.z;
        }
        return { x: rx, y: ry, z: rz };
    }

    /**
     * Fast O(N) anchor-rooted Float64 position solver for all objects in the tree:
     * preserves full 16-digit Float64 precision near `anchorId` across 36+ orders of magnitude!
     */
    function computeAllPositionsFromAnchor(anchorId, pivotOffsetMeters, simTime, outMap, simDays) {
        const chain = getAncestors(anchorId);
        if (!chain.length) return outMap;
        const visited = Object.create(null);

        // Start at anchor with exact -pivotOffset
        const anchorNode = chain[chain.length - 1];
        outMap[anchorNode.id] = {
            x: -pivotOffsetMeters.x,
            y: -pivotOffsetMeters.y,
            z: -pivotOffsetMeters.z
        };
        visited[anchorNode.id] = true;

        // Walk UP from anchor to root
        for (let i = chain.length - 1; i > 0; i--) {
            const child = chain[i];
            const parent = chain[i - 1];
            const cPos = outMap[child.id];
            const cLocal = getLocalPositionMeters(child, simTime, simDays);
            outMap[parent.id] = {
                x: cPos.x - cLocal.x,
                y: cPos.y - cLocal.y,
                z: cPos.z - cLocal.z
            };
            visited[parent.id] = true;
        }

        // Propagate DOWN from root to all unvisited subtrees
        function fillDown(parentId) {
            const pPos = outMap[parentId];
            const kids = CHILDREN_BY_ID[parentId] || [];
            for (let i = 0; i < kids.length; i++) {
                const kid = kids[i];
                if (!visited[kid.id]) {
                    const kLocal = getLocalPositionMeters(kid, simTime, simDays);
                    outMap[kid.id] = {
                        x: pPos.x + kLocal.x,
                        y: pPos.y + kLocal.y,
                        z: pPos.z + kLocal.z
                    };
                    visited[kid.id] = true;
                }
                fillDown(kid.id);
            }
        }
        fillDown(chain[0].id);
        return outMap;
    }

    const SI_UNITS = [
        { exp: -24, suffix: 'ym' },
        { exp: -21, suffix: 'zm' },
        { exp: -18, suffix: 'am' },
        { exp: -15, suffix: 'fm' },
        { exp: -12, suffix: 'pm' },
        { exp: -9,  suffix: 'nm' },
        { exp: -6,  suffix: 'µm' },
        { exp: -3,  suffix: 'mm' },
        { exp: 0,   suffix: 'm'  },
        { exp: 3,   suffix: 'km' }
    ];

    function formatDistance(meters) {
        const abs = Math.abs(meters);
        if (!isFinite(abs) || abs === 0) return '0 m';
        if (abs >= LY_METERS * 1e9) {
            const gly = meters / (LY_METERS * 1e9);
            return (Math.abs(gly) >= 100 ? gly.toFixed(0) : (Math.abs(gly) >= 10 ? gly.toFixed(1) : gly.toFixed(2))) + ' Gly';
        }
        if (abs >= LY_METERS * 1e6) {
            const mly = meters / (LY_METERS * 1e6);
            return (Math.abs(mly) >= 100 ? mly.toFixed(0) : (Math.abs(mly) >= 10 ? mly.toFixed(1) : mly.toFixed(2))) + ' Mly';
        }
        if (abs >= LY_METERS * 1e3) {
            const kly = meters / (LY_METERS * 1e3);
            return (Math.abs(kly) >= 100 ? kly.toFixed(0) : (Math.abs(kly) >= 10 ? kly.toFixed(1) : kly.toFixed(2))) + ' kly';
        }
        if (abs >= LY_METERS * 0.25) {
            const ly = meters / LY_METERS;
            return (Math.abs(ly) >= 100 ? ly.toFixed(0) : (Math.abs(ly) >= 10 ? ly.toFixed(1) : ly.toFixed(2))) + ' ly';
        }
        if (abs >= AU_METERS * 0.2) {
            const au = meters / AU_METERS;
            if (Math.abs(au) >= 1000) return Math.round(au).toLocaleString('en-US') + ' AU';
            if (Math.abs(au) >= 100) return au.toFixed(0) + ' AU';
            if (Math.abs(au) >= 10) return au.toFixed(1) + ' AU';
            return au.toFixed(2) + ' AU';
        }
        if (abs >= 1e9) {
            const mkm = meters / 1e9;
            return (Math.abs(mkm) >= 100 ? mkm.toFixed(0) : mkm.toFixed(1)) + 'M km';
        }
        const log10 = Math.floor(Math.log10(abs));
        let chosen = SI_UNITS[0];
        for (let i = 0; i < SI_UNITS.length; i++) {
            if (log10 >= SI_UNITS[i].exp) {
                chosen = SI_UNITS[i];
            }
        }
        const scaled = meters / Math.pow(10, chosen.exp);
        let numStr;
        if (Math.abs(scaled) >= 1000) numStr = Math.round(scaled).toLocaleString('en-US');
        else if (Math.abs(scaled) >= 100) numStr = scaled.toFixed(0);
        else if (Math.abs(scaled) >= 10) numStr = scaled.toFixed(1);
        else numStr = scaled.toFixed(2);
        return numStr + ' ' + chosen.suffix;
    }

    const NAMED_ILLIONS = [
        { exp: 100, name: 'Googol' },
        { exp: 63,  name: 'Vigintillion' },
        { exp: 60,  name: 'Novemdecillion' },
        { exp: 57,  name: 'Octodecillion' },
        { exp: 54,  name: 'Septendecillion' },
        { exp: 51,  name: 'Sedecillion' },
        { exp: 48,  name: 'Quindecillion' },
        { exp: 45,  name: 'Quattuordecillion' },
        { exp: 42,  name: 'Tredecillion' },
        { exp: 39,  name: 'Duodecillion' },
        { exp: 36,  name: 'Undecillion' },
        { exp: 33,  name: 'Decillion' },
        { exp: 30,  name: 'Nonillion' },
        { exp: 27,  name: 'Octillion' },
        { exp: 24,  name: 'Septillion' },
        { exp: 21,  name: 'Sextillion' },
        { exp: 18,  name: 'Quintillion' },
        { exp: 15,  name: 'Quadrillion' },
        { exp: 12,  name: 'Trillion' }
    ];
    const LOG10_LY_M = Math.log10(LY_METERS);
    const SUP_MAP = {
        '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³',
        '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹'
    };
    function toSup(n) {
        return String(n).split('').map(function (c) { return SUP_MAP[c] || c; }).join('');
    }

    function formatLogDistance(logScale) {
        if (!isFinite(logScale)) return '0 m';
        if (logScale < -47.0) {
            return 'Class -1 Negative / Sub-Zero Scale';
        }
        if (logScale < -25.0) {
            const plLog = logScale - (-34.79149);
            if (plLog >= -2.5 && plLog <= 4.5) {
                const pl = Math.pow(10, plLog);
                return (pl >= 100 ? pl.toFixed(0) : (pl >= 10 ? pl.toFixed(1) : pl.toFixed(2))) + ' Planck lengths';
            }
            const exp = Math.floor(logScale);
            const mant = Math.pow(10, logScale - exp).toFixed(1);
            return mant + ' × 10' + toSup(exp) + ' m';
        }
        if (logScale <= 26.85) {
            return formatDistance(Math.pow(10, logScale));
        }
        if (logScale <= 120.0) {
            const lyLog = logScale - LOG10_LY_M;
            const exp = Math.floor(lyLog);
            for (let i = 0; i < NAMED_ILLIONS.length; i++) {
                const il = NAMED_ILLIONS[i];
                if (exp >= il.exp && exp < il.exp + 3) {
                    const v = Math.pow(10, lyLog - il.exp);
                    return (v >= 100 ? v.toFixed(0) : (v >= 10 ? v.toFixed(1) : v.toFixed(2))) + ' ' + il.name + ' ly';
                }
            }
            const mant = Math.pow(10, lyLog - exp).toFixed(1);
            return mant + ' × 10' + toSup(exp) + ' ly';
        }
        if (logScale < 193.5) {
            // Inverse of double-log scale compression up to Googolplex (10^(10^100) ly)
            const logEx = Math.pow(10, (logScale - 120.0) / 36.0) - 1.0;
            const excess = 8.0 * (Math.pow(10, logEx) - 1.0);
            const lyLog = 120.0 + excess - LOG10_LY_M;
            if (lyLog < 1e6) {
                return '10^' + Math.round(lyLog).toLocaleString('en-US') + ' ly';
            }
            const logLogLy = Math.log10(lyLog);
            if (Math.abs(logLogLy - 100) < 2.2) return 'Googolplex Scale (10^10^100 ly)';
            return '10^(10^' + logLogLy.toFixed(1) + ') ly';
        }
        if (logScale < 211.5) return 'Power-Tower Archverse (10^10^10^n ly)';
        if (logScale < 219.5) return 'Tetration / Pentation Scale (10↑↑n ly)';
        if (logScale < 226.0) return 'Graham’s Number Scale (G₆₄ ly)';
        if (logScale < 233.0) return 'TREE(n) Combinatorial Scale';
        if (logScale < 238.0) return 'Busy Beaver Σ(n) Scale';
        if (logScale < 244.0) return 'Rayo(n) First-Order Set Scale';
        if (logScale < 252.0) return '∞ ly (Limit of Finite Verses)';
        if (logScale < 257.5) return 'Omniversal Scale (ω Light-Years)';
        if (logScale < 266.0) return 'The Outside Scale (Finite × ω ly)';
        if (logScale < 268.5) return 'Exponential-Omega Scale (10^ω ly)';
        if (logScale < 277.0) return 'The Barrel Scale (Uncomputable × Outside)';
        if (logScale < 284.5) return 'Polynomial-Omega Scale (ω^k ly)';
        if (logScale < 288.0) return 'The Box Scale (ω^ω Light-Years)';
        if (logScale < 341.0) {
            const expN = Math.max(1, Math.round(4.5 * (Math.pow(10, (logScale - 286.0) / 13.5) - 1.0)));
            return 'Boxial Hierarchy (ω^ω × 10^' + expN.toLocaleString('en-US') + ' ly)';
        }
        if (logScale < 347.0) return 'Tetrated-Omega Scale (ω^(ω^ω) ly)';
        if (logScale < 350.8) return 'Arrasverse Influence Scale (ω^ω^ω^ω ly)';
        if (logScale < 356.5) return 'Epsilon-Zero Scale (ε₀ • The True Box)';
        if (logScale < 367.0) return 'Feferman–Schütte Scale (Γ₀ • Final/Uber Box)';
        if (logScale < 375.5) return 'Uncountable Cardinal Scale (ℵ₁ .. ℵ_ω ly)';
        if (logScale < 381.5) return 'Inaccessible Cardinal Scale';
        if (logScale < 388.5) return 'Mahlo Cardinal Scale (The Clock)';
        return 'Absolute Infinity Horizon (Ω+ • The Other World)';
    }

    function formatScalePower(logScale) {
        if (!isFinite(logScale)) return '1.0 × 10⁰ m';
        if (logScale < -47.0) {
            return '−0 / −ω Scale';
        }
        if (logScale <= 120.0) {
            const exp = Math.floor(logScale);
            const mantissa = Math.pow(10, logScale - exp).toFixed(1);
            return mantissa + ' × 10' + toSup(exp) + ' m';
        }
        if (logScale < 193.5) {
            const logEx = Math.pow(10, (logScale - 120.0) / 36.0) - 1.0;
            const excess = 8.0 * (Math.pow(10, logEx) - 1.0);
            const lyLog = 120.0 + excess - LOG10_LY_M;
            if (lyLog < 1e5) {
                return '10^' + Math.round(lyLog).toLocaleString('en-US') + ' ly';
            }
            return '10^(10^' + Math.log10(lyLog).toFixed(1) + ') ly';
        }
        if (logScale < 211.5) {
            const top = Math.max(2, Math.round(2 + (logScale - 194.0) / 3.2));
            return '10^10^10^' + top + ' ly';
        }
        if (logScale < 219.5) {
            const tet = Math.max(4, Math.round(4 + (logScale - 211.5) * 3.0));
            return '10 ↑↑ ' + tet + ' ly';
        }
        if (logScale < 226.0) return 'G₆₄ ly';
        if (logScale < 233.0) return 'TREE(30) ly';
        if (logScale < 238.0) return 'Σ(n) ly';
        if (logScale < 244.0) return 'Rayo(n) ly';
        if (logScale < 252.0) return '∞ ly';
        if (logScale < 257.5) return 'ω ly';
        if (logScale < 266.0) {
            const ml = Math.max(1, Math.round((Math.pow(10, (logScale - 256.0) / 2.7) - 1.0) / 1.2));
            return (ml <= 6 ? Math.round(Math.pow(10, ml)).toLocaleString('en-US') : ('10' + toSup(ml))) + ' · ω ly';
        }
        if (logScale < 268.5) return '10^ω ly';
        if (logScale < 277.0) return 'ω · ω ly';
        if (logScale < 284.5) {
            const k = Math.max(2, Math.min(9, Math.round(2 + (logScale - 278.0) / 0.9)));
            return 'ω' + toSup(k) + ' ly';
        }
        if (logScale < 288.0) return 'ω^ω ly';
        if (logScale < 341.0) {
            const expN = Math.max(1, Math.round(4.5 * (Math.pow(10, (logScale - 286.0) / 13.5) - 1.0)));
            return 'ω^ω · 10^' + expN.toLocaleString('en-US') + ' ly';
        }
        if (logScale < 347.0) return 'ω^(ω^ω) ly';
        if (logScale < 350.8) return 'ω^(ω^(ω^ω)) ly';
        if (logScale < 356.5) return 'ε₀ ly';
        if (logScale < 367.0) return 'Γ₀ ly';
        if (logScale < 375.5) return 'ℵ₁ .. ℵ_ω ly';
        if (logScale < 381.5) return 'Inaccessible ly';
        if (logScale < 388.5) return 'Mahlo ly';
        return 'Ω+ ly';
    }

    global.MOE_CATALOG = {
        AU_METERS: AU_METERS,
        LY_METERS: LY_METERS,
        PC_METERS: PC_METERS,
        EPOCH_JD: EPOCH_JD_2026_12_11,
        DAYS_SINCE_J2000: DAYS_SINCE_J2000,
        OBJECTS: OBJECTS,
        SCALE_MARKS: SCALE_MARKS,
        COVALENT_BONDS: COVALENT_BONDS,
        MIN_LOG_SCALE: REAL_MIN_LOG_SCALE,
        MAX_LOG_SCALE: REAL_MAX_LOG_SCALE,
        REAL_MIN_LOG_SCALE: REAL_MIN_LOG_SCALE,
        REAL_MAX_LOG_SCALE: REAL_MAX_LOG_SCALE,
        registerObject: registerObject,
        registerObjects: registerObjects,
        registerAllDimensionsHierarchy: registerAllDimensionsHierarchy,
        removeObject: removeObject,
        rebuildIndex: rebuildIndex,
        getObject: getObject,
        getChildren: getChildren,
        getVisibleChildren: getVisibleChildren,
        getVisibleObjects: getVisibleObjects,
        getScaleMarks: getScaleMarks,
        getSpineChildId: getSpineChildId,
        isObjectVisible: isObjectVisible,
        getShowHypotheticals: getShowHypotheticals,
        setShowHypotheticals: setShowHypotheticals,
        onHypotheticalsChange: onHypotheticalsChange,
        getAncestors: getAncestors,
        getObjectLogRadius: getObjectLogRadius,
        getObjectLogAura: getObjectLogAura,
        vecZero: vecZero,
        isVecZero: isVecZero,
        vecNorm: vecNorm,
        vecClone: vecClone,
        vecFromMeters: vecFromMeters,
        vecFromUnits: vecFromUnits,
        vecNeg: vecNeg,
        vecScale: vecScale,
        vecAdd: vecAdd,
        vecSub: vecSub,
        vecLerp: vecLerp,
        vecLogMag: vecLogMag,
        vecToUnits: vecToUnits,
        sampleScaleOrbitUnitPoints: sampleScaleOrbitUnitPoints,
        getLocalPositionVec: getLocalPositionVec,
        getRelativePositionVec: getRelativePositionVec,
        computeAllPositionsInUnits: computeAllPositionsInUnits,
        evalKeplerOrbitMeters: evalKeplerOrbitMeters,
        sampleOrbitPointsMeters: sampleOrbitPointsMeters,
        getLocalPositionMeters: getLocalPositionMeters,
        getRelativePositionMeters: getRelativePositionMeters,
        computeAllPositionsFromAnchor: computeAllPositionsFromAnchor,
        formatDistance: formatDistance,
        formatLogDistance: formatLogDistance,
        formatScalePower: formatScalePower
    };
})(window);
