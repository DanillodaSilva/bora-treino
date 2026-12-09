package app.bora.treino.registro;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.os.VibrationEffect;
import android.os.Vibrator;
import java.util.UUID;

public class CartaoTreinoReceiver extends BroadcastReceiver {

    @Override
    public void onReceive(Context contexto, Intent intent) {
        if (!CartaoTreino.ACAO_FEITA.equals(intent.getAction())) return;
        SharedPreferences prefs = contexto.getSharedPreferences(Retrato.PREFERENCIAS, Context.MODE_PRIVATE);
        boolean salvou = marcarFeita(
            prefs,
            intent.getStringExtra(CartaoTreino.EXTRA_CHAVE),
            intent.getIntExtra(CartaoTreino.EXTRA_EXERCICIO, -1),
            intent.getIntExtra(CartaoTreino.EXTRA_SERIE, -1),
            Retrato.hoje(),
            Retrato.agoraIso()
        );
        if (salvou) {
            vibrar(contexto);
            RegistroRapidoPlugin.avisar();
        }
        CartaoTreino.atualizar(contexto);
    }

    public static boolean marcarFeita(SharedPreferences prefs, String chave, int ordemExercicio, int ordemSerie, String hoje, String agoraIso) {
        synchronized (Retrato.TRAVA) {
            Retrato retrato = Retrato.ler(prefs);
            ProximaSerie.Resultado r = ProximaSerie.calcular(retrato, hoje);
            if (r.estado != ProximaSerie.Estado.SERIE) return false;
            if (chave == null || !chave.equals(r.chave) || r.ordemExercicio != ordemExercicio || r.ordemSerie != ordemSerie) return false;
            return Retrato.salvarSerie(prefs, r, r.cargaKg, r.reps, agoraIso, hoje, UUID.randomUUID().toString(), UUID.randomUUID().toString()) != null;
        }
    }

    @SuppressWarnings("deprecation")
    private static void vibrar(Context contexto) {
        Vibrator vibrador = (Vibrator) contexto.getSystemService(Context.VIBRATOR_SERVICE);
        if (vibrador == null || !vibrador.hasVibrator()) return;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            vibrador.vibrate(VibrationEffect.createOneShot(30, VibrationEffect.DEFAULT_AMPLITUDE));
        } else {
            vibrador.vibrate(30);
        }
    }
}
