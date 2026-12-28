'use strict';
{
const $ = s => document.querySelector(s), tela = $('#tela'), aviso = $('#aviso');
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const mistura = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const svg = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const I = {
  som: svg('<path d="M4 9.5v5h3.5L12 18.500V5.500L7.500 9.500z" fill="currentColor"/><path d="M15.500 9a4.200 4.200 0 0 1 0 6M18.300 6.200a8.200 8.200 0 0 1 0 11.600"/>'),
  sim: svg('<path d="M5 12.500l4.500 4.500L19 7.500"/>'), nao: svg('<path d="M7 7l10 10M17 7L7 17"/>'),
  volta: svg('<path d="M15 5l-7 7 7 7"/>'), sino: svg('<path d="M6 10a6 6 0 0 1 12 0c0 5 2 6 2 6H4s2-1 2-6M10 19.500a2.200 2.200 0 0 0 4 0"/>'),
  rever: svg('<path d="M4 12a8 8 0 1 0 2.500-5.800M4 4.500V9h4.500"/>'), baixar: svg('<path d="M12 4v11M7.500 11l4.500 4.500 4.500-4.500M5 20h14"/>'),
  trem: svg('<rect x="5" y="3.500" width="14" height="13.500" rx="3"/><path d="M5 10.500h14M8 20.500l1.500-3M16 20.500l-1.500-3M8.500 13.900h.1M15.400 13.900h.1"/>')
};

// ---- Progresso (fica só no aparelho) ----
const CHAVE = 'ingles-de-bolso-1';
let P = { ok: {}, erro: {}, dias: {}, lembrete: '' };
try { P = Object.assign(P, JSON.parse(localStorage.getItem(CHAVE) || '{}')); } catch { }
const salva = () => { try { localStorage.setItem(CHAVE, JSON.stringify(P)); } catch { } };
const dia = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

let L = [], itens = new Map();
const itensDe = l => [...l.vocab, ...l.perguntas];
const pct = l => { const t = l.perguntas; return Math.floor(t.filter(x => P.ok[x.id]).length / t.length * 100); };
const pronta = l => pct(l) >= 80;
const proxima = () => L.find(l => !pronta(l)) || L[L.length - 1];

// ---- Áudio: trechos gravados do professor; sem gravação, voz do aparelho ----
const tocador = new Audio(); let relogio = 0, aceso = null, pedido = 0; const urls = new Map();
const carrega = l => {
  if (!l?.audio) return Promise.reject(new Error('sem audio'));
  if (!urls.has(l.n)) {
    const p = fetch(l.audio).then(r => { if (!r.ok) throw new Error(r.status); return r.blob(); }).then(b => URL.createObjectURL(b));
    p.catch(() => urls.delete(l.n)); urls.set(l.n, p);
  }
  return urls.get(l.n);
};
const para = () => { pedido++; clearInterval(relogio); tocador.pause(); try { speechSynthesis.cancel(); } catch { } aceso?.classList.remove('tocando'); aceso = null; };
const fala = (t, bt) => {
  try { const u = new SpeechSynthesisUtterance(t); u.lang = 'en-US'; u.rate = .85; u.onend = u.onerror = () => { if (aceso === bt) { bt?.classList.remove('tocando'); aceso = null; } }; speechSynthesis.speak(u); }
  catch { bt?.classList.remove('tocando'); }
};
async function toca(l, a, texto, bt) {
  para(); const meu = pedido; aceso = bt || null; bt?.classList.add('tocando');
  if (!a) return fala(texto, bt);
  try {
    const u = await carrega(l); if (meu !== pedido) return;
    if (tocador.src !== u) { tocador.src = u; await new Promise((ok, no) => { tocador.onloadedmetadata = ok; tocador.onerror = no; tocador.load(); }); }
    if (meu !== pedido) return;
    tocador.currentTime = a[0]; await tocador.play(); if (meu !== pedido) return;
    relogio = setInterval(() => { if (tocador.currentTime >= a[1] || tocador.ended) para(); }, 40);
  } catch (e) { if (meu !== pedido) return; if (e?.name === 'NotAllowedError') return para(); fala(texto, bt); }
}

// ---- Montagem das perguntas ----
const TITULO = { g: 'Complete ou escolha a forma certa', t: 'Como se diz em inglês?', q: 'Escolha a resposta certa', c: 'Qual frase está certa?', o: 'Ouça e escolha o que a pessoa disse' };
const grupo = v => /passado de/.test(v.pt) ? 'p' : /^to /.test(v.en) ? 'v' : /^[A-Z]/.test(v.en) ? 'M' : v.en.includes(' ') ? 'f' : 'n';
const pedacos = s => s.toLowerCase().replace(/\(.*?\)/g, '').split(/[,;]/).map(x => x.trim()).filter(Boolean);
const parecido = (a, b) => a.en.toLowerCase() === b.en.toLowerCase() || pedacos(a.pt).some(x => pedacos(b.pt).some(y => x === y || x.startsWith(y + ' ') || y.startsWith(x + ' ')));
const PASSADO = { need: 'needed', speak: 'spoke', drink: 'drank', eat: 'ate', want: 'wanted', work: 'worked', smoke: 'smoked', play: 'played', like: 'liked', go: 'went', study: 'studied', sleep: 'slept', have: 'had', understand: 'understood', buy: 'bought', sell: 'sold', help: 'helped', know: 'knew', read: 'read (diz "réd")', write: 'wrote', open: 'opened', close: 'closed', live: 'lived', prefer: 'preferred', start: 'started', come: 'came', say: 'said', stay: 'stayed', visit: 'visited', do: 'did', cook: 'cooked', finish: 'finished', talk: 'talked', take: 'took', wash: 'washed', learn: 'learned' };
const terceira = v => v === 'have' ? 'has' : /(sh|ch|s|x|o)$/.test(v) ? v + 'es' : /[^aeiou]y$/.test(v) ? v.slice(0, -1) + 'ies' : v + 's';
const flexao = v => { const m = /^to (\w+)$/.exec(v.en); return m && PASSADO[m[1]] ? [['Eu, você, nós, eles', `I ${m[1]}`], ['Ele, ela', `she ${terceira(m[1])}`], ['Passado, todos', `I ${PASSADO[m[1]]}`]] : null; };
// Mostra a frase inteira já preenchida, não só a palavra que faltava.
const completa = x => { if (!x.p?.includes('___')) return ''; const r = x.certa.split(' / '); let i = 0; return x.p.replace(/___/g, () => r[Math.min(i++, r.length - 1)]).replace(/^Resposta curta: /, '').replace(/ \([^)]*\)\.?$/, '').replace(/([.?!])\.$/, '$1'); };
function monta({ x, l }) {
  if (x.tipo) return { id: x.id, frase: completa(x), l, pede: TITULO[x.tipo], texto: x.p || '', certa: x.certa, opcoes: mistura([x.certa, ...x.erradas]), regra: true, exp: x.tipo === 'o' ? `Tradução: ${x.exp}` : x.exp, som: x.a, falar: ['o', 't', 'c'].includes(x.tipo) ? x.certa : '', ouvir: x.tipo === 'o' };
  const base = [...mistura(l.vocab.filter(v => grupo(v) === grupo(x))), ...mistura(l.vocab)], fora = [];
  const extra = mistura(L.filter(k => k !== l).flatMap(k => k.vocab)).filter(v => grupo(v) === grupo(x));
  for (const v of [...base, ...extra]) if (fora.length < 3 && v !== x && !parecido(v, x) && !fora.some(f => parecido(f, v))) fora.push(v);
  const modo = x.a && Math.random() < .3 ? 'o' : Math.random() < .5 ? 'e' : 'p', campo = modo === 'p' ? 'en' : 'pt';
  const ex = x.ex ? `Exemplo: ${x.ex[0]}${x.ex[1] ? ` (${x.ex[1]})` : ''}` : '';
  return { id: x.id, l, pede: modo === 'o' ? 'Ouça a palavra. O que ela significa?' : modo === 'e' ? 'O que significa?' : 'Como se diz em inglês?',
    texto: modo === 'o' ? '' : modo === 'e' ? x.en : x.pt, certa: x[campo], opcoes: mistura([x, ...fora].map(v => v[campo])), exp: ex, flexao: flexao(x), frase: `${x.en} = ${x.pt}`,
    traduz: Object.fromEntries(fora.map(v => [v[campo], `${v.en} = ${v.pt}`])), som: x.a, falar: x.en, ouvir: modo === 'o' };
}
const ordem = a => { const n = a.filter(x => !P.ok[x.id]), v = mistura(a.filter(x => P.ok[x.id])); return [...n.filter(x => P.erro[x.id]), ...n.filter(x => !P.erro[x.id]), ...v]; };
// Rodada normal: gramática e frases primeiro, com duas palavras para variar.
function escolhe(l) {
  const g = ordem(l.perguntas.filter(x => x.tipo === 'g')), f = ordem(l.perguntas.filter(x => x.tipo !== 'g')), nv = Math.min(2, l.vocab.length);
  const novo = a => a.filter(x => !P.ok[x.id]).length;
  let ng = Math.min(5, g.length); if (novo(f) < 8 - ng) ng = Math.min(g.length, Math.max(ng, 8 - novo(f))); else if (novo(g) < ng) ng = novo(g);
  const p = [...g.slice(0, ng), ...f.slice(0, 10 - nv - ng)];
  return [...p.slice(0, 4), ...ordem(l.vocab).slice(0, nv), ...p.slice(4)].map(x => ({ x, l }));
}
const soPalavras = l => ordem(l.vocab).slice(0, 10).map(x => ({ x, l }));
const G_REV = l => l.n % 2 ? 'Regras de gramática' : 'Regras para revisar';
const htmlRegras = l => l.regras.map(r => `<section class="regra"><h3>${esc(r.t)}</h3><p>${esc(r.e)}</p>
  <table>${r.rot ? `<tr>${r.rot.map(t => `<th scope="col">${esc(t)}</th>`).join('')}</tr>` : ''}${r.tab.map(([a, b]) => `<tr><td lang="en"><b>${esc(a)}</b></td><td>${esc(b)}</td></tr>`).join('')}</table>
  ${r.erro ? `<p class="ex-erro">${I.nao}<span><span class="so-leitor">Errado: </span>${esc(r.erro[0])}</span></p><p class="ex-certo">${I.sim}<span><span class="so-leitor">Certo: </span>${esc(r.erro[1])}</span></p>` : ''}</section>`).join('');

