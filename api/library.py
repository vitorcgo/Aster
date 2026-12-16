"""Acervo do aluno: leitura dos PDFs que ele enviou, trechos citáveis e a busca lexical usada pelo agente e pelo Laboratório."""

from __future__ import annotations

import math
import re
import threading
import unicodedata
from dataclasses import dataclass, field
from functools import lru_cache
from pathlib import Path

import pymupdf

ROOT = Path(__file__).resolve().parents[1]
SEARCH_LIMIT = 6


@dataclass(frozen=True)
class Evidence:
    id: str
    document_id: str
    title: str
    page: int
    quote: str
    heading: str

    def public(self) -> dict:
        return {
            "kind": "aula",
            "id": self.id,
            "document_id": self.document_id,
            "title": self.title,
            "page": self.page,
            "quote": self.quote,
            "pdf_url": f"/api/materials/{self.document_id}/pdf",
        }


@dataclass(frozen=True)
class PageText:
    document_id: str
    page: int
    heading: str
    text: str


@dataclass(frozen=True)
class Library:
    passages: tuple[Evidence, ...]
    pages: dict[tuple[str, int], PageText]
    documents: tuple[dict, ...]
    quote_terms: dict[str, frozenset[str]] = field(default_factory=dict)
    heading_terms: dict[str, frozenset[str]] = field(default_factory=dict)
    # o que foi lido (ids, arquivos e versões): identifica o acervo de quem consulta, para os caches
    key: tuple = ()


# Alguns PDFs são exportados com fontes que trocam ligaduras e acentos por
# caracteres de outros alfabetos. Corrigimos antes de indexar e de exibir.
GLYPH_FIXES = str.maketrans({"ﬁ": "fi", "ﬂ": "fl", "ő": "fi", "Ő": "Fi", "Ą": "fi", "ą": "fl", "Ÿ": "ê", "Ů": "—", "Ű": "–", "Ş": "“", "Ť": "”", "Ð": "—", "ł": "“", "ž": "”", "ś": "—"})


def clean_pdf_text(value: str) -> str:
    return " ".join(value.translate(GLYPH_FIXES).split()).strip(" •")


STOPWORDS = {"qual", "quais", "como", "para", "uma", "uns", "umas", "que", "dos", "das", "com", "sobre", "papel", "aula", "aulas", "isso", "esse", "essa", "este", "esta", "por", "pela", "pelo", "nos", "nas", "the", "and", "sao", "ser", "tem", "mais", "entre", "quando", "onde", "porque", "explique", "explica", "diferenca", "funciona", "serve",
             # verbos e pronomes genéricos: casavam com qualquer slide e viravam ruído
             "faz", "fazer", "feito", "faco", "fazem", "quem", "pode", "podem", "posso", "existe", "existem", "tipo", "coisa",
             "algum", "alguma", "muito", "bem", "ter", "ver", "dizer", "diz", "usar", "usa", "dar", "ficar", "fica",
             # conectivos e pronomes que entram em perguntas longas, em forma de situação
             "mas", "ante", "antes", "depois", "los", "las", "ainda", "desde", "dia", "tudo", "quase", "acontece", "acontecendo",
             "estao", "cada", "seu", "sua", "seus", "suas", "ele", "ela", "eles", "elas", "num", "numa", "aos", "pra", "sem",
             # enchimento de pedido ("eu quero saber como..."): casava com slides de exemplo que começam igual
             "quero", "queria", "gostaria", "saber", "sei", "entender", "entendo", "aprender", "preciso", "ajuda", "ajude", "duvida"}

# formas curtas que o aluno usa para o termo do slide ("front" para "frontend")
ALIASES = {"front": "fronten", "back": "backen"}

