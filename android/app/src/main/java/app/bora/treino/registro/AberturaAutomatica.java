package app.bora.treino.registro;

public final class AberturaAutomatica {

    public static final String CHAVE_ULTIMO_SALVO = "ultimoSalvo";
    public static final long MS_ESPERA = 20000;

    private AberturaAutomatica() {}

    public static boolean deveRodar(Retrato retrato, String hoje, boolean ligado) {
        return ligado && ProximaSerie.atualizado(retrato, hoje) && retrato.sessao != null;
    }

    public static boolean deveAbrir(Retrato retrato, String hoje, boolean ligado, boolean bloqueado, long agora, long ultimoSalvo) {
        if (!bloqueado || !deveRodar(retrato, hoje, ligado)) return false;
        if (agora - ultimoSalvo < MS_ESPERA) return false;
        return ProximaSerie.calcular(retrato, null, hoje).estado == ProximaSerie.Estado.SERIE;
    }
}
