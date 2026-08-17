import { DEFS, offerSub, offerTitle, sizeOf } from "./data";
import { ARENA, PLAYER, canPlace, findMergeTarget, isUnlocked } from "./game";
import type { GameState, Item } from "./types";

export interface Layout {
  scale: number;
  ox: number;
  oy: number;
  arena: { x: number; y: number; w: number; h: number };
  grid: { x: number; y: number; cell: number };
  offers: { x: number; y: number; w: number; h: number }[];
  fight: { x: number; y: number; w: number; h: number };
  scrap: { x: number; y: number; w: number; h: number };
  cancel: { x: number; y: number; w: number; h: number };
  hud: { x: number; y: number; w: number; h: number };
}

const VW = 390;
const VH = 780;

export function computeLayout(cw: number, ch: number): Layout {
  const scale = Math.min(cw / VW, ch / VH);
  const ox = (cw - VW * scale) / 2;
  const oy = (ch - VH * scale) / 2;
  const offerW = 112;
  const offerH = 92;
  const gap = 8;
  const ox0 = (VW - (offerW * 3 + gap * 2)) / 2;
  const offers = [0, 1, 2].map((i) => ({
    x: ox0 + i * (offerW + gap),
    y: 628,
    w: offerW,
    h: offerH,
  }));
  return {
    scale,
    ox,
    oy,
    arena: { x: 0, y: 64, w: VW, h: VH - 64 },
    grid: { x: 16, y: 92, cell: 52 },
    offers,
    fight: { x: 210, y: 728, w: 164, h: 40 },
    scrap: { x: 16, y: 728, w: 86, h: 40 },
    cancel: { x: 110, y: 728, w: 86, h: 40 },
    hud: { x: 12, y: 10, w: 366, h: 46 },
  };
}

export function screenToView(l: Layout, sx: number, sy: number) {
  return { x: (sx - l.ox) / l.scale, y: (sy - l.oy) / l.scale };
}

function rrect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

export function gridOrigin(s: GameState, l: Layout) {
  const cell = Math.min(l.grid.cell, Math.floor(358 / Math.max(s.gridW, s.gridH)));
  const gw = s.gridW * cell;
  return { gx: (VW - gw) / 2, gy: l.grid.y, cell };
}

function isBagOpen(s: GameState) {
  return s.phase === "pick" || s.phase === "place" || s.phase === "prepare";
}

function drawGlyph(ctx: CanvasRenderingContext2D, kind: Item["kind"], cx: number, cy: number, s: number) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = "#fff";
  ctx.fillStyle = "#fff";
  ctx.lineWidth = Math.max(1.6, s * 0.08);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  if (kind === "pistol") {
    ctx.fillRect(-s * 0.28, -s * 0.08, s * 0.5, s * 0.16);
    ctx.fillRect(s * 0.08, s * 0.04, s * 0.1, s * 0.22);
  } else if (kind === "smg") {
    ctx.fillRect(-s * 0.36, -s * 0.07, s * 0.7, s * 0.14);
    ctx.fillRect(-s * 0.04, s * 0.04, s * 0.1, s * 0.22);
    ctx.fillRect(-s * 0.28, s * 0.08, s * 0.18, s * 0.06);
  } else if (kind === "shotgun") {
    ctx.fillRect(-s * 0.38, -s * 0.1, s * 0.76, s * 0.2);
    ctx.fillRect(s * 0.22, -s * 0.16, s * 0.12, s * 0.32);
  } else if (kind === "rifle") {
    ctx.fillRect(-s * 0.42, -s * 0.06, s * 0.84, s * 0.12);
    ctx.fillRect(-s * 0.08, s * 0.04, s * 0.08, s * 0.2);
    ctx.fillRect(s * 0.22, -s * 0.12, s * 0.16, s * 0.08);
  } else if (kind === "laser") {
    ctx.beginPath();
    ctx.moveTo(-s * 0.22, -s * 0.22);
    ctx.lineTo(s * 0.28, 0);
    ctx.lineTo(-s * 0.22, s * 0.22);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.22);
    ctx.lineTo(s * 0.18, -s * 0.08);
    ctx.lineTo(s * 0.18, s * 0.18);
    ctx.lineTo(-s * 0.18, s * 0.18);
    ctx.lineTo(-s * 0.18, -s * 0.08);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#2d6a4f";
    ctx.fillRect(-s * 0.04, -s * 0.04, s * 0.08, s * 0.16);
    ctx.fillRect(-s * 0.1, s * 0.02, s * 0.2, s * 0.07);
  }
  ctx.restore();
}

