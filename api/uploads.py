"""Arquivos que o próprio aluno envia: materiais de estudo (PDF, PPTX, DOCX) e provas para o simulado imitar.

Cada navegador tem um espaço próprio, identificado por um cookie HttpOnly criado no primeiro envio. Os arquivos
de um aluno só aparecem para ele: entram no acervo (busca, citações, simulados) só nas consultas dele.

Tudo vira PDF ao chegar: o PPTX e o DOCX são convertidos (pelo LibreOffice, se houver, ou por um conversor
próprio que monta uma página por slide), e assim a busca, as citações e o visualizador funcionam igual para qualquer formato.
"""

from __future__ import annotations

import asyncio
import contextvars
import io
import json
import re
import secrets
import shutil
import subprocess
import tempfile
import threading
import time
import unicodedata
import zipfile
from html import escape
from pathlib import Path
from typing import Literal
from urllib.parse import unquote
from xml.etree import ElementTree

import pymupdf
from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import JSONResponse

from api import security

ROOT = Path(__file__).resolve().parents[1]
UPLOADS = ROOT / "data" / "uploads"
COOKIE = "aster_espaco"
SPACE_PATTERN = re.compile(r"^[a-f0-9]{32}$")
HEADER = "x-aster-upload"

MAX_BYTES = 25 * 1024 * 1024
MAX_PAGES = 300
# materiais de estudo por aluno (dá para enviar todos de uma vez, em lote); as provas modelo contam à parte
MAX_FILES = 15
MAX_EXAMS = 5
# espaços sem uso há mais tempo que isso são apagados no próximo envio de qualquer pessoa
RETENTION_SECONDS = 30 * 24 * 3600
COOKIE_SECONDS = 180 * 24 * 3600
CONVERT_TIMEOUT = 120
MAX_IMAGE_BYTES = 8 * 1024 * 1024
# o LibreOffice pesa: no máximo duas conversões ao mesmo tempo
_converting = threading.BoundedSemaphore(2)
# marca de uso do espaço: renovada no máximo uma vez por dia, é por ela que os espaços parados são apagados
USE_MARK = ".uso"
EXTENSIONS = {".pdf": "PDF", ".pptx": "PowerPoint", ".docx": "Word"}
Kind = Literal["material", "prova"]

# um lote inteiro (15 materiais) e algumas provas cabem com folga numa hora
upload_limiter = security.RateLimiter(60, window=3600)
_lock = threading.Lock()
_space: contextvars.ContextVar[str | None] = contextvars.ContextVar("aster_space", default=None)


# ---------------------------------------------------------------- espaço do visitante

class SpaceMiddleware:
    """Liga o espaço do visitante (pelo cookie) durante a requisição inteira, inclusive no streaming."""

    def __init__(self, app) -> None:
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            return await self.app(scope, receive, send)
        token = _space.set(space_from_cookie(dict(scope.get("headers") or []).get(b"cookie", b"").decode("latin-1")))
        try:
            await self.app(scope, receive, send)
        finally:
            _space.reset(token)


def space_from_cookie(header: str) -> str | None:
    for part in header.split(";"):
        name, _, value = part.strip().partition("=")
        if name == COOKIE and SPACE_PATTERN.match(value):
            return value
    return None


def current_space() -> str | None:
    return _space.get()


class use_space:
    """Para os testes e para tarefas fora de uma requisição: `with uploads.use_space(espaco): ...`"""

    def __init__(self, space: str | None) -> None:
        self.space = space
        self.token: contextvars.Token | None = None

    def __enter__(self) -> "use_space":
        self.token = _space.set(self.space)
        return self

    def __exit__(self, *_exc) -> None:
        if self.token is not None:
            _space.reset(self.token)


def space_dir(space: str) -> Path:
    return UPLOADS / space


def read_meta(path: Path) -> dict | None:
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
        return data if isinstance(data, dict) and (path.with_suffix(".pdf")).exists() else None
    except (OSError, ValueError):
        return None


_entries_cache: dict[str, tuple[int, list[dict]]] = {}


