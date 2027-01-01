package eu.twofuture.domov;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.drawable.Drawable;
import android.net.Uri;
import android.os.Bundle;
import android.os.SystemClock;
import android.provider.Browser;
import android.provider.Settings;
import android.util.Log;
import android.view.KeyEvent;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.InetAddress;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import java.util.TreeMap;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

public class MainActivity extends Activity {
    /** Vlastná adresa stránky; požiadavky na ňu nikdy neopustia zariadenie. */
    private static final String HOST = "launcher.invalid";
    private static final String SILK = "com.amazon.cloud9";
    private WebView web;
    private StateServer server;
    private SharedPreferences prefs;
    private volatile String state = "null", hist = "null";

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        prefs = getSharedPreferences("launcher", MODE_PRIVATE);
        state = prefs.getString("state", "null");
        hist = prefs.getString("hist", "null");
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(12, 24, 51));
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setUseWideViewPort(true);
        s.setLoadWithOverviewMode(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setTextZoom(100);
        web.setWebViewClient(new Client());
        web.addJavascriptInterface(new Bridge(), "TV");
        setContentView(web);
        web.loadUrl("http://" + HOST + "/index.html");
        server = new StateServer(this::onState);
        server.start();
    }

    @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); js("goHome()"); }
    @Override protected void onResume() { super.onResume(); HomeService.pausedUntil = 0; web.onResume(); web.requestFocus(); js("resume()"); }
    @Override protected void onPause() { js("pause()"); web.onPause(); super.onPause(); }
    @Override public void onBackPressed() { js("back()"); }
    @Override protected void onDestroy() { server.close(); web.destroy(); super.onDestroy(); }

    /** OK a Menu rieši stránka sama, aby vedela rozlíšiť krátke a dlhé stlačenie. */
    @Override public boolean dispatchKeyEvent(KeyEvent e) {
        int k = e.getKeyCode();
        if (k == KeyEvent.KEYCODE_DPAD_CENTER || k == KeyEvent.KEYCODE_ENTER || k == KeyEvent.KEYCODE_NUMPAD_ENTER) {
            if (e.getAction() == KeyEvent.ACTION_DOWN) { if (e.getRepeatCount() == 0) js("okDown()"); }
            else if (e.getAction() == KeyEvent.ACTION_UP) js("okUp()");
            return true;
        }
        if (k == KeyEvent.KEYCODE_MENU) { if (e.getAction() == KeyEvent.ACTION_UP) js("menuKey()"); return true; }
        return super.dispatchKeyEvent(e);
    }

    private void js(String code) { web.evaluateJavascript("window.ready&&" + code, null); }

    /** Prijme údaje iba od prvého odosielateľa (Home Assistant), ostatné zariadenia v sieti odmietne. */
    private boolean onState(InetAddress from, String json) {
        String ip = from.getHostAddress(), known = prefs.getString("ha", null);
        if (known != null && !known.equals(ip)) return false;
        boolean history;
        try { history = new JSONObject(json).has("hist"); } catch (JSONException e) { return false; }
        if (history) { // história energií a odvoz odpadu chodia zriedka a samostatne
            hist = json;
            prefs.edit().putString("ha", ip).putString("hist", json).apply();
            runOnUiThread(() -> js("onHist()"));
            return true;
        }
        state = json;
        prefs.edit().putString("ha", ip).putString("state", json).apply();
        runOnUiThread(() -> js("onState()"));
        return true;
    }

    private Intent launchIntent(String pkg) {
        PackageManager pm = getPackageManager();
        Intent i = pm.getLeanbackLaunchIntentForPackage(pkg);
        return i != null ? i : pm.getLaunchIntentForPackage(pkg);
    }

    private class Bridge {
        @JavascriptInterface public String state() { return state; }
        @JavascriptInterface public String hist() { return hist; }

        @JavascriptInterface public String apps() {
            PackageManager pm = getPackageManager();
            Map<String, String> found = new TreeMap<>();
            for (String cat : new String[]{Intent.CATEGORY_LEANBACK_LAUNCHER, Intent.CATEGORY_LAUNCHER})
                for (ResolveInfo r : pm.queryIntentActivities(new Intent(Intent.ACTION_MAIN).addCategory(cat), 0))
                    if (!found.containsKey(r.activityInfo.packageName))
                        found.put(r.activityInfo.packageName, r.activityInfo.applicationInfo.loadLabel(pm).toString());
            found.remove(getPackageName());
            JSONArray out = new JSONArray();
            for (Map.Entry<String, String> e : found.entrySet())
                try { out.put(new JSONObject().put("pkg", e.getKey()).put("name", e.getValue())); } catch (JSONException ignored) { }
            return out.toString();
        }

        @JavascriptInterface public boolean launch(String pkg) {
            Intent i = launchIntent(pkg);
            if (i == null) return false;
            runOnUiThread(() -> {
                try { startActivity(i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); } catch (RuntimeException ignored) { }
            });
            return true;
        }

        /** Voyo nemá appku pre Fire TV, preto sa otvára web v prehliadači Silk, stále v tej istej karte. */
        @JavascriptInterface public boolean voyo() {
            if (launchIntent(SILK) == null) return false;
            runOnUiThread(() -> {
                Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse("https://voyo.markiza.sk/")).setPackage(SILK)
                        .putExtra(Browser.EXTRA_APPLICATION_ID, getPackageName()).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                try { startActivity(i); } catch (RuntimeException e) { js("toast('Voyo sa nepodarilo otvoriť')"); }
            });
            return true;
        }

        @JavascriptInterface public void settings() {
            runOnUiThread(() -> {
                // Nastavenia sa môžu otvárať cez obrazovku Amazonu, preto sa presmerovanie na chvíľu vypne.
                HomeService.pausedUntil = SystemClock.elapsedRealtime() + 6_000;
                try {
                    startActivity(new Intent("amazon.intent.action.MAINSETTINGS").addCategory("android.intent.category.MAINSETTINGS").setPackage(HomeService.AMAZON).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
                } catch (RuntimeException e) {
                    try { startActivity(new Intent(Settings.ACTION_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); } catch (RuntimeException ignored) { }
                }
            });
        }

        /** Pôvodná obrazovka Amazonu; na päť minút vypne presmerovanie. */
        @JavascriptInterface public void amazon() {
            HomeService.pausedUntil = SystemClock.elapsedRealtime() + 5 * 60_000;
            runOnUiThread(() -> {
                Intent i = new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME).setPackage(HomeService.AMAZON).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                try { startActivity(i); } catch (RuntimeException ignored) { }
            });
        }

        /** Pošle príkaz webhooku Home Assistanta, ktorý prišiel v údajoch. */
        @JavascriptInterface public void action(String name) {
            new Thread(() -> {
                boolean ok = false;
                try {
                    URL u = new URL(new JSONObject(state).getString("hook"));
                    if (!u.getHost().equals(prefs.getString("ha", ""))) throw new IOException("host");
                    HttpURLConnection c = (HttpURLConnection) u.openConnection();
                    c.setConnectTimeout(5000); c.setReadTimeout(5000);
                    c.setRequestMethod("POST"); c.setDoOutput(true);
                    c.setRequestProperty("Content-Type", "application/json");
                    try (OutputStream o = c.getOutputStream()) { o.write(new JSONObject().put("action", name).toString().getBytes(StandardCharsets.UTF_8)); }
                    ok = c.getResponseCode() == 200;
                    c.disconnect();
                } catch (IOException | JSONException ignored) { }
                final boolean r = ok;
                runOnUiThread(() -> js("actionDone(" + r + ")"));
            }).start();
        }
    }

    private class Client extends WebViewClient {
        @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest q) {
            Uri u = q.getUrl();
            if (!HOST.equals(u.getHost())) return null;
            String p = u.getPath() == null ? "" : u.getPath().substring(1);
            try {
                if (p.startsWith("icon/")) return new WebResourceResponse("image/png", null, new ByteArrayInputStream(icon(p.substring(5))));
                String type = p.endsWith(".html") ? "text/html" : p.endsWith(".css") ? "text/css" : p.endsWith(".js") ? "text/javascript" : p.endsWith(".woff2") ? "font/woff2" : "application/octet-stream";
                return new WebResourceResponse(type, type.startsWith("text/") ? "utf-8" : null, getAssets().open(p));
            } catch (IOException | PackageManager.NameNotFoundException e) {
                return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", null, new ByteArrayInputStream(new byte[0]));
            }
        }
        /** Hlavná stránka zostáva vždy naša. */
        @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest q) {
            return q.isForMainFrame() && !HOST.equals(q.getUrl().getHost());
        }
        @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
            Log.w("Domov", "renderer gone, crash=" + d.didCrash());
            recreate(); return true;
        }
    }

    private byte[] icon(String pkg) throws PackageManager.NameNotFoundException {
        Drawable d = getPackageManager().getApplicationIcon(pkg);
        Bitmap m = Bitmap.createBitmap(192, 192, Bitmap.Config.ARGB_8888);
        int w = Math.max(1, d.getIntrinsicWidth()), h = Math.max(1, d.getIntrinsicHeight());
        float k = 192f / Math.max(w, h);
        int dw = Math.round(w * k), dh = Math.round(h * k);
        d.setBounds((192 - dw) / 2, (192 - dh) / 2, (192 + dw) / 2, (192 + dh) / 2);
        d.draw(new Canvas(m));
        ByteArrayOutputStream o = new ByteArrayOutputStream();
        m.compress(Bitmap.CompressFormat.PNG, 100, o);
        return o.toByteArray();
    }
}