function drawItemBody(ctx: CanvasRenderingContext2D, it: Item, gx: number, gy: number, cell: number, sel = false) {
  const { w, h } = sizeOf(it.kind, it.rot);
  const d = DEFS[it.kind];
  const x = gx + it.x * cell + 3;
  const y = gy + it.y * cell + 3;
  const bw = w * cell - 6;
  const bh = h * cell - 6;
  ctx.fillStyle = d.color;
  rrect(ctx, x, y, bw, bh, 8);
  ctx.fill();
  ctx.strokeStyle = sel ? "#ffe066" : d.accent;
  ctx.lineWidth = sel ? 3 : 2;
  ctx.stroke();
  drawGlyph(ctx, it.kind, x + bw / 2, y + bh / 2 - 6, Math.min(bw, bh) * 0.7);
  ctx.fillStyle = "#fff";
  ctx.font = "bold 11px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(`Lv${it.level}`, x + bw / 2, y + bh - 11);
}

export function draw(ctx: CanvasRenderingContext2D, s: GameState, l: Layout) {
  ctx.setTransform(l.scale, 0, 0, l.scale, l.ox, l.oy);
  ctx.clearRect(-40, -40, VW + 80, VH + 80);
  ctx.fillStyle = "#0b0d10";
  ctx.fillRect(0, 0, VW, VH);
  drawHud(ctx, s, l);
  drawArena(ctx, s, l);
  if (isBagOpen(s)) drawBagModal(ctx, s, l);
  drawHint(ctx, s);
}

function drawHud(ctx: CanvasRenderingContext2D, s: GameState, l: Layout) {
  const { x, y, w } = l.hud;
  ctx.fillStyle = "rgba(12,16,22,0.72)";
  rrect(ctx, x, y, w, l.hud.h, 10);
  ctx.fill();
  ctx.fillStyle = "#e8edf2";
  ctx.font = "bold 15px sans-serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(`${s.wave}/${s.maxWave}`, x + 12, y + l.hud.h / 2);

  const ratio = s.playerHp / s.playerMaxHp;
  const bx = x + 86;
  const by = y + 16;
  const bw = 266;
  ctx.fillStyle = "#2a3038";
  rrect(ctx, bx, by, bw, 14, 7);
  ctx.fill();
  ctx.fillStyle = ratio > 0.35 ? "#2dc653" : "#e63946";
  rrect(ctx, bx, by, Math.max(0, bw * ratio), 14, 7);
  ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.font = "10px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(`${Math.ceil(s.playerHp)} / ${s.playerMaxHp}`, bx + bw / 2, by + 7);
}

