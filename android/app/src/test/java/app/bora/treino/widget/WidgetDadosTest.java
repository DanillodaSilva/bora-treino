package app.bora.treino.widget;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;

import org.junit.Test;

public class WidgetDadosTest {

    private static final String SEMANA =
        "\"semana\":{\"1\":{\"letra\":\"A\",\"nome\":\"Peito e tríceps\"},\"2\":null,\"3\":{\"letra\":\"B\",\"nome\":\"Costas\"},\"4\":null,\"5\":null,\"6\":null,\"7\":null}";

    private WidgetDados dados(String extra) {
        return WidgetDados.ler("{\"versao\":1," + SEMANA + ",\"sequencia\":4" + extra + "}");
    }

    @Test
    public void diaDeTreino() {
        WidgetDados.Estado e = dados("").estado("2026-12-14", 1);
        assertEquals("Hoje: Treino A", e.linha1);
        assertEquals("Peito e tríceps", e.linha2);
        assertEquals("Sequência: 4 semanas", e.linha3);
        assertEquals("Começar", e.textoBotao());
        assertTrue(e.abreTreino());
    }

    @Test
    public void descansoMostraOProximo() {
        WidgetDados.Estado e = dados("").estado("2026-12-15", 2);
        assertEquals("Hoje é descanso", e.linha1);
        assertEquals("Volta amanhã: Treino B", e.linha2);
        assertFalse(e.abreTreino());
        assertEquals("Próximo: Treino A", dados("").estado("2026-12-17", 4).linha2);
    }

    @Test
    public void feitoEEmAndamento() {
        WidgetDados.Estado feito = dados(",\"feitoEm\":[\"2026-12-14\"]").estado("2026-12-14", 1);
        assertEquals("Treino de hoje feito!", feito.linha1);
        assertEquals("Abrir", feito.textoBotao());
        WidgetDados.Estado andando = dados(",\"emAndamento\":{\"data\":\"2026-12-14\",\"nome\":\"Treino A\"}").estado("2026-12-14", 1);
        assertEquals("Treino em andamento", andando.linha1);
        assertEquals("Continuar", andando.textoBotao());
        assertEquals("Hoje: Treino A", dados(",\"emAndamento\":{\"data\":\"2026-12-13\",\"nome\":\"Treino A\"}").estado("2026-12-14", 1).linha1);
    }

    @Test
    public void ajusteDaDataVemAntesDoDiaDaSemana() {
        WidgetDados d = dados(",\"ajustes\":{\"2026-12-16\":null,\"2026-12-18\":{\"letra\":\"B\",\"nome\":\"Costas\"}}");
        WidgetDados.Estado quarta = d.estado("2026-12-16", 3);
        assertEquals("Hoje é descanso", quarta.linha1);
        assertEquals("Próximo: Treino B", quarta.linha2);
        assertEquals("Volta amanhã: Treino B", d.estado("2026-12-17", 4).linha2);
        assertEquals("Hoje: Treino B", d.estado("2026-12-18", 5).linha1);
        assertEquals("Hoje: Treino B", d.estado("2026-12-23", 3).linha1);
        assertEquals("Hoje é descanso", d.estado("2026-12-25", 5).linha1);
    }

    @Test
    public void dadosInvalidos() {
        assertNull(WidgetDados.ler(null));
        assertNull(WidgetDados.ler("{\"versao\":2}"));
        assertNull(WidgetDados.ler("lixo"));
        assertEquals("", WidgetDados.ler("{\"versao\":1}").estado("2026-12-14", 1).linha3);
    }
}
