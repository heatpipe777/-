// 앱 안 업데이트 창 (2026-12-20, 키트 방식 — 네모와 그림 색칠하기·눈건강365와 같음)
// · 켤 때·돌아올 때 Play에 새 버전이 있으면 홈에서 창을 띄워요
// · 「지금 업데이트」 = 앱 안에서 바로(Google 업데이트 화면), 안 되면 스토어 열기 · 「나중에」 = 그 버전은 하루 한 번만 다시 물어요
// · Play에서 설치한 앱에서만 동작해요 (개발용 앱은 조용히 넘어감). 점검용: window.__showUpd()
import { Capacitor } from "@capacitor/core";
import { AppUpdate, AppUpdateAvailability, AppUpdateResultCode } from "@capawesome/capacitor-app-update";

const KEY = "updAsk"; // { v: 물어본 versionCode, day }
const today = () => new Date().toLocaleDateString("sv");
const read = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "{}") || {};
  } catch (e) {
    return {};
  }
};
let resumed = false; // 하다 만 업데이트 이어 하기는 앱을 켤 때마다 한 번만 (취소해도 계속 뜨지 않게)

// 결과: null(보여 줄 것 없음) | { v: 새 versionCode, now: 앱 안에서 바로 가능 }
export async function checkUpdate() {
  if (!Capacitor.isNativePlatform()) return null;
  try {
    const i = await AppUpdate.getAppUpdateInfo();
    if (i.updateAvailability === AppUpdateAvailability.UPDATE_IN_PROGRESS) {
      if (!resumed) AppUpdate.performImmediateUpdate().catch(() => {});
      resumed = true;
      return null;
    }
    if (i.updateAvailability !== AppUpdateAvailability.UPDATE_AVAILABLE) return null;
    const v = +i.availableVersionCode || 0;
    const r = read();
    if (r.v === v && r.day === today()) return null; // 오늘 이미 「나중에」
    return { v, now: !!i.immediateUpdateAllowed };
  } catch (e) {
    return null; // Play에서 설치 안 한 앱·Play 서비스 없음·인터넷 없음
  }
}

export const updateLater = (v) => {
  try {
    localStorage.setItem(KEY, JSON.stringify({ v, day: today() }));
  } catch (e) {
    // 저장 못 하면 다음에 또 물어도 괜찮아요
  }
};

export async function doUpdate(info) {
  if (info?.now) {
    try {
      resumed = true;
      const { code } = await AppUpdate.performImmediateUpdate();
      if (code === AppUpdateResultCode.OK || code === AppUpdateResultCode.CANCELED) return; // 사용자가 취소하면 스토어로 보내지 않아요
    } catch (e) {
      // 아래 스토어로
    }
  }
  await AppUpdate.openAppStore().catch(() => {});
}
