import { useState, useEffect, useRef } from "react";
import "./App.css";

const API_URL = `http://${window.location.hostname}:8000`;

/* Ícones vetoriais autorais em traço analógico */
const IconCamera = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="ico">
    <path d="M4 8h3l2-2.5h6L17 8h3a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2Z" />
    <circle cx="12" cy="13.5" r="3.8" />
    <circle cx="18" cy="11" r="0.8" fill="currentColor" />
  </svg>
);

const IconPhoto = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="ico">
    <rect x="3" y="4" width="18" height="16" rx="2.5" />
    <circle cx="8.5" cy="9.5" r="1.5" />
    <path d="m21 15-4.5-4.5L7 20" />
  </svg>
);

const IconAperture = ({ girando = false }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={`ico ${girando ? "ico-girar" : ""}`}>
    <circle cx="12" cy="12" r="9.5" />
    <path d="m14.31 8 5.74 9.94" />
    <path d="M9.69 8h11.48" />
    <path d="m7.38 12 5.74-9.94" />
    <path d="M9.69 16 3.95 6.06" />
    <path d="M14.31 16H2.83" />
    <path d="m16.62 12-5.74 9.94" />
  </svg>
);

const IconStar = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" className="ico-mini">
    <path d="m12 2.5 2.85 5.95 6.55.9-4.77 4.58 1.15 6.52L12 17.32l-5.78 3.13 1.15-6.52L2.6 9.35l6.55-.9L12 2.5Z" />
  </svg>
);

const IconHeart = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" className="ico-mini">
    <path d="M12 20.5s-7.5-4.65-9.3-9.35C1.25 7.35 3.8 3.5 7.7 3.5c2.1 0 3.55 1.15 4.3 2.35.75-1.2 2.2-2.35 4.3-2.35 3.9 0 6.45 3.85 5 7.65-1.8 4.7-9.3 9.35-9.3 9.35Z" />
  </svg>
);

const IconFilm = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="ico">
    <rect x="2.5" y="4" width="19" height="16" rx="2" />
    <path d="M7 4v16M17 4v16M2.5 9h4.5M2.5 15h4.5M17 9h4.5M17 15h4.5" />
  </svg>
);

const IconDownload = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className="ico">
    <path d="M12 4v11m0 0-4-4m4 4 4-4" />
    <path d="M4 17v1.5A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5V17" />
  </svg>
);

const IconRetake = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className="ico">
    <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
    <path d="M3 3v5h5" />
  </svg>
);

const IconClose = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="ico">
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
);

