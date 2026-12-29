# FeijoFlix para Windows

Um instalador `.exe` para Windows 10 e 11 (64 bits). O programa abre o site publicado em uma janela própria, então o que for publicado no site chega sozinho aos computadores.

## Gerar o instalador

Em um computador com Windows, nesta pasta:

```bash
bun install && bun run pacote
```

Sai em `dist/FeijoFlix-Instalador-<versão>.exe`. No Linux, o gerador precisa do Wine.

Só é preciso gerar de novo para mudar algo desta pasta (endereço do site, ícone, janela) ou atualizar o Electron. Nesse caso, aumente `version` em `package.json`. Não mude `appId`: o Windows trataria como outro programa.

## Como funciona

- `principal.cjs` abre a janela. Se o endereço do site mudar, troque em `SITIO` e em `sem-internet.html`.
- Links para fora (WhatsApp, e-mail) abrem no navegador da pessoa.
- `F11` liga e desliga a tela cheia. `F5` recarrega.
- O instalador não tem assinatura digital: o Windows pode mostrar o aviso do SmartScreen.
