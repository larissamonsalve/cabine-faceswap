import base64
from pathlib import Path
import cv2
import numpy as np
import insightface
from insightface.app import FaceAnalysis
from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

app = FastAPI(title="CulturaSwap API - Festival de Parintins")

# Libera a comunicação para o site em React conversar com o Python sem bloqueio
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Deixa a pasta 'personagens' visível para o site mostrar as miniaturas na tela
PASTA_PERSONAGENS = Path("personagens")
PASTA_PERSONAGENS.mkdir(exist_ok=True)
app.mount("/personagens", StaticFiles(directory="personagens"), name="personagens")

print("Carregando Inteligência Artificial do CulturaSwap... aguarde alguns segundos!")
detector = FaceAnalysis(name="buffalo_l")
detector.prepare(ctx_id=0, det_size=(640, 640))
trocador = insightface.model_zoo.get_model("modelos/inswapper_128.onnx", download=False)
print("IA carregada e pronta para receber fotos!")

# Catálogo contendo exclusivamente os 12 personagens encaminhados até aqui
CATALOGO = [
    {"id": "cunha_azul", "nome": "Cunhã-Poranga (Azul)", "boi": "Caprichoso", "arquivo": "cunha_azul.jpg"},
    {"id": "cunha_vermelha", "nome": "Cunhã-Poranga (Vermelha)", "boi": "Garantido", "arquivo": "cunha_vermelha.jpg"},
    {"id": "sinhazinha_azul", "nome": "Sinhazinha da Fazenda (Azul)", "boi": "Caprichoso", "arquivo": "sinhazinha_azul.jpg"},
    {"id": "sinhazinha_vermelha", "nome": "Sinhazinha da Fazenda (Vermelha)", "boi": "Garantido", "arquivo": "sinhazinha_vermelha.jpg"},
    {"id": "paje_azul", "nome": "Pajé (Azul)", "boi": "Caprichoso", "arquivo": "paje_azul.jpg"},
    {"id": "paje_vermelho", "nome": "Pajé (Vermelho)", "boi": "Garantido", "arquivo": "paje_vermelho.jpg"},
    {"id": "amo_azul", "nome": "Amo do Boi (Azul)", "boi": "Caprichoso", "arquivo": "amo_azul.jpg"},
    {"id": "amo_vermelho", "nome": "Amo do Boi (Vermelho)", "boi": "Garantido", "arquivo": "amo_vermelho.jpg"},
    {"id": "estandarte_azul", "nome": "Porta-Estandarte (Azul)", "boi": "Caprichoso", "arquivo": "estandarte_azul.jpg"},
    {"id": "estandarte_vermelha", "nome": "Porta-Estandarte (Vermelha)", "boi": "Garantido", "arquivo": "estandarte_vermelha.jpg"},
    {"id": "rainha_azul", "nome": "Rainha do Folclore (Azul)", "boi": "Caprichoso", "arquivo": "rainha_azul.jpg"},
    {"id": "rainha_vermelha", "nome": "Rainha do Folclore (Vermelha)", "boi": "Garantido", "arquivo": "rainha_vermelha.jpg"},
]

