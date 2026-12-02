# Diário de prompts — G3 · Vale Dourado Frutas

Registro dos pedidos mais importantes feitos à IA (Claude), do que ela errou e de como o grupo corrigiu.
Os pedidos estão **resumidos e reformulados** a partir das conversas reais; os erros e as correções são os que de fato aconteceram.
Entradas de Raphael (14 e 15): ver seção no final.

---

### 1 · 22/11 · Léo · Entender o trabalho e localizar os dados
**Pedido:** "Resuma o enunciado do Trabalho Final e liste os arquivos de que você precisa para começar. Procure no Drive da disciplina o pacote de dados do G3."
**O que a IA errou:** procurou só na pasta "Materiais das Aulas" e concluiu que o pacote não estava disponível; antes disso, já tinha montado uma primeira versão do sistema com colunas genéricas, sem conhecer o DICIONARIO.md.
**Como corrigimos:** indicamos a pasta correta do Grupo 3 no Drive (enunciado, dossiê, DICIONARIO.md, 30 CSV) e pedimos para refazer tudo com as tabelas reais.
**Commit:** 4554063

### 2 · 22/11 · Léo · Tratamento dos dados e números de controle
**Pedido:** "Escreva um script que trate os 30 CSV (duplicatas, erros de digitação, custos sem apropriação, textos fora do padrão), documente cada correção e confira os totais com os números de controle do dossiê."
**O que a IA errou:** a primeira versão só sinalizava valores suspeitos sem corrigir, e o sistema removia linhas idênticas em todas as tabelas, inclusive onde podiam ser legítimas.
**Como corrigimos:** critério explícito para os erros ×10 (só corrige se ÷10 voltar à mediana da atividade; conferido: A09 fecha em 288,0 t), duplicatas removidas só no script, DIVERSOS reapropriados pelo documento de origem. Os quatro números de controle de 06/11 batem (691 linhas, 53.222,4 Hh, R$ 11.419.304,12, 124 pedidos).
**Commit:** 16e534a · docs/qualidade-dos-dados.md

### 3 · 22/11 · Léo · Linha de base (CPM) pelo Anexo D
**Pedido:** "Calcule durações pela RUP, datas mais cedo e mais tarde, folgas e caminho crítico seguindo exatamente o Anexo D, e valide o método com algum dado do dossiê."
**O que a IA errou:** risco de convenção de dias (o dia útil 1 é 18/02, por causa do Carnaval; ligação TI com +1 dia).
**Como corrigimos:** comparamos o % previsto por fase em 16/10 com a folha M4 do dossiê: bate em todas as fases (90,4%, 81,7%, 10,1%, 86,5%). Linha de base: 261 du, término 09/03/2027.
**Commit:** 4554063 · scripts/calculos.py

### 4 · 22/11 · Léo · Cálculo do PPC
**Pedido:** "Calcule o PPC por semana e o Pareto das causas no sistema."
**O que a IA errou:** usou a coluna `concluido` da tabela 21 em vez da regra do Anexo D (pacote concluído = pelo menos 97% da meta).
**Como corrigimos:** PPC recalculado pela regra dos 97% a partir de meta e quantidade realizada.
**Commit:** 4554063

### 5 · 22/11 · Léo · Planilhas D1 a D8
**Pedido:** "Gere as planilhas D1 a D8 com fórmulas simples, que um aluno de nível intermediário em Excel consiga refazer (SOMA, SE, PROCV, SOMASE), com capa de premissas e fonte."
**O que a IA errou:** no D5, a análise locar × comprar indicava COMPRAR o guindaste, porque supunha revenda pelo valor contábil e ignorava o custo de capital; no D3, uma atividade com 99,9998% não aparecia como concluída no Gantt.
**Como corrigimos:** incluímos custo de capital (1% a.m.) e deságio de revenda (15%) em células de premissa → decisão LOCAR; avanço arredondado. Todas as planilhas recalculadas no LibreOffice sem erro.
**Commit:** 4554063