// ---- Telas ----
const mostra = (html, cls = '') => { para(); tela.className = cls; tela.innerHTML = html; scrollTo(0, 0); };
const instalado = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
let textoOffline = '';
const mostraOffline = t => { textoOffline = t; const e = $('.offline'); if (e) e.textContent = t; };

function inicio() {
  const at = proxima(), hoje = dia(), erros = Object.keys(P.erro).filter(k => itens.has(k)).length;
  const sem = [...Array(7)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); return d; });
  const feitas = L.filter(pronta).length;
  mostra(`<header class="topo"><h1>Inglês de bolso</h1>
    <p class="sub">${P.dias[hoje] ? `Hoje você já respondeu ${P.dias[hoje]} ${P.dias[hoje] === 1 ? 'pergunta' : 'perguntas'}.` : 'Dez perguntas por dia já fazem diferença.'}</p>
    <button class="principal" id="ir"><b>${P.dias[hoje] ? 'Continuar' : 'Estudar agora'}</b>Lição ${at.n}: ${esc(at.titulo)}</button>
    <div class="semana" role="img" aria-label="Você estudou em ${sem.filter(d => P.dias[dia(d)]).length} dos últimos 7 dias">${sem.map(d => `<span class="${P.dias[dia(d)] ? 'feito' : ''} ${dia(d) === hoje ? 'hoje' : ''}"><i></i>${['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'][d.getDay()]}</span>`).join('')}</div></header>
    <div class="miolo"><div class="acoes">
    ${instalado() ? '' : `<button class="linha-acao" id="instala">${I.baixar}<span><b>Colocar na tela do iPhone</b><small>Para usar como app, sem internet</small></span></button>`}
    ${erros ? `<button class="linha-acao" id="rever">${I.rever}<span><b>Rever meus erros</b><small>${erros} ${erros === 1 ? 'pergunta' : 'perguntas'} para acertar</small></span></button>` : ''}
    <button class="linha-acao" id="lembra">${I.sino}<span><b>Lembrete diário</b><small>${P.lembrete ? `Escolhido: ${P.lembrete.slice(0, 2)}:${P.lembrete.slice(2)}` : 'Escolha a hora de estudar'}</small></span></button>
    <p class="offline" role="status">${esc(textoOffline)}</p></div>
    <h2>Caminho do curso</h2><p class="pct">${feitas} de ${L.length} lições completas</p>
    <ol class="mapa">${L.map(l => { const p = pct(l), ok = pronta(l); return `<li class="${ok ? 'pronta' : ''} ${l === at ? 'atual' : ''}"><button data-n="${l.n}"><span class="ponto">${l === at ? I.trem : ok ? I.sim : ''}</span><span><b>${esc(l.titulo)}</b><small>Lição ${l.n}${l === at ? ', você está aqui' : ''}</small></span><span class="pct">${p ? p + '%' : ''}</span></button></li>`; }).join('')}</ol></div>`);
  $('#ir').onclick = () => licao(at);
  $('#lembra').onclick = lembrete;
  if ($('#instala')) $('#instala').onclick = instala;
  if ($('#rever')) $('#rever').onclick = () => quiz(mistura(Object.keys(P.erro).filter(k => itens.has(k))).slice(0, 10).map(k => itens.get(k)), null);
  tela.querySelectorAll('[data-n]').forEach(b => b.onclick = () => licao(L.find(l => l.n === +b.dataset.n)));
}

