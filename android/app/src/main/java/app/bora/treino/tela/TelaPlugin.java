package app.bora.treino.tela;

import android.content.Context;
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
}
