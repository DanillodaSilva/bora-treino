package app.bora.treino.registro;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;

import java.util.Collections;
import java.util.List;
import java.util.Iterator;
import org.json.JSONArray;
import org.json.JSONObject;
import org.junit.Test;

public class RetratoFilaTest {

    private static final String AGORA = "2026-12-07T18:41:12-03:00";

    private static boolean iguais(Object a, Object b) throws Exception {
        if (a instanceof JSONObject && b instanceof JSONObject) {
            JSONObject x = (JSONObject) a;
            JSONObject y = (JSONObject) b;
            if (x.length() != y.length()) return false;
            Iterator<String> chaves = x.keys();
            while (chaves.hasNext()) {
                String k = chaves.next();
                if (!y.has(k) || !iguais(x.get(k), y.get(k))) return false;
            }
            return true;
        }
        if (a instanceof JSONArray && b instanceof JSONArray) {
            JSONArray x = (JSONArray) a;
            JSONArray y = (JSONArray) b;
            if (x.length() != y.length()) return false;
            for (int i = 0; i < x.length(); i++) if (!iguais(x.get(i), y.get(i))) return false;
            return true;
        }
        if (a instanceof Number && b instanceof Number) return ((Number) a).doubleValue() == ((Number) b).doubleValue();
        return a.equals(b);
    }

    private Fixture.Preferencias comFixture() {
        Fixture.Preferencias prefs = new Fixture.Preferencias();
        Retrato.publicar(prefs, Fixture.json());
        return prefs;
    }

    @Test
    public void leEGravaOFixtureSemPerderCampos() throws Exception {
        Retrato r = Fixture.retrato();
        JSONObject original = new JSONObject(Fixture.json());
        JSONObject regravado = new JSONObject(r.paraJson());
        assertEquals(original.getJSONArray("exercicios").length(), regravado.getJSONArray("exercicios").length());
        assertEquals(original.getJSONArray("outros").length(), regravado.getJSONArray("outros").length());
        assertTrue(iguais(original, regravado));
    }

    @Test
    public void leAVersao1ComoAntes() throws Exception {
        String json = Fixture.json(Fixture.VERSAO_1);
        Retrato r = Retrato.deJson(json);
        assertEquals(1, r.versao);
        assertNull(r.exercicios.get(1).series.get(1).vez);
        assertTrue(iguais(new JSONObject(json), new JSONObject(r.paraJson())));
        ProximaSerie.Resultado proxima = ProximaSerie.calcular(r, null, Fixture.HOJE);
        assertEquals("supino inclinado com halteres", proxima.chave);
        assertEquals(2, proxima.numero());
        assertEquals(1, proxima.membros);
    }

    @Test
    public void leEGravaOsFormatosNovosSemPerderCampos() throws Exception {
        String json = Fixture.json(Fixture.FORMATOS);
        Retrato r = Retrato.deJson(json);
        assertEquals(2, r.versao);
        assertTrue(iguais(new JSONObject(json), new JSONObject(r.paraJson())));
    }

    @Test
    public void filaLevaPesoDoCorpoESegundos() {
        Fixture.Preferencias prefs = new Fixture.Preferencias();
        Retrato.publicar(prefs, Fixture.json(Fixture.FORMATOS));
        Retrato r = Retrato.ler(prefs);
        Retrato.salvarSerie(prefs, ProximaSerie.paraExercicio(r, "barra fixa"), -17.5, 9, AGORA, Fixture.HOJE, "corpo", "s");
        Retrato.salvarSerie(prefs, ProximaSerie.paraExercicio(r, "prancha"), 0, 52, AGORA, Fixture.HOJE, "tempo", "s");
        List<FilaPendentes.Entrada> fila = FilaPendentes.deJson(FilaPendentes.paraJson(FilaPendentes.ler(prefs)));
        assertEquals(Retrato.CORPO, fila.get(0).unidade);
        assertEquals(-17.5, fila.get(0).cargaKg, 0);
        assertEquals(9, fila.get(0).reps);
        assertNull(fila.get(0).segundos);
        assertEquals(Retrato.KG, fila.get(1).unidade);
        assertEquals(Integer.valueOf(52), fila.get(1).segundos);
        Retrato.Serie prancha = Retrato.ler(prefs).exercicioPorChave("prancha").series.get(0);
        assertTrue(prancha.feita);
        assertEquals(Integer.valueOf(52), prancha.segundos);
        assertNull(prancha.reps);
    }

