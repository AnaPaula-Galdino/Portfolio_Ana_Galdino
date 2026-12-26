# Portfólio de Ana Paula Galdino

Site pessoal sobre automação, IA aplicada e dados.

**Acesse:** https://anapaula-galdino.github.io/Portfolio_Ana_Galdino/

## O que tem no site

* Abertura com uma grade de papéis que se bagunça e se organiza sozinha
* Resultados de automação no faturamento
* Simulação interativa de uma solução multiagente, com orquestrador, especialistas, auditoria e decisão humana. Os dados são fictícios, as respostas são roteirizadas e nenhum modelo de IA é chamado
* Trajetória, projetos, competências, formação e contatos

## Como foi feito

HTML, CSS e JavaScript puros, sem framework e sem etapa de build. A animação usa Canvas, o fluxo dos agentes usa SVG e as fontes ficam no próprio repositório. O site se adapta ao celular e respeita a preferência por menos movimento.

| Arquivo | Conteúdo |
| --- | --- |
| `index.html` | Textos e estrutura |
| `styles.css` | Visual |
| `app.js` | Papéis da abertura e simulação dos agentes |
| `fonts/` | Anybody e Instrument Sans, com suas licenças |
| `capa.png` | Imagem que aparece ao compartilhar o link |

Para ver no computador, rode `python -m http.server` nesta pasta e abra http://localhost:8000.