function licao(l) {
  carrega(l).catch(() => { });
  const p = pct(l), d = l.dialogo;
  mostra(`<div class="barra"><button class="icone" id="volta" aria-label="Voltar ao início">${I.volta}</button><span>Lição ${l.n}</span></div>
    <div class="miolo licao" style="padding-top:8px"><h1>${esc(l.titulo)}</h1>
    <button class="principal" id="vai"><b>${p ? 'Continuar as perguntas' : 'Começar as perguntas'}</b>10 perguntas de gramática e frases${p ? `. Você já tem ${p}%` : ''}</button>
    ${l.regras.length ? `<h2>${G_REV(l)}</h2>${htmlRegras(l)}` : ''}
    <h2>Para lembrar</h2><ul class="dicas">${l.dicas.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
    ${d ? `<h2>Diálogo</h2><button class="ouvir" id="dial">${I.som}<span>Ouvir o diálogo<small>Acompanhe lendo abaixo</small></span></button><ul class="conversa">${d.linhas.map(t => `<li lang="en">${esc(t)}</li>`).join('')}</ul>` : ''}
    ${l.vocab.length ? `<h2>Palavras</h2><button class="botao claro" id="pal">Treinar só as palavras</button><p class="pct" style="margin-top:10px">Toque em uma palavra para ouvir</p><ul class="palavras">${l.vocab.map((v, i) => `<li><button data-v="${i}">${I.som}<b lang="en">${esc(v.en)}</b><span>${esc(v.pt)}</span></button></li>`).join('')}</ul>` : ''}
    ${l.pensamento ? `<h2>Pensamento da lição</h2><button class="ouvir" id="pens">${I.som}<span><span lang="en">${esc(l.pensamento.en)}</span><small>${esc(l.pensamento.pt)}</small></span></button>` : ''}
    </div>`);
  $('#volta').onclick = inicio;
  $('#vai').onclick = () => quiz(escolhe(l), l);
  if ($('#pal')) $('#pal').onclick = () => quiz(soPalavras(l), l, true);
  const liga = (b, a, t) => { if (b) b.onclick = () => b.classList.contains('tocando') ? para() : toca(l, a, t, b); };
  if (d) liga($('#dial'), d.a, d.linhas.join(' '));
  if (l.pensamento) liga($('#pens'), l.pensamento.a, l.pensamento.en);
  tela.querySelectorAll('[data-v]').forEach(b => { const v = l.vocab[+b.dataset.v]; liga(b, v.a, v.en); });
}

