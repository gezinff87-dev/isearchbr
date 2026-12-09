# API Search IPTV

API server-side privada para consulta de catálogos autorizados. Não transmite vídeos nem faz proxy de conteúdo. A fonte do catálogo e o token são exclusivamente variáveis do servidor.

## Vercel

Configure `CATALOG_SOURCE_URL` (URL HTTPS do catálogo autorizado) e `STREAM_API_KEY` (segredo aleatório com pelo menos 32 caracteres, idealmente 64 hexadecimais). Não publique essas variáveis. Faça redeploy após alterações.

- GET /api/health: disponibilidade da função, sem dados internos.
- POST /api/search: Authorization: Bearer TOKEN; Content-Type: application/json.
- Corpo: {"category":"netflix"} (também anime e drama).
- Sucesso: {"ok":true,"category":"netflix","link":{"name":"Nome","url":"https://example.com/"}}
- Erros genéricos, sem URL da origem ou stack trace.
- Cache interno de 15 minutos por instância e limite de 60 consultas autenticadas por minuto por instância. Não é um rate limit distribuído. O cooldown do usuário continua no bot.
- A URL de destino é devolvida ao bot por necessidade funcional; não é possível ocultá-la de quem abre o link.

Execute npm install e npm test para validar os testes. Use somente fontes e links cuja distribuição seja autorizada.
