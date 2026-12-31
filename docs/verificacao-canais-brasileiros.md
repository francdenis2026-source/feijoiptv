# Verificação de canais brasileiros

Em 30/12/2026, foram selecionadas 468 entradas por região, categoria ou nome brasileiro. A identificação pode incluir canais classificados incorretamente.

O teste abriu os sinais em Chromium com o reprodutor HLS/MPEG-TS e exigiu avanço da reprodução e quadros de vídeo decodificados. Foram feitas novas tentativas nos sinais diretos que falharam, inclusive com HTTPS quando o endereço original usava HTTP.

- 141 entradas passaram.
- 324 entradas foram tentadas sem confirmação de vídeo.
- 3 entradas de áudio/música ficaram fora do teste e foram retiradas da lista visível por falta de confirmação.

A lista de IDs verificados está em `src/player/canais-verificados-brasil.ts`. As entradas retiradas estão registradas em `db.removidos` no catálogo. A filtragem também vale para catálogos antigos do painel e do cache.

A disponibilidade varia conforme região, rede, navegador e autorização do provedor. Para reincluir um canal, confirme a reprodução e atualize o catálogo e as listas de verificação.

## Novas fontes de iptv-org

Em 30/12/2026, os sinais de Adesso TV, AWTV, Canal FDR, History Channel e Sony Channel tiveram quadros decodificados no Chromium. O sinal de VEJA+ TV foi descartado por já existir VEJA+ no catálogo. Fontes e disponibilidade podem mudar conforme a região.
