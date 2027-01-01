# FeijoFlix

TV, rádio e filmes em um só lugar. Desenvolvido por Franc D'nis.

- `/` abre o player e `/painel` abre o painel do administrador.
- O player é React com TypeScript e Vite, em `src/player/`. O painel fica em `src/player/painel/`.
- Canais e textos de fábrica: `src/player/catalogo.json`. Links antigos em `/tv/` levam para `/`.
- Contas, aparelhos e histórico de acessos ficam no Supabase. A estrutura está em `banco/instalar.sql`: rode no SQL Editor de um projeto novo e inclua seu usuário em `tv.admins`. Num banco que já existe, rode `banco/um-aparelho.sql`, `banco/nome-do-usuario.sql`, `banco/conta.sql`, `banco/acessos.sql` e `banco/registros.sql`.
- Para usar outro banco, defina `VITE_BANCO_URL` e `VITE_BANCO_CHAVE` (a chave publicável) no build.
- Este repositório é público: nunca coloque aqui códigos de ativação, senhas ou a chave do APK.

## Publicar na Cloudflare

1. Em [dash.cloudflare.com](https://dash.cloudflare.com), abra Workers e crie um projeto importando este repositório.
2. Nome do projeto: `feijoflix`. Branch: `main`.
3. Comando de build: `bun run build`. Comando de deploy: `bunx wrangler@4 deploy --config .output/server/wrangler.json --name feijoflix`.

Depois disso, cada envio para a `main` publica sozinho.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://feijoflix.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/f5582f6d-cbf4-4994-a2b7-66e68f8397e1).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

Para sincronizar favoritos entre aparelhos, aplique [banco/favoritos.sql](banco/favoritos.sql) no mesmo projeto Supabase após a instalação. Cada aparelho envia suas marcações antigas ao abrir o guia com a conta ativa.

## Contagem da tela de entrada

Enquanto estiver visível, a tela consulta a versão do catálogo a cada 30 segundos e ao recuperar a conexão. Conta os itens exibíveis no aparelho antes do filtro infantil. Canais ocultos e links de sites ficam de fora.

O [monitor de sinais](https://github.com/francdenis2026-source/feijoiptv/actions/workflows/sinais.yml) roda pelo GitHub Actions a cada 20 minutos, sujeito à fila do GitHub. O fluxo precisa de escrita na branch `sinais` e pode ser iniciado manualmente em Actions. O relatório público contém apenas hashes das fontes com falha e horários. O player o consulta a cada cinco minutos. Duas respostas HTTP de falha (404, 410, 500, 502, 503 ou 504) descontam a fonte sem excluir o canal. Uma resposta com mídia restabelece a contagem. Bloqueios regionais, erros de conexão e verificações inconclusivas não geram novas baixas. Sem relatório recente (até duas horas), a tela usa o catálogo. A verificação não garante reprodução em todas as regiões ou aparelhos.
