package app.bora.treino.registro;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;

import app.bora.treino.registro.ProximaSerie.Estado;
import app.bora.treino.registro.ProximaSerie.Resultado;
import java.util.List;
import org.json.JSONException;
import org.json.JSONObject;
import org.junit.Before;
import org.junit.Test;

public class EscolhaTest {

    private static final String HOJE = Fixture.HOJE;
    private static final String INCLINADO = "supino inclinado com halteres";
    private static final String CORDA = "triceps na corda";

    private final Fixture.Preferencias prefs = new Fixture.Preferencias();
    private int salvas;

    @Before
    public void publicarRetrato() {
        Retrato.publicar(prefs, Fixture.json());
    }

    private static String as(String hora) {
        return HOJE + "T" + hora + "-03:00";
    }

    private Retrato retrato() {
        return Retrato.ler(prefs);
    }

    private Resultado abrir() {
        Retrato r = retrato();
        return ProximaSerie.calcular(r, Escolha.ler(prefs, r, HOJE), HOJE);
    }

    private void escolher(String chave, String hora) {
        Escolha.escolher(prefs, abrir(), ProximaSerie.paraExercicio(retrato(), chave), as(hora), HOJE);
    }

    private FilaPendentes.Entrada salvar(Resultado alvo, double carga, int reps, String hora) {
        return Retrato.salvarSerie(prefs, alvo, carga, reps, as(hora), HOJE, "id-" + salvas++, "nova");
    }

    private void marcarNoApp(String chave, int serie, String feitaEm) {
        Retrato r = retrato();
        Retrato.Serie s = r.exercicioPorChave(chave).series.get(serie);
        s.feita = true;
        s.feitaEm = feitaEm;
        Retrato.publicar(prefs, r.paraJson());
    }

    private void trocarPorNome(String nome, double carga, int reps, String hora) {
        Escolha.escolher(prefs, abrir(), ProximaSerie.paraNomeLivre(retrato(), nome, carga, reps), as(hora), HOJE);
    }

    @Test
    public void aEscolhaContinuaDepoisDeDesligarATelaCincoVezes() {
        escolher(CORDA, "18:41:00");
        for (int i = 0; i < 5; i++) {
            Resultado r = abrir();
            assertEquals(CORDA, r.chave);
            assertEquals(1, r.numero());
            assertNull(r.trocaDe);
        }
    }

    @Test
    public void aEscolhaValeAteOExercicioAcabarEDepoisSegueAOrdem() {
        escolher(CORDA, "18:41:00");
        for (int i = 0; i < 3; i++) {
            Resultado r = abrir();
            assertEquals(CORDA, r.chave);
            salvar(r, 20, 12, "18:4" + (i + 2) + ":00");
        }
        assertEquals(INCLINADO, abrir().chave);
    }

    @Test
    public void semEscolhaContinuaNoExercicioDaUltimaSerieFeita() {
        marcarNoApp(CORDA, 0, "2026-12-07T21:30:00.000Z");
        assertEquals(CORDA, abrir().chave);
        assertEquals(2, abrir().numero());
        marcarNoApp(CORDA, 1, "2026-12-07T21:33:00.000Z");
        marcarNoApp(CORDA, 2, "2026-12-07T21:36:00.000Z");
        assertEquals(INCLINADO, abrir().chave);
    }

    @Test
    public void serieDeOutroExercicioMarcadaNoAppDepoisDaEscolhaMudaOPopup() {
        escolher(CORDA, "18:41:00");
        marcarNoApp(INCLINADO, 1, "2026-12-07T21:45:00.000Z");
        assertEquals(INCLINADO, abrir().chave);
    }

    @Test
    public void serieMarcadaAntesDaEscolhaNaoMudaOPopup() {
        marcarNoApp(INCLINADO, 1, "2026-12-07T21:20:00.000Z");
        escolher(CORDA, "18:41:00");
        assertEquals(CORDA, abrir().chave);
    }

    @Test
    public void noMesmoSegundoValeASerieDeOrdemMaior() {
        marcarNoApp(CORDA, 0, "2026-12-07T21:30:00.900Z");
        marcarNoApp(INCLINADO, 1, "2026-12-07T21:30:00.100Z");
        assertEquals(INCLINADO, abrir().chave);
    }

