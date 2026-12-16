package app.bora.treino.registro;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertTrue;

import java.util.ArrayList;
import java.util.List;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;
import org.junit.Test;

public class RepetirUltimaTest {

    private static Retrato.Serie serie(JSONObject o) throws JSONException {
        Retrato.Serie s = new Retrato.Serie();
        s.ordem = o.getInt("ordem");
        s.cargaKg = o.isNull("cargaKg") ? null : o.getDouble("cargaKg");
        s.reps = o.isNull("reps") ? null : o.getInt("reps");
        s.segundos = o.isNull("segundos") ? null : o.getInt("segundos");
        s.feitaEm = FilaPendentes.textoOuNulo(o, "feitaEm");
        s.feita = s.feitaEm != null;
        s.editada = o.optBoolean("editada", false);
        return s;
    }

    @Test
    public void mesmaRegraDoApp() throws JSONException {
        JSONArray casos = new JSONArray(Fixture.json("repetir-ultima.json"));
        assertTrue(casos.length() >= 8);
        for (int i = 0; i < casos.length(); i++) {
            JSONObject caso = casos.getJSONObject(i);
            Retrato.Serie marcada = serie(caso.getJSONObject("marcada"));
            List<Retrato.Serie> series = new ArrayList<>();
            JSONArray linhas = caso.getJSONArray("series");
            for (int j = 0; j < linhas.length(); j++) {
                Retrato.Serie s = serie(linhas.getJSONObject(j));
                series.add(s.ordem == marcada.ordem ? marcada : s);
            }
            Retrato.repetirUltima(series, marcada);
            JSONArray esperado = caso.getJSONArray("esperado");
            for (int j = 0; j < series.size(); j++) {
                JSONArray e = esperado.getJSONArray(j);
                String nome = caso.getString("nome") + ", série " + (j + 1);
                assertEquals(nome, e.isNull(0) ? null : e.getDouble(0), series.get(j).cargaKg);
                assertEquals(nome, e.isNull(1) ? null : (Integer) e.getInt(1), series.get(j).reps);
                assertEquals(nome, e.isNull(2) ? null : (Integer) e.getInt(2), series.get(j).segundos);
            }
        }
    }
}
