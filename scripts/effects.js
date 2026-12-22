const THEMES = new Array(
    { className: 'theme-night', label: '🎨 Фон: Ночь', snowRgb: '255, 255, 255' },
    { className: 'theme-cozy', label: '🎨 Фон: Уют', snowRgb: '255, 240, 220' },
    { className: 'theme-frost', label: '🎨 Фон: Утро', snowRgb: '14, 165, 233' }
);

const SNOW_MODES = new Array(
    { label: '❄️ Снег: Обычный', count: 90, speedMult: 1, wind: 0 },
    { label: '🌨 Снег: Метель', count: 240, speedMult: 2.6, wind: 2.2 },
    { label: '🚫 Снег: Выкл', count: 0, speedMult: 0, wind: 0 }
);

function applyTheme(index, skipSave) {
    const idx = index % THEMES.length;
    if (typeof APP_STATE !== 'undefined') APP_STATE.currentThemeIndex = idx;
    const isComm = document.body.classList.contains('community-mode');
    const isAmb = document.body.classList.contains('show-ambient-timer');
    document.body.className = THEMES.at(idx).className + (isComm ? ' community-mode' : '') + (isAmb ? ' show-ambient-timer' : '');
    const btn = document.getElementById('theme-btn');
    if (btn) btn.textContent = THEMES.at(idx).label;
    if (!skipSave && typeof AppStorage !== 'undefined') AppStorage.savePrefs({ theme: idx });
}

document.addEventListener('DOMContentLoaded', function() {
    const favCanvas = document.createElement('canvas');
    favCanvas.width = 64; favCanvas.height = 64;
    const favCtx = favCanvas.getContext('2d');
    if (favCtx) {
        favCtx.font = '54px serif'; favCtx.textAlign = 'center'; favCtx.textBaseline = 'middle';
        favCtx.fillText('🎄', 32, 36);
        let link = document.querySelector("link[rel*='icon']");
        if (!link) { link = document.createElement('link'); link.rel = 'icon'; document.head.appendChild(link); }
        link.type = 'image/png'; link.href = favCanvas.toDataURL('image/png');
    }

    const garland = document.getElementById('garland');
    if (garland) {
        garland.textContent = '';
        const count = Math.floor(window.innerWidth / 45);
        for (let i = 0; i < count; i++) {
            const bulb = document.createElement('div');
            bulb.className = 'bulb';
            garland.appendChild(bulb);
        }
    }

    const canvas = document.getElementById('effects-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let width = canvas.width = window.innerWidth;
    let height = canvas.height = window.innerHeight;
    let rafId = null;

    window.addEventListener('resize', function() {
        width = canvas.width = window.innerWidth;
        height = canvas.height = window.innerHeight;
    });

    const snowflakes = new Array();
    const particles = new Array();
    const fireworkColors = '#ffd700,#ff4d4d,#38bdf8,#4ade80,#f472b6,#a855f7'.split(',');
    let snowModeIdx = 0;

    function startLoop() {
        if (!rafId && !document.hidden && (snowflakes.length > 0 || particles.length > 0)) {
            rafId = requestAnimationFrame(animateBg);
        }
    }

    function applySnowMode(idx, skipSave) {
        snowModeIdx = idx % SNOW_MODES.length;
        const mode = SNOW_MODES.at(snowModeIdx);
        const snowBtn = document.getElementById('snow-btn');
        if (snowBtn) snowBtn.textContent = mode.label;
        if (!skipSave && typeof AppStorage !== 'undefined') AppStorage.savePrefs({ snow: snowModeIdx });

        snowflakes.length = 0;
        for (let i = 0; i < mode.count; i++) {
            snowflakes.push({
                x: Math.random() * width, y: Math.random() * height,
                r: Math.random() * 2.8 + 1.2,
                speedY: (Math.random() * 1.2 + 0.5) * mode.speedMult,
                speedX: (Math.random() * 0.6 - 0.3) + mode.wind
            });
        }
        if (snowflakes.length === 0 && particles.length === 0) ctx.clearRect(0, 0, width, height);
        else startLoop();
    }

    const snowBtn = document.getElementById('snow-btn');
    if (snowBtn) snowBtn.onclick = function() { applySnowMode(snowModeIdx + 1, false); };

    function launchFirework(x, y) {
        const color = fireworkColors.at(Math.floor(Math.random() * fireworkColors.length));
        for (let i = 0; i < 42; i++) {
            const angle = (Math.PI * 2 * i) / 42;
            const speed = Math.random() * 4.5 + 1.5;
            particles.push({ x: x, y: y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, alpha: 1, color: color });
        }
        startLoop();
    }

    const fwBtn = document.getElementById('firework-btn');
    if (fwBtn) {
        fwBtn.onclick = function(e) {
            e.stopPropagation();
            launchFirework(Math.random() * width * 0.7 + width * 0.15, Math.random() * height * 0.35 + height * 0.1);
        };
    }

    document.addEventListener('click', function(e) {
        if (!e.target.closest('.card') && !e.target.closest('.cookie-banner')) launchFirework(e.clientX, e.clientY);
    });

    document.addEventListener('visibilitychange', function() {
        if (document.hidden && rafId) { cancelAnimationFrame(rafId); rafId = null; }
        else startLoop();
    });

    function animateBg() {
        rafId = null;
        ctx.clearRect(0, 0, width, height);

        if (snowflakes.length > 0) {
            const curTheme = typeof APP_STATE !== 'undefined' ? (APP_STATE.currentThemeIndex || 0) : 0;
            ctx.fillStyle = 'rgba(' + THEMES.at(curTheme).snowRgb + ', 0.65)';
            ctx.beginPath();
            for (let i = 0; i < snowflakes.length; i++) {
                const s = snowflakes.at(i);
                s.y += s.speedY; s.x += s.speedX;
                if (s.y > height) { s.y = -5; s.x = Math.random() * width; }
                if (s.x > width) s.x = 0;
                if (s.x < 0) s.x = width;
                ctx.moveTo(s.x + s.r, s.y);
                ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
            }
            ctx.fill();
        }

        for (let i = particles.length - 1; i >= 0; i--) {
            const p = particles.at(i);
            p.x += p.vx; p.y += p.vy; p.vy += 0.05; p.alpha -= 0.017;
            if (p.alpha <= 0) particles.splice(i, 1);
            else {
                ctx.globalAlpha = p.alpha;
                ctx.fillStyle = p.color;
                ctx.beginPath();
                ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2);
                ctx.fill();
            }
        }
        ctx.globalAlpha = 1;

        if (!document.hidden && (snowflakes.length > 0 || particles.length > 0)) {
            rafId = requestAnimationFrame(animateBg);
        }
    }

    const savedSnow = typeof AppStorage !== 'undefined' ? AppStorage.loadPrefs().snow : 0;
    applySnowMode(savedSnow, true);

    const mainCard = document.getElementById('main-card');
    const cardInner = document.getElementById('card-inner');
    if (mainCard && cardInner && typeof ResizeObserver !== 'undefined') {
        const ro = new ResizeObserver(function(entries) {
            const entry = entries.at(0);
            if (!entry) return;
            const style = getComputedStyle(mainCard);
            const padY = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom);
            const borderY = parseFloat(style.borderTopWidth) + parseFloat(style.borderBottomWidth);
            mainCard.style.height = Math.ceil(entry.contentRect.height + padY + borderY) + 'px';
        });
        ro.observe(cardInner);
    }
});
