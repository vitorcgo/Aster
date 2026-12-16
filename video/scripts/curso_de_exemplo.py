"""Gera o material de exemplo de uma disciplina: slides (pptx), apostila (pdf) e uma prova antiga (docx)."""
import sys
from pathlib import Path

from docx import Document
from docx.shared import Pt
from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.util import Emu, Inches, Pt as PPt

OUT = Path(sys.argv[1])
OUT.mkdir(parents=True, exist_ok=True)
PROF = "Inteligência Artificial · Prof.ª Marina Lopes · 2026/1"

AULAS = {
    "Aula 01 - Introdução à IA": [
        ("O que é Inteligência Artificial", ["Área que estuda agentes que percebem o ambiente e agem para atingir objetivos", "Quatro visões: pensar como humano, agir como humano, pensar racionalmente, agir racionalmente", "Teste de Turing (1950): a máquina se passa por humano numa conversa por texto"]),
        ("Linha do tempo", ["1956: conferência de Dartmouth cunha o termo Inteligência Artificial", "1970 e 1987: invernos da IA, com cortes de financiamento", "2012: AlexNet vence a ImageNet e populariza o aprendizado profundo", "2017: artigo Attention Is All You Need apresenta o Transformer"]),
        ("Agentes inteligentes", ["Agente = sensores + atuadores + função de agente", "Ambiente PEAS: desempenho, ambiente, atuadores, sensores", "Ambientes podem ser observáveis, determinísticos, episódicos, estáticos e discretos (ou não)"]),
        ("Tipos de agente", ["Reativo simples: regra condição-ação", "Baseado em modelo: guarda um estado interno do mundo", "Baseado em objetivos e baseado em utilidade", "Agente com aprendizado: crítico, elemento de aprendizado e gerador de problemas"]),
        ("IA fraca e IA forte", ["IA fraca (estreita): resolve uma tarefa específica", "IA forte (geral): capacidade cognitiva ampla, ainda hipotética", "Exemplos de IA estreita: tradutores, recomendação, reconhecimento de voz"]),
        ("Para a próxima aula", ["Ler capítulo 2 do Russell & Norvig", "Classificar três ambientes do dia a dia usando PEAS"]),
    ],
    "Aula 02 - Busca e Heurísticas": [
        ("Problemas de busca", ["Estado inicial, ações, modelo de transição, teste de objetivo e custo de caminho", "Espaço de estados representado como grafo", "Solução = sequência de ações do estado inicial ao objetivo"]),
        ("Busca sem informação", ["Busca em largura (BFS): completa, ótima com custo uniforme, memória O(b^d)", "Busca em profundidade (DFS): memória O(bm), não é ótima", "Custo uniforme: expande o nó de menor custo g(n)"]),
        ("Busca com informação", ["Busca gulosa: expande o nó de menor h(n)", "A*: f(n) = g(n) + h(n)", "A* é ótima quando a heurística é admissível (nunca superestima o custo)"]),
        ("Heurísticas admissíveis", ["Distância em linha reta no mapa de rotas", "Quebra-cabeça de 8 peças: peças fora do lugar e distância de Manhattan", "Heurística consistente: h(n) ≤ custo(n, n') + h(n')"]),
        ("Busca local", ["Subida de encosta (hill climbing) e o problema dos máximos locais", "Têmpera simulada aceita pioras com probabilidade decrescente", "Algoritmos genéticos: seleção, cruzamento e mutação"]),
    ],
    "Aula 03 - Aprendizado de Máquina": [
        ("Tipos de aprendizado", ["Supervisionado: exemplos rotulados (classificação e regressão)", "Não supervisionado: agrupamento e redução de dimensionalidade", "Por reforço: o agente aprende com recompensas"]),
        ("Overfitting e underfitting", ["Overfitting: o modelo decora o treino e erra em dados novos", "Underfitting: o modelo é simples demais para os dados", "Divisão treino, validação e teste para medir generalização"]),
        ("Regularização", ["L2 (ridge) penaliza pesos grandes", "L1 (lasso) zera pesos pouco úteis", "Dropout e parada antecipada em redes neurais"]),
        ("Árvores de decisão", ["Divisões escolhidas pelo ganho de informação (entropia) ou índice de Gini", "Fáceis de interpretar, mas tendem a sobreajustar", "Random Forest combina muitas árvores com bagging"]),
        ("Validação cruzada", ["k-fold: divide os dados em k partes e treina k vezes", "Média das k medidas estima o desempenho real", "Estratificada mantém a proporção das classes"]),
    ],
    "Aula 04 - Redes Neurais": [
        ("O perceptron", ["Soma ponderada das entradas mais um viés", "Função de ativação degrau decide a saída", "Só separa classes linearmente separáveis (não resolve XOR)"]),
        ("Funções de ativação", ["Sigmoide: saída entre 0 e 1, sofre com gradiente que desaparece", "Tanh: saída entre -1 e 1, centrada em zero", "ReLU: max(0, x), simples e padrão nas camadas ocultas", "Softmax: transforma a saída em probabilidades que somam 1"]),
        ("Retropropagação", ["Passo para frente calcula a saída e a perda", "Passo para trás aplica a regra da cadeia camada por camada", "Os gradientes dizem como ajustar cada peso"]),
        ("Gradiente descendente", ["w ← w − η · ∂L/∂w, onde η é a taxa de aprendizado", "Taxa alta demais diverge; baixa demais demora", "Variações: SGD, mini-batch, momento e Adam"]),
        ("Funções de perda", ["Erro quadrático médio para regressão", "Entropia cruzada para classificação", "A perda mede o quanto a previsão erra o rótulo"]),
        ("Redes convolucionais", ["Filtros detectam bordas, texturas e formas", "Pooling reduz a dimensão mantendo o essencial", "Usadas em visão computacional: AlexNet, VGG, ResNet"]),
    ],
    "Aula 05 - Processamento de Linguagem Natural": [
        ("Pipeline de PLN", ["Tokenização, normalização e remoção de stopwords", "Stemming corta o sufixo; lematização volta à forma do dicionário", "Etiquetagem morfossintática e reconhecimento de entidades"]),
        ("Representação de texto", ["Bag of words ignora a ordem das palavras", "TF-IDF valoriza termos frequentes no documento e raros na coleção", "Embeddings (word2vec, GloVe) põem palavras parecidas perto no espaço vetorial"]),
        ("Modelos de linguagem", ["Preveem a próxima palavra dada a sequência anterior", "n-gramas contam sequências de n palavras", "Perplexidade mede o quanto o modelo se surpreende com o texto"]),
        ("Redes recorrentes", ["RNN passa um estado oculto de palavra em palavra", "LSTM e GRU usam portões para lembrar dependências longas", "Processamento sequencial dificulta o paralelismo"]),
    ],
    "Aula 06 - Transformers e Atenção": [
        ("Atenção", ["Cada token olha para todos os outros e decide quanto importar de cada um", "Atenção(Q, K, V) = softmax(QKᵀ / √d) · V", "Consultas (Q), chaves (K) e valores (V) são projeções aprendidas"]),
        ("Atenção multi-cabeça", ["Várias atenções em paralelo, cada uma aprende uma relação diferente", "Resultados concatenados e projetados de volta", "Codificação posicional informa a ordem dos tokens"]),
        ("Codificador e decodificador", ["BERT usa só o codificador: bom para entender e classificar texto", "GPT usa só o decodificador: gera texto da esquerda para a direita", "T5 usa os dois: transforma texto em texto"]),
        ("Grandes modelos de linguagem", ["Pré-treino em trilhões de tokens prevendo o próximo token", "Ajuste fino com instruções e com feedback humano (RLHF)", "Janela de contexto limita quanto texto o modelo vê de uma vez"]),
        ("Limitações", ["Alucinação: resposta fluente, mas inventada", "Conhecimento congelado na data do treino", "Vieses herdados dos dados de treino"]),
    ],
    "Aula 07 - RAG e Agentes": [
        ("Geração aumentada por recuperação", ["RAG busca trechos relevantes antes de gerar a resposta", "Reduz alucinação porque a resposta se apoia em fontes", "Permite citar a página de onde veio cada informação"]),
        ("Indexação", ["Documentos divididos em pedaços (chunks) com sobreposição", "Cada pedaço vira um vetor (embedding) ou entra num índice BM25", "Busca híbrida combina palavras-chave e similaridade semântica"]),
        ("Agentes com ferramentas", ["O modelo decide qual ferramenta chamar e com quais argumentos", "Ciclo ReAct: pensar, agir, observar, repetir", "Ferramentas comuns: busca, calculadora, leitura de página, código"]),
        ("Avaliação de RAG", ["Recall@k: a página certa aparece entre as k primeiras?", "Fidelidade: a resposta só afirma o que está nas fontes?", "Relevância da resposta para a pergunta feita"]),
        ("Cuidados", ["Injeção de prompt escondida nos documentos", "Fontes desatualizadas ou contraditórias", "Custo e latência de várias chamadas ao modelo"]),
    ],
    "Aula 08 - Avaliação de Modelos": [
        ("Matriz de confusão", ["Verdadeiro positivo, falso positivo, verdadeiro negativo e falso negativo", "Base para quase todas as métricas de classificação", "Mostra que tipo de erro o modelo comete"]),
        ("Precisão e revocação", ["Precisão = VP / (VP + FP): dos que eu disse sim, quantos eram", "Revocação = VP / (VP + FN): dos que eram, quantos eu achei", "F1 é a média harmônica entre precisão e revocação"]),
        ("Curva ROC e AUC", ["ROC compara taxa de verdadeiros e de falsos positivos em cada limiar", "AUC = 1 é perfeito; AUC = 0,5 é chute", "Em classes desbalanceadas prefira a curva precisão-revocação"]),
        ("Métricas de regressão", ["MAE: erro absoluto médio", "RMSE pune mais os erros grandes", "R² mede quanto da variância o modelo explica"]),
    ],
}

