# Bora — Sistema visual

Direção: **moderno, amigável e energético, sem virar desenho infantil.** Fundo neutro, cartões arredondados, números grandes e legíveis. A Capi traz a personalidade; o laranja traz a energia. Claro e escuro, seguindo o sistema por padrão.

Referência de hierarquia (não de marca): interfaces premium que deixam o conteúdo falar. Uma cor de ação só, superfícies quietas, bordas finas, títulos com tracking levemente negativo, muito ar em volta dos números importantes.

Fonte única da verdade: [`src/styles/index.css`](src/styles/index.css) (tokens) e [`src/app/movimento.ts`](src/app/movimento.ts) (molas). Componentes nunca usam hex direto: sempre um token.

---

## 1. Cores em três camadas

```
Primitiva (--p-*)  →  Semântica (--primary, --card…)  →  Componente (--xp-barra, --dia-*, --capi-*)
```

### 1.1 Primitivas

| Família          | Valores                                                                                                                                                                                    |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `--p-laranja-*`  | 50 `#FFF4ED` · 100 `#FFE6D5` · 300 `#FDAC74` · 400 `#FB8A3C` · 500 `#F97316` · 600 `#EA580C` · 700 `#C2410C` · 900 `#7C2D12`                                                               |
| `--p-zinco-*`    | 0 `#FFFFFF` · 50 `#FAFAFA` · 100 `#F4F4F5` · 200 `#E4E4E7` · 400 `#A1A1AA` · 450 `#8A8A93` · 500 `#6B6B76` · 600 `#52525B` · 800 `#2A2A33` · 850 `#202027` · 900 `#17171C` · 950 `#0E0E11` |
| `--p-verde-*`    | 400 `#4ADE80` · 700 `#15803D`                                                                                                                                                              |
| `--p-ouro-*`     | 400 `#FACC15` · 700 `#A16207`                                                                                                                                                              |
| `--p-azul-*`     | 400 `#38BDF8` · 500 `#0EA5E9` · 700 `#0369A1`                                                                                                                                              |
| `--p-vermelho-*` | 400 `#F87171` · 700 `#B91C1C`                                                                                                                                                              |

### 1.2 Semânticas

| Token                  | Claro        | Escuro       | Uso                                      |
| ---------------------- | ------------ | ------------ | ---------------------------------------- |
| `--background`         | zinco-50     | zinco-950    | Fundo das telas                          |
| `--card`               | zinco-0      | zinco-900    | Cartões                                  |
| `--card-2`             | zinco-100    | zinco-850    | Campos, trilhos, cartão dentro de cartão |
| `--foreground`         | `#18181B`    | zinco-100    | Texto                                    |
| `--muted-foreground`   | zinco-600    | zinco-400    | Texto secundário                         |
| `--border`             | zinco-200    | zinco-800    | Divisórias                               |
| `--input`              | zinco-450    | zinco-500    | Borda de campo                           |
| `--primary`            | laranja-500  | laranja-500  | Botão principal                          |
| `--primary-foreground` | `#1C0A00`    | `#1C0A00`    | Texto sobre o laranja                    |
| `--accent-text`        | laranja-700  | laranja-400  | Texto e ícone de destaque                |
| `--ring`               | laranja-600  | laranja-400  | Foco                                     |
| `--sucesso`            | verde-700    | verde-400    | Treino feito, série marcada              |
| `--recorde`            | ouro-700     | ouro-400     | Recorde                                  |
| `--info`               | azul-700     | azul-400     | Informação                               |
| `--grafico-1`          | laranja-700  | laranja-600  | 1ª série dos gráficos                    |
| `--grafico-2`          | azul-700     | azul-500     | 2ª série dos gráficos                    |
| `--perigo`             | vermelho-700 | vermelho-400 | Apagar, erros                            |

### 1.3 Componentes

| Token                                                                                                         | Valor                                                                 |
| ------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| `--xp-trilho` / `--xp-barra`                                                                                  | `--card-2` / gradiente laranja-400 → laranja-500                      |
| `--dia-feito` · `--dia-planejado` · `--dia-perdido` · `--dia-descanso`                                        | laranja-500 · zinco-450/500 · zinco-450/500 tracejado · zinco-400/600 |
| `--capi-pelo` `#A8754E` · `--capi-pelo-escuro` `#7A5236` · `--capi-barriga` `#C99A72`                         | Corpo                                                                 |
| `--capi-focinho` `#5E3E2A` · `--capi-nariz` `#3B2619` · `--capi-olho` `#1A1210` · `--capi-bochecha` `#F2A08B` | Rosto                                                                 |
| `--capi-acessorio` (laranja-500) · `--capi-ouro` (ouro-400)                                                   | Acessórios                                                            |

### 1.4 Contraste

Conferido por `npm run contraste` (lê o CSS; sai com código 1 se falhar). Mínimos: **4,5:1** para texto e **3:1** para bordas de campo e ícones.

| Par                               | Alvo |
| --------------------------------- | ---- |
| texto escuro sobre laranja-500    | 6,86 |
| escuro: muted sobre card          | 6,97 |
| claro: laranja-700 sobre card     | 5,18 |
| claro: sucesso sobre card         | 5,02 |
| claro: recorde sobre card         | 4,92 |
| claro: borda de campo sobre card  | 3,42 |
| escuro: borda de campo sobre card | ≥ 3  |
| escuro: laranja-400 sobre fundo   | 8,08 |

---

## 2. Tipografia

**Plus Jakarta Sans Variable**, auto-hospedada (`@fontsource-variable`), importada uma vez no `main.tsx`. Números sempre com `tabular-nums` (classe `tabular`).

| Classe         | Tamanho / altura     | Peso | Tracking | Uso                         |
| -------------- | -------------------- | ---- | -------- | --------------------------- |
| `text-display` | 2.5rem / 2.75rem     | 800  | −0,02em  | XP ganho, números do resumo |
| `text-title`   | 1.5rem / 2rem        | 700  | −0,015em | Título das telas            |
| `text-heading` | 1.0625rem / 1.5rem   | 700  | −0,01em  | Título de cartão            |
| `text-body`    | 0.9375rem / 1.375rem | 400  | 0        | Corpo                       |
| `text-label`   | 0.8125rem / 1.125rem | 600  | 0        | Rótulos                     |
| `text-micro`   | 0.6875rem / 1rem     | 600  | 0        | Navegação e chips           |

Campos de texto usam 1rem para o WebView não dar zoom ao focar.

## 3. Espaço e forma

- Base de **4 px**. Margem lateral **16 px**, **12 px** entre cartões, **16 px** de respiro dentro do cartão.
- Raios: cartão `rounded-card` 20 px · botão `rounded-botao` 14 px · campo `rounded-campo` 12 px · chip e pílula `rounded-full`.
- Toque: área mínima de **48 px**. Steppers com botões de 48 × 48.
- Elevação: claro `0 1px 3px rgb(0 0 0 / 0.06)`; escuro sem sombra, com borda de 1 px (`cartao`).
- Barra de status do Android acompanha `--background`.
- Telas usam `100dvh` e respeitam a área segura (`area-segura`).

### Estados de componente