def entries(space: str | None = None) -> list[dict]:
    """Arquivos do espaço, do mais antigo para o mais novo. A lista só é relida do disco quando a pasta muda."""
    space = space if space is not None else current_space()
    if not space:
        return []
    folder = space_dir(space)
    try:
        version = folder.stat().st_mtime_ns
    except OSError:
        return []
    cached = _entries_cache.get(space)
    if cached and cached[0] == version:
        return cached[1]
    found = sorted((meta for path in folder.glob("*.json") if (meta := read_meta(path))), key=lambda meta: meta.get("created", 0))
    if len(_entries_cache) > 2000:
        _entries_cache.clear()
    _entries_cache[space] = (version, found)
    mark_use(folder)
    return found


def mark_use(folder: Path) -> None:
    mark = folder / USE_MARK
    try:
        if not mark.exists() or time.time() - mark.stat().st_mtime > 24 * 3600:
            mark.touch()
    except OSError:
        pass


def material_files(space: str | None = None) -> dict[str, tuple[Path, str]]:
    """Materiais de estudo do espaço: id -> (PDF, título). As provas enviadas ficam fora do acervo."""
    space = space if space is not None else current_space()
    if not space:
        return {}
    return {meta["id"]: (space_dir(space) / f"{meta['id']}.pdf", meta["title"]) for meta in entries(space) if meta.get("kind") == "material"}


def find(document_id: str, kind: Kind | None = None) -> tuple[Path, dict] | None:
    space = current_space()
    if not space or not re.fullmatch(r"up-[a-z0-9-]{1,60}", document_id):
        return None
    meta = read_meta(space_dir(space) / f"{document_id}.json")
    if not meta or (kind and meta.get("kind") != kind):
        return None
    return space_dir(space) / f"{document_id}.pdf", meta


def public(meta: dict) -> dict:
    return {key: meta.get(key) for key in ("id", "title", "kind", "format", "pages", "created", "converted")}


def purge_old() -> None:
    if not UPLOADS.exists():
        return
    now = time.time()
    for folder in UPLOADS.iterdir():
        try:
            if not folder.is_dir():
                continue
            mark = folder / USE_MARK
            last = max(folder.stat().st_mtime, mark.stat().st_mtime if mark.exists() else 0)
            if now - last > RETENTION_SECONDS:
                shutil.rmtree(folder, ignore_errors=True)
                _entries_cache.pop(folder.name, None)
        except OSError:
            continue


# ---------------------------------------------------------------- conversão para PDF

class UnreadableFile(ValueError):
    def __init__(self, code: str, message: str) -> None:
        super().__init__(message)
        self.code = code
        self.message = message


NS = {
    "a": "http://schemas.openxmlformats.org/drawingml/2006/main",
    "p": "http://schemas.openxmlformats.org/presentationml/2006/main",
    "r": "http://schemas.openxmlformats.org/officeDocument/2006/relationships",
    "w": "http://schemas.openxmlformats.org/wordprocessingml/2006/main",
    "rel": "http://schemas.openxmlformats.org/package/2006/relationships",
}
R_ID = f"{{{NS['r']}}}id"
R_EMBED = f"{{{NS['r']}}}embed"
IMAGE_TYPES = {".png", ".jpg", ".jpeg", ".gif", ".bmp", ".tif", ".tiff"}


def _xml(archive: zipfile.ZipFile, name: str) -> ElementTree.Element | None:
    try:
        info = archive.getinfo(name)
    except KeyError:
        return None
    # arquivos XML gigantes dentro do zip são recusados (proteção contra "zip bomb")
    if info.file_size > 20 * 1024 * 1024:
        raise UnreadableFile("too_large", "O arquivo tem partes grandes demais para ler.")
    return ElementTree.fromstring(archive.read(name))


def _rels(archive: zipfile.ZipFile, part: str) -> dict[str, str]:
    folder, _, name = part.rpartition("/")
    root = _xml(archive, f"{folder}/_rels/{name}.rels")
    if root is None:
        return {}
    found = {}
    for rel in root.findall("rel:Relationship", NS):
        target = rel.get("Target", "")
        if rel.get("TargetMode") == "External":
            continue
        # caminho relativo à pasta da parte ("../media/image1.png")
        parts = (target.lstrip("/").split("/") if target.startswith("/") else (folder.split("/") + target.split("/")))
        clean: list[str] = []
        for piece in parts:
            if piece == "..":
                if clean:
                    clean.pop()
            elif piece and piece != ".":
                clean.append(piece)
        found[rel.get("Id", "")] = "/".join(clean)
    return found


