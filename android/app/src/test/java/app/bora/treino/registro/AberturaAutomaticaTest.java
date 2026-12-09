package app.bora.treino.registro;

import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

import org.junit.Test;

public class AberturaAutomaticaTest {

    private static final long AGORA = 1_000_000L;
    private static final long HA_MUITO = AGORA - AberturaAutomatica.MS_ESPERA - 1;

    @Test
    public void abreComTreinoEmAndamentoETelaBloqueada() {
        assertTrue(AberturaAutomatica.deveAbrir(Fixture.retrato(), Fixture.HOJE, true, true, AGORA, HA_MUITO));
    }

    @Test
    public void naoAbreComOCelularDesbloqueado() {
        assertFalse(AberturaAutomatica.deveAbrir(Fixture.retrato(), Fixture.HOJE, true, false, AGORA, HA_MUITO));
    }

    @Test
    public void naoAbreComORecursoDesligado() {
        assertFalse(AberturaAutomatica.deveAbrir(Fixture.retrato(), Fixture.HOJE, false, true, AGORA, HA_MUITO));
        assertFalse(AberturaAutomatica.deveRodar(Fixture.retrato(), Fixture.HOJE, false));
    }

    @Test
    public void naoAbreLogoDepoisDeSalvarUmaSerie() {
        assertFalse(AberturaAutomatica.deveAbrir(Fixture.retrato(), Fixture.HOJE, true, true, AGORA, AGORA - 5000));
    }

    @Test
    public void semTreinoEmAndamentoOServicoNaoRoda() {
        Retrato r = Fixture.retrato();
        r.sessao = null;
        assertFalse(AberturaAutomatica.deveRodar(r, Fixture.HOJE, true));
        assertFalse(AberturaAutomatica.deveAbrir(r, Fixture.HOJE, true, true, AGORA, HA_MUITO));
    }

    @Test
    public void retratoDeOutroDiaNaoRodaNemAbre() {
        assertFalse(AberturaAutomatica.deveRodar(Fixture.retrato(), "2026-12-08", true));
        assertFalse(AberturaAutomatica.deveAbrir(Fixture.retrato(), "2026-12-08", true, true, AGORA, HA_MUITO));
    }

    @Test
    public void comTodasAsSeriesFeitasNaoAbre() {
        Retrato r = Fixture.retrato();
        for (Retrato.Exercicio e : r.exercicios) {
            for (Retrato.Serie s : e.series) s.feita = true;
        }
        assertTrue(AberturaAutomatica.deveRodar(r, Fixture.HOJE, true));
        assertFalse(AberturaAutomatica.deveAbrir(r, Fixture.HOJE, true, true, AGORA, HA_MUITO));
    }
}