    @Test
    public void escolhaDeOntemOuDeOutraSessaoEApagada() {
        Escolha.escolher(prefs, abrir(), ProximaSerie.paraExercicio(retrato(), CORDA), "2026-12-06T18:41:00-03:00", "2026-12-06");
        assertEquals(INCLINADO, abrir().chave);
        assertNull(prefs.getString(Escolha.CHAVE, null));
        escolher(CORDA, "18:41:00");
        Retrato outro = retrato();
        outro.sessao.id = "outra";
        Retrato.publicar(prefs, outro.paraJson());
        assertEquals(INCLINADO, abrir().chave);
        assertNull(prefs.getString(Escolha.CHAVE, null));
    }

    @Test
    public void escolhaAntesDeComecarPassaParaASessaoCriada() {
        Retrato r = retrato();
        r.sessao = null;
        Retrato.gravar(prefs, r);
        escolher(CORDA, "18:41:00");
        assertEquals(CORDA, abrir().chave);
        salvar(abrir(), 20, 12, "18:42:00");
        assertEquals("nova", Escolha.ler(prefs, retrato(), HOJE).sessaoId);
        assertEquals(CORDA, abrir().chave);
        assertEquals(2, abrir().numero());
    }

    @Test
    public void pularContinuaNoMesmoExercicio() {
        escolher(CORDA, "18:41:00");
        for (int i = 1; i <= 3; i++) {
            Resultado r = abrir();
            assertEquals(CORDA, r.chave);
            assertEquals(i, r.numero());
            Retrato.pularSerie(prefs, r.ordemExercicio, r.chaveNoRetrato(), r.ordemSerie);
        }
        assertEquals(INCLINADO, abrir().chave);
    }

    @Test
    public void noBiSetAEscolhaValeParaOConjunto() {
        Retrato.publicar(prefs, Fixture.json(Fixture.FORMATOS));
        escolher("supino reto com barra", "18:41:00");
        salvar(abrir(), 60, 10, "18:42:00");
        assertEquals("barra fixa", abrir().chave);
        assertEquals(1, abrir().rodada);
        salvar(abrir(), -20, 8, "18:43:00");
        assertEquals("supino reto com barra", abrir().chave);
        assertEquals(2, abrir().rodada);
    }

    @Test
    public void trocarEntraNoLugarDasPendentesSoNoTreinoDeHoje() {
        trocarPorNome("Crucifixo máquina", 30, 12, "18:41:00");
        Resultado r = abrir();
        assertEquals("Crucifixo máquina", r.nome);
        assertEquals("Supino inclinado com halteres", r.noLugarDe);
        assertNotNull(r.trocaDe);
        assertEquals(2, r.numero());
        assertEquals(3, r.total);
        assertEquals(30, r.cargaKg, 0);
        assertEquals(INCLINADO, retrato().exercicios.get(1).chave);

        FilaPendentes.Entrada e = salvar(r, 32.5, 10, "18:42:00");
        assertEquals(INCLINADO, e.trocaDe.chave);
        assertEquals(1, e.trocaDe.ordemExercicio);
        assertEquals("crucifixo maquina", e.chave);
        Retrato.Exercicio trocado = retrato().exercicios.get(1);
        assertEquals("crucifixo maquina", trocado.chave);
        assertEquals(3, trocado.series.size());
        assertEquals(16, trocado.series.get(0).cargaKg, 0);
        assertFalse(trocado.series.get(2).feita);

        Resultado seguinte = abrir();
        assertEquals("Crucifixo máquina", seguinte.nome);
        assertEquals(3, seguinte.numero());
        assertEquals(32.5, seguinte.cargaKg, 0);
        assertEquals(10, seguinte.reps);
        assertEquals("Supino inclinado com halteres", seguinte.noLugarDe);
        assertNull(seguinte.trocaDe);
        assertNull(salvar(seguinte, 32.5, 10, "18:45:00").trocaDe);
    }

    @Test
    public void aTrocaSobreviveAoRetratoNovoDoAppEnquantoAFilaEspera() {
        trocarPorNome("Crucifixo máquina", 30, 12, "18:41:00");
        salvar(abrir(), 30, 12, "18:42:00");
        Retrato.publicar(prefs, Fixture.json());
        Retrato.publicar(prefs, Fixture.json());
        Retrato.Exercicio e = retrato().exercicios.get(1);
        assertEquals("crucifixo maquina", e.chave);
        assertEquals("Supino inclinado com halteres", e.noLugarDe);
        assertEquals(3, e.series.size());
        assertEquals(3, abrir().numero());
    }

