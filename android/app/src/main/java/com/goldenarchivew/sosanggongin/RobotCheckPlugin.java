package com.goldenarchivew.sosanggongin;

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
}
