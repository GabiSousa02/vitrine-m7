# Vitrine

Catálogo de descobertas em **React + Vite**, desenvolvido para a tarefa final do módulo M7. Pesquisa produtos, combina filtros, ordena os resultados, abre os detalhes e guarda favoritos neste navegador.

**Repositório:** [github.com/GabiSousa02/vitrine-m7](https://github.com/GabiSousa02/vitrine-m7)

## Correr em desenvolvimento

Requisitos: **Node.js 22.12 ou superior** e npm. Internet para instalar dependências e consultar o catálogo.

```sh
npm ci
npm run dev
```

Abre o endereço indicado pelo Vite, normalmente `http://127.0.0.1:5173`. Não abras `index.html` diretamente. Não é necessário configurar chaves, conta de API, base de dados ou backend.

```sh
npm run build       # cria dist/
npm run preview     # serve o build localmente
npm test            # testes unitários de HTTP, dados e persistência
npm run test:ui     # testes das interações React em jsdom
npm run check       # testes unitários e build
npm run format:check
```

### Proxy Vite e CORS

Em desenvolvimento, `src/services/api.js` faz pedidos relativos a `/api`. O proxy em `vite.config.js` encaminha `/api/products` para `https://dummyjson.com/products`, removendo o prefixo `/api` e definindo `changeOrigin: true`. O navegador comunica com a mesma origem do frontend; o Vite faz a ligação HTTP à API.

No build, incluindo `npm run preview`, a base predefinida é `https://dummyjson.com`, que disponibiliza CORS para pedidos públicos. O proxy Vite é uma ferramenta de desenvolvimento e não acompanha os ficheiros estáticos de produção. Para usar outra origem, copia `.env.example` para `.env.local`, define `VITE_API_BASE_URL` e reinicia o servidor ou refaz o build. Esta variável é pública; não coloques segredos nela.

O deploy de produção deve servir `dist/` através de HTTP/HTTPS. As vistas usam hash (`#/catalogo` e `#/favoritos`), pelo que não precisam de regras de reescrita no alojamento.

## Funcionalidades

- Pesquisa após **400 ms** sem escrever; **Enter** ou o botão pesquisam imediatamente.
- Validação HTML5: campo de pesquisa com limite de 80 caracteres, `setCustomValidity` e `reportValidity`. Texto com caracteres de controlo não inicia pedidos.
- Filtro por categoria e por disponibilidade; ordenação por nome, preço ou avaliação, em ambos os sentidos.
- Paginação **no cliente**, com 6, 12 ou 24 produtos por página e navegação. Alterar pesquisa, filtros ou ordenação regressa à primeira página; remover favoritos corrige páginas fora dos limites.
- Estados `loading`, `empty`, `error` com **Tentar de novo**, e `success`.
- Favoritos com snapshots dos produtos, filtros e ordenação em **localStorage**; restauro ao abrir e sincronização entre separadores da mesma origem.
- Detalhes num diálogo nativo: descrição, marca, preço, avaliação, disponibilidade, unidades e data de atualização.
- Labels associados, `aria-live`, `aria-busy`, botões com nomes acessíveis, navegação por teclado, Escape no diálogo e reposição do foco.
- Layout para computador e telemóvel, imagens com `alt` e fallback local, respeito por movimento reduzido.

Não há checkout nem compras. Os dados são demonstrativos e os preços são apresentados em **USD**, sem conversão para euros. Os títulos e descrições da API mantêm o inglês original.

## API escolhida e contrato API ↔ UI

**DummyJSON Products**, API pública sem autenticação.

- [Documentação de produtos](https://dummyjson.com/docs/products)
- [Documentação geral](https://dummyjson.com/docs)

### Pedidos utilizados

| Caso                               | Endpoint externo                            | Query               |
| ---------------------------------- | ------------------------------------------- | ------------------- |
| Catálogo inicial ou pesquisa vazia | `GET https://dummyjson.com/products`        | `limit=0`           |
| Pesquisa por texto                 | `GET https://dummyjson.com/products/search` | `q=<texto>&limit=0` |

Header enviado: `Accept: application/json`. Não se envia `Content-Type` num GET sem corpo. `URLSearchParams` codifica a query. `q` é aparado com `trim()`.

A API suporta `limit=0` para obter todos os resultados. Assim, filtros, ordenação e paginação abrangem **toda a coleção devolvida**, em vez de apenas a primeira página do servidor. Não são enviados pedidos ao mudar de página ou de ordenação.

| Parâmetro da UI | Validação e destino                                                               |
| --------------- | --------------------------------------------------------------------------------- |
| `q`             | String de até 80 caracteres; enviada como `q` na pesquisa                         |
| `category`      | Categoria selecionada; igualdade exata no cliente                                 |
| `stockOnly`     | Booleano; mantém `stock > 0` no cliente                                           |
| `page`          | Inteiro com limites ajustados entre 1 e o total de páginas; só no cliente         |
| `limit`         | Na API é sempre `0`; o tamanho de página da UI é 6, 12 ou 24 e fica em `pageSize` |
| `sort`          | Lista permitida: `title`, `price`, `rating`; só no cliente                        |
| `order`         | Lista permitida: `asc`, `desc`; só no cliente                                     |

### Respostas e normalização

Coleção real da API (campos reduzidos; valores ilustrativos):

```json
{
  "products": [
    {
      "id": 1,
      "title": "Exemplo de produto",
      "description": "Descrição de exemplo",
      "brand": "Marca",
      "category": "beauty",
      "price": 9.99,
      "rating": 4.5,
      "stock": 8,
      "thumbnail": "https://cdn.dummyjson.com/example.webp",
      "meta": { "updatedAt": "2024-05-23T08:56:21.618Z" }
    }
  ],
  "total": 1,
  "skip": 0,
  "limit": 0
}
```

`normalizeCollection` aceita `[]`, `{ "data": [] }` e o formato real `{ "products": [] }`. Outros formatos tornam-se erro de contrato. A UI calcula os seus totais a partir da coleção validada; `total`, `skip` e `limit` não controlam a paginação local.

Não há endpoint de item neste projeto: os detalhes usam o objeto da coleção, evitando outro pedido. Erros HTTP podem conter `{ "message": "..." }`, mas a UI não apresenta texto arbitrário do servidor. Verifica primeiro `response.ok`; `404` nas pesquisas é tratado como coleção vazia, `429` tem uma mensagem específica e outros estados não 2xx produzem mensagem humana e Retry. JSON inválido, formato inesperado e falha de ligação também são distinguidos.

### Campos extraídos do JSON

| Campo da API     | Tipo                    | Tratamento no frontend                                                                      |
| ---------------- | ----------------------- | ------------------------------------------------------------------------------------------- |
| `id`             | Número inteiro positivo | Identidade, chave React e favorito; linhas com ID inválido e duplicados são removidos       |
| `title`          | String                  | Texto aparado; fallback `—`                                                                 |
| `description`    | String                  | Texto no diálogo; fallback descritivo                                                       |
| `brand`          | String                  | Fallback `Marca independente`                                                               |
| `category`       | String                  | Filtro e legenda portuguesa; categorias desconhecidas mantêm o nome original                |
| `price`          | Número                  | Finito e não negativo; `Intl.NumberFormat('pt-PT', { style: 'currency', currency: 'USD' })` |
| `rating`         | Número                  | Entre 0 e 5; `toLocaleString('pt-PT')`                                                      |
| `stock`          | Número                  | Finito e não negativo; unidades formatadas e booleano derivado `stock > 0` com ✔/✖          |
| `thumbnail`      | URL/imagem              | Apenas HTTPS; `alt` com o título e `/placeholder.svg` em falta ou erro                      |
| `meta.updatedAt` | Data ISO                | Validação com `Date.parse`; `Intl.DateTimeFormat('pt-PT')`, em UTC                          |

Valores numéricos ou datas inválidas apresentam `—`; o preço desconhecido fica no fim nas duas ordens. São apresentados pelo menos quatro tipos distintos: strings, números, data e imagem/URL; a disponibilidade é um booleano derivado de um número da API.

### Fetch robusto

`src/services/api.js` cria um `AbortController` por pedido e compõe o cancelamento externo com o timeout. O hook `useCatalog` cancela o pedido anterior ao iniciar outro e ao desmontar a vista. O timeout de **8 segundos** abrange fetch e leitura do JSON. O `finally` limpa o temporizador e o listener de cancelamento. Respostas antigas canceladas não atualizam o estado e um cancelamento não aparece como erro para o utilizador.

## Persistência e como testar

Implementada em `src/hooks/usePersistentState.js` e `src/utils/storage.js`, sem backend.

| Chave localStorage     | Conteúdo                                                                                            |
| ---------------------- | --------------------------------------------------------------------------------------------------- |
| `vitrine:favorites:v1` | Lista de snapshots: ID, título, descrição, marca, categoria, preço, avaliação, stock, imagem e data |
| `vitrine:filters:v1`   | `query`, `category`, `sort`, `order`, `pageSize`, `stockOnly`                                       |

1. Guarda um produto no coração, escolhe uma categoria e ordena por preço.
2. Atualiza a página. O coração, categoria e ordenação devem manter-se.
3. Abre `#/favoritos`. Os snapshots permitem consultar favoritos sem novos pedidos à API, mesmo que esta esteja indisponível. O frontend tem de estar carregado/servido; não existe service worker para instalar uma aplicação offline.
4. Abre um segundo separador da mesma origem. Adicionar/remover um favorito sincroniza através do evento `storage`.
5. Em DevTools → Application → Local Storage, inspeciona as duas chaves. Removê-las e recarregar limpa a persistência.
6. Para testar armazenamento corrompido, substitui uma chave por JSON inválido e recarrega: a aplicação recupera com valores predefinidos. Os valores restaurados passam por validação.

Quando o navegador bloqueia escrita ou esgota o espaço, a UI apresenta um aviso e continua a funcionar em memória. Os dados pertencem ao navegador e à origem (protocolo, host e porta), não sincronizam entre dispositivos, e apagar dados do navegador remove-os. São restaurados até 250 favoritos, mais do que a coleção atual da API. Não se guardam credenciais nem dados pessoais.

## Arquitetura e eventos

```text
src/
  components/   # cartões, diálogo, ícones, estados e paginação
  hooks/        # catálogo, debounce, persistência e rotas SPA
  services/     # fetch HTTP e normalização da coleção
  utils/        # contrato de produto, formatação, filtro/sort e storage
  App.jsx       # coordenação das vistas e estados
  main.jsx      # montagem React em StrictMode
  styles.css    # estilos e breakpoints
public/         # favicon e fallback de imagem locais
tests/
  unit/         # HTTP, cancelamento, timeout, normalização e storage
  e2e/          # fluxos de utilização em desktop/mobile
docs/           # roteiros de demonstração e apresentação
```

Fluxo: evento → atualização de estado → hook/derivação → renderização. `onChange` atualiza pesquisa e filtros; o debounce dispara a pesquisa; `onSubmit` força pesquisa imediata e valida o formulário; `onClick` guarda favoritos, muda página/ordem e abre detalhes; `onError` substitui imagens. `useState` gere estados, `useEffect` gere fetch e armazenamento, `useMemo` deriva filtros/ordenação e `useRef` guarda o temporizador, o input, o título de resultados e o diálogo. A hash e `hashchange` permitem avançar/recuar entre catálogo e favoritos sem recarregar o documento.

## Testes no navegador

```sh
npx playwright install chromium
npm run test:e2e
```

O Playwright inicia o Vite automaticamente. Os testes usam respostas controladas da API e executam as mesmas interações em desktop e viewport móvel; não dependem de a API externa estar disponível. Para usar Chrome ou Edge já instalado, define `PLAYWRIGHT_CHANNEL=chrome` ou `msedge` no ambiente. Em CI Linux, instala com `npx playwright install --with-deps chromium`.

Sem navegador, `npm run test:ui` executa oito testes de integração React em jsdom: interações reais com os componentes, fetch controlado e localStorage. Estes testes verificam o comportamento do DOM, mas não medem layout, contraste nem a implementação nativa do diálogo no navegador. O script gera `tests/.generated/`, pasta excluída do Git.

Cobertura: debounce/Enter, filtro e ordenação sem refetch, paginação, favoritos e filtros após reload, detalhes/Escape, favoritos sem API, loading/erro/Retry/vazio, fallback de imagens e largura móvel.

Para demonstrar manualmente um erro, bloqueia `*/api/products*` nas ferramentas de rede do navegador em modo dev, muda a pesquisa e aguarda o erro. Remove o bloqueio e clica **Tentar de novo**. Para vazio, pesquisa `zzzzinexistente987654`. Para loading, usa limitação de rede; para timeout, atrasa o pedido por mais de 8 segundos. O [roteiro de vídeo](docs/roteiro-video.md) contém uma sequência de 4 minutos.

## Entrega

O ZIP da entrega contém o código, lockfile, documentação, testes e um Git bundle com o histórico. `node_modules/` e `dist/` são gerados localmente e não são necessários no ZIP; `npm ci` e `npm run build` reproduzem-nos. O histórico tem commits por etapa, com datas de autoria e de commit organizadas em 25, 26 e 27 de dezembro de 2026. Estas datas são metadados ajustados; a reorganização foi realizada em 1 de janeiro de 2027.

O [roteiro de apresentação](docs/apresentacao.md) prepara a explicação de 5–7 minutos. O vídeo de demonstração e a apresentação oral do grupo, pedidos no enunciado, têm de ser realizados pelos elementos; os roteiros são material de apoio, não uma gravação nem prova de participação.

## Limitações e decisões

- API e fontes/imagens externas necessitam de Internet; existem fontes do sistema e imagem de fallback.
- A coleção completa simplifica a paginação no cliente, adequada ao catálogo de demonstração. Para grandes volumes seria necessário paginar no servidor.
- O catálogo não usa cache persistente: uma pesquisa atualiza os dados da API. Só os favoritos guardam snapshots, que podem ficar desatualizados.
- O projeto escolhe a opção obrigatória localStorage; não inclui o backend/BD opcional de bónus.
