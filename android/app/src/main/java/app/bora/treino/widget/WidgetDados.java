package app.bora.treino.widget;

import java.time.LocalDate;
import java.util.HashSet;
import java.util.Set;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

public final class WidgetDados {

    public enum Botao { COMECAR, CONTINUAR, ABRIR }

    public static final class Estado {

        public final String linha1;
        public final String linha2;
        public final String linha3;
        public final Botao botao;

        Estado(String linha1, String linha2, String linha3, Botao botao) {
            this.linha1 = linha1;
            this.linha2 = linha2;
            this.linha3 = linha3;
            this.botao = botao;
        }

        public boolean abreTreino() {
            return botao != Botao.ABRIR;
        }

        public String textoBotao() {
            switch (botao) {
                case COMECAR:
                    return "Começar";
                case CONTINUAR:
                    return "Continuar";
                default:
                    return "Abrir";
            }
        }
    }

    public static final String FORA = "Entre no Bora para ver seu treino";

    private final JSONObject semana;
    private final JSONObject ajustes;
    private final JSONObject emAndamento;
    private final Set<String> feitoEm = new HashSet<>();
    private final int sequencia;
    public final String capiPng;

    private WidgetDados(JSONObject o) {
        semana = o.optJSONObject("semana");
        ajustes = o.optJSONObject("ajustes");
        emAndamento = o.optJSONObject("emAndamento");
        JSONArray feitos = o.optJSONArray("feitoEm");
        if (feitos != null) for (int i = 0; i < feitos.length(); i++) feitoEm.add(feitos.optString(i));
        sequencia = Math.max(0, o.optInt("sequencia", 0));
        capiPng = o.optString("capiPng", "");
    }

    public static WidgetDados ler(String json) {
        if (json == null || json.isEmpty()) return null;
        try {
            JSONObject o = new JSONObject(json);
            if (o.optInt("versao", 0) != 1) return null;
            return new WidgetDados(o);
        } catch (JSONException e) {
            return null;
        }
    }

    private JSONObject treinoDe(String data, int dia) {
        if (ajustes != null && ajustes.has(data)) return ajustes.optJSONObject(data);
        return semana == null ? null : semana.optJSONObject(String.valueOf(dia));
    }

    private static String rotulo(JSONObject treino) {
        return "Treino " + treino.optString("letra");
    }

    private String textoSequencia() {
        if (sequencia <= 0) return "";
        return "Sequência: " + sequencia + (sequencia == 1 ? " semana" : " semanas");
    }

    private String proximo(String hoje, int dia) {
        LocalDate data = LocalDate.parse(hoje);
        for (int i = 1; i <= 7; i++) {
            int outro = ((dia - 1 + i) % 7) + 1;
            JSONObject t = treinoDe(data.plusDays(i).toString(), outro);
            if (t != null) return (i == 1 ? "Volta amanhã: " : "Próximo: ") + rotulo(t);
        }
        return "";
    }

    public Estado estado(String hoje, int diaSemana) {
        if (emAndamento != null && hoje.equals(emAndamento.optString("data"))) {
            return new Estado("Treino em andamento", emAndamento.optString("nome"), textoSequencia(), Botao.CONTINUAR);
        }
        JSONObject treino = treinoDe(hoje, diaSemana);
        if (feitoEm.contains(hoje)) {
            return new Estado("Treino de hoje feito!", proximo(hoje, diaSemana), textoSequencia(), Botao.ABRIR);
        }
        if (treino == null) {
            return new Estado("Hoje é descanso", proximo(hoje, diaSemana), textoSequencia(), Botao.ABRIR);
        }
        return new Estado("Hoje: " + rotulo(treino), treino.optString("nome"), textoSequencia(), Botao.COMECAR);
    }
}
