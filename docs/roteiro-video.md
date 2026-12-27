# Roteiro de demonstração — cerca de 4 minutos

Grava o ecrã da aplicação em funcionamento com a tua explicação. Antes de começar, corre `npm ci` e `npm run dev`. Abre o navegador e as ferramentas de rede. Evita mostrar outras páginas, contas ou informação pessoal.

| Tempo     | Mostrar                                                                          | Explicar                                                                                                                                                              |
| --------- | -------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0:00–0:25 | Página inicial e catálogo                                                        | Vitrine é uma SPA React/Vite; os produtos vêm da DummyJSON e os preços estão em USD.                                                                                  |
| 0:25–1:00 | Escrever `phone`, esperar; mudar para `chair` e premir Enter                     | Debounce de 400 ms reduz pedidos; Enter pesquisa sem esperar pelo temporizador. Mostrar os GET na rede.                                                               |
| 1:00–1:35 | Limpar, escolher uma categoria, stock e preço; inverter ordem                    | Filtros e ordenação são aplicados à coleção no cliente. Não há novo GET ao mudar estes controlos.                                                                     |
| 1:35–2:00 | Todas as categorias, 6 por página, próxima/anterior                              | Paginação local e ajuste para a primeira página quando os critérios mudam.                                                                                            |
| 2:00–2:35 | Guardar dois produtos, abrir favoritos, recarregar; abrir detalhes e Escape      | localStorage guarda favoritos e critérios. Mostrar imagem, número, data e disponibilidade.                                                                            |
| 2:35–3:00 | Pesquisar `zzzzinexistente987654`                                                | Estado vazio dá uma ação para limpar os filtros.                                                                                                                      |
| 3:00–3:40 | Bloquear pedidos a `/api/products`, pesquisar, mostrar erro, desbloquear e Retry | Mensagem humana, tentativa de novo; timeout de 8 segundos, cancelamento do pedido anterior e verificação de HTTP. Usar throttling para mostrar o skeleton de loading. |
| 3:40–4:00 | Atualizar, voltar a favoritos e reduzir a largura                                | Persistência restaurada, interface responsiva e navegação sem recarregar a SPA.                                                                                       |

Para o erro em desenvolvimento, usa DevTools → Network request blocking e adiciona `*/api/products*`. Desativa o bloqueio antes de Retry. Um erro de rede pode ser imediato; o timeout exige um pedido que permaneça pendente por mais de 8 segundos. O cancelamento pode ver-se como `canceled` quando uma nova pesquisa substitui um pedido lento.

Depois de gravar, verifica se a imagem e a voz estão legíveis e se a duração fica entre 3 e 5 minutos. Exporta MP4 ou usa um link não listado, conforme o enunciado.
