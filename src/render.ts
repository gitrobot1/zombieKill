import { DEFS, MAX_STAGE, ZOMBIE_STYLE, offerSub, offerTitle, sizeOf, stageOf, unlockNote } from "./data";
import { talentCost } from "./economy";
import { getTrackedEvents } from "./analytics";
import { getConfig } from "./config";
import { ARENA, PLAYER, canPlace, currentBuildTags, findMergeTarget, isUnlocked, meta, selectedItemDetail, settlementValue } from "./game";
import {
  SHOP,
  TALENTS,
  ACHIEVEMENTS,
  MILESTONES,
  WEAPON_UNLOCKS,
  allQuestsDone,
  canClaimBonus,
  canClaimLogin,
  loginRewardAmount,
  offlineGold,
  milestoneAvailable,
  milestoneReward,
  shopCost,
} from "./meta";
import type { EquipKind, ZombieKind } from "./types";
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
  playBtn: { x: number; y: number; w: number; h: number };
  talentBtn: { x: number; y: number; w: number; h: number };
  questBtn: { x: number; y: number; w: number; h: number };
  setBtn: { x: number; y: number; w: number; h: number };
  loginBtn: { x: number; y: number; w: number; h: number };
  backBtn: { x: number; y: number; w: number; h: number };
  reviveBtn: { x: number; y: number; w: number; h: number };
  giveUpBtn: { x: number; y: number; w: number; h: number };
  rerollBtn: { x: number; y: number; w: number; h: number };
  doubleBtn: { x: number; y: number; w: number; h: number };
  clearDoubleBtn: { x: number; y: number; w: number; h: number };
  talentRows: { id: string; x: number; y: number; w: number; h: number }[];
  questRows: { i: number; x: number; y: number; w: number; h: number }[];
  bonusBtn: { x: number; y: number; w: number; h: number };
  dmgToggle: { x: number; y: number; w: number; h: number };
  tutorialResetBtn: { x: number; y: number; w: number; h: number };
  analyticsClearBtn: { x: number; y: number; w: number; h: number };
  faceBtn: { x: number; y: number; w: number; h: number };
  skipWaveBtn: { x: number; y: number; w: number; h: number };
  tutorialSkipBtn: { x: number; y: number; w: number; h: number };
  shopBtn: { x: number; y: number; w: number; h: number };
  codexBtn: { x: number; y: number; w: number; h: number };
  offlineBtn: { x: number; y: number; w: number; h: number };
  shopRows: { id: string; x: number; y: number; w: number; h: number }[];
  goalsBtn: { x: number; y: number; w: number; h: number };
  milestoneRows: { stage: number; x: number; y: number; w: number; h: number }[];
  achievementRows: { id: string; x: number; y: number; w: number; h: number }[];
  confirmBtn: { x: number; y: number; w: number; h: number };
  privacyBtn: { x: number; y: number; w: number; h: number };
  shareBtn: { x: number; y: number; w: number; h: number };
  loginPlatformBtn: { x: number; y: number; w: number; h: number };
  customerBtn: { x: number; y: number; w: number; h: number };
  updateBtn: { x: number; y: number; w: number; h: number };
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
    playBtn: { x: 55, y: 318, w: 280, h: 58 },
    talentBtn: { x: 55, y: 390, w: 132, h: 44 },
    questBtn: { x: 203, y: 390, w: 132, h: 44 },
    setBtn: { x: 55, y: 446, w: 132, h: 40 },
    loginBtn: { x: 203, y: 446, w: 132, h: 40 },
    backBtn: { x: 24, y: 98, w: 90, h: 36 },
    reviveBtn: { x: 55, y: 400, w: 280, h: 44 },
    giveUpBtn: { x: 55, y: 508, w: 280, h: 42 },
    rerollBtn: { x: 210, y: 728, w: 164, h: 40 },
    doubleBtn: { x: 55, y: 454, w: 280, h: 44 },
    clearDoubleBtn: { x: 55, y: 610, w: 280, h: 44 },
    talentRows: TALENTS.map((t, i) => ({ id: t.id, x: 24, y: 168 + i * 86, w: 342, h: 78 })),
    questRows: [0, 1, 2].map((i) => ({ i, x: 24, y: 168 + i * 90, w: 342, h: 80 })),
    bonusBtn: { x: 55, y: 450, w: 280, h: 44 },
    dmgToggle: { x: 55, y: 180, w: 280, h: 52 },
    tutorialResetBtn: { x: 55, y: 246, w: 280, h: 52 },
    analyticsClearBtn: { x: 55, y: 312, w: 280, h: 52 },
    faceBtn: { x: 110, y: 728, w: 86, h: 40 },
    skipWaveBtn: { x: 250, y: 112, w: 120, h: 36 },
    tutorialSkipBtn: { x: 292, y: 72, w: 76, h: 32 },
    shopBtn: { x: 55, y: 498, w: 132, h: 40 },
    codexBtn: { x: 203, y: 498, w: 132, h: 40 },
    offlineBtn: { x: 55, y: 550, w: 280, h: 40 },
    goalsBtn: { x: 55, y: 602, w: 280, h: 40 },
    shopRows: [
      { id: "reroll", x: 24, y: 168, w: 342, h: 88 },
      { id: "bag", x: 24, y: 266, w: 342, h: 88 },
      { id: "potion", x: 24, y: 364, w: 342, h: 88 },
    ],
    milestoneRows: MILESTONES.slice(0, 5).map((stage, i) => ({ stage, x: 20, y: 130 + i * 58, w: 350, h: 50 })),
    achievementRows: ACHIEVEMENTS.map((a, i) => ({ id: a.id, x: 20, y: 430 + i * 50, w: 350, h: 44 })),
    confirmBtn: { x: 55, y: 550, w: 280, h: 54 },
    privacyBtn: { x: 55, y: 620, w: 280, h: 42 },
    shareBtn: { x: 55, y: 380, w: 132, h: 44 },
    loginPlatformBtn: { x: 203, y: 380, w: 132, h: 44 },
    customerBtn: { x: 55, y: 438, w: 132, h: 44 },
    updateBtn: { x: 203, y: 438, w: 132, h: 44 },
  };
}

