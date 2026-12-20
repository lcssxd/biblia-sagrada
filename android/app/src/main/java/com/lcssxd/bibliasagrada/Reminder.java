package com.lcssxd.bibliasagrada;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;

import org.json.JSONException;
import org.json.JSONObject;

import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Date;
import java.util.Locale;
import java.util.TimeZone;

/** Lembrete diário do versículo, com as mesmas regras do app web (public/sw-reminder.js) */
final class Reminder {
    private static final String CHANNEL = "reminder";
    private static final String CHANNEL_SILENT = "reminder-silent";
    private static final int NOTIFICATION_ID = 2;
    private static final TimeZone BRASILIA = TimeZone.getTimeZone("GMT-03:00");

    private Reminder() {
    }

    private static SharedPreferences prefs(Context context) {
        return context.getSharedPreferences("reminder", Context.MODE_PRIVATE);
    }

    private static JSONObject state(Context context) {
        try {
            return new JSONObject(prefs(context).getString("state", "{}"));
        } catch (JSONException e) {
            return new JSONObject();
        }
    }

    private static String today() {
        SimpleDateFormat format = new SimpleDateFormat("yyyy-MM-dd", Locale.US);
        format.setTimeZone(BRASILIA);
        return format.format(new Date());
    }

    static boolean allowed(Context context) {
        return context.getSystemService(NotificationManager.class).areNotificationsEnabled();
    }

    static void save(Context context, String state) {
        prefs(context).edit().putString("state", state).apply();
        schedule(context);
    }

    /** Marca o próximo aviso. O horário é aproximado, para poupar bateria */
    static void schedule(Context context) {
        AlarmManager alarms = context.getSystemService(AlarmManager.class);
        PendingIntent alarm = PendingIntent.getBroadcast(context, 0, new Intent(context, ReminderReceiver.class),
                PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        JSONObject state = state(context);
        if (!state.optBoolean("enabled")) {
            alarms.cancel(alarm);
            return;
        }
        int hour = 8;
        int minute = 0;
        String[] time = state.optString("time", "08:00").split(":");
        try {
            hour = Integer.parseInt(time[0]);
            minute = Integer.parseInt(time[1]);
        } catch (RuntimeException ignored) {
            // horário inválido: fica o padrão
        }
        Calendar next = Calendar.getInstance(BRASILIA);
        next.set(Calendar.HOUR_OF_DAY, hour);
        next.set(Calendar.MINUTE, minute);
        next.set(Calendar.SECOND, 0);
        next.set(Calendar.MILLISECOND, 0);
        if (next.getTimeInMillis() <= System.currentTimeMillis()) next.add(Calendar.DAY_OF_MONTH, 1);
        alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next.getTimeInMillis(), alarm);
    }

    /** Na hora marcada: avisa se o versículo de hoje ainda não foi lido */
    static void remindIfNeeded(Context context) {
        JSONObject state = state(context);
        String today = today();
        if (!state.optBoolean("enabled") || today.equals(state.optString("lastRead"))) return;
        if (today.equals(prefs(context).getString("lastNotified", ""))) return;
        if (show(context)) prefs(context).edit().putString("lastNotified", today).apply();
    }

    static boolean show(Context context) {
        if (!allowed(context)) return false;
        NotificationManager manager = context.getSystemService(NotificationManager.class);
        manager.createNotificationChannel(
                new NotificationChannel(CHANNEL, "Lembrete diário", NotificationManager.IMPORTANCE_DEFAULT));
        manager.createNotificationChannel(
                new NotificationChannel(CHANNEL_SILENT, "Lembrete diário (sem som)", NotificationManager.IMPORTANCE_LOW));

        JSONObject state = state(context);
        JSONObject upcoming = state.optJSONObject("upcoming");
        String reference = upcoming == null ? "" : upcoming.optString(today());
        String text = reference.isEmpty() ? "Toque para ler o versículo de hoje" : reference + " · Toque para ler";
        int streak = state.optInt("streak");
        if (streak > 1) text += "\nNão perca sua sequência de " + streak + " dias";

        PendingIntent open = PendingIntent.getActivity(context, 1,
                new Intent(context, MainActivity.class).putExtra(MainActivity.EXTRA_PATH, "/"),
                PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        String channel = state.optBoolean("silent") ? CHANNEL_SILENT : CHANNEL;
        manager.notify(NOTIFICATION_ID, new Notification.Builder(context, channel)
                .setSmallIcon(R.drawable.ic_cross)
                .setContentTitle("Versículo do dia")
                .setContentText(text)
                .setStyle(new Notification.BigTextStyle().bigText(text))
                .setContentIntent(open)
                .setAutoCancel(true)
                .build());
        return true;
    }
}
