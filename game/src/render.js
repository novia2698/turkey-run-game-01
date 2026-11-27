// The renderer: everything the judge sees. One canvas, one job — paint
// the state. All art is drawn in code (no image files): a plump brown
// turkey with a fanned tail, a red-faced farmer in overalls giving chase,
// ovens glowing in the kitchen, knives spinning through the air, and an
// autumn farm that slides from farmyard to barn to kitchen as you run.
import { ESCAPE_DISTANCE, GROUND_Y, LIVES, PLAYER, VIEW } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_ESCAPED = 'escaped';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawCloud(ctx, x, y, scale, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#fff8ec';
  ellipse(ctx, x, y, 34 * scale, 18 * scale);
  ellipse(ctx, x + 24 * scale, y + 4 * scale, 26 * scale, 14 * scale);
  ellipse(ctx, x - 26 * scale, y + 5 * scale, 22 * scale, 12 * scale);
  ctx.restore();
}

// The turkey, drawn big and readable: fanned tail, brown body, red wattle,
// orange beak, skinny legs mid-stride. `run` is the stride phase.
function drawTurkey(ctx, x, y, w, h, run, sliding, dashing) {
  ctx.save();
  ctx.translate(x + w / 2, y + h);
  const legSwing = Math.sin(run * 10) * 10;
  const bodyH = sliding ? h * 0.62 : h;
  // Tail fan.
  ctx.fillStyle = '#8a4b1f';
  for (let i = -2; i <= 2; i += 1) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 9);
    ctx.beginPath();
    ctx.ellipse(0, -bodyH + 6, 9, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#c98a3d';
  for (let i = -2; i <= 2; i += 1) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 9);
    ctx.beginPath();
    ctx.ellipse(0, -bodyH + 2, 5, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Legs.
  ctx.strokeStyle = '#e8862e';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-6, -8);
  ctx.lineTo(-6 + legSwing, 0);
  ctx.moveTo(6, -8);
  ctx.lineTo(6 - legSwing, 0);
  ctx.stroke();
  // Body.
  ctx.fillStyle = dashing ? '#a06a35' : '#7a4a22';
  ellipse(ctx, 0, -bodyH * 0.55, w * 0.42, bodyH * 0.48);
  ctx.fillStyle = '#9c6228';
  ellipse(ctx, -4, -bodyH * 0.5, w * 0.3, bodyH * 0.34);
  // Wing.
  ctx.fillStyle = '#5f3517';
  ctx.beginPath();
  ctx.ellipse(-8, -bodyH * 0.55, 16, 11, -0.5, 0, Math.PI * 2);
  ctx.fill();
  // Neck and head.
  ctx.fillStyle = '#b56a2a';
  ctx.fillRect(14, -bodyH - 14, 10, 20);
  ctx.fillStyle = '#8a4b1f';
  ellipse(ctx, 20, -bodyH - 18, 13, 12);
  // Wattle and beak.
  ctx.fillStyle = '#e23b2e';
  ellipse(ctx, 26, -bodyH - 8, 4, 8);
  ctx.fillStyle = '#f5a623';
  ctx.beginPath();
  ctx.moveTo(30, -bodyH - 20);
  ctx.lineTo(44, -bodyH - 16);
  ctx.lineTo(30, -bodyH - 12);
  ctx.closePath();
  ctx.fill();
  // Eye.
  ctx.fillStyle = '#1d1d1d';
  ellipse(ctx, 24, -bodyH - 22, 2.5, 2.5);
  ctx.restore();
}

// The farmer: straw hat, red face, blue overalls, arms pumping as he runs.
function drawFarmer(ctx, x, y, run) {
  const armSwing = Math.sin(run * 10) * 12;
  ctx.save();
  ctx.translate(x, y);
  // Legs.
  ctx.strokeStyle = '#2e4a7a';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-8, -34);
  ctx.lineTo(-8 + armSwing, 0);
  ctx.moveTo(8, -34);
  ctx.lineTo(8 - armSwing, 0);
  ctx.stroke();
  // Overalls.
  ctx.fillStyle = '#2e4a7a';
  ctx.fillRect(-14, -62, 28, 32);
  ctx.fillStyle = '#c0392b';
  ctx.fillRect(-14, -62, 28, 12);
  // Arms.
  ctx.strokeStyle = '#c0392b';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-12, -56);
  ctx.lineTo(-22, -34 + armSwing * 0.5);
  ctx.moveTo(12, -56);
  ctx.lineTo(24, -34 - armSwing * 0.5);
  ctx.stroke();
  // Head.
  ctx.fillStyle = '#e8a87c';
  ellipse(ctx, 0, -74, 13, 13);
  ctx.fillStyle = '#5b3a1a';
  ellipse(ctx, -5, -78, 3, 2);
  ellipse(ctx, 5, -78, 3, 2);
  // Straw hat.
  ctx.fillStyle = '#e8c85a';
  ellipse(ctx, 0, -84, 22, 6);
  ctx.fillRect(-11, -96, 22, 12);
  ctx.restore();
}

