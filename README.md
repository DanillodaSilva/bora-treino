# Bora

[![CI](https://github.com/DanillodaSilva/bora-treino/actions/workflows/ci.yml/badge.svg)](https://github.com/DanillodaSilva/bora-treino/actions/workflows/ci.yml)

App Android de treino de academia com a **Capi**, uma capivara que cresce conforme você treina.

Importe a ficha do personal em PDF, registre cada série com carga e repetições, receba a sugestão de carga do próximo treino e acompanhe a evolução em gráficos. Funciona **offline**: os treinos ficam no celular e, com a conta, vão para a nuvem quando há internet.

## O que o app faz

- **Ficha por PDF:** lê o modelo do Bora (preenchido ou impresso), a sintaxe de texto (abaixo) ou um PDF livre, e sempre mostra uma revisão antes de salvar.
- **Fichas prontas:** 3 perguntas e o app sugere até 3 fichas, de 10. Dá para usar na hora ou editar antes.
- **Mandar ficha:** link, código ou QR que vale 30 dias, sem cargas e sem o nome de quem mandou. Quem recebe confere antes de salvar.
- **Semana que se ajusta:** faltou um treino? O app sugere um dia livre da mesma semana, e o calendário também muda o treino de dia. A ficha fica como está.
- **Como fazer:** a Capi mostra o movimento de 20 exercícios, com 3 dicas e o erro mais comum.
- **Treino do dia:** séries com carga e repetições, cronômetro de descanso, vibração ao marcar série e aviso de recorde.
- **Progressão de carga:** sugestão para o próximo treino a partir da última sessão e da faixa de repetições da ficha.
- **Meta de carga:** marca, por exemplo, 100 kg no supino. O app mostra quanto falta e, com treinos suficientes, uma estimativa de quando chega.
- **Exercício parado:** sem melhora há 4 semanas, o app oferece trocar o exercício, mudar as repetições ou fazer uma semana leve. Nada muda sem confirmação.
- **Compartilhar treino:** imagem de 1080 × 1920 com a Capi e os números do treino. Você escolhe o que aparece.
- **Calendário:** dias treinados, planejados e perdidos; registro de treino esquecido, presença ou cardio de até 30 dias atrás.
- **Corrigir treino:** muda data, hora, séries, cardio e notas de um treino concluído. Só grava no "Salvar".
- **Cardio:** tipo, distância, ritmo, recordes e gráficos. Dá para registrar só o cardio.
- **Descanso muscular:** mapa do corpo com uma estimativa do que já descansou. Informa e nunca bloqueia.
- **Retrospectiva:** até 11 telas com os números do ano e uma imagem para compartilhar.
- **Desafio entre dois:** de 1 a 4 semanas, cada um com a própria meta em dias treinados. Cumprir libera itens da dupla na Loja.
- **Combinar treino:** dia, hora e lugar com um amigo, com lembrete 1 hora antes. Se os dois treinarem, são 20 moedas para cada um.
- **Progresso:** 1RM estimado, volume, peso corporal com média de 7 dias, frequência semanal, mapa de constância e séries por grupo muscular.
- **Relatório para o treinador:** PDF da semana ou do mês com treinos, evolução, séries por músculo, faltas e trocas, peso e anotações. Você escolhe as partes e manda.
- **Fotos de evolução:** opcionais e guardadas só no celular, com comparação lado a lado ou deslizando. Ficam fora da nuvem, do backup e da galeria.
- **Capi:** 10 estágios de evolução por XP e 9 humores que reagem à sua rotina. O Perfil mostra todas as formas, com o XP que falta para cada uma.
- **Placas ou kg:** cada exercício pode ser anotado em placas, para máquinas sem o peso marcado. Com o peso da placa informado, ele entra no volume e no 1RM.
- **Peso do corpo:** barra fixa, flexão e parecidos contam o peso da última pesagem, com lastro ou ajuda.
- **Séries por tempo:** prancha e isometrias em segundos, com cronômetro na própria série.
- **Bi-set, tri-set e drop-set:** rodadas com um descanso só, e quedas de carga dentro da série.
- **Tô com pressa:** monta uma versão de 20, 30 ou 45 minutos do treino do dia, sem mudar a ficha.
- **Missões da semana:** 3 missões sorteadas toda segunda, com XP e moedas. A mesma conta recebe as mesmas missões em qualquer celular.
- **Semanas seguidas:** conta as semanas em que a meta foi batida. A cada 4, um escudo (até 2) salva a sequência numa semana difícil.
- **Medalhas:** 21 medalhas de treinos, constância, recordes, volume, missões e horários. Valem também para os treinos antigos.
- **Moedas e loja:** treino concluído, dias seguidos, meta da semana, cardio e missões dão moedas. Elas compram 16 itens para vestir a Capi, e outros 6 vêm com medalhas.
- **Cenários:** 8 fundos para a Capi, como praia, montanha e espaço. Os amigos veem o seu.
- **Temporadas:** Carnaval, São João, Halloween e Natal têm 2 itens cada, um para ganhar treinando e um para comprar. O que você pegou fica para sempre.
- **Cancelar treino:** um treino em andamento pode ser cancelado e apagado.
- **Registro rápido:** com um treino em andamento, acender a tela abre um popup por cima da tela de bloqueio para anotar a série sem desbloquear. Desbloqueando, ele some. O popup lembra o exercício escolhido e troca um exercício só no treino de hoje.
- **Conta e nuvem:** entra com Google ou e-mail e senha. Os treinos ficam no celular e são copiados para a nuvem, para não se perderem e aparecerem em outro celular.
- **Academias:** máquinas, polias e smith guardam uma carga para cada academia. Barra, halter e peso do corpo valem em todas. Trocar leva dois toques.
- **Trocar exercício:** troca um exercício do treino por um parecido, só nas séries que faltam, e opcionalmente também na ficha.
- **Descanso na tela de bloqueio:** o tempo de descanso aparece numa notificação com "+30 s" e "Pular", e o celular vibra no fim.
- **Widget:** mostra o treino de hoje, a sequência e a Capi na tela inicial, com o botão para começar.
- **Lembretes:** avisa nos dias da ficha, na hora escolhida.
- **Atualização:** o app avisa uma vez por dia quando há versão nova no site, baixa, confere o arquivo e abre o instalador. Nunca durante o treino.
- **Backup:** exporta e importa todos os dados em JSON.
- Tema claro, escuro ou do sistema.

## Tecnologia

React 19, TypeScript, Vite, Tailwind CSS 4, shadcn/ui, Motion, Dexie (IndexedDB), Zustand, React Hook Form + Zod, pdf-lib, pdfjs-dist, Recharts, Capacitor 8 e Supabase (login e banco). Testes com Vitest e Testing Library.

O sistema visual está em [`DESIGN.md`](DESIGN.md).

## Rodar no navegador

O navegador serve para desenvolver e testar; o produto é o APK.

```bash
npm install
npm run dev
```

Abra `http://localhost:5173`. Só em desenvolvimento, dá para carregar dados de demonstração com `?demo=treino`, `feito`, `descanso`, `andamento`, `nivel`, `formatos`, `perdeu`, `meses`, `meta`, `parado`, `atualizacao`, `academias`, `relatorio`, `fotos` ou `vazio`, e fixar o relógio com `?agora=2026-12-07T08:00`.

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
| `npm run site:config`  | Gera `site/config.js` a partir do `.env.local`          |
| `npm run site:apk`     | Copia o APK de release da versão atual para o site      |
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

   O script faz o build, roda `npx cap sync android`, compila com `gradlew.bat assembleDebug` e copia o resultado para **`apk/Bora-2.4.0-debug.apk`**.

3. Para conferir:

   ```bash
   aapt2 dump badging apk/Bora-2.4.0-debug.apk
   apksigner verify apk/Bora-2.4.0-debug.apk
   ```

### APK assinado como Dnap

O APK para usar no celular é o de release, assinado com a chave **Dnap** (CN=Dnap, OU=Dan App, O=Dnap, C=BR). A chave fica em `android/assinatura/` (`dnap.jks` e `dnap.properties` com a senha), fora do Git.

```bash
cd android && gradlew.bat assembleRelease && cd .. && node scripts/copiar-apk.mjs --release
```

Isso gera **`apk/Bora-2.4.0.apk`**. Sem a pasta `android/assinatura/`, o release sai sem assinatura.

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

## Conta e nuvem

O login e o banco são do [Supabase](https://supabase.com), no plano grátis.

1. Crie o `.env.local` na raiz (ignorado pelo Git) com `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` e `VITE_GOOGLE_WEB_CLIENT_ID`. Use a chave **publicável** (`sb_publishable_`). A chave secreta, a senha do banco e o secret do Google nunca entram no app.
2. Cole `supabase/esquema.sql` no SQL Editor do Supabase. Ele cria a tabela `registros`, as regras que só deixam cada conta ler e gravar as próprias linhas e a função `excluir_conta`. Pode rodar de novo.
   Depois cole `supabase/amigos.sql`, que cria a parte de Amigos e também pode rodar de novo. Sem ele, só a aba Amigos não funciona. Cole também `supabase/fichas.sql`, que cria os links de ficha; sem ele, só "Mandar ficha" e "Tenho um código" não funcionam. Por fim, cole `supabase/juntos.sql`, que cria os desafios e os treinos combinados; sem ele, o app só esconde essa parte.
3. Em Authentication → URL Configuration, coloque o endereço do site e as páginas `/excluir-conta` e `/redefinir-senha`.

Como a sincronização funciona:

- o celular é a fonte: tudo é gravado primeiro no Dexie, e cada alteração ganha uma marca de tempo;
- quando há internet, o app envia o que mudou e recebe o que mudou em outro celular;
- em conflito, vale a alteração mais nova. Exclusões viajam como marcas, para não ressuscitar nada;
- sair da conta apaga os dados do celular, mas mantém a conta e a nuvem.

No plano grátis, o Supabase pausa o projeto depois de 7 dias sem uso. O app continua funcionando no celular, mas a nuvem e o login de quem entra pela primeira vez param até alguém religar o projeto no painel.

## Notificações

- **Descanso:** com a permissão de notificações, o descanso aparece na tela de bloqueio com a contagem, "+30 s" e "Pular". O aviso de fim é preciso enquanto o treino está aberto, porque o serviço do treino fica rodando. Sem ele, o Android usa o `AlarmManager.setAndAllowWhileIdle`, que **pode atrasar alguns segundos** com o celular parado.
- **Lembretes:** agendados para os próximos 14 dias nos dias marcados, com `@capacitor/local-notifications`. São reagendados ao abrir o app, ao concluir um treino e ao mudar a ficha ou o lembrete. Não lembra num dia em que você já treinou.
- **Widget:** o app publica os dados da semana para o widget, que calcula o dia sozinho e funciona sem abrir o app. Ele se atualiza a cada 30 min para virar o dia.

## Site

O site fica em `site/`: HTML e CSS estáticos, com a página inicial, a política de privacidade, os termos, a exclusão de conta, a nova senha, o convite de amizade (`/amigo`) e o download do APK (`/baixar`). É publicado na Vercel como o projeto `bora-treino`.

```bash
npm run site:config
npm run site:apk
cd site
vercel
```

O `site:config` grava `site/config.js` com a URL e a chave publicável do Supabase, sem mostrar nada no terminal. O arquivo fica fora do Git.

## Missões, semanas e medalhas

Nada disso é gravado pronto: missões, semanas, medalhas e moedas são recalculadas a partir dos treinos. No perfil ficam só `missoesDesde` (a segunda-feira em que as missões começaram) e `medalhasVistas`.

- **Mudar os dias por semana:** a meta nova vale também para as semanas passadas. É uma simplificação: o app não guarda a meta que valia em cada semana.
- **Treino apagado:** a missão ou medalha que dependia dele volta a não cumprida, e o saldo da loja pode ficar negativo. Os itens comprados continuam.
- **Dois celulares:** ao sincronizar, vale o `missoesDesde` mais antigo, e as medalhas vistas dos dois são somadas.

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
