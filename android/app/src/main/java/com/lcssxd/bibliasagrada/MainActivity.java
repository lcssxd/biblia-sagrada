package com.lcssxd.bibliasagrada;

import android.Manifest;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ServiceWorkerClient;
import android.webkit.ServiceWorkerController;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.Collections;
import java.util.Map;

/**
 * Mostra o app web embutido no APK. Os arquivos vêm de assets/www, mas com o
 * endereço do site, para os links compartilhados abrirem em qualquer lugar.
 */
public class MainActivity extends Activity {
    private static final String HOST = "biblia-sagrada-nuxt.vercel.app";
    private static final String ORIGIN = "https://" + HOST;
    static final String EXTRA_PATH = "path";
    private static final int REQUEST_FILE = 1;
    private static final int REQUEST_NOTIFICATIONS = 2;

    private static final Handler MAIN = new Handler(Looper.getMainLooper());
    private static final Map<String, String> MIME = Map.of(
            "html", "text/html",
            "js", "text/javascript",
            "css", "text/css",
            "json", "application/json",
            "svg", "image/svg+xml",
            "ico", "image/x-icon",
            "png", "image/png",
            "woff2", "font/woff2");

    private static MainActivity instance;

    private WebView web;
    private FrameLayout root;
    private ValueCallback<Uri[]> fileCallback;

    /** Avisa a página (app/utils/native.js). Pode ser chamado de qualquer thread. */
    static void emit(String event, JSONObject data) {
        MAIN.post(() -> {
            if (instance == null) return;
            instance.web.evaluateJavascript(
                    "window.__bibliaNative && window.__bibliaNative(" + JSONObject.quote(event) + "," + data + ")", null);
        });
    }

    static void onMain(Runnable action) {
        MAIN.post(action);
    }

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        instance = this;

