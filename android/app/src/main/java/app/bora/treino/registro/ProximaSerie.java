package app.bora.treino.registro;

import java.util.List;

public final class ProximaSerie {

    public enum Estado {
        SERIE,
        COMPLETO,
        DESATUALIZADO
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

        public int numero() {
            return ordemSerie + 1;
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

    public static Resultado calcular(Retrato retrato, String hoje) {
        if (!atualizado(retrato, hoje)) return estado(Estado.DESATUALIZADO);
        for (Retrato.Exercicio e : retrato.exerciciosEmOrdem()) {
            Retrato.Serie s = primeiraPendente(e);
            if (s != null) return paraSerie(e, s);
        }
        return estado(Estado.COMPLETO);
    }

    public static Resultado paraExercicio(Retrato retrato, String chave) {
        Retrato.Exercicio e = retrato.exercicioPorChave(chave);
        if (e != null) {
            Retrato.Serie s = primeiraPendente(e);
            if (s != null) return paraSerie(e, s);
            return extra(e);
        }
        Retrato.Outro o = retrato.outroPorChave(chave);
        if (o == null) return estado(Estado.DESATUALIZADO);
        Resultado r = base(o.exercicioId, o.chave, o.nome, retrato.maiorOrdem() + 1, 0);
        r.total = 1;
        r.extra = true;
        r.cargaKg = valor(o.cargaKg);
        r.reps = valor(o.reps);
        r.incrementoKg = o.incrementoKg;
        r.unidade = o.unidade;
        r.ultima = o.ultima;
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

    private static Resultado paraSerie(Retrato.Exercicio e, Retrato.Serie s) {
        Resultado r = base(e.exercicioId, e.chave, e.nome, e.ordem, s.ordem);
        r.total = e.series.size();
        r.cargaKg = valor(s.cargaKg);
        if (r.cargaKg <= 0) {
            Retrato.Serie anterior = ultimaFeita(e.series);
            if (anterior != null) r.cargaKg = valor(anterior.cargaKg);
        }
        r.reps = valor(s.reps);
        r.incrementoKg = e.incrementoKg;
        r.unidade = e.unidade;
        r.ultima = e.ultima;
        return r;
    }

    private static Resultado extra(Retrato.Exercicio e) {
        Resultado r = base(e.exercicioId, e.chave, e.nome, e.ordem, e.series.size());
        r.total = e.series.size();
        r.extra = true;
        Retrato.Serie ultima = ultimaFeita(e.series);
        if (ultima == null && !e.series.isEmpty()) ultima = e.series.get(e.series.size() - 1);
        if (ultima != null) {
            r.cargaKg = valor(ultima.cargaKg);
            r.reps = valor(ultima.reps);
        }
        r.incrementoKg = e.incrementoKg;
        r.unidade = e.unidade;
        r.ultima = e.ultima;
        return r;
    }

    private static Retrato.Serie ultimaFeita(List<Retrato.Serie> series) {
        Retrato.Serie achada = null;
        for (Retrato.Serie s : series) if (s.feita) achada = s;
        return achada;
    }

    private static double valor(Double v) {
        return v == null ? 0 : Retrato.limitarCarga(v);
    }

    private static int valor(Integer v) {
        return v == null ? 0 : Retrato.limitarReps(v);
    }
}
