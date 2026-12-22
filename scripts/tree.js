const TIMER_STYLES = new Array(
    { className: 'timer-cards', label: '⏱ Таймер: Карточки' },
    { className: 'timer-rings', label: '⏱ Таймер: Кольца' },
    { className: 'timer-minimal', label: '⏱ Таймер: Строка' }
);

document.addEventListener('DOMContentLoaded', function() {
    const countdownEl = document.getElementById('countdown');
    const timerStyleBtn = document.getElementById('timer-style-btn');
    const themeBtn = document.getElementById('theme-btn');

    function applyTimerStyle(index, skipSave) {
        const idx = index % TIMER_STYLES.length;
        if (typeof APP_STATE !== 'undefined') APP_STATE.currentTimerIndex = idx;
        if (countdownEl) countdownEl.className = 'countdown ' + TIMER_STYLES.at(idx).className;
        if (timerStyleBtn) timerStyleBtn.textContent = TIMER_STYLES.at(idx).label;
        if (!skipSave && typeof AppStorage !== 'undefined') AppStorage.savePrefs({ timer: idx });
    }

    if (timerStyleBtn) {
        timerStyleBtn.onclick = function() {
            const cur = typeof APP_STATE !== 'undefined' ? APP_STATE.currentTimerIndex : 0;
            applyTimerStyle(cur + 1, false);
        };
    }

    if (themeBtn) {
        themeBtn.onclick = function() {
            const cur = typeof APP_STATE !== 'undefined' ? APP_STATE.currentThemeIndex : 0;
            if (typeof applyTheme === 'function') applyTheme(cur + 1, false);
        };
    }

    // Применение настроек из Cookie или URL-параметров
    const prefs = typeof AppStorage !== 'undefined' ? AppStorage.loadPrefs() : { theme: 0, timer: 0 };
    const params = new URLSearchParams(window.location.search);

    if (params.get('to')) document.getElementById('main-title').textContent = 'С Новым Годом, ' + params.get('to') + '!';
    if (params.get('msg')) document.getElementById('greeting-text').textContent = params.get('msg');

    const themeIdx = params.get('theme') !== null && !isNaN(Number(params.get('theme'))) ? Number(params.get('theme')) : prefs.theme;
    if (typeof applyTheme === 'function') applyTheme(themeIdx, true);

    const timerIdx = params.get('timer') !== null && !isNaN(Number(params.get('timer'))) ? Number(params.get('timer')) : prefs.timer;
    applyTimerStyle(timerIdx, true);

    if (params.get('tree')) {
        const mainTree = document.getElementById('interactive-tree');
        if (mainTree) {
            params.get('tree').split(';').forEach(function(p) {
                const c = p.split(',');
                if (c.length === 3) {
                    const b = document.createElement('div');
                    b.className = 'ornament';
                    b.style.left = c.at(0) + 'px';
                    b.style.top = c.at(1) + 'px';
                    b.style.backgroundColor = '#' + c.at(2);
                    b.style.color = '#' + c.at(2);
                    mainTree.appendChild(b);
                }
            });
        }
        const hint = document.querySelector('.tree-hint');
        if (hint) hint.textContent = '🎄 Персональная праздничная ёлка';
    }

    function declOfNum(n, one, two, five) {
        const n100 = Math.abs(n) % 100;
        const n10 = n100 % 10;
        if (n100 > 10 && n100 < 20) return five;
        if (n10 > 1 && n10 < 5) return two;
        if (n10 === 1) return one;
        return five;
    }

    function updateCountdown() {
        const now = new Date();
        const nextYear = now.getFullYear() + 1;
        const diff = new Date(nextYear, 0, 1, 0, 0, 0).getTime() - now.getTime();

        const tLabel = document.getElementById('timer-label');
        const ambLabel = document.getElementById('ambient-label');
        const ambDigits = document.getElementById('ambient-digits');

        if (tLabel) tLabel.textContent = 'До ' + nextYear + ' года осталось:';
        if (ambLabel) ambLabel.textContent = 'ДО ' + nextYear + ' ГОДА';

        if (diff <= 0) {
            if (countdownEl) countdownEl.style.display = 'none';
            if (tLabel) tLabel.textContent = 'Ура! Праздник наступил! 🎉';
            if (ambDigits) ambDigits.textContent = 'С НОВЫМ ГОДОМ!';
            return;
        }

        const dStr = String(Math.floor(diff / 86400000)).padStart(2, '0');
        const hStr = String(Math.floor((diff / 3600000) % 24)).padStart(2, '0');
        const mStr = String(Math.floor((diff / 60000) % 60)).padStart(2, '0');
        const sStr = String(Math.floor((diff / 1000) % 60)).padStart(2, '0');

        const dEl = document.getElementById('days');
        const hEl = document.getElementById('hours');
        const mEl = document.getElementById('minutes');
        const sEl = document.getElementById('seconds');

        if (dEl) dEl.textContent = dStr;
        if (hEl) hEl.textContent = hStr;
        if (mEl) mEl.textContent = mStr;
        if (sEl) sEl.textContent = sStr;
        if (ambDigits) ambDigits.textContent = dStr + ' : ' + hStr + ' : ' + mStr + ' : ' + sStr;

        const dlEl = document.getElementById('days-label');
        const hlEl = document.getElementById('hours-label');
        const mlEl = document.getElementById('minutes-label');
        const slEl = document.getElementById('seconds-label');

        if (dlEl) dlEl.textContent = declOfNum(Number(dStr), 'День', 'Дня', 'Дней');
        if (hlEl) hlEl.textContent = declOfNum(Number(hStr), 'Час', 'Часа', 'Часов');
        if (mlEl) mlEl.textContent = declOfNum(Number(mStr), 'Минута', 'Минуты', 'Минут');
        if (slEl) slEl.textContent = declOfNum(Number(sStr), 'Секунда', 'Секунды', 'Секунд');
    }

    setInterval(updateCountdown, 1000);
    updateCountdown();

    const wishes = new Array(
        'В новом году вас ждёт яркое путешествие и море новых впечатлений!',
        'Удача будет на вашей стороне в каждом новом проекте!',
        'Этот год принесёт приятные финансовые сюрпризы и стабильность.',
        'Вас ждёт много душевных встреч и тёплых моментов с близкими!',
        'Заветная мечта, загаданная под бой курантов, обязательно исполнится!'
    );

    const wishBtn = document.getElementById('wish-btn');
    if (wishBtn) {
        wishBtn.onclick = function() {
            const wishEl = document.getElementById('random-wish');
            if (!wishEl) return;
            wishEl.style.opacity = 0;
            setTimeout(function() {
                wishEl.textContent = wishes.at(Math.floor(Math.random() * wishes.length));
                wishEl.style.opacity = 1;
            }, 150);
        };
    }

    const shareBox = document.getElementById('share-box');
    const toggleShareBtn = document.getElementById('toggle-share-btn');
    if (toggleShareBtn && shareBox) {
        toggleShareBtn.onclick = function() {
            shareBox.style.display = shareBox.style.display === 'none' ? 'flex' : 'none';
        };
    }

    const copyBtn = document.getElementById('copy-link-btn');
    if (copyBtn) {
        copyBtn.onclick = function() {
            const recipient = document.getElementById('recipient-input').value.trim();
            const message = document.getElementById('message-input').value.trim();
            const url = new URL(window.location.origin + window.location.pathname);

            if (recipient) url.searchParams.set('to', recipient);
            if (message) url.searchParams.set('msg', message);
            if (typeof APP_STATE !== 'undefined') {
                url.searchParams.set('theme', String(APP_STATE.currentThemeIndex));
                url.searchParams.set('timer', String(APP_STATE.currentTimerIndex));
            }
            const savedOrns = typeof AppStorage !== 'undefined' ? AppStorage.loadTree() : new Array();
            if (savedOrns.length > 0) {
                url.searchParams.set('tree', savedOrns.map(function(o) {
                    return o.x + ',' + o.y + ',' + o.color.replace('#', '');
                }).join(';'));
            }

            const link = url.toString();
            if (navigator.clipboard && window.isSecureContext) {
                navigator.clipboard.writeText(link).then(function() {
                    document.getElementById('copy-status').textContent = '✅ Ссылка скопирована! Отправьте её друзьям.';
                });
            } else {
                prompt('Скопируйте ссылку:', link);
            }
        };
    }
});
