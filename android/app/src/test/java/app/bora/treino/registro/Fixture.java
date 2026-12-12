package app.bora.treino.registro;

import android.content.SharedPreferences;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Paths;
import java.util.HashMap;
import java.util.Map;
import java.util.Set;

final class Fixture {

    static final String HOJE = "2026-12-07";
    static final String PASTA = "../../tests/fixtures/";
    static final String VERSAO_1 = "registro-rapido-retrato-v1.json";
    static final String FORMATOS = "registro-rapido-formatos.json";

    private Fixture() {}

    static String json() {
        return json("registro-rapido-retrato.json");
    }

    static String json(String arquivo) {
        try {
            return new String(Files.readAllBytes(Paths.get(PASTA + arquivo)), StandardCharsets.UTF_8);
        } catch (IOException e) {
            throw new IllegalStateException(e);
        }
    }

    static Retrato retrato() {
        return Retrato.deJson(json());
    }

    static final class Preferencias implements SharedPreferences {

        final Map<String, Object> valores = new HashMap<>();

        @Override
        public Map<String, ?> getAll() {
            return valores;
        }

        @Override
        public String getString(String chave, String padrao) {
            Object v = valores.get(chave);
            return v == null ? padrao : (String) v;
        }

        @Override
        public Set<String> getStringSet(String chave, Set<String> padrao) {
            return padrao;
        }

        @Override
        public int getInt(String chave, int padrao) {
            return padrao;
        }

        @Override
        public long getLong(String chave, long padrao) {
            return padrao;
        }

        @Override
        public float getFloat(String chave, float padrao) {
            return padrao;
        }

        @Override
        public boolean getBoolean(String chave, boolean padrao) {
            Object v = valores.get(chave);
            return v == null ? padrao : (Boolean) v;
        }

        @Override
        public boolean contains(String chave) {
            return valores.containsKey(chave);
        }

        @Override
        public Editor edit() {
            return new Edicao();
        }

        @Override
        public void registerOnSharedPreferenceChangeListener(OnSharedPreferenceChangeListener ouvinte) {}

        @Override
        public void unregisterOnSharedPreferenceChangeListener(OnSharedPreferenceChangeListener ouvinte) {}

        final class Edicao implements Editor {

            private final Map<String, Object> mudancas = new HashMap<>();

            @Override
            public Editor putString(String chave, String valor) {
                mudancas.put(chave, valor);
                return this;
            }

            @Override
            public Editor putStringSet(String chave, Set<String> valor) {
                return this;
            }

            @Override
            public Editor putInt(String chave, int valor) {
                return this;
            }

            @Override
            public Editor putLong(String chave, long valor) {
                return this;
            }

            @Override
            public Editor putFloat(String chave, float valor) {
                return this;
            }

            @Override
            public Editor putBoolean(String chave, boolean valor) {
                mudancas.put(chave, valor);
                return this;
            }

            @Override
            public Editor remove(String chave) {
                mudancas.put(chave, null);
                return this;
            }

            @Override
            public Editor clear() {
                valores.clear();
                return this;
            }

            @Override
            public boolean commit() {
                valores.putAll(mudancas);
                return true;
            }

            @Override
            public void apply() {
                commit();
            }
        }
    }
}
