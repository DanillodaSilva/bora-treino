package app.bora.treino.registro;

import android.content.SharedPreferences;
import org.json.JSONException;
import org.json.JSONObject;

public final class Escolha {

    public static final String CHAVE = "escolha";

    public static final class Troca {
        public String deChave;
        public String deNome;
        public String exercicioId;
        public String nome;
        public double incrementoKg = Retrato.INCREMENTO_PADRAO;
        public String unidade = Retrato.KG;
        public String tipo;
        public Double cargaKg;
        public Integer reps;
        public Integer segundos;
        public boolean primeiraVez;
        public String ultima;
    }

    public String data;
    public String sessaoId;
    public String em;
    public int ordemExercicio;
    public String chave;
    public Troca troca;

    static Escolha nova(Retrato retrato, int ordemExercicio, String chave, String agoraIso, String hoje) {
        Escolha e = new Escolha();
        e.data = hoje;
        e.sessaoId = retrato.idDaSessao();
        e.em = agoraIso;
        e.ordemExercicio = ordemExercicio;
        e.chave = chave;
        return e;
    }

    static Escolha deResultado(Retrato retrato, ProximaSerie.Resultado de, ProximaSerie.Resultado para, String agoraIso, String hoje) {
        if (!para.extra) return nova(retrato, para.ordemExercicio, para.chave, agoraIso, hoje);
        if (retrato.exercicioPorChave(para.chave) != null) return null;
        if (de == null || de.estado != ProximaSerie.Estado.SERIE || de.extra) return null;
        Escolha e = nova(retrato, de.ordemExercicio, para.chave, agoraIso, hoje);
        Troca t = new Troca();
        t.deChave = de.chaveNoRetrato();
        t.deNome = de.trocaDe == null ? de.nome : de.trocaDe.nome;
        t.exercicioId = para.exercicioId;
        t.nome = para.nome;
        t.incrementoKg = para.incrementoKg;
        t.unidade = para.unidade;
        t.tipo = para.tipo;
        t.cargaKg = para.cargaKg;
        t.reps = para.porTempo() ? null : para.reps;
        t.segundos = para.porTempo() ? para.segundos : null;
        t.primeiraVez = para.primeiraVez;
        t.ultima = para.ultima;
        e.troca = t;
        return e;
    }

    public Retrato.Exercicio noRetrato(Retrato retrato, String hoje) {
        if (!hoje.equals(data)) return null;
        String sessao = retrato.idDaSessao();
        if (sessao == null ? sessaoId != null : !sessao.equals(sessaoId)) return null;
        return retrato.exercicio(ordemExercicio, troca == null ? chave : troca.deChave);
    }

    public static Escolha deJson(String json) {
        if (json == null || json.isEmpty()) return null;
        try {
            JSONObject o = new JSONObject(json);
            Escolha e = new Escolha();
            e.data = o.getString("data");
            e.sessaoId = FilaPendentes.textoOuNulo(o, "sessaoId");
            e.em = o.getString("em");
            e.ordemExercicio = o.getInt("ordemExercicio");
            e.chave = o.getString("chave");
            JSONObject t = o.optJSONObject("troca");
            if (t != null) {
                e.troca = new Troca();
                e.troca.deChave = t.getString("deChave");
                e.troca.deNome = t.getString("deNome");
                e.troca.exercicioId = FilaPendentes.textoOuNulo(t, "exercicioId");
                e.troca.nome = t.getString("nome");
                e.troca.incrementoKg = t.optDouble("incrementoKg", Retrato.INCREMENTO_PADRAO);
                e.troca.unidade = Retrato.unidadeDe(t);
                e.troca.tipo = Retrato.tipoDe(t);
                e.troca.cargaKg = t.isNull("cargaKg") ? null : t.getDouble("cargaKg");
                e.troca.reps = Retrato.inteiroOuNulo(t, "reps");
                e.troca.segundos = Retrato.inteiroOuNulo(t, "segundos");
                e.troca.primeiraVez = t.optBoolean("primeiraVez", false);
                e.troca.ultima = FilaPendentes.textoOuNulo(t, "ultima");
            }
            return e;
        } catch (JSONException ex) {
            return null;
        }
    }

    public String paraJson() {
        try {
            JSONObject o = new JSONObject();
            o.put("data", data);
            o.put("sessaoId", FilaPendentes.nuloOu(sessaoId));
            o.put("em", em);
            o.put("ordemExercicio", ordemExercicio);
            o.put("chave", chave);
            if (troca == null) o.put("troca", JSONObject.NULL);
            else {
                JSONObject t = new JSONObject();
                t.put("deChave", troca.deChave);
                t.put("deNome", troca.deNome);
                t.put("exercicioId", FilaPendentes.nuloOu(troca.exercicioId));
                t.put("nome", troca.nome);
                t.put("incrementoKg", troca.incrementoKg);
                t.put("unidade", troca.unidade);
                t.put("tipo", FilaPendentes.nuloOu(troca.tipo));
                t.put("cargaKg", troca.cargaKg == null ? JSONObject.NULL : troca.cargaKg);
                t.put("reps", troca.reps == null ? JSONObject.NULL : troca.reps);
                t.put("segundos", troca.segundos == null ? JSONObject.NULL : troca.segundos);
                t.put("primeiraVez", troca.primeiraVez);
                t.put("ultima", FilaPendentes.nuloOu(troca.ultima));
                o.put("troca", t);
            }
            return o.toString();
        } catch (JSONException ex) {
            throw new IllegalStateException(ex);
        }
    }

    static Escolha valida(SharedPreferences prefs, Retrato retrato, String hoje) {
        Escolha e = deJson(prefs.getString(CHAVE, null));
        return e != null && retrato != null && e.noRetrato(retrato, hoje) != null ? e : null;
    }

    public static Escolha ler(SharedPreferences prefs, Retrato retrato, String hoje) {
        synchronized (Retrato.TRAVA) {
            Escolha e = valida(prefs, retrato, hoje);
            if (e == null && prefs.contains(CHAVE)) prefs.edit().remove(CHAVE).commit();
            return e;
        }
    }

    public static void escolher(SharedPreferences prefs, ProximaSerie.Resultado de, ProximaSerie.Resultado para, String agoraIso, String hoje) {
        synchronized (Retrato.TRAVA) {
            Retrato retrato = Retrato.deJson(prefs.getString(Retrato.CHAVE, null));
            Escolha e = retrato == null ? null : deResultado(retrato, de, para, agoraIso, hoje);
            if (e != null) prefs.edit().putString(CHAVE, e.paraJson()).commit();
        }
    }

    public static void desfazerTroca(SharedPreferences prefs, String agoraIso, String hoje) {
        synchronized (Retrato.TRAVA) {
            Retrato retrato = Retrato.deJson(prefs.getString(Retrato.CHAVE, null));
            Escolha e = valida(prefs, retrato, hoje);
            if (e == null || e.troca == null) return;
            Escolha volta = nova(retrato, e.ordemExercicio, e.troca.deChave, agoraIso, hoje);
            prefs.edit().putString(CHAVE, volta.paraJson()).commit();
        }
    }
}
