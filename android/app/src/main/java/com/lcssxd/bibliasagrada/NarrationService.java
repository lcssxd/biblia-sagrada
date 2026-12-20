package com.lcssxd.bibliasagrada;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.ServiceInfo;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.drawable.Icon;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.media.MediaMetadata;
import android.media.session.MediaSession;
import android.media.session.PlaybackState;
import android.os.Build;
import android.os.Bundle;
import android.os.IBinder;
import android.os.PowerManager;
import android.util.Log;

/**
 * Mantém a narração viva com o app fora da tela ou o celular bloqueado, e mostra
 * os controles na notificação, na tela bloqueada e nos fones. Os botões avisam a
 * página, que conduz a leitura e responde com o novo estado.
 */
public class NarrationService extends Service {
    private static final String TAG = "Narration";
    private static final String CHANNEL = "narration";
    private static final int NOTIFICATION_ID = 1;
    private static final long WAKE_LOCK_MS = 10 * 60 * 1000L; // renovado a cada versículo

    // Mesmos nomes das ações de mídia da web (Media Session API)
    private static final String PLAY = "play";
    private static final String PAUSE = "pause";
    private static final String NEXT = "nexttrack";
    private static final String PREVIOUS = "previoustrack";
    private static final String STOP = "stop";

    private static NarrationService running;
    private static String status = "idle";
    private static String title = "";

    private MediaSession session;
    private PowerManager.WakeLock wakeLock;
    private AudioManager audio;
    private AudioFocusRequest focusRequest;
    private Bitmap cover;
    private boolean hasFocus;
    private boolean resumeOnFocus; // pausado por uma ligação ou outro app

    static void update(Context context, String newStatus, String newTitle) {
        status = newStatus;
        if (!newTitle.isEmpty()) title = newTitle;
        if (status.equals("idle")) {
            stop(context);
        } else if (running != null) {
            running.refresh();
        } else {
            try {
                context.startForegroundService(new Intent(context, NarrationService.class));
            } catch (RuntimeException e) { // proibido começar com o app fora da tela
                Log.w(TAG, "Serviço de narração não iniciado", e);
            }
        }
    }

    static void stop(Context context) {
        status = "idle";
        // Se ainda está iniciando, onStartCommand vê "idle" e encerra
        if (running != null) context.stopService(new Intent(context, NarrationService.class));
    }

    private static void command(String action) {
        MainActivity.emit("media", Bridge.json("action", action));
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    @Override
    public void onCreate() {
        super.onCreate();
        NotificationChannel channel = new NotificationChannel(CHANNEL, "Narração", NotificationManager.IMPORTANCE_LOW);
        channel.setShowBadge(false);
        getSystemService(NotificationManager.class).createNotificationChannel(channel);
        cover = BitmapFactory.decodeResource(getResources(), R.drawable.book);

        audio = getSystemService(AudioManager.class);
        focusRequest = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN)
                .setAudioAttributes(new AudioAttributes.Builder()
                        .setUsage(AudioAttributes.USAGE_MEDIA)
                        .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                        .build())
                .setWillPauseWhenDucked(true)
                .setOnAudioFocusChangeListener(this::onFocusChange)
                .build();

        wakeLock = getSystemService(PowerManager.class)
                .newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "biblia:narration");
        wakeLock.setReferenceCounted(false);