| Propriedade      | Padrão                                   | Pressionado         | Foco               | Desabilitado  |
| ---------------- | ---------------------------------------- | ------------------- | ------------------ | ------------- |
| Botão principal  | `bg-primary` + `text-primary-foreground` | `scale 0.97` (mola) | anel `--ring` 2 px | opacidade 50% |
| Botão secundário | `bg-card-2` + `text-foreground`          | `scale 0.97`        | anel `--ring`      | opacidade 50% |
| Cartão tocável   | `cartao`                                 | `scale 0.98`        | anel `--ring`      | —             |
| Série marcada    | linha com tinta `--sucesso` 10%          | —                   | —                  | —             |
| Chip de dia      | contorno `--dia-*`                       | `scale 0.97`        | anel               | —             |

---

## 4. Movimento

| Token          | Valor                                             | Uso                    |
| -------------- | ------------------------------------------------- | ---------------------- |
| `mola`         | `{ type: 'spring', stiffness: 420, damping: 32 }` | Toques, chips, check   |
| `molaSuave`    | `{ type: 'spring', stiffness: 260, damping: 26 }` | Folhas, cartões, Capi  |
| `--dur-rapida` | 150 ms                                            | Hover e press          |
| `--dur-base`   | 240 ms                                            | Telas e diálogos       |
| `--dur-lenta`  | 400 ms                                            | Gráficos e barra de XP |
| `--ease-saida` | `cubic-bezier(0.22, 1, 0.36, 1)`                  | Entradas               |

Regras: só `transform` e `opacity` (exceções: `stroke-dashoffset` do anel e do check, `pathLength` do Motion); tudo interrompível; com `useReducedMotion()` deslocamentos e escalas viram fade de 150 ms, sem partículas, Capi parada piscando; nada pisca mais de 3 vezes por segundo.

| #   | Animação         | Como                                                                         |
| --- | ---------------- | ---------------------------------------------------------------------------- |
| 1   | Troca de aba     | Fade + 8 px; pílula ativa desliza com `layoutId` (`mola`)                    |
| 2   | Telas empilhadas | Entram da direita (`x: 24 → 0` + fade, 240 ms)                               |
| 3   | Listas           | Cascata de 40 ms nos 8 primeiros itens, só na primeira montagem              |
| 4   | Toque            | Botões `scale 0.97`; cartões `scale 0.98`                                    |
| 5   | Check da série   | Círculo enche, check desenha (`pathLength`, 200 ms), linha ganha tinta verde |
| 6   | Steppers         | Número desliza `y: ±8` com `AnimatePresence`                                 |
| 7   | Descanso         | Pílula sobe (`molaSuave`), anel por `stroke-dashoffset`, pulso 1 → 1,06 → 1  |
| 8   | Recorde          | Selo `scale 0.6 → 1` + 12 partículas douradas (600 ms)                       |
| 9   | Resumo           | Números contam (500 ms), "+XP" sobe 12 px, barra enche por `scaleX`          |
| 10  | Subida de nível  | Fundo escurece, raios giram (8 s), Capi antiga encolhe e a nova cresce       |
| 11  | Folhas           | Sobem com `molaSuave`; fecham passando de 30% ou > 500 px/s; 1:1 com o dedo  |
| 12  | Calendário       | Arrastar com encaixe; mês novo entra do lado certo                           |
| 13  | Deslizar série   | Segue o dedo; passou de 40% revela "Apagar"; antes disso volta com mola      |
| 14  | Gráficos         | Linha desenha na primeira exibição (600 ms)                                  |
| 15  | Abertura         | Passos deslizam conforme a direção; barra enche com mola                     |
| 16  | Reordenar        | `Reorder` com item levantado (sombra + `scale 1.02`)                         |

---

## 5. Gráficos

Recharts 3, envolvido em `src/components/graficos` (`Linha`, `Barras`, `Mini`, `MapaConstancia`) com o tema em `tema.ts`. Nenhum gráfico escolhe cor sozinho.

- **Cores por função:** série principal `--grafico-1`, secundária `--grafico-2`. O par foi conferido para daltonismo e contraste contra `--card` nos dois temas (validador da skill `dataviz`). Status (`--sucesso`, `--recorde`) nunca vira série.
- **Um eixo só.** Medidas de escala diferente vão em gráficos separados (1RM e carga dividem o mesmo eixo em kg; volume tem gráfico próprio).
- **Marcas finas:** linha de 2 px, pontos de 8 px com anel de 2 px da superfície, barras com ponta arredondada de 4 px e 2 px de folga.
- **Grade e eixos recessivos:** `--border` e texto `--muted-foreground` em 11 px; marcas do eixo em passos limpos (`marcasLimpas`: 1, 2, 2,5, 5 × 10ⁿ).
- **Meta** tracejada em `--muted-foreground`, rótulo dentro do gráfico, embaixo à esquerda.
- **Legenda** sempre que houver 2 séries ou mais; dica ao tocar em cada ponto ou barra; tabela oculta (`TabelaOculta`) para leitor de tela.
- **Sparkline** (`Mini`): SVG puro, sem eixo, último ponto marcado; aparece na lista de exercícios.
- **Mapa de constância:** 16 semanas × 7 dias; treinou `--dia-feito`, não feito tracejado, descanso `--card-2`. Dias antes do cadastro contam como descanso.
- Desenho da linha só na primeira exibição (600 ms); com movimento reduzido, aparece pronta.

---

## 6. A Capi

Personagem original em SVG (`viewBox 0 0 200 200`): capivara de corpo em barril, focinho largo e quadrado, orelhinhas redondas, olhos pequenos e brilhantes com reflexo, bochechas rosadas, patinhas curtas. Partes em `<g>` separados: corpo, cabeça, orelhas, olhos, pálpebras, focinho, boca, braço esquerdo, braço direito, pernas, acessórios.

| #   | Estágio   | XP   | Visual somado                          |
| --- | --------- | ---- | -------------------------------------- |
| 0   | Filhote   | 0    | Pequena e redondinha, sem acessórios   |
| 1   | Iniciante | 30   | Halterzinho                            |
| 2   | Animada   | 80   | Faixa laranja na testa                 |
| 3   | Em forma  | 160  | Braços maiores, postura mais reta      |
| 4   | Definida  | 280  | Munhequeiras e linhas nos braços       |
| 5   | Forte     | 450  | Regata laranja e gomos na barriga      |
| 6   | Atleta    | 700  | Cinto com fivela dourada               |
| 7   | Fera      | 1000 | Ombros largos e tênis                  |
| 8   | Lenda     | 1400 | Medalha de ouro                        |
| 9   | Titã      | 2000 | Aura dourada suave e detalhes dourados |

Braços escalam de 1,0 (estágio 0) a 1,6 (estágio 9); ombros alargam a partir do 3; gomos a partir do 5.

| Humor         | Visual                                         |
| ------------- | ---------------------------------------------- |
| `feliz`       | Sorriso, respira                               |
| `orgulhosa`   | Pose de flexão com brilhinho                   |
| `descanso`    | Olhos semicerrados, garrafinha de água         |
| `saudade`     | Orelhas caídas, gota de suor, olhar para baixo |
| `dormindo`    | Olhos fechados e "z" flutuando                 |
| `comemorando` | Pulinho, braços para cima                      |

Vida: respiração `scaleY 1 → 1,02` em 3 s (só visível na tela), piscar a cada 3–6 s. São os únicos movimentos que se repetem sem parar: pulinho, brilhos, aceno e "z" tocam 3 vezes e param numa pose visível. Toque = flexão de 400 ms + fala nova, segurar 600 ms = corações e "Valeu! 💪". Tamanhos: 160 (Hoje), 96 (cartões e galeria), 240 (subida de nível), 120 (abertura); legível a 48 px.

