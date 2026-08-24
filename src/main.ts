import {
  beginDrag,
  canPlace,
  cancelPlace,
  cycleFace,
  closeMenu,
  createState,
  doubleSettle,
  dropDrag,
  giveUp,
  itemAt,
  meta,
  openCodex,
  openQuests,
  openSettings,
  openShop,
  openTalents,
  rerollOffers,
  revive,
  rotatePreview,
  scrapSelected,
  selectOffer,
  startBattle,
  startCurrent,
  tryPlace,
  update,
} from "./game";
import { buyShop, buyTalent, claimBonus, claimLogin, claimOffline, claimQuest, saveMeta, type ShopId, type TalentId } from "./meta";
import { sizeOf } from "./data";
import { platform } from "./platform/index";
import { computeLayout, draw, gridOrigin, hitBox, hitCell, hitOffer, screenToView } from "./render";
import type { TouchPoint } from "./platform/types";

const canvas = platform.getCanvas();
const rawCtx = canvas.getContext("2d");
if (!rawCtx) throw new Error("no 2d");
const ctx = rawCtx;

const state = createState();
let layout = computeLayout(platform.getSize().width, platform.getSize().height);

function resize() {
  const { width, height, dpr } = platform.getSize();
  canvas.width = width * dpr;
  canvas.height = height * dpr;
  layout = computeLayout(width, height);
}
resize();
platform.onResize(resize);

function onDown(e: TouchPoint) {
  const p = screenToView(layout, e.x, e.y);
  state.pointer = p;
  if (state.phase === "talents" || state.phase === "quests" || state.phase === "settings" || state.phase === "shop" || state.phase === "codex") {
    if (hitBox(layout.backBtn, p.x, p.y)) {
      closeMenu(state);
      return;
    }
    if (state.phase === "talents") {
      const row = layout.talentRows.find((r) => hitBox(r, p.x, p.y));
      if (row) {
        const err = buyTalent(meta, row.id as TalentId);
        state.message = err ?? "天赋已升级";
        state.messageT = 1.6;
      }
    }
    if (state.phase === "quests") {
      const row = layout.questRows.find((r) => hitBox(r, p.x, p.y));
      if (row) {
        const q = meta.quests[row.i];
        const err = claimQuest(meta, q.id);
        state.message = err ?? "已领取";
        state.messageT = 1.6;
      }
      if (hitBox(layout.bonusBtn, p.x, p.y)) {
        const err = claimBonus(meta);
        state.message = err ?? "全清奖励 +80";
        state.messageT = 1.6;
      }
    }
    if (state.phase === "shop") {
      const row = layout.shopRows.find((r) => hitBox(r, p.x, p.y));
      if (row) {
        const err = buyShop(meta, row.id as ShopId);
        state.message = err ?? "已购买";
        state.messageT = 1.6;
      }
    }
    if (state.phase === "settings" && hitBox(layout.dmgToggle, p.x, p.y)) {
      meta.showDmg = !meta.showDmg;
      saveMeta(meta);
    }
    return;
  }
  if (state.phase === "map" || state.phase === "clear") {
    if (state.phase === "clear" && !state.doubled && hitBox({ ...layout.doubleBtn, y: layout.doubleBtn.y + 80 }, p.x, p.y)) {
      void doubleSettle(state);
      return;
    }
    if (hitBox(layout.talentBtn, p.x, p.y)) {
      openTalents(state);
      return;
    }
    if (hitBox(layout.questBtn, p.x, p.y)) {
      openQuests(state);
      return;
    }
    if (hitBox(layout.setBtn, p.x, p.y)) {
      openSettings(state);
      return;
    }
    if (hitBox(layout.shopBtn, p.x, p.y)) {
      openShop(state);
      return;
    }
    if (hitBox(layout.codexBtn, p.x, p.y)) {
      openCodex(state);
      return;
    }
    if (hitBox(layout.offlineBtn, p.x, p.y)) {
      const err = claimOffline(meta);
      state.message = err ?? "离线金已领";
      state.messageT = 1.6;
      return;
    }
    if (hitBox(layout.loginBtn, p.x, p.y)) {
      const err = claimLogin(meta);
      state.message = err ?? "签到成功";
      state.messageT = 1.6;
      return;
    }
    if (hitBox(layout.playBtn, p.x, p.y)) {
      startCurrent(state);
      return;
    }
    return;
  }
  if (state.phase === "dead") {
    if (!state.revived && hitBox(layout.reviveBtn, p.x, p.y)) {
      void revive(state);
      return;
    }
    if (!state.doubled && hitBox(layout.doubleBtn, p.x, p.y)) {
      void doubleSettle(state);
      return;
    }
    if (hitBox(layout.giveUpBtn, p.x, p.y)) {
      giveUp(state);
      return;
    }
    return;
  }
  if (e.button === 2) {
    cancelPlace(state);
    state.drag = null;
    return;
  }
  if ((state.phase === "prepare" || state.phase === "pick") && state.selectedId != null && hitBox(layout.faceBtn, p.x, p.y)) {
    cycleFace(state);
    return;
  }
  if (state.phase === "place" && hitBox(layout.cancel, p.x, p.y)) {
    cancelPlace(state);
    return;
  }
  if (hitBox(layout.scrap, p.x, p.y) && (state.phase === "prepare" || state.phase === "place" || state.phase === "pick")) {
    if (state.phase === "place" && !state.selectedId) {
      cancelPlace(state);
      return;
    }
    scrapSelected(state);
    return;
  }
  if (state.phase === "pick" && (!state.rerolled || meta.tickets > 0) && hitBox(layout.rerollBtn, p.x, p.y)) {
    void rerollOffers(state);
    return;
  }
  if (state.phase === "prepare" && hitBox(layout.fight, p.x, p.y)) {
    startBattle(state);
    return;
  }
  const oi = hitOffer(layout, p.x, p.y);
  if (oi >= 0 && state.phase === "pick" && state.offers[oi]) {
    selectOffer(state, state.offers[oi]);
    return;
  }
  if (oi >= 0 && state.phase === "place") {
    cancelPlace(state);
    return;
  }
  const cell = hitCell(state, layout, p.x, p.y);
  if (cell) {
    const it = itemAt(state, cell.x, cell.y);
    if (it && !(state.phase === "place" && state.selectedOffer?.type === "equip")) {
      const g = gridOrigin(state, layout);
      beginDrag(state, it.id, p.x, p.y, g.gx, g.gy, g.cell);
      return;
    }
    state.selectedId = it ? it.id : null;
  }
}