def _paragraph_text(paragraph: ElementTree.Element) -> str:
    pieces = []
    for node in paragraph.iter():
        if node.tag in (f"{{{NS['a']}}}t", f"{{{NS['w']}}}t") and node.text:
            pieces.append(node.text)
        elif node.tag in (f"{{{NS['a']}}}br", f"{{{NS['w']}}}br", f"{{{NS['w']}}}tab"):
            pieces.append(" ")
    return " ".join("".join(pieces).split())


def pptx_slides(data: bytes) -> list[dict]:
    """Título, linhas (com nível de recuo), imagens e anotações de cada slide, na ordem da apresentação."""
    try:
        archive = zipfile.ZipFile(io.BytesIO(data))
    except zipfile.BadZipFile:
        raise UnreadableFile("unreadable", "Não consegui abrir esse PowerPoint. Salve de novo como .pptx e tente outra vez.") from None
    with archive:
        presentation = _xml(archive, "ppt/presentation.xml")
        if presentation is None:
            raise UnreadableFile("unreadable", "Esse arquivo não parece um PowerPoint (.pptx).")
        rels = _rels(archive, "ppt/presentation.xml")
        order = [rels.get(item.get(R_ID, ""), "") for item in presentation.iterfind("p:sldIdLst/p:sldId", NS)]
        if len(order) > MAX_PAGES:
            raise UnreadableFile("too_many_pages", f"A apresentação tem {len(order)} slides; o limite é {MAX_PAGES}.")
        slides = []
        for part in order:
            root = _xml(archive, part) if part else None
            if root is None:
                continue
            slide_rels = _rels(archive, part)
            title, lines, images = "", [], []
            for shape in root.iter(f"{{{NS['p']}}}sp"):
                placeholder = shape.find("p:nvSpPr/p:nvPr/p:ph", NS)
                is_title = placeholder is not None and placeholder.get("type") in ("title", "ctrTitle")
                for paragraph in shape.iterfind(".//a:p", NS):
                    text = _paragraph_text(paragraph)
                    if not text:
                        continue
                    if is_title and not title:
                        title = text
                        continue
                    props = paragraph.find("a:pPr", NS)
                    lines.append((int(props.get("lvl", "0")) if props is not None and props.get("lvl", "0").isdigit() else 0, text))
            # tabelas ficam em graphicFrame, fora dos p:sp
            for frame in root.iter(f"{{{NS['p']}}}graphicFrame"):
                for row in frame.iterfind(".//a:tr", NS):
                    cells = [" ".join(_paragraph_text(p) for p in cell.iterfind(".//a:p", NS)).strip() for cell in row.iterfind("a:tc", NS)]
                    if any(cells):
                        lines.append((0, " | ".join(cells)))
            for blip in root.iter(f"{{{NS['a']}}}blip"):
                target = slide_rels.get(blip.get(R_EMBED, ""), "")
                if Path(target).suffix.lower() in IMAGE_TYPES and target not in images:
                    try:
                        # ícones e marcadores ficam de fora; imagens enormes também
                        if 6 * 1024 <= archive.getinfo(target).file_size <= MAX_IMAGE_BYTES:
                            images.append(target)
                    except KeyError:
                        continue
            notes = ""
            notes_part = next((target for target in slide_rels.values() if "notesSlide" in target), "")
            notes_root = _xml(archive, notes_part) if notes_part else None
            if notes_root is not None:
                notes = " ".join(text for paragraph in notes_root.iterfind(".//a:p", NS) if (text := _paragraph_text(paragraph)) and not text.isdigit())
            slides.append({"title": title, "lines": lines, "images": [archive.read(name) for name in images[:2]], "notes": notes[:1500]})
        return slides


def docx_blocks(data: bytes) -> list[tuple[str, str]]:
    """Parágrafos do Word com o tipo (titulo, item ou texto), na ordem do documento, tabelas incluídas."""
    try:
        archive = zipfile.ZipFile(io.BytesIO(data))
    except zipfile.BadZipFile:
        raise UnreadableFile("unreadable", "Não consegui abrir esse Word. Salve de novo como .docx e tente outra vez.") from None
    with archive:
        root = _xml(archive, "word/document.xml")
    if root is None:
        raise UnreadableFile("unreadable", "Esse arquivo não parece um Word (.docx).")
    body = root.find("w:body", NS)
    blocks: list[tuple[str, str]] = []
    for node in list(body) if body is not None else []:
        if node.tag == f"{{{NS['w']}}}tbl":
            for row in node.iterfind(".//w:tr", NS):
                cells = [" ".join(_paragraph_text(p) for p in cell.iterfind(".//w:p", NS)).strip() for cell in row.iterfind("w:tc", NS)]
                if any(cells):
                    blocks.append(("texto", " | ".join(cells)))
            continue
        if node.tag != f"{{{NS['w']}}}p":
            continue
        text = _paragraph_text(node)
        if not text:
            continue
        style = node.find("w:pPr/w:pStyle", NS)
        style_name = (style.get(f"{{{NS['w']}}}val", "") if style is not None else "").lower()
        if re.match(r"(heading|t[ií]tulo|title)", style_name):
            blocks.append(("titulo", text))
        elif node.find("w:pPr/w:numPr", NS) is not None or "list" in style_name:
            blocks.append(("item", text))
        else:
            blocks.append(("texto", text))
    return blocks


