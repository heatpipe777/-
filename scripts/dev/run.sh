#!/bin/bash
# 빌드·설치·실행을 한 번에 (에뮬레이터 Pixel_Test만 사용, 다른 기기·에뮬레이터는 건드리지 않아요)
#
# 사용법 (프로젝트 폴더에서):
#   bash scripts/dev/run.sh                         빌드 → 설치 → 앱 실행
#   bash scripts/dev/run.sh --shot 05_calc,12_news  … + 화면 캡처 (shots.mjs 이름, 결과: $SHOT_DIR)
#   bash scripts/dev/run.sh --audit 계산기,MY        … + 바뀐 화면만 배치 점검 (일반 폰 크기)
#   bash scripts/dev/run.sh --full-audit            … + 전체 점검 11조건 (출시 전 마지막에 한 번)
#   --no-build  빌드 없이 설치된 앱으로만
#   --stop      끝나면 Pixel_Test 끄기
# (set -e 쓰지 않아요: 기기 찾기 등에서 "없음"이 정상 결과일 수 있어요)
PROJ="/c/Users/미미/Desktop/github_desk/소상공인지원금"
ADB=/c/Android/Sdk/platform-tools/adb.exe
PKG=com.goldenarchivew.sosanggongin
SHOT_DIR="${SHOT_DIR:-$TEMP/badagage_shots}"
BUILD=1; SHOT=""; AUDIT=""; FULL=0; STOP=0
while [ $# -gt 0 ]; do
  case "$1" in
    --no-build) BUILD=0 ;;
    --shot) SHOT="$2"; shift ;;
    --audit) AUDIT="$2"; shift ;;
    --full-audit) FULL=1 ;;
    --stop) STOP=1 ;;
  esac
  shift
done

# 두 대로 나눠 돌릴 때: EMU_SERIAL=emulator-5556 AUDIT_PORT=9446 SIZES="태블릿" 
#   둘째 기기는 Pixel_Test.avd를 복사한 임시 AVD로 (★ -read-only로 켜면 멈춰요, 2026-12-19)
PORT=${AUDIT_PORT:-9444}; export AUDIT_PORT=$PORT PROBE_PORT=$PORT
find_emu() {
  [ -n "$EMU_SERIAL" ] && { echo $EMU_SERIAL; return; }
  for d in $($ADB devices | grep -o "^emulator-[0-9]*"); do
    [ "$($ADB -s $d emu avd name 2>/dev/null | head -1 | tr -d '\r')" = "Pixel_Test" ] && { echo $d; return; }
  done
  return 0
}

# adb 서버가 이 창의 출력을 붙잡지 않게 먼저 따로 띄워요
$ADB start-server </dev/null >/dev/null 2>&1

# 1) 빌드 (에뮬레이터 켜는 동안 같이) — 빠른 부팅(스냅샷) 사용: 끌 때 상태 저장, 다음에 몇 초 만에 켜짐
SERIAL=$(find_emu)
if [ -z "$SERIAL" ]; then
  echo "▶ Pixel_Test 켜는 중"
  (cd /c/Users/미미 && ANDROID_AVD_HOME="C:/Android/avd" nohup /c/Android/Sdk/emulator/emulator.exe -avd Pixel_Test -crash-report-mode never -no-boot-anim -gpu host </dev/null >/dev/null 2>&1 &)
fi
if [ $BUILD = 1 ]; then
  echo "▶ 빌드"
  (cd "$PROJ" && npm run android:sync 2>&1 | grep -iE "error|built in" ) || true
  # Gradle 백그라운드 프로그램이 출력 창을 잡고 있지 않게 결과를 파일로 받아요
  (cd "$PROJ/android" && ./gradlew.bat assembleDebug -q > "$TEMP/badagage_gradle.log" 2>&1 < /dev/null)
  grep -iE "error|failed" "$TEMP/badagage_gradle.log" && { echo "빌드 실패"; exit 1; }
