# Guia de versões — Tempo Profundo

Este arquivo é o mapa do projeto: como numeramos as versões, quando o GitHub é atualizado e o que cada versão traz. Ele é atualizado a cada versão publicada.

## Como numeramos

| Formato | Quando muda | Exemplo |
|---|---|---|
| **X.0** — versão maior | Um marco que muda o jogo de forma ampla | 1.0 → 2.0 |
| **X.Y** — versão menor | Cada atualização publicada com adições, melhorias ou mudanças | 1.1 → 1.2 |
| **X.Y.Z** — correção | Só conserto de defeitos, sem conteúdo novo | 1.2 → 1.2.1 |

Cada versão menor tem um **nome** e uma lista dividida em três partes: **Adições** (coisas novas), **Melhorias** (o que já existia ficou melhor) e **Mudanças** (o que funciona diferente agora, inclusive correções de comportamento).

## Quando o GitHub é atualizado

- A versão jogável (o link do artifact) é atualizada a **cada versão**.
- O repositório no GitHub recebe o código a cada **cinco versões menores**: nas versões **X.5** e **X.0**. Exemplos: 1.5, 2.0, 2.5, 3.0.
- Cada envio ao GitHub ganha uma etiqueta (`v1.5`, `v2.0`…) para que qualquer versão salva possa ser recuperada.
- Exceção: o primeiro envio acontece agora, na **1.1**, como ponto de partida.

## Histórico

### 1.4 — Simbiose *(atual)*
**Adições**
- **Endossimbiose:** um micróbio predador pode engolir uma presa de outro metabolismo e passar a carregá-la por dentro, como as mitocôndrias e os cloroplastos. Surge a **célula eucariótica**: mais eficiente e capaz de formar corpos grandes. Antes dela, a multicelularidade fica limitada a colônias pequenas. A primeira endossimbiose é um marco na crônica.
- **Mutualismo:** espécies com metabolismos complementares trocam energia quando vivem juntas (líquens, corais). Aparecem na teia alimentar como linhas verdes tracejadas.
- **Parasitismo:** parasitas sugam hospedeiros maiores sem matá-los de uma vez (sanguessugas, carrapatos, protozoários parasitas). Aparecem na teia como linhas roxas pontilhadas.
- Três genes novos no grupo **Simbiose** (Endossimbiontes, Mutualismo, Parasitismo) e três inovações com clados próprios (Eucaryo-, Symbio-, Parasito-). O inspetor mostra o tipo de célula, os parceiros e os hospedeiros.
- Novos nomes: *socius*, *parasiticus*, coral, sanguessuga, carrapato, protozoário-parasita.

**Melhorias**
- **Ritmo de jogo:** nascimentos e mortes seguem o tempo real, como a evolução já seguia. Em horas e dias quase nada muda (antes, dez espécies sumiam "numa hora"), e o ciclo completo de vida e morte vale a partir de ~10 mil anos por passo. Novas espécies só surgem em tempo geológico.
- **Diversidade e complexidade:** cada faixa de tamanho tem a sua cota de espaço (os seres grandes não são mais expulsos pelos micróbios), corpos grandes aguentam melhor o calor e o frio, e há um leve viés evolutivo para mais complexidade. Em testes de 4,5 bilhões de anos a partir de um único micróbio surgiram dezenas de espécies de plantas, animais e fungos, mais de 40 espécies com mais de 1 cm e organismos de até ~1,5 m.
- Solo úmido mais fértil (facilita a conquista da terra firme).
- **Desempenho:** criaturas do mapa desenhadas uma vez e carimbadas (de 45 ms para menos de 1 ms por quadro com zoom), pontos agrupados por espécie, camada viva da superfície mais leve, globo 3D atualizado com menos frequência e pontos de retorno da máquina do tempo limitados a ~1 por segundo.

**Mudanças**
- Estações do ano só existem com passos menores que um mês (com passos de um ano a fase "congelava" num verão ou inverno eterno e causava extinções).
- A longevidade de cada indivíduo é sorteada ao nascer, não a cada passo.
- A crônica não anuncia mais cada reorganização de placas, e no máximo um supercontinente a cada 300 Ma.
- Seres criados como Planta, Fungo ou Animal já nascem eucarióticos. Micro-organismos e Anômalos começam procarióticos.