function quiz(lista, l, palavras) {
  const fila = [...lista], total = lista.length; let i = 0, certas = 0;
  const sai = () => l ? licao(l) : inicio();
  const passo = () => {
    if (i >= fila.length) return fim(certas, total, l, palavras);
    const it = fila[i], q = monta(it);
    if (fila[i + 1]) carrega(fila[i + 1].l).catch(() => { });
    mostra(`<div class="barra"><button class="icone" id="sai" aria-label="Sair">${I.nao}</button><div class="trilho" role="progressbar" aria-label="Progresso" aria-valuemin="0" aria-valuemax="${fila.length}" aria-valuenow="${i}"><i style="width:${i / fila.length * 100}%"></i></div><span class="pct">${i + 1}/${fila.length}</span></div>
      <div class="miolo"><p class="pedido">${it.volta ? 'De novo: ' : ''}${esc(q.pede)}</p>${q.texto ? `<h1 class="pergunta">${esc(q.texto)}</h1>` : ''}
      ${q.ouvir ? `<button class="som" id="som" aria-label="Ouvir de novo">${I.som}</button>` : q.texto ? '' : '<div style="height:18px"></div>'}
      <div class="opcoes">${q.opcoes.map((o, k) => `<button data-k="${k}">${esc(o)}</button>`).join('')}</div></div>`, 'quiz');
    $('#sai').onclick = sai;
    if (q.ouvir) { const b = $('#som'); b.onclick = () => toca(q.l, q.som, q.falar, b); toca(q.l, q.som, q.falar, b); }
    const bs = [...tela.querySelectorAll('[data-k]')];
    bs.forEach(b => b.onclick = () => {
      const r = q.opcoes[+b.dataset.k], ok = r === q.certa;
      bs.forEach(x => { x.disabled = true; if (q.opcoes[+x.dataset.k] === q.certa) x.classList.add('certa'); });
      if (!ok) b.classList.add('errada');
      P.dias[dia()] = (P.dias[dia()] || 0) + 1;
      if (ok) { if (!it.volta) { certas++; P.ok[q.id] = 1; delete P.erro[q.id]; } }
      else { P.erro[q.id] = 1; delete P.ok[q.id]; if (!it.volta) fila.push({ ...it, volta: true }); }
      salva(); para(); i++;
      resposta(q, r, ok, passo);
    });
  };
  passo();
}