SLIDE_CSS = """
* { font-family: sans-serif; color: #1d2b22; }
h1 { font-size: 30px; margin: 0 0 14px 0; color: #134e2c; }
p { font-size: 19px; margin: 0 0 7px 0; line-height: 1.3; }
p.l1 { margin-left: 26px; font-size: 17px; }
p.l2 { margin-left: 52px; font-size: 16px; }
p.notes { font-size: 13px; color: #5b6b60; margin-top: 16px; }
"""

DOC_CSS = """
* { font-family: sans-serif; color: #1d2b22; }
h2 { font-size: 17px; margin: 14px 0 6px 0; color: #134e2c; }
p { font-size: 11.5px; margin: 0 0 6px 0; line-height: 1.4; }
p.item { margin-left: 16px; }
"""


def slides_to_pdf(slides: list[dict]) -> bytes:
    """Um slide por página (16:9): título no alto, os tópicos e as imagens do slide ao lado."""
    document = pymupdf.open()
    width, height, margin = 960, 540, 40
    for number, slide in enumerate(slides, start=1):
        page = document.new_page(width=width, height=height)
        text_right = width - margin
        if slide["images"]:
            text_right = width * 0.6
            slot = (height - 2 * margin - 12 * (len(slide["images"]) - 1)) / len(slide["images"])
            for position, image in enumerate(slide["images"]):
                top = margin + position * (slot + 12)
                try:
                    page.insert_image(pymupdf.Rect(width * 0.62, top, width - margin, top + slot), stream=image, keep_proportion=True)
                except Exception:
                    continue
        lines = "".join(f"<p class=\"l{min(level, 2)}\">{'• ' if level == 0 else '– '}{escape(text)}</p>" for level, text in slide["lines"])
        notes = f"<p class=\"notes\">Anotações: {escape(slide['notes'])}</p>" if slide["notes"] else ""
        html = f"<h1>{escape(slide['title'] or f'Slide {number}')}</h1>{lines}{notes}"
        # o texto encolhe até caber no slide (no máximo pela metade)
        page.insert_htmlbox(pymupdf.Rect(margin, margin, text_right, height - 24), html, css=SLIDE_CSS, scale_low=0.45)
        page.insert_text((width - margin - 30, height - 12), str(number), fontsize=9, color=(0.45, 0.5, 0.47))
    data = document.tobytes(garbage=3, deflate=True)
    document.close()
    return data


def blocks_to_pdf(blocks: list[tuple[str, str]]) -> bytes:
    """Texto corrido do Word em páginas A4. Cada título começa um bloco novo, para a página ter um título claro."""
    html = "".join(f"<h2>{escape(text)}</h2>" if kind == "titulo" else f"<p class=\"{'item' if kind == 'item' else ''}\">{'• ' if kind == 'item' else ''}{escape(text)}</p>" for kind, text in blocks)
    story = pymupdf.Story(html=html, user_css=DOC_CSS)
    buffer = io.BytesIO()
    writer = pymupdf.DocumentWriter(buffer)
    mediabox = pymupdf.paper_rect("a4")
    where = mediabox + (56, 56, -56, -56)
    more = True
    pages = 0
    while more and pages < MAX_PAGES:
        device = writer.begin_page(mediabox)
        more, _ = story.place(where)
        story.draw(device)
        writer.end_page()
        pages += 1
    writer.close()
    return buffer.getvalue()


