# Vitrine

SPA em React e Vite que pesquisa produtos da DummyJSON e guarda favoritos em localStorage.

Repositório: [github.com/GabiSousa02/vitrine-m7](https://github.com/GabiSousa02/vitrine-m7).

## API e endpoints

API: **DummyJSON Products**, pública e sem autenticação.

Documentação: [dummyjson.com/docs/products](https://dummyjson.com/docs/products).

| Operação           | Endpoint                                    | Query               |
| ------------------ | ------------------------------------------- | ------------------- |
| Listar produtos    | `GET https://dummyjson.com/products`        | `limit=0`           |
| Pesquisar produtos | `GET https://dummyjson.com/products/search` | `q=<texto>&limit=0` |

Header enviado: `Accept: application/json`. A pesquisa usa `URLSearchParams` para codificar `q`.

### Contrato API/UI

| Parâmetro                | Tratamento                                                                            |
| ------------------------ | ------------------------------------------------------------------------------------- |
| `q`                      | Pesquisa com até 80 caracteres, enviada à API; debounce de 400 ms e Enter imediato    |
| `page`                   | Página calculada no cliente, limitada ao total de páginas                             |
| `limit`                  | `0` na API para obter a coleção completa; a UI mostra 6, 12 ou 24 produtos por página |
| `sort`                   | `title`, `price` ou `rating`, aplicado no cliente                                     |
| `order`                  | `asc` ou `desc`, aplicado no cliente                                                  |
| `category` / `stockOnly` | Filtros de categoria e disponibilidade, aplicados no cliente                          |

A API devolve `{ products: [...], total, skip, limit }`. O normalizador também aceita `[]` e `{ data: [] }`. Os detalhes usam o produto já carregado, sem pedido adicional de item.

O serviço verifica `response.ok` antes de ler o JSON. Uma resposta 404 representa uma coleção vazia; outros erros HTTP, de rede ou de formato apresentam uma mensagem e **Tentar de novo**. Os pedidos anteriores são cancelados com `AbortController` e existe um timeout de 8 segundos.

## Campos extraídos do JSON

| Campo            | Tipo e utilização                                                |
| ---------------- | ---------------------------------------------------------------- |
| `id`             | Inteiro positivo: identificação do produto e dos favoritos       |
| `title`          | String: nome, com fallback `—`                                   |
| `description`    | String: descrição nos detalhes                                   |
| `brand`          | String: marca, com fallback `Marca independente`                 |
| `category`       | String: categoria e filtro                                       |
| `price`          | Número: preço em USD, formatado com `Intl.NumberFormat('pt-PT')` |
| `rating`         | Número entre 0 e 5: avaliação formatada em `pt-PT`               |
| `stock`          | Número: unidades; disponibilidade derivada de `stock > 0`        |
| `thumbnail`      | URL HTTPS: imagem com `alt` e fallback local                     |
| `meta.updatedAt` | Data: validada e formatada com `Intl.DateTimeFormat('pt-PT')`    |

Valores numéricos ou datas inválidas apresentam `—`.

## Correr em desenvolvimento

Requisitos: **Node.js 22.12 ou superior**, npm e ligação à Internet.

```sh
npm ci
npm run dev
```

Abre o endereço indicado pelo Vite, normalmente `http://127.0.0.1:5173`.

Em desenvolvimento, o frontend usa `/api`. O proxy em `vite.config.js` encaminha os pedidos para `https://dummyjson.com`, remove o prefixo `/api` e define `changeOrigin: true`. Não é necessário iniciar um backend. No build de produção, a API é contactada diretamente por HTTPS, usando o CORS disponibilizado pela DummyJSON.

## Persistência e como testar

A persistência usa **localStorage**, em `src/hooks/usePersistentState.js` e `src/utils/storage.js`.

| Chave                  | Conteúdo                                                                     |
| ---------------------- | ---------------------------------------------------------------------------- |
| `vitrine:favorites:v1` | Produtos guardados como favoritos, incluindo os respetivos dados             |
| `vitrine:filters:v1`   | Pesquisa, categoria, ordenação, sentido, tamanho de página e filtro de stock |

1. Guarda um produto no coração e altera os filtros ou a ordenação.
2. Atualiza a página e confirma que o favorito e os critérios foram restaurados.
3. Abre **Favoritos** para consultar os produtos guardados.
4. Inspeciona as chaves em DevTools → Application → Local Storage. Remove-as e recarrega para testar o início sem dados guardados.

Os dados ficam associados ao navegador e à origem da aplicação. Não é utilizada base de dados nem existe backend.