const ELOGIO = ['Acertou!', 'Muito bem!', 'Isso mesmo!', 'Perfeito!'];
function abre(html, aoFechar) {
  aviso.innerHTML = html; aviso.oncancel = e => { e.preventDefault(); aoFechar(); };
  if (!aviso.open) aviso.showModal(); aviso.scrollTop = 0;
}
function resposta(q, r, ok, segue) {
  const vai = () => { para(); aviso.close(); segue(); };
  const outra = !ok && q.traduz?.[r];
  abre(`<div class="faixa ${ok ? 'sim' : 'nao'}">${ok ? I.sim : I.nao}<h2 id="aviso-t">${ok ? ELOGIO[Math.random() * 4 | 0] : 'Quase!'}</h2></div>
    <div class="corpo">${ok ? '' : `<div><p class="rot">Você respondeu</p><p class="sua">${esc(r)}</p></div>`}
    <div><p class="rot">${ok ? 'Sua resposta' : 'A resposta certa é'}</p><p class="frase">${esc(q.frase || q.certa)}</p></div>
    ${outra ? `<p>A que você marcou: ${esc(outra)}.</p>` : ''}
    ${q.exp ? `<p>${esc(q.exp)}</p>` : ''}
    ${q.flexao ? `<table>${q.flexao.map(([a, b]) => `<tr><td>${a}</td><td lang="en"><b>${esc(b)}</b></td></tr>`).join('')}</table>` : ''}
    ${q.regra && q.l.regras.length ? `<details><summary>Ver a regra de gramática</summary>${htmlRegras(q.l)}</details>` : ''}
    ${q.falar ? `<button class="botao claro" id="ouve">Ouvir em inglês</button>` : ''}
    <button class="botao" id="segue">Continuar</button></div>`, vai);
  if (q.falar) $('#ouve').onclick = () => toca(q.l, q.som, q.falar);
  $('#segue').onclick = vai; $('#segue').focus({ preventScroll: true });
}

function fim(certas, total, l, palavras) {
  const f = (l || L[Math.random() * L.length | 0]).pensamento, p = l ? pct(l) : 0;
  const prox = l && !palavras && pronta(l) && L[L.indexOf(l) + 1];
  mostra(`<div class="miolo fim"><h1>${certas === total ? 'Tudo certo!' : certas >= total * .7 ? 'Ótimo treino!' : 'Bom treino!'}</h1>
    <p><span class="nota">${certas}</span> de ${total} certas na primeira tentativa</p>
    ${l && !palavras ? `<div class="trilho" style="flex:none" role="img" aria-label="${p}% da lição"><i style="width:${p}%"></i></div><p>${pronta(l) ? `Lição ${l.n} completa, com ${p}%.` : `Lição ${l.n}: ${p}%. Com 80% ela fica completa.`}</p>` : ''}
    ${certas < total ? '<p>O que você errou fica guardado em "Rever meus erros".</p>' : ''}
    ${prox ? `<button class="botao" id="prox">Ir para a lição ${prox.n}</button>` : l ? '<button class="botao" id="mais">Mais 10 perguntas</button>' : ''}
    <button class="botao ${l ? 'claro' : ''}" id="casa">Voltar ao início</button>
    ${f ? `<div class="frase-dia"><p lang="en"><b>${esc(f.en)}</b></p><p>${esc(f.pt)}</p></div>` : ''}</div>`);
  if (prox) $('#prox').onclick = () => licao(prox); else if (l) $('#mais').onclick = () => quiz(palavras ? soPalavras(l) : escolhe(l), l, palavras);
  $('#casa').onclick = inicio;
}

