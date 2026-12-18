package com.goldenarchivew.sosanggongin;

import android.os.Build;
import android.provider.Settings;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

// 구글 테스트 로봇 기기인지(Firebase Test Lab = Play 「출시 전 보고서」도 여기서 돌아감).
// 로봇이 광고를 누르면 AdMob 무효 트래픽 → 계정 정지(2026-11-29 실제로 29일 정지). 로봇 기기면 광고를 아예 띄우지 않음.
// 구글 안내: Settings.System "firebase.test.lab" == "true"
@CapacitorPlugin(name = "RobotCheck")
public class RobotCheckPlugin extends Plugin {
    @PluginMethod
    public void isRobot(PluginCall call) {
        boolean robot = false;
        try {
            robot = "true".equals(Settings.System.getString(getContext().getContentResolver(), "firebase.test.lab"));
        } catch (Exception e) { /* 못 읽으면 사람으로 봄 */ }
        JSObject r = new JSObject(); r.put("robot", robot); call.resolve(r);
    }

    // 에뮬레이터인지(광고 테스트 번호용) — 출시판을 에뮬레이터에 깔아도 실제 광고가 안 불리게(키트 「광고점검해」)
    @PluginMethod
    public void isEmulator(PluginCall call) {
        boolean emu = false;
        try {
            emu = Build.FINGERPRINT.startsWith("generic") || Build.FINGERPRINT.contains("emulator")
                || Build.HARDWARE.contains("goldfish") || Build.HARDWARE.contains("ranchu")
                || Build.PRODUCT.contains("sdk") || Build.PRODUCT.contains("emulator")
                || Build.MODEL.contains("Emulator") || Build.MODEL.contains("Android SDK built for");
        } catch (Exception e) { emu = true; /* 못 읽으면 안전하게 테스트 번호 */ }
        // 개발판(디버그)은 실제 폰에서도 테스트 번호 — 시험하다 내 광고를 부르는 일이 없게 (스토어에 올리는 출시판은 해당 없음)
        if ((getContext().getApplicationInfo().flags & android.content.pm.ApplicationInfo.FLAG_DEBUGGABLE) != 0) emu = true;
        JSObject r = new JSObject(); r.put("emulator", emu); call.resolve(r);
    }
}
