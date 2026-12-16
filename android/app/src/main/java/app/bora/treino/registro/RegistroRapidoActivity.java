package app.bora.treino.registro;

import android.app.KeyguardManager;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.SharedPreferences;
import android.content.res.Configuration;
import android.graphics.Typeface;
import android.graphics.drawable.Drawable;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import android.text.Editable;
import android.text.InputType;
import android.text.SpannableStringBuilder;
import android.text.Spanned;
import android.text.TextWatcher;
import android.text.method.DigitsKeyListener;
import android.text.style.DynamicDrawableSpan;
import android.text.style.ImageSpan;
import android.view.HapticFeedbackConstants;
import android.view.LayoutInflater;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.view.animation.DecelerateInterpolator;
import android.view.inputmethod.EditorInfo;
import android.view.inputmethod.InputMethodManager;
import android.widget.EditText;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import androidx.activity.OnBackPressedCallback;
import androidx.appcompat.app.AppCompatActivity;
import androidx.appcompat.content.res.AppCompatResources;
import androidx.core.content.ContextCompat;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import app.bora.treino.MainActivity;
import app.bora.treino.R;
import java.text.DecimalFormat;
import java.text.DecimalFormatSymbols;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

public class RegistroRapidoActivity extends AppCompatActivity {

    private static final long MS_SALVO = 700;
    private static final long MS_ENTRADA = 240;
    private static final long MS_VEU = 200;
    private static final long MS_SAIDA = 180;
    private static final long MS_CHECK = 200;
    private static final int PASSO_SEGUNDOS = 5;

    private final Handler handler = new Handler(Looper.getMainLooper());
    private final DecimalFormat formato = new DecimalFormat("0.##", DecimalFormatSymbols.getInstance(Locale.forLanguageTag("pt-BR")));

    private SharedPreferences prefs;
    private BroadcastReceiver desbloqueio;
    private Retrato retrato;
    private Escolha escolha;
    private Uri destino;
    private ProximaSerie.Resultado alvo;
    private boolean saindo;
    private boolean animar;
    private float densidade;

    private View raiz;
    private View veu;
    private LinearLayout cartao;
    private View topo;
    private TextView treino;
    private TextView academia;
    private ScrollView principal;
    private View seletor;
    private TextView nome;
    private TextView serie;
    private View troca;
    private TextView trocaTexto;
    private View desfazer;
    private TextView ultima;
    private EditText peso;
    private TextView unidade;
    private TextView rotuloPeso;
    private TextView rotuloReps;
    private View repsMenos;
    private View repsMais;
    private EditText reps;
    private View salvar;
    private View pular;
    private LinearLayout aviso;
    private View selo;
    private ImageView seloIcone;
    private TextView avisoTitulo;
    private ImageView check;
    private TextView avisoTexto;
    private View avisoAbrir;
    private View avisoExtra;
    private View lista;
    private ScrollView listaRolagem;
    private LinearLayout listaHoje;
    private TextView secaoOutros;
    private LinearLayout listaOutros;
    private EditText outroNome;

    @Override
    protected void onCreate(Bundle estado) {
        super.onCreate(estado);
        overridePendingTransition(0, 0);
        mostrarSobreBloqueio();
        setContentView(R.layout.registro_rapido);
        prefs = getSharedPreferences(Retrato.PREFERENCIAS, Context.MODE_PRIVATE);
        densidade = getResources().getDisplayMetrics().density;
        animar = Settings.Global.getFloat(getContentResolver(), Settings.Global.ANIMATOR_DURATION_SCALE, 1f) != 0f;
        ligarViews();
        configurarJanela();
        configurarAcoes();
        getOnBackPressedDispatcher().addCallback(
            this,
            new OnBackPressedCallback(true) {
                @Override
                public void handleOnBackPressed() {
                    voltar();
                }
            }
        );
        recarregar();
        mostrar(proxima());
        raiz.requestFocus();
        entrar();
        desbloqueio = new BroadcastReceiver() {
            @Override
            public void onReceive(Context contexto, Intent intent) {
                sairAoDesbloquear();
            }
        };
        ContextCompat.registerReceiver(this, desbloqueio, new IntentFilter(Intent.ACTION_USER_PRESENT), ContextCompat.RECEIVER_NOT_EXPORTED);
    }