function lembrete() {
  const h = []; for (let i = 5; i < 24; i++) h.push(`${String(i).padStart(2, '0')}00`, `${String(i).padStart(2, '0')}30`);
  const fecha = () => { aviso.close(); inicio(); };
  abre(`<div class="faixa neutra">${I.sino}<h2 id="aviso-t">Lembrete diário</h2></div><div class="corpo">
    <label for="hora">A que horas você quer estudar?</label>
    <select id="hora">${h.map(x => `<option value="${x}" ${x === (P.lembrete || '2000') ? 'selected' : ''}>${x.slice(0, 2)}:${x.slice(2)}</option>`).join('')}</select>
    <a class="botao" id="cal" target="_blank" rel="noopener">Colocar no Calendário</a>
    <p>Na tela que abrir, toque em <b>Adicionar</b>. O iPhone avisa todo dia nessa hora, mesmo sem internet.</p>
    <p class="rot">Se não abrir, use o app Relógio: Alarmes, sinal de mais, escolha a hora e marque todos os dias em Repetir. Para mudar a hora depois, apague o evento antigo no Calendário.</p>
    <button class="botao claro" id="fecha">Fechar</button></div>`, fecha);
  const s = $('#hora'), a = $('#cal'), liga = () => { a.href = `lembrete/${s.value}.ics`; };
  s.onchange = liga; liga(); a.onclick = () => { P.lembrete = s.value; salva(); }; $('#fecha').onclick = fecha;
}
function instala() {
  abre(`<div class="faixa neutra">${I.baixar}<h2 id="aviso-t">Colocar na tela do iPhone</h2></div><div class="corpo"><ol>
    <li>Abra esta página no <b>Safari</b>.</li><li>Toque no botão <b>Compartilhar</b> (quadrado com uma seta para cima). Se não aparecer, toque antes nos três pontinhos.</li>
    <li>Escolha <b>Adicionar à Tela de Início</b> e depois <b>Adicionar</b>.</li>
    <li>Abra pelo ícone novo, com internet, e espere aparecer <b>Pronto para usar sem internet</b>.</li></ol>
    <button class="botao" id="fecha">Entendi</button></div>`, () => aviso.close());
  $('#fecha').onclick = () => aviso.close();
}

// ---- Uso sem internet ----
async function guarda() {
  if (!('serviceWorker' in navigator) || !('caches' in self)) return;
  try {
    const tinha = !!navigator.serviceWorker.controller; let nova = false;
    const aplica = () => { if (nova && $('#ir') && !aviso.open) location.reload(); };
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (tinha) { nova = true; aplica(); } });
    tela.addEventListener('click', () => setTimeout(aplica, 0));
    const reg = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' });
    document.addEventListener('visibilitychange', () => { if (!document.hidden && navigator.onLine) reg.update().catch(() => { }); });
    navigator.storage?.persist?.().catch(() => { });
    await navigator.serviceWorker.ready;
    const c = await caches.open('audios-v1'), fs = L.map(l => l.audio).filter(Boolean); let n = 0;
    for (const f of fs) { if (!await c.match(f)) { mostraOffline(`Guardando os áudios no aparelho: ${n} de ${fs.length}`); await c.add(f); } n++; }
    mostraOffline('Pronto para usar sem internet.');
  } catch { mostraOffline(navigator.onLine ? 'Não consegui guardar tudo no aparelho. Abra de novo mais tarde.' : 'Sem internet. Os áudios que faltam serão guardados depois.'); }
}
fetch('licoes.json').then(r => r.json()).then(d => {
  L = d; for (const l of L) for (const x of itensDe(l)) itens.set(x.id, { x, l });
  inicio(); guarda();
}).catch(() => { tela.innerHTML = '<p class="aguarde">Não consegui abrir. Confira a internet e tente de novo.</p>'; });
}