export function screenToView(l: Layout, sx: number, sy: number) {
  return { x: (sx - l.ox) / l.scale, y: (sy - l.oy) / l.scale };
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number) {
  const chars = [...text];
  let line = "";
  let yy = y;
  for (const ch of chars) {
    const next = line + ch;
    if (ctx.measureText(next).width > maxW && line) {
      ctx.fillText(line, x, yy);
      line = ch;
      yy += 12;
    } else line = next;
  }
  if (line) ctx.fillText(line, x, yy);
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

export function unlockedBounds(s: GameState) {
  let minX = s.gridW;
  let minY = s.gridH;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < s.gridH; y++) {
    for (let x = 0; x < s.gridW; x++) {
      if (!isUnlocked(s, x, y)) continue;
      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x);
      maxY = Math.max(maxY, y);
    }
  }
  if (maxX < 0) return { minX: 0, minY: 0, maxX: s.gridW - 1, maxY: s.gridH - 1 };
  return { minX, minY, maxX, maxY };
}

export function gridOrigin(s: GameState, _l: Layout) {
  const cell = Math.min(52, Math.floor(340 / Math.max(s.gridW, s.gridH)));
  const b = unlockedBounds(s);
  const visW = (b.maxX - b.minX + 1) * cell;
  const visH = (b.maxY - b.minY + 1) * cell;
  const top = 108;
  const bottom = 616;
  return {
    gx: (VW - visW) / 2 - b.minX * cell,
    gy: top + (bottom - top - visH) / 2 - b.minY * cell,
    cell,
    bounds: b,
  };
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
  } else if (kind === "frost") {
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.24);
    ctx.lineTo(s * 0.08, 0);
    ctx.lineTo(0, s * 0.24);
    ctx.lineTo(-s * 0.08, 0);
    ctx.closePath();
    ctx.fill();
  } else if (kind === "bomb") {
    ctx.beginPath();
    ctx.arc(0, s * 0.04, s * 0.16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-s * 0.03, -s * 0.22, s * 0.06, s * 0.12);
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
  ctx.fillStyle = "#ffe066";
  const cx = x + bw / 2;
  const cy = y + 8;
  ctx.beginPath();
  if (it.face === 0) {
    ctx.moveTo(cx, cy - 4);
    ctx.lineTo(cx - 4, cy + 3);
    ctx.lineTo(cx + 4, cy + 3);
  } else if (it.face === 1) {
    ctx.moveTo(cx + 5, cy);
    ctx.lineTo(cx - 2, cy - 4);
    ctx.lineTo(cx - 2, cy + 4);
  } else {
    ctx.moveTo(cx - 5, cy);
    ctx.lineTo(cx + 2, cy - 4);
    ctx.lineTo(cx + 2, cy + 4);
  }
  ctx.closePath();
  ctx.fill();
}

export function draw(ctx: CanvasRenderingContext2D, s: GameState, l: Layout) {
  ctx.setTransform(l.scale, 0, 0, l.scale, l.ox, l.oy);
  ctx.clearRect(-40, -40, VW + 80, VH + 80);
  ctx.fillStyle = "#0b0d10";
  ctx.fillRect(0, 0, VW, VH);
  if (s.phase === "age" || s.phase === "privacy") {
    drawCompliance(ctx, s, l);
    drawHint(ctx, s);
    return;
  }
  if (s.phase === "map" || s.phase === "clear") {
    drawMap(ctx, s, l);
    drawHint(ctx, s);
    return;
  }
  if (s.phase === "talents" || s.phase === "quests" || s.phase === "settings" || s.phase === "shop" || s.phase === "codex" || s.phase === "goals") {
    if (s.phase === "talents") drawTalents(ctx, s, l);
    if (s.phase === "quests") drawQuests(ctx, s, l);
    if (s.phase === "settings") drawSettings(ctx, s, l);
    if (s.phase === "shop") drawShop(ctx, s, l);
    if (s.phase === "codex") drawCodex(ctx, s, l);
    if (s.phase === "goals") drawGoals(ctx, s, l);
    drawHint(ctx, s);
    return;
  }
  drawHud(ctx, s, l);
  drawArena(ctx, s, l);
  if (isBagOpen(s)) drawBagModal(ctx, s, l);
  if (s.phase === "dead") drawDead(ctx, s, l);
  if (s.tutorialStep !== "none") drawTutorial(ctx, s, l);
  drawHint(ctx, s);
}

function drawCompliance(ctx: CanvasRenderingContext2D, s: GameState, l: Layout) {
  ctx.fillStyle = "#10140f";
  ctx.fillRect(0, 0, VW, VH);
  ctx.fillStyle = "#e8edf2";
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  ctx.font = "bold 26px sans-serif";
  ctx.fillText(s.phase === "age" ? "适龄提示" : "隐私说明", VW / 2, 90);
  ctx.fillStyle = "#b7c4b0";
  ctx.font = "15px sans-serif";
  const text = s.phase === "age"
    ? ["本游戏为休闲策略小游戏", "包含卡通化射击与僵尸题材", "建议 12 岁以上用户体验", "请合理安排游戏时间"]
    : ["游戏会保存关卡、金币、天赋和设置", "当前仅存储在本机或小游戏本地存储", "不会强制获取头像、手机号和通讯录", "详情请查看隐私政策"];
  text.forEach((line, i) => ctx.fillText(line, VW / 2, 190 + i * 38));
  ctx.fillStyle = "#2d6a4f";
  rrect(ctx, l.confirmBtn.x, l.confirmBtn.y, l.confirmBtn.w, l.confirmBtn.h, 14);
  ctx.fill();
  ctx.fillStyle = "#d8f3dc";
  ctx.font = "bold 18px sans-serif";
  ctx.textBaseline = "middle";
  ctx.fillText(s.phase === "age" ? "我已了解" : "同意并继续", l.confirmBtn.x + l.confirmBtn.w / 2, l.confirmBtn.y + l.confirmBtn.h / 2);
  if (s.phase === "privacy") {
    ctx.fillStyle = "#1c241c";
    rrect(ctx, l.privacyBtn.x, l.privacyBtn.y, l.privacyBtn.w, l.privacyBtn.h, 10);
    ctx.fill();
    ctx.fillStyle = "#b7c4b0";
    ctx.font = "14px sans-serif";
    ctx.fillText("查看隐私政策", l.privacyBtn.x + l.privacyBtn.w / 2, l.privacyBtn.y + l.privacyBtn.h / 2);
  }
}

