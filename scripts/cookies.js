window.AppStorage = {
    isEnabled: function() {
        try {
            return localStorage.getItem('ny_cookies_disabled') !== '1';
        } catch (e) {
            return document.cookie.indexOf('ny_cookies_disabled=1') === -1;
        }
    },

    setEnabled: function(flag) {
        if (flag) {
            try { localStorage.removeItem('ny_cookies_disabled'); } catch (e) {}
            document.cookie = 'ny_cookies_disabled=; path=/; max-age=0; SameSite=Lax';
        } else {
            this.clearAllData();
            try { localStorage.setItem('ny_cookies_disabled', '1'); } catch (e) {}
            document.cookie = 'ny_cookies_disabled=1; path=/; max-age=31536000; SameSite=Lax';
        }
        this.updateToggleUI();
    },

    clearAllData: function() {
        const keys = 'ny_ui_prefs,ny_user_nick,ny_user_name,ny_saved_tree,ny_game_scores,ny_best_catch,ny_best_clicker,ny_best_memory'.split(',');
        keys.forEach(function(k) {
            document.cookie = k + '=; path=/; max-age=0; SameSite=Lax';
            try { localStorage.removeItem(k); } catch (e) {}
        });
    },

    setCookie: function(name, value, days) {
        if (!this.isEnabled()) return;
        const maxAge = (days || 365) * 86400;
        document.cookie = name + '=' + encodeURIComponent(value) + '; path=/; max-age=' + maxAge + '; SameSite=Lax';
        try { localStorage.setItem(name, value); } catch (e) {}
    },

    getCookie: function(name) {
        if (!this.isEnabled()) return '';
        const list = document.cookie.split('; ');
        for (let i = 0; i < list.length; i++) {
            const parts = list.at(i).split('=');
            if (parts.at(0) === name) {
                return decodeURIComponent(parts.slice(1).join('='));
            }
        }
        try { return localStorage.getItem(name) || ''; } catch (e) { return ''; }
    },

    removeCookie: function(name) {
        document.cookie = name + '=; path=/; max-age=0; SameSite=Lax';
        try { localStorage.removeItem(name); } catch (e) {}
    },

    savePrefs: function(partialObj) {
        if (!this.isEnabled()) return;
        const current = this.loadPrefs();
        const updated = {
            theme: partialObj.theme !== undefined ? Number(partialObj.theme) : current.theme,
            timer: partialObj.timer !== undefined ? Number(partialObj.timer) : current.timer,
            snow: partialObj.snow !== undefined ? Number(partialObj.snow) : current.snow
        };
        this.setCookie('ny_ui_prefs', JSON.stringify(updated), 365);
    },

    loadPrefs: function() {
        if (!this.isEnabled()) return { theme: 0, timer: 0, snow: 0 };
        try {
            const raw = this.getCookie('ny_ui_prefs');
            if (raw) {
                const obj = JSON.parse(raw);
                return { theme: Number(obj.theme) || 0, timer: Number(obj.timer) || 0, snow: Number(obj.snow) || 0 };
            }
        } catch (e) {}
        return { theme: 0, timer: 0, snow: 0 };
    },

    saveNick: function(nick) {
        this.setCookie('ny_user_nick', nick, 365);
    },

    loadNick: function() {
        return this.getCookie('ny_user_nick') || this.getCookie('ny_user_name') || '';
    },

    saveTree: function(ornaments) {
        if (!this.isEnabled()) return;
        if (!Array.isArray(ornaments) || ornaments.length === 0) {
            this.removeCookie('ny_saved_tree');
            return;
        }
        const packed = ornaments.map(function(o) {
            return o.x + ',' + o.y + ',' + String(o.color).replace('#', '');
        }).join(';');
        this.setCookie('ny_saved_tree', packed, 365);
    },

    loadTree: function() {
        const raw = this.getCookie('ny_saved_tree');
        if (!raw) return new Array();
        const res = new Array();
        raw.split(';').forEach(function(item) {
            const p = item.split(',');
            if (p.length === 3) res.push({ x: Number(p.at(0)), y: Number(p.at(1)), color: '#' + p.at(2) });
        });
        return res;
    },

    saveScores: function(catchSc, clickerSc, memoryMoves) {
        if (!this.isEnabled()) return;
        const payload = JSON.stringify({ c: Number(catchSc) || 0, k: Number(clickerSc) || 0, m: Number(memoryMoves) || 0 });
        this.setCookie('ny_game_scores', payload, 365);
        try {
            localStorage.setItem('ny_best_catch', String(Number(catchSc) || 0));
            localStorage.setItem('ny_best_clicker', String(Number(clickerSc) || 0));
            localStorage.setItem('ny_best_memory', String(Number(memoryMoves) || 0));
        } catch (e) {}
    },

    loadScores: function() {
        if (!this.isEnabled()) return { c: 0, k: 0, m: 0 };
        try {
            const raw = this.getCookie('ny_game_scores');
            if (raw) {
                const obj = JSON.parse(raw);
                return { c: Number(obj.c) || 0, k: Number(obj.k) || 0, m: Number(obj.m) || 0 };
            }
        } catch (e) {}
        return {
            c: Number(localStorage.getItem('ny_best_catch') || 0),
            k: Number(localStorage.getItem('ny_best_clicker') || 0),
            m: Number(localStorage.getItem('ny_best_memory') || 0)
        };
    },

    clearScores: function() {
        this.removeCookie('ny_game_scores');
        try {
            localStorage.removeItem('ny_best_catch');
            localStorage.removeItem('ny_best_clicker');
            localStorage.removeItem('ny_best_memory');
        } catch (e) {}
    },

    updateToggleUI: function() {
        const btn = document.getElementById('cookie-toggle-btn');
        if (btn) {
            btn.textContent = this.isEnabled() ? '🍪 Cookie: Вкл' : '🚫 Cookie: Выкл';
        }
    }
};

document.addEventListener('DOMContentLoaded', function() {
    AppStorage.updateToggleUI();

    const toggleBtn = document.getElementById('cookie-toggle-btn');
    if (toggleBtn) {
        toggleBtn.onclick = function() {
            const nextState = !AppStorage.isEnabled();
            AppStorage.setEnabled(nextState);
            alert(nextState ? '🍪 Сохранение в Cookie включено!' : '🚫 Cookie отключены, сохранённые локальные данные очищены.');
        };
    }

    // Показ плашки при первом посещении
    let noticeClosed = false;
    try { noticeClosed = localStorage.getItem('ny_cookie_notice_ok') === '1'; } catch (e) {}

    if (!noticeClosed) {
        const banner = document.createElement('div');
        banner.className = 'cookie-banner';
        banner.innerHTML =
            '<span>🍪 Мы используем <strong>cookie</strong> для сохранения вашего ника, ёлки, рекордов и настроек. Вы можете отключить их в любой момент.</span>' +
            '<div class="cookie-banner-actions">' +
                '<button type="button" class="btn btn-theme btn-sm" id="cookie-accept-btn">Понятно</button>' +
                '<button type="button" class="btn btn-bug btn-sm" id="cookie-decline-btn">Отключить</button>' +
            '</div>';
        document.body.appendChild(banner);

        document.getElementById('cookie-accept-btn').onclick = function() {
            try { localStorage.setItem('ny_cookie_notice_ok', '1'); } catch (e) {}
            banner.remove();
        };

        document.getElementById('cookie-decline-btn').onclick = function() {
            AppStorage.setEnabled(false);
            try { localStorage.setItem('ny_cookie_notice_ok', '1'); } catch (e) {}
            banner.remove();
        };
    }
});
