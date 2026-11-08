# Sistema de Registro Individual de Bovinos com QR Code

**Trabalho de Conclusão de Curso — Engenharia de Software | UTFPR**

Protótipo de aplicativo móvel para cadastro, identificação e acompanhamento individual de bovinos, utilizando **QR Code**, armazenamento local e sincronização de dados.

## Sobre o projeto

O aplicativo permite cadastrar bovinos, gerar e ler códigos QR, registrar eventos de manejo e consultar o histórico individual de cada animal. A solução utiliza uma arquitetura **offline-first**: as informações são armazenadas no dispositivo móvel, em SQLite, e podem ser sincronizadas posteriormente com um servidor centralizado.

O projeto foi desenvolvido no contexto do **Plano Nacional de Identificação Individual de Bovinos e Búfalos (PNIB)**, como ferramenta complementar para organização de registros.

> **Importante:** os códigos QR são identificadores internos do protótipo. A aplicação não substitui a identificação oficial dos animais, não emite identificadores oficiais e não possui integração com os sistemas governamentais do PNIB.

## Funcionalidades

- Cadastro e consulta individual de bovinos.
- Geração de QR Code associado ao identificador interno do animal.
- Leitura de QR Code pela câmera do smartphone.
- Salvamento do QR Code como imagem.
- Registro de eventos de pesagem e vacinação.
- Consulta ao histórico individual de eventos.
- Armazenamento local em SQLite.
- Operações locais sem conexão com o servidor, após a inicialização do aplicativo.
- Sincronização manual com o banco centralizado.
- Recuperação de registros sincronizados em outro dispositivo.
- Nova tentativa de sincronização após falhas de comunicação.

## Tecnologias utilizadas

| Componente | Tecnologia |
|---|---|
| Aplicativo móvel | React Native e TypeScript |
| Ambiente móvel | Expo |
| Navegação | Expo Router |
| Leitura de QR Code | expo-camera |
| Banco local | SQLite / expo-sqlite |
| Identificadores | expo-crypto |
| API | Node.js, TypeScript e Express |
| Banco centralizado | PostgreSQL |
| Comunicação | API REST |
| Ambiente do banco | Docker Compose |
| Versionamento | Git e GitHub |

## Arquitetura

```text
┌──────────────────────────┐
│     Aplicativo móvel     │
│   React Native + Expo    │
│ Cadastro, QR e eventos   │
└────────────┬─────────────┘
             │
             ▼
┌──────────────────────────┐
│       SQLite local       │
│  Armazenamento offline   │
└────────────┬─────────────┘
             │ Sincronização manual
             ▼
┌──────────────────────────┐
│     API REST Express     │
│      Node.js / TS        │
└────────────┬─────────────┘
             │
             ▼
┌──────────────────────────┐
│        PostgreSQL        │
│   Armazenamento central  │
└──────────────────────────┘
```

O aplicativo realiza operações locais sem depender de comunicação contínua com o servidor. Com conectividade, a sincronização permite enviar registros locais e recuperar informações centralizadas.

## Como executar o projeto

### Pré-requisitos

- Node.js e npm.
- Docker Desktop com Docker Compose.
- Expo Go em dispositivo compatível, para testes no ambiente de desenvolvimento.
- Smartphone com câmera para leitura de QR Code.

### 1. Clonar o repositório

```bash
git clone https://github.com/devjmario/tcc2-qrcode-pnib.git
cd tcc2-qrcode-pnib
```

### 2. Iniciar o PostgreSQL

No diretório que contém `compose.yaml` ou `docker-compose.yml`:

```bash
docker compose up -d
```

### 3. Executar o backend

No diretório do backend:

```bash
npm install
npm run dev
```

Configure previamente as variáveis de ambiente necessárias para conectar a API ao PostgreSQL, de acordo com os arquivos de configuração do projeto.

Endpoint de verificação:

```http
GET /health
```

### 4. Executar o aplicativo móvel

No diretório do projeto mobile:

```bash
npm install
npx expo start
```

Abra o projeto pelo Expo Go. Para acessar o backend a partir de um smartphone físico, configure a URL da API com um endereço IP do computador acessível pela rede local.