# Um trecho só é candidato se cobrir metade dos termos da pergunta (ou 3 termos, em perguntas longas).
# Medido num conjunto de perguntas com gabarito: recall@1 subiu de 58% para 65%, e perguntas fora da matéria
# deixam de "encontrar" slides por uma palavra solta.
MIN_COVERAGE = 0.5
MIN_MATCHED_TERMS = 3
# Slide cujo título é quase só o termo perguntado ("Tokenização", "O que é Function Calling?") costuma ser o da
# definição. Medido num conjunto de perguntas com gabarito: 1º lugar de 65% para 81%, top 3 de 65% para 85%, MRR de 0,71 para 0,84,
# com ganho tanto nas perguntas dos simulados quanto nas de conceitos.
TIGHT_HEADING_WEIGHT = 2.5
SECOND_PASSAGE_WEIGHT = 0.25


def stem(word: str) -> str:
    if len(word) > 4 and word.endswith("s"):
        word = word[:-1]
    for suffix in ("coes", "cao", "mente", "idade", "agem", "ismo", "ing"):
        if len(word) > len(suffix) + 3 and word.endswith(suffix):
            word = word[: -len(suffix)]
            break
    return word[:7]


def terms(value: str) -> set[str]:
    normalized = unicodedata.normalize("NFKD", value.translate(GLYPH_FIXES).lower())
    normalized = "".join(ch for ch in normalized if not unicodedata.combining(ch))
    found = {stem(word) for word in re.findall(r"[a-z0-9]{3,}", normalized) if word not in STOPWORDS}
    return {ALIASES.get(term, term) for term in found}


def material_paths() -> dict[str, Path]:
    """O acervo de quem está consultando: só os materiais que esse aluno enviou (ids com "up-")."""
    from api import uploads  # importa aqui: uploads não depende da biblioteca

    return {document_id: path for document_id, (path, _title) in uploads.material_files().items()}


def material_titles() -> dict[str, str]:
    """Nome que o aluno deu aos arquivos dele (o PDF guardado tem um nome técnico)."""
    from api import uploads

    return {document_id: title for document_id, (_path, title) in uploads.material_files().items()}


def is_upload(document_id: str) -> bool:
    return document_id.startswith("up-")


def cover_title(page: pymupdf.Page, boilerplate: set[str]) -> str:
    """O texto de letra maior da capa: em "AULA 04 / Redes Neurais", o título é a linha grande, não o rótulo.
    Vai linha a linha (o LibreOffice junta as caixas de texto da capa num bloco só) e junta as linhas do
    mesmo tamanho, para um título que quebrou em duas linhas."""
    lines: list[tuple[float, str]] = []
    for block in page.get_text("dict").get("blocks", []):
        for line in block.get("lines", []):
            spans = [span for span in line.get("spans", []) if span.get("text", "").strip()]
            if spans:
                lines.append((max(span.get("size", 0) for span in spans), clean_pdf_text(" ".join(span["text"] for span in spans))))
    lines = [(size, text) for size, text in lines if text and re.sub(r"\d+", "#", text) not in boilerplate]
    if not lines:
        return ""
    # do maior para o menor: uma sigla grande ("UFRJ") ou um número de página não servem de assunto
    for biggest in sorted({round(size) for size, _ in lines}, reverse=True)[:3]:
        title = clean_pdf_text(" ".join(text for size, text in lines if abs(round(size) - biggest) < 1))
        if 8 <= len(title) <= 110:
            return title
    return ""


def document_subject(blocks: list[str], boilerplate: set[str]) -> str:
    """O assunto do arquivo: o primeiro texto de tamanho de título na capa."""
    for raw in blocks:
        text = clean_pdf_text(raw)
        if 12 <= len(text) <= 110 and text not in boilerplate:
            return text
    return ""


def full_title(name: str, subject: str) -> str:
    """Nome do arquivo e assunto, sem repetir o assunto quando o nome já diz ("Aula 08 - Avaliação de Modelos")."""
    if not subject or terms(subject) <= terms(name):
        return name
    return f"{name} · {subject}"


