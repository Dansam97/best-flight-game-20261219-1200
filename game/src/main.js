"use strict";
/* Saffron Sky Courier: game state, flight model, input and the render loop.
   Throttle and turn discipline matter: climb bleeds speed, banking turns
   the nose, fuel is finite, and the sortie only counts once you have
   threaded the lantern rings AND landed on runway 09. */
(function () {
  var canvas = document.getElementById("sky");
  if (!canvas || !canvas.getContext) { document.body.className = "no-canvas"; return; }
  var ctx = canvas.getContext("2d");
  var W = canvas.width, H = canvas.height;
  var clamp = Sky.world.clamp, lerp = Sky.world.lerp;

  var g = {
    W: W, H: H, time: 0, state: "title", phase: "rings",
    missionIndex: 0, course: null, camera: "chase",
    x: 0, alt: 64, z: 0, heading: 0, bank: 0, pitch: 0,
    speed: 104, throttle: 0.62, fuel: 100, hull: 100, wind: 0,
    score: 0, best: 0, streak: 0, ringsFlown: 0, nextRing: 0,
    elapsed: 0, message: "", messageUntil: 0, crashReason: "",
    landingBonus: 0, puffs: [], sparks: [], shake: 0, stallBeepAt: 0
  };
  try { g.best = Number(localStorage.getItem("saffron-sky-best") || 0) || 0; } catch (e) { g.best = 0; }

  var keys = {}, mouse = { x: 0, y: 0, active: false, until: 0 };

  function say(text, seconds) { g.message = text; g.messageUntil = g.time + (seconds || 2.2); }

  function startSortie(index, keepScore) {
    g.missionIndex = index;
    g.course = Sky.world.makeCourse(index);
    g.course.rings[0].state = "next";
    g.state = "flying"; g.phase = "rings";
    g.x = 0; g.alt = 64; g.z = 0; g.heading = 0; g.bank = 0; g.pitch = 0;
    g.speed = 104; g.throttle = 0.62;
    g.fuel = g.course.mission.fuel; g.hull = 100;
    g.ringsFlown = 0; g.nextRing = 0; g.streak = 0; g.elapsed = 0;
    g.landingBonus = 0; g.puffs = []; g.sparks = []; g.shake = 0;
    if (!keepScore) g.score = 0;
    say(g.course.mission.name, 2.6);
  }

  function titlePose() {
    g.course = Sky.world.makeCourse(0);
    g.course.rings[0].state = "next";
    g.x = -8; g.alt = 58; g.z = 60; g.heading = 4; g.bank = -0.18; g.pitch = 0.04;
    g.speed = 112; g.throttle = 0.66; g.fuel = 92; g.hull = 100; g.wind = 0.2;
  }
  titlePose();

  /* Deterministic poses for the maker's screenshots (?shot=cover etc.):
     the real game, parked at a photogenic moment of a real sortie. */
  var shot = new URLSearchParams(location.search).get("shot");
  if (shot) {
    startSortie(shot === "title" ? 0 : 2, false);
    g.score = 4850; g.elapsed = 96; g.fuel = 64; g.hull = 92;
    var last = g.course.rings[g.course.rings.length - 1];
    g.course.rings.forEach(function (ring, i) {
      ring.state = i < g.course.rings.length - 1 ? "flown" : "next";
    });
    g.ringsFlown = g.course.rings.length - 1; g.nextRing = g.course.rings.length - 1;
    g.streak = 4;
    if (shot === "cover") {
      g.z = last.z - 175; g.x = last.x - 24; g.alt = last.y - 7;
      g.heading = 8; g.bank = -0.34; g.pitch = 0.05; g.speed = 118; g.throttle = 0.7;
      say("Final lantern — then runway 09", 99);
    } else if (shot === "cockpit") {
      g.camera = "cockpit";
      g.z = last.z - 205; g.x = last.x - 6; g.alt = last.y - 3;
      g.heading = 3; g.bank = 0.16; g.pitch = 0.02; g.speed = 112; g.throttle = 0.64;
      say("Thread the lantern ring", 99);
    } else if (shot === "landing") {
      g.phase = "landing";
      g.course.rings.forEach(function (ring) { ring.state = "flown"; });
      g.ringsFlown = g.course.rings.length;
      g.z = g.course.runwayZ - 285; g.x = -5; g.alt = 21;
      g.heading = 2; g.bank = 0.1; g.pitch = -0.08; g.speed = 82; g.throttle = 0.34;
      say("Final approach — runway 09", 99);
    } else if (shot === "title") {
      g.state = "title"; titlePose(); g.score = 0;
    }
    g.time = 12.4;
  }

  function burst(x, y, color, n) {
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2, v = 40 + Math.random() * 150;
      g.sparks.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40,
                      life: 0.7 + Math.random() * 0.6, color: color });
    }
  }

  function crash(reason) {
    g.state = "crashed"; g.crashReason = reason; g.shake = 16;
    Sky.audio.crash(); Sky.audio.flight(0, 0, false);
    burst(W / 2, H * 0.58, "#ffb84d", 46);
    if (g.score > g.best) { g.best = g.score; saveBest(); }
  }
  function saveBest() { try { localStorage.setItem("saffron-sky-best", String(g.best)); } catch (e) { /* private mode */ } }

  function land() {
    var centre = clamp(1 - Math.abs(g.x) / 13, 0, 1);
    var gentle = clamp(1 - Math.abs(g.speed - 74) / 46, 0, 1);
    g.landingBonus = Math.round(400 + centre * 500 + gentle * 400 + g.fuel * 4);
    g.score += g.landingBonus;
    g.state = "landed";
    Sky.audio.touchdown(); Sky.audio.fanfare(); Sky.audio.flight(0, 0, false);
    burst(W / 2, H * 0.6, "#8fe3d4", 40);
    if (g.score > g.best) { g.best = g.score; saveBest(); }
  }

  function checkRing(prevZ) {
    var ring = g.course.rings[g.nextRing];
    if (!ring || prevZ >= ring.z || g.z < ring.z) return;
    var dx = g.x - ring.x, dy = g.alt - ring.y;
    var dist = Math.sqrt(dx * dx + dy * dy);
    if (dist <= ring.r) {
      ring.state = "flown"; g.ringsFlown++; g.streak++;
      var points = 250 + g.streak * 60 + (dist < ring.r * 0.4 ? 150 : 0);
      g.score += points;
      say(dist < ring.r * 0.4 ? "Dead centre! +" + points : "Lantern lit! +" + points);
      Sky.audio.ring(g.streak);
      burst(W / 2, H * 0.46, "#ffd166", 30);
    } else if (dist <= ring.r * 1.45) {
      ring.state = "missed"; g.streak = 0; g.hull -= 9; g.shake = 7;
      say("Clipped the hoop — hull " + Math.round(g.hull) + "%");
      Sky.audio.scrape();
      if (g.hull <= 0) { crash("The hoop took the wing with it."); return; }
    } else {
      ring.state = "missed"; g.streak = 0;
      say("Missed that lantern");
      Sky.audio.miss();
    }
    g.nextRing++;
    if (g.nextRing < g.course.rings.length) g.course.rings[g.nextRing].state = "next";
    else { g.phase = "landing"; say("All lanterns done — land on runway 09", 3.2); }
  }

  function step(dt) {
    g.time += dt;
    /* exhaust puffs drift back past the camera */
    if (g.state === "flying" && Math.random() < dt * 26) {
      g.puffs.push({ x: (Math.random() - 0.5) * 30, y: 58, r: 5, a: 0.8 });
    }
    g.puffs.forEach(function (p) { p.y += dt * 130; p.r += dt * 26; p.a -= dt * 1.5; });
    g.puffs = g.puffs.filter(function (p) { return p.a > 0; });
    g.sparks.forEach(function (s) {
      s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 190 * dt; s.life -= dt;
    });
    g.sparks = g.sparks.filter(function (s) { return s.life > 0; });
    g.shake = Math.max(0, g.shake - dt * 26);
    if (g.state !== "flying") return;

    g.elapsed += dt;
    var m = g.course.mission;
    /* crosswind gusts, stronger on the later sorties */
    g.wind = m.wind * (Math.sin(g.time * 0.37 + g.missionIndex * 2) +
                       0.55 * Math.sin(g.time * 1.13)) * 0.8;

    /* controls: keys, or the mouse as a gentle stick */
    var bankIn = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0);
    var pitchIn = (keys.ArrowUp || keys.KeyW ? 1 : 0) - (keys.ArrowDown || keys.KeyS ? 1 : 0);
    if (mouse.active && g.time < mouse.until && bankIn === 0 && pitchIn === 0) {
      bankIn = clamp(mouse.x * 1.6, -1, 1);
      pitchIn = clamp(-mouse.y * 1.5, -1, 1);
    }
    if (keys.ShiftLeft || keys.ShiftRight || keys.Equal) g.throttle = clamp(g.throttle + dt * 0.55, 0, 1);
    if (keys.ControlLeft || keys.ControlRight || keys.Minus) g.throttle = clamp(g.throttle - dt * 0.55, 0, 1);

    g.bank = lerp(g.bank, bankIn * 0.92, 1 - Math.exp(-dt * 4.2));
    g.pitch = lerp(g.pitch, pitchIn * 0.62, 1 - Math.exp(-dt * 3.4));
    g.heading = clamp(g.heading + g.bank * dt * 26, -46, 46);
    if (bankIn === 0) g.heading = lerp(g.heading, 0, 1 - Math.exp(-dt * 0.7));

    /* flight model: throttle pushes, drag and climbing bleed speed */
    var target = 44 + g.throttle * 128;
    g.speed += (target - g.speed) * dt * 0.32;
    g.speed -= g.pitch * dt * 21;
    g.speed -= Math.abs(g.bank) * dt * 4.5;
    g.speed = clamp(g.speed, 30, 182);
    var stalled = g.speed < 60;
    if (stalled && g.time > g.stallBeepAt) { Sky.audio.stall(); g.stallBeepAt = g.time + 0.85; }

    var prevZ = g.z;
    var metresPerSec = g.speed * 0.514;
    g.z += Math.cos(g.heading * Math.PI / 180) * metresPerSec * dt;
    g.x += (Math.sin(g.heading * Math.PI / 180) * metresPerSec + g.wind * 7) * dt;
    g.x = clamp(g.x, -150, 150);
    var climb = g.pitch * (g.speed * 0.16) - (stalled ? 13 : 0);
    g.alt += climb * dt;
    g.alt = Math.min(g.alt, 230);
    g.fuel = Math.max(0, g.fuel - dt * (0.32 + g.throttle * 0.85));
    if (g.fuel <= 0) { g.throttle = 0; if (g.speed < 66) say("Out of fuel — glide her in!", 1.4); }

    checkRing(prevZ);
    if (g.state !== "flying") return;

    /* ground contact: a landing, a scrape, or the end of the post */
    if (g.alt <= 2.2) {
      var onStrip = g.z >= g.course.runwayZ - 10 && g.z <= g.course.runwayZ + g.course.runwayLen &&
                    Math.abs(g.x) <= 13;
      if (onStrip && g.phase === "landing") {
        if (g.speed > 108) crash("Too fast — you ran off the island strip.");
        else if (Math.abs(g.bank) > 0.55) crash("Wingtip first. The lanterns survive; the wing does not.");
        else land();
      } else if (onStrip && g.speed <= 108) {
        say("Touchdown — but the lanterns come first!");
        g.alt = 3; g.pitch = Math.max(g.pitch, 0.25); g.hull -= dt * 6;
      } else if (g.speed > 96 || climb < -15) {
        crash(g.x < Sky.world.coastX(g.z) ? "Ditched in the harbour swell." :
              "Into the fields at " + Math.round(g.speed) + " knots.");
      } else {
        g.alt = 2.6; g.hull -= dt * 22; g.shake = Math.max(g.shake, 5);
        say("Scraping the ground — climb!", 1.2);
        if (Math.random() < dt * 4) Sky.audio.scrape();
        if (g.hull <= 0) crash("The airframe gave up over the fields.");
      }
    }
    if (g.z > g.course.courseEnd && g.state === "flying") {
      crash("You overflew the island and the light ran out.");
    }
    Sky.audio.flight(g.throttle, g.speed, true);
  }

  function draw() {
    ctx.save();
    if (g.shake > 0.2) ctx.translate((Math.random() - 0.5) * g.shake, (Math.random() - 0.5) * g.shake);
    Sky.world.drawSky(ctx, g);
    Sky.world.drawTerrain(ctx, g);
    /* rings far to near so the next one sits on top */
    g.course.rings.slice().reverse().forEach(function (ring) { Sky.world.drawRing(ctx, g, ring); });
    Sky.world.drawClouds(ctx, g);
    if (g.state !== "title") {
      if (g.camera === "cockpit") Sky.aircraft.drawCockpit(ctx, g);
      else Sky.aircraft.drawPlane(ctx, g);
    } else {
      Sky.aircraft.drawPlane(ctx, g);
    }
    g.sparks.forEach(function (s) {
      ctx.beginPath(); ctx.arc(s.x, s.y, 3.4, 0, 7);
      ctx.fillStyle = s.color; ctx.globalAlpha = clamp(s.life, 0, 1); ctx.fill(); ctx.globalAlpha = 1;
    });
    ctx.restore();
    if (g.state === "title") Sky.hud.drawTitle(ctx, g);
    else {
      Sky.aircraft.drawPanel(ctx, g, g.camera === "cockpit");
      Sky.hud.drawHud(ctx, g);
      if (g.state !== "flying") Sky.hud.drawEnd(ctx, g);
    }
  }

  var last = performance.now();
  function frame(now) {
    var dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!shot) step(dt);
    draw();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  function advance() {
    Sky.audio.unlock(); Sky.audio.click();
    if (g.state === "title") startSortie(0, false);
    else if (g.state === "landed") {
      if (g.missionIndex >= 2) startSortie(0, false);
      else startSortie(g.missionIndex + 1, true);
    } else if (g.state === "crashed") startSortie(g.missionIndex, g.missionIndex > 0);
    else if (g.state === "paused") g.state = "flying";
  }

  window.addEventListener("keydown", function (e) {
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].indexOf(e.code) >= 0) e.preventDefault();
    if (e.repeat) { keys[e.code] = true; return; }
    keys[e.code] = true;
    if (e.code === "Enter" || e.code === "Space") advance();
    else if (e.code === "KeyC") { g.camera = g.camera === "chase" ? "cockpit" : "chase"; say(g.camera === "cockpit" ? "Cockpit view" : "Chase view", 1.2); }
    else if (e.code === "KeyM") { Sky.audio.unlock(); say(Sky.audio.setMuted(!Sky.audio.isMuted()) ? "Sound off" : "Sound on", 1.2); }
    else if (e.code === "KeyP" || e.code === "Escape") {
      if (g.state === "flying") { g.state = "paused"; Sky.audio.flight(0, 0, false); }
      else if (g.state === "paused") g.state = "flying";
    } else if (e.code === "KeyR" && g.state === "flying") startSortie(g.missionIndex, g.missionIndex > 0);
    else if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].indexOf(e.code) >= 0) Sky.audio.unlock();
  });
  window.addEventListener("keyup", function (e) { keys[e.code] = false; });

  canvas.addEventListener("pointermove", function (e) {
    var rect = canvas.getBoundingClientRect();
    mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    mouse.y = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    mouse.active = true; mouse.until = g.time + 2.5;
  });
  canvas.addEventListener("pointerdown", function () {
    Sky.audio.unlock();
    if (g.state !== "flying") advance();
  });
  canvas.addEventListener("wheel", function (e) {
    e.preventDefault(); Sky.audio.unlock();
    g.throttle = clamp(g.throttle - Math.sign(e.deltaY) * 0.07, 0, 1);
  }, { passive: false });
})();
