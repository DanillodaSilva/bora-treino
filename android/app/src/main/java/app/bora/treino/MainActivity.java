package app.bora.treino;

import android.os.Bundle;
import app.bora.treino.atualizacao.AtualizacaoPlugin;
import app.bora.treino.descanso.DescansoPlugin;
import app.bora.treino.registro.RegistroRapidoPlugin;
import app.bora.treino.saude.SaudePlugin;
import app.bora.treino.tela.TelaPlugin;
import app.bora.treino.widget.WidgetPlugin;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(RegistroRapidoPlugin.class);
        registerPlugin(DescansoPlugin.class);
        registerPlugin(WidgetPlugin.class);
        registerPlugin(SaudePlugin.class);
        registerPlugin(TelaPlugin.class);
        registerPlugin(AtualizacaoPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
