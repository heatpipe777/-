# R8 보호 규칙 — Capacitor는 플러그인을 이름(리플렉션)으로 부르므로 지우거나 이름을 바꾸면 안 됨
-keepattributes *Annotation*,Signature,InnerClasses,EnclosingMethod,SourceFile,LineNumberTable

-keep class com.getcapacitor.** { *; }
-keep @com.getcapacitor.annotation.CapacitorPlugin class * { *; }
-keep class * extends com.getcapacitor.Plugin { *; }
-keep class com.capacitorjs.plugins.** { *; }
-keep class org.apache.cordova.** { *; }

# 앱 자체 코드 (MainActivity, RobotCheckPlugin)
-keep class com.goldenarchivew.sosanggongin.** { *; }

-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}

# 광고 SDK가 쓰는 WorkManager 저장소 — 지워지면 출시판이 켜자마자 꺼짐
-keep class * extends androidx.room.RoomDatabase { <init>(); }
-keep class androidx.work.impl.WorkDatabase_Impl { *; }
-keep class * extends androidx.work.InputMerger { <init>(); }