    private void sairAoDesbloquear() {
        if (saindo) return;
        saindo = true;
        handler.removeCallbacksAndMessages(null);
        esconderTeclado();
        finish();
        overridePendingTransition(0, 0);
    }

    @Override
    protected void onStop() {
        super.onStop();
        if (!isChangingConfigurations() && !isFinishing()) finish();
    }

    @Override
    protected void onDestroy() {
        if (desbloqueio != null) unregisterReceiver(desbloqueio);
        handler.removeCallbacksAndMessages(null);
        super.onDestroy();
    }

    @SuppressWarnings("deprecation")
    private void mostrarSobreBloqueio() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
            setShowWhenLocked(true);
            setTurnScreenOn(true);
        } else {
            getWindow().addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED | WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON);
        }
    }

    private void ligarViews() {
        raiz = findViewById(R.id.rr_raiz);
        veu = findViewById(R.id.rr_veu);
        cartao = findViewById(R.id.rr_cartao);
        topo = findViewById(R.id.rr_topo);
        treino = findViewById(R.id.rr_treino);
        academia = findViewById(R.id.rr_academia);
        principal = findViewById(R.id.rr_principal);
        seletor = findViewById(R.id.rr_seletor);
        nome = findViewById(R.id.rr_nome);
        serie = findViewById(R.id.rr_serie);
        troca = findViewById(R.id.rr_troca);
        trocaTexto = findViewById(R.id.rr_troca_texto);
        desfazer = findViewById(R.id.rr_desfazer);
        ultima = findViewById(R.id.rr_ultima);
        peso = findViewById(R.id.rr_peso);
        unidade = findViewById(R.id.rr_unidade);
        rotuloPeso = findViewById(R.id.rr_rotulo_peso);
        rotuloReps = findViewById(R.id.rr_rotulo_reps);
        repsMenos = findViewById(R.id.rr_reps_menos);
        repsMais = findViewById(R.id.rr_reps_mais);
        reps = findViewById(R.id.rr_reps);
        salvar = findViewById(R.id.rr_salvar);
        pular = findViewById(R.id.rr_pular);
        aviso = findViewById(R.id.rr_aviso);
        selo = findViewById(R.id.rr_selo);
        seloIcone = findViewById(R.id.rr_selo_icone);
        avisoTitulo = findViewById(R.id.rr_aviso_titulo);
        check = findViewById(R.id.rr_check);
        avisoTexto = findViewById(R.id.rr_aviso_texto);
        avisoAbrir = findViewById(R.id.rr_aviso_abrir);
        avisoExtra = findViewById(R.id.rr_aviso_extra);
        lista = findViewById(R.id.rr_lista);
        listaRolagem = findViewById(R.id.rr_lista_rolagem);
        listaHoje = findViewById(R.id.rr_lista_hoje);
        secaoOutros = findViewById(R.id.rr_secao_outros);
        listaOutros = findViewById(R.id.rr_lista_outros);
        outroNome = findViewById(R.id.rr_outro_nome);
    }

    private void configurarJanela() {
        Window janela = getWindow();
        WindowCompat.setDecorFitsSystemWindows(janela, false);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) janela.setNavigationBarContrastEnforced(false);
        boolean noite = (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES;
        WindowInsetsControllerCompat controle = WindowCompat.getInsetsController(janela, janela.getDecorView());
        controle.setAppearanceLightStatusBars(false);
        controle.setAppearanceLightNavigationBars(!noite);
        ViewCompat.setOnApplyWindowInsetsListener(raiz, (v, insets) -> {
            Insets barras = insets.getInsets(WindowInsetsCompat.Type.systemBars());
            Insets teclado = insets.getInsets(WindowInsetsCompat.Type.ime());
            v.setPadding(barras.left, barras.top + px(48), barras.right, 0);
            cartao.setPadding(px(16), px(4), px(16), px(16) + Math.max(barras.bottom, teclado.bottom));
            return WindowInsetsCompat.CONSUMED;
        });
    }

    private void configurarAcoes() {
        veu.setOnClickListener(v -> fechar());
        findViewById(R.id.rr_abrir).setOnClickListener(v -> {
            destino = null;
            abrirApp();
        });
        academia.setOnClickListener(v -> {
            destino = Uri.parse("bora://academia/trocar");
            abrirApp();
        });
        avisoAbrir.setOnClickListener(v -> {
            destino = null;
            abrirApp();
        });
        seletor.setOnClickListener(v -> abrirLista());
        avisoExtra.setOnClickListener(v -> abrirLista());
        desfazer.setOnClickListener(v -> desfazerTroca());
        findViewById(R.id.rr_voltar).setOnClickListener(v -> fecharLista());
        findViewById(R.id.rr_peso_menos).setOnClickListener(v -> ajustarPeso(-1));
        findViewById(R.id.rr_peso_mais).setOnClickListener(v -> ajustarPeso(1));
        repsMenos.setOnClickListener(v -> ajustarReps(-1));
        repsMais.setOnClickListener(v -> ajustarReps(1));
        salvar.setOnClickListener(v -> salvar());
        pular.setOnClickListener(v -> pular());
        findViewById(R.id.rr_cancelar).setOnClickListener(v -> fechar());
        findViewById(R.id.rr_outro_usar).setOnClickListener(v -> usarNomeLivre());
        outroNome.setOnEditorActionListener((v, acao, evento) -> {
            if (acao != EditorInfo.IME_ACTION_DONE) return false;
            usarNomeLivre();
            return true;
        });
        TextView.OnEditorActionListener concluir = (v, acao, evento) -> {
            if (acao != EditorInfo.IME_ACTION_DONE) return false;
            esconderTeclado();
            return true;
        };
        peso.setOnEditorActionListener(concluir);
        reps.setOnEditorActionListener(concluir);
        peso.addTextChangedListener(new TextWatcher() {
            @Override
            public void beforeTextChanged(CharSequence s, int inicio, int quantos, int depois) {}

            @Override
            public void onTextChanged(CharSequence s, int inicio, int antes, int quantos) {}

            @Override
            public void afterTextChanged(Editable s) {
                atualizarUnidade();
            }
        });
        peso.setOnFocusChangeListener((v, temFoco) -> {
            if (!temFoco) peso.setText(formatar(lerPeso()));
        });
        reps.setOnFocusChangeListener((v, temFoco) -> {
            if (!temFoco) reps.setText(String.valueOf(lerReps()));
        });
    }

    private void recarregar() {
        retrato = Retrato.ler(prefs);
        escolha = Escolha.ler(prefs, retrato, Retrato.hoje());
    }

    private ProximaSerie.Resultado proxima() {
        return ProximaSerie.calcular(retrato, escolha, Retrato.hoje());
    }

    private void mostrar(ProximaSerie.Resultado resultado) {
        alvo = resultado;
        lista.setVisibility(View.GONE);
        if (resultado.estado == ProximaSerie.Estado.SERIE) {
            topo.setVisibility(View.VISIBLE);
            principal.setVisibility(View.VISIBLE);
            aviso.setVisibility(View.GONE);
            preencher();
            principal.scrollTo(0, 0);
            return;
        }
        principal.setVisibility(View.GONE);
        aviso.setVisibility(View.VISIBLE);
        check.setVisibility(View.GONE);
        if (resultado.estado == ProximaSerie.Estado.COMPLETO) {
            topo.setVisibility(View.VISIBLE);
            mostrarTreino();
            aviso.setPadding(0, px(8), 0, 0);
            mostrarSelo(R.drawable.rr_ic_trofeu, px(8));
            avisoTitulo.setVisibility(View.VISIBLE);
            avisoTitulo.setText(R.string.rr_completo_titulo);
            estiloAvisoTexto(false);
            avisoTexto.setText(R.string.rr_completo_texto);
            avisoAbrir.setVisibility(View.VISIBLE);
            avisoExtra.setVisibility(View.VISIBLE);
        } else {
            topo.setVisibility(View.GONE);
            aviso.setPadding(0, px(20), 0, 0);
            mostrarSelo(R.drawable.rr_ic_atualizar, 0);
            avisoTitulo.setVisibility(View.GONE);
            estiloAvisoTexto(true);
            avisoTexto.setText(R.string.rr_desatualizado);
            avisoAbrir.setVisibility(View.VISIBLE);
            avisoExtra.setVisibility(View.GONE);
        }
    }

    private void mostrarSelo(int icone, int margemTopo) {
        selo.setVisibility(View.VISIBLE);
        seloIcone.setImageResource(icone);
        LinearLayout.LayoutParams lp = (LinearLayout.LayoutParams) selo.getLayoutParams();
        lp.topMargin = margemTopo;
        selo.setLayoutParams(lp);
    }

    private void estiloAvisoTexto(boolean principalmente) {
        avisoTexto.setTextSize(principalmente ? 16 : 14);
        avisoTexto.setTextColor(cor(principalmente ? R.color.rr_texto : R.color.rr_secundario));
        LinearLayout.LayoutParams lp = (LinearLayout.LayoutParams) avisoTexto.getLayoutParams();
        lp.topMargin = principalmente ? 0 : px(4);
        avisoTexto.setLayoutParams(lp);
    }

    private void preencher() {
        mostrarTreino();
        SpannableStringBuilder texto = new SpannableStringBuilder(alvo.nome).append("  ");
        Drawable seta = AppCompatResources.getDrawable(this, R.drawable.rr_ic_baixo);
        if (seta != null) {
            seta = seta.mutate();
            seta.setTint(cor(R.color.rr_secundario));
            seta.setBounds(0, 0, px(20), px(20));
            texto.setSpan(new ImageSpan(seta, DynamicDrawableSpan.ALIGN_BASELINE), texto.length() - 1, texto.length(), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
        }
        nome.setText(texto);
        String textoSerie = textoSerie(alvo);
        serie.setText(textoSerie);
        seletor.setContentDescription(getString(R.string.rr_trocar_exercicio, alvo.nome, textoSerie));
        troca.setVisibility(alvo.noLugarDe == null ? View.GONE : View.VISIBLE);
        if (alvo.noLugarDe != null) trocaTexto.setText(getString(R.string.rr_no_lugar_de, alvo.noLugarDe));
        desfazer.setVisibility(alvo.trocaDe == null ? View.GONE : View.VISIBLE);
        if (alvo.ultima != null && !alvo.ultima.isEmpty()) {
            ultima.setVisibility(View.VISIBLE);
            ultima.setText(alvo.primeiraVez ? alvo.ultima : getString(R.string.rr_ultima, alvo.ultima));
        } else {
            ultima.setVisibility(View.GONE);
        }
        rotuloPeso.setText(alvo.comCorpo() ? R.string.rr_lastro : R.string.rr_peso);
        rotuloReps.setText(alvo.porTempo() ? R.string.rr_segundos : R.string.rr_repeticoes);
        repsMenos.setContentDescription(getString(alvo.porTempo() ? R.string.rr_diminuir_segundos : R.string.rr_diminuir_reps));
        repsMais.setContentDescription(getString(alvo.porTempo() ? R.string.rr_aumentar_segundos : R.string.rr_aumentar_reps));
        peso.setKeyListener(DigitsKeyListener.getInstance(alvo.comCorpo() ? "0123456789,.-" : emPlacas() ? "0123456789" : "0123456789,."));
        peso.setRawInputType(tecladoDoPeso());
        peso.setText(formatar(alvo.cargaKg));
        atualizarUnidade();
        reps.setText(String.valueOf(alvo.porTempo() ? alvo.segundos : alvo.reps));
        pular.setVisibility(alvo.extra ? View.INVISIBLE : View.VISIBLE);
    }

    private void mostrarTreino() {
        treino.setText(textoTreino());
        boolean varias = retrato != null && retrato.academia != null && retrato.academias > 1;
        academia.setVisibility(varias ? View.VISIBLE : View.GONE);
        if (!varias) return;
        academia.setText(retrato.academia.nome);
        academia.setContentDescription(getString(R.string.rr_trocar_academia, retrato.academia.nome));
    }

    private String textoTreino() {
        if (retrato != null && retrato.treino != null && retrato.treino.nome != null) {
            if (retrato.treino.letra == null || retrato.treino.letra.isEmpty()) return retrato.treino.nome;
            return getString(R.string.rr_treino_letra, retrato.treino.letra, retrato.treino.nome);
        }
        if (retrato != null && retrato.sessao != null && retrato.sessao.nomeTreino != null) return retrato.sessao.nomeTreino;
        return Retrato.NOME_TREINO_RAPIDO;
    }

    private int tecladoDoPeso() {
        if (emPlacas()) return InputType.TYPE_CLASS_NUMBER;
        int decimal = InputType.TYPE_CLASS_NUMBER | InputType.TYPE_NUMBER_FLAG_DECIMAL;
        return alvo.comCorpo() ? decimal | InputType.TYPE_NUMBER_FLAG_SIGNED : decimal;
    }

    private String textoSerie(ProximaSerie.Resultado r) {
        if (r.membros > 1) return getString(r.membros > 2 ? R.string.rr_triset : R.string.rr_biset, r.rodada, r.rodadas);
        if (r.extra && r.ordemSerie >= r.total) return getString(R.string.rr_serie_extra, r.numero());
        if (r.extra) return getString(R.string.rr_serie, r.numero());
        return getString(R.string.rr_serie_de, r.numero(), r.total);
    }

    private boolean emPlacas() {
        return alvo != null && Retrato.PLACA.equals(alvo.unidade);
    }

    private void atualizarUnidade() {
        unidade.setVisibility(alvo != null && alvo.comCorpo() ? View.GONE : View.VISIBLE);
        if (!emPlacas()) {
            unidade.setText(R.string.rr_kg);
            return;
        }
        unidade.setText(lerPeso() == 1 ? R.string.rr_placa : R.string.rr_placas);
    }

    private String formatar(double carga) {
        if (emPlacas()) return String.valueOf(Math.round(carga));
        return formato.format(carga);
    }

    private double lerPeso() {
        double padrao = alvo == null ? 0 : alvo.cargaKg;
        String u = alvo == null ? Retrato.KG : alvo.unidade;
        try {
            String texto = peso.getText().toString().trim().replace(',', '.').replace('\u2212', '-');
            if (texto.isEmpty()) return Retrato.limitarCarga(padrao, u);
            return Retrato.limitarCarga(Double.parseDouble(texto), u);
        } catch (NumberFormatException e) {
            return Retrato.limitarCarga(padrao, u);
        }
    }

    private int lerReps() {
        int padrao = alvo == null ? 0 : emTempo() ? alvo.segundos : alvo.reps;
        try {
            String texto = reps.getText().toString().trim();
            return limitarQuantidade(texto.isEmpty() ? padrao : Integer.parseInt(texto));
        } catch (NumberFormatException e) {
            return limitarQuantidade(padrao);
        }
    }

    private int limitarQuantidade(int n) {
        return emTempo() ? Retrato.limitarSegundos(n) : Retrato.limitarReps(n);
    }

    private boolean emTempo() {
        return alvo != null && alvo.porTempo();
    }

    private void ajustarPeso(int sinal) {
        double passo = emPlacas() ? 1 : alvo == null || alvo.incrementoKg <= 0 ? Retrato.INCREMENTO_PADRAO : alvo.incrementoKg;
        peso.setText(formatar(Retrato.limitarCarga(lerPeso() + sinal * passo, alvo == null ? Retrato.KG : alvo.unidade)));
    }

    private void ajustarReps(int sinal) {
        reps.setText(String.valueOf(limitarQuantidade(lerReps() + sinal * (emTempo() ? PASSO_SEGUNDOS : 1))));
    }

    private void salvar() {
        if (saindo || alvo == null || alvo.estado != ProximaSerie.Estado.SERIE) return;
        double carga = lerPeso();
        int repeticoes = lerReps();
        esconderTeclado();
        String hoje = Retrato.hoje();
        recarregar();
        if (!ProximaSerie.atualizado(retrato, hoje)) {
            mostrar(proxima());
            return;
        }
        ProximaSerie.Resultado feito = alvo;
        FilaPendentes.Entrada entrada = Retrato.salvarSerie(
            prefs,
            feito,
            carga,
            repeticoes,
            Retrato.agoraIso(),
            hoje,
            UUID.randomUUID().toString(),
            UUID.randomUUID().toString()
        );
        if (entrada == null) {
            recarregar();
            mostrar(proxima());
            return;
        }
        salvar.performHapticFeedback(Build.VERSION.SDK_INT >= Build.VERSION_CODES.R ? HapticFeedbackConstants.CONFIRM : HapticFeedbackConstants.VIRTUAL_KEY);
        prefs.edit().putLong(AberturaAutomatica.CHAVE_ULTIMO_SALVO, System.currentTimeMillis()).apply();
        RegistroRapidoPlugin.avisar();
        recarregar();
        mostrarSalvo(feito, proxima());
        handler.postDelayed(this::fechar, MS_SALVO);
    }

    private void mostrarSalvo(ProximaSerie.Resultado feito, ProximaSerie.Resultado proxima) {
        lista.setVisibility(View.GONE);
        principal.setVisibility(View.GONE);
        topo.setVisibility(View.VISIBLE);
        aviso.setVisibility(View.VISIBLE);
        aviso.setPadding(0, px(8), 0, 0);
        selo.setVisibility(View.GONE);
        avisoTitulo.setVisibility(View.VISIBLE);
        avisoTitulo.setText(getString(R.string.rr_salva, feito.numero()));
        estiloAvisoTexto(false);
        if (proxima.estado == ProximaSerie.Estado.SERIE) {
            avisoTexto.setText(getString(R.string.rr_proxima, proxima.nome, proxima.numero()));
        } else {
            avisoTexto.setText(R.string.rr_completo_frase);
        }
        avisoAbrir.setVisibility(View.GONE);
        avisoExtra.setVisibility(View.GONE);
        check.setVisibility(View.VISIBLE);
        if (animar) {
            check.setScaleX(0.6f);
            check.setScaleY(0.6f);
            check.setAlpha(0f);
            check.animate().scaleX(1f).scaleY(1f).alpha(1f).setDuration(MS_CHECK).setInterpolator(new DecelerateInterpolator()).start();
        }
    }

    private void pular() {
        if (saindo || alvo == null || alvo.estado != ProximaSerie.Estado.SERIE || alvo.extra) return;
        esconderTeclado();
        Retrato.pularSerie(prefs, alvo.ordemExercicio, alvo.chaveNoRetrato(), alvo.ordemSerie);
        recarregar();
        mostrar(proxima());
        nome.announceForAccessibility(alvo.estado == ProximaSerie.Estado.SERIE ? alvo.nome + ", " + textoSerie(alvo) : avisoTexto.getText());
    }

    private void abrirLista() {
        if (saindo || retrato == null) return;
        esconderTeclado();
        construirLista();
        topo.setVisibility(View.GONE);
        principal.setVisibility(View.GONE);
        aviso.setVisibility(View.GONE);
        lista.setVisibility(View.VISIBLE);
        listaRolagem.scrollTo(0, 0);
    }

    private void fecharLista() {
        esconderTeclado();
        mostrar(alvo);
    }

    private void construirLista() {
        LayoutInflater inflador = getLayoutInflater();
        listaHoje.removeAllViews();
        for (Retrato.Exercicio e : retrato.exerciciosEmOrdem()) {
            View linha = inflador.inflate(R.layout.registro_rapido_linha, listaHoje, false);
            TextView linhaNome = linha.findViewById(R.id.rr_linha_nome);
            TextView linhaConta = linha.findViewById(R.id.rr_linha_conta);
            int feitas = ProximaSerie.feitas(e);
            int total = e.series.size();
            boolean completo = total > 0 && feitas >= total;
            linhaNome.setText(e.nome);
            linhaConta.setText(getString(completo ? R.string.rr_feitas_completo : R.string.rr_feitas, feitas, total));
            if (completo) {
                linhaConta.setTextColor(cor(R.color.rr_sucesso));
                linhaConta.setTypeface(Typeface.create("sans-serif-medium", Typeface.NORMAL));
            }
            String descricao = getString(R.string.rr_feitas_descricao, e.nome, feitas, total);
            boolean atual = alvo != null && alvo.estado == ProximaSerie.Estado.SERIE && e.chave.equals(alvo.chave);
            if (atual) {
                linha.setBackgroundResource(R.drawable.rr_linha_atual);
                linhaNome.setTextColor(cor(R.color.rr_destaque));
                linhaNome.setTypeface(null, Typeface.BOLD);
                descricao = descricao + ", " + getString(R.string.rr_atual);
            }
            linha.setContentDescription(descricao);
            String chave = e.chave;
            linha.setOnClickListener(v -> escolher(ProximaSerie.paraExercicio(retrato, chave)));
            listaHoje.addView(linha);
        }

        listaOutros.removeAllViews();
        Map<String, List<Retrato.Outro>> grupos = new LinkedHashMap<>();
        for (Retrato.Outro o : retrato.outros) {
            if (retrato.exercicioPorChave(o.chave) != null) continue;
            String letra = o.treinoLetra == null ? "" : o.treinoLetra;
            List<Retrato.Outro> grupo = grupos.get(letra);
            if (grupo == null) {
                grupo = new ArrayList<>();
                grupos.put(letra, grupo);
            }
            grupo.add(o);
        }
        secaoOutros.setVisibility(grupos.isEmpty() ? View.GONE : View.VISIBLE);
        for (Map.Entry<String, List<Retrato.Outro>> grupo : grupos.entrySet()) {
            listaOutros.addView(construirGrupo(inflador, grupo.getKey(), grupo.getValue()));
        }
        if (!grupos.isEmpty()) {
            View divisoria = new View(this);
            divisoria.setBackgroundColor(cor(R.color.rr_borda));
            listaOutros.addView(divisoria, new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, px(1)));
        }
    }

    private View construirGrupo(LayoutInflater inflador, String letra, List<Retrato.Outro> outros) {
        View grupo = inflador.inflate(R.layout.registro_rapido_grupo, listaOutros, false);
        View cabecalho = grupo.findViewById(R.id.rr_grupo_cabecalho);
        TextView letraView = grupo.findViewById(R.id.rr_grupo_letra);
        TextView titulo = grupo.findViewById(R.id.rr_grupo_titulo);
        TextView conta = grupo.findViewById(R.id.rr_grupo_conta);
        View seta = grupo.findViewById(R.id.rr_grupo_seta);
        LinearLayout itens = grupo.findViewById(R.id.rr_grupo_itens);
        String tituloTexto = getString(R.string.rr_treino, letra);
        String contaTexto = getResources().getQuantityString(R.plurals.rr_exercicios, outros.size(), outros.size());
        letraView.setText(letra);
        titulo.setText(tituloTexto);
        conta.setText(contaTexto);
        cabecalho.setContentDescription(tituloTexto + ", " + contaTexto);
        ViewCompat.setStateDescription(cabecalho, getString(R.string.rr_recolhido));
        for (Retrato.Outro o : outros) {
            View linha = inflador.inflate(R.layout.registro_rapido_linha, itens, false);
            ((TextView) linha.findViewById(R.id.rr_linha_nome)).setText(o.nome);
            linha.findViewById(R.id.rr_linha_conta).setVisibility(View.GONE);
            String chave = o.chave;
            linha.setOnClickListener(v -> escolher(ProximaSerie.paraExercicio(retrato, chave)));
            itens.addView(linha);
        }
        cabecalho.setOnClickListener(v -> {
            boolean abrir = itens.getVisibility() != View.VISIBLE;
            itens.setVisibility(abrir ? View.VISIBLE : View.GONE);
            ViewCompat.setStateDescription(cabecalho, getString(abrir ? R.string.rr_aberto : R.string.rr_recolhido));
            float angulo = abrir ? 180f : 0f;
            if (animar) seta.animate().rotation(angulo).setDuration(150).setInterpolator(new DecelerateInterpolator()).start();
            else seta.setRotation(angulo);
        });
        return grupo;
    }

    private void escolher(ProximaSerie.Resultado resultado) {
        if (resultado.estado != ProximaSerie.Estado.SERIE) return;
        esconderTeclado();
        Escolha.escolher(prefs, alvo, resultado, Retrato.agoraIso(), Retrato.hoje());
        recarregar();
        ProximaSerie.Resultado escolhido = proxima();
        mostrar(resultado.chave.equals(escolhido.chave) ? escolhido : resultado);
    }

    private void desfazerTroca() {
        if (saindo) return;
        esconderTeclado();
        Escolha.desfazerTroca(prefs, Retrato.agoraIso(), Retrato.hoje());
        recarregar();
        mostrar(proxima());
        nome.announceForAccessibility(alvo.nome + ", " + textoSerie(alvo));
    }

    private void usarNomeLivre() {
        String texto = outroNome.getText().toString().trim();
        if (texto.isEmpty() || retrato == null) {
            outroNome.requestFocus();
            return;
        }
        boolean temSerie = alvo != null && alvo.estado == ProximaSerie.Estado.SERIE && !alvo.comCorpo() && !alvo.porTempo();
        double carga = temSerie ? lerPeso() : 0;
        int repeticoes = temSerie ? lerReps() : 0;
        outroNome.setText("");
        escolher(ProximaSerie.paraNomeLivre(retrato, texto, carga, repeticoes));
    }

    private void voltar() {
        if (lista.getVisibility() == View.VISIBLE) fecharLista();
        else fechar();
    }

    private void abrirApp() {
        if (saindo) return;
        KeyguardManager bloqueio = (KeyguardManager) getSystemService(Context.KEYGUARD_SERVICE);
        if (bloqueio != null && bloqueio.isKeyguardLocked() && Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            bloqueio.requestDismissKeyguard(
                this,
                new KeyguardManager.KeyguardDismissCallback() {
                    @Override
                    public void onDismissSucceeded() {
                        iniciarApp();
                    }
                }
            );
            return;
        }
        iniciarApp();
    }

    private void iniciarApp() {
        if (saindo) return;
        saindo = true;
        handler.removeCallbacksAndMessages(null);
        Intent app = destino == null ? new Intent(this, MainActivity.class) : new Intent(Intent.ACTION_VIEW, destino, this, MainActivity.class);
        startActivity(app.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        finish();
        overridePendingTransition(0, 0);
    }

    private void entrar() {
        if (!animar) return;
        cartao.setTranslationY(px(48));
        cartao.setAlpha(0f);
        veu.setAlpha(0f);
        cartao.animate().translationY(0f).alpha(1f).setDuration(MS_ENTRADA).setInterpolator(new DecelerateInterpolator()).start();
        veu.animate().alpha(1f).setDuration(MS_VEU).setInterpolator(new DecelerateInterpolator()).start();
    }

    private void fechar() {
        if (saindo) return;
        saindo = true;
        handler.removeCallbacksAndMessages(null);
        esconderTeclado();
        if (!animar) {
            finish();
            overridePendingTransition(0, 0);
            return;
        }
        veu.animate().alpha(0f).setDuration(MS_SAIDA).setInterpolator(new DecelerateInterpolator()).start();
        cartao
            .animate()
            .translationY(px(48))
            .alpha(0f)
            .setDuration(MS_SAIDA)
            .setInterpolator(new DecelerateInterpolator())
            .withEndAction(() -> {
                finish();
                overridePendingTransition(0, 0);
            })
            .start();
    }

    private void esconderTeclado() {
        View foco = getCurrentFocus();
        if (foco == null) return;
        InputMethodManager teclado = (InputMethodManager) getSystemService(Context.INPUT_METHOD_SERVICE);
        if (teclado != null) teclado.hideSoftInputFromWindow(foco.getWindowToken(), 0);
        if (foco != raiz) raiz.requestFocus();
    }

    private int cor(int id) {
        return ContextCompat.getColor(this, id);
    }

    private int px(float dp) {
        return Math.round(dp * densidade);
    }
}
