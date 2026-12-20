package com.lcssxd.bibliasagrada;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.drawable.Icon;

import org.json.JSONException;
import org.json.JSONObject;

import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Locale;
import java.util.TimeZone;

/**
 * Notificações do app (o app web tem só o lembrete, em public/sw-reminder.js):
 * - versículo do dia, 3 vezes ao dia em horários sorteados, até a pessoa ler;
 * - lembrete da sequência no horário escolhido, se ainda não leu.
 * O estado vem da página (useReminder.js) a cada mudança.
 */
final class Reminder {
    private static final String CHANNEL_VERSE = "verse";
    private static final String CHANNEL_VERSE_SILENT = "verse-silent";
    private static final String CHANNEL_STREAK = "reminder";
    private static final String CHANNEL_STREAK_SILENT = "reminder-silent";
    private static final int ID_STREAK = 2;
    private static final int ID_VERSE = 3;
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

    private static Calendar now() {
        return Calendar.getInstance(BRASILIA);
    }

    private static String dayOf(Calendar calendar) {
        SimpleDateFormat format = new SimpleDateFormat("yyyy-MM-dd", Locale.US);
        format.setTimeZone(BRASILIA);
        return format.format(calendar.getTime());
    }

    private static String dayAfter(Calendar calendar, int days) {
        Calendar copy = (Calendar) calendar.clone();
        copy.add(Calendar.DAY_OF_MONTH, days);
        return dayOf(copy);
    }

    private static int minuteOf(Calendar calendar) {
        return calendar.get(Calendar.HOUR_OF_DAY) * 60 + calendar.get(Calendar.MINUTE);
    }

    /** Horário do lembrete da sequência em minutos, ou -1 se estiver desligado */
    private static int reminderMinute(JSONObject state) {
        if (!state.optBoolean("enabled")) return -1;
        String[] time = state.optString("time", "08:00").split(":");
        try {
            return Integer.parseInt(time[0]) * 60 + Integer.parseInt(time[1]);
        } catch (RuntimeException e) {
            return 8 * 60;
        }
    }

    static boolean allowed(Context context) {
        return context.getSystemService(NotificationManager.class).areNotificationsEnabled();
    }

    static void save(Context context, String state) {
        prefs(context).edit().putString("state", state).apply();
        // Já leu hoje: os avisos de hoje perdem o sentido
        if (dayOf(now()).equals(state(context).optString("lastRead"))) {
            NotificationManager manager = context.getSystemService(NotificationManager.class);
            manager.cancel(ID_VERSE);
            manager.cancel(ID_STREAK);
        }
        schedule(context);
    }

    /** Marca o próximo aviso. O horário é aproximado, para poupar bateria */
    static void schedule(Context context) {
        AlarmManager alarms = context.getSystemService(AlarmManager.class);
        PendingIntent alarm = PendingIntent.getBroadcast(context, 0, new Intent(context, ReminderReceiver.class),
                PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        JSONObject state = state(context);
        Calendar now = now();
        int[] next = Schedule.next(dayOf(now), dayAfter(now, 1), minuteOf(now),
                state.optBoolean("verse"), reminderMinute(state));
        if (next == null) {
            alarms.cancel(alarm);
            return;
        }
        Calendar at = (Calendar) now.clone();
        at.add(Calendar.DAY_OF_MONTH, next[0]);
        at.set(Calendar.HOUR_OF_DAY, next[1] / 60);
        at.set(Calendar.MINUTE, next[1] % 60);
        at.set(Calendar.SECOND, 0);
        at.set(Calendar.MILLISECOND, 0);
        alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at.getTimeInMillis(), alarm);
    }

    /** Hora de um aviso: mostra o que já venceu e ainda não foi mostrado hoje */
    static void remindIfNeeded(Context context) {
        JSONObject state = state(context);
        Calendar now = now();
        String today = dayOf(now);
        int minute = minuteOf(now);
        if (today.equals(state.optString("lastRead"))) return;
        SharedPreferences prefs = prefs(context);

        if (state.optBoolean("verse")) {
            int due = Schedule.dueVerses(today, minute);
            int shown = today.equals(prefs.getString("verseDay", "")) ? prefs.getInt("verseCount", 0) : 0;
            // Atrasado (celular em repouso): um aviso só, não vários de uma vez
            if (due > shown && showVerse(context, state, today)) {
                prefs.edit().putString("verseDay", today).putInt("verseCount", due).apply();
            }
        }

        int reminder = reminderMinute(state);
        if (reminder >= 0 && minute >= reminder && !today.equals(prefs.getString("lastNotified", ""))
                && showStreak(context, state, now)) {
            prefs.edit().putString("lastNotified", today).apply();
        }
    }

