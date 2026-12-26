# Portfólio de Ana Paula Galdino

Site pessoal sobre automação, IA aplicada e dados.

**Acesse:** https://anapaula-galdino.github.io/Portfolio_Ana_Galdino/

## O que tem no site

* Abertura com papéis que se bagunçam e se organizam sozinhos
* Modo claro e modo escuro
* Resultados de automação no faturamento
* Simulação interativa de uma solução multiagente, com orquestrador, especialistas, auditoria e decisão humana. Os dados são fictícios, as respostas são roteirizadas e nenhum modelo de IA é chamado
* Ferramentas em bolas que se mexem, com clique e arraste
* Trajetória, projetos, competências, formação e contatos

## Como foi feito

HTML, CSS e JavaScript puros, sem framework e sem etapa de build. A animação usa Canvas, o fluxo dos agentes usa SVG e a fonte fica no próprio repositório. O site se adapta ao celular e respeita a preferência por menos movimento.

| Arquivo | Conteúdo |
| --- | --- |
| `index.html` | Textos e estrutura |
| `styles.css` | Visual |
| `app.js` | Tema, papéis da abertura, ferramentas e simulação dos agentes |
| `fonts/` | Figtree, com sua licença |
| `capa.png` | Imagem que aparece ao compartilhar o link |

Para ver no computador, rode `python -m http.server` nesta pasta e abra http://localhost:8000.
