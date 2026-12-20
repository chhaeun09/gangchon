// ===== 또오리 역장의 강촌역 신입사원: 동작 =====
{
const KEY = 'ttoori-gangchon-v1';
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pick = a => a[Math.floor(Math.random() * a.length)];
const today = () => { const d = new Date(); return `${d.getFullYear()}.${String(d.getMonth()+1).padStart(2,'0')}.${String(d.getDate()).padStart(2,'0')}`; };
const nowStr = () => { const d = new Date(); return `${today()} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`; };
const fmt = n => n.toLocaleString('ko-KR');
 
// ---------- 상태 ----------
const fresh = () => ({v:'home', me:null, iv:null, orderFor:'me', mate:null, team:null, cur:null, depts:[], done:[], logs:[], pts:0, hist:[], rank:0,
  deco:{frame:'rank', stamp:'basic', bg:null, stickers:[]}, owned:['rank','basic'], bgs:[], coupons:[], give:{river:0, bird:0}, vouchers:[], awarded:false, demo:false, ref:null});
let S = fresh();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
const load = () => { try { const d = JSON.parse(localStorage.getItem(KEY)); if (d && typeof d === 'object') { S = Object.assign(fresh(), d); S.deco = Object.assign({frame:'rank', stamp:'basic', bg:null, stickers:[]}, S.deco); } } catch (e) {} };
 
function addPts(n, why){ S.pts += n; S.hist.unshift({n, why, at: nowStr()}); }
function toast(msg){ const t = $('toast'); t.textContent = msg; t.classList.remove('on'); void t.offsetWidth; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 3200); }
 
// ---------- 추천 입사 QR ----------
const siteBase = () => (SITE_URL || location.href).split(/[?#]/)[0];
const refUrl = () => siteBase() + '?from=' + encodeURIComponent((S.me && S.me.name) || '신입');
function drawQR(x, text, X, Y, size){
  let q; try { q = qrcode(0, 'M'); q.addData(text); q.make(); } catch (e) { return; }
  const n = q.getModuleCount(), m = size / (n + 4);
  x.save(); x.fillStyle = '#fff'; x.fillRect(X, Y, size, size); x.fillStyle = '#16182a';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) x.fillRect(Math.floor(X + (c + 2) * m), Math.floor(Y + (r + 2) * m), Math.ceil(m), Math.ceil(m));
  x.restore();
}
 
// ---------- 계산 ----------
const T = k => TYPES[k];
const courseOf = c => c === 'team' ? (S.team || []) : T(c).course;
const logsOf = c => S.logs.filter(l => l.course === c);
const isDone = c => courseOf(c).length > 0 && courseOf(c).every(s => logsOf(c).some(l => l.stop === s));
const giveTotal = () => S.give.river + S.give.bird;
const myScore = () => S.logs.length * 10 + S.done.length * 30 + Math.floor(giveTotal() / 100);
function ranking(){
  const rows = MATES.map(m => ({n:m.n, t:m.t, score:m.logs*10 + m.done*30 + Math.floor(m.give/100), logs:m.logs}));
  if (S.me) rows.push({n:S.me.name || '나', t:S.cur, score:myScore(), logs:S.logs.length, me:true});
  return rows.sort((a, b) => b.score - a.score || (a.me ? -1 : 1));
}
function rankTarget(){
  let r = 0;
  if (S.logs.length >= 1) r = 1;
  if (S.done.length >= 1) r = 2;
  if (S.depts.length >= 2 && r >= 2) r = 3;
  if (S.depts.length >= 4 && r >= 3) r = 4;
  return r;
}
function checkPromote(){ // 승진하면 문구 목록을 돌려줌
  const out = [];
  const t = rankTarget();
  while (S.rank < t){ S.rank++; addPts(300, `승진 보너스 (${RANKS[S.rank].n})`); out.push(`${RANKS[S.rank].n}(으)로 승진! +300P`); }
  return out;
}
function checkVip(){
  const top = ranking()[0];
  if (top && top.me && !S.awarded && myScore() > 0){ S.awarded = true; addPts(1000, '이달의 우수사원 선정'); return true; }
  return false;
}
 
// ---------- 이미지 ----------
const imgCache = {};
const loadImg = src => imgCache[src] || (imgCache[src] = new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; }));
function shrink(file, max = 480){
  return new Promise(res => {
    const r = new FileReader();
    r.onload = () => { const i = new Image(); i.onload = () => {
      const k = Math.min(1, max / Math.max(i.width, i.height)), c = document.createElement('canvas');
      c.width = Math.round(i.width * k); c.height = Math.round(i.height * k);
      c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); res(c.toDataURL('image/jpeg', .72)); };
      i.onerror = () => res(null); i.src = r.result; };
    r.onerror = () => res(null); r.readAsDataURL(file);
  });
}
function setBg(stop, dim){ const b = $('bg'); const src = `img/${stop}.webp`; if (!b.src.endsWith(src)) b.src = src; b.classList.toggle('dim', !!dim); }
 
// ---------- 화면 전환 ----------
const NAV = ['work','card','mall','rank','info'];
function go(v){ S.v = v; save(); render(); scrollTo(0, 0); }
function render(){
  document.body.classList.toggle('at-home', S.v === 'home');
  document.querySelectorAll('.view').forEach(s => s.classList.toggle('on', s.id === 'v-' + S.v));
  const dr = $('drawer'); dr.classList.toggle('on', !!S.me && NAV.includes(S.v));
  dr.querySelectorAll('button').forEach(b => b.setAttribute('aria-current', b.dataset.v === S.v));
  $('demo').setAttribute('aria-pressed', S.demo);
  $('demo').style.display = S.me ? '' : 'none';
  const c = S.cur ? T(S.cur) : null;
  document.documentElement.style.setProperty('--tc', c ? c.color : '#24356c');
  document.documentElement.style.setProperty('--ti', c ? c.ink : '#fff');
  ({home:rHome, iv:rIv, order:rOrder, card:rCard, work:rWork, mall:rMall, rank:rRank, info:rInfo}[S.v] || rHome)();
}
 
// ---------- 1. 첫 화면 ----------
function rHome(){
  setBg('E1', false);
  $('homeAct').innerHTML = S.me
    ? `<button class="ticket" data-go="work">출근하기 <span>${esc(S.me.name || '신입')} 님<br>${esc(T(S.cur).title)}</span></button><div class="stamp">강촌역<br>역장<br>또오리</div>`
    : `<button class="ticket" id="goIv">면접 보러 가기 <span>대기 인원 0명<br>바로 입장</span></button><div class="stamp">강촌역<br>역장<br>또오리</div>`;
  const slip = $('refSlip'); slip.hidden = !(S.ref && !S.me);
  if (S.ref && !S.me) slip.innerHTML = `추천인 <b>${esc(S.ref)}</b> 사원 · 추천 입사 지원자<br><small>면접을 마치면 추천 입사 축하금 200P</small>`;
  const top = ranking().slice(0, 3);
  $('miniRank').innerHTML = `<span class="tape" style="top:-12px;left:70px"></span><h3>이달의 우수사원</h3><ol>${top.map(r => `<li>${esc(r.n)}${r.me ? ' (나)' : ''} · ${r.score}점</li>`).join('')}</ol>`;
  const g = $('goIv'); if (g) g.onclick = () => startIv('me');
}
 
