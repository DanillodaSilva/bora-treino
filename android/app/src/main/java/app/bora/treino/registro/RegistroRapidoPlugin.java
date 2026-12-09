package app.bora.treino.registro;

import android.Manifest;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import androidx.core.app.NotificationManagerCompat;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PermissionState;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.lang.ref.WeakReference;
import java.util.ArrayList;
import java.util.List;
import org.json.JSONException;

@CapacitorPlugin(
    name = "RegistroRapido",
    permissions = { @Permission(alias = "notificacoes", strings = { Manifest.permission.POST_NOTIFICATIONS }) }
)
public class RegistroRapidoPlugin extends Plugin {

    private static volatile WeakReference<RegistroRapidoPlugin> instancia = new WeakReference<>(null);

    public static void avisar() {
        RegistroRapidoPlugin plugin = instancia.get();
        if (plugin != null) plugin.notifyListeners("pendentesAtualizados", new JSObject());
    }

    @Override
    public void load() {
        instancia = new WeakReference<>(this);
    }

    private SharedPreferences prefs() {
        return getContext().getSharedPreferences(Retrato.PREFERENCIAS, Context.MODE_PRIVATE);
    }

    @PluginMethod
    public void publicar(PluginCall call) {
        String json = call.getString("retrato");
        if (json == null || Retrato.deJson(json) == null) {
            call.reject("Retrato inválido");
            return;
        }
        Retrato.publicar(prefs(), json);
        CartaoTreino.atualizar(getContext());
        call.resolve();
    }

    @PluginMethod
    public void lerPendentes(PluginCall call) {
        JSArray lista = new JSArray();
        try {
            for (FilaPendentes.Entrada e : FilaPendentes.ler(prefs())) {
                lista.put(new JSObject(FilaPendentes.entradaParaJson(e).toString()));
            }
        } catch (JSONException e) {
            call.reject("Fila inválida");
            return;
        }
        JSObject resposta = new JSObject();
        resposta.put("pendentes", lista);
        call.resolve(resposta);
    }

    @PluginMethod
    public void confirmar(PluginCall call) {
        JSArray ids = call.getArray("ids");
        List<String> lista = new ArrayList<>();
        if (ids != null) {
            for (int i = 0; i < ids.length(); i++) {
                String id = ids.optString(i, null);
                if (id != null) lista.add(id);
            }
        }
        FilaPendentes.remover(prefs(), lista);
        call.resolve();
    }

    @PluginMethod
    public void definirLigado(PluginCall call) {
        boolean ligado = Boolean.TRUE.equals(call.getBoolean("ligado", false));
        SharedPreferences prefs = prefs();
        synchronized (Retrato.TRAVA) {
            prefs.edit().putBoolean(Retrato.CHAVE_LIGADO, ligado).commit();
        }
        CartaoTreino.atualizar(getContext());
        call.resolve();
    }

    @PluginMethod
    public void estado(PluginCall call) {
        JSObject resposta = new JSObject();
        resposta.put("notificacoes", notificacoesPermitidas());
        resposta.put("ligado", prefs().getBoolean(Retrato.CHAVE_LIGADO, false));
        call.resolve(resposta);
    }

    @PluginMethod
    public void pedirNotificacoes(PluginCall call) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU || getPermissionState("notificacoes") == PermissionState.GRANTED) {
            responderNotificacoes(call);
            return;
        }
        requestPermissionForAlias("notificacoes", call, "aposNotificacoes");
    }

    @PermissionCallback
    private void aposNotificacoes(PluginCall call) {
        responderNotificacoes(call);
    }

    private void responderNotificacoes(PluginCall call) {
        CartaoTreino.atualizar(getContext());
        JSObject resposta = new JSObject();
        resposta.put("notificacoes", notificacoesPermitidas());
        call.resolve(resposta);
    }

    @PluginMethod
    public void abrirInfoApp(PluginCall call) {
        abrir(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getContext().getPackageName())), call);
    }

    @PluginMethod
    public void testarCartao(PluginCall call) {
        JSObject resposta = new JSObject();
        resposta.put("notificacoes", CartaoTreino.mostrarExemplo(getContext()));
        call.resolve(resposta);
    }

    @PluginMethod
    public void testarPopup(PluginCall call) {
        abrir(new Intent(getContext(), RegistroRapidoActivity.class), call);
    }

    private void abrir(Intent intent, PluginCall call) {
        try {
            getContext().startActivity(intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
            call.resolve();
        } catch (RuntimeException e) {
            call.reject("Não foi possível abrir");
        }
    }

    private boolean notificacoesPermitidas() {
        return NotificationManagerCompat.from(getContext()).areNotificationsEnabled();
    }
}
