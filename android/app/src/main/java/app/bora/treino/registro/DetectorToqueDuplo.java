package app.bora.treino.registro;

import java.util.function.LongSupplier;

public final class DetectorToqueDuplo {

    public enum Saida {
        NADA,
        DUPLO,
        SIMPLES,
        LONGO
    }

    public static final long JANELA_MS = 350;
    public static final long RECARGA_MS = 800;

    private final LongSupplier relogio;
    private long primeiroToque = -1;
    private long fimRecarga = Long.MIN_VALUE;

    public DetectorToqueDuplo(LongSupplier relogio) {
        this.relogio = relogio;
    }

    public synchronized Saida aoPressionar(int repeticao) {
        long agora = relogio.getAsLong();
        if (repeticao > 0) {
            primeiroToque = -1;
            return Saida.LONGO;
        }
        if (agora < fimRecarga) return Saida.SIMPLES;
        if (primeiroToque >= 0 && agora - primeiroToque <= JANELA_MS) {
            primeiroToque = -1;
            fimRecarga = agora + RECARGA_MS;
            return Saida.DUPLO;
        }
        Saida anterior = primeiroToque >= 0 ? Saida.SIMPLES : Saida.NADA;
        primeiroToque = agora;
        return anterior;
    }

    public synchronized Saida aoExpirar() {
        if (primeiroToque < 0) return Saida.NADA;
        if (relogio.getAsLong() - primeiroToque < JANELA_MS) return Saida.NADA;
        primeiroToque = -1;
        return Saida.SIMPLES;
    }

    public synchronized long msAteExpirar() {
        if (primeiroToque < 0) return -1;
        return Math.max(0, primeiroToque + JANELA_MS - relogio.getAsLong());
    }

    public synchronized void cancelar() {
        primeiroToque = -1;
    }
}