// ---------- 2. 면접 ----------
function startIv(who, mateName){ S.iv = {who, q:0, sc:{}, pick:-1, picks:[], name: mateName || ''}; go('iv'); }
function rIv(){
  setBg('E1', true);
  const iv = S.iv; if (!iv) return go('home');
  const Q = QUESTIONS[iv.q], last = iv.q === QUESTIONS.length - 1;
  const says = iv.pick > -1 ? Q.o[iv.pick].r : (iv.who === 'mate' && iv.q === 0 ? `동기 ${iv.name} 님, 반갑소. 같은 질문 드리겠소.` : Q.hi);
  $('ivRoom').innerHTML = `
    <div class="tally"><span>${iv.who === 'mate' ? '동기 면접' : '면접'} ${iv.q + 1} / ${QUESTIONS.length}</span><span class="ticks">${QUESTIONS.map((_, i) => `<i class="${i <= iv.q ? 'done' : ''}"></i>`).join('')}</span><button class="link" id="ivQuit">${S.me && iv.who === 'mate' ? '면접 그만두기' : '공고 다시 보기'}</button></div>
    <div class="chief"><figure class="polaroid"><span class="tape"></span><img src="img/ttoori.webp" alt="역장 또오리"><p>역장 또오리</p></figure></div>
    <div class="say-box paper"><p class="who">역장 또오리</p><p class="say">${esc(says)}</p><p class="q">${Q.q}</p></div>
    <div class="notes ${iv.pick > -1 ? 'decided' : ''}">${Q.o.map((o, i) => `<button class="note paper ${i === iv.pick ? 'picked' : ''}" data-i="${i}"><span class="tape"></span>${o.glyph ? `<span class="glyph">${o.glyph}</span>` : `<img src="img/t/${o.img}.webp" alt="">`}<span><b>${esc(o.t)}</b><small>${esc(o.s)}</small></span><svg class="circle" viewBox="0 0 300 140" preserveAspectRatio="none"><path d="M40 20 C120 0 260 4 288 40 C306 80 260 128 150 132 C40 136 2 104 10 64 C16 34 60 16 120 12"/></svg></button>`).join('')}</div>
    <div class="ok">${iv.pick > -1 ? `<div class="stamp pop">답변<br>접수</div><button class="ticket" id="ivNext">${last ? '면접 끝내기' : '다음 질문'} <span>${last ? '발령 확인' : (iv.q + 2) + ' / ' + QUESTIONS.length}</span></button>` : ''}</div>`;
  $('ivRoom').querySelector('.notes').onclick = e => { const b = e.target.closest('.note'); if (!b) return; iv.pick = +b.dataset.i; save(); rIv(); };
  $('ivQuit').onclick = () => { if (iv.who === 'mate') { S.iv = null; go('card'); } else go('home'); };
  const n = $('ivNext'); if (n) n.onclick = nextQ;
}
function nextQ(){
  const iv = S.iv, o = QUESTIONS[iv.q].o[iv.pick];
  iv.sc[o.p[0]] = (iv.sc[o.p[0]] || 0) + 2; iv.sc[o.p[1]] = (iv.sc[o.p[1]] || 0) + 1; iv.picks.push(o.p[0]);
  iv.pick = -1; iv.q++;
  if (iv.q < QUESTIONS.length) { save(); rIv(); scrollTo(0, 0); return; }
  // 결과: 점수가 가장 높은 유형, 같으면 더 많이 고른 첫 선택 유형
  let best = null;
  for (const k of TYPE_KEYS){ const s = iv.sc[k] || 0, c = iv.picks.filter(p => p === k).length;
    if (!best || s > best.s || (s === best.s && c > best.c)) best = {k, s, c}; }
  if (iv.who === 'me'){
    S.me = {name:'', photo:null, type:best.k, no:`2026-${String(MATES.length + 38).padStart(3, '0')}`, date: today()};
    S.cur = best.k; S.depts = [best.k]; S.rank = 0; addPts(100, '면접 완료'); S.orderFor = 'me';
    if (S.ref){ S.me.ref = S.ref; addPts(200, `추천 입사 축하금 (추천인 ${S.ref})`); setTimeout(() => toast(`${S.ref} 사원의 추천으로 입사했어요. 축하금 200P!`), 400); }
  } else {
    S.mate = {name: iv.name, type: best.k, no:`2026-${String(MATES.length + 39).padStart(3, '0')}`, date: today()};
    const a = T(S.cur).course, b = T(best.k).course;
    S.team = best.k === S.cur ? [a[0], a[2]] : [a[0], b[0]];
    addPts(200, '동기 입사 보너스'); S.orderFor = 'mate';
  }
  S.iv = null; go('order');
}
 
// ---------- 3. 발령장 ----------
function rOrder(){
  const mate = S.orderFor === 'mate' && S.mate;
  const k = mate ? S.mate.type : S.cur, t = T(k);
  setBg(t.course[0], true);
  const stops = mate ? S.team : t.course;
  $('orderBox').innerHTML = `<article class="order paper" style="--tc:${t.color};--ti:${t.ink}">
    <p class="kicker">인사 발령 · ${today()}</p>
    <h1>${mate ? `동기 ${esc(S.mate.name)} 님,<br>` : ''}${esc(t.title)}</h1>
    <p class="decree">${mate ? `면접 결과 <b>${t.name}</b>. 위 사람을 <b>${esc(t.place)}</b> 담당으로 발령하고, 동기 <b>${esc(S.me.name || '나')}</b> 님(${esc(T(S.cur).title)})과 함께 <b>동기 팀 코스</b>에 배치함. 동기 입사 보너스 200P를 지급함.`
      : `면접 결과 <b>${t.name}</b>. 위 사람을 강촌역 <b>${esc(t.place)}</b> 담당 <b>${esc(t.title)}</b>(으)로 발령함. 첫 출근 코스는 아래와 같음.`}</p>
    <p class="hand" style="font-size:22px;margin:0"><span class="badge" style="margin-right:10px">${t.mark}</span>${mate ? '동기 팀 코스' : '첫 출근 코스'} · 지점마다 근무일지 1장</p>
    <div class="course-strip">${stops.map((s, i) => `<figure class="polaroid"><span class="num">${i + 1}</span><img src="img/t/${s}.webp" alt=""><figcaption>${esc(STOPS[s].n)}</figcaption></figure>`).join('')}</div>
    <div class="foot"><div class="stamp">강촌역<br>역장<br>또오리</div>
      <div class="row" style="margin:0">${mate ? `<button class="ticket" data-go="card">동기 사원증 보기 <span>나란히 발급</span></button>` : `<button class="ticket" data-go="card">사원증 만들기 <span>이름·사진 넣기</span></button>`}</div></div>
  </article>`;
}
 
