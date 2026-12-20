# ArtRef Hub

ArtRef Hub é uma aplicação React para artistas e estudantes de desenho 2D e modelagem 3D criarem briefs criativos, pesquisarem referências visuais em seções independentes e exportarem coleções de estudo.

## Stack

- React 19
- Vite 8
- React Router DOM 7
- CSS puro
- jsPDF
- JSZip

## Pré-requisitos

- Node.js 20 ou superior
- npm
- Chaves opcionais da Unsplash e da Pixabay

## Instalação

```bash
npm install
```

Copie o arquivo de exemplo e, se desejar usar provedores externos, adicione as credenciais:

```bash
cp .env.example .env
```

```dotenv
VITE_UNSPLASH_ACCESS_KEY=sua_access_key_unsplash
VITE_UNSPLASH_APP_ID=seu_application_id_unsplash
VITE_PIXABAY_API_KEY=sua_api_key_pixabay
```

O `.env` não deve ser versionado. Sem credenciais, o acervo local continua disponível.

## Executar

```bash
npm run dev
```

Acesse a URL mostrada pelo Vite, normalmente:

```text
http://localhost:5174
```

Para gerar e validar a versão de produção:

```bash
npm run build
npm run preview
```

Para validar o código:

```bash
npm run lint
```

## Estrutura do projeto

```text
src/
├── components/
│   ├── Navbar.jsx
│   ├── SearchBar.jsx
│   ├── ReferenceCard.jsx
│   ├── FeedbackAlert.jsx
│   └── Tooltip.jsx
├── data/
│   ├── backupReferencias.json
│   └── ideiasBriefing.json
├── pages/
│   ├── IdeaGeneratorPage.jsx
│   ├── ExplorePage.jsx
│   ├── ReferenceDetailPage.jsx
│   ├── ExportPage.jsx
│   └── NotFoundPage.jsx
├── services/
│   └── referenciasService.js
├── App.jsx
├── main.jsx
└── index.css
```

## Rotas

| Rota | Conteúdo |
| --- | --- |
| `/` | Gerador de ideias, tela inicial |
| `/gerador-ideias` | Rota compatível do gerador |
| `/explorar` | Busca e seções de referências |
| `/exportar` | Exportação das referências atuais |
| `/referencia/:id` | Referência ampliada e ferramentas de estudo |
| `*` | Página 404 |

A navegação principal aparece nesta ordem:

1. Gerador de ideias
2. Explorar referências
3. Exportar

![Estrutura do projeto](./public/estruturaProjeto.jpeg)

## Gerador de ideias

O usuário pode escolher:

- Foco: personagem, prop ou cenário.
- Complexidade: simples, médio ou complexo.
- Ingredientes manualmente ou usando sorteio aleatório.

Categorias disponíveis:

- Espécie
- Profissão
- Objeto
- Ação
- Emoção
- Cenário

O gerador adapta a frase ao foco escolhido:

- Personagem: inclui espécie, profissão, ação e emoção.
- Prop: evita personagem e gera objeto, ação e emoção.
- Cenário: gera ambiente, ação e emoção sem personagens.

O botão Buscar referências abre `/explorar` com as palavras-chave e seções separadas.

## Busca de referências

A página `/explorar` começa vazia. Não existe busca automática ao abrir ou recarregar a página.

Ao pesquisar, o texto é dividido em seções independentes. Termos compostos conhecidos são preservados, como:

- `preparando pocao`
- `raposa do deserto`
- `floresta de vidro`
- `cidade suspensa`

Conectivos e artigos sem relevância são removidos.

Cada seção:

- Possui até cinco resultados.
- Permite editar o termo no próprio título.
- Permite alterar uma imagem individual com o botão circular `↻`.
- Preserva as demais imagens da seção durante uma troca.
- Impede a repetição de IDs já visíveis na seção.
- Aumenta a página da API ao solicitar novas alternativas.
- Pode ficar vazia quando não houver correspondência relevante.

## Moods e foco visual

Moods disponíveis:

- Sci-fi
- Fantasia
- Cyberpunk
- Futurista
- Steampunk
- Sombrio

É possível selecionar até dois moods. Os termos e moods são enviados junto ao filtro de foco:

- Personagem: busca pessoas, criaturas e personagens completos.
- Prop: tenta excluir pessoas e personagens.
- Cenário: tenta excluir pessoas e personagens.

## Cascata de busca

A aplicação tenta completar até cinco imagens por seção nesta ordem:

1. Unsplash
2. Pixabay
3. Openverse
4. The Met
5. Acervo local

Ela continua em provedores seguintes enquanto a seção ainda tiver menos de cinco resultados relevantes. Resultados de provedores diferentes podem aparecer na mesma seção, sem duplicar IDs.