        root = new FrameLayout(this);
        web = new WebView(this);
        web.setBackgroundColor(Color.TRANSPARENT);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        root.addView(web, new FrameLayout.LayoutParams(-1, -1));
        setContentView(root);
        fitSystemBars();
        applyTheme("#374151", false, "dark");

        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setTextZoom(100); // o app tem o próprio tamanho de letra
        WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG);
        // A página conduz a narração: não pode ser descartada com a tela apagada
        web.setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_IMPORTANT, false);

        // O service worker do site não existe aqui: a atualização é pelo APK
        ServiceWorkerController.getInstance().setServiceWorkerClient(new ServiceWorkerClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebResourceRequest request) {
                return notFound();
            }
        });

        web.setWebViewClient(new Client());
        web.setWebChromeClient(new Chrome());
        web.addJavascriptInterface(new Bridge(this), "BibliaAndroid");
        web.loadUrl(ORIGIN + pathOf(getIntent()));
    }

    /** O conteúdo fica entre a barra de status e a de navegação, e acima do teclado */
    private void fitSystemBars() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.R) return;
        getWindow().setDecorFitsSystemWindows(false);
        root.setOnApplyWindowInsetsListener((view, insets) -> {
            Insets bars = insets.getInsets(WindowInsets.Type.systemBars()
                    | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
            view.setPadding(bars.left, bars.top, bars.right, bars.bottom);
            return WindowInsets.CONSUMED;
        });
    }

    /** Barras do sistema e janelas de escolha (lista, relógio) no tema escolhido */
    @SuppressWarnings("deprecation")
    void applyTheme(String color, boolean darkIcons, String theme) {
        // Vale para as próximas janelas que a página abrir
        int dialogs = "light".equals(theme) ? R.style.DialogsLight
                : "old".equals(theme) ? R.style.DialogsOld : R.style.DialogsDark;
        getTheme().applyStyle(dialogs, true);

        int value;
        try {
            value = Color.parseColor(color);
        } catch (IllegalArgumentException e) {
            return;
        }
        root.setBackgroundColor(value);
        getWindow().setStatusBarColor(value);
        getWindow().setNavigationBarColor(value);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            int flags = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
                    | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
            WindowInsetsController controller = getWindow().getInsetsController();
            if (controller != null) controller.setSystemBarsAppearance(darkIcons ? flags : 0, flags);
        } else {
            int flags = View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
            getWindow().getDecorView().setSystemUiVisibility(darkIcons ? flags : 0);
        }
    }

    void setKeepAwake(boolean enabled) {
        if (enabled) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    }

    private static String pathOf(Intent intent) {
        String path = intent == null ? null : intent.getStringExtra(EXTRA_PATH);
        return path != null && path.startsWith("/") ? path : "/";
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        if (intent.hasExtra(EXTRA_PATH)) emit("open", Bridge.json("path", pathOf(intent)));
    }

    /** Voltar: histórico do app; na primeira tela, sai sem encerrar (a narração continua) */
    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        if (web.canGoBack()) web.goBack();
        else moveTaskToBack(true);
    }

    @Override
    protected void onDestroy() {
        if (instance == this) {
            instance = null;
            // Sem a página não há quem conduza a narração
            NarrationService.stop(this);
            Speech.get(this).cancel();
        }
        root.removeView(web);
        web.destroy();
        super.onDestroy();
    }

    /* ---------- Permissão de notificação (lembrete diário) ---------- */

    void requestNotifications() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU
                || checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED) {
            emitNotificationPermission();
        } else {
            requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, REQUEST_NOTIFICATIONS);
        }
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] permissions, int[] results) {
        super.onRequestPermissionsResult(code, permissions, results);
        if (code == REQUEST_NOTIFICATIONS) emitNotificationPermission();
    }

    private void emitNotificationPermission() {
        emit("notifications", Bridge.json("granted", Reminder.allowed(this)));
    }

    /* ---------- Arquivo para importar as preferências ---------- */

    private class Chrome extends WebChromeClient {
        @Override
        public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
            if (fileCallback != null) fileCallback.onReceiveValue(null);
            fileCallback = callback;
            Intent intent = new Intent(Intent.ACTION_GET_CONTENT)
                    .addCategory(Intent.CATEGORY_OPENABLE)
                    .setType("*/*");
            try {
                startActivityForResult(intent, REQUEST_FILE);
                return true;
            } catch (ActivityNotFoundException e) {
                fileCallback = null;
                return false;
            }
        }
    }

    @Override
    protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        if (request != REQUEST_FILE || fileCallback == null) return;
        Uri uri = result == RESULT_OK && data != null ? data.getData() : null;
        fileCallback.onReceiveValue(uri == null ? null : new Uri[]{uri});
        fileCallback = null;
    }

    /* ---------- Arquivos do app ---------- */

    private static WebResourceResponse notFound() {
        return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found",
                Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
    }

    private class Client extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            Uri uri = request.getUrl();
            if (!HOST.equals(uri.getHost())) return null;
            String path = uri.getPath() == null ? "/" : uri.getPath();
            String name = path.substring(path.lastIndexOf('/') + 1);
            // Endereços do app (/bible/joao/3) não são arquivos: quem os lê é a página
            if (name.lastIndexOf('.') < 0) {
                name = "200.html";
                path = "/200.html";
            }
            String mime = MIME.getOrDefault(name.substring(name.lastIndexOf('.') + 1), "application/octet-stream");
            try {
                InputStream stream = getAssets().open("www" + path);
                boolean text = mime.startsWith("text/") || mime.endsWith("json") || mime.endsWith("xml");
                return new WebResourceResponse(mime, text ? "utf-8" : null, stream);
            } catch (IOException e) {
                return notFound();
            }
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            Uri uri = request.getUrl();
            if (HOST.equals(uri.getHost())) return false;
            // Links externos (GitHub, WhatsApp) abrem fora do app
            try {
                startActivity(new Intent(Intent.ACTION_VIEW, uri).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
            } catch (ActivityNotFoundException ignored) {
                // nenhum app abre este endereço
            }
            return true;
        }

        @Override
        public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
            // O sistema encerrou a página: recomeça em vez de fechar o app
            NarrationService.stop(MainActivity.this);
            Speech.get(MainActivity.this).cancel();
            recreate();
            return true;
        }
    }
}