// ---------- 4. 사원증 ----------
const THEMES = {
  rank:    {bg:'#fbf6ea', head:null, headInk:null, name:'#2b2a33', sub:'#5b5a66'},
  minimal: {bg:'#ffffff', head:'#ffffff', headInk:'#111111', name:'#111111', sub:'#555555'},
  neon:    {bg:'#171a2e', head:'#0e1022', headInk:'#53f3e1', name:'#ffffff', sub:'#b8bdd8'},
  blossom: {bg:'#fff1f4', head:'#f08fab', headInk:'#ffffff', name:'#5a2a3a', sub:'#8a5a68'},
  rail:    {bg:'#f3e7d3', head:'#5b3d26', headInk:'#f3e7d3', name:'#3b2717', sub:'#6b5440'},
  gold:    {bg:'#fff8e6', head:'#c9971c', headInk:'#ffffff', name:'#3a2a05', sub:'#7a6330'}
};
function heart(x, cx, cy, r){ x.beginPath(); x.moveTo(cx, cy + r * .9); x.bezierCurveTo(cx - r * 1.6, cy - r * .1, cx - r * .8, cy - r * 1.3, cx, cy - r * .45); x.bezierCurveTo(cx + r * .8, cy - r * 1.3, cx + r * 1.6, cy - r * .1, cx, cy + r * .9); x.closePath(); }
function star(x, cx, cy, r){ x.beginPath(); for (let i = 0; i < 10; i++){ const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .45 : r; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } x.closePath(); }
function flower(x, cx, cy, r, c){ x.fillStyle = c; for (let i = 0; i < 5; i++){ const a = i / 5 * Math.PI * 2; x.beginPath(); x.ellipse(cx + Math.cos(a) * r * .55, cy + Math.sin(a) * r * .55, r * .5, r * .32, a, 0, 7); x.fill(); } x.fillStyle = '#fff6a8'; x.beginPath(); x.arc(cx, cy, r * .2, 0, 7); x.fill(); }
async function drawCard(cv, who, deco){
  const x = cv.getContext('2d'), W = 600, H = 900;
  const p = who === 'mate' ? S.mate : S.me, k = who === 'mate' ? S.mate.type : S.cur, t = T(k);
  const D = who === 'mate' ? {frame:'rank', stamp:'basic', bg:null, stickers:[]} : Object.assign({stickers:[]}, deco || S.deco);
  const th = THEMES[D.frame] || THEMES.rank;
  try { await Promise.all(['44px Jua', '30px Gaegu', '20px "Gowun Dodum"'].map(f => document.fonts.load(f))); } catch (e) {}
  const bgStop = D.bg || t.course[0];
  const [bgi, duck, ph] = await Promise.all([loadImg(`img/${bgStop}.webp`), loadImg('img/ttoori.webp'), p.photo ? loadImg(p.photo) : null]);
  const rr = (X, Y, w, h, r) => { x.beginPath(); x.roundRect ? x.roundRect(X, Y, w, h, r) : x.rect(X, Y, w, h); };
  x.clearRect(0, 0, W, H); x.save();
  rr(0, 0, W, H, 28); x.fillStyle = th.bg; x.fill(); x.save(); x.clip();
  // 배경 명소
  if (bgi){ x.save(); if (D.frame === 'neon' || D.frame === 'minimal'){ x.beginPath(); x.rect(17, 0, W - 34, H); x.clip(); } if (D.frame === 'neon') x.filter = 'brightness(.75) saturate(1.2)'; const s = Math.max(W / bgi.width, 330 / bgi.height); x.drawImage(bgi, (W - bgi.width * s) / 2, 120 + (330 - bgi.height * s) / 2, bgi.width * s, bgi.height * s); x.restore(); }
  if (D.frame === 'minimal'){ x.fillStyle = 'rgba(255,255,255,.0)'; }
  if (D.frame === 'neon'){ x.fillStyle = 'rgba(23,26,46,.35)'; x.fillRect(0, 120, W, 330); }
  // 머리 띠
  x.fillStyle = th.head || t.color; x.fillRect(0, 0, W, 130);
  if (D.frame === 'gold'){ x.save(); x.globalAlpha = .22; x.fillStyle = '#fff'; for (let i = -2; i < 8; i++){ x.beginPath(); x.moveTo(i * 90, 130); x.lineTo(i * 90 + 40, 130); x.lineTo(i * 90 + 110, 0); x.lineTo(i * 90 + 70, 0); x.fill(); } x.restore(); }
  if (D.frame === 'minimal'){ x.fillStyle = t.color; x.fillRect(40, 124, W - 80, 4); }
  if (D.frame === 'rail'){ x.strokeStyle = 'rgba(243,231,211,.25)'; x.lineWidth = 2; for (let y = 18; y < 130; y += 16){ x.beginPath(); x.moveTo(0, y); x.bezierCurveTo(200, y + 6, 400, y - 6, W, y + 2); x.stroke(); } }
  x.fillStyle = D.frame === 'neon' ? '#0e1022' : '#fbf6ea'; rr(250, 26, 100, 22, 11); x.fill();
  x.textAlign = 'center'; x.font = '44px Jua'; x.fillStyle = th.headInk || t.ink;
  if (D.frame === 'neon'){ x.shadowColor = th.headInk; x.shadowBlur = 18; }
  x.fillText(D.frame === 'minimal' ? 'GANGCHON STATION' : '강촌역 사원증', W / 2, 106); x.shadowBlur = 0;
  // 사진
  x.save(); x.translate(W / 2, 470); x.rotate(D.frame === 'minimal' ? 0 : -.03);
  x.shadowColor = 'rgba(0,0,0,.25)'; x.shadowBlur = 12;
  x.fillStyle = D.frame === 'neon' ? '#0e1022' : '#fff'; rr(-112, -140, 224, 264, D.frame === 'minimal' ? 112 : 6);
  if (D.frame === 'minimal'){ x.beginPath(); x.arc(0, -8, 116, 0, 7); } x.fill(); x.shadowBlur = 0;
  if (D.frame === 'neon'){ x.strokeStyle = th.headInk; x.lineWidth = 3; x.shadowColor = th.headInk; x.shadowBlur = 14; x.stroke(); x.shadowBlur = 0; }
  const img = ph || duck;
  if (img){ x.save(); if (D.frame === 'minimal'){ x.beginPath(); x.arc(0, -8, 106, 0, 7); } else rr(-100, -128, 200, 240, 4); x.clip(); const s = Math.max(200 / img.width, 240 / img.height); x.drawImage(img, -img.width * s / 2, -128 - (ph ? (img.height * s - 240) / 2 : 0), img.width * s, img.height * s); x.restore(); }
  x.restore();
  // 글자
  x.fillStyle = th.name; x.font = '54px Jua'; x.fillText(p.name || '이름을 써 주세요', W / 2, 668);
  x.fillStyle = D.frame === 'neon' ? th.headInk : (t.color === '#f0cf2a' ? '#9a7f00' : t.color); x.font = '32px Jua';
  const rk = who === 'mate' ? '인턴' : RANKS[S.rank].n; x.fillText(`${t.title} · ${rk}`, W / 2, 716);
  x.fillStyle = th.sub; x.font = '21px "Gowun Dodum"'; x.fillText(`담당 명소  ${t.place}`, W / 2, 758);
  x.fillText(`사번 ${p.no}   입사일 ${p.date}`, W / 2, 792);
  // 테마 장식
  if (D.frame === 'blossom'){ [[40,150,30],[92,128,18],[560,180,26],[520,140,16],[60,430,22],[548,420,28],[30,620,18],[575,640,20],[300,140,14]].forEach(([a, b, r], i) => flower(x, a, b, r, i % 2 ? '#f6b6c8' : '#f08fab'));
    x.fillStyle = 'rgba(240,143,171,.5)'; for (let i = 0; i < 18; i++){ x.beginPath(); x.ellipse(30 + (i * 97) % 560, 480 + (i * 53) % 380, 6, 3.5, i, 0, 7); x.fill(); } }
  if (D.frame === 'rail'){ x.strokeStyle = '#5b3d26'; x.lineWidth = 4; x.beginPath(); x.moveTo(0, 818); x.lineTo(W, 818); x.moveTo(0, 836); x.lineTo(W, 836); x.stroke(); x.lineWidth = 6; for (let i = 10; i < W; i += 28){ x.beginPath(); x.moveTo(i, 812); x.lineTo(i, 842); x.stroke(); } }
  if (D.frame === 'gold'){ x.fillStyle = '#e6b93a'; [[70,170,16],[540,200,12],[520,560,14],[80,600,10],[300,612,8]].forEach(([a, b, r]) => { star(x, a, b, r); x.fill(); }); }
  // 배지 (경험한 부서)
  const marks = who === 'mate' ? [k] : S.depts.slice(0, 4);
  const by = D.frame === 'rail' ? 870 : 846;
  marks.forEach((m, i) => { const cx = 62 + i * 54; x.fillStyle = T(m).color; x.beginPath(); x.arc(cx, by, 23, 0, 7); x.fill(); x.strokeStyle = 'rgba(255,255,255,.7)'; x.lineWidth = 3; x.stroke(); x.fillStyle = T(m).ink; x.font = '22px Jua'; x.fillText(T(m).mark, cx, by + 8); });
  if (who !== 'mate' && S.awarded){ const cx = 62 + marks.length * 54; x.fillStyle = '#c9971c'; x.beginPath(); x.arc(cx, by, 23, 0, 7); x.fill(); x.fillStyle = '#fff'; x.font = '17px Jua'; x.fillText('우수', cx, by + 6); }
  // 스티커
  const st2 = D.stickers || [];
  const outline = () => { x.lineWidth = 8; x.strokeStyle = '#fff'; x.lineJoin = 'round'; x.stroke(); };
  if (st2.includes('ticket')){ x.save(); x.translate(110, 190); x.rotate(-.18); x.shadowColor = 'rgba(0,0,0,.3)'; x.shadowBlur = 8; rr(-80, -34, 160, 68, 6); x.fillStyle = '#f2a33a'; x.fill(); x.shadowBlur = 0; x.strokeStyle = '#fff'; x.lineWidth = 4; x.stroke(); x.setLineDash([4, 4]); x.beginPath(); x.moveTo(40, -30); x.lineTo(40, 30); x.stroke(); x.setLineDash([]); x.fillStyle = '#3b2717'; x.font = '19px Jua'; x.textAlign = 'left'; x.fillText('서울 → 강촌', -68, -4); x.font = '14px "Gowun Dodum"'; x.fillText('경춘선 승차권', -68, 18); x.textAlign = 'center'; x.font = '15px Jua'; x.fillText('1호', 60, 6); x.restore(); }
  if (st2.includes('since')){ x.save(); x.translate(470, 175); x.rotate(.12); x.shadowColor = 'rgba(0,0,0,.3)'; x.shadowBlur = 8; rr(-92, -24, 184, 48, 24); x.fillStyle = '#24356c'; x.fill(); x.shadowBlur = 0; x.strokeStyle = '#fff'; x.lineWidth = 4; x.stroke(); x.fillStyle = '#fff'; x.font = '20px Jua'; x.fillText('SINCE 1939 강촌역', 0, 7); x.restore(); }
  if (st2.includes('heart')){ x.save(); x.translate(470, 560); x.rotate(.2); heart(x, 0, 0, 44); outline(); x.fillStyle = '#e8455a'; x.fill(); x.fillStyle = '#fff'; x.font = '19px Jua'; x.fillText('강촌', 0, 4); x.restore(); }
  if (st2.includes('star')){ x.save(); [[150,600,26,'#ffd23f'],[118,640,16,'#ffb703'],[182,646,12,'#ffd23f']].forEach(([a, b, r, c]) => { star(x, a, b, r); x.lineWidth = 5; x.strokeStyle = '#fff'; x.lineJoin = 'round'; x.stroke(); x.fillStyle = c; x.fill(); }); x.restore(); }
  if (st2.includes('duck') && duck){ x.save(); x.translate(128, 470); x.rotate(-.15); x.beginPath(); x.arc(0, 0, 62, 0, 7); x.fillStyle = '#fff'; x.shadowColor = 'rgba(0,0,0,.3)'; x.shadowBlur = 10; x.fill(); x.shadowBlur = 0; x.beginPath(); x.arc(0, 0, 54, 0, 7); x.clip(); const s = 130 / duck.width; x.drawImage(duck, -65, -52, duck.width * s, duck.height * s); x.restore(); }
  // 추천 입사 QR (내 사원증만)
  if (who !== 'mate'){
    x.save(); x.shadowColor = 'rgba(0,0,0,.25)'; x.shadowBlur = 10; x.fillStyle = '#fff'; rr(444, 296, 132, 160, 10); x.fill(); x.shadowBlur = 0;
    drawQR(x, refUrl(), 448, 300, 124);
    x.fillStyle = '#24356c'; x.font = '17px Jua'; x.textAlign = 'center'; x.fillText('찍고 입사 지원', 510, 444); x.restore();
  }
  // 도장
  const stp = DECO.stamp.find(s => s.id === D.stamp) || DECO.stamp[0];
  x.save(); x.translate(518, by - 16); x.rotate(.25); x.strokeStyle = '#c8372d'; x.fillStyle = '#c8372d'; x.globalAlpha = .88; x.lineWidth = 4;
  if (D.frame === 'neon'){ x.strokeStyle = x.fillStyle = '#ff5d73'; x.shadowColor = '#ff5d73'; x.shadowBlur = 10; }
  x.beginPath(); x.arc(0, 0, 50, 0, 7); x.stroke(); x.lineWidth = 1.5; x.beginPath(); x.arc(0, 0, 44, 0, 7); x.stroke();
  const words = stp.id === 'basic' ? ['강촌역', '역장', '또오리'] : stp.id === 'again' ? ['또', '오리!'] : ['참 잘', '했오리'];
  x.font = '18px Jua'; words.forEach((w, i) => x.fillText(w, 0, (i - (words.length - 1) / 2) * 20 + 6)); x.restore();
  x.restore();
  // 테두리
  rr(8, 8, W - 16, H - 16, 22);
  if (D.frame === 'rank'){ const c = RANKS[who === 'mate' ? 0 : S.rank].frame; x.lineWidth = 16;
    if (c === 'holo'){ const g = x.createLinearGradient(0, 0, W, H); ['#ff9a9e','#fad0c4','#a1c4fd','#c2e9fb','#d4fc79','#fbc2eb'].forEach((c2, i, a) => g.addColorStop(i / (a.length - 1), c2)); x.strokeStyle = g; } else x.strokeStyle = c; x.stroke(); }
  else if (D.frame === 'minimal'){ x.lineWidth = 3; x.strokeStyle = '#111'; rr(14, 14, W - 28, H - 28, 18); x.stroke(); }
  else if (D.frame === 'neon'){ x.lineWidth = 6; x.strokeStyle = '#53f3e1'; x.shadowColor = '#53f3e1'; x.shadowBlur = 22; rr(14, 14, W - 28, H - 28, 20); x.stroke(); x.stroke(); x.shadowBlur = 0; }
  else if (D.frame === 'blossom'){ x.lineWidth = 16; x.strokeStyle = '#f6b6c8'; x.stroke(); }
  else if (D.frame === 'rail'){ x.lineWidth = 18; x.strokeStyle = '#6b4a2f'; x.stroke(); x.lineWidth = 2; x.strokeStyle = '#8a6a4a'; rr(17, 17, W - 34, H - 34, 16); x.stroke(); }
  else if (D.frame === 'gold'){ x.lineWidth = 14; x.strokeStyle = '#c9971c'; x.stroke(); x.lineWidth = 2; x.strokeStyle = '#f3d27a'; rr(22, 22, W - 44, H - 44, 14); x.stroke(); }
  x.restore();
}
function refPanel(){
  const qx = $('refQr').getContext('2d'); qx.clearRect(0, 0, 220, 220); drawQR(qx, refUrl(), 0, 0, 220);
  $('refName').textContent = S.me.name ? S.me.name + ' 사원' : '내';
}
function rCard(){
  setBg(S.deco.bg || T(S.cur).course[0], true);
  $('nm').value = S.me.name || '';
  const hang = $('hang');
  if (S.mate){ hang.classList.add('pair'); if (!$('idc2')) { const c = document.createElement('canvas'); c.id = 'idc2'; c.width = 600; c.height = 900; c.setAttribute('aria-label', '동기 사원증'); hang.appendChild(c); } drawCard($('idc2'), 'mate'); }
  $('toMate').style.display = S.mate ? 'none' : '';
  drawCard($('idc'), 'me');
  $('shot').innerHTML = '';
  refPanel();
}
async function makeShot(){
  await drawCard($('idc'), 'me');
  let url; try { url = $('idc').toDataURL('image/png'); } catch (e) { toast('이미지를 만들지 못했어요.'); return; }
  const t = T(S.cur);
  $('shot').innerHTML = `이미지를 길게 누르거나 오른쪽 클릭해서 저장하세요.<img src="${url}" alt="내 사원증 이미지"><button class="link" id="copyShare" style="color:#fff">공유 문구 복사</button>`;
  $('copyShare').onclick = async () => { try { await navigator.clipboard.writeText(`나 강촌역 ${t.title}(으)로 발령받았어! 담당은 ${t.place}. 너도 또오리 역장 면접 봐 봐. ${refUrl()}`); toast('공유 문구를 복사했어요.'); } catch (e) { toast('복사가 막혀 있어요. 직접 적어 주세요.'); } };
}
 
