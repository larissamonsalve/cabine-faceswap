# CulturaSwap — Cabine Fotográfica Folclórica com FaceSwap (PWA)

Aplicação web responsiva com estrutura de **Progressive Web App (PWA)** inspirada no **Festival Folclórico de Parintins**, desenvolvida para a disciplina de **Inteligência Artificial e Computacional**. O projeto combina uma interface em modo escuro no estilo cabine fotográfica analógica com um *backend* em **FastAPI** e um *pipeline* de visão computacional baseado em **InsightFace** (`buffalo_l` e `inswapper_128.onnx`) e **OpenCV**.

## Sumário

* [1. O Problema](#1-o-problema)
* [2. O Projeto e o Diferencial da Solução](#2-o-projeto-e-o-diferencial-da-solução)
* [3. Demonstração da Interface (Screenshots)](#3-demonstração-da-interface-screenshots)
* [4. Arquitetura e Integração](#4-arquitetura-e-integração)
* [5. Tecnologias Utilizadas](#5-tecnologias-utilizadas)
* [6. Técnica de IA e Pipeline de Visão Computacional](#6-técnica-de-ia-e-pipeline-de-visão-computacional)
* [7. Base de Dados e Catálogo de Indumentárias](#7-base-de-dados-e-catálogo-de-indumentárias)
* [8. Avaliação do Modelo, Experimentos e Análise](#8-avaliação-do-modelo-experimentos-e-análise)
* [9. Resultados Obtidos](#9-resultados-obtidos)
* [10. Limitações e Trabalhos Futuros](#10-limitações-e-trabalhos-futuros)
* [11. Ética, Privacidade e Conformidade](#11-ética-privacidade-e-conformidade)
* [12. Como Executar Localmente e Testar no Celular](#12-como-executar-localmente-e-testar-no-celular)
* [13. Estrutura de Diretórios](#13-estrutura-de-diretórios)

## 1. O Problema

Experiências interativas de caracterização temática em eventos culturais costumam depender de maquiagem física, figurinos presenciais ou filtros genéricos de redes sociais sem aderência ao repertório local. Por outro lado, soluções abertas de *face swapping* raramente vêm acompanhadas de:

* Interface temática e intuitiva voltada a um evento cultural específico;
* Fluxo de captura e visualização adequado para telas móveis e cabines interativas;
* Mecanismos nativos de governança (consentimento explícito e rotulagem visível de conteúdo sintetizado por IA).

O **CulturaSwap** aborda esse cenário como um estudo de caso aplicado de visão computacional: permitir que o usuário se veja caracterizado em figurinos inspirados no Festival de Parintins por meio de troca facial automatizada, mantendo transparência sobre o uso de IA.

## 2. O Projeto e o Diferencial da Solução

O **CulturaSwap** é uma cabine fotográfica digital em modo escuro que permite:

1. **Capturar ou enviar uma selfie** (via *webcam* ao vivo com contagem regressiva e flash, câmera frontal nativa em dispositivos móveis ou upload de arquivo);
2. **Selecionar uma indumentária em um inventário temático** com filtragem por agremiação (**Caprichoso** e **Garantido**) e adaptação dinâmica de cores/acentos visuais;
3. **Aplicar ajustes de iluminação de arena** e executar o *FaceSwap* no *backend*;
4. **Inspecionar o resultado em um modal de revelação** (com animação de saída de cabine), comparando foto original, mapeamento de pontos faciais e retrato final, com opção de baixar ou refazer.

### Diferenciais da solução

* **Identidade cultural e UI de inventário:** em vez de um formulário genérico de upload, o catálogo adota estética de inventário com numeração de fichas, troca temática por boi e experiência de cabine fotográfica retrô.
* **Transparência e governança embutidas:** exige confirmação de consentimento antes da inferência e aplica identificação visível de modificação por IA na imagem resultante.
* **Abordagem sem LLM em tempo real:** toda a inferência do *runtime* é orientada a visão computacional e geometria facial, evitando latência e complexidade de modelos de linguagem para uma tarefa puramente visual.
* **Preparação para PWA e testes em rede local:** suporte a instalação via *manifest* e *Service Worker*, além de resolução dinâmica do *host* da API para testes em *smartphones* na mesma rede Wi-Fi.

## 3. Demonstração da Interface (Screenshots)

Abaixo estão os registros visuais do funcionamento da aplicação em seus principais estados de uso:

### Tela Inicial — Tema Geral (Câmara Escura)
*Visão padrão da cabine ao abrir a aplicação, exibindo o visor óptico à esquerda e o inventário completo com os 12 itens folclóricos à direita em tons neutros de câmara analógica.*

![Tela Inicial - Tema Geral](docs/screenshots/tela-inicial-geral.png)

### Filtro Dinâmico — Tema Boi Caprichoso
*Adaptação automática da paleta de cores, luzes de camarim, bordas e botões para o vermelho encarnado quando o usuário filtra as indumentárias do Boi Garantido.*

![Interface no Tema Garantido](docs/screenshots/tema-caprichoso.png)

## 4. Arquitetura e Integração

O sistema segue uma arquitetura **cliente-servidor desacoplada** com comunicação REST/HTTP:

```
+-----------------------------------+        HTTP / FormData        +-----------------------------------+
|      Frontend (React + Vite)      | ----------------------------> |         Backend (FastAPI)         |
|  - Cabine escura + PWA            | <---------------------------- |  - GET /api/personagens           |
|  - Webcam / Upload / Modal        |         JSON (Base64)         |  - POST /api/trocar-rosto         |
+-----------------------------------+                               +-----------------+-----------------+
                                                                                      |
                                                                                      v
                                                                    +-----------------------------------+
                                                                    |  Pipeline de Visão Computacional  |
                                                                    |  - InsightFace (buffalo_l)        |
                                                                    |  - inswapper_128.onnx             |
                                                                    |  - OpenCV / NumPy (filtros/IA)    |
                                                                    +-----------------------------------+
```

### Fluxo de integração

1. **Listagem do catálogo:** ao iniciar, o *frontend* consulta `GET /api/personagens`. O *backend* cruza o catálogo de referência com os arquivos existentes em `backend/personagens/` (suportando extensões comuns como `.jpg`, `.jpeg`, `.png` e `.webp`) e devolve apenas os itens disponíveis.
2. **Envio e validação:** ao disparar a revelação, o *frontend* envia `foto_usuario`, `personagem_id`, `filtro_cor` e `consentimento` via `POST /api/trocar-rosto`. O *backend* valida o consentimento e a existência do figurino antes de acionar os modelos.
3. **Inferência e resposta:** o servidor decodifica os bytes com OpenCV, executa detecção, alinhamento e troca facial, gera a imagem de prévia de detecção e o retrato final, aplica a tarja de IA e retorna ambos codificados em Base64.

## 5. Tecnologias Utilizadas

* **Backend:** Python, FastAPI, Uvicorn, NumPy, OpenCV (`cv2`), InsightFace, ONNX Runtime.
* **Modelos de IA:** pacote `buffalo_l` (InsightFace) e `inswapper_128.onnx`.
* **Frontend:** React, Vite, CSS modular com variáveis temáticas, ícones vetoriais SVG sob medida, PWA (*Web App Manifest* + *Service Worker*).
* **Infraestrutura / Ferramentas:** Git/GitHub, ambiente virtual Python (`venv`), `npm`.

## 6. Técnica de IA e Pipeline de Visão Computacional

O processamento é um encadeamento de etapas geométricas e neurais:

1. **Decodificação matricial:** conversão da imagem enviada e do figurino alvo para matrizes NumPy no espaço BGR utilizado pelo OpenCV.
2. **Detecção e análise facial (`buffalo_l`):** localização de caixas delimitadoras (`bbox`), pontos-chave anatômicos (`kps` — 5 pontos de referência para olhos, nariz e boca) e extração de *embeddings* de identidade em espaço latente.
3. **Seleção do sujeito principal:** quando múltiplos rostos são detectados na selfie, prioriza-se o rosto de maior área $(x_2 - x_1)(y_2 - y_1)$ para reduzir trocas acidentais com pessoas ao fundo.
4. **Alinhamento geométrico e troca de rosto (`inswapper_128.onnx`):** aplicação de transformação afim para alinhar os traços à pose alvo e transferência da identidade facial em patch base $128 \times 128$, com recomposição na cena (`paste_back=True`).
5. **Pós-processamento clássico (OpenCV):** geração da visualização de pontos detectados, realce de nitidez local (*unsharp masking* com `GaussianBlur`), suavização de transição nas bordas, filtros de iluminação temática e inserção da marcação obrigatória de IA.

> **Observação técnica:** o projeto **não** utiliza LLMs (*Large Language Models*) em tempo real; toda a inferência em execução é de visão computacional.

## 7. Base de Dados e Catálogo de Indumentárias

* **Entradas do usuário:** selfies enviadas ou capturadas no momento do uso, processadas sob demanda em memória sem necessidade de *dataset* externo de usuários para treinamento.
* **Catálogo temático:** **12 personagens/indumentárias** distribuídos igualmente entre **Caprichoso** e **Garantido** (Cunhã-Poranga, Sinhazinha da Fazenda, Pajé, Amo do Boi, Porta-Estandarte e Rainha do Folclore), armazenados localmente em `backend/personagens/`.
* **Origem dos templates:** imagens personalizadas/sintéticas criadas previamente para compor o acervo do projeto sem violação de direitos de imagem de terceiros.
* **Pesos dos modelos:** arquivos do pacote `buffalo_l` e o binário `inswapper_128.onnx` ficam armazenados localmente e são ignorados pelo Git via `.gitignore` devido ao tamanho dos arquivos.

## 8. Avaliação do Modelo, Experimentos e Análise

A avaliação do sistema combina **critérios qualitativos de visão computacional** e **testes funcionais de engenharia e usabilidade**:

### Critérios avaliados

* **Robustez de detecção (`buffalo_l`):** capacidade de localizar faces e *landmarks* corretamente em selfies frontais vs. fotos com leve inclinação ou variação de luz.
* **Preservação de identidade (`inswapper_128.onnx`):** manutenção dos traços faciais reconhecíveis do usuário após a projeção na geometria do figurino.
* **Coerência visual e integração:** qualidade da transição entre bordas do rosto sintetizado (resolução nativa $128 \times 128$) e a indumentária em alta resolução.
* **Desempenho operacional e UX:** estabilidade da comunicação cliente-servidor, responsividade em duas colunas no *desktop* e abertura no celular via rede local.

### Experimentos e análises realizadas

| Cenário Testado | Comportamento Observado | Análise Técnica | 
| ----- | ----- | ----- | 
| **Selfie frontal bem iluminada** | Alinhamento preciso de olhos, nariz e boca; alta preservação de identidade. | Os 5 *landmarks* (`kps`) permitem estimar a transformação afim com baixa distorção geométrica. | 
| **Ângulo lateral acentuado ou sombra forte** | Queda na naturalidade das bordas ou falha pontual na detecção. | Oclusões parciais alteram a geometria aparente dos *landmarks* e aumentam a discrepância de iluminação com o template. | 
| **Múltiplas pessoas na fotografia de entrada** | Seleção consistente da pessoa em primeiro plano. | A heurística de ordenação pela área $(x_2 - x_1)(y_2 - y_1)$ isola adequadamente o sujeito principal da selfie. | 
| **Aplicação de filtros de arena (Azul / Vermelho / Vibrante)** | Melhor harmonização cromática entre o rosto trocado e a estética do figurino. | Ajustes de pós-processamento no OpenCV ajudam a uniformizar temperatura e saturação entre patch facial e cena. | 
| **Acesso móvel via IP na rede Wi-Fi** | Carregamento correto do catálogo e *fallback* funcional para câmera frontal nativa. | A normalização dinâmica do `hostname` evita falhas de `localhost` no celular, e `capture="user"` contorna restrições de HTTP sem TLS. | 

## 9. Resultados Obtidos

* **Pipeline ponta a ponta validado:** integração estável entre captura no navegador, API FastAPI, inferência ONNX/InsightFace e pós-processamento OpenCV.
* **Inventário interativo completo:** 12 figurinos funcionais com filtragem instantânea e mudança dinâmica de paleta entre *Caprichoso* e *Garantido*.
* **Experiência de cabine otimizada:** visualização simultânea de captura e inventário sem rolagem excessiva, além de modal de revelação ajustado à altura útil da janela (`100dvh`) exibindo foto original, mapeamento facial e retrato final.
* **Governança aplicada:** bloqueio efetivo de requisições sem consentimento e geração automática da tarja de identificação de IA em todas as saídas.

## 10. Limitações e Trabalhos Futuros

* **Resolução interna do modelo de troca (**$128 \times 128$**):** em imagens de destino muito grandes, a região facial pode apresentar menor microtextura que os adereços ao redor, mesmo com realce de nitidez.
* **Sensibilidade a oclusões:** óculos escuros, mãos no rosto, adereços cobrindo a testa ou pinturas faciais muito densas no alvo/origem podem reduzir a fidelidade do encaixe.
* **Escopo restrito a *FaceSwap*:** a técnica substitui a região facial mantendo o corpo e o figurino do template (não realiza *Virtual Try-On* ou adaptação corporal completa).
* **Processamento dependente do servidor:** embora o *frontend* seja instalável como PWA e faça cache da interface, a síntese facial exige conexão ativa com o *backend* Python.
* **HTTPS em rede local:** para liberar o *stream* de vídeo ao vivo (`getUserMedia`) diretamente dentro do navegador móvel fora de `localhost`, é recomendável configurar HTTPS local ou túnel seguro.

### Trabalhos futuros

* Integração opcional de modelo de restauração facial (*face enhancement*, como GFPGAN/CodeFormer) como etapa pós-swap para elevar detalhes em alta definição;
* Coleta de métricas quantitativas de tempo de inferência (CPU vs. GPU) e similaridade de *embeddings* (similaridade de cosseno antes e depois da troca);
* Empacotamento com Docker para facilitar reprodução do ambiente completo.

## 11. Ética, Privacidade e Conformidade

* **Consentimento obrigatório:** nenhuma imagem é processada sem a marcação explícita de autorização do usuário na interface e validação no servidor.
* **Identificação de mídia sintética:** toda fotografia gerada recebe rotulagem visual indicando modificação por Inteligência Artificial, prevenindo uso enganoso (*deepfake* não declarado).
* **Minimização de dados:** as selfies são processadas em memória apenas para atender à requisição imediata e devolver o retrato em Base64, sem armazenamento permanente em banco de dados público.

## 12. Como Executar Localmente e Testar no Celular

### Pré-requisitos

* **Python 3.10+** e **Node.js 18+** instalados;
* Modelo **`inswapper_128.onnx`** posicionado em `backend/modelos/inswapper_128.onnx` (o pacote `buffalo_l` é gerenciado pelo InsightFace na inicialização);
* As 12 imagens de figurinos posicionadas em `backend/personagens/`.

### 1. Iniciar o Backend (FastAPI)

```
cd backend
python -m venv venv
venv\Scripts\activate
pip install fastapi uvicorn python-multipart numpy opencv-python insightface onnxruntime
uvicorn servidor:app --reload --host 0.0.0.0 --port 8000
```

### 2. Iniciar o Frontend (React + Vite)

Em outro terminal:

```
cd frontend
npm install
npm run dev -- --host
```

* **No computador:** acesse `http://localhost:5173`
* **No celular (mesma rede Wi-Fi):** execute `ipconfig` no terminal do Windows, copie o **Endereço IPv4** da rede Wi-Fi e acesse `http://SEU_IP_DO_PC:5173` no navegador do celular.

### 3. Gerar build de produção / testar PWA

```
cd frontend
npm run build
npm run preview -- --host
```

## 13. Estrutura de Diretórios

```
faceswap-web/
├── .gitignore
├── README.md
├── docs/
│   └── screenshots/              # Capturas de tela exibidas no README
│       ├── tela-inicial-geral.png
│       ├── tema-garantido.png
│       └── modal-resultado.png
├── backend/
│   ├── servidor.py               # API FastAPI + pipeline InsightFace/OpenCV
│   ├── modelos/                  # inswapper_128.onnx (ignorado no Git)
│   └── personagens/              # 12 indumentárias de Caprichoso e Garantido
└── frontend/
    ├── index.html
    ├── package.json
    ├── public/
    │   ├── manifest.webmanifest  # Metadados de instalação PWA
    │   ├── sw.js                 # Service Worker
    │   ├── icon-192.png
    │   └── icon-512.png
    └── src/
        ├── App.jsx               # Cabine retrô, câmera, inventário e modal
        ├── App.css               # Tema escuro e paleta dinâmica dos bumbás
        └── main.jsx              # Inicialização React + registro do PWA
```