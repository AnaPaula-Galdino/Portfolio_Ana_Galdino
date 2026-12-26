const parado = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Tema claro ou escuro */
{
  const raiz = document.documentElement, botao = document.getElementById('tema');
  const aplicar = tema => {
    raiz.dataset.tema = tema;
    const texto = tema === 'escuro' ? 'Modo claro' : 'Modo escuro';
    botao.querySelector('span').textContent = texto;
    botao.setAttribute('aria-label', `Mudar para ${texto.toLowerCase()}`);
    dispatchEvent(new Event('aparencia'));
  };
  botao.addEventListener('click', () => {
    const tema = raiz.dataset.tema === 'escuro' ? 'claro' : 'escuro';
    try { localStorage.setItem('tema', tema); } catch {}
    aplicar(tema);
  });
  aplicar(raiz.dataset.tema);
}

/* Resultados: 100 papéis por gráfico, que somem na proporção eliminada */
{
  const obsGrade = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('anda'); obsGrade.unobserve(e.target); }
  }), { threshold: .6 });
  for (const g of document.querySelectorAll('.grade')) {
    const fica = 100 - g.dataset.some;
    g.innerHTML = Array.from({ length: 100 }, (_, i) => `<i${i >= fica ? ` class="foi" style="--d:${(100 - i) * 14}ms"` : ''}></i>`).join('');
    if (!parado) obsGrade.observe(g);
  }
}

/* Trajetória: cada degrau abre um cargo */
{
  const abas = [...document.querySelectorAll('.degraus button')];
  const abrir = n => abas.forEach((b, i) => {
    b.setAttribute('aria-selected', i === n);
    b.tabIndex = i === n ? 0 : -1;
    document.getElementById(`cargo${i}`).classList.toggle('aberto', i === n);
  });
  abas.forEach((b, i) => {
    b.addEventListener('click', () => abrir(i));
    b.addEventListener('keydown', e => {
      const n = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: abas.length - 1 }[e.key];
      if (n === undefined || !abas[n]) return;
      e.preventDefault(); abrir(n); abas[n].focus();
    });
  });
  abrir(abas.length - 1);
}