// ---------- 5. 근무 ----------
function stopCard(s, c, i){
  const done = logsOf(c).some(l => l.stop === s);
  return `<article class="stop"><img src="img/${s}.webp" alt=""><h3>${i + 1}. ${esc(STOPS[s].n)}</h3><p>${esc(STOPS[s].d)}</p>${done ? `<div class="stamp">근무<br>완료</div><p class="hand" style="margin:0 4px;font-size:18px">일지 작성 완료</p>` : `<button class="ticket small" data-log="${s}" data-c="${c}">근무일지 쓰기 <span>+300P</span></button>`}</article>`;
}
function rWork(){
  const t = T(S.cur), c = S.cur, next = t.course.find(s => !logsOf(c).some(l => l.stop === s)) || t.course[2];
  setBg(next, true);
  const cnt = t.course.filter(s => logsOf(c).some(l => l.stop === s)).length;
  const left = TYPE_KEYS.filter(k => !S.depts.includes(k));
  let h = `<div class="work-head"><div><p>${esc(S.me.name || '신입')} 님 · ${RANKS[S.rank].n} · ${fmt(S.pts)}P</p><h2>${esc(t.title)} 근무 현황</h2></div><p>근무 진행도 ${cnt} / 3</p></div>
  <div class="stops">${t.course.map((s, i) => stopCard(s, c, i)).join('')}</div>
  <div class="side-acts">${isDone(c) ? (left.length ? `<button class="ticket" id="move">부서 이동 신청 <span>남은 부서 ${left.length}곳</span></button>` : `<p class="sticky" style="transform:rotate(-2deg)">8개 부서를 모두 거쳤어요. 강촌역 만능 사원!</p>`) + `<button class="link" id="after" style="color:#fff">퇴근 후 추천 다시 보기</button>` : ''}
    ${!S.mate ? `<button class="link" id="mate2" style="color:#fff">동기와 함께 입사하기 (+200P)</button>` : ''}</div>`;
  if (S.team){ h += `<div class="work-head"><div><p>동기 ${esc(S.mate.name)} 님(${esc(T(S.mate.type).title)})과 함께</p><h2>동기 팀 코스</h2></div><p>${isDone('team') ? '팀 코스 완료' : '진행 중'}</p></div>
    <div class="stops">${S.team.map((s, i) => stopCard(s, 'team', i)).join('')}</div>`; }
  h += `<section class="logbook paper"><h3>근무일지</h3>${S.logs.length ? S.logs.slice().reverse().map(l => `<div class="entry"><figure class="polaroid"><img src="${l.photo ? esc(l.photo) : `img/t/${l.stop}.webp`}" alt=""></figure><div><p class="txt">${esc(l.text)}</p><p class="meta">${esc(STOPS[l.stop].n)} · ${esc(l.at)} · ${esc(l.loc)} ${l.demo ? '<span class="demo-tag">시연</span>' : ''}</p><p class="reply"><b>역장 또오리</b> ${esc(l.reply)}</p></div></div>`).join('') : `<p class="empty">아직 쓴 일지가 없어요. 첫 근무지에서 사진 한 장과 한 줄이면 충분해요.</p>`}</section>`;
  $('workBox').innerHTML = h;
  const m = $('move'); if (m) m.onclick = moveModal;
  const a = $('after'); if (a) a.onclick = () => afterModal(t.course[2]);
  const m2 = $('mate2'); if (m2) m2.onclick = mateModal;
}
 