### Humores novos

| Humor      | Quando                                                    | Visual                                                                            |
| ---------- | --------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `recorde`  | treino com recorde que acabou agora                       | Halter acima da cabeça, olhos sorrindo em arco e uma explosão de confete, uma vez |
| `voltou`   | treino depois de 5 dias parada, com dia planejado no meio | As pálpebras abrem em 0,5 s e o balão diz "Você voltou!"                          |
| `embalada` | 3 semanas seguidas ou mais, em dia de treino              | Sobrancelhas firmes e aura laranja-500 que acende em 0,8 s e para em 20%          |

A entrada de cada humor toca uma vez por dia (`exibicoesHumor`). Com movimento reduzido, aparece direto o estado final.

### Itens de medalha

A loja tem 16 itens à venda (50 a 400 moedas), 8 de temporada, 8 cenários, 3 itens da dupla (ver "Itens da dupla") e 6 roupas exclusivas de medalha, sem preço:

| Item            | Encaixe | Medalha                  |
| --------------- | ------- | ------------------------ |
| Medalha de ouro | pescoço | 100 treinos              |
| Faixa de campeã | corpo   | Três meses firme         |
| Capacete viking | cabeça  | 50 recordes              |
| Halter de ouro  | mão     | Dez toneladas            |
| Capa de herói   | costas  | Quatro semanas perfeitas |
| Óculos neon     | rosto   | Capi Titã                |

Bloqueado: a Capi em silhueta e "Conquiste: <medalha>", e o toque abre a medalha. Liberado: "Usar". Todo item novo é conferido nos estágios 1, 5 e 10, e usa só as cores de `itens.tsx`.

### Ícone e abertura do Android

- `assets/icon.svg`: só o rosto da Capi no estágio 2 sobre laranja-500, recortado do mesmo SVG do app. A faixa da testa vira **branca** no ícone porque a laranja some sobre o fundo laranja.
- `assets/icon.png` (1024 px) e `assets/splash.png` (2732 px, Capi inteira sobre zinco-950) são capturas de uma página local; `splash-dark.png` é a mesma imagem, porque a abertura já é escura.
- `npm run icones` gera os recursos em `android/app/src/main/res` (ícone adaptativo com fundo laranja-500).

---

## 7. Padrões das telas

- **Navegação inferior** com 4 abas (Hoje, Calendário, Progresso, Perfil), fundo `--card` translúcido com desfoque, pílula ativa em `--primary` 12%, ícones do `lucide-react`. Some com o teclado aberto.
- **Telas empilhadas** sem navegação inferior: barra superior com "voltar" (48 px) e título `text-title`.
- **Cabeçalho de tela**: saudação em `text-title`, data em `text-label` `--muted-foreground`.
- **Cartão de destaque** (Capi, treino de hoje): `cartao`, 16 px de respiro, título `text-heading`, ação principal em botão cheio de 52 px de altura.
- **Estado de sucesso**: cartão com tinta `--sucesso` 10% e ícone de check em `--sucesso`.
- **Números**: sempre `tabular`; o número grande em `text-display` ou `text-title`, a unidade em `text-label` `--muted-foreground`.
- **Listas**: linhas de 56 px, divisórias `--border` de 1 px, cascata só na primeira montagem.
- **Folhas (bottom sheets)**: raio de 20 px no topo, alça de 36 × 4 px, fundo escurecido a 40%. As que aparecem em mais de uma tela são compartilhadas: `FolhaDia` (Hoje e Calendário) e `FolhaPesagem` (Hoje, Corpo e Progresso).
- **Voltar do Android**: fecha a folha ou o diálogo aberto; depois volta a rota; nas abas raiz, minimiza o app. No treino em andamento, pergunta antes de sair.
- **Ações destrutivas**: diálogo com o botão em `--perigo`; apagar tudo pede para digitar APAGAR; apagar um item mostra "Desfazer" no aviso.
- **Textos**: curtos, diretos, amigáveis, em segunda pessoa, em pt-BR.

---

## Registro rápido

Popup nativo do Android (Java + XML) para salvar uma série sem abrir o app. Não lê o CSS: usa os hex abaixo, iguais aos tokens. Fonte Roboto do sistema, números com `tnum`. Mock em `shots/popup-mock.html`.

| Papel                              | Claro                 | Escuro                  | Token do app           |
| ---------------------------------- | --------------------- | ----------------------- | ---------------------- |
| Fundo atrás do cartão              | preto 50%             | preto 50%               | —                      |
| Cartão                             | `#FFFFFF`             | `#17171C`               | `--card`               |
| Botões − / +, "Série extra", campo | `#F4F4F5`             | `#202027`               | `--card-2`             |
| Texto                              | `#18181B`             | `#F4F4F5`               | `--foreground`         |
| Secundário                         | `#52525B`             | `#A1A1AA`               | `--muted-foreground`   |
| Botão principal                    | `#F97316`             | `#F97316`               | `--primary`            |
| Texto sobre o laranja              | `#1C0A00`             | `#1C0A00`               | `--primary-foreground` |
| Exercício atual (fundo / nome)     | `#FFF4ED` / `#C2410C` | laranja 12% / `#FB8A3C` | `--accent-text`        |
| "4/4 ✓" e check salvo              | `#15803D`             | `#4ADE80`               | `--sucesso`            |
| Borda do campo                     | `#8A8A93`             | `#6B6B76`               | `--input`              |

Contraste conferido: menor par de texto é o nome atual no claro (4,79:1); bordas de campo ≥ 3:1.

**Medidas.** Cartão preso embaixo, largura total, cantos superiores **24 dp**, respiro **16 dp** nas laterais e **16 dp + barra de gestos** embaixo, altura máxima = tela − 48 dp. De cima para baixo:

1. Linha de **48 dp**: "Treino A · Peito, ombros e tríceps" (13 sp, 600, secundário) + ícone "Abrir o Bora" (24 dp, alvo 48 × 48).
2. Seletor tocável (mín. **56 dp**): nome 20 sp negrito + ▾ (chevron 20 dp); "Série 2 de 3" 14 sp secundário. Nome longo quebra em 2 linhas, nunca corta.
3. "Última: 57,5 kg × 10, 10, 10, 10" 14 sp secundário, 8 dp abaixo; some se não houver.
4. Peso e 5. Repetições: rótulo 13 sp secundário centrado; botões **56 × 56 dp**, raio 14 dp; número **40 sp** negrito, unidade 16 sp secundário; 16 dp entre os dois.
5. "Salvar série": largura total, **56 dp**, raio **14 dp**, laranja, 16 sp 700, 24 dp acima.
6. "Pular série" (texto) e "Cancelar" (secundário): botões de texto 15 sp 600, alvo 48 dp, nas pontas.

**Estados.**

