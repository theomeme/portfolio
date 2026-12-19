# Portfólio · Theodoro Mimura

Meu portfólio, visto através de água. O texto, os botões e os links são HTML de verdade, desenhados num canvas WebGL 2 com **HTML-in-Canvas**. As gotas distorcem a página, e ela continua funcionando por baixo.

## O que dá para fazer

- Clicar numa cor do painel tinge a página inteira e copia o hex. Clicar de novo, ou em **Reset**, volta ao normal.
- Os controles mudam a refração, a dispersão e a chuva.
- A gota grande pode ser arrastada e serve de lupa.
- **Dark paper** troca para o tema escuro.
- A seção **Activity** mostra o calendário de contribuições do GitHub. Os dados vêm ao vivo de uma API pública ([github-contributions-api](https://github-contributions-api.jogruber.de)); se ela falhar, a página usa a cópia salva no `app.js`.

## Executar localmente

Não há dependências nem etapa de compilação. Use um servidor local, porque o navegador bloqueia as imagens no canvas quando o arquivo é aberto direto do disco.

```sh
git clone https://github.com/theomeme/portfolio.git
cd portfolio
python3 -m http.server 8000 --bind 127.0.0.1
```

Acesse [localhost:8000](http://localhost:8000).

## Navegadores

A água precisa do Chrome ou do Edge 157 ou mais novo, no computador. Nos outros, a página abre como HTML comum, sem a água. Para ver essa versão em qualquer navegador, acesse `/#dry`.

## Estrutura

| Arquivo | Responsabilidade |
| --- | --- |
| [index.html](index.html) | Conteúdo, projetos e painel lateral |
| [styles.css](styles.css) | Layout, temas claro e escuro e cores derivadas da cor escolhida |
| [app.js](app.js) | Painel de cores, simulação da água e shaders |
| [assets/](assets/) | Imagens do Pilar e do Gearberry |

## Crédito

O efeito de água e o visual vêm do [Rainpane](https://claude.ai/artifact/7cCNqKnoFSoib9SuNLB3vk).