export function tutorialTarget(s: GameState, l: Layout) {
  if (s.tutorialStep === "pickPistol" || s.tutorialStep === "pickMergePistol") {
    const i = s.offers.findIndex((o) => o.type === "equip" && o.kind === "pistol");
    return i >= 0 ? l.offers[i] : null;
  }
  if (s.tutorialStep === "pickExpand") {
    const i = s.offers.findIndex((o) => o.type === "expand");
    return i >= 0 ? l.offers[i] : null;
  }
  if (s.tutorialStep === "placePistol" || s.tutorialStep === "placeMergePistol") {
    const { gx, gy, cell } = gridOrigin(s, l);
    return { x: gx + cell, y: gy + cell, w: cell, h: cell };
  }
  if (s.tutorialStep === "startBattle") return l.fight;
  if (s.tutorialStep === "selectFacingGun") {
    const it = s.items[0];
    if (!it) return null;
    const { gx, gy, cell } = gridOrigin(s, l);
    const size = sizeOf(it.kind, it.rot);
    return { x: gx + it.x * cell, y: gy + it.y * cell, w: size.w * cell, h: size.h * cell };
  }
  if (s.tutorialStep === "changeFacing") return l.faceBtn;
  return null;
}

function drawTutorial(ctx: CanvasRenderingContext2D, s: GameState, l: Layout) {
  const t = tutorialTarget(s, l);
  if (t) {
    ctx.fillStyle = "rgba(0,0,0,0.62)";
    ctx.fillRect(0, 0, VW, Math.max(0, t.y));
    ctx.fillRect(0, t.y + t.h, VW, Math.max(0, VH - t.y - t.h));
    ctx.fillRect(0, t.y, Math.max(0, t.x), t.h);
    ctx.fillRect(t.x + t.w, t.y, Math.max(0, VW - t.x - t.w), t.h);
    ctx.strokeStyle = "#ffe066";
    ctx.lineWidth = 4;
    rrect(ctx, t.x - 4, t.y - 4, t.w + 8, t.h + 8, 10);
    ctx.stroke();
  }
  ctx.fillStyle = "#8a6d3b";
  rrect(ctx, l.tutorialSkipBtn.x, l.tutorialSkipBtn.y, l.tutorialSkipBtn.w, l.tutorialSkipBtn.h, 8);
  ctx.fill();
  ctx.fillStyle = "#fff8e7";
  ctx.font = "12px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("跳过教学", l.tutorialSkipBtn.x + l.tutorialSkipBtn.w / 2, l.tutorialSkipBtn.y + l.tutorialSkipBtn.h / 2);
}

function drawMap(ctx: CanvasRenderingContext2D, s: GameState, l: Layout) {
  ctx.fillStyle = "#10140f";
  ctx.fillRect(0, 0, VW, VH);
  const cur = Math.min(s.unlockedStage, MAX_STAGE);
  const st = stageOf(cur);
  ctx.fillStyle = "#8b95a5";
  ctx.font = "14px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  ctx.fillText(s.phase === "clear" ? "通关" : "末世背包", VW / 2, 72);
  ctx.fillStyle = "#e8edf2";
  ctx.font = "bold 42px sans-serif";
  ctx.fillText(s.phase === "clear" ? `第 ${s.stage} 关` : `第 ${cur} 关`, VW / 2, 100);
  ctx.fillStyle = "#8b95a5";
  ctx.font = "13px sans-serif";
  ctx.fillText(`最高 第 ${meta.bestStage} 关`, VW / 2, 152);
  ctx.fillStyle = "#ffe66d";
  ctx.font = "16px sans-serif";
  ctx.fillText(`金币 ${meta.gold}`, VW / 2, 176);
  ctx.fillStyle = "#8b95a5";
  ctx.font = "13px sans-serif";
  const note = unlockNote(s.phase === "clear" ? Math.min(s.stage + 1, MAX_STAGE) : cur);
  ctx.fillText(s.phase === "clear" ? `+${s.runGold} 金  ·  继续下一关` : note || `${st.waves} 波`, VW / 2, 202);
  if (s.phase === "clear") {
    const tags = currentBuildTags(s);
    if (tags.length) {
      ctx.fillStyle = "#90e0ef";
      ctx.font = "13px sans-serif";
      ctx.fillText(`本局流派：${tags.join(" · ")}`, VW / 2, 230);
    }
  }

  ctx.fillStyle = "#2d6a4f";
  rrect(ctx, l.playBtn.x, l.playBtn.y, l.playBtn.w, l.playBtn.h, 14);
  ctx.fill();
  ctx.fillStyle = "#d8f3dc";
  ctx.font = "bold 22px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(s.phase === "clear" ? "下一关" : "开始游戏", l.playBtn.x + l.playBtn.w / 2, l.playBtn.y + l.playBtn.h / 2);

  const small = (b: { x: number; y: number; w: number; h: number }, label: string) => {
    ctx.fillStyle = "#1c241c";
    rrect(ctx, b.x, b.y, b.w, b.h, 10);
    ctx.fill();
    ctx.strokeStyle = "#4a6741";
    ctx.stroke();
    ctx.fillStyle = "#d8f3dc";
    ctx.font = "bold 15px sans-serif";
    ctx.fillText(label, b.x + b.w / 2, b.y + b.h / 2);
  };
  small(l.talentBtn, "天赋");
  small(l.questBtn, "每日");
  small(l.setBtn, "设置");
  small(l.loginBtn, canClaimLogin(meta) ? `签到 +${loginRewardAmount(meta)}` : "已签到");
  small(l.shopBtn, "商店");
  small(l.codexBtn, "图鉴");
  small(l.goalsBtn, "目标 / 宝箱");
  const og = offlineGold(meta);
  if (og > 0) {
    ctx.fillStyle = "#2d6a4f";
    rrect(ctx, l.offlineBtn.x, l.offlineBtn.y, l.offlineBtn.w, l.offlineBtn.h, 10);
    ctx.fill();
    ctx.fillStyle = "#d8f3dc";
    ctx.font = "bold 15px sans-serif";
    ctx.fillText(`领取离线金 +${og}`, l.offlineBtn.x + l.offlineBtn.w / 2, l.offlineBtn.y + l.offlineBtn.h / 2);
  }

  if (s.phase === "clear" && !s.ad.doubleUsed) {
    ctx.fillStyle = s.ad.busy ? "#3d4a3d" : "#457b9d";
    rrect(ctx, l.clearDoubleBtn.x, l.clearDoubleBtn.y, l.clearDoubleBtn.w, l.clearDoubleBtn.h, 12);
    ctx.fill();
    ctx.fillStyle = "#d8f3dc";
    ctx.font = "bold 16px sans-serif";
    ctx.fillText(s.ad.busy ? "看广告中…" : "看广告双倍结算", l.clearDoubleBtn.x + l.clearDoubleBtn.w / 2, l.clearDoubleBtn.y + l.clearDoubleBtn.h / 2);
  }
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
  ctx.fillText(`第${s.stage}关 ${s.wave}/${s.maxWave}`, x + 12, y + l.hud.h / 2);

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
  ctx.fillText(`${Math.ceil(s.playerHp)} / ${s.playerMaxHp}${s.shieldHp > 0 ? ` 盾${Math.ceil(s.shieldHp)}` : ""}`, bx + bw / 2, by + 7);
}

