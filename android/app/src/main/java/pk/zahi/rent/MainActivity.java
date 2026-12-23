package pk.zahi.rent;

import android.app.Activity;
import android.content.ClipData;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.MediaStore;
import android.view.WindowInsets;
import android.webkit.*;
import android.widget.FrameLayout;
import android.window.OnBackInvokedDispatcher;
import androidx.core.content.FileProvider;
import java.io.*;
import java.util.ArrayList;

/** Shows the Zahi Rent Cars site as an app, with camera, calls and phone alerts. */
public class MainActivity extends Activity {
    static final int PICK = 1; static boolean visible;
    WebView web; FrameLayout box; ValueCallback<Uri[]> picker; Uri camera; String site, host; boolean failed; GeolocationPermissions.Callback geo; String geoSite;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b); site = getString(R.string.site); host = Uri.parse(site).getHost();
        box = new FrameLayout(this); box.setBackgroundColor(Color.parseColor("#0E3B43"));
        box.setOnApplyWindowInsetsListener((v, i) -> {
            if (Build.VERSION.SDK_INT >= 30) { android.graphics.Insets s = i.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime()); v.setPadding(s.left, s.top, s.right, s.bottom); return WindowInsets.CONSUMED; }
            v.setPadding(i.getSystemWindowInsetLeft(), i.getSystemWindowInsetTop(), i.getSystemWindowInsetRight(), i.getSystemWindowInsetBottom()); return i.consumeSystemWindowInsets();
        });
        setContentView(box); makeWeb(); Alerts.schedule(this);
        if (Build.VERSION.SDK_INT >= 33) getOnBackInvokedDispatcher().registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::back);
        File cam = new File(getCacheDir(), "camera"); File[] old = cam.listFiles(); if (old != null) for (File f : old) f.delete();
        web.loadUrl(site + link(getIntent()));
    }
    // A notification may open one of our own pages, nothing else.
    static String link(Intent i) { String l = i == null ? null : i.getStringExtra("link"); return l != null && l.matches("/[A-Za-z0-9/-]*") ? l : "/"; }
    @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); if (i.hasExtra("link")) web.loadUrl(site + link(i)); }
    @Override protected void onResume() { super.onResume(); visible = true; web.onResume(); if (failed) { failed = false; web.loadUrl(site + "/"); } }
    @Override protected void onPause() { visible = false; CookieManager.getInstance().flush(); web.onPause(); super.onPause(); }

    void makeWeb() {
        web = new WebView(this); web.setBackgroundColor(Color.parseColor("#EEF2F2")); box.addView(web);
        WebSettings s = web.getSettings(); s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setAllowFileAccess(false); s.setAllowContentAccess(false); s.setTextZoom(100);
        web.addJavascriptInterface(new Bridge(), "ZahiNative");
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl(); if (host.equals(u.getHost())) return false; String s = u.getScheme();
                if ("tel".equals(s) || "https".equals(s)) try { startActivity(new Intent("tel".equals(s) ? Intent.ACTION_DIAL : Intent.ACTION_VIEW, u)); } catch (Exception ignored) { } return true;
            }
            @Override public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) { if (r.isForMainFrame()) { failed = true; v.loadDataWithBaseURL(site, OFFLINE.replace("$", site), "text/html", "utf-8", null); } }
            @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { box.removeView(web); web.destroy(); makeWeb(); web.loadUrl(site + "/"); return true; }
        });
        web.setWebChromeClient(new WebChromeClient() {
            // Location is asked only when the person presses the button, and only for our own site.
            @Override public void onGeolocationPermissionsShowPrompt(String origin, GeolocationPermissions.Callback cb) {
                if (!host.equals(Uri.parse(origin).getHost())) { cb.invoke(origin, false, false); return; }
                if (located()) { cb.invoke(origin, true, false); return; }
                geo = cb; geoSite = origin; requestPermissions(new String[]{"android.permission.ACCESS_FINE_LOCATION", "android.permission.ACCESS_COARSE_LOCATION"}, 4);
            }
            @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) { if (picker != null) picker.onReceiveValue(null); picker = cb; return pick(p); }
        });
    }
    static final String OFFLINE = "<html><meta name=viewport content='width=device-width'><body style='font-family:sans-serif;text-align:center;padding:30vh 24px;background:#eef2f2;line-height:2'><b>Zahi Rent Cars could not open</b><br>Check your internet and try again.<br>انٹرنیٹ چیک کر کے دوبارہ کوشش کریں۔<br><br><a href='$/' style='background:#ffab2e;color:#111;padding:12px 26px;border-radius:8px;text-decoration:none'>Try again</a>";

    boolean pick(WebChromeClient.FileChooserParams p) {
        boolean image = false, any = true; ArrayList<String> types = new ArrayList<>();
        for (String t : p.getAcceptTypes()) if (t.contains("/")) { any = false; types.add(t); if (t.startsWith("image/")) image = true; }
        Intent get = new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType(types.size() == 1 ? types.get(0) : "*/*"); if (!any && types.size() > 1) get.putExtra(Intent.EXTRA_MIME_TYPES, types.toArray(new String[0]));
        get.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, p.getMode() == WebChromeClient.FileChooserParams.MODE_OPEN_MULTIPLE);
        Intent all = Intent.createChooser(get, null); camera = null;
        if (image) { File d = new File(getCacheDir(), "camera"); d.mkdirs(); camera = FileProvider.getUriForFile(this, getPackageName() + ".files", new File(d, System.currentTimeMillis() + ".jpg")); Intent c = new Intent(MediaStore.ACTION_IMAGE_CAPTURE).putExtra(MediaStore.EXTRA_OUTPUT, camera).addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION); c.setClipData(ClipData.newRawUri("", camera)); all.putExtra(Intent.EXTRA_INITIAL_INTENTS, new Intent[]{c}); }
        try { startActivityForResult(all, PICK); return true; } catch (Exception e) { picker = null; return false; }
    }

    @Override protected void onActivityResult(int code, int result, Intent data) {
        if (code == PICK && picker != null) {
            Uri[] r = null;
            if (result == RESULT_OK) { if (data != null && data.getClipData() != null && data.getClipData().getItemCount() > 0) { r = new Uri[data.getClipData().getItemCount()]; for (int i = 0; i < r.length; i++) r[i] = data.getClipData().getItemAt(i).getUri(); } else if (data != null && data.getData() != null) r = new Uri[]{data.getData()}; else if (camera != null) r = new Uri[]{camera}; }
            picker.onReceiveValue(r); picker = null;
        }
    }

    boolean located() { return checkSelfPermission("android.permission.ACCESS_COARSE_LOCATION") == android.content.pm.PackageManager.PERMISSION_GRANTED; }
    @Override public void onRequestPermissionsResult(int code, String[] p, int[] r) { if (code == 4 && geo != null) { geo.invoke(geoSite, located(), false); geo = null; } }

    void back() { if (web.canGoBack()) web.goBack(); else moveTaskToBack(true); }
    @SuppressWarnings("deprecation") @Override public void onBackPressed() { back(); }

    class Bridge {
        @JavascriptInterface public void lang(String l) { getSharedPreferences("a", 0).edit().putString("lang", "en".equals(l) ? "en" : "ur").apply(); }
        @JavascriptInterface public boolean canNotify() { return Build.VERSION.SDK_INT < 33 || checkSelfPermission("android.permission.POST_NOTIFICATIONS") == android.content.pm.PackageManager.PERMISSION_GRANTED; }
        @JavascriptInterface public void print() { runOnUiThread(() -> { try { getSystemService(android.print.PrintManager.class).print("Zahi Rent Cars", web.createPrintDocumentAdapter("Zahi Rent Cars"), null); } catch (Exception ignored) { } }); }
        @JavascriptInterface public void allow() { if (!canNotify()) runOnUiThread(() -> requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, 3)); }
    }
}
