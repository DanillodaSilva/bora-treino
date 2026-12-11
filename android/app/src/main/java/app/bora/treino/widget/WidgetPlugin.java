package app.bora.treino.widget;

import android.content.Context;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "Widget")
public class WidgetPlugin extends Plugin {

    @PluginMethod
    public void publicar(PluginCall call) {
        String dados = call.getString("dados");
        if (dados == null || WidgetDados.ler(dados) == null) {
            call.reject("dados inválidos");
            return;
        }
        gravar(dados);
        call.resolve();
    }

    @PluginMethod
    public void limpar(PluginCall call) {
        gravar(null);
        call.resolve();
    }

    private void gravar(String dados) {
        Context c = getContext();
        c.getSharedPreferences(TreinoWidgetProvider.PREFERENCIAS, Context.MODE_PRIVATE)
            .edit()
            .putString(TreinoWidgetProvider.CHAVE_DADOS, dados)
            .apply();
        TreinoWidgetProvider.atualizarTodos(c);
    }
}
