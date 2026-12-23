package de.versteckspiel;

import android.app.Activity;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.util.Locale;

/** Zeigt das Versteckspiel (assets/index.html) bildschirmfüllend, ganz ohne Internet. */
public class MainActivity extends Activity {
    private WebView web;
    private TextToSpeech tts;
    private volatile boolean ttsReady = false;

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);

        // Sprachausgabe des Handys für den Vorlese-Knopf
        tts = new TextToSpeech(this, status -> {
            if (status == TextToSpeech.SUCCESS) {
                int r = tts.setLanguage(Locale.GERMANY);
                if (r < 0) r = tts.setLanguage(Locale.GERMAN);
                ttsReady = r >= 0;
                tts.setSpeechRate(0.95f);
            }
        });

        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);          // Namen und Tiere merken
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setTextZoom(100);
        web.setWebViewClient(new WebViewClient());
        web.setBackgroundColor(0xFF8FD3F4);
        web.addJavascriptInterface(new Speech(), "AndroidTTS");
        setContentView(web);
        if (saved != null) web.restoreState(saved);
        else web.loadUrl("file:///android_asset/index.html");
    }

    /** Wird vom Spiel als window.AndroidTTS aufgerufen. */
    private class Speech {
        @JavascriptInterface
        public void speak(String text) {
            if (ttsReady && text != null) tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, "versteckspiel");
        }

        @JavascriptInterface
        public void stop() {
            if (ttsReady) tts.stop();
        }
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }

    @Override
    protected void onPause() {
        super.onPause();
        if (ttsReady) tts.stop();
    }

    @Override
    protected void onDestroy() {
        if (tts != null) tts.shutdown();
        super.onDestroy();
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
