package com.goldenarchivew.sosanggongin;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import androidx.annotation.NonNull;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.work.BackoffPolicy;
import androidx.work.Constraints;
import androidx.work.ExistingWorkPolicy;
import androidx.work.NetworkType;
import androidx.work.OneTimeWorkRequest;
import androidx.work.WorkManager;
import androidx.work.Worker;
import androidx.work.WorkerParameters;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.concurrent.TimeUnit;
import org.json.JSONArray;
import org.json.JSONObject;

// 하루 한 번(고른 시각 무렵) 공고 파일을 받아 새로 올라온 공고를 한 개의 알림으로 묶어 알려요. 공고 제목은 원문 그대로
public class NoticeAlertWorker extends Worker {

    static final String NAME = "noticeAlert";
    static final String CONFIG = "config";
    static final String KNOWN = "known";
    static final String EXTRA_OPEN = "noticeOpen"; // 공고 번호, 여러 건이면 빈 글
    private static final String FILE = "https://raw.githubusercontent.com/heatpipe777/-/main/data/notices.json";
    private static final int NOTIFICATION_ID = 880001;
    private static final int FRESH_DAYS = 7;
    private static final int MAX_KNOWN = 3000;

    public NoticeAlertWorker(@NonNull Context context, @NonNull WorkerParameters params) {
        super(context, params);
    }

