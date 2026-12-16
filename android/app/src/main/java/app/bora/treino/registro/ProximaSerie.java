package app.bora.treino.registro;

import java.util.List;

public final class ProximaSerie {

    private static final int SEGUNDOS_PADRAO = 30;

    public enum Estado {
        SERIE,
        COMPLETO,
        DESATUALIZADO
    }

    public static final class Original {
        public final String chave;
        public final String nome;

        Original(String chave, String nome) {
            this.chave = chave;
            this.nome = nome;
        }

        FilaPendentes.TrocaDe paraFila(int ordemExercicio) {
            FilaPendentes.TrocaDe de = new FilaPendentes.TrocaDe();
            de.chave = chave;
            de.ordemExercicio = ordemExercicio;
            return de;
        }
    }

    public static final class Resultado {
        public Estado estado;
        public String exercicioId;
        public String chave;
        public String nome;
        public int ordemExercicio;
        public int ordemSerie;
        public int total;
        public boolean extra;
        public double cargaKg;
        public int reps;
        public double incrementoKg = Retrato.INCREMENTO_PADRAO;
        public String unidade = Retrato.KG;
        public String ultima;
        public String tipo;
        public int segundos;
        public int membros = 1;
        public int rodada;
        public int rodadas;
        public Original trocaDe;
        public String noLugarDe;
        public boolean primeiraVez;

        public int numero() {
            return ordemSerie + 1;
        }

        public String chaveNoRetrato() {
            return trocaDe == null ? chave : trocaDe.chave;
        }

        public boolean porTempo() {
            return Retrato.TEMPO.equals(tipo);
        }

        public boolean comCorpo() {
            return Retrato.CORPO.equals(unidade);
        }
    }

    private ProximaSerie() {}

    private static Resultado estado(Estado estado) {
        Resultado r = new Resultado();
        r.estado = estado;
        return r;
    }

    public static boolean atualizado(Retrato retrato, String hoje) {
        return retrato != null && retrato.ativo && hoje.equals(retrato.data) && !retrato.exercicios.isEmpty();
    }

    public static Resultado calcular(Retrato retrato, Escolha escolha, String hoje) {
        if (!atualizado(retrato, hoje)) return estado(Estado.DESATUALIZADO);
        Retrato.Exercicio ultimo = null;
        Retrato.Serie feita = null;
        for (Retrato.Exercicio e : retrato.exerciciosEmOrdem()) {
            for (Retrato.Serie s : e.series) {
                if (!s.feita || s.feitaEm == null || (feita != null && Retrato.compararFeitas(s, feita) < 0)) continue;
                ultimo = e;
                feita = s;
            }
        }
        Retrato.Exercicio escolhido = escolha == null ? null : escolha.noRetrato(retrato, hoje);
        boolean superada = ultimo != null && escolhido != null && !juntos(ultimo, escolhido) && Retrato.instante(feita.feitaEm) > Retrato.instante(escolha.em);
        Resultado r = escolhido == null || superada ? null : proxima(retrato, escolhido);
        if (r != null) return escolha.troca != null && r.ordemExercicio == escolhido.ordem ? comTroca(r, escolha) : r;
        if (ultimo != null) r = proxima(retrato, ultimo);
        if (r == null) r = proxima(retrato, null);
        return r == null ? estado(Estado.COMPLETO) : r;
    }

    private static boolean juntos(Retrato.Exercicio a, Retrato.Exercicio b) {
        return a == b || (a.conjunto != null && a.conjunto.equals(b.conjunto));
    }

    private static Resultado proxima(Retrato retrato, Retrato.Exercicio doConjunto) {
        Retrato.Exercicio exercicio = null;
        Retrato.Serie proxima = null;
        for (Retrato.Exercicio e : retrato.exerciciosEmOrdem()) {
            if (doConjunto != null && !juntos(e, doConjunto)) continue;
            Retrato.Serie s = primeiraPendente(e);
            if (s == null || (proxima != null && !antes(s, proxima))) continue;
            exercicio = e;
            proxima = s;
        }
        return proxima == null ? null : paraSerie(retrato, exercicio, proxima);
    }

    private static Resultado comTroca(Resultado r, Escolha escolha) {
        Escolha.Troca t = escolha.troca;
        r.trocaDe = new Original(t.deChave, t.deNome);
        r.noLugarDe = t.deNome;
        r.exercicioId = t.exercicioId;
        r.chave = escolha.chave;
        r.nome = t.nome;
        r.incrementoKg = t.incrementoKg;
        r.unidade = t.unidade;
        r.tipo = t.tipo;
        r.ultima = t.ultima;
        r.primeiraVez = t.primeiraVez;
        valores(r, t.cargaKg, t.reps, t.segundos);
        return r;
    }