function drawTalents(ctx: CanvasRenderingContext2D, _s: GameState, l: Layout) {
  ctx.fillStyle = "#10140f";
  ctx.fillRect(0, 0, VW, VH);
  ctx.fillStyle = "#e8edf2";
  ctx.font = "bold 22px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  ctx.fillText("天赋", VW / 2, 28);
  ctx.fillStyle = "#ffe66d";
  ctx.font = "14px sans-serif";
  ctx.fillText(`金币 ${meta.gold}`, VW / 2, 58);

  ctx.fillStyle = "#3b2f20";
  rrect(ctx, l.backBtn.x, l.backBtn.y, l.backBtn.w, l.backBtn.h, 8);
  ctx.fill();
  ctx.fillStyle = "#fff8e7";
  ctx.font = "13px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("返回", l.backBtn.x + l.backBtn.w / 2, l.backBtn.y + l.backBtn.h / 2);

  for (const row of l.talentRows) {
    const def = TALENTS.find((t) => t.id === row.id);
    if (!def) continue;
    const lv = meta.talents[def.id];
    ctx.fillStyle = "#1c241c";
    rrect(ctx, row.x, row.y, row.w, row.h, 12);
    ctx.fill();
    ctx.strokeStyle = "#4a6741";
    ctx.stroke();
    ctx.fillStyle = "#e8edf2";
    ctx.font = "bold 15px sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText(`${def.name}  ${lv}/${def.max}`, row.x + 14, row.y + 12);
    ctx.fillStyle = "#b7c4b0";
    ctx.font = "12px sans-serif";
    ctx.fillText(def.desc(lv), row.x + 14, row.y + 36);
    const cost = talentCost(lv);
    ctx.fillStyle = lv >= def.max ? "#6c757d" : meta.gold >= cost ? "#ffe66d" : "#e63946";
    ctx.textAlign = "right";
    ctx.fillText(lv >= def.max ? "满级" : `升级 ${cost}`, row.x + row.w - 14, row.y + 36);
  }
}

function drawQuests(ctx: CanvasRenderingContext2D, _s: GameState, l: Layout) {
  ctx.fillStyle = "#10140f";
  ctx.fillRect(0, 0, VW, VH);
  ctx.fillStyle = "#e8edf2";
  ctx.font = "bold 22px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  ctx.fillText("每日任务", VW / 2, 28);
  ctx.fillStyle = "#ffe66d";
  ctx.font = "14px sans-serif";
  ctx.fillText(`金币 ${meta.gold}`, VW / 2, 58);
  ctx.fillStyle = "#3b2f20";
  rrect(ctx, l.backBtn.x, l.backBtn.y, l.backBtn.w, l.backBtn.h, 8);
  ctx.fill();
  ctx.fillStyle = "#fff8e7";
  ctx.font = "13px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("返回", l.backBtn.x + l.backBtn.w / 2, l.backBtn.y + l.backBtn.h / 2);

  meta.quests.forEach((q, i) => {
    const row = l.questRows[i];
    ctx.fillStyle = "#1c241c";
    rrect(ctx, row.x, row.y, row.w, row.h, 12);
    ctx.fill();
    ctx.fillStyle = "#e8edf2";
    ctx.font = "bold 15px sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText(q.name, row.x + 14, row.y + 12);
    ctx.fillStyle = "#b7c4b0";
    ctx.font = "12px sans-serif";
    ctx.fillText(`${q.progress}/${q.need}  ·  +${q.reward}金`, row.x + 14, row.y + 38);
    ctx.textAlign = "right";
    ctx.fillStyle = q.claimed ? "#6c757d" : q.progress >= q.need ? "#ffe66d" : "#8b95a5";
    ctx.fillText(q.claimed ? "已领" : q.progress >= q.need ? "领取" : "进行中", row.x + row.w - 14, row.y + 38);
  });

  ctx.fillStyle = canClaimBonus(meta) ? "#2d6a4f" : "#1c241c";
  rrect(ctx, l.bonusBtn.x, l.bonusBtn.y, l.bonusBtn.w, l.bonusBtn.h, 12);
  ctx.fill();
  ctx.fillStyle = "#d8f3dc";
  ctx.font = "bold 15px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(canClaimBonus(meta) ? "全清奖励 +80" : allQuestsDone(meta) ? "全清已领" : "做完 3 条领全清奖", l.bonusBtn.x + l.bonusBtn.w / 2, l.bonusBtn.y + l.bonusBtn.h / 2);
}

