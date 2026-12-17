// 0. 이 파일의 JS는 숫자만 계산해서 넘긴다. 색 · 모양 · 움직임은 모두 CSS가 한다.
const poster = document.querySelector('.poster');
const $$ = sel => document.querySelectorAll(sel);

// 1. 화면의 빛 R G B(0~255) → oklch [L 0~1, C, h]. OKLab 공식(Björn Ottosson)을 그대로 옮겼다
function toOklch(r, g, b) {
  const [R, G, B] = [r, g, b].map(x => (x /= 255) <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4);
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
  const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  const a = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s;
  const z = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s;
  return [0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s, Math.hypot(a, z), (Math.atan2(z, a) * 180 / Math.PI + 360) % 360];
}

// 2. 인쇄 색역(FOGRA39 코팅지)의 근사 모형
//    여섯 잉크 조합(R Y G C B M)의 가장 진한 점 [색상 h, 명도 L, 채도 C]. 그 사이는 직선으로 잇는다
const CUSP = [[26.6, .562, .215], [102.3, .897, .196], [158.9, .548, .189],
              [222.1, .607, .209], [280.4, .362, .132], [357.4, .577, .232]];
const PAPER = .957, BLACK = .25;          // 종이 흰색과 먹의 명도
function cusp(h) {                       // 색상 h에서 잉크가 가장 진한 점 [L, C]
  const t = [[CUSP[5][0] - 360, ...CUSP[5].slice(1)], ...CUSP, [CUSP[0][0] + 360, ...CUSP[0].slice(1)]];
  const i = t.findIndex(p => p[0] >= h), a = t[i - 1], b = t[i], k = (h - a[0]) / (b[0] - a[0]);
  return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
}
function toInk(l, c, h) {                // 화면 색 → 종이에 찍히는 가장 가까운 색 [L, C]
  const [L0, C0] = cusp(h), E = l > L0 ? PAPER : BLACK;   // 위쪽 변은 종이, 아래쪽 변은 먹으로
  const t = Math.max(0, (c * (L0 - E) - C0 * (l - E)) / (c * (L0 - E) + C0 * (L0 - l)));
  return [l + t * (L0 - l), c * (1 - t)];                 // 색역 밖이면 진한 점 쪽으로 끌어당긴다
}

// 3. 종이 위의 색 → 네 판의 잉크 양 0~1. 브라우저에게 RGB로 바꿔 달라고 한 뒤, 가장 단순한 공식으로
const pen = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
function plates(l, c, h) {
  pen.fillStyle = `oklch(${l} ${c} ${h})`;
  pen.fillRect(0, 0, 1, 1);
  const rgb = [...pen.getImageData(0, 0, 1, 1).data].slice(0, 3).map(x => x / 255);
  const k = 1 - Math.max(...rgb);
  return [...rgb.map(x => k < 1 ? (1 - x - k) / (1 - k) : 0), k];   // C M Y K
}

// 4. 칠하기: 지금 색(v)을 계산해서 CSS 변수와 글자들에 넘긴다
const START = { r: 0, g: 255, b: 0 };     // 처음 색 #00FF00
const v = { ...START };                   // 지금 색
let now = {};                             // 지금 색의 oklch와 ΔE (기록할 때 쓴다)
function paint() {
  const [l, c, h] = toOklch(v.r, v.g, v.b), [pl, pc] = toInk(l, c, h), de = Math.hypot(l - pl, c - pc) * 100;
  now = { ...v, l, c, h, de: Math.round(de) };
  poster.style.cssText = `--l:${l}; --c:${c}; --h:${h}; --pl:${pl}; --pc:${pc}`;
  poster.dataset.gamut = de < 0.5 ? 'in' : 'out';                 // 종이에 찍히는 색인가
  $$('.num').forEach(n => { n.textContent = v[n.dataset.k]; n.setAttribute('aria-valuenow', v[n.dataset.k]); });
  $$('.v-de').forEach(o => o.value = now.de);
  document.querySelector('.v-code').value = `rgb(${v.r} ${v.g} ${v.b})`;
  const ink = plates(pl, pc, h);
  $$('.v-ink').forEach(o => o.value = Math.round(ink[o.dataset.i] * 100));   // 퍼센트
  document.getElementById('job-idle').checked = true;             // 색을 바꾸면 경고창이 처음부터 다시 뜬다
  queue();
}

