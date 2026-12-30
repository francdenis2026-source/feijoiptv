# FeijoFlix para Windows

Um instalador `.exe` para Windows 10 e 11 (64 bits). As telas ficam dentro do programa: ele não abre o site e não depende da hospedagem dele. A internet continua necessária para os canais, o guia de programação e o banco (Supabase).

## Gerar o instalador

Em um computador com Windows, rode `bun install` (ou `npm install --legacy-peer-deps`) na raiz do projeto. Depois:

```bash
cd windows
npm install
npm run pacote
```

Sai em `dist/FeijoFlix-Instalador-<versão>.exe`.

Canais publicados pelo painel chegam sozinhos. Mudanças nas telas, no código ou em `catalogo.json` pedem um instalador novo: aumente `version` em `package.json`. Não mude `appId`: o Windows trataria como outro programa.

## Como funciona

- `entrada.tsx` abre o player e o painel de `src/player/`. Não há cópia do código.
- `servidor.ts` faz dentro do computador o que o site faria: telas, guia de programação e som das duas rádios Difusora. Só o próprio computador alcança.
- `principal.cjs` abre a janela. Não mude `PORTA`: a ativação de cada pessoa fica guardada nesse endereço.
- Links para fora (WhatsApp, e-mail) abrem no navegador da pessoa.
- `F11` liga e desliga a tela cheia. `F5` recarrega.
- O instalador não tem assinatura digital: o Windows pode mostrar o aviso do SmartScreen.