def repeated_blocks(page_blocks: list[list[str]]) -> set[str]:
    """Rodapé e cabeçalho que se repetem (nome do professor, da instituição, "Página 3"): não são conteúdo.
    Vale o texto que aparece em pelo menos metade das páginas, num arquivo de 4 páginas ou mais."""
    if len(page_blocks) < 4:
        return set()
    counts: dict[str, int] = {}
    for blocks in page_blocks:
        for text in {re.sub(r"\d+", "#", clean_pdf_text(raw)) for raw in blocks}:
            if text:
                counts[text] = counts.get(text, 0) + 1
    return {text for text, count in counts.items() if count >= len(page_blocks) / 2}


@dataclass(frozen=True)
class _Document:
    info: dict
    passages: tuple[Evidence, ...]
    pages: dict[tuple[str, int], PageText]
    quote_terms: dict[str, frozenset[str]]
    heading_terms: dict[str, frozenset[str]]


@lru_cache(maxsize=64)
def _read_document(document_id: str, path_text: str, title_override: str, _mtime: int, _size: int) -> _Document | None:
    """Lê um PDF uma vez só (por versão do arquivo), com limite: muitos alunos não enchem a memória."""
    path = Path(path_text)
    passages: list[Evidence] = []
    pages: dict[tuple[str, int], PageText] = {}
    try:
        with pymupdf.open(path) as document:
            page_blocks = [[block[4] for block in page.get_text("blocks", sort=True) if block[4] and block[4].strip()] for page in document]
            page_count = document.page_count
            boilerplate = repeated_blocks(page_blocks)
            cover = cover_title(document[0], boilerplate) if page_count else ""

        def is_content(raw: str) -> bool:
            return re.sub(r"\d+", "#", clean_pdf_text(raw)) not in boilerplate

        subject = (cover or document_subject(page_blocks[0], boilerplate)) if page_blocks else ""
        name = title_override or path.stem
        title = full_title(name, subject)
        info = {"id": document_id, "title": name, "subject": subject, "pages": page_count, "upload": is_upload(document_id)}
        for page_number, all_blocks in enumerate(page_blocks, start=1):
            blocks = [raw for raw in all_blocks if is_content(raw)]
            heading = cover if page_number == 1 and cover else (clean_pdf_text(blocks[0])[:120] if blocks else "")
            body = [clean_pdf_text(raw) for raw in blocks]
            pages[(document_id, page_number)] = PageText(document_id, page_number, heading, "\n".join(line for line in body if line))
            index = 0
            for raw in blocks:
                for paragraph in re.split(r"\n\s*•\s*", raw):
                    text = clean_pdf_text(paragraph)
                    for sentence in re.split(r"(?<=[.!?])\s+(?=[A-ZÁÉÍÓÚÂÊÔÃÕÇ0-9])", text):
                        sentence = sentence.strip()
                        if len(sentence) < 40 or len(sentence) > 600:
                            continue
                        passages.append(Evidence(f"{document_id}-p{page_number}-s{index}", document_id, title, page_number, sentence, heading))
                        index += 1
    except Exception as error:
        print(f"[aster] não consegui ler {path.name}: {type(error).__name__}: {error}")
        return None
    return _Document(
        info, tuple(passages), pages,
        {item.id: frozenset(terms(item.quote)) for item in passages},
        {item.id: frozenset(terms(item.heading)) for item in passages},
    )


@lru_cache(maxsize=16)
def _build_library(signature: tuple[tuple, ...]) -> Library:
    passages: list[Evidence] = []
    pages: dict[tuple[str, int], PageText] = {}
    documents: list[dict] = []
    quote_terms: dict[str, frozenset[str]] = {}
    heading_terms: dict[str, frozenset[str]] = {}
    for entry in signature:
        document_id, path_text, mtime, size = entry[:4]
        title = entry[4] if len(entry) > 4 else ""
        read = _read_document(document_id, path_text, title, mtime, size)
        if read is None:
            continue
        documents.append(read.info)
        passages += read.passages
        pages.update(read.pages)
        quote_terms.update(read.quote_terms)
        heading_terms.update(read.heading_terms)
    return Library(tuple(passages), pages, tuple(documents), quote_terms, heading_terms, signature)


_library_lock = threading.Lock()


