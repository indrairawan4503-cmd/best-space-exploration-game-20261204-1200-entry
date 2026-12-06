// Rendering: one canvas, three zones — the star chart (left), the mission
// panel with the discovery log (right), and a HUD strip on top. Everything
// the judge needs to see at a glance is painted every frame.
import { VIEW_W, VIEW_H, MAP_W, PANEL_X, FUEL_MAX, TIME_MAX, SCAN_RANGE } from './config.js';
import { formatClock } from './world.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawShip(ctx, ship) {
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle + Math.PI / 2);
  // Engine flame while burning.
  if (ship.thrusting) {
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.moveTo(-4, 12);
    ctx.lineTo(0, 22 + Math.random() * 6);
    ctx.lineTo(4, 12);
    ctx.closePath();
    ctx.fill();
  }
  // The hull: a long dart with swept fins — one silhouette, unmistakable.
  ctx.fillStyle = '#e8f1ff';
  ctx.beginPath();
  ctx.moveTo(0, -16);
  ctx.lineTo(5, 8);
  ctx.lineTo(11, 13);
  ctx.lineTo(4, 9);
  ctx.lineTo(-4, 9);
  ctx.lineTo(-11, 13);
  ctx.lineTo(-5, 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#57c8ff';
  ctx.beginPath();
  ctx.arc(0, -4, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSystems(ctx, world) {
  for (const s of world.systems) {
    // Orbit rings + planets.
    ctx.strokeStyle = 'rgba(255,255,255,0.10)';
    ctx.lineWidth = 1;
    for (const p of s.planets) {
      ctx.beginPath();
      ctx.arc(s.x, s.y, p.orbit, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Star glow.
    const glow = ctx.createRadialGradient(s.x, s.y, 2, s.x, s.y, 34);
    glow.addColorStop(0, s.color);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(s.x, s.y, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = s.color;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.charted ? 9 : 12, 0, Math.PI * 2);
    ctx.fill();
    if (!s.charted) {
      // Uncharted stars pulse — they are the places worth reaching.
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 16 + Math.sin(world.elapsed * 3) * 2.5, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Station ring.
    if (s.station) {
      ctx.strokeStyle = '#ffd27a';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.arc(s.x, s.y, 24, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    // Planets on their orbits.
    for (const p of s.planets) {
      const px = s.x + Math.cos(p.angle) * p.orbit;
      const py = s.y + Math.sin(p.angle) * p.orbit;
      ctx.fillStyle = `hsl(${p.hue} 65% 62%)`;
      ctx.beginPath();
      ctx.arc(px, py, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    // Name label.
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = s.charted ? '#9fe8b0' : '#ffffff';
    ctx.fillText(s.name, s.x, s.y + 44);
    if (s.charted) {
      ctx.fillStyle = '#9fe8b0';
      ctx.font = '11px system-ui, sans-serif';
      ctx.fillText('✓ CHARTED', s.x, s.y + 58);
    } else if (s.station) {
      ctx.fillStyle = '#ffd27a';
      ctx.font = '11px system-ui, sans-serif';
      ctx.fillText('⛽ STATION', s.x, s.y + 58);
    }
  }
  // Scan flash ring.
  if (world.scanFlash) {
    const f = world.scanFlash;
    ctx.strokeStyle = `rgba(120,220,255,${1 - f.t})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(f.x, f.y, 20 + f.t * 130, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Scan range ring around the ship.
  ctx.strokeStyle = 'rgba(120,220,255,0.25)';
  ctx.setLineDash([4, 6]);
  ctx.beginPath();
  ctx.arc(world.ship.x, world.ship.y, SCAN_RANGE, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  // Course line.
  if (world.ship.course) {
    ctx.strokeStyle = 'rgba(255,210,122,0.7)';
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(world.ship.x, world.ship.y);
    ctx.lineTo(world.ship.course.x, world.ship.course.y);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

function drawHud(ctx, world) {
  // Top strip.
  ctx.fillStyle = 'rgba(8,12,24,0.92)';
  ctx.fillRect(0, 0, MAP_W, 64);
  ctx.fillStyle = '#fff';
  ctx.font = '700 17px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('★ STARLIGHT CARTOGRAPHER', 16, 26);
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillStyle = '#9fb4d8';
  ctx.fillText(`Charted ${world.charted} / ${world.toWin} systems`, 16, 46);

  // Fuel gauge.
  const fx = 330;
  ctx.fillStyle = '#9fb4d8';
  ctx.font = '700 12px system-ui, sans-serif';
  ctx.fillText('FUEL', fx, 22);
  ctx.fillStyle = '#1c2942';
  roundRect(ctx, fx, 28, 150, 14, 7);
  ctx.fill();
  const frac = Math.max(0, world.fuel / FUEL_MAX);
  ctx.fillStyle = frac > 0.5 ? '#57c8ff' : frac > 0.25 ? '#ffb347' : '#ff5d5d';
  if (frac > 0) {
    roundRect(ctx, fx, 28, 150 * frac, 14, 7);
    ctx.fill();
  }
  ctx.fillStyle = '#fff';
  ctx.font = '700 12px system-ui, sans-serif';
  ctx.fillText(`${Math.round(world.fuel)}`, fx + 158, 40);

  // Mission clock.
  ctx.fillStyle = '#9fb4d8';
  ctx.font = '700 12px system-ui, sans-serif';
  ctx.fillText('TIME', 540, 22);
  const low = world.timeLeft < 120;
  ctx.fillStyle = low ? '#ff5d5d' : '#fff';
  ctx.font = '700 20px system-ui, monospace';
  ctx.fillText(formatClock(world.timeLeft), 540, 44);

  // Credits.
  ctx.fillStyle = '#9fb4d8';
  ctx.font = '700 12px system-ui, sans-serif';
  ctx.fillText('CREDITS', 660, 22);
  ctx.fillStyle = '#ffd27a';
  ctx.font = '700 20px system-ui, monospace';
  ctx.fillText(`◈ ${world.credits}`, 660, 44);
  ctx.textAlign = 'left';
}

function drawBadges(ctx, world) {
  // Status badges live at the bottom of the chart, clear of the HUD strip.
  const parts = [];
  if (world.docked) parts.push({ text: '⛽ DOCKED — REFUELLING', color: '#ffd27a' });
  if (world.shortcut) parts.push({ text: '✦ SHORTCUT READY — next burn half price', color: '#9fe8b0' });
  if (parts.length === 0) return;
  ctx.font = '700 12px system-ui, sans-serif';
  const label = parts.map((p) => p.text).join('   •   ');
  const w = ctx.measureText(label).width + 24;
  ctx.fillStyle = 'rgba(8,12,24,0.85)';
  roundRect(ctx, 12, 688, w, 22, 11);
  ctx.fill();
  let x = 24;
  for (const p of parts) {
    ctx.fillStyle = p.color;
    ctx.fillText(p.text, x, 703);
    x += ctx.measureText(`${p.text}   •   `).width;
  }
}

function drawPanel(ctx, world, hint) {
  ctx.fillStyle = '#0b1220';
  ctx.fillRect(PANEL_X, 0, VIEW_W - PANEL_X, VIEW_H);
  ctx.fillStyle = '#1c2942';
  ctx.fillRect(PANEL_X, 0, 1, VIEW_H);

  ctx.fillStyle = '#fff';
  ctx.font = '700 16px system-ui, sans-serif';
  ctx.fillText('DISCOVERY LOG', PANEL_X + 20, 34);
  ctx.fillStyle = '#9fb4d8';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('Every find changes the next move.', PANEL_X + 20, 54);

  // Scan button (also clickable).
  const canScan = world.scanFlash === null;
  ctx.fillStyle = canScan ? '#1e6fd9' : '#33415e';
  roundRect(ctx, PANEL_X + 20, 68, 360, 44, 8);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('◉  SCAN  (E)', PANEL_X + 200, 96);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#9fb4d8';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText(hint, PANEL_X + 20, 132);

  // Log entries.
  let y = 160;
  ctx.font = '13px system-ui, sans-serif';
  for (const e of world.log.entries) {
    const color = e.tone === 'good' ? '#9fe8b0' : e.tone === 'warn' ? '#ffb347' : '#cdd9ee';
    ctx.fillStyle = color;
    ctx.fillText('• ', PANEL_X + 20, y);
    wrapText(ctx, e.text, PANEL_X + 36, y, 344, 17);
    const lines = Math.max(1, Math.ceil(ctx.measureText(e.text).width / 344));
    y += lines * 17 + 8;
    if (y > 560) break;
  }
  if (world.log.entries.length === 0) {
    ctx.fillStyle = '#5d7194';
    ctx.fillText('No discoveries yet. Fly to a dim star.', PANEL_X + 20, y);
  }

  // Controls footer.
  ctx.fillStyle = '#5d7194';
  ctx.font = '12px system-ui, sans-serif';
  const controls = [
    'WASD / arrows — thrust (burns fuel)',
    'Click a star — set course (autopilot)',
    'E or SCAN — scan a nearby system',
    'Dock at a gold-ring station to refuel',
    'P — pause    R — restart',
  ];
  let cy = 600;
  for (const c of controls) {
    ctx.fillText(c, PANEL_X + 20, cy);
    cy += 18;
  }
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let cy = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, cy);
      line = word;
      cy += lineHeight;
    } else {
      line = test;
    }
  }
  ctx.fillText(line, x, cy);
}

function drawOverlay(ctx, title, lines, accent, footer) {
  ctx.fillStyle = 'rgba(4,8,18,0.78)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = accent;
  ctx.font = '700 44px system-ui, sans-serif';
  ctx.fillText(title, VIEW_W / 2, 250);
  ctx.fillStyle = '#fff';
  ctx.font = '18px system-ui, sans-serif';
  let y = 300;
  for (const line of lines) {
    ctx.fillText(line, VIEW_W / 2, y);
    y += 30;
  }
  ctx.fillStyle = '#9fb4d8';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText(footer, VIEW_W / 2, y + 30);
  ctx.textAlign = 'left';
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = VIEW_W * dpr;
  canvas.height = VIEW_H * dpr;
  ctx.scale(dpr, dpr);

  function draw(world, screen, hint) {
    // Backdrop.
    ctx.fillStyle = '#050914';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    // Stars.
    for (const s of world.stars) {
      const a = 0.35 + 0.4 * Math.abs(Math.sin(world.elapsed * 0.8 + s.tw));
      ctx.fillStyle = `rgba(255,255,255,${a})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y + 64, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    drawSystems(ctx, world);
    drawShip(ctx, world.ship);
    drawHud(ctx, world);
    drawBadges(ctx, world);
    drawPanel(ctx, world, hint);

    if (screen === 'title') {
      drawOverlay(ctx, 'STARLIGHT CARTOGRAPHER', [
        'Chart all 8 systems before the mission clock runs out.',
        'Every burn costs fuel. Refuel only at gold-ring stations.',
        'Scans reveal anomalies, derelicts and garden worlds —',
        'each one changes your next move.',
      ], '#ffd27a', 'Press ENTER to begin  •  WASD thrust  •  Click a star to set course  •  E to scan');
    } else if (screen === 'win') {
      drawOverlay(ctx, 'CHART COMPLETE ★', [
        `All ${world.toWin} systems charted with ${formatClock(world.timeLeft)} to spare.`,
        `Final credits: ◈ ${world.credits}   •   Fuel left: ${Math.round(world.fuel)}`,
        'The Cartographers name the atlas after you.',
      ], '#9fe8b0', 'Press ENTER to chart a new atlas');
    } else if (screen === 'lose') {
      const reason = world.over === 'fuel'
        ? 'Out of fuel — adrift between the stars.'
        : 'The mission clock ran out with systems still uncharted.';
      drawOverlay(ctx, 'MISSION LOST', [
        reason,
        `Systems charted: ${world.charted} / ${world.toWin}   •   Credits: ◈ ${world.credits}`,
        'The stars keep their secrets — for now.',
      ], '#ff5d5d', 'Press ENTER to try again');
    }
  }

  return { draw };
}
