const parado = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Tema claro ou escuro: segue o sistema até a pessoa escolher */
{
  const raiz = document.documentElement, botao = document.getElementById('tema');
  const sistema = matchMedia('(prefers-color-scheme: dark)');
  const escuro = () => raiz.dataset.tema ? raiz.dataset.tema === 'escuro' : sistema.matches;
  const rotulo = () => {
    const texto = escuro() ? 'Modo claro' : 'Modo escuro';
    botao.querySelector('span').textContent = texto;
    botao.setAttribute('aria-label', `Mudar para ${texto.toLowerCase()}`);
    dispatchEvent(new Event('aparencia'));
  };
  botao.addEventListener('click', () => {
    raiz.dataset.tema = escuro() ? 'claro' : 'escuro';
    try { localStorage.setItem('tema', raiz.dataset.tema); } catch {}
    rotulo();
  });
  sistema.addEventListener('change', rotulo);
  rotulo();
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

/* Abertura: cada opção de cor tem um caminho próprio para os papéis */
{
  const raiz = document.documentElement, hero = document.querySelector('.hero');
  const palco = document.getElementById('palco'), foto = document.getElementById('foto');
  const tela = document.getElementById('papeis'), ctx = tela.getContext('2d');
  let larg = 0, alt = 0, p0 = [], cores = [], modo = '', quadro = 0, tempo = 0, antes = 0, visivel = true, mouse = null;
  let S = {}, F = {};
  const acaso = n => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
  const suave = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };

  const caminhos = {
    // Esteira: os papéis entram bagunçados, passam pela Ana e saem em ordem
    azul: {
      montar() {
        const w = Math.max(34, Math.min(52, larg * .036)), vao = w * 1.55, n = Math.ceil((larg + vao * 2) / vao);
        return Array.from({ length: n * 2 }, (_, i) => ({ w, col: i >> 1, lin: i % 2, n, vao }));
      },
      alvo(p, i, t) {
        const total = p.n * p.vao, x = (p.col * p.vao + t * 38) % total - p.vao;
        const caos = 1 - suave((x - F.x + p.vao * 3) / (F.w * .5 + p.vao * 3));
        const base = alt - p.w * 1.95 + (p.lin - .5) * p.w * 1.42;
        return [x + (acaso(i) - .5) * p.vao * 1.3 * caos, base + (acaso(i + 50) - .5) * p.w * 1.5 * caos, (acaso(i + 90) - .5) * 2.6 * caos];
      }
    },
    // Órbita: os papéis giram em dois anéis em volta da foto
    magenta: {
      montar: () => Array.from({ length: 42 }, (_, i) => ({ w: S.w * (i < 18 ? .062 : .05), anel: i < 18 ? 0 : 1 })),
      alvo(p, i, t) {
        const n = p.anel ? 24 : 18, a = (p.anel ? i - 18 : i) / n * 6.2832 + t * (p.anel ? -.09 : .13), r = S.w * (p.anel ? .458 : .368);
        return [S.x + S.w / 2 + Math.cos(a) * r, S.y + S.h / 2 + Math.sin(a) * r, a + 1.5708];
      }
    },
    // Pilhas: os papéis caem e formam um gráfico em volta da foto
    verde: {
      montar: () => [1, 1, 2, 2, 3, 3, 5, 6, 8, 10].flatMap((h, c) => Array.from({ length: h }, (_, l) => ({ w: S.w * .076, c, l }))),
      alvo: p => [S.x + (p.c + .5) * S.w / 10, S.y + S.h - (p.l + .5) * S.h / 10, 0]
    }
  };

  const medir = () => {
    const h = hero.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
    const caixa = e => { const r = e.getBoundingClientRect(); return { x: r.left - h.left, y: r.top - h.top, w: r.width, h: r.height }; };
    larg = h.width; alt = h.height; S = caixa(palco); F = caixa(foto);
    tela.width = larg * d; tela.height = alt * d; ctx.setTransform(d, 0, 0, d, 0, 0);
    const css = getComputedStyle(raiz);
    cores = [1, 2, 3].map(n => [css.getPropertyValue(`--papel${n}`), css.getPropertyValue(`--traco${n}`)]);
    modo = raiz.dataset.cor;
    p0 = caminhos[modo].montar().map((p, i) => {
      const [x, y, r] = caminhos[modo].alvo(p, i, tempo);
      return { ...p, x, y, r, vx: 0, vy: 0, vr: 0, espera: 0 };
    });
  };
  const desenhar = () => {
    ctx.clearRect(0, 0, larg, alt);
    p0.forEach((p, i) => {
      const w = p.w, a = w * (modo === 'verde' ? 1.13 : 1.22), [fundo, traco] = cores[(i * 5 + (p.col || p.c || 0)) % 7 % 3];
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
      const [hx, hy, hr] = caminhos[modo].alvo(p, i, tempo);
      if (p.espera > 0) { p.espera -= q; p.x += p.vx * q; p.y += p.vy * q; p.r += p.vr * q; p.vx *= .95; p.vy *= .95; return; }
      if (modo === 'azul' && Math.abs(hx - p.x) > larg * .7) { p.x = hx; p.y = hy; p.r = hr; p.vx = p.vy = p.vr = 0; return; }
      p.vx = (p.vx + (hx - p.x) * .03 * q) * .82; p.vy = (p.vy + (hy - p.y) * .03 * q) * .82;
      let giro = hr - p.r; if (modo === 'magenta') giro = Math.atan2(Math.sin(giro), Math.cos(giro));
      p.vr = (p.vr + giro * .04 * q) * .8;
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
  foto.addEventListener('load', refazer);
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
