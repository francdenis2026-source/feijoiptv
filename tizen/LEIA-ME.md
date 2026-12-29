# FeijoFlix para TV Samsung (Tizen)

O mesmo player do site, em um pacote `.wgt` para TVs Samsung de 2019 em diante (Tizen 5.0 ou mais novo). O vídeo toca no AVPlay, o reprodutor da própria TV.

## Gerar o pacote

Na raiz do projeto rode `bun install`. Depois:

```bash
cd tizen && bun install && bun run pacote
```

Sai em `tizen/FeijoFlix.wgt`, ainda sem assinatura. A TV só aceita pacotes assinados com um certificado feito para ela.

Para lançar uma versão nova, aumente `version` em `config.xml`. Não mude `id` nem `package`: a TV trataria como outro aplicativo.

## Instalar na TV

O [Apps2Samsung](https://github.com/Apps2Samsung/Apps2Samsung) cria o certificado, assina e instala. Roda em Windows, macOS, Linux, Android e iPhone.

1. Deixe a TV e o computador (ou celular) na mesma rede.
2. Na TV, abra Apps e digite `12345`. Ligue o Developer mode, informe o IP que o Apps2Samsung mostra e reinicie a TV segurando o botão de desligar.
3. No Apps2Samsung, escolha a TV, escolha o arquivo `FeijoFlix.wgt` e instale. Na primeira vez ele pede sua conta Samsung para criar o certificado.

Para atualizar, instale por cima com o mesmo certificado: a ativação continua.

## Como funciona

- `principal.tsx` abre o player de `src/player/`. Não há cópia do código.
- `css-antigo.ts` e `compat.ts` traduzem o que o navegador das TVs antigas (Chrome 63 em diante) não entende.
- Guia de programação, cartazes e clipes vêm do site publicado (`src/player/sitio.ts`). Os clipes passam por `public/tv/clipe.html`.
- Canais publicados pelo painel chegam sozinhos. Mudanças em `catalogo.json` ou no código pedem um pacote novo.