function drawShop(ctx: CanvasRenderingContext2D, _s: GameState, l: Layout) {
  ctx.fillStyle = "#10140f";
  ctx.fillRect(0, 0, VW, VH);
  ctx.fillStyle = "#e8edf2";
  ctx.font = "bold 22px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  ctx.fillText("商店", VW / 2, 28);
  ctx.fillStyle = "#ffe66d";
  ctx.font = "14px sans-serif";
  ctx.fillText(`金币 ${meta.gold}  ·  券 ${meta.tickets}`, VW / 2, 58);
  ctx.fillStyle = "#3b2f20";
  rrect(ctx, l.backBtn.x, l.backBtn.y, l.backBtn.w, l.backBtn.h, 8);
  ctx.fill();
  ctx.fillStyle = "#fff8e7";
  ctx.font = "13px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("返回", l.backBtn.x + l.backBtn.w / 2, l.backBtn.y + l.backBtn.h / 2);

  for (const row of l.shopRows) {
    const item = SHOP.find((x) => x.id === row.id);
    if (!item) continue;
    ctx.fillStyle = "#1c241c";
    rrect(ctx, row.x, row.y, row.w, row.h, 12);
    ctx.fill();
    ctx.fillStyle = "#e8edf2";
    ctx.font = "bold 16px sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText(item.name, row.x + 14, row.y + 12);
    ctx.fillStyle = "#b7c4b0";
    ctx.font = "12px sans-serif";
    ctx.fillText(item.desc, row.x + 14, row.y + 38);
    const stock = item.id === "reroll" ? `库存 ${meta.tickets}` : item.id === "bag" ? `已备 ${meta.nextBag}` : `已备 ${meta.nextPotion}`;
    ctx.fillText(stock, row.x + 14, row.y + 58);
    ctx.textAlign = "right";
    const cost = shopCost(item.id);
    ctx.fillStyle = meta.gold >= cost ? "#ffe66d" : "#e63946";
    ctx.font = "bold 15px sans-serif";
    ctx.fillText(`${cost}金`, row.x + row.w - 14, row.y + 36);
  }
}

function drawCodex(ctx: CanvasRenderingContext2D, _s: GameState, l: Layout) {
  ctx.fillStyle = "#10140f";
  ctx.fillRect(0, 0, VW, VH);
  ctx.fillStyle = "#e8edf2";
  ctx.font = "bold 22px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  ctx.fillText("图鉴", VW / 2, 28);
  ctx.fillStyle = "#3b2f20";
  rrect(ctx, l.backBtn.x, l.backBtn.y, l.backBtn.w, l.backBtn.h, 8);
  ctx.fill();
  ctx.fillStyle = "#fff8e7";
  ctx.font = "13px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("返回", l.backBtn.x + l.backBtn.w / 2, l.backBtn.y + l.backBtn.h / 2);

  const guns = Object.keys(DEFS) as EquipKind[];
  const mobs = Object.keys(ZOMBIE_STYLE) as ZombieKind[];
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillStyle = "#8b95a5";
  ctx.font = "13px sans-serif";
  ctx.fillText("武器", 28, 150);
  guns.forEach((k, i) => {
    const unlock = WEAPON_UNLOCKS.find((u) => u.kind === k);
    const unlocked = meta.unlockedGuns.includes(k);
    const seen = meta.seenGuns.includes(k);
    ctx.fillStyle = unlocked && seen ? "#e8edf2" : "#5c6570";
    ctx.font = "12px sans-serif";
    ctx.fillText(!unlocked ? `${DEFS[k].name} · ${unlock?.label ?? "未解锁"}` : seen ? `${DEFS[k].name} · ${DEFS[k].role}` : `${DEFS[k].name} · 尚未使用`, 28, 174 + i * 22);
  });
  ctx.fillStyle = "#8b95a5";
  ctx.font = "13px sans-serif";
  ctx.fillText("僵尸", 28, 360);
  mobs.forEach((k, i) => {
    const seen = meta.seenMobs.includes(k);
    ctx.fillStyle = seen ? "#e8edf2" : "#5c6570";
    ctx.font = "12px sans-serif";
    ctx.fillText(seen ? ZOMBIE_STYLE[k].name : "???", 28, 384 + i * 22);
  });
}

