package app.bora.treino.descanso;

import static org.junit.Assert.assertArrayEquals;
import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;

import org.junit.Test;

public class DescansoTest {

    private Descanso exemplo() {
        return new Descanso(1_000_000L, "Descanso", "Próxima: série 3 de 4", "Descanso acabou", "Bora pra série 3 de 4 do Supino reto", "s1");
    }

    @Test
    public void notificacaoContaRegressivoAteOFimComDuasAcoes() {
        Descanso.Especificacao e = exemplo().especificacao();
        assertEquals(1_000_000L, e.when);
        assertTrue(e.cronometro);
        assertTrue(e.regressiva);
        assertArrayEquals(new String[] { "+30 s", "Pular" }, e.acoes);
    }

    @Test
    public void somar30MudaOFim() {
        Descanso d = exemplo().somar30();
        assertEquals(1_030_000L, d.fimEm);
        assertEquals(1_030_000L, d.especificacao().when);
        assertEquals("Bora pra série 3 de 4 do Supino reto", d.fimTexto);
    }

    @Test
    public void guardaELeDeVolta() {
        Descanso d = Descanso.deJson(exemplo().paraJson());
        assertEquals(1_000_000L, d.fimEm);
        assertEquals("s1", d.sessaoId);
        assertNull(Descanso.deJson("{}"));
        assertNull(Descanso.deJson(null));
    }
}