def melhorar_e_personalizar(img_trocada: np.ndarray, rosto_alvo, filtro_cor: str) -> np.ndarray:
    h, w, _ = img_trocada.shape
    x1, y1, x2, y2 = [int(v) for v in rosto_alvo.bbox]
    x1, y1 = max(0, x1), max(0, y1)
    x2, y2 = min(w, x2), min(h, y2)

    # 1. Realce de nitidez e suavização da borda do rosto
    suave = cv2.GaussianBlur(img_trocada, (0, 0), 2.0)
    img_nitida = cv2.addWeighted(img_trocada, 1.45, suave, -0.45, 0)

    mascara = np.zeros((h, w), dtype=np.float32)
    centro = ((x1 + x2) // 2, (y1 + y2) // 2)
    eixos = (int((x2 - x1) * 0.46), int((y2 - y1) * 0.52))
    cv2.ellipse(mascara, centro, eixos, 0, 0, 360, 1.0, -1)
    blur_size = max(15, ((x2 - x1) // 5) | 1)
    mascara = cv2.GaussianBlur(mascara, (blur_size, blur_size), 0)[:, :, np.newaxis]

    resultado = (img_nitida * mascara + img_trocada * (1.0 - mascara)).astype(np.uint8)

    # 2. Opções de personalização temática
    if filtro_cor == "azul_caprichoso":
        luz = np.full(resultado.shape, (255, 110, 0), dtype=np.uint8)
        resultado = cv2.addWeighted(resultado, 0.88, luz, 0.12, 0)
    elif filtro_cor == "vermelho_garantido":
        luz = np.full(resultado.shape, (20, 30, 255), dtype=np.uint8)
        resultado = cv2.addWeighted(resultado, 0.88, luz, 0.12, 0)
    elif filtro_cor == "vibrante_arena":
        hsv = cv2.cvtColor(resultado, cv2.COLOR_BGR2HSV).astype(np.float32)
        hsv[:, :, 1] = np.clip(hsv[:, :, 1] * 1.22, 0, 255)
        resultado = cv2.cvtColor(hsv.astype(np.uint8), cv2.COLOR_HSV2BGR)

    # 3. Tarja ética obrigatória identificando uso de IA
    altura_tarja = max(36, int(h * 0.045))
    tarja = resultado.copy()
    cv2.rectangle(tarja, (0, h - altura_tarja), (w, h), (0, 0, 0), -1)
    resultado = cv2.addWeighted(tarja, 0.72, resultado, 0.28, 0)

    escala = max(0.45, w / 1400)
    cv2.putText(
        resultado,
        "CulturaSwap | Imagem gerada/modificada por Inteligencia Artificial",
        (15, h - int(altura_tarja * 0.3)),
        cv2.FONT_HERSHEY_SIMPLEX,
        escala,
        (255, 255, 255),
        1,
        cv2.LINE_AA,
    )
    return resultado

def desenhar_pontos_faciais(img: np.ndarray, rosto) -> np.ndarray:
    """Gera uma prévia didática mostrando a detecção e os 5 pontos de alinhamento."""
    vis = img.copy()
    x1, y1, x2, y2 = [int(v) for v in rosto.bbox]
    cv2.rectangle(vis, (x1, y1), (x2, y2), (0, 255, 120), 2)
    for (px, py) in rosto.kps:
        cv2.circle(vis, (int(px), int(py)), 4, (0, 220, 255), -1)
    return vis

@app.get("/api/personagens")
def listar_personagens():
    disponiveis = []
    for item in CATALOGO:
        caminho = PASTA_PERSONAGENS / item["arquivo"]
        if caminho.exists():
            disponiveis.append({
                **item,
                "imagem_url": f"http://localhost:8000/personagens/{item['arquivo']}"
            })
    return disponiveis

@app.post("/api/trocar-rosto")
async def trocar_rosto(
    foto_usuario: UploadFile = File(...),
    personagem_id: str = Form(...),
    filtro_cor: str = Form("original"),
    consentimento: bool = Form(...)
):
    if not consentimento:
        raise HTTPException(
            status_code=400,
            detail="É obrigatório confirmar o consentimento de uso da fotografia."
        )

    escolhido = next((p for p in CATALOGO if p["id"] == personagem_id), None)
    if not escolhido:
        raise HTTPException(status_code=404, detail="Personagem não encontrado no catálogo.")

    caminho_personagem = PASTA_PERSONAGENS / escolhido["arquivo"]
    if not caminho_personagem.exists():
        raise HTTPException(status_code=404, detail=f"Arquivo {escolhido['arquivo']} não está na pasta personagens.")

    conteudo = await foto_usuario.read()
    bytes_np = np.frombuffer(conteudo, np.uint8)
    img_usuario = cv2.imdecode(bytes_np, cv2.IMREAD_COLOR)
    if img_usuario is None:
        raise HTTPException(status_code=400, detail="Arquivo de imagem inválido. Envie JPG ou PNG.")

    img_personagem = cv2.imread(str(caminho_personagem))

    rostos_usuario = detector.get(img_usuario)
    if len(rostos_usuario) == 0:
        raise HTTPException(
            status_code=422,
            detail="Nenhum rosto detectado na sua foto! Envie uma selfie clara e olhando de frente."
        )

    rostos_personagem = detector.get(img_personagem)
    if len(rostos_personagem) == 0:
        raise HTTPException(status_code=422, detail="Não foi possível detectar rosto no personagem escolhido.")

    meu_rosto = sorted(
        rostos_usuario,
        key=lambda r: (r.bbox[2] - r.bbox[0]) * (r.bbox[3] - r.bbox[1]),
        reverse=True
    )[0]
    rosto_alvo = rostos_personagem[0]

    bruto = trocador.get(img_personagem.copy(), rosto_alvo, meu_rosto, paste_back=True)
    final = melhorar_e_personalizar(bruto, rosto_alvo, filtro_cor)
    deteccao_preview = desenhar_pontos_faciais(img_usuario, meu_rosto)

    _, buf_final = cv2.imencode(".jpg", final, [int(cv2.IMWRITE_JPEG_QUALITY), 95])
    _, buf_det = cv2.imencode(".jpg", deteccao_preview, [int(cv2.IMWRITE_JPEG_QUALITY), 85])

    b64_final = base64.b64encode(buf_final).decode("utf-8")
    b64_det = base64.b64encode(buf_det).decode("utf-8")

    return {
        "personagem": escolhido["nome"],
        "resultado_base64": f"data:image/jpeg;base64,{b64_final}",
        "deteccao_base64": f"data:image/jpeg;base64,{b64_det}"
    }