| Estado                | Conteúdo do cartão                                                                                                                                                                                                                                                                                                                              |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Normal                | Como acima (ex.: Supino inclinado com halteres, Série 2 de 3, 16 kg × 12).                                                                                                                                                                                                                                                                      |
| Lista de exercícios   | Substitui o conteúdo: "Voltar" (48 dp) com divisória; rola por dentro. "Treino de hoje" em linhas de 56 dp com "4/4 ✓" ou "1/3"; atual com fundo de destaque e nome em negrito. "Outros treinos da ficha": grupos B e C recolhidos (letra em quadro 32 dp, "5 exercícios", chevron). "Outro exercício": campo 48 dp, raio 12 dp + botão "Usar". |
| Salvo                 | Linha do treino + "Série 2 salva ✓" (20 sp, check em círculo de 28 dp) + "Próxima: Supino inclinado com halteres · série 3" (14 sp secundário).                                                                                                                                                                                                 |
| Treino completo       | Linha do treino + selo de troféu 48 dp + "Treino completo!" (20 sp) + "Abra o Bora para concluir." + "Abrir o Bora" (principal) e "Série extra" (secundário, 56 dp).                                                                                                                                                                            |
| Retrato desatualizado | Sem linha do treino: selo de atualizar 48 dp + "Abra o Bora para atualizar o treino de hoje." (16 sp) + "Abrir o Bora" (principal).                                                                                                                                                                                                             |

**Movimento.** Entrada: cartão sobe **48 dp** + opacidade em **240 ms** com desaceleração; fundo escurece em **200 ms**. Saída: cartão desce pelo mesmo caminho em **180 ms**, mesma curva (nunca aceleração na UI). Check do salvo: escala **0,6 → 1** + opacidade em **200 ms**. Com "Remover animações" do sistema (`ANIMATOR_DURATION_SCALE = 0`), o popup nativo abre e fecha sem animação; no mock, com `prefers-reduced-motion`, tudo vira fade de 150 ms.

**Abertura ao acender a tela (1.3.0).** Com treino em andamento, o serviço `TreinoAtivoService` (primeiro plano, aviso de importância mínima escondido da tela de bloqueio) abre o popup acima quando a tela acende com o celular bloqueado, se a última série salva tem mais de 20 s. O popup fecha sem animação quando o usuário desbloqueia (`ACTION_USER_PRESENT`). Precisa da permissão "Sobrepor a outros apps". Sem notificação visível na tela de bloqueio e sem serviço de acessibilidade.

**No app (web).** Cartão "Registro rápido" no Perfil: switch "Ativar" numa linha inteira de 48 dp. Ligado e sem a permissão, aparece um bloco `--card-2` "Falta uma permissão" com uma frase e o botão principal "Permitir" (abre a tela de sobreposição do Android); com a permissão, uma linha de status com ícone `--sucesso` e "Pronto. Acenda a tela durante o treino." "Testar o popup" em botão secundário. O texto de privacidade fica sempre visível em `text-label` secundário. Na Sessão, a dica fica num `cartao` abaixo do topo, com saída por opacidade + 8 px em 200 ms; o selo "pelo popup" usa `--card-2` e texto secundário, entra como o selo de recorde e some em 3 s.

---

## Entrada e conta

Telas sem navegação inferior, `TelaEntrada` (largura máxima 512 px, respiro de 16 px e margem da barra de gestos). As que têm volta usam a barra empilhada de 48 px.

- **Entrar (`/entrar`):** a Capi da conta em 200 px no centro, `text-display` "Bora treinar?" e uma linha em `--muted-foreground`. Embaixo, três ações de 52 px em coluna: "Entrar com Google", "Entrar com e-mail" (secundário) e "Criar conta" (fantasma, `--accent-text`), e dois links de 48 px, "Privacidade" e "Termos".
- **Botão do Google:** segue a marca do Google. Fundo `#FFFFFF`, borda `#747775` (`#8E918F` no escuro), texto `#1F1F1F` em Roboto 500 e o "G" colorido de 20 px. Não muda de cor com o tema do Bora.
- **Formulários (`/entrar/email`, `/criar-conta`, `/esqueci-senha`):** rótulo `text-label` acima do campo de 48 px com raio `--radius-campo`, erro em `--perigo` embaixo com `role="alert"`. A senha tem um botão de olho de 48 × 48 dentro do campo. O botão principal fica no fim da tela, com carregando no lugar do ícone.
- **Primeiro acesso:** uma folha decide o que fazer com os treinos que já estão no celular. "Trazendo seus treinos…", "Levar seus treinos para a conta?" (com "Levar meus treinos" e "Cancelar"), "Sem internet" e "Outra conta". A folha não fecha tocando fora enquanto a escolha está pendente.
- **Conta no Perfil:** o primeiro cartão. Foto ou inicial em 48 px, nome em `text-heading` e e-mail em `text-label`. Abaixo, a linha de status da nuvem com ícone:

| Status        | Texto                                   | Ícone e cor                                      |
| ------------- | --------------------------------------- | ------------------------------------------------ |
| Salvo         | "Tudo salvo na nuvem · há 2 min"        | círculo com check, `--sucesso`                   |
| Esperando     | "3 alterações esperando"                | nuvem com seta, `--aviso`                        |
| Sem internet  | "Sem internet · 3 alterações esperando" | wi-fi riscado, `--aviso`                         |
| Sincronizando | "Sincronizando…"                        | carregando girando, `--muted-foreground`         |
| Erro          | "Erro ao salvar na nuvem"               | alerta, `--perigo`, com o botão "Tentar de novo" |

Depois vêm "Sincronizar agora", "Sair da conta" e "Excluir conta" (em `--perigo`). Com alterações esperando, "Sair da conta" pergunta antes e avisa que elas se perdem ("Ficar" ou "Sair mesmo assim").

- **Excluir conta:** tela empilhada com um bloco `--perigo` 8% que lista o que é apagado, o campo "Digite EXCLUIR para confirmar" e o botão destrutivo no fim. Contas de e-mail pedem a senha também.
- **Movimento:** a Capi da tela Entrar cai e quica uma vez (`y` −60 → 0 → −14 → 0 em 900 ms). Com "Remover animações", só aparece em 150 ms.

## Missões

Cartão "Missões da semana" no Hoje, com 3 linhas de ícone (40 px, `--card-2`), texto em `text-body` 600, placar em `text-label` `tabular` e barra de 6 px.

- **Em progresso:** ícone `--accent-text`, barra `--primary`, placar "2/3".
- **Cumprida:** ícone de check e barra em `--sucesso`, texto riscado e "+20".
- **Rodapé:** "Faltam 3 dias · Todas: +30 moedas", "Último dia" ou "Todas cumpridas · +30 moedas".
- **Entrada:** cascata de 40 ms entre as linhas, só na primeira vez em cada semana.
- **Aviso:** "Missão cumprida: …" com "+15 XP · +20 moedas" e uma Capi pequena, uma vez por missão.

## Semanas seguidas

- **Chip no Hoje:** pílula `--card-2` de 48 px numa linha própria abaixo da Capi, com a chama em `--accent-text` e os escudos guardados em `--info`.
- **Folha:** 12 quadrados das últimas semanas. Meta batida em `--primary`, escudo em `--info` a 15% com o ícone, não bateu em `--xp-trilho` e a atual com borda tracejada. A legenda repete os três estados em texto, para a cor não ser o único sinal.
- **Regra:** cada 4 semanas batidas dão um escudo, até 2. A mesma contagem vale no Calendário, no Progresso e no widget.

## Medalhas

Medalha em SVG de 64 × 64: fita azul e vermelha, disco na cor do nível, borda do mesmo tom 38% mais escuro e estrela branca.

| Nível  | Cor       |
| ------ | --------- |
| Bronze | `#B87333` |
| Prata  | `#9CA3AF` |
| Ouro   | `#EAB308` |

