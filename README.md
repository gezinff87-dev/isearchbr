# ISearch

Interface web para descoberta de serviços de streaming, com perfis locais, favoritos, busca por categoria e abertura cinematográfica.

**Site:** https://gezinff87-dev.github.io/isearchbr/

O projeto não hospeda, retransmite nem faz proxy de vídeos. Use exclusivamente catálogos e destinos autorizados.

## Estrutura

```text
isearchbr/
├── index.html
├── assets/
│   ├── css/
│   │   ├── main.css
│   │   └── tailwind.input.css
│   ├── js/
│   │   ├── app.js
│   │   └── startup.js
│   ├── images/
│   │   ├── banners/
│   │   └── categories/
│   └── audio/intro.mp3
├── api/
├── lib/catalog.js
├── public/index.html
├── test/
├── .env.example
├── package.json
└── vercel.json
```

## Desenvolvimento

Node.js 22 e npm.

```sh
npm install
npm run build:css
npm run check
npm test
```

Sirva a raiz com um servidor HTTP estático, por exemplo `python -m http.server 8000`. A interface local pode ser navegada sem a API, mas pesquisas precisam de um backend configurado para a origem local.

O Tailwind compilado é gerado em `assets/css/tailwind.generated.css`. Se ausente, a interface mantém seus estilos próprios e tenta usar o CDN. Para produção, prefira compilar e versionar o CSS gerado.

## API e configuração

Configure na Vercel as variáveis `CATALOG_SOURCE_URL` (URL HTTPS de catálogo autorizado) e `STREAM_API_KEY` (segredo de pelo menos 32 caracteres). Nunca publique os valores. A URL pública da API está no início de `assets/js/app.js`. Para outra origem, revise o CORS de `api/web-search.js`.

| Método | Rota | Descrição |
| --- | --- | --- |
| GET | `/api/health` | Disponibilidade |
| POST | `/api/search` | Consulta autenticada por Bearer token |
| POST | `/api/web-search` | Consulta web com restrição CORS |

Envie JSON com `category`: `netflix`, `anime` ou `drama`. O resultado contém `ok`, `category` e `link` (nome e URL). Cache de 15 minutos e limites por instância. CORS não é autenticação nem impede clientes externos ao navegador.

## Privacidade e publicação

Perfis e favoritos ficam no armazenamento local. A abertura sonora requer consentimento. O frontend é publicado pelo GitHub Pages na raiz; as funções serverless mantêm a estrutura da Vercel.

Marcas, logotipos, imagens e áudio de terceiros pertencem aos respectivos titulares. Confirme os direitos de redistribuição antes de publicar mídias. Um repositório público não concede, por si só, licença de reutilização do código ou de materiais de terceiros.
