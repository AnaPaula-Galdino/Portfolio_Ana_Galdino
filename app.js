const parado = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Resultados: 100 papéis por gráfico, vazados na proporção eliminada */
for (const g of document.querySelectorAll('.grade')) {
  const some = +g.dataset.some;
  g.innerHTML = Array.from({ length: 100 }, (_, i) => `<i${i >= 100 - some ? ' class="foi"' : ''}></i>`).join('');
}

/* Abertura: papéis soltos que voltam sozinhos para a grade ao redor da foto */
{
  const N = 8, FOTO = { c: 2, l: 2, t: 5 };
  const hero = document.querySelector('.hero');
  const palco = document.getElementById('palco');
  const tela = document.getElementById('papeis');
  const ctx = tela.getContext('2d');
  const cores = ['#ffc9d8', '#ffffff', '#240716'];
  const papeis = [];
  for (let l = 0; l < N; l++) for (let c = 0; c < N; c++) {
    const naFoto = c >= FOTO.c && c < FOTO.c + FOTO.t && l >= FOTO.l && l < FOTO.l + FOTO.t;
    if (!naFoto) papeis.push({ c, l, cor: cores[(c * 5 + l * 3) % 7 % 3], x: 0, y: 0, r: 0, vx: 0, vy: 0, vr: 0, espera: 0 });
  }
  let larg = 0, alt = 0, cel = 0, ox = 0, oy = 0, quadro = 0, mouse = null;
  const casa = p => [ox + (p.c + .5) * cel, oy + (p.l + .5) * cel];

  const medir = () => {
    const h = hero.getBoundingClientRect(), s = palco.getBoundingClientRect();
    const d = Math.min(devicePixelRatio || 1, 2);
    larg = h.width; alt = h.height; cel = s.width / N; ox = s.left - h.left; oy = s.top - h.top;
    tela.width = larg * d; tela.height = alt * d;
    ctx.setTransform(d, 0, 0, d, 0, 0);
  };
  const desenhar = () => {
    ctx.clearRect(0, 0, larg, alt);
    const w = cel * .72, a = cel * .86;
    for (const p of papeis) {
      ctx.save();
      ctx.translate(p.x, p.y); ctx.rotate(p.r);
      ctx.fillStyle = p.cor; ctx.fillRect(-w / 2, -a / 2, w, a);
      ctx.fillStyle = p.cor === '#240716' ? '#ff4a2b' : '#240716';
      const t = Math.max(1.5, cel * .035);
      ctx.fillRect(-w * .34, -a * .32, w * .34, t * 1.8);
      ctx.fillRect(-w * .34, -a * .08, w * .68, t);
      ctx.fillRect(-w * .34, a * .07, w * .68, t);
      ctx.fillRect(-w * .34, a * .22, w * .42, t);
      ctx.restore();
    }
  };
  const alinhar = () => { for (const p of papeis) { [p.x, p.y] = casa(p); p.r = p.vx = p.vy = p.vr = p.espera = 0; } };
  const passo = () => {
    let vivo = false;
    for (const p of papeis) {
      const [hx, hy] = casa(p);
      if (p.espera > 0) { p.espera--; p.x += p.vx; p.y += p.vy; p.r += p.vr; p.vx *= .94; p.vy *= .94; p.vr *= .96; vivo = true; continue; }
      p.vx = (p.vx + (hx - p.x) * .022) * .84;
      p.vy = (p.vy + (hy - p.y) * .022) * .84;
      p.vr = (p.vr - p.r * .03) * .84;
      if (mouse) {
        const dx = p.x - mouse.x, dy = p.y - mouse.y, d = Math.hypot(dx, dy) || 1, raio = cel * 2;
        if (d < raio) { const f = (1 - d / raio) * 5; p.vx += dx / d * f; p.vy += dy / d * f; p.vr += dx / d * f * .012; }
      }
      p.x += p.vx; p.y += p.vy; p.r += p.vr;
      if (Math.abs(p.vx) + Math.abs(p.vy) + Math.abs(p.vr) * 20 + Math.abs(hx - p.x) + Math.abs(hy - p.y) > .08) vivo = true;
    }
    desenhar();
    quadro = vivo ? requestAnimationFrame(passo) : 0;
  };
  const acordar = () => { if (!quadro) quadro = requestAnimationFrame(passo); };
  const soltar = forca => {
    papeis.forEach((p, i) => {
      const a = Math.random() * 6.283, f = (.4 + Math.random()) * forca * cel * .2;
      p.vx = Math.cos(a) * f; p.vy = Math.sin(a) * f; p.vr = (Math.random() - .5) * .25;
      p.espera = 45 + i * 1.6;
    });
    acordar();
  };

  medir(); alinhar(); desenhar();
  if (!parado) {
    soltar(.7);
    hero.addEventListener('pointermove', e => {
      if (e.pointerType === 'touch') return;
      const h = hero.getBoundingClientRect();
      mouse = { x: e.clientX - h.left, y: e.clientY - h.top };
      acordar();
    });
    hero.addEventListener('pointerleave', () => { mouse = null; acordar(); });
  }
  const botao = document.getElementById('baguncar');
  if (parado) botao.hidden = true; else botao.addEventListener('click', () => soltar(1.05));
  const obsHero = new ResizeObserver(() => { medir(); alinhar(); desenhar(); });
  obsHero.observe(hero);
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