    public static Resultado paraExercicio(Retrato retrato, String chave) {
        Retrato.Exercicio e = retrato.exercicioPorChave(chave);
        if (e != null) {
            Retrato.Serie s = primeiraPendente(e);
            if (s != null) return paraSerie(retrato, e, s);
            return extra(e);
        }
        Retrato.Outro o = retrato.outroPorChave(chave);
        if (o == null) return estado(Estado.DESATUALIZADO);
        Resultado r = base(o.exercicioId, o.chave, o.nome, retrato.maiorOrdem() + 1, 0);
        r.total = 1;
        r.extra = true;
        r.incrementoKg = o.incrementoKg;
        r.unidade = o.unidade;
        r.tipo = o.tipo;
        r.ultima = o.ultima;
        r.primeiraVez = o.primeiraVez;
        valores(r, o.cargaKg, o.reps, o.segundos);
        return r;
    }

    public static Resultado paraNomeLivre(Retrato retrato, String nome, double cargaKg, int reps) {
        String limpo = nome.trim().replaceAll("(?U)\\s+", " ");
        String chave = Normalizar.chave(limpo);
        if (retrato.exercicioPorChave(chave) != null || retrato.outroPorChave(chave) != null) return paraExercicio(retrato, chave);
        Resultado r = base(null, chave, limpo, retrato.maiorOrdem() + 1, 0);
        r.total = 1;
        r.extra = true;
        r.cargaKg = Retrato.limitarCarga(cargaKg);
        r.reps = Retrato.limitarReps(reps);
        return r;
    }

    public static int feitas(Retrato.Exercicio e) {
        int n = 0;
        for (Retrato.Serie s : e.series) if (s.feita) n++;
        return n;
    }

    private static Retrato.Serie primeiraPendente(Retrato.Exercicio e) {
        for (Retrato.Serie s : e.series) if (!s.feita && !s.pulada) return s;
        return null;
    }

    private static Resultado base(String exercicioId, String chave, String nome, int ordemExercicio, int ordemSerie) {
        Resultado r = estado(Estado.SERIE);
        r.exercicioId = exercicioId;
        r.chave = chave;
        r.nome = nome;
        r.ordemExercicio = ordemExercicio;
        r.ordemSerie = ordemSerie;
        return r;
    }

    private static boolean antes(Retrato.Serie a, Retrato.Serie b) {
        return a.vez != null && (b.vez == null || a.vez < b.vez);
    }

    private static Resultado doExercicio(Retrato.Exercicio e, int ordemSerie) {
        Resultado r = base(e.exercicioId, e.chave, e.nome, e.ordem, ordemSerie);
        r.total = e.series.size();
        r.incrementoKg = e.incrementoKg;
        r.unidade = e.unidade;
        r.tipo = e.tipo;
        r.ultima = e.ultima;
        r.primeiraVez = e.primeiraVez;
        r.noLugarDe = e.noLugarDe;
        return r;
    }

    private static void valores(Resultado r, Double carga, Integer reps, Integer segundos) {
        r.cargaKg = carga == null ? 0 : Retrato.limitarCarga(carga, r.comCorpo() ? Retrato.CORPO : Retrato.KG);
        r.reps = reps == null ? 0 : Retrato.limitarReps(reps);
        if (r.porTempo()) r.segundos = Retrato.limitarSegundos(segundos == null ? SEGUNDOS_PADRAO : segundos);
    }

    private static Resultado paraSerie(Retrato retrato, Retrato.Exercicio e, Retrato.Serie s) {
        Resultado r = doExercicio(e, s.ordem);
        valores(r, s.cargaKg, s.reps, s.segundos);
        if (r.cargaKg <= 0 && e.noLugarDe == null && !r.comCorpo() && !r.porTempo()) {
            Retrato.Serie anterior = ultimaFeita(e.series);
            if (anterior != null && anterior.cargaKg != null) r.cargaKg = Retrato.limitarCarga(anterior.cargaKg);
        }
        if (e.conjunto != null) {
            r.membros = 0;
            r.rodada = e.series.indexOf(s) + 1;
            for (Retrato.Exercicio outro : retrato.exercicios) {
                if (!e.conjunto.equals(outro.conjunto)) continue;
                r.membros++;
                r.rodadas = Math.max(r.rodadas, outro.series.size());
            }
        }
        return r;
    }

    private static Resultado extra(Retrato.Exercicio e) {
        Resultado r = doExercicio(e, e.series.size());
        r.extra = true;
        Retrato.Serie ultima = ultimaFeita(e.series);
        if (ultima == null && !e.series.isEmpty()) ultima = e.series.get(e.series.size() - 1);
        if (ultima != null) valores(r, ultima.cargaKg, ultima.reps, ultima.segundos);
        return r;
    }

    private static Retrato.Serie ultimaFeita(List<Retrato.Serie> series) {
        Retrato.Serie achada = null;
        for (Retrato.Serie s : series) if (s.feita) achada = s;
        return achada;
    }
}
