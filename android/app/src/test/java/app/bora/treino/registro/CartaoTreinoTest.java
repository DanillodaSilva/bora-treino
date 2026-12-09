package app.bora.treino.registro;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

import org.junit.Test;

public class CartaoTreinoTest {

    private static final String AGORA = "2026-12-07T18:50:00-03:00";

    private Fixture.Preferencias comFixture() {
        Fixture.Preferencias prefs = new Fixture.Preferencias();
        Retrato.publicar(prefs, Fixture.json());
        return prefs;
    }

    @Test
    public void mostraAProximaSerieComCargaERepeticoes() {
        ProximaSerie.Resultado r = ProximaSerie.calcular(Fixture.retrato(), Fixture.HOJE);
        assertEquals("Supino inclinado com halteres · série 2 de 3", CartaoTreino.titulo(r));
        assertEquals("16 kg × 12", CartaoTreino.textoCarga(r));
    }

    @Test
    public void semCargaMostraSoAsRepeticoesEPlacasNoPlural() {
        ProximaSerie.Resultado r = ProximaSerie.calcular(Fixture.retrato(), Fixture.HOJE);
        r.cargaKg = 0;
        assertEquals("12 repetições", CartaoTreino.textoCarga(r));
        r.cargaKg = 5;
        r.unidade = Retrato.PLACA;
        assertEquals("5 placas × 12", CartaoTreino.textoCarga(r));
    }

    @Test
    public void feitaSalvaASerieSugeridaNaFilaEAvanca() {
        Fixture.Preferencias prefs = comFixture();
        ProximaSerie.Resultado antes = ProximaSerie.calcular(Retrato.ler(prefs), Fixture.HOJE);
        assertTrue(CartaoTreinoReceiver.marcarFeita(prefs, antes.chave, antes.ordemExercicio, antes.ordemSerie, Fixture.HOJE, AGORA));
        FilaPendentes.Entrada salva = FilaPendentes.ler(prefs).get(0);
        assertEquals(16, salva.cargaKg, 0);
        assertEquals(12, salva.reps);
        assertEquals(1, salva.ordemSerie);
        ProximaSerie.Resultado depois = ProximaSerie.calcular(Retrato.ler(prefs), Fixture.HOJE);
        assertEquals(3, depois.numero());
    }

    @Test
    public void feitaDeUmCartaoVelhoNaoSalvaDeNovo() {
        Fixture.Preferencias prefs = comFixture();
        ProximaSerie.Resultado antes = ProximaSerie.calcular(Retrato.ler(prefs), Fixture.HOJE);
        assertTrue(CartaoTreinoReceiver.marcarFeita(prefs, antes.chave, antes.ordemExercicio, antes.ordemSerie, Fixture.HOJE, AGORA));
        assertFalse(CartaoTreinoReceiver.marcarFeita(prefs, antes.chave, antes.ordemExercicio, antes.ordemSerie, Fixture.HOJE, AGORA));
        assertEquals(1, FilaPendentes.ler(prefs).size());
    }

    @Test
    public void naoSalvaComRetratoDeOutroDia() {
        Fixture.Preferencias prefs = comFixture();
        ProximaSerie.Resultado antes = ProximaSerie.calcular(Retrato.ler(prefs), Fixture.HOJE);
        assertFalse(CartaoTreinoReceiver.marcarFeita(prefs, antes.chave, antes.ordemExercicio, antes.ordemSerie, "2026-12-08", AGORA));
        assertEquals(0, FilaPendentes.ler(prefs).size());
    }
}
