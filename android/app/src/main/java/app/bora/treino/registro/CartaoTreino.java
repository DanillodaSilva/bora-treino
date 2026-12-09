package app.bora.treino.registro;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import app.bora.treino.MainActivity;
import app.bora.treino.R;
import java.text.DecimalFormat;
import java.text.DecimalFormatSymbols;
import java.util.Locale;

public final class CartaoTreino {

    public static final String CANAL = "treino";
    public static final int ID = 7101;
    public static final String ACAO_FEITA = "app.bora.treino.registro.FEITA";
    public static final String EXTRA_CHAVE = "chave";
    public static final String EXTRA_EXERCICIO = "ordemExercicio";
    public static final String EXTRA_SERIE = "ordemSerie";

    private CartaoTreino() {}

    public static String textoCarga(ProximaSerie.Resultado r) {
        String reps = r.reps + (r.reps == 1 ? " repetição" : " repetições");
        if (r.cargaKg <= 0) return reps;
        String carga;
        if (Retrato.PLACA.equals(r.unidade)) {
            long n = Math.round(r.cargaKg);
            carga = n + (n == 1 ? " placa" : " placas");
        } else {
            DecimalFormat f = new DecimalFormat("0.##", DecimalFormatSymbols.getInstance(Locale.forLanguageTag("pt-BR")));
            carga = f.format(r.cargaKg) + " kg";
        }
        return carga + " × " + r.reps;
    }

    public static String titulo(ProximaSerie.Resultado r) {
        if (r.extra) return r.nome + " · série extra " + r.numero();
        return r.nome + " · série " + r.numero() + " de " + r.total;
    }

    public static void atualizar(Context contexto) {
        Context app = contexto.getApplicationContext();
        SharedPreferences prefs = app.getSharedPreferences(Retrato.PREFERENCIAS, Context.MODE_PRIVATE);
        Retrato retrato = Retrato.ler(prefs);
        String hoje = Retrato.hoje();
        boolean ligado = prefs.getBoolean(Retrato.CHAVE_LIGADO, false);
        NotificationManagerCompat gerente = NotificationManagerCompat.from(app);
        if (!ligado || !ProximaSerie.atualizado(retrato, hoje)) {
            gerente.cancel(ID);
            return;
        }
        if (!gerente.areNotificationsEnabled()) return;
        criarCanal(app);
        ProximaSerie.Resultado r = ProximaSerie.calcular(retrato, hoje);
        NotificationCompat.Builder b = new NotificationCompat.Builder(app, CANAL)
            .setSmallIcon(R.drawable.rr_ic_notificacao)
            .setColor(0xFFF97316)
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setShowWhen(false)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setPriority(NotificationCompat.PRIORITY_DEFAULT);
        if (r.estado == ProximaSerie.Estado.SERIE) {
            b.setContentTitle(titulo(r)).setContentText(textoCarga(r)).setContentIntent(popup(app));
            b.addAction(R.drawable.rr_ic_check, app.getString(R.string.cartao_feita), feita(app, r));
            b.addAction(R.drawable.rr_ic_mais, app.getString(R.string.cartao_ajustar), popup(app));
        } else {
            b.setContentTitle(app.getString(R.string.rr_completo_titulo))
                .setContentText(app.getString(R.string.rr_completo_texto))
                .setContentIntent(abrirBora(app));
        }
        try {
            gerente.notify(ID, b.build());
        } catch (SecurityException ignorada) {
        }
    }

    public static boolean mostrarExemplo(Context contexto) {
        Context app = contexto.getApplicationContext();
        NotificationManagerCompat gerente = NotificationManagerCompat.from(app);
        if (!gerente.areNotificationsEnabled()) return false;
        criarCanal(app);
        Intent intent = new Intent(app, CartaoTreinoReceiver.class).setAction(ACAO_FEITA).putExtra(EXTRA_CHAVE, "exemplo");
        NotificationCompat.Builder b = new NotificationCompat.Builder(app, CANAL)
            .setSmallIcon(R.drawable.rr_ic_notificacao)
            .setColor(0xFFF97316)
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setShowWhen(false)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setPriority(NotificationCompat.PRIORITY_DEFAULT)
            .setSubText(app.getString(R.string.cartao_teste))
            .setContentTitle(app.getString(R.string.cartao_exemplo_titulo))
            .setContentText(app.getString(R.string.cartao_exemplo_texto))
            .setContentIntent(popup(app))
            .addAction(R.drawable.rr_ic_check, app.getString(R.string.cartao_feita), PendingIntent.getBroadcast(app, 4, intent, flags()))
            .addAction(R.drawable.rr_ic_mais, app.getString(R.string.cartao_ajustar), popup(app));
        try {
            gerente.notify(ID, b.build());
            return true;
        } catch (SecurityException e) {
            return false;
        }
    }

    public static void esconder(Context contexto) {
        NotificationManagerCompat.from(contexto.getApplicationContext()).cancel(ID);
    }

    private static void criarCanal(Context app) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationManager gerente = app.getSystemService(NotificationManager.class);
        if (gerente == null || gerente.getNotificationChannel(CANAL) != null) return;
        NotificationChannel canal = new NotificationChannel(CANAL, app.getString(R.string.cartao_canal), NotificationManager.IMPORTANCE_DEFAULT);
        canal.setDescription(app.getString(R.string.cartao_canal_descricao));
        canal.setSound(null, null);
        canal.enableVibration(false);
        canal.setShowBadge(false);
        canal.setLockscreenVisibility(android.app.Notification.VISIBILITY_PUBLIC);
        gerente.createNotificationChannel(canal);
    }

    private static int flags() {
        return PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE;
    }

    private static PendingIntent popup(Context app) {
        Intent intent = new Intent(app, RegistroRapidoActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        return PendingIntent.getActivity(app, 1, intent, flags());
    }

    private static PendingIntent abrirBora(Context app) {
        Intent intent = new Intent(app, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        return PendingIntent.getActivity(app, 2, intent, flags());
    }

    private static PendingIntent feita(Context app, ProximaSerie.Resultado r) {
        Intent intent = new Intent(app, CartaoTreinoReceiver.class)
            .setAction(ACAO_FEITA)
            .putExtra(EXTRA_CHAVE, r.chave)
            .putExtra(EXTRA_EXERCICIO, r.ordemExercicio)
            .putExtra(EXTRA_SERIE, r.ordemSerie);
        return PendingIntent.getBroadcast(app, 3, intent, flags());
    }
}
