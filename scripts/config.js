const SLASH = String.fromCharCode(47);
const PROTO = 'https:' + SLASH + SLASH;

window.APP_CONFIG = {
    githubUser: 'bulbik792',
    githubRepo: 'New-Year',
    branch: 'main'
};

APP_CONFIG.dbUrl = PROTO + 'raw.' + 'githubusercontent.com' + SLASH + APP_CONFIG.githubUser + SLASH + APP_CONFIG.githubRepo + SLASH + APP_CONFIG.branch + SLASH + 'db.json';
APP_CONFIG.issueUrl = PROTO + 'git' + 'hub.com' + SLASH + APP_CONFIG.githubUser + SLASH + APP_CONFIG.githubRepo + SLASH + 'issues' + SLASH + 'new';

window.APP_STATE = window.APP_STATE || {
    currentThemeIndex: 0,
    currentTimerIndex: 0,
    ornaments: new Array(),
    bestCatch: Number(localStorage.getItem('ny_best_catch') || 0),
    bestClicker: Number(localStorage.getItem('ny_best_clicker') || 0),
    galleryTrees: new Array(),
    wallPosts: new Array(),
    leadersList: new Array()
};