/* Abertura: os papéis entram bagunçados, passam pela Ana e saem em ordem */
{
  const raiz = document.documentElement, hero = document.querySelector('.hero');
  const retrato = document.getElementById('retrato');
  const tela = document.getElementById('papeis'), ctx = tela.getContext('2d');
  let larg = 0, alt = 0, p0 = [], cores = [], quadro = 0, tempo = 0, antes = 0, visivel = true, mouse = null;
  let F = {};
  const acaso = n => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
  const suave = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };

  const montar = () => {
    const w = Math.max(34, Math.min(52, larg * .036)), vao = w * 1.55, n = Math.ceil((larg + vao * 2) / vao);
    return Array.from({ length: n * 2 }, (_, i) => ({ w, col: i >> 1, lin: i % 2, n, vao }));
  };
  const alvo = (p, i, t) => {
    const total = p.n * p.vao, x = (p.col * p.vao + t * 38) % total - p.vao;
    const caos = 1 - suave((x - F.x + p.vao * 3) / (F.w * .5 + p.vao * 3));
    const base = F.y + F.h * .7 + (p.lin - .5) * p.w * 1.42;
    return [x + (acaso(i) - .5) * p.vao * 1.3 * caos, base + (acaso(i + 50) - .5) * p.w * 1.2 * caos, (acaso(i + 90) - .5) * 2.6 * caos];
  };

  const medir = () => {
    const h = hero.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
    const caixa = e => { const r = e.getBoundingClientRect(); return { x: r.left - h.left, y: r.top - h.top, w: r.width, h: r.height }; };
    larg = h.width; alt = h.height; F = caixa(retrato);
    tela.width = larg * d; tela.height = alt * d; ctx.setTransform(d, 0, 0, d, 0, 0);
    const css = getComputedStyle(raiz);
    cores = [1, 2, 3].map(n => [css.getPropertyValue(`--papel${n}`), css.getPropertyValue(`--traco${n}`)]);
    p0 = montar().map((p, i) => {
      const [x, y, r] = alvo(p, i, tempo);
      return { ...p, x, y, r, vx: 0, vy: 0, vr: 0, espera: 0 };
    });
  };
  const desenhar = () => {
    ctx.clearRect(0, 0, larg, alt);
    p0.forEach((p, i) => {
      const w = p.w, a = w * 1.22, [fundo, traco] = cores[(i * 5 + p.col) % 7 % 3];
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r);
      ctx.fillStyle = fundo; ctx.beginPath(); ctx.roundRect(-w / 2, -a / 2, w, a, w * .08); ctx.fill();
      ctx.fillStyle = traco;
      const t = Math.max(1.2, w * .055);
      ctx.fillRect(-w * .32, -a * .32, w * .32, t * 1.8);
      ctx.fillRect(-w * .32, -a * .07, w * .64, t);
      ctx.fillRect(-w * .32, a * .08, w * .64, t);
      ctx.fillRect(-w * .32, a * .23, w * .4, t);
      ctx.restore();
    });
  };
  const passo = agora => {
    const dt = Math.min(.05, (agora - antes) / 1000); antes = agora; tempo += dt;
    const q = dt * 60;
    p0.forEach((p, i) => {
      const [hx, hy, hr] = alvo(p, i, tempo);
      if (p.espera > 0) { p.espera -= q; p.x += p.vx * q; p.y += p.vy * q; p.r += p.vr * q; p.vx *= .95; p.vy *= .95; return; }
      if (Math.abs(hx - p.x) > larg * .7) { p.x = hx; p.y = hy; p.r = hr; p.vx = p.vy = p.vr = 0; return; }
      p.vx = (p.vx + (hx - p.x) * .03 * q) * .82; p.vy = (p.vy + (hy - p.y) * .03 * q) * .82;
      p.vr = (p.vr + (hr - p.r) * .04 * q) * .8;
      if (mouse) {
        const dx = p.x - mouse.x, dy = p.y - mouse.y, d = Math.hypot(dx, dy) || 1;
        if (d < 110) { const f = (1 - d / 110) * 6 * q; p.vx += dx / d * f; p.vy += dy / d * f; p.vr += dx / d * f * .012; }
      }
      p.x += p.vx * q; p.y += p.vy * q; p.r += p.vr * q;
    });
    desenhar();
    quadro = visivel ? requestAnimationFrame(passo) : 0;
  };
  const acordar = () => { if (!quadro && !parado) { antes = performance.now(); quadro = requestAnimationFrame(passo); } };
  const soltar = () => p0.forEach((p, i) => {
    const a = Math.random() * 6.283, f = 4 + Math.random() * 9;
    p.vx = Math.cos(a) * f; p.vy = Math.sin(a) * f; p.vr = (Math.random() - .5) * .2; p.espera = 40 + i * .8;
  });
  const refazer = () => { medir(); desenhar(); };

  refazer();
  addEventListener('aparencia', refazer);
  const obsHero = new ResizeObserver(refazer);
  obsHero.observe(hero);
  const botao = document.getElementById('baguncar');
  if (parado) botao.hidden = true;
  else {
    const obsVer = new IntersectionObserver(([e]) => { visivel = e.isIntersecting; if (visivel) acordar(); });
    obsVer.observe(hero);
    hero.addEventListener('pointermove', e => {
      if (e.pointerType === 'touch') return;
      const h = hero.getBoundingClientRect();
      mouse = { x: e.clientX - h.left, y: e.clientY - h.top };
    });
    hero.addEventListener('pointerleave', () => { mouse = null; });
    botao.addEventListener('click', soltar);
    soltar();
  }
}