function drawGoals(ctx: CanvasRenderingContext2D, _s: GameState, l: Layout) {
  ctx.fillStyle = "#10140f";
  ctx.fillRect(0, 0, VW, VH);
  ctx.fillStyle = "#e8edf2";
  ctx.font = "bold 22px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  ctx.fillText("目标与宝箱", VW / 2, 20);
  ctx.fillStyle = "#3b2f20";
  rrect(ctx, l.backBtn.x, l.backBtn.y, l.backBtn.w, l.backBtn.h, 8);
  ctx.fill();
  ctx.fillStyle = "#fff8e7";
  ctx.font = "13px sans-serif";
  ctx.textBaseline = "middle";
  ctx.fillText("返回", l.backBtn.x + l.backBtn.w / 2, l.backBtn.y + l.backBtn.h / 2);

  ctx.fillStyle = "#8b95a5";
  ctx.font = "12px sans-serif";
  ctx.textBaseline = "top";
  ctx.fillText(`武器 ${meta.unlockedGuns.length}/${WEAPON_UNLOCKS.length} · 最高第 ${meta.bestStage} 关`, VW / 2, 66);
  const nextGun = WEAPON_UNLOCKS.find((u) => !meta.unlockedGuns.includes(u.kind));
  if (nextGun) ctx.fillText(`下一武器：${DEFS[nextGun.kind as EquipKind].name}（${nextGun.label}）`, VW / 2, 86);

  ctx.textAlign = "left";
  ctx.fillStyle = "#8b95a5";
  ctx.fillText("里程碑宝箱", 20, 110);
  for (const row of l.milestoneRows) {
    const reward = milestoneReward(row.stage);
    const claimed = meta.claimedMilestones.includes(row.stage);
    const available = milestoneAvailable(meta, row.stage);
    ctx.fillStyle = available ? "#2d6a4f" : "#1c241c";
    rrect(ctx, row.x, row.y, row.w, row.h, 10);
    ctx.fill();
    ctx.fillStyle = "#e8edf2";
    ctx.font = "bold 13px sans-serif";
    ctx.textBaseline = "top";
    ctx.fillText(`第 ${row.stage} 关`, row.x + 12, row.y + 8);
    ctx.fillStyle = "#b7c4b0";
    ctx.font = "11px sans-serif";
    ctx.fillText(`+${reward.gold}金 · 券${reward.tickets}${reward.bag ? " · 格子+2" : ""}`, row.x + 12, row.y + 28);
    ctx.textAlign = "right";
    ctx.fillStyle = claimed ? "#6c757d" : available ? "#ffe66d" : "#8b95a5";
    ctx.fillText(claimed ? "已领" : available ? "领取" : "未达到", row.x + row.w - 12, row.y + 20);
    ctx.textAlign = "left";
  }

  ctx.fillStyle = "#8b95a5";
  ctx.fillText("成就", 20, 412);
  for (const row of l.achievementRows) {
    const def = ACHIEVEMENTS.find((a) => a.id === row.id);
    if (!def) continue;
    const state = meta.achievements[def.id];
    ctx.fillStyle = state.progress >= def.need && !state.claimed ? "#243044" : "#1c241c";
    rrect(ctx, row.x, row.y, row.w, row.h, 9);
    ctx.fill();
    ctx.fillStyle = "#e8edf2";
    ctx.font = "12px sans-serif";
    ctx.textBaseline = "middle";
    ctx.fillText(def.name, row.x + 10, row.y + row.h / 2);
    ctx.textAlign = "right";
    ctx.fillStyle = state.claimed ? "#6c757d" : state.progress >= def.need ? "#ffe66d" : "#b7c4b0";
    ctx.fillText(state.claimed ? "已领" : `${state.progress}/${def.need} +${def.reward}金`, row.x + row.w - 10, row.y + row.h / 2);
    ctx.textAlign = "left";
  }
}

function drawSettings(ctx: CanvasRenderingContext2D, _s: GameState, l: Layout) {
  ctx.fillStyle = "#10140f";
  ctx.fillRect(0, 0, VW, VH);
  ctx.fillStyle = "#e8edf2";
  ctx.font = "bold 22px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  ctx.fillText("设置", VW / 2, 28);
  ctx.fillStyle = "#3b2f20";
  rrect(ctx, l.backBtn.x, l.backBtn.y, l.backBtn.w, l.backBtn.h, 8);
  ctx.fill();
  ctx.fillStyle = "#fff8e7";
  ctx.font = "13px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("返回", l.backBtn.x + l.backBtn.w / 2, l.backBtn.y + l.backBtn.h / 2);

  ctx.fillStyle = "#1c241c";
  rrect(ctx, l.dmgToggle.x, l.dmgToggle.y, l.dmgToggle.w, l.dmgToggle.h, 12);
  ctx.fill();
  ctx.fillStyle = "#e8edf2";
  ctx.font = "bold 16px sans-serif";
  ctx.fillText(meta.showDmg ? "伤害数字：开" : "伤害数字：关", l.dmgToggle.x + l.dmgToggle.w / 2, l.dmgToggle.y + l.dmgToggle.h / 2);

  ctx.fillStyle = "#1c241c";
  rrect(ctx, l.tutorialResetBtn.x, l.tutorialResetBtn.y, l.tutorialResetBtn.w, l.tutorialResetBtn.h, 12);
  ctx.fill();
  ctx.fillStyle = "#e8edf2";
  ctx.font = "bold 16px sans-serif";
  ctx.fillText("重看教学", l.tutorialResetBtn.x + l.tutorialResetBtn.w / 2, l.tutorialResetBtn.y + l.tutorialResetBtn.h / 2);

  ctx.fillStyle = "#1c241c";
  rrect(ctx, l.analyticsClearBtn.x, l.analyticsClearBtn.y, l.analyticsClearBtn.w, l.analyticsClearBtn.h, 12);
  ctx.fill();
  ctx.fillStyle = "#e8edf2";
  ctx.font = "bold 16px sans-serif";
  ctx.fillText(`本地事件 ${getTrackedEvents().length} 条（点击清空）`, l.analyticsClearBtn.x + l.analyticsClearBtn.w / 2, l.analyticsClearBtn.y + l.analyticsClearBtn.h / 2);

  const op = (b: { x: number; y: number; w: number; h: number }, text: string) => {
    ctx.fillStyle = "#1c241c";
    rrect(ctx, b.x, b.y, b.w, b.h, 10);
    ctx.fill();
    ctx.fillStyle = "#e8edf2";
    ctx.font = "14px sans-serif";
    ctx.fillText(text, b.x + b.w / 2, b.y + b.h / 2);
  };
  op(l.shareBtn, "分享成绩");
  op(l.loginPlatformBtn, "平台登录");
  op(l.customerBtn, "联系客服");
  op(l.updateBtn, "检查更新");
}