ACCENT = RGBColor(0x1F, 0x4E, 0x79)
SOFT = RGBColor(0xE8, 0xF0, 0xF8)


def deck(title: str, slides: list) -> None:
    prs = Presentation()
    prs.slide_width, prs.slide_height = Inches(13.333), Inches(7.5)
    blank = prs.slide_layouts[6]

    def text(slide, x, y, w, h, value, size, bold=False, color=RGBColor(0x22, 0x22, 0x22)):
        frame = slide.shapes.add_textbox(x, y, w, h).text_frame
        frame.word_wrap = True
        run = frame.paragraphs[0].add_run()
        run.text = value
        run.font.size, run.font.bold, run.font.color.rgb = PPt(size), bold, color
        return frame

    cover = prs.slides.add_slide(blank)
    band = cover.shapes.add_shape(MSO_SHAPE.RECTANGLE, 0, 0, prs.slide_width, prs.slide_height)
    band.fill.solid(); band.fill.fore_color.rgb = ACCENT; band.line.fill.background()
    number, name = title.split(" - ", 1)
    text(cover, Inches(0.9), Inches(2.3), Inches(11), Inches(0.6), number.upper(), 20, True, RGBColor(0xA9, 0xC8, 0xE8))
    text(cover, Inches(0.9), Inches(2.9), Inches(11), Inches(1.4), name, 48, True, RGBColor(0xFF, 0xFF, 0xFF))
    text(cover, Inches(0.9), Inches(4.6), Inches(11), Inches(0.6), PROF, 18, False, RGBColor(0xDD, 0xE8, 0xF4))

    for index, (heading, bullets) in enumerate(slides, start=2):
        slide = prs.slides.add_slide(blank)
        bar = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, 0, 0, Inches(0.25), prs.slide_height)
        bar.fill.solid(); bar.fill.fore_color.rgb = ACCENT; bar.line.fill.background()
        text(slide, Inches(0.8), Inches(0.5), Inches(11.5), Inches(1), heading, 36, True, ACCENT)
        frame = slide.shapes.add_textbox(Inches(0.8), Inches(1.8), Inches(11.6), Inches(4.8)).text_frame
        frame.word_wrap = True
        for position, bullet in enumerate(bullets):
            paragraph = frame.paragraphs[0] if position == 0 else frame.add_paragraph()
            paragraph.space_after = PPt(14)
            run = paragraph.add_run()
            run.text = f"•  {bullet}"
            run.font.size = PPt(24)
            run.font.color.rgb = RGBColor(0x2A, 0x2A, 0x2A)
        text(slide, Inches(0.8), Inches(6.85), Inches(9), Inches(0.4), PROF, 11, False, RGBColor(0x88, 0x88, 0x88))
        text(slide, Inches(12.2), Inches(6.85), Inches(0.8), Inches(0.4), str(index), 11, False, RGBColor(0x88, 0x88, 0x88))
    prs.save(OUT / f"{title}.pptx")