    @Test
    public void limitesDeAjusteESegundos() {
        assertEquals(-150, Retrato.limitarCarga(-200, Retrato.CORPO), 0);
        assertEquals(150, Retrato.limitarCarga(200, Retrato.CORPO), 0);
        assertEquals(-20.25, Retrato.limitarCarga(-20.3, Retrato.CORPO), 0);
        assertEquals(5, Retrato.limitarSegundos(0));
        assertEquals(600, Retrato.limitarSegundos(900));
    }

    @Test
    public void salvarGravaFilaERetratoJuntos() {
        Fixture.Preferencias prefs = comFixture();
        ProximaSerie.Resultado alvo = ProximaSerie.calcular(Retrato.ler(prefs), null, Fixture.HOJE);
        FilaPendentes.Entrada e = Retrato.salvarSerie(prefs, alvo, 17.5, 12, AGORA, Fixture.HOJE, "id-1", "nova");
        assertNotNull(e);
        List<FilaPendentes.Entrada> fila = FilaPendentes.ler(prefs);
        assertEquals(1, fila.size());
        FilaPendentes.Entrada lida = fila.get(0);
        assertEquals("id-1", lida.id);
        assertEquals("5e550000-0000-4000-8000-000000000001", lida.sessaoId);
        assertNull(lida.iniciarSessao);
        assertEquals("e0a00000-0000-4000-8000-000000000002", lida.exercicioId);
        assertEquals(1, lida.ordemExercicio);
        assertEquals(1, lida.ordemSerie);
        assertEquals(17.5, lida.cargaKg, 0);
        assertEquals(3, ProximaSerie.calcular(Retrato.ler(prefs), null, Fixture.HOJE).numero());
    }

    @Test
    public void semSessaoGeraIdProvisorioEIniciarSessao() {
        Retrato r = Fixture.retrato();
        r.sessao = null;
        Fixture.Preferencias prefs = new Fixture.Preferencias();
        Retrato.gravar(prefs, r);
        ProximaSerie.Resultado alvo = ProximaSerie.calcular(r, null, Fixture.HOJE);
        FilaPendentes.Entrada e = Retrato.salvarSerie(prefs, alvo, 16, 12, AGORA, Fixture.HOJE, "id-1", "sessao-nova");
        assertEquals("sessao-nova", e.sessaoId);
        assertNotNull(e.iniciarSessao);
        assertEquals("7a000000-0000-4000-8000-00000000000a", e.iniciarSessao.treinoId);
        assertEquals("Peito, ombros e tríceps", e.iniciarSessao.nomeTreino);
        Retrato salvo = Retrato.ler(prefs);
        assertTrue(salvo.sessao.provisoria);
        assertEquals("sessao-nova", salvo.sessao.id);
        FilaPendentes.Entrada segunda = Retrato.salvarSerie(
            prefs,
            ProximaSerie.calcular(salvo, null, Fixture.HOJE),
            16,
            12,
            AGORA,
            Fixture.HOJE,
            "id-2",
            "outra"
        );
        assertEquals("sessao-nova", segunda.sessaoId);
    }

    @Test
    public void publicarPreservaAsSeriesQueAindaEstaoNaFila() {
        Fixture.Preferencias prefs = comFixture();
        ProximaSerie.Resultado alvo = ProximaSerie.calcular(Retrato.ler(prefs), null, Fixture.HOJE);
        Retrato.salvarSerie(prefs, alvo, 16, 12, AGORA, Fixture.HOJE, "id-1", "nova");
        Retrato.publicar(prefs, Fixture.json());
        ProximaSerie.Resultado r = ProximaSerie.calcular(Retrato.ler(prefs), null, Fixture.HOJE);
        assertEquals(3, r.numero());
        FilaPendentes.remover(prefs, Collections.singletonList("id-1"));
        Retrato.publicar(prefs, Fixture.json());
        assertEquals(2, ProximaSerie.calcular(Retrato.ler(prefs), null, Fixture.HOJE).numero());
    }

    @Test
    public void publicarMantemAsSeriesPuladasNoMesmoDia() {
        Fixture.Preferencias prefs = comFixture();
        Retrato.pularSerie(prefs, 1, "supino inclinado com halteres", 1);
        Retrato.publicar(prefs, Fixture.json());
        assertEquals(3, ProximaSerie.calcular(Retrato.ler(prefs), null, Fixture.HOJE).numero());
        Retrato outroDia = Fixture.retrato();
        outroDia.data = "2026-12-08";
        Retrato.publicar(prefs, outroDia.paraJson());
        assertEquals(2, ProximaSerie.calcular(Retrato.ler(prefs), null, "2026-12-08").numero());
    }