// ---------- 모달 ----------
function openModal(html){ $('modalBox').innerHTML = `<button class="x" data-close aria-label="닫기">×</button>` + html; $('modal').classList.add('on'); const f = $('modalBox').querySelector('input,textarea,select,button:not(.x)'); f && f.focus(); }
function closeModal(){ $('modal').classList.remove('on'); }
 
function logModal(stop, c){
  let photo = null, loc = '위치 없이 작성';
  openModal(`<h2>근무일지</h2><p class="hand" style="font-size:21px;margin:0 0 12px">${esc(STOPS[stop].n)} · ${nowStr()}</p>
    <form id="logForm">
      <div class="field"><span class="lab">현장 사진</span><div class="row" style="margin:0;justify-content:flex-start"><label class="filebtn">사진 고르기<input type="file" id="lgPh" accept="image/*"></label>${S.demo ? `<button type="button" class="link" id="lgFill">시연: 명소 그림으로 채우기</button>` : ''}</div><img class="preview" id="lgPrev" alt="" hidden></div>
      <div class="field"><label for="lgTx">한 줄 소감</label><textarea id="lgTx" maxlength="60" placeholder="예: 생각보다 빙벽이 훨씬 컸다"></textarea></div>
      ${S.demo ? `<div class="field"><label for="lgLoc">작성 위치 (시연 모드)</label><select id="lgLoc">${Object.keys(STOPS).map(k => `<option value="${k}" ${k === stop ? 'selected' : ''}>${esc(STOPS[k].n)}</option>`).join('')}</select></div>` : `<p class="loc" id="lgLocTx">위치 확인 중…</p>`}
      <div class="row"><button type="submit" class="ticket" id="lgGo" disabled>일지 제출 <span>+300P</span></button></div>
    </form>`);
  const chk = () => { $('lgGo').disabled = !(photo && $('lgTx').value.trim()); };
  const show = src => { photo = src; const p = $('lgPrev'); p.src = src; p.hidden = false; chk(); };
  $('lgPh').onchange = async e => { const f = e.target.files[0]; if (!f) return; const d = await shrink(f); d ? show(d) : toast('사진을 읽지 못했어요.'); };
  const fl = $('lgFill'); if (fl) fl.onclick = () => show(`img/${stop}.webp`);
  $('lgTx').oninput = chk;
  if (!S.demo){
    const done = t => { loc = t; const e = $('lgLocTx'); if (e) e.textContent = t; };
    if (navigator.geolocation){ try { navigator.geolocation.getCurrentPosition(p => done(`위도 ${p.coords.latitude.toFixed(3)}, 경도 ${p.coords.longitude.toFixed(3)} 근처에서 작성`), () => done('위치를 확인하지 못했어요. 위치 없이 저장돼요.'), {timeout:6000, maximumAge:60000}); } catch (e) { done('위치를 확인하지 못했어요. 위치 없이 저장돼요.'); } }
    else done('이 기기는 위치 확인을 지원하지 않아요.');
  }
  $('logForm').onsubmit = e => {
    e.preventDefault(); if (!photo || !$('lgTx').value.trim()) return;
    const ty = c === 'team' ? S.cur : c;
    const reply = pick(PRAISE[ty]);
    const where = S.demo ? `${STOPS[$('lgLoc').value].n}에서 작성` : loc;
    S.logs.push({stop, course:c, photo, text:$('lgTx').value.trim(), loc:where, at:nowStr(), demo:S.demo, reply});
    addPts(300, `근무일지: ${STOPS[stop].n}`);
    const extra = [];
    let finished = false;
    if (isDone(c) && !S.done.includes(c)){ S.done.push(c); addPts(500, c === 'team' ? '동기 팀 코스 완료' : `코스 완료: ${T(c).title}`); extra.push('코스 완료 보너스 +500P'); finished = true; }
    extra.push(...checkPromote());
    if (checkVip()) extra.push('이달의 우수사원 1위! +1,000P, 한정 아이템 열림');
    save();
    openModal(`<h2>근무 확인</h2><div class="reward"><figure class="polaroid" style="transform:rotate(-4deg)"><img src="img/ttoori.webp" alt="역장 또오리"><p>역장 또오리</p></figure>
      <div><p class="hand" style="font-size:24px;line-height:1.3;margin:0">"${esc(reply)}"</p><p class="big-pts">+300P</p>${extra.map(x => `<p class="hand" style="font-size:20px;margin:0;color:var(--red)">${esc(x)}</p>`).join('')}</div></div>
      <div class="row" style="margin-top:22px"><button class="ticket" id="rwOk">${finished ? '퇴근 후 추천 보기' : '확인'} <span>총 ${fmt(S.pts)}P</span></button><div class="stamp pop" style="transform:rotate(-10deg)">근무<br>완료</div></div>`);
    $('rwOk').onclick = () => { if (finished) afterModal(stop); else closeModal(); render(); };
    render();
  };
}
function afterModal(stop){
  const near = Object.entries(SHOPS).filter(([, s]) => s.near.includes(stop));
  const list = (near.length ? near : Object.entries(SHOPS).slice(0, 2)).slice(0, 3);
  openModal(`<h2>퇴근 후 추천</h2><p class="hand" style="font-size:22px;margin:0">"욕봤소, 퇴근하고 여기 얼러 들러 봐요."</p>
    <div class="shoplist">${list.map(([id, s]) => { const cp = COUPONS.find(c => c.shop === id); return `<div class="shoprow"><div><b>${esc(s.n)}</b><small>${esc(s.k)} · ${esc(STOPS[stop].n)} 근처 · 가상 제휴</small></div>${cp ? `<small>${esc(cp.t)}<br>${fmt(cp.p)}P</small>` : ''}</div>`; }).join('')}</div>
    <div class="row"><button class="ticket" data-go="mall" data-close>복지몰에서 쿠폰 받기 <span>보유 ${fmt(S.pts)}P</span></button>${isDone(S.cur) && TYPE_KEYS.some(k => !S.depts.includes(k)) ? `<button class="link" id="afMove">부서 이동 신청</button>` : ''}</div>`);
  const m = $('afMove'); if (m) m.onclick = moveModal;
}
function moveModal(){
  const left = TYPE_KEYS.filter(k => !S.depts.includes(k));
  openModal(`<h2>부서 이동 신청</h2><p style="margin:0">아직 경험하지 않은 부서 중 하나를 고르세요. 새 코스와 사원증 색이 바뀌어요.</p>
    <div class="choose">${left.map(k => `<button data-k="${k}" style="background:${T(k).color};color:${T(k).ink}">${esc(T(k).title)}<small>${esc(T(k).place)}</small></button>`).join('')}</div>`);
  $('modalBox').querySelector('.choose').onclick = e => { const b = e.target.closest('button'); if (!b) return;
    S.cur = b.dataset.k; S.depts.push(S.cur); S.deco.bg = null; const up = checkPromote(); save(); closeModal(); go('order');
    toast(`${T(S.cur).title}(으)로 발령!${up.length ? ' ' + up.join(' ') : ''}`); };
}
function mateModal(){
  openModal(`<h2>동기와 함께 입사하기</h2><p style="margin:0 0 12px">옆에 있는 친구도 같은 면접을 봐요. 끝나면 두 사람 유형을 섞은 동기 팀 코스와 동기 사원증이 나오고, 보너스 200P를 받아요.</p>
    <form id="mateForm"><div class="field"><label for="mtNm">동기 이름</label><input type="text" id="mtNm" maxlength="10" autocomplete="off" placeholder="예: 김철수"></div>
    <div class="row"><button type="submit" class="ticket">동기 면접 시작 <span>8문항</span></button></div></form>`);
  $('mateForm').onsubmit = e => { e.preventDefault(); const n = $('mtNm').value.trim(); if (!n){ $('mtNm').focus(); return; } closeModal(); startIv('mate', n); };
}
 
