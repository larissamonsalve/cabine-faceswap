import cv2
import numpy as np
import insightface
from insightface.app import FaceAnalysis

def melhorar_nitidez_e_bordas(img_original: np.ndarray, img_trocada: np.ndarray, rosto_alvo) -> np.ndarray:
    """Suaviza a borda da 'colagem' e aumenta a nitidez na região do rosto."""
    h, w, _ = img_trocada.shape
    x1, y1, x2, y2 = [int(v) for v in rosto_alvo.bbox]

    # Garante que as coordenadas estão dentro da imagem
    x1, y1 = max(0, x1), max(0, y1)
    x2, y2 = min(w, x2), min(h, y2)

    # 1. Aplica nitidez (Unsharp Mask) na imagem trocada para compensar os 128px
    suave = cv2.GaussianBlur(img_trocada, (0, 0), 2.0)
    img_nitida = cv2.addWeighted(img_trocada, 1.45, suave, -0.45, 0)

    # 2. Cria uma máscara oval suave (degradê nas bordas) só na área do rosto
    mascara = np.zeros((h, w), dtype=np.float32)
    centro = ((x1 + x2) // 2, (y1 + y2) // 2)
    eixos = (int((x2 - x1) * 0.46), int((y2 - y1) * 0.52))
    cv2.ellipse(mascara, centro, eixos, 0, 0, 360, 1.0, -1)

    # Borra bastante a borda da máscara para a pele misturar sem linha marcada
    blur_size = max(15, ((x2 - x1) // 5) | 1)  # sempre número ímpar
    mascara = cv2.GaussianBlur(mascara, (blur_size, blur_size), 0)
    mascara_3d = mascara[:, :, np.newaxis]

    # Mistura o rosto nítido no centro com a foto original nas bordas externas
    combinada = (img_nitida * mascara_3d + img_trocada * (1.0 - mascara_3d)).astype(np.uint8)
    return combinada

print("1. Acordando o detector de rostos...")
detector = FaceAnalysis(name="buffalo_l")
detector.prepare(ctx_id=0, det_size=(640, 640))

print("2. Carregando o modelo de troca de rosto...")
trocador = insightface.model_zoo.get_model("modelos/inswapper_128.onnx", download=False)

minha_foto = cv2.imread("personagens/minha_selfie.jpg")
foto_personagem = cv2.imread("personagens/cunha_azul.jpg")

if minha_foto is None or foto_personagem is None:
    print("ERRO: Confira se 'minha_selfie.jpg' e 'cunha_azul.jpg' estão na pasta 'personagens'!")
    exit()

rostos_selfie = detector.get(minha_foto)
rostos_personagem = detector.get(foto_personagem)

if len(rostos_selfie) == 0 or len(rostos_personagem) == 0:
    print("Ops! Não encontrei rosto em uma das fotos.")
else:
    print("3. Fazendo a troca e melhorando a qualidade...")
    meu_rosto = sorted(
        rostos_selfie,
        key=lambda r: (r.bbox[2] - r.bbox[0]) * (r.bbox[3] - r.bbox[1]),
        reverse=True
    )[0]
    rosto_alvo = rostos_personagem[0]

    # Troca básica
    bruto = trocador.get(foto_personagem.copy(), rosto_alvo, meu_rosto, paste_back=True)

    # Pós-processamento para tirar o aspecto borrado / colado
    resultado = melhorar_nitidez_e_bordas(foto_personagem, bruto, rosto_alvo)

    # Tarja obrigatória de IA
    altura, largura, _ = resultado.shape
    altura_tarja = max(36, int(altura * 0.045))
    tarja = resultado.copy()
    cv2.rectangle(tarja, (0, altura - altura_tarja), (largura, altura), (0, 0, 0), -1)
    resultado = cv2.addWeighted(tarja, 0.7, resultado, 0.3, 0)

    escala_fonte = max(0.45, largura / 1400)
    cv2.putText(
        resultado,
        "CulturaSwap | Imagem modificada por Inteligencia Artificial",
        (15, altura - int(altura_tarja * 0.3)),
        cv2.FONT_HERSHEY_SIMPLEX,
        escala_fonte,
        (255, 255, 255),
        1,
        cv2.LINE_AA
    )

    cv2.imwrite("resultado_melhorado.jpg", resultado)
    print("SUCESSO! Compare 'resultado_teste.jpg' com o novo 'resultado_melhorado.jpg'!")