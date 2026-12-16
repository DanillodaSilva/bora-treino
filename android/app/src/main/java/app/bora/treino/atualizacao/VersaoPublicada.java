package app.bora.treino.atualizacao;

import org.json.JSONException;
import org.json.JSONObject;

public final class VersaoPublicada {

    public static final long TAMANHO_MAXIMO = 200L * 1024 * 1024;

    public final long versionCode;
    public final long tamanho;
    public final String sha256;

    private VersaoPublicada(long versionCode, long tamanho, String sha256) {
        this.versionCode = versionCode;
        this.tamanho = tamanho;
        this.sha256 = sha256;
    }

    public static VersaoPublicada deJson(String json) {
        try {
            JSONObject o = new JSONObject(json);
            long codigo = o.getLong("versionCode");
            long tamanho = o.getLong("tamanho");
            String sha256 = o.getString("sha256");
            if (codigo <= 0 || tamanho <= 0 || tamanho > TAMANHO_MAXIMO) return null;
            return sha256.matches("[0-9a-f]{64}") ? new VersaoPublicada(codigo, tamanho, sha256) : null;
        } catch (JSONException e) {
            return null;
        }
    }
}
