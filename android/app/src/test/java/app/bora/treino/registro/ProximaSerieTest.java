package app.bora.treino.registro;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertTrue;

import app.bora.treino.registro.ProximaSerie.Estado;
import app.bora.treino.registro.ProximaSerie.Resultado;
import org.junit.Test;

public class ProximaSerieTest {

    private final Retrato retrato = Fixture.retrato();

    private void salvar(Resultado alvo, int n) {
        retrato.novaEntrada(alvo, alvo.cargaKg, alvo.reps, "2026-12-07T18:41:00-03:00", Fixture.HOJE, "e" + n, "s");
    }

    @Test
    public void fixtureVaiParaASegundaDoSupinoInclinado() {
        Resultado r = ProximaSerie.calcular(retrato, null, Fixture.HOJE);
        assertEquals(Estado.SERIE, r.estado);
        assertEquals("Supino inclinado com halteres", r.nome);
        assertEquals(2, r.numero());
        assertEquals(3, r.total);
        assertEquals(16, r.cargaKg, 0);
        assertEquals(12, r.reps);
        assertEquals(1, r.ordemExercicio);
    }

    @Test
    public void depoisDeSalvarASegundaVaiParaATerceira() {
        salvar(ProximaSerie.calcular(retrato, null, Fixture.HOJE), 1);
        Resultado r = ProximaSerie.calcular(retrato, null, Fixture.HOJE);
        assertEquals("Supino inclinado com halteres", r.nome);
        assertEquals(3, r.numero());
    }

    @Test
    public void depoisDaTerceiraVaiParaODesenvolvimento() {
        salvar(ProximaSerie.calcular(retrato, null, Fixture.HOJE), 1);
        salvar(ProximaSerie.calcular(retrato, null, Fixture.HOJE), 2);
        Resultado r = ProximaSerie.calcular(retrato, null, Fixture.HOJE);
        assertEquals("Desenvolvimento com halteres", r.nome);
        assertEquals(1, r.numero());
        assertEquals(12, r.cargaKg, 0);
        assertEquals(12, r.reps);
    }

    @Test
    public void serieSemCargaUsaACargaDaUltimaSerieFeita() {
        Retrato.Exercicio supino = retrato.exercicioPorChave("supino inclinado com halteres");
        for (Retrato.Serie s : supino.series) if (!s.feita) s.cargaKg = null;
        Resultado r = ProximaSerie.calcular(retrato, null, Fixture.HOJE);
        assertEquals(2, r.numero());
        assertEquals(16, r.cargaKg, 0);
    }

    @Test
    public void trocarParaTricepsNaCorda() {
        Resultado r = ProximaSerie.paraExercicio(retrato, "triceps na corda");
        assertEquals("Tríceps na corda", r.nome);
        assertEquals(1, r.numero());
        assertEquals(3, r.total);
        assertEquals(20, r.cargaKg, 0);
    }

    @Test
    public void trocarParaOSupinoRetoCompletoViraSerieExtra() {
        Resultado r = ProximaSerie.paraExercicio(retrato, "supino reto com barra");
        assertTrue(r.extra);
        assertEquals(5, r.numero());
        assertEquals(60, r.cargaKg, 0);
        assertEquals(10, r.reps);
    }

    @Test
    public void todasFeitasMostraTreinoCompleto() {
        int n = 0;
        Resultado r = ProximaSerie.calcular(retrato, null, Fixture.HOJE);
        while (r.estado == Estado.SERIE) {
            salvar(r, n++);
            r = ProximaSerie.calcular(retrato, null, Fixture.HOJE);
        }
        assertEquals(Estado.COMPLETO, r.estado);
        assertEquals(11, n);
    }

    @Test
    public void pularSerieVaiParaAProximaSemEntradaNaFila() {
        Fixture.Preferencias prefs = new Fixture.Preferencias();
        Retrato.gravar(prefs, retrato);
        Resultado atual = ProximaSerie.calcular(retrato, null, Fixture.HOJE);
        Retrato.pularSerie(prefs, atual.ordemExercicio, atual.chave, atual.ordemSerie);
        Resultado r = ProximaSerie.calcular(Retrato.ler(prefs), null, Fixture.HOJE);
        assertEquals("Supino inclinado com halteres", r.nome);
        assertEquals(3, r.numero());
        assertTrue(FilaPendentes.ler(prefs).isEmpty());
    }

    @Test
    public void retratoDeOntemFicaDesatualizado() {
        assertEquals(Estado.DESATUALIZADO, ProximaSerie.calcular(retrato, null, "2026-12-08").estado);
        assertEquals(Estado.DESATUALIZADO, ProximaSerie.calcular(null, null, Fixture.HOJE).estado);
    }

    @Test
    public void exercicioDeOutroTreinoEntraDepoisDoUltimo() {
        Resultado r = ProximaSerie.paraExercicio(retrato, "puxada frontal");
        assertEquals("Puxada frontal", r.nome);
        assertEquals(5, r.ordemExercicio);
        assertEquals(0, r.ordemSerie);
        assertEquals(45, r.cargaKg, 0);
    }

    @Test
    public void nomeLivreGanhaChaveNormalizada() {
        Resultado r = ProximaSerie.paraNomeLivre(retrato, "  Crucifixo   Máquina ", 30, 12);
        assertEquals(null, r.exercicioId);
        assertEquals("crucifixo maquina", r.chave);
        assertEquals("Crucifixo Máquina", r.nome);
        assertEquals(5, r.ordemExercicio);
    }

    private static String passo(ProximaSerie.Resultado r) {
        return r.chave + " " + r.numero();
    }

    @Test
    public void biSetSegueAVezETerminaComOQueSobra() {
        Fixture.Preferencias prefs = new Fixture.Preferencias();
        Retrato.publicar(prefs, Fixture.json(Fixture.FORMATOS));
        String[] ordem = {
            "supino reto com barra 1",
            "barra fixa 1",
            "supino reto com barra 2",
            "barra fixa 2",
            "supino reto com barra 3",
            "prancha 1",
            "prancha 2",
        };
        for (int i = 0; i < ordem.length; i++) {
            ProximaSerie.Resultado r = ProximaSerie.calcular(Retrato.ler(prefs), null, Fixture.HOJE);
            assertEquals(ordem[i], passo(r));
            Retrato.salvarSerie(prefs, r, r.cargaKg, 10, "2026-12-07T18:41:12-03:00", Fixture.HOJE, "id-" + i, "s");
        }
        assertEquals(ProximaSerie.Estado.COMPLETO, ProximaSerie.calcular(Retrato.ler(prefs), null, Fixture.HOJE).estado);
    }

    @Test
    public void biSetMostraARodadaEOAjusteNegativo() {
        Retrato r = Retrato.deJson(Fixture.json(Fixture.FORMATOS));
        ProximaSerie.Resultado barra = ProximaSerie.paraExercicio(r, "barra fixa");
        assertEquals(2, barra.membros);
        assertEquals(1, barra.rodada);
        assertEquals(3, barra.rodadas);
        assertEquals(-20, barra.cargaKg, 0);
        assertEquals(true, barra.comCorpo());
    }

    @Test
    public void tempoUsaSegundosNaFichaENosOutrosTreinos() {
        Retrato r = Retrato.deJson(Fixture.json(Fixture.FORMATOS));
        ProximaSerie.Resultado prancha = ProximaSerie.paraExercicio(r, "prancha");
        assertEquals(true, prancha.porTempo());
        assertEquals(45, prancha.segundos);
        assertEquals(1, prancha.membros);
        assertEquals(60, ProximaSerie.paraExercicio(r, "cadeirinha").segundos);
    }
}
