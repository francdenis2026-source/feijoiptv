# Transmissão HTTPS dos canais Magostream

Os canais com identificador `mago-` usam o endpoint de mesma origem `/api/sinal/` e o reprodutor MPEG-TS no navegador.

## Configuração no servidor

Configure o segredo **MAGOSTREAM_URL_MODELO** no ambiente do servidor/Lovable. O valor deve ser a URL completa de um dos sinais autorizados, substituindo apenas o número do canal antes de `.ts` por `{id}`. O servidor aceita somente o host configurado no código e não envia a URL de origem ao navegador. Não use prefixo `VITE_` e não grave o segredo no Git.

O endpoint só aceita IDs presentes no catálogo. Ele transmite a resposta em fluxo e não segue redirecionamentos. A origem precisa estar acessível ao servidor de hospedagem e fornecer MPEG-TS compatível com o navegador. Se a hospedagem não permitir conexões HTTP de saída ou conexões longas, será necessário um serviço de retransmissão autorizado com HTTPS.

A transmissão consome banda do servidor para cada espectador. Para uma plataforma pública, configure limites de uso e autenticação na infraestrutura antes de ampliar o acesso.

As URLs de origem foram removidas do catálogo atual. Como foram incluídas no commit anterior, considere revogar ou trocar as credenciais da conta de origem. O histórico publicado permanece acessível conforme as permissões do repositório.
