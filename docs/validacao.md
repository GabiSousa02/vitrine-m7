# Validação da entrega

## Verificado localmente

- 17 testes unitários aprovados: contrato HTTP, timeout, cancelamento, erros, normalização, formatação, filtro, ordenação, paginação e armazenamento inválido.
- 8 testes de integração React em jsdom aprovados: pesquisa, Enter, filtros, paginação, favoritos após restauro, favoritos sem API, estados/Retry, diálogo/foco, imagens e evento storage.
- Build de produção Vite concluído.
- Formatação verificada com Prettier.
- Pedido real a `https://dummyjson.com/products?limit=0`: HTTP 200 e 194 produtos na verificação. A coleção pode mudar.

## Testes de navegador

São fornecidos dez cenários Playwright (cinco fluxos em desktop e viewport móvel) e um workflow GitHub Actions que os executa com Chromium. Os resultados de cada execução podem ser consultados no separador Actions do repositório, e as capturas/diagnósticos ficam no artefacto `resultados-navegador`.

No ambiente local de preparação, o arranque do Edge e a instalação de Chromium foram bloqueados por permissões do ambiente Windows; a abertura do servidor local no navegador também não ficou disponível. Estes bloqueios não constituem validação visual. Os testes jsdom verificam comportamento do DOM e não layout, contraste nem a implementação nativa do diálogo. A execução no GitHub é independente desse ambiente local.

## Material de apresentação

Incluídos roteiros para demonstração em vídeo de 3–5 minutos e apresentação oral de 5–7 minutos. A gravação e a participação dos membros do grupo não fazem parte dos testes automáticos e ainda têm de ser realizadas.