As cores de nível só pintam o desenho; nome, data e placar usam as cores de texto do tema.

- **Bloqueada:** disco em `--xp-trilho` com um cadeado.
- **Tela `/medalhas`:** grade de 3 colunas por grupo, com a data ou o placar. O toque abre a folha com a condição, a barra e o item que ela libera.
- **Modal "Medalha nova!":** a medalha gira uma volta no eixo Y em 700 ms, com brilho na cor do nível. Com 3 ou mais de uma vez, um modal só: "Você já tinha N medalhas!".

## Peso do corpo

Exercício feito com o próprio peso. A carga é o corpo vezes a parte do movimento, mais o lastro ou menos a ajuda.

- **Como se escreve:** "Corpo", "Corpo +10 kg" ou "Corpo −20 kg", sempre com o sinal tipográfico. O leitor de tela fala "peso do corpo menos 20 quilos".
- **Campo:** "Lastro ou ajuda (kg)", de −150 a +150. O teclado do celular aceita o sinal de menos.
- **Sem pesagem:** a série aparece como "Corpo × 8", fica fora do volume e a folha pede o peso.
- **Folha "Como registrar":** um controle segmentado para repetições ou tempo e outro para "Quilos", "Placas" ou "Peso do corpo". A diferença nas séries antigas aparece antes de salvar, e nada antigo muda com a caixa desmarcada.
- **Gráfico:** repetições da melhor série, com o lastro ao lado da data. Sem 1RM.

## Séries por tempo

- **Como se escreve:** "45 s" até 59 segundos e "1:15" a partir de 1 minuto. Faixas: "30 a 45 s".
- **Cronômetro:** anel de 160 px com traço de 10 px, trilho em `--border`, progresso em `--primary`. O número fica em `text-display tabular`, com "Alvo: 45 s" embaixo.
- **Preparo:** 3, 2, 1 em `--accent-text`, com uma vibração em cada número. "Parar" só libera depois.
- **No alvo:** o anel e a legenda vão para `--sucesso`, entra o ícone de check e o celular vibra. O tempo continua subindo até 10 minutos.
- **Leitor de tela:** fala o alvo e o resultado, nunca cada segundo.
- **Movimento reduzido:** o anel muda sem transição e os números do preparo não crescem.
- **Gráfico:** segundos da melhor série. Sem volume e sem 1RM.

## Bi-set e drop-set

- **Bi-set e tri-set:** um cartão só, com o ícone de elo e o nome dos exercícios. Dentro, "Rodada 1", "Rodada 2", cada uma com as séries na ordem de execução.
- **Na ficha e no editor:** barra de 4 px em `--primary` à esquerda, com o rótulo "Bi-set" ou "Tri-set" em `--accent-text`. O rótulo garante que a cor não seja o único sinal.
- **Separar:** tirar um exercício do meio mostra "Bi-set separado".
- **Descanso:** só no fim da rodada, com o maior descanso do conjunto.
- **Drop-set:** as quedas moram dentro da série. Fechada, a linha mostra "60 kg × 10 → 47,5 × 8". Aberta, cada queda tem carga, repetições e um × de 48 px. No máximo 3.
- **Exercício longo:** cargas e repetições que não cabem em 360 px quebram para a linha de baixo, nunca somem.

## Tô com pressa

- **Onde:** botão secundário embaixo de "Começar treino", só quando o treino passa de 20 minutos.
- **Folha "Quanto tempo você tem?":** três opções de 56 px, 20, 30 e 45 min. A que já cabe fica com a borda tracejada, desligada e com "já cabe".
- **Lista:** o que muda aparece em `--accent-text` com seta ("4 → 2 séries"); o que sai diz "fica de fora" em `--muted-foreground`.
- **Rodapé:** "Cerca de 29 min. A sua ficha não muda.", atualizado para o leitor de tela quando a opção muda.

## Trocar exercício

Na Sessão, o menu "…" de cada exercício tem "Trocar exercício", que abre uma folha:

- "Parecidos" e "Mesmo músculo", em linhas de 56 px com o nome em `text-body` e "Última vez: 30 kg × 10" em `text-label` secundário quando há histórico;
- "Outro nome": campo de 48 px e botão "Usar";
- a caixa "Trocar também na ficha", desmarcada.

Ao trocar, o nome ganha o selo "trocado" (pílula `--muted`, `text-micro` 500, texto secundário), e um aviso traz "Desfazer" por 5 s. Só as séries que ainda não foram feitas mudam.

## Notificações

Todas usam o ícone monocromático `rr_ic_notificacao` e o laranja `--primary` como cor de destaque.

| Canal           | Importância                         | Conteúdo                                                                                                           |
| --------------- | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Descanso        | baixa, sem som, na tela de bloqueio | contagem regressiva do Android ("1:24"), "Próxima: série 3 de 4 do Supino reto com barra", ações "+30 s" e "Pular" |
| Fim do descanso | alta, vibra `[0, 400, 150, 400]`    | "Descanso acabou" e "Bora pra série 3 de 4 do Supino reto". Some depois de 30 s. O toque abre a Sessão             |
| Lembretes       | padrão                              | "Bora, Dani?" e "Hoje é dia de Treino A · Peito e tríceps. A Capi tá te esperando." O toque abre o Hoje            |

- **Folha de permissão:** antes do primeiro descanso, "Quer ver o descanso na tela de bloqueio?" e "O Bora mostra o tempo contando e vibra no fim.", com "Permitir" e "Agora não". Se a pessoa recusar, ela não volta por 30 dias.
- **Perfil:** cartão "Treino" com o switch "Descanso na tela de bloqueio" e cartão "Lembretes" com o switch "Lembrar de treinar", a hora e os chips dos dias. Sem permissão, aparece "Permita as notificações nas configurações do Android." com "Abrir configurações".

## Widget

Widget nativo de 4 × 2 células (mínimo 250 × 110 dp), feito em XML. Não lê o CSS: usa as cores do registro rápido (`rr_*`), com variantes de noite.

- **Fundo:** cartão `#FFFFFF` / `#17171C`, cantos de 24 dp, respiro de 16 dp.
- **Esquerda:** a Capi em PNG de 256 px gerado pelo app, com o estágio e os itens vestidos. Sem dados, o ícone do Bora.
- **Direita:** linha 1 em 16 sp 700 ("Hoje: Treino A", "Treino em andamento", "Hoje é descanso", "Treino de hoje feito!"); linha 2 em 14 sp secundário (o nome do treino ou "Volta amanhã: Treino B"); linha 3 em 13 sp secundário ("Sequência: 4 semanas").
- **Botão:** "Começar", "Continuar" ou "Abrir", laranja `#F97316` com texto `#1C0A00`, 48 dp de altura e raio de 14 dp.
- **Treino que mudou de dia:** a data vem antes do dia da semana. O dia antigo vira "Hoje é descanso" e o novo mostra o treino.
- **Fora da conta:** só "Entre no Bora para ver seu treino" e o botão "Abrir".

## Mapa do corpo

Boneco próprio em SVG (`MapaCorpo`), frente e costas lado a lado, com orelhas e focinho de capivara. Contorno em `--mapa-contorno` e corpo em `--mapa-corpo`. Primeira aba do Progresso, já aberta.