    /** Botão "Testar notificação": as duas, com os dados de hoje */
    static boolean test(Context context) {
        JSONObject state = state(context);
        Calendar now = now();
        boolean verse = !state.optBoolean("verse") || showVerse(context, state, dayOf(now));
        boolean streak = !state.optBoolean("enabled") || showStreak(context, state, now);
        return verse && streak;
    }

    /* ---------- Notificações ---------- */

    private static NotificationManager manager(Context context) {
        NotificationManager manager = context.getSystemService(NotificationManager.class);
        manager.createNotificationChannel(new NotificationChannel(
                CHANNEL_VERSE, "Versículo do dia", NotificationManager.IMPORTANCE_DEFAULT));
        manager.createNotificationChannel(new NotificationChannel(
                CHANNEL_VERSE_SILENT, "Versículo do dia (sem som)", NotificationManager.IMPORTANCE_LOW));
        manager.createNotificationChannel(new NotificationChannel(
                CHANNEL_STREAK, "Lembrete da sequência", NotificationManager.IMPORTANCE_DEFAULT));
        manager.createNotificationChannel(new NotificationChannel(
                CHANNEL_STREAK_SILENT, "Lembrete da sequência (sem som)", NotificationManager.IMPORTANCE_LOW));
        return manager;
    }

    private static PendingIntent openApp(Context context) {
        return PendingIntent.getActivity(context, 1,
                new Intent(context, MainActivity.class).putExtra(MainActivity.EXTRA_PATH, "/"),
                PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    private static Notification.Builder builder(Context context, String channel, String title, String text) {
        return new Notification.Builder(context, channel)
                .setSmallIcon(R.drawable.ic_cross)
                .setContentTitle(title)
                .setContentText(text)
                .setStyle(new Notification.BigTextStyle().bigText(text))
                .setContentIntent(openApp(context))
                .setAutoCancel(true);
    }

    /** "“No princípio…” / Gênesis 1:1 ARA", com Ler e Compartilhar */
    private static boolean showVerse(Context context, JSONObject state, String day) {
        if (!allowed(context)) return false;
        boolean silent = state.optBoolean("silent");
        JSONObject verses = state.optJSONObject("verses");
        JSONObject verse = verses == null ? null : verses.optJSONObject(day);
        JSONObject upcoming = state.optJSONObject("upcoming");
        String reference = upcoming == null ? "" : upcoming.optString(day);

        String text;
        String share;
        if (verse != null) {
            text = "“" + verse.optString("text") + "”\n" + verse.optString("ref");
            share = verse.optString("share", text);
        } else { // app sem abrir há semanas: sem o texto, só a referência
            text = reference.isEmpty() ? "Toque para ler o versículo de hoje" : reference + " · Toque para ler";
            share = null;
        }

        Notification.Builder notification = builder(context,
                silent ? CHANNEL_VERSE_SILENT : CHANNEL_VERSE, "Versículo do dia", text)
                .addAction(new Notification.Action.Builder(
                        Icon.createWithResource(context, R.drawable.ic_play), "Ler", openApp(context)).build());
        if (share != null) {
            Intent send = new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, share);
            PendingIntent chooser = PendingIntent.getActivity(context, 2, Intent.createChooser(send, null),
                    PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
            notification.addAction(new Notification.Action.Builder(
                    Icon.createWithResource(context, R.drawable.ic_next), "Compartilhar", chooser).build());
        }
        manager(context).notify(ID_VERSE, notification.build());
        return true;
    }

    /** Lembrete da sequência: quantos dias seguidos a pessoa pode perder */
    private static boolean showStreak(Context context, JSONObject state, Calendar now) {
        if (!allowed(context)) return false;
        // A sequência gravada vale se a última leitura foi ontem; antes disso, já foi perdida
        int streak = dayAfter(now, -1).equals(state.optString("lastRead")) ? state.optInt("streak") : 0;
        String title;
        String text;
        if (streak > 1) {
            title = "Não perca sua sequência";
            text = "Você está há " + streak + " dias seguidos lendo o versículo do dia. Leia o de hoje para não interromper.";
        } else if (streak == 1) {
            title = "Comece uma sequência";
            text = "Você leu ontem. Leia o versículo de hoje para começar uma sequência.";
        } else {
            title = "Versículo do dia";
            text = "Você ainda não leu o versículo de hoje. Toque para ler.";
        }
        String channel = state.optBoolean("silent") ? CHANNEL_STREAK_SILENT : CHANNEL_STREAK;
        manager(context).notify(ID_STREAK, builder(context, channel, title, text).build());
        return true;
    }
}
