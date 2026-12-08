package app.bora.treino;

import android.os.Bundle;
import app.bora.treino.registro.RegistroRapidoPlugin;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(RegistroRapidoPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
