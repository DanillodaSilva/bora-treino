# Bora

[![CI](https://github.com/DanillodaSilva/bora-treino/actions/workflows/ci.yml/badge.svg)](https://github.com/DanillodaSilva/bora-treino/actions/workflows/ci.yml)

App Android de treino de academia com a **Capi**, uma capivara que cresce conforme você treina.

Importe a ficha do personal em PDF, registre cada série com carga e repetições, receba a sugestão de carga do próximo treino e acompanhe a evolução em gráficos. Tudo funciona **offline**: os dados ficam só no celular e o app não faz nenhuma chamada de rede.

## O que o app faz

- **Ficha por PDF:** lê o modelo do Bora (preenchido ou impresso), a sintaxe de texto (abaixo) ou um PDF livre, e sempre mostra uma revisão antes de salvar.
- **Treino do dia:** séries com carga e repetições, cronômetro de descanso, vibração ao marcar série e aviso de recorde.
- **Progressão de carga:** sugestão para o próximo treino a partir da última sessão e da faixa de repetições da ficha.
- **Calendário:** dias treinados, planejados e perdidos; marcação retroativa até 7 dias.
- **Progresso:** 1RM estimado, volume, peso corporal com média de 7 dias, frequência semanal, mapa de constância e séries por grupo muscular.
- **Capi:** 10 estágios de evolução por XP e 6 humores que reagem à sua rotina. O Perfil mostra todas as formas, com o XP que falta para cada uma.
- **Placas ou kg:** cada exercício pode ser anotado em placas, para máquinas sem o peso marcado. Com o peso da placa informado, ele entra no volume e no 1RM.
- **Moedas e loja:** treino concluído, dias seguidos, meta da semana e cardio dão moedas. Elas compram 12 itens para vestir a Capi.
- **Cancelar treino:** um treino em andamento pode ser cancelado e apagado.
- **Registro rápido pelo volume:** dois toques no volume + abrem um popup por cima de qualquer app (ou da tela de bloqueio) para anotar a série sem abrir o Bora.
- **Backup:** exporta e importa todos os dados em JSON.
- Tema claro, escuro ou do sistema.

## Tecnologia

React 19, TypeScript, Vite, Tailwind CSS 4, shadcn/ui, Motion, Dexie (IndexedDB), Zustand, React Hook Form + Zod, pdf-lib, pdfjs-dist, Recharts e Capacitor 8. Testes com Vitest e Testing Library.

O sistema visual está em [`DESIGN.md`](DESIGN.md).

## Rodar no navegador

O navegador serve para desenvolver e testar; o produto é o APK.

```bash
npm install
npm run dev
```

Abra `http://localhost:5173`. Só em desenvolvimento, dá para carregar dados de demonstração com `?demo=treino`, `feito`, `descanso`, `andamento`, `nivel` ou `vazio`, e fixar o relógio com `?agora=2026-12-07T08:00`.

| Script                 | O que faz                                               |
| ---------------------- | ------------------------------------------------------- |
| `npm run dev`          | Servidor de desenvolvimento                             |
| `npm test`             | Testes (Vitest)                                         |
| `npm run lint`         | ESLint                                                  |
| `npm run typecheck`    | Checagem de tipos                                       |
| `npm run build`        | Build de produção em `dist/`                            |
| `npm run format:check` | Prettier                                                |
| `npm run contraste`    | Confere o contraste dos tokens de cor                   |
| `npm run fixtures`     | Regera os PDFs de teste em `tests/fixtures`             |
| `npm run icones`       | Gera ícone e abertura do Android a partir de `assets/`  |
| `npm run apk`          | Build, sincroniza o Capacitor e gera o APK de depuração |

## Gerar o APK

Requisitos: Node 24, **JDK 21** e o Android SDK (plataforma 36 e build-tools).

1. Crie `android/local.properties` (ignorado pelo Git) apontando para o SDK:

   ```properties
   sdk.dir=C\:\\Users\\<você>\\AppData\\Local\\Android\\Sdk
   ```

2. Com o `JAVA_HOME` no JDK 21, rode:

   ```bash
   npm run apk
   ```

   O script faz o build, roda `npx cap sync android`, compila com `gradlew.bat assembleDebug` e copia o resultado para **`apk/Bora-1.2.0-debug.apk`**.

3. Para conferir:

   ```bash
   aapt2 dump badging apk/Bora-1.2.0-debug.apk
   apksigner verify apk/Bora-1.2.0-debug.apk
   ```

Para instalar, passe o APK para o celular e permita "instalar apps desconhecidos" para o app que vai abri-lo.

## Registro rápido pelo volume

Com a tela acesa, dois toques rápidos no **volume +** abrem um popup nativo já no exercício e na série certos do treino do dia, com peso e repetições sugeridos. Um toque e segurar continuam mudando o volume, e ligações não são interceptadas.

- **Ativar:** Perfil → "Registro rápido pelo volume" → Ativar, e siga o guia para ligar o serviço de acessibilidade **Bora — registro rápido**. No Android 13 ou mais novo, como o APK não vem da Play Store, pode aparecer "Configuração restrita": abra as informações do app, toque em ⋮ e em "Permitir configurações restritas".
- **Modos:** "Só com treino em andamento" (padrão) ou "O dia todo em dia de treino". No segundo, o primeiro "Salvar série" do popup cria o treino do dia.
- **Privacidade:** o serviço lê só a tecla de volume +. Não lê a tela, não lê o que você digita e não faz chamada de rede. As séries ficam numa fila no celular e entram no treino quando o Bora abre ou volta para a frente, sem duplicar.
- **Limitações:**
  - com a **tela apagada** o Android não entrega as teclas ao serviço: acenda a tela e dê os dois toques;
  - enquanto o recurso está ativo, o volume + **não funciona como disparador da câmera**;
  - um toque no volume + sobe o volume com cerca de 350 ms de atraso;
  - alguns fabricantes (Xiaomi, Samsung, Motorola) desligam serviços em segundo plano: tire o Bora da otimização de bateria.

## Onde ficam os arquivos no celular

Tudo o que o app salva vai para **Documentos/Bora** e, logo em seguida, abre o menu de compartilhar:

| Arquivo                       | De onde vem                                                                 |
| ----------------------------- | --------------------------------------------------------------------------- |
| `bora-modelo-ficha.pdf`       | Importar ficha → "Baixar modelo em branco" (ou Perfil → "Baixar modelo")    |
| `bora-exemplo-ficha.pdf`      | Importar ficha → "Baixar exemplo preenchido" (ou Perfil → "Baixar exemplo") |
| `bora-backup-AAAA-MM-DD.json` | Perfil → Backup → "Exportar backup"                                         |

Para restaurar, use Perfil → Backup → "Importar backup" e escolha o JSON. A importação substitui todos os dados atuais.

## Sintaxe da ficha em texto

Para escrever a ficha no Word ou no Google Docs e exportar em PDF:

```text
FICHA: Hipertrofia dezembro
INÍCIO: 01/12/2026
TREINO A: Peito, ombros e tríceps
DIAS: SEG, QUI
1. Supino reto com barra | 4 | 8-10 | 90 | 40 | descer controlando
2. Supino inclinado com halteres | 3 | 10-12 | 90 | 16
TREINO B: Costas e bíceps
DIAS: TER, SEX
1. Puxada frontal | 4 | 8-10 | 90 | 45
```

- Colunas da linha de exercício: `nome | séries | repetições | descanso | carga | observação`. Do descanso em diante é opcional.
- Maiúsculas, minúsculas e acentos não importam nas palavras-chave (`INICIO`, `Início`, `treino a:`).
- Descanso em segundos e carga em kg.

## Estrutura

```text
src/
  app/          rotas, providers e molas de animação
  components/   ui (shadcn), capi, graficos e shared
  db/           banco Dexie, consultas e repositórios
  dominio/      regras puras: datas, progressão, XP, humor, estatísticas
  importacao/   leitura dos PDFs, modelo e revisão
  nativo/       Capacitor: voltar, vibração, barra de status, teclado, arquivos, registro rápido
  pages/        telas
  store/        estado de interface (Zustand)
tests/          Vitest, com PDFs gerados em tests/fixtures
android/        projeto nativo do Capacitor (o registro rápido fica em app/src/main/java/app/bora/treino/registro)
assets/         fontes do ícone e da abertura
```