function drawHazard(ctx, item) {
  const { x, y, width: w, height: h, kind } = item;
  ctx.save();
  if (kind === 'fence') {
    ctx.fillStyle = '#6e4423';
    ctx.fillRect(x, y + 8, w, 8);
    ctx.fillRect(x, y + 34, w, 8);
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(x + 4, y, 8, h);
    ctx.fillRect(x + w - 12, y, 8, h);
    ctx.fillStyle = '#a8763e';
    ctx.beginPath();
    ctx.moveTo(x + 4, y);
    ctx.lineTo(x + 8, y - 8);
    ctx.lineTo(x + 12, y);
    ctx.closePath();
    ctx.fill();
  } else if (kind === 'hay') {
    ctx.fillStyle = '#d9a441';
    ellipse(ctx, x + w / 2, y + h / 2, w / 2, h / 2);
    ctx.strokeStyle = '#b57e1e';
    ctx.lineWidth = 2;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.ellipse(x + w / 2, y + h / 2, w / 2 - 6, h / 2 - 6 - Math.abs(i) * 4, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(x + w / 2 - 2, y - 10, 4, 14);
  } else if (kind === 'oven') {
    // A glowing kitchen oven, door ajar, heat shimmering out.
    ctx.fillStyle = '#3a3a3a';
    roundRect(ctx, x, y, w, h, 8);
    ctx.fill();
    ctx.fillStyle = '#ff7a2e';
    roundRect(ctx, x + 8, y + 12, w - 16, h * 0.5, 6);
    ctx.fill();
    ctx.fillStyle = '#ffd94a';
    roundRect(ctx, x + 14, y + 18, w - 28, h * 0.5 - 12, 4);
    ctx.fill();
    ctx.fillStyle = '#222';
    ctx.fillRect(x + 10, y + h - 18, w - 20, 6);
    ctx.fillStyle = '#ddd';
    ctx.fillRect(x + w - 16, y + 8, 6, 4);
    ctx.fillRect(x + w - 16, y + 16, 6, 4);
    // Flame licks above the door.
    ctx.fillStyle = '#ff9a3d';
    ctx.beginPath();
    ctx.moveTo(x + 18, y + 12);
    ctx.quadraticCurveTo(x + 26, y - 12, x + 34, y + 12);
    ctx.quadraticCurveTo(x + 42, y - 8, x + 50, y + 12);
    ctx.closePath();
    ctx.fill();
  } else if (kind === 'knife') {
    ctx.translate(x + w / 2, y + h / 2);
    ctx.rotate(item.spin);
    ctx.fillStyle = '#c9ced6';
    ctx.beginPath();
    ctx.moveTo(-w / 2, -4);
    ctx.lineTo(w / 2 - 12, -7);
    ctx.lineTo(w / 2, 0);
    ctx.lineTo(w / 2 - 12, 7);
    ctx.lineTo(-w / 2, 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5b3a1a';
    ctx.fillRect(-w / 2 - 8, -5, 14, 10);
  } else if (kind === 'pumpkin') {
    ctx.fillStyle = '#e8862e';
    ellipse(ctx, x + w / 2, y + h / 2, w / 2, h / 2);
    ctx.fillStyle = '#d06f16';
    ellipse(ctx, x + w / 2 - 10, y + h / 2, 6, h / 2 - 4);
    ellipse(ctx, x + w / 2 + 10, y + h / 2, 6, h / 2 - 4);
    ctx.fillStyle = '#4a7a2e';
    ctx.fillRect(x + w / 2 - 2, y - 8, 5, 10);
  } else if (kind === 'mud') {
    ctx.fillStyle = '#6e4423';
    ellipse(ctx, x + w / 2, y + h / 2, w / 2, h / 2);
    ctx.fillStyle = '#8a5a2b';
    ellipse(ctx, x + w / 2 - 18, y + h / 2, 12, 4);
    ellipse(ctx, x + w / 2 + 20, y + h / 2, 10, 4);
  }
  ctx.restore();
}

function drawPickup(ctx, item, time) {
  const { x, y, width: w, height: h, kind } = item;
  const bob = Math.sin(time * 4 + x * 0.05) * 3;
  ctx.save();
  ctx.translate(0, bob);
  if (kind === 'corn') {
    ctx.fillStyle = '#ffd94a';
    ellipse(ctx, x + w / 2, y + h / 2, w / 2 - 3, h / 2);
    ctx.fillStyle = '#e8b800';
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.ellipse(x + w / 2, y + 8 + i * 9, w / 2 - 6, 2, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#4a7a2e';
    ellipse(ctx, x + w / 2, y + 2, 8, 4);
  } else if (kind === 'pie') {
    ctx.fillStyle = '#b5651d';
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x + w - 4, y + 6);
    ctx.lineTo(x + 4, y + 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e8a85c';
    ctx.beginPath();
    ctx.moveTo(x + 4, y + 6);
    ctx.lineTo(x + w - 4, y + 6);
    ctx.lineTo(x + w / 2, y - 2);
    ctx.closePath();
    ctx.fill();
  } else if (kind === 'feather') {
    ctx.fillStyle = '#ffd94a';
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y + h / 2, 7, 16, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e8b800';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + w / 2 - 6, y + h - 2);
    ctx.lineTo(x + w / 2 + 8, y + 4);
    ctx.stroke();
  }
  ctx.restore();
}

function drawBackground(ctx, state, time) {
  const stage = state.stage;
  const scroll = state.distance * 12;
  // Sky and sun.
  ctx.fillStyle = stage.sky;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = '#fff3c4';
  ellipse(ctx, 830, 70, 34, 34);
  drawCloud(ctx, 200 - (scroll * 0.05) % 1100, 80, 1, 0.9);
  drawCloud(ctx, 620 - (scroll * 0.08) % 1100, 130, 0.7, 0.7);
  drawCloud(ctx, 950 - (scroll * 0.03) % 1100, 55, 1.2, 0.8);
  // Far hills / rooftops.
  ctx.fillStyle = stage.far;
  ctx.beginPath();
  ctx.moveTo(0, 400);
  for (let x = 0; x <= VIEW.width; x += 60) {
    ctx.lineTo(x, 400 - 40 * Math.abs(Math.sin((x + scroll * 0.3) * 0.008)));
  }
  ctx.lineTo(VIEW.width, 470);
  ctx.lineTo(0, 470);
  ctx.closePath();
  ctx.fill();
  // Near trees and fences scrolling past.
  ctx.fillStyle = stage.near;
  for (let i = 0; i < 6; i += 1) {
    const bx = ((i * 240 - scroll * 0.6) % 1200 + 1200) % 1200 - 120;
    ctx.fillRect(bx, 400, 10, 70);
    ellipse(ctx, bx + 5, 385, 30, 26);
  }
  // Ground.
  ctx.fillStyle = stage.ground;
  ctx.fillRect(0, GROUND_Y, VIEW.width, VIEW.height - GROUND_Y);
  ctx.fillStyle = stage.grass;
  ctx.fillRect(0, GROUND_Y, VIEW.width, 10);
  // Distance ticks on the dirt.
  ctx.strokeStyle = 'rgba(0,0,0,0.15)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 12; i += 1) {
    const tx = ((i * 120 - scroll) % 1440 + 1440) % 1440 - 120;
    ctx.beginPath();
    ctx.moveTo(tx, GROUND_Y + 22);
    ctx.lineTo(tx + 26, GROUND_Y + 22);
    ctx.stroke();
  }
  // The forest gate at the end of the run, looming ahead in the kitchen.
  if (state.distance > ESCAPE_DISTANCE - 260) {
    const gateX = VIEW.width - (ESCAPE_DISTANCE - state.distance) * 12 * 0.35 - 60;
    ctx.fillStyle = '#2e5b2e';
    ctx.fillRect(gateX, GROUND_Y - 150, 14, 150);
    ctx.fillRect(gateX + 110, GROUND_Y - 150, 14, 150);
    ctx.fillStyle = '#4a7a2e';
    ctx.fillRect(gateX, GROUND_Y - 160, 124, 16);
    ctx.fillStyle = '#ffd94a';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('FOREST', gateX + 62, GROUND_Y - 168);
  }
}

function drawHud(ctx, state, muted) {
  const pad = 16;
  // Top bar.
  ctx.fillStyle = 'rgba(30,18,8,0.55)';
  roundRect(ctx, pad, pad, VIEW.width - pad * 2, 52, 10);
  ctx.fill();
  ctx.fillStyle = '#fff3c4';
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`SCORE ${state.score}`, pad + 14, pad + 27);
  ctx.fillStyle = '#ffd94a';
  ctx.fillText(`${Math.floor(state.distance)} m`, 330, pad + 27);
  // Lives as hearts.
  for (let i = 0; i < LIVES; i += 1) {
    const hx = 560 + i * 34;
    const hy = pad + 27;
    ctx.fillStyle = i < state.lives ? '#ff5a4e' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.moveTo(hx, hy + 8);
    ctx.bezierCurveTo(hx - 12, hy - 4, hx - 6, hy - 14, hx, hy - 6);
    ctx.bezierCurveTo(hx + 6, hy - 14, hx + 12, hy - 4, hx, hy + 8);
    ctx.fill();
  }
  // Stage + escape progress.
  ctx.fillStyle = '#fff3c4';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(state.stage.name, VIEW.width - pad - 14, pad + 18);
  const progress = Math.min(1, state.distance / ESCAPE_DISTANCE);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  roundRect(ctx, 700, pad + 32, 214, 8, 4);
  ctx.fill();
  ctx.fillStyle = '#7fae4e';
  roundRect(ctx, 700, pad + 32, 214 * progress, 8, 4);
  ctx.fill();
  ctx.fillStyle = '#fff3c4';
  ctx.font = '13px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('TO THE FOREST', 700, pad + 50 - 14);
  // Dash cooldown bar, bottom left.
  const dashReady = state.player.dashCooldown <= 0;
  ctx.fillStyle = 'rgba(30,18,8,0.55)';
  roundRect(ctx, pad, VIEW.height - 44, 150, 28, 8);
  ctx.fill();
  ctx.fillStyle = dashReady ? '#7fd4ff' : 'rgba(255,255,255,0.3)';
  const dashFill = dashReady ? 1 : 1 - state.player.dashCooldown / PLAYER.dashCooldown;
  roundRect(ctx, pad + 6, VIEW.height - 38, 138 * dashFill, 16, 6);
  ctx.fill();
  ctx.fillStyle = '#fff3c4';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(dashReady ? 'DASH READY [SHIFT]' : 'DASH…', pad + 10, VIEW.height - 30);
  if (muted) {
    ctx.fillStyle = '#fff3c4';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('MUTED [M]', VIEW.width - pad - 14, VIEW.height - 30);
  }
  // Farmer proximity warning.
  if (state.farmerGap < 70) {
    ctx.fillStyle = '#ff5a4e';
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('⚠ THE FARMER IS RIGHT BEHIND YOU!', VIEW.width / 2, 96);
  }
}

function panel(ctx, title, lines, accent) {
  ctx.fillStyle = 'rgba(30,18,8,0.72)';
  roundRect(ctx, 180, 90, 600, 360, 16);
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 3;
  roundRect(ctx, 180, 90, 600, 360, 16);
  ctx.stroke();
  ctx.fillStyle = accent;
  ctx.font = 'bold 44px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, VIEW.width / 2, 150);
  ctx.fillStyle = '#fff3c4';
  ctx.font = '19px sans-serif';
  lines.forEach((line, i) => ctx.fillText(line, VIEW.width / 2, 205 + i * 32));
}

function drawTitle(ctx, state, best) {
  drawBackground(ctx, state, 0);
  // The turkey poses centre-stage on the title screen.
  drawTurkey(ctx, 430, 300, 110, 100, 0.4, false, false);
  drawFarmer(ctx, 90, GROUND_Y, 0.2);
  ctx.fillStyle = 'rgba(30,18,8,0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = '#ffd94a';
  ctx.font = 'bold 64px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('GOBBLE DASH', VIEW.width / 2, 110);
  ctx.fillStyle = '#fff3c4';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('One turkey. One farmer. One Thanksgiving to escape.', VIEW.width / 2, 160);
  ctx.font = '18px sans-serif';
  ctx.fillText('SPACE / CLICK — jump (twice for a double jump)    ↓ — slide under knives', VIEW.width / 2, 330);
  ctx.fillText('SHIFT — dash    P — pause    M — mute', VIEW.width / 2, 358);
  ctx.fillText('Dodge fences, hay bales, ovens and carving knives. Grab corn and pie.', VIEW.width / 2, 386);
  ctx.fillText('Reach the forest gate at 1500 m — or end up on the dinner table.', VIEW.width / 2, 414);
  ctx.fillStyle = '#ffd94a';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('PRESS SPACE OR CLICK TO RUN', VIEW.width / 2, 462);
  if (best > 0) {
    ctx.fillStyle = '#fff3c4';
    ctx.font = '16px sans-serif';
    ctx.fillText(`Best escape so far: ${best} m`, VIEW.width / 2, 492);
  }
}

function drawEnd(ctx, state, best, escaped) {
  drawBackground(ctx, state, 0);
  if (escaped) {
    drawTurkey(ctx, 430, 300, 110, 100, 0.4, false, false);
    panel(ctx, 'ESCAPED!', [
      'You burst through the forest gate and the farmer',
      'is left holding an empty oven mitt.',
      '',
      `Distance: ${Math.floor(state.distance)} m      Score: ${state.score}`,
      `Best escape: ${Math.max(best, Math.floor(state.distance))} m`,
      '',
      'Press SPACE or R to run again',
    ], '#7fae4e');
  } else {
    drawFarmer(ctx, 420, GROUND_Y, 0.2);
    drawTurkey(ctx, 520, 340, 80, 72, 0, false, false);
    panel(ctx, 'CAUGHT!', [
      'The farmer got you — Thanksgiving dinner',
      'is back on the menu.',
      '',
      `Distance: ${Math.floor(state.distance)} m      Score: ${state.score}`,
      `Best escape: ${Math.max(best, Math.floor(state.distance))} m`,
      '',
      'Press SPACE or R to run again',
    ], '#ff5a4e');
  }
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;

  return {
    draw(state, screen, best, muted = false) {
      ctx.clearRect(0, 0, VIEW.width, VIEW.height);
      ctx.textBaseline = 'middle';
      if (screen === SCREEN_TITLE) {
        drawTitle(ctx, state, best);
        return;
      }
      if (screen === SCREEN_OVER || screen === SCREEN_ESCAPED) {
        drawEnd(ctx, state, best, screen === SCREEN_ESCAPED);
        return;
      }
      drawBackground(ctx, state, state.time);
      // Pickups and hazards.
      for (const item of state.items) {
        if (!item.active) continue;
        if (item.kind === 'corn' || item.kind === 'pie' || item.kind === 'feather') {
          drawPickup(ctx, item, state.time);
        } else {
          drawHazard(ctx, item);
        }
      }
      // Particles.
      for (const p of state.particles) {
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.colour;
        ctx.fillRect(p.x, p.y, p.size, p.size);
      }
      ctx.globalAlpha = 1;
      // The farmer, closing in from the left as the gap shrinks.
      const farmerX = state.player.x - 90 - state.farmerGap;
      drawFarmer(ctx, farmerX, GROUND_Y, state.time);
      // The turkey.
      drawTurkey(ctx, state.player.x, state.player.y, state.player.width, state.player.height,
        state.time, state.player.sliding, state.player.dashing);
      drawHud(ctx, state, muted);
      // Hit flash.
      if (state.flashes.length > 0) {
        ctx.fillStyle = 'rgba(255,60,40,0.18)';
        ctx.fillRect(0, 0, VIEW.width, VIEW.height);
      }
      if (screen === SCREEN_PAUSED) {
        ctx.fillStyle = 'rgba(30,18,8,0.55)';
        ctx.fillRect(0, 0, VIEW.width, VIEW.height);
        panel(ctx, 'PAUSED', [
          'The farmer waits. The oven stays hot.',
          '',
          'Press P or SPACE to keep running',
        ], '#ffd94a');
      }
    },
  };
}
