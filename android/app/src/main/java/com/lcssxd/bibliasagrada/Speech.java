package com.lcssxd.bibliasagrada;

import android.content.Context;
import android.media.AudioAttributes;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.speech.tts.Voice;

import org.json.JSONArray;

import java.util.Collections;
import java.util.Locale;
import java.util.Set;

/** A voz do aparelho. Fala um trecho por vez; quem decide o próximo é a página. */
final class Speech {
    private static final Locale BRAZIL = new Locale("pt", "BR");

    private static Speech instance; // guarda só o contexto do aplicativo

    private final TextToSpeech tts;
    private volatile boolean ready;
    private volatile boolean failed;
    private volatile String currentId;
    private Runnable waiting; // pedido feito antes de a voz ficar pronta

    static synchronized Speech get(Context context) {
        if (instance == null) instance = new Speech(context.getApplicationContext());
        return instance;
    }

    private Speech(Context context) {
        tts = new TextToSpeech(context, status -> MainActivity.onMain(() -> onInit(status)));
    }

    private void onInit(int status) {
        failed = status != TextToSpeech.SUCCESS;
        ready = !failed;
        if (ready) {
            tts.setAudioAttributes(new AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_MEDIA)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                    .build());
            tts.setLanguage(BRAZIL);
            tts.setOnUtteranceProgressListener(new Listener());
        }
        MainActivity.emit("voices", Bridge.json());
        if (waiting != null) waiting.run();
        waiting = null;
    }

    void speak(String id, String text, String voiceName, float rate) {
        currentId = id;
        if (failed) {
            emitError(id, "synthesis-unavailable");
            return;
        }
        if (!ready) {
            waiting = () -> speak(id, text, voiceName, rate);
            return;
        }
        Voice voice = find(voiceName);
        if (voice != null) tts.setVoice(voice);
        else tts.setLanguage(BRAZIL);
        tts.setSpeechRate(rate);
        if (tts.speak(text, TextToSpeech.QUEUE_FLUSH, new Bundle(), id) != TextToSpeech.SUCCESS) {
            emitError(id, "synthesis-failed");
        }
    }

    void cancel() {
        currentId = null;
        waiting = null;
        if (ready) tts.stop();
    }

    private Set<Voice> all() {
        try {
            Set<Voice> voices = ready ? tts.getVoices() : null;
            return voices == null ? Collections.emptySet() : voices;
        } catch (RuntimeException e) { // alguns mecanismos de voz falham aqui
            return Collections.emptySet();
        }
    }

    private Voice find(String name) {
        if (name == null || name.isEmpty()) return null;
        for (Voice voice : all()) if (voice.getName().equals(name)) return voice;
        return null;
    }

    private String defaultName() {
        try {
            Voice voice = tts.getDefaultVoice();
            return voice == null ? "" : voice.getName();
        } catch (RuntimeException e) {
            return "";
        }
    }

    /** Vozes em português já instaladas no aparelho */
    String voicesJson() {
        JSONArray list = new JSONArray();
        String preferred = ready ? defaultName() : "";
        for (Voice voice : all()) {
            Locale locale = voice.getLocale();
            String language = locale == null ? "" : locale.getLanguage();
            if (!language.equals("pt") && !language.equals("por")) continue;
            Set<String> features = voice.getFeatures();
            if (features != null && features.contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED)) continue;
            String country = locale.getCountry();
            boolean portugal = country.equals("PT") || country.equals("PRT");
            list.put(Bridge.json(
                    "id", voice.getName(),
                    "lang", portugal ? "pt-PT" : "pt-BR",
                    "online", voice.isNetworkConnectionRequired(),
                    "preferred", voice.getName().equals(preferred)));
        }
        return list.toString();
    }

    private static void emitError(String id, String error) {
        MainActivity.emit("speech", Bridge.json("type", "error", "id", id, "error", error));
    }

    private final class Listener extends UtteranceProgressListener {
        private void emit(String type, String id) {
            MainActivity.emit("speech", Bridge.json("type", type, "id", id));
        }

        @Override
        public void onStart(String id) {
            emit("start", id);
        }

        @Override
        public void onRangeStart(String id, int start, int end, int frame) {
            MainActivity.emit("speech", Bridge.json("type", "word", "id", id, "index", start));
        }

        @Override
        public void onDone(String id) {
            emit("end", id);
        }

        @Override
        public void onStop(String id, boolean interrupted) {
            // Parado por fora (não por cancel(), que limpa o currentId)
            if (id != null && id.equals(currentId)) emitError(id, "interrupted");
        }

        @Override
        @Deprecated
        public void onError(String id) {
            emitError(id, "synthesis-failed");
        }

        @Override
        public void onError(String id, int code) {
            boolean network = code == TextToSpeech.ERROR_NETWORK || code == TextToSpeech.ERROR_NETWORK_TIMEOUT;
            emitError(id, network ? "network" : "synthesis-failed");
        }
    }
}