    @Test
    public void desfazerATrocaVoltaOExercicioSemNadaNaFila() {
        trocarPorNome("Crucifixo máquina", 30, 12, "18:41:00");
        trocarPorNome("Crossover", 15, 12, "18:41:10");
        assertEquals("Crossover", abrir().nome);
        assertEquals("Supino inclinado com halteres", abrir().noLugarDe);
        Escolha.desfazerTroca(prefs, as("18:41:20"), HOJE);
        Resultado r = abrir();
        assertEquals(INCLINADO, r.chave);
        assertNull(r.noLugarDe);
        assertEquals(16, r.cargaKg, 0);
        assertTrue(FilaPendentes.ler(prefs).isEmpty());
    }

    @Test
    public void pularDuranteATrocaPulaASerieDoExercicioAntigo() {
        trocarPorNome("Crucifixo máquina", 30, 12, "18:41:00");
        Resultado r = abrir();
        Retrato.pularSerie(prefs, r.ordemExercicio, r.chaveNoRetrato(), r.ordemSerie);
        assertEquals("Crucifixo máquina", abrir().nome);
        assertEquals(3, abrir().numero());
    }

    @Test
    public void nomeDeUmExercicioDeHojeSoMudaAOrdem() {
        trocarPorNome("Tríceps na corda", 30, 12, "18:41:00");
        Resultado r = abrir();
        assertEquals(CORDA, r.chave);
        assertNull(r.trocaDe);
        assertEquals(20, r.cargaKg, 0);
    }

    @Test
    public void comOTreinoCompletoOOutroExercicioViraSerieExtra() {
        for (int i = 0; abrir().estado == Estado.SERIE; i++) salvar(abrir(), 10, 10, "18:" + (41 + i) + ":00");
        Resultado completo = abrir();
        assertEquals(Estado.COMPLETO, completo.estado);
        Resultado extra = ProximaSerie.paraNomeLivre(retrato(), "Remada curvada", 0, 0);
        Escolha.escolher(prefs, completo, extra, as("19:30:00"), HOJE);
        assertNull(prefs.getString(Escolha.CHAVE, null));
        assertTrue(extra.extra);
        int antes = retrato().exercicios.size();
        assertNull(salvar(extra, 40, 10, "19:31:00").trocaDe);
        assertEquals(antes + 1, retrato().exercicios.size());
    }

    @Test
    public void aAcademiaVaiNaFilaAoCriarASessao() throws JSONException {
        JSONObject o = new JSONObject(Fixture.json());
        o.put("sessao", JSONObject.NULL);
        o.put("academia", new JSONObject().put("id", "bluefit").put("nome", "Bluefit"));
        o.put("academias", 2);
        JSONObject inclinado = o.getJSONArray("exercicios").getJSONObject(1);
        inclinado.put("primeiraVez", true).put("ultima", "Primeira vez nesta academia. Na Smart Fit: 70 kg × 10.");
        inclinado.getJSONArray("series").getJSONObject(1).put("cargaKg", JSONObject.NULL);
        inclinado.getJSONArray("series").getJSONObject(0).put("feita", false).put("cargaKg", JSONObject.NULL).put("feitaEm", JSONObject.NULL);
        Retrato.publicar(prefs, o.toString());
        assertEquals("Bluefit", retrato().academia.nome);
        assertEquals(2, retrato().academias);
        assertEquals(retrato().paraJson(), Retrato.deJson(retrato().paraJson()).paraJson());
        Resultado r = abrir();
        assertEquals(INCLINADO, r.chave);
        assertTrue(r.primeiraVez);
        assertEquals(0, r.cargaKg, 0);
        salvar(r, 24, 10, "18:42:00");
        assertEquals("bluefit", FilaPendentes.ler(prefs).get(0).iniciarSessao.academiaId);
        assertEquals(24, abrir().cargaKg, 0);
    }

    @Test
    public void aFilaGuardaEDevolveATroca() {
        trocarPorNome("Crucifixo máquina", 30, 12, "18:41:00");
        salvar(abrir(), 30, 12, "18:42:00");
        List<FilaPendentes.Entrada> fila = FilaPendentes.ler(prefs);
        assertEquals(1, fila.size());
        assertEquals(INCLINADO, fila.get(0).trocaDe.chave);
        assertEquals(1, fila.get(0).trocaDe.ordemExercicio);
    }
}