/* Ferramentas: bolas com física simples. O tema escolhido cresce, os outros viram pontos */
{
  const temas = [
    { nome: 'IA aplicada', cor: 'marca', sobre: 'sobre', itens: [
      ['Agentes de IA', 'Assistentes que entendem um pedido, consultam informações e executam tarefas.'],
      ['Arquitetura multiagente', 'Um orquestrador divide o trabalho entre especialistas e uma auditoria confere o resultado.'],
      ['IA generativa', 'Usei em um assistente para o faturamento, que reduziu o retrabalho da equipe em 75%.'],
      ['Claude Code', 'Para construir automações e agentes conversando com a IA em cima do código.'],
      ['Codex', 'Apoio de IA para escrever, revisar e corrigir código.'],
      ['Gemini', 'Modelos do Google para texto, análise e protótipos.'],
      ['Vertex AI', 'Plataforma do Google Cloud para levar soluções de IA à operação.'],
      ['AI Studio', 'Ambiente do Google para testar prompts e ideias de IA.'],
      ['Fin AI', 'Agente de atendimento do Intercom. Transformo procedimentos manuais em fluxos que ele segue.']] },
    { nome: 'Automação', cor: 'destaque', sobre: 'noite', itens: [
      ['n8n', 'Fluxos que conectam sistemas, APIs e IA.'],
      ['Make', 'Automações visuais entre aplicativos.'],
      ['Zapier', 'Integrações rápidas entre ferramentas do dia a dia.'],
      ['Power Apps', 'Aplicativos internos com pouco código.'],
      ['RPA', 'Robôs que assumem tarefas repetitivas em sistemas sem integração.'],
      ['Python', 'Minha base para automatizar rotinas, tratar dados e integrar sistemas.'],
      ['APIs', 'A ponte entre sistemas, para a informação circular sem digitação.'],
      ['Apps Script', 'Automação dentro das planilhas e documentos do Google.'],
      ['Intercom', 'Workflows e conectores que dão mais autonomia ao atendimento.']] },
    { nome: 'Dados e BI', cor: 'dados', sobre: 'sobre-dados', itens: [
      ['SQL', 'Consultas para investigar, cruzar e validar dados.'],
      ['SQL Server', 'Usei para automatizar rateio e conferência de faturamento.'],
      ['BigQuery', 'Análise de grandes volumes no Google Cloud.'],
      ['pandas', 'Tratamento e análise de dados em Python, como nos 93 mil pedidos da Olist.'],
      ['scikit-learn', 'Machine learning em Python. Usei no projeto de previsão de churn.'],
      ['Power BI', 'Dashboards e indicadores para apoiar decisões.'],
      ['Looker Studio', 'Painéis conectados às ferramentas do Google.'],
      ['Excel avançado', 'Análises e conferências rápidas, onde boa parte dos processos ainda começa.']] },
    { nome: 'Cloud', cor: 'cloud', sobre: 'sobre-cloud', itens: [
      ['Google Cloud', 'Nuvem que usei nas automações de faturamento. Tenho a certificação Cloud Computing Foundations.'],
      ['Cloud Storage', 'Armazenamento de arquivos usados pelas automações.'],
      ['Azure', 'Fundamentos da nuvem da Microsoft, estudados em curso da TFTEC.']] },
    { nome: 'Gestão', cor: 'gestao', sobre: 'sobre-gestao', itens: [
      ['Scrum', 'Usei para conduzir o portfólio de projetos de automação.'],
      ['Kanban', 'Fluxo de trabalho visível, do pedido à entrega.'],
      ['OKRs e KPIs', 'Metas e indicadores que mostram se a automação deu resultado.'],
      ['SOW', 'Escopo, entregas e critérios de sucesso combinados antes de construir.'],
      ['Jira', 'Acompanhamento de demandas e projetos.'],
      ['Notion', 'Padronização de processos e gestão de demandas.'],
      ['HubSpot', 'CRM que usei para organizar demandas do faturamento.'],
      ['SharePoint', 'Documentos da equipe em um só lugar.'],
      ['Obsidian', 'Base de conhecimento que um assistente de IA consulta no dia a dia.'],
      ['Liderança', 'Desenvolvimento de pessoas, com acompanhamento individual.']] }
  ];
  const caixa = document.getElementById('bolas'), ficha = document.getElementById('ficha'), filtros = document.getElementById('filtros');
  const pintar = (el, t) => { el.style.setProperty('--cor', `var(--${t.cor})`); el.style.setProperty('--sobre-cor', `var(--${t.sobre})`); };
  let L = caixa.clientWidth, A = caixa.clientHeight, tema = 0, quadro = 0, visivel = false, presa = null, mouse = null, t = 0;

  const bolas = temas.flatMap((g, k) => g.itens.map(([nome, texto], n) => {
    const el = document.createElement('button'), s = document.createElement('span');
    el.type = 'button'; el.className = 'bola'; s.textContent = nome; s.style.maxWidth = 'min-content'; el.append(s);
    pintar(el, g); caixa.append(el);
    return { el, k, n, nome, texto, x: L * (.1 + Math.random() * .8), y: A * (.1 + Math.random() * .8), vx: 0, vy: 0, r: 8, fase: Math.random() * 6 };
  }));
  const raioDe = b => {
    if (b.k !== tema) return L < 500 ? 7 : 10;
    const palavra = Math.max(...b.nome.split(' ').map(p => p.length)), qtd = temas[tema].itens.length;
    const minimo = Math.max(34, palavra * 4.6 + 9);
    const cabe = Math.sqrt(L * A * (qtd < 5 ? .3 : .47) / (qtd * Math.PI));
    return Math.max(minimo, Math.min(cabe * (.88 + (b.n * 7 % 5) * .06), qtd < 5 ? 92 : 78));
  };
  const mover = () => {
    t += 1 / 60;
    for (const b of bolas) {
      b.r += (raioDe(b) - b.r) * .09;
      if (b === presa) continue;
      if (b.k === tema) {
        b.vx += (L / 2 - b.x) * .0011 * Math.min(1, A / L) + Math.cos(t * .7 + b.fase) * .035;
        b.vy += (A / 2 - b.y) * .0014 + Math.sin(t * .9 + b.fase) * .035;
      } else {
        const a = t * .05 + b.fase + b.n; // pontos dos outros temas circulam pela borda
        b.vx += (L / 2 + Math.cos(a) * L * .47 - b.x) * .002; b.vy += (A / 2 + Math.sin(a) * A * .46 - b.y) * .002;
      }
      if (mouse && !presa) {
        const dx = b.x - mouse.x, dy = b.y - mouse.y, d = Math.hypot(dx, dy) || 1;
        if (b.k !== tema && d < 90) { b.vx += dx / d * .8; b.vy += dy / d * .8; }
      }
      b.vx *= .93; b.vy *= .93; b.x += b.vx; b.y += b.vy;
    }
    for (let v = 0; v < 3; v++) for (let i = 0; i < bolas.length; i++) for (let j = i + 1; j < bolas.length; j++) {
      const a = bolas[i], b = bolas[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || .01, falta = a.r + b.r + 4 - d;
      if (falta <= 0) continue;
      const ma = a.r * a.r, mb = b.r * b.r, pa = a === presa ? 0 : b === presa ? 1 : mb / (ma + mb), ux = dx / d, uy = dy / d;
      a.x -= ux * falta * pa; a.y -= uy * falta * pa; b.x += ux * falta * (1 - pa); b.y += uy * falta * (1 - pa);
      const f = falta * .06; a.vx -= ux * f * pa; a.vy -= uy * f * pa; b.vx += ux * f * (1 - pa); b.vy += uy * f * (1 - pa);
    }
    for (const b of bolas) {
      b.x = Math.max(b.r, Math.min(L - b.r, b.x)); b.y = Math.max(b.r, Math.min(A - b.r, b.y));
    }
  };
  const pintarBolas = () => {
    for (const b of bolas) {
      b.el.style.width = b.el.style.height = `${b.r * 2}px`;
      b.el.style.transform = `translate(${b.x - b.r}px, ${b.y - b.r}px)`;
    }
  };
  const passo = () => { mover(); pintarBolas(); quadro = visivel ? requestAnimationFrame(passo) : 0; };
  const assentar = () => { for (let i = 0; i < 240; i++) mover(); pintarBolas(); };

  const ver = b => {
    for (const o of bolas) { o.el.classList.toggle('vista', o === b); }
    ficha.innerHTML = '<h3></h3><p></p>';
    ficha.firstChild.textContent = b.nome; ficha.lastChild.textContent = b.texto;
    pintar(ficha, temas[b.k]);
  };
  const escolher = (k, b) => {
    tema = k;
    [...filtros.children].forEach((f, i) => f.setAttribute('aria-pressed', i === k));
    for (const o of bolas) {
      const ativa = o.k === k;
      o.el.classList.toggle('ativa', ativa); o.el.tabIndex = ativa ? 0 : -1; o.el.setAttribute('aria-hidden', !ativa);
    }
    ver(b || bolas.find(o => o.k === k));
    if (parado) assentar();
  };
  temas.forEach((g, k) => {
    const f = document.createElement('button');
    f.type = 'button'; f.textContent = g.nome; pintar(f, g);
    f.addEventListener('click', () => escolher(k)); filtros.append(f);
  });

  const ponto = e => { const r = caixa.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  for (const b of bolas) {
    b.el.addEventListener('click', () => b.k === tema ? ver(b) : escolher(b.k, b));
    b.el.addEventListener('pointerdown', e => {
      if (parado || b.k !== tema) return;
      const p = ponto(e); presa = b; b.dx = b.x - p.x; b.dy = b.y - p.y; b.el.setPointerCapture(e.pointerId);
    });
    b.el.addEventListener('pointermove', e => {
      if (presa !== b) return;
      const p = ponto(e), x = p.x + b.dx, y = p.y + b.dy;
      b.vx = (x - b.x) * .5; b.vy = (y - b.y) * .5; b.x = x; b.y = y;
    });
    for (const fim of ['pointerup', 'pointercancel', 'lostpointercapture']) b.el.addEventListener(fim, () => { if (presa === b) presa = null; });
  }
  caixa.addEventListener('pointermove', e => { mouse = e.pointerType === 'touch' ? null : ponto(e); });
  caixa.addEventListener('pointerleave', () => { mouse = null; });

  escolher(0); assentar();
  const obsCaixa = new ResizeObserver(() => { L = caixa.clientWidth; A = caixa.clientHeight; if (parado) assentar(); });
  obsCaixa.observe(caixa);
  if (!parado) {
    const obsBolas = new IntersectionObserver(([e]) => {
      visivel = e.isIntersecting;
      if (visivel && !quadro) quadro = requestAnimationFrame(passo);
    });
    obsBolas.observe(caixa);
  }
}

/* Simulação de agentes: dados fictícios e respostas roteirizadas */
{
  const casos = [
    { fala: 'Fui cobrada duas vezes no pedido 1042.', agente: 'fin', assunto: 'cobrança', conf: 94,
      acao: 'Encontrei duas cobranças iguais de R$ 89,90. Proponho estornar uma.', fim: 'Estorno registrado e cliente avisada.' },
    { fala: 'A nota 557 veio R$ 120 acima do contrato.', agente: 'doc', assunto: 'documento', conf: 86,
      acao: 'Comparei nota e contrato. Há R$ 120 de diferença.', volta: 'Faltou indicar o item divergente. Devolvo para revisão.',
      acao2: 'Item 3 da nota, frete cobrado em dobro. Evidência anexada.', fim: 'Correção solicitada ao fornecedor, com evidência.' },
    { fala: 'Preciso mudar a entrega para sexta.', agente: 'ate', assunto: 'agendamento', conf: 91,
      acao: 'Há vaga na sexta de manhã. Proponho reagendar.', fim: 'Entrega reagendada e confirmação enviada.' },
    { fala: 'Perdi o prazo de cancelamento por um problema de saúde.', agente: 'ate', assunto: 'cancelamento', conf: 52,
      acao: 'O prazo passou, mas o motivo é sensível. A regra não cobre este caso.', fim: '' }
  ];
  const nomes = { pedido: 'Pedido', orq: 'Orquestrador', fin: 'Financeiro', doc: 'Documentos', ate: 'Atendimento', aud: 'Auditoria', ok: 'Resolvido', hum: 'Pessoa do time' };
  const ligacoes = [['pedido', 'orq'], ['orq', 'fin'], ['orq', 'doc'], ['orq', 'ate'], ['fin', 'aud'], ['doc', 'aud'], ['ate', 'aud'], ['aud', 'ok'], ['aud', 'hum']];
  const $ = id => document.getElementById(id);
  const mapa = $('mapa'), fios = $('fios'), registro = $('registro'), limite = $('limite');
  const no = n => mapa.querySelector(`[data-n=${n}]`);
  let atual = 0, vez = 0;

  $('casos').innerHTML = casos.map((c, i) => `<button type="button" id="caso${i}" data-i="${i}" aria-pressed="false">${c.fala}</button>`).join('');

  const roteiro = c => {
    const min = +limite.value, passa = c.conf >= min;
    const r = [['pedido', c.fala], ['orq', `Assunto: ${c.assunto}. Encaminho para ${nomes[c.agente]}.`], [c.agente, c.acao]];
    if (c.volta) r.push(['aud', c.volta], [c.agente, c.acao2]);
    r.push(['aud', passa ? `Confiança de ${c.conf}%, dentro do mínimo de ${min}%. Aprovado.` : `Confiança de ${c.conf}%, abaixo do mínimo de ${min}%. Não resolvo sozinha.`]);
    r.push(passa ? ['ok', c.fim] : ['hum', 'Recebe o caso com o histórico pronto e decide.']);
    return r;
  };
  const tracar = () => {
    const m = mapa.getBoundingClientRect(), pe = getComputedStyle(mapa).gridTemplateColumns.split(' ').length === 1;
    const feitos = new Set([...fios.querySelectorAll('.feito')].map(p => p.id));
    fios.innerHTML = ligacoes.map(([a, b]) => {
      const A = no(a).getBoundingClientRect(), B = no(b).getBoundingClientRect(), id = `fio-${a}-${b}`;
      const [x1, y1, x2, y2] = pe
        ? [A.left + A.width / 2 - m.left, A.bottom - m.top, B.left + B.width / 2 - m.left, B.top - m.top]
        : [A.right - m.left, A.top + A.height / 2 - m.top, B.left - m.left, B.top + B.height / 2 - m.top];
      const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
      const d = pe ? `M${x1} ${y1}C${x1} ${my} ${x2} ${my} ${x2} ${y2}` : `M${x1} ${y1}C${mx} ${y1} ${mx} ${y2} ${x2} ${y2}`;
      return `<path id="${id}" d="${d}"${feitos.has(id) ? ' class="feito"' : ''}/>`;
    }).join('');
  };
  const fio = (a, b) => $(`fio-${a}-${b}`);
  const andar = (a, b, minha) => new Promise(fim => {
    const volta = !fio(a, b), linha = fio(a, b) || fio(b, a);
    const bola = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    bola.setAttribute('r', 8); fios.append(bola);
    const t = linha.getTotalLength(), t0 = performance.now();
    const q = agora => {
      const p = Math.min(1, (agora - t0) / 480), pt = linha.getPointAtLength(t * (volta ? 1 - p : p));
      bola.setAttribute('cx', pt.x); bola.setAttribute('cy', pt.y);
      if (p < 1 && minha === vez) return requestAnimationFrame(q);
      bola.remove(); if (minha === vez) fio(a, b)?.classList.add('feito'); fim();
    };
    q(t0);
  });
  const limpar = () => {
    registro.textContent = '';
    for (const e of mapa.querySelectorAll('.feito,.agora')) e.classList.remove('feito', 'agora');
  };
  const chegar = ([n, texto]) => {
    mapa.querySelector('.agora')?.classList.remove('agora');
    no(n).classList.add('feito', 'agora');
    const li = document.createElement('li'), b = document.createElement('b'), s = document.createElement('span');
    b.textContent = nomes[n]; s.textContent = texto; li.append(b, s); registro.append(li);
  };
  const mostrar = () => {
    vez++; limpar();
    roteiro(casos[atual]).forEach((p, i, r) => { if (i) fio(r[i - 1][0], p[0])?.classList.add('feito'); chegar(p); });
  };
  const rodar = async () => {
    if (parado) return mostrar();
    const minha = ++vez, r = roteiro(casos[atual]);
    limpar();
    for (let i = 0; i < r.length; i++) {
      if (i) await andar(r[i - 1][0], r[i][0], minha);
      if (minha !== vez) return;
      chegar(r[i]);
      await new Promise(f => setTimeout(f, 750));
      if (minha !== vez) return;
    }
  };
  const marcar = i => { atual = i; for (const b of $('casos').children) b.setAttribute('aria-pressed', +b.dataset.i === i); };
  const resumir = () => {
    const n = casos.filter(c => c.conf >= +limite.value).length;
    $('limiteV').textContent = `${limite.value}%`;
    $('efeito').textContent = `Com esse limite, os agentes resolvem ${n} dos 4 pedidos e ${n === 3 ? '1 vai' : `${4 - n} vão`} para uma pessoa.`;
  };
  $('casos').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { marcar(+b.dataset.i); rodar(); } });
  $('rodar').addEventListener('click', rodar);
  limite.addEventListener('input', resumir);
  limite.addEventListener('change', mostrar);

  marcar(1); resumir(); tracar(); mostrar();
  const obsMapa = new ResizeObserver(tracar);
  obsMapa.observe(mapa);
}
