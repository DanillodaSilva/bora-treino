package app.bora.treino.registro;

import android.content.SharedPreferences;
import java.util.ArrayList;
import java.util.Collection;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

public final class FilaPendentes {

    public static final String CHAVE = "pendentes";

    public static final class InicioSessao {
        public String treinoId;
        public String nomeTreino;
        public String academiaId;
    }

    public static final class TrocaDe {
        public String chave;
        public int ordemExercicio;
    }

    public static final class Entrada {
        public String id;
        public String criadoEm;
        public String data;
        public String sessaoId;
        public InicioSessao iniciarSessao;
        public String exercicioId;
        public String chave;
        public String nomeExercicio;
        public int ordemExercicio;
        public int ordemSerie;
        public double cargaKg;
        public String unidade = Retrato.KG;
        public int reps;
        public Integer segundos;
        public TrocaDe trocaDe;
    }

    private FilaPendentes() {}

    public static List<Entrada> deJson(String json) {
        List<Entrada> lista = new ArrayList<>();
        if (json == null || json.isEmpty()) return lista;
        JSONArray arr;
        try {
            arr = new JSONArray(json);
        } catch (JSONException e) {
            return lista;
        }
        for (int i = 0; i < arr.length(); i++) {
            try {
                lista.add(entradaDeJson(arr.getJSONObject(i)));
            } catch (JSONException ignorada) {
            }
        }
        return lista;
    }

    public static String paraJson(List<Entrada> lista) {
        JSONArray arr = new JSONArray();
        for (Entrada e : lista) arr.put(entradaParaJson(e));
        return arr.toString();
    }

    public static JSONObject entradaParaJson(Entrada e) {
        try {
            JSONObject o = new JSONObject();
            o.put("id", e.id);
            o.put("criadoEm", e.criadoEm);
            o.put("data", e.data);
            o.put("sessaoId", e.sessaoId);
            if (e.iniciarSessao == null) o.put("iniciarSessao", JSONObject.NULL);
            else {
                JSONObject ini = new JSONObject();
                ini.put("treinoId", nuloOu(e.iniciarSessao.treinoId));
                ini.put("nomeTreino", e.iniciarSessao.nomeTreino);
                if (e.iniciarSessao.academiaId != null) ini.put("academiaId", e.iniciarSessao.academiaId);
                o.put("iniciarSessao", ini);
            }
            o.put("exercicioId", nuloOu(e.exercicioId));
            o.put("chave", e.chave);
            o.put("nomeExercicio", e.nomeExercicio);
            o.put("ordemExercicio", e.ordemExercicio);
            o.put("ordemSerie", e.ordemSerie);
            o.put("cargaKg", e.cargaKg);
            if (!Retrato.KG.equals(e.unidade)) o.put("unidade", e.unidade);
            o.put("reps", e.reps);
            if (e.segundos != null) o.put("segundos", e.segundos);
            if (e.trocaDe != null) {
                o.put("trocaDe", new JSONObject().put("chave", e.trocaDe.chave).put("ordemExercicio", e.trocaDe.ordemExercicio));
            }
            return o;
        } catch (JSONException ex) {
            throw new IllegalStateException(ex);
        }
    }

    static Entrada entradaDeJson(JSONObject o) throws JSONException {
        Entrada e = new Entrada();
        e.id = o.getString("id");
        e.criadoEm = o.getString("criadoEm");
        e.data = o.getString("data");
        e.sessaoId = o.getString("sessaoId");
        JSONObject ini = o.optJSONObject("iniciarSessao");
        if (ini != null) {
            e.iniciarSessao = new InicioSessao();
            e.iniciarSessao.treinoId = textoOuNulo(ini, "treinoId");
            e.iniciarSessao.nomeTreino = ini.optString("nomeTreino", "");
            e.iniciarSessao.academiaId = textoOuNulo(ini, "academiaId");
        }
        e.exercicioId = textoOuNulo(o, "exercicioId");
        e.chave = o.getString("chave");
        e.nomeExercicio = o.getString("nomeExercicio");
        e.ordemExercicio = o.getInt("ordemExercicio");
        e.ordemSerie = o.getInt("ordemSerie");
        e.unidade = Retrato.unidadeDe(o);
        e.cargaKg = Retrato.limitarCarga(o.getDouble("cargaKg"), e.unidade);
        e.reps = Retrato.limitarReps(o.getInt("reps"));
        Integer segundos = Retrato.inteiroOuNulo(o, "segundos");
        e.segundos = segundos == null ? null : Retrato.limitarSegundos(segundos);
        JSONObject troca = o.optJSONObject("trocaDe");
        if (troca != null) {
            e.trocaDe = new TrocaDe();
            e.trocaDe.chave = troca.getString("chave");
            e.trocaDe.ordemExercicio = troca.getInt("ordemExercicio");
        }
        return e;
    }

    static Object nuloOu(String valor) {
        return valor == null ? JSONObject.NULL : valor;
    }

    static String textoOuNulo(JSONObject o, String nome) {
        return o.isNull(nome) ? null : o.optString(nome, null);
    }

    static String comEntrada(String json, Entrada entrada) {
        JSONArray arr;
        try {
            arr = json == null || json.isEmpty() ? new JSONArray() : new JSONArray(json);
        } catch (JSONException e) {
            arr = new JSONArray();
        }
        arr.put(entradaParaJson(entrada));
        return arr.toString();
    }

    public static List<Entrada> ler(SharedPreferences prefs) {
        synchronized (Retrato.TRAVA) {
            return deJson(prefs.getString(CHAVE, null));
        }
    }

    public static void acrescentar(SharedPreferences prefs, Entrada entrada) {
        synchronized (Retrato.TRAVA) {
            prefs.edit().putString(CHAVE, comEntrada(prefs.getString(CHAVE, null), entrada)).commit();
        }
    }

    public static void remover(SharedPreferences prefs, Collection<String> ids) {
        synchronized (Retrato.TRAVA) {
            Set<String> fora = new HashSet<>(ids);
            List<Entrada> lista = deJson(prefs.getString(CHAVE, null));
            List<Entrada> restantes = new ArrayList<>();
            for (Entrada e : lista) if (!fora.contains(e.id)) restantes.add(e);
            prefs.edit().putString(CHAVE, paraJson(restantes)).commit();
        }
    }
}
