package app.bora.treino.widget;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.net.Uri;
import android.util.Base64;
import android.view.View;
import android.widget.RemoteViews;
import app.bora.treino.MainActivity;
import app.bora.treino.R;
import app.bora.treino.registro.Retrato;
import java.util.Calendar;

public class TreinoWidgetProvider extends AppWidgetProvider {

    static final String PREFERENCIAS = "bora_widget";
    static final String CHAVE_DADOS = "dados";

    public static void atualizarTodos(Context contexto) {
        AppWidgetManager gerente = AppWidgetManager.getInstance(contexto);
        int[] ids = gerente.getAppWidgetIds(new ComponentName(contexto, TreinoWidgetProvider.class));
        if (ids.length > 0) desenhar(contexto, gerente, ids);
    }

    @Override
    public void onUpdate(Context contexto, AppWidgetManager gerente, int[] ids) {
        desenhar(contexto, gerente, ids);
    }

    private static Bitmap capi(String base64) {
        if (base64 == null || base64.isEmpty()) return null;
        try {
            byte[] bytes = Base64.decode(base64, Base64.DEFAULT);
            return BitmapFactory.decodeByteArray(bytes, 0, bytes.length);
        } catch (IllegalArgumentException e) {
            return null;
        }
    }

    private static void desenhar(Context contexto, AppWidgetManager gerente, int[] ids) {
        String json = contexto.getSharedPreferences(PREFERENCIAS, Context.MODE_PRIVATE).getString(CHAVE_DADOS, null);
        WidgetDados dados = WidgetDados.ler(json);
        RemoteViews v = new RemoteViews(contexto.getPackageName(), R.layout.widget_treino);

        PendingIntent abrirApp = PendingIntent.getActivity(
            contexto,
            21,
            new Intent(contexto, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        v.setOnClickPendingIntent(R.id.widget_raiz, abrirApp);

        if (dados == null) {
            v.setTextViewText(R.id.widget_linha1, WidgetDados.FORA);
            v.setViewVisibility(R.id.widget_linha2, View.GONE);
            v.setViewVisibility(R.id.widget_linha3, View.GONE);
            v.setTextViewText(R.id.widget_botao, "Abrir");
            v.setOnClickPendingIntent(R.id.widget_botao, abrirApp);
            v.setImageViewResource(R.id.widget_capi, R.mipmap.ic_launcher_round);
        } else {
            WidgetDados.Estado e = dados.estado(Retrato.hoje(), diaSemana());
            v.setTextViewText(R.id.widget_linha1, e.linha1);
            preencher(v, R.id.widget_linha2, e.linha2);
            preencher(v, R.id.widget_linha3, e.linha3);
            v.setTextViewText(R.id.widget_botao, e.textoBotao());
            if (e.abreTreino()) {
                Intent treino = new Intent(Intent.ACTION_VIEW, Uri.parse("bora://treino/hoje"), contexto, MainActivity.class)
                    .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
                v.setOnClickPendingIntent(
                    R.id.widget_botao,
                    PendingIntent.getActivity(contexto, 22, treino, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE)
                );
            } else {
                v.setOnClickPendingIntent(R.id.widget_botao, abrirApp);
            }
            Bitmap imagem = capi(dados.capiPng);
            if (imagem != null) v.setImageViewBitmap(R.id.widget_capi, imagem);
            else v.setImageViewResource(R.id.widget_capi, R.mipmap.ic_launcher_round);
        }
        gerente.updateAppWidget(ids, v);
    }

    private static int diaSemana() {
        int dia = Calendar.getInstance().get(Calendar.DAY_OF_WEEK);
        return dia == Calendar.SUNDAY ? 7 : dia - 1;
    }

    private static void preencher(RemoteViews v, int id, String texto) {
        boolean tem = texto != null && !texto.isEmpty();
        v.setViewVisibility(id, tem ? View.VISIBLE : View.GONE);
        if (tem) v.setTextViewText(id, texto);
    }
}
