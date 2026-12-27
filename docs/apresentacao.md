# Apresentação em aula — cerca de 6 minutos

Material de apoio à explicação oral. Adaptar a divisão ao número de elementos do grupo; todos devem apresentar e compreender o código.

## 1. Problema e experiência — 45 segundos

Mostrar o catálogo. A Vitrine permite explorar produtos de uma API externa e construir uma coleção de favoritos. React atualiza o conteúdo sem recarregar o documento. As vistas `#/catalogo` e `#/favoritos` usam a mesma aplicação.

## 2. Arquitetura — 60 segundos

```mermaid
flowchart LR
  UI[Componentes React] --> Estado[Hooks e estado]
  Estado --> HTTP[Serviço HTTP]
  HTTP --> Proxy[Proxy Vite em dev]
  Proxy --> API[DummyJSON]
  API --> Contrato[Normalização e validação]
  Contrato --> Estado
  Estado <--> Storage[localStorage]
  Estado --> Derivacao[Filtro e ordenação]
  Derivacao --> Paginacao[Paginação no cliente]
  Paginacao --> UI
```

Explicar a separação `components/`, `hooks/`, `services/` e `utils/`. O `App` coordena; os cartões apresentam dados; o hook HTTP gere efeitos; as funções de transformação são puras e testáveis.

## 3. Contrato API ↔ UI — 60 segundos

Mostrar o GET `/products/search?q=phone&limit=0` e o header `Accept: application/json`. `limit=0` devolve todos os resultados, permitindo paginação e ordenação local. A API entrega `{products: [...]}`; o normalizador também aceita `[]` e `{data: []}`. Strings têm fallback, números usam `pt-PT`, preços são USD, datas são validadas e imagens aceitam HTTPS.

## 4. Fetch robusto e eventos — 75 segundos

Abrir `src/services/api.js` e `src/hooks/useCatalog.js`. Cada pedido tem um controller; mudar a pesquisa ou sair da vista cancela o anterior. O temporizador interrompe pedidos após 8 segundos. `response.ok` é verificado antes de `json()`. 404 significa vazio; falhas HTTP, JSON, contrato e rede têm mensagens humanas. `finally` limpa recursos.

Mostrar `useDebouncedSearch`: o temporizador espera 400 ms e Enter faz flush. Relacionar `onChange`, `onSubmit`, `onClick`, `onError` e `hashchange` com a programação orientada a eventos.

## 5. Persistência e acessibilidade — 60 segundos

Guardar um favorito, alterar a ordenação e atualizar. Mostrar as chaves `vitrine:favorites:v1` e `vitrine:filters:v1`. A leitura valida o JSON e os valores; falhas de storage não impedem usar a aplicação. Os snapshots permitem consultar favoritos sem chamar a API. Explicar a origem do localStorage e a diferença entre favoritos offline e uma PWA.

Mostrar labels, foco visível, `aria-live`, estado `aria-busy`, diálogo nativo, Escape e restauro do foco.

## 6. Verificação, decisões e aprendizagem — 60 segundos

Mostrar os testes unitários e os cenários e2e. Explicar como se testa erro/Retry, dados inválidos, cancelamento e timeout. Referir que carregar a coleção completa funciona para este catálogo, mas uma aplicação maior exigiria paginação no servidor.

Decisões: localStorage evita backend para cumprir a opção obrigatória; o proxy resolve a comunicação em dev; normalizar a fronteira API/UI simplifica componentes. Aprendizagens a discutir pelo grupo: concorrência de pedidos, limpeza de efeitos, limites do armazenamento e a diferença entre validar o build e testar a utilização.
