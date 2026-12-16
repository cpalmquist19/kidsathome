/**
 * The Map of Everything — Arbitrary-Scale Floating-Origin 3D Space Explorer
 *
 * Renders all 249 particles of an H2O Water Molecule (Molecule -> Atoms ->
 * Nuclei / Electrons -> Protons & Neutrons -> Quarks -> Preons) at true
 * physical scales spanning 10^-20 m to 10^-9 m with zero floating-point jitter
 * and zero per-frame geometry GC.
 */
(function (global) {
    'use strict';

    const CAT = global.MOE_CATALOG;
    const SHADERS = global.MOE_SHADERS;

    function clamp(v, lo, hi) {
        return v < lo ? lo : v > hi ? hi : v;
    }

    function smoothstep(edge0, edge1, x) {
        const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
        return t * t * (3 - 2 * t);
    }

    function easeInOutCubic(t) {
        return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    }

    function createSpaceView(canvas, labelLayer, callbacks) {
        const scene = new THREE.Scene();
        scene.background = new THREE.Color(0x040712);

        const camera = new THREE.PerspectiveCamera(52, 1, 0.018, 4200);
        const orbitDist = 4.4;

        const QUALITY = global.MOE_QUALITY;
        const TEX = global.MOE_TEXTURES;
        const SWARM = global.MOE_SWARM;
        const UNI_RENDERER = global.MOE_UNIVERSE_RENDERER;
        const preset = QUALITY ? QUALITY.getActivePreset() : {
            sphereSegsHero: [64, 48], sphereSegsPlanet: [56, 36], sphereSegsMoon: [36, 24], ringSegments: 96, starCount: 5500
        };

        // WebGL2 GPU Keplerian Swarm for all ~1.60M real MPC/JPL asteroids, Trojans, KBOs & comets!
        const swarm = SWARM ? SWARM.createSwarmRenderer(scene, function (stats) {
            if (callbacks && callbacks.onSwarmStats) callbacks.onSwarmStats(stats);
        }) : null;

        // Scale-gated GPU Universe Renderer (109K HYG Stars + 6.5K Exoplanets + 12K OpenNGC + 3D Milky Way + 93-Gly Cosmic Web!)
        const universeRenderer = UNI_RENDERER ? UNI_RENDERER.createUniverseRenderer(scene) : null;

        // Ambient Milky Way Sky Dome + Multi-Magnitude Spectral Starfield fixed around camera
        const starObj = buildStarfield(preset.starCount || 5500, TEX);
        const starGroup = starObj.group;
        const starMat = starObj.mat;
        const mwMat = starObj.mwMat;
        scene.add(starGroup);

        if (universeRenderer && universeRenderer.onStarsReady) {
            universeRenderer.onStarsReady(function (info) {
                starObj.syncWithRealStars(info);
            });
        }

        // Background color palette for smooth Space -> Liquid Water -> Sunlit Pacific -> Orbital Space transitions
        const bgSpace = new THREE.Color(0x040712);
        const bgLiquid = new THREE.Color(0x041e3c);
        const bgOcean = new THREE.Color(0x054672);
        const bgCur = new THREE.Color(0x040712);

        // Scale-specific immersive Pacific Ocean environments:
        //  1) Neighboring liquid H2O molecules surrounding our single H2O molecule
        const waterSwarm = buildWaterMoleculeSwarm();
        waterSwarm.group.visible = false;
        scene.add(waterSwarm.group);

        //  2) Microscopic seawater plankton & bubbles inside the water droplet
        const microMarine = buildMicroMarineParticles();
        microMarine.group.visible = false;
        scene.add(microMarine.group);

        //  3) Sunlit Underwater Pacific Ocean (rippling waves overhead, god-rays, bubbles, fish, manta ray, blue whale!)
        const underwaterPacific = buildUnderwaterPacificScene();
        underwaterPacific.group.visible = false;
        scene.add(underwaterPacific.group);

        // Endless multi-decade fading scale reference rings
        const scaleGridGroup = new THREE.Group();
        const gridLayerA = buildDecadeGrid(0x38bdf8);
        const gridLayerB = buildDecadeGrid(0x818cf8);
        scaleGridGroup.add(gridLayerA);
        scaleGridGroup.add(gridLayerB);
        scene.add(scaleGridGroup);

        // Shared geometries (scaled to active hardware preset)
        const sphereHeroGeo = new THREE.SphereGeometry(1, preset.sphereSegsHero[0], preset.sphereSegsHero[1]);
        const spherePlanetGeo = new THREE.SphereGeometry(1, preset.sphereSegsPlanet[0], preset.sphereSegsPlanet[1]);
        const sphereMoonGeo = new THREE.SphereGeometry(1, preset.sphereSegsMoon[0], preset.sphereSegsMoon[1]);
        const sphereHiGeo = new THREE.SphereGeometry(1, 36, 26);
        const sphereLoGeo = new THREE.SphereGeometry(1, 20, 14);
        const galaxyPlaneGeo = new THREE.PlaneGeometry(2, 2);
        galaxyPlaneGeo.rotateX(-Math.PI / 2);
        const plumePlaneGeo = new THREE.PlaneGeometry(2, 2);
        const manholeGeo = SHADERS.createManholeCoverGeometry();
        const hitGeo = new THREE.SphereGeometry(1, 10, 8);
        const hitMat = new THREE.MeshBasicMaterial({ visible: false });

        const nodes = Object.create(null);
        const hitMeshes = [];
        const orbitalTracks = [];

        function isAdGeometricKind(kind) {
            return (
                kind === 'ad_box' || kind === 'ad_barrel' ||
                kind === 'ad_polyhedron' || kind === 'ad_ring' || kind === 'ad_fractal'
            );
        }

        function isCelestialKind(kind) {
            return (
                kind === 'star' || kind === 'planet' || kind === 'dwarf_planet' ||
                kind === 'moon' || kind === 'asteroid' || kind === 'comet' ||
                kind === 'spacecraft' || kind === 'manhole_cover' || kind === 'black_hole' ||
                kind === 'cosmic_shell' || kind === 'kerr_black_hole' || kind === 'pulsar' ||
                kind === 'nebula' || kind === 'galaxy' || kind === 'cmb_horizon' ||
                kind === 'white_hole' || kind === 'wormhole' || kind === 'dyson_swarm' ||
                kind === 'multiverse_bubble' || isAdGeometricKind(kind)
            );
        }

        function createNodeForObject(obj, idx) {
            if (nodes[obj.id]) return nodes[obj.id];
            const root = new THREE.Group();
            root.visible = false;
            scene.add(root);

            // Optional axial tilt pivot for spinning planets, rings, stars, and dwarf planets
            const bodyPivot = new THREE.Group();
            if (obj.axialTiltDeg) {
                bodyPivot.rotation.z = (obj.axialTiltDeg * Math.PI) / 180;
            }
            root.add(bodyPivot);

            let coreMat;
            let geo = sphereHiGeo;
            let renderOrder = 2;
            let atmoMesh = null;
            let coronaMesh = null;
            let plumeMesh = null;
            let ringMesh = null;
            let cometTail = null;
            let customMesh = null;
            let shaderMats = null;
            let spinPivots = null;

            if (obj.kind === 'star') {
                geo = obj.id === 'sun' ? sphereHeroGeo : spherePlanetGeo;
                const starPal = SHADERS.deriveStarEuvPalette(obj);
                const starSeed = obj.id === 'fictional_giganaurus' ? 0.0 : ((idx || 0) * 1.37 + 0.5);
                coreMat = SHADERS.createHypergiantStarMaterial(starPal, starSeed);
                renderOrder = 2;
                plumeMesh = new THREE.Mesh(plumePlaneGeo, SHADERS.createHypergiantPlumeMaterial(starPal, 0.455, starSeed));
                plumeMesh.renderOrder = 3;
                root.add(plumeMesh);
            } else if (obj.kind === 'kerr_black_hole') {
                const bh = SHADERS.createKerrBlackHoleGroup(obj.rimColor, obj.secondaryColor, obj.hasJet);
                customMesh = bh.group;
                shaderMats = bh.materials;
                coreMat = bh.materials[0];
                renderOrder = 4;
            } else if (obj.kind === 'white_hole') {
                const wh = SHADERS.createWhiteHoleGroup(obj.rimColor, obj.secondaryColor);
                customMesh = wh.group;
                shaderMats = wh.materials;
                coreMat = wh.materials[0];
                renderOrder = 4;
            } else if (obj.kind === 'pulsar') {
                const pl = SHADERS.createPulsarGroup(obj.coreColor);
                customMesh = pl.group;
                shaderMats = pl.materials;
                spinPivots = [pl.beamPivot];
                coreMat = pl.materials[0];
                renderOrder = 4;
            } else if (obj.kind === 'dyson_swarm') {
                const ds = SHADERS.createDysonSwarmGroup(obj.spectralColor);
                customMesh = ds.group;
                shaderMats = ds.materials;
                spinPivots = ds.pivots;
                coreMat = ds.materials[0];
                renderOrder = 4;
            } else if (obj.kind === 'wormhole') {
                geo = spherePlanetGeo;
                coreMat = SHADERS.createWormholeMaterial(obj.coreColor, obj.rimColor);
                renderOrder = 4;
            } else if (obj.kind === 'nebula') {
                geo = spherePlanetGeo;
                coreMat = SHADERS.createNebulaMaterial(obj.coreColor, obj.rimColor);
                renderOrder = 2;
            } else if (obj.kind === 'galaxy') {
                geo = galaxyPlaneGeo;
                coreMat = SHADERS.createGalaxyMaterial(obj.coreColor, obj.rimColor, obj.secondaryColor, obj.galaxyStyle || 'spiral');
                renderOrder = 1;
            } else if (obj.kind === 'cmb_horizon') {
                geo = sphereHeroGeo;
                coreMat = SHADERS.createCmbHorizonMaterial();
                if (TEX) TEX.bindTexture('planck_cmb', coreMat, 'uMap', 'uHasMap', { pinned: true });
                renderOrder = -1;
            } else if (obj.kind === 'multiverse_bubble') {
                geo = spherePlanetGeo;
                coreMat = SHADERS.createMultiverseBubbleMaterial(obj.coreColor, obj.rimColor, obj.bubbleSeed || (idx * 1.7 + 1.0));
                renderOrder = 1;
            } else if (obj.kind === 'ad_box') {
                const hb = SHADERS.createHyperBoxGroup(obj.coreColor, obj.rimColor, obj.secondaryColor, obj.bubbleSeed || (idx * 1.3 + 1.0));
                customMesh = hb.group;
                shaderMats = hb.materials;
                spinPivots = hb.pivots;
                coreMat = hb.materials[0];
                renderOrder = 1;
            } else if (obj.kind === 'ad_barrel') {
                const br = SHADERS.createBarrelGroup(obj.coreColor, obj.rimColor, obj.secondaryColor, obj.bubbleSeed || (idx * 1.3 + 2.0));
                customMesh = br.group;
                shaderMats = br.materials;
                spinPivots = br.pivots;
                coreMat = br.materials[0];
                renderOrder = 1;
            } else if (obj.kind === 'ad_polyhedron') {
                const pg = SHADERS.createPolyhedronGroup(obj.coreColor, obj.rimColor, obj.secondaryColor, obj.shapeHint, obj.name, obj.bubbleSeed || (idx * 1.3 + 3.0));
                customMesh = pg.group;
                shaderMats = pg.materials;
                spinPivots = pg.pivots;
                coreMat = pg.materials[0];
                renderOrder = 1;
            } else if (obj.kind === 'ad_ring') {
                const rg = SHADERS.createDimensionalRingGroup(obj.coreColor, obj.rimColor, obj.secondaryColor, obj.bubbleSeed || (idx * 1.3 + 4.0));
                customMesh = rg.group;
                shaderMats = rg.materials;
                spinPivots = rg.pivots;
                coreMat = rg.materials[0];
                renderOrder = 1;
            } else if (obj.kind === 'ad_fractal') {
                const fg = SHADERS.createFractalVerseGroup(obj.coreColor, obj.rimColor, obj.secondaryColor, obj.bubbleSeed || (idx * 1.3 + 5.0));
                customMesh = fg.group;
                shaderMats = fg.materials;
                spinPivots = fg.pivots;
                coreMat = fg.materials[0];
                renderOrder = 1;
            } else if (obj.kind === 'cosmic_shell') {
                geo = spherePlanetGeo;
                coreMat = SHADERS.createCosmicShellMaterial(obj.coreColor, obj.rimColor, obj.shellDensity || 3.4);
                renderOrder = 1;
            } else if (obj.kind === 'spacecraft') {
                customMesh = SHADERS.createSpacecraftMesh(obj.coreColor || 0xfbbf24);
                coreMat = SHADERS.createSolarBodyMaterial(obj, idx * 1.3);
                renderOrder = 3;
            } else if (obj.id === 'earth') {
                geo = sphereHeroGeo;
                coreMat = SHADERS.createPacificGlobeMaterial();
                if (TEX) {
                    TEX.bindTexture('earth', coreMat, 'uMap', null, { pinned: true });
                    TEX.bindTexture('earth_night', coreMat, 'uNightMap', 'uHasNightMap', { pinned: true });
                    TEX.bindTexture('earth_clouds', coreMat, 'uCloudMap', 'uHasCloudMap', { pinned: true });
                }
                renderOrder = 2;
                atmoMesh = new THREE.Mesh(
                    spherePlanetGeo,
                    SHADERS.createAtmosphereMaterial(obj.atmosphereColor, obj.atmosphereSunset, obj.atmosphereStrength)
                );
                atmoMesh.scale.setScalar(1.055);
                atmoMesh.renderOrder = 3;
                bodyPivot.add(atmoMesh);
            } else if (obj.id === 'moon') {
                geo = spherePlanetGeo;
                coreMat = SHADERS.createMoonMaterial();
                if (TEX) TEX.bindTexture('moon', coreMat, 'uMap', null, { pinned: true });
                renderOrder = 2;
            } else if (obj.kind === 'black_hole') {
                geo = spherePlanetGeo;
                coreMat = SHADERS.createBlackHoleMaterial();
                renderOrder = 4;
            } else if (obj.kind === 'manhole_cover') {
                geo = manholeGeo;
                coreMat = SHADERS.createSolarBodyMaterial(obj, idx * 1.9 + 7.0);
                renderOrder = 3;
            } else if (obj.kind === 'planet' || obj.kind === 'dwarf_planet' || obj.kind === 'moon' || obj.kind === 'asteroid' || obj.kind === 'comet') {
                geo = (obj.kind === 'planet') ? spherePlanetGeo : sphereMoonGeo;
                coreMat = SHADERS.createSolarBodyMaterial(obj, idx * 1.73 + 3.1);
                if (TEX && obj.textureKey) {
                    TEX.bindTexture(obj.textureKey, coreMat, 'uMap', 'uHasMap', { pinned: obj.kind === 'planet' });
                }
                renderOrder = 2;
                if (obj.atmosphereColor && obj.atmosphereStrength > 0.05) {
                    atmoMesh = new THREE.Mesh(
                        sphereMoonGeo,
                        SHADERS.createAtmosphereMaterial(obj.atmosphereColor, obj.atmosphereSunset, obj.atmosphereStrength)
                    );
                    atmoMesh.scale.setScalar(1.055);
                    atmoMesh.renderOrder = 3;
                    bodyPivot.add(atmoMesh);
                }
                if (obj.rings) {
                    const rGeo = new THREE.RingGeometry(obj.rings.innerRatio, obj.rings.outerRatio, preset.ringSegments || 96, 1);
                    const rMat = SHADERS.createPlanetaryRingMaterial(obj.rings);
                    if (TEX && obj.rings.textureKey) {
                        TEX.bindTexture(obj.rings.textureKey, rMat, 'uMap', 'uHasMap', {
                            pinned: true, wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping
                        });
                    }
                    ringMesh = new THREE.Mesh(rGeo, rMat);
                    ringMesh.rotation.x = Math.PI / 2; // Lies in equatorial plane of bodyPivot!
                    ringMesh.renderOrder = 4;
                    bodyPivot.add(ringMesh);
                }
                if (obj.kind === 'comet') {
                    cometTail = SHADERS.createCometTailGroup();
                    cometTail.group.visible = false;
                    cometTail.group.renderOrder = 4;
                    root.add(cometTail.group);
                }
            } else if (obj.kind === 'ocean_basin') {
                coreMat = SHADERS.createShellBubbleMaterial(
                    obj.coreColor, obj.rimColor, obj.secondaryColor,
                    { opacity: 0.0, waveDensity: 2.0 }
                );
                renderOrder = 4;
            } else if (obj.kind === 'ocean_zone') {
                coreMat = SHADERS.createShellBubbleMaterial(
                    obj.coreColor, obj.rimColor, obj.secondaryColor,
                    { opacity: 0.42, waveDensity: 2.0 }
                );
                renderOrder = 6;
            } else if (obj.kind === 'droplet') {
                coreMat = SHADERS.createWaterDropletMaterial(0.84);
                renderOrder = 7;
            } else if (obj.kind === 'molecule' || obj.kind === 'atom' || obj.kind === 'nucleus') {
                coreMat = SHADERS.createShellBubbleMaterial(
                    obj.coreColor,
                    obj.rimColor,
                    obj.secondaryColor,
                    {
                        opacity: obj.kind === 'molecule' ? 0.78 : 0.72,
                        waveDensity: obj.kind === 'molecule' ? 2.2 : 2.8
                    }
                );
                renderOrder = obj.kind === 'molecule' ? 8 : (obj.kind === 'atom' ? 7 : 6);
            } else if (obj.kind === 'proton') {
                coreMat = SHADERS.createProtonShellMaterial(0.76);
                renderOrder = 5;
            } else if (obj.kind === 'neutron') {
                coreMat = SHADERS.createNeutronShellMaterial(0.76);
                renderOrder = 5;
            } else if (obj.kind === 'quark') {
                geo = sphereLoGeo;
                coreMat = SHADERS.createQuantumCoreMaterial(
                    obj.coreColor,
                    obj.rimColor,
                    obj.secondaryColor,
                    { shellMode: true, pulseSpeed: 1.05, seed: idx * 1.7 }
                );
                renderOrder = 4;
            } else if (obj.kind === 'electron') {
                coreMat = SHADERS.createQuantumCoreMaterial(
                    obj.coreColor,
                    obj.rimColor,
                    obj.secondaryColor,
                    { shellMode: true, pulseSpeed: 1.65, seed: idx * 2.3 }
                );
                renderOrder = 4;
            } else {
                // Preon
                geo = sphereLoGeo;
                coreMat = SHADERS.createQuantumCoreMaterial(
                    obj.coreColor,
                    obj.rimColor,
                    obj.secondaryColor,
                    { shellMode: false, pulseSpeed: 1.55, seed: idx * 1.3 }
                );
                renderOrder = 2;
            }

            const coreMesh = customMesh || new THREE.Mesh(geo, coreMat);
            coreMesh.renderOrder = renderOrder;
            if (obj.id === 'earth') {
                // Keep Central Pacific (-155 deg W) aligned to +Z so Earth -> Pacific Ocean zoom stays exact!
                coreMesh.rotation.y = (65 * Math.PI) / 180;
                // Keep Earth's bodyPivot un-tilted so Pacific Ocean at (0,0,+R) matches texture exactly
                bodyPivot.rotation.z = 0;
            }
            bodyPivot.add(coreMesh);

            // Inner tight halo around cores
            let coreGlow = null;
            if (obj.kind === 'quark' || obj.kind === 'preon' || obj.kind === 'electron' || obj.kind === 'star' || obj.kind === 'black_hole' || obj.kind === 'kerr_black_hole' || obj.kind === 'white_hole' || obj.kind === 'pulsar' || obj.kind === 'comet') {
                const gCol = obj.id === 'sun' ? 0xffe49e : (obj.kind === 'comet' ? 0xbae6fd : (obj.rimColor || 0xffe49e));
                coreGlow = SHADERS.createGlowSprite(gCol, obj.kind === 'star' ? 0.92 : 0.78);
                coreGlow.renderOrder = 3;
                root.add(coreGlow);
            }

            // Outer aura / dressed gluon cloud / electron wavepacket / celestial locator beacon
            let auraSprite = null;
            let auraInnerSprite = null;
            let nucleusBeacon = null;

            if (obj.kind === 'quark' || obj.kind === 'electron') {
                auraSprite = SHADERS.createGlowSprite(obj.coreColor, 0.0);
                auraSprite.renderOrder = 1;
                root.add(auraSprite);

                auraInnerSprite = SHADERS.createGlowSprite(obj.rimColor, 0.0);
                auraInnerSprite.renderOrder = 2;
                root.add(auraInnerSprite);
            } else if (obj.kind === 'proton' || obj.kind === 'neutron' || obj.kind === 'nucleus') {
                auraSprite = SHADERS.createGlowSprite(obj.rimColor, 0.22);
                auraSprite.renderOrder = 1;
                root.add(auraSprite);

                const parentObj = obj.parentId ? CAT.getObject(obj.parentId) : null;
                if (obj.kind === 'nucleus' || (parentObj && parentObj.kind === 'atom')) {
                    nucleusBeacon = SHADERS.createGlowSprite(
                        obj.kind === 'nucleus' ? 0xfda4af : 0xe0f2fe,
                        0.0
                    );
                    nucleusBeacon.renderOrder = 3;
                    root.add(nucleusBeacon);
                }
            } else if (isCelestialKind(obj.kind)) {
                const beaconColor = obj.kind === 'star'
                    ? (obj.rimColor || 0xfff3c4)
                    : (obj.isHypothetical ? 0xe879f9 : (obj.rimColor || 0x7dd3fc));
                nucleusBeacon = SHADERS.createGlowSprite(beaconColor, 0.0);
                nucleusBeacon.renderOrder = 5;
                root.add(nucleusBeacon);
            } else if (obj.kind === 'atom' || obj.kind === 'molecule' || obj.kind === 'droplet' || obj.kind === 'ocean_zone' || obj.kind === 'ocean_basin') {
                auraSprite = SHADERS.createGlowSprite(obj.coreColor, 0.16);
                auraSprite.renderOrder = 1;
                root.add(auraSprite);

                if (obj.kind === 'ocean_basin' || obj.kind === 'ocean_zone' || obj.kind === 'droplet' || obj.kind === 'molecule') {
                    nucleusBeacon = SHADERS.createGlowSprite(
                        obj.kind === 'ocean_basin' ? 0x38bdf8 : (obj.kind === 'ocean_zone' ? 0x67e8f9 : 0xbae6fd),
                        0.0
                    );
                    nucleusBeacon.renderOrder = 4;
                    root.add(nucleusBeacon);
                }
            }

            // Focus reticle ring
            const focusRing = SHADERS.createRingLine(1.35, obj.isHypothetical ? 0xe879f9 : obj.coreColor, 0.55, 64);
            focusRing.visible = false;
            root.add(focusRing);

            // Clickable hit sphere
            const hitMesh = new THREE.Mesh(hitGeo, hitMat);
            hitMesh.userData = { objectId: obj.id };
            root.add(hitMesh);
            hitMeshes.push(hitMesh);

            // Floating clickable 2D screen-space label
            const labelEl = document.createElement('button');
            labelEl.type = 'button';
            labelEl.className = 'space-label' + (obj.isHypothetical ? ' is-hypothetical' : '');
            const hypTag = obj.isFictional
                ? '<span class="fic-tag">FIC</span>'
                : (obj.isHypothetical ? '<span class="hyp-tag">HYP</span>' : '');
            labelEl.innerHTML =
                '<span class="dot" style="background:' + obj.accentHex + ';box-shadow:0 0 8px ' + obj.accentHex + '"></span>' +
                '<span class="name">' + obj.name + '</span>' +
                hypTag +
                '<span class="dist"></span>';
            labelEl.style.display = 'none';
            labelEl.addEventListener('click', function (e) {
                e.stopPropagation();
                flyTo(obj.id, false, undefined, { recordHistory: true, showToast: true });
            });
            labelLayer.appendChild(labelEl);

            const entry = {
                obj: obj,
                root: root,
                bodyPivot: bodyPivot,
                coreMesh: coreMesh,
                coreMat: coreMat,
                atmoMesh: atmoMesh,
                coronaMesh: coronaMesh,
                plumeMesh: plumeMesh,
                ringMesh: ringMesh,
                cometTail: cometTail,
                shaderMats: shaderMats,
                spinPivots: spinPivots,
                coreGlow: coreGlow,
                auraSprite: auraSprite,
                auraInnerSprite: auraInnerSprite,
                nucleusBeacon: nucleusBeacon,
                focusRing: focusRing,
                hitMesh: hitMesh,
                labelEl: labelEl,
                distSpan: labelEl.querySelector('.dist'),
                relPos: new THREE.Vector3(),
                relRadius: 1,
                distUnits: 9999
            };
            nodes[obj.id] = entry;

            // Register orbital track if this object orbits a parent
            if (obj.scaleOrbit && obj.parentId) {
                const track = buildOrbitalTrack(obj.scaleOrbit, obj.rimColor || 0xfef08a, obj.coreColor || 0xc084fc);
                track.group.visible = false;
                scene.add(track.group);
                orbitalTracks.push({
                    obj: obj,
                    parentId: obj.parentId,
                    kind: 'scale_orbit',
                    track: track
                });
            } else if (obj.orbit && obj.parentId && (obj.kind === 'electron' || isCelestialKind(obj.kind))) {
                addOrbitalTrackForObject(obj);
            }

            return entry;
        }

        function addOrbitalTrackForObject(obj) {
            if (obj.orbit.kepler || obj.orbit.escape) {
                const track = buildKeplerOrbitalTrack(obj);
                track.group.visible = false;
                scene.add(track.group);
                orbitalTracks.push({
                    obj: obj,
                    parentId: obj.parentId,
                    kind: 'kepler',
                    track: track
                });
            } else {
                const headCol = obj.kind === 'moon' ? 0xf1f5f9 : 0xfbbf24;
                const tailCol = obj.kind === 'moon' ? 0x94a3b8 : 0x38bdf8;
                const track = buildOrbitalTrack(obj.orbit, headCol, tailCol);
                track.group.visible = false;
                scene.add(track.group);
                orbitalTracks.push({
                    obj: obj,
                    parentId: obj.parentId,
                    kind: 'circular',
                    track: track
                });
            }
        }

        // Build 3D visual nodes for hero objects (skip lazy minor moons & lazy leaf verses until near camera scale!)
        CAT.OBJECTS.forEach(function (obj, idx) {
            if (!obj.isMinorMoon && !obj.isLazyNode) createNodeForObject(obj, idx);
        });

        // Lightweight single-draw-call GPU point cloud for all 443 outer minor planetary moons!
        const minorMoonMax = 520;
        const minorMoonPos = new Float32Array(minorMoonMax * 3);
        const minorMoonCol = new Float32Array(minorMoonMax * 3);
        const minorMoonSize = new Float32Array(minorMoonMax);
        const minorMoonGeo = new THREE.BufferGeometry();
        minorMoonGeo.setAttribute('position', new THREE.BufferAttribute(minorMoonPos, 3));
        minorMoonGeo.setAttribute('color', new THREE.BufferAttribute(minorMoonCol, 3));
        minorMoonGeo.setAttribute('aSize', new THREE.BufferAttribute(minorMoonSize, 1));
        minorMoonGeo.setDrawRange(0, 0);
        const minorMoonMat = SHADERS.createSpectralStarfieldMaterial();
        const minorMoonPoints = new THREE.Points(minorMoonGeo, minorMoonMat);
        minorMoonPoints.frustumCulled = false;
        minorMoonPoints.visible = false;
        scene.add(minorMoonPoints);
        const minorMoonColTmp = new THREE.Color();

        // Build ZERO-GC dynamic bond tubes:
        //  1) Covalent O-H bonds inside H2O
        //  2) Gluon flux tubes inside every Proton & Neutron
        //  3) Preon hypercolor filaments inside every Quark
        const bondList = [];

        CAT.COVALENT_BONDS.forEach(function (cb, idx) {
            const mat = SHADERS.createFluxTubeMaterial(cb.colorA, cb.colorB, 2.2);
            const dyn = SHADERS.createDynamicTube(mat, 18, 8);
            dyn.mesh.visible = false;
            dyn.mesh.renderOrder = 3;
            scene.add(dyn.mesh);
            bondList.push({
                a: cb.a, b: cb.b, kind: 'covalent', bow: 0.05, phase: idx * 1.6,
                mat: mat, dyn: dyn
            });
        });

        CAT.OBJECTS.forEach(function (obj, idx) {
            if (obj.kind === 'proton' || obj.kind === 'neutron') {
                const quarks = CAT.getChildren(obj.id);
                for (let i = 0; i < quarks.length; i++) {
                    const a = quarks[i];
                    const b = quarks[(i + 1) % quarks.length];
                    const mat = SHADERS.createFluxTubeMaterial(a.coreColor, b.coreColor, 3.2);
                    const dyn = SHADERS.createDynamicTube(mat, 12, 6);
                    dyn.mesh.visible = false;
                    dyn.mesh.renderOrder = 2;
                    scene.add(dyn.mesh);
                    bondList.push({
                        a: a.id, b: b.id, kind: 'gluon', bow: 0.22, phase: (idx + i) * 1.1,
                        mat: mat, dyn: dyn
                    });
                }
            } else if (obj.kind === 'quark' || obj.kind === 'electron') {
                const preons = CAT.getChildren(obj.id);
                for (let i = 0; i < preons.length; i++) {
                    const a = preons[i];
                    const b = preons[(i + 1) % preons.length];
                    const mat = SHADERS.createFluxTubeMaterial(a.rimColor, b.rimColor, 4.3);
                    const dyn = SHADERS.createDynamicTube(mat, 10, 5);
                    dyn.mesh.visible = false;
                    dyn.mesh.renderOrder = 2;
                    scene.add(dyn.mesh);
                    bondList.push({
                        a: a.id, b: b.id, kind: 'preon', bow: 0.16, phase: (idx + i) * 1.3,
                        mat: mat, dyn: dyn
                    });
                }
            }
        });

        // Navigation & Camera State (stays centered on Earth & Moon by default!)
        const state = {
            active: false,
            anchorId: 'earth',
            selectedId: 'earth',
            pivotVec: CAT.vecZero(),
            logScale: 6.55,
            targetLogScale: 6.55,
            yaw: 0.45,
            pitch: 0.24,
            targetYaw: 0.45,
            targetPitch: 0.24,
            showLabels: true,
            showGrid: true,
            freeRoam: false,
            flyAnim: null,
            keys: Object.create(null),
            simTime: 0,
            simDays: 0
        };

        // Pointer, Touch & Universal 1-Tap Point-Cloud Flight Interaction
        let dragMode = null;
        let lastX = 0, lastY = 0, movedPixels = 0;
        let startDownX = 0, startDownY = 0, pointerDownTime = 0;
        let gestureHadMultiTouch = false;
        let lastHoverCheckTime = 0;
        let tapFlightSeq = 0;
        const activePointers = new Map();
        let lastPinchDist = null;
        const raycaster = new THREE.Raycaster();
        const ndc = new THREE.Vector2();
        const pickProjTmp = new THREE.Vector3();

        // Warp-Back Navigation History Stack (makes 1-tap flight into dense 1.7M-dot clusters zero-penalty!)
        const historyStack = [];
        const MAX_HISTORY = 32;

        // Bounded LRU tracking for dynamically materialized catalog & procedural objects
        const dynamicGroups = [];
        const MAX_DYNAMIC_GROUPS = 28;

        function getCurrentViewLabel() {
            const selObj = CAT.getObject(state.selectedId || state.anchorId);
            if (state.logScale >= 260.0 && selObj && selObj.isAllDimensions) return selObj.name;
            if (state.logScale >= 27.4 && selObj && selObj.isAllDimensions) return selObj.name;
            if (state.logScale >= 24.1) return 'Universe View';
            if (state.logScale >= 19.3) return 'Milky Way';
            if (state.logScale >= 15.1) return 'Starfield';
            if (state.logScale >= 10.2 && (!selObj || selObj.id === 'sun')) return 'Solar System';
            return (selObj && selObj.name) ? selObj.name : 'Previous View';
        }

        function notifyHistoryChange() {
            if (callbacks && callbacks.onHistoryChange) {
                const top = historyStack.length ? historyStack[historyStack.length - 1] : null;
                callbacks.onHistoryChange({
                    count: historyStack.length,
                    canGoBack: historyStack.length > 0,
                    backLabel: top ? top.label : ''
                });
            }
        }

        function recordHistorySnapshot() {
            const top = historyStack.length ? historyStack[historyStack.length - 1] : null;
            if (
                top &&
                top.anchorId === state.anchorId &&
                top.selectedId === state.selectedId &&
                Math.abs(top.logScale - state.logScale) < 0.08
            ) {
                return;
            }
            historyStack.push({
                anchorId: state.anchorId,
                selectedId: state.selectedId,
                pivotVec: CAT.vecClone(state.pivotVec),
                logScale: state.logScale,
                yaw: state.yaw,
                pitch: state.pitch,
                freeRoam: state.freeRoam,
                label: getCurrentViewLabel()
            });
            if (historyStack.length > MAX_HISTORY) {
                historyStack.shift();
            }
            notifyHistoryChange();
        }

        function clearHistory() {
            if (!historyStack.length) return;
            historyStack.length = 0;
            notifyHistoryChange();
        }

        function goBack() {
            tapFlightSeq++;
            while (historyStack.length > 0) {
                const snap = historyStack.pop();
                const anchorObj = CAT.getObject(snap.anchorId);
                if (!anchorObj || !CAT.isObjectVisible(anchorObj)) continue;
                if (!nodes[snap.anchorId]) createNodeForObject(anchorObj, CAT.OBJECTS.length);

                reanchor(snap.anchorId);
                const selObj = CAT.getObject(snap.selectedId);
                state.selectedId = (selObj && CAT.isObjectVisible(selObj)) ? snap.selectedId : snap.anchorId;

                const startVec = CAT.vecClone(state.pivotVec);
                const endVec = CAT.vecClone(snap.pivotVec);
                const startLog = state.logScale;
                const endLog = clamp(snap.logScale, CAT.MIN_LOG_SCALE, CAT.MAX_LOG_SCALE);
                const distLog = CAT.vecLogMag(CAT.vecSub(startVec, endVec));
                const neededBridgeLog = isFinite(distLog) ? (distLog - 0.35) : startLog;
                const peakLog = clamp(
                    Math.max(startLog, endLog, neededBridgeLog),
                    CAT.MIN_LOG_SCALE,
                    CAT.MAX_LOG_SCALE
                );
                const deltaLog = Math.abs(endLog - startLog) + Math.abs(peakLog - Math.max(startLog, endLog));
                const duration = clamp(0.65 + Math.min(deltaLog, 22) * 0.075, 0.65, 2.25);

                state.targetYaw = snap.yaw;
                state.targetPitch = snap.pitch;
                state.freeRoam = Boolean(snap.freeRoam);
                state.flyAnim = {
                    t: 0,
                    duration: duration,
                    startVec: startVec,
                    endVec: endVec,
                    startLog: startLog,
                    peakLog: peakLog,
                    endLog: endLog
                };

                notifyHistoryChange();
                if (callbacks && callbacks.onSelect) {
                    callbacks.onSelect(state.selectedId);
                }
                if (callbacks && callbacks.onWarpToast) {
                    callbacks.onWarpToast({
                        name: snap.label,
                        subtitle: 'Returned to previous vantage point',
                        accentHex: '#38bdf8',
                        isBack: true
                    });
                }
                return true;
            }
            notifyHistoryChange();
            return false;
        }

        function onPointerDown(e) {
            if (!state.active) return;
            try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
            activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

            if (activePointers.size >= 2) {
                gestureHadMultiTouch = true;
                const pts = Array.from(activePointers.values());
                lastPinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
                dragMode = 'pinch';
                return;
            }

            gestureHadMultiTouch = false;
            lastX = e.clientX;
            lastY = e.clientY;
            startDownX = e.clientX;
            startDownY = e.clientY;
            pointerDownTime = performance.now();
            movedPixels = 0;
            dragMode = (e.button === 2 || e.shiftKey) ? 'pan' : 'orbit';
        }

        function onPointerMove(e) {
            if (!state.active) return;
            if (!activePointers.has(e.pointerId)) {
                if (e.pointerType === 'mouse' || !e.pointerType) {
                    updateHoverCursor(e.clientX, e.clientY);
                }
                return;
            }
            activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

            if (activePointers.size >= 2 && dragMode === 'pinch') {
                const pts = Array.from(activePointers.values());
                const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
                if (lastPinchDist && dist > 0) {
                    state.flyAnim = null;
                    adjustLogScale(Math.log10(lastPinchDist / dist) * 1.4);
                }
                lastPinchDist = dist;
                return;
            }

            if (gestureHadMultiTouch) return;

            const dx = e.clientX - lastX;
            const dy = e.clientY - lastY;
            lastX = e.clientX;
            lastY = e.clientY;
            movedPixels += Math.hypot(dx, dy);

            const dragBreakPx = (e.pointerType === 'touch' || e.pointerType === 'pen') ? 10 : 5;
            if (movedPixels > dragBreakPx) state.flyAnim = null;

            if (dragMode === 'orbit') {
                state.targetYaw -= dx * 0.0055;
                state.targetPitch = clamp(state.targetPitch + dy * 0.0055, -1.48, 1.48);
            } else if (dragMode === 'pan') {
                panByPixels(dx, dy);
            }
        }

        function onPointerUp(e) {
            if (!activePointers.has(e.pointerId)) return;
            const isTouch = e.pointerType === 'touch' || e.pointerType === 'pen';
            const elapsedMs = performance.now() - pointerDownTime;
            const netDisp = Math.hypot(e.clientX - startDownX, e.clientY - startDownY);
            const validMove = isTouch
                ? (movedPixels < 15 && netDisp < 13 && elapsedMs < 430)
                : (e.button === 0 && movedPixels < 7);
            const wasTap =
                state.active &&
                !gestureHadMultiTouch &&
                dragMode === 'orbit' &&
                activePointers.size === 1 &&
                validMove;

            activePointers.delete(e.pointerId);
            if (activePointers.size < 2) lastPinchDist = null;
            if (activePointers.size === 0) {
                dragMode = null;
                gestureHadMultiTouch = false;
            }

            if (wasTap) {
                const tapRadiusPx = isTouch ? 28 : 16;
                const cand = pickAnyAt(e.clientX, e.clientY, tapRadiusPx);
                if (cand) {
                    tapFlyToCandidate(cand);
                }
            }
        }

        function onWheel(e) {
            if (!state.active) return;
            e.preventDefault();
            state.flyAnim = null;
            adjustLogScale(clamp(e.deltaY, -180, 180) * 0.00185);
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

        function adjustLogScale(delta) {
            state.targetLogScale = clamp(state.targetLogScale + delta, CAT.MIN_LOG_SCALE, CAT.MAX_LOG_SCALE);
        }

        function setLogScale(newLogScale, instant) {
            state.flyAnim = null;
            state.targetLogScale = clamp(newLogScale, CAT.MIN_LOG_SCALE, CAT.MAX_LOG_SCALE);
            if (instant) state.logScale = state.targetLogScale;
        }

        function panByPixels(dx, dy) {
            state.freeRoam = true;
            const speedUnits = 0.0085;
            const forward = new THREE.Vector3();
            camera.getWorldDirection(forward);
            const right = new THREE.Vector3().crossVectors(forward, camera.up).normalize();
            const up = new THREE.Vector3().crossVectors(right, forward).normalize();

            const dux = (-right.x * dx + up.x * dy) * speedUnits;
            const duy = (-right.y * dx + up.y * dy) * speedUnits;
            const duz = (-right.z * dx + up.z * dy) * speedUnits;
            state.pivotVec = CAT.vecAdd(state.pivotVec, CAT.vecFromUnits(dux, duy, duz, state.logScale));
        }

        function updateHoverCursor(clientX, clientY) {
            if (pickHeroOrMinorMoonAt(clientX, clientY, 14)) {
                canvas.style.cursor = 'pointer';
                return;
            }
            const now = performance.now();
            if (now - lastHoverCheckTime < 55) return;
            lastHoverCheckTime = now;
            const hit = pickAnyAt(clientX, clientY, 13);
            canvas.style.cursor = hit ? 'pointer' : 'grab';
        }

        /**
         * Tier 1 Picker: Checks curated 3D Hero objects (via both exact 3D raycast for large nearby globes/shells
         * AND forgiving screen-space finger cone for pinpoint beacons) plus all 443 outer minor planetary moons!
         */
        function pickHeroOrMinorMoonAt(clientX, clientY, tapRadiusPx) {
            const rect = canvas.getBoundingClientRect();
            const viewW = Math.max(1, rect.width);
            const viewH = Math.max(1, rect.height);
            const tapX = clientX - rect.left;
            const tapY = clientY - rect.top;

            ndc.x = (tapX / viewW) * 2 - 1;
            ndc.y = -(tapY / viewH) * 2 + 1;
            raycaster.setFromCamera(ndc, camera);

            // 1A) Exact 3D mesh intersection (ideal when clicking directly on the disk of a visible planet, star, or atom)
            const visibleHits = [];
            for (let i = 0; i < hitMeshes.length; i++) {
                const m = hitMeshes[i];
                if (m.parent && m.parent.visible) {
                    const n = nodes[m.userData.objectId];
                    if (n && n.relRadius < 3.6 && n.obj.kind !== 'cmb_horizon' && n.obj.kind !== 'cosmic_shell') {
                        if (n.obj.id === 'milky_way' && state.logScale < 21.4) continue;
                        visibleHits.push(m);
                    }
                }
            }
            const hits = raycaster.intersectObjects(visibleHits, false);
            if (hits.length > 0) {
                hits.sort(function (h1, h2) {
                    const o1 = CAT.getObject(h1.object.userData.objectId);
                    const o2 = CAT.getObject(h2.object.userData.objectId);
                    const r1 = o1 ? CAT.getObjectLogRadius(o1) : 0;
                    const r2 = o2 ? CAT.getObjectLogRadius(o2) : 0;
                    if (r1 !== r2) return r1 - r2;
                    return h1.distance - h2.distance;
                });
                const winId = hits[0].object.userData.objectId;
                const winNode = nodes[winId];
                let sx = tapX, sy = tapY;
                if (winNode) {
                    pickProjTmp.copy(winNode.relPos).project(camera);
                    if (pickProjTmp.z > -1 && pickProjTmp.z < 1) {
                        sx = (pickProjTmp.x * 0.5 + 0.5) * viewW;
                        sy = (-pickProjTmp.y * 0.5 + 0.5) * viewH;
                    }
                }
                return {
                    type: 'object',
                    objectId: winId,
                    dPx: 0,
                    score: -2.0,
                    screenX: sx + rect.left,
                    screenY: sy + rect.top
                };
            }

            // 1B) Screen-space finger-cone scan over visible Hero pinpoint beacons & 443 outer minor moons
            const fovRad = ((camera.fov || 52) * Math.PI) / 180;
            const focalPx = (viewH * 0.5) / Math.tan(fovRad * 0.5);
            let bestObjId = null;
            let bestScore = Infinity;
            let bestSx = tapX;
            let bestSy = tapY;
            let bestDPx = tapRadiusPx;

            for (let i = 0; i < CAT.OBJECTS.length; i++) {
                const obj = CAT.OBJECTS[i];
                if (!CAT.isObjectVisible(obj)) continue;
                if (obj.kind === 'cmb_horizon' || obj.kind === 'cosmic_shell') continue;
                if (obj.id === 'milky_way' && state.logScale < 21.4) continue;

                const n = nodes[obj.id];
                if (n) {
                    if (!n.root.visible || n.relRadius >= 3.6) continue;
                    const rendered =
                        n.coreMesh.visible ||
                        (n.nucleusBeacon && n.nucleusBeacon.visible) ||
                        (n.auraSprite && n.auraSprite.visible);
                    if (!rendered) continue;

                    pickProjTmp.copy(n.relPos).project(camera);
                    if (pickProjTmp.z <= -1 || pickProjTmp.z >= 1) continue;
                    const sx = (pickProjTmp.x * 0.5 + 0.5) * viewW;
                    const sy = (-pickProjTmp.y * 0.5 + 0.5) * viewH;
                    const appPx = Math.min(80, (n.relRadius / Math.max(0.05, n.distUnits)) * focalPx);
                    const dPx = Math.hypot(sx - tapX, sy - tapY);
                    if (dPx > tapRadiusPx + appPx) continue;

                    // If clicking right on the currently focused anchor center while looking past it at other dots,
                    // don't let the already-selected object swallow taps meant for neighbors unless tapped tightly!
                    if (obj.id === state.selectedId && n.distUnits < 5.0 && dPx > Math.max(10, appPx)) continue;

                    const kindBonus = (obj.kind === 'planet' || obj.kind === 'star') ? 0.35 : (obj.isHypothetical ? 0.25 : 0.18);
                    const score = (dPx / tapRadiusPx) - kindBonus;
                    if (score < bestScore) {
                        bestScore = score;
                        bestObjId = obj.id;
                        bestSx = sx;
                        bestSy = sy;
                        bestDPx = dPx;
                    }
                } else if (obj.isMinorMoon && minorMoonPoints.visible && state.logScale > 6.4 && state.logScale < 11.4) {
                    const p = posMap[obj.id];
                    if (!p) continue;
                    const rx = p.x;
                    const ry = p.y;
                    const rz = p.z;
                    const distU = Math.hypot(rx - camera.position.x, ry - camera.position.y, rz - camera.position.z);
                    if (distU > 1600) continue;

                    pickProjTmp.set(rx, ry, rz).project(camera);
                    if (pickProjTmp.z <= -1 || pickProjTmp.z >= 1) continue;
                    const sx = (pickProjTmp.x * 0.5 + 0.5) * viewW;
                    const sy = (-pickProjTmp.y * 0.5 + 0.5) * viewH;
                    const dPx = Math.hypot(sx - tapX, sy - tapY);
                    if (dPx > tapRadiusPx + 3) continue;

                    const score = (dPx / tapRadiusPx) - 0.12 - (0.04 / (1 + distU * 0.1));
                    if (score < bestScore) {
                        bestScore = score;
                        bestObjId = obj.id;
                        bestSx = sx;
                        bestSy = sy;
                        bestDPx = dPx;
                    }
                }
            }

            if (!bestObjId) return null;
            return {
                type: 'object',
                objectId: bestObjId,
                dPx: bestDPx,
                score: bestScore,
                screenX: bestSx + rect.left,
                screenY: bestSy + rect.top
            };
        }

        /**
         * Universal Multi-Tier Picker across ALL visible points of light:
         *   Tier 1: Curated Hero Objects & 443 Outer Planetary Moons
         *   Tier 2: 1.60M GPU Solar System Swarm + 128K GPU Real Stars/Exoplanets/OpenNGC + Milky Way & 93-Gly Cosmic Web
         *   Tier 3: 5,500 Real Night-Sky Background Stars (from Earth/Planet/Solar views)
         */
        function pickAnyAt(clientX, clientY, tapRadiusPx) {
            const radiusPx = tapRadiusPx || 20;
            const tier1 = pickHeroOrMinorMoonAt(clientX, clientY, radiusPx);
            if (tier1 && tier1.dPx <= Math.max(16, radiusPx * 0.88)) {
                return tier1;
            }

            const rect = canvas.getBoundingClientRect();
            const viewW = Math.max(1, rect.width);
            const viewH = Math.max(1, rect.height);
            const tapX = clientX - rect.left;
            const tapY = clientY - rect.top;

            ndc.x = (tapX / viewW) * 2 - 1;
            ndc.y = -(tapY / viewH) * 2 + 1;
            raycaster.setFromCamera(ndc, camera);
            const rayOrig = raycaster.ray.origin;
            const rayDir = raycaster.ray.direction;

            let bestCloud = null;
            if (swarm && swarm.pickAtScreen) {
                const sHit = swarm.pickAtScreen(tapX, tapY, radiusPx, camera, viewW, viewH, rayOrig, rayDir);
                if (sHit) bestCloud = sHit;
            }
            if (universeRenderer && universeRenderer.pickAtScreen) {
                const uHit = universeRenderer.pickAtScreen(tapX, tapY, radiusPx, camera, viewW, viewH, rayOrig, rayDir);
                if (uHit && (!bestCloud || uHit.score < bestCloud.score)) {
                    bestCloud = uHit;
                }
            }

            if (tier1 && (!bestCloud || tier1.score - 0.15 <= bestCloud.score)) {
                return tier1;
            }
            if (bestCloud) {
                bestCloud.screenX += rect.left;
                bestCloud.screenY += rect.top;
                return bestCloud;
            }

            // Tier 3: Background night-sky stars when viewing from Earth, Planets, or Solar System
            if (starGroup.visible && state.logScale < 15.8 && starObj.pickSkyStar) {
                const skyHit = starObj.pickSkyStar(tapX, tapY, radiusPx, camera, viewW, viewH, rayDir);
                if (skyHit) {
                    skyHit.screenX += rect.left;
                    skyHit.screenY += rect.top;
                    return skyHit;
                }
            }

            return tier1 || null;
        }

        function pickObjectAt(clientX, clientY) {
            const hit = pickHeroOrMinorMoonAt(clientX, clientY, 14);
            return hit ? hit.objectId : null;
        }

        // Normalized lookup map so tapping catalog rows for Ceres, Pluto, Eris, Sirius, Andromeda, TRAPPIST-1, etc.
        // seamlessly flies to their rich 4K-textured Hero objects instead of spawning duplicates!
        let heroAliasMap = null;
        function normHeroKey(s) {
            return String(s || '')
                .toLowerCase()
                .replace(/^\(\d+\)\s*/, '')
                .replace(/[ʻ’'“”"–—\-_/.,()]/g, ' ')
                .replace(/\s+/g, ' ')
                .trim();
        }

        function ensureHeroAliasMap() {
            if (heroAliasMap) return heroAliasMap;
            heroAliasMap = Object.create(null);
            for (let i = 0; i < CAT.OBJECTS.length; i++) {
                const o = CAT.OBJECTS[i];
                if (o.isDynamicMaterialized) continue;
                const k = normHeroKey(o.name);
                if (k && !heroAliasMap[k]) heroAliasMap[k] = o.id;
                const noParen = normHeroKey(String(o.name || '').replace(/\([^)]*\)/g, ''));
                if (noParen && !heroAliasMap[noParen]) heroAliasMap[noParen] = o.id;
            }
            const explicitAliases = {
                'sirius': 'star_sirius_a',
                'sirius a': 'star_sirius_a',
                'sirius b': 'star_sirius_b',
                'rigil kentaurus': 'star_alpha_cen_a',
                'alpha centauri': 'star_alpha_cen_a',
                'alpha centauri a': 'star_alpha_cen_a',
                'proxima centauri': 'star_proxima',
                'proxima centauri b': 'exo_proxima_b',
                'proxima cen b': 'exo_proxima_b',
                'betelgeuse': 'star_betelgeuse',
                'trappist 1': 'star_trappist1',
                'trappist 1 b': 'trappist1_b',
                'trappist 1 c': 'trappist1_c',
                'trappist 1 d': 'trappist1_d',
                'trappist 1 e': 'trappist1_e',
                'trappist 1 f': 'trappist1_f',
                'trappist 1 g': 'trappist1_g',
                'trappist 1 h': 'trappist1_h',
                '1p halley': 'comet_halley',
                'halley': 'comet_halley',
                'c 1995 o1 hale bopp': 'comet_halebopp',
                'hale bopp': 'comet_halebopp',
                '67p churyumov gerasimenko': 'comet_67p',
                'm31 andromeda galaxy': 'galaxy_andromeda',
                'andromeda galaxy': 'galaxy_andromeda',
                'm31': 'galaxy_andromeda',
                'm 31': 'galaxy_andromeda',
                'ngc0224': 'galaxy_andromeda',
                'ngc 224': 'galaxy_andromeda',
                'ngc224': 'galaxy_andromeda',
                'm33': 'galaxy_triangulum',
                'm 33': 'galaxy_triangulum',
                'triangulum galaxy': 'galaxy_triangulum',
                'ngc0598': 'galaxy_triangulum',
                'ngc 598': 'galaxy_triangulum',
                'ngc598': 'galaxy_triangulum',
                'm104': 'galaxy_sombrero',
                'm 104': 'galaxy_sombrero',
                'm104 sombrero': 'galaxy_sombrero',
                'sombrero galaxy': 'galaxy_sombrero',
                'ngc4594': 'galaxy_sombrero',
                'ngc 4594': 'galaxy_sombrero',
                'm87': 'galaxy_m87',
                'm 87': 'galaxy_m87',
                'virgo a': 'galaxy_m87',
                'ngc4486': 'galaxy_m87',
                'ngc 4486': 'galaxy_m87',
                'ic 1101': 'galaxy_ic1101',
                'ic1101': 'galaxy_ic1101',
                'large magellanic cloud': 'galaxy_lmc',
                'eso 56 115': 'galaxy_lmc',
                'eso056 115': 'galaxy_lmc',
                'tadpole galaxy': 'galaxy_tadpole',
                'ugc 10214': 'galaxy_tadpole',
                'ugc10214': 'galaxy_tadpole',
                'arp 188': 'galaxy_tadpole',
                'arp188': 'galaxy_tadpole',
                'cartwheel galaxy': 'galaxy_cartwheel',
                'eso 350 40': 'galaxy_cartwheel',
                'eso350 40': 'galaxy_cartwheel',
                'pgc 2248': 'galaxy_cartwheel',
                'hoag s object': 'galaxy_hoag',
                'hoags object': 'galaxy_hoag',
                'pgc 54559': 'galaxy_hoag',
                'cosmic rose': 'galaxy_cosmic_rose',
                'cosmic rose galaxies': 'galaxy_cosmic_rose',
                'rose galaxies': 'galaxy_cosmic_rose',
                'arp 273': 'galaxy_cosmic_rose',
                'arp273': 'galaxy_cosmic_rose',
                'ugc 1810': 'galaxy_cosmic_rose',
                'stephan s quintet': 'galaxy_stephan',
                'arp 319': 'galaxy_stephan',
                'hcg 92': 'galaxy_stephan',
                'hcg092': 'galaxy_stephan',
                'whirlpool galaxy': 'galaxy_whirlpool',
                'm51': 'galaxy_whirlpool',
                'm 51': 'galaxy_whirlpool',
                'ngc 5194': 'galaxy_whirlpool',
                'ngc5194': 'galaxy_whirlpool',
                'arp 85': 'galaxy_whirlpool',
                'pinwheel galaxy': 'galaxy_pinwheel',
                'm101': 'galaxy_pinwheel',
                'm 101': 'galaxy_pinwheel',
                'ngc 5457': 'galaxy_pinwheel',
                'ngc5457': 'galaxy_pinwheel',
                'centaurus a': 'galaxy_centaurus_a',
                'ngc 5128': 'galaxy_centaurus_a',
                'ngc5128': 'galaxy_centaurus_a',
                'c77': 'galaxy_centaurus_a',
                'caldwell 77': 'galaxy_centaurus_a',
                'antennae galaxies': 'galaxy_antennae',
                'ngc 4038': 'galaxy_antennae',
                'ngc4038': 'galaxy_antennae',
                'arp 244': 'galaxy_antennae',
                'tadpole nebula': 'nebula_tadpole',
                'the tadpoles': 'nebula_tadpole',
                'ic 410': 'nebula_tadpole',
                'ic410': 'nebula_tadpole',
                'ic0410': 'nebula_tadpole',
                'horsehead nebula': 'nebula_horsehead',
                'barnard 33': 'nebula_horsehead',
                'b 33': 'nebula_horsehead',
                'b33': 'nebula_horsehead',
                'b033': 'nebula_horsehead',
                'pillars of creation': 'nebula_eagle',
                'eagle nebula': 'nebula_eagle',
                'm16': 'nebula_eagle',
                'm 16': 'nebula_eagle',
                'ngc 6611': 'nebula_eagle',
                'ngc6611': 'nebula_eagle',
                'orion nebula': 'nebula_orion',
                'great orion nebula': 'nebula_orion',
                'm42': 'nebula_orion',
                'm 42': 'nebula_orion',
                'ngc 1976': 'nebula_orion',
                'ngc1976': 'nebula_orion',
                'helix nebula': 'nebula_helix',
                'ngc 7293': 'nebula_helix',
                'ngc7293': 'nebula_helix',
                'boomerang nebula': 'nebula_boomerang',
                'carina nebula': 'nebula_carina',
                'cosmic cliffs': 'nebula_carina',
                'ngc 3372': 'nebula_carina',
                'ngc3372': 'nebula_carina',
                'ring nebula': 'nebula_ring',
                'm57': 'nebula_ring',
                'm 57': 'nebula_ring',
                'ngc 6720': 'nebula_ring',
                'ngc6720': 'nebula_ring',
                'pleiades': 'cluster_pleiades',
                'the pleiades': 'cluster_pleiades',
                'seven sisters': 'cluster_pleiades',
                'm45': 'cluster_pleiades',
                'm 45': 'cluster_pleiades',
                'mel 22': 'cluster_pleiades',
                'melotte 22': 'cluster_pleiades',
                'ton 618': 'bh_ton618'
            };
            Object.keys(explicitAliases).forEach(function (ak) {
                if (CAT.getObject(explicitAliases[ak])) {
                    heroAliasMap[ak] = explicitAliases[ak];
                }
            });
            return heroAliasMap;
        }

        function findMatchingHeroId(rec) {
            if (!rec) return null;
            const map = ensureHeroAliasMap();
            const candidates = [rec.name, rec.desig];
            if (rec.name) {
                const nm = String(rec.name);
                candidates.push(nm.replace(/^\(\d+\)\s*/, ''));
                candidates.push(nm.replace(/\([^)]*\)/g, ''));
                const mMatch = nm.match(/^(M\d+)\b/i);
                if (mMatch) candidates.push(mMatch[1]);
                const dashParts = nm.split(/[—–•]/);
                for (let d = 0; d < dashParts.length; d++) {
                    candidates.push(dashParts[d].replace(/\([^)]*\)/g, ''));
                }
            }
            if (rec.alt && typeof rec.alt === 'string') {
                const altChunks = rec.alt.split('|');
                for (let a = 0; a < Math.min(altChunks.length, 10); a++) {
                    candidates.push(altChunks[a]);
                }
            }
            for (let i = 0; i < candidates.length; i++) {
                const k = normHeroKey(candidates[i]);
                if (k && map[k] && CAT.isObjectVisible(map[k])) {
                    return map[k];
                }
            }
            return null;
        }

        function touchDynamicGroup(groupKey, objectIds) {
            if (!groupKey) return;
            for (let i = dynamicGroups.length - 1; i >= 0; i--) {
                if (dynamicGroups[i].key === groupKey) {
                    const existing = dynamicGroups.splice(i, 1)[0];
                    for (let j = 0; j < objectIds.length; j++) {
                        if (existing.ids.indexOf(objectIds[j]) === -1) existing.ids.push(objectIds[j]);
                    }
                    dynamicGroups.push(existing);
                    pruneDynamicObjects();
                    return;
                }
            }
            dynamicGroups.push({ key: groupKey, ids: objectIds.slice() });
            pruneDynamicObjects();
        }

        function disposeObjectNode(objId) {
            for (let i = orbitalTracks.length - 1; i >= 0; i--) {
                if (orbitalTracks[i].obj.id === objId || orbitalTracks[i].parentId === objId) {
                    const ot = orbitalTracks.splice(i, 1)[0];
                    scene.remove(ot.track.group);
                    ot.track.group.traverse(function (ch) {
                        if (ch.geometry) ch.geometry.dispose();
                        if (ch.material) ch.material.dispose();
                    });
                }
            }
            const n = nodes[objId];
            if (n) {
                const hIdx = hitMeshes.indexOf(n.hitMesh);
                if (hIdx >= 0) hitMeshes.splice(hIdx, 1);
                if (n.labelEl && n.labelEl.parentNode) n.labelEl.parentNode.removeChild(n.labelEl);
                scene.remove(n.root);
                delete nodes[objId];
            }
            CAT.removeObject(objId);
        }

        function pruneDynamicObjects() {
            if (dynamicGroups.length <= MAX_DYNAMIC_GROUPS) return;
            const protectedIds = Object.create(null);
            function protectChain(id) {
                if (!id) return;
                protectedIds[id] = true;
                CAT.getAncestors(id).forEach(function (a) { protectedIds[a.id] = true; });
                CAT.getChildren(id).forEach(function (c) { protectedIds[c.id] = true; });
            }
            protectChain(state.anchorId);
            protectChain(state.selectedId);
            for (let h = 0; h < historyStack.length; h++) {
                protectChain(historyStack[h].anchorId);
                protectChain(historyStack[h].selectedId);
            }

            let idx = 0;
            while (dynamicGroups.length > MAX_DYNAMIC_GROUPS && idx < dynamicGroups.length) {
                const grp = dynamicGroups[idx];
                let inUse = false;
                for (let k = 0; k < grp.ids.length; k++) {
                    if (protectedIds[grp.ids[k]]) { inUse = true; break; }
                }
                if (inUse) {
                    idx++;
                    continue;
                }
                dynamicGroups.splice(idx, 1);
                for (let k = grp.ids.length - 1; k >= 0; k--) {
                    disposeObjectNode(grp.ids[k]);
                }
            }
        }

        function tapFlyToCandidate(cand) {
            if (!cand) return;
            const mySeq = ++tapFlightSeq;

            // Instant lock-on ring pulse right where the finger/cursor tapped!
            if (callbacks && callbacks.onTapLock) {
                callbacks.onTapLock({
                    screenX: cand.screenX,
                    screenY: cand.screenY
                });
            }

            if (cand.type === 'object') {
                flyTo(cand.objectId, false, undefined, { recordHistory: true, showToast: true });
                return;
            }

            if (cand.kind === 'procedural_mw' || cand.kind === 'procedural_web') {
                const procId = materializeProceduralCosmicPoint(cand);
                if (procId) {
                    flyTo(procId, false, undefined, { recordHistory: true, showToast: true });
                }
                return;
            }

            if (cand.kind === 'solar_swarm') {
                recordHistorySnapshot();
                fetch('/api/solar/object/' + cand.catalogId)
                    .then(function (r) { return r.ok ? r.json() : null; })
                    .catch(function () { return null; })
                    .then(function (rec) {
                        if (mySeq !== tapFlightSeq) return;
                        const useRec = (rec && rec.id) ? rec : cand.fallbackRec;
                        if (!useRec) return;
                        const heroId = findMatchingHeroId(useRec);
                        const targetId = heroId || materializeCatalogObject(useRec);
                        if (targetId) {
                            flyTo(targetId, false, undefined, { recordHistory: false, showToast: true });
                        }
                    });
                return;
            }

            if (cand.kind === 'universe_catalog' || cand.kind === 'sky_star') {
                recordHistorySnapshot();
                if (!cand.catalogId && cand.skyDir && universeRenderer && universeRenderer.ensureCatalogLoaded) {
                    universeRenderer.ensureCatalogLoaded();
                    universeRenderer.onStarsReady(function () {
                        if (mySeq !== tapFlightSeq) return;
                        const matched = starObj.findClosestRealStarByDir(cand.skyDir);
                        if (!matched) return;
                        fetch('/api/universe/object/' + matched.catalogId)
                            .then(function (r) { return r.ok ? r.json() : null; })
                            .catch(function () { return null; })
                            .then(function (rec) {
                                if (mySeq !== tapFlightSeq) return;
                                const useRec = (rec && rec.id) ? rec : matched.fallbackRec;
                                const heroId = findMatchingHeroId(useRec);
                                const targetId = heroId || materializeCosmicObject(useRec);
                                if (targetId) flyTo(targetId, false, undefined, { recordHistory: false, showToast: true });
                            });
                    });
                    return;
                }

                fetch('/api/universe/object/' + cand.catalogId)
                    .then(function (r) { return r.ok ? r.json() : null; })
                    .catch(function () { return null; })
                    .then(function (rec) {
                        if (mySeq !== tapFlightSeq) return;
                        const useRec = (rec && rec.id) ? rec : cand.fallbackRec;
                        if (!useRec) return;
                        const heroId = findMatchingHeroId(useRec);
                        const targetId = heroId || materializeCosmicObject(useRec);
                        if (targetId) {
                            flyTo(targetId, false, undefined, { recordHistory: false, showToast: true });
                        }
                    });
            }
        }

        function reanchor(newAnchorId) {
            if (state.anchorId === newAnchorId) return;
            const oldToNew = CAT.getRelativePositionVec(newAnchorId, state.anchorId, state.simTime, state.simDays);
            state.pivotVec = CAT.vecAdd(state.pivotVec, oldToNew);
            state.anchorId = newAnchorId;
        }

        function flyTo(objectId, instant, customLogScale, opts) {
            const obj = CAT.getObject(objectId);
            if (!obj || !CAT.isObjectVisible(obj)) return;
            if (!nodes[objectId]) createNodeForObject(obj, CAT.OBJECTS.length);

            if (opts && opts.recordHistory && !instant) {
                recordHistorySnapshot();
            }

            reanchor(objectId);
            state.selectedId = objectId;
            state.freeRoam = false;
            const targetScale = customLogScale !== undefined
                ? clamp(customLogScale, CAT.MIN_LOG_SCALE, CAT.MAX_LOG_SCALE)
                : clamp(obj.recommendedLogScale, CAT.MIN_LOG_SCALE, CAT.MAX_LOG_SCALE);

            if (instant) {
                state.pivotVec = CAT.vecZero();
                state.logScale = targetScale;
                state.targetLogScale = targetScale;
                state.flyAnim = null;
            } else {
                const startVec = CAT.vecClone(state.pivotVec);
                const startLog = state.logScale;
                const endLog = targetScale;
                const distLog = CAT.vecLogMag(startVec);
                const neededBridgeLog = isFinite(distLog) ? (distLog - 0.35) : startLog;
                const peakLog = clamp(
                    Math.max(startLog, endLog, neededBridgeLog),
                    CAT.MIN_LOG_SCALE,
                    CAT.MAX_LOG_SCALE
                );
                const deltaLog = Math.abs(endLog - startLog) + Math.abs(peakLog - Math.max(startLog, endLog));
                const duration = clamp(0.75 + Math.min(deltaLog, 22) * 0.085, 0.75, 2.55);

                state.flyAnim = {
                    t: 0,
                    duration: duration,
                    startVec: startVec,
                    endVec: CAT.vecZero(),
                    startLog: startLog,
                    peakLog: peakLog,
                    endLog: endLog
                };
            }

            if (callbacks && callbacks.onSelect) {
                callbacks.onSelect(objectId);
            }
            if (opts && opts.showToast && callbacks && callbacks.onWarpToast) {
                callbacks.onWarpToast(obj);
            }
        }

        function recenter() {
            flyTo(state.selectedId || state.anchorId || 'earth', false);
        }

        /**
         * Chooses the best child to descend into when zooming in on a container:
         *  - On the Sun -> NEVER auto-descend into a planet so you can zoom right up to the Sun's boiling plasma!
         *  - On Earth -> always Pacific Ocean (so zooming into Earth goes to the ocean, never inside the core!)
         *  - On other planets/dwarf planets -> stay on the planet surface (click any moon to visit it)
         *  - On an Atom -> always its central Nucleus/Proton
         */
        function pickZoomInChild(parentObj) {
            // Direct All Dimensions spine & sub-preon spine descent:
            // The Other World -> ... -> The Box -> The Barrel -> Omniverse -> ... -> Our Multiverse -> Our Universe -> Observable Universe
            const spineChildId = CAT.getSpineChildId ? CAT.getSpineChildId(parentObj.id) : null;
            if (spineChildId) {
                const spChild = CAT.getObject(spineChildId);
                if (spChild && CAT.isObjectVisible(spChild)) {
                    if (!nodes[spChild.id]) createNodeForObject(spChild, CAT.OBJECTS.length);
                    return spChild;
                }
            }

            if (
                parentObj.kind === 'star' ||
                (parentObj.kind === 'planet' && parentObj.id !== 'earth') ||
                parentObj.kind === 'dwarf_planet' ||
                parentObj.kind === 'kerr_black_hole' ||
                parentObj.kind === 'white_hole' ||
                parentObj.kind === 'pulsar' ||
                parentObj.kind === 'nebula' ||
                parentObj.kind === 'wormhole' ||
                parentObj.kind === 'dyson_swarm' ||
                ((parentObj.kind === 'multiverse_bubble' || isAdGeometricKind(parentObj.kind)) && !parentObj.isAllDimensions) ||
                (parentObj.kind === 'galaxy' && parentObj.id !== 'milky_way')
            ) {
                return null;
            }
            // Smooth cosmic zoom-in backbone: Observable Universe -> Laniakea -> Virgo -> Local Group -> Milky Way -> Sun
            const cosmicBackbone = {
                observable_universe: 'laniakea',
                laniakea: 'virgo_supercluster',
                virgo_supercluster: 'local_group',
                local_group: 'milky_way',
                milky_way: 'sun'
            };
            if (cosmicBackbone[parentObj.id]) {
                const homeChild = CAT.getObject(cosmicBackbone[parentObj.id]);
                if (homeChild && CAT.isObjectVisible(homeChild)) return homeChild;
            }
            const kids = CAT.getVisibleChildren(parentObj.id);
            if (!kids.length) return null;
            const candidates = kids.filter(function (k) {
                if (parentObj.kind === 'planet' && k.kind === 'moon') return false;
                if (parentObj.kind === 'atom' && k.kind === 'electron') return false;
                if (k.isOrbiter) return false;
                return true;
            });
            if (parentObj.isAllDimensions && !candidates.length) return null;
            const pool = candidates.length ? candidates : kids;
            if (pool.length === 1) {
                if (!nodes[pool[0].id]) createNodeForObject(pool[0], CAT.OBJECTS.length);
                return pool[0];
            }

            // Pick the child closest to the center of the camera viewport
            let best = pool[0];
            let bestScore = Infinity;
            const tmpP = new THREE.Vector3();
            for (let i = 0; i < pool.length; i++) {
                const kNode = nodes[pool[i].id];
                if (!kNode) continue;
                tmpP.copy(kNode.relPos).project(camera);
                if (tmpP.z > -1 && tmpP.z < 1) {
                    const score = Math.hypot(tmpP.x, tmpP.y);
                    if (score < bestScore) {
                        bestScore = score;
                        best = pool[i];
                    }
                }
            }
            return best;
        }

        /**
         * Keeps zoom-in and zoom-out locked smoothly along the object hierarchy
         * whenever the player is scaling (unless they manually flew away in freeRoam).
         */
        function updateSmartScaleFocus(dt, prevLogScale) {
            if (state.flyAnim || state.freeRoam) return;

            let anchorChanged = false;
            for (let step = 0; step < 80; step++) {
                const cur = CAT.getObject(state.anchorId);
                if (!cur) break;

                // 1) Check ZOOM OUT -> ascend to parent
                if (cur.parentId) {
                    const parent = CAT.getObject(cur.parentId);
                    if (parent && CAT.isObjectVisible(parent)) {
                        let ascendThreshold;
                        if (cur.id === 'earth') {
                            // Keep Earth centered through the entire Moon orbit (8.42), then smoothly hand off to Sun!
                            ascendThreshold = 9.75;
                        } else if (cur.id === 'sun') {
                            // Keep Sun centered across Solar System, Oort Cloud & our 3,000-ly HYG/Exoplanet star neighborhood,
                            // then hand off seamlessly to Milky Way once galactic scale fits 26,600 ly without snapping!
                            ascendThreshold = 20.02;
                        } else if (cur.id === 'milky_way') {
                            ascendThreshold = 21.85;
                        } else if (cur.id === 'local_group') {
                            ascendThreshold = 23.25;
                        } else if (cur.id === 'virgo_supercluster') {
                            ascendThreshold = 24.25;
                        } else if (cur.id === 'laniakea') {
                            ascendThreshold = 25.35;
                        } else if (cur.isSpine || cur.id === 'observable_universe') {
                            ascendThreshold = (cur.recommendedLogScale + parent.recommendedLogScale) * 0.5 + 0.12;
                        } else if (cur.isAllDimensions) {
                            if (cur.scaleOrbit) {
                                ascendThreshold = Math.max(cur.recommendedLogScale + 1.8, cur.scaleOrbit.logRadius - 0.22);
                            } else if (cur.scaleOffset) {
                                ascendThreshold = Math.max(cur.recommendedLogScale + 1.6, cur.scaleOffset.logDist - 0.22);
                            } else {
                                ascendThreshold = (cur.recommendedLogScale + parent.recommendedLogScale) * 0.5 + 0.12;
                            }
                        } else if (cur.scaleOffset) {
                            ascendThreshold = Math.max(cur.recommendedLogScale + 2.2, cur.scaleOffset.logDist - 0.22);
                        } else if (cur.kind === 'planet' || cur.kind === 'dwarf_planet') {
                            const orbMeters = cur.orbit && cur.orbit.kepler ? cur.orbit.kepler.aMeters : (cur.orbit && cur.orbit.radius ? cur.orbit.radius : 1.5e11);
                            ascendThreshold = Math.max(cur.recommendedLogScale + 2.35, Math.log10(Math.max(1e6, orbMeters)) - 0.55);
                        } else if (cur.kind === 'asteroid' || cur.kind === 'comet' || cur.kind === 'spacecraft') {
                            const orbMeters = cur.orbit && cur.orbit.kepler
                                ? Math.abs(cur.orbit.kepler.aMeters)
                                : (cur.orbit && cur.orbit.escape ? cur.orbit.escape.distanceMetersEpoch : 3.5e11);
                            ascendThreshold = Math.max(cur.recommendedLogScale + 3.2, Math.log10(Math.max(1e7, orbMeters)) - 0.35);
                        } else if (cur.kind === 'manhole_cover' || cur.kind === 'black_hole') {
                            // Stay focused on tiny exotic objects until zoomed out well past them!
                            ascendThreshold = 13.8;
                        } else if (cur.kind === 'star' || cur.kind === 'kerr_black_hole' || cur.kind === 'white_hole' || cur.kind === 'pulsar' || cur.kind === 'nebula' || cur.kind === 'wormhole' || cur.kind === 'dyson_swarm' || cur.kind === 'galaxy' || cur.kind === 'multiverse_bubble') {
                            const pOff = cur.localOffset;
                            const parentDist = pOff ? Math.hypot(pOff.x || 0, pOff.y || 0, pOff.z || 0) : 0;
                            const distThresh = parentDist > 1
                                ? (Math.log10(parentDist) - 0.38)
                                : (parent.recommendedLogScale - 0.65);
                            ascendThreshold = Math.max(cur.recommendedLogScale + 3.2, distThresh);
                        } else if (cur.kind === 'moon') {
                            const orbM = (cur.orbit && cur.orbit.kepler) ? cur.orbit.kepler.aMeters : (cur.orbit ? cur.orbit.radius : 3.84e8);
                            ascendThreshold = cur.id === 'moon' ? 7.45 : Math.log10(orbM) - 0.55;
                        } else if (cur.kind === 'electron') {
                            ascendThreshold = -11.2;
                        } else {
                            ascendThreshold = (cur.recommendedLogScale + parent.recommendedLogScale) * 0.5 + 0.12;
                        }

                        if (state.logScale > ascendThreshold) {
                            if (!nodes[parent.id]) createNodeForObject(parent, CAT.OBJECTS.length);
                            reanchor(parent.id);
                            state.selectedId = parent.id;
                            anchorChanged = true;
                            continue;
                        }
                    }
                }

                // 2) Check ZOOM IN -> descend to best child
                const child = pickZoomInChild(cur);
                if (child) {
                    const descendThreshold = (cur.id === 'milky_way' && child.id === 'sun')
                        ? 19.82
                        : ((cur.recommendedLogScale + child.recommendedLogScale) * 0.5 - 0.12);
                    if (state.logScale < descendThreshold) {
                        if (!nodes[child.id]) createNodeForObject(child, CAT.OBJECTS.length);
                        reanchor(child.id);
                        state.selectedId = child.id;
                        anchorChanged = true;
                        continue;
                    }
                }
                break;
            }

            if (anchorChanged && callbacks && callbacks.onSelect) {
                callbacks.onSelect(state.selectedId);
            }

            // Smoothly pull pivotVec toward (0,0,0) of the current anchor with zero Float64 overflow
            if (state.logScale < prevLogScale) {
                const shrink = Math.pow(10, Math.max(-30, state.logScale - prevLogScale));
                state.pivotVec = CAT.vecScale(state.pivotVec, shrink);
            }

            const centerDamp = Math.exp(-5.8 * dt);
            state.pivotVec = CAT.vecScale(state.pivotVec, centerDamp);

            // Clamp maximum offset during rapid scale-slider sweeps so the focused object always stays in view
            const offLog = CAT.vecLogMag(state.pivotVec);
            const maxOffLog = state.logScale + Math.log10(4.2);
            if (isFinite(offLog) && offLog > maxOffLog) {
                state.pivotVec = CAT.vecScale(state.pivotVec, Math.pow(10, maxOffLog - offLog));
            }
        }

        function setKey(code, isDown) { state.keys[code] = isDown; }
        function clearKeys() { for (const k in state.keys) state.keys[k] = false; }

        function updateKeyboardFlight(dt) {
            const k = state.keys;
            let moveF = 0, moveR = 0, moveU = 0;
            if (k.KeyW || k.ArrowUp) moveF += 1;
            if (k.KeyS || k.ArrowDown) moveF -= 1;
            if (k.KeyD || k.ArrowRight) moveR += 1;
            if (k.KeyA || k.ArrowLeft) moveR -= 1;
            if (k.Space || k.KeyE) moveU += 1;
            if (k.KeyC || k.KeyQ) moveU -= 1;

            if (k.Equal || k.NumpadAdd || k.BracketRight || k.KeyX) adjustLogScale(dt * 2.1);
            if (k.Minus || k.NumpadSubtract || k.BracketLeft || k.KeyZ) adjustLogScale(-dt * 2.1);

            if (moveF === 0 && moveR === 0 && moveU === 0) return;

            state.flyAnim = null;
            state.freeRoam = true;
            const boost = (k.ShiftLeft || k.ShiftRight) ? 2.8 : 1.0;
            const speedUnits = 2.75 * boost * dt;

            const forward = new THREE.Vector3();
            camera.getWorldDirection(forward);
            const right = new THREE.Vector3().crossVectors(forward, camera.up).normalize();

            const vx = forward.x * moveF + right.x * moveR;
            const vy = forward.y * moveF + right.y * moveR + moveU;
            const vz = forward.z * moveF + right.z * moveR;
            const len = Math.hypot(vx, vy, vz) || 1;

            state.pivotVec = CAT.vecAdd(
                state.pivotVec,
                CAT.vecFromUnits((vx / len) * speedUnits, (vy / len) * speedUnits, (vz / len) * speedUnits, state.logScale)
            );
        }

        // Pre-allocated scratch structures for zero per-frame allocations
        const posMap = Object.create(null); // Camera-space scene units (1 unit = 10^state.logScale)
        const posVecMap = Object.create(null);
        const projected = new THREE.Vector3();
        const midVec = new THREE.Vector3();
        const dirVec = new THREE.Vector3();
        const perpVec = new THREE.Vector3();

        const sunDirTmp = new THREE.Vector3();
        const ringNormalTmp = new THREE.Vector3();

        function update(dt, animTime, simTime, width, height, simDays) {
            state.simTime = simTime;
            state.simDays = simDays || 0;
            if (QUALITY) QUALITY.tickFrame();
            camera.aspect = width / Math.max(1, height);
            camera.updateProjectionMatrix();

            // Autopilot fly-to or free flight
            if (state.flyAnim) {
                const a = state.flyAnim;
                a.t += dt;
                const u = clamp(a.t / a.duration, 0, 1);
                const e = easeInOutCubic(u);
                const endVec = a.endVec || CAT.vecZero();

                state.pivotVec = CAT.vecLerp(a.startVec, endVec, e);

                const inv = 1 - e;
                state.logScale = inv * inv * a.startLog + 2 * inv * e * a.peakLog + e * e * a.endLog;
                state.targetLogScale = state.logScale;
                if (u >= 1) state.flyAnim = null;
            } else {
                const prevLogScale = state.logScale;
                updateKeyboardFlight(dt);
                const damp = 1 - Math.exp(-10.5 * dt);
                state.logScale += (state.targetLogScale - state.logScale) * damp;
                updateSmartScaleFocus(dt, prevLogScale);
            }

            const rotDamp = 1 - Math.exp(-13 * dt);
            state.yaw += (state.targetYaw - state.yaw) * rotDamp;
            state.pitch += (state.targetPitch - state.pitch) * rotDamp;

            const cosP = Math.cos(state.pitch);
            camera.position.set(
                Math.sin(state.yaw) * cosP * orbitDist,
                Math.sin(state.pitch) * orbitDist,
                Math.cos(state.yaw) * cosP * orbitDist
            );
            camera.lookAt(0, 0, 0);
            starGroup.position.copy(camera.position);

            const safeUnitMeters = (state.logScale >= -290 && state.logScale <= 290) ? Math.pow(10, state.logScale) : 1;

            // Dynamic Space <-> Liquid Water <-> Sunlit Underwater Pacific <-> Orbital Space ambience
            const liquidIn = smoothstep(-9.1, -7.2, state.logScale);
            const oceanIn = smoothstep(-5.8, -2.5, state.logScale);
            const oceanOut = 1.0 - smoothstep(2.3, 4.1, state.logScale);
            const submergedFactor = liquidIn * oceanOut;
            const brightUnderwater = oceanIn * oceanOut;

            bgCur.copy(bgSpace).lerp(bgLiquid, submergedFactor).lerp(bgOcean, brightUnderwater);
            scene.background.copy(bgCur);
            const skyAlpha = 1.0 - smoothstep(-7.5, -5.0, state.logScale) * (1.0 - smoothstep(2.6, 4.4, state.logScale));
            if (starMat.uniforms && starMat.uniforms.uOpacity) {
                starMat.uniforms.uOpacity.value = 0.92 * skyAlpha;
            } else {
                starMat.opacity = 0.82 * skyAlpha;
            }
            const mwSkyFade = 1.0 - smoothstep(19.6, 21.2, state.logScale);
            if (mwMat && mwMat.uniforms && mwMat.uniforms.uOpacity) {
                mwMat.uniforms.uOpacity.value = 0.92 * skyAlpha * mwSkyFade;
            }
            starGroup.visible = skyAlpha > 0.02;

            // Multi-decade reference scale rings
            scaleGridGroup.visible = state.showGrid;
            if (state.showGrid) {
                const frac = state.logScale - Math.floor(state.logScale);
                gridLayerA.scale.setScalar(Math.pow(10, -frac) * 3.2);
                gridLayerB.scale.setScalar(Math.pow(10, 1 - frac) * 3.2);
                setGroupLineOpacity(gridLayerA, (1 - frac) * 0.22);
                setGroupLineOpacity(gridLayerB, frac * 0.20);
                scaleGridGroup.position.set(0, -1.6, 0);
            }

            // Overflow-proof O(N) anchor-rooted position solve across [-55, +415] logScale directly in scene units!
            CAT.computeAllPositionsInUnits(state.anchorId, state.pivotVec, simTime, state.logScale, posMap, state.simDays, posVecMap);
            const sunUnits = posMap.sun || { x: 0, y: 0, z: 0 };

            // Incrementally materialize nearby lazy All Dimensions leaf verses (max 8/frame -> zero frame drop!)
            if (CAT.getShowHypotheticals()) {
                let lazyBudget = 8;
                for (let i = 0; i < CAT.OBJECTS.length && lazyBudget > 0; i++) {
                    const lObj = CAT.OBJECTS[i];
                    if (!lObj.isLazyNode || nodes[lObj.id]) continue;
                    const pObj = lObj.parentId ? CAT.getObject(lObj.parentId) : null;
                    const nearSelf = Math.abs(lObj.recommendedLogScale - state.logScale) < 2.6;
                    const nearParent = pObj && Math.abs(pObj.recommendedLogScale - state.logScale) < 1.85;
                    if (nearSelf || nearParent) {
                        createNodeForObject(lObj, i);
                        lazyBudget--;
                    }
                }
            }

            // Collect label candidates so we display only the cleanest, highest-priority labels
            const labelCandidates = [];

            for (let i = 0; i < CAT.OBJECTS.length; i++) {
                const obj = CAT.OBJECTS[i];
                const n = nodes[obj.id];
                if (!n) continue;

                // Respect Hypotheticals ON/OFF toggle immediately!
                if (!CAT.isObjectVisible(obj)) {
                    n.root.visible = false;
                    n.labelEl.style.display = 'none';
                    continue;
                }

                const p = posMap[obj.id];
                if (!p) {
                    n.root.visible = false;
                    n.labelEl.style.display = 'none';
                    continue;
                }
                const rx = p.x;
                const ry = p.y;
                const rz = p.z;

                n.relPos.set(rx, ry, rz);
                const objLogR = CAT.getObjectLogRadius(obj);
                const objLogAura = CAT.getObjectLogAura(obj);
                const relRadius = Math.pow(10, clamp(objLogR - state.logScale, -32, 12));
                const relAura = Math.pow(10, clamp(objLogAura - state.logScale, -32, 12));
                n.relRadius = relRadius;

                const distUnits = Math.hypot(
                    rx - camera.position.x,
                    ry - camera.position.y,
                    rz - camera.position.z
                );
                n.distUnits = distUnits;

                const isCelestial = isCelestialKind(obj.kind);

                // Strict scale-gated pinpoint beacon check so microscopic nuclei NEVER leak into outer space
                // and solar-system bodies & multiversal peer/orbiting verses shine crisply inside their containers!
                let beaconInWindow = false;
                if (n.nucleusBeacon) {
                    if (obj.isAllDimensions) {
                        const parObj = obj.parentId ? CAT.getObject(obj.parentId) : null;
                        if (obj.scaleOrbit) {
                            beaconInWindow = state.logScale > (obj.recommendedLogScale + 0.85) &&
                                state.logScale < (obj.scaleOrbit.logRadius + 1.35);
                        } else if (obj.isSpine) {
                            // Only the immediate direct spine child lights up once zooming inside its parent container
                            beaconInWindow = Boolean(parObj) &&
                                state.logScale > (obj.recommendedLogScale + 1.05) &&
                                state.logScale < (parObj.recommendedLogScale - 0.10);
                        } else if (parObj) {
                            beaconInWindow = state.logScale > (obj.recommendedLogScale + 0.85) &&
                                state.logScale < (parObj.recommendedLogScale - 0.10);
                        }
                    } else if (obj.kind === 'star') {
                        if (obj.scaleOffset) {
                            const maxBeaconLog = obj.scaleOffset.logDist + 1.8;
                            beaconInWindow = state.logScale > Math.max(9.0, obj.recommendedLogScale + 1.0) && state.logScale < maxBeaconLog;
                        } else {
                            beaconInWindow = obj.id === 'sun'
                                ? (state.logScale > 7.5 && state.logScale < 21.5)
                                : (state.logScale > Math.max(9.0, obj.recommendedLogScale + 1.0) && state.logScale < 21.8);
                        }
                    } else if (obj.kind === 'kerr_black_hole' || obj.kind === 'white_hole' || obj.kind === 'pulsar' || obj.kind === 'wormhole' || obj.kind === 'dyson_swarm') {
                        beaconInWindow = state.logScale > (obj.recommendedLogScale + 1.1) && state.logScale < 26.8;
                    } else if (obj.kind === 'nebula') {
                        beaconInWindow = state.logScale > (obj.recommendedLogScale + 1.1) && state.logScale < 22.0;
                    } else if (obj.kind === 'galaxy') {
                        beaconInWindow = obj.id !== 'milky_way' && state.logScale > (obj.recommendedLogScale + 1.2) && state.logScale < 26.9;
                    } else if (obj.kind === 'cmb_horizon' || obj.kind === 'cosmic_shell' || obj.kind === 'multiverse_bubble') {
                        beaconInWindow = false;
                    } else if (obj.kind === 'planet') {
                        beaconInWindow = state.logScale > 7.35 && state.logScale < 18.0;
                    } else if (obj.kind === 'dwarf_planet') {
                        beaconInWindow = state.logScale > 6.8 && state.logScale < 17.5;
                    } else if (obj.kind === 'manhole_cover' || obj.kind === 'black_hole' || obj.kind === 'spacecraft' || obj.kind === 'asteroid' || obj.kind === 'comet') {
                        beaconInWindow = state.logScale > (Math.log10(Math.max(1, obj.radiusMeters)) + 1.4) && state.logScale < 18.0;
                    } else if (obj.kind === 'moon') {
                        // Show moon beacon when zoomed near its parent planet's moon system
                        const parentOrb = obj.orbit && obj.orbit.kepler ? obj.orbit.kepler.aMeters : (obj.orbit ? obj.orbit.radius : 4e8);
                        const orbLog = Math.log10(Math.max(1e6, parentOrb));
                        beaconInWindow = state.logScale > (orbLog - 1.3) && state.logScale < (orbLog + 1.6);
                    } else if (obj.kind === 'ocean_basin') {
                        beaconInWindow = state.logScale > 3.6 && state.logScale < 6.32;
                    } else if (obj.kind === 'ocean_zone') {
                        beaconInWindow = state.logScale > 2.8 && state.logScale < 5.75;
                    } else if (obj.kind === 'droplet') {
                        beaconInWindow = state.logScale > -1.4 && state.logScale < 2.2;
                    } else if (obj.kind === 'molecule') {
                        beaconInWindow = state.logScale > -8.2 && state.logScale < -2.2;
                    } else if (obj.kind === 'nucleus' || obj.kind === 'proton') {
                        beaconInWindow = state.logScale > -13.8 && state.logScale < -9.35;
                    }
                }

                const maxExtent = Math.max(relRadius, relAura);
                let isVisible;
                if (obj.isAllDimensions) {
                    isVisible = distUnits < 4100 && (beaconInWindow || (relRadius > 0.004 && relRadius < 180));
                } else if (obj.kind === 'star') {
                    isVisible = state.logScale > 3.6 && distUnits < 4100 && (obj.id === 'sun' ? state.logScale < 22.0 : (beaconInWindow || relRadius > 0.002));
                } else if (obj.kind === 'cmb_horizon') {
                    isVisible = state.logScale > 23.0 && relRadius > 0.025 && relRadius < 260;
                } else if (obj.kind === 'multiverse_bubble') {
                    isVisible = state.logScale > 24.4 && distUnits < 4100 && relRadius > 0.04 && relRadius < 220;
                } else if (obj.kind === 'galaxy') {
                    isVisible = distUnits < 4100 && (beaconInWindow || (relRadius > 0.006 && relRadius < 180));
                } else if (obj.kind === 'nebula') {
                    isVisible = distUnits < 4100 && (beaconInWindow || (relRadius > 0.006 && relRadius < 140));
                } else if (obj.kind === 'kerr_black_hole' || obj.kind === 'white_hole' || obj.kind === 'pulsar' || obj.kind === 'wormhole' || obj.kind === 'dyson_swarm') {
                    isVisible = distUnits < 4100 && (beaconInWindow || (maxExtent > 0.002 && relRadius < 160));
                } else if (obj.kind === 'cosmic_shell') {
                    isVisible = relRadius > 0.08 && relRadius < 180;
                } else if (obj.id === 'earth') {
                    isVisible = state.logScale > 2.6 && distUnits < 4100;
                } else if (obj.kind === 'planet' || obj.kind === 'dwarf_planet') {
                    isVisible = state.logScale > 4.2 && distUnits < 4100 && (beaconInWindow || relRadius > 0.002);
                } else if (obj.kind === 'manhole_cover' || obj.kind === 'black_hole' || obj.kind === 'spacecraft' || obj.kind === 'asteroid' || obj.kind === 'comet') {
                    isVisible = distUnits < 4100 && (beaconInWindow || (maxExtent > 0.0018 && relRadius < 180));
                } else if (obj.kind === 'moon') {
                    isVisible = state.logScale > 3.2 && distUnits < 4100 && (beaconInWindow || (relRadius > 0.003 && relRadius < 220));
                } else {
                    isVisible = distUnits < 3600 && (beaconInWindow || (maxExtent > 0.0018 && relRadius < 220));
                }

                n.root.visible = isVisible;
                n.labelEl.style.display = 'none';
                if (!isVisible) continue;

                n.root.position.set(rx, ry, rz);
                if (TEX && obj.textureKey && relRadius > 0.015) TEX.touchKey(obj.textureKey);
                let isPinpointBeacon = false;

                // Compute live world-space direction from this body toward its Host Star (or the Sun)!
                if (isCelestial && obj.kind !== 'star' && !obj.isAllDimensions) {
                    let lightOrigin = sunUnits;
                    if (obj.parentId && posMap[obj.parentId]) {
                        const parObj = CAT.getObject(obj.parentId);
                        if (parObj && parObj.kind === 'star') {
                            lightOrigin = posMap[obj.parentId];
                        }
                    }
                    const sdx = lightOrigin.x - p.x;
                    const sdy = lightOrigin.y - p.y;
                    const sdz = lightOrigin.z - p.z;
                    const sLen = Math.hypot(sdx, sdy, sdz);
                    if (sLen > 1e-6) {
                        sunDirTmp.set(sdx / sLen, sdy / sLen, sdz / sLen);
                    } else {
                        sunDirTmp.set(0.55, 0.35, 0.75).normalize();
                    }
                    if (n.coreMat.uniforms && n.coreMat.uniforms.uSunDir) {
                        n.coreMat.uniforms.uSunDir.value.copy(sunDirTmp);
                    }
                    if (n.atmoMesh && n.atmoMesh.material.uniforms && n.atmoMesh.material.uniforms.uSunDir) {
                        n.atmoMesh.material.uniforms.uSunDir.value.copy(sunDirTmp);
                    }
                    if (n.ringMesh && n.ringMesh.material.uniforms && n.ringMesh.material.uniforms.uSunDir) {
                        n.ringMesh.material.uniforms.uSunDir.value.copy(sunDirTmp);
                    }
                }

                // Per-kind rendering & smooth containment shell crossfading
                if (obj.kind === 'star') {
                    const sunFade = smoothstep(3.8, 4.8, state.logScale);
                    const showGlobe = sunFade > 0.01 && relRadius > 0.004;
                    n.coreMesh.visible = showGlobe;
                    if (showGlobe) {
                        n.coreMesh.scale.setScalar(relRadius);
                        n.coreMesh.rotation.y = animTime * (obj.rotationSpeed || 0.025);
                        n.coreMat.uniforms.uTime.value = animTime;
                        n.coreMat.uniforms.uOpacity.value = sunFade;
                    }
                    if (n.coronaMesh) {
                        n.coronaMesh.visible = showGlobe && relRadius < 28;
                        if (n.coronaMesh.visible) {
                            n.coronaMesh.scale.setScalar(relRadius * 1.18);
                            n.coronaMesh.material.uniforms.uTime.value = animTime;
                            n.coronaMesh.material.uniforms.uOpacity.value = 0.86 * sunFade;
                        }
                    }
                    if (n.plumeMesh) {
                        n.plumeMesh.visible = showGlobe && relRadius < 24;
                        if (n.plumeMesh.visible) {
                            n.plumeMesh.scale.setScalar(relRadius * 2.2);
                            n.plumeMesh.quaternion.copy(camera.quaternion);
                            n.plumeMesh.material.uniforms.uTime.value = animTime;
                            n.plumeMesh.material.uniforms.uOpacity.value = 0.96 * sunFade;
                        }
                    }
                    if (n.coreGlow) {
                        // Keep star photosphere crisp and high-contrast up close (plumeMesh renders feathery outer streamers!); glow brightly at pinpoint distances
                        const farGlow = 1.0 - smoothstep(0.02, 0.16, relRadius);
                        n.coreGlow.visible = sunFade > 0.01 && farGlow > 0.01;
                        if (n.coreGlow.visible) {
                            n.coreGlow.scale.setScalar(clamp(distUnits * 0.095, 0.35, 1.4));
                            n.coreGlow.material.opacity = 0.92 * sunFade * farGlow;
                        }
                    }
                    if (n.nucleusBeacon) {
                        const beaconFade = beaconInWindow ? (1.0 - smoothstep(0.03, 0.22, relRadius)) : 0;
                        n.nucleusBeacon.visible = beaconFade > 0.01;
                        if (n.nucleusBeacon.visible) {
                            n.nucleusBeacon.scale.setScalar(clamp(distUnits * 0.075, 0.32, 1.05));
                            n.nucleusBeacon.material.opacity = 0.98 * beaconFade;
                            isPinpointBeacon = true;
                        }
                    }
                    n.hitMesh.scale.setScalar(Math.max(relRadius, isPinpointBeacon ? 0.52 : 0.45));
                    n.focusRing.visible = state.selectedId === obj.id && relRadius > 0.08 && relRadius < 3.6;
                    if (n.focusRing.visible) {
                        n.focusRing.scale.setScalar(relRadius * 1.32);
                        n.focusRing.rotation.z = animTime * 0.14;
                    }
                } else if (obj.id === 'earth') {
                    const globeFade = smoothstep(2.8, 4.2, state.logScale);
                    n.coreMesh.visible = globeFade > 0.01 && relRadius > 0.005;
                    n.coreMesh.scale.setScalar(Math.max(relRadius, 0.001));
                    n.coreMat.uniforms.uTime.value = animTime;
                    n.coreMat.uniforms.uOpacity.value = globeFade;
                    if (n.atmoMesh) {
                        n.atmoMesh.visible = n.coreMesh.visible && relRadius < 35;
                        n.atmoMesh.scale.setScalar(relRadius * 1.055);
                        n.atmoMesh.material.uniforms.uOpacity.value = globeFade;
                    }
                    if (n.nucleusBeacon) {
                        const beaconFade = beaconInWindow ? (1.0 - smoothstep(0.02, 0.14, relRadius)) : 0;
                        n.nucleusBeacon.visible = beaconFade > 0.01;
                        if (n.nucleusBeacon.visible) {
                            n.nucleusBeacon.scale.setScalar(clamp(distUnits * 0.055, 0.20, 0.62));
                            n.nucleusBeacon.material.opacity = 0.94 * beaconFade;
                            isPinpointBeacon = true;
                        }
                    }
                    n.hitMesh.scale.setScalar(Math.max(relRadius, isPinpointBeacon ? 0.36 : 0.5));
                    n.focusRing.visible = false;
                } else if (obj.kind === 'cmb_horizon') {
                    n.coreMesh.visible = true;
                    n.coreMesh.scale.setScalar(relRadius);
                    n.coreMat.uniforms.uTime.value = animTime;
                    const cmbVis = smoothstep(23.6, 25.4, state.logScale) * smoothstep(0.025, 0.22, relRadius) * (1.0 - smoothstep(18.0, 65.0, relRadius));
                    n.coreMat.uniforms.uOpacity.value = 0.84 * cmbVis;
                    n.hitMesh.scale.setScalar(0.001);
                    n.focusRing.visible = false;
                } else if (obj.isAllDimensions || isAdGeometricKind(obj.kind) || obj.kind === 'multiverse_bubble') {
                    const showStruct = relRadius > 0.005 && relRadius < 120;
                    n.coreMesh.visible = showStruct;
                    if (showStruct) {
                        n.coreMesh.scale.setScalar(relRadius);
                        n.coreMesh.rotation.y = animTime * (obj.kind === 'ad_box' ? 0.055 : (obj.kind === 'ad_barrel' ? 0.045 : 0.035));
                        if (obj.kind === 'ad_box' || obj.kind === 'ad_polyhedron') {
                            n.coreMesh.rotation.x = Math.sin(animTime * 0.12 + (obj.bubbleSeed || 0)) * 0.14;
                        }
                        const scaleGate = obj.isAllDimensions ? 1.0 : smoothstep(24.6, 25.8, state.logScale);
                        const shellVis = scaleGate * smoothstep(0.005, 0.04, relRadius) * (1.0 - smoothstep(11.0, 44.0, relRadius));
                        if (n.shaderMats) {
                            for (let m = 0; m < n.shaderMats.length; m++) {
                                const sm = n.shaderMats[m];
                                if (sm.uniforms && sm.uniforms.uTime) sm.uniforms.uTime.value = animTime;
                                if (sm.uniforms && sm.uniforms.uOpacity) {
                                    sm.uniforms.uOpacity.value = 0.88 * shellVis;
                                } else if (sm.userData && sm.userData.baseOpacity !== undefined) {
                                    sm.opacity = sm.userData.baseOpacity * shellVis;
                                }
                            }
                        } else if (n.coreMat && n.coreMat.uniforms) {
                            if (n.coreMat.uniforms.uTime) n.coreMat.uniforms.uTime.value = animTime;
                            if (n.coreMat.uniforms.uOpacity) n.coreMat.uniforms.uOpacity.value = 0.88 * shellVis;
                        }
                        if (n.spinPivots) {
                            for (let pIdx = 0; pIdx < n.spinPivots.length; pIdx++) {
                                n.spinPivots[pIdx].rotation.y = -animTime * 0.16;
                                n.spinPivots[pIdx].rotation.x = animTime * 0.11;
                            }
                        }
                    }
                    if (n.nucleusBeacon) {
                        const beaconFade = beaconInWindow ? (1.0 - smoothstep(0.025, 0.16, relRadius)) : 0;
                        n.nucleusBeacon.visible = beaconFade > 0.01;
                        if (n.nucleusBeacon.visible) {
                            const bScale = obj.isSpine ? 0.34 : clamp(distUnits * 0.056, 0.22, 0.72);
                            n.nucleusBeacon.scale.setScalar(bScale);
                            n.nucleusBeacon.material.opacity = 0.94 * beaconFade;
                            isPinpointBeacon = true;
                        }
                    }
                    n.hitMesh.scale.setScalar(Math.max(relRadius < 3.6 ? relRadius : 0.001, isPinpointBeacon ? 0.38 : 0.001));
                    n.focusRing.visible = state.selectedId === obj.id && relRadius > 0.09 && relRadius < 3.6;
                    if (n.focusRing.visible) {
                        n.focusRing.scale.setScalar(relRadius * 1.22);
                        n.focusRing.rotation.z = animTime * 0.14;
                    }
                } else if (obj.kind === 'galaxy') {
                    const isMW = obj.id === 'milky_way';
                    const mwDiskFade = isMW ? smoothstep(21.4, 22.8, state.logScale) : 1.0;
                    const showDisk = relRadius > 0.008 && relRadius < 95 && mwDiskFade > 0.02;
                    n.coreMesh.visible = showDisk;
                    if (showDisk) {
                        n.coreMesh.scale.setScalar(relRadius);
                        n.coreMesh.rotation.y = animTime * 0.025 + (i * 0.7);
                        const galTiltsX = [-0.52, -0.34, 0.38, 0.54, -0.42];
                        const galTiltsZ = [-0.24, 0.18, -0.16];
                        n.coreMesh.rotation.x = isMW ? 0.0 : galTiltsX[i % 5];
                        n.coreMesh.rotation.z = isMW ? 0.0 : galTiltsZ[i % 3];
                        n.coreMat.uniforms.uTime.value = animTime;
                        n.coreMat.uniforms.uOpacity.value = 0.92 * mwDiskFade * (1.0 - smoothstep(16.0, 55.0, relRadius));
                    }
                    if (n.nucleusBeacon) {
                        const beaconFade = beaconInWindow ? (1.0 - smoothstep(0.03, 0.18, relRadius)) : 0;
                        n.nucleusBeacon.visible = beaconFade > 0.01;
                        if (n.nucleusBeacon.visible) {
                            n.nucleusBeacon.scale.setScalar(clamp(distUnits * 0.055, 0.22, 0.72));
                            n.nucleusBeacon.material.opacity = 0.94 * beaconFade;
                            isPinpointBeacon = true;
                        }
                    }
                    n.hitMesh.scale.setScalar(Math.max(isMW ? 0.001 : relRadius * 0.85, isPinpointBeacon ? 0.42 : 0.001));
                    n.focusRing.visible = !isMW && state.selectedId === obj.id && relRadius > 0.1 && relRadius < 3.6;
                    if (n.focusRing.visible) {
                        n.focusRing.scale.setScalar(relRadius * 1.15);
                        n.focusRing.rotation.z = animTime * 0.12;
                    }
                } else if (obj.kind === 'nebula') {
                    const showNeb = relRadius > 0.008 && relRadius < 42;
                    n.coreMesh.visible = showNeb;
                    if (showNeb) {
                        n.coreMesh.scale.setScalar(relRadius);
                        n.coreMesh.rotation.y = animTime * 0.015;
                        n.coreMat.uniforms.uTime.value = animTime;
                        n.coreMat.uniforms.uOpacity.value = 0.86 * (1.0 - smoothstep(3.2, 16.0, relRadius));
                    }
                    if (n.nucleusBeacon) {
                        const beaconFade = beaconInWindow ? (1.0 - smoothstep(0.03, 0.16, relRadius)) : 0;
                        n.nucleusBeacon.visible = beaconFade > 0.01;
                        if (n.nucleusBeacon.visible) {
                            n.nucleusBeacon.scale.setScalar(clamp(distUnits * 0.052, 0.2, 0.62));
                            n.nucleusBeacon.material.opacity = 0.9 * beaconFade;
                            isPinpointBeacon = true;
                        }
                    }
                    n.hitMesh.scale.setScalar(Math.max(relRadius * 0.8, isPinpointBeacon ? 0.38 : 0.22));
                    n.focusRing.visible = state.selectedId === obj.id && relRadius > 0.08 && relRadius < 3.6;
                    if (n.focusRing.visible) {
                        n.focusRing.scale.setScalar(relRadius * 1.18);
                    }
                } else if (obj.kind === 'kerr_black_hole' || obj.kind === 'white_hole' || obj.kind === 'pulsar' || obj.kind === 'wormhole' || obj.kind === 'dyson_swarm') {
                    const showExotic = relRadius > 0.004 && relRadius < 120;
                    n.coreMesh.visible = showExotic;
                    if (showExotic) {
                        n.coreMesh.scale.setScalar(relRadius);
                        if (n.shaderMats) {
                            for (let m = 0; m < n.shaderMats.length; m++) {
                                if (n.shaderMats[m].uniforms && n.shaderMats[m].uniforms.uTime) {
                                    n.shaderMats[m].uniforms.uTime.value = animTime;
                                }
                            }
                        } else if (n.coreMat.uniforms && n.coreMat.uniforms.uTime) {
                            n.coreMat.uniforms.uTime.value = animTime;
                        }
                        if (obj.kind === 'pulsar' && n.spinPivots && n.spinPivots[0]) {
                            n.spinPivots[0].rotation.y = animTime * 7.5;
                        } else if (obj.kind === 'dyson_swarm' && n.spinPivots) {
                            for (let pIdx = 0; pIdx < n.spinPivots.length; pIdx++) {
                                n.spinPivots[pIdx].rotation.y = animTime * (0.28 + pIdx * 0.14) * (pIdx % 2 === 0 ? 1 : -1);
                            }
                        }
                    }
                    if (n.coreGlow) {
                        n.coreGlow.visible = showExotic;
                        n.coreGlow.scale.setScalar(Math.max(relRadius * 4.5, 0.25));
                        n.coreGlow.material.opacity = 0.78;
                    }
                    if (n.nucleusBeacon) {
                        const beaconFade = beaconInWindow ? (1.0 - smoothstep(0.02, 0.14, relRadius)) : 0;
                        n.nucleusBeacon.visible = beaconFade > 0.01;
                        if (n.nucleusBeacon.visible) {
                            n.nucleusBeacon.scale.setScalar(clamp(distUnits * 0.058, 0.22, 0.68));
                            n.nucleusBeacon.material.opacity = 0.94 * beaconFade;
                            isPinpointBeacon = true;
                        }
                    }
                    n.hitMesh.scale.setScalar(Math.max(relRadius * 1.4, isPinpointBeacon ? 0.38 : 0.26));
                    n.focusRing.visible = state.selectedId === obj.id && relRadius > 0.06 && relRadius < 3.6;
                    if (n.focusRing.visible) {
                        n.focusRing.scale.setScalar(relRadius * 1.45);
                        n.focusRing.rotation.z = animTime * 0.22;
                    }
                } else if (obj.kind === 'cosmic_shell') {
                    n.coreMesh.visible = true;
                    n.coreMesh.scale.setScalar(relRadius);
                    n.coreMat.uniforms.uTime.value = animTime;
                    // Smooth fade so Heliopause / Oort Cloud shines when viewing from outside and gently fades inside
                    const outerVis = smoothstep(0.12, 0.8, relRadius) * (1.0 - smoothstep(14.0, 52.0, relRadius));
                    n.coreMat.uniforms.uOpacity.value = 0.72 * outerVis;
                    n.hitMesh.scale.setScalar(0.001);
                    n.focusRing.visible = false;
                } else if (obj.kind === 'planet' || obj.kind === 'dwarf_planet' || obj.kind === 'moon' || obj.kind === 'asteroid' || obj.kind === 'comet' || obj.kind === 'spacecraft' || obj.kind === 'manhole_cover' || obj.kind === 'black_hole') {
                    const showGlobe = relRadius > 0.004 && relRadius < 180;
                    n.coreMesh.visible = showGlobe;
                    if (showGlobe) {
                        const oblate = obj.oblateness || 1.0;
                        if (obj.shapeScale) {
                            n.coreMesh.scale.set(
                                relRadius * obj.shapeScale[0],
                                relRadius * obj.shapeScale[1],
                                relRadius * obj.shapeScale[2]
                            );
                        } else {
                            n.coreMesh.scale.set(relRadius, relRadius * oblate, relRadius);
                        }

                        if (n.coreMat.uniforms && n.coreMat.uniforms.uTime) {
                            n.coreMat.uniforms.uTime.value = animTime;
                        }
                        if (n.coreMat.uniforms && n.coreMat.uniforms.uOpacity) {
                            n.coreMat.uniforms.uOpacity.value = 1.0;
                        }

                        if (obj.id === 'moon' && posMap.earth) {
                            const dxE = posMap.earth.x - p.x;
                            const dzE = posMap.earth.z - p.z;
                            n.coreMesh.rotation.y = Math.atan2(-dzE, dxE);
                        } else if (obj.kind === 'moon' && obj.tidallyLocked && obj.parentId && posMap[obj.parentId]) {
                            const pp = posMap[obj.parentId];
                            n.coreMesh.rotation.y = Math.atan2(-(pp.z - p.z), pp.x - p.x);
                        } else if (obj.kind === 'manhole_cover') {
                            n.coreMesh.rotation.x = animTime * 0.65;
                            n.coreMesh.rotation.z = animTime * 0.92;
                        } else if (obj.kind === 'spacecraft') {
                            n.coreMesh.rotation.y = animTime * 0.18;
                            n.coreMesh.rotation.x = 0.25;
                        } else if (obj.rotationSpeed) {
                            n.coreMesh.rotation.y = animTime * obj.rotationSpeed;
                        }
                    }

                    if (n.cometTail) {
                        const showTail = (showGlobe || isPinpointBeacon) && distUnits < 1400;
                        n.cometTail.group.visible = showTail;
                        if (showTail) {
                            // Orient dual plasma + dust tails STRICTLY away from the Sun!
                            n.cometTail.group.lookAt(
                                rx - sunDirTmp.x * 10,
                                ry - sunDirTmp.y * 10,
                                rz - sunDirTmp.z * 10
                            );
                            const tailScale = Math.max(relRadius * 2.2, clamp(distUnits * 0.015, 0.04, 0.22));
                            n.cometTail.group.scale.setScalar(tailScale);
                            n.cometTail.ionMat.uniforms.uTime.value = animTime;
                            n.cometTail.dustMat.uniforms.uTime.value = animTime;
                        }
                    }

                    if (n.coreGlow && obj.kind === 'comet') {
                        n.coreGlow.visible = showGlobe;
                        n.coreGlow.scale.setScalar(Math.max(relRadius * 5.5, 0.18));
                        n.coreGlow.material.opacity = 0.78;
                    }

                    if (n.atmoMesh) {
                        n.atmoMesh.visible = showGlobe && relRadius < 35;
                        if (n.atmoMesh.visible) {
                            const oblate = obj.oblateness || 1.0;
                            n.atmoMesh.scale.set(relRadius * 1.055, relRadius * oblate * 1.055, relRadius * 1.055);
                            n.atmoMesh.material.uniforms.uOpacity.value = 1.0;
                        }
                    }

                    if (n.ringMesh) {
                        const showRings = relRadius * obj.rings.outerRatio > 0.008 && relRadius < 80;
                        n.ringMesh.visible = showRings;
                        if (showRings) {
                            n.ringMesh.scale.setScalar(relRadius);
                            n.ringMesh.material.uniforms.uPlanetRadiusWorld.value = relRadius;
                            // Update planet shader's world-space ring normal for analytical ring shadow on clouds!
                            if (n.coreMat.uniforms && n.coreMat.uniforms.uRingNormal) {
                                ringNormalTmp.set(0, 1, 0).applyQuaternion(n.bodyPivot.quaternion).normalize();
                                n.coreMat.uniforms.uRingNormal.value.copy(ringNormalTmp);
                            }
                        }
                    }

                    if (n.coreGlow && obj.kind === 'black_hole') {
                        n.coreGlow.visible = showGlobe;
                        n.coreGlow.scale.setScalar(relRadius * 5.2);
                        n.coreGlow.material.opacity = 0.72;
                    }

                    if (n.nucleusBeacon) {
                        const beaconFade = beaconInWindow ? (1.0 - smoothstep(0.018, 0.11, relRadius)) : 0;
                        n.nucleusBeacon.visible = beaconFade > 0.01;
                        if (n.nucleusBeacon.visible) {
                            const bMul = obj.kind === 'planet' ? 0.052 : (obj.isHypothetical ? 0.056 : 0.042);
                            n.nucleusBeacon.scale.setScalar(clamp(distUnits * bMul, 0.16, 0.58));
                            n.nucleusBeacon.material.opacity = 0.92 * beaconFade;
                            isPinpointBeacon = true;
                        }
                    }

                    n.hitMesh.scale.setScalar(Math.max(relRadius * 1.15, isPinpointBeacon ? 0.34 : 0.24));
                    n.focusRing.visible = state.selectedId === obj.id && relRadius > 0.08 && relRadius < 3.6;
                    if (n.focusRing.visible) {
                        const ringMul = obj.rings ? obj.rings.outerRatio * 1.08 : 1.24;
                        n.focusRing.scale.setScalar(relRadius * ringMul);
                        n.focusRing.rotation.z = animTime * 0.18;
                    }
                } else if (obj.kind === 'ocean_basin') {
                    n.coreMesh.visible = false;
                    if (n.auraSprite) n.auraSprite.visible = false;
                    const basinAlpha = beaconInWindow
                        ? smoothstep(3.6, 4.3, state.logScale) * (1.0 - smoothstep(5.95, 6.32, state.logScale))
                        : 0;
                    if (n.nucleusBeacon) {
                        n.nucleusBeacon.visible = basinAlpha > 0.01;
                        if (n.nucleusBeacon.visible) {
                            n.nucleusBeacon.scale.setScalar(clamp(distUnits * 0.07, 0.25, 0.8));
                            n.nucleusBeacon.material.opacity = 0.75 * basinAlpha;
                            isPinpointBeacon = true;
                        }
                    }
                    n.hitMesh.scale.setScalar(isPinpointBeacon ? 0.45 : 0.001);
                    n.focusRing.visible = false;
                } else if (obj.kind === 'ocean_zone' || obj.kind === 'droplet' || obj.kind === 'molecule' || obj.kind === 'atom' || obj.kind === 'nucleus') {
                    const shellVisible = relRadius > 0.012 && relRadius < 34;
                    n.coreMesh.visible = shellVisible;
                    if (shellVisible) {
                        n.coreMesh.scale.setScalar(relRadius);
                        n.coreMat.uniforms.uTime.value = animTime;
                        const innerFade = 1.0 - smoothstep(2.0, 6.5, relRadius);
                        const outerFade = smoothstep(0.012, 0.1, relRadius);
                        const baseOp = obj.kind === 'ocean_zone' ? 0.32 : (obj.kind === 'droplet' ? 0.84 : (obj.kind === 'molecule' ? 0.78 : (obj.kind === 'atom' ? 0.68 : 0.72)));
                        n.coreMat.uniforms.uOpacity.value = (0.04 + baseOp * innerFade) * outerFade;
                    }

                    if (n.auraSprite) {
                        const auraVis = relRadius > 0.015 && relRadius < 14;
                        n.auraSprite.visible = auraVis;
                        if (auraVis) {
                            n.auraSprite.scale.setScalar(relRadius * 2.75);
                            const innerFade = 1.0 - smoothstep(2.0, 6.5, relRadius);
                            n.auraSprite.material.opacity = 0.18 * (0.2 + 0.8 * innerFade);
                        }
                    }

                    if (n.nucleusBeacon) {
                        const beaconFade = beaconInWindow ? (1.0 - smoothstep(0.015, 0.09, relRadius)) : 0;
                        n.nucleusBeacon.visible = beaconFade > 0.01;
                        if (n.nucleusBeacon.visible) {
                            n.nucleusBeacon.scale.setScalar(clamp(distUnits * 0.055, 0.2, 0.62));
                            n.nucleusBeacon.material.opacity = 0.9 * beaconFade;
                            isPinpointBeacon = true;
                        }
                    }

                    n.hitMesh.scale.setScalar(Math.max(relRadius, isPinpointBeacon ? 0.3 : 0.2));
                    n.focusRing.visible = state.selectedId === obj.id && relRadius < 4.0 && relRadius > 0.15;
                    if (n.focusRing.visible) {
                        n.focusRing.scale.setScalar(relRadius * 1.15);
                        n.focusRing.rotation.z = animTime * 0.2;
                    }
                } else if (obj.kind === 'proton' || obj.kind === 'neutron') {
                    const shellVisible = relRadius > 0.012 && relRadius < 32;
                    n.coreMesh.visible = shellVisible;
                    if (shellVisible) {
                        n.coreMesh.scale.setScalar(relRadius);
                        n.coreMat.uniforms.uTime.value = animTime;
                        const innerFade = 1.0 - smoothstep(2.4, 7.5, relRadius);
                        const outerFade = smoothstep(0.012, 0.1, relRadius);
                        n.coreMat.uniforms.uOpacity.value = (0.12 + 0.72 * innerFade) * outerFade;
                    }

                    if (n.auraSprite) {
                        const auraVis = relRadius > 0.015 && relRadius < 12;
                        n.auraSprite.visible = auraVis;
                        if (auraVis) {
                            const innerFade = 1.0 - smoothstep(2.4, 7.5, relRadius);
                            n.auraSprite.scale.setScalar(relRadius * 2.9);
                            n.auraSprite.material.opacity = 0.24 * (0.25 + 0.75 * innerFade);
                        }
                    }

                    if (n.nucleusBeacon) {
                        const beaconFade = beaconInWindow ? (1.0 - smoothstep(0.015, 0.09, relRadius)) : 0;
                        n.nucleusBeacon.visible = beaconFade > 0.01;
                        if (n.nucleusBeacon.visible) {
                            n.nucleusBeacon.scale.setScalar(clamp(distUnits * 0.052, 0.18, 0.58));
                            n.nucleusBeacon.material.opacity = 0.92 * beaconFade;
                            isPinpointBeacon = true;
                        }
                    }

                    n.hitMesh.scale.setScalar(Math.max(relRadius, isPinpointBeacon ? 0.26 : 0.18));
                    n.focusRing.visible = state.selectedId === obj.id && relRadius < 4.0 && relRadius > 0.15;
                    if (n.focusRing.visible) {
                        n.focusRing.scale.setScalar(relRadius * 1.18);
                        n.focusRing.rotation.z = animTime * 0.25;
                    }
                } else if (obj.kind === 'electron') {
                    const showCore = relRadius > 0.008 && relRadius < 42;
                    n.coreMesh.visible = showCore;
                    if (showCore) {
                        n.coreMesh.scale.setScalar(relRadius);
                        n.coreMat.uniforms.uTime.value = animTime;
                        const insideFade = 1.0 - smoothstep(2.0, 6.2, relRadius);
                        n.coreMat.uniforms.uOpacity.value = 0.14 + 0.82 * insideFade;
                    }

                    const coreGlowFade = (1.0 - smoothstep(3.5, 9.0, relRadius)) * Math.max(
                        smoothstep(0.0005, 0.004, relRadius),
                        smoothstep(0.4, 1.8, relAura)
                    );
                    n.coreGlow.visible = coreGlowFade > 0.01;
                    if (n.coreGlow.visible) {
                        n.coreGlow.scale.setScalar(Math.max(relRadius * 4.2, 0.16));
                        n.coreGlow.material.opacity = 0.86 * coreGlowFade;
                    }

                    const cloudFadeIn = smoothstep(0.012, 0.075, relAura);
                    const cloudFadeOutInside = 1.0 - smoothstep(2.0, 5.5, relAura);
                    const cloudAlpha = cloudFadeIn * cloudFadeOutInside;

                    n.auraSprite.visible = cloudAlpha > 0.01;
                    if (n.auraSprite.visible) {
                        n.auraSprite.scale.setScalar(relAura * 2.4);
                        n.auraSprite.material.opacity = 0.88 * cloudAlpha;
                    }
                    n.auraInnerSprite.visible = cloudAlpha > 0.01;
                    if (n.auraInnerSprite.visible) {
                        n.auraInnerSprite.scale.setScalar(relAura * 1.0);
                        n.auraInnerSprite.material.opacity = 0.95 * cloudAlpha;
                    }

                    const effectiveHit = Math.max(relRadius * 1.4, relAura * (cloudAlpha > 0.15 ? 0.85 : 0.0), 0.2);
                    n.hitMesh.scale.setScalar(effectiveHit);

                    const ringR = relRadius > 0.12 ? relRadius * 1.38 : relAura * 0.72;
                    n.focusRing.visible = state.selectedId === obj.id && ringR > 0.1 && ringR < 3.6;
                    if (n.focusRing.visible) {
                        n.focusRing.scale.setScalar(ringR);
                        n.focusRing.rotation.z = animTime * 0.7;
                    }
                } else if (obj.kind === 'quark') {
                    const showCore = relRadius > 0.008 && relRadius < 42;
                    n.coreMesh.visible = showCore;
                    if (showCore) {
                        n.coreMesh.scale.setScalar(relRadius);
                        n.coreMat.uniforms.uTime.value = animTime;
                        const insideFade = 1.0 - smoothstep(2.0, 6.2, relRadius);
                        n.coreMat.uniforms.uOpacity.value = 0.14 + 0.82 * insideFade;
                    }

                    const coreGlowFade = (1.0 - smoothstep(3.5, 9.0, relRadius)) * smoothstep(0.0005, 0.004, relRadius);
                    n.coreGlow.visible = coreGlowFade > 0.01;
                    if (n.coreGlow.visible) {
                        n.coreGlow.scale.setScalar(Math.max(relRadius * 4.2, 0.16));
                        n.coreGlow.material.opacity = 0.76 * coreGlowFade;
                    }

                    const cloudFadeIn = smoothstep(0.018, 0.14, relAura);
                    const cloudFadeOutInside = 1.0 - smoothstep(2.2, 6.0, relAura);
                    const cloudAlpha = cloudFadeIn * cloudFadeOutInside;

                    n.auraSprite.visible = cloudAlpha > 0.01;
                    if (n.auraSprite.visible) {
                        n.auraSprite.scale.setScalar(relAura * 2.6);
                        n.auraSprite.material.opacity = 0.82 * cloudAlpha;
                    }
                    n.auraInnerSprite.visible = cloudAlpha > 0.01;
                    if (n.auraInnerSprite.visible) {
                        n.auraInnerSprite.scale.setScalar(relAura * 1.1);
                        n.auraInnerSprite.material.opacity = 0.9 * cloudAlpha;
                    }

                    const effectiveHit = Math.max(relRadius * 1.3, relAura * (cloudAlpha > 0.25 ? 0.6 : 0.0), 0.16);
                    n.hitMesh.scale.setScalar(effectiveHit);

                    const ringR = relRadius > 0.12 ? relRadius * 1.32 : relAura * 0.68;
                    n.focusRing.visible = state.selectedId === obj.id && ringR > 0.12 && ringR < 3.6;
                    if (n.focusRing.visible) {
                        n.focusRing.scale.setScalar(ringR);
                        n.focusRing.rotation.z = animTime * 0.4;
                    }
                } else {
                    // Preon
                    const preonFade = smoothstep(0.006, 0.035, relRadius);
                    n.coreMesh.visible = preonFade > 0.01;
                    if (n.coreMesh.visible) {
                        n.coreMesh.scale.setScalar(relRadius);
                        n.coreMat.uniforms.uTime.value = animTime;
                        n.coreMat.uniforms.uOpacity.value = preonFade;
                    }

                    n.coreGlow.visible = preonFade > 0.01;
                    if (n.coreGlow.visible) {
                        n.coreGlow.scale.setScalar(relRadius * 4.2);
                        n.coreGlow.material.opacity = 0.84 * preonFade;
                    }

                    n.hitMesh.scale.setScalar(Math.max(relRadius * 1.6, 0.16));
                    n.focusRing.visible = state.selectedId === obj.id && relRadius > 0.08 && relRadius < 3.5;
                    if (n.focusRing.visible) {
                        n.focusRing.scale.setScalar(relRadius * 1.55);
                        n.focusRing.rotation.z = animTime * 0.55;
                    }
                }

                // Determine if this node is a clean floating-label candidate
                if (state.showLabels) {
                    const apparentSize = Math.max(relRadius, relAura * 0.45) / Math.max(distUnits, 0.001);
                    const isSelected = state.selectedId === obj.id;
                    const parentNode = obj.parentId ? nodes[obj.parentId] : null;

                    let parentOpen = true;
                    if (parentNode && !isSelected) {
                        if (obj.isAllDimensions && !obj.isOrbiter && parentNode.relRadius < 0.72) parentOpen = false;
                        if (obj.kind === 'preon' && parentNode.relRadius < 0.75) parentOpen = false;
                        if (obj.kind === 'quark' && parentNode.relRadius < 0.55) parentOpen = false;
                        if ((obj.kind === 'proton' || obj.kind === 'neutron') && parentNode.obj.kind === 'nucleus' && parentNode.relRadius < 0.45) {
                            parentOpen = false;
                        }
                    }

                    const shellTooBig =
                        (obj.isAllDimensions || isAdGeometricKind(obj.kind) || obj.kind === 'multiverse_bubble' ||
                         obj.kind === 'planet' || obj.kind === 'ocean_zone' || obj.kind === 'droplet' ||
                         obj.kind === 'molecule' || obj.kind === 'atom' || obj.kind === 'nucleus' ||
                         obj.kind === 'proton' || obj.kind === 'neutron' || obj.kind === 'quark' || obj.kind === 'electron') &&
                        relRadius > 4.2 && distUnits < relRadius * 2.5;

                    const actuallyRendered =
                        n.coreMesh.visible ||
                        isPinpointBeacon ||
                        (n.auraSprite && n.auraSprite.visible);

                    const earthReady = obj.id !== 'earth' || state.logScale >= 5.9 || distUnits > 30;
                    const starBoost = obj.kind === 'star' ? 14 : (obj.kind === 'planet' ? 9 : ((obj.isSpine || obj.isOrbiter) ? 11 : (obj.isHypothetical ? 6 : 0)));

                    if (actuallyRendered && earthReady && parentOpen && !shellTooBig && (apparentSize > 0.004 || isPinpointBeacon || isSelected)) {
                        labelCandidates.push({
                            node: n,
                            obj: obj,
                            isPinpoint: isPinpointBeacon,
                            priority: (isSelected ? 1000 : 0) + starBoost + (isPinpointBeacon ? 5 : 0) + apparentSize * 20 - distUnits * 0.015
                        });
                    }
                }
            }

            // Project & display up to 18 highest-priority non-overlapping labels
            if (labelCandidates.length > 0) {
                labelCandidates.sort(function (a, b) { return b.priority - a.priority; });
                const placedBoxes = [];
                let shownCount = 0;
                for (let i = 0; i < labelCandidates.length && shownCount < 18; i++) {
                    const item = labelCandidates[i];
                    const n = item.node;
                    const obj = item.obj;
                    const isSel = state.selectedId === obj.id;
                    const relAura = Math.pow(10, clamp(CAT.getObjectLogAura(obj) - state.logScale, -32, 12));

                    projected.copy(n.relPos);
                    const offsetY = item.isPinpoint
                        ? 0.28
                        : Math.min(Math.max(n.relRadius * 1.15, relAura * 0.42), 2.1);
                    projected.y += offsetY;
                    projected.project(camera);

                    if (projected.z > -1 && projected.z < 1) {
                        const sx = (projected.x * 0.5 + 0.5) * width;
                        const sy = (-projected.y * 0.5 + 0.5) * height;
                        if (sx > -80 && sx < width + 80 && sy > -40 && sy < height + 40) {
                            let collides = false;
                            if (!isSel) {
                                for (let pIdx = 0; pIdx < placedBoxes.length; pIdx++) {
                                    if (Math.abs(sx - placedBoxes[pIdx].x) < 138 && Math.abs(sy - placedBoxes[pIdx].y) < 25) {
                                        collides = true;
                                        break;
                                    }
                                }
                            }
                            if (collides) continue;
                            placedBoxes.push({ x: sx, y: sy });
                            shownCount++;

                            n.labelEl.style.display = 'flex';
                            n.labelEl.style.transform = 'translate(-50%, -50%) translate3d(' + sx.toFixed(1) + 'px,' + sy.toFixed(1) + 'px,0)';
                            n.labelEl.classList.toggle('is-selected', isSel);
                            if (state.logScale >= -24 && state.logScale <= 26.8) {
                                n.distSpan.textContent = CAT.formatDistance(n.distUnits * safeUnitMeters);
                            } else {
                                const distLog = state.logScale + Math.log10(Math.max(1e-12, n.distUnits));
                                n.distSpan.textContent = CAT.formatLogDistance(distLog);
                            }
                        }
                    }
                }
            }

            // Update GPU Keplerian Swarm (all ~1.60M real discovered minor planets & comets!)
            const dpr = Math.min(window.devicePixelRatio || 1, (QUALITY ? QUALITY.getActivePreset().maxDpr : 2) || 2);
            if (swarm) {
                const sunM = (state.logScale >= 7.5 && state.logScale <= 16.5 && posMap.sun)
                    ? { x: posMap.sun.x * safeUnitMeters, y: posMap.sun.y * safeUnitMeters, z: posMap.sun.z * safeUnitMeters }
                    : { x: 0, y: 0, z: 0 };
                swarm.update(state.logScale, state.simDays, sunM, safeUnitMeters, dpr);
            }

            // Update Scale-Gated GPU Universe Renderer (109K HYG Stars, 6.5K Exoplanets, 12K OpenNGC, Milky Way & 93-Gly Cosmic Web!)
            if (universeRenderer) {
                const inUniWin = state.logScale >= 14.2 && state.logScale <= 28.0;
                const sunRelM = (inUniWin && posMap.sun)
                    ? { x: posMap.sun.x * safeUnitMeters, y: posMap.sun.y * safeUnitMeters, z: posMap.sun.z * safeUnitMeters }
                    : null;
                const mwRelM = (inUniWin && posMap.milky_way)
                    ? { x: posMap.milky_way.x * safeUnitMeters, y: posMap.milky_way.y * safeUnitMeters, z: posMap.milky_way.z * safeUnitMeters }
                    : null;
                const uniRelM = (inUniWin && posMap.observable_universe)
                    ? { x: posMap.observable_universe.x * safeUnitMeters, y: posMap.observable_universe.y * safeUnitMeters, z: posMap.observable_universe.z * safeUnitMeters }
                    : null;
                universeRenderer.update(
                    state.logScale,
                    animTime,
                    sunRelM,
                    mwRelM,
                    uniRelM,
                    safeUnitMeters,
                    dpr
                );
            }

            // Single-draw-call GPU point cloud for all 443 outer irregular planetary moons!
            let mmCount = 0;
            if (state.logScale > 6.4 && state.logScale < 11.4) {
                for (let i = 0; i < CAT.OBJECTS.length && mmCount < minorMoonMax; i++) {
                    const obj = CAT.OBJECTS[i];
                    if (!obj.isMinorMoon || nodes[obj.id]) continue;
                    const p = posMap[obj.id];
                    if (!p) continue;
                    const rx = p.x;
                    const ry = p.y;
                    const rz = p.z;
                    const d = Math.hypot(rx - camera.position.x, ry - camera.position.y, rz - camera.position.z);
                    if (d > 1600) continue;
                    minorMoonPos[mmCount * 3] = rx;
                    minorMoonPos[mmCount * 3 + 1] = ry;
                    minorMoonPos[mmCount * 3 + 2] = rz;
                    minorMoonColTmp.set(obj.accentHex || '#cbd5e1');
                    minorMoonCol[mmCount * 3] = minorMoonColTmp.r;
                    minorMoonCol[mmCount * 3 + 1] = minorMoonColTmp.g;
                    minorMoonCol[mmCount * 3 + 2] = minorMoonColTmp.b;
                    minorMoonSize[mmCount] = 3.2;
                    mmCount++;
                }
            }
            minorMoonPoints.visible = mmCount > 0;
            if (mmCount > 0) {
                minorMoonGeo.setDrawRange(0, mmCount);
                minorMoonGeo.attributes.position.needsUpdate = true;
                minorMoonGeo.attributes.color.needsUpdate = true;
                minorMoonGeo.attributes.aSize.needsUpdate = true;
                minorMoonMat.uniforms.uOpacity.value = 0.78;
            }

            // Update ALL orbital tracks (Kepler ellipses/hyperbolas, escape vectors, All Dimensions scaleOrbits, Moon & Electrons!)
            for (let i = 0; i < orbitalTracks.length; i++) {
                const ot = orbitalTracks[i];
                if (!CAT.isObjectVisible(ot.obj)) {
                    ot.track.group.visible = false;
                    continue;
                }
                const pNode = nodes[ot.parentId];
                if (!pNode || !pNode.root.visible) {
                    ot.track.group.visible = false;
                    continue;
                }
                if (ot.kind === 'kepler') {
                    const refLog = Math.log10(Math.max(1, ot.track.scaleRefMeters));
                    const refUnits = Math.pow(10, clamp(refLog - state.logScale, -24, 10));
                    const orbitVis = smoothstep(0.05, 0.30, refUnits) * (1.0 - smoothstep(260, 820, refUnits));
                    ot.track.group.visible = orbitVis > 0.01 && pNode.distUnits < 3200;
                    if (ot.track.group.visible) {
                        ot.track.group.position.copy(pNode.relPos);
                        ot.track.group.scale.setScalar(refUnits);
                        const baseOp = ot.obj.isHypothetical ? 0.62 : (ot.obj.kind === 'planet' ? 0.34 : 0.24);
                        if (ot.track.isDashed) {
                            ot.track.lineMat.uniforms.uOpacity.value = baseOp * orbitVis;
                            ot.track.lineMat.uniforms.uTime.value = animTime;
                        } else {
                            ot.track.lineMat.opacity = baseOp * orbitVis;
                        }
                    }
                } else if (ot.kind === 'scale_orbit') {
                    const so = ot.obj.scaleOrbit;
                    const orbitR = Math.pow(10, clamp(so.logRadius - state.logScale, -24, 10));
                    const orbitVis = smoothstep(0.08, 0.36, orbitR) * (1.0 - smoothstep(140, 420, orbitR));
                    ot.track.group.visible = orbitVis > 0.01 && pNode.distUnits < 2600;
                    if (ot.track.group.visible) {
                        ot.track.group.position.copy(pNode.relPos);
                        ot.track.group.scale.setScalar(orbitR);
                        ot.track.ringMat.opacity = 0.42 * orbitVis;
                        ot.track.trailMat.opacity = 0.9 * orbitVis;
                        ot.track.updateTrail((so.phase || 0) + simTime * (so.speed || 0.05));
                    }
                } else {
                    const orbLog = Math.log10(Math.max(1e-45, ot.obj.orbit.radius));
                    const orbitR = Math.pow(10, clamp(orbLog - state.logScale, -24, 10));
                    const orbitVis = smoothstep(0.08, 0.36, orbitR) * (1.0 - smoothstep(140, 420, orbitR));
                    ot.track.group.visible = orbitVis > 0.01 && pNode.distUnits < 2600;
                    if (ot.track.group.visible) {
                        ot.track.group.position.copy(pNode.relPos);
                        ot.track.group.scale.setScalar(orbitR);
                        ot.track.ringMat.opacity = 0.24 * orbitVis;
                        ot.track.trailMat.opacity = 0.8 * orbitVis;
                        ot.track.updateTrail(ot.obj.orbit.phase + simTime * ot.obj.orbit.speed);
                    }
                }
            }

            // Update ZERO-GC dynamic bond tubes (Covalent O-H, Gluon Flux, Preon Filaments)
            for (let i = 0; i < bondList.length; i++) {
                const bond = bondList[i];
                const na = nodes[bond.a];
                const nb = nodes[bond.b];
                if (!na || !nb || !na.root.visible || !nb.root.visible || na.distUnits > 45) {
                    bond.dyn.mesh.visible = false;
                    continue;
                }
                const span = na.relPos.distanceTo(nb.relPos);
                let vis = 0;
                let rad = 0;
                if (bond.kind === 'covalent') {
                    vis = smoothstep(0.18, 0.65, span) * (1.0 - smoothstep(22.0, 60.0, span)) * 0.72;
                    rad = clamp(span * 0.045, 0.02, 0.14);
                } else if (bond.kind === 'gluon') {
                    vis = smoothstep(0.22, 0.85, span) * (1.0 - smoothstep(22.0, 68.0, span)) * 0.68;
                    rad = clamp(span * 0.022, 0.012, 0.085);
                } else {
                    vis = smoothstep(0.18, 0.65, span) * (1.0 - smoothstep(28.0, 85.0, span)) * 0.62;
                    rad = clamp(span * 0.014, 0.008, 0.052);
                }

                if (vis <= 0.015) {
                    bond.dyn.mesh.visible = false;
                    continue;
                }

                bond.dyn.mesh.visible = true;
                bond.mat.uniforms.uTime.value = animTime;
                bond.mat.uniforms.uOpacity.value = vis;

                midVec.addVectors(na.relPos, nb.relPos).multiplyScalar(0.5);
                dirVec.subVectors(nb.relPos, na.relPos).normalize();
                perpVec.set(-dirVec.y, dirVec.x, dirVec.z * 0.5).normalize();
                const wobble = Math.sin(animTime * 1.4 + bond.phase) * bond.bow * span;
                midVec.addScaledVector(perpVec, wobble + (bond.kind === 'covalent' ? 0 : span * 0.11));

                bond.dyn.updateCurve(na.relPos, midVec, nb.relPos, rad);
            }

            // Update Scale-Specific Pacific Ocean Immersive Environments:
            //  1) Liquid H2O neighboring molecules swarm (10^-9.5 m -> 10^-6.2 m)
            if (nodes.h2o && posMap.h2o) {
                const swarmAlpha = smoothstep(-9.5, -8.6, state.logScale) * (1.0 - smoothstep(-7.4, -6.2, state.logScale));
                waterSwarm.group.visible = swarmAlpha > 0.01;
                if (waterSwarm.group.visible) {
                    const h2oPos = posMap.h2o;
                    waterSwarm.group.position.set(h2oPos.x, h2oPos.y, h2oPos.z);
                    waterSwarm.group.scale.setScalar(1.65e-10 / safeUnitMeters);
                    waterSwarm.update(animTime, swarmAlpha);
                }
            }

            //  2) Microscopic seawater plankton & bubbles inside the Pacific droplet (10^-6.0 m -> 10^-1.8 m)
            if (nodes.water_drop && posMap.water_drop) {
                const microAlpha = smoothstep(-6.0, -4.6, state.logScale) * (1.0 - smoothstep(-2.4, -1.2, state.logScale));
                microMarine.group.visible = microAlpha > 0.01;
                if (microMarine.group.visible) {
                    const dp = posMap.water_drop;
                    microMarine.group.position.set(dp.x, dp.y, dp.z);
                    microMarine.group.scale.setScalar(2.5e-3 / safeUnitMeters);
                    microMarine.update(animTime, microAlpha);
                }
            }

            //  3) Sunlit Underwater Pacific Ocean (waves overhead, god-rays, rising bubbles, fish schools, manta ray, blue whale!)
            if (nodes.pacific_waters && posMap.pacific_waters) {
                const uwAlpha = smoothstep(-2.0, -0.7, state.logScale) * (1.0 - smoothstep(2.4, 3.8, state.logScale));
                underwaterPacific.group.visible = uwAlpha > 0.01;
                if (underwaterPacific.group.visible) {
                    const pw = posMap.pacific_waters;
                    underwaterPacific.group.position.set(pw.x, pw.y, pw.z);
                    underwaterPacific.group.scale.setScalar(1.0 / safeUnitMeters); // 1 local unit = 1 real meter!
                    underwaterPacific.update(animTime, simTime, uwAlpha);
                }
            }

            if (callbacks && callbacks.onTelemetry) {
                const viewSpanLog = state.logScale + Math.log10(orbitDist * 1.4);
                callbacks.onTelemetry({
                    logScale: state.logScale,
                    unitMeters: safeUnitMeters,
                    viewSpanMeters: (state.logScale >= -25 && state.logScale <= 26.8) ? (safeUnitMeters * orbitDist * 1.4) : NaN,
                    viewSpanLog: viewSpanLog,
                    selectedId: state.selectedId
                });
            }
        }

        function setActive(isActive) {
            state.active = isActive;
            if (!isActive) {
                clearKeys();
                Object.keys(nodes).forEach(function (id) {
                    nodes[id].labelEl.style.display = 'none';
                });
            }
        }

        function setShowLabels(v) { state.showLabels = v; }
        function setShowGrid(v) { state.showGrid = v; }
        function render(renderer) { renderer.render(scene, camera); }

        /**
         * On-demand 3D Materialization for ANY of the ~1.58 million MPC/JPL small bodies!
         * Converts a Flask /api/solar/object/<id> record into a live 3D asteroid or active
         * dual-tail comet with its exact Float64 Keplerian/hyperbolic orbit and flies to it.
         */
        function materializeCatalogObject(rec) {
            if (!rec || !rec.id) return null;
            const objId = 'mpc_' + rec.id;
            let obj = CAT.getObject(objId);
            if (!obj) {
                const AU = CAT.AU_METERS;
                const isComet = Boolean(rec.is_comet);
                const radM = Math.max(12, rec.radius_m || 500);
                const famColors = [
                    '#fb923c', '#d6c3a5', '#c29b6c', '#f59e0b',
                    '#2dd4bf', '#38bdf8', '#818cf8', '#bae6fd'
                ];
                const hex = famColors[rec.family_id || 1] || '#d6c3a5';
                const periodDays = rec.e < 1.0 && rec.n_deg_day > 0
                    ? (360.0 / rec.n_deg_day)
                    : 0;
                const periodLabel = rec.e >= 1.0
                    ? ('Hyperbolic Escape • e = ' + Number(rec.e).toFixed(3))
                    : (periodDays > 730
                        ? ((periodDays / 365.25).toFixed(2) + ' years • e = ' + Number(rec.e).toFixed(3))
                        : (Math.round(periodDays) + ' days • e = ' + Number(rec.e).toFixed(3)));
                const diamStr = radM >= 500
                    ? ('~' + (radM * 2 / 1000).toFixed(radM > 5000 ? 1 : 2) + ' km (from H = ' + rec.h_mag + ')')
                    : ('~' + Math.round(radM * 2) + ' m (from H = ' + rec.h_mag + ')');

                const seed = rec.id;
                obj = {
                    id: objId,
                    isDynamicMaterialized: true,
                    name: rec.name || rec.desig,
                    symbol: isComet ? '☄' : '🪨',
                    subtitle: (rec.family || 'Small Solar System Body') + ' • MPC ' + rec.desig,
                    category: rec.family || 'Small Solar System Body',
                    parentId: 'sun',
                    radiusMeters: radM,
                    auraRadiusMeters: radM * (isComet ? 8.5 : 1.6),
                    recommendedLogScale: Math.log10(radM) + (isComet ? 0.85 : 0.42),
                    massLabel: 'H = ' + rec.h_mag + ' mag',
                    diameterLabel: diamStr,
                    orbitDistanceLabel: Number(rec.a_au).toFixed(3) + ' AU • i = ' + Number(rec.inc_deg).toFixed(2) + '°',
                    orbitalPeriodLabel: periodLabel,
                    discoveryLabel: 'IAU Minor Planet Center Catalog (' + rec.desig + ')',
                    composition: isComet
                        ? 'Volatile Water/CO₂ Ices & Primitive Solar Nebula Dust'
                        : 'Ancient Silicate, Carbonaceous, or Metallic Small Body',
                    accentHex: hex,
                    coreColor: isComet ? 0x67e8f9 : 0x8e867c,
                    rimColor: isComet ? 0xe0f2fe : 0xd6d3d1,
                    secondaryColor: isComet ? 0x1e3a8a : 0x57534e,
                    kind: isComet ? 'comet' : 'asteroid',
                    surfaceStyle: isComet ? 'icy' : 'regolith',
                    shapeScale: [
                        1.04 + ((seed * 19) % 45) * 0.01,
                        0.68 + ((seed * 29) % 28) * 0.01,
                        0.84 + ((seed * 37) % 24) * 0.01
                    ],
                    rotationSpeed: 0.14 + (seed % 9) * 0.03,
                    orbit: {
                        kepler: {
                            aMeters: Math.abs(rec.a_au) * AU,
                            e: rec.e,
                            incDeg: rec.inc_deg,
                            nodeDeg: rec.node_deg,
                            omegaDeg: rec.omega_deg,
                            M0Deg: rec.m0_deg,
                            periodDays: periodDays || undefined,
                            meanMotionRadPerDay: (rec.n_deg_day || 0) * (Math.PI / 180)
                        }
                    },
                    description:
                        'Real discovered Solar System ' + (rec.family || 'small body').toLowerCase() +
                        ' from the official IAU Minor Planet Center catalog (epoch Dec 11, 2026), orbiting at semi-major axis ' +
                        Number(rec.a_au).toFixed(3) + ' AU with inclination ' + Number(rec.inc_deg).toFixed(2) + '° and eccentricity ' + Number(rec.e).toFixed(4) + '.',
                    funFact:
                        'This is one of over 1.58 million real discovered minor planets and comets tracked by astronomers across the Solar System — materialized into 3D on the fly at its true orbital position!'
                };
                CAT.registerObject(obj);
            }
            if (!nodes[objId]) {
                createNodeForObject(obj, CAT.OBJECTS.length);
            }
            touchDynamicGroup(objId, [objId]);
            return objId;
        }

        function safeParseMeta(metaStr) {
            if (!metaStr || typeof metaStr !== 'string' || metaStr.charAt(0) !== '{') return null;
            try { return JSON.parse(metaStr); } catch (_) { return null; }
        }

        function spectralFromBv(bvVal) {
            const bv = bvVal !== undefined && bvVal !== null ? Number(bvVal) : 0.65;
            if (bv < -0.05) return { spectral: [0.60, 0.78, 1.0], accent: '#93c5fd', coreHex: 0x60a5fa, rimHex: 0xdbeafe, tint: 'Blue-White' };
            if (bv < 0.45)  return { spectral: [0.88, 0.94, 1.0], accent: '#e0f2fe', coreHex: 0xbae6fd, rimHex: 0xf8fafc, tint: 'Crisp White' };
            if (bv < 0.90)  return { spectral: [1.0, 0.90, 0.68], accent: '#fde68a', coreHex: 0xfbbf24, rimHex: 0xfffbeb, tint: 'Golden-Yellow' };
            if (bv < 1.30)  return { spectral: [1.0, 0.70, 0.38], accent: '#fdba74', coreHex: 0xf97316, rimHex: 0xffedd5, tint: 'Warm Orange' };
            return { spectral: [1.0, 0.46, 0.25], accent: '#fb923c', coreHex: 0xea580c, rimHex: 0xfed7aa, tint: 'Red-Orange' };
        }

        /**
         * On-demand 3D Materialization for ANY of the 127,894 real HYG Stars,
         * Confirmed NASA Exoplanets (complete with their alien Host Star + orbiting sibling exoplanets!),
         * or OpenNGC Galaxies & Nebulae from Flask /api/universe/object/<id>!
         */
        function materializeCosmicObject(rec) {
            if (!rec || !rec.id) return null;
            const heroMatch = findMatchingHeroId(rec);
            if (heroMatch) return heroMatch;

            const LY = CAT.LY_METERS;
            const AU = CAT.AU_METERS;
            const distLy = Number(rec.dist_ly || 0);
            const distStr = distLy >= 1e6
                ? ((distLy / 1e6).toFixed(2) + ' Million Light-Years')
                : (distLy >= 1000 ? (Math.round(distLy).toLocaleString('en-US') + ' Light-Years') : (distLy.toFixed(1) + ' Light-Years'));

            // 1) Living Multi-Planet Exoplanet System Materialization!
            if (rec.kind === 'exoplanet') {
                const pMeta = safeParseMeta(rec.meta) || {};
                const hostName = (pMeta.host || rec.alt || ('Host Star #' + rec.id)).trim();
                const heroHostId = findMatchingHeroId({ name: hostName });
                const hostSlug = hostName.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
                const hostId = heroHostId || ('uni_host_' + (hostSlug || rec.id));
                const groupIds = [];

                const stTeff = Number(pMeta.stTeff) || 5500;
                const stRadSun = Math.max(0.08, Math.min(400, Number(pMeta.stRad) || 1.0));
                const stRadM = stRadSun * 6.9634e8;
                const starSpec = spectralFromBv(rec.bv);

                let hostObj = CAT.getObject(hostId);
                if (!hostObj) {
                    hostObj = {
                        id: hostId,
                        isDynamicMaterialized: true,
                        name: hostName,
                        symbol: '★',
                        subtitle: starSpec.tint + ' Exoplanet Host Star • ~' + Math.round(stTeff).toLocaleString('en-US') + ' K',
                        category: 'Exoplanet Host Star',
                        parentId: 'milky_way',
                        radiusMeters: stRadM,
                        auraRadiusMeters: stRadM * 3.0,
                        recommendedLogScale: Math.log10(stRadM) + 0.68,
                        massLabel: stRadSun.toFixed(2) + ' × Sun Radius',
                        diameterLabel: CAT.formatDistance(stRadM * 2) + ' (' + stRadSun.toFixed(2) + ' R☉)',
                        orbitDistanceLabel: distStr + ' from Earth',
                        orbitalPeriodLabel: '~' + Math.round(stTeff).toLocaleString('en-US') + ' K Photosphere',
                        discoveryLabel: 'NASA Exoplanet Archive Host System',
                        composition: 'Hydrogen & Helium Fusion Plasma',
                        accentHex: starSpec.accent,
                        coreColor: starSpec.coreHex,
                        rimColor: starSpec.rimHex,
                        secondaryColor: 0xf97316,
                        spectralColor: starSpec.spectral,
                        kind: 'star',
                        rotationSpeed: 0.03,
                        localOffset: {
                            x: (26600 + Number(rec.x_ly || 0)) * LY,
                            y: (65 + Number(rec.y_ly || 0)) * LY,
                            z: Number(rec.z_ly || 0) * LY
                        },
                        orbit: null,
                        description:
                            hostName + ' is a real ' + starSpec.tint.toLowerCase() + ' star shining ' + distStr +
                            ' from Earth (~' + Math.round(stTeff).toLocaleString('en-US') + ' K), orbited by confirmed alien worlds in the NASA Exoplanet Archive!',
                        funFact:
                            'Zoom out slightly or tap the planet chips below to watch all confirmed planets in the ' + hostName + ' system orbit their alien sun!'
                    };
                    CAT.registerObject(hostObj);
                }
                if (!nodes[hostId]) createNodeForObject(hostObj, CAT.OBJECTS.length);
                if (hostObj.isDynamicMaterialized) groupIds.push(hostId);

                const planetRecords = (Array.isArray(rec.siblings) && rec.siblings.length) ? rec.siblings.slice(0, 12) : [rec];
                if (!planetRecords.some(function (r) { return r.id === rec.id; })) {
                    planetRecords.unshift(rec);
                }

                for (let sIdx = 0; sIdx < planetRecords.length; sIdx++) {
                    const pr = planetRecords[sIdx];
                    const pid = 'uni_' + pr.id;
                    let pObj = CAT.getObject(pid);
                    if (!pObj) {
                        const m = safeParseMeta(pr.meta) || {};
                        const radEarth = Math.max(0.25, Number(m.radEarth) || (Number(pr.radius_m || 1.2e7) / 6.371e6));
                        const pRadM = Math.max(1.5e6, Number(pr.radius_m) || (radEarth * 6.371e6));
                        const aAU = Math.max(0.004, Number(m.aAU) || (0.06 + sIdx * 0.14));
                        const aMeters = Math.max(stRadM * 2.6, aAU * AU);
                        const periodDays = Math.max(0.25, Number(m.periodDays) || (365.25 * Math.pow(aAU, 1.5)));
                        const eqtK = Number(m.eqtK) || 420;

                        let surfStyle = 'terrestrial';
                        let pAccent = '#2dd4bf';
                        let pCore = 0x0d9488;
                        let pRim = 0x99f6e4;
                        let pSec = 0x115e59;
                        let atmoCol = 0x5eead4;
                        let atmoStr = 0.45;
                        let worldType = 'Super-Earth Exoplanet';

                        if (radEarth >= 6.0) {
                            surfStyle = 'gas_giant';
                            if (eqtK > 1000) {
                                worldType = 'Hot Jupiter Gas Giant';
                                pAccent = '#fb923c'; pCore = 0xea580c; pRim = 0xfed7aa; pSec = 0x7c2d12; atmoCol = 0xf97316; atmoStr = 0.65;
                            } else {
                                worldType = 'Gas Giant Exoplanet';
                                pAccent = '#fbbf24'; pCore = 0xd97706; pRim = 0xfef3c7; pSec = 0x78350f; atmoCol = 0xfde68a; atmoStr = 0.55;
                            }
                        } else if (radEarth >= 2.1) {
                            surfStyle = 'ice_giant';
                            worldType = 'Sub-Neptune / Mini-Neptune';
                            pAccent = '#38bdf8'; pCore = 0x0284c7; pRim = 0xbae6fd; pSec = 0x1e3a8a; atmoCol = 0x38bdf8; atmoStr = 0.6;
                        } else if (eqtK > 950) {
                            surfStyle = 'terrestrial';
                            worldType = 'Scorching Lava World';
                            pAccent = '#f87171'; pCore = 0xdc2626; pRim = 0xfecaca; pSec = 0x450a0a; atmoCol = 0xf97316; atmoStr = 0.5;
                        } else if (eqtK >= 205 && eqtK <= 335) {
                            surfStyle = 'terrestrial';
                            worldType = 'Temperate Rocky Exoplanet';
                            pAccent = '#34d399'; pCore = 0x059669; pRim = 0xa7f3d0; pSec = 0x1e3a8a; atmoCol = 0x38bdf8; atmoStr = 0.62;
                        } else if (eqtK < 205) {
                            surfStyle = 'icy';
                            worldType = 'Frozen Ice Exoplanet';
                            pAccent = '#bae6fd'; pCore = 0x7dd3fc; pRim = 0xf0f9ff; pSec = 0x0c4a6e; atmoCol = 0xbae6fd; atmoStr = 0.35;
                        }

                        const periodTxt = periodDays >= 730
                            ? ((periodDays / 365.25).toFixed(2) + ' years')
                            : (periodDays.toFixed(periodDays < 10 ? 2 : 1) + ' days');

                        pObj = {
                            id: pid,
                            isDynamicMaterialized: true,
                            name: pr.name || (hostName + ' Planet'),
                            symbol: '🪐',
                            subtitle: worldType + ' • Orbits ' + hostName,
                            category: worldType,
                            parentId: hostId,
                            radiusMeters: pRadM,
                            auraRadiusMeters: pRadM * 2.1,
                            recommendedLogScale: Math.log10(pRadM) + 0.58,
                            massLabel: radEarth.toFixed(2) + ' × Earth Radius',
                            diameterLabel: CAT.formatDistance(pRadM * 2) + ' (' + radEarth.toFixed(2) + ' R⊕)',
                            orbitDistanceLabel: aAU.toFixed(aAU < 0.1 ? 4 : 3) + ' AU from ' + hostName + ' (' + distStr + ')',
                            orbitalPeriodLabel: periodTxt + (eqtK ? (' • ~' + Math.round(eqtK) + ' K') : ''),
                            discoveryLabel: (m.method || 'NASA Archive') + (m.year ? (' (' + m.year + ')') : ''),
                            composition: worldType,
                            accentHex: pAccent,
                            coreColor: pCore,
                            rimColor: pRim,
                            secondaryColor: pSec,
                            atmosphereColor: atmoCol,
                            atmosphereSunset: 0xf97316,
                            atmosphereStrength: atmoStr,
                            surfaceStyle: surfStyle,
                            rotationSpeed: 0.08 + (pr.id % 7) * 0.02,
                            kind: 'planet',
                            orbit: {
                                kepler: {
                                    aMeters: aMeters,
                                    e: 0.02 + ((pr.id % 9) * 0.01),
                                    incDeg: ((sIdx % 5) - 2) * 0.7,
                                    nodeDeg: (pr.id * 37) % 360,
                                    omegaDeg: (pr.id * 53) % 360,
                                    M0Deg: (sIdx * 137.5 + (pr.id % 360)) % 360,
                                    periodDays: periodDays
                                }
                            },
                            description:
                                (pr.name || 'This exoplanet') + ' is a confirmed ' + worldType.toLowerCase() +
                                ' (' + radEarth.toFixed(2) + '× Earth’s size) orbiting the star ' + hostName + ' every ' + periodTxt +
                                ' at ' + aAU.toFixed(3) + ' AU, ' + distStr + ' from Earth!',
                            funFact:
                                planetRecords.length > 1
                                    ? (hostName + ' has ' + planetRecords.length + ' confirmed planets materialized right here — tap any sibling planet chip below or zoom out to see the whole alien solar system!')
                                    : ('Discovered via the ' + (m.method || 'astronomical') + ' method' + (m.year ? (' in ' + m.year) : '') + ', illuminated live in 3D by its own host star ' + hostName + '!')
                        };
                        CAT.registerObject(pObj);
                    }
                    if (!nodes[pid]) createNodeForObject(pObj, CAT.OBJECTS.length);
                    groupIds.push(pid);
                }

                touchDynamicGroup(hostId, groupIds);
                return 'uni_' + rec.id;
            }

            // 2) Real 3D HYG Stars & OpenNGC Galaxies / Nebulae / Star Clusters
            const objId = 'uni_' + rec.id;
            let obj = CAT.getObject(objId);
            if (!obj) {
                const radM = Math.max(1e6, rec.radius_m || 7e8);
                const metaObj = safeParseMeta(rec.meta) || {};
                const starSpec = spectralFromBv(rec.bv);

                const isGal = rec.kind === 'galaxy_cat';
                const isNeb = rec.kind === 'deepsky' || rec.kind === 'deepsky_cat';

                let kind = 'star';
                let symbol = '★';
                let accent = starSpec.accent;
                let coreHex = starSpec.coreHex;
                let galaxyStyle = null;

                if (isGal) {
                    kind = 'galaxy';
                    symbol = '🌀';
                    accent = '#fbbf24';
                    coreHex = 0xf59e0b;
                    const hub = String(metaObj.hubble || '');
                    const nmCat = String((rec.name || '') + ' ' + (rec.category || ''));
                    if (String(metaObj.arp || '') === '188' || /tadpole/i.test(nmCat)) {
                        galaxyStyle = 'tadpole';
                        accent = '#38bdf8';
                    } else if (/ring|:r\b/i.test(hub) || /ring|cartwheel|hoag|horse\s*shoe/i.test(nmCat) || metaObj.arp === '147' || metaObj.arp === '148') {
                        galaxyStyle = 'ring';
                        accent = '#38bdf8';
                    } else if (metaObj.arp || metaObj.type === 'IG' || metaObj.type === 'IG2' || metaObj.type === 'IG3' || metaObj.type === 'GPair' || /interacting|pair|triplet|quintet|sextet|mice|chain|collid/i.test(nmCat)) {
                        galaxyStyle = 'interacting';
                        accent = '#c084fc';
                    } else if (hub.charAt(0) === 'E' || metaObj.type === 'ClG' || metaObj.type === 'SCG') {
                        galaxyStyle = 'elliptical';
                    } else if (/^I/i.test(hub)) {
                        galaxyStyle = 'irregular';
                    } else {
                        galaxyStyle = 'spiral';
                    }
                } else if (isNeb) {
                    kind = 'nebula';
                    symbol = '☁️';
                    accent = '#f472b6';
                    coreHex = 0xec4899;
                }

                let periodOrSpecLabel = 'True 3D Equatorial Coordinates';
                let discLabel = 'HYG v4.4 / Hipparcos 3D Star Catalog';
                if (isGal || isNeb) {
                    const parts = [];
                    if (metaObj.messier) parts.push(metaObj.messier);
                    if (metaObj.ngc && metaObj.ngc !== metaObj.messier) parts.push(metaObj.ngc);
                    if (metaObj.arp) parts.push('Arp ' + metaObj.arp);
                    if (metaObj.caldwell) parts.push(metaObj.caldwell);
                    if (metaObj.hubble) parts.push('Type ' + metaObj.hubble);
                    if (metaObj.con) parts.push('in ' + metaObj.con);
                    periodOrSpecLabel = parts.length ? parts.join(' • ') : (rec.category || 'Deep-Sky Object');
                    discLabel = 'Deep-Sky Master Catalog (V-mag ' + Number(rec.mag || 0).toFixed(1) + ')';
                } else {
                    const sParts = [];
                    if (metaObj.spect) sParts.push('Class ' + metaObj.spect);
                    if (metaObj.rSun) sParts.push(metaObj.rSun + ' R☉');
                    if (metaObj.con) sParts.push('in ' + metaObj.con);
                    periodOrSpecLabel = sParts.length ? sParts.join(' • ') : (starSpec.tint + ' Star');
                    const idParts = [];
                    if (metaObj.hip) idParts.push('HIP ' + metaObj.hip);
                    if (metaObj.hd) idParts.push('HD ' + metaObj.hd);
                    discLabel = (idParts.length ? idParts.join(' • ') : 'HYG 3D Catalog') +
                        (metaObj.mag !== undefined ? (' • mag ' + metaObj.mag) : '');
                }

                obj = {
                    id: objId,
                    isDynamicMaterialized: true,
                    name: rec.name || rec.alt || ('Cosmic #' + rec.id),
                    symbol: symbol,
                    subtitle: (rec.category || 'Cosmic Object') + (metaObj.con ? (' • Constellation ' + metaObj.con) : ''),
                    category: rec.category || 'Real Cosmic Catalog Object',
                    parentId: isGal && distLy > 3.5e6 ? 'observable_universe' : 'milky_way',
                    radiusMeters: radM,
                    auraRadiusMeters: radM * 2.4,
                    recommendedLogScale: Math.log10(radM) + (isGal || isNeb ? 0.45 : 0.65),
                    massLabel: 'Mag ' + Number(metaObj.mag !== undefined ? metaObj.mag : (rec.mag || 0)).toFixed(2),
                    diameterLabel: CAT.formatDistance(radM * 2),
                    orbitDistanceLabel: distStr + ' from Earth',
                    orbitalPeriodLabel: periodOrSpecLabel,
                    discoveryLabel: discLabel,
                    composition: rec.category || 'Real Astronomical Catalog Object',
                    accentHex: accent,
                    coreColor: coreHex,
                    rimColor: isNeb ? 0x38bdf8 : starSpec.rimHex,
                    secondaryColor: isGal ? 0xa855f7 : 0x38bdf8,
                    spectralColor: kind === 'star' ? starSpec.spectral : null,
                    galaxyStyle: galaxyStyle,
                    kind: kind,
                    localOffset: (isGal && distLy > 3.5e6)
                        ? {
                            x: Number(rec.x_ly || 0) * LY,
                            y: Number(rec.y_ly || 0) * LY,
                            z: Number(rec.z_ly || 0) * LY
                        }
                        : {
                            x: (26600 + Number(rec.x_ly || 0)) * LY,
                            y: (65 + Number(rec.y_ly || 0)) * LY,
                            z: Number(rec.z_ly || 0) * LY
                        },
                    orbit: null,
                    description:
                        (rec.name || 'This cosmic object') + ' is a real ' + (rec.category || 'astronomical object').toLowerCase() +
                        ' located ' + distStr + ' from our Solar System' + (metaObj.con ? (' toward the constellation ' + metaObj.con) : '') + '!',
                    funFact:
                        'Materialized live in 3D from over 160,000 real stars, exoplanets, and deep-sky galaxies & nebulae — use ↶ Back anytime to warp right back to your previous view!'
                };
                CAT.registerObject(obj);
            }
            if (!nodes[objId]) {
                createNodeForObject(obj, CAT.OBJECTS.length);
            }
            touchDynamicGroup(objId, [objId]);
            return objId;
        }

        /**
         * Deterministic 3D Materialization for procedural Milky Way spiral cloud points (240K)
         * and 93-Billion-Light-Year Cosmic Web superclusters/filaments (120K), ensuring ZERO dead dots
         * anywhere from the Galactic Core out to the edge of the Observable Universe!
         */
        function materializeProceduralCosmicPoint(cand) {
            if (!cand) return null;
            const LY = CAT.LY_METERS;
            const AU = CAT.AU_METERS;
            const KLY = LY * 1e3;
            const GLY = LY * 1e9;
            const idx = cand.vertexIdx || 0;
            const hash = ((idx * 2654435761) >>> 0);

            if (cand.kind === 'procedural_mw') {
                const objId = 'proc_mw_' + idx;
                let obj = CAT.getObject(objId);
                const groupIds = [objId];
                if (!obj) {
                    const regNames = [
                        'Galactic Core Bar',
                        'Scutum–Centaurus Arm',
                        'Perseus Spiral Arm',
                        'Norma Outer Arm',
                        'Sagittarius–Carina Arm',
                        'Orion Local Spur',
                        'Spiral Arm H-II Ridge',
                        'OB Star-Forming Ridge',
                        'Galactic Stellar Halo'
                    ];
                    const reg = regNames[cand.code] || 'Milky Way Disk';
                    const pxKly = cand.spunPos.x, pyKly = cand.spunPos.y, pzKly = cand.spunPos.z;
                    const distEarthLy = Math.hypot(pxKly * 1000 - 26600, pyKly * 1000 - 65, pzKly * 1000);
                    const distCenterKly = Math.hypot(pxKly, pyKly, pzKly);
                    const distLabel = Math.round(distEarthLy).toLocaleString('en-US') + ' ly from Earth';
                    const sectorTag = 'MW-' + String(1000 + (idx % 9000));

                    if (cand.code === 6) {
                        // Rose-Pink Star-Forming H-II Emission Nebula
                        const radLy = 9 + (hash % 24);
                        const radM = radLy * LY;
                        obj = {
                            id: objId,
                            isDynamicMaterialized: true,
                            name: reg + ' Nebula ' + sectorTag,
                            symbol: '☁️',
                            subtitle: 'Glowing H-II Star-Forming Nursery • ' + reg,
                            category: 'H-II Emission Nebula',
                            parentId: 'milky_way',
                            radiusMeters: radM,
                            auraRadiusMeters: radM * 2.2,
                            recommendedLogScale: Math.log10(radM) + 0.45,
                            massLabel: '~' + (2000 + (hash % 18000)).toLocaleString('en-US') + ' Solar Masses',
                            diameterLabel: (radLy * 2).toFixed(0) + ' Light-Years',
                            orbitDistanceLabel: distLabel + ' (' + distCenterKly.toFixed(1) + ' kly from Sgr A*)',
                            orbitalPeriodLabel: '~220 Myr Galactic Orbit',
                            discoveryLabel: 'Milky Way Spiral Arm Survey (' + reg + ')',
                            composition: 'Ionized Hydrogen-Alpha Plasma & Protostellar Dust Pillars',
                            accentHex: '#f472b6',
                            coreColor: 0xec4899,
                            rimColor: 0x38bdf8,
                            secondaryColor: 0xa855f7,
                            kind: 'nebula',
                            localOffset: { x: pxKly * KLY, y: pyKly * KLY, z: pzKly * KLY },
                            orbit: null,
                            description:
                                'A glowing rose-magenta hydrogen star nursery riding along the ' + reg + ', ' + distLabel +
                                ', where newborn massive stars light up surrounding clouds of cosmic gas!',
                            funFact:
                                'Pink knots like this trace the leading edges of spiral arms where galactic density waves compress gas into brand-new stars!'
                        };
                        CAT.registerObject(obj);
                    } else {
                        // Star (Blue OB Supergiant, Golden Bulge Giant, or Spiral Arm Star + Planet!)
                        const isBlue = cand.code === 7;
                        const isBulge = cand.code === 0;
                        const rSun = isBlue
                            ? (14 + (hash % 36))
                            : (isBulge ? (10 + (hash % 28)) : (0.75 + ((hash % 260) / 100)));
                        const radM = rSun * 6.9634e8;
                        const kelvin = isBlue ? (19000 + (hash % 9000)) : (isBulge ? (4100 + (hash % 800)) : (4800 + (hash % 2400)));
                        const spectral = isBlue ? [0.58, 0.80, 1.0] : (isBulge ? [1.0, 0.76, 0.44] : [1.0, 0.90, 0.72]);
                        const accent = isBlue ? '#7dd3fc' : (isBulge ? '#fbbf24' : '#fde68a');
                        const coreCol = isBlue ? 0x38bdf8 : (isBulge ? 0xf59e0b : 0xfbbf24);
                        const starTitle = (isBlue ? 'Blue Supergiant ' : (isBulge ? 'Core Giant ' : (reg.split(' ')[0] + ' Star '))) + sectorTag;

                        obj = {
                            id: objId,
                            isDynamicMaterialized: true,
                            name: starTitle,
                            symbol: '★',
                            subtitle: (isBlue ? 'Luminous OB Supergiant' : (isBulge ? 'Galactic Bar Giant' : 'Spiral Arm Star System')) + ' • ' + reg,
                            category: isBlue ? 'OB Supergiant Star' : 'Milky Way Star',
                            parentId: 'milky_way',
                            radiusMeters: radM,
                            auraRadiusMeters: radM * 2.8,
                            recommendedLogScale: Math.log10(radM) + 0.68,
                            massLabel: '~' + kelvin.toLocaleString('en-US') + ' K Surface',
                            diameterLabel: CAT.formatDistance(radM * 2) + ' (' + rSun.toFixed(1) + ' R☉)',
                            orbitDistanceLabel: distLabel + ' (' + distCenterKly.toFixed(1) + ' kly from Core)',
                            orbitalPeriodLabel: '~' + Math.round(18 + distCenterKly * 7.8) + ' Myr Galactic Orbit',
                            discoveryLabel: 'Milky Way 3D Volumetric Sector ' + sectorTag,
                            composition: 'Fusing Hydrogen & Helium Plasma',
                            accentHex: accent,
                            coreColor: coreCol,
                            rimColor: 0xfffbeb,
                            secondaryColor: 0xf97316,
                            spectralColor: spectral,
                            rotationSpeed: 0.03,
                            kind: 'star',
                            localOffset: { x: pxKly * KLY, y: pyKly * KLY, z: pzKly * KLY },
                            orbit: null,
                            description:
                                'A blazing star system in the ' + reg + ' (' + distLabel + '), shining ~' +
                                distCenterKly.toFixed(1) + ' thousand light-years from our Milky Way’s supermassive black hole Sagittarius A*!',
                            funFact:
                                'Our Milky Way holds 100 to 400 billion stars — and you can tap any point of light across every spiral arm to visit it up close!'
                        };
                        CAT.registerObject(obj);

                        // Add an orbiting planet to spiral-arm stars so zooming in further reveals a world!
                        if (!isBlue) {
                            const plId = objId + '_b';
                            const pRadEarth = 1.1 + ((hash >> 5) % 65) * 0.1;
                            const pRadM = pRadEarth * 6.371e6;
                            const aAU = Math.max(0.35, (rSun * 0.08) + 0.65 + ((hash >> 9) % 30) * 0.12);
                            const periodDays = 365.25 * Math.pow(aAU, 1.5);
                            const plObj = {
                                id: plId,
                                isDynamicMaterialized: true,
                                name: starTitle + ' b',
                                symbol: '🪐',
                                subtitle: (pRadEarth > 3.2 ? 'Gas / Ice Giant' : 'Rocky World') + ' • Orbits ' + starTitle,
                                category: 'Galactic Disk Planet',
                                parentId: objId,
                                radiusMeters: pRadM,
                                auraRadiusMeters: pRadM * 2.0,
                                recommendedLogScale: Math.log10(pRadM) + 0.58,
                                massLabel: pRadEarth.toFixed(1) + ' × Earth Radius',
                                diameterLabel: CAT.formatDistance(pRadM * 2),
                                orbitDistanceLabel: aAU.toFixed(2) + ' AU from ' + starTitle,
                                orbitalPeriodLabel: (periodDays / 365.25).toFixed(2) + ' years',
                                discoveryLabel: 'Companion World of ' + starTitle,
                                composition: pRadEarth > 3.2 ? 'Hydrogen-Helium Envelope' : 'Silicate Rock & Iron Core',
                                accentHex: pRadEarth > 3.2 ? '#38bdf8' : '#34d399',
                                coreColor: pRadEarth > 3.2 ? 0x0284c7 : 0x059669,
                                rimColor: 0xbae6fd,
                                secondaryColor: 0x1e3a8a,
                                atmosphereColor: 0x38bdf8,
                                atmosphereSunset: 0xf97316,
                                atmosphereStrength: 0.55,
                                surfaceStyle: pRadEarth > 4.8 ? 'gas_giant' : (pRadEarth > 2.4 ? 'ice_giant' : 'terrestrial'),
                                rotationSpeed: 0.1,
                                kind: 'planet',
                                orbit: {
                                    kepler: {
                                        aMeters: Math.max(radM * 3.0, aAU * AU),
                                        e: 0.04,
                                        incDeg: 1.5,
                                        nodeDeg: hash % 360,
                                        omegaDeg: (hash >> 4) % 360,
                                        M0Deg: (hash >> 8) % 360,
                                        periodDays: periodDays
                                    }
                                },
                                description: 'An alien world orbiting ' + starTitle + ' inside the ' + reg + '!',
                                funFact: 'Astronomers estimate there is at least one planet on average for every star in the Milky Way — hundreds of billions of worlds!'
                            };
                            CAT.registerObject(plObj);
                            createNodeForObject(plObj, CAT.OBJECTS.length);
                            groupIds.push(plId);
                        }
                    }
                }
                if (!nodes[objId]) createNodeForObject(obj, CAT.OBJECTS.length);
                touchDynamicGroup(objId, groupIds);
                return objId;
            }

            if (cand.kind === 'procedural_web') {
                const objId = 'proc_web_' + idx;
                let obj = CAT.getObject(objId);
                if (!obj) {
                    const gx = cand.spunPos.x, gy = cand.spunPos.y, gz = cand.spunPos.z;
                    const distGly = Math.max(0.05, Math.hypot(gx, gy, gz));
                    const isHub = cand.code === 1;
                    const isVoid = cand.code === 2;
                    const radKly = isHub ? (65 + (hash % 75)) : (32 + (hash % 52));
                    const radM = radKly * KLY;
                    const lookbackGyr = Math.min(13.5, distGly * 0.42 + (1 - Math.exp(-distGly / 14)) * 7.8);
                    const webTag = 'CW-' + String(10000 + (idx % 90000));
                    const kindLabel = isHub
                        ? 'Supercluster Giant Galaxy'
                        : (isVoid ? 'Cosmic Void-Fringe Spiral Galaxy' : 'Cosmic Web Filament Galaxy');

                    obj = {
                        id: objId,
                        isDynamicMaterialized: true,
                        name: (isHub ? 'Supercluster Core ' : (isVoid ? 'Void-Edge Spiral ' : 'Filament Galaxy ')) + webTag,
                        symbol: '🌀',
                        subtitle: kindLabel + ' • ' + distGly.toFixed(2) + ' Billion Light-Years',
                        category: kindLabel,
                        parentId: 'observable_universe',
                        radiusMeters: radM,
                        auraRadiusMeters: radM * 2.1,
                        recommendedLogScale: Math.log10(radM) + 0.45,
                        massLabel: '~' + (isHub ? (400 + (hash % 900)) : (80 + (hash % 320))) + ' Billion Stars',
                        diameterLabel: (radKly * 2).toLocaleString('en-US') + ',000 Light-Years',
                        orbitDistanceLabel: distGly.toFixed(2) + ' Billion Light-Years (Comoving)',
                        orbitalPeriodLabel: 'Light Traveled ~' + lookbackGyr.toFixed(1) + ' Billion Years',
                        discoveryLabel: 'Large-Scale Cosmic Web Sector ' + webTag,
                        composition: 'Hundreds of Billions of Stars, Nebula Gas & Dark Matter Halo',
                        accentHex: isHub ? '#fbbf24' : '#818cf8',
                        coreColor: isHub ? 0xf59e0b : 0x6366f1,
                        rimColor: isHub ? 0xfef3c7 : 0x38bdf8,
                        secondaryColor: isHub ? 0xf97316 : 0xa855f7,
                        galaxyStyle: (isHub && (hash % 3 === 0)) ? 'elliptical' : 'spiral',
                        kind: 'galaxy',
                        localOffset: { x: gx * GLY, y: gy * GLY, z: gz * GLY },
                        orbit: null,
                        description:
                            'A massive ' + kindLabel.toLowerCase() + ' shining ' + distGly.toFixed(2) +
                            ' billion light-years away along a dark-matter filament of the Observable Universe!',
                        funFact:
                            'Every single glowing dot in the Cosmic Web view represents an entire galaxy or galaxy cluster holding hundreds of billions of stars and planets!'
                    };
                    CAT.registerObject(obj);
                }
                if (!nodes[objId]) createNodeForObject(obj, CAT.OBJECTS.length);
                touchDynamicGroup(objId, [objId]);
                return objId;
            }
            return null;
        }

        return {
            scene: scene,
            camera: camera,
            state: state,
            nodes: nodes,
            swarm: swarm,
            universeRenderer: universeRenderer,
            createNodeForObject: createNodeForObject,
            materializeCatalogObject: materializeCatalogObject,
            materializeCosmicObject: materializeCosmicObject,
            materializeProceduralCosmicPoint: materializeProceduralCosmicPoint,
            pickAnyAt: pickAnyAt,
            tapFlyToCandidate: tapFlyToCandidate,
            recordHistorySnapshot: recordHistorySnapshot,
            goBack: goBack,
            clearHistory: clearHistory,
            canGoBack: function () { return historyStack.length > 0; },
            setActive: setActive,
            setShowLabels: setShowLabels,
            setShowGrid: setShowGrid,
            setLogScale: setLogScale,
            adjustLogScale: adjustLogScale,
            flyTo: flyTo,
            recenter: recenter,
            setKey: setKey,
            clearKeys: clearKeys,
            update: update,
            render: render
        };
    }

    /**
     * Pre-samples a normalized 3D Keplerian / Hyperbolic / Escape orbital path once (zero per-frame GC!).
     * Hypothetical orbits receive a scale-invariant animated dashed shader so they stand out cleanly.
     */
    function buildKeplerOrbitalTrack(obj) {
        const group = new THREE.Group();
        const orb = obj.orbit;
        const scaleRefMeters = orb.kepler
            ? Math.max(Math.abs(orb.kepler.aMeters), 1e6)
            : Math.max(orb.escape.distanceMetersEpoch, 1e6);

        const segs = obj.kind === 'planet' ? 192 : (orb.escape ? 48 : 128);
        const ptsMeters = CAT.sampleOrbitPointsMeters(orb, segs);
        const count = ptsMeters.length;
        const pos = new Float32Array(count * 3);
        const frac = new Float32Array(count);

        for (let i = 0; i < count; i++) {
            pos[i * 3] = ptsMeters[i].x / scaleRefMeters;
            pos[i * 3 + 1] = ptsMeters[i].y / scaleRefMeters;
            pos[i * 3 + 2] = ptsMeters[i].z / scaleRefMeters;
            frac[i] = i / Math.max(1, count - 1);
        }

        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        geo.setAttribute('aFrac', new THREE.BufferAttribute(frac, 1));

        let lineMat;
        const isDashed = Boolean(obj.isHypothetical);
        if (isDashed) {
            lineMat = SHADERS.createDashedOrbitMaterial(obj.accentHex || 0xc084fc, 0.65, orb.escape ? 32.0 : 54.0);
        } else {
            lineMat = new THREE.LineBasicMaterial({
                color: obj.coreColor || 0x38bdf8,
                transparent: true,
                opacity: 0.3,
                depthWrite: false
            });
        }

        const line = new THREE.Line(geo, lineMat);
        line.frustumCulled = false;
        group.add(line);

        return {
            group: group,
            lineMat: lineMat,
            isDashed: isDashed,
            scaleRefMeters: scaleRefMeters
        };
    }

    function buildStarfield(starCount, TEX) {
        const group = new THREE.Group();

        // 1) Real Milky Way Sky Dome tilted to true 60.2 deg Galactic-to-Ecliptic inclination!
        const mwGeo = new THREE.SphereGeometry(2200, 40, 28);
        const mwMat = SHADERS.createMilkyWayMaterial();
        if (TEX) TEX.bindTexture('milky_way', mwMat, 'uMap', 'uHasMap', { pinned: true });
        const mwMesh = new THREE.Mesh(mwGeo, mwMat);
        mwMesh.rotation.x = (60.2 * Math.PI) / 180;
        mwMesh.rotation.y = (33.0 * Math.PI) / 180;
        mwMesh.renderOrder = -2;
        group.add(mwMesh);

        // 2) Multi-Magnitude Spectral Starfield (deterministic Hipparcos-like distribution + O/B/A/F/G/K/M colors!)
        const count = starCount || 5500;
        const positions = new Float32Array(count * 3);
        const colors = new Float32Array(count * 3);
        const sizes = new Float32Array(count);

        // Realistic blackbody spectral palette weighted toward F/G/K/A stars with iconic bright O/B & M giants
        const palette = [
            new THREE.Color(0x9bb8ff), // O/B blue-white (Rigel, Spica)
            new THREE.Color(0xcad8ff), // A white-blue (Sirius, Vega)
            new THREE.Color(0xf8f7ff), // F crisp white (Procyon)
            new THREE.Color(0xfff4ea), // G yellow-white (Alpha Centauri)
            new THREE.Color(0xffd2a1), // K warm gold (Arcturus, Aldebaran)
            new THREE.Color(0xffb56c)  // M orange-red (Betelgeuse, Antares)
        ];

        let seed = 20261211;
        function rand() {
            seed = (seed * 1664525 + 1013904223) >>> 0;
            return seed / 4294967296;
        }

        const galTilt = (60.2 * Math.PI) / 180;
        const cosG = Math.cos(galTilt);
        const sinG = Math.sin(galTilt);

        for (let i = 0; i < count; i++) {
            const theta = 2 * Math.PI * rand();
            // Concentrate ~42% of fainter stars softly near the Galactic plane for natural depth
            let u = 2 * rand() - 1;
            if (i % 5 < 2) {
                u = u * u * u * 0.65;
            }
            const phi = Math.acos(clamp(u, -1, 1));
            const r = 1100 + rand() * 850;
            const sx = r * Math.sin(phi) * Math.cos(theta);
            const sy = r * Math.cos(phi);
            const sz = r * Math.sin(phi) * Math.sin(theta);

            // Tilt into Ecliptic frame
            positions[i * 3] = sx;
            positions[i * 3 + 1] = sy * cosG - sz * sinG;
            positions[i * 3 + 2] = sy * sinG + sz * cosG;

            // Power-law visual magnitude distribution (handful of bright 1st-mag navigational stars + rich faint field)
            const magPick = Math.pow(rand(), 4.2);
            const szPx = 1.3 + magPick * 7.2;
            sizes[i] = szPx;

            const c = palette[Math.floor(rand() * palette.length)];
            const b = 0.32 + magPick * 0.68;
            colors[i * 3] = c.r * b;
            colors[i * 3 + 1] = c.g * b;
            colors[i * 3 + 2] = c.b * b;
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
        const mat = SHADERS.createSpectralStarfieldMaterial();
        const pts = new THREE.Points(geo, mat);
        pts.renderOrder = -1;
        group.add(pts);

        const catalogIds = new Int32Array(count);
        const starFallbacks = new Array(count);
        const skyProjTmp = new THREE.Vector3();

        function bvToRgbArr(bv) {
            const t = clamp(bv, -0.35, 2.0);
            if (t < 0.0) {
                const f = (t + 0.35) / 0.35;
                return [0.58 + (0.82 - 0.58) * f, 0.74 + (0.90 - 0.74) * f, 1.0];
            }
            if (t < 0.45) {
                const f = t / 0.45;
                return [0.82 + (1.0 - 0.82) * f, 0.90 + (0.98 - 0.90) * f, 1.0 + (0.93 - 1.0) * f];
            }
            if (t < 1.05) {
                const f = (t - 0.45) / 0.60;
                return [1.0, 0.98 + (0.80 - 0.98) * f, 0.93 + (0.48 - 0.93) * f];
            }
            const f = (t - 1.05) / 0.95;
            return [1.0, 0.80 + (0.44 - 0.80) * f, 0.48 + (0.24 - 0.48) * f];
        }

        // Upgrades the 5,500 sky-dome points to the REAL brightest HYG stars in Earth's sky
        // so tapping any star behind Earth or Saturn warps straight to that real 3D star!
        function syncWithRealStars(info) {
            if (!info || !info.layer) return;
            const lPos = info.layer.positions;
            const lMeta = info.layer.meta;
            const lSizes = info.layer.sizes;
            const baseId = info.baseCatalogId || 18506;
            const n = Math.min(count, info.layer.count);

            for (let i = 0; i < n; i++) {
                const i3 = i * 3;
                const xLy = lPos[i3], yLy = lPos[i3 + 1], zLy = lPos[i3 + 2];
                const distLy = Math.hypot(xLy, yLy, zLy);
                if (distLy < 0.01) continue;
                const rSky = 1350 + (i % 9) * 55;
                positions[i3] = (xLy / distLy) * rSky;
                positions[i3 + 1] = (yLy / distLy) * rSky;
                positions[i3 + 2] = (zLy / distLy) * rSky;

                const bv = lMeta[i];
                const rgb = bvToRgbArr(bv);
                const rankBoost = i < 40 ? 1.0 : (i < 250 ? 0.82 : (i < 1200 ? 0.62 : 0.44));
                colors[i3] = rgb[0] * rankBoost;
                colors[i3 + 1] = rgb[1] * rankBoost;
                colors[i3 + 2] = rgb[2] * rankBoost;
                sizes[i] = i < 25 ? 7.4 : (i < 120 ? 5.4 : (i < 600 ? 3.7 : (1.5 + Math.min(2.0, lSizes[i] * 0.7))));

                const catId = baseId + i;
                catalogIds[i] = catId;
                starFallbacks[i] = {
                    id: catId,
                    kind: 'star_cat',
                    name: 'Star #' + catId,
                    category: 'Real 3D Star',
                    x_ly: xLy,
                    y_ly: yLy,
                    z_ly: zLy,
                    dist_ly: distLy,
                    radius_m: 8.5e8,
                    bv: bv,
                    mag: 3.5,
                    meta: ''
                };
            }
            geo.attributes.position.needsUpdate = true;
            geo.attributes.color.needsUpdate = true;
            geo.attributes.aSize.needsUpdate = true;
        }

        function findClosestRealStarByDir(dir) {
            let bestIdx = -1;
            let bestDot = -2;
            for (let i = 0; i < count; i++) {
                if (!catalogIds[i]) continue;
                const i3 = i * 3;
                const sx = positions[i3], sy = positions[i3 + 1], sz = positions[i3 + 2];
                const len = Math.hypot(sx, sy, sz) || 1;
                const d = (sx * dir.x + sy * dir.y + sz * dir.z) / len;
                if (d > bestDot) {
                    bestDot = d;
                    bestIdx = i;
                }
            }
            if (bestIdx < 0) return null;
            return {
                catalogId: catalogIds[bestIdx],
                fallbackRec: starFallbacks[bestIdx]
            };
        }

        function pickSkyStar(tapX, tapY, tapRadiusPx, camera, viewW, viewH, rayDirScene) {
            if (!group.visible) return null;
            const rdx = rayDirScene.x, rdy = rayDirScene.y, rdz = rayDirScene.z;
            const fovRad = ((camera.fov || 52) * Math.PI) / 180;
            const focalPx = (Math.max(1, viewH) * 0.5) / Math.tan(fovRad * 0.5);
            const coneTan = ((tapRadiusPx + 8) / Math.max(120, focalPx)) * 1.25;

            const camX = camera.position.x, camY = camera.position.y, camZ = camera.position.z;
            let best = null;
            let bestScore = Infinity;

            for (let i = 0; i < count; i++) {
                const i3 = i * 3;
                const sxOff = positions[i3], syOff = positions[i3 + 1], szOff = positions[i3 + 2];
                const tRay = sxOff * rdx + syOff * rdy + szOff * rdz;
                if (tRay <= 100) continue;

                const perp2 = (sxOff * sxOff + syOff * syOff + szOff * szOff) - tRay * tRay;
                const allow = tRay * coneTan + 2.0;
                if (perp2 > allow * allow) continue;

                skyProjTmp.set(camX + sxOff, camY + syOff, camZ + szOff).project(camera);
                if (skyProjTmp.z <= -1 || skyProjTmp.z >= 1) continue;

                const sx = (skyProjTmp.x * 0.5 + 0.5) * viewW;
                const sy = (-skyProjTmp.y * 0.5 + 0.5) * viewH;
                const szPx = sizes[i];
                const dPx = Math.hypot(sx - tapX, sy - tapY);
                if (dPx > tapRadiusPx + szPx * 0.5) continue;

                const prominence = Math.min(0.45, szPx * 0.055) + (i < 150 ? 0.12 : 0.0);
                const score = (dPx / tapRadiusPx) - prominence;
                if (score < bestScore) {
                    bestScore = score;
                    const len = Math.hypot(sxOff, syOff, szOff) || 1;
                    best = {
                        kind: 'sky_star',
                        catalogId: catalogIds[i] || 0,
                        skyDir: { x: sxOff / len, y: syOff / len, z: szOff / len },
                        fallbackRec: starFallbacks[i] || null,
                        dPx: dPx,
                        score: score,
                        screenX: sx,
                        screenY: sy
                    };
                }
            }
            return best;
        }

        return {
            group: group,
            mat: mat,
            mwMat: mwMat,
            syncWithRealStars: syncWithRealStars,
            findClosestRealStarByDir: findClosestRealStarByDir,
            pickSkyStar: pickSkyStar
        };
    }

    /**
     * 180 shimmering neighboring H2O molecules surrounding our hero Water Molecule
     * so zooming out from 1 H2O reveals you are floating inside liquid water!
     */
    function buildWaterMoleculeSwarm() {
        const group = new THREE.Group();
        const count = 180;
        const oxyGeo = new THREE.SphereGeometry(0.42, 10, 8);
        const hydGeo = new THREE.SphereGeometry(0.26, 8, 6);
        const oxyMat = new THREE.MeshBasicMaterial({ color: 0xfb7185, transparent: true, opacity: 0.75 });
        const hydMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.75 });

        const oxyInst = new THREE.InstancedMesh(oxyGeo, oxyMat, count);
        const hydAInst = new THREE.InstancedMesh(hydGeo, hydMat, count);
        const hydBInst = new THREE.InstancedMesh(hydGeo, hydMat, count);
        group.add(oxyInst, hydAInst, hydBInst);

        const seeds = [];
        const dummy = new THREE.Object3D();
        const h1Off = new THREE.Vector3(-0.46, -0.36, 0);
        const h2Off = new THREE.Vector3(0.46, -0.36, 0);
        const tmp = new THREE.Vector3();

        for (let i = 0; i < count; i++) {
            // Fibonacci shell scattering between 2.6 and 26 H2O radii (never overlapping our center H2O!)
            const u = (i + 0.5) / count;
            const phi = Math.acos(1 - 2 * u);
            const theta = i * 2.3999632;
            const r = 2.6 + Math.pow((i * 17 % count) / count, 0.85) * 24.0;
            seeds.push({
                x: r * Math.sin(phi) * Math.cos(theta),
                y: r * Math.cos(phi),
                z: r * Math.sin(phi) * Math.sin(theta),
                rx: (i * 1.13) % 6.28,
                ry: (i * 2.07) % 6.28,
                phase: i * 0.71
            });
        }

        // Subtle cyan hydrogen-bond mist points connecting the liquid swarm
        const mistCount = 240;
        const mistPos = new Float32Array(mistCount * 3);
        for (let i = 0; i < mistCount; i++) {
            const s = seeds[i % count];
            mistPos[i * 3] = s.x * 1.1;
            mistPos[i * 3 + 1] = s.y * 1.1;
            mistPos[i * 3 + 2] = s.z * 1.1;
        }
        const mistGeo = new THREE.BufferGeometry();
        mistGeo.setAttribute('position', new THREE.BufferAttribute(mistPos, 3));
        const mistMat = new THREE.PointsMaterial({
            color: 0x38bdf8, size: 0.24, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false
        });
        group.add(new THREE.Points(mistGeo, mistMat));

        function update(animTime, alpha) {
            oxyMat.opacity = 0.78 * alpha;
            hydMat.opacity = 0.78 * alpha;
            mistMat.opacity = 0.32 * alpha;

            for (let i = 0; i < count; i++) {
                const s = seeds[i];
                const jx = Math.sin(animTime * 1.8 + s.phase) * 0.14;
                const jy = Math.cos(animTime * 1.5 + s.phase * 1.3) * 0.14;
                const jz = Math.sin(animTime * 1.6 - s.phase) * 0.14;

                dummy.position.set(s.x + jx, s.y + jy, s.z + jz);
                dummy.rotation.set(s.rx + animTime * 0.25, s.ry + animTime * 0.2, 0);
                dummy.scale.setScalar(1);
                dummy.updateMatrix();
                oxyInst.setMatrixAt(i, dummy.matrix);

                tmp.copy(h1Off).applyEuler(dummy.rotation).add(dummy.position);
                dummy.position.copy(tmp);
                dummy.updateMatrix();
                hydAInst.setMatrixAt(i, dummy.matrix);

                dummy.position.set(s.x + jx, s.y + jy, s.z + jz);
                tmp.copy(h2Off).applyEuler(dummy.rotation).add(dummy.position);
                dummy.position.copy(tmp);
                dummy.updateMatrix();
                hydBInst.setMatrixAt(i, dummy.matrix);
            }
            oxyInst.instanceMatrix.needsUpdate = true;
            hydAInst.instanceMatrix.needsUpdate = true;
            hydBInst.instanceMatrix.needsUpdate = true;
        }

        return { group: group, update: update };
    }

    /**
     * Microscopic seawater plankton, salt crystals, and micro-bubbles drifting inside the 5 mm drop.
     */
    function buildMicroMarineParticles() {
        const group = new THREE.Group();
        const count = 160;
        const pos = new Float32Array(count * 3);
        const col = new Float32Array(count * 3);
        const pal = [
            new THREE.Color(0x67e8f9),
            new THREE.Color(0x34d399),
            new THREE.Color(0xfef08a),
            new THREE.Color(0xe0f2fe)
        ];
        for (let i = 0; i < count; i++) {
            const u = Math.random();
            const v = Math.random();
            const th = 2 * Math.PI * u;
            const ph = Math.acos(2 * v - 1);
            const r = 0.08 + Math.cbrt(Math.random()) * 0.88;
            pos[i * 3] = r * Math.sin(ph) * Math.cos(th);
            pos[i * 3 + 1] = r * Math.cos(ph);
            pos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
            const c = pal[i % pal.length];
            col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
        const mat = new THREE.PointsMaterial({
            size: 0.09, vertexColors: true, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false
        });
        const pts = new THREE.Points(geo, mat);
        group.add(pts);

        function update(animTime, alpha) {
            mat.opacity = 0.65 * alpha;
            pts.rotation.y = animTime * 0.06;
            pts.rotation.x = Math.sin(animTime * 0.1) * 0.1;
        }
        return { group: group, update: update };
    }

    /**
     * Living Sunlit Underwater Pacific Ocean environment (1 local unit = 1 meter,
     * centered at 18 m below the shimmering Pacific Ocean surface!).
     */
    function buildUnderwaterPacificScene() {
        const group = new THREE.Group();

        // 1) Rippling Sunlit Pacific Ocean Surface 18 m overhead
        const surfaceMat = SHADERS.createOceanSurfaceMaterial();
        const surfaceGeo = new THREE.PlaneGeometry(2, 2, 48, 48);
        surfaceGeo.rotateX(-Math.PI / 2);
        const surfaceMesh = new THREE.Mesh(surfaceGeo, surfaceMat);
        surfaceMesh.position.y = 18;
        surfaceMesh.scale.set(520, 1, 520);
        surfaceMesh.renderOrder = 3;
        group.add(surfaceMesh);

        // 2) Volumetric diagonal sunlight god-rays piercing downward from the waves
        const rayMat = new THREE.MeshBasicMaterial({
            color: 0x7dd3fc,
            transparent: true,
            opacity: 0.08,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            side: THREE.DoubleSide
        });
        const rayGeo = new THREE.ConeGeometry(1, 1, 14, 1, true);
        const rays = [];
        for (let i = 0; i < 14; i++) {
            const m = new THREE.Mesh(rayGeo, rayMat);
            const a = (i / 14) * Math.PI * 2 + 0.3;
            const dist = 5 + (i % 4) * 14;
            m.position.set(Math.cos(a) * dist, -4, Math.sin(a) * dist);
            m.scale.set(4 + (i % 3) * 3.5, 48, 4 + (i % 3) * 3.5);
            m.rotation.z = 0.22;
            m.rotation.x = -0.1;
            group.add(m);
            rays.push({ mesh: m, baseX: m.position.x, phase: i * 0.9 });
        }

        // 3) 200 Rising Underwater Bubbles
        const bubCount = 200;
        const bubPos = new Float32Array(bubCount * 3);
        const bubSeeds = [];
        for (let i = 0; i < bubCount; i++) {
            const bx = (Math.random() - 0.5) * 90;
            const by = -35 + Math.random() * 52;
            const bz = (Math.random() - 0.5) * 90;
            bubPos[i * 3] = bx; bubPos[i * 3 + 1] = by; bubPos[i * 3 + 2] = bz;
            bubSeeds.push({ x: bx, y: by, z: bz, spd: 0.7 + Math.random() * 1.4, ph: Math.random() * 6.28 });
        }
        const bubGeo = new THREE.BufferGeometry();
        bubGeo.setAttribute('position', new THREE.BufferAttribute(bubPos, 3));
        const bubMat = new THREE.PointsMaterial({
            map: SHADERS.getGlowTexture(),
            color: 0xe0f2fe,
            size: 0.7,
            transparent: true,
            opacity: 0.62,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        });
        const bubPoints = new THREE.Points(bubGeo, bubMat);
        group.add(bubPoints);

        // 4) Two Swimming Schools of Sleek Pacific Fish (36 fish!)
        const fishMat = new THREE.MeshBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.86 });
        const fishGeo = new THREE.ConeGeometry(0.16, 0.9, 6);
        fishGeo.rotateX(Math.PI / 2);
        const fishSchools = [];
        const schoolSpecs = [
            { r: 14, y: 2.5, speed: 0.34, count: 18, phaseOff: 0.0 },
            { r: 22, y: -5.5, speed: -0.26, count: 18, phaseOff: 2.8 }
        ];
        schoolSpecs.forEach(function (sc) {
            const fishes = [];
            for (let i = 0; i < sc.count; i++) {
                const m = new THREE.Mesh(fishGeo, fishMat);
                group.add(m);
                fishes.push({
                    mesh: m,
                    angOff: (i - sc.count / 2) * 0.07 + (Math.random() - 0.5) * 0.04,
                    radOff: (Math.random() - 0.5) * 4.0,
                    yOff: (Math.random() - 0.5) * 3.0,
                    sc: 0.8 + Math.random() * 0.55
                });
            }
            fishSchools.push({ spec: sc, fishes: fishes });
        });

        // 5) Graceful Gliding Pacific Manta Ray (4.5 m wingspan!)
        const mantaMat = new THREE.MeshBasicMaterial({ color: 0x1e3a5f, transparent: true, opacity: 0.88, side: THREE.DoubleSide });
        const mantaGroup = new THREE.Group();
        const wingLGeo = new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(0, 0, 1.1), new THREE.Vector3(-2.3, 0, -0.2), new THREE.Vector3(0, 0, -1.0)
        ]);
        const wingRGeo = new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(0, 0, 1.1), new THREE.Vector3(2.3, 0, -0.2), new THREE.Vector3(0, 0, -1.0)
        ]);
        const wingL = new THREE.Mesh(wingLGeo, mantaMat);
        const wingR = new THREE.Mesh(wingRGeo, mantaMat);
        const mantaTail = new THREE.Mesh(new THREE.ConeGeometry(0.06, 2.2, 5), mantaMat);
        mantaTail.rotation.x = -Math.PI / 2;
        mantaTail.position.z = -2.0;
        mantaGroup.add(wingL, wingR, mantaTail);
        group.add(mantaGroup);

        // 6) Majestic Pacific Blue Whale (~24 m long cruising serenely in the deeper blue!)
        const whaleMat = new THREE.MeshBasicMaterial({ color: 0x0c2d48, transparent: true, opacity: 0.82 });
        const whaleGroup = new THREE.Group();
        const whaleBody = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), whaleMat);
        whaleBody.scale.set(2.3, 1.9, 10.5);
        whaleGroup.add(whaleBody);
        const flukePivot = new THREE.Group();
        flukePivot.position.z = -9.8;
        const fluke = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.25, 2.2), whaleMat);
        fluke.position.z = -1.1;
        flukePivot.add(fluke);
        whaleGroup.add(flukePivot);
        const finL = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.2, 1.2), whaleMat);
        finL.position.set(-2.6, -0.5, 3.2);
        finL.rotation.y = 0.45;
        const finR = finL.clone();
        finR.position.x = 2.6;
        finR.rotation.y = -0.45;
        whaleGroup.add(finL, finR);
        group.add(whaleGroup);

        function update(animTime, simTime, alpha) {
            surfaceMat.uniforms.uTime.value = animTime;
            surfaceMat.uniforms.uOpacity.value = alpha;
            rayMat.opacity = 0.085 * alpha;
            bubMat.opacity = 0.62 * alpha;
            fishMat.opacity = 0.86 * alpha;
            mantaMat.opacity = 0.88 * alpha;
            whaleMat.opacity = 0.82 * alpha;

            // Gentle sunbeam sway
            for (let i = 0; i < rays.length; i++) {
                rays[i].mesh.position.x = rays[i].baseX + Math.sin(animTime * 0.4 + rays[i].phase) * 1.4;
            }

            // Rising bubbles wrap cleanly from -35 m up to +17 m surface
            const posAttr = bubGeo.attributes.position;
            for (let i = 0; i < bubCount; i++) {
                const s = bubSeeds[i];
                const y = -35 + (((s.y + 35 + simTime * s.spd) % 52) + 52) % 52;
                const wx = s.x + Math.sin(animTime * 1.1 + s.ph) * 0.6;
                const wz = s.z + Math.cos(animTime * 0.9 + s.ph) * 0.6;
                posAttr.setXYZ(i, wx, y, wz);
            }
            posAttr.needsUpdate = true;

            // Swim schools of fish along curved loops
            fishSchools.forEach(function (school) {
                const sp = school.spec;
                const baseAng = sp.phaseOff + simTime * sp.speed;
                const dirSign = sp.speed >= 0 ? 1 : -1;
                school.fishes.forEach(function (f) {
                    const a = baseAng + f.angOff;
                    const r = sp.r + f.radOff;
                    f.mesh.position.set(Math.cos(a) * r, sp.y + f.yOff + Math.sin(animTime * 2.0 + a * 3) * 0.35, Math.sin(a) * r);
                    const nextA = a + 0.05 * dirSign;
                    f.mesh.lookAt(Math.cos(nextA) * r, f.mesh.position.y, Math.sin(nextA) * r);
                    f.mesh.scale.setScalar(f.sc);
                });
            });

            // Glide Manta Ray gracefully
            const ma = simTime * 0.22 + 1.4;
            const mr = 17.5;
            mantaGroup.position.set(Math.cos(ma) * mr, 5.5 + Math.sin(ma * 2) * 1.5, Math.sin(ma) * mr);
            mantaGroup.lookAt(Math.cos(ma + 0.08) * mr, 5.5 + Math.sin((ma + 0.08) * 2) * 1.5, Math.sin(ma + 0.08) * mr);
            const flap = Math.sin(animTime * 2.4) * 0.28;
            wingL.rotation.z = flap;
            wingR.rotation.z = -flap;

            // Cruise Blue Whale serenely in the deeper sunlit blue
            const wa = -simTime * 0.095 + 0.6;
            const wr = 38;
            whaleGroup.position.set(Math.cos(wa) * wr, -10.5 + Math.sin(wa * 1.5) * 2.0, Math.sin(wa) * wr);
            whaleGroup.lookAt(Math.cos(wa - 0.08) * wr, -10.5 + Math.sin((wa - 0.08) * 1.5) * 2.0, Math.sin(wa - 0.08) * wr);
            flukePivot.rotation.x = Math.sin(animTime * 1.6) * 0.28;
        }

        return { group: group, update: update };
    }

    function buildDecadeGrid(colorHex) {
        const g = new THREE.Group();
        [1, 2, 4, 8].forEach(function (r) {
            g.add(SHADERS.createRingLine(r, colorHex, 0.2, 84));
        });
        const spokePts = [];
        for (let i = 0; i < 8; i++) {
            const a = (i / 8) * Math.PI * 2;
            spokePts.push(new THREE.Vector3(Math.cos(a), 0, Math.sin(a)));
            spokePts.push(new THREE.Vector3(Math.cos(a) * 8, 0, Math.sin(a) * 8));
        }
        const spokeGeo = new THREE.BufferGeometry().setFromPoints(spokePts);
        const spokeMat = new THREE.LineBasicMaterial({ color: colorHex, transparent: true, opacity: 0.14, depthWrite: false });
        g.add(new THREE.LineSegments(spokeGeo, spokeMat));
        return g;
    }

    function setGroupLineOpacity(group, opacity) {
        group.children.forEach(function (child) {
            if (child.material) child.material.opacity = opacity;
        });
    }

    function buildOrbitalTrack(orbit, headHex, tailHex) {
        const group = new THREE.Group();
        const cosX = Math.cos(orbit.tiltX);
        const sinX = Math.sin(orbit.tiltX);
        const cosZ = Math.cos(orbit.tiltZ);
        const sinZ = Math.sin(orbit.tiltZ);

        function evalPoint(angle) {
            const cx = Math.cos(angle);
            const cz = Math.sin(angle);
            const y1 = -cz * sinX;
            const z1 = cz * cosX;
            const x2 = cx * cosZ - y1 * sinZ;
            const y2 = cx * sinZ + y1 * cosZ;
            return new THREE.Vector3(x2, y2, z1);
        }

        const ringPts = [];
        for (let i = 0; i <= 128; i++) {
            ringPts.push(evalPoint((i / 128) * Math.PI * 2));
        }
        const ringGeo = new THREE.BufferGeometry().setFromPoints(ringPts);
        const ringMat = new THREE.LineBasicMaterial({ color: tailHex, transparent: true, opacity: 0.26, depthWrite: false });
        group.add(new THREE.Line(ringGeo, ringMat));

        const trailSegs = 32;
        const trailPositions = new Float32Array((trailSegs + 1) * 3);
        const trailColors = new Float32Array((trailSegs + 1) * 3);
        const cHead = new THREE.Color(headHex);
        const cTail = new THREE.Color(tailHex);

        for (let i = 0; i <= trailSegs; i++) {
            const frac = i / trailSegs;
            const fade = frac * frac;
            const c = cTail.clone().lerp(cHead, frac);
            trailColors[i * 3] = c.r * fade;
            trailColors[i * 3 + 1] = c.g * fade;
            trailColors[i * 3 + 2] = c.b * fade;
        }
        const trailGeo = new THREE.BufferGeometry();
        trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPositions, 3));
        trailGeo.setAttribute('color', new THREE.BufferAttribute(trailColors, 3));
        const trailMat = new THREE.LineBasicMaterial({
            vertexColors: true, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false
        });
        const trailLine = new THREE.Line(trailGeo, trailMat);
        trailLine.frustumCulled = false;
        group.add(trailLine);

        function updateTrail(headAngle) {
            const arcSpan = 0.95;
            const posAttr = trailGeo.attributes.position;
            for (let i = 0; i <= trailSegs; i++) {
                const frac = i / trailSegs;
                const p = evalPoint(headAngle - arcSpan * (1 - frac));
                posAttr.setXYZ(i, p.x, p.y, p.z);
            }
            posAttr.needsUpdate = true;
        }

        return { group: group, ringMat: ringMat, trailMat: trailMat, updateTrail: updateTrail };
    }

    global.MOE_SPACE_VIEW = { createSpaceView: createSpaceView };
})(window);