        session = new MediaSession(this, TAG);
        session.setCallback(new MediaSession.Callback() {
            @Override
            public void onPlay() {
                command(PLAY);
            }

            @Override
            public void onPause() {
                command(PAUSE);
            }

            @Override
            public void onSkipToNext() {
                command(NEXT);
            }

            @Override
            public void onSkipToPrevious() {
                command(PREVIOUS);
            }

            @Override
            public void onStop() {
                command(STOP);
            }

            @Override
            public void onCustomAction(String action, Bundle extras) {
                command(action);
            }
        });
        session.setActive(true);
        registerReceiver(noisy, new IntentFilter(AudioManager.ACTION_AUDIO_BECOMING_NOISY));
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        running = this;
        String action = intent == null ? null : intent.getAction();
        if (action != null) command(action);
        refresh(); // startForeground é obrigatório, mesmo se já for para encerrar
        if (status.equals("idle")) stopSelf();
        return START_NOT_STICKY;
    }

    private void refresh() {
        boolean playing = status.equals("playing");
        if (playing) {
            resumeOnFocus = false;
            wakeLock.acquire(WAKE_LOCK_MS);
            if (!hasFocus) hasFocus = audio.requestAudioFocus(focusRequest) == AudioManager.AUDIOFOCUS_REQUEST_GRANTED;
        } else {
            if (wakeLock.isHeld()) wakeLock.release();
            if (!resumeOnFocus) abandonFocus();
        }

        session.setMetadata(new MediaMetadata.Builder()
                .putString(MediaMetadata.METADATA_KEY_TITLE, title)
                .putString(MediaMetadata.METADATA_KEY_ARTIST, "Bíblia Sagrada")
                .putBitmap(MediaMetadata.METADATA_KEY_ALBUM_ART, cover)
                .build());
        session.setPlaybackState(new PlaybackState.Builder()
                .setActions(PlaybackState.ACTION_PLAY | PlaybackState.ACTION_PAUSE | PlaybackState.ACTION_PLAY_PAUSE
                        | PlaybackState.ACTION_SKIP_TO_NEXT | PlaybackState.ACTION_SKIP_TO_PREVIOUS
                        | PlaybackState.ACTION_STOP)
                .addCustomAction(STOP, "Parar", R.drawable.ic_stop)
                .setState(playing ? PlaybackState.STATE_PLAYING : PlaybackState.STATE_PAUSED,
                        PlaybackState.PLAYBACK_POSITION_UNKNOWN, 1f)
                .build());

        // Em pausa o serviço continua: fora da tela o Android não deixaria recomeçá-lo
        Notification notification = buildNotification(playing);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            startForeground(NOTIFICATION_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
        } else {
            startForeground(NOTIFICATION_ID, notification);
        }
    }

    private Notification.Action action(String action, String label, int icon) {
        PendingIntent intent = PendingIntent.getService(this, 0,
                new Intent(this, NarrationService.class).setAction(action),
                PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        return new Notification.Action.Builder(Icon.createWithResource(this, icon), label, intent).build();
    }

    private Notification buildNotification(boolean playing) {
        PendingIntent open = PendingIntent.getActivity(this, 0, new Intent(this, MainActivity.class),
                PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        return new Notification.Builder(this, CHANNEL)
                .setSmallIcon(R.drawable.ic_cross)
                .setLargeIcon(cover)
                .setContentTitle(title)
                .setContentText("Bíblia Sagrada")
                .setContentIntent(open)
                .setVisibility(Notification.VISIBILITY_PUBLIC)
                .setOnlyAlertOnce(true)
                .setShowWhen(false)
                .addAction(action(PREVIOUS, "Versículo anterior", R.drawable.ic_previous))
                .addAction(playing
                        ? action(PAUSE, "Pausar", R.drawable.ic_pause)
                        : action(PLAY, "Continuar", R.drawable.ic_play))
                .addAction(action(NEXT, "Próximo versículo", R.drawable.ic_next))
                .addAction(action(STOP, "Parar", R.drawable.ic_stop))
                .setStyle(new Notification.MediaStyle()
                        .setMediaSession(session.getSessionToken())
                        .setShowActionsInCompactView(0, 1, 2))
                .build();
    }

    /* ---------- Ligações, outros apps com som e fone desconectado ---------- */

    private void onFocusChange(int change) {
        if (change == AudioManager.AUDIOFOCUS_GAIN) {
            if (resumeOnFocus) command(PLAY);
            resumeOnFocus = false;
            return;
        }
        boolean lost = change == AudioManager.AUDIOFOCUS_LOSS;
        if (lost) hasFocus = false;
        if (status.equals("playing")) {
            resumeOnFocus = !lost;
            command(PAUSE);
        } else if (lost) {
            resumeOnFocus = false;
        }
    }

    private void abandonFocus() {
        if (hasFocus) audio.abandonAudioFocusRequest(focusRequest);
        hasFocus = false;
    }

    private final BroadcastReceiver noisy = new BroadcastReceiver() {
        @Override
        public void onReceive(Context context, Intent intent) {
            if (status.equals("playing")) command(PAUSE);
        }
    };

    /** App fechado na lista de recentes */
    @Override
    public void onTaskRemoved(Intent rootIntent) {
        status = "idle";
        Speech.get(this).cancel();
        stopSelf();
    }

    @Override
    public void onDestroy() {
        running = null;
        resumeOnFocus = false;
        abandonFocus();
        if (wakeLock.isHeld()) wakeLock.release();
        unregisterReceiver(noisy);
        session.release();
        super.onDestroy();
    }
}
