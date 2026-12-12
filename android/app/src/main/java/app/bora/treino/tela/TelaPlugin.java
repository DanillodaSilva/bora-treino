package app.bora.treino.tela;

import android.app.Activity;
import android.content.Context;
import android.view.WindowManager.LayoutParams;
import android.view.accessibility.AccessibilityManager;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "Tela")
public class TelaPlugin extends Plugin {

    @PluginMethod
    public void leitorDeTela(PluginCall call) {
        AccessibilityManager gerente = (AccessibilityManager) getContext()
            .getSystemService(Context.ACCESSIBILITY_SERVICE);
        boolean ligado = gerente != null && gerente.isTouchExplorationEnabled();
        call.resolve(new JSObject().put("ligado", ligado));
    }

    @PluginMethod
    public void manterLigada(PluginCall call) {
        boolean ligada = Boolean.TRUE.equals(call.getBoolean("ligada", false));
        Activity tela = getActivity();
        tela.runOnUiThread(() -> {
            if (ligada) tela.getWindow().addFlags(LayoutParams.FLAG_KEEP_SCREEN_ON);
            else tela.getWindow().clearFlags(LayoutParams.FLAG_KEEP_SCREEN_ON);
            call.resolve();
        });
    }
}