// ---------- 6. 복지몰 ----------
const ICO = {
  duck:'<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="17" fill="#fff" stroke="#24356c" stroke-width="3"/><circle cx="20" cy="17" r="9" fill="#24356c"/><path d="M14 9l-3-5 6 3z" fill="#24356c"/><circle cx="23" cy="15" r="2" fill="#fff"/><path d="M26 19h8l-7 4z" fill="#f08a24"/></svg>',
  since:'<svg viewBox="0 0 40 40"><rect x="3" y="11" width="34" height="18" rx="3" fill="#24356c"/><text x="20" y="24" text-anchor="middle" font-size="9" font-family="sans-serif" font-weight="700" fill="#fff">1939</text></svg>',
  ticket:'<svg viewBox="0 0 40 40"><path d="M4 11h32v6a3 3 0 0 0 0 6v6H4v-6a3 3 0 0 0 0-6z" fill="#e9d9b3" stroke="#8a6a3a" stroke-width="1.5" transform="rotate(-8 20 20)"/><path d="M11 17h18M11 22h12" stroke="#8a6a3a" stroke-width="2" transform="rotate(-8 20 20)"/></svg>',
  heart:'<svg viewBox="0 0 40 40"><path d="M20 34S5 25 5 15a7.5 7.5 0 0 1 15-2 7.5 7.5 0 0 1 15 2c0 10-15 19-15 19z" fill="#e5484d"/></svg>',
  star:'<svg viewBox="0 0 40 40"><path d="M14 6l2.5 6.5L23 15l-6.5 2.5L14 24l-2.5-6.5L5 15l6.5-2.5z" fill="#f2b705"/><path d="M28 18l1.8 4.2L34 24l-4.2 1.8L28 30l-1.8-4.2L22 24l4.2-1.8z" fill="#f2b705"/><path d="M27 4l1 2.5L30.5 8 28 9l-1 2.5L26 9l-2.5-1L26 6.5z" fill="#f2b705"/></svg>'
};
function barcode(code){ let h = ''; for (const ch of code){ const n = ch.charCodeAt(0); for (let b = 0; b < 4; b++) h += `<i style="width:${(n >> b & 1) ? 4 : 2}px;margin-right:${(n >> (b + 1) & 1) ? 3 : 1}px"></i>`; } return h; }
async function drawCoupon(c){
  const d = COUPONS.find(x => x.id === c.id), sh = SHOPS[d.shop], W = 1000, H = 440;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d');
  try { await Promise.all(['44px Jua', '30px Gaegu', '20px "Gowun Dodum"'].map(f => document.fonts.load(f))); } catch (e) {}
  const [img, duck] = await Promise.all([loadImg(`img/${sh.near[0]}.webp`), loadImg('img/ttoori.webp')]);
  const rr = (X, Y, w, h, r) => { x.beginPath(); x.roundRect ? x.roundRect(X, Y, w, h, r) : x.rect(X, Y, w, h); };
  // 티켓 모양 (양옆 반원 홈)
  const ticket = () => { x.beginPath(); x.moveTo(24, 20); x.lineTo(W - 24, 20); x.quadraticCurveTo(W - 20, 20, W - 20, 24); x.lineTo(W - 20, H / 2 - 26); x.arc(W - 20, H / 2, 26, -Math.PI / 2, Math.PI / 2, true); x.lineTo(W - 20, H - 24); x.quadraticCurveTo(W - 20, H - 20, W - 24, H - 20); x.lineTo(24, H - 20); x.quadraticCurveTo(20, H - 20, 20, H - 24); x.lineTo(20, H / 2 + 26); x.arc(20, H / 2, 26, Math.PI / 2, -Math.PI / 2, true); x.lineTo(20, 24); x.quadraticCurveTo(20, 20, 24, 20); x.closePath(); };
  x.fillStyle = '#e9e1cf'; x.fillRect(0, 0, W, H);
  x.save(); x.shadowColor = 'rgba(40,30,10,.3)'; x.shadowBlur = 16; x.shadowOffsetY = 4; ticket(); x.fillStyle = '#fbf6ea'; x.fill(); x.restore();
  x.save(); ticket(); x.clip();
  // 왼쪽: 가게 근처 명소 그림
  if (img){ x.save(); x.beginPath(); x.rect(20, 0, 360, H); x.clip(); const s = Math.max(360 / img.width, H / img.height); x.drawImage(img, 20 + (360 - img.width * s) / 2, (H - img.height * s) / 2, img.width * s, img.height * s); x.restore(); }
  x.fillStyle = 'rgba(36,53,108,.82)'; x.fillRect(20, H - 120, 360, 100);
  x.fillStyle = '#fff'; x.textAlign = 'left'; x.font = '20px "Gowun Dodum"'; x.fillText('강촌역 사내 복지몰', 44, H - 82);
  x.font = '34px Jua'; x.fillText(sh.n, 44, H - 42);
  // 종이 결
  x.globalAlpha = .05; x.fillStyle = '#5b4a2a'; for (let i = 0; i < 600; i++) x.fillRect(380 + Math.random() * 600, 20 + Math.random() * 400, 2, 2); x.globalAlpha = 1;
  x.restore();
  // 절취선
  x.strokeStyle = '#b9ad94'; x.lineWidth = 3; x.setLineDash([10, 9]); x.beginPath(); x.moveTo(380, 34); x.lineTo(380, H - 34); x.stroke(); x.setLineDash([]);
  // 오른쪽: 혜택
  x.fillStyle = '#c8372d'; rr(420, 54, 128, 36, 18); x.fill(); x.fillStyle = '#fff'; x.font = '20px Jua'; x.textAlign = 'center'; x.fillText('제휴 쿠폰', 484, 80);
  x.textAlign = 'left'; x.fillStyle = '#5b5a66'; x.font = '22px "Gowun Dodum"'; x.fillText(`${sh.k} · ${sh.n}`, 566, 80);
  x.fillStyle = '#24356c'; let fs = 58; x.font = `${fs}px Jua`; while (x.measureText(d.t).width > 520 && fs > 34){ fs -= 2; x.font = `${fs}px Jua`; } x.fillText(d.t, 420, 162);
  x.fillStyle = '#2b2a33'; x.font = '22px "Gowun Dodum"'; x.fillText(`사원 ${S.me && S.me.name ? S.me.name : ''} · ${RANKS[S.rank].n}`, 420, 206);
  x.fillStyle = '#5b5a66'; x.font = '20px "Gowun Dodum"'; x.fillText(`${c.exp}까지 사용 가능`, 420, 238);
  // 바코드
  let bx = 420; x.fillStyle = '#1d1d22';
  for (const ch of c.code){ const n = ch.charCodeAt(0); for (let b = 0; b < 4; b++){ const w = (n >> b & 1) ? 6 : 3; x.fillRect(bx, 270, w, 80); bx += w + ((n >> (b + 1) & 1) ? 5 : 2); } }
  x.font = '20px "Gowun Dodum"'; x.fillStyle = '#2b2a33'; x.fillText(c.code, 420, 380);
  x.fillStyle = '#8a8478'; x.font = '15px "Gowun Dodum"'; x.fillText('가게에서 이 이미지를 보여 주세요 · 학생 프로젝트 시연용 가상 쿠폰', 420, 404);
  // 또오리 도장
  x.save(); x.translate(880, 300); x.rotate(.2); x.globalAlpha = .9; x.strokeStyle = x.fillStyle = '#c8372d'; x.lineWidth = 4; x.beginPath(); x.arc(0, 0, 58, 0, 7); x.stroke(); x.lineWidth = 1.5; x.beginPath(); x.arc(0, 0, 51, 0, 7); x.stroke();
  if (duck){ x.save(); x.beginPath(); x.arc(0, -10, 28, 0, 7); x.clip(); x.globalAlpha = .85; const s = 60 / duck.width; x.drawImage(duck, -30, -42, 60, duck.height * s); x.restore(); }
  x.textAlign = 'center'; x.font = '18px Jua'; x.fillText('또오리 역장', 0, 38); x.restore();
  return cv.toDataURL('image/png');
}
async function couponModal(i){
  const c = S.coupons[i]; if (!c) return; let url;
  try { url = await drawCoupon(c); } catch (e) { toast('이미지를 만들지 못했어요.'); return; }
  const d = COUPONS.find(x => x.id === c.id);
  openModal(`<h2>쿠폰 이미지</h2><p style="margin:0 0 10px">이미지를 길게 누르거나 오른쪽 클릭해서 저장하세요.</p><img class="cpimg" src="${url}" alt="${esc(SHOPS[d.shop].n)} ${esc(d.t)} 쿠폰 이미지"><div class="row"><a class="ticket small" href="${url}" download="강촌쿠폰_${esc(c.code)}.png">이미지 저장 <span>PNG</span></a></div>`);
}
function rMall(){
  setBg('G3', true);
  const own = id => S.owned.includes(id);
  const bgs = [...new Set([...S.depts.flatMap(k => T(k).course), ...(S.team || []), ...S.bgs])];
  const vipLock = d => d.vip && !S.awarded;
  const tag = d => own(d.id) ? '<em class="tag own">보유</em>' : vipLock(d) ? '<em class="tag vip">우수사원 한정</em>' : `<em class="tag">${fmt(d.p)}P</em>`;
  $('mallBox').innerHTML = `<div class="headnote paper"><h2>강촌역 사내 복지몰</h2><span class="rk">${RANKS[S.rank].n} ${esc(S.me.name || '')}</span><span class="pts">${fmt(S.pts)}P</span></div>
    <section class="corner paper deco-corner"><h3>사원증 꾸미기</h3><p class="sub">고르면 바로 미리보기에 적용돼요. 한 번 산 아이템은 계속 바꿔 쓸 수 있어요.</p>
      <div class="deco-wrap">
        <div class="deco-preview"><canvas id="mallCard" width="600" height="900" aria-label="꾸민 사원증 미리보기"></canvas><small>지금 내 사원증</small></div>
        <div class="deco-opts">
          <p class="deco-h">테마<span>카드 전체 분위기</span></p>
          <div class="tiles">${DECO.frame.map(f => `<button class="tile theme" data-deco="frame" data-id="${f.id}" aria-pressed="${S.deco.frame === f.id}" ${vipLock(f) ? 'disabled' : ''}><span class="sw" style="background:${f.sw[0]};--ac:${f.sw[1]}"><i></i></span><b>${esc(f.n)}</b>${tag(f)}</button>`).join('')}</div>
          <p class="deco-h">스티커<span>여러 개 붙이기 · 다시 누르면 떼기</span></p>
          <div class="tiles">${DECO.sticker.map(f => `<button class="tile stk" data-stk="${f.id}" aria-pressed="${S.deco.stickers.includes(f.id)}"><span class="ico" aria-hidden="true">${ICO[f.id] || ''}</span><b>${esc(f.n)}</b>${tag(f)}</button>`).join('')}</div>
          <p class="deco-h">역장 도장</p>
          <div class="tiles">${DECO.stamp.map(f => `<button class="tile stp" data-deco="stamp" data-id="${f.id}" aria-pressed="${S.deco.stamp === f.id}" ${vipLock(f) ? 'disabled' : ''}><b>${esc(f.n)}</b>${tag(f)}</button>`).join('')}</div>
          <p class="deco-h">배경 명소<span>경험한 코스는 무료</span></p>
          <div class="bgpick">${bgs.map(s => `<button data-bg="${s}" aria-pressed="${(S.deco.bg || T(S.cur).course[0]) === s}" title="${esc(STOPS[s].n)}"><img src="img/t/${s}.webp" alt="${esc(STOPS[s].n)}"></button>`).join('')}</div>
          <button class="tile more" id="buyBg" ${S.pts < DECO.bg.p ? 'disabled' : ''}><b>${DECO.bg.n}</b><em class="tag">${DECO.bg.p}P</em></button>
        </div>
      </div>
    </section>
  <div class="mall"><div>
    <section class="corner paper"><span class="tape" style="top:-12px;left:40px;transform:rotate(-3deg)"></span><h3>제휴 가게 쿠폰</h3><p class="sub">모두 가상 제휴 가게예요. 실제 서비스라면 강촌 상인회와 협약해 운영해요.</p>
      <div class="coupons">${COUPONS.map(c => `<div class="cp"><div class="l"><b>${esc(SHOPS[c.shop].n)}</b><small>${esc(c.t)}</small></div><button class="r" data-buy="${c.id}" ${S.pts < c.p ? 'disabled' : ''}>${fmt(c.p)}P<small>교환하기</small></button></div>`).join('')}</div>
      ${S.coupons.length ? `<h3 style="margin-top:22px;font-size:22px">내 쿠폰</h3><div class="mine">${S.coupons.map((c, i) => { const d = COUPONS.find(x => x.id === c.id); return `<div class="mycp"><b>${esc(SHOPS[d.shop].n)}</b> · ${esc(d.t)}<div class="bar">${barcode(c.code)}</div><small>${esc(c.code)} · ${esc(c.exp)}까지 · 가게에서 이 화면을 보여 주세요</small><button class="cpsave" data-cpimg="${i}">이미지로 저장</button></div>`; }).join('')}</div>` : ''}
    </section>
  </div><div>
    <section class="corner paper"><span class="tape" style="top:-12px;right:40px;transform:rotate(4deg)"></span><h3>춘천사랑상품권 교환</h3><p class="sub">정책 제안 시연: 1,000P = 1,000원, 춘천 전역에서 사용. 실제 지급은 춘천시와 연계되어야 가능해요. 근거: 구곡폭포는 이미 입장료 2,000원을 춘천사랑상품권으로 돌려줘요.</p>
      <form id="vcForm"><div class="field"><label for="vcAmt">교환할 금액</label><select id="vcAmt">${[1000,2000,3000,5000].map(a => `<option value="${a}" ${S.pts < a ? 'disabled' : ''}>${fmt(a)}P → ${fmt(a)}원</option>`).join('')}</select></div>
      <button type="submit" class="ticket small" ${S.pts < 1000 ? 'disabled' : ''}>교환 신청 <span>보유 ${fmt(S.pts)}P</span></button></form>
      ${S.vouchers.map(v => `<div class="receipt"><b>교환 신청서</b> No.${esc(v.no)}<br>${esc(v.at)} · ${fmt(v.amt)}원<br>상태: 접수(정책 제안 시연)</div>`).join('')}
    </section>
    <section class="corner paper"><h3>강촌 기부</h3><p class="sub">모은 포인트를 강촌에 돌려줘요. 기부도 우수사원 점수에 들어가요(100P당 1점).</p>
      <div class="jar">${[['river','북한강 정화 활동',300000],['bird','호사비오리 보호',200000]].map(([k, n, goal]) => { const tot = DONATE_BASE[k] + S.give[k]; return `<div class="cause ${k}"><b>${n}</b><div class="meter"><i style="width:${Math.min(100, tot / goal * 100).toFixed(1)}%"></i></div><small>모두 ${fmt(tot)}P / 목표 ${fmt(goal)}P · 내 기부 ${fmt(S.give[k])}P</small><div class="btns">${[100,500,1000].map(a => `<button class="chip" data-give="${k}" data-a="${a}" ${S.pts < a ? 'disabled' : ''}>${fmt(a)}P</button>`).join('')}</div></div>`; }).join('')}</div>
      <p class="sub" style="margin-top:10px">기부 누적액 중 다른 사원 몫은 예시 데이터예요.</p>
    </section>
  </div></div>`;
  if ($('mallCard')) drawCard($('mallCard'), 'me');
  const box = $('mallBox');
  box.onclick = e => {
    const b = e.target.closest('button'); if (!b || b.disabled) return;
    if (b.dataset.buy){ const c = COUPONS.find(x => x.id === b.dataset.buy); if (S.pts < c.p) return;
      S.pts -= c.p; S.hist.unshift({n:-c.p, why:`쿠폰: ${SHOPS[c.shop].n}`, at:nowStr()});
      const d = new Date(); d.setDate(d.getDate() + 30);
      S.coupons.unshift({id:c.id, code:'GC' + Math.random().toString(36).slice(2, 8).toUpperCase(), exp:`${d.getFullYear()}.${String(d.getMonth()+1).padStart(2,'0')}.${String(d.getDate()).padStart(2,'0')}`});
      save(); rMall(); toast('쿠폰을 받았어요. 내 쿠폰에서 바코드를 확인하세요.'); }
    else if (b.dataset.deco){ const list = DECO[b.dataset.deco], d = list.find(x => x.id === b.dataset.id);
      if (!S.owned.includes(d.id)){ if (S.pts < d.p){ toast(`${fmt(d.p - S.pts)}P가 더 필요해요.`); return; } S.pts -= d.p; S.owned.push(d.id); S.hist.unshift({n:-d.p, why:`꾸미기: ${d.n}`, at:nowStr()}); toast(`${d.n}을(를) 샀어요.`); }
      S.deco[b.dataset.deco] = d.id; save(); rMall(); }
    else if (b.dataset.cpimg !== undefined) couponModal(+b.dataset.cpimg);
    else if (b.dataset.stk){ const d = DECO.sticker.find(x => x.id === b.dataset.stk);
      if (!S.owned.includes(d.id)){ if (S.pts < d.p){ toast(`${fmt(d.p - S.pts)}P가 더 필요해요.`); return; } S.pts -= d.p; S.owned.push(d.id); S.hist.unshift({n:-d.p, why:`꾸미기: ${d.n}`, at:nowStr()}); toast(`${d.n}을(를) 붙였어요.`); }
      else toast(S.deco.stickers.includes(d.id) ? `${d.n}을(를) 뗐어요.` : `${d.n}을(를) 붙였어요.`);
      const i = S.deco.stickers.indexOf(d.id); if (i < 0 || !S.owned.includes(d.id)) { if (i < 0) S.deco.stickers.push(d.id); } else S.deco.stickers.splice(i, 1);
      save(); rMall(); }
    else if (b.dataset.bg){ S.deco.bg = b.dataset.bg; save(); rMall(); toast('사원증 배경을 바꿨어요.'); }
    else if (b.id === 'buyBg') bgModal();
    else if (b.dataset.give){ const a = +b.dataset.a; if (S.pts < a) return; S.pts -= a; S.give[b.dataset.give] += a; S.hist.unshift({n:-a, why:`기부: ${b.dataset.give === 'river' ? '북한강 정화' : '호사비오리 보호'}`, at:nowStr()});
      const vip = checkVip(); save(); rMall(); toast(vip ? '기부 고마워요! 이달의 우수사원 1위가 됐어요. +1,000P' : '기부 고마워요. 강촌이 조금 더 깨끗해져요.'); }
  };
  $('vcForm').onsubmit = e => { e.preventDefault(); const a = +$('vcAmt').value; if (S.pts < a){ toast('포인트가 모자라요.'); return; }
    S.pts -= a; S.hist.unshift({n:-a, why:'춘천사랑상품권 교환 신청', at:nowStr()}); S.vouchers.unshift({no:String(Date.now()).slice(-6), at:nowStr(), amt:a}); save(); rMall(); toast('교환 신청서를 접수했어요(정책 제안 시연).'); };
}
function bgModal(){
  const have = new Set([...S.depts.flatMap(k => T(k).course), ...(S.team || []), ...S.bgs]);
  const rest = Object.keys(STOPS).filter(s => !have.has(s));
  openModal(`<h2>다른 명소 배경</h2><p style="margin:0">${DECO.bg.p}P로 한 곳을 골라 사원증 배경으로 쓸 수 있어요.</p><div class="bgpick">${rest.map(s => `<button data-s="${s}" title="${esc(STOPS[s].n)}"><img src="img/t/${s}.webp" alt="${esc(STOPS[s].n)}"></button>`).join('')}</div>`);
  $('modalBox').querySelector('.bgpick').onclick = e => { const b = e.target.closest('button'); if (!b || S.pts < DECO.bg.p) return;
    S.pts -= DECO.bg.p; S.bgs.push(b.dataset.s); S.deco.bg = b.dataset.s; S.hist.unshift({n:-DECO.bg.p, why:`배경: ${STOPS[b.dataset.s].n}`, at:nowStr()}); save(); closeModal(); rMall(); toast('새 배경을 사원증에 적용했어요.'); };
}
 