> **Atenção:** `localhost` no smartphone refere-se ao próprio aparelho, não ao computador que executa a API.

### 5. Verificar a sincronização

1. Inicie o PostgreSQL e a API.
2. Abra o aplicativo e cadastre um animal.
3. Registre um evento de pesagem ou vacinação.
4. Acione a sincronização manual.
5. Confira os registros no PostgreSQL.
6. Em outro dispositivo, execute a sincronização e consulte os dados recuperados.

> **Nota sobre a instalação:** os caminhos exatos das pastas e os nomes das variáveis de ambiente devem ser conferidos na estrutura atual do repositório antes da publicação definitiva deste README.

## Avaliação e testes

O protótipo foi submetido a **22 casos de teste** em ambiente controlado.

| Categoria | Quantidade |
|---|---:|
| Validação funcional | 6 |
| Operação offline | 6 |
| Integração entre dispositivos | 6 |
| Recuperação de falhas | 4 |
| **Total** | **22** |

### Resultados

| Classificação | Quantidade |
|---|---:|
| Aprovados | 20 |
| Parcialmente aprovados | 1 |
| Inconclusivos | 1 |
| Reprovados | 0 |

**20 de 22 casos (90,9%) foram aprovados integralmente.**

- **CT-F05 — Inconclusivo:** o teclado numérico não permitiu inserir valor negativo, impedindo a verificação completa da validação de pesagem.
- **CT-O02 — Parcialmente aprovado:** a inicialização sem Internet apresentou limitações associadas ao ambiente de desenvolvimento Expo.

Os resultados se referem ao ambiente controlado utilizado e não demonstram desempenho em condições reais de manejo bovino.

## Demonstrações dos testes

Os vídeos a seguir documentam os principais cenários avaliados durante os testes do protótipo:

| ID | Cenário demonstrado | Vídeo |
|---|---|---|
| **V01** | Leitura de QR Code sem conexão com a Internet | [Assistir no YouTube](https://www.youtube.com/shorts/3tan0sB5FKs) |
| **V02** | Cadastro de animais e registro de eventos offline | [Assistir no YouTube](https://www.youtube.com/shorts/ZW0ikFQOdA0) |
| **V03** | Sincronização de registros entre dois dispositivos | [Assistir no YouTube](https://www.youtube.com/watch?v=om9xRf4NCjM) |
| **V04** | Recuperação de registros após indisponibilidade da API | [Assistir no YouTube](https://www.youtube.com/watch?v=pQ4vQQUG5dI) |

Esses registros audiovisuais complementam os resultados apresentados no TCC e não substituem os procedimentos e critérios de avaliação descritos no relatório.

## Limitações conhecidas

- Não houve validação sistemática em propriedades rurais com animais reais.
- Não foram medidas quantitativamente a velocidade ou a taxa de sucesso de leitura dos códigos QR.
- A inicialização totalmente offline não foi comprovada em uma versão independente do ambiente de desenvolvimento Expo.
- Não foi realizada validação abrangente de conflitos entre alterações simultâneas em diferentes dispositivos.
- A prevenção de duplicidades foi observada em cenários específicos, sem comprovação para todas as entidades e condições possíveis.
- Não existe integração com bases oficiais do PNIB.

## Trabalhos futuros

Entre as possibilidades de evolução estão testes em propriedades rurais, avaliação da durabilidade das etiquetas QR Code, aprimoramento da sincronização e resolução de conflitos, além de medições de desempenho e usabilidade.

Também poderão ser investigadas possibilidades de interoperabilidade com sistemas oficiais, respeitando seus requisitos e mecanismos de identificação.

## Contexto acadêmico

Projeto desenvolvido como Trabalho de Conclusão de Curso de **Engenharia de Software da Universidade Tecnológica Federal do Paraná (UTFPR), Campus Dois Vizinhos**, em 2026.

**Autor:** José Mário da Silva Santos  
**Repositório:** https://github.com/devjmario/tcc2-qrcode-pnib

O objetivo do trabalho é investigar a viabilidade técnica de um aplicativo móvel com QR Code e armazenamento offline como ferramenta complementar de apoio ao registro e à consulta de eventos individuais de bovinos.