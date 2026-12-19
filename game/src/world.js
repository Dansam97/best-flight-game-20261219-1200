"use strict";
/* Saffron Sky Courier world: the archipelago itself.
   A seeded course of lantern rings over a coast, a winding river, patchwork
   fields, a harbour town and pine ridges, ending at a lit island runway.
   Everything is projected from the chase camera with plain 2.5D maths. */
window.Sky = window.Sky || {};

Sky.world = (function () {
  var FOCAL = 640;

  function seeded(seed) {
    var s = seed >>> 0;
    return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  }
  function hash(n) { var x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }

  /* Three sorties, each a little lower, tighter and windier than the last. */
  var MISSIONS = [
    { name: "Sortie 1 · Dawn Lanterns", rings: 6, radius: 17, fuel: 100, wind: 0.0,
      course: 5600, sky: ["#7fd4d9", "#cfe8c9", "#ffe3ae"], sun: "#fff3cf", dusk: 0 },
    { name: "Sortie 2 · River Post", rings: 8, radius: 15, fuel: 88, wind: 0.55,
      course: 6400, sky: ["#5fb6cf", "#a8dcc0", "#ffd9a0"], sun: "#ffeec2", dusk: 0.25 },
    { name: "Sortie 3 · Dusk Final", rings: 10, radius: 13, fuel: 78, wind: 1.0,
      course: 7200, sky: ["#3d5a8f", "#c97b6a", "#ffb36b"], sun: "#ffd9a3", dusk: 0.7 }
  ];

  function makeCourse(missionIndex) {
    var m = MISSIONS[missionIndex], rnd = seeded(90210 + missionIndex * 7717);
    var rings = [], z = 620;
    var span = m.course - 1500;
    for (var i = 0; i < m.rings; i++) {
      var t = i / Math.max(1, m.rings - 1);
      rings.push({
        z: 620 + span * t + (rnd() - 0.5) * 160,
        x: Math.sin(i * 1.65 + missionIndex) * (26 + missionIndex * 6) + (rnd() - 0.5) * 18,
        y: 62 + Math.sin(i * 2.1 + 1) * 26 + (rnd() - 0.5) * 14,
        r: m.radius, state: "waiting" /* waiting | next | flown | missed */
      });
    }
    rings.sort(function (a, b) { return a.z - b.z; });
    var clouds = [];
    for (var c = 0; c < 46; c++) clouds.push({
      z: rnd() * (m.course + 1600), x: (rnd() - 0.5) * 560,
      y: 95 + rnd() * 120, s: 26 + rnd() * 52, drift: 0.4 + rnd()
    });
    return {
      mission: m, rings: rings, clouds: clouds,
      runwayZ: m.course - 760, runwayLen: 700, courseEnd: m.course + 260
    };
  }

  function riverX(z) { return 34 * Math.sin(z * 0.0016) + 14 * Math.sin(z * 0.0043 + 2); }
  function coastX(z) { return -96 + 26 * Math.sin(z * 0.0011 + 1.2); }

  /* Project a world point. Camera sits behind and a little above the plane,
     looking along the course; heading swings the whole view sideways. */
  function project(g, x, y, z) {
    var dz = z - g.z;
    if (dz < 4) dz = 4;
    var scale = FOCAL / dz;
    return {
      x: g.W / 2 + (x - g.x) * scale - g.heading * 3.4,
      y: g.H * 0.44 + (g.alt + 11 - y) * scale * 0.92 - g.pitch * 46,
      scale: scale, dz: dz
    };
  }

  function poly(ctx, pts, fill) {
    ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y);
    for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
  }

  function drawSky(ctx, g) {
    var m = g.course.mission, grad = ctx.createLinearGradient(0, 0, 0, g.H * 0.72);
    grad.addColorStop(0, m.sky[0]); grad.addColorStop(0.55, m.sky[1]); grad.addColorStop(1, m.sky[2]);
    ctx.fillStyle = grad; ctx.fillRect(0, 0, g.W, g.H);
    /* sun with a warm halo, low over the sea */
    var sx = g.W * 0.78 - g.heading * 5, sy = g.H * (0.2 + m.dusk * 0.16);
    var halo = ctx.createRadialGradient(sx, sy, 8, sx, sy, 240);
    halo.addColorStop(0, "rgba(255,244,205,.95)"); halo.addColorStop(0.25, "rgba(255,214,150,.45)");
    halo.addColorStop(1, "rgba(255,214,150,0)");
    ctx.fillStyle = halo; ctx.fillRect(sx - 260, sy - 260, 520, 520);
    ctx.beginPath(); ctx.arc(sx, sy, 34, 0, 7); ctx.fillStyle = m.sun; ctx.fill();
    /* distant island ridges, two parallax layers */
    ridge(ctx, g, g.H * 0.47, 66, "rgba(74,116,120,.55)", 0.6, 3.1);
    ridge(ctx, g, g.H * 0.5, 44, "rgba(52,96,94,.75)", 1.1, 7.7);
    /* birds: tiny distant chevrons drifting across */
    ctx.strokeStyle = "rgba(30,60,66,.65)"; ctx.lineWidth = 2; ctx.lineCap = "round";
    for (var i = 0; i < 7; i++) {
      var bx = ((hash(i * 9.3) * 1600 + g.time * (9 + i)) % (g.W + 160)) - 80;
      var by = 90 + hash(i * 4.1) * 150 + Math.sin(g.time * 2 + i * 2) * 5;
      var flap = Math.sin(g.time * 7 + i * 1.7) * 4;
      ctx.beginPath();
      ctx.moveTo(bx - 9, by + flap); ctx.quadraticCurveTo(bx - 3, by - 3, bx, by);
      ctx.quadraticCurveTo(bx + 3, by - 3, bx + 9, by + flap); ctx.stroke();
    }
  }

  function ridge(ctx, g, baseY, amp, fill, par, seedOff) {
    ctx.beginPath(); ctx.moveTo(-40, baseY + 30);
    for (var x = -40; x <= g.W + 40; x += 46) {
      var n = hash(Math.floor((x + g.z * par * 0.12 + g.heading * 30) / 46) + seedOff * 100);
      var y = baseY - amp * (0.35 + n * 0.85) + Math.sin((x + g.heading * 26) * 0.006 + seedOff) * 12;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(g.W + 40, baseY + 30); ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
  }

  var FIELD = ["#7fb069", "#a7c957", "#dde08a", "#5f9e6e", "#e9c46a", "#8fbc7a", "#cddc8f", "#6aa84f"];
  var FIELD_DUSK = ["#5d7f57", "#7d9b52", "#b3a96b", "#4c7a5c", "#c79a52", "#6d9163", "#9aa86e", "#527d4b"];

  function drawTerrain(ctx, g) {
    var palette = g.course.mission.dusk > 0.5 ? FIELD_DUSK : FIELD;
    /* Ground bands from the horizon to the camera, far ones first. */
    var steps = [], dz = 26;
    while (dz < 1900) { steps.push(dz); dz *= 1.16; }
    steps.push(2200);
    var cols = [-340, -190, -110, -52, 0, 52, 110, 190, 340];
    for (var s = steps.length - 2; s >= 0; s--) {
      var z0 = g.z + steps[s], z1 = g.z + steps[s + 1];
      var seg = Math.floor(z0 / 150);
      for (var c = 0; c < cols.length - 1; c++) {
        var p = [project(g, cols[c], 0, z0), project(g, cols[c + 1], 0, z0),
                 project(g, cols[c + 1], 0, z1), project(g, cols[c], 0, z1)];
        var shade = hash(seg * 17.3 + c * 31.7);
        poly(ctx, p, palette[Math.floor(shade * palette.length) % palette.length]);
      }
      /* the sea, west of a wandering coastline */
      poly(ctx, [project(g, -420, 0, z0), project(g, coastX(z0), 0, z0),
                 project(g, coastX(z1), 0, z1), project(g, -420, 0, z1)],
           g.course.mission.dusk > 0.5 ? "#2e5f7a" : "#2a9db8");
      /* pale sand where land meets water */
      poly(ctx, [project(g, coastX(z0), 0, z0), project(g, coastX(z0) + 9, 0, z0),
                 project(g, coastX(z1) + 9, 0, z1), project(g, coastX(z1), 0, z1)], "#f2ddae");
      /* the river, threading the fields */
      poly(ctx, [project(g, riverX(z0) - 10, 0, z0), project(g, riverX(z0) + 10, 0, z0),
                 project(g, riverX(z1) + 10, 0, z1), project(g, riverX(z1) - 10, 0, z1)],
           g.course.mission.dusk > 0.5 ? "#3a6f8e" : "#48b8cc");
      /* a pale coast road the eye can follow */
      poly(ctx, [project(g, coastX(z0) + 20, 0, z0), project(g, coastX(z0) + 25, 0, z0),
                 project(g, coastX(z1) + 25, 0, z1), project(g, coastX(z1) + 20, 0, z1)], "#e8dcc0");
    }
    drawTownAndTrees(ctx, g);
    drawRunway(ctx, g);
  }

  function drawTownAndTrees(ctx, g) {
    var i, z, p, h;
    /* harbour town on the east shore: white walls, terracotta roofs */
    for (i = 0; i < 26; i++) {
      z = Math.floor(g.z / 170) * 170 + i * 170 + hash(i * 3.3) * 60;
      var hx = 84 + hash(Math.floor(z / 170) * 7.9) * 66;
      p = project(g, hx, 0, z);
      if (p.dz > 1050 || p.x < -80 || p.x > g.W + 80) continue;
      var w = clamp(15 * p.scale, 2, 64), bh = clamp(11 * p.scale, 2, 46);
      ctx.fillStyle = "#f6ead2"; ctx.fillRect(p.x - w / 2, p.y - bh, w, bh);
      ctx.beginPath(); ctx.moveTo(p.x - w * 0.62, p.y - bh); ctx.lineTo(p.x, p.y - bh - w * 0.34);
      ctx.lineTo(p.x + w * 0.62, p.y - bh); ctx.closePath();
      ctx.fillStyle = i % 3 ? "#c65d3b" : "#a84a34"; ctx.fill();
      if (p.scale > 0.9) { /* lit windows at dusk, shutters by day */
        ctx.fillStyle = g.course.mission.dusk > 0.4 ? "#ffd97a" : "#39616e";
        ctx.fillRect(p.x - w * 0.28, p.y - bh * 0.68, w * 0.18, bh * 0.3);
        ctx.fillRect(p.x + w * 0.12, p.y - bh * 0.68, w * 0.18, bh * 0.3);
      }
    }
    /* a striped lighthouse watching the harbour mouth */
    var lz = Math.floor(g.z / 2400) * 2400 + 1500;
    p = project(g, coastX(lz) + 4, 0, lz);
    if (p.dz < 1500 && p.x > -60 && p.x < g.W + 60) {
      h = clamp(30 * p.scale, 6, 150); var lw = clamp(5.5 * p.scale, 2, 26);
      for (var band = 0; band < 4; band++) {
        ctx.fillStyle = band % 2 ? "#f4efe2" : "#d64541";
        var y0 = p.y - h * band / 4, y1 = p.y - h * (band + 1) / 4;
        ctx.fillRect(p.x - lw / 2 + band * lw * 0.05, y1, lw - band * lw * 0.1, y0 - y1);
      }
      var glow = ctx.createRadialGradient(p.x, p.y - h - 4, 1, p.x, p.y - h - 4, clamp(26 * p.scale, 8, 90));
      glow.addColorStop(0, "rgba(255,236,170,.9)"); glow.addColorStop(1, "rgba(255,236,170,0)");
      ctx.fillStyle = glow; ctx.fillRect(p.x - 90, p.y - h - 94, 180, 180);
    }
    /* pine trees scattered on both ridges */
    for (i = 0; i < 60; i++) {
      z = Math.floor(g.z / 95) * 95 + i * 95 + hash(i * 13.7) * 50;
      var side = hash(Math.floor(z / 95) * 3.1) > 0.5 ? 1 : -1;
      var tx = side * (62 + hash(Math.floor(z / 95) * 5.3) * 95);
      if (side < 0 && tx < coastX(z) + 14) tx = coastX(z) + 16;
      p = project(g, tx, 0, z);
      if (p.dz > 900 || p.x < -40 || p.x > g.W + 40) continue;
      h = clamp(13 * p.scale, 3, 74);
      ctx.fillStyle = "#5b4030"; ctx.fillRect(p.x - h * 0.04, p.y - h * 0.22, h * 0.08, h * 0.22);
      ctx.fillStyle = g.course.mission.dusk > 0.5 ? "#2c5546" : "#2e6e4e";
      for (var tier = 0; tier < 3; tier++) {
        var tw = h * (0.52 - tier * 0.13), ty = p.y - h * (0.18 + tier * 0.27);
        ctx.beginPath(); ctx.moveTo(p.x - tw / 2, ty); ctx.lineTo(p.x, ty - h * 0.42);
        ctx.lineTo(p.x + tw / 2, ty); ctx.closePath(); ctx.fill();
      }
    }
  }

  function drawRunway(ctx, g) {
    var z0 = g.course.runwayZ, z1 = z0 + g.course.runwayLen;
    if (z1 < g.z - 40 || z0 > g.z + 2400) return;
    /* apron of mown grass, then the strip itself */
    poly(ctx, [project(g, -30, 0, z0 - 60), project(g, 30, 0, z0 - 60),
               project(g, 30, 0, z1 + 60), project(g, -30, 0, z1 + 60)], "#6d9e57");
    poly(ctx, [project(g, -13, 0, z0), project(g, 13, 0, z0),
               project(g, 13, 0, z1), project(g, -13, 0, z1)], "#3c454e");
    /* threshold bars and centreline dashes */
    ctx.fillStyle = "#f7f3e6";
    for (var i = 0; i < 6; i++) {
      var bx = -10.5 + i * 4.2;
      poly(ctx, [project(g, bx, 0, z0 + 6), project(g, bx + 2.2, 0, z0 + 6),
                 project(g, bx + 2.2, 0, z0 + 46), project(g, bx, 0, z0 + 46)], "#f7f3e6");
    }
    for (var d = 0; d < 12; d++) {
      var dz0 = z0 + 70 + d * 52;
      poly(ctx, [project(g, -0.9, 0, dz0), project(g, 0.9, 0, dz0),
                 project(g, 0.9, 0, dz0 + 26), project(g, -0.9, 0, dz0 + 26)], "#f7f3e6");
    }
    /* big painted numbers at the threshold */
    var np = project(g, 0, 0, z0 + 95);
    if (np.dz < 900) {
      ctx.save(); ctx.translate(np.x, np.y); ctx.scale(1, 0.42);
      ctx.font = "800 " + clamp(30 * np.scale, 8, 92) + "px system-ui, sans-serif";
      ctx.textAlign = "center"; ctx.fillStyle = "rgba(247,243,230,.92)";
      ctx.fillText("09", 0, 0); ctx.restore();
    }
    /* edge lights, amber, marching to the far end */
    for (var l = 0; l <= 14; l++) {
      var lz = z0 + l * (g.course.runwayLen / 14);
      [-15.5, 15.5].forEach(function (lx) {
        var p = project(g, lx, 1.2, lz);
        if (p.dz > 1600) return;
        var r = clamp(1.5 * p.scale, 1.4, 7);
        var gl = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 3.4);
        gl.addColorStop(0, "rgba(255,205,110,.95)"); gl.addColorStop(1, "rgba(255,205,110,0)");
        ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(p.x, p.y, r * 3.4, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.arc(p.x, p.y, r * 0.55, 0, 7); ctx.fillStyle = "#ffe6b0"; ctx.fill();
      });
    }
    /* windsock by the threshold, streaming with the mission wind */
    var wp = project(g, 24, 0, z0 + 30);
    if (wp.dz < 1000) {
      var ph = clamp(11 * wp.scale, 4, 64);
      ctx.strokeStyle = "#e8e2d2"; ctx.lineWidth = Math.max(1.5, ph * 0.05);
      ctx.beginPath(); ctx.moveTo(wp.x, wp.y); ctx.lineTo(wp.x, wp.y - ph); ctx.stroke();
      var flutter = Math.sin(g.time * 6) * ph * 0.06, dir = g.wind >= 0 ? 1 : -1;
      ctx.beginPath(); ctx.moveTo(wp.x, wp.y - ph);
      ctx.lineTo(wp.x + dir * ph * (0.55 + Math.abs(g.wind) * 0.4), wp.y - ph * 0.88 + flutter);
      ctx.lineTo(wp.x, wp.y - ph * 0.76); ctx.closePath();
      ctx.fillStyle = "#ff7a45"; ctx.fill();
    }
  }

  function drawRing(ctx, g, ring) {
    var p = project(g, ring.x, ring.y, ring.z);
    if (p.dz > 1900 || p.dz < 6) return;
    var r = ring.r * p.scale;
    if (r < 2) return;
    var next = ring.state === "next";
    var pulse = next ? 1 + Math.sin(g.time * 5) * 0.045 : 1;
    r *= pulse;
    /* soft halo so the target reads at a glance */
    var halo = ctx.createRadialGradient(p.x, p.y, r * 0.4, p.x, p.y, r * 1.7);
    halo.addColorStop(0, "rgba(255,190,90,0)");
    halo.addColorStop(0.72, next ? "rgba(255,190,90,.34)" : "rgba(140,220,210,.16)");
    halo.addColorStop(1, "rgba(255,190,90,0)");
    ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(p.x, p.y, r * 1.7, 0, 7); ctx.fill();
    /* the ring itself: a bamboo hoop strung with paper lanterns */
    ctx.lineWidth = clamp(r * 0.17, 2.5, 26);
    ctx.strokeStyle = ring.state === "flown" ? "rgba(120,230,170,.55)"
      : ring.state === "missed" ? "rgba(220,120,110,.4)"
      : next ? "#ffb84d" : "rgba(94,209,196,.85)";
    ctx.beginPath(); ctx.ellipse(p.x, p.y, r, r * 0.94, 0, 0, 7); ctx.stroke();
    ctx.lineWidth = clamp(r * 0.045, 1, 7);
    ctx.strokeStyle = "rgba(255,248,225,.9)";
    ctx.beginPath(); ctx.ellipse(p.x, p.y, r * 0.93, r * 0.875, 0, 0, 7); ctx.stroke();
    var lanterns = 10;
    for (var i = 0; i < lanterns; i++) {
      var a = (i / lanterns) * Math.PI * 2 + g.time * 0.25;
      var lx = p.x + Math.cos(a) * r, ly = p.y + Math.sin(a) * r * 0.94;
      var lr = clamp(r * 0.11, 1.6, 15);
      ctx.beginPath(); ctx.ellipse(lx, ly, lr * 0.82, lr, 0, 0, 7);
      ctx.fillStyle = i % 2 ? "#ff8c5a" : "#ffd166"; ctx.fill();
      ctx.fillStyle = "rgba(255,250,230,.85)";
      ctx.beginPath(); ctx.ellipse(lx - lr * 0.25, ly - lr * 0.3, lr * 0.3, lr * 0.42, 0, 0, 7); ctx.fill();
    }
    if (next && p.dz > 90) {
      ctx.font = "800 " + clamp(15 * p.scale, 12, 30) + "px system-ui, sans-serif";
      ctx.textAlign = "center"; ctx.fillStyle = "rgba(255,246,220,.95)";
      ctx.fillText(Math.round(p.dz) + " m", p.x, p.y - r - 14);
    }
  }

  function drawClouds(ctx, g) {
    var sorted = g.course.clouds.slice().sort(function (a, b) { return b.z - a.z; });
    sorted.forEach(function (cloud) {
      var z = cloud.z + Math.sin(g.time * 0.05 * cloud.drift) * 30;
      var p = project(g, cloud.x, cloud.y, z);
      if (p.dz > 2100 || p.dz < 30 || p.x < -320 || p.x > g.W + 320) return;
      var w = cloud.s * p.scale;
      if (w < 6) return;
      ctx.fillStyle = g.course.mission.dusk > 0.5 ? "rgba(255,205,180,.82)" : "rgba(255,255,255,.88)";
      [[0, 0, 1], [-0.55, 0.14, 0.68], [0.55, 0.12, 0.74], [0.12, -0.3, 0.66]].forEach(function (b) {
        ctx.beginPath();
        ctx.ellipse(p.x + b[0] * w, p.y + b[1] * w * 0.5, w * 0.62 * b[2], w * 0.3 * b[2], 0, 0, 7);
        ctx.fill();
      });
      ctx.fillStyle = "rgba(120,150,160,.18)";
      ctx.beginPath(); ctx.ellipse(p.x, p.y + w * 0.2, w * 0.72, w * 0.2, 0, 0, 7); ctx.fill();
    });
  }

  return {
    MISSIONS: MISSIONS, makeCourse: makeCourse, project: project,
    riverX: riverX, coastX: coastX, clamp: clamp, lerp: lerp, hash: hash,
    drawSky: drawSky, drawTerrain: drawTerrain, drawRing: drawRing, drawClouds: drawClouds
  };
})();
