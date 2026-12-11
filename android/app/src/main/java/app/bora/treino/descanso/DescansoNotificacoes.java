package app.bora.treino.descanso;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import app.bora.treino.MainActivity;
import app.bora.treino.R;
import app.bora.treino.registro.TreinoAtivoService;

public final class DescansoNotificacoes {

    public static final String CANAL_DESCANSO = "descanso";
    public static final String CANAL_FIM = "fim_descanso";
    public static final int ID_DESCANSO = 7201;
    public static final int ID_FIM = 7202;
    public static final String ACAO_SOMAR = "app.bora.treino.descanso.SOMAR";
    public static final String ACAO_PULAR = "app.bora.treino.descanso.PULAR";
    public static final String ACAO_FIM = "app.bora.treino.descanso.FIM";
    static final String PREFERENCIAS = "bora_descanso";
    static final String CHAVE_ATUAL = "atual";
    static final long[] VIBRACAO = { 0, 400, 150, 400 };
    static final long FIM_SOME_MS = 30_000L;

    private static final Handler principal = new Handler(Looper.getMainLooper());
    private static Runnable aviso;

    private DescansoNotificacoes() {}

    static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences(PREFERENCIAS, Context.MODE_PRIVATE);
    }

    public static Descanso atual(Context c) {
        return Descanso.deJson(prefs(c).getString(CHAVE_ATUAL, null));
    }

    static void guardar(Context c, Descanso d) {
        SharedPreferences.Editor e = prefs(c).edit();
        if (d == null) e.remove(CHAVE_ATUAL);
        else e.putString(CHAVE_ATUAL, d.paraJson());
        e.apply();
    }

    static void criarCanais(Context c) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationManager gerente = c.getSystemService(NotificationManager.class);
        if (gerente == null) return;
        if (gerente.getNotificationChannel(CANAL_DESCANSO) == null) {
            NotificationChannel canal = new NotificationChannel(CANAL_DESCANSO, c.getString(R.string.descanso_canal), NotificationManager.IMPORTANCE_LOW);
            canal.setSound(null, null);
            canal.enableVibration(false);
            canal.setShowBadge(false);
            canal.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
            gerente.createNotificationChannel(canal);
        }
        if (gerente.getNotificationChannel(CANAL_FIM) == null) {
            NotificationChannel canal = new NotificationChannel(CANAL_FIM, c.getString(R.string.descanso_fim_canal), NotificationManager.IMPORTANCE_HIGH);
            canal.setSound(null, null);
            canal.enableVibration(true);
            canal.setVibrationPattern(VIBRACAO);
            canal.setShowBadge(false);
            canal.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
            gerente.createNotificationChannel(canal);
        }
    }

    private static PendingIntent abrirSessao(Context c, Descanso d, int codigo) {
        Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse("bora://sessao/" + Uri.encode(d.sessaoId)), c, MainActivity.class)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        return PendingIntent.getActivity(c, codigo, intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private static PendingIntent transmitir(Context c, String acao, int codigo) {
        Intent intent = new Intent(c, DescansoReceiver.class).setAction(acao);
        return PendingIntent.getBroadcast(c, codigo, intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static Notification montarNotificacao(Context c, Descanso d) {
        Descanso.Especificacao e = d.especificacao();
        NotificationCompat.Builder b = new NotificationCompat.Builder(c, CANAL_DESCANSO)
            .setSmallIcon(R.drawable.rr_ic_notificacao)
            .setColor(0xFFF97316)
            .setContentTitle(d.titulo)
            .setContentText(d.texto)
            .setWhen(e.when)
            .setShowWhen(true)
            .setUsesChronometer(e.cronometro)
            .setChronometerCountDown(e.regressiva)
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setSilent(true)
            .setCategory(NotificationCompat.CATEGORY_STOPWATCH)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setContentIntent(abrirSessao(c, d, 11))
            .addAction(0, e.acoes[0], transmitir(c, ACAO_SOMAR, 12))
            .addAction(0, e.acoes[1], transmitir(c, ACAO_PULAR, 13));
        return b.build();
    }

    static void mostrar(Context c, Descanso d) {
        criarCanais(c);
        guardar(c, d);
        NotificationManagerCompat.from(c).cancel(ID_FIM);
        try {
            NotificationManagerCompat.from(c).notify(ID_DESCANSO, montarNotificacao(c, d));
        } catch (SecurityException semPermissao) {}
        agendarFim(c, d);
    }

    static void encerrar(Context c) {
        guardar(c, null);
        cancelarFim(c);
        NotificationManagerCompat.from(c).cancel(ID_DESCANSO);
    }

    static void avisarFim(Context c) {
        Descanso d = atual(c);
        if (d == null) return;
        if (System.currentTimeMillis() + 1_000 < d.fimEm) {
            agendarFim(c, d);
            return;
        }
        encerrar(c);
        criarCanais(c);
        Notification fim = new NotificationCompat.Builder(c, CANAL_FIM)
            .setSmallIcon(R.drawable.rr_ic_notificacao)
            .setColor(0xFFF97316)
            .setContentTitle(d.fimTitulo)
            .setContentText(d.fimTexto)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setCategory(NotificationCompat.CATEGORY_ALARM)
            .setVibrate(VIBRACAO)
            .setSilent(false)
            .setAutoCancel(true)
            .setTimeoutAfter(FIM_SOME_MS)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setContentIntent(abrirSessao(c, d, 14))
            .build();
        try {
            NotificationManagerCompat.from(c).notify(ID_FIM, fim);
        } catch (SecurityException semPermissao) {}
    }

    static void agendarFim(Context c, Descanso d) {
        cancelarFim(c);
        Context app = c.getApplicationContext();
        long espera = Math.max(0, d.fimEm - System.currentTimeMillis());
        if (TreinoAtivoService.rodando) {
            aviso = () -> avisarFim(app);
            principal.postDelayed(aviso, espera);
        }
        AlarmManager alarmes = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        if (alarmes != null) alarmes.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, d.fimEm, transmitir(c, ACAO_FIM, 15));
    }

    static void cancelarFim(Context c) {
        if (aviso != null) principal.removeCallbacks(aviso);
        aviso = null;
        AlarmManager alarmes = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        if (alarmes != null) alarmes.cancel(transmitir(c, ACAO_FIM, 15));
    }
}
