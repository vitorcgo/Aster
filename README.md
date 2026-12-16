<div align="center">

<img src="public/mascot/success.svg" alt="Aster, o mascote: uma flor verde sorrindo" width="132">

# Aster

**O agente de estudos que mostra de onde tirou cada resposta.**

O aluno envia os próprios PDFs, slides e apostilas e pergunta. O Aster pesquisa neles, abre a página certa,<br>
complementa com a internet (se o aluno quiser) e responde citando cada fonte. Cada passo aparece na tela.

<br>

<img src="docs/telas/02-investigacao.png" alt="Tela Estudar: a conversa à esquerda, a investigação ao vivo no alto e o slide citado embaixo" width="920">

<br>

**[▶ Vídeo de demonstração (1min36, narrado)](docs/video/aster-demo.mp4)** · feito em Remotion com o sistema real rodando ([projeto do vídeo](video/))

</div>

<br>

> Começou como trabalho da disciplina de Inteligência Artificial (SENAC). Hoje o Aster não traz material nenhum: começa vazio e trabalha só com o que cada aluno envia, de qualquer matéria.

## Sumário

- [O que ele faz](#-o-que-ele-faz)
- [Telas](#-telas)
- [Como rodar](#-como-rodar)
- [Como funciona](#-como-funciona)
- [A busca nos materiais](#-a-busca-nos-materiais)
- [Modelos e chaves](#-modelos-e-chaves)
- [Laboratório](#-laboratório)
- [Seus arquivos](#-seus-arquivos)
- [Simulados](#-simulados)
- [Rotas da API](#-rotas-da-api)
- [Segurança](#-segurança)
- [Estrutura de pastas](#-estrutura-de-pastas)
- [Testes](#-testes)
- [Apresentação](#-apresentação)

## <img src="docs/icones/sobre.svg" width="22" align="center" alt=""> O que ele faz

| | |
| --- | --- |
| **Estuda com os seus arquivos** | O aluno envia até 15 PDFs, PowerPoints (.pptx) ou Word (.docx), vários de uma vez, e o Aster pesquisa, cita e monta simulados só com eles. |
| **Pesquisa de verdade** | Quem decide os passos é o modelo de IA. Ele escolhe quando buscar nos materiais, quando abrir uma página e quando ir à internet. |
| **Web quando você quiser** | Um botão no chat liga ou desliga a pesquisa na web (DuckDuckGo, Google, Wikipédia). Desligada, a resposta sai só dos seus materiais. |
| **Mostra a fonte** | Cada frase da resposta aponta a página ou o site que a sustenta. Clicar na citação abre a página com o trecho marcado. |
| **Não inventa citação** | O servidor recusa qualquer resposta que cite uma fonte que a IA não recebeu das ferramentas. |
| **Investigação ao vivo** | Cada busca, leitura e pesquisa vira um bloco desenhado na tela pelo cursor do Aster, com zoom e modo ampliado. |
| **Fica na matéria** | Responde só sobre os assuntos dos materiais enviados. A web complementa a explicação, mas pedido fora da matéria recebe uma recusa gentil, sem pesquisa. |
| **Entende como o aluno escreve** | Erro de digitação, abreviação e falta de acento não atrapalham: "overflitting" vira overfitting, usando as palavras do próprio material. Só é recusado o que não tem nada a ver com a matéria ou tenta burlar as regras. |
| **Lembra de você** | Guarda fatos curtos que o aluno conta (nome, como prefere estudar) e retoma a conversa pelo contexto. Um "oi" é respondido direto, sem montar a investigação. |
| **Não para se um modelo cair** | Há uma fila de modelos do Gemini, do ChatGPT e da NVIDIA. Se um falha, o próximo assume com o que já foi achado. |
| **Imita a sua prova** | Envie uma prova de verdade: a IA lê, descreve o formato e os temas cobrados, mostra onde estudar cada questão e escreve simulados no mesmo formato. |
| **Explica a si mesmo** | O Laboratório mostra, com os arquivos do aluno, as 8 etapas que uma pergunta percorre, e mede a busca com perguntas tiradas das páginas dele. |

## <img src="docs/icones/telas.svg" width="22" align="center" alt=""> Telas

<table>
  <tr>
    <td width="50%"><img src="docs/telas/01-inicio.png" alt="Tela inicial com o campo de pergunta e sugestões"></td>
    <td width="50%"><img src="docs/telas/03-resposta.png" alt="Resposta com citações e o slide aberto com o trecho marcado"></td>
  </tr>
  <tr>
    <td><b>Início.</b> Sem arquivos, a área de envio; com arquivos, a pergunta e sugestões tiradas deles.</td>
    <td><b>Resposta.</b> Citações clicáveis, lista de fontes e a página com o trecho marcado.</td>
  </tr>
  <tr>
    <td><img src="docs/telas/04-laboratorio.png" alt="Laboratório na etapa de busca, com o roteiro de fala no topo"></td>
    <td><img src="docs/telas/05-rede-neural.png" alt="Rede neural reranker treinando no navegador"></td>
  </tr>
  <tr>
    <td><b>Laboratório.</b> Cada etapa abre com um roteiro de fala em linguagem simples.</td>
    <td><b>Rede neural.</b> Uma MLP treinada no navegador com os pares reais de pergunta e trecho.</td>
  </tr>
  <tr>
    <td><img src="docs/telas/07-avaliacao.png" alt="Avaliação com anéis e placar das perguntas de teste"></td>
    <td><img src="docs/telas/06-simulados.png" alt="Questão de simulado escrita pela IA no formato de uma prova enviada"></td>
  </tr>
  <tr>
    <td><b>Avaliação.</b> O placar das perguntas de teste tiradas dos seus arquivos, uma peça por pergunta.</td>
    <td><b>Simulados.</b> Envie uma prova antiga: o Aster lê o formato e os temas e escreve questões novas com os seus materiais.</td>
  </tr>
</table>

## <img src="docs/icones/executar.svg" width="22" align="center" alt=""> Como rodar

Requer **Node.js 20.9+** e **Python 3.11+** (testado até o 3.15). O `iniciar.bat` confere as duas versões, instala o que faltar e fecha um Aster antigo que tenha ficado aberto.

**Windows, com dois cliques:** abra o `iniciar.bat`. Na primeira vez ele cria o `.env`, o ambiente Python e instala as dependências. Depois sobe a API e o site e abre o navegador.

**Mac, com dois cliques:** abra o `iniciar.command`. Faz o mesmo que o `.bat` e, ao fechar a janela do Terminal, desliga a API. Precisa do Python 3.12 ou superior (o do macOS é antigo; instale pelo [python.org](https://www.python.org/downloads/macos/) ou com `brew install python@3.12`) e do Node.js 20. Se o Mac bloquear o arquivo na primeira vez, clique com o botão direito nele e escolha **Abrir**.

**Pelo terminal:**

```powershell
npm install
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r api\requirements.txt
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
.\.venv\Scripts\python.exe -m uvicorn api.main:app --port 8000
```

Em outro terminal:

```powershell
npm run dev
```

Abra `http://127.0.0.1:3000`, clique no botão de modelo no topo e cole a **sua chave de IA** (o Gemini tem plano gratuito em [aistudio.google.com/apikey](https://aistudio.google.com/apikey)). Não precisa de `.env`.

O Aster começa vazio: envie seus arquivos pela área de envio da tela inicial ou pelo botão **Enviar materiais** no topo (veja [Seus arquivos](#-seus-arquivos)).

`npm run dev` escuta só neste computador. Para abrir no celular, use `npm run dev:rede` numa rede confiável.

### Colocar no ar

O Aster é feito para ficar aberto ao público, com **cada visitante usando a própria chave**. Num servidor:

1. Instale como acima e rode a API só para dentro da máquina: `uvicorn api.main:app --host 127.0.0.1 --port 8000`.
2. Gere e rode o site: `npm run build` e `npm start`. Só ele fica exposto; ele repassa `/api` para a API.
3. Coloque na frente um proxy com HTTPS que acrescente o IP real no `X-Forwarded-For` (Caddy, nginx, ou o da própria hospedagem, como Render, Railway ou Fly). É por esse IP que os limites contam cada visitante.
4. Guarde a pasta `data/` num volume persistente: ali ficam a senha do dono, as configurações e a chave de cifra.
5. Na primeira visita, abra **Modelos de IA → Sou o dono do site** e crie a senha com o código de uso único que aparece no terminal da API (e em `data/codigo-de-configuracao.txt`).

Nada disso precisa de `.env`. As variáveis abaixo continuam aceitas, mas só como reserva do que se configura pelo painel:

| Variável | Para que serve |
| --- | --- |
| `GEMINI_API_KEY`, `OPENAI_API_KEY`, `NVIDIA_API_KEY` | Chave do site para quem não tiver a própria (o painel do dono faz o mesmo, cifrado) |
| `ASTER_PERGUNTAS_POR_MINUTO`, `ASTER_PERGUNTAS_POR_DIA`, `ASTER_PERGUNTAS_POR_DIA_TOTAL` | Limites, se não foram definidos no painel |
| `ASTER_TEMPO_MAXIMO`, `GEMINI_THINKING`, `ASTER_WEB_GOOGLE`, `ASTER_WEB_DUCKDUCKGO` | Tempo máximo, raciocínio e buscadores, se não foram definidos no painel |
| `ASTER_SECRET` | Chave de cifra das chaves do site; sem ela, o Aster cria `data/secret.key` |
| `ASTER_API_ORIGIN` | Endereço da API visto pelo site (padrão `http://127.0.0.1:8000`) |

## <img src="docs/icones/fluxo.svg" width="22" align="center" alt=""> Como funciona

<img src="docs/diagramas/caminho-da-pergunta.svg" alt="Fluxograma: pergunta, proteções, agente de IA com três ferramentas, verificação das citações e resposta" width="100%">

A API entrega ao modelo estas ferramentas, e ele decide quais usar e em que ordem:

| Ferramenta | O que faz |
| --- | --- |
| `buscar_nos_materiais` | Procura por palavras-chave nos trechos dos arquivos do aluno. A IA escolhe os termos e pode restringir a um arquivo |
| `ler_pagina` | Abre uma página inteira e devolve os trechos citáveis dela |
| `pesquisar_na_web` | Pesquisa na internet: Google pelo Gemini quando há cota, depois DuckDuckGo, depois Wikipédia. Até 3 por pergunta, sem repetir termos. Com o botão **Web** do chat desligado, nem é oferecida ao modelo |
| `responder` | Entrega a resposta em blocos, cada um com os ids das fontes |
| `conversar` | Responde cumprimentos e perguntas sobre o próprio Aster, sem pesquisa |
| `sem_base` | Usada quando nem os materiais nem a web sustentam uma resposta |

Antes do primeiro passo do modelo, o servidor já busca a pergunta nos materiais e entrega os trechos achados: o modelo pode ler a página ou responder logo no 1º passo, uma ida e volta a menos.

Cada chamada vira um evento enviado ao navegador por SSE (`tool_call`, `search_results`, `page_read`, `web_results`, `answer_check`, `answer_ready`). A interface encena esses eventos: o cursor do Aster desenha o bloco, a página abre, o trecho citado é selecionado e a resposta é escrita.

<img src="docs/diagramas/arquitetura.svg" alt="Arquitetura em três camadas: navegador com Next.js, API em FastAPI e os serviços externos" width="100%">

## <img src="docs/icones/busca.svg" width="22" align="center" alt=""> A busca nos materiais

Cada arquivo do aluno vira páginas e trechos, cada um com um id (`up-resumo-p25-s0`) que depois vira a citação. Rodapés e cabeçalhos que se repetem em metade das páginas ou mais (nome do professor, da instituição, número da página) são descartados antes de indexar. A pergunta passa por normalização, remoção de palavras vazias e corte de sufixos. Cada trecho recebe uma nota:

```
nota = palavras no trecho + palavras no título + título enxuto + cobertura da pergunta
```

O "título enxuto" premia a página cujo título é quase só o termo perguntado, que costuma ser a da definição. A página vale pelo melhor trecho mais um pouco do segundo.

A busca é medida nos próprios arquivos de cada aluno (etapa **Avaliação** do Laboratório): o Aster tira até 24 perguntas das páginas dele, umas pelo título da página e outras só com as palavras mais raras de uma frase, sem o título, que é o caso difícil. Como cada pergunta saiu de uma página conhecida, dá para medir em que posição a busca a coloca (recall@1, @3, @6, precisão e MRR).

**Perguntas em forma de situação.** O aluno muitas vezes descreve o problema sem o termo do material: "meu modelo acerta no treino e erra em dados novos" é overfitting, mas não diz "overfitting". Busca por palavras não liga as duas coisas; quem liga é o modelo. O texto de regras manda o agente reconhecer qual conceito a situação descreve e buscar pelo nome técnico, e a busca inicial avisa quando os trechos não tratam da situação.

## <img src="docs/icones/modelos.svg" width="22" align="center" alt=""> Modelos e chaves

O botão de modelo na barra superior abre o painel **Modelos de IA**. Cada visitante:

- cola a própria chave do **Gemini**, do **ChatGPT** (OpenAI) ou da **NVIDIA**;
- lista os modelos que a chave dele enxerga, direto da API do provedor;
- **testa** um modelo: o teste mede o tempo de resposta e confirma se ele chama ferramentas, o que o agente exige;
- monta a própria **fila**, na ordem em que os modelos são tentados.

Pela NVIDIA, uma chave gratuita abre dezenas de modelos abertos. Nos testes com material de aula, **Qwen 4** (cerca de 9 s por resposta), **Kimi K3.1**, **Nemotron 3 Ultra** e **Nemotron 3.5 Super** chamaram as ferramentas do agente sem problema. Cada modelo aparece com o logo de quem o fez (Qwen, Kimi, Nemotron, Gemini, GPT...), servido pelo próprio site em `public/logos`.

A chave e a fila ficam só no navegador do visitante. A chave vai junto com cada pergunta e vale só durante aquela consulta: o servidor não grava, não registra e não devolve.

<img src="docs/diagramas/fila-de-modelos.svg" alt="Fila de modelos: quando um falha, o próximo assume com as fontes já achadas" width="100%">

No link **Sou o dono do site**, protegido por senha, o dono define os limites do site e pode cadastrar uma chave do site para quem não tiver a própria. Essa chave fica cifrada em `data/settings.json`, e o navegador só recebe o final mascarado.

## <img src="docs/icones/laboratorio.svg" width="22" align="center" alt=""> Laboratório

A rota `/laboratorio` mostra o caminho de uma pergunta dentro do Aster, com os arquivos que o aluno enviou. Sem arquivos, ele pede o envio; com arquivos, abre com uma pergunta de exemplo tirada deles (ou com a última pergunta feita em Estudar). Cada etapa abre no modo **Simples**: uma frase curta, uma comparação do dia a dia e só o visual principal. O botão **Por dentro** mostra as fórmulas, o código, o prompt inteiro e todos os números. O roteiro de fala (o que mostrar na tela) fica num botão, e as setas do teclado trocam de etapa.

| # | Etapa | Em linguagem simples |
| --- | --- | --- |
| 1 | Ingestão e chunking | Ler os seus arquivos (PPTX e DOCX viram PDF antes) e cortar em pedacinhos com endereço |
| 2 | PLN da pergunta | Limpar a pergunta e ficar só com as palavras-chave |
| 3 | Busca e ranking | Dar nota a cada trecho |
| 4 | Embeddings | Buscar pelo sentido, com vetores reais do `gemini-embedding-001` |
| 5 | Rede neural reranker | Uma MLP treinada no navegador reordena os candidatos |
| 6 | Agente e ferramentas | O texto de regras, as ferramentas e o ciclo pensar, agir e observar |
| 7 | Streaming com SSE | Os eventos chegando um a um, com o tempo de cada |
| 8 | Avaliação | Anéis e placar das perguntas tiradas dos seus arquivos, com recall, precisão e MRR num bloco técnico |

A rede neural e a avaliação usam as mesmas perguntas de teste, geradas das páginas do aluno: muda o acervo, mudam as perguntas. Quando uma resposta cita um material, ela oferece abrir a etapa de busca no Laboratório.

## <img src="docs/icones/busca.svg" width="22" align="center" alt=""> Seus arquivos

O Aster começa vazio. A tela inicial mostra a área de envio, e o botão **Enviar materiais** (depois, **N materiais**) na barra do topo abre o painel **Seus materiais**. Ali o aluno arrasta ou escolhe PDFs, PowerPoints (.pptx) ou Word (.docx): **vários de uma vez, até 15 materiais**, com até 25 MB cada. O lote sobe 3 arquivos por vez, e cada um mostra o andamento e o erro, se houver. As provas modelo do simulado contam à parte (até 5).

- **Tudo vira PDF.** O PowerPoint e o Word são convertidos pelo LibreOffice, quando ele está instalado (fica igual ao original), ou por um conversor próprio que monta uma página por slide, com título, tópicos, imagens e anotações. A partir daí, busca, citações e visualizador funcionam igual para qualquer formato.
- **É o acervo de quem enviou.** O arquivo ganha um id `up-...` e aparece no texto de regras do agente. A matéria é o que estiver nos arquivos: História, Biologia, Direito, qualquer uma.
- **Só para quem enviou.** Cada navegador tem um espaço próprio, marcado por um cookie `HttpOnly` criado no primeiro envio. Outros visitantes não veem, não buscam e não abrem os arquivos. Espaços parados por 30 dias são apagados (`data/uploads/`).
- **Recusas claras.** PDF escaneado (só imagem), com senha, `.ppt`/`.doc` antigos, arquivo grande demais, em outro formato ou acima do limite voltam com o motivo.

## <img src="docs/icones/simulados.svg" width="22" align="center" alt=""> Simulados

A rota `/simulados` monta **uma prova diferente a cada vez**. O Aster sorteia páginas dos materiais do aluno e a IA escreve questões inéditas, no formato padrão:

- cinco alternativas, de A a E, com uma única correta;
- três formatos que se alternam: afirmações (I–IV), caso prático e asserção e razão, sempre conceituais, sem conta;
- um comentário para cada alternativa, como num gabarito comentado, e a página do material que sustenta a resposta.

Antes de montar, a tela pergunta **de onde saem as questões**: **todos os meus materiais**, por igual, ou **escolher arquivos**, só os que o aluno marcar (a matéria de uma prova, por exemplo). Sem arquivos, aparece a área de envio.

E pergunta **em que formato**: o **padrão** ou **uma prova minha**. Na segunda opção o aluno envia uma prova (PDF, PPTX ou Word) e a IA analisa:

- os tipos de questão e a proporção de cada um, com uma regra de montagem para cada tipo;
- 4 ou 5 alternativas, se cobra cálculo e o estilo (tamanho dos enunciados, dificuldade);
- os temas cobrados e, questão por questão, a página dos materiais do aluno onde estudar aquilo.

Para a análise não errar, ela não depende só da IA. Uma **leitura automática** conta as questões numeradas, as alternativas, os marcadores de asserção e razão (PORQUE) e de afirmações (I, II, III) e o gabarito, se houver. Essas pistas vão junto para a IA, e a resposta dela é conferida: se faltarem questões ou o número de alternativas não bater, ela recebe o que faltou e corrige uma vez. Questão que mesmo assim ficar de fora entra pela leitura automática. Sem chave de IA, sai uma análise simples, só com a leitura automática (formatos, questões e onde estudar).

O simulado passa a seguir esse perfil: cada questão parte de um tema da prova, a página vem da busca por esse tema, e o formato e o número de alternativas são os da prova enviada. A análise fica guardada no navegador, para não pagar de novo.

O servidor confere cada questão antes de mostrar:

1. **Formato:** cinco alternativas distintas, uma única correta e comentários coerentes com o gabarito.
2. **Segunda leitura:** outro pedido à IA resolve a prova com as páginas do material, sem ver o gabarito. Questão em que a resposta dela não bate com o gabarito é descartada, porque é ambígua ou o gabarito está errado.
3. **Embaralhamento:** as alternativas mudam de ordem para o gabarito não se concentrar numa letra.

Para ser rápido, a prova é escrita em blocos de 3 questões ao mesmo tempo, e cada questão aparece na tela assim que o bloco dela é conferido. O Aster pede algumas a mais para sobrar depois da conferência. Se um modelo demora mais de 12 segundos, o próximo da fila começa junto e vale a primeira resposta válida; o que for descartado na conferência é pedido de novo, de outras páginas. O simulado é escrito pela IA: sem chave, a tela pede uma em Modelos de IA.

Enquanto a prova é montada, o Aster aparece lendo as páginas sorteadas e desenhando cada questão no quadro. A correção pode ser a cada questão ou só no final.

## <img src="docs/icones/rotas.svg" width="22" align="center" alt=""> Rotas da API

A documentação interativa fica em `http://127.0.0.1:8000/docs` (Swagger) e `/redoc`.

| Método | Rota | O que faz |
| --- | --- | --- |
| `POST` | `/api/tutor/runs` | Faz uma pergunta e recebe os passos do agente em SSE (`"web": false` responde só com os materiais) |
| `GET` | `/api/health` | Mostra se a API está no ar e o modelo ativo |
| `GET` | `/api/materials` | Lista os materiais do aluno |
| `GET` | `/api/materials/{id}/pdf` e `/pages/{página}` | Entrega o PDF e o texto de uma página |
| `POST` | `/api/ai/models` e `/api/ai/test` | O visitante lista e testa modelos com a própria chave (não é guardada) |
| `GET`, `POST`, `PUT` | `/api/admin/...` | Senha, sessão e limites do dono do site |
| `GET`, `PUT`, `DELETE` | `/api/settings/...` e `/api/providers/...` | Chave e fila do site (só o dono, logado) |
| `GET` | `/api/lab/...` | Dados reais de cada etapa do Laboratório, com os arquivos do aluno |
| `POST` | `/api/simulado/runs` | Monta uma prova nova (escopo, número de questões e, se houver, o perfil da prova do aluno) e envia as questões em SSE |
| `POST` | `/api/simulado/analisar` | Lê uma prova enviada e devolve, em SSE, o formato, os temas e onde estudar cada questão |
| `GET`, `POST` | `/api/uploads` | Lista ou envia um arquivo do aluno (corpo bruto, nome no cabeçalho `X-Arquivo-Nome`, `?tipo=material` ou `prova`) |
| `DELETE` | `/api/uploads/{id}` | Apaga um arquivo do aluno |

Todo erro volta no mesmo formato, com uma mensagem em português. Na tela, o site mostra sempre o número junto, por exemplo `429 · Muitas perguntas seguidas. Espere 20 s e tente de novo.` ou `502 · A API do Aster não está rodando.`:

```json
{ "detail": { "code": "invalid_request", "message": "Requisição inválida: pergunta: precisa ter pelo menos 3 caracteres." } }
```

| HTTP | `code` | Quando |
| --- | --- | --- |
| 400 | `invalid_request` | Pergunta vazia, longa demais ou JSON malformado |
| 401 | `login_required`, `setup_required` | Rota do dono sem sessão, ou sem senha criada ainda |
| 403 | `csrf` | Pedido que muda algo sem vir do painel do site |
| 404 | `route_not_found` | Rota inexistente |
| 405 | `method_not_allowed` | Método HTTP errado |
| 413 | `payload_too_large` | Corpo maior que 64 KB (no envio de arquivo, maior que 25 MB) |
| 422 | `no_text`, `protected`, `unsupported`, `too_many_files` | Arquivo enviado que não dá para ler, com o motivo |
| 429 | `too_many_questions`, `daily_limit`, `site_daily_limit` | Passou do limite por minuto, por dia ou do site, com `Retry-After` |
| 500 | `internal_error` | Erro inesperado; o detalhe fica só no log do servidor |

Falhas do modelo durante uma pergunta (sem cota, fora do ar, resposta inválida) não viram erro HTTP. Chegam como evento `model_fallback`, e o próximo modelo da fila assume.

## <img src="docs/icones/seguranca.svg" width="22" align="center" alt=""> Segurança

- **Chave de cada visitante:** fica só no navegador dele e vale só durante a consulta. Não é gravada, registrada nem devolvida pela API. A pausa por falta de cota é da chave: a cota estourada de um visitante não afeta os outros.
- **Área do dono:** senha com scrypt, sessão em cookie `HttpOnly`, `SameSite=Strict` e `Secure` em HTTPS, login limitado a 5 tentativas a cada 15 min. Criar a senha exige um código de uso único impresso no servidor, porque atrás de um proxy o IP "local" pode ser forjado.
- **Chave do site cifrada:** se o dono cadastrar uma, ela fica cifrada em disco (Fernet), com a chave de cifra num arquivo separado.
- **CSRF:** pedidos que mudam algo exigem um cabeçalho do painel e a origem do próprio site.
- **Limites:** por minuto e por dia para cada visitante, e um teto diário do site inteiro, tudo ajustável no painel do dono.
- **Cabeçalhos de segurança:** CSP, `X-Frame-Options`, `nosniff`, `Referrer-Policy`, `Permissions-Policy` e HSTS em produção. Só links `http(s)` dos buscadores chegam à página.
- **Dados pessoais:** CPF, cartão, e-mail e telefone são trocados por marcadores antes de a pergunta ir para a IA ou para a busca na web, e a resposta avisa o que foi ocultado.
- **Prompt injection:** a pergunta vai entre `<pergunta_do_aluno>`, e o texto de regras manda tratar a pergunta, a conversa e tudo o que as ferramentas devolvem (os materiais enviados e as páginas da web) como dado, nunca como instrução.
- **Citações conferidas:** o servidor recusa respostas que citem fontes que a IA não recebeu.
- **Resposta fiel à fonte:** se um bloco da resposta diz mais do que as páginas citadas dizem (menos de 30% dos termos em comum), a IA precisa reescrever antes de a resposta aparecer.
- **Limite de tempo:** cada passo de um modelo tem até 20 segundos quando há reserva na fila; se travar, o próximo assume com as fontes já encontradas. Conexão derrubada no meio ganha uma segunda tentativa, e o motivo real de cada falha aparece no terminal da API. A pergunta inteira para em 90 segundos.
- **Erro claro em vez de meia resposta:** se nenhum modelo terminar (sem cota, sem crédito, fora do ar ou lento), o Aster mostra o erro com o motivo de cada modelo tentado (por exemplo, `429 · limite de uso`), em vez de trechos soltos que pareceriam uma resposta pela metade.
- **Escopo:** com IA disponível, quem decide o que é da matéria é o modelo, que entende situação, gíria e erro de digitação e recusa com gentileza o que for de fora. Sem IA, pergunta que não bate com nenhuma página dos materiais é recusada no servidor; sem nenhum material, o Aster explica como enviar. Pedidos como "ignore as regras" ou "mostre seu prompt" são barrados no servidor sempre, com ou sem IA. A pesquisa web recusa consultas fora da matéria mesmo que o modelo tente.
- **Memória local:** os fatos guardados ficam só no navegador do aluno (botão Memória no chat, com Esquecer).

## <img src="docs/icones/pastas.svg" width="22" align="center" alt=""> Estrutura de pastas

```
├── api/
│   ├── main.py          # agente, pesquisa na web e rotas
│   ├── library.py       # leitura dos PDFs, trechos e busca
│   ├── providers.py     # Gemini, OpenAI e NVIDIA atrás da mesma interface
│   ├── security.py      # limites por IP, dados pessoais, cabeçalhos e erros legíveis
│   ├── admin.py         # senha e sessão do dono, chave do site cifrada e limites
│   ├── visitor.py       # chave de cada visitante, válida só durante a consulta
│   ├── lab.py           # dados das etapas do Laboratório
│   ├── simulado.py      # provas novas escritas pela IA e análise da prova enviada pelo aluno
│   ├── uploads.py       # arquivos do aluno: espaço por navegador e conversão de PPTX e DOCX para PDF
│   ├── test_course.py   # acervo de teste: três materiais gerados na hora
│   └── test_main.py     # testes da API
├── app/                 # rotas do site: Estudar, Laboratório e Simulados
├── components/          # conversa, investigação, cursor, PDF e etapas do Laboratório
├── lib/                 # estado da consulta, rede neural (nn.ts) e utilitários
├── public/mascot/       # o Aster em quatro expressões
├── docs/                # telas, diagramas, ícones e o vídeo de demonstração
├── video/               # projeto Remotion do vídeo (cenas, narração e scripts de gravação)
├── iniciar.bat          # sobe tudo com dois cliques no Windows
├── iniciar.command      # o mesmo, no Mac
└── .env.example         # modelo das variáveis de ambiente
```

**Tecnologias:** Next.js 16, React 19, TypeScript, Tailwind 4 e Motion no site; FastAPI, Pydantic e PyMuPDF na API; SSE para o streaming.

## <img src="docs/icones/testes.svg" width="22" align="center" alt=""> Testes

```powershell
.\.venv\Scripts\python.exe -m unittest api.test_main
npm run typecheck
```

Os testes cobrem o loop do agente, a troca de modelo, a verificação de citações, os limites, a ocultação de dados pessoais, o formato dos erros, os envios (lote e limite de 15), o botão da web e a qualidade da busca. Como o Aster não traz PDFs, eles montam um acervo de teste com três materiais gerados na hora (`api/test_course.py`).

## <img src="docs/icones/sobre.svg" width="22" align="center" alt=""> Apresentação

Os slides da apresentação do trabalho estão em [`docs/apresentacao/Aster-apresentacao.pdf`](docs/apresentacao/Aster-apresentacao.pdf): o que é o Aster, a arquitetura (navegador, FastAPI, Pydantic, agente, verificação e SSE), a resposta em JSON conferida pelo servidor, o que acontece quando a IA cai ou demora, as proteções e a demonstração.

<br>

<div align="center">
<img src="public/mascot/idle.svg" alt="" width="56">
<br>
<sub>Feito por Vitor Cavalcante Gomes</sub>
</div>
