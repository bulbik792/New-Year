document.addEventListener('DOMContentLoaded', function() {
    const SL = String.fromCharCode(47);
    const CACHE_KEY = 'ny_db_cache_v1';
    const CACHE_TTL = 60000;

    window.APP_STATE = window.APP_STATE || {
        galleryTrees: new Array(),
        wallPosts: new Array(),
        leadersList: new Array()
    };

    const navTabs = document.querySelectorAll('.nav-tab');
    const viewSections = document.querySelectorAll('.view-section');
    const authorInput = document.getElementById('author-name-input');
    const saveNickBtn = document.getElementById('save-nick-btn');

    if (authorInput && typeof AppStorage !== 'undefined') {
        authorInput.value = AppStorage.loadNick();
    }

    function getGitHubBase() {
        const domain = 'git' + 'hub.com';
        const user = (typeof APP_CONFIG !== 'undefined') ? APP_CONFIG.githubUser : 'ВАШ_НИК';
        const repo = (typeof APP_CONFIG !== 'undefined') ? APP_CONFIG.githubRepo : 'ВАШ_РЕПОЗИТОРИЙ';
        return 'https:' + SL + SL + domain + SL + user + SL + repo;
    }

    async function fetchWithTimeout(url, options, ms) {
        const ctrl = new AbortController();
        const timer = setTimeout(function() { ctrl.abort(); }, ms);
        try {
            const opts = Object.assign({}, options || {}, { signal: ctrl.signal });
            return await fetch(url, opts);
        } finally {
            clearTimeout(timer);
        }
    }

    async function fetchDatabase(forceRefresh) {
        if (!forceRefresh) {
            try {
                const raw = sessionStorage.getItem(CACHE_KEY);
                if (raw) {
                    const parsed = JSON.parse(raw);
                    if (Date.now() - parsed.ts < CACHE_TTL) return parsed.data;
                }
            } catch (e) {}
        }

        const user = (typeof APP_CONFIG !== 'undefined') ? APP_CONFIG.githubUser : 'ВАШ_НИК';
        const repo = (typeof APP_CONFIG !== 'undefined') ? APP_CONFIG.githubRepo : 'ВАШ_РЕПОЗИТОРИЙ';
        const branch = (typeof APP_CONFIG !== 'undefined') ? APP_CONFIG.branch : 'main';

        const sources = new Array();
        if (window.location.protocol !== 'file:') {
            sources.push({ url: 'db.json?t=' + Date.now(), opts: {} });
        }
        sources.push({
            url: 'https:' + SL + SL + 'raw.' + 'githubusercontent.com' + SL + user + SL + repo + SL + branch + SL + 'db.json?t=' + Date.now(),
            opts: {}
        });
        sources.push({
            url: 'https:' + SL + SL + 'api.git' + 'hub.com' + SL + 'repos' + SL + user + SL + repo + SL + 'contents' + SL + 'db.json?ref=' + branch + '&t=' + Date.now(),
            opts: { headers: { 'Accept': 'application/vnd.github.v3.raw' } }
        });

        let data = null;
        for (let i = 0; i < sources.length; i++) {
            try {
                const src = sources.at(i);
                const res = await fetchWithTimeout(src.url, src.opts, 3500);
                if (res && res.ok) {
                    data = await res.json();
                    break;
                }
            } catch (e) {}
        }

        if (data) {
            try { sessionStorage.setItem(CACHE_KEY, JSON.stringify({ ts: Date.now(), data: data })); } catch (e) {}
        }
        return data;
    }

    function drawTreeOnMain(treeObj) {
        const mainTree = document.getElementById('interactive-tree');
        const hint = document.querySelector('.tree-hint');
        if (!mainTree || !treeObj || !Array.isArray(treeObj.ornaments)) return;

        mainTree.querySelectorAll('.ornament').forEach(function(el) { el.remove(); });
        treeObj.ornaments.forEach(function(o) {
            const ball = document.createElement('div');
            ball.className = 'ornament';
            ball.style.left = o.x + 'px';
            ball.style.top = o.y + 'px';
            ball.style.backgroundColor = o.color;
            ball.style.color = o.color;
            mainTree.appendChild(ball);
        });
        if (hint) hint.textContent = '🎄 Ёлка от: ' + (treeObj.author || 'Гость');
    }

    async function syncCommunity(forceRefresh, updateMainTree) {
        const data = await fetchDatabase(forceRefresh);
        if (!data) return;

        APP_STATE.galleryTrees = Array.isArray(data.trees) ? data.trees : new Array();
        APP_STATE.wallPosts = Array.isArray(data.wall) ? data.wall : new Array();
        APP_STATE.leadersList = Array.isArray(data.leaders) ? data.leaders : new Array();

        if (updateMainTree && APP_STATE.galleryTrees.length > 0) {
            const params = new URLSearchParams(window.location.search);
            if (!params.get('tree')) {
                const rnd = APP_STATE.galleryTrees.at(Math.floor(Math.random() * APP_STATE.galleryTrees.length));
                drawTreeOnMain(rnd);
            }
        }
        renderGallery();
        renderLeaderboard();
        renderWall();
    }

    if (saveNickBtn && authorInput) {
        saveNickBtn.onclick = function() {
            const cleanNick = authorInput.value.trim() || 'Гость';
            authorInput.value = cleanNick;
            if (typeof AppStorage !== 'undefined') AppStorage.saveNick(cleanNick);
            renderLeaderboard();
            saveNickBtn.textContent = '✅ Сохранено!';
            setTimeout(function() { saveNickBtn.textContent = '💾 Сохранить'; }, 1500);
        };
    }

    function switchMainView(targetId) {
        navTabs.forEach(function(btn) { btn.classList.toggle('active', btn.dataset.view === targetId); });
        viewSections.forEach(function(sec) { sec.style.display = sec.id === targetId ? 'block' : 'none'; });

        if (targetId !== 'view-games' && typeof stopAllGames === 'function') stopAllGames();
        document.body.classList.toggle('show-ambient-timer', targetId !== 'view-card');
        document.body.classList.toggle('community-mode', targetId === 'view-community');
        if (targetId === 'view-community') syncCommunity(false, false);
    }

    navTabs.forEach(function(tab) {
        tab.onclick = function() { switchMainView(tab.dataset.view); };
    });

    let myOrnaments = typeof AppStorage !== 'undefined' ? AppStorage.loadTree() : new Array();
    const builderTree = document.getElementById('builder-tree');
    const builderCount = document.getElementById('builder-count');
    const ballColors = '#ff4d4d,#ffd700,#38bdf8,#f472b6,#a855f7,#fb923c'.split(',');

    function renderBuilder() {
        if (!builderTree) return;
        builderTree.querySelectorAll('.ornament').forEach(function(el) { el.remove(); });
        myOrnaments.forEach(function(o, idx) {
            const b = document.createElement('div');
            b.className = 'ornament';
            b.style.cssText = 'position:absolute; width:12px; height:12px; border-radius:50%; transform:translate(-50%,-50%); cursor:pointer !important;';
            b.style.left = o.x + 'px';
            b.style.top = o.y + 'px';
            b.style.backgroundColor = o.color;
            b.dataset.idx = String(idx);
            builderTree.appendChild(b);
        });
        if (builderCount) builderCount.textContent = String(myOrnaments.length);
        if (typeof AppStorage !== 'undefined') AppStorage.saveTree(myOrnaments);
    }

    renderBuilder();

    if (builderTree) {
        builderTree.onclick = function(e) {
            if (e.target.classList.contains('ornament')) {
                myOrnaments.splice(Number(e.target.dataset.idx), 1);
                renderBuilder();
                return;
            }
            const r = builderTree.getBoundingClientRect();
            const x = Math.round(e.clientX - r.left);
            const y = Math.round(e.clientY - r.top);
            if (y > 20 && y < 130) {
                myOrnaments.push({ x: x, y: y, color: ballColors.at(Math.floor(Math.random() * ballColors.length)) });
                renderBuilder();
            }
        };
    }

    const clearBtn = document.getElementById('clear-builder-btn');
    if (clearBtn) clearBtn.onclick = function() { myOrnaments = new Array(); renderBuilder(); };
    function createMiniSvg() {
        const ns = 'http:' + SL + SL + 'www.w3.org' + SL + '2000' + SL + 'svg';
        const svg = document.createElementNS(ns, 'svg');
        svg.setAttribute('viewBox', '0 0 140 165');
        svg.setAttribute('width', '84');
        svg.setAttribute('height', '98');
        const rect = document.createElementNS(ns, 'rect');
        rect.setAttribute('x', '60');
        rect.setAttribute('y', '138');
        rect.setAttribute('width', '20');
        rect.setAttribute('height', '22');
        rect.setAttribute('rx', '3');
        rect.setAttribute('fill', '#5c3a21');
        svg.appendChild(rect);
        new Array(
            { p: '70,18 25,75 115,75', f: '#15803d' },
            { p: '70,48 18,110 122,110', f: '#166534' },
            { p: '70,78 10,142 130,142', f: '#14532d' },
            { p: '70,2 74,12 85,12 76,19 79,29 70,23 61,29 64,19 55,12 66,12', f: '#ffd700' }
        ).forEach(function(l) {
            const poly = document.createElementNS(ns, 'polygon');
            poly.setAttribute('points', l.p);
            poly.setAttribute('fill', l.f);
            svg.appendChild(poly);
        });
        return svg;
    }

    function renderGallery() {
        const grid = document.getElementById('trees-grid');
        if (!grid) return;
        grid.textContent = '';

        if (APP_STATE.galleryTrees.length === 0) {
            grid.innerHTML = '<div class="empty-state">Пока нет опубликованных ёлок. Украсьте ёлку выше и опубликуйте её!</div>';
            return;
        }

        APP_STATE.galleryTrees.forEach(function(item, idx) {
            const card = document.createElement('div');
            card.className = 'tree-card';
            const box = document.createElement('div');
            box.className = 'mini-tree-box';
            box.appendChild(createMiniSvg());

            if (Array.isArray(item.ornaments)) {
                item.ornaments.forEach(function(o) {
                    const dot = document.createElement('div');
                    dot.className = 'mini-ornament';
                    dot.style.left = Math.round(o.x * (84 / 130)) + 'px';
                    dot.style.top = Math.round(o.y * (98 / 152)) + 'px';
                    dot.style.backgroundColor = o.color;
                    box.appendChild(dot);
                });
            }

            const auth = document.createElement('div');
            auth.className = 'tree-author';
            auth.textContent = item.author || 'Гость';
            const btn = document.createElement('button');
            btn.className = 'apply-tree-btn';
            btn.textContent = '🎄 Примерить';
            btn.dataset.treeIdx = String(idx);
            card.appendChild(box);
            card.appendChild(auth);
            card.appendChild(btn);
            grid.appendChild(card);
        });

        grid.onclick = function(e) {
            const btn = e.target.closest('.apply-tree-btn');
            if (!btn) return;
            const item = APP_STATE.galleryTrees.at(Number(btn.dataset.treeIdx));
            if (item) {
                drawTreeOnMain(item);
                switchMainView('view-card');
            }
        };
    }

    function getMemoryPoints(moves) {
        return moves > 0 ? Math.max(10, 50 - moves * 2) : 0;
    }

    function renderLeaderboard() {
        const tbody = document.getElementById('leaders-tbody');
        const panelLeaders = document.getElementById('panel-leaders');
        if (!tbody) return;
        tbody.textContent = '';

        if (panelLeaders && !document.getElementById('publish-score-btn')) {
            const bar = document.createElement('div');
            bar.style.cssText = 'display:flex; gap:8px; justify-content:center; flex-wrap:wrap; margin-bottom:10px;';

            const btn = document.createElement('button');
            btn.id = 'publish-score-btn';
            btn.className = 'btn btn-share btn-sm';
            btn.textContent = '📤 Отправить рекорд';
            btn.onclick = function() {
                const sc = typeof AppStorage !== 'undefined' ? AppStorage.loadScores() : { c: 0, k: 0, m: 0 };
                const pts3 = getMemoryPoints(sc.m);
                if (sc.c === 0 && sc.k === 0 && pts3 === 0) return alert('Сначала сыграйте хотя бы в одну мини-игру!');
                const nm = (authorInput ? authorInput.value.trim() : '') || (typeof AppStorage !== 'undefined' ? AppStorage.loadNick() : '') || 'Гость';
                if (typeof AppStorage !== 'undefined') AppStorage.saveNick(nm);
                submitToGitHub('Рекорд игрока ' + nm, { name: nm, catchScore: sc.c, clickerScore: sc.k, memoryScore: pts3 });
            };

            const resetBtn = document.createElement('button');
            resetBtn.id = 'reset-scores-btn';
            resetBtn.className = 'btn btn-bug btn-sm';
            resetBtn.textContent = '🗑 Сбросить очки';
            resetBtn.onclick = function() {
                if (!confirm('Сбросить ваши локальные рекорды во всех трёх играх?')) return;
                if (typeof AppStorage !== 'undefined') AppStorage.clearScores();
                if (document.getElementById('g1-best')) document.getElementById('g1-best').textContent = '0';
                if (document.getElementById('g2-best')) document.getElementById('g2-best').textContent = '0';
                if (document.getElementById('g3-best')) document.getElementById('g3-best').textContent = '—';
                renderLeaderboard();
            };

            bar.appendChild(btn);
            bar.appendChild(resetBtn);
            panelLeaders.insertBefore(bar, panelLeaders.firstChild);
        }

        const me = (authorInput ? authorInput.value.trim() : '') || (typeof AppStorage !== 'undefined' ? AppStorage.loadNick() : '') || 'Вы';
        const sc = typeof AppStorage !== 'undefined' ? AppStorage.loadScores() : { c: 0, k: 0, m: 0 };
        const pts3 = getMemoryPoints(sc.m);
        const list = APP_STATE.leadersList.slice();
        const idx = list.findIndex(function(p) { return p.name === me; });

        if (idx >= 0) {
            list.at(idx).catchScore = Math.max(list.at(idx).catchScore || 0, sc.c);
            list.at(idx).clickerScore = Math.max(list.at(idx).clickerScore || 0, sc.k);
            list.at(idx).memoryScore = Math.max(list.at(idx).memoryScore || 0, pts3);
        } else if (sc.c > 0 || sc.k > 0 || pts3 > 0) {
            list.push({ name: me, catchScore: sc.c, clickerScore: sc.k, memoryScore: pts3 });
        }

        if (list.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6">Рекордов пока нет. Сыграйте в «Мини-игры»!</td></tr>';
            return;
        }

        list.sort(function(a, b) {
            return ((b.catchScore || 0) + (b.clickerScore || 0) + (b.memoryScore || 0)) - ((a.catchScore || 0) + (a.clickerScore || 0) + (a.memoryScore || 0));
        });

        list.forEach(function(p, i) {
            const tr = document.createElement('tr');
            const m = i === 0 ? '🥇' : (i === 1 ? '🥈' : (i === 2 ? '🥉' : String(i + 1)));
            const s1 = p.catchScore || 0, s2 = p.clickerScore || 0, s3 = p.memoryScore || 0;
            new Array(m, p.name, String(s1), String(s2), String(s3), String(s1 + s2 + s3)).forEach(function(val, cIdx) {
                const td = document.createElement('td');
                td.innerHTML = cIdx === 5 ? '<strong>' + val + '</strong>' : val;
                tr.appendChild(td);
            });
            tbody.appendChild(tr);
        });
    }

    function renderWall() {
        const list = document.getElementById('wall-list');
        if (!list) return;
        list.textContent = '';

        if (APP_STATE.wallPosts.length === 0) {
            list.innerHTML = '<div class="empty-state">На стене пока пусто. Оставьте первое пожелание!</div>';
            return;
        }

        APP_STATE.wallPosts.forEach(function(p) {
            const row = document.createElement('div');
            row.className = 'wall-item';
            const head = document.createElement('div');
            head.className = 'wall-item-header';
            const st = document.createElement('strong');
            st.textContent = p.author || 'Гость';
            const sp = document.createElement('span');
            sp.textContent = p.time || '';
            head.appendChild(st);
            head.appendChild(sp);

            const body = document.createElement('div');
            body.className = 'wall-item-text';
            body.textContent = p.text || '';
            row.appendChild(head);
            row.appendChild(body);
            list.appendChild(row);
        });
    }

    const subTabsBox = document.querySelector('#view-community .sub-tabs');
    if (subTabsBox && !document.getElementById('refresh-db-btn')) {
        const refBtn = document.createElement('button');
        refBtn.id = 'refresh-db-btn';
        refBtn.className = 'sub-tab';
        refBtn.title = 'Обновить базу';
        refBtn.textContent = '🔄';
        refBtn.onclick = function() {
            refBtn.textContent = '⏳';
            syncCommunity(true, false).then(function() { refBtn.textContent = '🔄'; });
        };
        subTabsBox.appendChild(refBtn);
    }

    const cTabs = new Array(
        { b: document.getElementById('tab-trees'), p: document.getElementById('panel-trees') },
        { b: document.getElementById('tab-leaders'), p: document.getElementById('panel-leaders') },
        { b: document.getElementById('tab-wall'), p: document.getElementById('panel-wall') }
    );
    cTabs.forEach(function(item) {
        if (!item.b || !item.p) return;
        item.b.onclick = function() {
            cTabs.forEach(function(x) {
                if (x.b) x.b.classList.remove('active');
                if (x.p) x.p.style.setProperty('display', 'none', 'important');
            });
            item.b.classList.add('active');
item.p.style.setProperty('display', 'block', 'important');
if (item.b.id === 'tab-leaders') renderLeaderboard();
};
});
function submitToGitHub(titleText, payloadObj) {
const issueUrl = getGitHubBase() + SL + 'issues' + SL + 'new';
const body = 'Не меняйте JSON ниже — робот сам добавит запись в db.json:\n\n' + JSON.stringify(payloadObj);
window.open(issueUrl + '?labels=db-entry&title=' + encodeURIComponent(titleText) + '&body=' + encodeURIComponent(body), '_blank');
}
const pubTreeBtn = document.getElementById('publish-tree-btn');
if (pubTreeBtn) {
pubTreeBtn.onclick = function() {
if (myOrnaments.length === 0) return alert('Сначала повесьте хотя бы один шарик на ёлку в конструкторе!');
const nm = (authorInput ? authorInput.value.trim() : '') || (typeof AppStorage !== 'undefined' ? AppStorage.loadNick() : '') || 'Гость';
if (typeof AppStorage !== 'undefined') AppStorage.saveNick(nm);
submitToGitHub('Новая ёлка от ' + nm, { id: Date.now(), author: nm, ornaments: myOrnaments });
};
}
const postWallBtn = document.getElementById('post-wall-btn');
if (postWallBtn) {
postWallBtn.onclick = function() {
const inp = document.getElementById('wall-msg-input');
const txt = inp ? inp.value.trim() : '';
if (!txt) return;
const nm = (authorInput ? authorInput.value.trim() : '') || (typeof AppStorage !== 'undefined' ? AppStorage.loadNick() : '') || 'Гость';
if (typeof AppStorage !== 'undefined') AppStorage.saveNick(nm);
inp.value = '';
submitToGitHub('Новое пожелание от ' + nm, { author: nm, time: new Date().toLocaleDateString('ru-RU'), text: txt });
};
}
const bugBtn = document.getElementById('bug-report-btn');
if (bugBtn) {
bugBtn.onclick = function() {
const issueUrl = getGitHubBase() + SL + 'issues' + SL + 'new';
window.open(issueUrl + '?labels=bug&title=' + encodeURIComponent('Баг-репорт: ') + '&body=' + encodeURIComponent('Опишите ошибку и ваше устройство:\n\n'), '_blank');
};
}
syncCommunity(false, true);
});