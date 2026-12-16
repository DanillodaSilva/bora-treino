package app.bora.treino.atualizacao;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import javax.net.ssl.HttpsURLConnection;

final class Baixador {

    interface Progresso {
        void mudou(int porcento);
    }

    static final class Cancelado extends IOException {}

    private static final String SITE = "https://bora-app-treino.vercel.app";
    private static final int LIMITE_VERSAO = 16 * 1024;
    private static final int ESPERA_MS = 10_000;
    private static final int ESPERA_APK_MS = 20_000;

    private volatile HttpsURLConnection aberta;
    private volatile boolean cancelado;

    void cancelar() {
        cancelado = true;
        HttpsURLConnection atual = aberta;
        if (atual != null) atual.disconnect();
    }

    private InputStream abrir(String caminho, int esperaMs) throws IOException {
        HttpsURLConnection conexao = (HttpsURLConnection) new URL(SITE + caminho).openConnection();
        aberta = conexao;
        if (cancelado) throw new Cancelado();
        conexao.setInstanceFollowRedirects(false);
        conexao.setUseCaches(false);
        conexao.setConnectTimeout(esperaMs);
        conexao.setReadTimeout(esperaMs);
        conexao.setRequestProperty("User-Agent", "Bora");
        if (conexao.getResponseCode() != HttpsURLConnection.HTTP_OK) throw new IOException("Resposta " + conexao.getResponseCode());
        return conexao.getInputStream();
    }

    private void fechar() {
        HttpsURLConnection atual = aberta;
        aberta = null;
        if (atual != null) atual.disconnect();
    }

    String versao() throws IOException {
        long limite = System.nanoTime() + ESPERA_MS * 1_000_000L;
        try (InputStream entrada = abrir("/versao.json", ESPERA_MS)) {
            ByteArrayOutputStream saida = new ByteArrayOutputStream();
            byte[] bloco = new byte[4096];
            for (int n = entrada.read(bloco); n >= 0; n = entrada.read(bloco)) {
                saida.write(bloco, 0, n);
                if (saida.size() > LIMITE_VERSAO || System.nanoTime() > limite) throw new IOException("versao.json fora do limite");
            }
            return new String(saida.toByteArray(), StandardCharsets.UTF_8);
        } finally {
            fechar();
        }
    }

    void apk(File destino, long tamanho, Progresso progresso) throws IOException {
        try (InputStream entrada = abrir("/apk/Bora.apk", ESPERA_APK_MS); OutputStream saida = new FileOutputStream(destino)) {
            byte[] bloco = new byte[64 * 1024];
            long lidos = 0;
            int ultimo = -1;
            for (int n = entrada.read(bloco); n >= 0; n = entrada.read(bloco)) {
                if (cancelado) throw new Cancelado();
                lidos += n;
                if (lidos > tamanho) return;
                saida.write(bloco, 0, n);
                int porcento = (int) (lidos * 100 / tamanho);
                if (porcento != ultimo) progresso.mudou(ultimo = porcento);
            }
            if (lidos < tamanho) throw new IOException("Download incompleto");
        } catch (IOException e) {
            if (cancelado) throw new Cancelado();
            throw e;
        } finally {
            fechar();
        }
    }
}
