package app.bora.treino.descanso;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

public class DescansoReceiver extends BroadcastReceiver {

    @Override
    public void onReceive(Context contexto, Intent intent) {
        String acao = intent.getAction();
        if (acao == null) return;
        Context c = contexto.getApplicationContext();
        switch (acao) {
            case DescansoNotificacoes.ACAO_SOMAR: {
                Descanso d = DescansoNotificacoes.atual(c);
                if (d == null) return;
                DescansoNotificacoes.mostrar(c, d.somar30());
                DescansoPlugin.avisar("somar30");
                break;
            }
            case DescansoNotificacoes.ACAO_PULAR:
                DescansoNotificacoes.encerrar(c);
                DescansoPlugin.avisar("pular");
                break;
            case DescansoNotificacoes.ACAO_FIM:
                DescansoNotificacoes.avisarFim(c);
                break;
            default:
                break;
        }
    }
}
