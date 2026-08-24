import {
  beginDrag,
  canPlace,
  cancelPlace,
  cycleFace,
  closeMenu,
  continueAfterAge,
  continueAfterPrivacy,
  createState,
  doubleSettle,
  dropDrag,
  giveUp,
  itemAt,
  meta,
  openCodex,
  openGoals,
  openQuests,
  openSettings,
  openShop,
  openTalents,
  rerollOffers,
  revive,
  rotatePreview,
  scrapSelected,
  selectOffer,
  selectBagItem,
  skipTutorial,
  startBattle,
  startCurrent,
  skipWave,
  tryPlace,
  update,
} from "./game";
import { clearTrackedEvents, track } from "./analytics";
import { getConfig } from "./config";
import { buyShop, buyTalent, claimAchievement, claimBonus, claimLogin, claimMilestone, claimOffline, claimQuest, markHidden, resetTutorial, resumeSession, saveMeta, type AchievementId, type ShopId, type TalentId } from "./meta";
import { sizeOf } from "./data";
import { platform } from "./platform/index";
import { computeLayout, draw, gridOrigin, hitBox, hitCell, hitOffer, screenToView, tutorialTarget } from "./render";
import type { TouchPoint } from "./platform/types";

platform.onError((error, context) => platform.reportError(error, context));
platform.onUnhandledRejection((error, context) => platform.reportError(error, context));

const canvas = platform.getCanvas();
const rawCtx = canvas.getContext("2d");
if (!rawCtx) throw new Error("no 2d");
const ctx = rawCtx;

const state = createState();
let layout = computeLayout(platform.getSize().width, platform.getSize().height);
let settingsRequest = 0;

function settingsResponse<T>(request: Promise<T>, message: (value: T) => string, duration = 1.6) {
  const current = ++settingsRequest;
  void request.then(
    (value) => {
      if (state.phase !== "settings" || current !== settingsRequest) return;
      state.message = message(value);
      state.messageT = duration;
    },
    (error) => {
      platform.reportError(error, { type: "settings-request" });
      if (state.phase !== "settings" || current !== settingsRequest) return;
      state.message = "平台请求失败";
      state.messageT = duration;
    },
  );
}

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
  if (state.phase === "age") {
    if (hitBox(layout.confirmBtn, p.x, p.y)) continueAfterAge(state);
    return;
  }
  if (state.phase === "privacy") {
    if (hitBox(layout.confirmBtn, p.x, p.y)) continueAfterPrivacy(state);
    if (hitBox(layout.privacyBtn, p.x, p.y)) {
      void platform.openPrivacyPolicy().then((ok) => {
        state.message = ok ? "已打开隐私政策" : "隐私政策尚未配置";
        state.messageT = 2;
      }).catch((error) => platform.reportError(error, { action: "privacy-policy" }));
    }
    return;
  }
  if (state.tutorialStep !== "none") {
    if (hitBox(layout.tutorialSkipBtn, p.x, p.y)) {
      skipTutorial(state);
      return;
    }
    const target = tutorialTarget(state, layout);
    if (target && !hitBox(target, p.x, p.y)) return;
  }
  if (state.phase === "talents" || state.phase === "quests" || state.phase === "settings" || state.phase === "shop" || state.phase === "codex" || state.phase === "goals") {
    if (hitBox(layout.backBtn, p.x, p.y)) {
      if (state.phase === "settings") settingsRequest++;
      closeMenu(state);
      return;
    }
    if (state.phase === "talents") {
      const row = layout.talentRows.find((r) => hitBox(r, p.x, p.y));
      if (row) {
        const err = buyTalent(meta, row.id as TalentId);
        state.message = err ?? "天赋已升级";
        state.messageT = 1.6;
        if (!err) track("talent_buy", { talent: row.id, gold: meta.gold });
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
        if (!err) track("shop_buy", { item: row.id, gold: meta.gold });
      }
    }
    if (state.phase === "settings" && hitBox(layout.dmgToggle, p.x, p.y)) {
      settingsRequest++;
      meta.showDmg = !meta.showDmg;
      saveMeta(meta);
    }
    if (state.phase === "settings" && hitBox(layout.tutorialResetBtn, p.x, p.y)) {
      settingsRequest++;
      resetTutorial(meta);
      state.message = "下次从第 1 关重看教学";
      state.messageT = 1.8;
    }
    if (state.phase === "settings" && hitBox(layout.analyticsClearBtn, p.x, p.y)) {
      settingsRequest++;
      clearTrackedEvents();
      state.message = "本地事件已清空";
      state.messageT = 1.6;
    }
    if (state.phase === "settings" && hitBox(layout.shareBtn, p.x, p.y)) {
      settingsResponse(platform.share(`我已经打到第 ${meta.bestStage} 关`, `stage=${meta.bestStage}`), (ok) => ok ? "分享已发起" : "当前平台不支持分享");
    }
    if (state.phase === "settings" && hitBox(layout.loginPlatformBtn, p.x, p.y)) {
      settingsResponse(platform.login(), (res) => res.ok ? "平台登录成功" : res.message ?? "登录失败");
    }
    if (state.phase === "settings" && hitBox(layout.customerBtn, p.x, p.y)) {
      settingsResponse(platform.openCustomerService(), (ok) => ok ? "已打开客服" : "当前平台不支持客服");
    }
    if (state.phase === "settings" && hitBox(layout.updateBtn, p.x, p.y)) {
      settingsResponse(platform.checkForUpdate(), (res) => res.hasUpdate ? "发现更新，平台将自动应用" : res.message ?? "已是最新版本", 1.8);
    }
    if (state.phase === "goals") {
      const milestone = layout.milestoneRows.find((r) => hitBox(r, p.x, p.y));
      if (milestone) {
        const err = claimMilestone(meta, milestone.stage);
        state.message = err ?? "宝箱已领取";
        state.messageT = 1.6;
      }
      const achievement = layout.achievementRows.find((r) => hitBox(r, p.x, p.y));
      if (achievement) {
        const err = claimAchievement(meta, achievement.id as AchievementId);
        state.message = err ?? "成就已领取";
        state.messageT = 1.6;
      }
    }
    return;
  }
  if (state.phase === "map" || state.phase === "clear") {
    if (state.phase === "clear" && !state.ad.doubleUsed && hitBox(layout.clearDoubleBtn, p.x, p.y)) {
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
      settingsRequest++;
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
    if (hitBox(layout.goalsBtn, p.x, p.y)) {
      openGoals(state);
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
    if (!state.ad.reviveUsed && !state.settled && !state.runEnded && hitBox(layout.reviveBtn, p.x, p.y)) {
      void revive(state);
      return;
    }
    if (!state.ad.doubleUsed && hitBox(layout.doubleBtn, p.x, p.y)) {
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
  if (state.phase === "battle" && state.stage >= getConfig().ads.allowSkipWaveFromStage && !state.ad.skipUsed && hitBox(layout.skipWaveBtn, p.x, p.y)) {
    void skipWave(state);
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
  if (state.phase === "pick" && (state.ad.rerollWave !== state.wave || meta.tickets > 0) && hitBox(layout.rerollBtn, p.x, p.y)) {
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
    selectBagItem(state, it ? it.id : null);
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
platform.onHide(() => {
  if (meta.privacyAccepted) markHidden(meta);
});
platform.onShow(() => {
  if (meta.privacyAccepted) resumeSession(meta);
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