    @Test
    public void publicarPreservaASessaoProvisoria() {
        Retrato semSessao = Fixture.retrato();
        semSessao.sessao = null;
        Fixture.Preferencias prefs = new Fixture.Preferencias();
        Retrato.publicar(prefs, semSessao.paraJson());
        Retrato.salvarSerie(
            prefs,
            ProximaSerie.calcular(Retrato.ler(prefs), null, Fixture.HOJE),
            16,
            12,
            AGORA,
            Fixture.HOJE,
            "id-1",
            "provisoria"
        );
        Retrato.publicar(prefs, semSessao.paraJson());
        Retrato lido = Retrato.ler(prefs);
        assertEquals("provisoria", lido.sessao.id);
        assertTrue(lido.sessao.provisoria);
    }

    @Test
    public void limitesDeCargaERepeticoes() {
        assertEquals(62.25, Retrato.limitarCarga(62.3), 0);
        assertEquals(500, Retrato.limitarCarga(600), 0);
        assertEquals(0, Retrato.limitarCarga(-5), 0);
        assertEquals(100, Retrato.limitarReps(120));
        assertEquals(0, Retrato.limitarReps(-1));
    }

    @Test
    public void filaRejeitaValoresForaDosLimites() throws Exception {
        String json = "[{\"id\":\"x\",\"criadoEm\":\"" + AGORA + "\",\"data\":\"2026-12-07\",\"sessaoId\":\"s\","
            + "\"iniciarSessao\":null,\"exercicioId\":null,\"chave\":\"a\",\"nomeExercicio\":\"A\","
            + "\"ordemExercicio\":0,\"ordemSerie\":0,\"cargaKg\":600,\"reps\":120}]";
        FilaPendentes.Entrada e = FilaPendentes.deJson(json).get(0);
        assertEquals(500, e.cargaKg, 0);
        assertEquals(100, e.reps);
    }

    @Test
    public void placasNoRetratoNaFilaENoLimite() throws Exception {
        JSONObject json = new JSONObject(Fixture.json());
        json.getJSONArray("exercicios").getJSONObject(1).put("unidade", "placa").put("incrementoKg", 1);
        Fixture.Preferencias prefs = new Fixture.Preferencias();
        Retrato.publicar(prefs, json.toString());
        Retrato r = Retrato.ler(prefs);
        assertEquals(Retrato.KG, r.exercicios.get(0).unidade);
        assertEquals(Retrato.PLACA, r.exercicios.get(1).unidade);
        ProximaSerie.Resultado alvo = ProximaSerie.calcular(r, null, Fixture.HOJE);
        assertEquals(Retrato.PLACA, alvo.unidade);
        Retrato.salvarSerie(prefs, alvo, 7.6, 12, AGORA, Fixture.HOJE, "p", "s");
        FilaPendentes.Entrada lida = FilaPendentes.ler(prefs).get(0);
        assertEquals(Retrato.PLACA, lida.unidade);
        assertEquals(8, lida.cargaKg, 0);
        JSONObject gravado = new JSONObject(Retrato.ler(prefs).paraJson());
        assertEquals("placa", gravado.getJSONArray("exercicios").getJSONObject(1).getString("unidade"));
        assertTrue(!gravado.getJSONArray("exercicios").getJSONObject(0).has("unidade"));
        assertEquals(50, Retrato.limitarCarga(80, Retrato.PLACA), 0);
        assertEquals(0, Retrato.limitarCarga(-1, Retrato.PLACA), 0);
    }

    @Test
    public void removerTiraSoAsEntradasConfirmadas() {
        Fixture.Preferencias prefs = comFixture();
        Retrato r = Retrato.ler(prefs);
        Retrato.salvarSerie(prefs, ProximaSerie.calcular(r, null, Fixture.HOJE), 16, 12, AGORA, Fixture.HOJE, "a", "s");
        Retrato.salvarSerie(prefs, ProximaSerie.calcular(Retrato.ler(prefs), null, Fixture.HOJE), 16, 12, AGORA, Fixture.HOJE, "b", "s");
        FilaPendentes.remover(prefs, Collections.singletonList("a"));
        List<FilaPendentes.Entrada> fila = FilaPendentes.ler(prefs);
        assertEquals(1, fila.size());
        assertEquals("b", fila.get(0).id);
        assertEquals(2, fila.get(0).ordemSerie);
    }

    @Test
    public void normalizarIgualAoJs() {
        assertEquals("supino reto com barra", Normalizar.chave(" Supino Reto com Barra."));
        assertEquals("elevacao lateral", Normalizar.chave("Elevação   Lateral"));
        assertEquals("leg press 45", Normalizar.chave("Leg Press 45°"));
        assertEquals("crucifixo", Normalizar.chave("(Crucifixo)"));
    }
}
