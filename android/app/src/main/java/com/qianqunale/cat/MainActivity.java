package com.qianqunale.cat;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.res.Configuration;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.provider.Settings;
import android.util.Base64;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;
import android.window.OnBackInvokedDispatcher;

import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicReference;

public class MainActivity extends Activity {
    private static final String APP_VERSION = "1.0.0";
    private static final String LOCAL_INDEX_URL = "file:///android_asset/www/index.html";
    private static final int REQ_FILE_CHOOSER = 1001;

    private WebView webView;
    private ValueCallback<Uri[]> filePathCallback;
    private volatile String pendingSharedText = "";
    private long lastBackPressMs = 0L;
    private boolean pageLoaded = false;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        applySystemBarAppearance();

        FrameLayout root = new FrameLayout(this);
        boolean isDark = isNightMode();
        root.setBackgroundColor(Color.parseColor(isDark ? "#14261C" : "#EDF8F1"));

        webView = new WebView(this);
        webView.setBackgroundColor(Color.TRANSPARENT);
        webView.setOverScrollMode(View.OVER_SCROLL_NEVER);

        FrameLayout.LayoutParams lp = new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
        );
        root.addView(webView, lp);

        root.setOnApplyWindowInsetsListener((v, insets) -> {
            if (Build.VERSION.SDK_INT >= 30) {
                Insets bars = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.ime());
                v.setPadding(bars.left, bars.top, bars.right, bars.bottom);
            } else {
                v.setPadding(
                        insets.getSystemWindowInsetLeft(),
                        insets.getSystemWindowInsetTop(),
                        insets.getSystemWindowInsetRight(),
                        insets.getSystemWindowInsetBottom()
                );
            }
            return insets;
        });

        setContentView(root);

        WebSettings ws = webView.getSettings();
        ws.setJavaScriptEnabled(true);
        ws.setDomStorageEnabled(true);
        ws.setDatabaseEnabled(true);
        ws.setAllowFileAccess(true);
        ws.setAllowContentAccess(true);
        ws.setAllowFileAccessFromFileURLs(true);
        ws.setBuiltInZoomControls(false);
        ws.setDisplayZoomControls(false);
        ws.setSupportZoom(false);
        ws.setCacheMode(WebSettings.LOAD_DEFAULT);

        webView.addJavascriptInterface(new AndroidBridge(), "AndroidBridge");

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request != null ? request.getUrl() : null;
                if (uri != null && "file".equals(uri.getScheme()) && uri.toString().startsWith("file:///android_asset/")) {
                    return false;
                }
                return true;
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                super.onPageFinished(view, url);
                pageLoaded = true;
                notifyJsResume();
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (filePathCallback != null) {
                    filePathCallback.onReceiveValue(null);
                    filePathCallback = null;
                }
                filePathCallback = callback;

                String[] acceptTypes = params != null ? params.getAcceptTypes() : null;
                boolean imageOnly = acceptTypes != null && acceptTypes.length > 0;
                if (imageOnly) {
                    for (String t : acceptTypes) {
                        if (t != null && !t.isEmpty() && !t.startsWith("image/")) {
                            imageOnly = false;
                            break;
                        }
                    }
                }

                Intent intent;
                if (imageOnly) {
                    intent = new Intent(Intent.ACTION_GET_CONTENT);
                    intent.addCategory(Intent.CATEGORY_OPENABLE);
                    intent.setType("image/*");
                } else {
                    intent = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                    intent.addCategory(Intent.CATEGORY_OPENABLE);
                    // Use */* so WeChat/Alipay .csv and .xlsx files are never greyed out by OEM file pickers
                    intent.setType("*/*");
                }

                try {
                    startActivityForResult(Intent.createChooser(intent, imageOnly ? "选择猫咪封面照片" : "选择账单或备份文件"), REQ_FILE_CHOOSER);
                    return true;
                } catch (Exception e) {
                    filePathCallback = null;
                    Toast.makeText(MainActivity.this, "无法打开系统文件选择器", Toast.LENGTH_SHORT).show();
                    return false;
                }
            }
        });

        captureShareIntent(getIntent());

        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                    OnBackInvokedDispatcher.PRIORITY_DEFAULT,
                    this::handleBackAction
            );
        }

        webView.loadUrl(LOCAL_INDEX_URL);
    }

    private boolean isNightMode() {
        int mask = getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK;
        return mask == Configuration.UI_MODE_NIGHT_YES;
    }

    private void applySystemBarAppearance() {
        boolean dark = isNightMode();
        Window w = getWindow();
        int bgColor = Color.parseColor(dark ? "#14261C" : "#EDF8F1");
        w.setStatusBarColor(bgColor);
        w.setNavigationBarColor(bgColor);
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController wic = w.getInsetsController();
            if (wic != null) {
                int mask = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
                        | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
                wic.setSystemBarsAppearance(dark ? 0 : mask, mask);
            }
        } else {
            View decor = w.getDecorView();
            int flags = decor.getSystemUiVisibility();
            if (!dark) {
                flags |= View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
                if (Build.VERSION.SDK_INT >= 26) {
                    flags |= View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
                }
            } else {
                flags &= ~View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
                if (Build.VERSION.SDK_INT >= 26) {
                    flags &= ~View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
                }
            }
            decor.setSystemUiVisibility(flags);
        }
    }

    private void captureShareIntent(Intent intent) {
        if (intent == null) return;
        if (Intent.ACTION_SEND.equals(intent.getAction()) && "text/plain".equals(intent.getType())) {
            String shared = intent.getStringExtra(Intent.EXTRA_TEXT);
            if (shared != null && !shared.trim().isEmpty()) {
                pendingSharedText = shared.trim();
            }
        }
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        captureShareIntent(intent);
        if (pageLoaded) {
            notifyJsResume();
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (webView != null) {
            webView.onResume();
        }
        if (pageLoaded) {
            notifyJsResume();
        }
    }

    @Override
    protected void onPause() {
        if (webView != null) {
            webView.onPause();
        }
        super.onPause();
    }

    @Override
    public void onConfigurationChanged(Configuration newConfig) {
        super.onConfigurationChanged(newConfig);
        applySystemBarAppearance();
    }

    private void notifyJsResume() {
        if (webView == null) return;
        webView.post(() -> webView.evaluateJavascript("window.__onAndroidResume && window.__onAndroidResume();", null));
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        handleBackAction();
    }

    private void handleBackAction() {
        if (webView == null) {
            finish();
            return;
        }
        webView.evaluateJavascript("(window.__handleAndroidBack ? window.__handleAndroidBack() : 'exit')", value -> {
            if (value != null && value.contains("handled")) {
                return;
            }
            long now = System.currentTimeMillis();
            if (now - lastBackPressMs < 2000L) {
                finish();
            } else {
                lastBackPressMs = now;
                Toast.makeText(MainActivity.this, "再按一次退出「钱去哪了」", Toast.LENGTH_SHORT).show();
            }
        });
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode != REQ_FILE_CHOOSER) return;
        if (filePathCallback == null) return;

        Uri[] results = null;
        if (resultCode == Activity.RESULT_OK && data != null) {
            Uri uri = data.getData();
            if (uri != null) {
                results = new Uri[]{uri};
            } else if (data.getClipData() != null) {
                ClipData clip = data.getClipData();
                int count = clip.getItemCount();
                results = new Uri[count];
                for (int i = 0; i < count; i++) {
                    results[i] = clip.getItemAt(i).getUri();
                }
            }
        }
        filePathCallback.onReceiveValue(results);
        filePathCallback = null;
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }

    private class AndroidBridge {
        @JavascriptInterface
        public boolean isAndroidApp() {
            return true;
        }

        @JavascriptInterface
        public String getAppVersion() {
            return APP_VERSION;
        }

        @JavascriptInterface
        public String readClipboard() {
            AtomicReference<String> ref = new AtomicReference<>("");
            CountDownLatch latch = new CountDownLatch(1);
            runOnUiThread(() -> {
                try {
                    ClipboardManager cm = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
                    if (cm != null && cm.hasPrimaryClip()) {
                        ClipData clip = cm.getPrimaryClip();
                        if (clip != null && clip.getItemCount() > 0) {
                            CharSequence cs = clip.getItemAt(0).coerceToText(MainActivity.this);
                            if (cs != null) ref.set(cs.toString());
                        }
                    }
                } catch (Exception ignored) {
                } finally {
                    latch.countDown();
                }
            });
            try {
                latch.await(800, TimeUnit.MILLISECONDS);
            } catch (InterruptedException ignored) {
            }
            return ref.get();
        }

        @JavascriptInterface
        public String saveFile(String filename, String mimeType, String base64Content) {
            JSONObject res = new JSONObject();
            try {
                String safeName = (filename == null || filename.trim().isEmpty())
                        ? "qianqunale_export.csv"
                        : filename.replaceAll("[/\\\\:*?\"<>|]", "_");
                String mime = (mimeType == null || mimeType.trim().isEmpty())
                        ? "application/octet-stream"
                        : mimeType.split(";")[0].trim();
                byte[] bytes = Base64.decode(base64Content != null ? base64Content : "", Base64.DEFAULT);

                if (Build.VERSION.SDK_INT >= 29) {
                    ContentResolver resolver = getContentResolver();
                    ContentValues values = new ContentValues();
                    values.put(MediaStore.Downloads.DISPLAY_NAME, safeName);
                    values.put(MediaStore.Downloads.MIME_TYPE, mime);
                    values.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/钱去哪了");
                    values.put(MediaStore.Downloads.IS_PENDING, 1);

                    Uri uri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
                    if (uri == null) throw new Exception("创建下载文件失败");
                    try (OutputStream os = resolver.openOutputStream(uri)) {
                        if (os == null) throw new Exception("无法写入下载文件");
                        os.write(bytes);
                        os.flush();
                    }
                    values.clear();
                    values.put(MediaStore.Downloads.IS_PENDING, 0);
                    resolver.update(uri, values, null, null);

                    res.put("ok", true);
                    res.put("path", "下载/钱去哪了/" + safeName);
                } else {
                    File dir = getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
                    if (dir == null) dir = getFilesDir();
                    if (!dir.exists()) dir.mkdirs();
                    File out = new File(dir, safeName);
                    try (FileOutputStream fos = new FileOutputStream(out)) {
                        fos.write(bytes);
                        fos.flush();
                    }
                    res.put("ok", true);
                    res.put("path", out.getAbsolutePath());
                }
            } catch (Exception e) {
                try {
                    res.put("ok", false);
                    res.put("error", "保存失败：" + e.getMessage());
                } catch (Exception ignored) {
                }
            }
            return res.toString();
        }

        @JavascriptInterface
        public String getSharedText() {
            String out = pendingSharedText;
            pendingSharedText = "";
            return out != null ? out : "";
        }

        @JavascriptInterface
        public boolean isNotificationListenerEnabled() {
            try {
                String flat = Settings.Secure.getString(getContentResolver(), "enabled_notification_listeners");
                return flat != null && flat.contains(getPackageName());
            } catch (Exception e) {
                return false;
            }
        }

        @JavascriptInterface
        public void openNotificationSettings() {
            runOnUiThread(() -> {
                try {
                    Intent intent = new Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS);
                    startActivity(intent);
                } catch (Exception e) {
                    Toast.makeText(MainActivity.this, "请在系统设置中搜索「通知使用权」并开启「钱去哪了」", Toast.LENGTH_LONG).show();
                }
            });
        }

        @JavascriptInterface
        public String consumePendingNotifications() {
            try {
                SharedPreferences sp = getSharedPreferences(PayNotificationService.PREFS_NAME, MODE_PRIVATE);
                String raw = sp.getString(PayNotificationService.KEY_QUEUE, "[]");
                if (!"[]".equals(raw)) {
                    sp.edit().putString(PayNotificationService.KEY_QUEUE, "[]").apply();
                }
                return raw != null ? raw : "[]";
            } catch (Exception e) {
                return "[]";
            }
        }

        @JavascriptInterface
        public boolean isAutoRecordNotifications() {
            SharedPreferences sp = getSharedPreferences(PayNotificationService.PREFS_NAME, MODE_PRIVATE);
            return sp.getBoolean(PayNotificationService.KEY_AUTO_SAVE, true);
        }

        @JavascriptInterface
        public void setAutoRecordNotifications(boolean enabled) {
            SharedPreferences sp = getSharedPreferences(PayNotificationService.PREFS_NAME, MODE_PRIVATE);
            sp.edit().putBoolean(PayNotificationService.KEY_AUTO_SAVE, enabled).apply();
        }
    }
}
