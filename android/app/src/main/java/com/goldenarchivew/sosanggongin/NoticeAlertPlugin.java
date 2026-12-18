package com.goldenarchivew.sosanggongin;

import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ApplicationInfo;
import androidx.work.ExistingWorkPolicy;
import androidx.work.WorkManager;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.HashSet;
import java.util.Set;

// 새 공고 알림 — 앱이 설정(지역·분야·시각)을 넘겨주면 NoticeAlertWorker가 하루 한 번 공고 파일을 받아 새 공고만 알려요.
// 서버 없음: 설정과 이미 본 공고 번호는 이 휴대폰 안에만 있어요
@CapacitorPlugin(name = "NoticeAlert")
public class NoticeAlertPlugin extends Plugin {

    @Override
    public void load() {
        if (getActivity() != null) handleTap(getActivity().getIntent());
    }

    @Override
    protected void handleOnNewIntent(Intent intent) {
        super.handleOnNewIntent(intent);
        handleTap(intent);
    }

    // 알림을 눌러 들어왔으면 앱 화면에 전달 (화면이 아직 안 떴으면 뜰 때까지 들고 있어요)
    private void handleTap(Intent intent) {
        if (intent == null || !intent.hasExtra(NoticeAlertWorker.EXTRA_OPEN)) return;
        String id = intent.getStringExtra(NoticeAlertWorker.EXTRA_OPEN);
        intent.removeExtra(NoticeAlertWorker.EXTRA_OPEN);
        // 최근 앱 목록에서 다시 열 때는 예전 알림이 그대로 따라와서 무시해요
        if ((intent.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0) return;
        JSObject r = new JSObject();
        r.put("id", id);
        notifyListeners("noticeOpen", r, true);
    }

    @PluginMethod
    public void configure(PluginCall call) {
        SharedPreferences prefs = NoticeAlertWorker.prefs(getContext());
        WorkManager wm = WorkManager.getInstance(getContext());
        JSObject config = call.getObject("config");
        if (config == null) { // 끄기
            wm.cancelUniqueWork(NoticeAlertWorker.NAME);
            prefs.edit().clear().apply();
            call.resolve();
            return;
        }
        SharedPreferences.Editor e = prefs.edit();
        // 처음 켤 때 이미 올라와 있던 공고는 "새 공고"가 아니에요
        if (!prefs.contains(NoticeAlertWorker.KNOWN)) {
            Set<String> known = new HashSet<>();
            JSArray ids = call.getArray("known", new JSArray());
            for (int i = 0; i < ids.length(); i++) known.add(ids.optString(i));
            e.putStringSet(NoticeAlertWorker.KNOWN, known);
        }
        String text = config.toString();
        boolean same = text.equals(prefs.getString(NoticeAlertWorker.CONFIG, null));
        // 예약보다 먼저 저장돼 있어야 해서 commit
        e.putString(NoticeAlertWorker.CONFIG, text).commit();
        // 설정이 그대로면 예약을 건드리지 않아요 (앱을 열 때마다 내일로 밀리지 않게)
        NoticeAlertWorker.schedule(getContext(), config, same ? ExistingWorkPolicy.KEEP : ExistingWorkPolicy.REPLACE);
        call.resolve();
    }

    // 개발판 시험용: 가장 최근 공고 몇 건을 "아직 못 본 것"으로 돌리고 몇 초 뒤 바로 확인 (출시판에서는 아무 일도 안 해요)
    @PluginMethod
    public void test(PluginCall call) {
        if ((getContext().getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) == 0) {
            call.reject("debug only");
            return;
        }
        SharedPreferences prefs = NoticeAlertWorker.prefs(getContext());
        Set<String> known = new HashSet<>(prefs.getStringSet(NoticeAlertWorker.KNOWN, new HashSet<>()));
        JSArray forget = call.getArray("forget", new JSArray());
        for (int i = 0; i < forget.length(); i++) known.remove(forget.optString(i));
        prefs.edit().putStringSet(NoticeAlertWorker.KNOWN, known).commit();
        NoticeAlertWorker.enqueue(getContext(), call.getInt("seconds", 5) * 1000L, ExistingWorkPolicy.REPLACE);
        call.resolve();
    }
}