// ---------- 7. 우수사원 ----------
function rRank(){
  setBg('E1', true);
  const vip = checkVip(); if (vip){ save(); toast('이달의 우수사원 1위! +1,000P, 복지몰 한정 아이템이 열렸어요.'); }
  const rows = ranking(), mi = rows.findIndex(r => r.me);
  $('rankBox').innerHTML = `<section class="rank-board paper"><span class="pin"></span><h2>이달의 우수사원</h2><p class="sub">점수 = 근무일지 × 10 + 완료 코스 × 30 + 기부 포인트 ÷ 100 · 다른 사원은 예시 데이터</p>
    ${rows.map((r, i) => `<div class="rk-row ${r.me ? 'me' : ''}"><span class="no">${i + 1}</span><span class="badge" style="background:${T(r.t).color};color:${T(r.t).ink}">${T(r.t).mark}</span><span class="nm">${esc(r.n)}${r.me ? ' (나)' : ''}<small>${esc(T(r.t).title)} · 근무일지 ${r.logs}개</small></span><span class="sc">${r.score}점</span></div>`).join('')}
    <p class="gap-note">${mi === 0 ? '축하해요! 이번 달 1위예요. 사원증에 우수 배지가 붙고, 복지몰 한정 아이템이 열렸어요.' : `1위까지 ${rows[0].score - rows[mi].score + 1}점 남았어요. 근무일지 1장은 10점, 코스 완료는 30점이에요.`}</p>
    <p class="sub" style="margin:6px 0 0">1위 혜택: 우수사원 배지, 보너스 1,000P, 금색 테두리와 '참 잘했오리' 도장 구매 자격</p></section>`;
}
 
