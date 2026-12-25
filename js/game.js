/* ==========================================================================
   KULÜP BAŞKANI 26/27 — ANA OYUN MOTORU, ARAYÜZ, UCL, EKONOMİ & KAYIT SİSTEMİ
   ========================================================================== */
(function (global) {
  'use strict';

  var DATA = global.GAME_DATA;
  var AI = global.GAME_AI;
  var UCL = global.GAME_UCL;
  var SAVE_KEY = 'kulup_baskani_2627_save_v1';
  var CURRENT_SAVE_VERSION = 5; // Her büyük güncellemede 1 artır

  // Hız çarpanları (ms / maç dakikası)
  var SPEED_MS = {
    0.5: 1550,
    1: 820,
    2: 390,
    4: 170
  };

  // Geçici arayüz durumu (kayıt dışı)
  var ui = {
    activeTab: 'home',
    setupLeagueId: (DATA && DATA.LEAGUES && DATA.LEAGUES[0]) ? DATA.LEAGUES[0].id : 'super_lig',
    selectedSetupClubId: null,
    pressStep: 0,
    squadSwap: null,          // { zone: 'pitch'|'bench', slotIdx?: number, playerId: string }
    matchTimer: null,
    matchSpeed: 1,
    matchPaused: true,
    matchHalftimeShown: false,
    leagueViewTab: 'standings',
    leagueSelectId: null,
    fixtureWeekView: null,
    uclTab: 'standings',      // standings | knockouts | fixtures | leaders
    uclRoundView: 0,          // 0..16 schedule index
    transferTab: 'market',
    transferFilters: {
      search: '',
      pos: 'ALL',
      source: 'ALL',          // ALL | CLUB | FREE
      maxPrice: 200,
      minOvr: 60
    },
    transferPageLimit: 40,
    notifFilter: 'all'
  };

  // Kalıcı oyun durumu (localStorage'a yazılır)
  var state = null;

  // ==========================================================================
  // YARDIMCI FONKSİYONLAR
  // ==========================================================================
  function $(id) {
    return document.getElementById(id);
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function trNorm(str) {
    return String(str || '')
      .replace(/İ/g, 'i')
      .replace(/I/g, 'i')
      .replace(/ı/g, 'i')
      .replace(/Ğ/g, 'g')
      .replace(/ğ/g, 'g')
      .replace(/Ü/g, 'u')
      .replace(/ü/g, 'u')
      .replace(/Ş/g, 's')
      .replace(/ş/g, 's')
      .replace(/Ö/g, 'o')
      .replace(/ö/g, 'o')
      .replace(/Ç/g, 'c')
      .replace(/ç/g, 'c')
      .toLowerCase();
  }

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function r1(v) {
    return Math.round((Number(v) || 0) * 10) / 10;
  }

  function fmtMoney(v) {
    var num = r1(v);
    return num.toFixed(1) + ' M€';
  }

  function uid(prefix) {
    return (prefix || 'u') + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
  }

  function getUserClub() {
    return state && state.db && state.db.clubs[state.userClubId] ? state.db.clubs[state.userClubId] : null;
  }

  function getLeagueById(id) {
    if (!state || !state.db) return null;
    return state.db.leagues.find(function (l) { return l.id === id; }) || null;
  }

  function getPosGroupClass(pos) {
    var g = DATA.POSITION_GROUP[pos] || 'MID';
    return 'pos-' + g;
  }

  function getOvrClass(ovr) {
    if (ovr >= 86) return 'ovr-elite';
    if (ovr >= 80) return 'ovr-high';
    if (ovr >= 74) return 'ovr-mid';
    return 'ovr-low';
  }

  function hexToRgb(hex) {
    var h = String(hex || '#38bdf8').replace('#', '');
    if (h.length === 3) {
      h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    }
    var n = parseInt(h, 16);
    if (isNaN(n)) return { r: 56, g: 189, b: 248 };
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }

  function pickReadableAccent(c1, c2) {
    var rgb = hexToRgb(c1);
    var lum = (0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b) / 255;
    if (lum > 0.78) {
      var rgb2 = hexToRgb(c2 || '#38bdf8');
      var lum2 = (0.299 * rgb2.r + 0.587 * rgb2.g + 0.114 * rgb2.b) / 255;
      if (lum2 < 0.72 && lum2 > 0.12) return c2;
      return '#38bdf8';
    }
    if (lum < 0.14) {
      return '#38bdf8';
    }
    return c1 || '#38bdf8';
  }

  function applyClubTheme(club) {
    if (!club) return;
    var accent = pickReadableAccent(club.color1, club.color2);
    var rgb = hexToRgb(accent);
    var root = document.documentElement.style;
    root.setProperty('--club-primary', accent);
    root.setProperty('--club-secondary', club.color2 || '#f8fafc');
    root.setProperty('--club-glow', 'rgba(' + rgb.r + ',' + rgb.g + ',' + rgb.b + ',0.38)');
  }

  function crestHtml(club, size) {
    if (!club) return '';
    return '<div class="club-crest ' + (size || 'sm') + '" style="--c1:' + esc(club.color1 || '#38bdf8') + ';--c2:' + esc(club.color2 || '#f8fafc') + ';"><span>' + esc(club.short || 'CLB') + '</span></div>';
  }

  function getStaminaColor(val) {
    if (val >= 78) return '#22c55e';
    if (val >= 58) return '#f59e0b';
    return '#ef4444';
  }

  function getFixtureForUser(weekNum) {
    var club = getUserClub();
    if (!club) return null;
    var rounds = state.fixtures[club.leagueId];
    if (!rounds || !rounds[weekNum - 1]) return null;
    return rounds[weekNum - 1].find(function (f) {
      return f.homeId === club.id || f.awayId === club.id;
    }) || null;
  }

  function getPendingUserUclMatch() {
    if (!UCL || !state || !state.ucl) return null;
    var uclFix = UCL.getUserUclMatchForWeek(state, state.week);
    if (uclFix && !uclFix.played) return uclFix;
    return null;
  }

  function isWeekFullyDone() {
    if (!state) return false;
    if (!state.weekPlayed) return false;
    if (getPendingUserUclMatch()) return false;
    return true;
  }

  function calcTicketProjection(club) {
    var price = club.ticketPrice || 30;
    var refPrice = club.leagueId === 'super_lig' ? 30 : 58;
    var fanFactor = (state.fans || 70) / 100;
    var ratio = price / refPrice;
    var demand = 0.88 - (ratio - 1) * 0.48 + (fanFactor - 0.65) * 0.45;
    var fillRate = clamp(demand, 0.25, 0.99);
    var attendance = Math.round((club.stadiumCap || 30000) * fillRate);
    var revenueM = r1((attendance * price) / 1000000);
    return { fillRate: Math.round(fillRate * 100), attendance: attendance, revenue: revenueM };
  }

  function showToast(msg, type) {
    var container = $('toast-container');
    if (!container) return;
    var el = document.createElement('div');
    el.className = 'toast ' + (type || 'info');
    el.textContent = msg;
    container.appendChild(el);
    setTimeout(function () {
      el.style.opacity = '0';
      el.style.transition = 'opacity 0.25s ease';
      setTimeout(function () {
        if (el.parentNode) el.parentNode.removeChild(el);
      }, 280);
    }, 3600);
  }

  function addNotification(category, title, text, meta) {
    if (!state) return;
    state.notifications.unshift({
      id: uid('nt'),
      week: state.week,
      season: state.season,
      category: category,
      title: title,
      text: text,
      read: false,
      meta: meta || null
    });
    if (state.notifications.length > 60) {
      state.notifications.length = 60;
    }
    updateTopBadges();
  }

  function addLedger(label, amount) {
    if (!state) return;
    state.ledger.unshift({
      id: uid('ld'),
      week: state.week,
      season: state.season,
      label: label,
      amount: r1(amount)
    });
    if (state.ledger.length > 40) state.ledger.length = 40;
  }

  function addNews(tag, text) {
    if (!state) return;
    state.news.unshift({
      id: uid('nw'),
      week: state.week,
      season: state.season,
      tag: tag,
      text: text
    });
    if (state.news.length > 35) state.news.length = 35;
  }

  // ==========================================================================
  // KAYIT / YÜKLEME (localStorage) + UCL MİGRASYONU
  // ==========================================================================
  function saveGame() {
    if (!state) return;
    try {
      state.savedAt = Date.now();
      localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    } catch (e) {}
  }

  function migrateSaveState(st) {
    if (!st || !st.db) return st;
    var oldVersion = Number(st.version || 1);

    // 1. Eksik üst seviye oyun alanlarını güvenle tamamla
    var defaults = {
      presidentName: 'Başkan',
      season: 2026,
      week: 1,
      totalWeeks: 34,
      fans: 72,
      board: 74,
      uclPlayed: false,
      uclTrophies: 0,
      liveMatch: null,
      liveMatchContext: 'league',
      weekPlayed: false,
      lastWeekResults: [],
      lastUclResults: [],
      incomingOffers: [],
      transfersLog: [],
      notifications: [],
      news: [],
      ledger: [],
      activeCrisis: null,
      resolvedCrises: [],
      mediaActionCooldown: 0,
      sacked: false,
      matchWinBonus: null,
      derbyIntroSeen: {},
      pendingPlayerPress: null,
      lastPressWeek: 0,
      usedPressQIds: [],
      socialPosts: [],
      socialUnread: 0,
      usedSocialHashes: [],
      socialWeeklyLikes: 0,
      socialWeeklyReplies: 0,
      socialLastPostWeek: 0,
      socialLastPostSeason: 2026
    };

    Object.keys(defaults).forEach(function (k) {
      if (typeof st[k] === 'undefined' || st[k] === null && Array.isArray(defaults[k])) {
        st[k] = Array.isArray(defaults[k]) ? [] : (defaults[k] && typeof defaults[k] === 'object' ? {} : defaults[k]);
      }
    });

    // 2. UCL verisi yoksa oluştur
    if (UCL && !st.ucl) {
      var init = UCL.createSeasonUcl(st, null);
      st.ucl = init.ucl;
    }

    // 3. Tüm kulüplerde sonradan eklenen eksik alanları tamamla
    Object.keys(st.db.clubs || {}).forEach(function (cid) {
      var c = st.db.clubs[cid];
      if (!c) return;
      if (!c.facilities) c.facilities = { stadium: 2, training: 2, academy: 2, medical: 2 };
      if (!c.sponsors) c.sponsors = { shirt: null, stadium: null, sleeve: null };
      if (typeof c.ticketPrice !== 'number') c.ticketPrice = 30;
      if (typeof c.seasonNetTransfer !== 'number') c.seasonNetTransfer = 0;
      if (typeof c.targetRank !== 'number') c.targetRank = 6;
      if (!Array.isArray(c.roster)) c.roster = [];
      if (!Array.isArray(c.lineup)) c.lineup = [];
      if (AI && AI.ensureValidLineup) {
        AI.ensureValidLineup(c, st.db.players, false);
      }
    });

    // 4. Tüm oyuncularda sonradan eklenen eksik alanları tamamla
    Object.keys(st.db.players || {}).forEach(function (pid) {
      var p = st.db.players[pid];
      if (!p) return;
      if (typeof p.stamina !== 'number') p.stamina = 90;
      if (typeof p.morale !== 'number') p.morale = 75;
      if (typeof p.injuredWeeks !== 'number') p.injuredWeeks = 0;
      if (typeof p.goals !== 'number') p.goals = 0;
      if (typeof p.assists !== 'number') p.assists = 0;
      if (typeof p.uclGoals !== 'number') p.uclGoals = 0;
      if (typeof p.uclAssists !== 'number') p.uclAssists = 0;
      if (typeof p.goalBonus !== 'number') p.goalBonus = 0;
    });

    // 5. Derbi etiketlerini mevcut fikstüre sonradan işle
    if (global.GAME_EVENTS && st.fixtures && st.db) {
      global.GAME_EVENTS.tagAllFixtures(st.fixtures, st.db.clubs);
    }

    // 6. Güncelleme yapıldıysa sürümü yükseltip hemen kaydet
    if (oldVersion < CURRENT_SAVE_VERSION) {
      st.version = CURRENT_SAVE_VERSION;
      st._justMigrated = true;
      try {
        localStorage.setItem(SAVE_KEY, JSON.stringify(st));
      } catch (e) {}
    }

    return st;
  }

  function ensureUclInitialized(st) {
    migrateSaveState(st);
  }

  function loadSavedGame() {
    try {
      var raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (!parsed || !parsed.db || !parsed.userClubId || !parsed.db.clubs[parsed.userClubId]) {
        return null;
      }
      migrateSaveState(parsed);
      return parsed;
    } catch (e) {
      return null;
    }
  }

  function deleteSavedGame() {
    try {
      localStorage.removeItem(SAVE_KEY);
    } catch (e) {}
  }

  // ==========================================================================
  // MODAL & BİLDİRİM ÇEKMECESİ
  // ==========================================================================
  function openModal(title, bodyHtml, footerHtml) {
    $('modal-title').textContent = title;
    $('modal-body').innerHTML = bodyHtml;
    $('modal-footer').innerHTML = footerHtml || '';
    $('modal-backdrop').classList.remove('hidden');
    $('game-modal').classList.remove('hidden');
  }

  function closeModal() {
    if (global.GAME_NEGOTIATION && global.GAME_NEGOTIATION.cleanup) {
      global.GAME_NEGOTIATION.cleanup();
    }
    $('modal-backdrop').classList.add('hidden');
    $('game-modal').classList.add('hidden');
  }

  function openNotifDrawer() {
    renderNotifDrawer();
    $('drawer-backdrop').classList.remove('hidden');
    $('notif-drawer').classList.remove('hidden');
  }

  function closeNotifDrawer() {
    $('drawer-backdrop').classList.add('hidden');
    $('notif-drawer').classList.add('hidden');
  }

  function renderNotifDrawer() {
    if (!state) return;
    var list = state.notifications.filter(function (n) {
      if (ui.notifFilter === 'all') return true;
      return n.category === ui.notifFilter;
    });
    var unread = state.notifications.filter(function (n) { return !n.read; }).length;
    $('notif-count-text').textContent = state.notifications.length + ' bildirim • ' + unread + ' okunmamış';

    if (list.length === 0) {
      $('notif-list').innerHTML = '<div class="muted-text" style="text-align:center;padding:30px 10px;">Bu kategoride bildirim bulunmuyor.</div>';
      return;
    }

    $('notif-list').innerHTML = list.map(function (n) {
      var badgeCls = n.category === 'offer' ? 'warning' : (n.category === 'transfer' ? 'info' : 'danger');
      var catLabel = n.category === 'offer' ? 'TEKLİF' : (n.category === 'transfer' ? 'YZ TRANSFER' : 'KULÜP / UCL');
      var actionBtn = n.category === 'offer'
        ? '<button class="btn btn-sm btn-secondary" data-goto-offer="1">Teklife Git</button>'
        : '';
      return (
        '<div class="notif-card ' + (n.read ? '' : 'unread') + '" data-notif-id="' + esc(n.id) + '">' +
          '<div class="news-item-top">' +
            '<span class="badge-pill ' + badgeCls + '">' + catLabel + '</span>' +
            '<span class="muted-text">Hft ' + n.week + '</span>' +
          '</div>' +
          '<strong style="font-size:0.88rem;">' + esc(n.title) + '</strong>' +
          '<p class="muted-text" style="font-size:0.82rem;">' + esc(n.text) + '</p>' +
          (actionBtn ? '<div style="margin-top:4px;">' + actionBtn + '</div>' : '') +
        '</div>'
      );
    }).join('');

    $('notif-list').querySelectorAll('[data-goto-offer]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        closeNotifDrawer();
        ui.transferTab = 'offers';
        switchTab('transfers');
      });
    });
  }

  // ==========================================================================
  // EKRAN 1: BAŞLANGIÇ & KULÜP SEÇİMİ
  // ==========================================================================
  function initStartScreen() {
    var saved = loadSavedGame();
    if (saved) {
      var sc = saved.db.clubs[saved.userClubId];
      $('saved-career-card').classList.remove('hidden');
      $('saved-club-badge').outerHTML = '<div id="saved-club-badge" class="club-crest lg" style="--c1:' + esc(sc.color1) + ';--c2:' + esc(sc.color2) + ';"><span>' + esc(sc.short) + '</span></div>';
      $('saved-club-name').textContent = sc.name;
      $('saved-career-meta').textContent = 'Sezon ' + saved.season + '/' + (saved.season + 1) + ' • Hafta ' + saved.week + '/' + saved.totalWeeks + ' • Bütçe: ' + fmtMoney(sc.budget) + ' • Başkan: ' + esc(saved.presidentName || 'Başkan');
    } else {
      $('saved-career-card').classList.add('hidden');
    }

    var customLeagueSelect = $('custom-league');
    customLeagueSelect.innerHTML = DATA.LEAGUES.map(function (lg) {
      return '<option value="' + esc(lg.id) + '">' + esc(lg.name) + ' (' + esc(lg.country) + ')</option>';
    }).join('');

    renderSetupLeagueTabs();
    renderSetupClubs();
    updateCustomPreview();
  }

  function renderSetupLeagueTabs() {
    var html = DATA.LEAGUES.map(function (lg) {
      var active = ui.setupLeagueId === lg.id ? 'active' : '';
      return '<button class="league-tab-btn ' + active + '" data-league-tab="' + esc(lg.id) + '">' + esc(lg.flag) + ' • ' + esc(lg.name) + '</button>';
    }).join('');
    html += '<button class="league-tab-btn custom-tab ' + (ui.setupLeagueId === 'custom' ? 'active' : '') + '" data-league-tab="custom">+ İstediğin Takımı Oluştur</button>';
    $('setup-league-tabs').innerHTML = html;

    $('setup-league-tabs').querySelectorAll('[data-league-tab]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        ui.setupLeagueId = btn.getAttribute('data-league-tab');
        ui.selectedSetupClubId = null;
        $('selected-club-bar').classList.add('hidden');
        renderSetupLeagueTabs();
        renderSetupClubs();
      });
    });
  }

  function renderSetupClubs() {
    if (ui.setupLeagueId === 'custom') {
      $('setup-club-grid').classList.add('hidden');
      $('custom-club-panel').classList.remove('hidden');
      $('selected-club-bar').classList.add('hidden');
      return;
    }

    $('setup-club-grid').classList.remove('hidden');
    $('custom-club-panel').classList.add('hidden');

    var clubs = DATA.RAW_CLUBS.filter(function (c) { return c.leagueId === ui.setupLeagueId; });
    $('setup-club-grid').innerHTML = clubs.map(function (c) {
      var sorted = c.players.slice().sort(function (a, b) { return b[3] - a[3]; });
      var avgTop11 = Math.round(sorted.slice(0, 11).reduce(function (s, p) { return s + p[3]; }, 0) / Math.min(11, sorted.length));
      var stars = sorted.slice(0, 3).map(function (p) { return p[0].split(' ').slice(-1)[0]; }).join(', ');
      var sel = ui.selectedSetupClubId === c.id ? 'selected' : '';
      return (
        '<button type="button" class="club-option-card ' + sel + '" data-club-pick="' + esc(c.id) + '">' +
          '<div class="club-option-top">' +
            crestHtml(c, 'md') +
            '<div>' +
              '<h3>' + esc(c.name) + '</h3>' +
              '<span class="muted-text" style="font-size:0.75rem;">' + esc(c.manager.name) + ' • ' + esc(c.formation) + '</span>' +
            '</div>' +
          '</div>' +
          '<div class="club-stars-preview">Yıldızlar: ' + esc(stars) + '</div>' +
          '<div class="club-option-stats">' +
            '<div><span>GÜÇ</span><strong>OVR ' + avgTop11 + '</strong></div>' +
            '<div><span>BÜTÇE</span><strong>' + c.budget + ' M€</strong></div>' +
            '<div><span>KADRO</span><strong>' + c.players.length + ' Oyuncu</strong></div>' +
          '</div>' +
        '</button>'
      );
    }).join('');

    $('setup-club-grid').querySelectorAll('[data-club-pick]').forEach(function (card) {
      card.addEventListener('click', function () {
        var cid = card.getAttribute('data-club-pick');
        ui.selectedSetupClubId = cid;
        var clubData = DATA.RAW_CLUBS.find(function (c) { return c.id === cid; });
        if (clubData) {
          applyClubTheme(clubData);
          $('selected-club-crest').outerHTML = '<div id="selected-club-crest" class="club-crest md" style="--c1:' + esc(clubData.color1) + ';--c2:' + esc(clubData.color2) + ';"><span>' + esc(clubData.short) + '</span></div>';
          $('selected-club-title').textContent = clubData.name + ' (' + clubData.manager.name + ')';
          $('selected-club-desc').textContent = 'Başlangıç Bütçesi: ' + clubData.budget + ' M€ • Stad Kapasitesi: ' + clubData.stadiumCap.toLocaleString('tr-TR') + ' • ' + clubData.players.length + ' Gerçek Oyuncu';
          $('selected-club-bar').classList.remove('hidden');
        }
        renderSetupClubs();
      });
    });
  }

  function updateCustomPreview() {
    var name = ($('custom-name').value || 'Özel Kulüp FK').trim();
    var short = ($('custom-short').value || 'ÖZL').toUpperCase().slice(0, 3);
    var c1 = $('custom-color-1').value;
    var c2 = $('custom-color-2').value;
    var tier = $('custom-tier').value;
    $('custom-color-1-hex').textContent = c1.toUpperCase();
    $('custom-color-2-hex').textContent = c2.toUpperCase();
    $('custom-crest-preview').style.setProperty('--c1', c1);
    $('custom-crest-preview').style.setProperty('--c2', c2);
    $('custom-crest-preview').innerHTML = '<span>' + esc(short || 'ÖZL') + '</span>';
    $('custom-name-preview').textContent = name;
    var tierLabels = {
      low: 'Mütevazı Proje • 12 M€ Bütçe • 18 Oyunculuk Kadro',
      mid: 'Orta Sıra İddialı • 35 M€ Bütçe • 18 Oyunculuk Kadro',
      high: 'Şampiyonluk Adayı • 85 M€ Bütçe • Doğrudan UCL Bileti'
    };
    $('custom-tier-preview').textContent = tierLabels[tier] || tierLabels.mid;
  }

  function buildNewCareerState(clubId, presidentName, customConfig) {
    stopMatchTimer();
    var db = DATA.createInitialDatabase();
    var finalClubId = clubId;

    if (customConfig) {
      finalClubId = DATA.injectCustomClub(db, customConfig);
    }

    AI.initializeAllLineups(db);
    var fixtures = AI.generateAllFixtures(db.clubs, db.leagues);
    if (global.GAME_EVENTS) global.GAME_EVENTS.tagAllFixtures(fixtures, db.clubs);
    var userClub = db.clubs[finalClubId];
    var totalWeeks = (fixtures[userClub.leagueId] || []).length || 34;

    state = {
      version: CURRENT_SAVE_VERSION,
      presidentName: (presidentName || 'Başkan').trim() || 'Başkan',
      userClubId: finalClubId,
      season: 2026,
      week: 1,
      totalWeeks: totalWeeks,
      fans: 72,
      board: 74,
      db: db,
      fixtures: fixtures,
      ucl: null,
      uclPlayed: false,
      uclTrophies: 0,
      liveMatch: null,
      liveMatchContext: 'league',
      weekPlayed: false,
      lastWeekResults: [],
      lastUclResults: [],
      incomingOffers: [],
      transfersLog: [],
      notifications: [],
      news: [],
      ledger: [],
      activeCrisis: null,
      resolvedCrises: [],
      mediaActionCooldown: 0,
      sacked: false,
      matchWinBonus: null,
      derbyIntroSeen: {},
      pendingPlayerPress: null,
      lastPressWeek: 0
    };

    var winInfo = AI.isTransferWindowOpen(1, totalWeeks);
    addNews('RESMİ', state.presidentName + ', ' + userClub.name + ' kulübünün yeni başkanı olarak göreve başladı.');
    addNews('TRANSFER', winInfo.name + ' resmen açıldı! Avrupa\'nın 5 büyük ligi ve Süper Lig\'de hareketlilik başladı.');
    addNotification('club', 'Görev Devir Teslimi', userClub.name + ' başkanlığına hoş geldin! İlk basın toplantısının ardından sezon başlıyor.');
    addLedger('Başlangıç Kasa Devri', userClub.budget);

    if (UCL) {
      var uclInit = UCL.createSeasonUcl(state, null);
      state.ucl = uclInit.ucl;
      if (uclInit.userQualified && uclInit.participationBonus > 0) {
        userClub.budget = r1(userClub.budget + uclInit.participationBonus);
        addLedger('UEFA Şampiyonlar Ligi Katılım Ödülü', uclInit.participationBonus);
        addNews('UCL', userClub.name + ', 36 takımlı UEFA Şampiyonlar Ligi Lig Aşaması\'nda yerini aldı (+' + fmtMoney(uclInit.participationBonus) + ')!');
        addNotification('club', 'UEFA Şampiyonlar Ligi Bileti!', 'Takımın 2026/27 Şampiyonlar Ligi\'nde mücadele edecek. UEFA kasaya ' + fmtMoney(uclInit.participationBonus) + ' katılım payı aktardı.');
      } else {
        addNews('UCL', '2026/27 UEFA Şampiyonlar Ligi kuraları çekildi! Gelecek sezon Avrupa bileti için ligde ilk 4 hedefleniyor.');
      }
    }
  }

  // ==========================================================================
  // EKRAN 2: DEVİR TESLİM & İLK BASIN TOPLANTISI
  // ==========================================================================
  function startPressConference(clubId, customConfig) {
    var presName = ($('president-name-input').value || 'Başkan').trim() || 'Başkan';
    buildNewCareerState(clubId, presName, customConfig);
    ui.pressStep = 0;
    var club = getUserClub();
    applyClubTheme(club);

    $('start-screen').classList.add('hidden');
    $('press-screen').classList.remove('hidden');

    var str = AI.getClubStrength(club, state.db.players);
    var inUcl = state.ucl && state.ucl.participants.indexOf(club.id) !== -1;
    $('press-club-crest').outerHTML = '<div id="press-club-crest" class="club-crest lg" style="--c1:' + esc(club.color1) + ';--c2:' + esc(club.color2) + ';"><span>' + esc(club.short) + '</span></div>';
    $('press-title').textContent = 'Hoş Geldin, ' + state.presidentName;
    $('press-subtitle').textContent = club.name + ' yönetim kurulu ve taraftarları ilk açıklamalarını bekliyor.' + (inUcl ? ' (UCL Katılımcısı)' : '');

    $('press-handover-grid').innerHTML =
      '<div class="handover-item"><span>KASA / BÜTÇE</span><strong>' + fmtMoney(club.budget) + '</strong></div>' +
      '<div class="handover-item"><span>KADRO GÜCÜ</span><strong>OVR ' + str.overall + '</strong></div>' +
      '<div class="handover-item"><span>YILLIK MAAŞ</span><strong>' + fmtMoney(club.annualWageBill) + '</strong></div>' +
      '<div class="handover-item"><span>AVRUPA</span><strong>' + (inUcl ? 'UCL Lig Aşaması' : 'Ligde İlk 4 Hedefi') + '</strong></div>';

    renderPressQuestion();
  }

  function renderPressQuestion() {
    var qs = DATA.PRESS_QUESTIONS;
    if (ui.pressStep >= qs.length) {
      $('press-screen').classList.add('hidden');
      enterMainGame('home');
      saveGame();
      showToast('Basın toplantısı tamamlandı. Sezonun ilk haftası başladı!', 'success');
      return;
    }

    var q = qs[ui.pressStep];
    $('press-step-label').textContent = 'Soru ' + (ui.pressStep + 1) + ' / ' + qs.length;
    $('press-progress-fill').style.width = Math.round(((ui.pressStep + 1) / qs.length) * 100) + '%';
    $('press-reporter-tag').textContent = q.reporter;
    $('press-question-text').textContent = q.question;

    $('press-options').innerHTML = q.options.map(function (opt, idx) {
      return (
        '<button type="button" class="press-option-btn" data-press-opt="' + idx + '">' +
          '<strong>' + esc(opt.title) + '</strong>' +
          '<span>' + esc(opt.hint) + '</span>' +
        '</button>'
      );
    }).join('');

    $('press-options').querySelectorAll('[data-press-opt]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var idx = parseInt(btn.getAttribute('data-press-opt'), 10);
        var eff = q.options[idx].effects || {};
        var club = getUserClub();
        if (eff.fans) state.fans = clamp(state.fans + eff.fans, 5, 100);
        if (eff.board) state.board = clamp(state.board + eff.board, 5, 100);
        if (eff.budget) {
          club.budget = r1(club.budget + eff.budget);
          addLedger('Basın Toplantısı Ek Sponsor/Fon', eff.budget);
        }
        if (eff.morale) {
          club.roster.forEach(function (pid) {
            var p = state.db.players[pid];
            if (p) p.morale = clamp((p.morale || 75) + eff.morale, 30, 99);
          });
        }
        ui.pressStep++;
        renderPressQuestion();
      });
    });
  }

  // ==========================================================================
  // ANA OYUN GİRİŞİ, ÜST BAR VE SEKME GEÇİŞLERİ
  // ==========================================================================
  function enterMainGame(initialTab) {
    var club = getUserClub();
    if (!club) return;
    ensureUclInitialized(state);
    applyClubTheme(club);
    ui.leagueSelectId = club.leagueId;
    ui.fixtureWeekView = state.week;

    $('start-screen').classList.add('hidden');
    $('press-screen').classList.add('hidden');
    $('game-shell').classList.remove('hidden');

    switchTab(initialTab || 'home');
    updateTopBar();
  }

  function updateTopBar() {
    if (!state) return;
    var club = getUserClub();
    if (!club) return;
    var winInfo = AI.isTransferWindowOpen(state.week, state.totalWeeks);

    $('top-club-badge').style.setProperty('--c1', club.color1);
    $('top-club-badge').style.setProperty('--c2', club.color2);
    $('top-club-badge').innerHTML = '<span>' + esc(club.short) + '</span>';
    $('top-club-name').textContent = club.name;
    $('top-transfer-window-pill').className = 'window-dot ' + (winInfo.open ? 'open' : 'closed');
    $('top-transfer-window-pill').title = winInfo.name;
    $('top-date-info').textContent = state.season + '/' + String(state.season + 1).slice(-2) + ' • Hafta ' + Math.min(state.week, state.totalWeeks) + '/' + state.totalWeeks;

    var budgetEl = $('top-budget');
    budgetEl.textContent = fmtMoney(club.budget);
    budgetEl.style.color = club.budget < 0 ? '#f87171' : '#4ade80';

    $('top-fans').textContent = Math.round(state.fans) + '%';
    $('top-fans').style.color = state.fans >= 60 ? '#7dd3fc' : (state.fans >= 35 ? '#fcd34d' : '#f87171');

    $('top-board').textContent = Math.round(state.board) + '%';
    $('top-board').style.color = state.board >= 55 ? '#fcd34d' : (state.board >= 30 ? '#fb923c' : '#f87171');

    updateTopBadges();
  }

  function updateTopBadges() {
    if (!state) return;
    var unread = state.notifications.filter(function (n) { return !n.read; }).length;
    var pendingOffers = (state.incomingOffers || []).filter(function (o) { return o.status === 'pending'; }).length;

    var notifBadge = $('notif-badge');
    if (unread > 0) {
      notifBadge.textContent = unread > 99 ? '99+' : String(unread);
      notifBadge.classList.remove('hidden');
    } else {
      notifBadge.classList.add('hidden');
    }

    var transferBadge = $('transfer-badge');
    if (pendingOffers > 0) {
      transferBadge.textContent = String(pendingOffers);
      transferBadge.classList.remove('hidden');
    } else {
      transferBadge.classList.add('hidden');
    }

    var mediaBadge = $('media-badge');
    if (state.activeCrisis) {
      mediaBadge.textContent = '1';
      mediaBadge.classList.remove('hidden');
    } else {
      mediaBadge.classList.add('hidden');
    }

    var uclBadge = $('ucl-badge');
    if (uclBadge) {
      var pendingUcl = getPendingUserUclMatch();
      if (pendingUcl) {
        uclBadge.textContent = 'MAÇ';
        uclBadge.classList.remove('hidden');
      } else {
        uclBadge.classList.add('hidden');
      }
    }

    var socialBadge = $('social-badge');
    if (socialBadge) {
      var su = state.socialUnread || 0;
      if (su > 0) {
        socialBadge.textContent = su > 99 ? '99+' : String(su);
        socialBadge.classList.remove('hidden');
      } else {
        socialBadge.classList.add('hidden');
      }
    }
  }

  function switchTab(tabName) {
    if (!state) return;
    if (ui.activeTab === 'match' && tabName !== 'match' && state.liveMatch && !state.liveMatch.finished && !ui.matchPaused) {
      pauseLiveMatch();
      showToast('Maç sekmesinden ayrıldığın için karşılaşma duraklatıldı.', 'warning');
    }

    ui.activeTab = tabName;

    document.querySelectorAll('.view-section').forEach(function (sec) {
      sec.classList.remove('active');
    });
    var target = $('view-' + tabName);
    if (target) target.classList.add('active');

    document.querySelectorAll('.sub-nav-btn, .bottom-nav-btn').forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-tab') === tabName);
    });

    updateTopBar();
    renderCurrentTab();
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function renderCurrentTab() {
  switch (ui.activeTab) {
    case 'home':       renderHomeView(); break;
    case 'league':     renderLeagueView(); break;
    case 'ucl':        renderUclView(); break;
    case 'finance':    renderFinanceView(); break;
    case 'facilities': renderFacilitiesView(); break;
    case 'manager':    renderManagerView(); break;
    case 'media':      renderMediaView(); break;
    case 'social':
      if (window.GAME_SOCIAL) {
        window.GAME_SOCIAL.renderView($('view-social'), state, {
          showToast: showToast,
          saveGame: saveGame,
          updateTopBar: updateTopBar
        });
      }
      break;
    case 'squad':      renderSquadView(); break;
    case 'match':      renderMatchView(); break;
    case 'transfers':  renderTransfersView(); break;
  }
}

  // ==========================================================================
  // SEKME 1: ANA SAYFA
  // ==========================================================================
  function renderHomeView() {
    var club = getUserClub();
    var league = getLeagueById(club.leagueId);
    var standings = AI.getLeagueStandings(state.db.clubs, club.leagueId);
    var rank = standings.findIndex(function (c) { return c.id === club.id; }) + 1;
    var str = AI.getClubStrength(club, state.db.players);
    var winInfo = AI.isTransferWindowOpen(state.week, state.totalWeeks);
    var fix = getFixtureForUser(state.week);
    var pendingUcl = getPendingUserUclMatch();
    var pendingOffers = (state.incomingOffers || []).filter(function (o) { return o.status === 'pending'; }).length;

    var matchBannerHtml = '';
    if (state.week > state.totalWeeks || (state.week >= state.totalWeeks && isWeekFullyDone())) {
      matchBannerHtml =
        '<div class="glass-card next-match-banner">' +
          '<span class="badge-pill success">SEZON TAMAMLANDI</span>' +
          '<h2>' + state.season + '/' + (state.season + 1) + ' Sezonu Sona Erdi</h2>' +
          '<p class="muted-text">Takımın ' + esc(league.name) + ' mücadelesini <strong>' + rank + '. sırada</strong> bitirdi. Ödülleri görmek ve yeni sezona geçmek için tıkla.</p>' +
          '<button class="btn btn-primary btn-lg" id="home-btn-season-end">Sezon Özeti &amp; Yeni Sezon →</button>' +
        '</div>';
    } else if (state.weekPlayed && pendingUcl) {
      var uHome = state.db.clubs[pendingUcl.homeId];
      var uAway = state.db.clubs[pendingUcl.awayId];
      var agg = UCL.getTieAggregate(state.ucl, pendingUcl);
      matchBannerHtml =
        '<div class="glass-card next-match-banner" style="border-color:rgba(56,189,248,0.65);background:linear-gradient(135deg, rgba(15,35,88,0.92), rgba(7,13,32,0.95));">' +
          '<div class="news-item-top">' +
            '<span class="badge-pill info">★ UEFA ŞAMPİYONLAR LİGİ • ' + esc(pendingUcl.label) + '</span>' +
            (agg && agg.leg1ScoreText ? '<span class="badge-pill warning">' + esc(agg.leg1ScoreText) + '</span>' : '<span class="badge-pill accent">AVRUPA GECESİ</span>') +
          '</div>' +
          '<div class="matchup-row">' +
            '<div class="matchup-team">' + crestHtml(uHome, 'lg') + '<strong>' + esc(uHome.name) + '</strong><span class="muted-text">OVR ' + AI.getClubStrength(uHome, state.db.players).overall + '</span></div>' +
            '<div class="matchup-vs"><div class="vs-pill" style="border-color:#38bdf8;color:#7dd3fc;">UCL</div><span class="muted-text">' + (pendingUcl.stage === 'final' ? 'Tarafsız Saha' : (pendingUcl.homeId === club.id ? 'İç Saha' : 'Deplasman')) + '</span></div>' +
            '<div class="matchup-team">' + crestHtml(uAway, 'lg') + '<strong>' + esc(uAway.name) + '</strong><span class="muted-text">OVR ' + AI.getClubStrength(uAway, state.db.players).overall + '</span></div>' +
          '</div>' +
          '<div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">' +
            '<button class="btn btn-primary btn-lg" id="home-btn-ucl-match">Avrupa Maçını Başlat →</button>' +
            '<button class="btn btn-secondary" id="home-btn-squad">İlk 11\'i Düzenle</button>' +
          '</div>' +
        '</div>';
    } else if (fix) {
      var homeC = state.db.clubs[fix.homeId];
      var awayC = state.db.clubs[fix.awayId];
      var btnLabel = isWeekFullyDone()
        ? 'Sonraki Haftaya Geç (Hft ' + (state.week + 1) + ') →'
        : (state.liveMatch && !state.liveMatch.finished ? 'Canlı Maça Dön (' + state.liveMatch.minute + '\')' : 'Maç Gününü Başlat →');
      matchBannerHtml =
        '<div class="glass-card next-match-banner">' +
          '<div class="news-item-top">' +
            '<span class="badge-pill accent">' + esc(league.name) + ' • HAFTA ' + state.week + '</span>' +
            '<span class="badge-pill ' + (winInfo.open ? 'success' : 'info') + '">' + esc(winInfo.name) + '</span>' +
          '</div>' +
          '<div class="matchup-row">' +
            '<div class="matchup-team">' + crestHtml(homeC, 'lg') + '<strong>' + esc(homeC.name) + '</strong><span class="muted-text">OVR ' + AI.getClubStrength(homeC, state.db.players).overall + '</span></div>' +
            '<div class="matchup-vs"><div class="vs-pill">' + (fix.played ? (fix.homeGoals + ' - ' + fix.awayGoals) : 'VS') + '</div><span class="muted-text">' + (fix.played ? 'MAÇ SONUCU' : (fix.homeId === club.id ? 'İç Saha' : 'Deplasman')) + '</span></div>' +
            '<div class="matchup-team">' + crestHtml(awayC, 'lg') + '<strong>' + esc(awayC.name) + '</strong><span class="muted-text">OVR ' + AI.getClubStrength(awayC, state.db.players).overall + '</span></div>' +
          '</div>' +
          '<div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">' +
            '<button class="btn btn-primary btn-lg" id="home-btn-match">' + btnLabel + '</button>' +
            '<button class="btn btn-secondary" id="home-btn-squad">İlk 11\'i Düzenle</button>' +
          '</div>' +
        '</div>';
    }

    var alertsHtml = '';
    if (!state.weekPlayed && pendingUcl) {
      alertsHtml += '<div class="swap-hint-banner" style="border-color:rgba(56,189,248,0.55);background:rgba(37,99,235,0.16);color:#bae6fd;"><span><strong>★ Bu Hafta Avrupa Gecesi Var:</strong> Lig maçının ardından ' + esc(pendingUcl.label) + ' mücadelesine çıkacaksın.</span><button class="btn btn-sm btn-secondary" data-go-tab="ucl">UCL Tablosu</button></div>';
    }
    if (fix && !state.weekPlayed && global.GAME_EVENTS) {
      var homeDerby = global.GAME_EVENTS.getMatchDerbyInfo(fix, state.db.clubs[fix.homeId], state.db.clubs[fix.awayId], state);
      if (homeDerby.isDerby) {
        alertsHtml += '<div class="swap-hint-banner" style="border-color:rgba(239,68,68,0.65);background:rgba(127,29,29,0.28);color:#fecaca;"><span><strong>🔥 DERBİ HAFTASI:</strong> ' + esc(homeDerby.name) + ' yaklaşıyor! Prim belirleyip takımı ateşleyebilirsin.</span><button class="btn btn-sm btn-primary" data-go-tab="match">Maç Gününe Git</button></div>';
      }
    }
    if (state.pendingPlayerPress && !state.pendingPlayerPress.completed && global.GAME_EVENTS) {
      var ppObj = state.db.players[state.pendingPlayerPress.playerId];
      alertsHtml += '<div class="swap-hint-banner" style="border-color:rgba(168,85,247,0.6);background:rgba(88,28,135,0.28);color:#e9d5ff;"><span><strong>🎙️ Basın Toplantısı:</strong> ' + esc(ppObj ? ppObj.name : 'Oyuncun') + ' ile kameraların karşısına çıkmaya hazırsın.</span><button class="btn btn-sm btn-primary" id="home-btn-open-press">Toplantıya Çık</button></div>';
    }
    if (state.activeCrisis) {
      alertsHtml += '<div class="swap-hint-banner" style="border-color:rgba(245,158,11,0.55);"><span><strong>Aktif Kriz:</strong> ' + esc(state.activeCrisis.title) + '</span><button class="btn btn-sm btn-warning" data-go-tab="media">Yanıtla</button></div>';
    }
    if (pendingOffers > 0) {
      alertsHtml += '<div class="swap-hint-banner" style="border-color:rgba(56,189,248,0.55);background:rgba(56,189,248,0.12);color:#bae6fd;"><span><strong>' + pendingOffers + '</strong> adet resmi transfer teklifi yanıt bekliyor.</span><button class="btn btn-sm btn-primary" data-go-offers="1">İncele</button></div>';
    }

    var miniStandings = standings.slice(0, 6).map(function (c, i) {
      var isU = c.id === club.id ? 'is-user-club' : '';
      return '<tr class="' + isU + '"><td class="num-col">' + (i + 1) + '</td><td><div class="team-cell">' + crestHtml(c, 'xs') + esc(c.name) + '</div></td><td class="num-col">' + c.stats.played + '</td><td class="num-col">' + (c.stats.gf - c.stats.ga) + '</td><td class="num-col"><strong>' + c.stats.pts + '</strong></td></tr>';
    }).join('');

    var newsHtml = state.news.slice(0, 7).map(function (n) {
      var tagCls = n.tag === 'UCL' ? 'accent' : 'info';
      return '<div class="news-item"><div class="news-item-top"><span class="badge-pill ' + tagCls + '">' + esc(n.tag) + '</span><span class="muted-text">Hft ' + n.week + '</span></div><p>' + esc(n.text) + '</p></div>';
    }).join('') || '<p class="muted-text">Henüz haber yok.</p>';

    var uclMiniHtml = '';
    if (UCL && state.ucl) {
      var uclTable = UCL.getStandings(state.ucl, state.db.clubs);
      var uclRank = uclTable.findIndex(function (r) { return r.club.id === club.id; }) + 1;
      var uclStatusText = state.ucl.championId
        ? ('Şampiyon: ' + state.db.clubs[state.ucl.championId].name)
        : (uclRank > 0 ? ('Lig Aşaması ' + uclRank + '. / ' + uclTable.length + ' (' + uclTable[uclRank - 1].stats.pts + ' P)') : 'Bu sezon katılım yok (İlk 4 hedefi)');
      uclMiniHtml =
        '<div class="glass-card card-pad">' +
          '<div class="card-header"><h3 class="card-title"><span class="accent-bar"></span>UEFA Şampiyonlar Ligi</h3><button class="btn btn-sm btn-ghost" data-go-tab="ucl">Aç</button></div>' +
          '<p style="font-weight:700;font-size:0.9rem;margin-bottom:4px;">' + esc(uclStatusText) + '</p>' +
          '<p class="muted-text">36 Takımlı Lig Aşaması &amp; Eleme Ağacı • Müzedeki UCL: ' + (state.uclTrophies || 0) + '</p>' +
        '</div>';
    }

    $('view-home').innerHTML =
      alertsHtml +
      '<div class="grid-main-side">' +
        '<div class="stack">' +
          matchBannerHtml +
          '<div class="grid-4">' +
            '<div class="stat-tile"><span class="label">Lig Sırası</span><span class="val">' + rank + '. / ' + standings.length + '</span><span class="sub">Hedef: İlk ' + club.targetRank + '</span></div>' +
            '<div class="stat-tile"><span class="label">İlk 11 Gücü</span><span class="val">' + str.overall + '</span><span class="sub">Hücum ' + str.attack + ' • Sav ' + str.defense + '</span></div>' +
            '<div class="stat-tile"><span class="label">Kondisyon</span><span class="val">' + str.avgStamina + '%</span><span class="sub">Moral: ' + str.avgMorale + '%</span></div>' +
            '<div class="stat-tile"><span class="label">Maaş Yükü</span><span class="val">' + fmtMoney(club.annualWageBill) + '</span><span class="sub">' + club.roster.length + ' oyuncu + hoca</span></div>' +
          '</div>' +
          '<div class="glass-card card-pad">' +
            '<div class="card-header"><h3 class="card-title"><span class="accent-bar"></span>Kulüp &amp; Lig Haberleri</h3><button class="btn btn-sm btn-ghost" data-go-tab="transfers">Transfer Akışı</button></div>' +
            '<div class="news-list">' + newsHtml + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="stack">' +
          '<div class="glass-card card-pad">' +
            '<div class="card-header"><h3 class="card-title"><span class="accent-bar"></span>' + esc(league.name) + '</h3><button class="btn btn-sm btn-ghost" data-go-tab="league">Tümü</button></div>' +
            '<div class="table-wrap"><table class="data-table"><thead><tr><th class="num-col">#</th><th>Takım</th><th class="num-col">O</th><th class="num-col">AV</th><th class="num-col">P</th></tr></thead><tbody>' + miniStandings + '</tbody></table></div>' +
          '</div>' +
          uclMiniHtml +
          '<div class="glass-card card-pad">' +
            '<div class="card-header"><h3 class="card-title"><span class="accent-bar"></span>Hızlı Başkanlık İşlemleri</h3></div>' +
            '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">' +
              '<button class="btn btn-secondary btn-sm" data-go-tab="finance">Sponsorluklar</button>' +
              '<button class="btn btn-secondary btn-sm" data-go-tab="facilities">Tesis Geliştir</button>' +
              '<button class="btn btn-secondary btn-sm" data-go-tab="manager">Hoca Yönetimi</button>' +
              '<button class="btn btn-secondary btn-sm" data-go-tab="media">Medya &amp; Kriz</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';

    if ($('home-btn-match')) {
      $('home-btn-match').addEventListener('click', function () {
        if (isWeekFullyDone()) advanceToNextWeek();
        else switchTab('match');
      });
    }
    if ($('home-btn-ucl-match')) {
      $('home-btn-ucl-match').addEventListener('click', enterUclMatchScreen);
    }
    if ($('home-btn-squad')) {
      $('home-btn-squad').addEventListener('click', function () { switchTab('squad'); });
    }
    if ($('home-btn-season-end')) {
      $('home-btn-season-end').addEventListener('click', openSeasonEndModal);
    }
    if ($('home-btn-open-press') && global.GAME_EVENTS) {
      $('home-btn-open-press').addEventListener('click', function () {
        global.GAME_EVENTS.openPlayerPressConference(state, getEventHelpers());
      });
    }
    $('view-home').querySelectorAll('[data-go-tab]').forEach(function (b) {
      b.addEventListener('click', function () { switchTab(b.getAttribute('data-go-tab')); });
    });
    $('view-home').querySelectorAll('[data-go-offers]').forEach(function (b) {
      b.addEventListener('click', function () { ui.transferTab = 'offers'; switchTab('transfers'); });
    });
  }
  function getEventHelpers() {
    return {
      showToast: showToast,
      saveGame: saveGame,
      updateTopBar: updateTopBar,
      addNews: addNews,
      onPressFinished: function () { renderCurrentTab(); }
    };
  }

  // ==========================================================================
  // SEKME 2: LİG & FİKSTÜR
  // ==========================================================================
  function renderLeagueView() {
    var club = getUserClub();
    var viewLeagueId = ui.leagueSelectId || club.leagueId;
    var league = getLeagueById(viewLeagueId) || state.db.leagues[0];
    var standings = AI.getLeagueStandings(state.db.clubs, league.id);
    var rounds = state.fixtures[league.id] || [];
    var fw = clamp(ui.fixtureWeekView || state.week, 1, rounds.length || 1);

    var leagueOpts = state.db.leagues.map(function (l) {
      return '<option value="' + esc(l.id) + '" ' + (l.id === league.id ? 'selected' : '') + '>' + esc(l.flag + ' ' + l.name) + '</option>';
    }).join('');

    var bodyHtml = '';
    if (ui.leagueViewTab === 'standings') {
      var rows = standings.map(function (c, i) {
        var zoneCls = i === 0 ? 'zone-champ' : (i < league.euroSlots ? 'zone-euro' : (i >= standings.length - league.relegSlots ? 'zone-releg' : ''));
        var uCls = c.id === club.id ? 'is-user-club' : '';
        return (
          '<tr class="' + zoneCls + ' ' + uCls + '">' +
            '<td class="num-col">' + (i + 1) + '</td>' +
            '<td><div class="team-cell">' + crestHtml(c, 'xs') + '<span>' + esc(c.name) + '</span></div></td>' +
            '<td class="num-col">' + c.stats.played + '</td>' +
            '<td class="num-col">' + c.stats.won + '</td>' +
            '<td class="num-col">' + c.stats.drawn + '</td>' +
            '<td class="num-col">' + c.stats.lost + '</td>' +
            '<td class="num-col">' + c.stats.gf + ':' + c.stats.ga + '</td>' +
            '<td class="num-col">' + (c.stats.gf - c.stats.ga) + '</td>' +
            '<td class="num-col"><strong>' + c.stats.pts + '</strong></td>' +
          '</tr>'
        );
      }).join('');
      bodyHtml =
        '<div class="glass-card card-pad">' +
          '<div class="table-wrap"><table class="data-table"><thead><tr><th class="num-col">#</th><th>Kulüp</th><th class="num-col">O</th><th class="num-col">G</th><th class="num-col">B</th><th class="num-col">M</th><th class="num-col">A:Y</th><th class="num-col">AV</th><th class="num-col">P</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
          '<div style="display:flex;gap:14px;flex-wrap:wrap;margin-top:12px;font-size:0.74rem;" class="muted-text">' +
            '<span><strong style="color:#22c55e;">|</strong> Şampiyon + UCL</span>' +
            '<span><strong style="color:#38bdf8;">|</strong> UCL Bileti (İlk ' + league.euroSlots + ')</span>' +
            '<span><strong style="color:#ef4444;">|</strong> Düşme Hattı</span>' +
          '</div>' +
        '</div>';
    } else if (ui.leagueViewTab === 'fixtures') {
      var roundMatches = rounds[fw - 1] || [];
      var matchRows = roundMatches.map(function (m) {
        var h = state.db.clubs[m.homeId];
        var a = state.db.clubs[m.awayId];
        var isUser = m.homeId === club.id || m.awayId === club.id;
        return (
          '<div class="squad-row-card" style="cursor:default;' + (isUser ? 'border-color:var(--club-primary);' : '') + '">' +
            '<div class="team-cell" style="flex:1;justify-content:flex-end;text-align:right;"><span>' + esc(h.name) + '</span>' + crestHtml(h, 'xs') + '</div>' +
            '<div style="min-width:74px;text-align:center;font-weight:900;padding:4px 8px;border-radius:6px;background:rgba(5,8,20,0.8);">' + (m.played ? (m.homeGoals + ' - ' + m.awayGoals) : 'v') + '</div>' +
            '<div class="team-cell" style="flex:1;">' + crestHtml(a, 'xs') + '<span>' + esc(a.name) + '</span></div>' +
          '</div>'
        );
      }).join('');
      bodyHtml =
        '<div class="glass-card card-pad">' +
          '<div class="card-header">' +
            '<button class="btn btn-sm btn-secondary" id="fix-prev" ' + (fw <= 1 ? 'disabled' : '') + '>← Önceki Hafta</button>' +
            '<strong>Hafta ' + fw + ' / ' + rounds.length + '</strong>' +
            '<button class="btn btn-sm btn-secondary" id="fix-next" ' + (fw >= rounds.length ? 'disabled' : '') + '>Sonraki Hafta →</button>' +
          '</div>' +
          '<div class="stack" style="gap:8px;">' + matchRows + '</div>' +
        '</div>';
    } else {
      var scorers = AI.getTopScorers(state.db.players, state.db.clubs, league.id, 12);
      var assists = AI.getTopAssists(state.db.players, state.db.clubs, league.id, 12);
      var scRows = scorers.map(function (p, i) {
        var c = state.db.clubs[p.clubId];
        return '<tr><td class="num-col">' + (i + 1) + '</td><td><strong>' + esc(p.name) + '</strong></td><td>' + esc(c ? c.name : '-') + '</td><td class="num-col"><strong>' + p.goals + '</strong></td></tr>';
      }).join('') || '<tr><td colspan="4" class="muted-text" style="text-align:center;padding:18px;">Henüz gol kaydı yok.</td></tr>';
      var asRows = assists.map(function (p, i) {
        var c = state.db.clubs[p.clubId];
        return '<tr><td class="num-col">' + (i + 1) + '</td><td><strong>' + esc(p.name) + '</strong></td><td>' + esc(c ? c.name : '-') + '</td><td class="num-col"><strong>' + p.assists + '</strong></td></tr>';
      }).join('') || '<tr><td colspan="4" class="muted-text" style="text-align:center;padding:18px;">Henüz asist kaydı yok.</td></tr>';
      bodyHtml =
        '<div class="grid-2">' +
          '<div class="glass-card card-pad"><div class="card-header"><h3 class="card-title"><span class="accent-bar"></span>Gol Krallığı</h3></div><div class="table-wrap"><table class="data-table"><thead><tr><th class="num-col">#</th><th>Oyuncu</th><th>Kulüp</th><th class="num-col">Gol</th></tr></thead><tbody>' + scRows + '</tbody></table></div></div>' +
          '<div class="glass-card card-pad"><div class="card-header"><h3 class="card-title"><span class="accent-bar"></span>Asist Krallığı</h3></div><div class="table-wrap"><table class="data-table"><thead><tr><th class="num-col">#</th><th>Oyuncu</th><th>Kulüp</th><th class="num-col">Asist</th></tr></thead><tbody>' + asRows + '</tbody></table></div></div>' +
        '</div>';
    }

    $('view-league').innerHTML =
      '<div class="glass-card squad-toolbar">' +
        '<div class="sub-tabs" style="margin-bottom:0;">' +
          '<button class="sub-tab-btn ' + (ui.leagueViewTab === 'standings' ? 'active' : '') + '" data-ltab="standings">Puan Durumu</button>' +
          '<button class="sub-tab-btn ' + (ui.leagueViewTab === 'fixtures' ? 'active' : '') + '" data-ltab="fixtures">Fikstür &amp; Sonuçlar</button>' +
          '<button class="sub-tab-btn ' + (ui.leagueViewTab === 'leaders' ? 'active' : '') + '" data-ltab="leaders">Gol &amp; Asist Krallığı</button>' +
        '</div>' +
        '<select id="league-picker" style="width:auto;min-width:200px;">' + leagueOpts + '</select>' +
      '</div>' +
      bodyHtml;

    $('view-league').querySelectorAll('[data-ltab]').forEach(function (b) {
      b.addEventListener('click', function () {
        ui.leagueViewTab = b.getAttribute('data-ltab');
        renderLeagueView();
      });
    });
    $('league-picker').addEventListener('change', function (e) {
      ui.leagueSelectId = e.target.value;
      renderLeagueView();
    });
    if ($('fix-prev')) $('fix-prev').addEventListener('click', function () { ui.fixtureWeekView = Math.max(1, fw - 1); renderLeagueView(); });
    if ($('fix-next')) $('fix-next').addEventListener('click', function () { ui.fixtureWeekView = Math.min(rounds.length, fw + 1); renderLeagueView(); });
  }

  // ==========================================================================
  // SEKME 2B: UEFA ŞAMPİYONLAR LİGİ (36 TAKIMLI YENİ FORMAT)
  // ==========================================================================
  function renderUclView() {
    ensureUclInitialized(state);
    var ucl = state.ucl;
    var club = getUserClub();
    if (!UCL || !ucl) {
      $('view-ucl').innerHTML = '<div class="glass-card card-pad"><p class="muted-text">Şampiyonlar Ligi modülü yüklenemedi.</p></div>';
      return;
    }

    var standings = UCL.getStandings(ucl, state.db.clubs);
    var userRank = standings.findIndex(function (r) { return r.club.id === club.id; }) + 1;
    var pendingUcl = getPendingUserUclMatch();
    var nextSched = ucl.schedule.find(function (s) { return s.week >= state.week; }) || ucl.schedule[ucl.schedule.length - 1];

    var heroBanner = '';
    if (ucl.championId) {
      var champC = state.db.clubs[ucl.championId];
      var runC = ucl.runnerUpId ? state.db.clubs[ucl.runnerUpId] : null;
      heroBanner =
        '<div class="glass-card next-match-banner" style="margin-bottom:16px;border-color:rgba(250,204,21,0.65);background:linear-gradient(135deg, rgba(30,45,105,0.92), rgba(7,13,30,0.95));">' +
          '<div class="news-item-top"><span class="badge-pill warning">★ ' + state.season + '/' + (state.season + 1) + ' ŞAMPİYONLAR LİGİ ŞAMPİYONU</span><span class="badge-pill info">36 TAKIMLI FORMAT</span></div>' +
          '<div style="display:flex;align-items:center;gap:16px;flex-wrap:wrap;">' +
            crestHtml(champC, 'lg') +
            '<div><h2>' + esc(champC.name) + '</h2><p class="muted-text">Finalist: ' + esc(runC ? runC.name : '-') + '</p></div>' +
          '</div>' +
        '</div>';
    } else {
      var userBadgeText = userRank > 0
        ? ('Kulübün Sırası: ' + userRank + '. / ' + standings.length + (userRank <= 8 ? ' (Doğrudan Son 16)' : (userRank <= 24 ? ' (Play-Off Hattı)' : ' (Eleme Dışı)')))
        : 'Kulübün bu sezon UCL\'de yer almıyor — Ligde İlk 4\'e girerek bilet kazan!';
      var actionBtn = (state.weekPlayed && pendingUcl)
        ? '<button class="btn btn-primary" id="ucl-btn-play-now">★ ' + esc(pendingUcl.label) + ' Maçına Git →</button>'
        : '';
      heroBanner =
        '<div class="glass-card card-pad" style="margin-bottom:16px;border-color:rgba(56,189,248,0.45);background:linear-gradient(135deg, rgba(14,32,78,0.88), rgba(7,13,30,0.92));">' +
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">' +
            '<div>' +
              '<span class="badge-pill info">★ UEFA ŞAMPİYONLAR LİGİ • ' + state.season + '/' + (state.season + 1) + '</span>' +
              '<h2 style="margin-top:6px;font-size:1.15rem;">' + esc(userBadgeText) + '</h2>' +
              '<p class="muted-text" style="margin-top:2px;">Sıradaki Avrupa Gecesi: <strong>Hafta ' + nextSched.week + '</strong> — ' + esc(nextSched.label) + '</p>' +
            '</div>' +
            actionBtn +
          '</div>' +
        '</div>';
    }

    var bodyHtml = '';
    if (ui.uclTab === 'standings') {
      var rows = standings.map(function (row, idx) {
        var zCls = idx < 8 ? 'zone-champ' : (idx < 24 ? 'zone-euro' : 'zone-releg');
        var uCls = row.club.id === club.id ? 'is-user-club' : '';
        var lgObj = getLeagueById(row.club.leagueId);
        return (
          '<tr class="' + zCls + ' ' + uCls + '">' +
            '<td class="num-col">' + (idx + 1) + '</td>' +
            '<td><div class="team-cell">' + crestHtml(row.club, 'xs') + '<span>' + esc(row.club.name) + '</span> <span class="muted-text" style="font-size:0.7rem;">(' + esc(lgObj ? lgObj.flag : '') + ')</span></div></td>' +
            '<td class="num-col">' + row.stats.played + '</td>' +
            '<td class="num-col">' + row.stats.won + '</td>' +
            '<td class="num-col">' + row.stats.drawn + '</td>' +
            '<td class="num-col">' + row.stats.lost + '</td>' +
            '<td class="num-col">' + row.stats.gf + ':' + row.stats.ga + '</td>' +
            '<td class="num-col">' + (row.stats.gf - row.stats.ga) + '</td>' +
            '<td class="num-col"><strong>' + row.stats.pts + '</strong></td>' +
          '</tr>'
        );
      }).join('');
      bodyHtml =
        '<div class="glass-card card-pad">' +
          '<div class="table-wrap"><table class="data-table"><thead><tr><th class="num-col">#</th><th>Kulüp</th><th class="num-col">O</th><th class="num-col">G</th><th class="num-col">B</th><th class="num-col">M</th><th class="num-col">A:Y</th><th class="num-col">AV</th><th class="num-col">P</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
          '<div style="display:flex;gap:14px;flex-wrap:wrap;margin-top:12px;font-size:0.74rem;" class="muted-text">' +
            '<span><strong style="color:#22c55e;">|</strong> İlk 8: Doğrudan Son 16 (+11 M€)</span>' +
            '<span><strong style="color:#38bdf8;">|</strong> 9–24: Play-Off Turu</span>' +
            '<span><strong style="color:#ef4444;">|</strong> 25–36: Elendi</span>' +
          '</div>' +
        '</div>';
    } else if (ui.uclTab === 'knockouts') {
      var stages = [
        { key: 'final',   title: 'Büyük Final (Tek Maç)' },
        { key: 'sf',      title: 'Yarı Final (Çift Maç)' },
        { key: 'qf',      title: 'Çeyrek Final (Çift Maç)' },
        { key: 'r16',     title: 'Son 16 Turu (Çift Maç)' },
        { key: 'playoff', title: 'Son 16 Play-Off (9–24)' }
      ];
      var stageCards = stages.map(function (stInfo) {
        var ko = ucl.knockouts[stInfo.key];
        if (!ko) {
          return '<div class="glass-card card-pad"><div class="card-header"><h3 class="card-title"><span class="accent-bar"></span>' + stInfo.title + '</h3><span class="badge-pill info">HENÜZ OYNANMADI</span></div><p class="muted-text">Önceki aşama tamamlandığında eşleşmeler otomatik çekilecek.</p></div>';
        }
        if (stInfo.key === 'final') {
          var fm = ko[0][0];
          var fh = state.db.clubs[fm.homeId];
          var fa = state.db.clubs[fm.awayId];
          var scoreStr = fm.played ? (fm.homeGoals + ' - ' + fm.awayGoals + (fm.penHome != null ? ' (P: ' + fm.penHome + '-' + fm.penAway + ')' : '')) : 'VS';
          return (
            '<div class="glass-card card-pad" style="border-color:rgba(250,204,21,0.5);">' +
              '<div class="card-header"><h3 class="card-title"><span class="accent-bar"></span>' + stInfo.title + '</h3><span class="badge-pill warning">' + (fm.winnerId ? 'Şampiyon: ' + esc(state.db.clubs[fm.winnerId].name) : 'FİNAL') + '</span></div>' +
              '<div class="squad-row-card" style="cursor:default;">' +
                '<div class="team-cell" style="flex:1;justify-content:flex-end;"><span>' + esc(fh.name) + '</span>' + crestHtml(fh, 'sm') + '</div>' +
                '<strong style="padding:5px 12px;border-radius:8px;background:rgba(5,8,20,0.85);">' + scoreStr + '</strong>' +
                '<div class="team-cell" style="flex:1;">' + crestHtml(fa, 'sm') + '<span>' + esc(fa.name) + '</span></div>' +
              '</div>' +
            '</div>'
          );
        }
        var leg1Arr = ko[0] || [];
        var leg2Arr = ko[1] || [];
        var tiesHtml = leg1Arr.map(function (m1, idx) {
          var m2 = leg2Arr[idx];
          var cA = state.db.clubs[m1.homeId];
          var cB = state.db.clubs[m1.awayId];
          var isU = m1.homeId === club.id || m1.awayId === club.id;
          var aggA = (m1.played ? m1.homeGoals : 0) + (m2 && m2.played ? m2.awayGoals : 0);
          var aggB = (m1.played ? m1.awayGoals : 0) + (m2 && m2.played ? m2.homeGoals : 0);
          var legTxt = '1.M: ' + (m1.played ? (m1.homeGoals + '-' + m1.awayGoals) : '-') + ' • 2.M: ' + (m2 && m2.played ? (m2.homeGoals + '-' + m2.awayGoals) : '-');
          var penTxt = (m2 && m2.penHome != null) ? (' • Pen: ' + m2.penAway + '-' + m2.penHome) : '';
          var winBadge = (m2 && m2.winnerId) ? '<span class="badge-pill success" style="font-size:0.65rem;">Tur: ' + esc(state.db.clubs[m2.winnerId].short) + '</span>' : '';
          return (
            '<div class="squad-row-card" style="cursor:default;flex-direction:column;align-items:stretch;gap:6px;' + (isU ? 'border-color:var(--club-primary);' : '') + '">' +
              '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">' +
                '<div class="team-cell" style="flex:1;justify-content:flex-end;text-align:right;"><span>' + esc(cA.name) + '</span>' + crestHtml(cA, 'xs') + '</div>' +
                '<strong style="min-width:60px;text-align:center;padding:3px 8px;border-radius:6px;background:rgba(5,8,20,0.8);">' + (m1.played ? (aggA + ' - ' + aggB) : 'v') + '</strong>' +
                '<div class="team-cell" style="flex:1;">' + crestHtml(cB, 'xs') + '<span>' + esc(cB.name) + '</span></div>' +
              '</div>' +
              '<div style="display:flex;justify-content:space-between;align-items:center;font-size:0.73rem;" class="muted-text"><span>' + legTxt + penTxt + '</span>' + winBadge + '</div>' +
            '</div>'
          );
        }).join('');
        return '<div class="glass-card card-pad"><div class="card-header"><h3 class="card-title"><span class="accent-bar"></span>' + stInfo.title + '</h3></div><div class="grid-2">' + tiesHtml + '</div></div>';
      }).join('');
      bodyHtml = '<div class="stack">' + stageCards + '</div>';
    } else if (ui.uclTab === 'fixtures') {
      var sIdx = clamp(ui.uclRoundView, 0, ucl.schedule.length - 1);
      var sItem = ucl.schedule[sIdx];
      var mList = [];
      if (sItem.stage === 'league') {
        mList = ucl.leagueRounds[sItem.roundIndex] || [];
      } else if (ucl.knockouts[sItem.stage]) {
        mList = ucl.knockouts[sItem.stage][sItem.roundIndex] || [];
      }
      var listHtml = mList.map(function (m) {
        var h = state.db.clubs[m.homeId];
        var a = state.db.clubs[m.awayId];
        var isU = m.homeId === club.id || m.awayId === club.id;
        var sc = m.played ? (m.homeGoals + ' - ' + m.awayGoals + (m.penHome != null ? ' (P ' + m.penHome + '-' + m.penAway + ')' : '')) : 'v';
        return (
          '<div class="squad-row-card" style="cursor:default;' + (isU ? 'border-color:var(--club-primary);' : '') + '">' +
            '<div class="team-cell" style="flex:1;justify-content:flex-end;text-align:right;"><span>' + esc(h.name) + '</span>' + crestHtml(h, 'xs') + '</div>' +
            '<div style="min-width:86px;text-align:center;font-weight:900;padding:4px 8px;border-radius:6px;background:rgba(5,8,20,0.8);">' + sc + '</div>' +
            '<div class="team-cell" style="flex:1;">' + crestHtml(a, 'xs') + '<span>' + esc(a.name) + '</span></div>' +
          '</div>'
        );
      }).join('') || '<p class="muted-text" style="text-align:center;padding:24px;">Bu turun eşleşmeleri önceki turlar tamamlandığında belli olacak.</p>';
      bodyHtml =
        '<div class="glass-card card-pad">' +
          '<div class="card-header">' +
            '<button class="btn btn-sm btn-secondary" id="ucl-fix-prev" ' + (sIdx <= 0 ? 'disabled' : '') + '>← Önceki Tur</button>' +
            '<strong>' + esc(sItem.label) + ' (Hft ' + sItem.week + ')</strong>' +
            '<button class="btn btn-sm btn-secondary" id="ucl-fix-next" ' + (sIdx >= ucl.schedule.length - 1 ? 'disabled' : '') + '>Sonraki Tur →</button>' +
          '</div>' +
          '<div class="stack" style="gap:8px;">' + listHtml + '</div>' +
        '</div>';
    } else {
      var uScorers = UCL.getTopScorers(state.db.players, state.db.clubs, 12);
      var uAssists = UCL.getTopAssists(state.db.players, state.db.clubs, 12);
      var scRows = uScorers.map(function (p, i) {
        var c = state.db.clubs[p.clubId];
        return '<tr><td class="num-col">' + (i + 1) + '</td><td><strong>' + esc(p.name) + '</strong></td><td>' + esc(c ? c.name : '-') + '</td><td class="num-col"><strong>' + p.uclGoals + '</strong></td></tr>';
      }).join('') || '<tr><td colspan="4" class="muted-text" style="text-align:center;padding:18px;">Henüz UCL gol kaydı yok.</td></tr>';
      var asRows = uAssists.map(function (p, i) {
        var c = state.db.clubs[p.clubId];
        return '<tr><td class="num-col">' + (i + 1) + '</td><td><strong>' + esc(p.name) + '</strong></td><td>' + esc(c ? c.name : '-') + '</td><td class="num-col"><strong>' + p.uclAssists + '</strong></td></tr>';
      }).join('') || '<tr><td colspan="4" class="muted-text" style="text-align:center;padding:18px;">Henüz UCL asist kaydı yok.</td></tr>';
      bodyHtml =
        '<div class="grid-2">' +
          '<div class="glass-card card-pad"><div class="card-header"><h3 class="card-title"><span class="accent-bar"></span>UCL Gol Krallığı</h3></div><div class="table-wrap"><table class="data-table"><thead><tr><th class="num-col">#</th><th>Oyuncu</th><th>Kulüp</th><th class="num-col">Gol</th></tr></thead><tbody>' + scRows + '</tbody></table></div></div>' +
          '<div class="glass-card card-pad"><div class="card-header"><h3 class="card-title"><span class="accent-bar"></span>UCL Asist Krallığı</h3></div><div class="table-wrap"><table class="data-table"><thead><tr><th class="num-col">#</th><th>Oyuncu</th><th>Kulüp</th><th class="num-col">Asist</th></tr></thead><tbody>' + asRows + '</tbody></table></div></div>' +
        '</div>';
    }

    $('view-ucl').innerHTML =
      heroBanner +
      '<div class="glass-card squad-toolbar">' +
        '<div class="sub-tabs" style="margin-bottom:0;">' +
          '<button class="sub-tab-btn ' + (ui.uclTab === 'standings' ? 'active' : '') + '" data-utab="standings">Lig Aşaması (36)</button>' +
          '<button class="sub-tab-btn ' + (ui.uclTab === 'knockouts' ? 'active' : '') + '" data-utab="knockouts">Eleme Ağacı</button>' +
          '<button class="sub-tab-btn ' + (ui.uclTab === 'fixtures' ? 'active' : '') + '" data-utab="fixtures">Tur Fikstürü</button>' +
          '<button class="sub-tab-btn ' + (ui.uclTab === 'leaders' ? 'active' : '') + '" data-utab="leaders">UCL Krallık</button>' +
        '</div>' +
        '<span class="badge-pill info">Galibiyet +2.1 M€ • Şampiyon +6.5 M€</span>' +
      '</div>' +
      bodyHtml;

    if ($('ucl-btn-play-now')) {
      $('ucl-btn-play-now').addEventListener('click', enterUclMatchScreen);
    }
    $('view-ucl').querySelectorAll('[data-utab]').forEach(function (b) {
      b.addEventListener('click', function () {
        ui.uclTab = b.getAttribute('data-utab');
        renderUclView();
      });
    });
    if ($('ucl-fix-prev')) $('ucl-fix-prev').addEventListener('click', function () { ui.uclRoundView = Math.max(0, ui.uclRoundView - 1); renderUclView(); });
    if ($('ucl-fix-next')) $('ucl-fix-next').addEventListener('click', function () { ui.uclRoundView = Math.min(ucl.schedule.length - 1, ui.uclRoundView + 1); renderUclView(); });
  }

  function enterUclMatchScreen() {
    var pendingUcl = getPendingUserUclMatch();
    if (!pendingUcl) return switchTab('ucl');
    stopMatchTimer();
    state.liveMatch = null;
    state.liveMatchContext = 'ucl';
    ui.matchHalftimeShown = false;
    switchTab('match');
  }

  // ==========================================================================
  // SEKME 3: FİNANS & SPONSORLUK
  // ==========================================================================
  function renderFinanceView() {
    var club = getUserClub();
    var rep = AI.getClubReputation(club, state.db.players);
    var weeklyWage = r1(club.annualWageBill / state.totalWeeks);
    var sponsorTotal = 0;
    ['shirt', 'stadium', 'sleeve'].forEach(function (k) {
      if (club.sponsors[k]) sponsorTotal += club.sponsors[k].annualPay;
    });
    var ticketProj = calcTicketProjection(club);
    var ffpOk = club.budget >= -5 && (club.seasonNetTransfer || 0) >= -Math.max(40, club.annualWageBill * 0.9 + 25);

    var sponsorHtml = ['shirt', 'stadium', 'sleeve'].map(function (slotKey) {
      var slotTitle = slotKey === 'shirt' ? 'Forma Göğüs Sponsoru' : (slotKey === 'stadium' ? 'Stadyum İsim Hakkı' : 'Kol & Antrenman Kiti');
      var current = club.sponsors[slotKey];
      var options = DATA.SPONSORS[slotKey].map(function (sp) {
        var locked = rep < sp.minRep;
        var isCurrent = current && current.id === sp.id;
        return (
          '<div class="squad-row-card" style="cursor:default;">' +
            '<div>' +
              '<strong>' + esc(sp.name) + '</strong>' +
              '<div class="squad-row-meta">' + esc(sp.desc) + '</div>' +
              '<div class="squad-row-meta">Hedef Bonus: ' + esc(sp.bonusGoal) + ' (+' + sp.bonusPay + ' M€) • Min İtibar: ' + sp.minRep + '</div>' +
            '</div>' +
            '<div style="text-align:right;">' +
              '<div style="font-weight:800;color:#4ade80;margin-bottom:5px;">' + sp.annualPay + ' M€/yıl</div>' +
              (isCurrent
                ? '<span class="badge-pill success">AKTİF</span>'
                : '<button class="btn btn-sm ' + (locked ? 'btn-ghost' : 'btn-primary') + '" data-sign-sponsor="' + slotKey + ':' + sp.id + '" ' + (locked ? 'disabled' : '') + '>' + (locked ? 'İtibar Yetersiz' : (current ? 'Değiştir' : 'İmzala')) + '</button>') +
            '</div>' +
          '</div>'
        );
      }).join('');
      return '<div class="glass-card card-pad"><div class="card-header"><h3 class="card-title"><span class="accent-bar"></span>' + slotTitle + '</h3><span class="badge-pill ' + (current ? 'success' : 'warning') + '">' + (current ? esc(current.name) : 'Boş') + '</span></div><div class="stack" style="gap:8px;">' + options + '</div></div>';
    }).join('');

    var ledgerRows = (state.ledger || []).slice(0, 16).map(function (l) {
      var pos = l.amount >= 0;
      return '<tr><td>Hft ' + l.week + '</td><td>' + esc(l.label) + '</td><td class="num-col" style="font-weight:800;color:' + (pos ? '#4ade80' : '#f87171') + ';">' + (pos ? '+' : '') + fmtMoney(l.amount) + '</td></tr>';
    }).join('');

    $('view-finance').innerHTML =
      '<div class="stack">' +
        '<div class="grid-4">' +
          '<div class="stat-tile"><span class="label">Mevcut Kasa</span><span class="val" style="color:' + (club.budget >= 0 ? '#4ade80' : '#f87171') + ';">' + fmtMoney(club.budget) + '</span><span class="sub">Kulüp İtibarı: ' + rep + '</span></div>' +
          '<div class="stat-tile"><span class="label">Yıllık Maaş Gideri</span><span class="val">' + fmtMoney(club.annualWageBill) + '</span><span class="sub">Haftalık ~' + fmtMoney(weeklyWage) + '</span></div>' +
          '<div class="stat-tile"><span class="label">Yıllık Sponsorluk</span><span class="val" style="color:#7dd3fc;">' + fmtMoney(sponsorTotal) + '</span><span class="sub">3 aktif slot</span></div>' +
          '<div class="stat-tile"><span class="label">FFP Durumu</span><span class="val" style="color:' + (ffpOk ? '#4ade80' : '#f87171') + ';">' + (ffpOk ? 'DENGELİ' : 'RİSKLİ') + '</span><span class="sub">Net Transfer: ' + fmtMoney(club.seasonNetTransfer || 0) + '</span></div>' +
        '</div>' +

        '<div class="glass-card card-pad">' +
          '<div class="card-header"><h3 class="card-title"><span class="accent-bar"></span>İç Saha Bilet Fiyatı Stratejisi</h3><span class="badge-pill info">Kapasite: ' + club.stadiumCap.toLocaleString('tr-TR') + '</span></div>' +
          '<div class="grid-2" style="align-items:center;">' +
            '<div>' +
              '<label for="ticket-slider">Bilet Fiyatı: <strong id="ticket-val-label">' + club.ticketPrice + ' €</strong></label>' +
              '<input type="range" id="ticket-slider" min="10" max="120" step="2" value="' + club.ticketPrice + '" />' +
              '<p class="muted-text" style="margin-top:6px;">Yüksek fiyat maç başı geliri artırabilir ama tribün doluluğunu ve taraftar desteğini düşürebilir.</p>' +
            '</div>' +
            '<div class="grid-2">' +
              '<div class="stat-tile"><span class="label">Tahmini Doluluk</span><span class="val" id="ticket-fill-val">%' + ticketProj.fillRate + '</span><span class="sub" id="ticket-att-val">' + ticketProj.attendance.toLocaleString('tr-TR') + ' seyirci</span></div>' +
              '<div class="stat-tile"><span class="label">Tahmini Hasılat</span><span class="val" id="ticket-rev-val" style="color:#4ade80;">' + fmtMoney(ticketProj.revenue) + '</span><span class="sub">İç saha maç başı</span></div>' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="grid-3">' + sponsorHtml + '</div>' +

        '<div class="glass-card card-pad">' +
          '<div class="card-header"><h3 class="card-title"><span class="accent-bar"></span>Son Finansal Hareketler</h3></div>' +
          '<div class="table-wrap"><table class="data-table"><thead><tr><th>Hafta</th><th>Açıklama</th><th class="num-col">Tutar</th></tr></thead><tbody>' + ledgerRows + '</tbody></table></div>' +
        '</div>' +
      '</div>';

    $('ticket-slider').addEventListener('input', function (e) {
      club.ticketPrice = parseInt(e.target.value, 10);
      var proj = calcTicketProjection(club);
      $('ticket-val-label').textContent = club.ticketPrice + ' €';
      $('ticket-fill-val').textContent = '%' + proj.fillRate;
      $('ticket-att-val').textContent = proj.attendance.toLocaleString('tr-TR') + ' seyirci';
      $('ticket-rev-val').textContent = fmtMoney(proj.revenue);
    });
    $('ticket-slider').addEventListener('change', function () { saveGame(); });

    $('view-finance').querySelectorAll('[data-sign-sponsor]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var parts = btn.getAttribute('data-sign-sponsor').split(':');
        var slot = parts[0];
        var spId = parts[1];
        var sp = DATA.SPONSORS[slot].find(function (x) { return x.id === spId; });
        if (!sp) return;
        var upfront = r1(sp.annualPay * 0.45);
        club.sponsors[slot] = sp;
        club.budget = r1(club.budget + upfront);
        state.board = clamp(state.board + 3, 5, 100);
        addLedger('Sponsorluk Ön Ödeme (' + sp.name + ')', upfront);
        addNews('TİCARİ', club.name + ', ' + sp.name + ' ile yıllık ' + sp.annualPay + ' M€ değerinde sponsorluk anlaşması imzaladı!');
        if (global.GAME_SFX) global.GAME_SFX.play('cash', 0.9);
        showToast(sp.name + ' ile anlaşıldı! Kasaya +' + fmtMoney(upfront) + ' ön ödeme girdi.', 'success');
        saveGame();
        updateTopBar();
        renderFinanceView();
      });
    });
  }

  // ==========================================================================
  // SEKME 4: TESİSLER & ALTYAPI
  // ==========================================================================
  function renderFacilitiesView() {
    var club = getUserClub();
    var cards = DATA.FACILITIES_CONFIG.map(function (cfg) {
      var lvl = club.facilities[cfg.key] || 1;
      var maxed = lvl >= 5;
      var cost = r1(cfg.baseCost * Math.pow(cfg.costMult, lvl - 1));
      var pct = Math.round((lvl / 5) * 100);
      return (
        '<div class="glass-card card-pad stack">' +
          '<div class="news-item-top">' +
            '<h3 style="font-size:1.05rem;">' + esc(cfg.name) + '</h3>' +
            '<span class="badge-pill ' + (maxed ? 'success' : 'accent') + '">Seviye ' + lvl + ' / 5</span>' +
          '</div>' +
          '<div class="progress-track"><div class="progress-fill ' + (maxed ? 'green' : '') + '" style="width:' + pct + '%;"></div></div>' +
          '<p class="muted-text">' + esc(cfg.desc) + '</p>' +
          (cfg.key === 'stadium' ? '<div class="muted-text">Mevcut Kapasite: <strong style="color:#fff;">' + club.stadiumCap.toLocaleString('tr-TR') + '</strong></div>' : '') +
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:auto;">' +
            '<strong>' + (maxed ? 'MAKSİMUM' : fmtMoney(cost)) + '</strong>' +
            (maxed
              ? '<span class="badge-pill success">TAMAMLANDI</span>'
              : '<button class="btn btn-primary btn-sm" data-upgrade-fac="' + cfg.key + '">Yükselt → Sv ' + (lvl + 1) + '</button>') +
          '</div>' +
        '</div>'
      );
    }).join('');

    $('view-facilities').innerHTML =
      '<div class="glass-card card-pad" style="margin-bottom:16px;">' +
        '<div class="card-header"><h3 class="card-title"><span class="accent-bar"></span>Kulüp Tesisleri &amp; Altyapı Yatırımları</h3><span class="badge-pill info">Bütçe: ' + fmtMoney(club.budget) + '</span></div>' +
        '<p class="muted-text">Tesis yatırımları uzun vadede bilet gelirini, genç oyuncu kalitesini, kondisyon toparlanmasını ve sakatlık direncini doğrudan artırır.</p>' +
      '</div>' +
      '<div class="grid-2">' + cards + '</div>';

    $('view-facilities').querySelectorAll('[data-upgrade-fac]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var key = btn.getAttribute('data-upgrade-fac');
        var cfg = DATA.FACILITIES_CONFIG.find(function (c) { return c.key === key; });
        var lvl = club.facilities[key] || 1;
        if (!cfg || lvl >= 5) return;
        var cost = r1(cfg.baseCost * Math.pow(cfg.costMult, lvl - 1));
        if (club.budget < cost) {
          showToast('Bu yükseltme için yeterli bütçen yok (' + fmtMoney(cost) + ' gerekli).', 'danger');
          return;
        }
        club.budget = r1(club.budget - cost);
        club.facilities[key] = lvl + 1;
        if (key === 'stadium') {
          club.stadiumCap = Math.round(club.stadiumCap * 1.12);
        }
        state.fans = clamp(state.fans + 4, 5, 100);
        state.board = clamp(state.board + 4, 5, 100);
        addLedger(cfg.name + ' Yükseltme (Sv ' + (lvl + 1) + ')', -cost);
        addNews('YATIRIM', club.name + ', ' + cfg.name + ' yatırımını Seviye ' + (lvl + 1) + ' düzeyine çıkardı.');
        showToast(cfg.name + ' Seviye ' + (lvl + 1) + ' oldu!', 'success');
        saveGame();
        updateTopBar();
        renderFacilitiesView();
      });
    });
  }

  // ==========================================================================
  // SEKME 5: TEKNİK DİREKTÖR
  // ==========================================================================
  function renderManagerView() {
    var club = getUserClub();
    var m = club.manager;
    var severance = r1(Math.max(0.8, m.wage * 0.65));

    var poolHtml = DATA.MANAGERS_POOL.filter(function (cand) {
      return cand.name !== m.name;
    }).map(function (cand) {
      return (
        '<div class="squad-row-card" style="cursor:default;">' +
          '<div>' +
            '<strong>' + esc(cand.name) + '</strong> ' +
            '<span class="ovr-badge ' + getOvrClass(cand.rating) + '" style="margin-left:4px;">' + cand.rating + '</span>' +
            '<div class="squad-row-meta">Oyun Tarzı: ' + esc(cand.style) + ' • Maaş: ' + fmtMoney(cand.wage) + '/yıl</div>' +
          '</div>' +
          '<div style="text-align:right;">' +
            '<div class="muted-text" style="font-size:0.75rem;margin-bottom:4px;">İmza: ' + fmtMoney(cand.signFee) + '</div>' +
            '<button class="btn btn-sm btn-primary" data-hire-mgr="' + esc(cand.id) + '">Anlaş</button>' +
          '</div>' +
        '</div>'
      );
    }).join('');

    $('view-manager').innerHTML =
      '<div class="stack">' +
        '<div class="glass-card card-pad">' +
          '<div class="card-header"><h3 class="card-title"><span class="accent-bar"></span>Mevcut Teknik Direktör</h3><span class="badge-pill accent">' + esc(m.style) + '</span></div>' +
          '<div class="grid-4" style="align-items:center;">' +
            '<div class="stat-tile"><span class="label">Teknik Direktör</span><span class="val" style="font-size:1.05rem;">' + esc(m.name) + '</span><span class="sub">Genel Güç: ' + m.rating + '</span></div>' +
            '<div class="stat-tile"><span class="label">Yıllık Maaş</span><span class="val">' + fmtMoney(m.wage) + '</span><span class="sub">Tazminat: ' + fmtMoney(severance) + '</span></div>' +
            '<div class="stat-tile"><span class="label">Yönetim Güveni</span><span class="val">%' + Math.round(m.trust || 75) + '</span><span class="sub">Sezon Hedefi: İlk ' + club.targetRank + '</span></div>' +
            '<div style="display:flex;flex-direction:column;gap:8px;">' +
              '<button class="btn btn-success btn-sm" id="btn-back-manager">Açık Destek Ver (-0.3 M€)</button>' +
              '<button class="btn btn-secondary btn-sm" id="btn-set-target">Hedefi Revize Et</button>' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="glass-card card-pad">' +
          '<div class="card-header"><h3 class="card-title"><span class="accent-bar"></span>Teknik Direktör Piyasası</h3><span class="muted-text">Yeni hoca seçildiğinde mevcut hocanın tazminatı ödenir.</span></div>' +
          '<div class="grid-2">' + poolHtml + '</div>' +
        '</div>' +
      '</div>';

    $('btn-back-manager').addEventListener('click', function () {
      if (club.budget < 0.3) {
        showToast('Yeterli bütçe yok.', 'danger');
        return;
      }
      club.budget = r1(club.budget - 0.3);
      m.trust = clamp((m.trust || 75) + 12, 10, 100);
      state.fans = clamp(state.fans + 2, 5, 100);
      club.roster.forEach(function (pid) {
        var p = state.db.players[pid];
        if (p) p.morale = clamp((p.morale || 75) + 4, 30, 99);
      });
      addLedger('Teknik Ekip Destek & Prim', -0.3);
      addNews('KULÜP', 'Başkan ' + state.presidentName + ', ' + m.name + ' için tam destek açıklaması yaptı.');
      showToast('Teknik direktöre güven tazelendi, takım morali arttı!', 'success');
      saveGame();
      updateTopBar();
      renderManagerView();
    });

    $('btn-set-target').addEventListener('click', function () {
      var opts = [1, 2, 4, 6, 10].map(function (t) {
        return '<button class="btn btn-secondary" data-new-target="' + t + '">İlk ' + t + '</button>';
      }).join('');
      openModal(
        'Sezon Hedefi Belirle',
        '<p class="muted-text">Yönetim ve taraftar beklentisini yeni bir sıraya güncelle. İlk 4 bitirmek bir sonraki sezon Şampiyonlar Ligi bileti kazandırır.</p><div style="display:flex;gap:8px;flex-wrap:wrap;">' + opts + '</div>',
        '<button class="btn btn-ghost" id="btn-target-cancel">Vazgeç</button>'
      );
      $('btn-target-cancel').addEventListener('click', closeModal);
      $('modal-body').querySelectorAll('[data-new-target]').forEach(function (b) {
        b.addEventListener('click', function () {
          var nt = parseInt(b.getAttribute('data-new-target'), 10);
          var diff = club.targetRank - nt;
          club.targetRank = nt;
          if (diff > 0) state.fans = clamp(state.fans + 3, 5, 100);
          else if (diff < 0) state.fans = clamp(state.fans - 4, 5, 100);
          closeModal();
          showToast('Sezon hedefi İlk ' + nt + ' olarak güncellendi.', 'info');
          saveGame();
          updateTopBar();
          renderManagerView();
        });
      });
    });

    $('view-manager').querySelectorAll('[data-hire-mgr]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-hire-mgr');
        var cand = DATA.MANAGERS_POOL.find(function (c) { return c.id === id; });
        if (!cand) return;
        var totalCost = r1(severance + cand.signFee);
        if (club.budget < totalCost) {
          showToast('Toplam maliyet (' + fmtMoney(totalCost) + ': tazminat + imza parası) bütçeni aşıyor.', 'danger');
          return;
        }
        club.budget = r1(club.budget - totalCost);
        var oldName = m.name;
        club.manager = { name: cand.name, style: cand.style, rating: cand.rating, wage: cand.wage, trust: 82 };
        if (window.GAME_SOCIAL) window.GAME_SOCIAL.onManagerHired(state, cand);
        AI.recalcClubWageBill(club, state.db.players);
        state.fans = clamp(state.fans + (cand.rating >= 82 ? 7 : 3), 5, 100);
        addLedger('Teknik Direktör Değişikliği (' + cand.name + ')', -totalCost);
        addNews('SON DAKİKA', club.name + ', ' + oldName + ' ile yollarını ayırıp ' + cand.name + ' ile anlaştı!');
        addNotification('club', 'Yeni Teknik Direktör!', cand.name + ' takımın başına geçti.');
        showToast(cand.name + ' göreve başladı!', 'success');
        saveGame();
        updateTopBar();
        renderManagerView();
      });
    });
  }

  // ==========================================================================
  // SEKME 6: MEDYA & KRİZLER
  // ==========================================================================
  function renderMediaView() {
    var club = getUserClub();
    var crisisHtml = '';
    if (state.activeCrisis) {
      var cr = state.activeCrisis;
      var choicesHtml = cr.choices.map(function (ch, idx) {
        return '<button type="button" class="crisis-choice-btn" data-crisis-idx="' + idx + '"><strong>' + esc(ch.label) + '</strong><span>' + esc(ch.hint) + '</span></button>';
      }).join('');
      crisisHtml =
        '<div class="glass-card crisis-card">' +
          '<span class="badge-pill warning">' + esc(cr.tag) + '</span>' +
          '<h2 style="margin-top:8px;">' + esc(cr.title) + '</h2>' +
          '<p style="margin-top:6px;color:#e2e8f0;">' + esc(cr.desc) + '</p>' +
          '<div class="crisis-choices">' + choicesHtml + '</div>' +
        '</div>';
    } else {
      crisisHtml =
        '<div class="glass-card card-pad" style="text-align:center;padding:30px;">' +
          '<span class="badge-pill success">ORTAM SAKİN</span>' +
          '<h3 style="margin-top:10px;">Bekleyen Aktif Kriz Yok</h3>' +
          '<p class="muted-text" style="margin-top:4px;">Yeni haftalarda medya ve soyunma odası gelişmeleri burada görünecek.</p>' +
        '</div>';
    }

    var canAct = (state.mediaActionCooldown || 0) <= 0;
    var historyHtml = (state.resolvedCrises || []).slice(0, 6).map(function (rc) {
      return '<div class="news-item"><div class="news-item-top"><strong>' + esc(rc.title) + '</strong><span class="muted-text">Hft ' + rc.week + '</span></div><p class="muted-text">Karar: ' + esc(rc.chosen) + '</p></div>';
    }).join('') || '<p class="muted-text">Henüz çözülmüş kriz kaydı yok.</p>';

    $('view-media').innerHTML =
      '<div class="stack">' +
        crisisHtml +
        '<div class="glass-card card-pad">' +
          '<div class="card-header"><h3 class="card-title"><span class="accent-bar"></span>Başkanlık İletişim &amp; PR Hamleleri</h3><span class="badge-pill ' + (canAct ? 'success' : 'warning') + '">' + (canAct ? 'KULLANIMA HAZIR' : state.mediaActionCooldown + ' HFT BEKLEME') + '</span></div>' +
          '<div class="grid-3">' +
            '<button class="btn btn-secondary" data-pr="fans" ' + (!canAct ? 'disabled' : '') + '>Taraftar Buluşması (-0.3 M€ • Taraftar +7)</button>' +
            '<button class="btn btn-secondary" data-pr="morale" ' + (!canAct ? 'disabled' : '') + '>Takım Moral Yemeği (-0.4 M€ • Moral +8)</button>' +
            '<button class="btn btn-secondary" data-pr="board" ' + (!canAct ? 'disabled' : '') + '>Yönetim Raporu (Ücretsiz • Yönetim +5)</button>' +
          '</div>' +
        '</div>' +
        '<div class="glass-card card-pad">' +
          '<div class="card-header"><h3 class="card-title"><span class="accent-bar"></span>Geçmiş Kararlar</h3></div>' +
          '<div class="news-list">' + historyHtml + '</div>' +
        '</div>' +
      '</div>';

    $('view-media').querySelectorAll('[data-crisis-idx]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var idx = parseInt(btn.getAttribute('data-crisis-idx'), 10);
        resolveActiveCrisis(idx);
      });
    });

    $('view-media').querySelectorAll('[data-pr]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var type = btn.getAttribute('data-pr');
        if (type === 'fans') {
          if (club.budget < 0.3) return showToast('Bütçe yetersiz.', 'danger');
          club.budget = r1(club.budget - 0.3);
          state.fans = clamp(state.fans + 7, 5, 100);
          addLedger('Taraftar Buluşması & Organizasyon', -0.3);
          showToast('Taraftar buluşması büyük ilgi gördü (+7 Taraftar).', 'success');
        } else if (type === 'morale') {
          if (club.budget < 0.4) return showToast('Bütçe yetersiz.', 'danger');
          club.budget = r1(club.budget - 0.4);
          club.roster.forEach(function (pid) {
            var p = state.db.players[pid];
            if (p) p.morale = clamp((p.morale || 75) + 8, 30, 99);
          });
          addLedger('Takım Moral Yemeği', -0.4);
          showToast('Takımda yüzler gülüyor (+8 Moral).', 'success');
        } else {
          state.board = clamp(state.board + 5, 5, 100);
          showToast('Yönetim kurulu şeffaf rapordan memnun (+5 Yönetim).', 'success');
        }
        state.mediaActionCooldown = 2;
        saveGame();
        updateTopBar();
        renderMediaView();
      });
    });
  }

  function resolveActiveCrisis(choiceIdx) {
    var cr = state.activeCrisis;
    if (!cr || !cr.choices[choiceIdx]) return;
    var choice = cr.choices[choiceIdx];
    var eff = choice.effects || {};
    var club = getUserClub();

    if (eff.fans) state.fans = clamp(state.fans + eff.fans, 5, 100);
    if (eff.board) state.board = clamp(state.board + eff.board, 5, 100);
    if (eff.budget) {
      club.budget = r1(club.budget + eff.budget);
      addLedger('Kriz / Medya: ' + cr.title, eff.budget);
    }
    if (eff.morale) {
      club.roster.forEach(function (pid) {
        var p = state.db.players[pid];
        if (p) p.morale = clamp((p.morale || 75) + eff.morale, 30, 99);
      });
    }
    if (eff.stamina) {
      club.roster.forEach(function (pid) {
        var p = state.db.players[pid];
        if (p) p.stamina = clamp((p.stamina || 85) + eff.stamina, 35, 100);
      });
    }
    if (eff.promoteYouth) {
      var isTR = club.leagueId === 'super_lig';
      var posArr = ['STP', 'SLB', 'SĞB', 'MO', 'MOO', 'SLK', 'SĞK', 'SNT'];
      var yp = DATA.generatePlayer(posArr[Math.floor(Math.random() * posArr.length)], 18, Math.min(79, 68 + (club.facilities.academy || 1) * 2), isTR, club.id);
      state.db.players[yp.id] = yp;
      club.roster.push(yp.id);
      AI.recalcClubWageBill(club, state.db.players);
      showToast('Altyapıdan ' + yp.name + ' (' + yp.pos + ', OVR ' + yp.ovr + ') A takıma yükseldi!', 'success');
    }

    state.resolvedCrises.unshift({ week: state.week, title: cr.title, chosen: choice.label });
    addNews(cr.tag, cr.title + ' → Karar: ' + choice.label);
    state.activeCrisis = null;
    showToast('Karar uygulandı.', 'info');
    saveGame();
    updateTopBar();
    renderMediaView();
  }

  // ==========================================================================
  // SEKME 7: TAKIMIM (DİZİLİŞ, GÖRSEL SAHA, İLK 11 & YEDEK DEĞİŞİMİ)
  // ==========================================================================
  function renderSquadView() {
    var club = getUserClub();
    AI.ensureValidLineup(club, state.db.players, false);
    var slots = DATA.FORMATIONS[club.formation] || DATA.FORMATIONS['4-2-3-1'];
    var str = AI.getClubStrength(club, state.db.players);

    var formationOpts = Object.keys(DATA.FORMATIONS).map(function (fm) {
      return '<option value="' + fm + '" ' + (club.formation === fm ? 'selected' : '') + '>' + fm + '</option>';
    }).join('');

    var pitchPlayersHtml = slots.map(function (slot, idx) {
      var info = AI.getSlotInfo(club, idx, state.db.players);
      var p = info.player;
      if (!p) return '';
      var isSel = ui.squadSwap && ui.squadSwap.zone === 'pitch' && ui.squadSwap.slotIdx === idx;
      var cls = 'pitch-player' + (isSel ? ' selected-swap' : '') + (info.isOutOfPos ? ' out-of-pos' : '') + (p.injuredWeeks > 0 ? ' injured-player' : '');
      var warnDot = p.injuredWeeks > 0
        ? '<span class="pp-warn-dot inj" title="Sakat: ' + p.injuredWeeks + ' hafta">!</span>'
        : (info.isOutOfPos ? '<span class="pp-warn-dot" title="Mevki uyumsuzluğu">!</span>' : '');
      var lastName = p.name.split(' ').slice(-1)[0];
      var stam = p.stamina || 90;

      return (
        '<button type="button" class="' + cls + '" style="left:' + slot.x + '%;top:' + slot.y + '%;" data-pitch-slot="' + idx + '" data-pid="' + esc(p.id) + '" title="' + esc(p.name) + ' (' + p.pos + ' -> ' + slot.pos + ')">' +
          warnDot +
          '<div class="pp-top">' +
            '<span class="pp-slot">' + slot.pos + (p.pos !== slot.pos ? ' (' + p.pos + ')' : '') + '</span>' +
            '<span class="pp-ovr ' + (info.isOutOfPos ? 'penalized' : '') + '">' + info.effectiveOvr + '</span>' +
          '</div>' +
          '<div class="pp-name">' + esc(lastName) + '</div>' +
          '<div class="pp-stamina"><div class="pp-stamina-fill" style="width:' + stam + '%;background:' + getStaminaColor(stam) + ';"></div></div>' +
        '</button>'
      );
    }).join('');

    var lineupSet = {};
    club.lineup.forEach(function (pid) { lineupSet[pid] = true; });
    var benchPlayers = club.roster
      .filter(function (pid) { return !lineupSet[pid] && state.db.players[pid]; })
      .map(function (pid) { return state.db.players[pid]; })
      .sort(function (a, b) { return b.ovr - a.ovr; });

    var benchHtml = benchPlayers.map(function (p) {
      var isSel = ui.squadSwap && ui.squadSwap.zone === 'bench' && ui.squadSwap.playerId === p.id;
      var stam = p.stamina || 90;
      return (
        '<div class="squad-row-card ' + (isSel ? 'selected-swap' : '') + '" data-bench-pid="' + esc(p.id) + '">' +
          '<div class="squad-row-left">' +
            '<span class="pos-tag ' + getPosGroupClass(p.pos) + '">' + p.pos + '</span>' +
            '<div class="squad-row-info">' +
              '<div class="squad-row-name">' + esc(p.name) + (p.injuredWeeks > 0 ? ' <span class="badge-pill danger" style="font-size:0.62rem;">SAKAT ' + p.injuredWeeks + 'H</span>' : '') + '</div>' +
              '<div class="squad-row-meta">Yaş ' + p.age + ' • Kondisyon %' + stam + ' • ' + fmtMoney(p.value) + '</div>' +
            '</div>' +
          '</div>' +
          '<div class="squad-row-right">' +
            '<span class="ovr-badge ' + getOvrClass(p.ovr) + '">' + p.ovr + '</span>' +
          '</div>' +
        '</div>'
      );
    }).join('') || '<p class="muted-text">Yedek kulübesinde oyuncu yok.</p>';

    var swapBanner = '';
    if (ui.squadSwap) {
      var sp = state.db.players[ui.squadSwap.playerId];
      swapBanner =
        '<div class="swap-hint-banner">' +
          '<span><strong>' + esc(sp ? sp.name : '') + '</strong> seçildi — yer değiştirmek istediğin diğer oyuncuya tıkla.</span>' +
          '<button class="btn btn-sm btn-ghost" id="btn-cancel-swap">İptal</button>' +
        '</div>';
    }

    $('view-squad').innerHTML =
      '<div class="glass-card squad-toolbar">' +
        '<div class="squad-toolbar-left">' +
          '<label for="formation-select" style="margin:0;">Diziliş:</label>' +
          '<select id="formation-select" class="formation-select">' + formationOpts + '</select>' +
          '<span class="badge-pill accent">OVR ' + str.overall + '</span>' +
          '<span class="badge-pill info">HÜC ' + str.attack + ' / ORT ' + str.midfield + ' / SAV ' + str.defense + '</span>' +
        '</div>' +
        '<div class="squad-toolbar-right">' +
          '<button class="btn btn-secondary btn-sm" id="btn-auto-lineup">En İyi 11\'i Otomatik Kur</button>' +
          '<button class="btn btn-primary btn-sm" id="btn-squad-to-match">Maça Git →</button>' +
        '</div>' +
      '</div>' +
      swapBanner +
      '<div class="squad-layout">' +
        '<div class="glass-card pitch-wrapper">' +
          '<div class="tactical-pitch">' +
            '<div class="pitch-lines">' +
              '<div class="pitch-halfway"></div>' +
              '<div class="pitch-center-circle"></div>' +
              '<div class="pitch-box-top"></div>' +
              '<div class="pitch-box-bottom"></div>' +
            '</div>' +
            pitchPlayersHtml +
          '</div>' +
          '<div class="muted-text" style="margin-top:10px;display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px;font-size:0.75rem;">' +
            '<span>Yer değiştirmek için önce bir oyuncuya, ardından diğerine tıkla.</span>' +
            '<span><strong style="color:#f59e0b;">Turuncu:</strong> Yanlış Mevki • <strong style="color:#ef4444;">Kırmızı:</strong> Sakat</span>' +
          '</div>' +
        '</div>' +
        '<div class="glass-card card-pad">' +
          '<div class="card-header"><h3 class="card-title"><span class="accent-bar"></span>Yedek Kulübesi &amp; Kadro (' + benchPlayers.length + ')</h3></div>' +
          '<div class="bench-list">' + benchHtml + '</div>' +
        '</div>' +
      '</div>';

    $('formation-select').addEventListener('change', function (e) {
      club.formation = e.target.value;
      ui.squadSwap = null;
      AI.autoPickLineup(club, state.db.players);
      saveGame();
      showToast('Diziliş ' + club.formation + ' olarak güncellendi.', 'info');
      renderSquadView();
    });

    $('btn-auto-lineup').addEventListener('click', function () {
      ui.squadSwap = null;
      AI.autoPickLineup(club, state.db.players);
      saveGame();
      showToast('En iyi 11 otomatik olarak sahaya dizildi.', 'success');
      renderSquadView();
    });

    $('btn-squad-to-match').addEventListener('click', function () { switchTab('match'); });
    if ($('btn-cancel-swap')) {
      $('btn-cancel-swap').addEventListener('click', function () { ui.squadSwap = null; renderSquadView(); });
    }

    $('view-squad').querySelectorAll('[data-pitch-slot]').forEach(function (el) {
      el.addEventListener('click', function () {
        var slotIdx = parseInt(el.getAttribute('data-pitch-slot'), 10);
        var pid = el.getAttribute('data-pid');
        handleSquadSwapClick('pitch', slotIdx, pid);
      });
    });

    $('view-squad').querySelectorAll('[data-bench-pid]').forEach(function (el) {
      el.addEventListener('click', function () {
        var pid = el.getAttribute('data-bench-pid');
        handleSquadSwapClick('bench', null, pid);
      });
    });
  }

  function handleSquadSwapClick(zone, slotIdx, playerId) {
    var club = getUserClub();
    if (!ui.squadSwap) {
      ui.squadSwap = { zone: zone, slotIdx: slotIdx, playerId: playerId };
      renderSquadView();
      return;
    }

    if (ui.squadSwap.playerId === playerId) {
      ui.squadSwap = null;
      renderSquadView();
      return;
    }

    var first = ui.squadSwap;
    if (first.zone === 'pitch' && zone === 'pitch') {
      var tmp = club.lineup[first.slotIdx];
      club.lineup[first.slotIdx] = club.lineup[slotIdx];
      club.lineup[slotIdx] = tmp;
      showToast('Sahadaki iki oyuncunun yeri değiştirildi.', 'info');
    } else if (first.zone === 'pitch' && zone === 'bench') {
      club.lineup[first.slotIdx] = playerId;
      showToast((state.db.players[playerId].name) + ' ilk 11\'e alındı!', 'success');
    } else if (first.zone === 'bench' && zone === 'pitch') {
      club.lineup[slotIdx] = first.playerId;
      showToast((state.db.players[first.playerId].name) + ' ilk 11\'e alındı!', 'success');
    } else {
      ui.squadSwap = { zone: zone, slotIdx: slotIdx, playerId: playerId };
      renderSquadView();
      return;
    }

    ui.squadSwap = null;
    saveGame();
    renderSquadView();
  }

  // ==========================================================================
  // SEKME 8: MAÇ EKRANI (LİG + UEFA ŞAMPİYONLAR LİGİ CANLI MOTORU)
  // ==========================================================================
  function stopMatchTimer() {
    if (ui.matchTimer) {
      clearInterval(ui.matchTimer);
      ui.matchTimer = null;
    }
  }

  function startMatchLoop() {
    stopMatchTimer();
    if (!state || !state.liveMatch || state.liveMatch.finished) return;
    var wasPaused = ui.matchPaused;
    ui.matchPaused = false;
    if (wasPaused && global.GAME_SFX) {
      global.GAME_SFX.startCrowd(!!state.liveMatch.isDerby);
    }
    var delay = SPEED_MS[ui.matchSpeed] || 820;
    ui.matchTimer = setInterval(function () {
      if (!state || !state.liveMatch || state.liveMatch.finished) {
        stopMatchTimer();
        return;
      }
      var prevHalftime = state.liveMatch.halftimeDone;
      var newEvents = AI.simulateMatchMinute(state.liveMatch, state) || [];

      if (global.GAME_SFX && newEvents.length > 0) {
        newEvents.forEach(function (ev) {
          global.GAME_SFX.playMatchEvent(ev);
        });
      }

      if (!prevHalftime && state.liveMatch.halftimeDone && !ui.matchHalftimeShown) {
        ui.matchHalftimeShown = true;
        pauseLiveMatch();
        showToast('İlk yarı sona erdi! İstersen oyuncu değişikliği yapıp devam edebilirsin.', 'info');
        if (global.GAME_LOCKER) {
          global.GAME_LOCKER.openHalftimeTalk(state, getLockerHelpers());
        }
      }

      if (state.liveMatch.finished) {
        stopMatchTimer();
        if (global.GAME_SFX) global.GAME_SFX.stopCrowd();
        ui.matchPaused = true;
        completeCurrentMatch();
        if (!state.sacked && global.GAME_LOCKER && state.liveMatch && !state.liveMatch.postMatchTalkDone) {
          setTimeout(function () {
            if (state && !state.sacked && state.liveMatch && state.liveMatch.finished && !state.liveMatch.postMatchTalkDone) {
              global.GAME_LOCKER.openPostMatchTalk(state, getLockerHelpers());
            }
          }, 650);
        }
      }

      if (ui.activeTab === 'match') {
        renderMatchView();
      }
    }, delay);
  }

  function pauseLiveMatch() {
    stopMatchTimer();
    ui.matchPaused = true;
    if (global.GAME_SFX) global.GAME_SFX.stopCrowd();
  }

  function setMatchSpeed(spd) {
    ui.matchSpeed = spd;
    if (!ui.matchPaused && state && state.liveMatch && !state.liveMatch.finished) {
      startMatchLoop();
    }
    if (ui.activeTab === 'match') renderMatchView();
  }

  function renderMatchView() {
    var club = getUserClub();
    var league = getLeagueById(club.leagueId);
    var pendingUcl = getPendingUserUclMatch();

    if (state.week > state.totalWeeks) {
      $('view-match').innerHTML =
        '<div class="glass-card card-pad" style="text-align:center;padding:38px 20px;">' +
          '<span class="badge-pill success">SEZON BİTTİ</span>' +
          '<h2 style="margin-top:12px;">' + state.season + '/' + (state.season + 1) + ' Sezonu Tamamlandı!</h2>' +
          '<p class="muted-text" style="margin:8px 0 18px;">Lig ve UEFA Şampiyonlar Ligi sezon sonu raporunu görmek için tıkla.</p>' +
          '<button class="btn btn-primary btn-lg" id="btn-match-open-season-end">Sezon Özeti &amp; Yeni Sezon →</button>' +
        '</div>';
      $('btn-match-open-season-end').addEventListener('click', openSeasonEndModal);
      return;
    }

    var isUclMode = state.liveMatch
      ? (state.liveMatchContext === 'ucl')
      : (state.weekPlayed && !!pendingUcl);

    var activeFix = isUclMode ? (UCL ? UCL.getUserUclMatchForWeek(state, state.week) : null) : getFixtureForUser(state.week);

    if (!activeFix) {
      $('view-match').innerHTML = '<div class="glass-card card-pad"><p>Bu hafta maçınız bulunmuyor (BAY).</p><button class="btn btn-primary" id="btn-skip-bye">Sonraki Haftaya Geç</button></div>';
      $('btn-skip-bye').addEventListener('click', advanceToNextWeek);
      return;
    }

    var homeC = state.db.clubs[activeFix.homeId];
    var awayC = state.db.clubs[activeFix.awayId];

    if (!state.liveMatch) {
      var derbyInfo = (!isUclMode && global.GAME_EVENTS)
        ? global.GAME_EVENTS.getMatchDerbyInfo(activeFix, homeC, awayC, state)
        : { isDerby: false, name: '', intensity: 0 };
      if (derbyInfo.isDerby && global.GAME_EVENTS) {
        global.GAME_EVENTS.maybePlayDerbyIntro(state, derbyInfo, homeC, awayC);
      }
      var preExtrasHtml = global.GAME_EVENTS
        ? global.GAME_EVENTS.renderPreMatchExtrasHtml(state, activeFix, derbyInfo, isUclMode)
        : '';
      var hStr = AI.getClubStrength(homeC, state.db.players);
      var aStr = AI.getClubStrength(awayC, state.db.players);
      var proj = calcTicketProjection(homeC);
      var headerLeft = isUclMode
        ? ('★ UEFA ŞAMPİYONLAR LİGİ • ' + esc(activeFix.label))
        : (esc(league.name) + ' • Hafta ' + state.week);
      var uclAgg = isUclMode && UCL ? UCL.getTieAggregate(state.ucl, activeFix) : null;
      var headerRight = isUclMode
        ? (uclAgg && uclAgg.leg1ScoreText ? esc(uclAgg.leg1ScoreText) : (activeFix.stage === 'final' ? 'Büyük Final • Tarafsız Saha' : 'Avrupa Gecesi'))
        : (activeFix.homeId === club.id ? ('Tahmini Tribün: ' + proj.attendance.toLocaleString('tr-TR') + ' (%' + proj.fillRate + ')') : 'Deplasman Mücadelesi');
      var uclStyle = isUclMode ? 'style="border-color:rgba(56,189,248,0.65);"' : '';

      $('view-match').innerHTML =
        preExtrasHtml +
        '<div class="glass-card scoreboard-card" ' + uclStyle + '>' +
          '<div class="scoreboard-top"><span style="' + (isUclMode ? 'color:#7dd3fc;font-weight:700;' : '') + '">' + headerLeft + '</span><span>' + headerRight + '</span></div>' +
          '<div class="scoreboard-main">' +
            '<div class="sb-team">' + crestHtml(homeC, 'xl') + '<div class="sb-team-name">' + esc(homeC.name) + '</div><span class="badge-pill info">OVR ' + hStr.overall + '</span></div>' +
            '<div class="sb-center"><div class="sb-score">0 - 0</div><span class="sb-clock paused">' + (isUclMode ? 'AVRUPA GECESİ' : 'MAÇ ÖNCESİ') + '</span></div>' +
            '<div class="sb-team">' + crestHtml(awayC, 'xl') + '<div class="sb-team-name">' + esc(awayC.name) + '</div><span class="badge-pill info">OVR ' + aStr.overall + '</span></div>' +
          '</div>' +
          '<div class="match-controls-bar">' +
            '<button class="btn btn-primary btn-lg" id="btn-kickoff">Başlama Düdüğü (Canlı Maç)</button>' +
            '<button class="btn btn-secondary btn-lg" id="btn-instant-sim">Maçı Anında Simüle Et</button>' +
            '<button class="btn btn-ghost" id="btn-match-edit-squad">Kadroyu Gözden Geçir</button>' +
          '</div>' +
        '</div>' +
        '<div class="glass-card card-pad"><p class="muted-text" style="text-align:center;">Canlı maç sırasında hızı <strong>0.5x / 1x / 2x / 4x</strong> olarak anlık değiştirebilir, oyunu duraklatıp kenardan <strong>oyuncu değişikliği</strong> yapabilir veya maçı anında bitirebilirsin.</p></div>';

      $('btn-kickoff').addEventListener('click', function () {
        ui.matchHalftimeShown = false;
        ui.matchPaused = true;
        state.liveMatchContext = isUclMode ? 'ucl' : 'league';
        state.liveMatch = AI.createLiveMatch(state, activeFix, homeC, awayC);
        if (global.GAME_SFX) global.GAME_SFX.play('whistle', 1.0);
        startMatchLoop();
        renderMatchView();
      });

      $('btn-instant-sim').addEventListener('click', function () {
        ui.matchHalftimeShown = true;
        state.liveMatchContext = isUclMode ? 'ucl' : 'league';
        state.liveMatch = AI.createLiveMatch(state, activeFix, homeC, awayC);
        AI.fastFinishLiveMatch(state.liveMatch, state);
        pauseLiveMatch();
        if (global.GAME_SFX) global.GAME_SFX.play('whistle', 0.9);
        completeCurrentMatch();
        renderMatchView();
      });

      $('btn-match-edit-squad').addEventListener('click', function () { switchTab('squad'); });
      if (global.GAME_EVENTS) {
        global.GAME_EVENTS.bindPreMatchExtras(state, activeFix, derbyInfo, isUclMode, getEventHelpers());
      }
      return;
    }

    var lm = state.liveMatch;
    var st = lm.stats;
    var isUserHome = lm.homeId === club.id;
    var userSide = isUserHome ? 'home' : 'away';
    var clockLabel = lm.finished ? 'MS' : (lm.minute === 45 && ui.matchPaused ? 'İY' : (lm.minute > 90 ? '90+' + (lm.minute - 90) + "'" : lm.minute + "'"));
    var clockCls = 'sb-clock' + (lm.finished ? ' finished' : (ui.matchPaused ? ' paused' : ''));

    var scorersH = lm.scorersHome.map(function (s) { return esc(s.name.split(' ').slice(-1)[0]) + ' ' + s.label; }).join(', ');
    var scorersA = lm.scorersAway.map(function (s) { return esc(s.name.split(' ').slice(-1)[0]) + ' ' + s.label; }).join(', ');

    var topTitle = isUclMode
      ? ('★ UEFA ŞAMPİYONLAR LİGİ • ' + esc(activeFix.label))
      : (esc(league.name) + ' • Hafta ' + state.week);

    var liveAggNote = '';
    if (isUclMode && activeFix.leg === 2 && UCL) {
      var liveAgg = UCL.getTieAggregate(state.ucl, activeFix);
      if (liveAgg) {
        var curH = (liveAgg.homeFromLeg1 || 0) + lm.homeGoals;
        var curA = (liveAgg.awayFromLeg1 || 0) + lm.awayGoals;
        liveAggNote = '<span class="badge-pill info" style="margin-top:2px;">Toplam Skor: ' + curH + ' - ' + curA + '</span>';
      }
    }
    var penNote = lm.penHome != null
      ? '<span class="badge-pill warning" style="margin-top:2px;">PENALTILAR: ' + lm.penHome + ' - ' + lm.penAway + '</span>'
      : '';

    function dualStatRow(label, hVal, aVal, isPct) {
      var hNum = Number(hVal) || 0;
      var aNum = Number(aVal) || 0;
      var total = hNum + aNum;
      var hPct = total > 0 ? Math.round((hNum / total) * 100) : 50;
      return (
        '<div class="stat-compare-row">' +
          '<div class="stat-compare-nums"><span>' + hVal + (isPct ? '%' : '') + '</span><span class="stat-label">' + label + '</span><span>' + aVal + (isPct ? '%' : '') + '</span></div>' +
          '<div class="stat-dual-bar"><div class="stat-dual-home" style="width:' + hPct + '%;"></div><div class="stat-dual-away" style="width:' + (100 - hPct) + '%;"></div></div>' +
        '</div>'
      );
    }

    var commHtml = lm.events.slice().reverse().map(function (ev) {
      return '<div class="comm-item ' + esc(ev.type) + '"><span class="comm-min">' + esc(ev.label) + '</span><span>' + esc(ev.text) + '</span></div>';
    }).join('');

    var controlsHtml = '';
    if (!lm.finished) {
      var speeds = [0.5, 1, 2, 4].map(function (spd) {
        return '<button class="speed-btn ' + (ui.matchSpeed === spd ? 'active' : '') + '" data-spd="' + spd + '">' + spd + 'x</button>';
      }).join('');
      controlsHtml =
        '<div class="match-controls-bar">' +
          '<button class="btn ' + (ui.matchPaused ? 'btn-success' : 'btn-warning') + ' btn-sm" id="btn-toggle-pause">' + (ui.matchPaused ? '▶ Devam Et' : '⏸ Duraklat') + '</button>' +
          speeds +
          (lm.halftimeDone && !lm.halftimeTalkDone ? '<button class="btn btn-primary btn-sm" id="btn-halftime-talk">🎙️ Soyunma Odası (İY)</button>' : '') +
          '<button class="btn btn-secondary btn-sm" id="btn-open-sub">⇄ Oyuncu Değiştir (' + (isUserHome ? lm.subsUsedHome : lm.subsUsedAway) + '/' + lm.maxSubs + ')</button>' +
          '<button class="btn btn-danger-outline btn-sm" id="btn-finish-now">Maçı Anında Bitir</button>' +
        '</div>';
    } else {
      var nextBtnHtml = '';
      if (!isUclMode && pendingUcl) {
        nextBtnHtml = '<button class="btn btn-primary btn-lg" id="btn-go-ucl-night">★ Avrupa Gecesi: ' + esc(pendingUcl.label) + ' →</button>';
      } else if (state.week >= state.totalWeeks) {
        nextBtnHtml = '<button class="btn btn-primary btn-lg" id="btn-after-match-next">Sezon Özetini Gör →</button>';
      } else {
        nextBtnHtml = '<button class="btn btn-primary btn-lg" id="btn-after-match-next">Sonraki Haftaya Geç (Hft ' + (state.week + 1) + ') →</button>';
      }
      controlsHtml =
        '<div class="match-controls-bar">' +
          nextBtnHtml +
          '<button class="btn ' + (lm.postMatchTalkDone ? 'btn-ghost' : 'btn-warning') + '" id="btn-postmatch-talk" ' + (lm.postMatchTalkDone ? 'disabled' : '') + '>' + (lm.postMatchTalkDone ? '✓ Konuşma Yapıldı' : '🎙️ Soyunma Odası Konuşması') + '</button>' +
          '<button class="btn btn-secondary" id="btn-after-match-table">' + (isUclMode ? 'UCL Tablosunu Gör' : 'Puan Durumunu Gör') + '</button>' +
        '</div>';
    }

    var otherMatchesHtml = '';
    if (lm.finished) {
      if (isUclMode && state.lastUclResults && state.lastUclResults.length > 0) {
        var uRows = state.lastUclResults.slice(0, 12).map(function (r) {
          var penStr = r.penHome != null ? ' (P ' + r.penHome + '-' + r.penAway + ')' : '';
          return '<div class="squad-row-card" style="cursor:default;"><span>' + esc(r.homeName) + '</span><strong>' + r.homeGoals + ' - ' + r.awayGoals + penStr + '</strong><span>' + esc(r.awayName) + '</span></div>';
        }).join('');
        otherMatchesHtml = '<div class="glass-card card-pad" style="margin-top:16px;"><div class="card-header"><h3 class="card-title"><span class="accent-bar"></span>Gecenin Diğer UCL Sonuçları</h3></div><div class="grid-2">' + uRows + '</div></div>';
      } else if (!isUclMode && state.lastWeekResults && state.lastWeekResults.length > 0) {
        var rows = state.lastWeekResults.filter(function (r) { return r.leagueId === club.leagueId; }).map(function (r) {
          return '<div class="squad-row-card" style="cursor:default;"><span>' + esc(r.homeName) + '</span><strong>' + r.homeGoals + ' - ' + r.awayGoals + '</strong><span>' + esc(r.awayName) + '</span></div>';
        }).join('');
        otherMatchesHtml = '<div class="glass-card card-pad" style="margin-top:16px;"><div class="card-header"><h3 class="card-title"><span class="accent-bar"></span>Hafta ' + state.week + ' Diğer Lig Sonuçları</h3></div><div class="grid-2">' + rows + '</div></div>';
      }
    }

    $('view-match').innerHTML =
      '<div class="glass-card scoreboard-card" ' + (isUclMode ? 'style="border-color:rgba(56,189,248,0.65);"' : '') + '>' +
        '<div class="scoreboard-top"><span style="' + (isUclMode ? 'color:#7dd3fc;font-weight:700;' : '') + '">' + topTitle + '</span><span>Hız: ' + ui.matchSpeed + 'x • Hakem Uzatması: +' + lm.stoppage + '\'</span></div>' +
        '<div class="scoreboard-main">' +
          '<div class="sb-team">' + crestHtml(homeC, 'lg') + '<div class="sb-team-name">' + esc(homeC.name) + '</div><div class="sb-scorers">' + scorersH + '</div></div>' +
          '<div class="sb-center"><div class="sb-score">' + lm.homeGoals + ' - ' + lm.awayGoals + '</div><span class="' + clockCls + '">' + clockLabel + '</span>' + liveAggNote + penNote + '</div>' +
          '<div class="sb-team">' + crestHtml(awayC, 'lg') + '<div class="sb-team-name">' + esc(awayC.name) + '</div><div class="sb-scorers">' + scorersA + '</div></div>' +
        '</div>' +
        '<div class="progress-track" style="margin-top:14px;"><div class="progress-fill green" style="width:' + Math.min(100, Math.round((lm.minute / lm.maxMinute) * 100)) + '%;"></div></div>' +
        controlsHtml +
      '</div>' +
      '<div class="grid-main-side">' +
        '<div class="glass-card card-pad">' +
          '<div class="card-header"><h3 class="card-title"><span class="accent-bar"></span>Dakika Dakika Maç Anlatımı</h3></div>' +
          '<div class="commentary-feed">' + commHtml + '</div>' +
        '</div>' +
        '<div class="glass-card card-pad">' +
          '<div class="card-header"><h3 class="card-title"><span class="accent-bar"></span>Canlı İstatistikler</h3></div>' +
          '<div class="stat-compare-list">' +
            dualStatRow('Topla Oynama', st.possessionHome, st.possessionAway, true) +
            dualStatRow('Toplam Şut', st.shotsHome, st.shotsAway, false) +
            dualStatRow('İsabetli Şut', st.onTargetHome, st.onTargetAway, false) +
            dualStatRow('Gol Beklentisi (xG)', st.xgHome.toFixed(2), st.xgAway.toFixed(2), false) +
            dualStatRow('Korner', st.cornersHome, st.cornersAway, false) +
            dualStatRow('Faul', st.foulsHome, st.foulsAway, false) +
            dualStatRow('Sarı Kart', st.yellowsHome, st.yellowsAway, false) +
            dualStatRow('Kırmızı Kart', st.redsHome, st.redsAway, false) +
          '</div>' +
        '</div>' +
      '</div>' +
      otherMatchesHtml;

    if ($('btn-toggle-pause')) {
      $('btn-toggle-pause').addEventListener('click', function () {
        if (ui.matchPaused) startMatchLoop();
        else pauseLiveMatch();
        renderMatchView();
      });
    }
    $('view-match').querySelectorAll('[data-spd]').forEach(function (b) {
      b.addEventListener('click', function () { setMatchSpeed(parseFloat(b.getAttribute('data-spd'))); });
    });
    if ($('btn-open-sub')) {
      $('btn-open-sub').addEventListener('click', function () {
        pauseLiveMatch();
        openLiveSubModal(lm, userSide);
      });
    }
    if ($('btn-finish-now')) {
      $('btn-finish-now').addEventListener('click', function () {
        pauseLiveMatch();
        AI.fastFinishLiveMatch(lm, state);
        completeCurrentMatch();
        renderMatchView();
      });
    }
    if ($('btn-go-ucl-night')) {
      $('btn-go-ucl-night').addEventListener('click', enterUclMatchScreen);
    }
    if ($('btn-after-match-next')) {
      $('btn-after-match-next').addEventListener('click', function () {
        if (state.week >= state.totalWeeks) openSeasonEndModal();
        else advanceToNextWeek();
      });
    }
    if ($('btn-after-match-table')) {
      $('btn-after-match-table').addEventListener('click', function () { switchTab(isUclMode ? 'ucl' : 'league'); });
    }
    if ($('btn-halftime-talk')) {
      $('btn-halftime-talk').addEventListener('click', function () {
        pauseLiveMatch();
        if (global.GAME_LOCKER) global.GAME_LOCKER.openHalftimeTalk(state, getLockerHelpers());
      });
    }
    if ($('btn-postmatch-talk')) {
      $('btn-postmatch-talk').addEventListener('click', function () {
        if (global.GAME_LOCKER) global.GAME_LOCKER.openPostMatchTalk(state, getLockerHelpers());
      });
    }
  }

  function getLockerHelpers() {
    return {
      openModal: openModal,
      closeModal: closeModal,
      showToast: showToast,
      saveGame: saveGame,
      updateTopBar: updateTopBar,
      addLedger: addLedger,
      addNews: addNews,
      onDone: function () {
        if (ui.activeTab === 'match') renderMatchView();
      },
      onResumeMatch: function () {
        startMatchLoop();
        if (ui.activeTab === 'match') renderMatchView();
      }
    };
  }

  function openLiveSubModal(lm, side) {
    var isHome = side === 'home';
    var pitchIds = isHome ? lm.homePitchIds : lm.awayPitchIds;
    var benchIds = isHome ? lm.homeBenchIds : lm.awayBenchIds;
    var used = isHome ? lm.subsUsedHome : lm.subsUsedAway;

    if (used >= lm.maxSubs) {
      showToast('Tüm oyuncu değişiklik hakların (' + lm.maxSubs + ') doldu!', 'warning');
      return;
    }

    var pitchHtml = pitchIds.map(function (pid) {
      var p = state.db.players[pid];
      if (!p || lm.redCardedIds[pid]) return '';
      return '<option value="' + esc(pid) + '">' + esc(p.pos + ' • ' + p.name + ' (OVR ' + p.ovr + ', %' + (p.stamina || 90) + ')') + '</option>';
    }).join('');

    var benchHtml = benchIds.map(function (pid) {
      var p = state.db.players[pid];
      if (!p || lm.subbedOutIds[pid]) return '';
      return '<option value="' + esc(pid) + '">' + esc(p.pos + ' • ' + p.name + ' (OVR ' + p.ovr + ', %' + (p.stamina || 90) + ')') + '</option>';
    }).join('');

    openModal(
      'Oyuncu Değişikliği (' + used + '/' + lm.maxSubs + ')',
      '<div class="stack">' +
        '<div><label>Oyundan Çıkacak Oyuncu (Sahadaki)</label><select id="sub-out-select">' + pitchHtml + '</select></div>' +
        '<div><label>Oyuna Girecek Oyuncu (Yedek)</label><select id="sub-in-select">' + benchHtml + '</select></div>' +
      '</div>',
      '<button class="btn btn-ghost" id="sub-cancel">İptal</button><button class="btn btn-primary" id="sub-confirm">Değişikliği Yap</button>'
    );

    $('sub-cancel').addEventListener('click', closeModal);
    $('sub-confirm').addEventListener('click', function () {
      var outId = $('sub-out-select').value;
      var inId = $('sub-in-select').value;
      var res = AI.makeLiveSubstitution(lm, side, outId, inId, state);
      if (res.ok) {
        closeModal();
        showToast('Oyuncu değişikliği yapıldı.', 'success');
        renderMatchView();
      } else {
        showToast(res.message, 'danger');
      }
    });
  }

  function payMatchGoalBonuses(lm, club) {
    if (!lm || !lm.playerStats || !club) return;
    var totalBonus = 0;
    var details = [];
    Object.keys(lm.playerStats).forEach(function (pid) {
      var st = lm.playerStats[pid];
      var p = state.db.players[pid];
      if (!p || p.clubId !== club.id || !st || !st.goals || !p.goalBonus || p.goalBonus <= 0) return;
      var amt = Math.round(st.goals * p.goalBonus * 100) / 100;
      totalBonus += amt;
      details.push(p.name + ' (' + st.goals + ' gol)');
    });
    if (totalBonus > 0) {
      var rounded = r1(totalBonus);
      if (rounded > 0) {
        club.budget = r1(club.budget - rounded);
        addLedger('Oyuncu Gol Primleri: ' + details.join(', '), -rounded);
        showToast('Gol primi ödendi: -' + fmtMoney(rounded), 'info');
      }
    }
  }

  function settleMatchWinBonus(club, didWin, context, isDerby) {
    var wb = state.matchWinBonus;
    if (!wb || wb.week !== state.week || wb.context !== context) return;
    state.matchWinBonus = null;

    if (didWin && wb.amount > 0) {
      var oldBudget = club.budget;
      club.budget = r1(club.budget - wb.amount);
      addLedger('Galibiyet Primi (' + wb.label + ')', -wb.amount);
      club.roster.forEach(function (pid) {
        var p = state.db.players[pid];
        if (p) p.morale = clamp((p.morale || 75) + wb.moraleBonus, 30, 99);
      });
      if (global.GAME_EVENTS) {
        global.GAME_EVENTS.showWinBonusCelebration(club, wb, oldBudget, club.budget, isDerby);
      }
    } else if (!didWin && (wb.tierId === 'high' || wb.tierId === 'crazy')) {
      club.roster.forEach(function (pid) {
        var p = state.db.players[pid];
        if (p) p.morale = clamp((p.morale || 75) - 2, 30, 99);
      });
      showToast('Galibiyet gelmediği için vaat edilen prim ödenmedi (soyunma odasında hafif hayal kırıklığı).', 'info');
    } else if (!didWin && wb.amount > 0) {
      showToast('Maç kazanılamadığı için ' + fmtMoney(wb.amount) + ' prim kasada kaldı.', 'info');
    }
  }

  function completeCurrentMatch() {
    var lm = state.liveMatch;
    if (!lm || lm.appliedToLeague) return;
    var club = getUserClub();
    var isHome = lm.homeId === club.id;
    var userGoals = isHome ? lm.homeGoals : lm.awayGoals;
    var oppGoals = isHome ? lm.awayGoals : lm.homeGoals;
    var oppClub = state.db.clubs[isHome ? lm.awayId : lm.homeId];

    if (state.liveMatchContext === 'ucl' && UCL && state.ucl) {
      var uclFix = UCL.getUserUclMatchForWeek(state, state.week);
      if (!uclFix) return;

      var uclRes = UCL.finalizeUclMatch(lm, state, uclFix);
      state.uclPlayed = true;
      payMatchGoalBonuses(lm, club);
      settleMatchWinBonus(club, userGoals > oppGoals, 'ucl', false);
      state.lastUclResults = UCL.simulateWeekUclBackground(state, state.week, uclFix.id);

      if (isHome && uclFix.stage !== 'final') {
        var uProj = calcTicketProjection(club);
        var euroGate = r1(uProj.revenue * 1.35);
        club.budget = r1(club.budget + euroGate);
        addLedger('UCL İç Saha Bilet Hasılatı (' + oppClub.name + ')', euroGate);
      }

      if (uclRes.prizeEarned > 0) {
        club.budget = r1(club.budget + uclRes.prizeEarned);
        addLedger(uclRes.prizeReason, uclRes.prizeEarned);
        showToast(uclRes.prizeReason + ': +' + fmtMoney(uclRes.prizeEarned), 'success');
      }

      if (state.ucl.pendingEndOfLeagueBonus) {
        var b = state.ucl.pendingEndOfLeagueBonus;
        club.budget = r1(club.budget + b.amount);
        addLedger(b.reason, b.amount);
        addNotification('club', 'UEFA Tur Ödülü!', b.reason + ' kapsamında kasaya +' + fmtMoney(b.amount) + ' aktarıldı.');
        state.ucl.pendingEndOfLeagueBonus = null;
      }

      if (uclFix.stage === 'final') {
        if (uclRes.userAdvanced) {
          state.uclTrophies = (state.uclTrophies || 0) + 1;
          state.fans = clamp(state.fans + 25, 5, 100);
          state.board = clamp(state.board + 25, 5, 100);
          addNews('UCL', 'TARİH YAZILDI! ' + club.name + ', ' + oppClub.name + ' takımını yenerek UEFA ŞAMPİYONLAR LİGİ ŞAMPİYONU oldu!');
          addNotification('club', '★ AVRUPA\'NIN EN BÜYÜĞÜ!', club.name + ' UEFA Şampiyonlar Ligi kupasını müzesine götürdü!');
        } else {
          state.fans = clamp(state.fans + 4, 5, 100);
          state.board = clamp(state.board + 5, 5, 100);
          addNews('UCL', club.name + ', UEFA Şampiyonlar Ligi Finali\'nde ' + oppClub.name + ' karşısında kupayı kıl payı kaçırdı.');
        }
      } else if (userGoals > oppGoals) {
        state.fans = clamp(state.fans + 5, 5, 100);
        state.board = clamp(state.board + 4, 5, 100);
        addNews('UCL', club.name + ', Şampiyonlar Ligi\'nde ' + oppClub.name + ' karşısında ' + lm.homeGoals + '-' + lm.awayGoals + ' kazandı!');
      } else if (userGoals === oppGoals) {
        state.fans = clamp(state.fans + 1, 5, 100);
        addNews('UCL', club.name + ' ile ' + oppClub.name + ' Şampiyonlar Ligi\'nde ' + lm.homeGoals + '-' + lm.awayGoals + ' berabere kaldı.');
      } else {
        state.fans = clamp(state.fans - 3, 5, 100);
        state.board = clamp(state.board - 2, 5, 100);
        addNews('UCL', club.name + ', Şampiyonlar Ligi\'nde ' + oppClub.name + ' takımına ' + lm.homeGoals + '-' + lm.awayGoals + ' yenildi.');
      }

      if (uclFix.leg === 2 && uclFix.stage !== 'final' && uclRes.userAdvanced === true) {
        addNotification('club', 'UCL Tur Atlandı!', club.name + ', ' + oppClub.name + ' engelini aşarak bir üst tura yükseldi!');
      } else if (uclFix.leg === 2 && uclFix.stage !== 'final' && uclRes.userAdvanced === false) {
        addNotification('club', 'Avrupa\'ya Veda', club.name + ', ' + oppClub.name + ' karşısında Şampiyonlar Ligi\'ne veda etti.');
      }

      if (window.GAME_SOCIAL) window.GAME_SOCIAL.onMatchFinished(state, lm, true, false, '');

      updateTopBar();
      saveGame();
      return;
    }

    var fix = getFixtureForUser(state.week);
    AI.finalizeMatch(lm, state, fix);
    state.weekPlayed = true;
    payMatchGoalBonuses(lm, club);
    var derbyRes = global.GAME_EVENTS ? global.GAME_EVENTS.getMatchDerbyInfo(fix, state.db.clubs[lm.homeId], state.db.clubs[lm.awayId], state) : { isDerby: false };
    settleMatchWinBonus(club, userGoals > oppGoals, 'league', derbyRes.isDerby);
    if (derbyRes.isDerby) {
      if (userGoals > oppGoals) {
        state.fans = clamp(state.fans + 5, 5, 100);
        state.board = clamp(state.board + 4, 5, 100);
        addNews('DERBİ', 'UNUTULMAZ ZAFER! ' + club.name + ', ' + derbyRes.name + ' mücadelesinde ' + oppClub.name + ' takımını devirdi!');
      } else if (userGoals < oppGoals) {
        state.fans = clamp(state.fans - 4, 5, 100);
        state.board = clamp(state.board - 3, 5, 100);
      }
      if (isHome) {
        var derbyBonusGate = r1(calcTicketProjection(club).revenue * 0.45);
        club.budget = r1(club.budget + derbyBonusGate);
        addLedger('Derbi Kapalı Gişe Ek Hasılatı (' + derbyRes.name + ')', derbyBonusGate);
      }
    }
    state.lastWeekResults = AI.simulateWeekBackgroundMatches(state, fix ? fix.id : null);

    if (UCL && state.ucl && UCL.getRoundForWeek(state.ucl, state.week) && !getPendingUserUclMatch()) {
      var prevChamp = state.ucl.championId;
      state.lastUclResults = UCL.simulateWeekUclBackground(state, state.week, null);
      state.uclPlayed = true;
      if (!prevChamp && state.ucl.championId) {
        var cName = state.db.clubs[state.ucl.championId].name;
        addNews('UCL', state.season + '/' + (state.season + 1) + ' UEFA Şampiyonlar Ligi Şampiyonu ' + cName + ' oldu!');
        addNotification('club', 'UCL Şampiyonu Belli Oldu!', cName + ' Avrupa\'nın en büyük kupasını kazandı.');
      }
    }

    if (userGoals > oppGoals) {
      state.fans = clamp(state.fans + 4, 5, 100);
      state.board = clamp(state.board + 3, 5, 100);
      addNews('MAÇ SONUCU', club.name + ', ' + oppClub.name + ' karşısında ' + lm.homeGoals + '-' + lm.awayGoals + ' ile galip geldi!');
    } else if (userGoals === oppGoals) {
      addNews('MAÇ SONUCU', club.name + ' ile ' + oppClub.name + ' ' + lm.homeGoals + '-' + lm.awayGoals + ' berabere kaldı.');
    } else {
      state.fans = clamp(state.fans - 4, 5, 100);
      state.board = clamp(state.board - 4, 5, 100);
      addNews('MAÇ SONUCU', club.name + ', ' + oppClub.name + ' karşısında ' + lm.homeGoals + '-' + lm.awayGoals + ' mağlup oldu.');
    }

    if (isHome) {
      var proj = calcTicketProjection(club);
      club.budget = r1(club.budget + proj.revenue);
      addLedger('Maç Günü Bilet Hasılatı (' + oppClub.name + ')', proj.revenue);
    }
    var weeklyWage = r1(club.annualWageBill / state.totalWeeks);
    club.budget = r1(club.budget - weeklyWage);
    addLedger('Haftalık Maaş Ödemesi (Kadro + Hoca)', -weeklyWage);

    var sponsorWeekly = 0;
    ['shirt', 'stadium', 'sleeve'].forEach(function (k) {
      if (club.sponsors[k]) sponsorWeekly += club.sponsors[k].annualPay / state.totalWeeks;
    });
    if (sponsorWeekly > 0) {
      sponsorWeekly = r1(sponsorWeekly);
      club.budget = r1(club.budget + sponsorWeekly);
      addLedger('Sponsorluk Haftalık Taksiti', sponsorWeekly);
    }

    var userInj = isHome ? (lm.injuriesHome || []) : (lm.injuriesAway || []);
    userInj.forEach(function (inj) {
      addNotification('club', 'Sakatlık Raporu!', inj.name + ' sakatlandı ve yaklaşık ' + inj.weeks + ' hafta sahalardan uzak kalacak.');
      showToast('Sakatlık: ' + inj.name + ' (' + inj.weeks + ' hafta)', 'warning');
    });

    if (club.budget < -5) {
      state.board = clamp(state.board - 5, 5, 100);
      addNotification('club', 'FFP Mali Uyarısı', 'Kulüp kasası eksi bakiyede (' + fmtMoney(club.budget) + '). Oyuncu satışı veya sponsorluk öneriliyor.');
    }

    if (state.board <= 10) {
      state.sacked = true;
      saveGame();
      openSackedModal();
      return;
    }

    if (global.GAME_SOCIAL) global.GAME_SOCIAL.onMatchFinished(state, lm, false, derbyRes.isDerby, derbyRes.name);

    updateTopBar();
    saveGame();
  }

  function advanceToNextWeek() {
    stopMatchTimer();
    if (getPendingUserUclMatch()) {
      showToast('Önce bu haftanın Şampiyonlar Ligi maçını tamamlamalısın!', 'warning');
      enterUclMatchScreen();
      return;
    }
    if (state.week >= state.totalWeeks) {
      openSeasonEndModal();
      return;
    }

    state.week += 1;
    state.liveMatch = null;
    state.liveMatchContext = 'league';
    state.weekPlayed = false;
    state.uclPlayed = false;
    state.matchWinBonus = null;
    state.socialWeeklyLikes = 0;
    state.socialWeeklyReplies = 0;
    ui.matchHalftimeShown = false;
    ui.fixtureWeekView = state.week;
    if (state.mediaActionCooldown > 0) state.mediaActionCooldown--;

    AI.recoverAllSquadsWeekly(state.db);

    state.db.pendingSellOnNotices = [];
    var trRes = AI.processWeeklyAITransfers(state, state.week);
    if (trRes.aiTransfers.length > 0) {
      trRes.aiTransfers.forEach(function (tr) {
        state.transfersLog.unshift(tr);
        var feeTxt = tr.fee > 0 ? fmtMoney(tr.fee) : 'Bedelsiz';
        addNotification('transfer', 'YZ Transfer: ' + tr.playerName, tr.fromClubName + ' → ' + tr.toClubName + ' (' + feeTxt + ')');
        addNews('TRANSFER', tr.playerName + ', ' + tr.fromClubName + ' kulübünden ' + tr.toClubName + ' takımına transfer oldu (' + feeTxt + ').');
      });
    }
    if (trRes.incomingOffers.length > 0) {
      trRes.incomingOffers.forEach(function (off) {
        state.incomingOffers.unshift(off);
        addNotification('offer', 'Resmi Transfer Teklifi!', off.fromClubName + ', ' + off.playerName + ' için ' + fmtMoney(off.fee) + ' teklif etti.');
        showToast('Teklif geldi: ' + off.fromClubName + ' → ' + off.playerName + ' (' + fmtMoney(off.fee) + ')', 'warning');
      });
    }

    if (state.db.pendingSellOnNotices && state.db.pendingSellOnNotices.length > 0) {
      state.db.pendingSellOnNotices.forEach(function (sn) {
        if (sn.clubId === state.userClubId) {
          addLedger('Sonraki Satıştan Pay (%' + sn.pct + ' — ' + sn.playerName + ')', sn.amount);
          addNotification('club', 'Sonraki Satıştan Pay Geliri!', sn.playerName + ' başka bir kulübe transfer oldu! %' + sn.pct + ' pay maddesiyle kasana +' + fmtMoney(sn.amount) + ' girdi.');
          showToast(sn.playerName + ' satış payından +' + fmtMoney(sn.amount) + ' kazandın!', 'success');
        }
      });
      state.db.pendingSellOnNotices = [];
    }

    var upcomingUcl = getPendingUserUclMatch();
    if (upcomingUcl) {
      var oppId = upcomingUcl.homeId === state.userClubId ? upcomingUcl.awayId : upcomingUcl.homeId;
      var oppName = state.db.clubs[oppId] ? state.db.clubs[oppId].name : 'Rakip';
      addNotification('club', '★ Avrupa Haftası: ' + upcomingUcl.label, 'Lig maçının ardından ' + oppName + ' ile Şampiyonlar Ligi mücadelesine çıkacaksın.');
    }

    if (!state.activeCrisis && Math.random() < 0.52) {
      var ev = DATA.CRISIS_EVENTS[Math.floor(Math.random() * DATA.CRISIS_EVENTS.length)];
      state.activeCrisis = JSON.parse(JSON.stringify(ev));
      addNotification('club', 'Başkanlık Gündemi: ' + ev.title, 'Medya & Krizler sekmesinde kararın bekleniyor.');
    }

    if (global.GAME_EVENTS) {
      var nextFix = getFixtureForUser(state.week);
      var nextDerby = nextFix
        ? global.GAME_EVENTS.getMatchDerbyInfo(nextFix, state.db.clubs[nextFix.homeId], state.db.clubs[nextFix.awayId], state)
        : { isDerby: false };
      var nextOppId = nextFix ? (nextFix.homeId === state.userClubId ? nextFix.awayId : nextFix.homeId) : null;
      var nextOppName = nextOppId && state.db.clubs[nextOppId] ? state.db.clubs[nextOppId].name : '';

      if (nextDerby.isDerby) {
        addNotification('club', '🔥 Derbi Haftası: ' + nextDerby.name, nextOppName + ' ile dev randevu bu hafta! Bilet geliri ve taraftar beklentisi zirvede.');
        addNews('DERBİ', 'Şehirde nefesler tutuldu: ' + nextDerby.name + ' bu hafta oynanıyor!');
      }

      var scheduledPress = global.GAME_EVENTS.schedulePressEventIfNeeded(state, nextDerby, nextOppName);
      if (scheduledPress) {
        setTimeout(function () {
          global.GAME_EVENTS.openPlayerPressConference(state, getEventHelpers());
        }, 420);
      }
    }
    saveGame();
    updateTopBar();
    renderCurrentTab();
    showToast('Hafta ' + state.week + ' başladı!', 'info');
  }

  // ==========================================================================
  // SEKME 9: TRANSFERLER (PAZAR, GELEN TEKLİFLER, SATIŞ, HABER AKIŞI)
  // ==========================================================================
  function renderTransfersView() {
    var club = getUserClub();
    var winInfo = AI.isTransferWindowOpen(state.week, state.totalWeeks);
    var pendingCount = (state.incomingOffers || []).filter(function (o) { return o.status === 'pending'; }).length;

    var tabsHtml =
      '<div class="glass-card squad-toolbar">' +
        '<div class="sub-tabs" style="margin-bottom:0;">' +
          '<button class="sub-tab-btn ' + (ui.transferTab === 'market' ? 'active' : '') + '" data-trtab="market">Oyuncu Pazarı</button>' +
          '<button class="sub-tab-btn ' + (ui.transferTab === 'offers' ? 'active' : '') + '" data-trtab="offers">Gelen Teklifler' + (pendingCount > 0 ? ' <span class="inline-badge">' + pendingCount + '</span>' : '') + '</button>' +
          '<button class="sub-tab-btn ' + (ui.transferTab === 'sell' ? 'active' : '') + '" data-trtab="sell">Kadromdan Satış</button>' +
          '<button class="sub-tab-btn ' + (ui.transferTab === 'news' ? 'active' : '') + '" data-trtab="news">Transfer Haberleri</button>' +
        '</div>' +
        '<span class="badge-pill ' + (winInfo.open ? 'success' : 'warning') + '">' + esc(winInfo.name) + '</span>' +
      '</div>';

    var bodyHtml = '';
    if (ui.transferTab === 'market') {
      bodyHtml = renderTransferMarketHtml(club, winInfo);
    } else if (ui.transferTab === 'offers') {
      bodyHtml = renderIncomingOffersHtml();
    } else if (ui.transferTab === 'sell') {
      bodyHtml = renderSellSquadHtml(club, winInfo);
    } else {
      bodyHtml = renderTransferLogHtml();
    }

    $('view-transfers').innerHTML = tabsHtml + bodyHtml;

    $('view-transfers').querySelectorAll('[data-trtab]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        ui.transferTab = btn.getAttribute('data-trtab');
        renderTransfersView();
      });
    });

    bindTransferTabEvents(club, winInfo);
  }

  function renderTransferMarketHtml(club, winInfo) {
    var f = ui.transferFilters;
    var qNorm = trNorm(f.search);

    var pool = Object.keys(state.db.players).map(function (pid) { return state.db.players[pid]; }).filter(function (p) {
      if (!p || p.clubId === club.id) return false;
      var isFree = !p.clubId;
      if (f.source === 'FREE' && !isFree) return false;
      if (f.source === 'CLUB' && isFree) return false;
      if (f.pos !== 'ALL' && p.pos !== f.pos) return false;
      if (p.ovr < f.minOvr) return false;
      if (p.value > f.maxPrice) return false;
      if (qNorm) {
        var cName = p.clubId && state.db.clubs[p.clubId] ? state.db.clubs[p.clubId].name : 'serbest';
        if (trNorm(p.name).indexOf(qNorm) === -1 && trNorm(cName).indexOf(qNorm) === -1) return false;
      }
      return true;
    }).sort(function (a, b) { return b.ovr - a.ovr; });

    var shown = pool.slice(0, ui.transferPageLimit);
    var rows = shown.map(function (p) {
      var fromClub = p.clubId ? state.db.clubs[p.clubId] : null;
      var canBid = winInfo.open || !fromClub;
      return (
        '<tr>' +
          '<td><span class="pos-tag ' + getPosGroupClass(p.pos) + '">' + p.pos + '</span></td>' +
          '<td><strong>' + esc(p.name) + '</strong><div class="muted-text" style="font-size:0.74rem;">' + esc(fromClub ? fromClub.name : 'Serbest Oyuncu') + '</div></td>' +
          '<td class="num-col">' + p.age + '</td>' +
          '<td class="num-col"><span class="ovr-badge ' + getOvrClass(p.ovr) + '">' + p.ovr + '</span></td>' +
          '<td class="num-col">' + (p.value > 0 ? fmtMoney(p.value) : '<span class="badge-pill success">ÜCRETSİZ</span>') + '</td>' +
          '<td class="num-col">' + fmtMoney(p.wage) + '</td>' +
          '<td style="text-align:right;"><button class="btn btn-sm ' + (canBid ? 'btn-primary' : 'btn-ghost') + '" data-bid-pid="' + esc(p.id) + '" ' + (canBid ? '' : 'disabled') + '>' + (fromClub ? 'Teklif Yap' : 'İmzala') + '</button></td>' +
        '</tr>'
      );
    }).join('') || '<tr><td colspan="7" class="muted-text" style="text-align:center;padding:24px;">Filtreye uygun oyuncu bulunamadı.</td></tr>';

    var posOpts = ['ALL', 'KL', 'STP', 'SLB', 'SĞB', 'MDO', 'MO', 'MOO', 'SLK', 'SĞK', 'SNT'].map(function (ps) {
      return '<option value="' + ps + '" ' + (f.pos === ps ? 'selected' : '') + '>' + (ps === 'ALL' ? 'Tüm Mevkiler' : ps) + '</option>';
    }).join('');

    return (
      '<div class="glass-card filter-bar">' +
        '<input type="text" id="tr-search" placeholder="Oyuncu veya kulüp ara (Türkçe uyumlu)..." value="' + esc(f.search) + '" />' +
        '<select id="tr-pos">' + posOpts + '</select>' +
        '<select id="tr-source">' +
          '<option value="ALL" ' + (f.source === 'ALL' ? 'selected' : '') + '>Tümü (Kulüp + Serbest)</option>' +
          '<option value="FREE" ' + (f.source === 'FREE' ? 'selected' : '') + '>Sadece Bonservissiz</option>' +
          '<option value="CLUB" ' + (f.source === 'CLUB' ? 'selected' : '') + '>Sadece Kulüplü</option>' +
        '</select>' +
        '<select id="tr-min-ovr">' +
          '<option value="60" ' + (f.minOvr === 60 ? 'selected' : '') + '>Min OVR: Tümü</option>' +
          '<option value="74" ' + (f.minOvr === 74 ? 'selected' : '') + '>OVR 74+</option>' +
          '<option value="79" ' + (f.minOvr === 79 ? 'selected' : '') + '>OVR 79+</option>' +
          '<option value="83" ' + (f.minOvr === 83 ? 'selected' : '') + '>OVR 83+</option>' +
          '<option value="86" ' + (f.minOvr === 86 ? 'selected' : '') + '>OVR 86+</option>' +
        '</select>' +
        '<select id="tr-max-price">' +
          '<option value="200" ' + (f.maxPrice === 200 ? 'selected' : '') + '>Max Bedel: Tümü</option>' +
          '<option value="5" ' + (f.maxPrice === 5 ? 'selected' : '') + '>Max 5 M€</option>' +
          '<option value="15" ' + (f.maxPrice === 15 ? 'selected' : '') + '>Max 15 M€</option>' +
          '<option value="35" ' + (f.maxPrice === 35 ? 'selected' : '') + '>Max 35 M€</option>' +
          '<option value="75" ' + (f.maxPrice === 75 ? 'selected' : '') + '>Max 75 M€</option>' +
        '</select>' +
      '</div>' +
      (!winInfo.open ? '<div class="swap-hint-banner" style="border-color:rgba(245,158,11,0.5);">Transfer dönemi kapalı! Şu an yalnızca bonservissiz (serbest) oyuncularla sözleşme imzalayabilirsin.</div>' : '') +
      '<div class="glass-card card-pad">' +
        '<div class="table-wrap"><table class="data-table"><thead><tr><th>Mevki</th><th>Oyuncu</th><th class="num-col">Yaş</th><th class="num-col">OVR</th><th class="num-col">Değer</th><th class="num-col">Maaş</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
        (pool.length > shown.length ? '<div style="text-align:center;margin-top:12px;"><button class="btn btn-secondary btn-sm" id="btn-load-more-players">Daha Fazla Göster (' + (pool.length - shown.length) + ' oyuncu daha)</button></div>' : '') +
      '</div>'
    );
  }

  function renderIncomingOffersHtml() {
    var list = (state.incomingOffers || []);
    if (list.length === 0) {
      return '<div class="glass-card card-pad" style="text-align:center;padding:30px;"><p class="muted-text">Henüz oyuncularına gelen resmi bir teklif yok. Transfer dönemlerinde diğer YZ kulüpleri teklif gönderecek.</p></div>';
    }
    var cards = list.map(function (off) {
      var statusMap = {
        pending: '<span class="badge-pill warning">YANIT BEKLİYOR</span>',
        accepted: '<span class="badge-pill success">SATILDI</span>',
        rejected: '<span class="badge-pill danger">REDDEDİLDİ</span>',
        withdrawn: '<span class="badge-pill danger">MASADAN ÇEKİLDİ</span>',
        expired: '<span class="badge-pill info">SÜRESİ DOLDU</span>'
      };
      var actions = off.status === 'pending'
        ? '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;">' +
            '<button class="btn btn-success btn-sm" data-off-act="accept:' + esc(off.id) + '">Kabul Et (' + fmtMoney(off.fee) + ')</button>' +
            '<button class="btn btn-warning btn-sm" data-off-act="counter:' + esc(off.id) + '">Karşı Teklif Yap</button>' +
            '<button class="btn btn-danger-outline btn-sm" data-off-act="reject:' + esc(off.id) + '">Reddet</button>' +
          '</div>'
        : '';
      return (
        '<div class="glass-card card-pad">' +
          '<div class="news-item-top">' +
            '<strong>' + esc(off.fromClubName) + ' → ' + esc(off.playerName) + ' (' + esc(off.pos) + ', OVR ' + off.ovr + ')</strong>' +
            (statusMap[off.status] || '') +
          '</div>' +
          '<p class="muted-text" style="margin-top:6px;">Teklif: <strong style="color:#4ade80;">' + fmtMoney(off.fee) + '</strong> • Piyasa Değeri: ' + fmtMoney(off.marketValue) + ' • Hafta ' + off.week + '</p>' +
          actions +
        '</div>'
      );
    }).join('');
    return '<div class="stack">' + cards + '</div>';
  }

  function renderSellSquadHtml(club, winInfo) {
    var players = club.roster.map(function (pid) { return state.db.players[pid]; }).filter(Boolean).sort(function (a, b) { return b.value - a.value; });
    var rows = players.map(function (p) {
      var quickPrice = r1(Math.max(0.5, p.value * 0.85));
      return (
        '<tr>' +
          '<td><span class="pos-tag ' + getPosGroupClass(p.pos) + '">' + p.pos + '</span></td>' +
          '<td><strong>' + esc(p.name) + '</strong></td>' +
          '<td class="num-col">' + p.age + '</td>' +
          '<td class="num-col"><span class="ovr-badge ' + getOvrClass(p.ovr) + '">' + p.ovr + '</span></td>' +
          '<td class="num-col">' + fmtMoney(p.value) + '</td>' +
          '<td class="num-col">' + fmtMoney(p.wage) + '</td>' +
          '<td style="text-align:right;"><button class="btn btn-sm btn-warning" data-quicksell="' + esc(p.id) + '" ' + (!winInfo.open ? 'disabled' : '') + '>Hızlı Sat (' + fmtMoney(quickPrice) + ')</button></td>' +
        '</tr>'
      );
    }).join('');
    return '<div class="glass-card card-pad"><p class="muted-text" style="margin-bottom:12px;">Hızlı satış ile oyuncularını piyasa değerinin yaklaşık %85\'i karşılığında bir YZ kulübüne hemen devredebilirsin (kadroda en az 13 oyuncu kalmalı).</p><div class="table-wrap"><table class="data-table"><thead><tr><th>Mevki</th><th>Oyuncu</th><th class="num-col">Yaş</th><th class="num-col">OVR</th><th class="num-col">Değer</th><th class="num-col">Maaş</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div></div>';
  }

  function renderTransferLogHtml() {
    if (!state.transfersLog || state.transfersLog.length === 0) {
      return '<div class="glass-card card-pad" style="text-align:center;padding:30px;"><p class="muted-text">Henüz gerçekleşen transfer bulunmuyor. Haftalar ilerledikçe YZ transferleri ve senin hamlelerin burada listelenecek.</p></div>';
    }
    var rows = state.transfersLog.slice(0, 45).map(function (t) {
      var badge = t.type === 'user_in' ? 'success' : (t.type === 'user_out' ? 'warning' : 'info');
      var lbl = t.type === 'user_in' ? 'ALIM' : (t.type === 'user_out' ? 'SATIŞ' : (t.type === 'free' ? 'SERBEST' : 'YZ'));
      return (
        '<tr>' +
          '<td>Hft ' + t.week + '</td>' +
          '<td><span class="badge-pill ' + badge + '">' + lbl + '</span></td>' +
          '<td><strong>' + esc(t.playerName) + '</strong> (' + esc(t.pos) + ' ' + t.ovr + ')</td>' +
          '<td>' + esc(t.fromClubName) + ' → <strong>' + esc(t.toClubName) + '</strong></td>' +
          '<td class="num-col"><strong>' + (t.fee > 0 ? fmtMoney(t.fee) : 'Bedelsiz') + '</strong></td>' +
        '</tr>'
      );
    }).join('');
    return '<div class="glass-card card-pad"><div class="table-wrap"><table class="data-table"><thead><tr><th>Hafta</th><th>Tür</th><th>Oyuncu</th><th>Transfer</th><th class="num-col">Bedel</th></tr></thead><tbody>' + rows + '</tbody></table></div></div>';
  }

  function bindTransferTabEvents(club, winInfo) {
    if (ui.transferTab === 'market') {
      var sInput = $('tr-search');
      if (sInput) {
        sInput.addEventListener('input', function (e) {
          ui.transferFilters.search = e.target.value;
          var pos = e.target.selectionStart;
          renderTransfersView();
          var el = $('tr-search');
          if (el) { el.focus(); el.setSelectionRange(pos, pos); }
        });
      }
      if ($('tr-pos')) $('tr-pos').addEventListener('change', function (e) { ui.transferFilters.pos = e.target.value; renderTransfersView(); });
      if ($('tr-source')) $('tr-source').addEventListener('change', function (e) { ui.transferFilters.source = e.target.value; renderTransfersView(); });
      if ($('tr-min-ovr')) $('tr-min-ovr').addEventListener('change', function (e) { ui.transferFilters.minOvr = parseInt(e.target.value, 10); renderTransfersView(); });
      if ($('tr-max-price')) $('tr-max-price').addEventListener('change', function (e) { ui.transferFilters.maxPrice = parseInt(e.target.value, 10); renderTransfersView(); });
      if ($('btn-load-more-players')) $('btn-load-more-players').addEventListener('click', function () { ui.transferPageLimit += 40; renderTransfersView(); });

      $('view-transfers').querySelectorAll('[data-bid-pid]').forEach(function (b) {
        b.addEventListener('click', function () {
          openBuyNegotiationModal(b.getAttribute('data-bid-pid'));
        });
      });
    } else if (ui.transferTab === 'offers') {
      $('view-transfers').querySelectorAll('[data-off-act]').forEach(function (b) {
        b.addEventListener('click', function () {
          var parts = b.getAttribute('data-off-act').split(':');
          var act = parts[0];
          var oid = parts[1];
          if (act === 'counter' && global.GAME_NEGOTIATION) {
            global.GAME_NEGOTIATION.openIncomingOfferNegotiation(state, oid, {
              openModal: openModal,
              closeModal: closeModal,
              onOfferHandled: function (res) { handleOfferResult(res); },
              onFinish: function () { updateTopBar(); renderTransfersView(); }
            });
          } else {
            var res = AI.applyIncomingOfferDecision(state, oid, act);
            handleOfferResult(res);
          }
        });
      });
    } else if (ui.transferTab === 'sell') {
      $('view-transfers').querySelectorAll('[data-quicksell]').forEach(function (b) {
        b.addEventListener('click', function () {
          var pid = b.getAttribute('data-quicksell');
          var p = state.db.players[pid];
          if (!p) return;
          if (!winInfo.open) return showToast('Transfer dönemi kapalı.', 'warning');
          if (club.roster.length <= 13) return showToast('Kadroda en az 13 oyuncu kalmalı!', 'danger');
          var buyers = Object.keys(state.db.clubs).map(function (id) { return state.db.clubs[id]; }).filter(function (c) {
            return c.id !== club.id && c.roster.length < 24;
          }).sort(function (a, b2) { return b2.budget - a.budget; });
          var buyer = buyers[Math.floor(Math.random() * Math.min(8, buyers.length))];
          if (!buyer) return showToast('Alıcı kulüp bulunamadı.', 'warning');
          var fee = r1(Math.max(0.5, p.value * 0.85));
          AI.executeTransfer(state.db, p.id, buyer.id, fee, p.wage, club.id);
          addLedger('Oyuncu Satışı: ' + p.name + ' (' + buyer.name + ')', fee);
          state.transfersLog.unshift({
            id: uid('tr'), week: state.week, season: state.season, type: 'user_out',
            playerId: p.id, playerName: p.name, pos: p.pos, ovr: p.ovr,
            fromClubId: club.id, fromClubName: club.name, toClubId: buyer.id, toClubName: buyer.name,
            fee: fee, leagueId: club.leagueId
          });
          addNews('TRANSFER', club.name + ', ' + p.name + ' oyuncusunu ' + buyer.name + ' kulübüne ' + fmtMoney(fee) + ' karşılığında sattı.');
          if (global.GAME_SFX) global.GAME_SFX.play('cash', 0.9);
          if (window.GAME_SOCIAL) window.GAME_SOCIAL.onTransferOut(state, p, buyer.name, fee);
          showToast(p.name + ', ' + fmtMoney(fee) + ' bedelle satıldı!', 'success');
          saveGame();
          updateTopBar();
          renderTransfersView();
        });
      });
    }
  }

  function handleOfferResult(res) {
    if (!res) return;
    if (!res.ok) {
      showToast(res.message, 'danger');
      return;
    }
    if (res.transferRecord) {
      if (global.GAME_SFX) global.GAME_SFX.play('cash', 0.9);
      state.transfersLog.unshift(res.transferRecord);
      addLedger('Oyuncu Satışı: ' + res.transferRecord.playerName, res.fee);
      addNews('TRANSFER', res.message);
    }
    showToast(res.message, res.status === 'withdrawn' || res.status === 'rejected' ? 'warning' : 'success');
    saveGame();
    updateTopBar();
    renderTransfersView();
  }

  function openBuyNegotiationModal(playerId) {
    if (!global.GAME_NEGOTIATION) return;
    var club = getUserClub();
    global.GAME_NEGOTIATION.openBuyNegotiation(state, playerId, {
      openModal: openModal,
      closeModal: closeModal,
      onFinish: function () {
        updateTopBar();
        renderTransfersView();
      },
      onTransferComplete: function (info) {
        var p = info.player;
        var fromName = info.fromClub ? info.fromClub.name : 'Serbest';
        var fromId = info.fromClub ? info.fromClub.id : null;
        if (info.cashFee > 0) {
          addLedger('Transfer Bonservis: ' + p.name + ' (' + fromName + ')', -info.cashFee);
        }
        if (info.signingBonus > 0) {
          addLedger('İmza Primi: ' + p.name, -info.signingBonus);
        }
        state.fans = clamp(state.fans + (p.ovr >= 82 ? 6 : 2), 5, 100);

        var extraTxt = '';
        if (info.swapPlayer) extraTxt += ' + ' + info.swapPlayer.name + ' takası';
        if (info.sellOnPct > 0) extraTxt += ' + %' + info.sellOnPct + ' satış payı';

        state.transfersLog.unshift({
          id: uid('tr'), week: state.week, season: state.season, type: 'user_in',
          playerId: p.id, playerName: p.name, pos: p.pos, ovr: p.ovr,
          fromClubId: fromId, fromClubName: fromName, toClubId: club.id, toClubName: club.name,
          fee: info.cashFee, leagueId: club.leagueId
        });
        addNews('TRANSFER', club.name + ', ' + p.name + ' ile ' + info.contractYears + ' yıllık sözleşme imzaladı (' + (info.cashFee > 0 ? fmtMoney(info.cashFee) : 'Bedelsiz') + extraTxt + ')!');
        if (global.GAME_SFX) global.GAME_SFX.play('cash', 0.9);
        if (global.GAME_SOCIAL) global.GAME_SOCIAL.onTransferIn(state, p, info.fromClub, info.cashFee);
        showToast(p.name + ' artık ' + club.name + ' oyuncusu!', 'success');
        saveGame();
        updateTopBar();
      }
    });
  }

  // ==========================================================================
  // SEZON SONU (LİG + UCL ÖZETİ & YENİ SEZONA GEÇİŞ) & GÖREVDEN ALINMA
  // ==========================================================================
  function openSeasonEndModal() {
    if (UCL && state.ucl && !state.ucl.championId) {
      state.ucl.schedule.forEach(function (s) {
        UCL.simulateWeekUclBackground(state, s.week, null);
      });
    }

    var summary = AI.processSeasonSummary(state);
    var champsHtml = Object.keys(summary.champions).map(function (k) {
      var ch = summary.champions[k];
      return '<div class="news-item-top" style="font-size:0.82rem;"><span>' + esc(ch.leagueName) + '</span><strong>' + esc(ch.clubName) + ' (' + ch.pts + ' P)</strong></div>';
    }).join('');

    var uclChampName = (state.ucl && state.ucl.championId && state.db.clubs[state.ucl.championId])
      ? state.db.clubs[state.ucl.championId].name
      : '-';
    var uclRunnerName = (state.ucl && state.ucl.runnerUpId && state.db.clubs[state.ucl.runnerUpId])
      ? state.db.clubs[state.ucl.runnerUpId].name
      : '-';
    var uclScorer = UCL ? UCL.getTopScorers(state.db.players, state.db.clubs, 1)[0] : null;

    openModal(
      'Sezon Sonu Raporu — ' + summary.season + '/' + (summary.season + 1),
      '<div class="stack">' +
        '<div style="text-align:center;">' +
          '<span class="badge-pill ' + (summary.isChampion ? 'success' : (summary.isRelegated ? 'danger' : 'info')) + '">' +
            (summary.isChampion ? 'LİG ŞAMPİYONU!' : (summary.isRelegated ? 'DÜŞME HATTI' : summary.userRank + '. SIRA')) +
          '</span>' +
          '<h2 style="margin-top:8px;">' + esc(summary.leagueName) + ' Tamamlandı</h2>' +
        '</div>' +
        '<div class="grid-3">' +
          '<div class="stat-tile"><span class="label">Lig Ödülü</span><span class="val" style="color:#4ade80;">' + fmtMoney(summary.leaguePrize) + '</span></div>' +
          '<div class="stat-tile"><span class="label">Avrupa Bonusu</span><span class="val" style="color:#7dd3fc;">' + fmtMoney(summary.euroBonus) + '</span></div>' +
          '<div class="stat-tile"><span class="label">Toplam Gelir</span><span class="val" style="color:#facc15;">' + fmtMoney(summary.totalPrize) + '</span></div>' +
        '</div>' +
        '<div class="news-item" style="border-color:rgba(56,189,248,0.45);">' +
          '<strong>★ UEFA Şampiyonlar Ligi</strong>' +
          '<div class="muted-text">Şampiyon: <strong style="color:#facc15;">' + esc(uclChampName) + '</strong> • Finalist: ' + esc(uclRunnerName) + '</div>' +
          '<div class="muted-text">UCL Gol Kralı: ' + (uclScorer ? esc(uclScorer.name + ' (' + uclScorer.uclGoals + ' gol)') : '-') + '</div>' +
        '</div>' +
        '<div class="news-item">' +
          '<strong>Lig Bireysel Ödülleri</strong>' +
          '<div class="muted-text">Gol Kralı: ' + (summary.topScorer ? esc(summary.topScorer.name + ' (' + summary.topScorer.goals + ' gol, ' + summary.topScorer.clubName + ')') : '-') + '</div>' +
          '<div class="muted-text">Asist Kralı: ' + (summary.topAssist ? esc(summary.topAssist.name + ' (' + summary.topAssist.assists + ' asist, ' + summary.topAssist.clubName + ')') : '-') + '</div>' +
        '</div>' +
        '<div class="news-item"><strong>6 Ligin Şampiyonları</strong>' + champsHtml + '</div>' +
      '</div>',
      '<button class="btn btn-primary btn-lg" id="btn-start-next-season">Yeni Sezona Başla (' + (summary.season + 1) + '/' + (summary.season + 2) + ') →</button>'
    );

    $('btn-start-next-season').addEventListener('click', function () {
      var club = getUserClub();
      club.budget = r1(club.budget + summary.totalPrize);
      addLedger('Sezon Sonu Lig + Avrupa Geliri', summary.totalPrize);

      if (summary.isChampion) {
        state.fans = clamp(state.fans + 18, 5, 100);
        state.board = clamp(state.board + 20, 5, 100);
      } else if (summary.userRank <= club.targetRank) {
        state.fans = clamp(state.fans + 8, 5, 100);
        state.board = clamp(state.board + 10, 5, 100);
      } else if (summary.isRelegated) {
        state.fans = clamp(state.fans - 18, 5, 100);
        state.board = clamp(state.board - 18, 5, 100);
      }

      var nextUclQualified = UCL ? UCL.selectQualifiedClubsForNextSeason(state.db) : null;

      var evo = AI.advanceSeasonRosterEvolution(state.db, state.userClubId);
      state.season += 1;
      state.week = 1;
      state.fixtures = AI.generateAllFixtures(state.db.clubs, state.db.leagues);
      if (global.GAME_EVENTS) global.GAME_EVENTS.tagAllFixtures(state.fixtures, state.db.clubs);
state.matchWinBonus = null;
state.derbyIntroSeen = {};
state.pendingPlayerPress = null;
state.lastPressWeek = 0;
      state.totalWeeks = (state.fixtures[club.leagueId] || []).length || 34;
      state.liveMatch = null;
      state.liveMatchContext = 'league';
      state.weekPlayed = false;
      state.uclPlayed = false;
      state.incomingOffers = [];
      state.activeCrisis = null;
      ui.fixtureWeekView = 1;
      ui.uclRoundView = 0;

      if (UCL) {
        var newUcl = UCL.createSeasonUcl(state, nextUclQualified);
        state.ucl = newUcl.ucl;
        if (newUcl.userQualified && newUcl.participationBonus > 0) {
          club.budget = r1(club.budget + newUcl.participationBonus);
          addLedger('Yeni Sezon UCL Katılım Payı', newUcl.participationBonus);
          addNotification('club', '★ Şampiyonlar Ligi\'ndesin!', club.name + ' yeni sezonda 36 takımlı UEFA Şampiyonlar Ligi\'nde! (+' + fmtMoney(newUcl.participationBonus) + ')');
        } else {
          addNotification('club', 'Avrupa Hedefi', club.name + ' bu sezon Şampiyonlar Ligi dışında kaldı. İlk 4\'e girerek geri dön!');
        }
      }

      addNews('YENİ SEZON', state.season + '/' + (state.season + 1) + ' sezonu başladı! Yaz transfer dönemi açık.');
      if (evo.youthPromoted.length > 0) {
        addNotification('club', 'Altyapı Terfisi', evo.youthPromoted.join(', ') + ' A takıma yükseldi.');
      }
      if (evo.retiredList.length > 0) {
        addNotification('club', 'Emeklilik', evo.retiredList.join(', ') + ' aktif futbolu bıraktı.');
      }

      closeModal();
      saveGame();
      switchTab('home');
      showToast(state.season + '/' + (state.season + 1) + ' sezonu başladı!', 'success');
    });
  }

  function openSackedModal() {
    var club = getUserClub();
    openModal(
      'Olağanüstü Genel Kurul Kararı',
      '<div style="text-align:center;padding:10px 0;">' +
        '<span class="badge-pill danger">GÖREVDEN ALINDI</span>' +
        '<h2 style="margin-top:10px;">Başkanlık Görevin Sona Erdi</h2>' +
        '<p class="muted-text" style="margin-top:8px;">' + esc(club.name) + ' yönetim güvenoyu kritik eşiğin altına düştüğü için genel kurul erken seçime gitti ve görevine son verdi.</p>' +
      '</div>',
      '<button class="btn btn-primary btn-lg" id="btn-sacked-restart">Yeni Kariyer Başlat</button>'
    );
    $('btn-sacked-restart').addEventListener('click', function () {
      deleteSavedGame();
      location.reload();
    });
  }

  function openSettingsModal() {
    openModal(
      'Kayıt & Oyun Ayarları',
      '<div class="stack">' +
        '<div class="news-item"><strong>Otomatik Kayıt Aktif</strong><p class="muted-text">Her maç, transfer ve haftalık ilerleme tarayıcının yerel hafızasına (localStorage) otomatik kaydedilir.</p></div>' +
        '<button class="btn btn-secondary" id="btn-manual-save">Şimdi Manuel Kaydet</button>' +
        '<button class="btn btn-secondary" id="btn-return-menu">Ana Seçim Ekranına Dön</button>' +
        '<button class="btn btn-danger-outline" id="btn-reset-career">Kaydı Sıfırla ve Yeni Kariyer Başlat</button>' +
      '</div>',
      '<button class="btn btn-ghost" id="btn-settings-close">Kapat</button>'
    );
    $('btn-settings-close').addEventListener('click', closeModal);
    $('btn-manual-save').addEventListener('click', function () {
      saveGame();
      showToast('Kariyer başarıyla kaydedildi!', 'success');
    });
    $('btn-return-menu').addEventListener('click', function () {
      pauseLiveMatch();
      saveGame();
      closeModal();
      $('game-shell').classList.add('hidden');
      $('start-screen').classList.remove('hidden');
      initStartScreen();
    });
    $('btn-reset-career').addEventListener('click', function () {
      if (confirm('Kayıtlı kariyerin tamamen silinecek. Emin misin?')) {
        deleteSavedGame();
        location.reload();
      }
    });
  }

  // ==========================================================================
  // GENEL OLAY BAĞLANTILARI & BAŞLATMA
  // ==========================================================================
  function updateSfxButton() {
    var btn = $('btn-sfx-toggle');
    if (!btn || !global.GAME_SFX) return;
    var isMuted = global.GAME_SFX.isMuted();
    btn.title = isMuted ? 'Sesleri Aç' : 'Sesleri Kapat';
    btn.style.opacity = isMuted ? '0.55' : '1';
    btn.innerHTML = isMuted
      ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><line x1="23" y1="9" x2="17" y2="15"></line><line x1="17" y1="9" x2="23" y2="15"></line></svg>'
      : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path></svg>';
  }
  function bindGlobalEvents() {
    $('btn-continue-career').addEventListener('click', function () {
      var saved = loadSavedGame();
      if (!saved) return showToast('Kayıtlı kariyer bulunamadı.', 'danger');
      state = saved;
      if (state.liveMatch && !state.liveMatch.finished) {
        ui.matchPaused = true;
      }
      enterMainGame('home');
      if (state._justMigrated) {
        delete state._justMigrated;
        saveGame();
        showToast('Eski kariyerin yeni güncellemeye uyarlandı!', 'success');
      } else {
        showToast('Kariyerin yüklendi!', 'success');
      }
    });

    $('btn-delete-save-start').addEventListener('click', function () {
      if (confirm('Kayıtlı kariyer silinsin mi?')) {
        deleteSavedGame();
        initStartScreen();
        showToast('Kayıt silindi.', 'info');
      }
    });

    $('btn-start-career').addEventListener('click', function () {
      if (!ui.selectedSetupClubId) return;
      startPressConference(ui.selectedSetupClubId, null);
    });

    ['custom-name', 'custom-short', 'custom-color-1', 'custom-color-2', 'custom-tier'].forEach(function (id) {
      $(id).addEventListener('input', updateCustomPreview);
      $(id).addEventListener('change', updateCustomPreview);
    });

    $('btn-create-custom-club').addEventListener('click', function () {
      var cName = ($('custom-name').value || '').trim();
      if (cName.length < 2) return showToast('Lütfen geçerli bir kulüp adı gir.', 'warning');
      startPressConference(null, {
        name: cName,
        short: $('custom-short').value,
        color1: $('custom-color-1').value,
        color2: $('custom-color-2').value,
        leagueId: $('custom-league').value,
        tier: $('custom-tier').value
      });
    });

    $('top-club-trigger').addEventListener('click', function () { switchTab('home'); });
    document.querySelectorAll('.sub-nav-btn, .bottom-nav-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        switchTab(btn.getAttribute('data-tab'));
      });
    });

    $('btn-notifications').addEventListener('click', openNotifDrawer);
    $('btn-close-drawer').addEventListener('click', closeNotifDrawer);
    $('drawer-backdrop').addEventListener('click', closeNotifDrawer);
    $('btn-mark-all-read').addEventListener('click', function () {
      if (!state) return;
      state.notifications.forEach(function (n) { n.read = true; });
      saveGame();
      updateTopBadges();
      renderNotifDrawer();
    });
    $('notif-filters').querySelectorAll('.filter-chip').forEach(function (chip) {
      chip.addEventListener('click', function () {
        ui.notifFilter = chip.getAttribute('data-filter');
        $('notif-filters').querySelectorAll('.filter-chip').forEach(function (c) { c.classList.remove('active'); });
        chip.classList.add('active');
        renderNotifDrawer();
      });
    });

    $('btn-settings').addEventListener('click', openSettingsModal);
    if ($('btn-sfx-toggle')) {
      updateSfxButton();
      $('btn-sfx-toggle').addEventListener('click', function () {
        if (!global.GAME_SFX) return;
        var m = global.GAME_SFX.toggleMute();
        updateSfxButton();
        showToast(m ? 'Ses efektleri kapatıldı.' : 'Ses efektleri açıldı.', 'info');
      });
    }
    $('btn-close-modal').addEventListener('click', closeModal);
    $('modal-backdrop').addEventListener('click', closeModal);
  }

  document.addEventListener('DOMContentLoaded', function () {
    bindGlobalEvents();
    initStartScreen();
  });
})(window);