### 1.3.1 — correção
**Mudanças**
- Fim do som de "gotas de vidro" constante: a efervescência dos micróbios virou um chiado suave de ruído (sem altura definida) e bem mais baixo.
- O toque de nova espécie ficou mais grave e discreto, soa no máximo a cada 12 segundos e pode ser desligado no painel de som.
- No celular, o painel de som abria atrás do console do tempo e não dava para fechar. Agora abre para cima, tem botão de fechar e fecha ao tocar fora dele.

### 1.3 — Deriva
**Adições**
- **Tectônica de placas:** de 6 a 12 placas giram sobre o planeta. Colisões erguem cordilheiras, as fendas abrem novos oceanos com dorsais e os seres vivos viajam com a sua placa. A cada ~40° de giro as placas se reorganizam, num ciclo de supercontinentes.
- **Continentes com nome:** cada massa de terra recebe um nome, que é herdado enquanto ela existir. A crônica registra quando um continente se parte e quando nasce um supercontinente ("Pan-").
- Camadas **Nomes** e **Placas** no mapa 2D; controle de **Tectônica** (velocidade das placas) no painel do planeta.
- Fontes termais em pontos quentes fixos (formam cadeias de ilhas conforme as placas passam) e ao longo das bordas de placa.
- **Modo Andar** na superfície: WASD ou setas, Shift para correr, Q/E para subir e descer na água e no microscópio, arrastar para olhar, clique no chão para ir até lá. O terreno se estende conforme você anda.
- **Nomenclatura ampliada:** novas raízes gregas e latinas (dieta, camuflagem, profundezas, litoral…), mais terminações de gênero, epítetos novos (*carnivorus*, *occultus*, *caecus*, *borealis*…) e epítetos geográficos a partir do continente de origem (*pansararensis*). Nomes populares bem mais variados (diatomácea, foraminífero, escorpião, enguia, lula, palmeira, cacto, orelha-de-pau…), com concordância de gênero e origem ("…-de-Pansararea").

**Melhorias**
- **Som sem travadas:** o motor divide o trabalho de cada passo em pedaços de poucos milissegundos (antes, em 100 Ma por passo, o jogo congelava por até 200 ms várias vezes por segundo). O áudio usa buffers maiores, uma reverberação mais leve, estalos microbianos pré-renderizados e um limite de vozes simultâneas: de ~100–140 para menos de 40 nós de som criados por segundo.
- Superfície com sombras, textura de detalhe no chão, rochas mais arredondadas, nuvens no céu e vegetação rasteira em escala real (musgo vira tom no chão, ervas viram tufos).
- Criaturas com pele padronizada pelo genoma: contra-sombreamento, listras, manchas ou rosetas.
- Repintura do mapa e cálculo do nível do mar muito mais rápidos.

**Mudanças**
- Comandos de teclado da superfície só valem com o modo Andar ligado.

### 1.2 — Teia Alimentar
**Adições**
- **Descer à superfície:** botão "Descer" (escolha um ponto no mapa ou no globo) e "Descer até aqui" no inspetor. Mostra terreno, céu com hora local e sol da estrela do planeta, ou o fundo do mar com luz que diminui com a profundidade (no abismo, só pontos bioluminescentes). As criaturas aparecem em escala real, se movem e podem ser clicadas para inspeção.
- **Quatro escalas de observação:** Microscópio (0,8 mm de campo, campo escuro com ocular), Lupa (4 cm), Solo (3 m) e Paisagem (120 m), com régua de escala. Organismos pequenos demais viram pontos; os grandes demais são avisados.
- **Teia alimentar:** o jogo registra quem come quem e calcula o nível trófico de cada espécie. Novo modo "Teia alimentar" no atlas, com produtores embaixo, consumidores acima e a matéria morta ligada aos decompositores.
- **Novos genes:** Dieta (herbívoro ↔ carnívoro) e Camuflagem, com a nova inovação Camuflagem (clado Crypto-).
- **População realista:** cada organismo simulado representa uma população local estimada pelo tamanho corporal (lei de Damuth). Micróbios chegam a trilhões, animais grandes a milhares. O inspetor e o atlas mostram a população estimada e quantos são simulados.
- Botões **População ×2** e **População ÷2** no inspetor.

