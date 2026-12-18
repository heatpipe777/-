package com.goldenarchivew.sosanggongin;

import android.os.Bundle;
import android.view.View;
import android.webkit.WebView;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    public void onCreate(Bundle savedInstanceState) {
        // 구글 테스트 로봇(Play 출시 전 보고서) 기기면 광고를 띄우지 않으려고 확인하는 기능 (AdMob 무효 트래픽 방지)
        registerPlugin(RobotCheckPlugin.class);
        registerPlugin(NoticeAlertPlugin.class);
        super.onCreate(savedInstanceState);
        WebView webView = getBridge().getWebView();
        // 화면 끝에서 더 당길 때 화면 전체가 늘어났다 돌아오는(울렁거리는) 안드로이드 기본 효과를 꺼요
        // 시작 화면이 닫힌 직후 웹 화면이 처음 그려지기 전 잠깐 보이는 바탕을 크림색으로 (느린 폰에서 흰 화면 깜박임 방지)
        webView.setBackgroundColor(0xFFFFF7E8);
        webView.setOverScrollMode(View.OVER_SCROLL_NEVER);
        // 오른쪽에 잠깐씩 보이는 회색 스크롤 막대도 숨겨요
        webView.setVerticalScrollBarEnabled(false);
        webView.setHorizontalScrollBarEnabled(false);
    }
}
