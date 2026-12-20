package com.lcssxd.bibliasagrada;

import android.content.ClipData;
import android.content.Intent;
import android.net.Uri;
import android.util.Base64;
import android.webkit.JavascriptInterface;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;

/** O que a página pode pedir ao Android (window.BibliaAndroid). Só conteúdo do APK roda na WebView. */
final class Bridge {
    private final MainActivity activity;

    Bridge(MainActivity activity) {
        this.activity = activity;
    }

    static JSONObject json(Object... pairs) {
        JSONObject object = new JSONObject();
        try {
            for (int i = 0; i < pairs.length; i += 2) object.put((String) pairs[i], pairs[i + 1]);
        } catch (JSONException ignored) {
            // chaves fixas e valores simples
        }
        return object;
    }

    /* ---------- Voz ---------- */

    @JavascriptInterface
    public String voices() {
        return Speech.get(activity).voicesJson();
    }

    @JavascriptInterface
    public void speak(String id, String text, String voice, float rate) {
        MainActivity.onMain(() -> Speech.get(activity).speak(id, text, voice, rate));
    }

    @JavascriptInterface
    public void cancelSpeech() {
        MainActivity.onMain(() -> Speech.get(activity).cancel());
    }

    /** status: "playing", "paused" ou "idle" */
    @JavascriptInterface
    public void setNarration(String status, String title) {
        MainActivity.onMain(() -> NarrationService.update(activity, status, title));
    }

    /* ---------- Aparelho ---------- */

    @JavascriptInterface
    public void setKeepAwake(boolean enabled) {
        MainActivity.onMain(() -> activity.setKeepAwake(enabled));
    }

    @JavascriptInterface
    public void setTheme(String color, boolean darkIcons) {
        MainActivity.onMain(() -> activity.applyTheme(color, darkIcons));
    }

    @JavascriptInterface
    public void share(String title, String text) {
        Intent intent = new Intent(Intent.ACTION_SEND)
                .setType("text/plain")
                .putExtra(Intent.EXTRA_SUBJECT, title)
                .putExtra(Intent.EXTRA_TEXT, text);
        MainActivity.onMain(() -> activity.startActivity(Intent.createChooser(intent, null)));
    }

    @JavascriptInterface
    public boolean shareFile(String name, String mime, String base64) {
        File folder = ShareProvider.folder(activity);
        File file = new File(folder, name.replaceAll("[^A-Za-z0-9._-]", "_"));
        if (!folder.isDirectory() && !folder.mkdirs()) return false;
        try (FileOutputStream out = new FileOutputStream(file)) {
            out.write(Base64.decode(base64, Base64.DEFAULT));
        } catch (IOException | IllegalArgumentException e) {
            return false;
        }
        Uri uri = ShareProvider.uriOf(activity, file);
        Intent intent = new Intent(Intent.ACTION_SEND)
                .setType(mime)
                .putExtra(Intent.EXTRA_STREAM, uri)
                .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        intent.setClipData(ClipData.newRawUri(null, uri));
        MainActivity.onMain(() -> activity.startActivity(Intent.createChooser(intent, null)));
        return true;
    }

    /* ---------- Lembrete diário ---------- */

    @JavascriptInterface
    public void requestNotifications() {
        MainActivity.onMain(activity::requestNotifications);
    }

    @JavascriptInterface
    public void setReminder(String state) {
        Reminder.save(activity, state);
    }

    @JavascriptInterface
    public boolean testReminder() {
        return Reminder.test(activity);
    }
}