def soffice_to_pdf(data: bytes, extension: str) -> bytes | None:
    """Conversão fiel pelo LibreOffice, quando ele está instalado. None se não houver ou se falhar."""
    binary = shutil.which("soffice") or shutil.which("libreoffice")
    if not binary:
        return None
    with _converting, tempfile.TemporaryDirectory(prefix="aster-") as folder:
        source = Path(folder) / f"arquivo{extension}"
        source.write_bytes(data)
        try:
            subprocess.run(
                [binary, f"-env:UserInstallation=file://{Path(folder) / 'perfil'}", "--headless", "--norestore", "--convert-to", "pdf", "--outdir", folder, str(source)],
                capture_output=True, timeout=CONVERT_TIMEOUT, check=False,
            )
        except (OSError, subprocess.TimeoutExpired):
            return None
        result = Path(folder) / "arquivo.pdf"
        return result.read_bytes() if result.exists() and result.stat().st_size > 0 else None


def to_pdf(data: bytes, extension: str) -> tuple[bytes, str]:
    """Converte o arquivo enviado em PDF. Devolve (PDF, como foi convertido)."""
    if extension == ".pdf":
        if not data.startswith(b"%PDF"):
            raise UnreadableFile("unreadable", "Esse arquivo não parece um PDF.")
        return data, "original"
    if extension == ".pptx":
        slides = pptx_slides(data)
        if not slides:
            raise UnreadableFile("empty", "Não achei nenhum slide nesse PowerPoint.")
        converted = soffice_to_pdf(data, extension)
        return (converted, "libreoffice") if converted else (slides_to_pdf(slides), "aster")
    if extension == ".docx":
        blocks = docx_blocks(data)
        if not blocks:
            raise UnreadableFile("empty", "Esse Word está vazio.")
        converted = soffice_to_pdf(data, extension)
        return (converted, "libreoffice") if converted else (blocks_to_pdf(blocks), "aster")
    raise UnreadableFile("unsupported", "Envie um PDF, um PowerPoint (.pptx) ou um Word (.docx).")


def check_pdf(data: bytes) -> tuple[int, str]:
    """Confere se o PDF abre e tem texto. Devolve (páginas, assunto da primeira página)."""
    try:
        document = pymupdf.open(stream=data, filetype="pdf")
    except Exception:
        raise UnreadableFile("unreadable", "Não consegui abrir esse PDF. Ele pode estar corrompido.") from None
    with document:
        if document.needs_pass:
            raise UnreadableFile("protected", "Esse PDF tem senha. Tire a proteção e envie de novo.")
        if document.page_count == 0:
            raise UnreadableFile("empty", "Esse PDF não tem páginas.")
        if document.page_count > MAX_PAGES:
            raise UnreadableFile("too_many_pages", f"O arquivo tem {document.page_count} páginas; o limite é {MAX_PAGES}.")
        characters = sum(len(page.get_text("text").strip()) for page in document)
        if characters < max(80, 15 * document.page_count):
            raise UnreadableFile("no_text", "Esse arquivo parece escaneado (só imagem, sem texto selecionável). Envie a versão digital, ou passe um OCR antes.")
        return document.page_count, ""


def slugify(name: str) -> str:
    plain = unicodedata.normalize("NFKD", name.lower()).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", plain).strip("-")[:40] or "arquivo"


def clean_title(name: str) -> str:
    stem = Path(name).stem
    return " ".join(re.sub(r"[_]+", " ", stem).split())[:80] or "Arquivo sem nome"


def store(space: str, name: str, data: bytes, kind: Kind) -> dict:
    """Converte, confere e guarda um arquivo no espaço. Levanta UnreadableFile com uma mensagem para o aluno."""
    extension = Path(name).suffix.lower()
    if extension in (".ppt", ".doc"):
        raise UnreadableFile("unsupported", "Formato antigo. Salve como .pptx ou .docx e envie de novo.")
    if extension not in EXTENSIONS:
        raise UnreadableFile("unsupported", "Envie um PDF, um PowerPoint (.pptx) ou um Word (.docx).")
    limit = MAX_FILES if kind == "material" else MAX_EXAMS

    def check_room() -> None:
        if sum(1 for meta in entries(space) if meta.get("kind") == kind) >= limit:
            what = "materiais" if kind == "material" else "provas"
            raise UnreadableFile("too_many_files", f"Você já enviou {limit} {what}, o máximo. Apague algum para enviar outro.")

    check_room()  # antes de converter: não gasta a conversão à toa
    pdf, converted = to_pdf(data, extension)
    pages, _ = check_pdf(pdf)
    folder = space_dir(space)
    with _lock:
        check_room()
        folder.mkdir(parents=True, exist_ok=True)
        base = f"up-{slugify(Path(name).stem)}"
        document_id, counter = base, 2
        while (folder / f"{document_id}.json").exists():
            document_id = f"{base}-{counter}"
            counter += 1
        meta = {"id": document_id, "title": clean_title(name), "kind": kind, "format": EXTENSIONS[extension], "pages": pages, "created": time.time(), "converted": converted, "original": Path(name).name[:160]}
        (folder / f"{document_id}.pdf").write_bytes(pdf)
        (folder / f"{document_id}.json").write_text(json.dumps(meta, ensure_ascii=False), encoding="utf-8")
        folder.touch()
    return meta


