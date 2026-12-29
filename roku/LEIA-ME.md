# FeijoFlix para Roku

Aplicativo próprio da Roku (BrightScript e SceneGraph). Usa o mesmo banco, os mesmos códigos e a mesma lista do site: o que o painel publica chega sozinho.

## Instalar na TV

A TV e o computador precisam estar na mesma rede.

1. Na TV, na tela inicial da Roku, aperte com calma: Início 3 vezes, Cima 2 vezes, Direita, Esquerda, Direita, Esquerda, Direita.
2. Na tela que abre, anote o endereço da TV (algo como `192.168.0.15`), ative o modo de desenvolvedor, aceite os termos e crie uma senha. A TV reinicia.
3. No computador, abra esse endereço no navegador. Usuário: `rokudev`. Senha: a que você criou.
4. Em Upload, escolha `FeijoFlix-Roku.zip` e clique em Install. O aplicativo abre na TV.

A Roku guarda um só aplicativo instalado assim por vez. Para atualizar, envie o novo `.zip` por cima. Pendrive não instala aplicativos na Roku.

## Controle

| Tecla  | No guia   | Assistindo                                                          |
| ------ | --------- | ------------------------------------------------------------------- |
| Setas  | Andar     | Cima e baixo trocam de canal; nos filmes, os lados avançam e voltam |
| OK     | Abrir     | Mostrar informações; nos filmes, pausar                             |
| Voltar | Voltar    | Ir ao guia com o vídeo em miniatura                                 |
| \*     | Favoritar | Legenda e áudio, no menu da Roku                                    |

## Montar o pacote

```bash
node roku/montar.mjs
```

Sai em `roku/FeijoFlix-Roku.zip`. A lista vem de `src/player/catalogo.json`, sem os clipes do YouTube e sem os canais ocultos. `formatos.json` diz o formato de cada rádio; uma rádio que não está ali é tentada em MP3, AAC e HLS.