def exam() -> None:
    doc = Document()
    doc.styles["Normal"].font.size = Pt(11)
    doc.add_heading("Inteligência Artificial — Prova 1 (2025/2)", level=1)
    doc.add_paragraph("Prof.ª Marina Lopes · Duração: 100 minutos · Sem consulta. Questões 1 a 8 valem 1 ponto; a questão 9 vale 2 pontos.")
    questions = [
        ("Um agente que guarda um estado interno do mundo para decidir suas ações é chamado de agente:", ["reativo simples", "baseado em modelo", "aleatório", "de utilidade negativa"]),
        ("Sobre a busca A*, é correto afirmar que:", ["usa apenas o custo g(n)", "é ótima quando a heurística é admissível", "sempre usa menos memória que a DFS", "não precisa de função heurística"]),
        ("Um modelo com 99% de acerto no treino e 60% no teste provavelmente sofre de:", ["underfitting", "overfitting", "vazamento de rótulos no teste", "falta de épocas de treino"]),
        ("Qual função de ativação transforma a saída em probabilidades que somam 1?", ["ReLU", "Tanh", "Softmax", "Degrau"]),
        ("No gradiente descendente, uma taxa de aprendizado alta demais tende a:", ["convergir mais devagar", "fazer o treino divergir", "zerar os gradientes", "eliminar o overfitting"]),
        ("O TF-IDF dá mais peso a termos que são:", ["frequentes em todos os documentos", "frequentes no documento e raros na coleção", "stopwords", "nomes próprios"]),
        ("No Transformer, a atenção é calculada como:", ["softmax(QKᵀ/√d)·V", "max(0, x)", "VP/(VP+FP)", "g(n)+h(n)"]),
        ("Revocação (recall) mede:", ["dos que o modelo disse sim, quantos eram", "dos que eram positivos, quantos o modelo achou", "a área sob a curva ROC", "o erro absoluto médio"]),
    ]
    for number, (stem, options) in enumerate(questions, start=1):
        doc.add_paragraph(f"{number}. {stem}")
        for letter, option in zip("abcd", options):
            doc.add_paragraph(f"({letter}) {option}")
    doc.add_paragraph("9. (Discursiva) Explique o que é RAG e por que ele reduz alucinações em modelos de linguagem. Dê um exemplo de ferramenta que um agente pode chamar.")
    doc.save(OUT / "Prova 1 - 2025-2.docx")


for name, content in AULAS.items():
    deck(name, content)
exam()
print(sorted(p.name for p in OUT.iterdir()))
