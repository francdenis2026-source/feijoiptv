# FeijoFlix para Android

Um `.apk` para celular, tablet e TV com Android 8 ou mais novo. As telas ficam dentro do aplicativo: ele não abre o site e não depende da hospedagem dele. A internet continua necessária para os canais, o guia de programação e o banco (Supabase).

## Gerar o APK

Instale o Android Studio e rode `bun install` (ou `npm install --legacy-peer-deps`) na raiz do projeto. Ainda na raiz:

```bash
node node_modules/vite/bin/vite.js build --config android/vite.config.ts
cd android
./gradlew assembleRelease
```

Sai em `app/build/outputs/apk/release/app-release.apk`. Se o Gradle não achar o SDK, abra a pasta `android/` no Android Studio uma vez.

## Chave

Sem `android/chave.properties`, o APK sai assinado com a chave de teste do computador. Para distribuir, crie o arquivo com `arquivo`, `senha` e `apelido` da chave definitiva. Ela nunca entra neste repositório. Guarde uma cópia: sem ela não dá para atualizar o aplicativo de quem já instalou.

Mudanças nas telas, no código ou em `catalogo.json` pedem um APK novo: aumente `versionCode` e `versionName` em `app/build.gradle`. Não mude `applicationId`.

## Como funciona

- `web/entrada.tsx` abre o player e o painel de `src/player/`. Não há cópia do código.
- `Principal.java` entrega as telas em `http://localhost/`, endereço que só existe dentro do aplicativo. Não mude: a ativação fica guardada nele.
- O guia é lido no próprio aparelho (`web/guia.ts`). As rádios Difusora tocam direto da emissora.