function drawDead(ctx: CanvasRenderingContext2D, s: GameState, l: Layout) {
  ctx.fillStyle = "rgba(8,6,6,0.72)";
  ctx.fillRect(0, 64, VW, VH - 64);
  ctx.fillStyle = "#fff";
  ctx.font = "bold 28px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("阵亡", VW / 2, 220);
  ctx.fillStyle = "#cfd6df";
  ctx.font = "14px sans-serif";
  ctx.fillText(`第 ${s.stage} 关  ${s.wave}/${s.maxWave} 波`, VW / 2, 268);
  ctx.fillText(`击杀 ${s.kills}  ·  本局金币 ${s.settled ? s.runGold : settlementValue(s)}`, VW / 2, 294);
  const tags = currentBuildTags(s);
  if (tags.length) ctx.fillText(`流派：${tags.join(" · ")}`, VW / 2, 320);

  if (!s.ad.reviveUsed && !s.settled && !s.runEnded) {
    ctx.fillStyle = s.ad.busy ? "#3d4a3d" : "#2d6a4f";
    rrect(ctx, l.reviveBtn.x, l.reviveBtn.y, l.reviveBtn.w, l.reviveBtn.h, 12);
    ctx.fill();
    ctx.fillStyle = "#d8f3dc";
    ctx.font = "bold 16px sans-serif";
    ctx.fillText(s.ad.busy ? "看广告中…" : "看广告复活", l.reviveBtn.x + l.reviveBtn.w / 2, l.reviveBtn.y + l.reviveBtn.h / 2);
  }

  if (!s.ad.doubleUsed) {
    ctx.fillStyle = s.ad.busy ? "#3d4a3d" : "#457b9d";
    rrect(ctx, l.doubleBtn.x, l.doubleBtn.y, l.doubleBtn.w, l.doubleBtn.h, 12);
    ctx.fill();
    ctx.fillStyle = "#d8f3dc";
    ctx.font = "bold 16px sans-serif";
    ctx.fillText(s.ad.busy ? "看广告中…" : "看广告双倍结算", l.doubleBtn.x + l.doubleBtn.w / 2, l.doubleBtn.y + l.doubleBtn.h / 2);
  }

  ctx.fillStyle = "#3b2f20";
  rrect(ctx, l.giveUpBtn.x, l.giveUpBtn.y, l.giveUpBtn.w, l.giveUpBtn.h, 12);
  ctx.fill();
  ctx.fillStyle = "#fff8e7";
  ctx.font = "15px sans-serif";
  ctx.fillText(s.settled ? "回选关" : "放弃并结算", l.giveUpBtn.x + l.giveUpBtn.w / 2, l.giveUpBtn.y + l.giveUpBtn.h / 2);
}

