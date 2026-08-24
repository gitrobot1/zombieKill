import { execFileSync } from "node:child_process";
import { readFileSync, statSync } from "node:fs";
import { resolve } from "node:path";

type Target = "wx" | "tt";

const target = process.argv[2] as Target | undefined;
const strict = process.argv.includes("--strict");

if (target !== "wx" && target !== "tt") {
  throw new Error("用法: tsx scripts/verify-minigame.ts <wx|tt> [--strict]");
}

const targetAdVariable = target === "wx" ? "VITE_WX_AD_REWARD_ID" : "VITE_TT_AD_REWARD_ID";
const adId = process.env[targetAdVariable]?.trim() ?? "";
const privacyUrl = process.env.VITE_PRIVACY_POLICY_URL?.trim() ?? "";
const adPlaceholder = adId.length < 6 || /^(test|demo|placeholder|your[-_ ]?ad|foo$)/i.test(adId);
const privacyPlaceholder = !isProductionUrl(privacyUrl);

if (strict) {
  assert(!adPlaceholder, `正式发布校验需要非占位 ${targetAdVariable}`);
  assert(!privacyPlaceholder, "正式发布校验需要有效的 HTTPS VITE_PRIVACY_POLICY_URL");
  execFileSync(resolve("node_modules/.bin/vite"), ["build", "--config", "vite.minigame.config.ts"], {
    env: { ...process.env, VITE_PLATFORM: target },
    stdio: "inherit",
  });
}

const dir = resolve(target === "wx" ? "minigame-wx" : "minigame-tt");
const gameFile = resolve(dir, "game.js");
const gameSource = readFileSync(gameFile, "utf8");
const gameConfig = json(resolve(dir, "game.json"));
const projectConfig = json(resolve(dir, "project.config.json"));
const size = statSync(gameFile).size;

assert(size > 1_000, `${gameFile} 体积异常: ${size} bytes`);
assert(size < 4 * 1024 * 1024, `${gameFile} 超过 4MB: ${size} bytes`);
assert(gameConfig.deviceOrientation === "portrait", "game.json 必须配置 portrait");
assert(gameConfig.showStatusBar === false, "game.json 必须隐藏状态栏");
assert(typeof projectConfig.appid === "string" && projectConfig.appid.length > 0, "project.config.json 缺少 appid");
assert(projectConfig.projectname === "zombieKill", "projectname 必须为 zombieKill");

if (target === "wx") {
  assert(projectConfig.compileType === "game", "微信 compileType 必须为 game");
}

const placeholder = target === "wx" ? projectConfig.appid === "touristappid" : projectConfig.appid === "testAppId";
if (strict) {
  assert(!placeholder, `${target} 仍在使用占位 AppID，不能作为正式发布包`);
  assert(gameSource.includes(adId), `${target} 当前构建未包含 VITE_AD_REWARD_ID`);
  assert(gameSource.includes(privacyUrl), `${target} 当前构建未包含 VITE_PRIVACY_POLICY_URL`);
}

const label = target === "wx" ? "微信" : "抖音";
const placeholders = [
  placeholder ? "AppID" : "",
  adPlaceholder ? "激励广告 ID" : "",
  privacyPlaceholder ? "隐私政策 URL" : "",
].filter(Boolean);
console.log(`${label}小游戏包校验通过: ${(size / 1024).toFixed(1)} KiB${placeholders.length ? `（占位配置: ${placeholders.join("、")}）` : ""}`);

function json(path: string): Record<string, unknown> {
  return JSON.parse(readFileSync(path, "utf8")) as Record<string, unknown>;
}

function assert(value: unknown, message: string): asserts value {
  if (!value) throw new Error(message);
}

function isProductionUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:"
      && !/^(localhost|127\.0\.0\.1)$/.test(url.hostname)
      && !url.hostname.endsWith(".invalid")
      && !/(example\.(com|org|net)|placeholder)/i.test(url.hostname + url.pathname);
  } catch {
    return false;
  }
}