### 6 · 22/11 · Léo · D9 e D10
**Pedido:** "Monte o dimensionamento da operação (takt, capacidade, gargalo, OEE, manutenção) e a análise de localização e layout, com planilha e relatório em PDF."
**O que a IA errou:** o gráfico de demanda do D9 saiu zerado, porque uma variável do script foi reaproveitada para a tabela de manutenção.
**Como corrigimos:** variável renomeada e figura conferida visualmente. Resultado mantido: gargalo PT03 (hidrotérmico), 31.878 cx/dia para 42.000.
**Commit:** 4554063

### 7 · 22/11 · Léo · Cenários de recuperação de prazo
**Pedido:** "Compare três cenários (seguir como está, recuperar prazo, replanejar) com custo adicional, multa evitada e ganho operacional, usando a mesma rede da linha de base."
**O que a IA errou:** não verificou o limite de 130 pessoas no canteiro; o cenário de recuperação chegava a 193 pessoas simultâneas.
**Como corrigimos:** contagem de efetivo por turno, nivelamento das atividades com folga (pico 161) e custo de ampliação temporária da vivência incluído no cenário.
**Commit:** 4554063 · scripts/cenarios_custos.py

### 8 · 22/11 · Léo · Relatório gerencial
**Pedido:** "Prepare o relatório para a diretoria em até 15 slides, conclusão primeiro, com a tabela e o filtro de origem de cada número."
**O que a IA errou:** cartões de texto transbordavam sobre a fonte, um número estava errado (26 causas em vez de 22) e o JSON dos dados tinha valores NaN que quebravam a geração.
**Como corrigimos:** altura dos cartões proporcional ao texto, números conferidos contra a tabela 21, NaN tratados.
**Commit:** 4554063

### 9 · 22/11 · Léo · Modelo 3D
**Pedido:** "Faça o modelo 3D com as zonas da tabela 13, cor pelo avanço, controle de data e clique na zona mostrando as atividades."
**O que a IA errou:** a cena ficava vazia (o módulo 3D carregava antes dos dados) e a câmera apontava para fora do terreno (eixo y da planta invertido).
**Como corrigimos:** sinal de "dados prontos" antes de desenhar e câmera reposicionada; testado com clique na zona GALPAO.
**Commit:** 4554063

### 10 · 22/11 · Léo · Publicação (GitHub, Vercel, Supabase)
**Pedido:** "Publique o repositório, coloque o sistema online e ligue um banco na nuvem para que os dois integrantes vejam os mesmos lançamentos."
**O que a IA errou:** tentou criar o repositório e não tinha permissão; o sistema só aceitava a chave antiga do Supabase (formato `eyJ…`), e o projeto novo usa `sb_publishable_…`; faltavam permissões da chave pública na tabela.
**Como corrigimos:** repositório criado manualmente; Root Directory `app` no Vercel; código adaptado aos dois formatos de chave; `grant` adicionado em docs/supabase.sql.
**Commits:** 100053e, 984834f, aca687b

### 11 · 22/11 · Léo · Telas de lançamento (semana de campo)
**Pedido:** "Vamos lançar os boletins da semana de campo pelas telas do sistema."
**O que a IA errou:** o formulário vinha com a data de status (13/11) preenchida, e a primeira linha do RDO de 09/11 foi gravada com a data errada; o botão de apagar não funcionava, porque o navegador bloqueava a janela de confirmação.
**Como corrigimos:** linha apagada e relançada; formulário passou a exigir a data e a guardar a última usada; apagar em dois cliques. Conferência automática: 21 linhas de mão de obra, 1.096 Hh, sem faltas nem duplicatas.
**Commits:** a553d5b, 10a90ad