### Unsplash

Variável:

```dotenv
VITE_UNSPLASH_ACCESS_KEY=sua_access_key_unsplash
VITE_UNSPLASH_APP_ID=seu_application_id_unsplash
```

A Access Key é enviada pelo proxy do Vite no header `Authorization: Client-ID ...`. O Application ID identifica o app no painel Unsplash e não substitui a Access Key.

Após respostas HTTP 403 ou 429, a aplicação aplica cooldown de uma hora no `sessionStorage`.

### Pixabay

Variável:

```dotenv
VITE_PIXABAY_API_KEY=sua_api_key_pixabay
```

No Pixabay, a palavra-chave de cada seção é enviada no parâmetro `q`. Termos em português são convertidos para tags em inglês quando há um mapeamento conhecido.

Exemplo:

```text
restauracao -> restoration
raposa do deserto -> fennec+fox
preparando pocao -> potion
```

### Openverse e The Met

Openverse e The Met são usados sem chave. A API do The Met usa compatibilidade entre `v1.1/search` e `v1/objects/{id}`.

### Acervo local

O arquivo `src/data/backupReferencias.json` contém referências locais e dicas práticas. Ele funciona sem conexão com APIs externas e sem credenciais.

## Provedores, normalização e relevância

Todos os provedores são normalizados para este formato:

```js
{
  id,
  titulo,
  imagem,
  autor,
  disciplina,
  categoria,
  tags,
  dicaEstudo,
  fonte
}
```

A origem pode ser:

- `unsplash`
- `pixabay`
- `openverse`
- `met`
- `json-backup`

O sistema:

- filtra imagens ambíguas para termos específicos;
- evita completamento apenas para atingir cinco itens;
- exclui pessoas/personagens em prop e cenário;
- usa paginação para variar substituições individuais;
- trata imagens quebradas nos cards e no detalhe.

Os últimos resultados ficam em `sessionStorage` na chave `artref-ultimas-referencias`.

## Página de detalhe

A rota `/referencia/:id` usa `useParams` e oferece:

- imagem ampliada;
- espelhamento horizontal;
- grade de proporção 3×3;
- escala de cinza para estudo de valores;
- título, autor/fonte, tags e dica de estudo;
- botão voltar usando `useNavigate`.

IDs inexistentes mostram um estado claro de referência não encontrada.

## Exportação

A página `/exportar` usa as seções atuais armazenadas em `sessionStorage` na chave `artref-secoes-exportacao`.

### PDF

O download `artref-hub-referencias.pdf` contém:

- somente imagens;
- grade compacta de até seis imagens por página A4;
- nenhuma identificação, título, fonte ou texto.

### ZIP para PureRef

O download `artref-hub-pureref.zip` contém:

- somente arquivos de imagem;
- nomes numerados;
- nenhuma pasta, título ou texto;
- compatibilidade com importação em lote no PureRef.

Uma imagem que não puder ser baixada devido a CORS, rede ou tipo inválido é omitida sem cancelar o restante da exportação.

Os dois downloads ficam desabilitados quando não existem resultados disponíveis.

## Tema e responsividade

- Tema dark com superfícies grafite e acento verde-lima.
- Desktop usa grade ampla de até cinco cards por seção.
- Tablet usa três ou duas colunas conforme a largura.
- Mobile usa uma coluna sem rolagem horizontal.
- Cards têm badges da fonte e ação individual compacta.
- Controles de estudo possuem tooltip com `aria-describedby`.

## Proxy do Vite

O projeto usa proxies locais em desenvolvimento e preview para:

- `/api/unsplash`
- `/api/pixabay`
- `/api/openverse`
- `/api/met`

Isso evita expor a chave Unsplash ou Pixabay ao JavaScript do navegador e evita bloqueio CORS direto nos provedores.

Em deploy estático, o proxy precisa ser implementado pelo servidor de hospedagem ou substituído por uma API serverless própria.

## Arquivos de ambiente

```text
.env
.env.example
.env.local
```

O `.env` não deve ser enviado ao Git. O `.env.example` deve conter somente nomes e valores fictícios.

## Scripts

```bash
npm install
npm run dev
npm run lint
npm run build
npm run preview
```

## Validar a aplicação

1. Abrir `/` e gerar um briefing.
2. Escolher personagem, prop ou cenário.
3. Ir para `/explorar` e confirmar seções independentes.
4. Trocar uma imagem individual sem alterar as demais.
5. Editar o título de uma seção e confirmar com Enter.
6. Abrir `/exportar` e baixar PDF e ZIP.
7. Abrir uma rota inexistente e `/referencia/id-invalido` para validar os estados 404.