| Séries na semana | Token          | Claro       | Escuro      | Legenda   |
| ---------------- | -------------- | ----------- | ----------- | --------- |
| 0                | `--mapa-nada`  | zinco-200   | `#27272A`   | "nada"    |
| 1 até mín − 1    | `--mapa-pouco` | laranja-200 | laranja-200 | "pouco"   |
| mín até máx      | `--mapa-meta`  | laranja-500 | laranja-500 | "na meta" |
| acima de máx     | `--mapa-acima` | laranja-700 | laranja-700 | "acima"   |

- **Períodos:** controle segmentado "Esta semana · 7 dias · 30 dias". Em 30 dias, o número é a média por semana.
- **Toque:** cada músculo tem uma área maior que o desenho e abre a folha com as séries, a meta, a última vez e os 3 exercícios com mais séries.
- **Cor nunca é o único sinal:** o número está na folha e no `aria-label` ("Peito: 12 séries").
- **Movimento:** músculos entram com 20 ms entre eles e a cor troca em 250 ms. Com "Remover animações", sem os dois.

## Séries por músculo

Uma linha de 48 px por músculo: nome, barra com a faixa da meta sombreada atrás, número em `tabular` e o selo "Abaixo" (neutro), "Na meta" (`--sucesso`) ou "Acima" (`--accent-text`). Músculos da ficha sem séries ficam no fim, em `--muted-foreground`. A meta muda numa folha com dois steppers e "Voltar ao padrão".

## Resumo do mês

Tela cheia `/resumo/:mes`, sem abas, igual nos dois temas. Fundo `--p-laranja-500` com texto `#1C0A00`; blocos em `--p-laranja-700` com texto branco. Branco nunca vai direto sobre o laranja-500, porque não tem contraste.

- **6 cartões:** treinos e calendário, toneladas em elefantes, recordes, músculo do mês, evolução da Capi e a despedida com "Compartilhar".
- **Números:** de 64 a 104 px, peso 800, contando em 600 ms. Os elementos entram com 60 ms entre eles.
- **Gestos:** toque na direita avança e na esquerda volta, segurar pausa, arrastar para baixo fecha (140 px ou um gesto rápido). O arrasto segue o dedo e a soltura é uma mola.
- **Tempo:** 6 s por cartão, com barra no topo. "Pausar" está sempre visível, e foco por teclado ou leitor de tela pausa sozinho.
- **Imagem:** PNG de 1080 × 1920 em canvas, com a Capi em 520 px, 4 números em grade 2 × 2, o músculo do mês e o endereço do site.
- **Aviso no Hoje:** do dia 1 ao 7, um cartão no topo com "Ver" e ×. Qualquer um dos dois dispensa em todos os celulares.

## Health Connect

- **Perfil:** cartão com um estado por vez: "Conectar", "Conectado · peso e passos" (com "Ler agora" e "Desconectar") ou "Instalar". Sem Health Connect no aparelho, o cartão não existe. O rodapé sempre diz que o Bora só lê.
- **Corpo:** pesagens importadas levam a pílula "Health Connect" (`--card-2`, `text-micro`). O cartão "Passos" mostra hoje em `text-title`, a média e 7 barras em `--grafico-1`.
- **Regra:** uma pesagem por dia, a mais recente; a manual sempre vence.

## Amigos

- **Aba:** a quarta de cinco. Pontinho `--primary` quando há pedido novo, com o total no texto para leitor de tela.
- **Entrada:** Capi acenando, "Seus amigos veem" (check em `--sucesso`) e "Ninguém vê" (olho riscado, neutro) antes do apelido. Com convite, o título vira "Você recebeu um convite".
- **Item da lista:** Capi parada de 72 px, apelido em `text-heading`, um traço por treino da meta (`--primary` ou `--border`), "3 de 4 treinos nesta semana" e as semanas seguidas. O selo "Treinou hoje" usa `bg-sucesso/12`. Só o perfil do amigo anima a Capi.
- **Ordem:** quem treinou hoje, depois quem está mais perto da meta, depois o apelido.
- **Sem internet:** a última lista continua na tela, com uma faixa em `--card-2` e "Atualizado há 2 horas".
- **Ações delicadas:** remover, bloquear e denunciar ficam no fim do perfil do amigo, sempre com confirmação e sem avisar a pessoa.

## Desafio entre dois

- **Regra na tela:** de 1 a 4 semanas, sempre a partir da próxima segunda. Cada um cumpre a própria meta em dias treinados. A folha mostra as duas metas antes de mandar.
- **Onde fica:** cartão "Desafios" no topo de Amigos, com uma linha por desafio. O perfil do amigo traz "Desafiar", que vira "Ver desafio".
- **Em andamento:** as duas Capis paradas, "Semana 2 de 4" e um traço por dia da meta para cada um. Nunca lado a lado como placar.
- **No fim:** quatro textos, todos sem vencedor nem perdedor. "Pegar item" só aparece para quem cumpriu.
- **Sair e recusar:** botão discreto, sem bronca e sem perda. Sair pede confirmação e diz "Ele acaba para os dois."
- **Sem promessa de aviso:** toda folha de convite diz "Juliana só vê quando abrir o Bora."

## Combinar treino

- **Folha:** dia (hoje até 14 dias), hora de 15 em 15 minutos e "Onde (opcional)", com a academia de agora já escrita. Os três campos têm 48 px e a mesma forma.
- **Privacidade à vista:** "Se os dois treinarem, o Bora conta para os dois. Se só um treinar, ninguém fica sabendo por aqui." O combinado que não deu certo some, sem dizer quem faltou.
- **Quando os dois treinam:** as duas Capis, "Vocês dois treinaram! +20 moedas" e × para fechar. Fica em Amigos e em Hoje até ser fechado.
- **Em Hoje:** cartão acima do treino com uma linha por combinado do dia e por desafio, ícone em `--accent-text`. Sem nada marcado, não ocupa espaço.
- **Lembrete:** no canal Lembretes, 1 hora antes: "Bora com Juliana às 19h?" e "Vocês combinaram na Smart Fit. Veja se está de pé."

## Itens da dupla

| Item              | Encaixe | Desafios cumpridos |
| ----------------- | ------- | ------------------ |
| Luvas da dupla    | mão     | 1                  |
| Bandeira da dupla | costas  | 3                  |
| Pódio             | cenário | 5                  |

- **Cores:** sempre o par laranja e azul, uma cor para cada pessoa da dupla.
- **Loja:** seção própria, sem preço, com "1 de 3 desafios". Sobe para antes de "Itens" quando há algo para pegar.

## Fichas prontas

- **Assistente:** 3 telas ("Onde você treina?", "Em quais dias?" e "Qual é o seu momento?"), com barra de progresso e opções de 48 px ou mais. Voltar mantém as respostas.
- **Resultado:** até 3 fichas, a primeira com anel `--primary` e o selo "Combina com você". Cada cartão traz o nome, o número de treinos, o tempo médio e os músculos de cada treino.
- **Prévia:** a ficha inteira, com os dias já marcados, e "Usar esta ficha" e "Editar antes" fixos embaixo. Se já há ficha ativa, pergunta "Trocar a ficha ativa?" e lembra que a atual continua guardada no Perfil.
- **Sem cargas:** nenhuma ficha pronta traz peso. A primeira sessão usa as últimas cargas de quem já treinou aquele exercício.

## Mandar ficha

