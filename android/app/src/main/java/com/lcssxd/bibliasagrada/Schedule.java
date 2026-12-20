package com.lcssxd.bibliasagrada;

/**
 * Horários das notificações, em minutos do dia (horário de Brasília). Sem nada
 * do Android, para dar para testar com o Java comum.
 */
final class Schedule {
    /** Um aviso do versículo em cada faixa: manhã, tarde e noite */
    private static final int[][] WINDOWS = {{8 * 60, 12 * 60}, {12 * 60, 17 * 60}, {17 * 60, 21 * 60}};

    private Schedule() {
    }

    /** Horários sorteados do versículo: mudam a cada dia, mas a mesma data dá sempre os mesmos */
    static int[] verseSlots(String day) {
        int[] slots = new int[WINDOWS.length];
        for (int i = 0; i < WINDOWS.length; i++) {
            int span = WINDOWS[i][1] - WINDOWS[i][0];
            slots[i] = WINDOWS[i][0] + (int) Math.floorMod(mix(day.hashCode() * 31L + i), (long) span);
        }
        return slots;
    }

    /** Quantos avisos do versículo já deviam ter chegado até este minuto */
    static int dueVerses(String day, int minute) {
        int count = 0;
        for (int slot : verseSlots(day)) if (slot <= minute) count++;
        return count;
    }

    /**
     * Próximo aviso depois de agora: {dias a partir de hoje, minuto do dia}, ou
     * null se nada estiver ligado. Hoje: só os horários que ainda não passaram.
     */
    static int[] next(String today, String tomorrow, int minute, boolean verse, int reminderMinute) {
        int found = nextOn(today, minute, verse, reminderMinute);
        if (found >= 0) return new int[]{0, found};
        found = nextOn(tomorrow, -1, verse, reminderMinute);
        return found >= 0 ? new int[]{1, found} : null;
    }

    /** reminderMinute < 0: lembrete da sequência desligado */
    private static int nextOn(String day, int after, boolean verse, int reminderMinute) {
        int best = -1;
        if (verse) {
            for (int slot : verseSlots(day)) if (slot > after && (best < 0 || slot < best)) best = slot;
        }
        if (reminderMinute > after && (best < 0 || reminderMinute < best)) best = reminderMinute;
        return best;
    }

    /** Embaralha bem os bits (SplitMix64): datas seguidas não dão horários parecidos */
    private static long mix(long x) {
        x += 0x9e3779b97f4a7c15L;
        x = (x ^ (x >>> 30)) * 0xbf58476d1ce4e5b9L;
        x = (x ^ (x >>> 27)) * 0x94d049bb133111ebL;
        return x ^ (x >>> 31);
    }
}
