package app.bora.treino.descanso;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.lang.ref.WeakReference;

@CapacitorPlugin(name = "Descanso")
public class DescansoPlugin extends Plugin {

    private static WeakReference<DescansoPlugin> ativo = new WeakReference<>(null);

    @Override
    public void load() {
        ativo = new WeakReference<>(this);
    }

    static void avisar(String tipo) {
        DescansoPlugin plugin = ativo.get();
        if (plugin == null) return;
        JSObject dados = new JSObject();
        dados.put("tipo", tipo);
        plugin.notifyListeners("acao", dados, true);
    }

    @PluginMethod
    public void mostrar(PluginCall call) {
        Long fimEm = call.getLong("fimEm");
        if (fimEm == null || fimEm <= 0) {
            call.reject("fimEm inválido");
            return;
        }
        Descanso d = new Descanso(
            fimEm,
            call.getString("titulo", ""),
            call.getString("texto", ""),
            call.getString("fimTitulo", ""),
            call.getString("fimTexto", ""),
            call.getString("sessaoId", "")
        );
        DescansoNotificacoes.mostrar(getContext(), d);
        call.resolve();
    }

    @PluginMethod
    public void atualizar(PluginCall call) {
        Long fimEm = call.getLong("fimEm");
        Descanso d = DescansoNotificacoes.atual(getContext());
        if (fimEm == null || d == null) {
            call.resolve();
            return;
        }
        DescansoNotificacoes.mostrar(getContext(), d.comFim(fimEm));
        call.resolve();
    }

    @PluginMethod
    public void encerrar(PluginCall call) {
        DescansoNotificacoes.encerrar(getContext());
        call.resolve();
    }

    @PluginMethod
    public void estado(PluginCall call) {
        Descanso d = DescansoNotificacoes.atual(getContext());
        JSObject r = new JSObject();
        if (d == null) r.put("fimEm", JSObject.NULL);
        else r.put("fimEm", d.fimEm);
        call.resolve(r);
    }
}
