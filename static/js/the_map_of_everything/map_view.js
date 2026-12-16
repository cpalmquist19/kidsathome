/**
 * The Map of Everything — Dynamic Hierarchical 3D Atlas Map
 *
 * Displays any branch of the 249-object H2O hierarchy in a clean, rotatable
 * 3D constellation without label clutter. Everything is unlocked immediately:
 *  - Click any 3D object (or its label) to jump straight into its 3D Space.
 *  - Click a container's drill-down icon (or the Map Focus bar) to expand that
 *    atom, nucleus, nucleon, or quark right on the 3D Map.
 */
(function (global) {
    'use strict';

    const CAT = global.MOE_CATALOG;
    const SHADERS = global.MOE_SHADERS;
    const TEX = global.MOE_TEXTURES;

    function clamp(v, lo, hi) {
        return v < lo ? lo : v > hi ? hi : v;
    }

    function createMapView(canvas, labelLayer, callbacks) {
        const scene = new THREE.Scene();
        scene.background = new THREE.Color(0x050916);

        const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 600);
        scene.add(buildMapStarfield());

        // Dynamic container rebuilt whenever the Map Focus branch changes
        const contentGroup = new THREE.Group();
        scene.add(contentGroup);

        const sphereGeo = new THREE.SphereGeometry(1, 32, 24);
        const manholeGeo = SHADERS.createManholeCoverGeometry();
        const hitGeo = new THREE.SphereGeometry(1, 12, 10);
        const hitMat = new THREE.MeshBasicMaterial({ visible: false });

        let mapNodes = [];
        let hitMeshes = [];
        let shaderMaterials = [];
        let tierLabels = [];

        const state = {
            active: true,
            focusId: 'earth',
            selectedId: 'earth',
            hoveredId: null,
            yaw: 0.45,
            pitch: 0.28,
            targetYaw: 0.45,
            targetPitch: 0.28,
            dist: 24.5,
            targetDist: 24.5,
            target: new THREE.Vector3(0, 0.2, 0),
            userInteracted: false
        };

        function clearContent() {
            // Remove dynamic labels from DOM
            mapNodes.forEach(function (n) {
                if (n.labelEl && n.labelEl.parentNode) n.labelEl.parentNode.removeChild(n.labelEl);
            });
            tierLabels.forEach(function (tl) {
                if (tl.el && tl.el.parentNode) tl.el.parentNode.removeChild(tl.el);
            });
            // Dispose dynamic geometries/materials inside contentGroup
            contentGroup.traverse(function (child) {
                if (child.geometry && child.geometry !== sphereGeo && child.geometry !== hitGeo) {
                    child.geometry.dispose();
                }
                if (child.material && child.material !== hitMat) {
                    if (Array.isArray(child.material)) child.material.forEach(function (m) { m.dispose(); });
                    else child.material.dispose();
                }
            });
            while (contentGroup.children.length > 0) {
                contentGroup.remove(contentGroup.children[0]);
            }
            mapNodes = [];
            hitMeshes = [];
            shaderMaterials = [];
            tierLabels = [];
        }

        function addTierRing(y, radius, colorHex, title, subtitle) {
            const g = new THREE.Group();
            g.position.y = y;
            g.add(SHADERS.createRingLine(radius, colorHex, 0.26, 96));
            g.add(SHADERS.createRingLine(radius * 1.12, 0xfbbf24, 0.11, 96));
            contentGroup.add(g);

            const el = document.createElement('div');
            el.className = 'map-tier-badge';
            el.innerHTML = '<strong>' + title + '</strong><span>' + subtitle + '</span>';
            el.style.display = 'none';
            labelLayer.appendChild(el);
            tierLabels.push({ y: y, radius: radius * 1.15, el: el });
        }

        function addArc(pA, pB, colorHex, opacity, lift) {
            const mid = new THREE.Vector3().addVectors(pA, pB).multiplyScalar(0.5);
            mid.y += lift !== undefined ? lift : 0.6;
            const curve = new THREE.QuadraticBezierCurve3(pA, mid, pB);
            const geo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(28));
            const mat = new THREE.LineBasicMaterial({
                color: colorHex, transparent: true, opacity: opacity || 0.42, depthWrite: false
            });
            contentGroup.add(new THREE.Line(geo, mat));
        }

        function addLine(pA, pB, colorHex, opacity) {
            const geo = new THREE.BufferGeometry().setFromPoints([pA, pB]);
            const mat = new THREE.LineBasicMaterial({
                color: colorHex, transparent: true, opacity: opacity || 0.3, depthWrite: false
            });
            contentGroup.add(new THREE.Line(geo, mat));
        }

        function addMapNode(obj, pos, mapRadius, orbitSpec, idx) {
            const root = new THREE.Group();
            root.position.copy(pos);
            contentGroup.add(root);

            let mat;
            let geo = sphereGeo;
            let customNodeMesh = null;
            let plumeMesh = null;
            if (obj.kind === 'star') {
                const starPal = SHADERS.deriveStarEuvPalette(obj);
                const starSeed = obj.id === 'fictional_giganaurus' ? 0.0 : ((idx || 0) * 1.37 + 0.5);
                mat = SHADERS.createHypergiantStarMaterial(starPal, starSeed);
                plumeMesh = new THREE.Mesh(
                    new THREE.PlaneGeometry(2, 2),
                    SHADERS.createHypergiantPlumeMaterial(starPal, 0.455, starSeed)
                );
                plumeMesh.scale.setScalar(mapRadius * 2.2);
                root.add(plumeMesh);
                shaderMaterials.push(plumeMesh.material);
            } else if (obj.kind === 'kerr_black_hole') {
                const bh = SHADERS.createKerrBlackHoleGroup(obj.rimColor, obj.secondaryColor, obj.hasJet);
                customNodeMesh = bh.group;
                bh.materials.forEach(function (m) { shaderMaterials.push(m); });
                mat = bh.materials[0];
            } else if (obj.kind === 'white_hole') {
                const wh = SHADERS.createWhiteHoleGroup(obj.rimColor, obj.secondaryColor);
                customNodeMesh = wh.group;
                wh.materials.forEach(function (m) { shaderMaterials.push(m); });
                mat = wh.materials[0];
            } else if (obj.kind === 'pulsar') {
                const pl = SHADERS.createPulsarGroup(obj.coreColor);
                customNodeMesh = pl.group;
                pl.materials.forEach(function (m) { shaderMaterials.push(m); });
                mat = pl.materials[0];
            } else if (obj.kind === 'dyson_swarm') {
                const ds = SHADERS.createDysonSwarmGroup(obj.spectralColor);
                customNodeMesh = ds.group;
                ds.materials.forEach(function (m) { shaderMaterials.push(m); });
                mat = ds.materials[0];
            } else if (obj.kind === 'wormhole') {
                mat = SHADERS.createWormholeMaterial(obj.coreColor, obj.rimColor);
            } else if (obj.kind === 'nebula') {
                mat = SHADERS.createNebulaMaterial(obj.coreColor, obj.rimColor);
            } else if (obj.kind === 'galaxy') {
                geo = new THREE.PlaneGeometry(2.5, 2.5);
                geo.rotateX(-Math.PI / 2);
                mat = SHADERS.createGalaxyMaterial(obj.coreColor, obj.rimColor, obj.secondaryColor, obj.galaxyStyle || 'spiral');
            } else if (obj.kind === 'cmb_horizon') {
                mat = SHADERS.createCmbHorizonMaterial();
                if (TEX) TEX.bindTexture('planck_cmb', mat, 'uMap', 'uHasMap', { pinned: true });
            } else if (obj.kind === 'multiverse_bubble') {
                mat = SHADERS.createMultiverseBubbleMaterial(obj.coreColor, obj.rimColor, obj.bubbleSeed || (idx * 1.7 + 1.0));
            } else if (obj.kind === 'ad_box') {
                const hb = SHADERS.createHyperBoxGroup(obj.coreColor, obj.rimColor, obj.secondaryColor, obj.bubbleSeed || (idx * 1.3 + 1.0));
                customNodeMesh = hb.group;
                hb.materials.forEach(function (m) { shaderMaterials.push(m); });
                mat = hb.materials[0];
            } else if (obj.kind === 'ad_barrel') {
                const br = SHADERS.createBarrelGroup(obj.coreColor, obj.rimColor, obj.secondaryColor, obj.bubbleSeed || (idx * 1.3 + 2.0));
                customNodeMesh = br.group;
                br.materials.forEach(function (m) { shaderMaterials.push(m); });
                mat = br.materials[0];
            } else if (obj.kind === 'ad_polyhedron') {
                const pg = SHADERS.createPolyhedronGroup(obj.coreColor, obj.rimColor, obj.secondaryColor, obj.shapeHint, obj.name, obj.bubbleSeed || (idx * 1.3 + 3.0));
                customNodeMesh = pg.group;
                pg.materials.forEach(function (m) { shaderMaterials.push(m); });
                mat = pg.materials[0];
            } else if (obj.kind === 'ad_ring') {
                const rg = SHADERS.createDimensionalRingGroup(obj.coreColor, obj.rimColor, obj.secondaryColor, obj.bubbleSeed || (idx * 1.3 + 4.0));
                customNodeMesh = rg.group;
                rg.materials.forEach(function (m) { shaderMaterials.push(m); });
                mat = rg.materials[0];
            } else if (obj.kind === 'ad_fractal') {
                const fg = SHADERS.createFractalVerseGroup(obj.coreColor, obj.rimColor, obj.secondaryColor, obj.bubbleSeed || (idx * 1.3 + 5.0));
                customNodeMesh = fg.group;
                fg.materials.forEach(function (m) { shaderMaterials.push(m); });
                mat = fg.materials[0];
            } else if (obj.kind === 'cosmic_shell') {
                mat = SHADERS.createCosmicShellMaterial(obj.coreColor, obj.rimColor, obj.shellDensity || 3.8);
            } else if (obj.id === 'earth') {
                mat = SHADERS.createPacificGlobeMaterial();
                if (TEX) {
                    TEX.bindTexture('earth', mat, 'uMap', null, { pinned: true });
                    TEX.bindTexture('earth_night', mat, 'uNightMap', 'uHasNightMap', { pinned: true });
                    TEX.bindTexture('earth_clouds', mat, 'uCloudMap', 'uHasCloudMap', { pinned: true });
                }
                const atmo = new THREE.Mesh(sphereGeo, SHADERS.createAtmosphereMaterial(obj.atmosphereColor, obj.atmosphereSunset, obj.atmosphereStrength));
                atmo.scale.setScalar(mapRadius * 1.07);
                root.add(atmo);
            } else if (obj.id === 'moon') {
                mat = SHADERS.createMoonMaterial();
                if (TEX) TEX.bindTexture('moon', mat, 'uMap', null, { pinned: true });
            } else if (obj.kind === 'black_hole') {
                mat = SHADERS.createBlackHoleMaterial();
            } else if (obj.kind === 'manhole_cover') {
                geo = manholeGeo;
                mat = SHADERS.createSolarBodyMaterial(obj, idx * 2.1 + 5.0);
            } else if (obj.kind === 'planet' || obj.kind === 'dwarf_planet' || obj.kind === 'moon' || obj.kind === 'asteroid' || obj.kind === 'comet' || obj.kind === 'spacecraft') {
                mat = SHADERS.createSolarBodyMaterial(obj, idx * 1.9 + 2.5);
                if (TEX && obj.textureKey) {
                    TEX.bindTexture(obj.textureKey, mat, 'uMap', 'uHasMap', { pinned: obj.kind === 'planet' });
                }
                if (obj.atmosphereColor && obj.atmosphereStrength > 0.08) {
                    const atmo = new THREE.Mesh(sphereGeo, SHADERS.createAtmosphereMaterial(obj.atmosphereColor, obj.atmosphereSunset, obj.atmosphereStrength));
                    atmo.scale.setScalar(mapRadius * 1.07);
                    root.add(atmo);
                }
                if (obj.rings) {
                    const rGeo = new THREE.RingGeometry(obj.rings.innerRatio, obj.rings.outerRatio, 72, 1);
                    const rMat = SHADERS.createPlanetaryRingMaterial(obj.rings);
                    if (TEX && obj.rings.textureKey) {
                        TEX.bindTexture(obj.rings.textureKey, rMat, 'uMap', 'uHasMap', {
                            pinned: true, wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping
                        });
                    }
                    rMat.uniforms.uPlanetRadiusWorld.value = mapRadius;
                    const rMesh = new THREE.Mesh(rGeo, rMat);
                    rMesh.rotation.x = Math.PI / 2;
                    rMesh.rotation.y = (obj.axialTiltDeg || 20) * Math.PI / 180;
                    rMesh.scale.setScalar(mapRadius);
                    root.add(rMesh);
                }
            } else if (obj.kind === 'droplet') {
                mat = SHADERS.createWaterDropletMaterial(0.88);
            } else if (obj.kind === 'ocean_basin' || obj.kind === 'ocean_zone' || obj.kind === 'molecule' || obj.kind === 'atom' || obj.kind === 'nucleus') {
                mat = SHADERS.createShellBubbleMaterial(obj.coreColor, obj.rimColor, obj.secondaryColor, {
                    opacity: 0.86, waveDensity: 2.4
                });
            } else if (obj.kind === 'proton') {
                mat = SHADERS.createProtonShellMaterial(0.84);
            } else if (obj.kind === 'neutron') {
                mat = SHADERS.createNeutronShellMaterial(0.84);
            } else {
                mat = SHADERS.createQuantumCoreMaterial(obj.coreColor, obj.rimColor, obj.secondaryColor, {
                    shellMode: obj.kind === 'quark' || obj.kind === 'electron',
                    pulseSpeed: obj.kind === 'preon' || obj.kind === 'electron' ? 1.6 : 1.1,
                    seed: idx * 2.9
                });
            }
            shaderMaterials.push(mat);

            const mesh = customNodeMesh || new THREE.Mesh(geo, mat);
            mesh.scale.setScalar(customNodeMesh ? mapRadius * 0.65 : mapRadius);
            root.add(mesh);

            // Live miniature inner cores inside container nodes so composition is visually clear
            const miniGroup = new THREE.Group();
            const children = CAT.getVisibleChildren(obj.id);
            if (obj.kind === 'molecule') {
                const miniAtoms = [
                    { pos: [0, 0.25, 0], r: 0.32, col: 0xfb7185 },
                    { pos: [-0.46, -0.26, 0], r: 0.24, col: 0x7dd3fc },
                    { pos: [0.46, -0.26, 0], r: 0.24, col: 0x7dd3fc }
                ];
                miniAtoms.forEach(function (a) {
                    const m = new THREE.Mesh(sphereGeo, new THREE.MeshBasicMaterial({ color: a.col }));
                    m.scale.setScalar(a.r * mapRadius);
                    m.position.set(a.pos[0] * mapRadius, a.pos[1] * mapRadius, a.pos[2] * mapRadius);
                    miniGroup.add(m);
                });
                root.add(miniGroup);
            } else if (obj.kind === 'atom') {
                const nuc = new THREE.Mesh(
                    sphereGeo,
                    new THREE.MeshBasicMaterial({ color: obj.id === 'o16' ? 0xfda4af : 0xe0f2fe })
                );
                nuc.scale.setScalar(0.2 * mapRadius);
                miniGroup.add(nuc);
                const eCount = obj.id === 'o16' ? 4 : 1;
                for (let i = 0; i < eCount; i++) {
                    const a = (i / eCount) * Math.PI * 2;
                    const em = new THREE.Mesh(sphereGeo, new THREE.MeshBasicMaterial({ color: 0xfbbf24 }));
                    em.scale.setScalar(0.11 * mapRadius);
                    em.position.set(Math.cos(a) * 0.65 * mapRadius, Math.sin(a * 2) * 0.25 * mapRadius, Math.sin(a) * 0.65 * mapRadius);
                    miniGroup.add(em);
                }
                root.add(miniGroup);
            } else if (obj.kind === 'nucleus') {
                for (let i = 0; i < 8; i++) {
                    const a = (i / 8) * Math.PI * 2;
                    const y = (i % 2 === 0 ? 0.26 : -0.26) * mapRadius;
                    const m = new THREE.Mesh(
                        sphereGeo,
                        new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xfda4af : 0x60a5fa })
                    );
                    m.scale.setScalar(0.2 * mapRadius);
                    m.position.set(Math.cos(a) * 0.45 * mapRadius, y, Math.sin(a) * 0.45 * mapRadius);
                    miniGroup.add(m);
                }
                root.add(miniGroup);
            } else if (obj.kind === 'proton' || obj.kind === 'neutron' || obj.kind === 'quark' || obj.kind === 'electron') {
                const innerKids = children.filter(function (c) {
                    return ((obj.kind === 'quark' || obj.kind === 'electron') ? c.kind === 'preon' : c.kind === 'quark');
                });
                const offsets = [[-0.36, 0.2, 0.16], [0.38, 0.14, -0.18], [-0.02, -0.34, 0.08]];
                innerKids.forEach(function (c, i) {
                    const p = offsets[i % 3];
                    const m = new THREE.Mesh(sphereGeo, new THREE.MeshBasicMaterial({ color: c.coreColor }));
                    m.scale.setScalar(0.17 * mapRadius);
                    m.position.set(p[0] * mapRadius, p[1] * mapRadius, p[2] * mapRadius);
                    miniGroup.add(m);
                });
                root.add(miniGroup);
            }

            const glow = SHADERS.createGlowSprite(obj.rimColor, 0.68);
            glow.scale.setScalar(mapRadius * 3.3);
            root.add(glow);

            const reticle = SHADERS.createRingLine(mapRadius * 1.48, 0xfbbf24, 0.85, 56);
            reticle.visible = false;
            root.add(reticle);

            const baseRing = SHADERS.createRingLine(mapRadius * 1.22, obj.coreColor, 0.34, 44);
            root.add(baseRing);

            const hit = new THREE.Mesh(hitGeo, hitMat);
            hit.scale.setScalar(Math.max(mapRadius * 1.4, 0.85));
            hit.userData = { objectId: obj.id };
            root.add(hit);
            hitMeshes.push(hit);

            // Floating clickable label chip (+ drill-down button if object has children!)
            const labelEl = document.createElement('div');
            labelEl.className = 'map-node-label' + (obj.isHypothetical ? ' is-hypothetical' : '');
            labelEl.style.display = 'none';

            const goBtn = document.createElement('button');
            goBtn.type = 'button';
            goBtn.className = 'map-label-main';
            const hypBadge = obj.isFictional
                ? '<span class="fic-tag">FIC</span>'
                : (obj.isHypothetical ? '<span class="hyp-tag">HYP</span>' : '');
            goBtn.innerHTML =
                '<span class="dot" style="background:' + obj.accentHex + ';box-shadow:0 0 8px ' + obj.accentHex + '"></span>' +
                '<span class="txt">' + obj.name + '</span>' + hypBadge;
            goBtn.title = 'Click to enter 3D Space at ' + obj.name;
            goBtn.addEventListener('mouseenter', function () { setHovered(obj.id); });
            goBtn.addEventListener('mouseleave', function () { if (state.hoveredId === obj.id) setHovered(null); });
            goBtn.addEventListener('click', function (e) {
                e.stopPropagation();
                if (callbacks && callbacks.onEnterObject) callbacks.onEnterObject(obj.id);
            });
            labelEl.appendChild(goBtn);

            if (children.length > 0 && obj.id !== state.focusId) {
                const drillBtn = document.createElement('button');
                drillBtn.type = 'button';
                drillBtn.className = 'map-label-drill';
                drillBtn.textContent = '⤵';
                drillBtn.title = 'Expand ' + obj.name + ' on 3D Map';
                drillBtn.addEventListener('click', function (e) {
                    e.stopPropagation();
                    setFocus(obj.id);
                });
                labelEl.appendChild(drillBtn);
            }

            labelLayer.appendChild(labelEl);

            const nodeEntry = {
                obj: obj,
                root: root,
                mesh: mesh,
                plumeMesh: plumeMesh,
                miniGroup: miniGroup,
                glow: glow,
                reticle: reticle,
                baseRing: baseRing,
                labelEl: labelEl,
                mapRadius: mapRadius,
                basePos: pos.clone(),
                orbitSpec: orbitSpec || null,
                orbitAngle: orbitSpec ? orbitSpec.phase : 0,
                phase: idx * 1.1
            };
            mapNodes.push(nodeEntry);
            return nodeEntry;
        }

        /**
         * Rebuilds the 3D Atlas constellation centered on `focusId` (e.g., h2o, o16,
         * o16_nucleus, h1, any Proton/Neutron, or any Quark).
         */
        function buildFocusLayout(focusId) {
            clearContent();
            let focus = CAT.getObject(focusId) || CAT.getObject('earth');
            if (!CAT.isObjectVisible(focus)) focus = CAT.getObject('sun') || CAT.getObject('earth');
            // If user focused a leaf (preon/moonless body), display its parent container on the 3D map
            if (CAT.getVisibleChildren(focus.id).length === 0 && focus.parentId) {
                focus = CAT.getObject(focus.parentId);
            }
            state.focusId = focus.id;

            // Central vertical axis spine
            addLine(new THREE.Vector3(0, -7.2, 0), new THREE.Vector3(0, 7.6, 0), 0xfbbf24, 0.16);

            let nodeIdx = 0;

            if (focus.isAllDimensions) {
                // All Dimensions Hypercosmology & Transfinite Container Constellation!
                const kids = CAT.getVisibleChildren(focus.id);
                const spineChildId = CAT.getSpineChildId ? CAT.getSpineChildId(focus.id) : null;
                const spineChild = spineChildId ? CAT.getObject(spineChildId) : null;
                const orbiters = kids.filter(function (c) { return c.isOrbiter; });
                const peers = kids.filter(function (c) { return !c.isOrbiter && c.id !== spineChildId; });
                peers.sort(function (a, b) {
                    const fa = a.isFictional ? 1 : 0;
                    const fb = b.isFictional ? 1 : 0;
                    if (fa !== fb) return fb - fa;
                    const ca = CAT.getVisibleChildren(a.id).length;
                    const cb = CAT.getVisibleChildren(b.id).length;
                    if (ca !== cb) return cb - ca;
                    const ea = a.isLazyNode ? 0 : 1;
                    const eb = b.isLazyNode ? 0 : 1;
                    if (ea !== eb) return eb - ea;
                    return CAT.getObjectLogRadius(b) - CAT.getObjectLogRadius(a);
                });

                const topY = spineChild && peers.length > 0 ? 5.8 : 4.6;
                addTierRing(topY, orbiters.length > 0 ? 6.2 : 4.8, focus.coreColor || 0x38bdf8, focus.name, focus.diameterLabel);
                const pTop = new THREE.Vector3(0, topY, 0);
                addMapNode(focus, pTop, 1.9, null, nodeIdx++);

                // Live orbiting verses (e.g., Arrasverse orbiting Omniverse, Althaverse orbiting Tremendous-1500!)
                orbiters.slice(0, 6).forEach(function (orbObj, oi) {
                    const orbSpec = {
                        center: pTop,
                        radius: 5.4 + oi * 1.1,
                        phase: (oi * 2.1) + 0.75,
                        speed: 0.16 / (1 + oi * 0.25),
                        tiltX: 0.16 + (oi % 2) * 0.14,
                        tiltZ: -0.10 + (oi % 3) * 0.1
                    };
                    addMapNode(orbObj, evalOrbitPos(orbSpec, orbSpec.phase), 0.74, orbSpec, nodeIdx++);
                    const rPts = [];
                    for (let s = 0; s <= 112; s++) {
                        rPts.push(evalOrbitPos(orbSpec, (s / 112) * Math.PI * 2));
                    }
                    const rGeo = new THREE.BufferGeometry().setFromPoints(rPts);
                    const rMat = new THREE.LineBasicMaterial({
                        color: orbObj.rimColor || 0xfbbf24, transparent: true, opacity: 0.5, depthWrite: false
                    });
                    contentGroup.add(new THREE.Line(rGeo, rMat));
                });

                if (spineChild && CAT.isObjectVisible(spineChild)) {
                    const spY = peers.length > 0 ? 0.6 : -1.8;
                    const spSub = spineChild.id === 'observable_universe'
                        ? '93 Billion ly • Everything Observed in Real Space!'
                        : (spineChild.diameterLabel + ' • Encloses Our Universe');
                    addTierRing(spY, 4.6, 0xfbbf24, spineChild.name, spSub);
                    const pSp = new THREE.Vector3(0, spY, 0);
                    addMapNode(spineChild, pSp, 1.45, null, nodeIdx++);
                    addArc(pTop, pSp, 0xfbbf24, 0.72, 0.35);
                }

                if (peers.length > 0) {
                    const peerY = spineChild ? -4.8 : -1.2;
                    const peerTitle = focus.isSpine
                        ? ('Parallel & Branch Verses (' + peers.length + ')')
                        : ('Contained Verses (' + peers.length + ')');
                    const peerSub = focus.isSpine
                        ? 'Inside ' + focus.name + ' • Do NOT Contain Our Universe'
                        : 'Click ⤵ to expand sub-branches or click any verse for 3D Space';
                    addTierRing(peerY, 10.2, 0xc084fc, peerTitle, peerSub);

                    const showPeers = peers.slice(0, 14);
                    showPeers.forEach(function (pk, i) {
                        const cnt = showPeers.length;
                        const a = (i / cnt) * Math.PI * 2 + 0.4;
                        const rRing = cnt > 8 ? (i % 2 === 0 ? 8.2 : 10.4) : 8.8;
                        const yJit = cnt > 8 ? (i % 2 === 0 ? 0.45 : -0.45) : 0.0;
                        const p = new THREE.Vector3(Math.cos(a) * rRing, peerY + yJit, Math.sin(a) * rRing);
                        const hasSub = CAT.getVisibleChildren(pk.id).length > 0;
                        addMapNode(pk, p, hasSub ? 0.96 : 0.76, null, nodeIdx++);
                        addArc(pTop, p, pk.coreColor || 0xc084fc, 0.36, 0.45);
                    });
                }

                state.targetDist = (spineChild && peers.length > 0) ? 31.0 : 25.5;
                state.target.set(0, (spineChild && peers.length > 0) ? 0.3 : 1.2, 0);
            } else if (focus.kind === 'cmb_horizon') {
                // Observable Universe Macro Constellation + Multiverse Hypotheticals!
                const kids = CAT.getVisibleChildren(focus.id);
                const realKids = kids.filter(function (c) { return !c.isHypothetical; });
                const hypKids = kids.filter(function (c) { return c.isHypothetical; });

                addTierRing(6.2, 5.2, 0x38bdf8, 'Observable Universe', '93 Billion Light-Years • 2 Trillion Galaxies');
                addTierRing(1.0, 9.6, 0xfbbf24, 'Superclusters, Titans & Quasars', 'Laniakea • TON 618 • Phoenix A* • IC 1101 • Great Wall');
                if (hypKids.length > 0) {
                    addTierRing(-4.8, 11.4, 0xe879f9, 'Cosmological & Multiverse Hypotheticals', 'Toggle ON/OFF anytime (H)');
                }

                const pUni = new THREE.Vector3(0, 6.2, 0);
                addMapNode(focus, pUni, 2.0, null, nodeIdx++);

                realKids.slice(0, 12).forEach(function (rk, i) {
                    const count = Math.min(realKids.length, 12);
                    const a = (i / count) * Math.PI * 2 + 0.35;
                    const p = new THREE.Vector3(Math.cos(a) * 8.6, 1.0, Math.sin(a) * 8.6);
                    addMapNode(rk, p, rk.id === 'laniakea' ? 1.25 : 0.85, null, nodeIdx++);
                    addArc(pUni, p, rk.coreColor || 0x38bdf8, 0.38, 0.5);
                });

                hypKids.slice(0, 10).forEach(function (hk, i) {
                    const count = Math.min(hypKids.length, 10);
                    const a = (i / count) * Math.PI * 2 + 0.6;
                    const p = new THREE.Vector3(Math.cos(a) * 10.4, -4.8, Math.sin(a) * 10.4);
                    addMapNode(hk, p, 0.85, null, nodeIdx++);
                    addArc(pUni, p, 0xe879f9, 0.36, 0.5);
                });

                state.targetDist = hypKids.length > 0 ? 31.0 : 27.0;
                state.target.set(0, hypKids.length > 0 ? 0.4 : 2.2, 0);
            } else if (focus.kind === 'cosmic_shell') {
                // Supercluster / Local Group Map!
                const kids = CAT.getVisibleChildren(focus.id);
                const realKids = kids.filter(function (c) { return !c.isHypothetical; });
                const hypKids = kids.filter(function (c) { return c.isHypothetical; });

                addTierRing(5.2, 4.8, focus.coreColor || 0xa855f7, focus.name, focus.diameterLabel);
                addTierRing(-0.6, 8.8, 0x38bdf8, 'Member Galaxies & Structures', realKids.length + ' Real Cosmic Systems');
                if (hypKids.length > 0) {
                    addTierRing(-5.4, 9.6, 0xe879f9, 'Hypothetical Cosmic Objects', 'Toggle ON/OFF anytime (H)');
                }

                const pTop = new THREE.Vector3(0, 5.2, 0);
                addMapNode(focus, pTop, 1.85, null, nodeIdx++);

                realKids.slice(0, 14).forEach(function (rk, i) {
                    const count = Math.min(realKids.length, 14);
                    const a = (i / count) * Math.PI * 2 + 0.3;
                    const p = new THREE.Vector3(Math.cos(a) * 7.8, -0.6, Math.sin(a) * 7.8);
                    addMapNode(rk, p, (rk.id === 'milky_way' || rk.id === 'local_group' || rk.id === 'virgo_supercluster') ? 1.2 : 0.86, null, nodeIdx++);
                    addArc(pTop, p, rk.coreColor || 0x38bdf8, 0.4, 0.5);
                });

                hypKids.slice(0, 8).forEach(function (hk, i) {
                    const count = Math.min(hypKids.length, 8);
                    const a = (i / count) * Math.PI * 2 + 0.7;
                    const p = new THREE.Vector3(Math.cos(a) * 8.6, -5.4, Math.sin(a) * 8.6);
                    addMapNode(hk, p, 0.78, null, nodeIdx++);
                    addArc(pTop, p, 0xe879f9, 0.35, 0.4);
                });

                state.targetDist = hypKids.length > 0 ? 29.0 : 25.5;
                state.target.set(0, hypKids.length > 0 ? 0.0 : 1.6, 0);
            } else if (focus.kind === 'galaxy') {
                // Milky Way / Host Galaxy Constellation Map!
                const kids = CAT.getVisibleChildren(focus.id);
                const coreReal = kids.filter(function (c) { return !c.isHypothetical && (c.id === 'sun' || c.id === 'sgr_a_star' || c.id === 'bh_m87_star' || c.kind === 'star' || c.kind === 'kerr_black_hole' || c.kind === 'pulsar'); });
                const nebReal = kids.filter(function (c) { return !c.isHypothetical && c.kind === 'nebula'; });
                const hypKids = kids.filter(function (c) { return c.isHypothetical; });

                addTierRing(6.2, 5.4, focus.coreColor || 0x38bdf8, focus.name, focus.diameterLabel);
                addTierRing(1.6, 9.2, 0xfbbf24, 'Black Holes, Our Sun & Hero Stars', 'Click ⤵ on The Sun for the Solar System!');
                if (nebReal.length > 0) {
                    addTierRing(-2.6, 10.0, 0xf472b6, 'Iconic Star-Forming Nebulae', 'Orion • Helix • Pillars of Creation • Boomerang');
                }
                if (hypKids.length > 0) {
                    addTierRing(-6.8, 11.6, 0xe879f9, 'Exotic Stars, Wormholes & Megastructures', hypKids.length + ' Cosmic Hypotheticals (Toggle H)');
                }

                const pGal = new THREE.Vector3(0, 6.2, 0);
                addMapNode(focus, pGal, 2.0, null, nodeIdx++);

                coreReal.slice(0, 12).forEach(function (st, i) {
                    const count = Math.min(coreReal.length, 12);
                    const a = (i / count) * Math.PI * 2 + 0.25;
                    const p = new THREE.Vector3(Math.cos(a) * 8.4, 1.6, Math.sin(a) * 8.4);
                    addMapNode(st, p, (st.id === 'sun' || st.id === 'sgr_a_star' || st.id === 'bh_m87_star') ? 1.15 : 0.78, null, nodeIdx++);
                    addArc(pGal, p, st.coreColor || 0xfbbf24, 0.36, 0.5);
                });

                nebReal.slice(0, 8).forEach(function (nb, i) {
                    const count = Math.min(nebReal.length, 8);
                    const a = (i / count) * Math.PI * 2 + 0.5;
                    const p = new THREE.Vector3(Math.cos(a) * 9.2, -2.6, Math.sin(a) * 9.2);
                    addMapNode(nb, p, 0.85, null, nodeIdx++);
                    addArc(pGal, p, nb.coreColor || 0xf472b6, 0.32, 0.4);
                });

                hypKids.slice(0, 12).forEach(function (hk, i) {
                    const count = Math.min(hypKids.length, 12);
                    const a = (i / count) * Math.PI * 2 + 0.4;
                    const p = new THREE.Vector3(Math.cos(a) * 10.8, -6.8, Math.sin(a) * 10.8);
                    addMapNode(hk, p, 0.74, null, nodeIdx++);
                    addArc(pGal, p, 0xe879f9, 0.34, 0.4);
                });

                state.targetDist = hypKids.length > 0 ? 33.5 : 28.0;
                state.target.set(0, hypKids.length > 0 ? -0.4 : 1.5, 0);
            } else if (focus.id === 'sun') {
                // Full Solar System Macro Constellation!
                const kids = CAT.getVisibleChildren(focus.id);
                const innerIds = ['mercury', 'venus', 'earth', 'mars'];
                const outerIds = ['jupiter', 'saturn', 'uranus', 'neptune'];

                const innerPlanets = innerIds.map(function (id) { return CAT.getObject(id); }).filter(Boolean);
                const outerPlanets = outerIds.map(function (id) { return CAT.getObject(id); }).filter(Boolean);
                const dwarfWorlds = kids.filter(function (c) { return !c.isHypothetical && c.kind === 'dwarf_planet'; });
                const hypWorlds = kids.filter(function (c) { return c.isHypothetical; });

                addTierRing(6.4, 4.6, 0xfbbf24, 'The Sun', '1,392,680 km • Center of Solar System');
                addTierRing(2.8, 7.2, 0x38bdf8, 'Inner Rocky Planets', '0.39 – 1.52 AU • Mercury to Mars');
                addTierRing(-0.8, 9.8, 0xf59e0b, 'Outer Gas & Ice Giants', '5.20 – 30.1 AU • Jupiter to Neptune');
                addTierRing(-4.4, 11.4, 0x94a3b8, 'Dwarf Planets & TNOs', '2.77 – 937 AU • Ceres, Pluto, Eris, Sedna...');
                if (hypWorlds.length > 0) {
                    addTierRing(-7.8, 12.2, 0xc084fc, 'Hypothetical Objects', 'Toggle ON/OFF anytime (H)');
                }

                const pSun = new THREE.Vector3(0, 6.4, 0);
                addMapNode(focus, pSun, 1.95, null, nodeIdx++);

                innerPlanets.forEach(function (pl, i) {
                    const a = (i / innerPlanets.length) * Math.PI * 2 + 0.4;
                    const p = new THREE.Vector3(Math.cos(a) * 6.4, 2.8, Math.sin(a) * 6.4);
                    addMapNode(pl, p, pl.id === 'earth' ? 1.05 : 0.82, null, nodeIdx++);
                    addArc(pSun, p, pl.coreColor, 0.36, 0.5);
                });

                outerPlanets.forEach(function (pl, i) {
                    const a = (i / outerPlanets.length) * Math.PI * 2 + 0.85;
                    const p = new THREE.Vector3(Math.cos(a) * 9.0, -0.8, Math.sin(a) * 9.0);
                    addMapNode(pl, p, (pl.id === 'jupiter' || pl.id === 'saturn') ? 1.25 : 0.98, null, nodeIdx++);
                    addArc(pSun, p, pl.coreColor, 0.32, 0.5);
                });

                dwarfWorlds.slice(0, 10).forEach(function (dw, i) {
                    const count = Math.min(dwarfWorlds.length, 10);
                    const a = (i / count) * Math.PI * 2 + 0.2;
                    const p = new THREE.Vector3(Math.cos(a) * 10.6, -4.4, Math.sin(a) * 10.6);
                    addMapNode(dw, p, 0.62, null, nodeIdx++);
                    addArc(pSun, p, dw.coreColor, 0.22, 0.4);
                });

                hypWorlds.slice(0, 12).forEach(function (hw, i) {
                    const count = Math.min(hypWorlds.length, 12);
                    const a = (i / count) * Math.PI * 2 + 0.55;
                    const p = new THREE.Vector3(Math.cos(a) * 11.4, -7.8, Math.sin(a) * 11.4);
                    addMapNode(hw, p, 0.68, null, nodeIdx++);
                    addArc(pSun, p, 0xc084fc, 0.34, 0.4);
                });

                state.targetDist = hypWorlds.length > 0 ? 33.0 : 29.5;
                state.target.set(0, hypWorlds.length > 0 ? -0.6 : 0.6, 0);
            } else if (focus.kind === 'star') {
                // Exoplanet Host Star System Map (TRAPPIST-1, Proxima Centauri, J1407...)!
                const exoKids = CAT.getVisibleChildren(focus.id);
                addTierRing(4.2, 4.8, focus.coreColor || 0xfbbf24, focus.name, focus.diameterLabel);
                addTierRing(-1.4, 8.8, 0x2dd4bf, 'Orbiting Exoplanets', exoKids.length + ' Confirmed Worlds');

                const pStar = new THREE.Vector3(0, 4.2, 0);
                addMapNode(focus, pStar, 1.7, null, nodeIdx++);

                exoKids.slice(0, 12).forEach(function (pl, i) {
                    const count = Math.min(exoKids.length, 12);
                    const a = (i / count) * Math.PI * 2 + 0.35;
                    const p = new THREE.Vector3(Math.cos(a) * 7.2, -1.4, Math.sin(a) * 7.2);
                    addMapNode(pl, p, 0.82, null, nodeIdx++);
                    addArc(pStar, p, pl.coreColor || 0x2dd4bf, 0.38, 0.4);
                });

                state.targetDist = 25.0;
                state.target.set(0, 1.0, 0);
            } else if ((focus.kind === 'planet' && focus.id !== 'earth') || focus.kind === 'dwarf_planet') {
                // Planetary / Dwarf-Planet Moon System Map!
                const moons = CAT.getVisibleChildren(focus.id);
                addTierRing(4.2, 4.8, focus.coreColor, focus.name, focus.diameterLabel);
                addTierRing(-1.6, 9.2, 0x94a3b8, focus.name + ' Moons', moons.length + ' Shown • Click any to fly in 3D');

                const pHost = new THREE.Vector3(0, 4.2, 0);
                addMapNode(focus, pHost, 1.75, null, nodeIdx++);

                const maxShow = Math.min(moons.length, 16);
                for (let i = 0; i < maxShow; i++) {
                    const m = moons[i];
                    const a = (i / Math.max(1, maxShow)) * Math.PI * 2 + 0.3;
                    const rRing = maxShow > 8 && i % 2 === 1 ? 8.8 : 6.0;
                    const yOff = maxShow > 8 && i % 2 === 1 ? -2.4 : -1.0;
                    const pm = new THREE.Vector3(Math.cos(a) * rRing, yOff, Math.sin(a) * rRing);
                    addMapNode(m, pm, 0.64, null, nodeIdx++);
                    addArc(pHost, pm, m.rimColor || 0x94a3b8, 0.34, 0.4);
                }

                state.targetDist = 25.5;
                state.target.set(0, 0.8, 0);
            } else if (focus.id === 'earth' || focus.kind === 'moon' || focus.kind === 'ocean_basin' || focus.kind === 'ocean_zone' || focus.kind === 'droplet') {
                // Planetary to Molecular Powers-of-Ten Ladder: Earth (+ orbiting Moon!) -> Pacific Ocean -> Sunlit Waters -> Droplet -> H2O!
                addTierRing(6.2, 5.4, 0x38bdf8, 'Earth & Moon', '12,742 km • Moon 384,400 km');
                addTierRing(3.0, 4.4, 0x0ea5e9, 'Pacific Ocean', '16,500 km • ~2.4 × 10⁴⁶ H₂O');
                addTierRing(-0.2, 4.0, 0x22d3ee, 'Sunlit Pacific Waters', '90 m • 18 m Underwater');
                addTierRing(-3.2, 3.6, 0x38bdf8, 'Seawater Droplet', '5.0 mm • ~1.5 Sextillion H₂O');
                addTierRing(-6.2, 5.0, 0x7dd3fc, 'Water Molecule (H₂O)', '330 pm • 249 Subatomic Particles');

                const pEarth = new THREE.Vector3(0, 6.2, 0);
                const pOcean = new THREE.Vector3(-1.5, 3.0, 1.0);
                const pWaters = new THREE.Vector3(1.6, -0.2, 1.0);
                const pDrop = new THREE.Vector3(-1.3, -3.2, 1.0);
                const pH2O = new THREE.Vector3(0, -6.2, 0);

                addMapNode(CAT.getObject('earth'), pEarth, 1.85, null, nodeIdx++);

                // Orbiting Moon on the Earth tier (real textured lunar globe, tidally locked!)
                const moonObj = CAT.getObject('moon');
                if (moonObj) {
                    const moonOrb = {
                        center: pEarth,
                        radius: 5.2,
                        phase: 0.72,
                        speed: 0.14,
                        tiltX: 0.12,
                        tiltZ: -0.06
                    };
                    addMapNode(moonObj, evalOrbitPos(moonOrb, moonOrb.phase), 0.56, moonOrb, nodeIdx++);
                    const mRingPts = [];
                    for (let s = 0; s <= 112; s++) {
                        mRingPts.push(evalOrbitPos(moonOrb, (s / 112) * Math.PI * 2));
                    }
                    const mrGeo = new THREE.BufferGeometry().setFromPoints(mRingPts);
                    const mrMat = new THREE.LineBasicMaterial({
                        color: 0xcbd5e1, transparent: true, opacity: 0.45, depthWrite: false
                    });
                    contentGroup.add(new THREE.Line(mrGeo, mrMat));
                }

                addMapNode(CAT.getObject('pacific_ocean'), pOcean, 1.12, null, nodeIdx++);
                addMapNode(CAT.getObject('pacific_waters'), pWaters, 1.05, null, nodeIdx++);
                addMapNode(CAT.getObject('water_drop'), pDrop, 0.88, null, nodeIdx++);
                addMapNode(CAT.getObject('h2o'), pH2O, 1.18, null, nodeIdx++);

                addArc(pEarth, pOcean, 0x38bdf8, 0.55, 0.3);
                addArc(pOcean, pWaters, 0x22d3ee, 0.55, 0.3);
                addArc(pWaters, pDrop, 0x38bdf8, 0.55, 0.3);
                addArc(pDrop, pH2O, 0x7dd3fc, 0.55, 0.3);

                state.targetDist = 26.0;
                state.target.set(0, 0.0, 0);
            } else if (focus.kind === 'molecule') {
                // H2O Molecule Overview: H2O shell at top, O16 + H1 + H2 in exact 104.45° water V-shape below!
                addTierRing(4.2, 4.4, 0x38bdf8, 'Water Molecule', '3.3 × 10⁻¹⁰ m • H₂O');
                addTierRing(-1.4, 7.8, 0xfb7185, 'Bonded Atoms', '10⁻¹¹ m • 104.45° O–H Bonds');

                const pH2O = new THREE.Vector3(0, 4.2, 0);
                addMapNode(focus, pH2O, 1.75, null, nodeIdx++);

                const pO = new THREE.Vector3(0, -0.4, -2.2);
                const pH1 = new THREE.Vector3(-5.2, -2.2, 2.2);
                const pH2 = new THREE.Vector3(5.2, -2.2, 2.2);

                const o16 = CAT.getObject('o16');
                const h1 = CAT.getObject('h1');
                const h2 = CAT.getObject('h2');

                addMapNode(o16, pO, 1.45, null, nodeIdx++);
                addMapNode(h1, pH1, 1.12, null, nodeIdx++);
                addMapNode(h2, pH2, 1.12, null, nodeIdx++);

                addArc(pH2O, pO, 0xfb7185, 0.45, 0.7);
                addArc(pH2O, pH1, 0x7dd3fc, 0.45, 0.7);
                addArc(pH2O, pH2, 0x7dd3fc, 0.45, 0.7);

                // Glowing covalent O-H bond lines
                addLine(pO, pH1, 0xfbbf24, 0.75);
                addLine(pO, pH2, 0xfbbf24, 0.75);

                state.targetDist = 20.5;
                state.target.set(0, 0.8, 0);
            } else if (focus.kind === 'atom') {
                // Atom Focus: Atom shell at top; Nucleus/Proton at center of orbital tier + all Electrons orbiting it!
                addTierRing(4.6, 4.4, focus.coreColor, focus.name, focus.diameterLabel);
                addTierRing(-0.6, 7.6, 0xfbbf24, 'Nucleus & Electron Shells', '10⁻¹⁵ m Nucleus • 10⁻¹¹ m Orbits');

                const pAtom = new THREE.Vector3(0, 4.6, 0);
                addMapNode(focus, pAtom, 1.5, null, nodeIdx++);

                const kids = CAT.getChildren(focus.id);
                const centerKids = kids.filter(function (k) { return k.kind !== 'electron'; });
                const electrons = kids.filter(function (k) { return k.kind === 'electron'; });

                const pCenter = new THREE.Vector3(0, -0.6, 0);
                centerKids.forEach(function (ck) {
                    addMapNode(ck, pCenter, 1.35, null, nodeIdx++);
                    addArc(pAtom, pCenter, ck.rimColor, 0.5, 0.5);
                });

                // Place electrons on 1 or 2 clean tilted orbiting rings around the nucleus!
                electrons.forEach(function (elObj, ei) {
                    const isInner = electrons.length > 2 && ei < 2;
                    const orbitR = isInner ? 3.5 : (electrons.length > 2 ? 6.6 : 5.2);
                    const ringIdx = isInner ? ei : (electrons.length > 2 ? ei - 2 : 0);
                    const ringCount = isInner ? 2 : (electrons.length > 2 ? electrons.length - 2 : 1);
                    const phase = (ringIdx / ringCount) * Math.PI * 2 + (isInner ? 0.4 : 0.15);
                    const tiltX = isInner ? 0.35 : (electrons.length > 2 ? 0.16 : 0.24);
                    const tiltZ = isInner ? -0.25 : (electrons.length > 2 ? -0.1 : -0.15);

                    const orbSpec = {
                        center: pCenter,
                        radius: orbitR,
                        phase: phase,
                        speed: isInner ? 0.28 : 0.16,
                        tiltX: tiltX,
                        tiltZ: tiltZ
                    };
                    const initPos = evalOrbitPos(orbSpec, phase);
                    addMapNode(elObj, initPos, 0.52, orbSpec, nodeIdx++);

                    // Draw orbital ring once per shell
                    if (ringIdx === 0) {
                        const ringPts = [];
                        for (let s = 0; s <= 112; s++) {
                            ringPts.push(evalOrbitPos(orbSpec, (s / 112) * Math.PI * 2));
                        }
                        const rGeo = new THREE.BufferGeometry().setFromPoints(ringPts);
                        const rMat = new THREE.LineBasicMaterial({
                            color: isInner ? 0x38bdf8 : 0xfbbf24,
                            transparent: true,
                            opacity: 0.48,
                            depthWrite: false
                        });
                        contentGroup.add(new THREE.Line(rGeo, rMat));
                    }
                });

                // If Hydrogen (single Proton), also show its 3 Quarks on a lower tier!
                if (centerKids.length === 1 && centerKids[0].kind === 'proton') {
                    const proton = centerKids[0];
                    addTierRing(-5.0, 5.4, 0xf472b6, 'Valence Quarks', '10⁻¹⁹ m • u u d');
                    const quarks = CAT.getChildren(proton.id);
                    const qPositions = [];
                    quarks.forEach(function (q, qi) {
                        const a = (qi / quarks.length) * Math.PI * 2 + 0.5;
                        const qp = new THREE.Vector3(Math.cos(a) * 4.2, -5.0, Math.sin(a) * 4.2);
                        qPositions.push(qp);
                        addMapNode(q, qp, 0.78, null, nodeIdx++);
                        addArc(pCenter, qp, q.rimColor, 0.44, 0.5);
                    });
                    for (let i = 0; i < qPositions.length; i++) {
                        addLine(qPositions[i], qPositions[(i + 1) % qPositions.length], 0x94a3b8, 0.25);
                    }
                }

                state.targetDist = 23.0;
                state.target.set(0, 0.2, 0);
            } else if (focus.kind === 'nucleus') {
                // Oxygen-16 Nucleus: Nucleus at top, 8 Protons (inner ring) + 8 Neutrons (outer ring) fanned cleanly!
                addTierRing(4.6, 4.0, 0xf472b6, focus.name, '6.90 fm • 8 Protons + 8 Neutrons');
                addTierRing(-1.2, 8.8, 0xfda4af, '16 Nucleons', '1.7 fm each • Click any to explore its Quarks');

                const pNuc = new THREE.Vector3(0, 4.6, 0);
                addMapNode(focus, pNuc, 1.5, null, nodeIdx++);

                const nucleons = CAT.getChildren(focus.id);
                const protons = nucleons.filter(function (n) { return n.kind === 'proton'; });
                const neutrons = nucleons.filter(function (n) { return n.kind === 'neutron'; });

                protons.forEach(function (p, i) {
                    const a = (i / protons.length) * Math.PI * 2;
                    const pos = new THREE.Vector3(Math.cos(a) * 4.7, -0.4, Math.sin(a) * 4.7);
                    addMapNode(p, pos, 0.72, null, nodeIdx++);
                    addArc(pNuc, pos, 0xfda4af, 0.35, 0.6);
                });
                neutrons.forEach(function (n, i) {
                    const a = ((i + 0.5) / neutrons.length) * Math.PI * 2;
                    const pos = new THREE.Vector3(Math.cos(a) * 8.2, -2.2, Math.sin(a) * 8.2);
                    addMapNode(n, pos, 0.72, null, nodeIdx++);
                    addArc(pNuc, pos, 0x60a5fa, 0.32, 0.6);
                });

                state.targetDist = 26.5;
                state.target.set(0, 0.6, 0);
            } else if (focus.kind === 'proton' || focus.kind === 'neutron') {
                // Nucleon Focus: Proton/Neutron at top, 3 Quarks in middle, all 9 Preons in 3 triangles below!
                addTierRing(4.8, 4.2, focus.coreColor, focus.name, focus.diameterLabel);
                addTierRing(0.3, 6.2, 0xf472b6, 'Quark Scale', '10⁻¹⁹ m • 3 Valence Quarks');
                addTierRing(-4.3, 7.8, 0x38bdf8, 'Preon Scale', '10⁻²⁰ m • 9 Rishon Preons');

                const pNuc = new THREE.Vector3(0, 4.8, 0);
                addMapNode(focus, pNuc, 1.5, null, nodeIdx++);

                const quarks = CAT.getChildren(focus.id);
                const qPositions = [];
                quarks.forEach(function (q, qi) {
                    const a = (qi / quarks.length) * Math.PI * 2 + Math.PI / 6;
                    const qp = new THREE.Vector3(Math.cos(a) * 4.6, 0.3, Math.sin(a) * 4.6);
                    qPositions.push(qp);
                    addMapNode(q, qp, 0.9, null, nodeIdx++);
                    addArc(pNuc, qp, 0xfbbf24, 0.44, 0.6);

                    // 3 Preons directly beneath this quark
                    const preons = CAT.getChildren(q.id);
                    const cx = Math.cos(a) * 5.6;
                    const cz = Math.sin(a) * 5.6;
                    const pPositions = [];
                    preons.forEach(function (pr, pi) {
                        const pa = a + (pi * Math.PI * 2) / 3;
                        const pp = new THREE.Vector3(cx + Math.cos(pa) * 1.65, -4.3, cz + Math.sin(pa) * 1.65);
                        pPositions.push(pp);
                        addMapNode(pr, pp, 0.48, null, nodeIdx++);
                        addArc(qp, pp, pr.rimColor, 0.42, 0.5);
                    });
                    for (let i = 0; i < pPositions.length; i++) {
                        addLine(pPositions[i], pPositions[(i + 1) % pPositions.length], preons[i].rimColor, 0.32);
                    }
                });
                for (let i = 0; i < qPositions.length; i++) {
                    addLine(qPositions[i], qPositions[(i + 1) % qPositions.length], 0x94a3b8, 0.25);
                }

                state.targetDist = 24.0;
                state.target.set(0, 0.1, 0);
            } else if (focus.kind === 'quark' || focus.kind === 'electron') {
                // Quark / Electron Focus: Particle at top + its 3 Rishon Preons below
                const isElectron = focus.kind === 'electron';
                addTierRing(3.4, 4.0, focus.coreColor, focus.name, focus.diameterLabel);
                addTierRing(
                    -2.2,
                    5.4,
                    isElectron ? 0xfbbf24 : 0x38bdf8,
                    'Preon Triplet',
                    isElectron ? '10⁻²⁰ m • 3 Anti-T Preons (T̄ T̄ T̄)' : '10⁻²⁰ m • 3 Preons'
                );

                const pQ = new THREE.Vector3(0, 3.4, 0);
                addMapNode(focus, pQ, 1.45, null, nodeIdx++);

                const preons = CAT.getChildren(focus.id);
                const pPositions = [];
                preons.forEach(function (pr, pi) {
                    const a = (pi / preons.length) * Math.PI * 2 + 0.4;
                    const pp = new THREE.Vector3(Math.cos(a) * 3.8, -2.2, Math.sin(a) * 3.8);
                    pPositions.push(pp);
                    addMapNode(pr, pp, 0.72, null, nodeIdx++);
                    addArc(pQ, pp, pr.rimColor, 0.48, 0.6);
                });
                for (let i = 0; i < pPositions.length; i++) {
                    addLine(pPositions[i], pPositions[(i + 1) % pPositions.length], preons[i].rimColor, 0.35);
                }

                state.targetDist = 17.5;
                state.target.set(0, 0.5, 0);
            } else if (focus.kind === 'preon') {
                // Preon -> Sub-Quantum All Dimensions Ladder (Basiparticle -> Planck String -> Uqraek Fiber -> Derivator)
                const subKids = CAT.getVisibleChildren(focus.id);
                addTierRing(4.2, 4.0, focus.coreColor, focus.name, focus.diameterLabel);
                addTierRing(-1.6, 6.6, 0x38bdf8, 'Sub-Planck Quantum Structure', subKids.length + ' Sub-Preon Layers');
                const pPr = new THREE.Vector3(0, 4.2, 0);
                addMapNode(focus, pPr, 1.45, null, nodeIdx++);
                subKids.slice(0, 8).forEach(function (sk, si) {
                    const cnt = Math.min(subKids.length, 8);
                    const a = (si / cnt) * Math.PI * 2 + 0.35;
                    const sp = cnt === 1
                        ? new THREE.Vector3(0, -1.6, 0)
                        : new THREE.Vector3(Math.cos(a) * 5.2, -1.6, Math.sin(a) * 5.2);
                    addMapNode(sk, sp, 0.95, null, nodeIdx++);
                    addArc(pPr, sp, sk.rimColor || 0x38bdf8, 0.48, 0.5);
                });
                state.targetDist = 20.5;
                state.target.set(0, 1.0, 0);
            }

            if (callbacks && callbacks.onFocusChange) {
                callbacks.onFocusChange(state.focusId);
            }
        }

        function evalOrbitPos(orb, angle) {
            const cx = Math.cos(angle) * orb.radius;
            const cz = Math.sin(angle) * orb.radius;
            const cosX = Math.cos(orb.tiltX);
            const sinX = Math.sin(orb.tiltX);
            const y1 = -cz * sinX;
            const z1 = cz * cosX;
            const cosZ = Math.cos(orb.tiltZ);
            const sinZ = Math.sin(orb.tiltZ);
            const x2 = cx * cosZ - y1 * sinZ;
            const y2 = cx * sinZ + y1 * cosZ;
            return new THREE.Vector3(orb.center.x + x2, orb.center.y + y2, orb.center.z + z1);
        }

        function setFocus(id) {
            buildFocusLayout(id);
            if (!state.active) {
                setActive(false);
            }
        }

        // Pointer & Touch Interaction
        let dragMode = null;
        let lastX = 0, lastY = 0, movedPixels = 0;
        const activePointers = new Map();
        let lastPinchDist = null;
        const raycaster = new THREE.Raycaster();
        const ndc = new THREE.Vector2();

        function setHovered(id) {
            if (state.hoveredId === id) return;
            state.hoveredId = id;
            canvas.style.cursor = id ? 'pointer' : 'grab';
            if (callbacks && callbacks.onHover) callbacks.onHover(id);
        }

        function pickAt(clientX, clientY) {
            const rect = canvas.getBoundingClientRect();
            ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
            ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
            raycaster.setFromCamera(ndc, camera);
            const hits = raycaster.intersectObjects(hitMeshes, false);
            return hits.length ? hits[0].object.userData.objectId : null;
        }

        function onPointerDown(e) {
            if (!state.active) return;
            canvas.setPointerCapture(e.pointerId);
            activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

            if (activePointers.size === 2) {
                const pts = Array.from(activePointers.values());
                lastPinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
                dragMode = 'pinch';
                return;
            }
            lastX = e.clientX;
            lastY = e.clientY;
            movedPixels = 0;
            dragMode = (e.button === 2 || e.shiftKey) ? 'pan' : 'orbit';
        }

        function onPointerMove(e) {
            if (!state.active) return;
            if (!activePointers.has(e.pointerId)) {
                setHovered(pickAt(e.clientX, e.clientY));
                return;
            }
            activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

            if (activePointers.size === 2 && dragMode === 'pinch') {
                const pts = Array.from(activePointers.values());
                const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
                if (lastPinchDist && dist > 0) {
                    state.targetDist = clamp(state.targetDist * (lastPinchDist / dist), 8.5, 48);
                }
                lastPinchDist = dist;
                return;
            }

            const dx = e.clientX - lastX;
            const dy = e.clientY - lastY;
            lastX = e.clientX;
            lastY = e.clientY;
            movedPixels += Math.hypot(dx, dy);
            if (movedPixels > 3) state.userInteracted = true;

            if (dragMode === 'orbit') {
                state.targetYaw -= dx * 0.006;
                state.targetPitch = clamp(state.targetPitch + dy * 0.006, -1.25, 1.25);
            } else if (dragMode === 'pan') {
                const forward = new THREE.Vector3();
                camera.getWorldDirection(forward);
                const right = new THREE.Vector3().crossVectors(forward, camera.up).normalize();
                const up = new THREE.Vector3().crossVectors(right, forward).normalize();
                const panSpeed = state.dist * 0.0014;
                state.target.addScaledVector(right, -dx * panSpeed);
                state.target.addScaledVector(up, dy * panSpeed);
            }
        }

        function onPointerUp(e) {
            if (!activePointers.has(e.pointerId)) return;
            const wasClick = state.active && dragMode === 'orbit' && movedPixels < 6 && activePointers.size === 1;
            activePointers.delete(e.pointerId);
            if (activePointers.size < 2) lastPinchDist = null;
            if (activePointers.size === 0) dragMode = null;

            if (wasClick) {
                const picked = pickAt(e.clientX, e.clientY);
                if (picked && callbacks && callbacks.onEnterObject) {
                    callbacks.onEnterObject(picked);
                }
            }
        }

        function onWheel(e) {
            if (!state.active) return;
            e.preventDefault();
            const factor = Math.pow(1.0015, clamp(e.deltaY, -160, 160));
            state.targetDist = clamp(state.targetDist * factor, 8.5, 48);
        }

        function onContextMenu(e) {
            if (state.active) e.preventDefault();
        }

        canvas.addEventListener('pointerdown', onPointerDown);
        canvas.addEventListener('pointermove', onPointerMove);
        canvas.addEventListener('pointerup', onPointerUp);
        canvas.addEventListener('pointercancel', onPointerUp);
        canvas.addEventListener('wheel', onWheel, { passive: false });
        canvas.addEventListener('contextmenu', onContextMenu);

        function resetCamera() {
            state.targetYaw = 0.45;
            state.targetPitch = 0.28;
            state.userInteracted = false;
            buildFocusLayout(state.focusId);
        }

        function setSelected(id) { state.selectedId = id; }

        function setActive(isActive) {
            state.active = isActive;
            if (!isActive) {
                setHovered(null);
                mapNodes.forEach(function (n) { n.labelEl.style.display = 'none'; });
                tierLabels.forEach(function (tl) { tl.el.style.display = 'none'; });
            }
        }

        const projected = new THREE.Vector3();

        function update(dt, animTime, width, height) {
            camera.aspect = width / Math.max(1, height);
            camera.updateProjectionMatrix();

            if (!state.userInteracted) {
                state.targetYaw += dt * 0.08;
            }

            const damp = 1 - Math.exp(-10 * dt);
            state.yaw += (state.targetYaw - state.yaw) * damp;
            state.pitch += (state.targetPitch - state.pitch) * damp;
            state.dist += (state.targetDist - state.dist) * damp;

            const cosP = Math.cos(state.pitch);
            camera.position.set(
                state.target.x + Math.sin(state.yaw) * cosP * state.dist,
                state.target.y + Math.sin(state.pitch) * state.dist,
                state.target.z + Math.cos(state.yaw) * cosP * state.dist
            );
            camera.lookAt(state.target);

            for (let i = 0; i < shaderMaterials.length; i++) {
                const u = shaderMaterials[i].uniforms;
                if (u && u.uTime) {
                    u.uTime.value = animTime;
                }
            }

            for (let i = 0; i < mapNodes.length; i++) {
                const n = mapNodes[i];
                const obj = n.obj;
                const hover = state.hoveredId === obj.id;
                const selected = state.selectedId === obj.id;

                if (n.orbitSpec) {
                    if (!hover) n.orbitAngle += dt * n.orbitSpec.speed;
                    n.root.position.copy(evalOrbitPos(n.orbitSpec, n.orbitAngle));
                } else {
                    n.root.position.y = n.basePos.y + Math.sin(animTime * 1.25 + n.phase) * 0.13;
                }

                if (obj.id === 'earth') {
                    n.mesh.rotation.y = (65 * Math.PI) / 180 + animTime * 0.14;
                } else if (obj.kind === 'star' || obj.kind === 'planet' || obj.kind === 'dwarf_planet') {
                    n.mesh.rotation.y = animTime * (obj.rotationSpeed ? obj.rotationSpeed * 1.4 : 0.12);
                } else if (obj.kind === 'manhole_cover') {
                    n.mesh.rotation.x = animTime * 0.65;
                    n.mesh.rotation.z = animTime * 0.9;
                } else if (obj.kind === 'moon' && n.orbitSpec) {
                    const dx = n.orbitSpec.center.x - n.root.position.x;
                    const dz = n.orbitSpec.center.z - n.root.position.z;
                    n.mesh.rotation.y = Math.atan2(-dz, dx);
                } else if (obj.isAllDimensions) {
                    n.mesh.rotation.y = animTime * 0.16;
                    if (obj.kind === 'ad_box' || obj.kind === 'ad_polyhedron') {
                        n.mesh.rotation.x = Math.sin(animTime * 0.22 + n.phase) * 0.16;
                    }
                }
                n.miniGroup.rotation.y = animTime * 0.7;
                n.miniGroup.rotation.x = animTime * 0.3;

                const scaleMul = hover ? 1.15 : 1.0;
                n.mesh.scale.setScalar(n.mapRadius * scaleMul);
                if (n.plumeMesh) {
                    n.plumeMesh.scale.setScalar(n.mapRadius * 2.2 * scaleMul);
                    n.plumeMesh.quaternion.copy(camera.quaternion);
                }
                n.glow.scale.setScalar(n.mapRadius * (hover ? 4.1 : 3.2));
                n.glow.material.opacity = obj.kind === 'star' ? (hover ? 0.35 : 0.18) : (hover ? 0.92 : 0.65);

                n.reticle.visible = hover || selected;
                if (n.reticle.visible) {
                    n.reticle.rotation.y = animTime * 0.9;
                    n.reticle.rotation.x = Math.sin(animTime * 0.7) * 0.25;
                }
                n.baseRing.rotation.y = -animTime * 0.32;

                projected.copy(n.root.position);
                projected.y -= n.mapRadius + 0.5;
                projected.project(camera);

                if (projected.z > -1 && projected.z < 1) {
                    const sx = (projected.x * 0.5 + 0.5) * width;
                    const sy = (-projected.y * 0.5 + 0.5) * height;
                    n.labelEl.style.display = 'flex';
                    n.labelEl.style.transform = 'translate(-50%, -50%) translate3d(' + sx.toFixed(1) + 'px,' + sy.toFixed(1) + 'px,0)';
                    n.labelEl.classList.toggle('is-hovered', hover);
                    n.labelEl.classList.toggle('is-selected', selected);
                } else {
                    n.labelEl.style.display = 'none';
                }
            }

            tierLabels.forEach(function (tl) {
                const angle = state.yaw + Math.PI * 0.42;
                projected.set(Math.sin(angle) * tl.radius, tl.y, Math.cos(angle) * tl.radius);
                projected.project(camera);
                if (projected.z > -1 && projected.z < 1) {
                    const sx = (projected.x * 0.5 + 0.5) * width;
                    const sy = (-projected.y * 0.5 + 0.5) * height;
                    tl.el.style.display = 'flex';
                    tl.el.style.transform = 'translate(-50%, -50%) translate3d(' + sx.toFixed(1) + 'px,' + sy.toFixed(1) + 'px,0)';
                } else {
                    tl.el.style.display = 'none';
                }
            });
        }

        function render(renderer) { renderer.render(scene, camera); }

        function refresh() {
            buildFocusLayout(state.focusId);
            if (!state.active) setActive(false);
        }

        // Build initial Earth -> Pacific Ocean -> H2O macro overview (per user preference: stay at Earth-Moon!)
        buildFocusLayout('earth');

        return {
            scene: scene,
            camera: camera,
            state: state,
            setActive: setActive,
            setSelected: setSelected,
            setFocus: setFocus,
            refresh: refresh,
            resetCamera: resetCamera,
            update: update,
            render: render
        };
    }

    function buildMapStarfield() {
        const count = 750;
        const positions = new Float32Array(count * 3);
        const colors = new Float32Array(count * 3);
        const palette = [
            new THREE.Color(0x93c5fd),
            new THREE.Color(0xfde68a),
            new THREE.Color(0xc4b5fd),
            new THREE.Color(0x67e8f9)
        ];
        for (let i = 0; i < count; i++) {
            const u = Math.random();
            const v = Math.random();
            const theta = 2 * Math.PI * u;
            const phi = Math.acos(2 * v - 1);
            const r = 75 + Math.random() * 140;
            positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
            positions[i * 3 + 1] = r * Math.cos(phi);
            positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

            const c = palette[i % palette.length];
            const b = 0.4 + Math.random() * 0.6;
            colors[i * 3] = c.r * b;
            colors[i * 3 + 1] = c.g * b;
            colors[i * 3 + 2] = c.b * b;
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        const mat = new THREE.PointsMaterial({
            size: 0.7, vertexColors: true, transparent: true, opacity: 0.72, depthWrite: false
        });
        return new THREE.Points(geo, mat);
    }

    global.MOE_MAP_VIEW = { createMapView: createMapView };
})(window);
