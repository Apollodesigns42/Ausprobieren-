package de.apollo.prospekte;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.DownloadListener;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.ProgressBar;
import android.widget.TextView;

/**
 * Zeigt die Prospekte-App (assets/index.html) an. Händler- und Prospektseiten
 * öffnen sich in derselben Ansicht; die Zurück-Taste führt zurück zur Übersicht.
 * Ein Tipp auf „Übersicht“ oben springt direkt zur Startseite.
 */
public class MainActivity extends Activity {
    private static final String HOME = "file:///android_asset/index.html";
    private WebView web;
    private ProgressBar progress;
    private TextView homeBtn;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().setStatusBarColor(Color.parseColor("#C7341F"));

        FrameLayout root = new FrameLayout(this);
        web = new WebView(this);
        root.addView(web, new FrameLayout.LayoutParams(-1, -1));

        progress = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal);
        progress.setMax(100);
        progress.setVisibility(View.GONE);
        FrameLayout.LayoutParams pl = new FrameLayout.LayoutParams(-1, dp(4));
        pl.gravity = Gravity.TOP;
        root.addView(progress, pl);

        homeBtn = new TextView(this);
        homeBtn.setText("‹ Übersicht");
        homeBtn.setTextColor(Color.WHITE);
        homeBtn.setTextSize(15);
        homeBtn.setPadding(dp(16), dp(10), dp(18), dp(10));
        android.graphics.drawable.GradientDrawable bg = new android.graphics.drawable.GradientDrawable();
        bg.setColor(Color.parseColor("#E8432E"));
        bg.setCornerRadius(dp(24));
        homeBtn.setBackground(bg);
        homeBtn.setElevation(dp(6));
        homeBtn.setVisibility(View.GONE);
        FrameLayout.LayoutParams hl = new FrameLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        hl.gravity = Gravity.BOTTOM | Gravity.START;
        hl.setMargins(dp(16), 0, 0, dp(20));
        root.addView(homeBtn, hl);
        homeBtn.setOnClickListener(new View.OnClickListener() {
            @Override public void onClick(View v) { goHome(); }
        });

        setContentView(root);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setLoadWithOverviewMode(true);
        s.setUseWideViewPort(true);
        s.setBuiltInZoomControls(true);
        s.setDisplayZoomControls(false);
        s.setSupportMultipleWindows(false);
        s.setJavaScriptCanOpenWindowsAutomatically(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE);

        web.setWebViewClient(new WebViewClient() {
            @SuppressWarnings("deprecation")
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, String url) {
                return handle(url);
            }
            @Override
            public void onPageStarted(WebView view, String url, Bitmap favicon) {
                homeBtn.setVisibility(url != null && url.startsWith("file:") ? View.GONE : View.VISIBLE);
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onProgressChanged(WebView view, int p) {
                progress.setProgress(p);
                progress.setVisibility(p < 100 ? View.VISIBLE : View.GONE);
            }
        });
        web.setDownloadListener(new DownloadListener() {
            @Override
            public void onDownloadStart(String url, String ua, String cd, String mime, long len) {
                openExternal(url);
            }
        });

        if (state != null) web.restoreState(state);
        else web.loadUrl(HOME);
    }

    private boolean handle(String url) {
        if (url.startsWith("http://") || url.startsWith("https://") || url.startsWith("file:")) {
            return false; // in der App anzeigen
        }
        if (url.startsWith("intent:")) {
            try {
                Intent i = Intent.parseUri(url, Intent.URI_INTENT_SCHEME);
                startActivity(i);
            } catch (Exception e) {
                // Kein passendes Programm: ignorieren
            }
            return true;
        }
        openExternal(url);
        return true;
    }

    private void openExternal(String url) {
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)));
        } catch (ActivityNotFoundException e) {
            // nichts zu tun
        }
    }

    private void goHome() {
        web.loadUrl(HOME);
        web.postDelayed(new Runnable() {
            @Override public void run() { web.clearHistory(); }
        }, 600);
    }

    private int dp(int v) {
        return Math.round(v * getResources().getDisplayMetrics().density);
    }

    @Override
    public void onBackPressed() {
        if (web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }
}