- **Folha:** primeiro o que vai e o que nunca vai, depois o nome que vai aparecer, e só então "Criar link". O link não nasce sozinho.
- **Depois de criar:** QR, código em `tabular` com "Copiar", "Compartilhar", "Vale por 30 dias" e "Apagar link".
- **QR:** SVG do próprio app, preto sobre branco nos dois temas, com margem de 4 módulos. Não usa cor da marca, porque a câmera precisa do contraste.
- **Receber:** "Tenho um código" em Importar e na Ficha vazia. Aceita traço, espaço e minúsculas. O que chega abre na revisão, com o título "Ficha recebida", e nada é salvo antes do toque em "Salvar ficha".
- **Código fora de validade:** "Esse código não vale mais. Peça um novo para quem mandou." O texto é o mesmo para código vencido, apagado ou inventado.

## Semana que se ajusta

- **Cartão no Hoje:** "Faltou o Treino C · Pernas na quarta", o dia sugerido, "Encaixar" e "Outras opções". Um por vez, do mais antigo para o mais novo. Sem dia bom, não aparece.
- **Outras opções:** os dias livres da semana. O que repete músculo no dia vizinho avisa, mas não bloqueia. "Deixar pra lá" some com a sugestão daquele dia.
- **Calendário e faixa da semana:** o dia que recebeu o treino leva uma setinha, e a folha do dia diz de onde ele veio. "Voltar para quarta" desfaz.
- **Regra:** a troca vale só naquela semana. A ficha nunca muda.

## Capi ensina

- **Desenho:** `CapiTreino`, SVG em `viewBox` 0 0 240 240, com o chão em y = 214. A Capi é sempre a do estágio 4, sem roupas da loja.
- **Vistas:** de lado, com braço, antebraço, coxa, canela e pé separados; de frente, com a cabeça e o corpo de `partes.tsx` e braços com cotovelo.
- **Dados:** cada exercício é um registro em `guias.ts` (pose do começo, pose do fim, equipamento, apoio e textos). Exercício novo não pede componente novo.
- **Cores:** a Capi usa `--capi-*`; metal em zinco-400 e zinco-600; estrutura em `--muted-foreground`; estofado em laranja. Sem gradiente.
- **Movimento:** 1,2 s de ida, 0,3 s de pausa e 1,6 s de volta, em `cubic-bezier(0.45, 0, 0.55, 1)`. Três repetições e para, com "Ver de novo". Enquanto toca, o mesmo lugar traz "Pausar". Só `transform` muda.
- **Prancha:** uma pose só, com respiração leve por 6 s.
- **Movimento reduzido:** as duas poses paradas, lado a lado, com "Começo" e "Fim". Fora da tela, pausa.
- **Folha "Como fazer":** nome, "Trabalha: Peito · também tríceps e ombros", a Capi, 3 dicas numeradas, o erro comum em `--card-2` e "Guia rápido. Peça para um professor conferir a sua execução."
- **Onde abre:** menu ••• do exercício na Sessão, ícone na linha da Ficha e botão no topo da página do exercício. Só aparece quando há guia. Na Sessão, o descanso e o cronômetro continuam.

## Meta de carga

- **Cartão:** na página do exercício, com o ícone de alvo. Vazio, só "Definir meta". Com meta: "100 kg × 1" em `text-title`, a barra do XP e "Hoje: cerca de 84 kg", com mudar e apagar (sempre com "Desfazer").
- **Previsão honesta:** com menos de 4 treinos em 21 dias, o app diz que ainda não sabe. Fala em mês, nunca em dia, e sempre com "É uma estimativa pelos seus últimos treinos."
- **Gráfico:** linha tracejada neutra em "Meta: 100 kg" no 1RM estimado. Só aparece em meta de carga.
- **Na série:** o selo "Meta!" em `--recorde`. Ele vale mais que o "Recorde!", e nunca aparecem os dois.
- **Progresso → Cargas:** "Minhas metas" com as ativas, e as batidas recolhidas embaixo.

## Estagnação

- **Tom:** "Isso é normal". O selo "parado" é neutro, com contorno, sem vermelho nem ícone de alerta.
- **Onde:** cartão na página do exercício, lista "Parados há 4 semanas" no Progresso e selo na Sessão, que abre a folha.
- **Três saídas:** trocar por um parecido, mudar as repetições e semana leve, mais "Agora não". Cada uma mostra "Hoje" e "Depois" lado a lado antes do botão que confirma.
- **Semana leve:** selo em `--primary` a 14% no exercício e cartão com "Voltar ao normal agora".

## Imagem do treino

- **Arquivo:** PNG de 1080 × 1920 em canvas, sobre a mesma base do resumo do mês (`src/resumo/base.ts`).
- **De cima para baixo:** nome do treino e data, a Capi num círculo, até 4 blocos em grade e o endereço do site. Com 3 blocos, o último ocupa a linha toda. Sem nenhum, "Treino feito".
- **Cenário:** preenche o círculo, e a Capi desce 32 px para pisar no chão. Usa sempre a versão clara.
- **Nome longo:** diminui até 24 px e depois termina com reticências.
- **Escolha:** duração, séries, volume e recordes com carga. Peso do corpo, notas, sensação e horário nunca entram.

## Cenários

- **Desenho:** `cenarios.tsx`, `viewBox` 0 0 360 200, cortado pelos lados (`xMidYMax slice`). Formas chapadas e arredondadas, até 40, sem gradiente, contorno, texto ou movimento.
- **Duas paletas:** a clara é dia, a escura é fim de tarde ou noite. Cidade e Espaço são sempre de noite, com o claro mais suave.
- **Lugar da Capi:** chão de y = 160 a 200, sombra em y = 189 e nada de muito contraste entre x = 110 e 250.
- **Texto nunca em cima:** nome, XP e moedas ficam abaixo do desenho.
- **Onde:** Hoje, Perfil, Loja, perfil do amigo (200 px de altura) e imagem do treino. Lista de amigos, widget, notificação, guias e resumo do mês não usam.
- **Loja:** seção própria. O toque abre a prévia em 240 px com o preço, e "Sem cenário" volta ao fundo comum. O Estádio vem com a medalha "Meio ano firme".

## Temporadas

- **Datas:** Carnaval (móvel), São João, Halloween e Natal, calculadas em `temporadas.ts`. Cada uma tem um item de treino e um de moedas.
- **Na janela:** seção no topo da Loja, "Natal · até 6 de janeiro". O item de treino mostra "5 de 8 dias" e depois "Pegar".
- **Fora dela:** "Próxima temporada", com os dois itens em silhueta. Item ganho e não pego fica em "Você ganhou treinando".
- **O que é seu não some:** depois da temporada, o item passa para a lista comum e pode ser usado o ano todo.
- **Aviso no Hoje:** um cartão com "Ver" e ×, só no primeiro dia de cada edição.
- **Cores novas:** roxo, roxo escuro, palha e palha escura, só em `itens.tsx`.

## Atualização do app

- **Aviso:** folha "Tem versão nova do Bora" com a Capi acenando (96 px), versão e tamanho, até 4 novidades com ✓ em `--sucesso`, "Atualizar agora" e "Agora não". Uma vez por dia, só nas 5 abas, nunca durante o treino nem por cima da medalha nova.
- **Passos na mesma folha:** novidades, permissão do Android, "Baixando… 43%" com a barra no laranja e "Cancelar", "Abrindo o instalador…" e erro em `--perigo` com "Tentar de novo".
- **Cartão no Perfil:** uma linha de estado e um botão. Cinco estados: versão nova, em dia, buscando, sem internet e treino em andamento, que desliga o botão e explica "Termine o treino para atualizar."
- **Ponto laranja** na aba Perfil enquanto houver versão nova. Some na versão de depuração e no navegador.

