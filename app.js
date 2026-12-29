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
  aviao: svg('<path d="M21 12c0-1-1-1.700-2.200-1.700H14L9 3.500H7l2.500 6.800H5.500L3.500 8H2l1.300 4L2 16h1.500l2-2.300h4L7 20.500h2l5-6.800h4.800C20 13.700 21 13 21 12z" fill="currentColor" stroke="none"/>'),
  cadeado: svg('<rect x="5" y="10.500" width="14" height="10" rx="2"/><path d="M8 10.500V7.500a4 4 0 0 1 8 0v3"/>'),
  cartao: svg('<path d="M6 21V4M6 5h11l-2.500 3.500L17 12H6"/>'),
  prox: svg('<path d="M5 12h14M13 6l6 6-6 6"/>'),
  trem: svg('<rect x="5" y="3.500" width="14" height="13.500" rx="3"/><path d="M5 10.500h14M8 20.500l1.500-3M16 20.500l-1.500-3M8.500 13.900h.1M15.400 13.900h.1"/>')
};

// ---- Progresso (fica só no aparelho) ----
const CHAVE = 'ingles-de-bolso-1';
// O que vem do aparelho é conferido antes de usar: só números nos registros e só hora válida no lembrete.
const registro = o => Object.fromEntries(Object.entries(o && typeof o === 'object' && !Array.isArray(o) ? o : {}).filter(([k, v]) => k.length < 200 && Number.isFinite(v)));
const limpa = s => typeof s === 'string' ? s.replace(/[^\p{L}\p{M}' .-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 20) : '';
const QUER = { compras: 'compras', passeios: 'passeios', comida: 'comer bem', praia: 'curtir a praia' };
const sessaoOk = s => s && ['licao', 'prova', 'rever'].includes(s.k) && Array.isArray(s.fila) && s.fila.length < 100 && s.fila.every(x => Array.isArray(x) && typeof x[0] === 'string') && [s.n, s.i, s.certas, s.total].every(Number.isInteger) && s.i >= 0 && s.i < s.fila.length
  ? { k: s.k, n: s.n, pal: !!s.pal, fila: s.fila.map(x => [x[0], x[1] ? 1 : 0]), i: s.i, certas: s.certas, total: s.total } : null;
const confere = o => ({ nome: limpa(o?.nome), quer: Object.hasOwn(QUER, o?.quer) ? o.quer : 'compras', meta: [10, 20, 30].includes(o?.meta) ? o.meta : 10, apres: o?.apres ? 1 : 0, ult: Number.isInteger(o?.ult) ? o.ult : 0, provas: registro(o?.provas), feitas: registro(o?.feitas), sessao: sessaoOk(o?.sessao), ok: registro(o?.ok), erro: registro(o?.erro), dias: registro(o?.dias), lembrete: /^([01]\d|2[0-3])[03]0$/.test(o?.lembrete) ? String(o.lembrete) : '' });
let P = confere(null);
try { P = confere(JSON.parse(localStorage.getItem(CHAVE) || '{}')); } catch { }
const salva = () => { try { localStorage.setItem(CHAVE, JSON.stringify(P)); } catch { } };
const dia = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

let L = [], M = [], E = [], aberto = 0, etAberta = 0, itens = new Map();
const itensDe = l => [...l.vocab, ...l.perguntas];
const pct = l => { const t = l.perguntas; return Math.floor(t.filter(x => P.ok[x.id]).length / t.length * 100); };
const pronta = l => !!P.feitas[l.n] || pct(l) >= 80;
const atual = () => M.find(m => !m.fim) || M[M.length - 1];
const doMod = m => L.filter(l => l.mod === m.n);

// ---- Etapas: 3 lições e uma prova opcional. Nada trava: a prova só marca a evolução. ----
const PASSA = 70;
const etapas = m => E.filter(e => e.mod === m.n), licoesDe = e => L.filter(l => e.licoes.includes(l.n));
const passou = e => P.provas[e.ini] >= PASSA;
const mexeu = l => itensDe(l).some(x => P.ok[x.id] || P.erro[x.id]);
const etapaDe = l => E.find(e => e.licoes.includes(l.n));
const proxLicao = e => licoesDe(e).find(l => !pronta(l));
// Segue de onde a pessoa está: a próxima lição incompleta depois da última estudada; sem nenhuma, volta às que ficaram para trás.
const seguinte = m => { const ls = doMod(m), i = Math.max(ls.findIndex(l => l.n === P.ult), 0); return ls.slice(i).find(l => !pronta(l)) || ls.find(l => !pronta(l)); };
const etAtual = m => { const es = etapas(m), l = seguinte(m); return l ? etapaDe(l) : es.find(e => !passou(e)) || es[es.length - 1]; };
const pctEtapa = e => Math.floor([...licoesDe(e).map(l => pronta(l) ? 1 : Math.min(pct(l) / 80, 1)), passou(e) ? 1 : 0].reduce((a, b) => a + b, 0) / (e.licoes.length + 1) * 100);
const passos = m => etapas(m).flatMap(e => [...licoesDe(e).map(l => pronta(l) ? 1 : Math.min(pct(l) / 80, 1)), passou(e) ? 1 : 0]);
const caminho = m => { const s = passos(m); return Math.floor(s.reduce((a, b) => a + b, 0) / s.length * 100); };
const voc = (antes = ', ', depois = '') => P.nome ? `${antes}${P.nome}${depois}` : '';
const seguidos = () => { let n = 0; const d = new Date(); if (!P.dias[dia(d)]) d.setDate(d.getDate() - 1); while (P.dias[dia(d)]) { n++; d.setDate(d.getDate() - 1); } return n; };
const br = d => d.split('-').reverse().join('/');
const periodo = m => m.fim ? `${br(m.inicio)} a ${br(m.fim)}` : `desde ${br(m.inicio)}`;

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
  try { const u = new SpeechSynthesisUtterance(t); u.lang = 'en-US'; u.rate = .85;
    // Só vozes instaladas no aparelho; voz de internet mandaria o texto para um servidor.
    const vs = speechSynthesis.getVoices(), local = vs.filter(v => v.localService && v.lang.startsWith('en')); const voz = local.find(v => v.lang === 'en-US') || local[0];
    if (voz) u.voice = voz; else if (vs.length) throw new Error('sem voz local');
    u.onend = u.onerror = () => { if (aceso === bt) { bt?.classList.remove('tocando'); aceso = null; } }; speechSynthesis.speak(u); }
  catch { bt?.classList.remove('tocando'); aceso = null; }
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
const TITULO = { m: 'Situação em Miami', g: 'Complete ou escolha a forma certa', t: 'Como se diz em inglês?', q: 'Escolha a resposta certa', c: 'Qual frase está certa?', o: 'Ouça e escolha o que a pessoa disse' };
const grupo = v => /passado de/.test(v.pt) ? 'p' : /^to /.test(v.en) ? 'v' : /^[A-Z]/.test(v.en) ? 'M' : v.en.includes(' ') ? 'f' : 'n';
const pedacos = s => s.toLowerCase().replace(/\(.*?\)/g, '').split(/[,;]/).map(x => x.trim()).filter(Boolean);
const parecido = (a, b) => a.en.toLowerCase() === b.en.toLowerCase() || pedacos(a.pt).some(x => pedacos(b.pt).some(y => x === y || x.startsWith(y + ' ') || y.startsWith(x + ' ')));
const PASSADO = { need: 'needed', speak: 'spoke', drink: 'drank', eat: 'ate', want: 'wanted', work: 'worked', smoke: 'smoked', play: 'played', like: 'liked', go: 'went', study: 'studied', sleep: 'slept', have: 'had', understand: 'understood', buy: 'bought', sell: 'sold', help: 'helped', know: 'knew', read: 'read (diz "réd")', write: 'wrote', open: 'opened', close: 'closed', live: 'lived', prefer: 'preferred', start: 'started', come: 'came', say: 'said', stay: 'stayed', visit: 'visited', do: 'did', cook: 'cooked', finish: 'finished', talk: 'talked', take: 'took', wash: 'washed', learn: 'learned' };
const terceira = v => v === 'have' ? 'has' : /(sh|ch|s|x|o)$/.test(v) ? v + 'es' : /[^aeiou]y$/.test(v) ? v.slice(0, -1) + 'ies' : v + 's';
const flexao = v => { const m = /^to (\w+)$/.exec(v.en); return m && PASSADO[m[1]] ? [['Eu, você, nós, eles', `I ${m[1]}`], ['Ele, ela', `she ${terceira(m[1])}`], ['Passado, todos', `I ${PASSADO[m[1]]}`]] : null; };
// Mostra a frase inteira já preenchida, não só a palavra que faltava.
const completa = x => { if (!x.p?.includes('___')) return ''; const r = x.certa.split(' / '); let i = 0; const base = x.tipo === 'm' ? /"([^"]*___[^"]*)"/.exec(x.p)?.[1] || x.p : x.p; return base.replace(/___/g, () => r[Math.min(i++, r.length - 1)]).replace(/^Resposta curta: /, '').replace(/ \([^)]*\)\.?$/, '').replace(/([.?!])\.$/, '$1'); };
function monta({ x, l }) {
  if (x.tipo) return { id: x.id, frase: completa(x), l, pede: TITULO[x.tipo], texto: x.p || '', certa: x.certa, opcoes: mistura([x.certa, ...x.erradas]), regra: true, exp: x.tipo === 'o' ? `Tradução: ${x.exp}` : x.exp, som: x.a, falar: ['o', 't', 'c'].includes(x.tipo) || x.tipo === 'm' && x.certa.includes(' ') && !x.p.includes('___') ? x.certa : '', ouvir: x.tipo === 'o' };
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
// Prova da etapa: situações em Miami e gramática das três lições, começando pelo que ainda não foi acertado.
function montaProva(e) {
  const ls = licoesDe(e), sit = ordem(mistura(e.prova)).slice(0, 7), g = ordem(mistura(ls.flatMap(l => l.perguntas.filter(x => sit.length ? x.tipo === 'g' : x.tipo !== 'o'))));
  return mistura([...sit, ...g.slice(0, 10 - sit.length)]).map(x => itens.get(x.id));
}
const soPalavras = l => ordem(l.vocab).slice(0, 10).map(x => ({ x, l }));
const G_REV = l => l.num % 2 ? 'Regras de gramática' : 'Regras para revisar';
const htmlRegras = l => l.regras.map(r => `<section class="regra"><h3>${esc(r.t)}</h3><p>${esc(r.e)}</p>
  <table>${r.rot ? `<tr>${r.rot.map(t => `<th scope="col">${esc(t)}</th>`).join('')}</tr>` : ''}${r.tab.map(([a, b]) => `<tr><td lang="en"><b>${esc(a)}</b></td><td>${esc(b)}</td></tr>`).join('')}</table>
  ${r.erro ? `<p class="ex-erro">${I.nao}<span><span class="so-leitor">Errado: </span>${esc(r.erro[0])}</span></p><p class="ex-certo">${I.sim}<span><span class="so-leitor">Certo: </span>${esc(r.erro[1])}</span></p>` : ''}</section>`).join('');

// ---- Telas ----
// Medidas calculadas entram por propriedade: a política de segurança da página bloqueia estilo escrito no HTML.
const mede = () => {
  tela.querySelectorAll('[data-larg]').forEach(e => { e.style.flexGrow = e.dataset.larg; });
  tela.querySelectorAll('[data-pct]').forEach(e => e.style.setProperty('--p', `${+e.dataset.pct}%`));
};
const mostra = (html, cls = '') => { para(); tela.className = cls; tela.innerHTML = html; mede(); scrollTo(0, 0); };
const instalado = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
let textoOffline = '';
const mostraOffline = t => { textoOffline = t; const e = $('.offline'); if (e) e.textContent = t; };

// ---- Balãozinho: conversa curta, muda a cada toque ----
let fala1 = 0;
function recados(et, m) {
  const r = [], es = etapas(m), ant = es[es.indexOf(et) - 1], n = P.dias[dia()] || 0, sg = seguidos();
  if (et.faz) r.push(passou(et) ? `${P.nome ? P.nome + ', você' : 'Você'} completou o caminho. Já consegue ${et.faz}!` : `${P.nome ? P.nome + ', na' : 'Na'} etapa ${et.num} você aprende a ${et.faz}.`);
  r.push('?');
  if (ant?.frases.length) { const f = ant.frases[Math.random() * ant.frases.length | 0]; r.push(`Você já sabe dizer em Miami: “${f[0]}” ${f[1]}`); }
  r.push(n >= P.meta ? `Meta de hoje batida${voc()}! Foram ${n} perguntas. O que vier agora é lucro.` : n ? `Faltam ${P.meta - n} perguntas para a meta de hoje${voc()}. Vamos?` : `Hoje ainda não teve inglês${voc()}. Que tal começar com 10 perguntas?`);
  const pr = es.find(e => !passou(e) && licoesDe(e).every(pronta)); if (pr) r.push(`Você terminou as lições da etapa ${pr.num}${voc()}. Se quiser, faça a prova para marcar mais essa evolução.`);
  if (sg > 1) r.push(`${sg} dias seguidos estudando${voc()}! Assim Miami chega rápido.`);
  return r;
}
function balao(et, m) {
  const rs = recados(et, m), t = rs[fala1 % rs.length], b = $('#balao'); if (!b) return;
  const outro = () => { fala1++; balao(et, m); };
  if (t === '?') {
    const ls = licoesDe(et).filter((l, i) => !i || mexeu(l)), x = mistura(ls.flatMap(l => l.perguntas.filter(q => q.tipo === 'g')))[0]; if (!x) return outro();
    const op = mistura([x.certa, x.erradas[0]]);
    b.innerHTML = `<p>Pergunta relâmpago${esc(voc())}: ${esc(x.p)}</p><div class="duas">${op.map((o, i) => `<button data-o="${i}">${esc(o)}</button>`).join('')}</div>`;
    b.querySelectorAll('[data-o]').forEach(y => y.onclick = () => { const ok = op[+y.dataset.o] === x.certa; b.innerHTML = `<p><b>${ok ? 'Isso mesmo' : 'Quase'}${esc(voc())}!</b> ${ok ? '' : `O certo é “${esc(x.certa)}”. `}${esc(x.exp)}</p><button class="mais" id="outro">Outro balão ${I.prox}</button>`; $('#outro').onclick = outro; });
  } else { b.innerHTML = `<p>${esc(t)}</p><button class="mais" id="outro">Outro balão ${I.prox}</button>`; $('#outro').onclick = outro; }
}

const contaErros = () => Object.keys(P.erro).filter(k => itens.has(k)).length;
function trilha(m) {
  const es = etapas(m), at = etAtual(m), vis = etAberta || at.ini;
  return `<ol class="trilha">${es.map(e => {
    const ok = passou(e), ab = e.ini === vis, ls = licoesDe(e);
    return `<li class="${ok ? 'feita' : 'livre'}"><button class="et" data-e="${e.ini}" aria-expanded="${ab}"><span class="marco">${ok ? I.sim : e.num}</span><span><b>${e.num}. ${esc(e.titulo || 'Etapa')}</b><small>${ok ? 'Você já consegue' : 'Para'} ${esc(e.faz || 'seguir viagem')}</small></span><span class="pct">${pctEtapa(e)}%</span></button>
      ${ab ? `<div class="nos">${ls.map(l => { const p = pct(l), f = pronta(l); return `<button data-n="${l.n}" class="${f ? 'sim' : ''}" aria-label="Lição ${l.num}: ${esc(l.titulo)}, ${p}%"><i data-pct="${f ? 100 : p / .8}"></i><span>${f ? I.sim : l.num}</span><small>Lição ${l.num}</small><small>${p}%</small></button>`; }).join('')}
        <button data-p="${e.ini}" class="prova ${ok ? 'sim' : ''}"><span>${ok ? I.sim : I.cartao}</span><small>Prova</small><small>${P.provas[e.ini] != null ? P.provas[e.ini] + '%' : 'opcional'}</small></button></div>` : ''}</li>`;
  }).join('')}<li class="destino ${es.every(passou) ? 'feita' : ''}"><span class="marco">${I.aviao}</span><b>Miami 2027</b></li></ol>`;
}

function comeca(e, l) { if (l) return licao(l); quiz(montaProva(e), { k: 'prova', e }); }
function avisaProva(e) {
  abre(`<div class="faixa neutra">${I.cartao}<h2 id="aviso-t">Prova da etapa ${e.num}</h2></div><div class="corpo">
    <p>São 10 perguntas sobre as 3 lições. Com 7 acertos a etapa fica marcada como vencida${esc(voc())}.</p>
    <p class="rot">A prova é opcional e não trava nada. Pode fazer quando quiser e repetir quantas vezes quiser. Se sair no meio, continua de onde parou.</p>
    <button class="botao" id="faz">${P.provas[e.ini] != null ? 'Fazer de novo' : 'Começar a prova'}</button><button class="botao claro" id="fecha">Agora não</button></div>`, () => aviso.close());
  $('#fecha').onclick = () => aviso.close(); $('#faz').onclick = () => { aviso.close(); comeca(e); };
}

function retomar() {
  const s = P.sessao, fila = s.fila.map(([id, v]) => ({ ...itens.get(id), volta: !!v }));
  quiz(fila, { k: s.k, l: s.k === 'licao' ? L.find(l => l.n === s.n) : null, e: s.k === 'prova' ? E.find(e => e.ini === s.n) : null, pal: s.pal }, s);
}
const sessaoVale = () => { const s = P.sessao; return s && s.fila.every(([id]) => itens.has(id)) && (s.k === 'rever' || (s.k === 'licao' ? L : E).some(x => (s.k === 'licao' ? x.n : x.ini) === s.n)) ? s : null; };

function inicio() {
  if (!P.apres) return apresenta();
  const ma = atual(), et = etAtual(ma), falta = seguinte(ma), tudo = !falta && passou(et), erros = contaErros(), mostrado = aberto || ma.n, es = etapas(ma), ps = passos(ma), perc = caminho(ma), s = sessaoVale(), hoje = P.dias[dia()] || 0;
  const largura = [3, 1, 2, 4, 1, 2, 1, 3, 2, 1];
  const [tit, sub] = s ? ['Continuar de onde parou', `${s.k === 'prova' ? `Prova da etapa ${E.find(e => e.ini === s.n).num}` : s.k === 'licao' ? `Lição ${L.find(l => l.n === s.n).num}` : 'Revisão dos erros'}, pergunta ${s.i + 1} de ${s.fila.length}`]
    : tudo ? ['Treinar mais', 'Uma prova misturada para não esquecer'] : falta ? [hoje ? 'Continuar' : 'Estudar agora', `Lição ${falta.num}: ${falta.titulo}`] : [`Fazer a prova da etapa ${et.num}`, 'Você terminou as lições. Marque sua evolução'];
  mostra(`<header class="topo"><p class="marca"><img class="logo" src="icone-180.png" alt="Corinthians e Miami" width="52" height="52">Inglês de bolso</p>
    <section class="passe" aria-label="Seu cartão de embarque">
      <h1>Se prepara${esc(voc(', ', ','))} para ${QUER[P.quer]} em Miami 2027</h1>
      <div class="rota"><span>BRA</span><i class="voo" data-pct="${perc}">${I.aviao}</i><span>MIA</span></div>
      <dl><div><dt>Módulo</dt><dd>${ma.n}</dd></div><div><dt>Etapa</dt><dd>${et.num} de ${es.length}</dd></div><div><dt>Caminho</dt><dd>${perc}%</dd></div></dl>
      <div class="codigo" role="img" aria-label="${perc}% do caminho até Miami">${ps.map((v, i) => `<i class="${v === 1 ? 'sim' : ''}" data-larg="${largura[i % 10]}"></i>`).join('')}</div>
      <p class="legenda">${es.filter(passou).length} de ${es.length} provas vencidas</p>
    </section>
    <button class="principal" id="ir"><b>${tit}</b><span>${esc(sub)}</span></button></header>
    <div class="miolo"><div class="conversa1"><span class="rosto">${I.aviao}</span><div id="balao" role="status"></div></div>
    <div class="hoje"><span>Hoje: ${hoje} de ${P.meta}</span><div class="trilho" role="img" aria-label="Meta de hoje"><i data-pct="${Math.min(hoje / P.meta * 100, 100)}"></i></div></div>
    <div class="atalhos">
      ${erros ? `<button id="rever">${I.rever}<span>Rever ${erros} ${erros === 1 ? 'erro' : 'erros'}</span></button>` : ''}
      <button id="lembra">${I.sino}<span>Lembrete${P.lembrete ? ` ${P.lembrete.slice(0, 2)}:${P.lembrete.slice(2)}` : ''}</span></button>
      ${instalado() ? '' : `<button id="instala">${I.baixar}<span>Instalar</span></button>`}</div>
    <h2>Sua viagem</h2>
    ${[...M].reverse().map(m => { const x = etapas(m), f = x.filter(passou).length, ab = m.n === mostrado; return `<section class="modulo ${m.fim ? 'pausado' : 'vigente'}">
      <button class="cab" data-m="${m.n}" aria-expanded="${ab}"><span class="num">${m.n}</span><span><b>Módulo ${m.n}: ${esc(m.titulo)}</b><small>${m.fim ? 'Pausado' : 'Vigente'}, ${periodo(m)}</small></span><span class="pct">${f}/${x.length}</span></button>
      ${ab ? `${trilha(m)}${m.fim ? '<p class="legenda">Módulo pausado. Você ainda pode abrir as lições para revisar.</p>' : ''}` : ''}</section>`; }).join('')}
    <p class="torcida"><img src="escudo.png" alt="" width="87" height="110">Vai, Corinthians!</p><p class="offline" role="status">${esc(textoOffline)}</p>
    <div class="rodapes"><button class="rodape" id="evo">Guardar minha evolução</button><button class="rodape" id="perfil">Mudar nome ou meta</button><button class="rodape" id="priv">Privacidade e segurança</button></div></div>`, 'casa');
  balao(et, ma);
  $('#ir').onclick = () => s ? retomar() : tudo ? quiz(mistura(es.flatMap(montaProva)).slice(0, 10), { k: 'rever' }) : comeca(et, falta);
  $('#lembra').onclick = lembrete;
  $('#priv').onclick = privacidade;
  $('#perfil').onclick = () => apresenta();
  $('#evo').onclick = () => evolucao();
  if ($('#instala')) $('#instala').onclick = instala;
  if ($('#rever')) $('#rever').onclick = () => quiz(mistura(Object.keys(P.erro).filter(k => itens.has(k))).slice(0, 10).map(k => itens.get(k)), { k: 'rever' });
  const fica = f => () => { const y = scrollY; f(); inicio(); scrollTo(0, y); };
  tela.querySelectorAll('[data-n]').forEach(b => b.onclick = () => licao(L.find(l => l.n === +b.dataset.n)));
  tela.querySelectorAll('[data-m]').forEach(b => b.onclick = fica(() => { aberto = +b.dataset.m; etAberta = 0; }));
  tela.querySelectorAll('[data-e]').forEach(b => b.onclick = () => { const e = E.find(x => x.ini === +b.dataset.e); fica(() => { etAberta = e.ini; })(); });
  tela.querySelectorAll('[data-p]').forEach(b => b.onclick = () => avisaProva(E.find(x => x.ini === +b.dataset.p)));
}

// ---- Apresentação: três perguntas rápidas, sem login. Tudo fica no aparelho. ----
function apresenta(passo = 0) {
  const n = esc(voc()), ios = /iPhone|iPad/.test(navigator.userAgent);
  const cena = (texto, resto) => { mostra(`<div class="miolo oi"><span class="rosto grande">${I.aviao}</span><div class="fala"><h1>${texto}</h1></div>${resto}</div>`, ''); };
  if (passo === 0) {
    cena('Oi! Eu vou com você até Miami. Como você se chama?', `<label class="so-leitor" for="nome">Seu nome</label><input id="nome" type="text" maxlength="20" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="done" placeholder="Seu nome ou apelido">
      <button class="botao" id="segue">Continuar</button><p class="legenda">Fica só neste aparelho. O app não pede e-mail nem senha.</p>${P.apres ? '' : '<button class="rodape" id="evo">Já uso em outro celular</button>'}
      ${ios && !instalado() ? `<div class="regra"><p>Instale o app antes de começar. O que você faz aqui no Safari não passa para o app instalado.</p><button class="botao claro" id="inst">Ver como instalar</button></div>` : ''}`);
    const c = $('#nome'), vai = () => { P.nome = limpa(c.value); salva(); apresenta(1); }; c.value = P.nome;
    $('#segue').onclick = vai; c.onkeydown = e => { if (e.key === 'Enter') vai(); }; if ($('#inst')) $('#inst').onclick = instala; if ($('#evo')) $('#evo').onclick = () => evolucao(true);
  } else if (passo === 1) {
    cena(`Prazer${n}! O que você mais quer fazer em Miami?`, `<div class="opcoes">${[['compras', 'Fazer compras'], ['passeios', 'Passear'], ['comida', 'Comer bem'], ['praia', 'Curtir a praia']].map(([k, t]) => `<button data-q="${k}">${t}</button>`).join('')}</div>`);
    tela.querySelectorAll('[data-q]').forEach(b => b.onclick = () => { P.quer = b.dataset.q; salva(); apresenta(2); });
  } else if (passo === 2) {
    cena(`Boa escolha${n}! Quantas perguntas por dia?`, `<div class="opcoes">${[[10, '10, para começar leve'], [20, '20, no ritmo certo'], [30, '30, quero chegar logo']].map(([k, t]) => `<button data-q="${k}">${t}</button>`).join('')}</div>`);
    tela.querySelectorAll('[data-q]').forEach(b => b.onclick = () => { P.meta = +b.dataset.q; salva(); apresenta(3); });
  } else {
    cena(`Combinado${n}! Funciona assim:`, `<ul class="dicas"><li>A viagem tem ${etapas(atual()).length} etapas, com 3 lições cada. Todas ficam abertas: vá na ordem que quiser.</li><li>Cada lição mostra quanto você já evoluiu.</li><li>Cada etapa tem uma prova opcional. Com 7 acertos de 10, ela fica marcada como vencida.</li><li>Pode fechar quando quiser. O app lembra onde você parou.</li></ul><button class="botao" id="segue">Embarcar</button>`);
    $('#segue').onclick = () => { P.apres = 1; salva(); fala1 = 0; inicio(); };
  }
}

function licao(l) {
  carrega(l).catch(() => { });
  const p = pct(l), d = l.dialogo;
  mostra(`<div class="barra"><button class="icone" id="volta" aria-label="Voltar ao início">${I.volta}</button><span>Módulo ${l.mod}, lição ${l.num}</span></div>
    <div class="miolo licao"><h1>${esc(l.titulo)}</h1>
    <button class="principal" id="vai"><b>${p ? 'Continuar as perguntas' : 'Começar as perguntas'}</b>10 perguntas de gramática e frases${p ? `. Você já tem ${p}%` : ''}</button>
    ${l.regras.length ? `<h2>${G_REV(l)}</h2>${htmlRegras(l)}` : ''}
    <h2>Para lembrar</h2><ul class="dicas">${l.dicas.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
    ${d ? `<h2>Diálogo</h2><button class="ouvir" id="dial">${I.som}<span>Ouvir o diálogo<small>Acompanhe lendo abaixo</small></span></button><ul class="conversa">${d.linhas.map(t => `<li lang="en">${esc(t)}</li>`).join('')}</ul>` : ''}
    ${l.vocab.length ? `<h2>Palavras</h2><button class="botao claro" id="pal">Treinar só as palavras</button><p class="pct toque">Toque em uma palavra para ouvir</p><ul class="palavras">${l.vocab.map((v, i) => `<li><button data-v="${i}">${I.som}<b lang="en">${esc(v.en)}</b><span>${esc(v.pt)}</span></button></li>`).join('')}</ul>` : ''}
    ${l.pensamento ? `<h2>Pensamento da lição</h2><button class="ouvir" id="pens">${I.som}<span><span lang="en">${esc(l.pensamento.en)}</span><small>${esc(l.pensamento.pt)}</small></span></button>` : ''}
    </div>`);
  $('#volta').onclick = inicio;
  $('#vai').onclick = () => quiz(escolhe(l), { k: 'licao', l });
  if ($('#pal')) $('#pal').onclick = () => quiz(soPalavras(l), { k: 'licao', l, pal: true });
  const liga = (b, a, t) => { if (b) b.onclick = () => b.classList.contains('tocando') ? para() : toca(l, a, t, b); };
  if (d) liga($('#dial'), d.a, d.linhas.join(' '));
  if (l.pensamento) liga($('#pens'), l.pensamento.a, l.pensamento.en);
  tela.querySelectorAll('[data-v]').forEach(b => { const v = l.vocab[+b.dataset.v]; liga(b, v.a, v.en); });
}

function quiz(lista, ctx, r) {
  const fila = [...lista], total = r ? r.total : lista.length, l = ctx.l; let i = r ? r.i : 0, certas = r ? r.certas : 0;
  // Guarda a posição a cada resposta: fechar o app no meio não perde nada.
  const marca = () => { P.sessao = i < fila.length ? { k: ctx.k, n: ctx.k === 'prova' ? ctx.e.ini : l?.n || 0, pal: !!ctx.pal, fila: fila.map(q => [q.x.id, q.volta ? 1 : 0]), i, certas, total } : null; salva(); };
  const sai = () => l ? licao(l) : inicio();
  if (l) P.ult = l.n;
  marca();
  const passo = () => {
    if (i >= fila.length) return ctx.k === 'prova' ? fimProva(certas, total, ctx.e, fila) : fim(certas, total, l, ctx.pal);
    const it = fila[i], q = monta(it);
    if (fila[i + 1]) carrega(fila[i + 1].l).catch(() => { });
    mostra(`<div class="barra"><button class="icone" id="sai" aria-label="Sair">${I.nao}</button><div class="trilho" role="progressbar" aria-label="Progresso" aria-valuemin="0" aria-valuemax="${fila.length}" aria-valuenow="${i}"><i data-pct="${i / fila.length * 100}"></i></div><span class="pct">${i + 1}/${fila.length}</span></div>
      <div class="miolo"><p class="pedido">${ctx.k === 'prova' ? `Prova da etapa ${ctx.e.num}. ` : ''}${it.volta ? 'De novo: ' : ''}${esc(q.pede)}</p>${q.texto ? `<h1 class="pergunta">${esc(q.texto)}</h1>` : ''}
      ${q.ouvir ? `<button class="som" id="som" aria-label="Ouvir de novo">${I.som}</button>` : q.texto ? '' : '<div class="vao"></div>'}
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
      else { P.erro[q.id] = 1; delete P.ok[q.id]; if (!it.volta && ctx.k !== 'prova') fila.push({ ...it, volta: true }); }
      if (pct(it.l) >= 80) P.feitas[it.l.n] = 1;
      para(); i++; marca();
      resposta(q, r, ok, passo);
    });
  };
  passo();
}

const ELOGIO = ['Acertou', 'Muito bem', 'Isso mesmo', 'Perfeito'];
function abre(html, aoFechar) {
  aviso.innerHTML = html; aviso.oncancel = e => { e.preventDefault(); aoFechar(); };
  if (!aviso.open) aviso.showModal(); aviso.scrollTop = 0;
}
function resposta(q, r, ok, segue) {
  const vai = () => { para(); aviso.close(); segue(); };
  const outra = !ok && q.traduz?.[r];
  abre(`<div class="faixa ${ok ? 'sim' : 'nao'}">${ok ? I.sim : I.nao}<h2 id="aviso-t">${ok ? ELOGIO[Math.random() * 4 | 0] : 'Quase'}${esc(voc())}!</h2></div>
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
  const e = l && etapaDe(l), ls = l ? doMod({ n: l.mod }) : [], prox = l && !palavras && pronta(l) && ls[ls.indexOf(l) + 1], fazP = l && !palavras && !passou(e) && !proxLicao(e);
  mostra(`<div class="miolo fim"><h1>${certas === total ? `Tudo certo${esc(voc())}! Vai, Corinthians!` : `${certas >= total * .7 ? 'Ótimo' : 'Bom'} treino${esc(voc())}!`}</h1>
    <p><span class="nota">${certas}</span> de ${total} certas na primeira tentativa</p>
    ${l && !palavras ? `<div class="trilho solto" role="img" aria-label="${p}% da lição"><i data-pct="${p}"></i></div><p>${pronta(l) ? `Lição ${l.num} completa, com ${p}%.` : `Lição ${l.num}: ${p}%. Com 80% ela fica completa.`}</p>` : ''}
    ${certas < total ? '<p>O que você errou fica guardado em "Rever erros", na tela inicial.</p>' : ''}
    ${prox ? `<button class="botao" id="prox">Ir para a lição ${prox.num}</button>` : l ? '<button class="botao" id="mais">Mais 10 perguntas</button>' : ''}
    ${fazP ? `<button class="botao claro" id="fazp">Fazer a prova da etapa ${e.num} (opcional)</button>` : ''}
    <button class="botao ${l ? 'claro' : ''}" id="casa">Voltar ao início</button>
    ${f ? `<div class="frase-dia"><p lang="en"><b>${esc(f.en)}</b></p><p>${esc(f.pt)}</p></div>` : ''}</div>`);
  if (prox) $('#prox').onclick = () => licao(prox); else if (l) $('#mais').onclick = () => quiz(palavras ? soPalavras(l) : escolhe(l), { k: 'licao', l, pal: palavras });
  if (fazP) $('#fazp').onclick = () => avisaProva(e);
  $('#casa').onclick = inicio;
}

// Resultado da prova: aprovado ganha carimbo e balões com frases para usar em Miami.
function fimProva(certas, total, e, fila) {
  const p = Math.round(certas / total * 100), ok = p >= PASSA, es = E.filter(x => x.mod === e.mod), prox = es[es.indexOf(e) + 1];
  P.provas[e.ini] = Math.max(P.provas[e.ini] || 0, p); etAberta = 0; salva();
  if (!ok) {
    const conta = new Map(); fila.filter(q => P.erro[q.x.id]).forEach(q => conta.set(q.l, (conta.get(q.l) || 0) + 1));
    const pior = [...conta].sort((a, b) => b[1] - a[1])[0]?.[0] || licoesDe(e)[0];
    mostra(`<div class="miolo fim"><h1>Faltou pouco${esc(voc())}!</h1><p><span class="nota">${certas}</span> de ${total}. Com 7 a etapa fica vencida.</p>
      <p>A lição ${pior.num} foi a que mais pegou. Você pode rever, tentar de novo ou seguir em frente. O que acertou já ficou guardado.</p>
      ${prox ? `<button class="botao" id="prox">Seguir para a etapa ${prox.num}</button>` : ''}<button class="botao ${prox ? 'claro' : ''}" id="olha">Rever a lição ${pior.num}</button><button class="botao claro" id="denovo">Tentar a prova de novo</button><button class="botao claro" id="casa">Voltar ao início</button></div>`);
    if (prox) $('#prox').onclick = () => licao(proxLicao(prox) || licoesDe(prox)[0]); $('#olha').onclick = () => licao(pior); $('#denovo').onclick = () => comeca(e); $('#casa').onclick = inicio; return;
  }
  mostra(`<div class="miolo fim festa"><div class="carimbo"><span>Aprovado</span><b>Etapa ${e.num}</b><span>${certas}/${total}</span></div>
    <h1>${prox ? `Passou${esc(voc())}!` : `${caminho(M.find(m => m.n === e.mod)) === 100 ? 'Chegou a Miami' : 'Última etapa vencida'}${esc(voc())}!`}</h1>${e.faz ? `<p class="ja">Agora você já consegue <b>${esc(e.faz)}</b>.</p>` : ''}
    ${e.frases.length ? `<p class="legenda">Estoure os balões e veja o que você já sabe dizer:</p><div class="baloes">${e.frases.map((f, i) => `<button data-b="${i}" aria-label="Balão ${i + 1}"><span>${i + 1}</span></button>`).join('')}</div><div id="frases" class="frases" role="status"></div>` : ''}
    <div class="caminho"><span>${caminho(M.find(m => m.n === e.mod))}% do caminho</span><div class="trilho solto"><i data-pct="${caminho(M.find(m => m.n === e.mod))}"></i></div></div>
    ${prox ? `<button class="botao" id="prox">Ir para a etapa ${prox.num}${prox.titulo ? `: ${esc(prox.titulo)}` : ''}</button>` : ''}<button class="botao ${prox ? 'claro' : ''}" id="casa">Voltar ao início</button><button class="rodape" id="evo">Guardar minha evolução</button></div>`);
  $('#evo').onclick = () => evolucao();
  tela.querySelectorAll('[data-b]').forEach(b => b.onclick = () => { const f = e.frases[+b.dataset.b]; b.disabled = true; b.classList.add('estourou'); $('#frases').insertAdjacentHTML('beforeend', `<p><b lang="en">${esc(f[0])}</b><br>${esc(f[1])}</p>`); para(); fala(f[0]); });
  if (prox) $('#prox').onclick = () => { licao(proxLicao(prox) || licoesDe(prox)[0]); }; $('#casa').onclick = inicio;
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
// ---- Guardar e trazer a evolução: um código que a própria pessoa copia. Nada passa por servidor. ----
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const resumo = t => { let h = 0x811c9dc5; for (const c of new TextEncoder().encode(t)) h = Math.imul(h ^ c, 0x01000193) >>> 0; h ^= h >>> 15; h = Math.imul(h, 0x85ebca6b) >>> 0; h ^= h >>> 13; h >>>= 0; let r = ''; for (let i = 0; i < 4; i++) { r += B64[h & 63]; h >>>= 6; } return r; };
const paraB64 = t => btoa(String.fromCharCode(...new TextEncoder().encode(t))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const deB64 = t => new TextDecoder().decode(Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)));
function geraCodigo() {
  const { nome, quer, meta, lembrete, provas, feitas, ult } = P, dias = Object.fromEntries(Object.entries(P.dias).sort().slice(-40));
  const ids = o => Object.keys(o).filter(k => itens.has(k)).map(resumo).join('');
  const c = `INGLES1.${paraB64(JSON.stringify({ nome, quer, meta, lembrete, provas, feitas, ult, dias }))}.${ids(P.ok)}.${ids(P.erro)}`;
  return `${c}.${resumo(c)}`;
}
function leCodigo(t) {
  const m = /INGLES1\.([\w-]+)\.([\w-]*)\.([\w-]*)\.([\w-]{4})/.exec(String(t).replace(/\s+/g, '')); if (!m) return null;
  if (resumo(`INGLES1.${m[1]}.${m[2]}.${m[3]}`) !== m[4]) return null;
  try {
    const por = new Map([...itens.keys()].map(k => [resumo(k), k])), ids = x => Object.fromEntries((x.match(/.{4}/g) || []).map(h => por.get(h)).filter(Boolean).map(k => [k, 1]));
    return confere({ ...JSON.parse(deB64(m[1])), ok: ids(m[2]), erro: ids(m[3]), apres: 1 });
  } catch { return null; }
}
// Junta em vez de trocar: o que já existe neste aparelho nunca é apagado.
function junta(n) {
  const maior = (a, b) => { const r = { ...a }; for (const k in b) r[k] = Math.max(r[k] || 0, b[k]); return r; };
  const ok = { ...n.ok, ...P.ok }; for (const k in P.erro) delete ok[k];
  const erro = { ...P.erro }; for (const k in n.erro) if (!ok[k]) erro[k] = 1;
  P = { ...P, nome: n.nome || P.nome, quer: n.quer, meta: n.meta, lembrete: P.lembrete, ult: P.ult || n.ult, apres: 1, ok, erro, provas: maior(P.provas, n.provas), feitas: maior(P.feitas, n.feitas), dias: maior(P.dias, n.dias) };
  salva();
}
function evolucao(soTrazer) {
  const fecha = () => { aviso.close(); if (!soTrazer) inicio(); };
  abre(`<div class="faixa neutra">${I.baixar}<h2 id="aviso-t">${soTrazer ? 'Trazer minha evolução' : 'Guardar minha evolução'}</h2></div><div class="corpo">
    ${soTrazer ? '' : `<p>Vai trocar de celular ou apagar o app? Copie seu código e guarde nas Notas. Ele leva seu nome, seus acertos e suas provas.</p>
    <button class="botao" id="copia">Copiar meu código</button>${navigator.share ? '<button class="botao claro" id="manda">Enviar para mim</button>' : ''}
    <p class="rot" id="copia-t" role="status">O código guarda até hoje. Copie um novo de vez em quando.</p>
    <h2>Já tem um código?</h2>`}
    <label for="codigo">Cole aqui o código que você guardou</label>
    <input id="codigo" type="text" maxlength="30000" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="INGLES1...">
    <button class="botao claro" id="traz">Trazer minha evolução</button><p class="rot" id="traz-t" role="status"></p>
    <button class="botao claro" id="fecha">Fechar</button></div>`, fecha);
  const cod = $('#codigo'); let achado = null;
  if (!soTrazer) {
    $('#copia').onclick = async () => {
      const c = geraCodigo();
      try { await navigator.clipboard.writeText(c); $('#copia-t').textContent = 'Copiado! Agora abra o app Notas, crie uma nota e cole.'; }
      catch { cod.value = c; cod.focus(); cod.select(); $('#copia-t').textContent = 'Não consegui copiar sozinho. O código está no campo abaixo, já selecionado: toque em Copiar.'; }
    };
    if ($('#manda')) $('#manda').onclick = () => navigator.share({ text: geraCodigo() }).then(() => { $('#copia-t').textContent = 'Enviado. Guarde essa mensagem.'; }).catch(() => { });
  }
  cod.oninput = () => { achado = null; $('#traz').textContent = 'Trazer minha evolução'; $('#traz-t').textContent = ''; };
  $('#traz').onclick = () => {
    if (achado) { junta(achado); aviso.close(); aberto = etAberta = 0; return inicio(); }
    achado = leCodigo(cod.value);
    if (!achado) { $('#traz-t').textContent = 'Esse código não está completo. Copie de novo, do começo ao fim.'; return; }
    const n = Object.values(achado.provas).filter(v => v >= PASSA).length;
    $('#traz-t').textContent = `Achei a evolução${achado.nome ? ` de ${achado.nome}` : ''}: ${Object.keys(achado.ok).length} acertos e ${n} ${n === 1 ? 'prova vencida' : 'provas vencidas'}. O que já existe neste aparelho continua.`;
    $('#traz').textContent = 'Confirmar e trazer';
  };
  $('#fecha').onclick = fecha;
}

function privacidade() {
  const fecha = () => { aviso.close(); inicio(); };
  abre(`<div class="faixa neutra">${I.cadeado}<h2 id="aviso-t">Privacidade e segurança</h2></div><div class="corpo">
    <p><b>Este app nunca pede e-mail, senha, telefone, CPF ou cartão.</b> Ele só pergunta seu nome ou apelido, que não sai deste aparelho. Se alguma tela ou mensagem pedir isso em nome dele, é golpe: feche e avise quem mandou o app para você.</p>
    <p>Não tem cadastro, propaganda nem rastreador. Ele não vê seus contatos, fotos, localização nem microfone.</p>
    <p class="rot">O que fica guardado, só neste aparelho</p>
    <ul class="dicas"><li>Seu nome ou apelido, seu objetivo em Miami e sua meta</li><li>As perguntas que você acertou e errou, as provas e onde você parou</li><li>Os dias em que estudou</li><li>A hora do lembrete</li></ul><p>O código de "Guardar minha evolução" só sai daqui se você copiar ou enviar.</p>
    <p>Ao baixar o app e as atualizações, o GitHub, que hospeda a página, registra o endereço de internet (IP) da visita, como fazem os sites em geral.</p>
    <p class="rot">Seu link certo</p><p class="frase">juniorgabisempre-dot.github.io/ingles-de-bolso</p>
    <button class="botao claro" id="apaga">Apagar meus dados deste aparelho</button>
    <p class="rot" id="apaga-t" role="status"></p>
    <button class="botao" id="fecha">Fechar</button></div>`, fecha);
  let certeza = false;
  $('#apaga').onclick = () => {
    if (!certeza) { certeza = true; $('#apaga').textContent = 'Sim, apagar tudo'; $('#apaga-t').textContent = 'Seu progresso será apagado e não dá para recuperar.'; return; }
    try { localStorage.removeItem(CHAVE); } catch { }
    P = confere(null); $('#apaga').hidden = true;
    $('#apaga-t').textContent = 'Pronto, apagado. Se você criou o lembrete, apague também o evento no app Calendário.';
  };
  $('#fecha').onclick = fecha;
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
Promise.all(['licoes.json', 'modulos.json', 'etapas.json'].map(f => fetch(f).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }))).then(([d, mods, ets]) => {
  L = d; M = mods; E = ets; for (const l of L) for (const x of itensDe(l)) itens.set(x.id, { x, l });
  for (const e of E) for (const x of e.prova) itens.set(x.id, { x, l: L.find(l => l.n === x.l) });
  inicio(); guarda();
}).catch(() => { tela.innerHTML = '<p class="aguarde">Não consegui abrir. Confira a internet e tente de novo.</p>'; });
}