fi
for i in $(seq 1 60); do SERIAL=$(find_emu); [ -n "$SERIAL" ] && break; sleep 5; done
[ -z "$SERIAL" ] && { echo "Pixel_Test를 찾지 못했어요"; exit 1; }
for i in $(seq 1 60); do [ "$($ADB -s $SERIAL shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = "1" ] && break; sleep 4; done
export ANDROID_SERIAL=$SERIAL
s() { MSYS_NO_PATHCONV=1 $ADB shell "$@"; }

# 2) 설치·실행
if [ $BUILD = 1 ]; then $ADB install -r "$PROJ/android/app/build/outputs/apk/debug/app-debug.apk" | tail -1; fi
connect() {
  s am force-stop $PKG; s monkey -p $PKG 1 >/dev/null 2>&1; sleep 12
  local S=$(s cat /proc/net/unix | grep -o "webview_devtools_remote_[0-9]*" | tail -1)
  # 받아가게 전용 포트 9444 (다른 작업방은 9333 — 건드리지 않아요)
  $ADB forward --remove tcp:$PORT >/dev/null 2>&1; $ADB forward tcp:$PORT localabstract:$S >/dev/null
}
connect
echo "▶ 실행 완료 ($SERIAL)"

# 3) 캡처
if [ -n "$SHOT" ]; then mkdir -p "$SHOT_DIR"; (cd "$PROJ" && node scripts/dev/shots.mjs "$SHOT_DIR" "$SHOT"); echo "캡처 폴더: $SHOT_DIR"; fi

# 4) 점검
anr() { MSYS_NO_PATHCONV=1 $ADB logcat -d -b events | grep -c "am_anr.*sosang" || true; }
if [ -n "$AUDIT" ]; then
  B=$(anr); (cd "$PROJ" && AUDIT_ONLY="$AUDIT" node scripts/layout-audit.mjs 2>&1 | grep -v "^✅"); echo "응답 없음(ANR): $(( $(anr) - B ))"
fi
if [ $FULL = 1 ]; then
  B=$(anr); OK=0
  # 모든 기종을 시험할 수 없으니, 실제 폰에서 문제가 났던 조건을 여기에 모아 매번 확인해요
  #  크기·밀도 / 다크모드(yes|no) / 글자 크기 — 갤럭시(360dp, 다크) S21에서 시스템 줄 아이콘 안 보임, S9(360dp)에서 아이콘 줄 겹침
  # 기종(눈건강365와 같은 목록): 갤럭시크게 360x800dp(사용자 폰 설정) · 작은폰 16:9 · 작고긴폰 20:9 · 일반폰 · 접는폰(펼침) · 태블릿 · 큰태블릿
  #  + 조건: 갤럭시크게는 다크 모드로(시스템 줄 아이콘 확인), 글자 크게 130%
  #  한 기종만 다시 볼 땐: SIZES=접는폰 bash scripts/dev/run.sh --no-build --full-audit
  for cfg in "갤럭시크게_다크 1080x2400 480 yes 1.0" "작은폰 720x1280 320 no 1.0" "작고긴폰 720x1600 320 no 1.0" "일반폰 reset reset no 1.0" "접는폰 1768x2208 420 no 1.0" "태블릿 1600x2560 320 no 1.0" "큰태블릿 2048x2732 320 no 1.0" "글자크게 1080x2400 480 no 1.3" "플립바깥 948x1048 360 no 1.0" "가로8인치 2048x1280 320 no 1.0" "가로13인치 2400x1350 240 no 1.0"; do
    [ -n "$SIZES" ] && ! echo "$cfg" | grep -q "$SIZES" && continue
    set -- $cfg; s wm size $2; s wm density $3; s cmd uimode night $4 >/dev/null; s settings put system font_scale $5; sleep 8; connect
    N=$((${N:-0}+1))
    out=$(cd "$PROJ" && node scripts/layout-audit.mjs 2>&1)
    echo "== $1: 통과 $(echo "$out" | grep -c '^✅') / $(echo "$out" | tail -1)"; echo "$out" | grep "^❌\|^   -" | head -10
    # 다크 모드처럼 시스템 줄 색이 바뀌는 조건: 아이콘이 바탕에 묻히지 않는지 캡처로 확인
    rm -f "$TEMP/sysbar_$PORT.png"; s screencap -p /sdcard/sysbar.png; MSYS_NO_PATHCONV=1 $ADB pull /sdcard/sysbar.png "$TEMP/sysbar_$PORT.png" >/dev/null 2>&1
    sb=$(cd "$PROJ" && node scripts/dev/sysbar_check.cjs "$TEMP/sysbar_$PORT.png"); echo "   $sb"
    case "$sb" in *"안 보임"*) ;; *) echo "$out" | grep -q "문제 없음" && OK=$((OK+1));; esac
  done
  s wm size reset; s wm density reset; s cmd uimode night no >/dev/null; s settings put system font_scale 1.0
  A=$(( $(anr) - B )); echo "전체 점검: $OK/$N 조건 통과, 응답 없음 $A"
  [ $OK = $N ] && [ $A = 0 ] && echo "PASS" > "$TEMP/badagage_full_audit_$PORT.txt" || echo "FAIL" > "$TEMP/badagage_full_audit_$PORT.txt"
fi

[ $STOP = 1 ] && $ADB -s $SERIAL emu kill >/dev/null && echo "▶ Pixel_Test 종료"
exit 0
