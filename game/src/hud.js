"use strict";
/* Saffron Sky Courier HUD: altitude, speed and heading readouts, mission
   banner, score, title screen and the end-of-sortie cards. */
window.Sky = window.Sky || {};

Sky.hud = (function () {
  var roundRect = Sky.aircraft.roundRect;
  var clamp = Sky.world.clamp;

  function pill(ctx, x, y, w, label, value, accent) {
    roundRect(ctx, x, y, w, 52, 12);
    ctx.fillStyle = "rgba(13,34,40,.78)"; ctx.fill();
    ctx.strokeStyle = "rgba(255,209,102,.45)"; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.textAlign = "left";
    ctx.fillStyle = "rgba(255,240,210,.72)"; ctx.font = "700 12px system-ui, sans-serif";
    ctx.fillText(label, x + 14, y + 19);
    ctx.fillStyle = accent || "#fff6e0"; ctx.font = "800 24px system-ui, sans-serif";
    ctx.fillText(value, x + 14, y + 45);
  }

  function drawHud(ctx, g) {
    var altFt = Math.max(0, Math.round(g.alt * 3.281));
    var hdg = ((Math.round(90 + g.heading * 2.4) % 360) + 360) % 360;
    pill(ctx, 18, 16, 118, "ALTITUDE", altFt + " ft", g.alt < 16 ? "#ff9a8a" : "#fff6e0");
    pill(ctx, 144, 16, 118, "SPEED", Math.round(g.speed) + " kt", g.speed < 60 ? "#ff9a8a" : "#fff6e0");
    pill(ctx, 270, 16, 118, "HEADING", ("00" + hdg).slice(-3) + "°");
    pill(ctx, g.W - 388, 16, 176, "SCORE", String(g.score));
    var mins = Math.floor(g.elapsed / 60), secs = Math.floor(g.elapsed % 60);
    pill(ctx, g.W - 204, 16, 186, "SORTIE TIME", mins + ":" + ("0" + secs).slice(-2));

    /* mission strip: rings flown, fuel bar, wind arrow */
    roundRect(ctx, g.W / 2 - 242, 16, 484, 52, 12);
    ctx.fillStyle = "rgba(13,34,40,.78)"; ctx.fill();
    ctx.strokeStyle = "rgba(255,209,102,.45)"; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffd166"; ctx.font = "800 17px system-ui, sans-serif";
    ctx.fillText(g.course.mission.name, g.W / 2, 38);
    ctx.fillStyle = "rgba(255,246,224,.92)"; ctx.font = "700 15px system-ui, sans-serif";
    var objective = g.phase === "landing"
      ? "Land on runway 09 — slow, centred, gentle"
      : "Lantern rings " + g.ringsFlown + " / " + g.course.rings.length +
        (g.streak > 1 ? "   ·   streak ×" + g.streak : "");
    ctx.fillText(objective, g.W / 2, 59);
    /* ring pips */
    g.course.rings.forEach(function (ring, i) {
      var px = g.W / 2 - (g.course.rings.length - 1) * 13 + i * 26;
      ctx.beginPath(); ctx.arc(px, 84, 7, 0, 7);
      ctx.fillStyle = ring.state === "flown" ? "#51e07a"
        : ring.state === "missed" ? "rgba(255,107,90,.75)"
        : ring.state === "next" ? "#ffb84d" : "rgba(255,255,255,.35)";
      ctx.fill();
      ctx.strokeStyle = "rgba(13,34,40,.6)"; ctx.lineWidth = 1.5; ctx.stroke();
    });

    /* fuel + hull bars, bottom-left above the panel */
    bar(ctx, 18, g.H - 178, 190, "FUEL", g.fuel / 100, g.fuel < 22 ? "#ff6b5a" : "#ffb84d");
    bar(ctx, 18, g.H - 146, 190, "HULL", g.hull / 100, g.hull < 40 ? "#ff6b5a" : "#51e07a");
    if (Math.abs(g.wind) > 0.05) {
      ctx.textAlign = "left"; ctx.fillStyle = "rgba(255,246,224,.92)";
      ctx.font = "800 16px system-ui, sans-serif";
      ctx.fillText("WIND " + (g.wind > 0 ? "→→" : "←←") + " " + Math.abs(Math.round(g.wind * 14)) + " kt", 18, g.H - 196);
    }

    /* next-ring direction arrow at the screen edge when it is off-centre */
    if (g.phase === "rings") {
      var ring = g.course.rings[g.nextRing];
      if (ring) {
        var p = Sky.world.project(g, ring.x, ring.y, ring.z);
        if (p.x < 70 || p.x > g.W - 70 || p.y < 110 || p.y > g.H - 190) {
          var ax = clamp(p.x, 56, g.W - 56), ay = clamp(p.y, 120, g.H - 210);
          ctx.save(); ctx.translate(ax, ay);
          ctx.rotate(Math.atan2(p.y - ay, p.x - ax));
          ctx.beginPath(); ctx.moveTo(20, 0); ctx.lineTo(-12, -13); ctx.lineTo(-6, 0); ctx.lineTo(-12, 13);
          ctx.closePath(); ctx.fillStyle = "#ffb84d"; ctx.fill(); ctx.restore();
        }
      }
    }

    if (g.message && g.time < g.messageUntil) {
      var fade = clamp((g.messageUntil - g.time) / 0.5, 0, 1);
      ctx.save(); ctx.globalAlpha = fade; ctx.textAlign = "center";
      ctx.font = "900 40px system-ui, sans-serif";
      ctx.lineWidth = 7; ctx.strokeStyle = "rgba(13,34,40,.75)";
      ctx.strokeText(g.message, g.W / 2, 150);
      ctx.fillStyle = "#ffd166"; ctx.fillText(g.message, g.W / 2, 150);
      ctx.restore();
    }
    if (g.speed < 60 && g.alt > 4 && g.state === "flying") {
      ctx.textAlign = "center"; ctx.font = "900 30px system-ui, sans-serif";
      ctx.fillStyle = Math.sin(g.time * 10) > 0 ? "#ff6b5a" : "#ffd166";
      ctx.fillText("⚠ STALL — nose down, add throttle", g.W / 2, 196);
    }
    ctx.textAlign = "right"; ctx.fillStyle = "rgba(255,246,224,.75)";
    ctx.font = "600 14px system-ui, sans-serif";
    ctx.fillText("←→ bank · ↑↓ climb/dive · Shift/Ctrl throttle · mouse steers · C camera · M mute", g.W - 18, g.H - 208);
  }

  function bar(ctx, x, y, w, label, frac, color) {
    ctx.textAlign = "left"; ctx.fillStyle = "rgba(255,246,224,.9)";
    ctx.font = "800 13px system-ui, sans-serif"; ctx.fillText(label, x, y - 5);
    roundRect(ctx, x, y, w, 13, 6); ctx.fillStyle = "rgba(13,34,40,.72)"; ctx.fill();
    roundRect(ctx, x, y, w * clamp(frac, 0, 1), 13, 6); ctx.fillStyle = color; ctx.fill();
  }

  function card(ctx, g, title, lines, footer, accent) {
    roundRect(ctx, g.W / 2 - 330, 128, 660, 150 + lines.length * 34, 22);
    ctx.fillStyle = "rgba(12,32,38,.9)"; ctx.fill();
    ctx.strokeStyle = accent || "rgba(255,209,102,.7)"; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffd166"; ctx.font = "900 44px system-ui, sans-serif";
    ctx.fillText(title, g.W / 2, 192);
    ctx.fillStyle = "#fff6e0"; ctx.font = "600 21px system-ui, sans-serif";
    lines.forEach(function (line, i) { ctx.fillText(line, g.W / 2, 240 + i * 34); });
    ctx.fillStyle = "#8fe3d4"; ctx.font = "800 20px system-ui, sans-serif";
    ctx.fillText(footer, g.W / 2, 262 + lines.length * 34);
  }

  function drawTitle(ctx, g) {
    /* translucent dawn panel over the live scene */
    var grad = ctx.createLinearGradient(0, 0, g.W * 0.72, 0);
    grad.addColorStop(0, "rgba(10,34,42,.88)"); grad.addColorStop(1, "rgba(10,34,42,0)");
    ctx.fillStyle = grad; ctx.fillRect(0, 0, g.W * 0.72, g.H);
    ctx.textAlign = "left";
    ctx.fillStyle = "#ffd166"; ctx.font = "800 19px system-ui, sans-serif";
    ctx.fillText("✦  THE LANTERN POST OF THE ARCHIPELAGO", 56, 92);
    ctx.fillStyle = "#fff6e0"; ctx.font = "900 74px Georgia, serif";
    ctx.fillText("Saffron Sky", 52, 168);
    ctx.fillText("Courier", 52, 244);
    ctx.font = "600 21px system-ui, sans-serif"; ctx.fillStyle = "rgba(255,246,224,.94)";
    var lines = [
      "Fly the orange post plane through every lantern ring,",
      "mind your fuel and the crosswind, then grease the",
      "landing on island runway 09. Three sorties: dawn,",
      "river, and a dusk final with the lamps lit."
    ];
    lines.forEach(function (line, i) { ctx.fillText(line, 56, 292 + i * 30); });
    ctx.font = "700 19px system-ui, sans-serif"; ctx.fillStyle = "#8fe3d4";
    var keys = [
      "← →  or A / D — bank and turn        ↑ ↓ — climb and dive",
      "Shift / Ctrl — throttle      mouse — steer, wheel — throttle",
      "C — chase / cockpit camera      P — pause      M — mute"
    ];
    keys.forEach(function (line, i) { ctx.fillText(line, 56, 452 + i * 30); });
    var pulse = 0.75 + Math.sin(g.time * 3.4) * 0.25;
    roundRect(ctx, 56, 566, 330, 58, 16);
    ctx.fillStyle = "rgba(255,138,61," + pulse + ")"; ctx.fill();
    ctx.fillStyle = "#2a1608"; ctx.font = "900 24px system-ui, sans-serif"; ctx.textAlign = "center";
    ctx.fillText("▶  TAKE OFF  (Enter)", 221, 604);
    ctx.textAlign = "left"; ctx.fillStyle = "rgba(255,246,224,.8)"; ctx.font = "600 16px system-ui, sans-serif";
    ctx.fillText("Best score " + g.best + "   ·   sound on for the engine", 56, 662);
  }

  function drawEnd(ctx, g) {
    ctx.fillStyle = "rgba(8,24,30,.45)"; ctx.fillRect(0, 0, g.W, g.H);
    if (g.state === "landed") {
      card(ctx, g, g.missionIndex >= 2 ? "🏮 All lanterns delivered!" : "🛬 Smooth landing, courier",
        [
          g.course.mission.name + " complete",
          "Rings " + g.ringsFlown + " / " + g.course.rings.length +
            "   ·   landing bonus " + g.landingBonus,
          "Fuel left " + Math.round(g.fuel) + "%   ·   hull " + Math.round(g.hull) + "%",
          "Score " + g.score + "   ·   best " + g.best
        ],
        g.missionIndex >= 2 ? "Enter — fly the whole post again" : "Enter — next sortie",
        "#51e07a");
    } else if (g.state === "crashed") {
      card(ctx, g, "💥 The post goes down",
        [
          g.crashReason,
          "Rings " + g.ringsFlown + " / " + g.course.rings.length + " on " + g.course.mission.name,
          "Score " + g.score + "   ·   best " + g.best
        ],
        "Enter — try this sortie again", "#ff6b5a");
    } else if (g.state === "paused") {
      card(ctx, g, "⏸ Paused over the archipelago",
        ["The lanterns will wait. The wind will not."],
        "P or Enter — keep flying");
    }
  }

  return { drawHud: drawHud, drawTitle: drawTitle, drawEnd: drawEnd };
})();
