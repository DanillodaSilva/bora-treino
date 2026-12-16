package app.bora.treino.registro;

import android.content.SharedPreferences;
import java.text.SimpleDateFormat;
import java.time.OffsetDateTime;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.Date;
import java.util.List;
import java.util.Locale;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

public final class Retrato {

    public static final Object TRAVA = new Object();
    public static final String PREFERENCIAS = "bora_registro_rapido";
    public static final String CHAVE = "retrato";
    public static final String CHAVE_LIGADO = "ligado";
    public static final String NOME_TREINO_RAPIDO = "Treino rápido";
    public static final double CARGA_MAXIMA = 500;
    public static final double PLACAS_MAXIMAS = 50;
    public static final String KG = "kg";
    public static final String PLACA = "placa";
    public static final String CORPO = "corpo";
    public static final String TEMPO = "tempo";
    public static final double AJUSTE_MAXIMO = 150;
    public static final int SEGUNDOS_MINIMOS = 5;
    public static final int SEGUNDOS_MAXIMOS = 600;
    public static final int REPS_MAXIMAS = 100;
    public static final double INCREMENTO_PADRAO = 2.5;

    public static final class Sessao {
        public String id;
        public String treinoId;
        public String nomeTreino;
        public boolean provisoria;
    }

    public static final class Treino {
        public String id;
        public String letra;
        public String nome;
    }

    public static final class Serie {
        public int ordem;
        public boolean feita;
        public boolean pulada;
        public Double cargaKg;
        public Integer reps;
        public Integer segundos;
        public Integer vez;
        public String feitaEm;
        public Boolean editada;
    }

    public static final class Exercicio {
        public String exercicioId;
        public String chave;
        public String nome;
        public int ordem;
        public int seriesPlanejadas;
        public double incrementoKg = INCREMENTO_PADRAO;
        public String unidade = KG;
        public String tipo;
        public String conjunto;
        public String noLugarDe;
        public boolean primeiraVez;
        public String ultima;
        public List<Serie> series = new ArrayList<>();
    }

    public static final class Outro {
        public String exercicioId;
        public String chave;
        public String nome;
        public String treinoLetra;
        public double incrementoKg = INCREMENTO_PADRAO;
        public String unidade = KG;
        public Double cargaKg;
        public Integer reps;
        public Integer segundos;
        public String tipo;
        public boolean primeiraVez;
        public String ultima;
    }

    public static final class Academia {
        public String id;
        public String nome;
    }

    public int versao = 1;
    public String geradoEm;
    public String data;
    public boolean ativo;
    public Sessao sessao;
    public Treino treino;
    public Academia academia;
    public int academias;
    public List<Exercicio> exercicios = new ArrayList<>();
    public List<Outro> outros = new ArrayList<>();

