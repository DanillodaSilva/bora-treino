package app.bora.treino.registro;

import static org.junit.Assert.assertEquals;

import app.bora.treino.registro.DetectorToqueDuplo.Saida;
import org.junit.Test;

public class DetectorToqueDuploTest {

    private long agora = 0;
    private final DetectorToqueDuplo detector = new DetectorToqueDuplo(() -> agora);

    private Saida tocar(long em) {
        agora = em;
        return detector.aoPressionar(0);
    }

    private Saida repetir(long em) {
        agora = em;
        return detector.aoPressionar(1);
    }

    private Saida expirar(long em) {
        agora = em;
        return detector.aoExpirar();
    }

    @Test
    public void doisToquesNaJanelaAbremOPopup() {
        assertEquals(Saida.NADA, tocar(0));
        assertEquals(Saida.DUPLO, tocar(300));
        assertEquals(Saida.NADA, expirar(350));
    }

    @Test
    public void toquesSeparadosViramVolumeNormal() {
        assertEquals(Saida.NADA, tocar(0));
        assertEquals(Saida.SIMPLES, expirar(350));
        assertEquals(Saida.NADA, tocar(400));
        assertEquals(Saida.SIMPLES, expirar(750));
    }

    @Test
    public void terceiroToqueNaRecargaViraVolumeNaHora() {
        assertEquals(Saida.NADA, tocar(0));
        assertEquals(Saida.DUPLO, tocar(300));
        assertEquals(Saida.SIMPLES, tocar(600));
        assertEquals(Saida.NADA, expirar(950));
    }

    @Test
    public void repeticaoViraLongoSemSimplesPendente() {
        assertEquals(Saida.NADA, tocar(0));
        assertEquals(Saida.LONGO, repetir(500));
        assertEquals(-1, detector.msAteExpirar());
        assertEquals(Saida.NADA, expirar(850));
    }

    @Test
    public void segurarCedoCancelaOToquePendente() {
        assertEquals(Saida.NADA, tocar(0));
        assertEquals(Saida.LONGO, repetir(300));
        assertEquals(Saida.NADA, expirar(350));
        assertEquals(Saida.LONGO, repetir(500));
        assertEquals(-1, detector.msAteExpirar());
    }

    @Test
    public void toqueDepoisDaRecargaVoltaAoNormal() {
        assertEquals(Saida.NADA, tocar(0));
        assertEquals(Saida.SIMPLES, expirar(350));
        assertEquals(Saida.NADA, tocar(1200));
        assertEquals(Saida.SIMPLES, expirar(1550));
    }

    @Test
    public void prazoAteExpirarDiminuiComOTempo() {
        tocar(0);
        agora = 100;
        assertEquals(250, detector.msAteExpirar());
    }
}
