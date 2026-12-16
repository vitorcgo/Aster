# Vídeo de demonstração do Aster

Projeto [Remotion](https://www.remotion.dev) do vídeo em [`docs/video/aster-demo.mp4`](../docs/video/aster-demo.mp4): 1920×1080, 30 fps, cerca de 1min36, narrado em português com a voz neural do Edge (pt-BR-ThalitaMultilingualNeural).

Todas as telas são gravações do sistema real rodando com modelos da NVIDIA (Qwen 4, Kimi K3.1 e Nemotron 3 Ultra) em cima de um curso de exemplo (oito aulas em PPTX e PDF e uma prova antiga em DOCX).

## Cenas

| Cena | O que mostra |
| --- | --- |
| Abertura | 15 PDFs e slides caindo numa pilha: semana de prova |
| Marca | o mascote e o nome |
| Envio | os oito arquivos enviados de uma vez |
| Ao vivo | a pergunta e os eventos do SSE (`POST /api/tutor/runs`) chegando um a um, lado a lado com a tela |
| Modelos | Gemini, ChatGPT e os modelos da NVIDIA; a fila que troca de modelo sem perder as fontes |
| Simulado | a prova antiga analisada e as questões novas no mesmo formato |
| Laboratório | o SSE cru e a rede neural treinando no navegador |
| Fim | logos e o endereço do repositório |

## Renderizar

```bash
npm install
npx remotion studio          # pré-visualização
npx remotion render AsterDemo out/aster-demo.mp4
```

Os clipes em `public/clips/` não vão para o Git (são ~120 MB). Para gravá-los de novo, com a API e o site rodando em `127.0.0.1:3000`:

```bash
python scripts/curso_de_exemplo.py /tmp/curso            # precisa de python-pptx e python-docx
node scripts/gravar.js /tmp/gravacao /tmp/curso          # Playwright + screencast do Chrome
python scripts/montar_clipes.py /tmp/gravacao public/clips
```

Cada clipe também precisa de `public/clips/<clipe>-last.jpg`, o quadro do fim do último corte da cena, que fica na janela quando o vídeo do corte acaba (`ffmpeg -ss <fim do corte> -i <clipe>.mp4 -frames:v 1 <clipe>-last.jpg`).

Os tempos dos cortes de cada cena (`src/scenes/*.tsx`) foram ajustados para essas gravações; uma gravação nova pede ajustar os cortes.

Narração e efeitos:

```bash
python scripts/narracao.py public/voz scripts/roteiro.json   # edge-tts
python scripts/efeitos.py public/sfx                          # numpy: whoosh, clique, ding, trilha
```

Depois de gerar a narração, copie os `public/voz/*.json` (tempo de cada palavra, usados nas legendas) para `src/voz/`.

Fontes Geist e IBM Plex Mono (OFL, licenças em `public/fonts/`). Logos dos fornecedores de [@lobehub/icons](https://github.com/lobehub/lobe-icons) (MIT).
