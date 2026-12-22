package de.versteckspiel;

import android.app.Activity;
import android.os.Bundle;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

/** Zeigt das Versteckspiel (assets/index.html) bildschirmfüllend, ganz ohne Internet. */
public class MainActivity extends Activity {
    private WebView web;

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);          // Namen und Tiere merken
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setTextZoom(100);
        web.setWebViewClient(new WebViewClient());
        web.setBackgroundColor(0xFF8FD3F4);
        setContentView(web);
        if (saved != null) web.restoreState(saved);
        else web.loadUrl("file:///android_asset/index.html");
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }

    /** Zurück-Taste: erst eine Ebene zurück im Haus (Raum → Etage → Haus), dann die App verlassen. */
    @Override
    public void onBackPressed() {
        web.evaluateJavascript(
            "(function(){var b=document.querySelectorAll('.crumbs button');" +
            "if(b.length>1){b[b.length-2].click();return true}return false})()",
            v -> { if (!"true".equals(v)) MainActivity.super.onBackPressed(); });
    }
}