**Melhorias**
- Herbívoros pastam plantas maiores que eles sem matá-las; carnívoros digerem melhor presas animais.
- Predação depende da densidade de presas, o que estabiliza os ciclos de predador e presa.
- Inspetor mostra nível trófico, papel ecológico (produtor, herbívoro, predador, decompositor…) e as principais presas.

**Mudanças**
- O Cofre da Vida converte criaturas guardadas em versões anteriores para o genoma novo.
- Nomes populares não repetem mais a cor ("Colônia-verde-verde").

### 1.1 — Tempo Profundo *(primeiro envio ao GitHub)*
**Mudanças**
- A evolução passou a acompanhar o tempo geológico. Mutações acumulam pela raiz do tempo de cada passo: em horas, dias ou meses não surgem espécies novas; em milhões de anos a evolução é intensa.
- As escalas de 10 Ma e 100 Ma rodam vários subpassos internos, então o mesmo intervalo de tempo produz resultados parecidos em qualquer escala.
- Oxigênio atmosférico e deriva climática passaram a depender dos anos, não do número de passos.
- Especiação por população: uma espécie nova só nasce quando pelo menos 4 indivíduos divergem juntos, eliminando milhares de "espécies" de um único indivíduo.
- A linha do tempo usa anos no eixo horizontal e pede confirmação antes de voltar no tempo.

**Melhorias**
- Diversidade: em 4,8 bilhões de anos partindo de micróbios, surgem ~100–180 espécies vivas simultâneas e alguns milhares ao longo da história, com plantas, animais, fungos e anômalos.
- Número da versão visível na tela inicial e no trilho de ferramentas.

### 1.0 — Gênese
**Adições**
- Planetas aleatórios ou construídos à mão: estrela, órbita, atmosfera, oceanos, inclinação, dia, raio, vulcanismo, relevo e luas.
- Luas com marés (zonas intermarés na costa) e estabilização do clima.
- Vista 2D (atlas com relevo, curvas de nível, gelo, vegetação, nuvens, noite e marés) e vista 3D (globo, oceano, atmosfera, criaturas detalhadas de perto).
- Cinco formas-base de vida, 21 genes e 16 inovações evolutivas que definem clados.
- Nomes científicos em latim/grego e nomes populares em português, todos editáveis.
- Inspetor de indivíduos e espécies com edição de traços; atlas filogenético e tabela de linhagens.
- Eventos de extinção (asteroide, vulcanismo, glaciação, estufa, anoxia, raios gama, pandemia e personalizado).
- Cofre da Vida, escalas de 1 hora a 100 milhões de anos, pausa e máquina do tempo.
- Som 100% procedural: drone harmônico, oceano, vento, biofonia, cantos por espécie, música generativa e efeitos de eventos.

## Planejamento

Os nomes e conteúdos abaixo são uma proposta e podem mudar a qualquer momento.

| Versão | Nome proposto | Foco |
|---|---|---|
| ~~1.2~~ | ~~Teia Alimentar~~ | Lançada |
| ~~1.3~~ | ~~Deriva~~ | Lançada |
| ~~1.4~~ | ~~Simbiose~~ | Lançada |
| **1.5** | Arquivo | Salvar e carregar partidas inteiras; exportar e importar o Cofre da Vida · **envio ao GitHub** |
| 1.6 | Biomas | Biomas emergentes (florestas, recifes, desertos) com efeito no clima e no som |
| 1.7 | Comportamento | Bandos, migração, territórios e cuidado parental |
| 1.8 | Sexo e Seleção | Reprodução sexuada, seleção sexual e ornamentos |
| 1.9 | Observatório | Gráficos de populações, comparação entre espécies, modo foto integrado à visão de superfície e ao microscópio |
| **2.0** | Inteligência | Comportamento complexo, ferramentas e o surgimento de espécies inteligentes · **envio ao GitHub** |

## Como registrar uma versão nova

1. Atualizar `VERSION` e `VERSION_NAME` em `src/main.js` e `version` em `package.json`.
2. Escrever a entrada no **Histórico** acima (Adições, Melhorias, Mudanças) e marcá-la como *(atual)*.
3. Rodar `npm run build` e publicar `dist/tempo-profundo.html`.
4. Se for X.5 ou X.0: commit, etiqueta `vX.Y` e envio ao GitHub.
