# Portfólio · Theodoro Mimura

Meu portfólio pessoal: projetos, calendários de atividade do GitHub e do Strava, os livros que li no ano e contato. Feito com [Astro](https://astro.build) e hospedado no Cloudflare Pages.

O site é estático. Os dados do GitHub, do Strava e do Goodreads são buscados durante o build, e um workflow refaz o build todo dia.

## Executar localmente

Precisa do Node 22.

```sh
git clone https://github.com/theomeme/portfolio.git
cd portfolio
npm install
npm run dev
```

Acesse [localhost:4321](http://localhost:4321). Para gerar o site final em `dist/`, use `npm run build`.

## De onde vêm os dados

| Seção | Fonte no build | Sem acesso à fonte |
| --- | --- | --- |
| GitHub activity | [github-contributions-api](https://github-contributions-api.jogruber.de), sem chave | `src/data/snapshot.json` |
| Strava activity | API do Strava, com as variáveis `STRAVA_*` | `src/data/snapshot.json` |
| Books | RSS público das estantes `read` e `currently-reading` do Goodreads | `src/data/books.ts` |

Se uma fonte falhar, o build não quebra: ele usa a cópia salva e avisa no log com uma linha `[data] ...: using the snapshot`.

## Publicar no Cloudflare Pages

1. No painel do Cloudflare, vá em **Workers & Pages → Create → Pages → Connect to Git** e escolha este repositório.
2. Configure o build:
   - **Framework preset:** Astro
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
   - **Variável de ambiente:** `NODE_VERSION` = `22`
3. Para o calendário do Strava, siga a seção abaixo e adicione as três variáveis `STRAVA_*` em **Settings → Variables and Secrets**, como secrets.
4. Para o domínio, vá em **Custom domains** no projeto do Pages e adicione o domínio. Se ele foi comprado no Cloudflare, o DNS e o HTTPS ficam prontos sozinhos.

### Build diário

1. No projeto do Pages, vá em **Settings → Builds → Deploy hooks**, crie um hook para a branch `main` e copie a URL.
2. Neste repositório no GitHub, vá em **Settings → Secrets and variables → Actions** e crie o secret `CLOUDFLARE_DEPLOY_HOOK` com essa URL.

O workflow [daily-rebuild.yml](.github/workflows/daily-rebuild.yml) chama o hook todo dia às 06:17 (horário de Brasília). Para rodar na hora, use **Actions → Daily rebuild → Run workflow**.

### Token do Strava

1. Crie um app em [strava.com/settings/api](https://www.strava.com/settings/api). Em **Authorization Callback Domain**, use `localhost`.
2. Rode, com o Client ID e o Client Secret do app:

   ```sh
   STRAVA_CLIENT_ID=... STRAVA_CLIENT_SECRET=... npm run strava:token
   ```

3. Abra o endereço que o script mostra, autorize e cole de volta o endereço `localhost` para onde o navegador foi. O script imprime o `STRAVA_REFRESH_TOKEN`.

O refresh token só lê as suas atividades. Guarde-o como secret e nunca no repositório.

## Estrutura

| Caminho | Responsabilidade |
| --- | --- |
| [src/pages/index.astro](src/pages/index.astro) | Busca os dados no build e monta a página |
| [src/components/](src/components/) | Seções da página, o calendário em SVG e a estante de livros |
| [src/lib/data.ts](src/lib/data.ts) | Carregadores do GitHub, do Strava e do Goodreads, e o cálculo do calendário |
| [src/data/](src/data/) | Projetos, ferramentas e as cópias salvas dos dados |
| [src/assets/](src/assets/) | Imagens do Pilar e do Gearberry |
| [scripts/strava-token.mjs](scripts/strava-token.mjs) | Gera o refresh token do Strava |

A versão anterior, com o efeito de água do Rainpane, continua no histórico da branch `main`.
