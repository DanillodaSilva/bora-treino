package app.bora.treino.descanso;

import org.json.JSONException;
import org.json.JSONObject;

public final class Descanso {

    public static final long SOMA_MS = 30_000L;
    public static final String ACAO_SOMAR = "+30 s";
    public static final String ACAO_PULAR = "Pular";

    public final long fimEm;
    public final String titulo;
    public final String texto;
    public final String fimTitulo;
    public final String fimTexto;
    public final String sessaoId;

    public Descanso(long fimEm, String titulo, String texto, String fimTitulo, String fimTexto, String sessaoId) {
        this.fimEm = fimEm;
        this.titulo = titulo == null ? "" : titulo;
        this.texto = texto == null ? "" : texto;
        this.fimTitulo = fimTitulo == null ? "" : fimTitulo;
        this.fimTexto = fimTexto == null ? "" : fimTexto;
        this.sessaoId = sessaoId == null ? "" : sessaoId;
    }

    public Descanso comFim(long novoFim) {
        return new Descanso(novoFim, titulo, texto, fimTitulo, fimTexto, sessaoId);
    }

    public Descanso somar30() {
        return comFim(fimEm + SOMA_MS);
    }

    public Especificacao especificacao() {
        return new Especificacao(fimEm, true, true, new String[] { ACAO_SOMAR, ACAO_PULAR });
    }

    public String paraJson() {
        try {
            return new JSONObject()
                .put("fimEm", fimEm)
                .put("titulo", titulo)
                .put("texto", texto)
                .put("fimTitulo", fimTitulo)
                .put("fimTexto", fimTexto)
                .put("sessaoId", sessaoId)
                .toString();
        } catch (JSONException e) {
            return "{}";
        }
    }

    public static Descanso deJson(String json) {
        if (json == null || json.isEmpty()) return null;
        try {
            JSONObject o = new JSONObject(json);
            long fim = o.optLong("fimEm", 0);
            if (fim <= 0) return null;
            return new Descanso(
                fim,
                o.optString("titulo"),
                o.optString("texto"),
                o.optString("fimTitulo"),
                o.optString("fimTexto"),
                o.optString("sessaoId")
            );
        } catch (JSONException e) {
            return null;
        }
    }

    public static final class Especificacao {

        public final long when;
        public final boolean cronometro;
        public final boolean regressiva;
        public final String[] acoes;

        Especificacao(long when, boolean cronometro, boolean regressiva, String[] acoes) {
            this.when = when;
            this.cronometro = cronometro;
            this.regressiva = regressiva;
            this.acoes = acoes;
        }
    }
}