function onMove(e: TouchPoint) {
  const p = screenToView(layout, e.x, e.y);
  state.pointer = p;
  state.hoverCell = hitCell(state, layout, p.x, p.y);
}

function onUp() {
  const g = gridOrigin(state, layout);
  if (state.drag) {
    dropDrag(state, state.pointer.x, state.pointer.y, g.gx, g.gy, g.cell);
    return;
  }
  if (state.phase === "place" && state.selectedOffer?.type === "equip") {
    const { w, h } = sizeOf(state.selectedOffer.kind, state.previewRot);
    const px = state.pointer.x - (w * g.cell) / 2;
    const py = state.pointer.y - (h * g.cell) / 2;
    const cx = Math.round((px - g.gx) / g.cell);
    const cy = Math.round((py - g.gy) / g.cell);
    if (hitCell(state, layout, state.pointer.x, state.pointer.y) || canPlace(state, state.selectedOffer.kind, cx, cy, state.previewRot)) {
      tryPlace(state, cx, cy);
    }
  }
}

platform.onTouchStart(onDown);
platform.onTouchMove(onMove);
platform.onTouchEnd(onUp);
platform.onKeyDown((key) => {
  if (key === "r" || key === "R") rotatePreview(state);
  if (key === "Escape") cancelPlace(state);
  if (key === "Backspace" || key === "Delete") scrapSelected(state);
});

let last = performance.now();
function loop(now: number) {
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  update(state, dt);
  const { width, height, dpr } = platform.getSize();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, width, height);
  draw(ctx, state, layout);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
