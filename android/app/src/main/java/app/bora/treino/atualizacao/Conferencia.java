package app.bora.treino.atualizacao;

import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.Set;

public final class Conferencia {

    public static final class Pacote {

        public final String nome;
        public final long versionCode;
        public final Set<String> assinaturas;

        public Pacote(String nome, long versionCode, Set<String> assinaturas) {
            this.nome = nome;
            this.versionCode = versionCode;
            this.assinaturas = assinaturas;
        }
    }

    private Conferencia() {}

    public static boolean mesmoArquivo(File arquivo, VersaoPublicada publicada) throws IOException {
        return arquivo.length() == publicada.tamanho && sha256(arquivo).equals(publicada.sha256);
    }

    public static boolean podeAtualizar(Pacote instalado, Pacote novo) {
        return (
            novo != null &&
            instalado.nome.equals(novo.nome) &&
            novo.versionCode > instalado.versionCode &&
            !instalado.assinaturas.isEmpty() &&
            instalado.assinaturas.equals(novo.assinaturas)
        );
    }

    public static String sha256(File arquivo) throws IOException {
        try (InputStream entrada = new FileInputStream(arquivo)) {
            MessageDigest resumo = MessageDigest.getInstance("SHA-256");
            byte[] bloco = new byte[64 * 1024];
            for (int n = entrada.read(bloco); n >= 0; n = entrada.read(bloco)) resumo.update(bloco, 0, n);
            StringBuilder texto = new StringBuilder();
            for (byte b : resumo.digest()) texto.append(Character.forDigit((b >> 4) & 15, 16)).append(Character.forDigit(b & 15, 16));
            return texto.toString();
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
