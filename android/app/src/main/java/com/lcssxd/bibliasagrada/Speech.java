package com.lcssxd.bibliasagrada;

import android.content.Context;
import android.media.AudioAttributes;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.speech.tts.Voice;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.util.Collections;
import java.util.Locale;
import java.util.Set;

/**
 * A voz do aparelho. Cada fala tem um ou mais trechos (versículos), que vão juntos para
 * a fila da voz: tocam sem espera entre eles, e a página sabe quando cada um começa.
 */
final class Speech {
    private static final Locale BRAZIL = new Locale("pt", "BR");

    private static Speech instance; // guarda só o contexto do aplicativo

    private final TextToSpeech tts;
    private volatile boolean ready;
    private volatile boolean failed;
    private volatile String currentId;
    private volatile String lastPart; // trecho que encerra a fala atual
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

    /** @param parts lista JSON de { at: posição no texto, text } */
    void speak(String id, String parts, String voiceName, float rate) {
        currentId = id;
        if (failed) {
            emitError(id, "synthesis-unavailable");
            return;
        }
        if (!ready) {
            waiting = () -> speak(id, parts, voiceName, rate);
            return;
        }
        Voice voice = find(voiceName);
        if (voice != null) tts.setVoice(voice);
        else tts.setLanguage(BRAZIL);
        tts.setSpeechRate(rate);
        try {
            JSONArray list = new JSONArray(parts);
            lastPart = partId(id, list.getJSONObject(list.length() - 1).getInt("at"));
            for (int i = 0; i < list.length(); i++) {
                JSONObject part = list.getJSONObject(i);
                int mode = i == 0 ? TextToSpeech.QUEUE_FLUSH : TextToSpeech.QUEUE_ADD;
                String partId = partId(id, part.getInt("at"));
                if (tts.speak(part.getString("text"), mode, new Bundle(), partId) != TextToSpeech.SUCCESS) {
                    fail(id, "synthesis-failed");
                    return;
                }
            }
        } catch (JSONException e) {
            fail(id, "synthesis-failed");
        }
    }

    /** "fala:posição" — o Android devolve este código em cada aviso */
    private static String partId(String id, int at) {
        return id + ":" + at;
    }

    /** Um trecho falhou: descarta o resto da fila e deixa a página decidir */
    private void fail(String id, String error) {
        if (!id.equals(currentId)) return;
        currentId = null;
        tts.stop();
        emitError(id, error);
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
        private String idOf(String partId) {
            return partId.substring(0, partId.indexOf(':'));
        }

        private int startOf(String partId) {
            return Integer.parseInt(partId.substring(partId.indexOf(':') + 1));
        }

        private void emit(String type, String partId, int index) {
            MainActivity.emit("speech", Bridge.json("type", type, "id", idOf(partId), "index", index));
        }

        private void failOnMain(String partId, String error) {
            MainActivity.onMain(() -> fail(idOf(partId), error));
        }

        @Override
        public void onStart(String partId) {
            int at = startOf(partId);
            emit(at == 0 ? "start" : "part", partId, at);
        }

        @Override
        public void onRangeStart(String partId, int start, int end, int frame) {
            emit("word", partId, startOf(partId) + start);
        }

        @Override
        public void onDone(String partId) {
            if (partId.equals(lastPart)) emit("end", partId, 0);
        }

        @Override
        public void onStop(String partId, boolean interrupted) {
            // Parado por fora (não por cancel(), que limpa o currentId)
            if (partId != null) failOnMain(partId, "interrupted");
        }

        @Override
        @Deprecated
        public void onError(String partId) {
            failOnMain(partId, "synthesis-failed");
        }

        @Override
        public void onError(String partId, int code) {
            boolean network = code == TextToSpeech.ERROR_NETWORK || code == TextToSpeech.ERROR_NETWORK_TIMEOUT;
            failOnMain(partId, network ? "network" : "synthesis-failed");
        }
    }
}
