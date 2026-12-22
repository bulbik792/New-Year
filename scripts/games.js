window.addEventListener('load', function() {
    const viewGames = document.getElementById('view-games');
    if (!viewGames) return;

    viewGames.innerHTML = '';

    const tabsDiv = document.createElement('div');
    tabsDiv.className = 'sub-tabs';
    tabsDiv.innerHTML =
        '<button class="sub-tab active" id="g-tab-1">🛷 Подарки</button>' +
        '<button class="sub-tab" id="g-tab-2">⭐ Огоньки</button>' +
        '<button class="sub-tab" id="g-tab-3">🧠 Найди пару</button>';
    viewGames.appendChild(tabsDiv);

    const p1 = document.createElement('div');
    p1.id = 'g-panel-1';
    p1.innerHTML =
        '<div class="game-stats"><span>Счёт: <strong id="g1-score">0</strong> (Рекорд: <strong id="g1-best">0</strong>)</span><span>Жизни: <strong id="g1-lives">❤️❤️❤️</strong></span></div>' +
        '<div id="g1-wrap" style="position:relative; width:100%; height:240px; margin-bottom:10px;">' +
            '<div id="g1-over" style="display:none; position:absolute; top:0; left:0; width:100%; height:100%; background:rgba(15,23,42,0.92); border-radius:14px; flex-direction:column; justify-content:center; align-items:center; z-index:50; color:#fff;">' +
                '<h3 style="color:#ffd700; font-size:1.5rem; margin-bottom:8px;">Игра окончена!</h3>' +
                '<p style="font-size:1.2rem;">Ваш счёт: <strong id="g1-final" style="color:#4ade80;">0</strong></p>' +
            '</div>' +
            '<canvas id="g1-canvas" width="520" height="240" style="width:100%; height:100%; background:#0f172a; border-radius:14px; display:block; cursor:ew-resize;"></canvas>' +
        '</div>' +
        '<p class="game-desc">Ловите 🎁 и 🍊, избегайте сосулек 🧊!</p>' +
        '<button class="btn btn-wish" id="g1-start">▶ Начать игру</button>';
    viewGames.appendChild(p1);

    const p2 = document.createElement('div');
    p2.id = 'g-panel-2';
    p2.style.display = 'none';
    p2.innerHTML =
        '<div class="game-stats"><span>Очки: <strong id="g2-score">0</strong> (Рекорд: <strong id="g2-best">0</strong>)</span><span>Время: <strong id="g2-time">15</strong> сек</span></div>' +
        '<div id="g2-arena" style="position:relative; width:100%; height:240px; background:#090d16; border-radius:14px; border:1px solid rgba(255,215,0,0.3); margin-bottom:10px; overflow:hidden; display:block;"></div>' +
        '<button class="btn btn-firework" id="g2-start">▶ Старт (15 сек)</button>';
    viewGames.appendChild(p2);

    const p3 = document.createElement('div');
    p3.id = 'g-panel-3';
    p3.style.display = 'none';
    p3.innerHTML =
        '<div class="game-stats"><span>Ходов: <strong id="g3-moves">0</strong></span><span>Рекорд: <strong id="g3-best">—</strong></span></div>' +
        '<div id="g3-grid" style="display:grid; grid-template-columns:repeat(4, 1fr); gap:8px; width:100%; height:240px; padding:10px; background:#0f172a; border-radius:14px; border:1px solid rgba(255,215,0,0.25); margin-bottom:10px; box-sizing:border-box;"></div>' +
        '<button class="btn btn-theme" id="g3-start">🔄 Перемешать заново</button>';
    viewGames.appendChild(p3);

    let g1Run = false, g2Timer = null;
    window.stopAllGames = function() { g1Run = false; clearInterval(g2Timer); };
        window.resetGameBests = function() {
        best1 = 0;
        best2 = 0;
        best3 = 0;
        if (document.getElementById('g1-best')) document.getElementById('g1-best').textContent = '0';
        if (document.getElementById('g2-best')) document.getElementById('g2-best').textContent = '0';
        if (document.getElementById('g3-best')) document.getElementById('g3-best').textContent = '—';
    };


    const subTabs = new Array(
        { b: document.getElementById('g-tab-1'), p: p1 },
        { b: document.getElementById('g-tab-2'), p: p2 },
        { b: document.getElementById('g-tab-3'), p: p3 }
    );
    subTabs.forEach(function(item) {
        item.b.onclick = function() {
            subTabs.forEach(function(x) { x.b.classList.remove('active'); x.p.style.display = 'none'; });
            item.b.classList.add('active'); item.p.style.display = 'block';
            window.stopAllGames();
        };
    });

    const savedSc = typeof AppStorage !== 'undefined' ? AppStorage.loadScores() : { c: 0, k: 0, m: 0 };
    let best1 = savedSc.c, best2 = savedSc.k, best3 = savedSc.m;
    document.getElementById('g1-best').textContent = String(best1);
    document.getElementById('g2-best').textContent = String(best2);
    if (best3 > 0) document.getElementById('g3-best').textContent = best3 + ' ход.';

    // Игра 1
    const cv = document.getElementById('g1-canvas');
    const cx = cv.getContext('2d');
    let sc1 = 0, lv1 = 3, sx = 230, arr = new Array(), tk = 0;
    const ic = '🎁,🍊,❄️,🧊'.split(',');

    cv.onmousemove = function(e) {
        const r = cv.getBoundingClientRect();
        sx = Math.max(0, Math.min(cv.width - 60, (e.clientX - r.left) * (cv.width / r.width) - 30));
    };

    function loop1() {
        if (!g1Run) return;
        cx.clearRect(0, 0, cv.width, cv.height);
        cx.font = '36px serif'; cx.fillText('🛷', sx + 10, cv.height - 12);
        if (++tk % 32 === 0) arr.push({ x: Math.random() * (cv.width - 40) + 10, y: -20, v: 3, t: ic.at(Math.floor(Math.random() * 4)) });

        for (let i = arr.length - 1; i >= 0; i--) {
            const it = arr.at(i);
            it.y += it.v;
            cx.font = '26px serif'; cx.fillText(it.t, it.x, it.y);
            if (it.y > cv.height - 46 && it.x > sx - 15 && it.x < sx + 55) {
                if (it.t === '🧊') lv1--; else sc1++;
                document.getElementById('g1-score').textContent = String(sc1);
                document.getElementById('g1-lives').textContent = lv1 > 0 ? '❤️'.repeat(lv1) : '💔';
                arr.splice(i, 1);
                if (lv1 <= 0) {
                    g1Run = false;
                    if (sc1 > best1) {
                        best1 = sc1;
                        document.getElementById('g1-best').textContent = String(best1);
                        if (typeof AppStorage !== 'undefined') AppStorage.saveScores(best1, best2, best3);
                    }
                    document.getElementById('g1-final').textContent = String(sc1);
                    document.getElementById('g1-over').style.display = 'flex';
                    return;
                }
            } else if (it.y > cv.height + 20) arr.splice(i, 1);
        }
        requestAnimationFrame(loop1);
    }

    document.getElementById('g1-start').onclick = function() {
        document.getElementById('g1-over').style.display = 'none';
        sc1 = 0; lv1 = 3; arr = new Array(); tk = 0; g1Run = true;
        document.getElementById('g1-score').textContent = '0';
        document.getElementById('g1-lives').textContent = '❤️❤️❤️';
        loop1();
    };

    // Игра 2
    const ar = document.getElementById('g2-arena');
    const st = '⭐,🌟,🎄,🔔,🎁'.split(',');
    let sc2 = 0, tm2 = 15, lastX = 0, lastY = 0;

    const starEl = document.createElement('div');
    starEl.style.cssText = 'position:absolute; font-size:40px; line-height:1; cursor:pointer; user-select:none; display:none; z-index:10;';
    const infoEl = document.createElement('div');
    infoEl.style.cssText = 'color:#94a3b8; padding-top:100px; text-align:center;';
    infoEl.textContent = 'Нажмите «Старт» и кликайте по звёздочкам!';
    ar.appendChild(infoEl); ar.appendChild(starEl);

    function moveStar() {
        const W = ar.offsetWidth > 100 ? ar.offsetWidth : 440;
        const H = ar.offsetHeight > 100 ? ar.offsetHeight : 240;
        let rx = 0, ry = 0;
        for (let i = 0; i < 15; i++) {
            rx = Math.floor(Math.random() * (W - 60)) + 15;
            ry = Math.floor(Math.random() * (H - 60)) + 15;
            if (Math.abs(rx - lastX) > 70 || Math.abs(ry - lastY) > 70) break;
        }
        lastX = rx; lastY = ry;
        starEl.textContent = st.at(Math.floor(Math.random() * st.length));
        starEl.style.left = rx + 'px'; starEl.style.top = ry + 'px'; starEl.style.display = 'block';
    }

    starEl.onmousedown = function(e) {
        e.preventDefault(); e.stopPropagation();
        if (tm2 <= 0) return;
        sc2++; moveStar();
        document.getElementById('g2-score').textContent = String(sc2);
        if (sc2 > best2) {
            best2 = sc2;
            document.getElementById('g2-best').textContent = String(best2);
            if (typeof AppStorage !== 'undefined') AppStorage.saveScores(best1, best2, best3);
        }
    };

    document.getElementById('g2-start').onclick = function() {
        clearInterval(g2Timer);
        sc2 = 0; tm2 = 15;
        document.getElementById('g2-score').textContent = '0';
        document.getElementById('g2-time').textContent = '15';
        infoEl.style.display = 'none'; moveStar();

        g2Timer = setInterval(function() {
            tm2--;
            document.getElementById('g2-time').textContent = String(tm2);
            if (tm2 <= 0) {
                clearInterval(g2Timer);
                starEl.style.display = 'none';
                infoEl.style.cssText = 'color:#ffd700; font-size:1.25rem; font-weight:bold; padding-top:100px; text-align:center;';
                infoEl.textContent = '🎉 Время вышло! Огоньков зажжено: ' + sc2;
                infoEl.style.display = 'block';
            }
        }, 1000);
    };

    // Игра 3
    const memGrid = document.getElementById('g3-grid');
    const memPairs = '🎄,⛄,🦌,🔔,🍊,🍪,🎄,⛄,🦌,🔔,🍊,🍪'.split(',');
    let flipped = new Array(), matchedCount = 0, movesCount = 0, lockBoard = false;

    function initMemoryGame() {
        memGrid.textContent = '';
        flipped = new Array(); matchedCount = 0; movesCount = 0; lockBoard = false;
        document.getElementById('g3-moves').textContent = '0';

        const deck = memPairs.slice().sort(function() { return Math.random() - 0.5; });
        deck.forEach(function(emoji) {
            const card = document.createElement('button');
            card.type = 'button'; card.dataset.val = emoji; card.textContent = '🎁';
            card.style.cssText = 'background:rgba(30,41,59,0.9); border:1px solid rgba(255,255,255,0.18); border-radius:10px; font-size:28px; cursor:pointer; display:flex; justify-content:center; align-items:center; user-select:none;';

            card.onclick = function() {
if (lockBoard || card.dataset.done === '1' || flipped.includes(card)) return;
card.textContent = emoji; card.style.background = 'rgba(56, 189, 248, 0.25)';
flipped.push(card);
if (flipped.length === 2) {
movesCount++;
document.getElementById('g3-moves').textContent = String(movesCount);
const c1 = flipped.at(0), c2 = flipped.at(1);
if (c1.dataset.val === c2.dataset.val) {
c1.dataset.done = '1'; c2.dataset.done = '1';
c1.style.background = 'rgba(255, 215, 0, 0.25)'; c2.style.background = 'rgba(255, 215, 0, 0.25)';
c1.style.borderColor = '#ffd700'; c2.style.borderColor = '#ffd700';
flipped = new Array(); matchedCount += 2;
if (matchedCount === 12) {
if (best3 === 0 || movesCount < best3) {
best3 = movesCount;
document.getElementById('g3-best').textContent = best3 + ' ход.';
if (typeof AppStorage !== 'undefined') AppStorage.saveScores(best1, best2, best3);
}
setTimeout(function() {
memGrid.innerHTML = '🎉 Победа за ' + movesCount + ' ходов!';
}, 350);
}
} else {
lockBoard = true;
setTimeout(function() {
c1.textContent = '🎁'; c2.textContent = '🎁';
c1.style.background = 'rgba(30,41,59,0.9)'; c2.style.background = 'rgba(30,41,59,0.9)';
flipped = new Array(); lockBoard = false;
}, 550);
}
}
};
memGrid.appendChild(card);
});
}
document.getElementById('g3-start').onclick = initMemoryGame;
initMemoryGame();
});