    static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences("notice_alert", Context.MODE_PRIVATE);
    }

    static void enqueue(Context c, long delayMs, ExistingWorkPolicy policy) {
        OneTimeWorkRequest work = new OneTimeWorkRequest.Builder(NoticeAlertWorker.class)
            .setInitialDelay(Math.max(0, delayMs), TimeUnit.MILLISECONDS)
            .setConstraints(new Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build())
            .setBackoffCriteria(BackoffPolicy.LINEAR, 10, TimeUnit.MINUTES)
            .build();
        WorkManager.getInstance(c).enqueueUniqueWork(NAME, policy, work);
    }

    // 다음 알림 시각: 고른 시각, 알림 안 받는 요일은 건너뛰어요 (그 공고는 다음 받는 날에 함께 알려요)
    static void schedule(Context c, JSONObject config, ExistingWorkPolicy policy) {
        Calendar at = Calendar.getInstance();
        long now = at.getTimeInMillis();
        at.set(Calendar.HOUR_OF_DAY, config.optInt("hour", 9));
        at.set(Calendar.MINUTE, 0);
        at.set(Calendar.SECOND, 0);
        at.set(Calendar.MILLISECOND, 0);
        for (int i = 0; i < 8 && (at.getTimeInMillis() <= now || isRestDay(config, at)); i++) at.add(Calendar.DATE, 1);
        enqueue(c, at.getTimeInMillis() - now, policy);
    }

    private static boolean isRestDay(JSONObject config, Calendar day) {
        return contains(config.optJSONArray("restDays"), String.valueOf(day.get(Calendar.DAY_OF_WEEK) - 1)); // 0=일요일
    }

    // 휴대폰 절전 때문에 늦어져 방해금지 시간·쉬는 요일이 됐으면 보내지 않아요
    private static boolean isQuietNow(JSONObject config) {
        Calendar now = Calendar.getInstance();
        if (isRestDay(config, now)) return true;
        int h = now.get(Calendar.HOUR_OF_DAY);
        return config.optBoolean("quiet") && (h >= config.optInt("quietStart", 22) || h < config.optInt("quietEnd", 8));
    }

    private static boolean contains(JSONArray a, String v) {
        for (int i = 0; a != null && i < a.length(); i++) if (v.equals(a.optString(i))) return true;
        return false;
    }

    @NonNull
    @Override
    public Result doWork() {
        Context c = getApplicationContext();
        JSONObject config;
        try {
            config = new JSONObject(prefs(c).getString(CONFIG, ""));
        } catch (Exception e) {
            return Result.success(); // 꺼져 있음
        }
        try {
            if (!isQuietNow(config) && NotificationManagerCompat.from(c).areNotificationsEnabled()) check(c, config);
        } catch (Exception e) {
            // 인터넷 끊김 등: 10분·20분 뒤 다시, 그래도 안 되면 내일 (못 알린 공고는 그때 함께)
            if (getRunAttemptCount() < 2) return Result.retry();
        }
        if (!isStopped()) schedule(c, config, ExistingWorkPolicy.APPEND_OR_REPLACE);
        return Result.success();
    }

    private void check(Context c, JSONObject config) throws Exception {
        JSONObject file = new JSONObject(download());
        JSONArray items = file.getJSONArray("items");
        if (file.optInt("schema") != 1 || items.length() < 50) throw new IllegalStateException("공고 파일 형식");

        SimpleDateFormat day = new SimpleDateFormat("yyyy-MM-dd", Locale.US);
        Calendar cal = Calendar.getInstance();
        String today = day.format(cal.getTime());
        cal.add(Calendar.DATE, -FRESH_DAYS);
        String oldest = day.format(cal.getTime());

        String region = config.optString("region", "전체");
        JSONArray fields = config.optJSONArray("fields");
        Set<String> known = new HashSet<>(prefs(c).getStringSet(KNOWN, new HashSet<>()));
        List<JSONObject> fresh = new ArrayList<>();
        for (int i = 0; i < items.length(); i++) {
            JSONObject n = items.getJSONObject(i);
            if (!known.add(n.getString("id"))) continue;
            if (n.optString("posted").compareTo(oldest) < 0) continue;
            String end = n.optString("end");
            if (!end.isEmpty() && end.compareTo(today) < 0) continue;
            JSONArray regions = n.optJSONArray("regions");
            if (!"전체".equals(region) && !contains(regions, "전국") && !contains(regions, region)) continue;
            if (fields != null && fields.length() > 0 && !contains(fields, n.optString("field"))) continue;
            fresh.add(n);
        }
        if (isStopped()) return; // 확인하는 사이 설정을 바꾸거나 껐어요
        if (!fresh.isEmpty()) show(c, config, region, fresh);
        List<String> ids = new ArrayList<>(known);
        Collections.sort(ids, Collections.reverseOrder());
        prefs(c).edit().putStringSet(KNOWN, new HashSet<>(ids.subList(0, Math.min(ids.size(), MAX_KNOWN)))).commit();
    }

    private static String download() throws Exception {
        HttpURLConnection http = (HttpURLConnection) new URL(FILE + "?t=" + System.currentTimeMillis() / 60000).openConnection();
        try {
            http.setConnectTimeout(10000);
            http.setReadTimeout(20000);
            if (http.getResponseCode() != 200) throw new IllegalStateException("HTTP " + http.getResponseCode());
            try (InputStream in = http.getInputStream()) {
                ByteArrayOutputStream out = new ByteArrayOutputStream();
                byte[] buf = new byte[16384];
                for (int n; (n = in.read(buf)) > 0; ) out.write(buf, 0, n);
                return out.toString("UTF-8");
            }
        } finally {
            http.disconnect();
        }
    }

    private static void show(Context c, JSONObject config, String region, List<JSONObject> fresh) {
        int count = fresh.size();
        String first = fresh.get(0).optString("title");
        String where = "전체".equals(region) ? "" : region + "·전국 ";
        String channel = config.optString("channelId", "ba_111");
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationManager m = c.getSystemService(NotificationManager.class);
            // 보통은 앱이 먼저 만들어 둬요. 없으면 알림이 아예 안 떠서 기본 모양으로 만들어요
            if (m.getNotificationChannel(channel) == null) {
                m.createNotificationChannel(new NotificationChannel(channel, "마감·새 공고·일정 알림", NotificationManager.IMPORTANCE_DEFAULT));
            }
        }
        Intent open = new Intent(c, MainActivity.class)
            .setAction(Intent.ACTION_MAIN)
            .addCategory(Intent.CATEGORY_LAUNCHER)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP)
            .putExtra(EXTRA_OPEN, count == 1 ? fresh.get(0).optString("id") : "");
        PendingIntent tap = PendingIntent.getActivity(c, NOTIFICATION_ID, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        NotificationCompat.Builder b = new NotificationCompat.Builder(c, channel)
            .setSmallIcon(R.drawable.ic_stat_notify)
            .setColor(config.optInt("color", 0xFF3D63DD))
            .setContentTitle(where + "새 공고 " + count + "건")
            .setContentText(count == 1 ? first : first + " 외 " + (count - 1) + "건")
            .setContentIntent(tap)
            .setAutoCancel(true)
            // 안드로이드 7용 (8부터는 알림 채널 설정을 따라요)
            .setPriority(config.optBoolean("popup", true) ? NotificationCompat.PRIORITY_HIGH : NotificationCompat.PRIORITY_DEFAULT)
            .setDefaults((config.optBoolean("sound", true) ? NotificationCompat.DEFAULT_SOUND : 0) | (config.optBoolean("vibe", true) ? NotificationCompat.DEFAULT_VIBRATE : 0));
        if (count == 1) {
            b.setStyle(new NotificationCompat.BigTextStyle().bigText(first));
        } else {
            NotificationCompat.InboxStyle lines = new NotificationCompat.InboxStyle();
            for (int i = 0; i < Math.min(count, 5); i++) lines.addLine("· " + fresh.get(i).optString("title"));
            if (count > 5) lines.setSummaryText("외 " + (count - 5) + "건 더");
            b.setStyle(lines);
        }
        try {
            NotificationManagerCompat.from(c).notify(NOTIFICATION_ID, b.build());
        } catch (SecurityException e) {
            // 그사이 권한이 꺼졌어요
        }
    }
}