def remove(space: str, document_id: str) -> bool:
    folder = space_dir(space)
    if not re.fullmatch(r"up-[a-z0-9-]{1,60}", document_id):
        return False
    with _lock:
        meta = folder / f"{document_id}.json"
        if not meta.exists():
            return False
        meta.unlink(missing_ok=True)
        (folder / f"{document_id}.pdf").unlink(missing_ok=True)
    return True


def pdf_text(path: Path, limit: int = 60000) -> str:
    """Texto do PDF, página por página, para a IA analisar uma prova."""
    parts = []
    with pymupdf.open(path) as document:
        for number, page in enumerate(document, start=1):
            parts.append(f"[página {number}]\n{page.get_text('text', sort=True).strip()}")
            if sum(len(part) for part in parts) > limit:
                break
    return "\n\n".join(parts)[:limit]


# ---------------------------------------------------------------- rotas

router = APIRouter(prefix="/api/uploads")


def _guard(request: Request) -> None:
    """Pedido que muda algo precisa vir da página do Aster (cabeçalho próprio e mesma origem)."""
    from api.admin import _same_origin

    if request.headers.get(HEADER) != "1" or not _same_origin(request):
        raise HTTPException(status_code=403, detail={"code": "csrf", "message": "Pedido recusado: ele não veio da página do Aster."})


@router.get("")
def list_uploads():
    return {"files": [public(meta) for meta in entries()], "limit": MAX_FILES, "exam_limit": MAX_EXAMS, "max_mb": MAX_BYTES // (1024 * 1024)}


@router.post("")
async def upload(request: Request, tipo: Kind = "material"):
    _guard(request)
    wait = upload_limiter.check(security.client_ip(request))
    if wait is not None:
        raise HTTPException(status_code=429, detail={"code": "too_many_uploads", "message": f"Muitos arquivos seguidos. Espere {max(1, wait // 60)} min e tente de novo."}, headers={"Retry-After": str(wait)})
    name = unquote(request.headers.get("x-arquivo-nome", "")).strip().replace("\\", "/").split("/")[-1]
    if not name:
        raise HTTPException(status_code=400, detail={"code": "invalid_request", "message": "Faltou o nome do arquivo."})
    chunks, size = [], 0
    async for chunk in request.stream():
        size += len(chunk)
        if size > MAX_BYTES:
            raise HTTPException(status_code=413, detail={"code": "payload_too_large", "message": f"O arquivo passou de {MAX_BYTES // (1024 * 1024)} MB."})
        chunks.append(chunk)
    if not size:
        raise HTTPException(status_code=400, detail={"code": "invalid_request", "message": "O arquivo chegou vazio."})
    space = current_space()
    fresh = space is None
    if fresh:
        space = secrets.token_hex(16)
    try:
        await asyncio.to_thread(purge_old)
        meta = await asyncio.to_thread(store, space, name, b"".join(chunks), tipo)
    except UnreadableFile as problem:
        raise HTTPException(status_code=422, detail={"code": problem.code, "message": problem.message}) from None
    response = JSONResponse({"file": public(meta)}, status_code=201)
    if fresh:
        secure = request.headers.get("x-forwarded-proto", request.url.scheme) == "https"
        response.set_cookie(COOKIE, space, max_age=COOKIE_SECONDS, httponly=True, samesite="lax", secure=secure, path="/")
    return response


@router.delete("/{document_id}")
def delete_upload(document_id: str, request: Request):
    _guard(request)
    space = current_space()
    if not space or not remove(space, document_id):
        raise HTTPException(status_code=404, detail={"code": "not_found", "message": "Arquivo não encontrado."})
    return {"ok": True}
