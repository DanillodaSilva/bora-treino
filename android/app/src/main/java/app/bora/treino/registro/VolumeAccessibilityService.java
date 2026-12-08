package app.bora.treino.registro;

import android.accessibilityservice.AccessibilityService;
import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.media.AudioManager;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.view.KeyEvent;
import android.view.accessibility.AccessibilityEvent;

public class VolumeAccessibilityService extends AccessibilityService {

    public static final String POPUP = "app.bora.treino.registro.RegistroRapidoActivity";
    public static volatile boolean popupAberto = false;

    private final DetectorToqueDuplo detector = new DetectorToqueDuplo(SystemClock::uptimeMillis);
    private final Handler handler = new Handler(Looper.getMainLooper());
    private final Runnable expirar = () -> {
        if (detector.aoExpirar() == DetectorToqueDuplo.Saida.SIMPLES) subirVolume();
    };
    private boolean descidaConsumida = false;

    @Override
    protected boolean onKeyEvent(KeyEvent evento) {
        if (evento.getKeyCode() != KeyEvent.KEYCODE_VOLUME_UP) return false;
        if (evento.getAction() == KeyEvent.ACTION_UP) {
            boolean consumida = descidaConsumida;
            descidaConsumida = false;
            return consumida;
        }
        if (evento.getAction() != KeyEvent.ACTION_DOWN) return false;
        if (evento.getRepeatCount() == 0) descidaConsumida = podeInterceptar();
        if (!descidaConsumida) {
            detector.cancelar();
            handler.removeCallbacks(expirar);
            return false;
        }
        DetectorToqueDuplo.Saida saida = detector.aoPressionar(evento.getRepeatCount());
        if (saida == DetectorToqueDuplo.Saida.DUPLO) {
            abrirPopup();
            vibrar();
        } else if (saida == DetectorToqueDuplo.Saida.SIMPLES || saida == DetectorToqueDuplo.Saida.LONGO) {
            subirVolume();
        }
        handler.removeCallbacks(expirar);
        long ms = detector.msAteExpirar();
        if (ms >= 0) handler.postDelayed(expirar, ms);
        return true;
    }

    private boolean podeInterceptar() {
        if (popupAberto) return false;
        SharedPreferences prefs = getSharedPreferences(Retrato.PREFERENCIAS, Context.MODE_PRIVATE);
        if (!prefs.getBoolean(Retrato.CHAVE_LIGADO, false)) return false;
        AudioManager audio = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
        if (audio == null || audio.getMode() != AudioManager.MODE_NORMAL) return false;
        Retrato retrato = Retrato.ler(prefs);
        return retrato != null && retrato.ativo && Retrato.hoje().equals(retrato.data);
    }

    private void subirVolume() {
        AudioManager audio = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
        if (audio == null) return;
        audio.adjustSuggestedStreamVolume(AudioManager.ADJUST_RAISE, AudioManager.USE_DEFAULT_STREAM_TYPE, AudioManager.FLAG_SHOW_UI);
    }

    private void abrirPopup() {
        Intent intent = new Intent().setClassName(this, POPUP).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        try {
            startActivity(intent);
        } catch (ActivityNotFoundException ignorada) {
        }
    }

    @SuppressWarnings("deprecation")
    private void vibrar() {
        Vibrator vibrador = (Vibrator) getSystemService(Context.VIBRATOR_SERVICE);
        if (vibrador == null || !vibrador.hasVibrator()) return;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            vibrador.vibrate(VibrationEffect.createOneShot(30, VibrationEffect.DEFAULT_AMPLITUDE));
        } else {
            vibrador.vibrate(30);
        }
    }

    @Override
    public void onAccessibilityEvent(AccessibilityEvent evento) {}

    @Override
    public void onInterrupt() {}
}
