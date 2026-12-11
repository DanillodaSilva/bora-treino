package app.bora.treino.registro;

import android.app.KeyguardManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.SharedPreferences;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.IBinder;
import android.provider.Settings;
import androidx.core.app.NotificationCompat;
import androidx.core.content.ContextCompat;
import app.bora.treino.MainActivity;
import app.bora.treino.R;

public class TreinoAtivoService extends Service {

    public static final String CANAL = "treino_aberto";
    public static final int ID = 7102;
    public static final String EXTRA_AUTOMATICO = "automatico";

    public static volatile boolean rodando = false;

    private BroadcastReceiver tela;

    public static void atualizar(Context contexto) {
        Context app = contexto.getApplicationContext();
        Intent intent = new Intent(app, TreinoAtivoService.class);
        if (!deveRodar(app)) {
            app.stopService(intent);
            return;
        }
        try {
            ContextCompat.startForegroundService(app, intent);
        } catch (RuntimeException ignorada) {
        }
    }

    public static boolean podeSobrepor(Context contexto) {
        return Build.VERSION.SDK_INT < Build.VERSION_CODES.M || Settings.canDrawOverlays(contexto);
    }

    private static SharedPreferences prefs(Context contexto) {
        return contexto.getSharedPreferences(Retrato.PREFERENCIAS, Context.MODE_PRIVATE);
    }

    private static boolean deveRodar(Context contexto) {
        SharedPreferences prefs = prefs(contexto);
        return AberturaAutomatica.deveRodar(Retrato.ler(prefs), Retrato.hoje(), prefs.getBoolean(Retrato.CHAVE_LIGADO, false));
    }

    @Override
    public void onCreate() {
        super.onCreate();
        rodando = true;
        entrarEmPrimeiroPlano();
        tela = new BroadcastReceiver() {
            @Override
            public void onReceive(Context contexto, Intent intent) {
                telaAcendeu();
            }
        };
        ContextCompat.registerReceiver(this, tela, new IntentFilter(Intent.ACTION_SCREEN_ON), ContextCompat.RECEIVER_NOT_EXPORTED);
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        entrarEmPrimeiroPlano();
        if (!deveRodar(this)) stopSelf();
        return START_STICKY;
    }

    @Override
    public void onDestroy() {
        rodando = false;
        if (tela != null) unregisterReceiver(tela);
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    private void telaAcendeu() {
        SharedPreferences prefs = prefs(this);
        Retrato retrato = Retrato.ler(prefs);
        String hoje = Retrato.hoje();
        boolean ligado = prefs.getBoolean(Retrato.CHAVE_LIGADO, false);
        if (!AberturaAutomatica.deveRodar(retrato, hoje, ligado)) {
            stopSelf();
            return;
        }
        KeyguardManager bloqueio = (KeyguardManager) getSystemService(Context.KEYGUARD_SERVICE);
        boolean bloqueado = bloqueio != null && bloqueio.isKeyguardLocked();
        long ultimoSalvo = prefs.getLong(AberturaAutomatica.CHAVE_ULTIMO_SALVO, 0);
        if (!AberturaAutomatica.deveAbrir(retrato, hoje, ligado, bloqueado, System.currentTimeMillis(), ultimoSalvo)) return;
        if (!podeSobrepor(this)) return;
        try {
            startActivity(
                new Intent(this, RegistroRapidoActivity.class)
                    .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                    .putExtra(EXTRA_AUTOMATICO, true)
            );
        } catch (RuntimeException ignorada) {
        }
    }

    private void entrarEmPrimeiroPlano() {
        criarCanal();
        PendingIntent abrir = PendingIntent.getActivity(
            this,
            5,
            new Intent(this, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        Notification notificacao = new NotificationCompat.Builder(this, CANAL)
            .setSmallIcon(R.drawable.rr_ic_notificacao)
            .setColor(0xFFF97316)
            .setContentTitle(getString(R.string.servico_titulo))
            .setContentText(getString(R.string.servico_texto))
            .setOngoing(true)
            .setShowWhen(false)
            .setSilent(true)
            .setPriority(NotificationCompat.PRIORITY_MIN)
            .setVisibility(NotificationCompat.VISIBILITY_SECRET)
            .setContentIntent(abrir)
            .build();
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
                startForeground(ID, notificacao, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE);
            } else {
                startForeground(ID, notificacao);
            }
        } catch (RuntimeException e) {
            stopSelf();
        }
    }

    private void criarCanal() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationManager gerente = getSystemService(NotificationManager.class);
        if (gerente == null || gerente.getNotificationChannel(CANAL) != null) return;
        NotificationChannel canal = new NotificationChannel(CANAL, getString(R.string.servico_canal), NotificationManager.IMPORTANCE_MIN);
        canal.setDescription(getString(R.string.servico_canal_descricao));
        canal.setSound(null, null);
        canal.enableVibration(false);
        canal.setShowBadge(false);
        canal.setLockscreenVisibility(Notification.VISIBILITY_SECRET);
        gerente.createNotificationChannel(canal);
    }
}