def library() -> Library:
    titles = material_titles()
    signature = tuple((document_id, str(path), path.stat().st_mtime_ns, path.stat().st_size, titles.get(document_id, "")) for document_id, path in material_paths().items() if path.exists())
    with _library_lock:
        return _build_library(signature)


def evidence_index() -> tuple[Evidence, ...]:
    return library().passages


@dataclass(frozen=True)
class Scored:
    """Um trecho candidato e as partes da pontuação lexical, para a busca e para o Laboratório."""
    item: Evidence
    score: float
    content: frozenset[str]
    heading: frozenset[str]
    coverage: float
    length: int


def rank_candidates(query: str, document_id: str | None = None, limit: int = SEARCH_LIMIT, per_page_limit: int = 2, relaxed: bool = False) -> list[Scored]:
    wanted = terms(query)
    if not wanted:
        return []
    ranked: list[Scored] = []
    lib = library()
    for item in lib.passages:
        if document_id and item.document_id != document_id:
            continue
        item_terms = lib.quote_terms[item.id]
        content = wanted & item_terms
        heading = wanted & lib.heading_terms[item.id]
        if not content and not heading:
            continue
        coverage = len(content | heading) / len(wanted)
        if coverage < MIN_COVERAGE and len(content | heading) < (2 if relaxed else MIN_MATCHED_TERMS):
            continue
        # termos em comum pesam mais em trechos curtos; o título do slide e a cobertura da pergunta somam
        score = 2.4 * len(content) / math.sqrt(max(4, len(item_terms))) + 1.2 * len(heading) / len(wanted) + coverage
        if heading:
            score += TIGHT_HEADING_WEIGHT * len(heading) / len(lib.heading_terms[item.id])
        if re.match(r"^\d+\s", item.quote):
            score -= .3
        ranked.append(Scored(item, score, frozenset(content), frozenset(heading), coverage, len(item_terms)))
    # a página vale pelo melhor trecho, com um pouco do segundo: um slide inteiro sobre o tema ganha de uma frase solta
    best: dict[tuple[str, int], list[float]] = {}
    for row in ranked:
        best.setdefault((row.item.document_id, row.item.page), []).append(row.score)
    page_score = {key: max(scores) + SECOND_PASSAGE_WEIGHT * (sorted(scores)[-2] if len(scores) > 1 else 0) for key, scores in best.items()}
    ranked.sort(key=lambda row: (page_score[(row.item.document_id, row.item.page)], row.score), reverse=True)
    result: list[Scored] = []
    per_page: dict[tuple[str, int], int] = {}
    for row in ranked:
        key = (row.item.document_id, row.item.page)
        if per_page.get(key, 0) >= per_page_limit:
            continue
        per_page[key] = per_page.get(key, 0) + 1
        result.append(row)
        if len(result) >= limit:
            break
    return result


def search(query: str, document_id: str | None = None, limit: int = SEARCH_LIMIT) -> list[Evidence]:
    return [row.item for row in rank_candidates(query, document_id, limit)]


def search_relaxed(query: str, document_id: str | None = None, limit: int = SEARCH_LIMIT) -> list[Evidence]:
    """Segunda tentativa de uma consulta longa que não achou nada: aceita trechos com pelo menos 2 termos dela."""
    return [row.item for row in rank_candidates(query, document_id, limit, relaxed=True)]


def page_passages(document_id: str, page: int) -> list[Evidence]:
    return [item for item in evidence_index() if item.document_id == document_id and item.page == page]


def page_payload(document_id: str, page: int) -> dict:
    lib = library()
    text = lib.pages.get((document_id, page))
    passages = page_passages(document_id, page)
    title = passages[0].title if passages else next((full_title(doc["title"], doc["subject"]) for doc in lib.documents if doc["id"] == document_id), document_id)
    return {
        "document_id": document_id,
        "title": title,
        "page": page,
        "heading": text.heading if text else "",
        "pdf_url": f"/api/materials/{document_id}/pdf",
        "passages": [item.public() for item in passages],
    }