function App() {
  const [personagens, setPersonagens] = useState([]);
  const [personagemEscolhido, setPersonagemEscolhido] = useState(null);
  const [filtroBoi, setFiltroBoi] = useState("todos"); // "todos" | "caprichoso" | "garantido"

  const [arquivoSelfie, setArquivoSelfie] = useState(null);
  const [previewSelfie, setPreviewSelfie] = useState(null);
  const [filtroCor, setFiltroCor] = useState("original");
  const [consentimento, setConsentimento] = useState(false);

  const [cameraAtiva, setCameraAtiva] = useState(false);
  const [contagem, setContagem] = useState(null);
  const [flashAtivo, setFlashAtivo] = useState(false);

  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState("");
  const [resultadoImg, setResultadoImg] = useState(null);
  const [deteccaoImg, setDeteccaoImg] = useState(null);
  const [modalAberto, setModalAberto] = useState(false);

  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const timerContagemRef = useRef(null);
  const inputArquivoRef = useRef(null);
  const inputCameraMobileRef = useRef(null);

  useEffect(() => {
    fetch(`${API_URL}/api/personagens`)
      .then((res) => res.json())
      .then((dados) => {
        const normalizados = dados.map((item) => ({
          ...item,
          imagem_url: item.imagem_url
            ? item.imagem_url.replace("http://localhost:8000", API_URL)
            : `${API_URL}/personagens/${item.arquivo}`,
        }));
        setPersonagens(normalizados);
        if (normalizados.length > 0) {
          setPersonagemEscolhido(normalizados[0]);
        }
      })
      .catch(() => {
        setErro(
          "Servidor offline. Verifique se o backend Python está rodando na porta 8000."
        );
      });
  }, []);

  useEffect(() => {
    if (cameraAtiva && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current.play().catch(() => {});
    }
  }, [cameraAtiva]);

  useEffect(() => {
    return () => pararCamera();
  }, []);

  useEffect(() => {
    const aoTeclar = (e) => {
      if (e.key === "Escape" && modalAberto) {
        setModalAberto(false);
      }
    };
    window.addEventListener("keydown", aoTeclar);
    return () => window.removeEventListener("keydown", aoTeclar);
  }, [modalAberto]);

  const pararCamera = () => {
    if (timerContagemRef.current) {
      clearInterval(timerContagemRef.current);
      timerContagemRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setContagem(null);
    setCameraAtiva(false);
  };

  const abrirCamera = async () => {
    setErro("");
    const ehMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      if (ehMobile && inputCameraMobileRef.current) {
        inputCameraMobileRef.current.click();
        return;
      }
      setErro("Câmera indisponível neste navegador. Use a opção Escolher foto.");
      return;
    }

    try {
      pararCamera();
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user",
          width: { ideal: 1280 },
          height: { ideal: 960 },
        },
        audio: false,
      });
      streamRef.current = stream;
      setCameraAtiva(true);
    } catch {
      if (ehMobile && inputCameraMobileRef.current) {
        inputCameraMobileRef.current.click();
      } else {
        setErro("Permita o acesso à câmera no navegador ou envie um arquivo.");
      }
    }
  };

  const capturarFrameVideo = () => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0) return;

    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");

    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    setFlashAtivo(true);
    setTimeout(() => setFlashAtivo(false), 420);

    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const arquivo = new File([blob], "retrato-cabine.jpg", {
          type: "image/jpeg",
        });
        if (previewSelfie) URL.revokeObjectURL(previewSelfie);
        setArquivoSelfie(arquivo);
        setPreviewSelfie(URL.createObjectURL(blob));
        setResultadoImg(null);
        setDeteccaoImg(null);
        setErro("");
        pararCamera();
      },
      "image/jpeg",
      0.92
    );
  };

  const iniciarDisparoContagem = () => {
    if (contagem !== null) return;
    let segundos = 3;
    setContagem(segundos);

    timerContagemRef.current = setInterval(() => {
      segundos -= 1;
      if (segundos > 0) {
        setContagem(segundos);
      } else {
        clearInterval(timerContagemRef.current);
        timerContagemRef.current = null;
        setContagem(null);
        capturarFrameVideo();
      }
    }, 800);
  };

  const selecionarFiltroBoi = (novoFiltro) => {
    setFiltroBoi(novoFiltro);
    if (novoFiltro !== "todos") {
      const correspondeAtual =
        personagemEscolhido &&
        personagemEscolhido.boi?.toLowerCase() === novoFiltro;
      if (!correspondeAtual) {
        const primeiroDoBoi = personagens.find(
          (p) => p.boi?.toLowerCase() === novoFiltro
        );
        if (primeiroDoBoi) {
          setPersonagemEscolhido(primeiroDoBoi);
        }
      }
    }
  };

  const personagensFiltrados = personagens.filter((p) => {
    if (filtroBoi === "todos") return true;
    return p.boi?.toLowerCase() === filtroBoi;
  });

  const aoEscolherFoto = (e) => {
    const arquivo = e.target.files?.[0];
    if (arquivo) {
      pararCamera();
      if (previewSelfie) URL.revokeObjectURL(previewSelfie);
      setArquivoSelfie(arquivo);
      setPreviewSelfie(URL.createObjectURL(arquivo));
      setResultadoImg(null);
      setDeteccaoImg(null);
      setErro("");
    }
    e.target.value = "";
  };

  const gerarTransformacao = async () => {
    if (!arquivoSelfie) {
      setErro("Capture ou escolha uma foto antes de revelar.");
      return;
    }
    if (!personagemEscolhido) {
      setErro("Selecione uma indumentária ao lado.");
      return;
    }
    if (!consentimento) {
      setErro("Confirme a caixa de autorização antes de continuar.");
      return;
    }

    setCarregando(true);
    setErro("");

    const dadosEnvio = new FormData();
    dadosEnvio.append("foto_usuario", arquivoSelfie);
    dadosEnvio.append("personagem_id", personagemEscolhido.id);
    dadosEnvio.append("filtro_cor", filtroCor);
    dadosEnvio.append("consentimento", consentimento);

    try {
      const resposta = await fetch(`${API_URL}/api/trocar-rosto`, {
        method: "POST",
        body: dadosEnvio,
      });

      const json = await resposta.json();
      if (!resposta.ok) {
        throw new Error(json.detail || "Não foi possível revelar o retrato.");
      }

      setResultadoImg(json.resultado_base64);
      setDeteccaoImg(json.deteccao_base64);
      setModalAberto(true);
    } catch (err) {
      setErro(err.message);
    } finally {
      setCarregando(false);
    }
  };

  const fazerOutraFoto = () => {
    setModalAberto(false);
    setResultadoImg(null);
    setDeteccaoImg(null);
    if (previewSelfie) URL.revokeObjectURL(previewSelfie);
    setArquivoSelfie(null);
    setPreviewSelfie(null);
    setErro("");
  };

  const indiceAtual = personagens.findIndex(
    (p) => p.id === personagemEscolhido?.id
  );

  return (
    <div className={`cabine-escura tema-${filtroBoi}`}>
      <div className="container-cabine">
        {/* CABEÇALHO ENXUTO COM LUZES DE CAMARIM / CABINE */}
        <header className="topo-cabine">
          <div className="colar-lampadas" aria-hidden="true">
            {Array.from({ length: 11 }).map((_, idx) => (
              <span key={idx} className="bulbo" />
            ))}
          </div>

          <div className="marca-cabine">
            <h1>CulturaSwap</h1>
            <p className="subtitulo-marca">Retratos Folclóricos Instantâneos</p>
          </div>
        </header>

        {/* PALCO EM DUAS COLUNAS: ESQUERDA (RETRATO) | DIREITA (INDUMENTÁRIAS) */}
        <main className="grade-principal">
          {/* ESQUERDA: CAPTURA E REVELAÇÃO */}
          <section className="painel-cabine painel-esquerdo">
            <div className="barra-titulo">
              <h2>Seu retrato</h2>
              <span className={`selo-estado ${cameraAtiva ? "ativo" : ""}`}>
                <span className="ponto-estado" />
                {cameraAtiva
                  ? "Câmera ligada"
                  : previewSelfie
                  ? "Foto carregada"
                  : "Em espera"}
              </span>
            </div>

            <div className="caixa-visor">
              <div className="tela-optica">
                <span className="mira m-tl" aria-hidden="true" />
                <span className="mira m-tr" aria-hidden="true" />
                <span className="mira m-bl" aria-hidden="true" />
                <span className="mira m-br" aria-hidden="true" />

                <span className="hud-filme hud-esq" aria-hidden="true">35MM</span>
                <span className="hud-filme hud-dir" aria-hidden="true">ISO 400</span>

                {flashAtivo && <div className="claraboia-flash" />}

                {contagem !== null && (
                  <div className="camada-contagem">
                    <div key={contagem} className="circulo-contagem">
                      {contagem}
                    </div>
                  </div>
                )}

                {cameraAtiva ? (
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="video-visor"
                  />
                ) : previewSelfie ? (
                  <img
                    src={previewSelfie}
                    alt="Prévia do seu rosto"
                    className="foto-visor"
                  />
                ) : (
                  <div className="instrucao-visor">
                    <div className="reticulo-central" aria-hidden="true">
                      <span />
                    </div>
                    <p>Enquadre o rosto de frente</p>
                    <small>Boa iluminação ajuda nos traços do retrato</small>
                  </div>
                )}
              </div>

              <div className="acoes-visor">
                {cameraAtiva ? (
                  <>
                    <button
                      type="button"
                      className="btn-mecanico btn-disparo-curto"
                      onClick={iniciarDisparoContagem}
                      disabled={contagem !== null}
                    >
                      <IconCamera />
                      <span>
                        {contagem !== null ? ` Em ${contagem}...` : "Capturar (3s)"}
                      </span>
                    </button>
                    <button
                      type="button"
                      className="btn-mecanico btn-secundario"
                      onClick={pararCamera}
                    >
                      <span>Cancelar</span>
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      className="btn-mecanico"
                      onClick={abrirCamera}
                    >
                      <IconCamera />
                      <span>Tirar foto</span>
                    </button>
                    <button
                      type="button"
                      className="btn-mecanico"
                      onClick={() => inputArquivoRef.current?.click()}
                    >
                      <IconPhoto />
                      <span>Escolher foto</span>
                    </button>
                  </>
                )}

                <input
                  ref={inputArquivoRef}
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={aoEscolherFoto}
                />
                <input
                  ref={inputCameraMobileRef}
                  type="file"
                  accept="image/*"
                  capture="user"
                  hidden
                  onChange={aoEscolherFoto}
                />
              </div>
            </div>

            <div className="bloco-ajustes">
              <div className="controle-linha">
                <label htmlFor="seletor-luz">Iluminação</label>
                <select
                  id="seletor-luz"
                  value={filtroCor}
                  onChange={(e) => setFiltroCor(e.target.value)}
                  className="seletor-escuro"
                >
                  <option value="original">Natural</option>
                  <option value="azul_caprichoso">Azul Caprichoso</option>
                  <option value="vermelho_garantido">Vermelho Garantido</option>
                  <option value="vibrante_arena">Luz de Arena</option>
                </select>
              </div>

              <label className="termo-discreto">
                <input
                  type="checkbox"
                  checked={consentimento}
                  onChange={(e) => setConsentimento(e.target.checked)}
                />
                <span>
                  Tenho autorização para usar esta foto e concordo com a marcação
                  de imagem modificada por IA.
                </span>
              </label>

              <button
                type="button"
                className="btn-revelar"
                onClick={gerarTransformacao}
                disabled={carregando}
              >
                <IconAperture girando={carregando} />
                <span>
                  {carregando
                    ? "Revelando retrato..."
                    : `Revelar • ${personagemEscolhido?.nome || "Indumentária"}`}
                </span>
              </button>

              {resultadoImg && !modalAberto && (
                <button
                  type="button"
                  className="btn-ultimo-retrato"
                  onClick={() => setModalAberto(true)}
                >
                  <IconFilm />
                  <span>Abrir último retrato revelado</span>
                </button>
              )}

              {erro && <div className="faixa-erro">{erro}</div>}
            </div>
          </section>

          {/* DIREITA: INVENTÁRIO DE INDUMENTÁRIAS */}
          <section className="painel-cabine painel-direito">
            <div className="topo-inventario">
              <h2>Indumentárias</h2>

              <div className="abas-agremiacao" role="tablist" aria-label="Filtrar por Boi">
                <button
                  type="button"
                  className={`aba-item ${filtroBoi === "todos" ? "ativa" : ""}`}
                  onClick={() => selecionarFiltroBoi("todos")}
                >
                  Todos <span className="contador-aba">{personagens.length}</span>
                </button>
                <button
                  type="button"
                  className={`aba-item aba-azul ${
                    filtroBoi === "caprichoso" ? "ativa" : ""
                  }`}
                  onClick={() => selecionarFiltroBoi("caprichoso")}
                >
                  <IconStar />
                  <span>Caprichoso</span>
                </button>
                <button
                  type="button"
                  className={`aba-item aba-vermelha ${
                    filtroBoi === "garantido" ? "ativa" : ""
                  }`}
                  onClick={() => selecionarFiltroBoi("garantido")}
                >
                  <IconHeart />
                  <span>Garantido</span>
                </button>
              </div>
            </div>

            {personagemEscolhido && (
              <div className="resumo-selecao">
                <div className="resumo-esquerda">
                  <span className="num-ficha">
                    Nº {indiceAtual >= 0 ? String(indiceAtual + 1).padStart(2, "0") : "01"}
                  </span>
                  <strong>{personagemEscolhido.nome}</strong>
                </div>
                <span
                  className={`etiqueta-boi ${
                    personagemEscolhido.boi === "Caprichoso" ? "boi-azul" : "boi-vermelho"
                  }`}
                >
                  {personagemEscolhido.boi}
                </span>
              </div>
            )}

            {personagensFiltrados.length === 0 ? (
              <div className="aviso-sem-itens">
                Nenhuma indumentária carregada. Verifique a pasta{" "}
                <code>backend/personagens</code> e o servidor Python.
              </div>
            ) : (
              <div className="janela-inventario">
                <div className="grade-figurinos">
                  {personagensFiltrados.map((p) => {
                    const num =
                      personagens.findIndex((item) => item.id === p.id) + 1;
                    const ativo = personagemEscolhido?.id === p.id;
                    const ehAzul = p.boi === "Caprichoso";

                    return (
                      <button
                        key={p.id}
                        type="button"
                        className={`slot-figurino ${
                          ehAzul ? "figurino-azul" : "figurino-vermelho"
                        } ${ativo ? "selecionado" : ""}`}
                        onClick={() => setPersonagemEscolhido(p)}
                      >
                        <div className="slot-barra-topo">
                          <span className="slot-num">
                            {String(num).padStart(2, "0")}
                          </span>
                          <span
                            className={`icone-boi-slot ${
                              ehAzul ? "cor-azul" : "cor-vermelha"
                            }`}
                          >
                            {ehAzul ? <IconStar /> : <IconHeart />}
                          </span>
                        </div>

                        <div className="quadro-imagem-slot">
                          <img src={p.imagem_url} alt={p.nome} loading="lazy" />
                        </div>

                        <div className="nome-figurino">{p.nome}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </section>
        </main>
      </div>

      {/* MODAL ESCURO DE REVELAÇÃO (ESTILO SAÍDA DE CABINE) */}
      {modalAberto && resultadoImg && (
        <div
          className="modal-fundo"
          role="dialog"
          aria-modal="true"
          aria-labelledby="titulo-retrato-modal"
          onClick={(e) => {
            if (e.target === e.currentTarget) setModalAberto(false);
          }}
        >
          <div className="conjunto-impressao">
            <div className="boca-reveladora">
              <div className="boca-status">
                <span className="led-verde" />
                <span>FOTOGRAFIA REVELADA</span>
              </div>
              <button
                type="button"
                className="btn-icone-fechar"
                onClick={() => setModalAberto(false)}
                aria-label="Fechar janela"
              >
                <IconClose />
              </button>
            </div>

            <div className="papel-fotografico-escuro">
              <div className="topo-papel">
                <div>
                  <h3 id="titulo-retrato-modal">{personagemEscolhido?.nome}</h3>
                </div>
                <span
                  className={`etiqueta-boi ${
                    personagemEscolhido?.boi === "Caprichoso"
                      ? "boi-azul"
                      : "boi-vermelho"
                  }`}
                >
                  {personagemEscolhido?.boi}
                </span>
              </div>

              <div className="grade-revelacao">
                <div className="quadro-principal">
                  <div className="moldura-interna-foto">
                    <img src={resultadoImg} alt="Retrato folclórico revelado" />
                  </div>
                  <div className="rodape-filme">
                    <span>PARINTINS • AM</span>
                    <span>
                      ITEM #{indiceAtual >= 0 ? String(indiceAtual + 1).padStart(2, "0") : "01"}
                    </span>
                  </div>
                </div>

                <div className="coluna-negativos">
                  <div className="quadro-negativo">
                    <span>Original</span>
                    <img src={previewSelfie} alt="Foto enviada" />
                  </div>

                  {deteccaoImg && (
                    <div className="quadro-negativo">
                      <span>Mapeamento</span>
                      <img src={deteccaoImg} alt="Alinhamento de pontos" />
                    </div>
                  )}
                </div>
              </div>

              <div className="acoes-modal">
                <button
                  type="button"
                  className="btn-acao-modal btn-outra-modal"
                  onClick={fazerOutraFoto}
                >
                  <IconRetake />
                  <span>Fazer outra</span>
                </button>

                <a
                  href={resultadoImg}
                  download={`culturaswap-${personagemEscolhido?.id || "retrato"}.jpg`}
                  className="btn-acao-modal btn-baixar-modal"
                >
                  <IconDownload />
                  <span>Baixar foto</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;