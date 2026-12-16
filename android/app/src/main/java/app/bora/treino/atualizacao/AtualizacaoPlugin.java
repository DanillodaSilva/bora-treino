package app.bora.treino.atualizacao;

import android.content.Context;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.content.pm.Signature;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import androidx.core.content.FileProvider;
import androidx.core.content.pm.PackageInfoCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.IOException;
import java.util.HashSet;
import java.util.Set;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

@CapacitorPlugin(name = "Atualizacao")
public class AtualizacaoPlugin extends Plugin {

    private static final long FOLGA = 20L * 1024 * 1024;

    private final ExecutorService fila = Executors.newSingleThreadExecutor();
    private volatile Baixador baixador;
    private volatile VersaoPublicada baixada;

    @Override
    public void load() {
        fila.execute(this::limpar);
    }

    @Override
    protected void handleOnDestroy() {
        Baixador atual = baixador;
        if (atual != null) atual.cancelar();
        fila.shutdown();
    }

    private File pasta() {
        return new File(getContext().getCacheDir(), "atualizacao");
    }

    private File arquivo() {
        return new File(pasta(), "Bora.apk");
    }

    private void limpar() {
        baixada = null;
        File[] sobras = pasta().listFiles();
        if (sobras != null) for (File f : sobras) f.delete();
    }

    private boolean ligado() {
        return (getContext().getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) == 0;
    }

    private boolean desligado(PluginCall call) {
        if (ligado()) return false;
        call.reject("Atualização desligada nesta versão", "desligada");
        return true;
    }

    @PluginMethod
    public void consultar(PluginCall call) {
        JSObject resposta = new JSObject().put("ligada", ligado()).put("sdk", Build.VERSION.SDK_INT);
        try {
            PackageInfo instalada = getContext().getPackageManager().getPackageInfo(getContext().getPackageName(), 0);
            resposta.put("instalada", new JSObject().put("versao", instalada.versionName).put("versionCode", PackageInfoCompat.getLongVersionCode(instalada)));
        } catch (PackageManager.NameNotFoundException e) {
            call.reject("Versão instalada não encontrada", "erro");
            return;
        }
        if (!ligado()) {
            call.resolve(resposta.put("publicada", JSObject.NULL));
            return;
        }
        fila.execute(() -> {
            try {
                call.resolve(resposta.put("publicada", new Baixador().versao()));
            } catch (IOException | RuntimeException e) {
                call.reject("Sem internet", "sem-internet");
            }
        });
    }

    @PluginMethod
    public void baixar(PluginCall call) {
        if (desligado(call)) return;
        Baixador novo = new Baixador();
        baixador = novo;
        fila.execute(() -> {
            limpar();
            try {
                VersaoPublicada publicada = VersaoPublicada.deJson(novo.versao());
                if (publicada == null) {
                    call.reject("versao.json inválido", "arquivo-invalido");
                    return;
                }
                pasta().mkdirs();
                if (pasta().getUsableSpace() < publicada.tamanho + FOLGA) {
                    call.reject("Falta espaço", "sem-espaco");
                    return;
                }
                novo.apk(arquivo(), publicada.tamanho, p -> notifyListeners("progresso", new JSObject().put("porcento", p)));
                if (!confere(publicada)) {
                    limpar();
                    call.reject("O arquivo não passou na conferência", "arquivo-invalido");
                    return;
                }
                baixada = publicada;
                call.resolve();
            } catch (Baixador.Cancelado e) {
                limpar();
                call.reject("Cancelado", "cancelado");
            } catch (IOException | RuntimeException e) {
                boolean cheio = pasta().getUsableSpace() < FOLGA;
                limpar();
                call.reject("O download parou", cheio ? "sem-espaco" : "caiu");
            }
        });
    }

    @PluginMethod
    public void cancelar(PluginCall call) {
        Baixador atual = baixador;
        if (atual != null) atual.cancelar();
        fila.execute(() -> {
            limpar();
            call.resolve();
        });
    }

    @PluginMethod
    public void podeInstalar(PluginCall call) {
        call.resolve(new JSObject().put("pode", ligado() && getContext().getPackageManager().canRequestPackageInstalls()));
    }

    @PluginMethod
    public void abrirPermissao(PluginCall call) {
        if (desligado(call)) return;
        abrir(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getContext().getPackageName())), call);
    }

    @PluginMethod
    public void instalar(PluginCall call) {
        if (desligado(call)) return;
        fila.execute(() -> {
            VersaoPublicada publicada = baixada;
            boolean certo;
            try {
                certo = publicada != null && confere(publicada);
            } catch (IOException | RuntimeException e) {
                certo = false;
            }
            if (!certo) {
                limpar();
                call.reject("O arquivo não passou na conferência", "arquivo-invalido");
                return;
            }
            abrir(new Intent(Intent.ACTION_VIEW).setDataAndType(endereco(), "application/vnd.android.package-archive").addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION), call);
        });
    }

    private Uri endereco() {
        Context contexto = getContext();
        return FileProvider.getUriForFile(contexto, contexto.getPackageName() + ".fileprovider", arquivo());
    }

    private void abrir(Intent intent, PluginCall call) {
        try {
            getContext().startActivity(intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
            call.resolve();
        } catch (RuntimeException e) {
            call.reject("Não foi possível abrir", "erro");
        }
    }

    private boolean confere(VersaoPublicada publicada) throws IOException {
        File apk = arquivo();
        if (!Conferencia.mesmoArquivo(apk, publicada)) return false;
        PackageManager gerente = getContext().getPackageManager();
        try {
            PackageInfo instalado = gerente.getPackageInfo(getContext().getPackageName(), marcas());
            return Conferencia.podeAtualizar(pacote(instalado), pacote(gerente.getPackageArchiveInfo(apk.getPath(), marcas())));
        } catch (PackageManager.NameNotFoundException e) {
            return false;
        }
    }

    @SuppressWarnings("deprecation")
    private static int marcas() {
        int marcas = PackageManager.GET_SIGNATURES;
        return Build.VERSION.SDK_INT >= Build.VERSION_CODES.P ? marcas | PackageManager.GET_SIGNING_CERTIFICATES : marcas;
    }

    @SuppressWarnings("deprecation")
    private static Conferencia.Pacote pacote(PackageInfo info) {
        if (info == null) return null;
        Signature[] assinaturas = info.signatures;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P && info.signingInfo != null) assinaturas = info.signingInfo.getApkContentsSigners();
        Set<String> textos = new HashSet<>();
        if (assinaturas != null) for (Signature s : assinaturas) textos.add(s.toCharsString());
        return new Conferencia.Pacote(info.packageName, PackageInfoCompat.getLongVersionCode(info), textos);
    }
}