## Academias

- **Onde:** linha com o alfinete no cartão do treino (Hoje) e no topo da Sessão, em `--accent-text`, 48 px. Sem academia cadastrada, o Hoje mostra um convite com "Adicionar" e ×, que não volta.
- **Folha "Onde você está treinando?":** opções de 56 px; a atual tem borda `--primary` e ✓. O campo "Nova academia" fica embaixo. Trocar leva dois toques.
- **Trocar no treino:** aviso "Academia: Bluefit" com "Desfazer". Série feita ou editada à mão não muda.
- **Primeira vez:** "Primeira vez nesta academia. Na Smart Fit: 30 kg × 12." O peso fica em "–", sem sugestão de carga.
- **Página do exercício:** pílulas de 48 px, uma por academia, só nos exercícios que separam. A meta mostra o nome da academia. A chave "Carga separada por academia" fica no fim da página e na folha "Como registrar".
- **Progresso:** "Leg press 45° · Smart Fit", uma linha para cada academia com registro.
- **Perfil:** tocar na academia abre "Renomear" e "Esconder", com "Desfazer". O histórico nunca some.

## Popup: escolha e troca

- **Escolha:** o exercício escolhido continua depois de apagar a tela e segue até acabar. Depois volta a ordem do treino.
- **Troca:** vale só para as séries que faltam hoje, com "Desfazer" antes de salvar. A ficha não muda.
- **Próxima série:** vem com o peso e as repetições da última feita, igual na tela e no popup. O que foi ajustado à mão fica.
- **Academia:** com duas ou mais, um botão de texto abre o Bora na folha de academias. O popup não troca sozinho.

## Relatório em PDF

- **Tela:** Semana ou Mês, setas para o período, quatro chaves de 48 px (evolução, músculos, faltas e trocas, peso e anotações) e a prévia das páginas em fundo branco, nos dois temas. "Mandar" fica preso embaixo.
- **Abre** no período passado. O período em andamento mostra "até 3 de março" e vai só até hoje.
- **PDF:** A4 em pé, margem de 40 pt, Helvetica, texto quase preto sobre branco. Laranja só nos títulos e nas barras, e tudo se entende sem cor.
- **Séries por músculo:** barra laranja sobre a faixa cinza da meta, com o número e a meta escritos ao lado.
- **Só o que foi registrado:** sem conselho nem nota. Sem base para comparar, escreve "primeira vez" ou "sem comparação".
- **Fica de fora:** e-mail, idade e altura.
- **Contas:** as mesmas das telas do app. Nunca uma segunda versão.

## Fotos de evolução

- **Opcionais:** cartão no fim da tela Corpo, sem cobrança, medalha, moeda nem lembrete.
- **Antes da primeira:** folha que explica que as fotos ficam só neste celular, com "Entendi".
- **Adicionar:** câmera ou galeria, depois pose (Frente, Costas ou Lado) e data. A pose vem da última vez.
- **Grade:** 3 colunas em 3:4, por mês, com dia e pose embaixo. O filtro por pose fica no endereço e continua ao voltar da comparação.
- **Foto aberta:** fundo preto nos dois temas, imagem inteira e painel embaixo com data, pose, peso e as ações. Apagar sempre confirma.
- **Comparar:** a mais antiga e a mais nova da mesma pose, "Lado a lado" ou "Deslizar". A linha branca segue o dedo e também as setas do teclado.
- **Privacidade:** pasta interna do app, redesenhada em até 1.600 px, sem localização. Fora da nuvem, do backup, da galeria e da cópia do Android. Só sai por "Salvar uma cópia".
- **Demonstração:** silhuetas desenhadas, nunca foto de pessoa.

## Corrigir treino

- **Onde:** "Corrigir treino" no resumo de um treino concluído. No calendário, um dia de até 30 dias atrás oferece "Registrar treino", "Só marcar presença" e "Registrar só cardio".
- **Tela:** as mesmas linhas de série da Sessão, sem cronômetro, descanso nem comemoração. No topo, "Quando foi": data, hora, duração e academia.
- **Salvar** fica preso no topo. Nada é gravado antes dele. Sair com mudança pergunta "Descartar as mudanças?".
- **Erro de data ou hora:** texto embaixo do campo, em `--perigo`, e o foco vai para o campo.
- **Treino esquecido:** vem com as séries desmarcadas e a carga do último treino anterior àquela data. "Marcar todas como feitas" resolve em um toque.
- **Depois:** "Corrigido em 8 de dezembro" em texto secundário no resumo. Apagar confirma e deixa "Desfazer" por 10 s.

## Cardio

- **Campos:** minutos em grade de 3 colunas, depois o tipo (o último usado já marcado) e "Distância (opcional)". Até 5 por treino. Sem distância, são 2 toques.
- **Ritmo:** calculado na hora, embaixo da distância. "min/km" a pé, "km/h" na bike e no elíptico, "/500 m" no remo.
- **Distância impossível:** "Confira a distância." em texto comum. Avisa e deixa salvar.
- **Uma linha só, igual em todo lugar:** "Esteira · 25 min · 4,2 km · 5:57 min/km". Registro antigo: "Cardio · 20 min".
- **Só cardio:** botão de texto em Hoje, embaixo do cartão do treino. Não fecha o treino da ficha.
- **Progresso:** na Constância, barras de minutos por semana e um cartão por tipo, com recordes e gráfico. O texto embaixo do gráfico diz se é melhor subir ou descer.

## Descanso muscular

Mesmo boneco do mapa do corpo, em "Séries | Descanso" na aba Músculos. O endereço `?ver=descanso` abre direto.

| Estado     | Descanso    | Token                | Claro     | Escuro    |
| ---------- | ----------- | -------------------- | --------- | --------- |
| Descansado | 90% ou mais | `--descanso-pronto`  | `#0284C7` | `#0EA5E9` |
| Quase      | 50% a 89%   | `--descanso-quase`   | `#C98500` | `#C98500` |
| Cansado    | até 49%     | `--descanso-cansado` | `#B91C1C` | `#DC2626` |

- **Cores para daltônicos:** azul, amarelo e vermelho, nunca verde com vermelho. O estado está sempre escrito na lista, e no leitor de tela também.
- **É estimativa, e a tela diz isso.** Informa, nunca proíbe nem dá conselho médico.
- **Em Hoje:** uma linha com a bateria no cartão do treino, sem cor de alerta no texto. O botão "Começar treino" não muda.

## Retrospectiva

- **Tela:** os stories do resumo do mês (`Stories.tsx`), com até 11 cartões. Cartão sem dado não aparece. O ano em andamento leva "até agora".
- **Aparece** com 10 treinos no ano. O cartão em Hoje vai de 15 de dezembro a 31 de janeiro, e a lista de resumos guarda os anos.
- **Nada de culpa:** sem faltas, meses fracos nem queda de carga. "Maior evolução" só aparece se subiu.
- **Imagem:** "Meu 2026 no Bora", a Capi com roupa e cenário e até 4 blocos, com uma chave para cada. Peso, notas, sensação e nome completo nunca entram.
