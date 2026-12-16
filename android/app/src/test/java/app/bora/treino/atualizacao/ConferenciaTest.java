package app.bora.treino.atualizacao;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;

import java.io.File;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.util.Collections;
import java.util.Set;
import org.junit.Rule;
import org.junit.Test;
import org.junit.rules.TemporaryFolder;

public class ConferenciaTest {

    private static final String SHA_ABC = "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad";
    private static final Set<String> DNAP = Collections.singleton("dnap");

    @Rule
    public TemporaryFolder pasta = new TemporaryFolder();

    private static Conferencia.Pacote pacote(String nome, long codigo, Set<String> assinaturas) {
        return new Conferencia.Pacote(nome, codigo, assinaturas);
    }

    private static VersaoPublicada publicada(int tamanho, String sha) {
        return VersaoPublicada.deJson("{\"versionCode\":18,\"tamanho\":" + tamanho + ",\"sha256\":\"" + sha + "\"}");
    }

    @Test
    public void arquivoPrecisaTerOTamanhoEOSha256Publicados() throws IOException {
        File apk = pasta.newFile("Bora.apk");
        Files.write(apk.toPath(), "abc".getBytes(StandardCharsets.UTF_8));
        assertEquals(SHA_ABC, Conferencia.sha256(apk));
        assertTrue(Conferencia.mesmoArquivo(apk, publicada(3, SHA_ABC)));
        assertFalse(Conferencia.mesmoArquivo(apk, publicada(4, SHA_ABC)));
        assertFalse(Conferencia.mesmoArquivo(apk, publicada(3, SHA_ABC.replace('a', 'b'))));
    }

    @Test
    public void soAceitaOBoraMaisNovoComAMesmaAssinatura() {
        Conferencia.Pacote instalado = pacote("app.bora.treino", 17, DNAP);
        assertTrue(Conferencia.podeAtualizar(instalado, pacote("app.bora.treino", 18, DNAP)));
        assertFalse(Conferencia.podeAtualizar(instalado, pacote("app.outro", 18, DNAP)));
        assertFalse(Conferencia.podeAtualizar(instalado, pacote("app.bora.treino", 17, DNAP)));
        assertFalse(Conferencia.podeAtualizar(instalado, pacote("app.bora.treino", 18, Collections.singleton("outra"))));
        assertFalse(Conferencia.podeAtualizar(instalado, pacote("app.bora.treino", 18, Collections.emptySet())));
        assertFalse(Conferencia.podeAtualizar(instalado, null));
        assertFalse(Conferencia.podeAtualizar(pacote("app.bora.treino", 17, Collections.emptySet()), pacote("app.bora.treino", 18, Collections.emptySet())));
    }

    @Test
    public void versaoPublicadaInvalidaEIgnorada() {
        assertNotNull(publicada(3, SHA_ABC));
        assertNull(publicada(0, SHA_ABC));
        assertNull(publicada(300 * 1024 * 1024, SHA_ABC));
        assertNull(publicada(3, "abc"));
        assertNull(VersaoPublicada.deJson(""));
        assertNull(VersaoPublicada.deJson("{\"versionCode\":18}"));
    }
}
