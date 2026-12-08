package app.bora.treino.registro;

import java.text.Normalizer;
import java.util.Locale;
import java.util.regex.Pattern;

public final class Normalizar {

    private static final Pattern ACENTOS = Pattern.compile("[\\u0300-\\u036f]");
    private static final Pattern ESPACOS = Pattern.compile("(?U)\\s+");

    private Normalizar() {}

    public static String chave(String nome) {
        String semAcento = ACENTOS.matcher(Normalizer.normalize(nome, Normalizer.Form.NFD)).replaceAll("");
        return ESPACOS.matcher(semAcento.toLowerCase(Locale.ROOT)).replaceAll(" ").trim();
    }
}