// ---------- 8. 내 정보 ----------
function rInfo(){
  setBg('H2', true);
  $('infoBox').innerHTML = `<div class="info">
    <section class="corner paper"><h3>${esc(S.me.name || '이름 미입력')} 님</h3><p class="sub">사번 ${esc(S.me.no)} · 입사일 ${esc(S.me.date)} · 현재 ${esc(T(S.cur).title)}</p>
      <p class="hand" style="font-size:20px;margin:0">직급</p>
      <div class="ladder">${RANKS.map((r, i) => `<div class="step ${i === S.rank ? 'now' : i < S.rank ? 'past' : ''}">${r.n}<small>${r.need}</small></div>`).slice().reverse().join('')}</div>
      <p class="hand" style="font-size:20px;margin:12px 0 0">경험한 부서 ${S.depts.length} / 8</p>
      <div class="depts">${S.depts.map(k => `<span class="tag" style="background:${T(k).color};color:${T(k).ink}">${esc(T(k).title)}${S.done.includes(k) ? ' · 완료' : ''}</span>`).join('')}</div>
      <p class="sub" style="margin-top:12px">근무일지 ${S.logs.length}장 · 쿠폰 ${S.coupons.length}장 · 기부 ${fmt(giveTotal())}P${S.mate ? ` · 동기 ${esc(S.mate.name)}` : ''}</p>
      <div class="row"><button class="link" id="reset">처음부터 다시 하기</button></div>
    </section>
    <section class="corner paper"><h3>포인트 내역</h3><p class="big-pts" style="margin:0 0 8px">${fmt(S.pts)}P</p>
      <ul class="hist">${S.hist.map(h => `<li><span>${esc(h.why)}<small>${esc(h.at)}</small></span><b class="${h.n < 0 ? 'minus' : ''}">${h.n > 0 ? '+' : ''}${fmt(h.n)}P</b></li>`).join('')}</ul>
    </section></div>`;
  let armed = false;
  $('reset').onclick = e => { if (!armed){ armed = true; e.target.textContent = '정말 지울까요? 한 번 더 누르면 모든 기록이 지워져요'; return; }
    S = fresh(); try { localStorage.removeItem(KEY); } catch (x) {} const c2 = $('idc2'); c2 && c2.remove(); $('hang').classList.remove('pair'); go('home'); toast('처음 상태로 돌아갔어요.'); };
}
 
// ---------- 이벤트 ----------
document.addEventListener('click', e => {
  const g = e.target.closest('[data-go]'); if (g){ if (g.hasAttribute('data-close')) closeModal(); go(g.dataset.go); return; }
  if (e.target.closest('[data-close]') || e.target === $('modal')) { closeModal(); return; }
  const l = e.target.closest('[data-log]'); if (l){ logModal(l.dataset.log, l.dataset.c); return; }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('modal').classList.contains('on')) closeModal(); });
$('drawer').onclick = e => { const b = e.target.closest('button'); if (b) go(b.dataset.v); };
$('demo').onclick = () => { S.demo = !S.demo; save(); render(); toast(S.demo ? '시연 모드 켜짐: 위치를 명소에서 고르고, 명소 그림을 사진으로 쓸 수 있어요.' : '시연 모드 꺼짐'); };
let tm;
$('nm').oninput = e => { S.me.name = e.target.value.slice(0, 10); save(); clearTimeout(tm); tm = setTimeout(() => { drawCard($('idc'), 'me'); refPanel(); }, 150); };
$('ph').onchange = async e => { const f = e.target.files[0]; if (!f) return; const d = await shrink(f, 360); if (!d){ toast('사진을 읽지 못했어요.'); return; } S.me.photo = d; save(); drawCard($('idc'), 'me'); };
$('phClear').onclick = () => { S.me.photo = null; $('ph').value = ''; save(); drawCard($('idc'), 'me'); };
$('refCopy').onclick = async () => { try { await navigator.clipboard.writeText(refUrl()); toast('추천 링크를 복사했어요.'); } catch (e) { toast(refUrl()); } };
$('cardForm').onsubmit = e => { e.preventDefault(); makeShot(); };
$('toWork').onclick = () => go('work');
$('toMate').onclick = mateModal;
 
// ---------- 시작 ----------
load();
{ const q = new URLSearchParams(location.search), f = q.get('from'); if (f && !S.me){ S.ref = f.trim().slice(0, 10) || null; save(); } if (q.get('demo') === '1'){ S.demo = true; save(); } }
if (!S.me && !['home','iv','order'].includes(S.v)) S.v = 'home';
if (S.v === 'iv' && !S.iv) S.v = S.me ? 'work' : 'home';
render();
}
 
