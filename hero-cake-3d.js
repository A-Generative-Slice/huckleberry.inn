/**
 * Your Huckleberry — Interactive 3D Patisserie Atelier Stage (hero-cake-3d.js)
 * Built with Three.js + GSAP integration:
 *  - Sunlit cream-limestone atelier room with 3 arched studio windows & drifting clouds
 *  - Procedural 3-tier Victorian Lambeth Dark Couverture & Champagne Gold Celebration Cake
 *  - Pointer parallax on desktop, horizontal touch spin on mobile, click-to-spin burst
 *  - Scroll-coupled camera descent & automatic IntersectionObserver / tab sleep
 *  - Full reduced-motion & WebGL-loss fallback to the poster photograph
 */
(function () {
  "use strict";

  function initHeroCakeStudio() {
    const hero = document.querySelector(".yh-leo-hero");
    const mount = document.getElementById("yh-hero-canvas-host");
    const fallbackImg = document.getElementById("yh-hero-fallback-img");
    if (!hero || !mount) return;

    const prefersReduced =
      window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced || typeof window.THREE === "undefined") {
      hero.classList.add("is-fallback-mode");
      return;
    }

    const THREE = window.THREE;
    const isCoarse = window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
    const isNarrow = window.innerWidth <= 768;
    const lowTier =
      isCoarse ||
      isNarrow ||
      (typeof navigator.hardwareConcurrency === "number" && navigator.hardwareConcurrency <= 4);

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !lowTier,
        alpha: false,
        powerPreference: lowTier ? "default" : "high-performance"
      });
    } catch (_) {
      hero.classList.add("is-fallback-mode");
      return;
    }

    if (!renderer || !renderer.getContext()) {
      hero.classList.add("is-fallback-mode");
      return;
    }

    const canvas = renderer.domElement;
    canvas.setAttribute("aria-hidden", "true");
    canvas.style.display = "block";
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    mount.innerHTML = "";
    mount.appendChild(canvas);

    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = lowTier ? THREE.BasicShadowMap : THREE.PCFSoftShadowMap;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xe9dfd0);
    scene.fog = new THREE.FogExp2(0xe9dfd0, 0.022);

    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 60);

    // -------------------------------------------------------------------------
    // Procedural Textures (Zero external image requests, zero CORS failure)
    // -------------------------------------------------------------------------
    function makeHerringboneFloorTexture() {
      const c = document.createElement("canvas");
      c.width = 512;
      c.height = 512;
      const ctx = c.getContext("2d");
      ctx.fillStyle = "#dac5aa";
      ctx.fillRect(0, 0, 512, 512);

      const plankW = 64;
      const plankH = 16;
      const tones = ["#decab0", "#d4bd9e", "#e3d1b8", "#cfb696", "#d8c3a6"];
      let idx = 0;
      for (let y = -128; y < 640; y += 32) {
        for (let x = -128; x < 640; x += 64) {
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(Math.PI / 4);
          ctx.fillStyle = tones[idx++ % tones.length];
          ctx.fillRect(0, 0, plankW - 1, plankH - 1);
          ctx.strokeStyle = "rgba(92, 68, 46, 0.14)";
          ctx.lineWidth = 1;
          ctx.strokeRect(0, 0, plankW - 1, plankH - 1);
          ctx.restore();

          ctx.save();
          ctx.translate(x + 32, y + 16);
          ctx.rotate(-Math.PI / 4);
          ctx.fillStyle = tones[(idx + 2) % tones.length];
          ctx.fillRect(0, 0, plankW - 1, plankH - 1);
          ctx.strokeStyle = "rgba(92, 68, 46, 0.14)";
          ctx.lineWidth = 1;
          ctx.strokeRect(0, 0, plankW - 1, plankH - 1);
          ctx.restore();
        }
      }
      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(5, 4);
      tex.encoding = THREE.sRGBEncoding;
      return tex;
    }

    function makePlasterBumpTexture() {
      const c = document.createElement("canvas");
      c.width = 256;
      c.height = 256;
      const ctx = c.getContext("2d");
      const img = ctx.createImageData(256, 256);
      for (let i = 0; i < img.data.length; i += 4) {
        const v = 122 + ((Math.random() - 0.5) * 26) | 0;
        img.data[i] = v;
        img.data[i + 1] = v;
        img.data[i + 2] = v;
        img.data[i + 3] = 255;
      }
      ctx.putImageData(img, 0, 0);
      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(3, 2);
      return tex;
    }

    const plasterBump = makePlasterBumpTexture();
    const floorTex = makeHerringboneFloorTexture();

    // Shared Materials
    const matCreamWall = new THREE.MeshStandardMaterial({
      color: 0xf1e8da,
      roughness: 0.9,
      metalness: 0.02,
      bumpMap: plasterBump,
      bumpScale: 0.012
    });
    const matCreamTrim = new THREE.MeshStandardMaterial({
      color: 0xe6dac8,
      roughness: 0.82,
      metalness: 0.04
    });
    const matOakMullion = new THREE.MeshStandardMaterial({
      color: 0x99795a,
      roughness: 0.65,
      metalness: 0.08
    });
    const matPlinth = new THREE.MeshStandardMaterial({
      color: 0xf4ede1,
      roughness: 0.84,
      metalness: 0.03,
      bumpMap: plasterBump,
      bumpScale: 0.015
    });
    const matFloor = new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness: 0.72,
      metalness: 0.04
    });
    const matSkyBackdrop = new THREE.MeshBasicMaterial({ color: 0xc9d7df });
    const matCloud = new THREE.MeshStandardMaterial({
      color: 0xf9f5ee,
      roughness: 0.96,
      metalness: 0.0,
      emissive: 0xefe7da,
      emissiveIntensity: 0.25
    });

    // Cake Materials (Lush dark Callebaut couverture chocolate + ivory buttercream + champagne brass)
    const matCocoaVelvet = new THREE.MeshStandardMaterial({
      color: 0x1e1116,
      roughness: 0.34,
      metalness: 0.09,
      bumpMap: plasterBump,
      bumpScale: 0.008
    });
    const matIvoryPiping = new THREE.MeshStandardMaterial({
      color: 0xf5ede0,
      roughness: 0.48,
      metalness: 0.04
    });
    const matChampagneGold = new THREE.MeshStandardMaterial({
      color: 0xc8a464,
      roughness: 0.26,
      metalness: 0.82
    });
    const matHuckleberry = new THREE.MeshStandardMaterial({
      color: 0x3b203a,
      roughness: 0.22,
      metalness: 0.1
    });
    const matSageLeaf = new THREE.MeshStandardMaterial({
      color: 0x526b54,
      roughness: 0.55,
      metalness: 0.05
    });
    const matCaramel = new THREE.MeshStandardMaterial({
      color: 0xa66a35,
      roughness: 0.24,
      metalness: 0.18
    });

    // -------------------------------------------------------------------------
    // Lighting (Warm afternoon studio sunlight streaming from arched windows)
    // -------------------------------------------------------------------------
    const hemiLight = new THREE.HemisphereLight(0xfdf8ef, 0xcab8a2, 1.05);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff1dc, 1.55);
    sunLight.position.set(5.5, 9.2, 6.2);
    sunLight.castShadow = true;
    const shadowRes = lowTier ? 512 : 1024;
    sunLight.shadow.mapSize.set(shadowRes, shadowRes);
    sunLight.shadow.camera.near = 1;
    sunLight.shadow.camera.far = 28;
    sunLight.shadow.camera.left = -8;
    sunLight.shadow.camera.right = 8;
    sunLight.shadow.camera.top = 8;
    sunLight.shadow.camera.bottom = -4;
    sunLight.shadow.bias = -0.0005;
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight(0xdce6ec, 0.72);
    rimLight.position.set(-4.5, 4.5, -5.5);
    scene.add(rimLight);

    const warmCakeKey = new THREE.PointLight(0xffe6c7, 0.85, 11);
    warmCakeKey.position.set(1.8, 5.2, 4.0);
    scene.add(warmCakeKey);

    // -------------------------------------------------------------------------
    // 1. Sunlit Architectural Patisserie Room & 3 Arched Windows
    // -------------------------------------------------------------------------
    const studioGroup = new THREE.Group();
    scene.add(studioGroup);

    // Floor
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(36, 26), matFloor);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0;
    floor.receiveShadow = true;
    studioGroup.add(floor);

    // Sky Backdrop behind windows
    const skyWall = new THREE.Mesh(new THREE.PlaneGeometry(34, 18), matSkyBackdrop);
    skyWall.position.set(0, 6.2, -9.5);
    studioGroup.add(skyWall);

    // Sculptural Fluffy Clouds slowly drifting outside the windows
    const cloudGroup = new THREE.Group();
    cloudGroup.position.set(0, 5.0, -7.2);
    studioGroup.add(cloudGroup);

    const cloudDefs = [
      [-6.8, -0.4, 0, [1.4, 1.1, 0.9]],
      [0.2, 0.9, -0.5, [1.7, 1.35, 1.05]],
      [5.8, -0.2, 0.2, [1.55, 1.2, 0.95]]
    ];
    cloudDefs.forEach(([cx, cy, cz, radii]) => {
      const cCluster = new THREE.Group();
      cCluster.position.set(cx, cy, cz);
      radii.forEach((r, idx) => {
        const puff = new THREE.Mesh(
          new THREE.SphereGeometry(r, lowTier ? 14 : 20, lowTier ? 10 : 14),
          matCloud
        );
        puff.position.set((idx - 1) * 1.1, idx === 1 ? 0.35 : -0.1, 0);
        puff.scale.set(1.15, 0.86, 0.55);
        cCluster.add(puff);
      });
      cloudGroup.add(cCluster);
    });

    // Helper: Builds an arched gallery wall panel with cut-out window arch
    function createArchedWall() {
      const shape = new THREE.Shape();
      const W = 28;
      const H = 13.5;
      shape.moveTo(-W / 2, 0);
      shape.lineTo(W / 2, 0);
      shape.lineTo(W / 2, H);
      shape.lineTo(-W / 2, H);
      shape.closePath();

      function addArchHole(cx, w, bottomY, springY) {
        const hole = new THREE.Path();
        const r = w / 2;
        hole.moveTo(cx - r, bottomY);
        hole.lineTo(cx - r, springY);
        hole.absarc(cx, springY, r, Math.PI, 0, true);
        hole.lineTo(cx + r, bottomY);
        hole.closePath();
        shape.holes.push(hole);
      }

      // Center wide arch window + left & right tall arched windows
      addArchHole(0, 4.9, 1.35, 4.8);
      addArchHole(-5.3, 2.55, 1.35, 5.2);
      addArchHole(5.3, 2.55, 1.35, 5.2);

      const wallGeo = new THREE.ExtrudeGeometry(shape, {
        depth: 0.45,
        bevelEnabled: false,
        curveSegments: 24
      });
      const wallMesh = new THREE.Mesh(wallGeo, matCreamWall);
      wallMesh.position.set(0, 0, -4.4);
      wallMesh.receiveShadow = true;
      wallMesh.castShadow = true;
      studioGroup.add(wallMesh);

      // Lower window ledge / wainscoting sill
      const sill = new THREE.Mesh(new THREE.BoxGeometry(28, 1.36, 0.68), matCreamTrim);
      sill.position.set(0, 0.68, -4.18);
      sill.receiveShadow = true;
      studioGroup.add(sill);

      // Window Mullion Bars (Center 2x2 grid + Side vertical/horizontal bars)
      function addMullions(cx, w, bottomY, topY, cols) {
        for (let c = 1; c < cols; c++) {
          const mx = cx - w / 2 + (w / cols) * c;
          const vBar = new THREE.Mesh(
            new THREE.BoxGeometry(0.055, topY - bottomY, 0.08),
            matOakMullion
          );
          vBar.position.set(mx, (topY + bottomY) / 2, -4.18);
          vBar.castShadow = true;
          studioGroup.add(vBar);
        }
        [bottomY + 1.55, bottomY + 3.25].forEach((hy) => {
          const hBar = new THREE.Mesh(
            new THREE.BoxGeometry(w, 0.055, 0.08),
            matOakMullion
          );
          hBar.position.set(cx, hy, -4.18);
          hBar.castShadow = true;
          studioGroup.add(hBar);
        });
      }

      addMullions(0, 4.9, 1.35, 7.22, 3);
      addMullions(-5.3, 2.55, 1.35, 6.45, 2);
      addMullions(5.3, 2.55, 1.35, 6.45, 2);

      // Interior architectural pilasters between windows
      [-2.95, 2.95, -7.25, 7.25].forEach((px) => {
        const pilaster = new THREE.Mesh(new THREE.BoxGeometry(0.45, 10.5, 0.62), matCreamTrim);
        pilaster.position.set(px, 5.25, -4.05);
        pilaster.receiveShadow = true;
        pilaster.castShadow = true;
        studioGroup.add(pilaster);
      });
    }
    createArchedWall();

    // -------------------------------------------------------------------------
    // 2. Flanking Atelier Pedestals & Artisanal Patisserie Props
    // -------------------------------------------------------------------------
    function buildSideDisplay(x, z, type) {
      const g = new THREE.Group();
      g.position.set(x, 0, z);

      const pedestal = new THREE.Mesh(new THREE.BoxGeometry(1.35, 2.15, 1.35), matPlinth);
      pedestal.position.y = 1.075;
      pedestal.castShadow = true;
      pedestal.receiveShadow = true;
      g.add(pedestal);

      if (type === "truffle") {
        // Sculpted geometric couverture prism + berry cluster
        const base = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.14, 20), matCreamTrim);
        base.position.y = 2.22;
        base.castShadow = true;
        g.add(base);

        const crystal = new THREE.Mesh(new THREE.DodecahedronGeometry(0.38, 0), matCocoaVelvet);
        crystal.position.y = 2.66;
        crystal.rotation.set(0.35, 0.4, 0.2);
        crystal.castShadow = true;
        g.add(crystal);

        const goldRing = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.018, 12, 32), matChampagneGold);
        goldRing.position.y = 2.66;
        goldRing.rotation.set(Math.PI / 3, 0.4, 0);
        g.add(goldRing);
      } else {
        // Fluted Sablé Berry Tart on low travertine stand
        const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.45, 0.08, 24), matCreamTrim);
        plate.position.y = 2.19;
        plate.castShadow = true;
        g.add(plate);

        const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.34, 0.24, 18), matCaramel);
        shell.position.y = 2.34;
        shell.castShadow = true;
        g.add(shell);

        const creamDome = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 12), matIvoryPiping);
        creamDome.scale.set(1, 0.55, 1);
        creamDome.position.y = 2.47;
        g.add(creamDome);

        const berryTop = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10), matHuckleberry);
        berryTop.position.y = 2.68;
        g.add(berryTop);
      }

      studioGroup.add(g);
      return g;
    }

    const leftPedestal = buildSideDisplay(-4.15, -1.65, "truffle");
    const rightPedestal = buildSideDisplay(4.15, -1.55, "tart");

    // -------------------------------------------------------------------------
    // 3. Centerpiece: Multi-Tiered Victorian Lambeth Couture Cake on Stone Stand
    // -------------------------------------------------------------------------
    const cakeHeroGroup = new THREE.Group();
    cakeHeroGroup.position.set(0, 0, -0.35);
    scene.add(cakeHeroGroup);

    // Sculpted Architectural Cake Pedestal Base (Stone block + turned marble & brass stand)
    const blockPlinth = new THREE.Mesh(new THREE.BoxGeometry(2.65, 1.05, 2.65), matPlinth);
    blockPlinth.position.y = 0.525;
    blockPlinth.castShadow = true;
    blockPlinth.receiveShadow = true;
    cakeHeroGroup.add(blockPlinth);

    // Subtle geometric facets resting at front corners of plinth
    const standPts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.62, 0.0),
      new THREE.Vector2(0.62, 0.08),
      new THREE.Vector2(0.28, 0.14),
      new THREE.Vector2(0.22, 0.45),
      new THREE.Vector2(0.32, 0.62),
      new THREE.Vector2(1.48, 0.7),
      new THREE.Vector2(1.52, 0.78),
      new THREE.Vector2(1.42, 0.82),
      new THREE.Vector2(0.0, 0.82)
    ];
    const standGeo = new THREE.LatheGeometry(standPts, lowTier ? 28 : 42);
    const standMesh = new THREE.Mesh(standGeo, matCreamTrim);
    standMesh.position.y = 1.05;
    standMesh.castShadow = true;
    standMesh.receiveShadow = true;
    cakeHeroGroup.add(standMesh);

    const platterGoldRim = new THREE.Mesh(
      new THREE.TorusGeometry(1.48, 0.025, 12, lowTier ? 32 : 48),
      matChampagneGold
    );
    platterGoldRim.rotation.x = Math.PI / 2;
    platterGoldRim.position.y = 1.84;
    cakeHeroGroup.add(platterGoldRim);

    // Turntable group so clicking spins the 3-tier couture cake above the marble platter
    const cakeTurntable = new THREE.Group();
    cakeTurntable.position.y = 1.87;
    cakeHeroGroup.add(cakeTurntable);

    function createCakeTierGeo(radius, height, bevel = 0.055) {
      const pts = [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(radius - 0.02, 0.0),
        new THREE.Vector2(radius, bevel),
        new THREE.Vector2(radius, height - bevel),
        new THREE.Vector2(radius - bevel * 0.85, height),
        new THREE.Vector2(0.0, height)
      ];
      return new THREE.LatheGeometry(pts, lowTier ? 28 : 48);
    }

    const tierConfigs = [
      { r: 1.24, h: 0.96, y: 0.0, swags: 8, pearls: 26 },
      { r: 0.9, h: 0.86, y: 0.96, swags: 7, pearls: 20 },
      { r: 0.6, h: 0.74, y: 1.82, swags: 6, pearls: 14 }
    ];

    // Collect pearl & gold-bead matrices for crisp instancing
    const ivoryPearlPos = [];
    const goldBeadPos = [];
    const berryPositions = [];

    tierConfigs.forEach((tier, tIdx) => {
      const tierMesh = new THREE.Mesh(createCakeTierGeo(tier.r, tier.h), matCocoaVelvet);
      tierMesh.position.y = tier.y;
      tierMesh.castShadow = true;
      tierMesh.receiveShadow = true;
      cakeTurntable.add(tierMesh);

      // Gold ribbon band at tier waist
      const waistBand = new THREE.Mesh(
        new THREE.TorusGeometry(tier.r + 0.008, 0.016, 10, lowTier ? 28 : 44),
        matChampagneGold
      );
      waistBand.rotation.x = Math.PI / 2;
      waistBand.position.y = tier.y + 0.045;
      cakeTurntable.add(waistBand);

      // Ivory piped pearl border along base & top crown of tier
      for (let i = 0; i < tier.pearls; i++) {
        const a = (i / tier.pearls) * Math.PI * 2;
        const rBase = tier.r + 0.028;
        ivoryPearlPos.push([Math.cos(a) * rBase, tier.y + 0.032, Math.sin(a) * rBase, 1.0]);
        const rTop = tier.r - 0.04;
        if (i % 2 === 0) {
          goldBeadPos.push([Math.cos(a) * rTop, tier.y + tier.h + 0.012, Math.sin(a) * rTop, 0.9]);
        } else {
          ivoryPearlPos.push([Math.cos(a) * rTop, tier.y + tier.h + 0.012, Math.sin(a) * rTop, 0.78]);
        }
      }

      // Draped Lambeth Piping Swags + Gothic Cream Arches
      const swagCount = tier.swags;
      const segsPerSwag = lowTier ? 8 : 12;
      for (let s = 0; s < swagCount; s++) {
        const a0 = (s / swagCount) * Math.PI * 2;
        const a1 = ((s + 1) / swagCount) * Math.PI * 2;
        const curvePts = [];
        for (let k = 0; k <= segsPerSwag; k++) {
          const u = k / segsPerSwag;
          const ang = a0 + (a1 - a0) * u;
          const sag = Math.sin(u * Math.PI) * (0.24 - tIdx * 0.03);
          const rr = tier.r + 0.022;
          curvePts.push(
            new THREE.Vector3(
              Math.cos(ang) * rr,
              tier.y + tier.h * 0.72 - sag,
              Math.sin(ang) * rr
            )
          );
        }
        const swagCurve = new THREE.CatmullRomCurve3(curvePts);
        const swagGeo = new THREE.TubeGeometry(swagCurve, segsPerSwag, 0.022 - tIdx * 0.002, 7, false);
        const swagMesh = new THREE.Mesh(swagGeo, matIvoryPiping);
        swagMesh.castShadow = true;
        cakeTurntable.add(swagMesh);

        // Anchor rosette bead at each swag joint
        ivoryPearlPos.push([
          Math.cos(a0) * (tier.r + 0.035),
          tier.y + tier.h * 0.72,
          Math.sin(a0) * (tier.r + 0.035),
          1.25
        ]);
      }

      // Place clusters of wild huckleberries on the tier ledges
      if (tIdx > 0) {
        const ledgeR = tierConfigs[tIdx - 1].r - 0.14;
        const ledgeY = tier.y + 0.06;
        for (let b = 0; b < 3; b++) {
          const ba = b * ((Math.PI * 2) / 3) + tIdx * 0.75;
          berryPositions.push([Math.cos(ba) * ledgeR, ledgeY, Math.sin(ba) * ledgeR]);
          berryPositions.push([
            Math.cos(ba + 0.11) * (ledgeR - 0.04),
            ledgeY + 0.04,
            Math.sin(ba + 0.11) * (ledgeR - 0.04)
          ]);
        }
      }
    });

    // Top crown berries + brushed champagne-gold botanical halo crest
    const topY = tierConfigs[2].y + tierConfigs[2].h;
    for (let b = 0; b < 6; b++) {
      const ang = (b / 6) * Math.PI * 2;
      const rad = b % 2 === 0 ? 0.22 : 0.11;
      berryPositions.push([Math.cos(ang) * rad, topY + 0.075, Math.sin(ang) * rad]);
    }

    const crownHalo = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.015, 10, 32), matChampagneGold);
    crownHalo.position.y = topY + 0.34;
    crownHalo.rotation.x = 0.22;
    cakeTurntable.add(crownHalo);

    const crownSpire = new THREE.Mesh(new THREE.OctahedronGeometry(0.095, 0), matChampagneGold);
    crownSpire.position.y = topY + 0.34;
    crownSpire.scale.set(0.85, 1.45, 0.85);
    cakeTurntable.add(crownSpire);

    // Instanced Pearls & Gold Beads
    function addInstancedSpheres(coords, baseRadius, mat) {
      if (!coords.length) return;
      const geo = new THREE.SphereGeometry(baseRadius, 8, 8);
      const inst = new THREE.InstancedMesh(geo, mat, coords.length);
      const dummy = new THREE.Object3D();
      coords.forEach(([x, y, z, s], i) => {
        dummy.position.set(x, y, z);
        dummy.scale.setScalar(s);
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
      });
      inst.castShadow = true;
      cakeTurntable.add(inst);
    }

    addInstancedSpheres(ivoryPearlPos, 0.032, matIvoryPiping);
    addInstancedSpheres(goldBeadPos, 0.025, matChampagneGold);

    // Glossy Huckleberries + tiny sage leaves
    const berryGeo = new THREE.SphereGeometry(0.062, 10, 10);
    const berryInst = new THREE.InstancedMesh(berryGeo, matHuckleberry, berryPositions.length);
    const leafGeo = new THREE.ConeGeometry(0.045, 0.14, 5);
    const leafInst = new THREE.InstancedMesh(leafGeo, matSageLeaf, berryPositions.length);
    const dummy = new THREE.Object3D();
    berryPositions.forEach(([bx, by, bz], i) => {
      dummy.position.set(bx, by, bz);
      dummy.rotation.set(0, i * 0.7, 0);
      dummy.scale.setScalar(0.9 + (i % 3) * 0.14);
      dummy.updateMatrix();
      berryInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(bx * 0.96, by - 0.01, bz * 0.96);
      dummy.rotation.set(0.9, i * 1.1, 0.6);
      dummy.scale.set(0.9, 1.1, 0.3);
      dummy.updateMatrix();
      leafInst.setMatrixAt(i, dummy.matrix);
    });
    berryInst.castShadow = true;
    cakeTurntable.add(berryInst);
    cakeTurntable.add(leafInst);

    // -------------------------------------------------------------------------
    // 4. Floating Warm Sunlit Dust Motes
    // -------------------------------------------------------------------------
    const particleCount = lowTier ? 28 : 64;
    const dustPositions = new Float32Array(particleCount * 3);
    const dustSpeeds = new Float32Array(particleCount);
    for (let i = 0; i < particleCount; i++) {
      dustPositions[i * 3] = (Math.random() - 0.5) * 11;
      dustPositions[i * 3 + 1] = 0.8 + Math.random() * 6.5;
      dustPositions[i * 3 + 2] = -2.5 + Math.random() * 5.2;
      dustSpeeds[i] = 0.25 + Math.random() * 0.55;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPositions, 3));
    const dustMat = new THREE.PointsMaterial({
      color: 0xfff5e4,
      size: lowTier ? 0.055 : 0.045,
      transparent: true,
      opacity: 0.72,
      depthWrite: false
    });
    const dustPoints = new THREE.Points(dustGeo, dustMat);
    scene.add(dustPoints);

    // -------------------------------------------------------------------------
    // 5. Camera Responsive Framing + Pointer / Touch / Scroll Synchronization
    // -------------------------------------------------------------------------
    const state = {
      width: 0,
      height: 0,
      aspect: 1.6,
      targetPointerX: 0,
      targetPointerY: 0,
      pointerX: 0,
      pointerY: 0,
      scrollProgress: 0,
      manualSpin: 0,
      targetSpin: 0,
      spinBoost: 0,
      isVisibleInViewport: true,
      baseCamZ: 10.2,
      baseCamY: 3.1,
      lookAtY: 2.38,
      draggingCake: false,
      dragStartX: 0,
      dragLastX: 0
    };

    function resize() {
      const rect = mount.getBoundingClientRect();
      const w = Math.max(280, Math.round(rect.width || window.innerWidth));
      const h = Math.max(360, Math.round(rect.height || window.innerHeight));
      const aspect = w / h;
      const dpr = Math.min(window.devicePixelRatio || 1, lowTier ? 1.45 : 2);

      state.width = w;
      state.height = h;
      state.aspect = aspect;

      if (aspect < 0.78) {
        // Portrait mobile: pull camera wider so all 3 tiers + center arch frame cleanly
        camera.fov = 46;
        state.baseCamZ = 12.2;
        state.baseCamY = 2.75;
        state.lookAtY = 1.95;
      } else if (aspect < 1.15) {
        camera.fov = 42;
        state.baseCamZ = 11.1;
        state.baseCamY = 2.95;
        state.lookAtY = 2.2;
      } else {
        camera.fov = 38;
        state.baseCamZ = 10.2;
        state.baseCamY = 3.12;
        state.lookAtY = 2.38;
      }

      camera.aspect = aspect;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, false);
    }

    resize();
    let resizeTimer = null;
    window.addEventListener("resize", () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(resize, 120);
    });

    // Pointer move parallax (Desktop fine pointer)
    window.addEventListener(
      "pointermove",
      (e) => {
        if (e.pointerType && e.pointerType !== "mouse" && e.pointerType !== "pen") return;
        state.targetPointerX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
        state.targetPointerY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
      },
      { passive: true }
    );

    // Touch horizontal swipe / desktop click spin on the 3D cake
    hero.addEventListener(
      "pointerdown",
      (e) => {
        if (e.target.closest("a, button")) return;
        state.draggingCake = true;
        state.dragStartX = e.clientX;
        state.dragLastX = e.clientX;
      },
      { passive: true }
    );

    window.addEventListener(
      "pointermove",
      (e) => {
        if (!state.draggingCake) return;
        const dx = e.clientX - state.dragLastX;
        state.dragLastX = e.clientX;
        state.targetSpin += dx * 0.01;
      },
      { passive: true }
    );

    window.addEventListener(
      "pointerup",
      (e) => {
        if (!state.draggingCake) return;
        const moved = Math.abs(e.clientX - state.dragStartX);
        state.draggingCake = false;
        if (moved < 6 && !e.target.closest("a, button")) {
          spinCake();
        }
      },
      { passive: true }
    );

    function spinCake() {
      state.targetSpin += Math.PI * 0.65;
      state.spinBoost = 1.0;
      const hint = document.getElementById("yh-hero-spin-note");
      if (hint) {
        hint.textContent = "Hand-piped Lambeth tiers spinning • Tap again";
      }
    }

    // Viewport Sleep & Tab Visibility Sleep
    let rafId = null;
    const clock = new THREE.Clock();
    let frameDrawn = false;

    const io = new IntersectionObserver(
      (entries) => {
        state.isVisibleInViewport = entries[0] ? entries[0].isIntersecting : true;
        if (state.isVisibleInViewport && !document.hidden) startLoop();
        else stopLoop();
      },
      { threshold: 0.02 }
    );
    io.observe(hero);

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) stopLoop();
      else if (state.isVisibleInViewport) startLoop();
    });

    canvas.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      stopLoop();
      hero.classList.add("is-fallback-mode");
      if (fallbackImg) fallbackImg.style.opacity = "1";
    });

    canvas.addEventListener("webglcontextrestored", () => {
      hero.classList.remove("is-fallback-mode");
      if (fallbackImg) fallbackImg.style.opacity = "0";
      startLoop();
    });

    function animate() {
      if (!state.isVisibleInViewport || document.hidden) {
        rafId = null;
        return;
      }

      const elapsed = clock.getElapsedTime();

      // Smooth damped pointer & spin interpolation
      state.pointerX += (state.targetPointerX - state.pointerX) * 0.06;
      state.pointerY += (state.targetPointerY - state.pointerY) * 0.06;
      state.manualSpin += (state.targetSpin - state.manualSpin) * 0.07;
      state.spinBoost *= 0.94;

      // Scroll-driven camera descent & gentle zoom
      const s = state.scrollProgress;
      const camX = state.pointerX * (lowTier ? 0.42 : 0.78);
      const camY = state.baseCamY - state.pointerY * 0.22 - s * 1.15;
      const camZ = state.baseCamZ - s * 2.25;

      camera.position.set(camX, camY, camZ);
      camera.lookAt(state.pointerX * 0.14, state.lookAtY - s * 0.65, -0.45);

      // Gentle cake turntable idle + interactive spin
      cakeTurntable.rotation.y = elapsed * 0.18 + state.manualSpin;
      crownHalo.rotation.z = elapsed * 0.35;
      crownSpire.rotation.y = elapsed * 0.55;

      // Subtle counter-drift on flanking sculpted displays & outside clouds
      if (leftPedestal.children[2]) leftPedestal.children[2].rotation.y = elapsed * 0.28;
      if (leftPedestal.children[3]) leftPedestal.children[3].rotation.z = elapsed * 0.22;
      cloudGroup.position.x = Math.sin(elapsed * 0.08) * 0.45 - state.pointerX * 0.22;

      // Dust motes float upwards softly
      const posArr = dustGeo.attributes.position.array;
      for (let i = 0; i < particleCount; i++) {
        posArr[i * 3 + 1] += (0.0028 + state.spinBoost * 0.008) * dustSpeeds[i];
        posArr[i * 3] += Math.sin(elapsed * 0.5 + i) * 0.0012;
        if (posArr[i * 3 + 1] > 7.4) posArr[i * 3 + 1] = 0.7;
      }
      dustGeo.attributes.position.needsUpdate = true;

      renderer.render(scene, camera);

      if (!frameDrawn) {
        frameDrawn = true;
        hero.classList.add("is-webgl-ready");
        if (fallbackImg) {
          fallbackImg.style.opacity = "0";
          fallbackImg.style.pointerEvents = "none";
        }
      }

      rafId = requestAnimationFrame(animate);
    }

    function startLoop() {
      if (rafId !== null) return;
      clock.start();
      rafId = requestAnimationFrame(animate);
    }

    function stopLoop() {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    }

    // Expose hook for GSAP ScrollTrigger camera scrubbing & UI buttons
    window.yhHero3D = {
      spinCake,
      setScrollProgress(p) {
        state.scrollProgress = Math.max(0, Math.min(1, p || 0));
      },
      resize
    };

    startLoop();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initHeroCakeStudio);
  } else {
    initHeroCakeStudio();
  }
})();