### 12 · 26/11 · Léo · Modelo 3D mais legível
**Pedido:** "O modelo 3D está pouco claro: há falhas de textura, as cores quase não se distinguem e os volumes não representam bem a obra. Refaça a representação e explique o que cada cor e cada volume significam."
**O que a IA errou:** a primeira versão empilhava caixas transparentes (texturas piscando por sobreposição), usava um degradê contínuo difícil de ler e desenhava o terreno como se fosse uma zona. Depois, o controle de data ia até março de 2027, embora só exista avanço real até a data de status: a obra "congelava" a partir de 16/11.
**Como corrigimos:** materiais opacos sem sobreposição, 5 classes de cor com legenda (0%, 1–33%, 34–66%, 67–99%, 100%), galpão montado atividade por atividade (sapatas A08, pilares A09, cobertura A10, fechamento A11, piso A12), moldura vermelha nas zonas críticas atrasadas e controle de data limitado a 13/11. Testado no navegador sem erros.
**Commits:** 708bd7b, d8c0fb9, 26079f5

### 13 · 26/11 · Léo · Copiloto de IA no sistema (opcional)
**Pedido:** "Crie uma aba onde a diretoria faça perguntas em linguagem natural sobre a obra. A IA não pode inventar números: deve responder só com o que o sistema já calculou, dizer quando o dado não existe e citar a fonte. A chave da IA não pode ficar no repositório."
**O que a IA errou:** (1) as respostas levavam de 30 s a 2 min, porque o modelo "raciocinava" longamente antes de responder; (2) uma pergunta falhou quando o servidor do Gemini estava sobrecarregado (erro 503); (3) ao listar as atividades críticas atrasadas, esqueceu a A12 (piso, 0% realizado contra 97,5% previsto), porque usou só a lista de atrasos do relatório, que contém apenas atividades já iniciadas.
**Como corrigimos:** raciocínio interno reduzido, limite de 25 s por chamada e modelo mais leve primeiro (resposta em cerca de 2 s); nova tentativa automática com modelos reserva quando há sobrecarga; regra no prompt para comparar previsto × realizado de todas as atividades. Conferimos as respostas com os números do relatório (cenários, multa, atrasos), e uma pergunta fora do escopo recebeu "Esse dado não está no sistema". Chave guardada só na variável `GEMINI_API_KEY` da Vercel. Feito numa branch e integrado por pull request (#1).
**Commits:** 502fc6e, 7fb0ccc (merge do PR #1), 9d44399, 31eb32c, 062add2

### 16 · 26/11 · Léo · Copiloto: verificador, ata semanal e perguntas de seguimento
**Pedido:** "Melhore o copiloto: confira cada número da resposta contra os dados, crie um botão que redija a ata da semana do comitê, permita perguntas de seguimento e coloque um link para a tela onde conferir o dado."
**O que a IA errou:** misturava números do sistema (data selecionada) com os do relatório (13/11) na mesma resposta, escrevia datas no formato aaaa-mm-dd que o verificador não reconhecia, e a primeira ata listava como "críticas atrasadas" atividades que estavam em dia.
**Como corrigimos:** regras no prompt (dados do sistema têm prioridade, datas dd/mm/aaaa, ata usa só o EVM do sistema e só críticas com previsto > realizado); verificador passou a conferir também datas aaaa-mm-dd; memória das últimas 4 trocas e botão "Nova conversa".
**Commits:** 259bf4f, 455045b, c2d8001, d8bdcb9

### 17 · 26/11–28/11 · Léo · Copiloto: respostas em cartão visual
**Pedido:** "As respostas são texto corrido e difíceis de ler: quero entender o problema em poucos segundos, com cores, números grandes e uma ação."
**O que a IA errou:** (1) a IA marcava praticamente todos os cartões em vermelho, mesmo em perguntas neutras; (2) num teste escreveu IDC 0,96 quando o sistema dava 0,95; (3) o modelo leve às vezes devolvia JSON inválido; (4) a causa "equipamento" do PPC disparava a regra de equipamentos ociosos; (5) a pergunta "por que a obra está atrasada?" esquecia o piso A12.
**Como corrigimos:** a cor deixou de vir da IA: é calculada pelo site com regras fixas e o motivo aparece no cartão, com legenda; esquema JSON obrigatório e nova tentativa se vier inválido; regras de recursos só quando a fonte é a própria tabela; resumo de atraso pronto (críticas mais atrasadas + causas do PPC) enviado à IA. Conferimos as seis perguntas sugeridas.
**Commits:** e83fd5d, 026c13f, 93458aa, 47ebbf0, 01fdeff, 5fb46d9

### 18 · 30/11 · Léo · Sistema e modelo 3D prontos para projetar
**Pedido:** "O site e o modelo 3D precisam ficar claros e profissionais num projetor: o que dá para melhorar?"
**O que a IA errou:** nas telas curtas o conteúdo ficava centralizado com um grande espaço vazio no topo; no 3D as cores ficaram apagadas e havia faces piscando (sobreposição), e a junção dos volumes mostrava um vinco.
**Como corrigimos:** conteúdo colado no topo (margem fixa), faixa de decisão e término previsto no dashboard, menu lateral, textos maiores; no 3D, cores claras e distintas, alturas ×3 com botão "escala real", volume final translúcido, nível previsto em azul, modo apresentação e painel da zona com barras.
**Commits:** d3a5d33, a71244f, 49395aa, c503ef4, cab19a2

### 19 · 30/11 · Léo · Relatório gerencial mais leve e notas do apresentador
**Pedido:** "Deixe a apresentação muito clara e impactante: menos texto, um número de destaque por slide e notas dizendo quem fala, quanto tempo e o que dizer."
**O que a IA errou:** as duas imagens do 3D no slide 4 invadiam o rodapé, e a imagem do previsto tinha uma borda verde que não fazia parte do modelo.
**Como corrigimos:** imagens reduzidas e recortadas, conferência visual de todos os slides no PDF e validação do arquivo antes de cada envio.
**Commits:** 3e2d8e1

### 20 · 30/11 · Léo · Vídeo de abertura (spot da manga)
**Pedido:** "Para o primeiro slide, quero uma animação realista tipo propaganda: uma única manga que gira, com gotas escorrendo, e depois é cortada, num fundo em que ela se destaque, em 5 segundos."
**O que a IA errou:** a primeira versão (várias mangas em loop) não ficou realista; depois, o plano de corte estava em coordenadas locais e cortava a fruta no lugar errado, as metades abriam para o lado errado, a face do corte era plana e o caroço e a polpa não pareciam reais.
**Como corrigimos:** plano de corte recalculado a cada quadro, metades abrindo no sentido certo, face do corte em malha com polpa abaulada, fibras discretas, caroço fibroso em 3D e encaixe côncavo na outra metade; quadros conferidos um a um antes do vídeo final, que começa sozinho no PowerPoint.
**Commits:** 2227c97, 205360a, fc70112

### 21 · 01/12 · Léo · Conferência do relatório com o enunciado
**Pedido:** "Verifique se a apresentação atende a todas as exigências do enunciado."
**O que a IA errou:** a própria conferência mostrou falhas da versão anterior: os achados 5 e 7 tinham impacto em m² e em caixas por dia, quando o enunciado pede reais ou dias úteis; as fontes não citavam a tela do sistema; o título do slide 2 tinha um valor (R$ 1,55 mi) difícil de conferir. Depois, a IA reescreveu a capa sem que o grupo pedisse essa mudança.
**Como corrigimos:** impactos convertidos (≈ 1 du no caminho crítico; ≈ R$ 7,4 mil por du de pico), tela do sistema em cada fonte, título com números da tabela de cenários; a nova capa foi revertida a pedido do grupo.
**Commits:** dc850f1, 9d90e92, 9d1f171

### 22 · 01/12 · Léo · Sistema e relatório em inglês
**Pedido:** "Refaça todo o sistema e a apresentação em inglês."
**O que a IA errou:** o verificador do copiloto só lia números no formato brasileiro (1.234,5) e rejeitaria as respostas em inglês; no 3D, duas zonas ficaram com o mesmo nome ("Site"); a primeira versão espalhou imagens de manga pela tela e carregou demais o visual.
**Como corrigimos:** verificador adaptado ao formato inglês (1,234.5 · 567.3k · 29.63 M); nomes das zonas corrigidos; nomes dos dados traduzidos na exibição (data/en.json) sem mudar códigos nem cálculos, de modo que os números de controle continuam iguais; imagens trocadas por uma estampa discreta no cabeçalho. Por decisão do grupo, as siglas dos indicadores voltaram ao português (IDP, IDC, VP, VA, CR).
**Commits:** 28871a3, d332e26, bb93ec4, e42bc81, 9a28c98

### 23 · 01/12 · Léo · Ficha do grupo
**Pedido:** "Prepare a ficha do grupo em PDF para a entrega."
**O que a IA errou:** a primeira versão atribuía a Raphaël o modelo 3D, as telas de lançamento, o Supabase e os documentos D5–D7 e D9–D11, o que não batia com o histórico do repositório nem com este diário.
**Como corrigimos:** comparação da ficha com os commits e as entradas do diário; papéis reescritos com o grupo (Raphaël: preparação da apresentação, conferência dos números, semana de campo 12–13/11) e divisão da apresentação atualizada.
**Commits:** e538d47, 5d8a7c0, d7edb69, ebaacde

### 24 · 01/12–02/12 · Léo · Ajustes finais da apresentação
**Pedido:** "O gráfico de PPC do relatório não é o mesmo do sistema? Os códigos como A10, A12 e F10 não são fáceis de entender: deixe o slide 14 mais geral."
**O que a IA errou:** a uma simples pergunta sobre o gráfico de PPC, a IA já alterou o slide sem que o grupo pedisse; no slide 14, o roteiro proposto não correspondia à tabela do slide.
**Como corrigimos:** gráfico de PPC igual ao do Dashboard (mantido após discussão); slide 14 refeito em três prioridades, sem códigos, com o detalhe por semana nas notas; fornecedor F10 chamado pelo nome (Vale do Aço) nos slides; códigos R1–R12 discretos no sistema.
**Commits:** 096b7aa, 5e87f8f, 99c6d78, bc6705a (PR #18)

---

## Entradas de Raphael

| # | Data | O que pediu à IA | O que a IA errou | Como corrigiu | Commit |
|---|---|---|---|---|---|
| 14 | 27/11 | "Leia a passagem do projeto e faça tudo o que puder do seu lado": extrair as tabelas da minha parte do kit da semana de campo num guia de lançamento e preparar fichas de estudo de D5, D6, D7, D9, D10 e D11. | Nas fichas, a IA escreveu 5 restrições removidas, mas o kit traz 6 (R029, R030, R066, R068, R070, R071). | Conferência dos totais (768,4 Hh e R$ 269.743,19 sem o INDIRETO) e recontagem linha a linha da tabela de restrições; ficha corrigida. | (esta PR) |
| 15 | 28/11 | Lançar no sistema os boletins da minha parte da semana de campo e entender por que a linha "Hh apontadas até 13/11" aparecia como "–" em Dados e configuração. | A IA supôs uma causa antes de ver minhas linhas lançadas; o formulário esvaziava horas_extras após cada lançamento, e um campo vazio tornava o total de Hh não numérico. | Leitura de hhTotal em app.js e correção para contar horas_extras em branco como 0, em branch com pull request; depois, conferência na tela: 55.086,8 Hh e R$ 11.689.047,31, seis linhas ✔. | b3b3042 (PR #7) |
