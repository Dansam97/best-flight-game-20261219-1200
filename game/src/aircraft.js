"use strict";
/* Saffron Sky Courier aircraft: the little orange post plane, drawn as
   layered vector shapes from the chase camera and from the cockpit,
   plus the lit instrument panel that rides at the foot of the screen. */
window.Sky = window.Sky || {};

Sky.aircraft = (function () {
  var clamp = Sky.world.clamp;

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  /* The post plane from behind: high wing, glass canopy, cargo pods full of
     lanterns, a blurred propeller up front and nav lights blinking. */
  function drawPlane(ctx, g) {
    var cx = g.W / 2 + g.bank * 26 + (g.state === "title" ? 268 : 0), cy = g.H * 0.585 - g.pitch * 30;
    var s = 1.18, bank = g.bank * 0.62;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(bank); ctx.scale(s, s);

    /* soft shadow of the slipstream: exhaust puffs trailing behind */
    g.puffs.forEach(function (p) {
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7);
      ctx.fillStyle = "rgba(255,255,255," + (p.a * 0.35) + ")"; ctx.fill();
    });

    /* tailplane and fin, behind the fuselage */
    ctx.fillStyle = "#e4572e";
    ctx.beginPath(); ctx.moveTo(-86, 26); ctx.lineTo(-30, 14); ctx.lineTo(-26, 30); ctx.lineTo(-80, 40); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(86, 26); ctx.lineTo(30, 14); ctx.lineTo(26, 30); ctx.lineTo(80, 40); ctx.closePath(); ctx.fill();
    var fin = ctx.createLinearGradient(0, -66, 0, 22);
    fin.addColorStop(0, "#f4843c"); fin.addColorStop(1, "#d94f26");
    ctx.fillStyle = fin;
    ctx.beginPath(); ctx.moveTo(-9, 20); ctx.quadraticCurveTo(-11, -48, 2, -66);
    ctx.quadraticCurveTo(16, -50, 13, 20); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#fff3d6"; ctx.font = "800 17px system-ui, sans-serif"; ctx.textAlign = "center";
    ctx.fillText("✦", 2, -30);

    /* main wing with dihedral, ailerons answering the bank */
    [-1, 1].forEach(function (side) {
      var tipY = -34 + Math.abs(g.bank) * 10, ail = side * g.bank * 13;
      var wing = ctx.createLinearGradient(0, -46, 0, 6);
      wing.addColorStop(0, "#ffb35c"); wing.addColorStop(0.55, "#f4843c"); wing.addColorStop(1, "#d95f28");
      ctx.fillStyle = wing;
      ctx.beginPath();
      ctx.moveTo(side * 24, -30);
      ctx.lineTo(side * 252, tipY);
      ctx.quadraticCurveTo(side * 268, tipY + 4, side * 258, tipY + 17);
      ctx.lineTo(side * 120, -2 + ail * 0.4);
      ctx.lineTo(side * 30, 4);
      ctx.closePath(); ctx.fill();
      /* cream stripe and roundel on each wing */
      ctx.strokeStyle = "rgba(255,243,214,.9)"; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(side * 60, -26); ctx.lineTo(side * 228, tipY + 3); ctx.stroke();
      ctx.beginPath(); ctx.arc(side * 196, tipY + 8, 15, 0, 7); ctx.fillStyle = "#17616e"; ctx.fill();
      ctx.beginPath(); ctx.arc(side * 196, tipY + 8, 8.5, 0, 7); ctx.fillStyle = "#ffd166"; ctx.fill();
      /* struts down to the fuselage */
      ctx.strokeStyle = "rgba(90,52,30,.75)"; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(side * 118, -12); ctx.lineTo(side * 26, 34); ctx.stroke();
      /* lantern cargo pod under each wing */
      ctx.fillStyle = "#17616e";
      roundRect(ctx, side * 128 - 30, 2, 60, 21, 10); ctx.fill();
      ctx.fillStyle = "#ffd166";
      [-16, 0, 16].forEach(function (off) {
        ctx.beginPath(); ctx.ellipse(side * 128 + off, 12, 5.5, 7, 0, 0, 7); ctx.fill();
      });
      /* navigation light, blinking */
      var blink = (g.time * 1.4 + (side > 0 ? 0.5 : 0)) % 1 < 0.16;
      ctx.beginPath(); ctx.arc(side * 258, tipY + 9, blink ? 7 : 4, 0, 7);
      ctx.fillStyle = side < 0 ? "#ff5252" : "#51e07a"; ctx.fill();
      if (blink) {
        ctx.beginPath(); ctx.arc(side * 258, tipY + 9, 15, 0, 7);
        ctx.fillStyle = side < 0 ? "rgba(255,82,82,.25)" : "rgba(81,224,122,.25)"; ctx.fill();
      }
    });

    /* fuselage: a rounded teardrop tapering to the tail */
    var body = ctx.createLinearGradient(-46, 0, 46, 0);
    body.addColorStop(0, "#c94e24"); body.addColorStop(0.32, "#f4843c");
    body.addColorStop(0.55, "#ffab63"); body.addColorStop(1, "#c94e24");
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(0, -88);
    ctx.bezierCurveTo(40, -84, 48, -34, 42, 8);
    ctx.bezierCurveTo(37, 44, 20, 66, 0, 70);
    ctx.bezierCurveTo(-20, 66, -37, 44, -42, 8);
    ctx.bezierCurveTo(-48, -34, -40, -84, 0, -88);
    ctx.closePath(); ctx.fill();
    /* cream cheatline */
    ctx.strokeStyle = "rgba(255,243,214,.95)"; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(-41, -6); ctx.quadraticCurveTo(0, 8, 41, -6); ctx.stroke();
    ctx.fillStyle = "#7a3418"; ctx.font = "800 13px system-ui, sans-serif";
    ctx.fillText("SKY-7", 0, 34);

    /* glass canopy with the pilot's scarf streaming */
    var glass = ctx.createLinearGradient(-30, -84, 30, -30);
    glass.addColorStop(0, "#bfeef2"); glass.addColorStop(0.5, "#5fb6c9"); glass.addColorStop(1, "#2a6b7a");
    ctx.fillStyle = glass;
    ctx.beginPath(); ctx.ellipse(0, -56, 27, 31, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = "rgba(70,40,20,.55)"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(0, -56, 27, 31, 0, 0, 7); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -87); ctx.lineTo(0, -26); ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,.75)";
    ctx.beginPath(); ctx.ellipse(-11, -68, 8, 15, -0.5, 0, 7); ctx.fill();
    /* pilot head and goggles, seen from behind */
    ctx.beginPath(); ctx.arc(0, -52, 11, 0, 7); ctx.fillStyle = "#8a5a3b"; ctx.fill();
    ctx.fillStyle = "#5b3a22"; ctx.beginPath(); ctx.arc(0, -56, 11, Math.PI, 0); ctx.fill();
    ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 4; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(4, -44);
    ctx.quadraticCurveTo(26 + Math.sin(g.time * 9) * 5, -34, 44 + Math.sin(g.time * 9 + 1) * 7, -22);
    ctx.stroke();

    /* fixed gear with spats, ready for the island strip */
    [-1, 1].forEach(function (side) {
      ctx.strokeStyle = "#4a3220"; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(side * 26, 44); ctx.lineTo(side * 46, 78); ctx.stroke();
      ctx.fillStyle = "#2e2a26";
      ctx.beginPath(); ctx.ellipse(side * 48, 88, 11, 17, 0, 0, 7); ctx.fill();
      ctx.fillStyle = "#f4843c";
      ctx.beginPath(); ctx.ellipse(side * 48, 80, 12, 10, 0, Math.PI, 0); ctx.fill();
    });

    /* propeller blur ahead of the nose */
    var propA = g.time * (14 + g.throttle * 46);
    ctx.save(); ctx.translate(0, -92);
    ctx.beginPath(); ctx.ellipse(0, 0, 74, 15, 0, 0, 7);
    ctx.fillStyle = "rgba(240,248,250,.16)"; ctx.fill();
    ctx.rotate(Math.sin(propA) * 0.22);
    ctx.fillStyle = "rgba(70,44,26,.8)";
    roundRect(ctx, -78, -4, 156, 8, 4); ctx.fill();
    ctx.fillStyle = "#ffd166"; roundRect(ctx, -80, -4, 12, 8, 4); ctx.fill();
    roundRect(ctx, 68, -4, 12, 8, 4); ctx.fill();
    ctx.restore();
    ctx.beginPath(); ctx.arc(0, -92, 9, 0, 7); ctx.fillStyle = "#17616e"; ctx.fill();

    ctx.restore();
  }

  /* Cockpit view: nose and propeller over a deep instrument coaming. */
  function drawCockpit(ctx, g) {
    var cx = g.W / 2, horizonY = g.H * 0.44 - g.pitch * 46;
    /* engine cowling */
    var cowl = ctx.createLinearGradient(0, horizonY, 0, g.H);
    cowl.addColorStop(0, "#f4843c"); cowl.addColorStop(1, "#b84a20");
    ctx.fillStyle = cowl;
    ctx.beginPath();
    ctx.moveTo(cx - 210, g.H); ctx.quadraticCurveTo(cx - 150, horizonY + 92, cx - 62, horizonY + 66);
    ctx.lineTo(cx + 62, horizonY + 66);
    ctx.quadraticCurveTo(cx + 150, horizonY + 92, cx + 210, g.H);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(255,243,214,.85)"; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(cx - 96, horizonY + 118); ctx.quadraticCurveTo(cx, horizonY + 96, cx + 96, horizonY + 118); ctx.stroke();
    /* propeller arc */
    var propA = g.time * (14 + g.throttle * 46);
    ctx.save(); ctx.translate(cx, horizonY + 58); ctx.rotate(Math.sin(propA) * 0.16);
    ctx.beginPath(); ctx.ellipse(0, 0, 250, 42, 0, 0, 7); ctx.fillStyle = "rgba(240,248,250,.13)"; ctx.fill();
    ctx.fillStyle = "rgba(70,44,26,.75)"; roundRect(ctx, -252, -6, 504, 12, 6); ctx.fill();
    ctx.restore();
    ctx.beginPath(); ctx.arc(cx, horizonY + 58, 15, 0, 7); ctx.fillStyle = "#17616e"; ctx.fill();
    /* canopy frame pillars */
    ctx.strokeStyle = "rgba(43,32,24,.92)"; ctx.lineWidth = 26; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(-8, g.H + 10); ctx.quadraticCurveTo(70, g.H * 0.42, 210, -16); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(g.W + 8, g.H + 10); ctx.quadraticCurveTo(g.W - 70, g.H * 0.42, g.W - 210, -16); ctx.stroke();
    ctx.lineWidth = 20;
    ctx.beginPath(); ctx.moveTo(196, -10); ctx.quadraticCurveTo(cx, 44, g.W - 196, -10); ctx.stroke();
    /* gunsight-style aiming ring for the lantern hoops */
    ctx.strokeStyle = "rgba(255,209,102,.85)"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cx, horizonY + 6, 34, 0, 7); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - 48, horizonY + 6); ctx.lineTo(cx - 20, horizonY + 6);
    ctx.moveTo(cx + 20, horizonY + 6); ctx.lineTo(cx + 48, horizonY + 6); ctx.stroke();
  }

  function gauge(ctx, x, y, r, label, value, frac, warn) {
    var face = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.2, x, y, r);
    face.addColorStop(0, "#2c4a52"); face.addColorStop(1, "#12262c");
    ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = face; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = warn ? "#ff6b5a" : "#c9a86a"; ctx.stroke();
    for (var i = 0; i <= 10; i++) {
      var a = Math.PI * 0.75 + (i / 10) * Math.PI * 1.5;
      ctx.strokeStyle = "rgba(255,240,210,.8)"; ctx.lineWidth = i % 5 === 0 ? 3 : 1.6;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * r * 0.78, y + Math.sin(a) * r * 0.78);
      ctx.lineTo(x + Math.cos(a) * r * 0.92, y + Math.sin(a) * r * 0.92); ctx.stroke();
    }
    var na = Math.PI * 0.75 + clamp(frac, 0, 1) * Math.PI * 1.5;
    ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 4; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(x - Math.cos(na) * r * 0.18, y - Math.sin(na) * r * 0.18);
    ctx.lineTo(x + Math.cos(na) * r * 0.74, y + Math.sin(na) * r * 0.74); ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y, r * 0.11, 0, 7); ctx.fillStyle = "#e8dcc0"; ctx.fill();
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(255,240,210,.75)"; ctx.font = "700 " + Math.round(r * 0.3) + "px system-ui, sans-serif";
    ctx.fillText(label, x, y + r * 0.52);
    ctx.fillStyle = "#fff6e0"; ctx.font = "800 " + Math.round(r * 0.36) + "px system-ui, sans-serif";
    ctx.fillText(value, x, y - r * 0.3);
  }

  /* The lit panel: altimeter, airspeed, compass, fuel and a horizon ball. */
  function drawPanel(ctx, g, big) {
    var h = big ? 196 : 128, y0 = g.H - h;
    var grad = ctx.createLinearGradient(0, y0, 0, g.H);
    grad.addColorStop(0, "rgba(24,44,50,.96)"); grad.addColorStop(1, "rgba(10,24,29,.98)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, g.H); ctx.lineTo(0, y0 + 34);
    ctx.quadraticCurveTo(g.W / 2, y0 - 26, g.W, y0 + 34);
    ctx.lineTo(g.W, g.H); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(255,209,102,.5)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, y0 + 34); ctx.quadraticCurveTo(g.W / 2, y0 - 26, g.W, y0 + 34); ctx.stroke();

    var cy = y0 + h * 0.56, r = big ? 66 : 46, cx = g.W / 2;
    var altFt = Math.max(0, Math.round(g.alt * 3.281));
    gauge(ctx, cx - r * 4.5, cy, r, "ALT FT", String(altFt), altFt / 900, g.alt < 16);
    gauge(ctx, cx - r * 2.25, cy, r, "SPEED KT", String(Math.round(g.speed)), g.speed / 180, g.speed < 60);
    /* artificial horizon in the middle */
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.clip();
    ctx.translate(cx, cy); ctx.rotate(-g.bank * 0.7);
    ctx.fillStyle = "#57b7cc"; ctx.fillRect(-r * 1.4, -r * 1.4 + g.pitch * r * 0.8, r * 2.8, r * 1.4);
    ctx.fillStyle = "#8a6a44"; ctx.fillRect(-r * 1.4, g.pitch * r * 0.8, r * 2.8, r * 1.4);
    ctx.fillStyle = "#fff6e0"; ctx.fillRect(-r * 1.4, g.pitch * r * 0.8 - 1.5, r * 2.8, 3);
    ctx.restore();
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.lineWidth = 3; ctx.strokeStyle = "#c9a86a"; ctx.stroke();
    ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 4; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(cx - r * 0.55, cy); ctx.lineTo(cx - r * 0.18, cy);
    ctx.lineTo(cx, cy + r * 0.14); ctx.lineTo(cx + r * 0.18, cy); ctx.lineTo(cx + r * 0.55, cy); ctx.stroke();
    var hdg = ((Math.round(90 + g.heading * 2.4) % 360) + 360) % 360;
    gauge(ctx, cx + r * 2.25, cy, r, "HEADING", ("00" + hdg).slice(-3) + "°", hdg / 360, false);
    gauge(ctx, cx + r * 4.5, cy, r, "FUEL", Math.round(g.fuel) + "%", g.fuel / 100, g.fuel < 22);

    /* throttle quadrant and warning lamps on the panel edges */
    var tx = 40, ty = cy + r * 0.72;
    ctx.fillStyle = "rgba(255,240,210,.75)"; ctx.font = "700 13px system-ui, sans-serif"; ctx.textAlign = "left";
    ctx.fillText("THROTTLE", tx, ty - 16);
    roundRect(ctx, tx, ty - 8, 150, 14, 7); ctx.fillStyle = "rgba(255,255,255,.14)"; ctx.fill();
    roundRect(ctx, tx, ty - 8, 150 * clamp(g.throttle, 0, 1), 14, 7); ctx.fillStyle = "#ffb84d"; ctx.fill();
    var lamps = [
      ["STALL", g.speed < 60 && g.alt > 4, "#ff6b5a"],
      ["FUEL", g.fuel < 22, "#ffb84d"],
      ["GEAR", true, "#51e07a"]
    ];
    lamps.forEach(function (lamp, i) {
      var lx = g.W - 168, ly = cy - r * 0.55 + i * (big ? 40 : 32);
      ctx.beginPath(); ctx.arc(lx, ly, 8, 0, 7);
      ctx.fillStyle = lamp[1] ? lamp[2] : "rgba(255,255,255,.14)"; ctx.fill();
      if (lamp[1]) { ctx.beginPath(); ctx.arc(lx, ly, 15, 0, 7); ctx.fillStyle = "rgba(255,200,110,.18)"; ctx.fill(); }
      ctx.fillStyle = "rgba(255,240,210,.85)"; ctx.font = "700 13px system-ui, sans-serif";
      ctx.fillText(lamp[0], lx + 16, ly + 4);
    });
  }

  return { drawPlane: drawPlane, drawCockpit: drawCockpit, drawPanel: drawPanel, roundRect: roundRect };
})();