function drawArena(ctx: CanvasRenderingContext2D, s: GameState, l: Layout) {
  const a = l.arena;
  ctx.save();
  ctx.translate(s.shake ? (Math.random() - 0.5) * s.shake : 0, s.shake ? (Math.random() - 0.5) * s.shake : 0);
  ctx.fillStyle = "#141a14";
  ctx.fillRect(a.x, a.y, a.w, a.h);

  const ax = (x: number) => a.x + (x / ARENA.w) * a.w;
  const ay = (y: number) => a.y + (y / ARENA.h) * a.h;

  ctx.fillStyle = "rgba(230,57,70,0.10)";
  ctx.fillRect(a.x, a.y, a.w, 36);
  ctx.fillStyle = "#8b95a5";
  ctx.font = "11px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("尸潮", a.x + a.w / 2, a.y + 20);

  ctx.fillStyle = "#4cc9f0";
  ctx.beginPath();
  ctx.arc(ax(PLAYER.x), ay(PLAYER.y), 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#90e0ef";
  ctx.lineWidth = 2;
  ctx.stroke();

  for (const z of s.zombies) {
    ctx.fillStyle = "#6a040f";
    ctx.beginPath();
    ctx.arc(ax(z.x), ay(z.y), 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#e5383b";
    ctx.stroke();
    ctx.fillStyle = "#222";
    ctx.fillRect(ax(z.x) - 10, ay(z.y) - 16, 20, 3);
    ctx.fillStyle = "#80ed99";
    ctx.fillRect(ax(z.x) - 10, ay(z.y) - 16, 20 * (z.hp / z.maxHp), 3);
  }
  for (const b of s.bullets) {
    const px = ax(b.x);
    const py = ay(b.y);
    ctx.fillStyle = b.color;
    ctx.shadowColor = b.color;
    ctx.shadowBlur = 10;
    if (b.kind === "shotgun") {
      ctx.beginPath();
      ctx.arc(px, py, 3.8, 0, Math.PI * 2);
      ctx.fill();
    } else if (b.kind === "smg") {
      ctx.fillRect(px - 3, py - 1.4, 7, 2.8);
    } else if (b.kind === "rifle") {
      ctx.fillRect(px - 6, py - 1.6, 13, 3.2);
    } else if (b.kind === "laser") {
      const ang = Math.atan2(b.vy, b.vx);
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(ang);
      ctx.globalAlpha = 0.95;
      ctx.fillRect(-22, -2.2, 44, 4.4);
      ctx.restore();
    } else {
      ctx.beginPath();
      ctx.arc(px, py, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.shadowBlur = 0;
  }
  for (const p of s.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.fillRect(ax(p.x), ay(p.y), p.size, p.size);
  }
  ctx.globalAlpha = 1;

  if (s.phase === "dead" || s.phase === "win") {
    ctx.fillStyle = "rgba(8,6,6,0.62)";
    ctx.fillRect(a.x, a.y, a.w, a.h);
    ctx.fillStyle = "#fff";
    ctx.font = "bold 28px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(s.phase === "win" ? "通关" : "阵亡", a.x + a.w / 2, a.y + a.h / 2 - 12);
    ctx.font = "14px sans-serif";
    ctx.fillStyle = "#ffb4a2";
    ctx.fillText("点击屏幕重新开始", a.x + a.w / 2, a.y + a.h / 2 + 22);
  } else if (s.phase === "battle") {
    ctx.fillStyle = "#cfd6df";
    ctx.font = "12px sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(`场上 ${s.zombies.length}  ·  未出 ${Math.max(0, s.toSpawn - s.spawned)}`, a.x + 12, a.y + 48);
  }
  ctx.restore();
}

function drawBagModal(ctx: CanvasRenderingContext2D, s: GameState, l: Layout) {
  ctx.fillStyle = "rgba(6, 8, 12, 0.78)";
  ctx.fillRect(0, 0, VW, VH);

  ctx.fillStyle = "#f4efe4";
  rrect(ctx, 10, 62, 370, 706, 16);
  ctx.fill();
  ctx.strokeStyle = "#cbb896";
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = "#3b2f20";
  ctx.font = "bold 18px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  const title =
    s.phase === "prepare" ? "整理背包" : s.picksLeft > 1 ? `选择装备  还剩 ${s.picksLeft} 次` : "选择装备";
  ctx.fillText(title, VW / 2, 74);

  const { gx, gy, cell } = gridOrigin(s, l);
  const gw = s.gridW * cell;
  const gh = s.gridH * cell;

  ctx.fillStyle = "#d9c8a3";
  rrect(ctx, gx - 10, gy - 10, gw + 20, gh + 20, 12);
  ctx.fill();

  for (let y = 0; y < s.gridH; y++) {
    for (let x = 0; x < s.gridW; x++) {
      const lock = !isUnlocked(s, x, y);
      ctx.fillStyle = lock ? "#b7aa90" : (x + y) % 2 === 0 ? "#fff6df" : "#f0e2c0";
      rrect(ctx, gx + x * cell + 2, gy + y * cell + 2, cell - 4, cell - 4, 7);
      ctx.fill();
      ctx.strokeStyle = lock ? "#9a8b6e" : "#d2b57a";
      ctx.lineWidth = 2;
      ctx.stroke();
      if (lock) {
        ctx.fillStyle = "#7a6b52";
        ctx.font = "11px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("锁", gx + x * cell + cell / 2, gy + y * cell + cell / 2);
      }
    }
  }

  for (const it of s.items) {
    if (s.drag && it.id === s.drag.itemId) continue;
    drawItemBody(ctx, it, gx, gy, cell, it.id === s.selectedId);
  }

  if (s.phase === "place" && s.selectedOffer?.type === "equip" && s.hoverCell) {
    const kind = s.selectedOffer.kind;
    const merge = findMergeTarget(s, kind, 1, s.hoverCell.x, s.hoverCell.y, s.previewRot);
    const ok = !!merge || canPlace(s, kind, s.hoverCell.x, s.hoverCell.y, s.previewRot);
    ctx.globalAlpha = 0.6;
    drawItemBody(ctx, { id: -1, kind, level: 1, x: s.hoverCell.x, y: s.hoverCell.y, rot: s.previewRot }, gx, gy, cell);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = ok ? "#2d6a4f" : "#c1121f";
    ctx.lineWidth = 3;
    const { w, h } = sizeOf(kind, s.previewRot);
    ctx.strokeRect(gx + s.hoverCell.x * cell + 2, gy + s.hoverCell.y * cell + 2, w * cell - 4, h * cell - 4);
  }

  if (s.drag && s.hoverCell) {
    const it = s.items.find((x) => x.id === s.drag!.itemId);
    if (it) {
      const nx = s.hoverCell.x - s.drag.ox;
      const ny = s.hoverCell.y - s.drag.oy;
      ctx.globalAlpha = 0.6;
      drawItemBody(ctx, { ...it, x: nx, y: ny }, gx, gy, cell, true);
      ctx.globalAlpha = 1;
    }
  }

  if (s.phase === "pick" || s.phase === "place") {
    s.offers.forEach((o, i) => {
      const box = l.offers[i];
      const sel = s.selectedOffer === o;
      ctx.fillStyle = sel ? "#fff1c9" : "#fffaf0";
      rrect(ctx, box.x, box.y, box.w, box.h, 12);
      ctx.fill();
      ctx.strokeStyle = sel ? "#c9a227" : "#d4c09a";
      ctx.lineWidth = sel ? 3 : 2;
      ctx.stroke();
      if (o.type === "equip") ctx.fillStyle = DEFS[o.kind].color;
      else ctx.fillStyle = o.type === "expand" ? "#457b9d" : o.type === "heal" ? "#2d6a4f" : "#6c63ff";
      rrect(ctx, box.x + 10, box.y + 12, 28, 28, 7);
      ctx.fill();
      if (o.type === "equip") drawGlyph(ctx, o.kind, box.x + 24, box.y + 26, 20);
      ctx.fillStyle = "#3b2f20";
      ctx.font = "bold 13px sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillText(offerTitle(o), box.x + 44, box.y + 12);
      ctx.fillStyle = "#7a6b52";
      ctx.font = "11px sans-serif";
      ctx.fillText(offerSub(o), box.x + 10, box.y + 56);
    });
  }

  ctx.fillStyle = s.selectedId ? "#8b3a3a" : "#cbb896";
  rrect(ctx, l.scrap.x, l.scrap.y, l.scrap.w, l.scrap.h, 10);
  ctx.fill();
  ctx.fillStyle = s.selectedId ? "#fff" : "#6b5b43";
  ctx.font = "13px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("拆掉", l.scrap.x + l.scrap.w / 2, l.scrap.y + l.scrap.h / 2);

  if (s.phase === "place") {
    ctx.fillStyle = "#8a6d3b";
    rrect(ctx, l.cancel.x, l.cancel.y, l.cancel.w, l.cancel.h, 10);
    ctx.fill();
    ctx.fillStyle = "#fff8e7";
    ctx.fillText("取消", l.cancel.x + l.cancel.w / 2, l.cancel.y + l.cancel.h / 2);
  }

  if (s.phase === "prepare") {
    ctx.fillStyle = "#2d6a4f";
    rrect(ctx, l.fight.x, l.fight.y, l.fight.w, l.fight.h, 10);
    ctx.fill();
    ctx.fillStyle = "#d8f3dc";
    ctx.font = "bold 16px sans-serif";
    ctx.fillText("开战", l.fight.x + l.fight.w / 2, l.fight.y + l.fight.h / 2);
  }
}

function drawHint(ctx: CanvasRenderingContext2D, s: GameState) {
  if (s.messageT <= 0) return;
  ctx.globalAlpha = Math.min(1, s.messageT);
  ctx.fillStyle = isBagOpen(s) ? "#3b2f20" : "#e8edf2";
  ctx.font = "13px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(s.message, VW / 2, isBagOpen(s) ? 58 : 50);
  ctx.globalAlpha = 1;
}

export function hitOffer(l: Layout, x: number, y: number) {
  return l.offers.findIndex((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
}

export function hitCell(s: GameState, l: Layout, x: number, y: number) {
  const { gx, gy, cell } = gridOrigin(s, l);
  const gw = s.gridW * cell;
  const gh = s.gridH * cell;
  if (x < gx || y < gy || x >= gx + gw || y >= gy + gh) return null;
  return { x: Math.floor((x - gx) / cell), y: Math.floor((y - gy) / cell) };
}

export function hitBox(b: { x: number; y: number; w: number; h: number }, x: number, y: number) {
  return x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
}
