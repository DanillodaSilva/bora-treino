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
- **Registro rápido:** com um treino em andamento, acender a tela abre um popup por cima da tela de bloqueio para anotar a série sem desbloquear. Desbloqueando, ele some.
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

   O script faz o build, roda `npx cap sync android`, compila com `gradlew.bat assembleDebug` e copia o resultado para **`apk/Bora-1.3.0-debug.apk`**.

3. Para conferir:

   ```bash
   aapt2 dump badging apk/Bora-1.3.0-debug.apk
   apksigner verify apk/Bora-1.3.0-debug.apk
   ```

### APK assinado como Dnap

O APK para usar no celular é o de release, assinado com a chave **Dnap** (CN=Dnap, OU=Dan App, O=Dnap, C=BR). A chave fica em `android/assinatura/` (`dnap.jks` e `dnap.properties` com a senha), fora do Git.

```bash
cd android && gradlew.bat assembleRelease && cd .. && node scripts/copiar-apk.mjs --release
```

Isso gera **`apk/Bora-1.3.0.apk`**. Sem a pasta `android/assinatura/`, o release sai sem assinatura.

- **Guarde uma cópia da pasta `android/assinatura/`** fora do computador. Sem ela, nenhuma versão nova consegue atualizar o app instalado, e é preciso desinstalar (o que apaga os dados).
- A mesma chave serve para assinar os outros apps.
- O APK Dnap não atualiza um Bora instalado com o APK `-debug`, que usa a chave de teste do Android. Na primeira vez: exporte o backup no Perfil, desinstale, instale o APK Dnap e importe o backup.

Para instalar, passe o APK para o celular e permita "instalar apps desconhecidos" para o app que vai abri-lo.

## Registro rápido

Com um treino em andamento, acender a tela do celular abre um popup nativo por cima da tela de bloqueio, já no exercício e na série certos, com o peso do último treino e as repetições sugeridas.

- **Quando aparece:** só com o celular bloqueado, só com treino em andamento e só se a última série salva foi há mais de 20 segundos. Nunca aparece por cima de outro app.
- **Para fazer outra coisa:** desbloqueie normalmente; o popup some sozinho.
- **Ativar:** Perfil → "Registro rápido" → Ativar → **Permitir**, e ligue a chave do Bora em "Sobrepor a outros apps". O Android só deixa um app abrir uma tela sozinho com essa permissão.
- **Como funciona:** enquanto o treino está aberto, um serviço do Bora espera a tela acender e abre o popup. Ele mostra um aviso discreto só na cortina ("Treino em andamento"), escondido da tela de bloqueio, e para sozinho ao concluir ou cancelar o treino ou ao virar o dia.
- **Privacidade:** sem serviço de acessibilidade e sem ler botões ou a tela. As séries ficam numa fila no celular e entram no treino quando o Bora abre, sem duplicar.
- **Histórico:** até a 1.2.0 o registro era por dois toques no volume +, com um serviço de acessibilidade, que saiu porque bancos e o Play Protect bloqueiam apps de fora da loja que usam essa permissão. A 1.2.1 e a 1.2.2 usavam um cartão nas notificações, e a 1.2.3 usava dois toques no botão de ligar, que na Samsung só abre o app depois do desbloqueio. A 1.3.0 troca tudo isso por acender a tela.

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
