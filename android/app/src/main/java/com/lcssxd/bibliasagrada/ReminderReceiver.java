package com.lcssxd.bibliasagrada;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Alarme do lembrete; também o remarca depois de reiniciar o celular ou atualizar o app */
public class ReminderReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent.getAction() == null) Reminder.remindIfNeeded(context);
        Reminder.schedule(context);
    }
}