function drawArena(ctx: CanvasRenderingContext2D, s: GameState, l: Layout) {
  const a = l.arena;
  ctx.save();
  ctx.translate(s.shake ? (Math.random() - 0.5) * s.shake : 0, s.shake ? (Math.random() - 0.5) * s.shake : 0);
  const aff = stageOf(s.stage).affix;
  ctx.fillStyle = aff === "night" || aff === "fog" ? "#0b100b" : "#141a14";
  ctx.fillRect(a.x, a.y, a.w, a.h);
  if (aff === "night" || aff === "fog") {
    ctx.fillStyle = "rgba(0,0,0,0.28)";
    ctx.fillRect(a.x, a.y, a.w, a.h);
  }

  const ax = (x: number) => a.x + (x / ARENA.w) * a.w;
  const ay = (y: number) => a.y + (y / ARENA.h) * a.h;

  ctx.fillStyle = "rgba(230,57,70,0.10)";
  ctx.fillRect(a.x, a.y, a.w, 36);
  ctx.fillStyle = "#8b95a5";
  ctx.font = "11px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(`第 ${s.stage} 关 · 尸潮`, a.x + a.w / 2, a.y + 20);

  ctx.fillStyle = "#4cc9f0";
  ctx.beginPath();
  ctx.arc(ax(PLAYER.x), ay(PLAYER.y), 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#90e0ef";
  ctx.lineWidth = 2;
  ctx.stroke();

  for (const z of s.zombies) {
    const style = ZOMBIE_STYLE[z.kind];
    const r = z.kind === "boss" ? 18 : z.kind === "tank" || z.kind === "shielder" ? 14 : z.kind === "runner" || z.kind === "charger" ? 8 : 10;
    ctx.fillStyle = style.color;
    ctx.beginPath();
    ctx.arc(ax(z.x), ay(z.y), r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = z.freezeT > 0 ? "#90e0ef" : z.slowT > 0 ? "#4cc9f0" : z.burnT > 0 ? "#ff0054" : style.stroke;
    ctx.lineWidth = z.kind === "boss" || z.kind === "shielder" ? 3 : 2;
    ctx.stroke();
    if (z.kind === "shielder" && z.plate > 0) {
      ctx.strokeStyle = "rgba(168,218,220,0.8)";
      ctx.beginPath();
      ctx.arc(ax(z.x), ay(z.y), r + 4, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = "#222";
    ctx.fillRect(ax(z.x) - r, ay(z.y) - r - 8, r * 2, 3);
    ctx.fillStyle = "#80ed99";
    ctx.fillRect(ax(z.x) - r, ay(z.y) - r - 8, r * 2 * (z.hp / z.maxHp), 3);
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

  if (s.phase === "battle") {
    ctx.fillStyle = "#cfd6df";
    ctx.font = "12px sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(`场上 ${s.zombies.length}  ·  击杀 ${s.kills}  ·  +${s.runGold}金`, a.x + 12, a.y + 48);
    const tags = currentBuildTags(s);
    if (tags.length) {
      ctx.fillStyle = "#90e0ef";
      ctx.fillText(tags.join("/"), a.x + 210, a.y + 48);
    }
    ctx.fillStyle = "#2a3038";
    ctx.fillRect(a.x + 12, a.y + 58, 160, 6);
    ctx.fillStyle = "#ffe66d";
    ctx.fillRect(a.x + 12, a.y + 58, 160 * Math.min(1, s.xp / s.xpNeed), 6);
    if (aff === "drain") {
      ctx.fillStyle = "#e63946";
      ctx.fillText("持续掉血", a.x + 12, a.y + 74);
    }
    if (s.stage >= getConfig().ads.allowSkipWaveFromStage && !s.ad.skipUsed) {
      ctx.fillStyle = s.ad.busy ? "#3d4a3d" : "#457b9d";
      rrect(ctx, l.skipWaveBtn.x, l.skipWaveBtn.y, l.skipWaveBtn.w, l.skipWaveBtn.h, 9);
      ctx.fill();
      ctx.fillStyle = "#d8f3dc";
      ctx.font = "12px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(s.ad.busy ? "广告中…" : "跳过本波", l.skipWaveBtn.x + l.skipWaveBtn.w / 2, l.skipWaveBtn.y + l.skipWaveBtn.h / 2);
    }
  }
  if (s.bossIntro > 0) {
    ctx.fillStyle = "rgba(0,0,0,0.45)";
    ctx.fillRect(a.x, a.y, a.w, a.h);
    ctx.fillStyle = "#f72585";
    ctx.font = "bold 36px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("尸王", a.x + a.w / 2, a.y + a.h / 2);
  }

  for (const f of s.floats) {
    if (!meta.showDmg && /^\d+$/.test(f.text)) continue;
    ctx.globalAlpha = Math.max(0, f.life / 0.7);
    ctx.fillStyle = f.color;
    ctx.font = "bold 13px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(f.text, ax(f.x), ay(f.y));
  }
  ctx.globalAlpha = 1;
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

  const { gx, gy, cell, bounds } = gridOrigin(s, l);
  const visW = (bounds.maxX - bounds.minX + 1) * cell;
  const visH = (bounds.maxY - bounds.minY + 1) * cell;

  ctx.fillStyle = "#d9c8a3";
  rrect(ctx, gx + bounds.minX * cell - 10, gy + bounds.minY * cell - 10, visW + 20, visH + 20, 12);
  ctx.fill();

  for (let y = 0; y < s.gridH; y++) {
    for (let x = 0; x < s.gridW; x++) {
      if (!isUnlocked(s, x, y)) continue;
      ctx.fillStyle = (x + y) % 2 === 0 ? "#fff6df" : "#f0e2c0";
      rrect(ctx, gx + x * cell + 2, gy + y * cell + 2, cell - 4, cell - 4, 7);
      ctx.fill();
      ctx.strokeStyle = "#d2b57a";
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  for (const it of s.items) {
    if (s.drag && it.id === s.drag.itemId) continue;
    drawItemBody(ctx, it, gx, gy, cell, it.id === s.selectedId);
  }

  const detail = selectedItemDetail(s);
  if (detail && !s.drag) {
    const panelY = 510;
    ctx.fillStyle = "rgba(59,47,32,0.92)";
    rrect(ctx, 24, panelY, 342, 92, 10);
    ctx.fill();
    ctx.fillStyle = "#fff8e7";
    ctx.font = "bold 13px sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText(detail.name, 36, panelY + 10);
    ctx.font = "11px sans-serif";
    ctx.fillStyle = "#e8dcc4";
    ctx.fillText(`DPS ${detail.dps} · 射程 ${detail.range} · 射速 ${detail.fireRate} · 相邻 +${detail.adjacent}%`, 36, panelY + 32);
    const recipeText = detail.recipes.length ? detail.recipes.map((r) => `${r.name}:${r.desc}`).join("；") : "未激活配方";
    wrapText(ctx, recipeText, 36, panelY + 54, 318);
  }

  const paintGhost = (kind: Item["kind"], rot: boolean, level: number, exceptId: number | undefined, px: number, py: number) => {
    const { w, h } = sizeOf(kind, rot);
    const cellX = Math.round((px - gx) / cell);
    const cellY = Math.round((py - gy) / cell);
    const merge = findMergeTarget(s, kind, level, cellX, cellY, rot, exceptId);
    const ok = !!merge || canPlace(s, kind, cellX, cellY, rot, exceptId);
    ctx.strokeStyle = ok ? "rgba(45,106,79,0.9)" : "rgba(193,18,31,0.85)";
    ctx.lineWidth = 3;
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        const cx = cellX + i;
        const cy = cellY + j;
        if (!isUnlocked(s, cx, cy)) continue;
        ctx.strokeRect(gx + cx * cell + 3, gy + cy * cell + 3, cell - 6, cell - 6);
      }
    }
    ctx.globalAlpha = 0.92;
    drawItemBody(ctx, { id: -1, kind, level, x: 0, y: 0, rot, face: 0 }, px, py, cell, true);
    ctx.globalAlpha = 1;
  };

  if (s.phase === "place" && s.selectedOffer?.type === "equip") {
    const kind = s.selectedOffer.kind;
    const { w, h } = sizeOf(kind, s.previewRot);
    paintGhost(kind, s.previewRot, 1, undefined, s.pointer.x - (w * cell) / 2, s.pointer.y - (h * cell) / 2);
  }

  if (s.drag) {
    const it = s.items.find((x) => x.id === s.drag!.itemId);
    if (it) {
      paintGhost(it.kind, it.rot, it.level, it.id, s.pointer.x - s.drag.grabX, s.pointer.y - s.drag.grabY);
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
      wrapText(ctx, offerSub(o), box.x + 10, box.y + 54, box.w - 16);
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

  if ((s.phase === "prepare" || s.phase === "pick") && s.selectedId != null) {
    ctx.fillStyle = "#3d5a80";
    rrect(ctx, l.faceBtn.x, l.faceBtn.y, l.faceBtn.w, l.faceBtn.h, 10);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.font = "13px sans-serif";
    ctx.fillText("朝向", l.faceBtn.x + l.faceBtn.w / 2, l.faceBtn.y + l.faceBtn.h / 2);
  }

  if (s.phase === "prepare") {
    ctx.fillStyle = "#2d6a4f";
    rrect(ctx, l.fight.x, l.fight.y, l.fight.w, l.fight.h, 10);
    ctx.fill();
    ctx.fillStyle = "#d8f3dc";
    ctx.font = "bold 16px sans-serif";
    ctx.fillText("开战", l.fight.x + l.fight.w / 2, l.fight.y + l.fight.h / 2);
  }

  if (s.phase === "pick" && (s.ad.rerollWave !== s.wave || meta.tickets > 0)) {
    ctx.fillStyle = s.ad.busy ? "#9a8b6e" : "#457b9d";
    rrect(ctx, l.rerollBtn.x, l.rerollBtn.y, l.rerollBtn.w, l.rerollBtn.h, 10);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.font = "13px sans-serif";
    const label = s.ad.busy ? "广告中…" : meta.tickets > 0 ? `用券(${meta.tickets})` : "换一批";
    ctx.fillText(label, l.rerollBtn.x + l.rerollBtn.w / 2, l.rerollBtn.y + l.rerollBtn.h / 2);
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
  const cx = Math.floor((x - gx) / cell);
  const cy = Math.floor((y - gy) / cell);
  if (!isUnlocked(s, cx, cy)) return null;
  return { x: cx, y: cy };
}

export function hitBox(b: { x: number; y: number; w: number; h: number }, x: number, y: number) {
  return x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
}