// 5. 숫자 끌기: 1px = 한 칸. 키보드는 ←→(↑↓), Shift를 누르면 10칸씩
function nudge(k, steps) {
  awake();
  v[k] = Math.min(Math.max(v[k] + steps, 0), 255);
  paint();
}
$$('.num').forEach(n => {
  let x0 = null;                          // 누른 곳의 x. 떼면 null
  n.addEventListener('pointerdown', e => { x0 = e.clientX; n.setPointerCapture(e.pointerId); });
  n.addEventListener('pointermove', e => {
    if (x0 === null) return;
    nudge(n.dataset.k, Math.round(e.clientX - x0) * (e.shiftKey ? 10 : 1));
    x0 = e.clientX;
  });
  n.addEventListener('pointerup', () => x0 = null);
  n.addEventListener('keydown', e => {
    const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
    if (d) { e.preventDefault(); nudge(n.dataset.k, d * (e.shiftKey ? 10 : 1)); }
  });
});

// 6. 전시장: 누군가 만지면 안내를 숨기고(data-touched), 1분 동안 아무도 안 만지면 처음 색 · 처음 화면으로
let idle;
function awake() {
  poster.dataset.touched = '';
  clearTimeout(idle);
  idle = setTimeout(() => { Object.assign(v, START); paint(); delete poster.dataset.touched; }, 60000);
}

// 7. 관람객 기록: 인쇄하거나 화면에 둘 때마다 한 줄씩 남겨 대기열 위에 쌓는다
//    이 브라우저에 저장한다. 주소 끝에 ?reset 을 붙이면 비운다
const KEY = 'print-anyway-log-rgb';
const store = (() => { try { return localStorage; } catch { return null; } })();   // 저장이 막힌 곳에서는 이번 방문만 기억
if (location.search.includes('reset')) store?.removeItem(KEY);
const log = JSON.parse(store?.getItem(KEY) || '[]');
const pad = n => String(n).padStart(4, '0');
let drawn = '';                           // 지금 그려 둔 기록 줄들
function queue() {
  const busy = poster.matches(':has(#job-cancel:checked, #job-print:checked)');   // 인쇄 · 취소한 뒤면 마지막 기록이 곧 지금 줄
  const past = log.slice(0, busy ? -1 : log.length).slice(-3);
  const rows = past.map(j => `<tr><td>${pad(j.n)}</td><td><i class="q-chip" style="--l:${j.l};--c:${j.c};--h:${j.h}"></i>`
    + `rgb(${j.r} ${j.g} ${j.b})</td><td>${j.de}</td>`
    + `<td>${j.job === 'cancel' ? '■ 보류' : j.de ? '▶ 그래도 인쇄' : '▶ 출력 완료'}</td></tr>`);
  while (rows.length < 3) rows.unshift('<tr class="empty"><td>····</td><td>—</td><td></td><td>비어 있음</td></tr>');
  if (rows.join('') !== drawn) {          // 바뀔 때만 다시 그린다(숫자를 끄는 동안 깜빡이지 않게)
    $$('.queue tbody tr:not(.me)').forEach(r => r.remove());
    document.querySelector('.queue .me').insertAdjacentHTML('beforebegin', drawn = rows.join(''));
  }
  document.querySelector('.v-job').value = pad((log.at(-1)?.n ?? 800) + (busy ? 0 : 1));
  document.querySelector('.v-total').value = log.filter(j => j.job === 'print').length;
  document.querySelector('.v-anyway').value = log.filter(j => j.job === 'print' && j.de).length;
  document.querySelector('.v-cancel').value = log.filter(j => j.job === 'cancel').length;
}
$$('.state').forEach(r => r.addEventListener('change', () => {   // 라디오가 바뀔 때(= 단추를 누를 때)
  awake();
  if (r.id === 'job-cancel' || r.id === 'job-print') {           // '인쇄'가 거절된 것은 기록하지 않는다
    log.push({ n: (log.at(-1)?.n ?? 800) + 1, ...now, job: r.id.slice(4) });
    store?.setItem(KEY, JSON.stringify(log.slice(-200)));
  }
  queue();
}));

// 8. 맞춰찍기 커서: 포인터 위치만 CSS 변수로 넘긴다
addEventListener('pointermove', e => {
  document.documentElement.style.setProperty('--x', e.clientX + 'px');
  document.documentElement.style.setProperty('--y', e.clientY + 'px');
});

// 9. 오늘 날짜: 페이지를 연 날을 머리띠 · 인쇄된 교정지 · 종이 도장에 찍는다 (2026 · 12 · 17, 도장은 26 · 12 · 17)
const day = new Date(), ymd = [day.getFullYear(), day.getMonth() + 1, day.getDate()].map(n => String(n).padStart(2, '0'));
$$('.today').forEach(t => {
  t.textContent = (t.hasAttribute('data-short') ? [ymd[0].slice(2), ...ymd.slice(1)] : ymd).join(' · ');
  t.dateTime = ymd.join('-');
});

paint();                                  // 처음 색으로 시작
