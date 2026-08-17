import {
  beginDrag,
  cancelPlace,
  createState,
  dropDrag,
  itemAt,
  restart,
  rotatePreview,
  scrapSelected,
  selectOffer,
  startBattle,
  tryPlace,
  update,
} from "./game";
import { computeLayout, draw, hitBox, hitCell, hitOffer, screenToView } from "./render";

const canvas = document.getElementById("game") as HTMLCanvasElement;
const ctx = canvas.getContext("2d");
if (!ctx) throw new Error("no 2d");

const state = createState();
let layout = computeLayout(innerWidth, innerHeight);

function resize() {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  canvas.width = innerWidth * dpr;
  canvas.height = innerHeight * dpr;
  layout = computeLayout(innerWidth, innerHeight);
}
resize();
addEventListener("resize", resize);

function onDown(e: PointerEvent) {
  const p = screenToView(layout, e.clientX, e.clientY);
  if (state.phase === "dead" || state.phase === "win") {
    restart(state);
    return;
  }
  if (e.button === 2) {
    cancelPlace(state);
    state.drag = null;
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
      beginDrag(state, it.id, cell.x, cell.y);
      return;
    }
    if (state.phase === "place") {
      tryPlace(state, cell.x, cell.y);
      return;
    }
    state.selectedId = it ? it.id : null;
  }
}

function onMove(e: PointerEvent) {
  const p = screenToView(layout, e.clientX, e.clientY);
  state.hoverCell = hitCell(state, layout, p.x, p.y);
}

function onUp() {
  if (state.drag && state.hoverCell) dropDrag(state, state.hoverCell.x, state.hoverCell.y);
  else state.drag = null;
}

canvas.addEventListener("pointerdown", onDown);
canvas.addEventListener("pointermove", onMove);
canvas.addEventListener("pointerup", onUp);
canvas.addEventListener("pointercancel", onUp);
canvas.addEventListener("contextmenu", (e) => e.preventDefault());
addEventListener("keydown", (e) => {
  if (e.key === "r" || e.key === "R") rotatePreview(state);
  if (e.key === "Escape") cancelPlace(state);
  if (e.key === "Backspace" || e.key === "Delete") scrapSelected(state);
});

let last = performance.now();
function loop(now: number) {
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  update(state, dt);
  const dpr = Math.min(devicePixelRatio || 1, 2);
  ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx!.clearRect(0, 0, innerWidth, innerHeight);
  draw(ctx!, state, layout);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