    public static String hoje() {
        return new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date());
    }

    public static String agoraIso() {
        return new SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ssXXX", Locale.US).format(new Date());
    }

    static long instante(String iso) {
        if (iso == null) return Long.MIN_VALUE;
        try {
            return OffsetDateTime.parse(iso).toEpochSecond();
        } catch (DateTimeParseException e) {
            return Long.MIN_VALUE;
        }
    }

    static int compararFeitas(Serie a, Serie b) {
        int quando = Long.compare(instante(a.feitaEm), instante(b.feitaEm));
        return quando != 0 ? quando : Integer.compare(a.ordem, b.ordem);
    }

    static void repetirUltima(List<Serie> series, Serie marcada) {
        if (!marcada.feita) return;
        for (Serie s : series) if (s != marcada && s.feita && compararFeitas(s, marcada) > 0) return;
        for (Serie s : series) {
            if (s.feita || Boolean.TRUE.equals(s.editada)) continue;
            s.cargaKg = marcada.cargaKg;
            if (marcada.segundos == null) s.reps = marcada.reps;
            else s.segundos = marcada.segundos;
        }
    }

    public static double limitarCarga(double carga) {
        if (Double.isNaN(carga) || carga < 0) return 0;
        double arredondada = Math.round(carga * 4) / 4.0;
        return Math.min(CARGA_MAXIMA, arredondada);
    }

    public static double limitarCarga(double carga, String unidade) {
        if (CORPO.equals(unidade)) {
            if (Double.isNaN(carga)) return 0;
            return Math.max(-AJUSTE_MAXIMO, Math.min(AJUSTE_MAXIMO, Math.round(carga * 4) / 4.0));
        }
        if (!PLACA.equals(unidade)) return limitarCarga(carga);
        if (Double.isNaN(carga) || carga < 0) return 0;
        return Math.min(PLACAS_MAXIMAS, Math.round(carga));
    }

    public static String unidadeDe(JSONObject o) {
        String unidade = o.optString("unidade", KG);
        return PLACA.equals(unidade) || CORPO.equals(unidade) ? unidade : KG;
    }

    static String tipoDe(JSONObject o) {
        return TEMPO.equals(o.optString("tipo")) ? TEMPO : null;
    }

    static Integer inteiroOuNulo(JSONObject o, String nome) throws JSONException {
        return o.isNull(nome) ? null : o.getInt(nome);
    }

    public static int limitarSegundos(int segundos) {
        return Math.max(SEGUNDOS_MINIMOS, Math.min(SEGUNDOS_MAXIMOS, segundos));
    }

    public static int limitarReps(int reps) {
        return Math.max(0, Math.min(REPS_MAXIMAS, reps));
    }

    public List<Exercicio> exerciciosEmOrdem() {
        List<Exercicio> lista = new ArrayList<>(exercicios);
        lista.sort(Comparator.comparingInt(e -> e.ordem));
        return lista;
    }

    public Exercicio exercicio(int ordem, String chave) {
        for (Exercicio e : exercicios) if (e.ordem == ordem && e.chave.equals(chave)) return e;
        return null;
    }

    public String idDaSessao() {
        return sessao == null ? null : sessao.id;
    }

    public Exercicio exercicioPorChave(String chave) {
        for (Exercicio e : exerciciosEmOrdem()) if (e.chave.equals(chave)) return e;
        return null;
    }

    public Outro outroPorChave(String chave) {
        for (Outro o : outros) if (o.chave.equals(chave)) return o;
        return null;
    }

    public int maiorOrdem() {
        int maior = -1;
        for (Exercicio e : exercicios) maior = Math.max(maior, e.ordem);
        return maior;
    }

    public void aplicar(FilaPendentes.Entrada entrada) {
        Exercicio alvo = exercicio(entrada.ordemExercicio, entrada.chave);
        Exercicio trocado = alvo == null && entrada.trocaDe != null ? exercicio(entrada.trocaDe.ordemExercicio, entrada.trocaDe.chave) : null;
        if (alvo == null) {
            alvo = trocado == null ? new Exercicio() : trocado;
            if (trocado == null) exercicios.add(alvo);
            else {
                alvo.noLugarDe = alvo.nome;
                for (Serie s : alvo.series) if (!s.feita) s.editada = false;
            }
            alvo.exercicioId = trocado == null ? entrada.exercicioId : null;
            alvo.chave = entrada.chave;
            alvo.nome = entrada.nomeExercicio;
            alvo.ordem = entrada.ordemExercicio;
            alvo.unidade = entrada.unidade;
            alvo.tipo = entrada.segundos == null ? null : TEMPO;
            alvo.incrementoKg = PLACA.equals(entrada.unidade) ? 1 : INCREMENTO_PADRAO;
            alvo.ultima = null;
            alvo.primeiraVez = false;
            Outro outro = outroPorChave(entrada.chave);
            if (outro != null) {
                alvo.incrementoKg = outro.incrementoKg;
                alvo.unidade = outro.unidade;
                alvo.ultima = outro.ultima;
                alvo.primeiraVez = outro.primeiraVez;
            }
        }
        Serie serie = null;
        for (Serie s : alvo.series) if (s.ordem == entrada.ordemSerie && !s.feita) serie = s;
        if (serie == null) {
            serie = new Serie();
            serie.ordem = entrada.ordemSerie;
            alvo.series.add(serie);
            alvo.series.sort(Comparator.comparingInt(s -> s.ordem));
        }
        serie.feita = true;
        serie.pulada = false;
        serie.cargaKg = entrada.cargaKg;
        serie.reps = entrada.segundos == null ? entrada.reps : null;
        serie.segundos = entrada.segundos;
        serie.feitaEm = entrada.criadoEm;
        repetirUltima(alvo.series, serie);
    }

    public void pular(int ordemExercicio, String chave, int ordemSerie) {
        Exercicio e = exercicio(ordemExercicio, chave);
        if (e == null) return;
        for (Serie s : e.series) {
            if (s.ordem == ordemSerie && !s.feita) {
                s.pulada = true;
                return;
            }
        }
    }

    public FilaPendentes.Entrada novaEntrada(
        ProximaSerie.Resultado alvo,
        double cargaKg,
        int quantidade,
        String agoraIso,
        String hoje,
        String novoId,
        String novoSessaoId
    ) {
        if (sessao == null) {
            sessao = new Sessao();
            sessao.id = novoSessaoId;
            sessao.treinoId = treino == null ? null : treino.id;
            sessao.nomeTreino = treino == null ? NOME_TREINO_RAPIDO : treino.nome;
            sessao.provisoria = true;
        }
        FilaPendentes.Entrada e = new FilaPendentes.Entrada();
        e.id = novoId;
        e.criadoEm = agoraIso;
        e.data = hoje;
        e.sessaoId = sessao.id;
        if (sessao.provisoria) {
            e.iniciarSessao = new FilaPendentes.InicioSessao();
            e.iniciarSessao.treinoId = sessao.treinoId;
            e.iniciarSessao.nomeTreino = sessao.nomeTreino;
            e.iniciarSessao.academiaId = academia == null ? null : academia.id;
        }
        e.exercicioId = alvo.exercicioId;
        e.chave = alvo.chave;
        e.nomeExercicio = alvo.nome;
        e.ordemExercicio = alvo.ordemExercicio;
        e.ordemSerie = alvo.ordemSerie;
        e.trocaDe = alvo.trocaDe == null ? null : alvo.trocaDe.paraFila(alvo.ordemExercicio);
        e.unidade = alvo.unidade;
        e.cargaKg = limitarCarga(cargaKg, e.unidade);
        if (alvo.porTempo()) e.segundos = limitarSegundos(quantidade);
        else e.reps = limitarReps(quantidade);
        aplicar(e);
        return e;
    }

    public void preservarPendentes(Retrato anterior, List<FilaPendentes.Entrada> pendentes) {
        if (sessao == null && anterior != null && anterior.sessao != null && anterior.sessao.provisoria) {
            for (FilaPendentes.Entrada p : pendentes) {
                if (p.sessaoId.equals(anterior.sessao.id)) {
                    sessao = anterior.sessao;
                    break;
                }
            }
        }
        if (sessao == null) return;
        for (FilaPendentes.Entrada p : pendentes) if (p.sessaoId.equals(sessao.id)) aplicar(p);
    }

    public void preservarPuladas(Retrato anterior) {
        if (anterior == null || data == null || !data.equals(anterior.data)) return;
        String atual = sessao == null ? null : sessao.id;
        String antes = anterior.sessao == null ? null : anterior.sessao.id;
        if (atual == null ? antes != null : !atual.equals(antes)) return;
        for (Exercicio a : anterior.exercicios) {
            for (Serie s : a.series) {
                if (!s.pulada) continue;
                for (Exercicio e : exercicios) {
                    if (e.ordem != a.ordem || !e.chave.equals(a.chave)) continue;
                    for (Serie n : e.series) if (n.ordem == s.ordem && !n.feita) n.pulada = true;
                }
            }
        }
    }

    public static Retrato deJson(String json) {
        if (json == null || json.isEmpty()) return null;
        try {
            JSONObject o = new JSONObject(json);
            Retrato r = new Retrato();
            r.versao = o.optInt("versao", 1);
            r.geradoEm = FilaPendentes.textoOuNulo(o, "geradoEm");
            r.data = FilaPendentes.textoOuNulo(o, "data");
            r.ativo = o.optBoolean("ativo", false);
            JSONObject s = o.optJSONObject("sessao");
            if (s != null) {
                r.sessao = new Sessao();
                r.sessao.id = s.getString("id");
                r.sessao.treinoId = FilaPendentes.textoOuNulo(s, "treinoId");
                r.sessao.nomeTreino = s.optString("nomeTreino", "");
                r.sessao.provisoria = s.optBoolean("provisoria", false);
            }
            JSONObject t = o.optJSONObject("treino");
            if (t != null) {
                r.treino = new Treino();
                r.treino.id = t.getString("id");
                r.treino.letra = t.optString("letra", "");
                r.treino.nome = t.optString("nome", "");
            }
            JSONObject a = o.optJSONObject("academia");
            if (a != null) {
                r.academia = new Academia();
                r.academia.id = a.getString("id");
                r.academia.nome = a.getString("nome");
                r.academias = o.optInt("academias", 1);
            }
            JSONArray exs = o.optJSONArray("exercicios");
            for (int i = 0; exs != null && i < exs.length(); i++) {
                JSONObject x = exs.getJSONObject(i);
                Exercicio e = new Exercicio();
                e.exercicioId = FilaPendentes.textoOuNulo(x, "exercicioId");
                e.chave = x.getString("chave");
                e.nome = x.getString("nome");
                e.ordem = x.getInt("ordem");
                e.seriesPlanejadas = x.optInt("seriesPlanejadas", 0);
                e.incrementoKg = x.optDouble("incrementoKg", INCREMENTO_PADRAO);
                e.unidade = unidadeDe(x);
                e.tipo = tipoDe(x);
                e.conjunto = FilaPendentes.textoOuNulo(x, "conjunto");
                e.noLugarDe = FilaPendentes.textoOuNulo(x, "noLugarDe");
                e.primeiraVez = x.optBoolean("primeiraVez", false);
                e.ultima = FilaPendentes.textoOuNulo(x, "ultima");
                JSONArray ss = x.optJSONArray("series");
                for (int j = 0; ss != null && j < ss.length(); j++) {
                    JSONObject y = ss.getJSONObject(j);
                    Serie serie = new Serie();
                    serie.ordem = y.getInt("ordem");
                    serie.feita = y.optBoolean("feita", false);
                    serie.pulada = y.optBoolean("pulada", false);
                    serie.cargaKg = y.isNull("cargaKg") ? null : y.getDouble("cargaKg");
                    serie.reps = inteiroOuNulo(y, "reps");
                    serie.segundos = inteiroOuNulo(y, "segundos");
                    serie.vez = inteiroOuNulo(y, "vez");
                    serie.feitaEm = FilaPendentes.textoOuNulo(y, "feitaEm");
                    serie.editada = y.has("editada") ? y.optBoolean("editada", false) : null;
                    e.series.add(serie);
                }
                e.series.sort(Comparator.comparingInt(z -> z.ordem));
                r.exercicios.add(e);
            }
            JSONArray os = o.optJSONArray("outros");
            for (int i = 0; os != null && i < os.length(); i++) {
                JSONObject x = os.getJSONObject(i);
                Outro u = new Outro();
                u.exercicioId = FilaPendentes.textoOuNulo(x, "exercicioId");
                u.chave = x.getString("chave");
                u.nome = x.getString("nome");
                u.treinoLetra = x.optString("treinoLetra", "");
                u.incrementoKg = x.optDouble("incrementoKg", INCREMENTO_PADRAO);
                u.unidade = unidadeDe(x);
                u.tipo = tipoDe(x);
                u.cargaKg = x.isNull("cargaKg") ? null : x.getDouble("cargaKg");
                u.reps = inteiroOuNulo(x, "reps");
                u.segundos = inteiroOuNulo(x, "segundos");
                u.primeiraVez = x.optBoolean("primeiraVez", false);
                u.ultima = FilaPendentes.textoOuNulo(x, "ultima");
                r.outros.add(u);
            }
            return r;
        } catch (JSONException e) {
            return null;
        }
    }

    public String paraJson() {
        try {
            JSONObject o = new JSONObject();
            o.put("versao", versao);
            o.put("geradoEm", FilaPendentes.nuloOu(geradoEm));
            o.put("data", FilaPendentes.nuloOu(data));
            o.put("ativo", ativo);
            if (sessao == null) o.put("sessao", JSONObject.NULL);
            else {
                JSONObject s = new JSONObject();
                s.put("id", sessao.id);
                s.put("treinoId", FilaPendentes.nuloOu(sessao.treinoId));
                s.put("nomeTreino", sessao.nomeTreino);
                s.put("provisoria", sessao.provisoria);
                o.put("sessao", s);
            }
            if (treino == null) o.put("treino", JSONObject.NULL);
            else {
                JSONObject t = new JSONObject();
                t.put("id", treino.id);
                t.put("letra", treino.letra);
                t.put("nome", treino.nome);
                o.put("treino", t);
            }
            if (academia != null) {
                o.put("academia", new JSONObject().put("id", academia.id).put("nome", academia.nome));
                o.put("academias", academias);
            }
            JSONArray exs = new JSONArray();
            for (Exercicio e : exercicios) {
                JSONObject x = new JSONObject();
                x.put("exercicioId", FilaPendentes.nuloOu(e.exercicioId));
                x.put("chave", e.chave);
                x.put("nome", e.nome);
                x.put("ordem", e.ordem);
                x.put("seriesPlanejadas", e.seriesPlanejadas);
                x.put("incrementoKg", e.incrementoKg);
                if (!KG.equals(e.unidade)) x.put("unidade", e.unidade);
                if (e.tipo != null) x.put("tipo", e.tipo);
                if (e.conjunto != null) x.put("conjunto", e.conjunto);
                if (e.noLugarDe != null) x.put("noLugarDe", e.noLugarDe);
                if (e.primeiraVez) x.put("primeiraVez", true);
                x.put("ultima", FilaPendentes.nuloOu(e.ultima));
                JSONArray ss = new JSONArray();
                for (Serie s : e.series) {
                    JSONObject y = new JSONObject();
                    y.put("ordem", s.ordem);
                    y.put("feita", s.feita);
                    y.put("pulada", s.pulada);
                    y.put("cargaKg", s.cargaKg == null ? JSONObject.NULL : s.cargaKg);
                    y.put("reps", s.reps == null ? JSONObject.NULL : s.reps);
                    if (s.segundos != null) y.put("segundos", s.segundos);
                    if (s.vez != null) y.put("vez", s.vez);
                    if (s.feitaEm != null || s.editada != null) y.put("feitaEm", FilaPendentes.nuloOu(s.feitaEm));
                    if (s.editada != null) y.put("editada", s.editada.booleanValue());
                    ss.put(y);
                }
                x.put("series", ss);
                exs.put(x);
            }
            o.put("exercicios", exs);
            JSONArray os = new JSONArray();
            for (Outro u : outros) {
                JSONObject x = new JSONObject();
                x.put("exercicioId", FilaPendentes.nuloOu(u.exercicioId));
                x.put("chave", u.chave);
                x.put("nome", u.nome);
                x.put("treinoLetra", u.treinoLetra);
                x.put("incrementoKg", u.incrementoKg);
                if (!KG.equals(u.unidade)) x.put("unidade", u.unidade);
                if (u.tipo != null) x.put("tipo", u.tipo);
                x.put("cargaKg", u.cargaKg == null ? JSONObject.NULL : u.cargaKg);
                x.put("reps", u.reps == null ? JSONObject.NULL : u.reps);
                if (u.segundos != null) x.put("segundos", u.segundos);
                if (u.primeiraVez) x.put("primeiraVez", true);
                x.put("ultima", FilaPendentes.nuloOu(u.ultima));
                os.put(x);
            }
            o.put("outros", os);
            return o.toString();
        } catch (JSONException e) {
            throw new IllegalStateException(e);
        }
    }

    public static Retrato ler(SharedPreferences prefs) {
        synchronized (TRAVA) {
            return deJson(prefs.getString(CHAVE, null));
        }
    }

    public static void gravar(SharedPreferences prefs, Retrato retrato) {
        synchronized (TRAVA) {
            prefs.edit().putString(CHAVE, retrato.paraJson()).commit();
        }
    }

    public static void publicar(SharedPreferences prefs, String json) {
        synchronized (TRAVA) {
            Retrato novo = deJson(json);
            if (novo == null) return;
            Retrato anterior = deJson(prefs.getString(CHAVE, null));
            novo.preservarPendentes(anterior, FilaPendentes.deJson(prefs.getString(FilaPendentes.CHAVE, null)));
            novo.preservarPuladas(anterior);
            prefs.edit().putString(CHAVE, novo.paraJson()).commit();
        }
    }

    public static FilaPendentes.Entrada salvarSerie(
        SharedPreferences prefs,
        ProximaSerie.Resultado alvo,
        double cargaKg,
        int quantidade,
        String agoraIso,
        String hoje,
        String novoId,
        String novoSessaoId
    ) {
        synchronized (TRAVA) {
            Retrato atual = deJson(prefs.getString(CHAVE, null));
            if (atual == null) return null;
            Escolha escolha = Escolha.valida(prefs, atual, hoje);
            FilaPendentes.Entrada entrada = atual.novaEntrada(alvo, cargaKg, quantidade, agoraIso, hoje, novoId, novoSessaoId);
            if (escolha != null) {
                escolha.sessaoId = entrada.sessaoId;
                if (entrada.trocaDe != null) escolha.troca = null;
            }
            prefs
                .edit()
                .putString(Escolha.CHAVE, escolha == null ? null : escolha.paraJson())
                .putString(FilaPendentes.CHAVE, FilaPendentes.comEntrada(prefs.getString(FilaPendentes.CHAVE, null), entrada))
                .putString(CHAVE, atual.paraJson())
                .commit();
            return entrada;
        }
    }

    public static void pularSerie(SharedPreferences prefs, int ordemExercicio, String chave, int ordemSerie) {
        synchronized (TRAVA) {
            Retrato atual = deJson(prefs.getString(CHAVE, null));
            if (atual == null) return;
            atual.pular(ordemExercicio, chave, ordemSerie);
            prefs.edit().putString(CHAVE, atual.paraJson()).commit();
        }
    }
}
