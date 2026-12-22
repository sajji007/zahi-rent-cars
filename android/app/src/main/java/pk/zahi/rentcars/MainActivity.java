package pk.zahi.rentcars;

import android.app.Activity;
import android.content.ClipData;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.print.PrintManager;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.WindowInsets;
import android.webkit.*;
import android.widget.FrameLayout;
import android.window.OnBackInvokedDispatcher;
import androidx.core.content.FileProvider;
import java.io.*;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.ArrayList;
import java.util.Collections;
import java.util.regex.Pattern;

/** A window for the app in assets/www. It works alone on the phone, or shows the copy running on the shop laptop. */
public class MainActivity extends Activity {
    static final String HOST = "appassets.androidplatform.net", HOME = "https://" + HOST + "/";
    static final Pattern LAN = Pattern.compile("^(10\\.\\d+|192\\.168|172\\.(1[6-9]|2\\d|3[01]))\\.\\d+\\.\\d+$");
    static final int PICK = 1, SAVE = 2;
    WebView web; FrameLayout box; ValueCallback<Uri[]> picker; Uri camera; File out; OutputStream outStream; String outName, outType;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        box = new FrameLayout(this); box.setBackgroundColor(Color.parseColor("#0E3B43"));
        box.setOnApplyWindowInsetsListener((v, i) -> {
            if (Build.VERSION.SDK_INT >= 30) { android.graphics.Insets s = i.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime()); v.setPadding(s.left, s.top, s.right, s.bottom); return WindowInsets.CONSUMED; }
            v.setPadding(i.getSystemWindowInsetLeft(), i.getSystemWindowInsetTop(), i.getSystemWindowInsetRight(), i.getSystemWindowInsetBottom()); return i.consumeSystemWindowInsets();
        });
        setContentView(box); makeWeb();
        if (Build.VERSION.SDK_INT >= 33) getOnBackInvokedDispatcher().registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::back);
        File cam = new File(getCacheDir(), "camera"); File[] old = cam.listFiles(); if (old != null) for (File f : old) f.delete();
        web.loadUrl(HOME);
    }

    void makeWeb() {
        web = new WebView(this); web.setBackgroundColor(Color.parseColor("#EEF2F2")); box.addView(web);
        WebSettings s = web.getSettings(); s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setAllowFileAccess(false); s.setAllowContentAccess(false); s.setMediaPlaybackRequiresUserGesture(true); s.setTextZoom(100);
        web.addJavascriptInterface(new Bridge(), "ZahiNative");
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) { Uri u = r.getUrl(); return HOST.equals(u.getHost()) ? asset(u.getPath()) : null; }
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl(); if (HOST.equals(u.getHost()) || laptop(u)) return false;
                String s = u.getScheme(); if ("tel".equals(s) || "https".equals(s)) try { startActivity(new Intent("tel".equals(s) ? Intent.ACTION_DIAL : Intent.ACTION_VIEW, u)); } catch (Exception ignored) { }
                return true;
            }
            @Override public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) { if (r.isForMainFrame() && !HOST.equals(r.getUrl().getHost())) v.loadUrl(HOME + "?choose=fail"); }
            @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { box.removeView(web); web.destroy(); makeWeb(); web.loadUrl(HOME); return true; }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) { if (picker != null) picker.onReceiveValue(null); picker = cb; return pick(p); }
        });
        // Files from the laptop (Excel report, PDF papers) need the login cookie, so the app fetches them itself.
        web.setDownloadListener((url, agent, disposition, type, size) -> { if (laptop(Uri.parse(url))) new Thread(() -> download(url, disposition, type)).start(); });
    }

    static boolean laptop(Uri u) { return "http".equals(u.getScheme()) && u.getHost() != null && LAN.matcher(u.getHost()).matches(); }

    WebResourceResponse asset(String path) {
        if (path == null || path.equals("/") || (!path.contains(".") && !path.startsWith("/api"))) path = "/index.html";
        String ext = path.substring(path.lastIndexOf('.') + 1), type = switch (ext) { case "html" -> "text/html"; case "js" -> "text/javascript"; case "css" -> "text/css"; case "wasm" -> "application/wasm"; case "png" -> "image/png"; case "woff2" -> "font/woff2"; default -> "application/octet-stream"; };
        try { return new WebResourceResponse(type, type.startsWith("text/") ? "utf-8" : null, getAssets().open("www" + path)); }
        catch (IOException e) { return new WebResourceResponse("text/plain", "utf-8", 404, "Not found", Collections.emptyMap(), new ByteArrayInputStream(new byte[0])); }
    }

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
        if (code == SAVE) { Uri to = result == RESULT_OK && data != null ? data.getData() : null; File from = out; new Thread(() -> {
            boolean ok = false; if (to != null && from != null) try (InputStream i = new FileInputStream(from); OutputStream o = getContentResolver().openOutputStream(to, "w")) { copy(i, o); ok = true; } catch (Exception ignored) { }
            if (from != null) from.delete(); saved(ok); }).start(); }
    }

    static void copy(InputStream i, OutputStream o) throws IOException { byte[] b = new byte[65536]; int n; while ((n = i.read(b)) > 0) o.write(b, 0, n); o.flush(); }
    void saved(boolean ok) { runOnUiThread(() -> web.evaluateJavascript("window.zahiSaved&&zahiSaved(" + ok + ")", null)); }
    void askWhere() { runOnUiThread(() -> { try { startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(outType).putExtra(Intent.EXTRA_TITLE, outName), SAVE); } catch (Exception e) { saved(false); } }); }

    void download(String url, String disposition, String type) {
        try { HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection(); c.setInstanceFollowRedirects(false); String k = CookieManager.getInstance().getCookie(url); if (k != null) c.setRequestProperty("Cookie", k); if (c.getResponseCode() != 200) return;
            out = File.createTempFile("save", null, getCacheDir()); try (InputStream i = c.getInputStream(); OutputStream o = new FileOutputStream(out)) { copy(i, o); } outName = URLUtil.guessFileName(url, disposition, type); outType = type == null || type.isEmpty() ? "application/octet-stream" : type.split(";")[0]; askWhere(); } catch (Exception ignored) { }
    }

    void back() { if (web.canGoBack()) web.goBack(); else moveTaskToBack(true); }
    @SuppressWarnings("deprecation") @Override public void onBackPressed() { back(); }

    class Bridge {
        @JavascriptInterface public void print() { runOnUiThread(() -> ((PrintManager) getSystemService(PRINT_SERVICE)).print("Zahi Rent Cars", web.createPrintDocumentAdapter("Zahi Rent Cars"), null)); }
        @JavascriptInterface public void choose() { runOnUiThread(() -> web.loadUrl(HOME + "?choose=1")); }
        @JavascriptInterface public void fileStart(String name, String type) throws IOException { outName = name; outType = type; out = File.createTempFile("save", null, getCacheDir()); outStream = new FileOutputStream(out); }
        @JavascriptInterface public void filePart(String b64) throws IOException { outStream.write(Base64.decode(b64, Base64.DEFAULT)); }
        @JavascriptInterface public void fileEnd() throws IOException { outStream.close(); askWhere(); }
    }
}
