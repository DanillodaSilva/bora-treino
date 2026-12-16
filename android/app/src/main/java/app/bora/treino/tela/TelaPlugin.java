package app.bora.treino.tela;

import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.provider.Settings;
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
    public void abrirConfiguracoes(PluginCall call) {
        Uri pacote = Uri.parse("package:" + getContext().getPackageName());
        try {
            getActivity().startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, pacote));
            call.resolve();
        } catch (RuntimeException e) {
            call.reject("não abriu");
        }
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
