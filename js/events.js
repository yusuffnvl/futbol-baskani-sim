/* ==========================================================================
   KULÜP BAŞKANI 26/27 — DERBİ ATMOSFERİ, GALİBİYET PRİMİ & İLLÜSTRASYONLU BASIN TOPLANTISI
   ========================================================================== */
(function (global) {
  'use strict';

  var activeTimers = [];

  function trackTimeout(fn, ms) {
    var id = setTimeout(fn, ms);
    activeTimers.push({ type: 't', id: id });
    return id;
  }

  function trackInterval(fn, ms) {
    var id = setInterval(fn, ms);
    activeTimers.push({ type: 'i', id: id });
    return id;
  }

  function clearAllEventTimers() {
    activeTimers.forEach(function (t) {
      if (t.type === 'i') clearInterval(t.id);
      else clearTimeout(t.id);
    });
    activeTimers = [];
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
      .replace(/İ/g, 'i').replace(/I/g, 'i').replace(/ı/g, 'i')
      .replace(/Ğ/g, 'g').replace(/ğ/g, 'g')
      .replace(/Ü/g, 'u').replace(/ü/g, 'u')
      .replace(/Ş/g, 's').replace(/ş/g, 's')
      .replace(/Ö/g, 'o').replace(/ö/g, 'o')
      .replace(/Ç/g, 'c').replace(/ç/g, 'c')
      .toLowerCase();
  }

  function r1(v) {
    return Math.round((Number(v) || 0) * 10) / 10;
  }

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function fmtMoney(v) {
    return r1(v).toFixed(1) + ' M€';
  }

  function pickRandom(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function strHash(str) {
    var hash = 0;
    var s = String(str || 'x');
    for (var i = 0; i < s.length; i++) {
      hash = ((hash << 5) - hash) + s.charCodeAt(i);
      hash |= 0;
    }
    return Math.abs(hash);
  }

  // ==========================================================================
  // 1. DERBİ VERİTABANI VE ALGILAMA MOTORU
  // ==========================================================================
  var RIVALRY_PAIRS = [
    { a: 'galatasaray', b: 'fenerbahce', name: 'Kıtalararası Derbi', intensity: 100 },
    { a: 'galatasaray', b: 'besiktas', name: 'İstanbul Derbisi', intensity: 95 },
    { a: 'fenerbahce', b: 'besiktas', name: 'İstanbul Derbisi', intensity: 95 },
    { a: 'trabzonspor', b: 'fenerbahce', name: 'Büyük Rekabet', intensity: 94 },
    { a: 'trabzonspor', b: 'galatasaray', name: 'Büyük Rekabet', intensity: 88 },
    { a: 'trabzonspor', b: 'besiktas', name: 'Büyük Rekabet', intensity: 86 },
    { a: 'goztepe', b: 'altay', name: 'İzmir Derbisi', intensity: 92 },
    { a: 'basaksehir', b: 'kasimpasa', name: 'İstanbul Kapışması', intensity: 78 },
    { a: 'liverpool', b: 'manchester united', name: 'North-West Derbisi', intensity: 99 },
    { a: 'manchester city', b: 'manchester united', name: 'Manchester Derbisi', intensity: 97 },
    { a: 'arsenal', b: 'tottenham', name: 'Kuzey Londra Derbisi', intensity: 96 },
    { a: 'arsenal', b: 'chelsea', name: 'Londra Derbisi', intensity: 90 },
    { a: 'chelsea', b: 'tottenham', name: 'Londra Derbisi', intensity: 90 },
    { a: 'liverpool', b: 'everton', name: 'Merseyside Derbisi', intensity: 93 },
    { a: 'liverpool', b: 'manchester city', name: 'Zirve Klasik', intensity: 92 },
    { a: 'real madrid', b: 'barcelona', name: 'El Clásico', intensity: 100 },
    { a: 'real madrid', b: 'atletico', name: 'El Derbi Madrileño', intensity: 95 },
    { a: 'sevilla', b: 'betis', name: 'El Gran Derbi', intensity: 94 },
    { a: 'athletic', b: 'real sociedad', name: 'Bask Derbisi', intensity: 92 },
    { a: 'inter', b: 'milan', name: 'Derby della Madonnina', intensity: 99 },
    { a: 'juventus', b: 'inter', name: "Derby d'Italia", intensity: 97 },
    { a: 'roma', b: 'lazio', name: 'Derby della Capitale', intensity: 98 },
    { a: 'juventus', b: 'torino', name: 'Derby della Mole', intensity: 90 },
    { a: 'napoli', b: 'juventus', name: 'Güney - Kuzey Derbisi', intensity: 91 },
    { a: 'bayern', b: 'dortmund', name: 'Der Klassiker', intensity: 97 },
    { a: 'bayern', b: 'leverkusen', name: 'Zirve Mücadelesi', intensity: 90 },
    { a: 'dortmund', b: 'schalke', name: 'Revierderby', intensity: 98 },
    { a: 'gladbach', b: 'koln', name: 'Ren Derbisi', intensity: 91 },
    { a: 'paris', b: 'marseille', name: 'Le Classique', intensity: 98 },
    { a: 'psg', b: 'marseille', name: 'Le Classique', intensity: 98 },
    { a: 'paris', b: 'marsilya', name: 'Le Classique', intensity: 98 },
    { a: 'lyon', b: 'marseille', name: 'Choc des Olympiques', intensity: 92 },
    { a: 'lyon', b: 'saint-etienne', name: 'Derby du Rhône', intensity: 95 },
    { a: 'monaco', b: 'nice', name: "Derby de la Côte d'Azur", intensity: 88 }
  ];

  function matchRivalryPair(homeName, awayName) {
    var h = trNorm(homeName);
    var a = trNorm(awayName);
    for (var i = 0; i < RIVALRY_PAIRS.length; i++) {
      var rp = RIVALRY_PAIRS[i];
      if ((h.indexOf(rp.a) !== -1 && a.indexOf(rp.b) !== -1) ||
          (h.indexOf(rp.b) !== -1 && a.indexOf(rp.a) !== -1)) {
        return rp;
      }
    }
    return null;
  }

  function tagAllFixtures(fixturesByLeague, clubsMap) {
    if (!fixturesByLeague || !clubsMap) return;
    Object.keys(fixturesByLeague).forEach(function (lgId) {
      var rounds = fixturesByLeague[lgId] || [];
      rounds.forEach(function (round) {
        round.forEach(function (fix) {
          var h = clubsMap[fix.homeId];
          var a = clubsMap[fix.awayId];
          if (!h || !a) return;
          var rp = matchRivalryPair(h.name, a.name);
          if (rp) {
            fix.isDerby = true;
            fix.derbyName = rp.name;
            fix.derbyIntensity = rp.intensity;
          } else {
            fix.isDerby = !!fix.isDerby;
          }
        });
      });
    });
  }

  function getMatchDerbyInfo(fix, homeClub, awayClub, state) {
    if (!homeClub || !awayClub) return { isDerby: false, name: '', intensity: 0 };

    if (fix && fix.isDerby && fix.derbyName) {
      return {
        isDerby: true,
        name: fix.derbyName,
        intensity: fix.derbyIntensity || 94,
        type: 'rivalry'
      };
    }

    var rp = matchRivalryPair(homeClub.name, awayClub.name);
    if (rp) {
      if (fix) {
        fix.isDerby = true;
        fix.derbyName = rp.name;
        fix.derbyIntensity = rp.intensity;
      }
      return { isDerby: true, name: rp.name, intensity: rp.intensity, type: 'rivalry' };
    }

    if (state && state.week >= 8 && homeClub.leagueId === awayClub.leagueId && global.GAME_AI) {
      var st = global.GAME_AI.getLeagueStandings(state.db.clubs, homeClub.leagueId);
      var rH = st.findIndex(function (c) { return c.id === homeClub.id; }) + 1;
      var rA = st.findIndex(function (c) { return c.id === awayClub.id; }) + 1;
      if (rH > 0 && rH <= 3 && rA > 0 && rA <= 3) {
        return { isDerby: true, name: 'Şampiyonluk Zirve Derbisi', intensity: 91, type: 'title' };
      }
    }

    return { isDerby: false, name: '', intensity: 0, type: 'normal' };
  }

  function playDerbyIntro(derbyInfo, homeClub, awayClub, onDone) {
    removeOverlay('kb-derby-overlay');
    if (!derbyInfo || !derbyInfo.isDerby) {
      if (onDone) onDone();
      return;
    }

    var c1 = homeClub.color1 || '#ef4444';
    var c2 = awayClub.color1 || '#38bdf8';

    var sparksHtml = '';
    for (var i = 0; i < 24; i++) {
      var left = Math.round(Math.random() * 100);
      var delay = (Math.random() * 1.4).toFixed(2);
      var dur = (1.6 + Math.random() * 1.4).toFixed(2);
      var col = i % 2 === 0 ? c1 : c2;
      sparksHtml += '<span class="kb-flare-spark" style="left:' + left + '%;animation-delay:' + delay + 's;animation-duration:' + dur + 's;--spark-col:' + esc(col) + ';"></span>';
    }
    var smokesHtml = '';
    for (var s = 0; s < 8; s++) {
      var sLeft = 8 + s * 12;
      var sCol = s < 4 ? c1 : c2;
      smokesHtml += '<span class="kb-smoke-puff" style="left:' + sLeft + '%;animation-delay:' + (s * 0.18).toFixed(2) + 's;--smoke-col:' + esc(sCol) + ';"></span>';
    }

    var overlay = document.createElement('div');
    overlay.id = 'kb-derby-overlay';
    overlay.className = 'kb-event-overlay kb-derby-overlay kb-screen-shake';
    overlay.style.setProperty('--dc1', c1);
    overlay.style.setProperty('--dc2', c2);
    overlay.innerHTML =
      '<div class="kb-derby-spot left"></div>' +
      '<div class="kb-derby-spot right"></div>' +
      '<div class="kb-smoke-layer">' + smokesHtml + '</div>' +
      '<div class="kb-spark-layer">' + sparksHtml + '</div>' +
      '<div class="kb-derby-banner">' +
        '<div class="kb-derby-kicker">🔥 YÜKSEK TANSİYON • BÜYÜK REKABET 🔥</div>' +
        '<h1 class="kb-derby-title">DERBİ GÜNÜ</h1>' +
        '<div class="kb-derby-sub">' + esc(derbyInfo.name) + '</div>' +
        '<div class="kb-derby-clubs">' +
          '<div class="kb-derby-club-pill" style="--c1:' + esc(homeClub.color1) + ';--c2:' + esc(homeClub.color2) + ';">' +
            '<span class="kb-mini-short">' + esc(homeClub.short) + '</span>' +
            '<strong>' + esc(homeClub.name) + '</strong>' +
          '</div>' +
          '<span class="kb-derby-vs">VS</span>' +
          '<div class="kb-derby-club-pill" style="--c1:' + esc(awayClub.color1) + ';--c2:' + esc(awayClub.color2) + ';">' +
            '<span class="kb-mini-short">' + esc(awayClub.short) + '</span>' +
            '<strong>' + esc(awayClub.name) + '</strong>' +
          '</div>' +
        '</div>' +
        '<div class="kb-derby-perks">' +
          '<span>🎟️ +%45 Bilet Hasılatı</span>' +
          '<span>📣 2x Taraftar &amp; Prestij Etkisi</span>' +
          '<span>⚡ Tansiyon: %' + derbyInfo.intensity + '</span>' +
        '</div>' +
        '<div class="kb-skip-hint">Devam etmek için herhangi bir yere tıkla</div>' +
      '</div>';

    document.body.appendChild(overlay);

    var closed = false;
    function finish() {
      if (closed) return;
      closed = true;
      overlay.classList.add('kb-fade-out');
      trackTimeout(function () {
        removeOverlay('kb-derby-overlay');
        if (onDone) onDone();
      }, 280);
    }

    overlay.addEventListener('click', finish);
    trackTimeout(finish, 3400);
  }

  function maybePlayDerbyIntro(state, derbyInfo, homeClub, awayClub) {
    if (!state || !derbyInfo || !derbyInfo.isDerby) return;
    if (!state.derbyIntroSeen) state.derbyIntroSeen = {};
    var key = state.season + '_' + state.week;
    if (state.derbyIntroSeen[key]) return;
    state.derbyIntroSeen[key] = true;
    playDerbyIntro(derbyInfo, homeClub, awayClub);
  }

  // ==========================================================================
  // 2. GALİBİYET PRİMİ SİSTEMİ VE KUTLAMA ANİMASYONU
  // ==========================================================================
  function getWinBonusTiers(club, isDerby, isUcl) {
    var scale = (club && club.leagueId === 'super_lig') ? 0.65 : 1.0;
    var critMult = (isDerby || isUcl) ? 1.25 : 1.0;
    var base = scale * critMult;

    return [
      { id: 'none',   label: 'Prim Yok',    amount: 0,              powerBonus: 0,   moraleBonus: 0,  tag: 'Standart' },
      { id: 'low',    label: 'Düşük Prim',  amount: r1(0.4 * base), powerBonus: 1.1, moraleBonus: 4,  tag: '+1.1 Güç' },
      { id: 'mid',    label: 'Orta Prim',   amount: r1(1.0 * base), powerBonus: 2.3, moraleBonus: 8,  tag: '+2.3 Güç' },
      { id: 'high',   label: 'Yüksek Prim', amount: r1(2.2 * base), powerBonus: 3.7, moraleBonus: 13, tag: '+3.7 Güç' },
      { id: 'crazy',  label: 'Çılgın Prim', amount: r1(4.2 * base), powerBonus: 5.4, moraleBonus: 18, tag: '+5.4 Güç 🔥' }
    ];
  }

  function renderPreMatchExtrasHtml(state, activeFix, derbyInfo, isUclMode) {
    var club = state.db.clubs[state.userClubId];
    var isDerby = !!(derbyInfo && derbyInfo.isDerby);
    var context = isUclMode ? 'ucl' : 'league';
    var current = (state.matchWinBonus && state.matchWinBonus.week === state.week && state.matchWinBonus.context === context)
      ? state.matchWinBonus
      : null;

    var html = '';

    if (isDerby || isUclMode) {
      var tension = isDerby ? derbyInfo.intensity : 88;
      var barTitle = isDerby ? ('🔥 ' + esc(derbyInfo.name) + ' — Stadyum Tansiyonu') : '★ Şampiyonlar Ligi Atmosferi';
      var barSub = isDerby
        ? 'Tribünler tamamen dolu! Medya baskısı zirvede — galibiyet camiayı uçurur, yenilgi ağır eleştiri getirir.'
        : 'Avrupa gecesi marşı stadyumda yankılanıyor. Takımın konsantrasyonu yüksek!';

      html +=
        '<div class="glass-card card-pad kb-tension-card ' + (isDerby ? 'is-derby' : 'is-ucl') + '" style="margin-bottom:14px;">' +
          '<div class="news-item-top" style="margin-bottom:8px;">' +
            '<strong style="font-size:0.95rem;">' + barTitle + '</strong>' +
            '<div style="display:flex;align-items:center;gap:8px;">' +
              '<span class="badge-pill ' + (isDerby ? 'danger' : 'info') + '">Tansiyon %' + tension + '</span>' +
              (isDerby ? '<button type="button" class="btn btn-sm btn-ghost" id="kb-replay-derby-btn">🎬 İntroyu İzle</button>' : '') +
            '</div>' +
          '</div>' +
          '<div class="kb-tension-track">' +
            '<div class="kb-tension-fill ' + (isDerby ? 'derby' : 'ucl') + '" style="width:' + tension + '%;"></div>' +
          '</div>' +
          '<p class="muted-text" style="margin-top:8px;font-size:0.8rem;">' + barSub + '</p>' +
        '</div>';
    }

    var tiers = getWinBonusTiers(club, isDerby, isUclMode);
    var selectedId = current ? current.tierId : 'none';
    var btnsHtml = tiers.map(function (t) {
      var active = selectedId === t.id ? 'active' : '';
      var cantAfford = t.amount > 0 && club.budget < t.amount;
      return (
        '<button type="button" class="kb-bonus-tier-btn ' + active + (cantAfford ? ' unaffordable' : '') + '" data-bonus-tier="' + t.id + '">' +
          '<span class="kb-bt-name">' + esc(t.label) + '</span>' +
          '<strong class="kb-bt-amt">' + (t.amount > 0 ? fmtMoney(t.amount) : '0 M€') + '</strong>' +
          '<span class="kb-bt-perk">' + esc(t.tag) + '</span>' +
        '</button>'
      );
    }).join('');

    var statusText = current && current.amount > 0
      ? ('Soyunma odasına <strong>' + fmtMoney(current.amount) + '</strong> galibiyet primi vaat edildi! (+' + current.powerBonus + ' Maç Gücü • Yalnızca galibiyette ödenir)')
      : 'Takıma ekstra motivasyon kazandırmak için galibiyet primi belirleyebilirsin (sadece kazanırsan kasadan düşülür).';

    html +=
      '<div class="glass-card card-pad kb-bonus-card" id="kb-bonus-card" style="margin-bottom:14px;">' +
        '<div class="kb-boost-fx-layer" id="kb-boost-fx-layer"></div>' +
        '<div class="card-header" style="margin-bottom:10px;">' +
          '<h3 class="card-title"><span class="accent-bar"></span>💰 Soyunma Odası Galibiyet Primi</h3>' +
          '<span class="badge-pill ' + (current && current.amount > 0 ? 'success' : 'info') + '" id="kb-bonus-pill">' +
            (current && current.amount > 0 ? ('VAAT: ' + fmtMoney(current.amount)) : ('Kasa: ' + fmtMoney(club.budget))) +
          '</span>' +
        '</div>' +
        '<div class="kb-bonus-grid">' + btnsHtml + '</div>' +
        '<p class="muted-text" id="kb-bonus-status" style="margin-top:10px;font-size:0.8rem;">' + statusText + '</p>' +
      '</div>';

    return html;
  }

  function triggerMotivationBoostAnim(tier) {
    if (global.GAME_SFX) global.GAME_SFX.play('cash', 0.65);
    var layer = document.getElementById('kb-boost-fx-layer');
    var card = document.getElementById('kb-bonus-card');
    if (!layer || !card) return;

    card.classList.remove('kb-boost-pulse');
    void card.offsetWidth;
    card.classList.add('kb-boost-pulse');

    var count = tier.id === 'crazy' ? 14 : (tier.id === 'high' ? 10 : 7);
    for (var i = 0; i < count; i++) {
      var el = document.createElement('span');
      el.className = 'kb-up-arrow-particle';
      el.textContent = i % 3 === 0 ? '⚡' : '▲';
      el.style.left = (8 + Math.random() * 84) + '%';
      el.style.animationDelay = (Math.random() * 0.28).toFixed(2) + 's';
      layer.appendChild(el);
      (function (node) {
        trackTimeout(function () { if (node.parentNode) node.parentNode.removeChild(node); }, 1100);
      })(el);
    }

    var floatTag = document.createElement('div');
    floatTag.className = 'kb-bonus-float-badge';
    floatTag.textContent = 'MOTİVASYON ARTTI! +' + tier.powerBonus + ' GÜÇ • +' + tier.moraleBonus + ' MORAL';
    layer.appendChild(floatTag);
    trackTimeout(function () { if (floatTag.parentNode) floatTag.parentNode.removeChild(floatTag); }, 1350);
  }

  function bindPreMatchExtras(state, activeFix, derbyInfo, isUclMode, helpers) {
    var club = state.db.clubs[state.userClubId];
    var isDerby = !!(derbyInfo && derbyInfo.isDerby);
    var context = isUclMode ? 'ucl' : 'league';
    var tiers = getWinBonusTiers(club, isDerby, isUclMode);

    var replayBtn = document.getElementById('kb-replay-derby-btn');
    if (replayBtn && activeFix) {
      replayBtn.addEventListener('click', function () {
        var h = state.db.clubs[activeFix.homeId];
        var a = state.db.clubs[activeFix.awayId];
        playDerbyIntro(derbyInfo, h, a);
      });
    }

    var card = document.getElementById('kb-bonus-card');
    if (!card) return;
    card.querySelectorAll('[data-bonus-tier]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var tid = btn.getAttribute('data-bonus-tier');
        var tier = tiers.find(function (t) { return t.id === tid; });
        if (!tier) return;

        if (tier.amount > 0 && club.budget < tier.amount) {
          helpers.showToast('Kasada yeterli bütçe yok! Gerekli: ' + fmtMoney(tier.amount) + ' (Mevcut: ' + fmtMoney(club.budget) + ')', 'danger');
          return;
        }

        if (tier.amount === 0) {
          state.matchWinBonus = null;
          helpers.showToast('Galibiyet primi kaldırıldı.', 'info');
        } else {
          state.matchWinBonus = {
            week: state.week,
            context: context,
            tierId: tier.id,
            label: tier.label,
            amount: tier.amount,
            powerBonus: tier.powerBonus,
            moraleBonus: tier.moraleBonus
          };
          triggerMotivationBoostAnim(tier);
          helpers.showToast('Soyunma odasına ' + fmtMoney(tier.amount) + ' ' + tier.label + ' vaat edildi!', 'success');
        }

        card.querySelectorAll('[data-bonus-tier]').forEach(function (b) {
          b.classList.toggle('active', b.getAttribute('data-bonus-tier') === tid);
        });
        var pill = document.getElementById('kb-bonus-pill');
        var stEl = document.getElementById('kb-bonus-status');
        if (pill) {
          pill.className = 'badge-pill ' + (tier.amount > 0 ? 'success' : 'info');
          pill.textContent = tier.amount > 0 ? ('VAAT: ' + fmtMoney(tier.amount)) : ('Kasa: ' + fmtMoney(club.budget));
        }
        if (stEl) {
          stEl.innerHTML = tier.amount > 0
            ? ('Soyunma odasına <strong>' + fmtMoney(tier.amount) + '</strong> galibiyet primi vaat edildi! (+' + tier.powerBonus + ' Maç Gücü • Yalnızca galibiyette ödenir)')
            : 'Takıma ekstra motivasyon kazandırmak için galibiyet primi belirleyebilirsin (sadece kazanırsan kasadan düşülür).';
        }
        helpers.saveGame();
      });
    });
  }

  function showWinBonusCelebration(club, bonusObj, oldBudget, newBudget, isDerby) {
    removeOverlay('kb-bonus-celebrate');

    if (global.GAME_SFX) global.GAME_SFX.play('cash', 1.0);
    var coinsHtml = '';
    var icons = ['🪙', '💶', '✨', '💰', '🏆'];
    for (var i = 0; i < 34; i++) {
      var left = Math.round(Math.random() * 96) + 2;
      var delay = (Math.random() * 0.9).toFixed(2);
      var dur = (1.6 + Math.random() * 1.4).toFixed(2);
      var drift = Math.round((Math.random() - 0.5) * 140);
      coinsHtml += '<span class="kb-money-particle" style="left:' + left + '%;animation-delay:' + delay + 's;animation-duration:' + dur + 's;--drift:' + drift + 'px;">' + icons[i % icons.length] + '</span>';
    }

    var overlay = document.createElement('div');
    overlay.id = 'kb-bonus-celebrate';
    overlay.className = 'kb-event-overlay kb-celebrate-overlay';
    overlay.innerHTML =
      '<div class="kb-money-layer">' + coinsHtml + '</div>' +
      '<div class="kb-celebrate-card">' +
        '<span class="badge-pill success" style="margin-bottom:8px;">' + (isDerby ? '🔥 DERBİ ZAFERİ &amp; PRİM DAĞITIMI' : '🏆 GALİBİYET PRİMİ DAĞITILDI') + '</span>' +
        '<h2>Soyunma Odasında Büyük Coşku!</h2>' +
        '<p class="muted-text" style="margin:6px 0 14px;">' + esc(club.name) + ' oyuncuları verilen sözü tuttuğun için büyük sevinç yaşıyor! Takım morali <strong>+' + bonusObj.moraleBonus + '</strong> yükseldi.</p>' +
        '<div class="kb-counter-box">' +
          '<div class="kb-counter-row"><span>Dağıtılan Prim (' + esc(bonusObj.label) + ')</span><strong style="color:#f87171;">-' + fmtMoney(bonusObj.amount) + '</strong></div>' +
          '<div class="kb-counter-row"><span>Kulüp Kasası</span><strong id="kb-budget-counter" style="color:#4ade80;font-size:1.25rem;">' + fmtMoney(oldBudget) + '</strong></div>' +
        '</div>' +
        '<button type="button" class="btn btn-primary" id="kb-celebrate-ok" style="margin-top:16px;width:100%;">Harika! Devam Et</button>' +
      '</div>';

    document.body.appendChild(overlay);

    var counterEl = document.getElementById('kb-budget-counter');
    var steps = 28;
    var step = 0;
    var timer = trackInterval(function () {
      step++;
      var ratio = Math.min(1, step / steps);
      var eased = 1 - Math.pow(1 - ratio, 3);
      var cur = oldBudget + (newBudget - oldBudget) * eased;
      if (counterEl) counterEl.textContent = fmtMoney(cur);
      if (step >= steps) clearInterval(timer);
    }, 35);

    function closeCel() {
      overlay.classList.add('kb-fade-out');
      trackTimeout(function () { removeOverlay('kb-bonus-celebrate'); }, 240);
    }

    document.getElementById('kb-celebrate-ok').addEventListener('click', closeCel);
    overlay.addEventListener('click', function (e) {
      if (e.target === overlay) closeCel();
    });
  }

  // ==========================================================================
  // 3. İLLÜSTRASYONLU BASIN TOPLANTISI & OYUNCU GÖRÜNÜM VERİTABANI
  // ==========================================================================
  var PERSONALITIES = [
    { code: 'ambitious', label: 'Hırslı',   badge: 'danger',  icon: '🔥' },
    { code: 'calm',      label: 'Sakin',    badge: 'info',    icon: '🧊' },
    { code: 'media',     label: 'Medyatik', badge: 'warning', icon: '📸' },
    { code: 'leader',    label: 'Lider',    badge: 'success', icon: '©️' }
  ];

  var SKIN_PALETTE = [
    { base: '#f6d0b1', shade: '#daa680' }, // 0: Açık
    { base: '#ecc09b', shade: '#ce9970' }, // 1: Buğday / Akdeniz
    { base: '#d99f72', shade: '#b57b4e' }, // 2: Esmer
    { base: '#b07449', shade: '#8a5530' }, // 3: Orta koyu
    { base: '#7c4a26', shade: '#5c3318' }, // 4: Koyu kahve
    { base: '#593319', shade: '#3e220f' }  // 5: Çok koyu
  ];

  var HAIR_PALETTE = {
    blk: '#181615',
    dbr: '#362216',
    brn: '#5c3a21',
    lbr: '#8c6239',
    bld: '#e4be58',
    plt: '#f3e5ab',
    red: '#a64422',
    gry: '#94a3b8'
  };

  // Format: [skinIdx, hairColor, hairStyle(0:klasik, 1:kivircik/fade, 2:kisa, 3:uzun, 4:kel, 5:orgu/rasta, 6:dik), beard(0:yok, 1:kirli, 2:gur), extra('mask'|'band')]
  var CUSTOM_APPEARANCES = {
    // --- SÜPER LİG & TÜRK YILDIZLAR ---
    'osimhen':           [4, 'bld', 1, 0, 'mask'],
    'icardi':            [0, 'bld', 0, 1],
    'leroy sane':        [3, 'blk', 5, 1],
    'sane':              [3, 'blk', 5, 1],
    'noa lang':          [2, 'bld', 1, 0],
    'baris alper':       [1, 'dbr', 6, 1],
    'muslera':           [1, 'dbr', 0, 1],
    'torreira':          [1, 'blk', 2, 1],
    'mertens':           [0, 'lbr', 0, 1],
    'davinson sanchez':  [4, 'blk', 2, 1],
    'abdulkerim':        [1, 'dbr', 0, 2],
    'yunus akgun':       [1, 'dbr', 0, 1],
    'gabriel sara':      [1, 'dbr', 0, 1],
    'sallai':            [0, 'lbr', 0, 1],
    'jakobs':            [3, 'blk', 1, 0],
    'gunay guvenc':      [1, 'dbr', 2, 2],
    'kaan ayhan':        [1, 'dbr', 0, 1],
    'lemina':            [4, 'blk', 1, 1],
    'morata':            [1, 'dbr', 0, 1],
    'dzeko':             [0, 'dbr', 2, 1],
    'tadic':             [0, 'dbr', 2, 1],
    'en-nesyri':         [2, 'blk', 2, 2],
    'nesyri':            [2, 'blk', 2, 2],
    'szymanski':         [0, 'lbr', 0, 0],
    'fred':              [3, 'blk', 1, 1],
    'amrabat':           [2, 'blk', 4, 2],
    'livakovic':         [0, 'dbr', 0, 1],
    'irfan can kahveci': [1, 'dbr', 0, 1],
    'talisca':           [3, 'blk', 1, 1],
    'skriniar':          [0, 'dbr', 2, 1],
    'saint-maximin':     [4, 'blk', 5, 1, 'band'],
    'osayi':             [4, 'blk', 1, 0],
    'soyuncu':           [1, 'dbr', 3, 1],
    'ismail yuksek':     [1, 'dbr', 0, 1],
    'oguz aydin':        [1, 'dbr', 0, 1],
    'immobile':          [0, 'lbr', 0, 1],
    'rafa silva':        [1, 'dbr', 2, 1],
    'gedson':            [3, 'blk', 1, 0],
    'mert gunok':        [1, 'dbr', 2, 1],
    'semih kilicsoy':    [1, 'dbr', 0, 0],
    'rashica':           [0, 'dbr', 0, 1],
    'paulista':          [2, 'blk', 2, 1],
    'uduokhai':          [4, 'blk', 1, 1],
    'masuaku':           [4, 'blk', 1, 1],
    'ugurcan':           [1, 'dbr', 0, 1],
    'visca':             [0, 'dbr', 2, 1],
    'banza':             [4, 'blk', 1, 1],
    'nwakaeme':          [5, 'blk', 4, 1],
    'cham':              [3, 'blk', 1, 0],
    'zubkov':            [0, 'lbr', 0, 1],
    'piatek':            [0, 'dbr', 0, 1],
    'kerem akturkoglu':  [1, 'dbr', 0, 1],
    'arda guler':        [1, 'dbr', 0, 0],
    'kenan yildiz':      [1, 'dbr', 0, 0],
    'calhanoglu':        [1, 'dbr', 0, 1],
    'ferdi kadioglu':    [1, 'dbr', 0, 0],
    'orkun kokcu':       [1, 'dbr', 0, 1],

    // --- PREMIER LEAGUE ---
    'haaland':           [0, 'bld', 3, 0],
    'salah':             [2, 'blk', 2, 2],
    'cole palmer':       [0, 'lbr', 0, 0],
    'palmer':            [0, 'lbr', 0, 0],
    'saka':              [4, 'blk', 1, 0],
    'odegaard':          [0, 'bld', 0, 1],
    'declan rice':       [0, 'dbr', 0, 1],
    'saliba':            [4, 'blk', 2, 0],
    'van dijk':          [3, 'blk', 3, 1],
    'alisson':           [1, 'dbr', 0, 2],
    'alexander-arnold':  [3, 'blk', 5, 0],
    'foden':             [0, 'dbr', 2, 0],
    'de bruyne':         [0, 'bld', 0, 0],
    'rodri':             [1, 'dbr', 2, 1],
    'bernardo silva':    [1, 'dbr', 0, 2],
    'grealish':          [0, 'brn', 3, 1, 'band'],
    'bruno fernandes':   [1, 'dbr', 0, 1],
    'rashford':          [4, 'blk', 1, 1],
    'garnacho':          [1, 'dbr', 6, 0],
    'heung-min':         [1, 'blk', 0, 0],
    'son heung':         [1, 'blk', 0, 0],
    'isak':              [4, 'blk', 1, 1],
    'watkins':           [3, 'blk', 1, 1],
    'emiliano martinez': [1, 'dbr', 0, 1],
    'mac allister':      [0, 'red', 0, 2],
    'luis diaz':         [2, 'blk', 2, 0],
    'marmoush':          [2, 'blk', 1, 1],
    'kudus':             [5, 'blk', 1, 0],
    'caicedo':           [4, 'blk', 1, 0],
    'enzo fernandez':    [1, 'dbr', 0, 1],
    'madueke':           [4, 'blk', 1, 0],

    // --- LA LIGA ---
    'mbappe':            [3, 'blk', 2, 0],
    'vinicius':          [4, 'blk', 5, 0],
    'bellingham':        [3, 'blk', 1, 0],
    'valverde':          [1, 'dbr', 0, 1],
    'rodrygo':           [3, 'blk', 1, 0],
    'modric':            [0, 'lbr', 3, 0, 'band'],
    'courtois':          [0, 'dbr', 0, 1],
    'rudiger':           [5, 'blk', 2, 2],
    'camavinga':         [5, 'blk', 5, 0],
    'tchouameni':        [4, 'blk', 1, 1],
    'carvajal':          [1, 'dbr', 0, 2],
    'yamal':             [3, 'blk', 1, 0],
    'lamine':            [3, 'blk', 1, 0],
    'pedri':             [1, 'dbr', 0, 0],
    'gavi':              [1, 'dbr', 0, 0],
    'raphinha':          [2, 'blk', 1, 1],
    'lewandowski':       [0, 'dbr', 0, 1],
    'de jong':           [0, 'bld', 0, 0],
    'dani olmo':         [1, 'dbr', 0, 1],
    'kounde':            [4, 'blk', 5, 1],
    'ter stegen':        [0, 'lbr', 0, 1],
    'griezmann':         [0, 'bld', 3, 1, 'band'],
    'julian alvarez':    [1, 'dbr', 0, 0],
    'oblak':             [0, 'dbr', 2, 2],
    'nico williams':     [5, 'blk', 5, 0],

    // --- SERIE A ---
    'lautaro':           [1, 'blk', 2, 1],
    'barella':           [1, 'dbr', 0, 1],
    'bastoni':           [0, 'dbr', 0, 1],
    'thuram':            [4, 'blk', 1, 1],
    'dimarco':           [0, 'bld', 2, 1],
    'rafael leao':       [4, 'blk', 5, 1],
    'leao':              [4, 'blk', 5, 1],
    'theo hernandez':    [1, 'bld', 2, 1],
    'pulisic':           [0, 'brn', 0, 1],
    'maignan':           [5, 'blk', 4, 2],
    'vlahovic':          [0, 'dbr', 0, 1],
    'bremer':            [3, 'blk', 2, 1],
    'lukaku':            [5, 'blk', 4, 2],
    'kvaratskhelia':     [0, 'dbr', 0, 2],
    'dybala':            [0, 'dbr', 0, 0],
    'lookman':           [4, 'blk', 5, 1],
    'retegui':           [1, 'dbr', 0, 1],
    'mctominay':         [0, 'lbr', 0, 1],

    // --- BUNDESLIGA ---
    'harry kane':        [0, 'lbr', 0, 1],
    'musiala':           [3, 'blk', 1, 0],
    'kimmich':           [0, 'lbr', 0, 1],
    'neuer':             [0, 'lbr', 0, 0],
    'olise':             [3, 'blk', 5, 0],
    'alphonso davies':   [5, 'blk', 1, 0],
    'upamecano':         [5, 'blk', 2, 1],
    'wirtz':             [0, 'lbr', 0, 0],
    'xhaka':             [1, 'dbr', 0, 1],
    'frimpong':          [5, 'blk', 1, 0],
    'grimaldo':          [1, 'dbr', 0, 1],
    'boniface':          [5, 'blk', 2, 1],
    'guirassy':          [4, 'blk', 1, 1],
    'brandt':            [0, 'bld', 0, 0],
    'adeyemi':           [4, 'blk', 1, 0],
    'kobel':             [0, 'lbr', 0, 1],
    'xavi simons':       [3, 'blk', 5, 0],
    'sesko':             [0, 'dbr', 0, 0],
    'openda':            [4, 'blk', 1, 1],

    // --- LIGUE 1 & DİĞER YILDIZLAR ---
    'dembele':           [4, 'blk', 1, 0],
    'hakimi':            [2, 'blk', 2, 1],
    'vitinha':           [1, 'dbr', 0, 1],
    'barcola':           [4, 'blk', 1, 0],
    'donnarumma':        [1, 'dbr', 0, 1],
    'marquinhos':        [2, 'blk', 2, 1],
    'zaire-emery':       [1, 'dbr', 0, 0],
    'joao neves':        [1, 'dbr', 0, 0],
    'desire doue':       [4, 'blk', 1, 0],
    'greenwood':         [3, 'blk', 1, 0],
    'rabiot':            [0, 'brn', 3, 1],
    'lacazette':         [4, 'blk', 2, 2],
    'jonathan david':    [4, 'blk', 1, 0],
    'messi':             [1, 'dbr', 0, 2],
    'cristiano':         [2, 'blk', 0, 0],
    'neymar':            [2, 'blk', 6, 1],
    'kante':             [5, 'blk', 4, 0],
    'benzema':           [2, 'blk', 2, 2]
  };

  var CUSTOM_KEYS_SORTED = Object.keys(CUSTOM_APPEARANCES).sort(function (a, b) {
    return b.length - a.length;
  });

  function getPlayerPersonality(player) {
    if (!player) return PERSONALITIES[0];
    if (player.age >= 30 && player.ovr >= 78) return PERSONALITIES[3];
    return PERSONALITIES[strHash(player.id || player.name) % PERSONALITIES.length];
  }

  function getPlayerAppearance(player) {
    var n = trNorm((player && player.name) || '');
    for (var i = 0; i < CUSTOM_KEYS_SORTED.length; i++) {
      var key = CUSTOM_KEYS_SORTED[i];
      if (n.indexOf(key) !== -1) {
        var cfg = CUSTOM_APPEARANCES[key];
        var sk = SKIN_PALETTE[cfg[0]] || SKIN_PALETTE[1];
        return {
          skin: sk.base,
          shade: sk.shade,
          hair: HAIR_PALETTE[cfg[1]] || HAIR_PALETTE.dbr,
          style: cfg[2] || 0,
          beard: cfg[3] || 0,
          hasMask: cfg[4] === 'mask',
          hasBand: cfg[4] === 'band'
        };
      }
    }

    // Listede olmayan oyuncular ve regenler için sabit hash görünümü
    var h = strHash(((player && player.id) || '') + '_' + n);
    var fallbackHairs = ['blk', 'dbr', 'brn', 'lbr', 'bld'];
    var skin = SKIN_PALETTE[h % SKIN_PALETTE.length];
    var hairKey = fallbackHairs[(h >> 2) % fallbackHairs.length];
    var style = (h >> 4) % 4;
    var beard = (h >> 6) % 3;

    return {
      skin: skin.base,
      shade: skin.shade,
      hair: HAIR_PALETTE[hairKey],
      style: style,
      beard: beard,
      hasMask: false,
      hasBand: false
    };
  }

  function buildSponsorWallSvg(club, isDerby) {
    var c1 = club.color1 || '#ef4444';
    var c2 = club.color2 || '#facc15';
    var brands = [
      { txt: 'APEX', bg: '#f8fafc', fg: '#0f172a' },
      { txt: 'SPOR+', bg: '#dc2626', fg: '#ffffff' },
      { txt: 'NOVA', bg: '#f8fafc', fg: '#0284c7' },
      { txt: 'VOLT', bg: '#fef08a', fg: '#1e293b' },
      { txt: club.short || 'PRO', bg: c1, fg: c2 },
      { txt: 'TURBO', bg: '#f1f5f9', fg: '#0f766e' },
      { txt: 'LİG TV', bg: '#1e3a8a', fg: '#e0f2fe' },
      { txt: 'KİTPRO', bg: '#f8fafc', fg: '#334155' },
      { txt: 'STAR', bg: '#ea580c', fg: '#fff7ed' }
    ];

    var tiles = '';
    var cols = 9;
    var rows = 5;
    var startX = 56;
    var startY = 58;
    var w = 70;
    var h = 23;
    var gx = 7;
    var gy = 7;

    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        var b = brands[(r * 3 + c) % brands.length];
        var x = startX + c * (w + gx);
        var y = startY + r * (h + gy);
        tiles +=
          '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="3" fill="' + esc(b.bg) + '" opacity="0.9"/>' +
          '<text x="' + (x + w / 2) + '" y="' + (y + 15.5) + '" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="900" font-size="9.5" fill="' + esc(b.fg) + '" letter-spacing="0.4">' + esc(b.txt) + '</text>';
      }
    }

    var emblemColor = isDerby ? '#facc15' : '#e2e8f0';
    return (
      '<rect x="38" y="10" width="724" height="214" rx="8" fill="url(#kbWallGrad)" stroke="#475569" stroke-width="2.5"/>' +
      '<circle cx="400" cy="34" r="17" fill="#0f172a" stroke="' + emblemColor + '" stroke-width="2"/>' +
      '<text x="400" y="39" text-anchor="middle" font-size="16">' + (isDerby ? '🔥' : '⚽') + '</text>' +
      tiles
    );
  }

  function buildPlayerHairAndFaceSvg(app, c2) {
    var backHair = '';
    var frontHair = '';

    if (app.style === 0) {
      // Klasik yan taralı / hacimli
      frontHair =
        '<path d="M 484 102 C 484 68, 556 68, 556 102 C 550 84, 535 79, 520 80 C 503 81, 491 88, 484 102 Z" fill="' + app.hair + '"/>' +
        '<path d="M 487 90 C 498 66, 540 63, 553 86 C 540 76, 510 76, 487 90 Z" fill="' + app.hair + '"/>';
    } else if (app.style === 1) {
      // Kıvırcık / fade üst
      frontHair =
        '<path d="M 486 99 C 484 78, 496 67, 520 67 C 544 67, 556 78, 554 99 L 549 91 C 545 80, 495 80, 491 91 Z" fill="#18181b" opacity="0.85"/>' +
        '<circle cx="501" cy="75" r="9" fill="' + app.hair + '"/>' +
        '<circle cx="514" cy="70" r="10" fill="' + app.hair + '"/>' +
        '<circle cx="527" cy="71" r="10" fill="' + app.hair + '"/>' +
        '<circle cx="539" cy="76" r="9" fill="' + app.hair + '"/>';
    } else if (app.style === 2) {
      // Kısa tıraş / buzz cut
      frontHair =
        '<path d="M 488 99 C 488 71, 552 71, 552 99 C 544 86, 496 86, 488 99 Z" fill="' + app.hair + '"/>';
    } else if (app.style === 3) {
      // Uzun / omuzlara inen saç
      backHair =
        '<path d="M 476 146 C 474 100, 486 68, 520 68 C 554 68, 566 100, 564 146 C 556 154, 544 150, 542 138 L 498 138 C 496 150, 484 154, 476 146 Z" fill="' + app.hair + '" stroke="#1c1917" stroke-width="1.2"/>';
      frontHair =
        '<path d="M 484 104 C 483 68, 557 68, 556 104 C 547 84, 534 80, 520 82 C 506 80, 493 84, 484 104 Z" fill="' + app.hair + '"/>';
    } else if (app.style === 4) {
      // Kel / kazıtılmış
      frontHair =
        '<ellipse cx="510" cy="83" rx="10" ry="3.5" fill="#ffffff" opacity="0.26"/>';
    } else if (app.style === 5) {
      // Örgü / rasta
      backHair =
        '<rect x="479" y="96" width="9" height="44" rx="4" fill="' + app.hair + '"/>' +
        '<rect x="552" y="96" width="9" height="44" rx="4" fill="' + app.hair + '"/>';
      frontHair =
        '<path d="M 485 96 C 487 67, 553 67, 555 96 C 544 83, 496 83, 485 96 Z" fill="' + app.hair + '"/>' +
        '<rect x="488" y="72" width="7" height="22" rx="3.5" fill="' + app.hair + '" stroke="#0f172a" stroke-width="0.9"/>' +
        '<rect x="499" y="67" width="7" height="23" rx="3.5" fill="' + app.hair + '" stroke="#0f172a" stroke-width="0.9"/>' +
        '<rect x="511" y="65" width="7" height="23" rx="3.5" fill="' + app.hair + '" stroke="#0f172a" stroke-width="0.9"/>' +
        '<rect x="523" y="65" width="7" height="23" rx="3.5" fill="' + app.hair + '" stroke="#0f172a" stroke-width="0.9"/>' +
        '<rect x="535" y="68" width="7" height="23" rx="3.5" fill="' + app.hair + '" stroke="#0f172a" stroke-width="0.9"/>' +
        '<rect x="545" y="73" width="7" height="21" rx="3.5" fill="' + app.hair + '" stroke="#0f172a" stroke-width="0.9"/>';
    } else {
      // 6: Dik / modern dokulu kesim
      frontHair =
        '<path d="M 486 98 L 489 76 L 502 82 L 512 64 L 523 77 L 534 65 L 545 80 L 554 75 L 554 98 C 544 85, 496 85, 486 98 Z" fill="' + app.hair + '"/>';
    }

    var beardSvg = '';
    if (app.beard === 1) {
      // Kirli sakal
      beardSvg =
        '<path d="M 490 115 C 490 139, 505 143, 520 143 C 535 143, 550 139, 550 115 L 546 121 C 540 131, 500 131, 494 121 Z" fill="' + app.hair + '" opacity="0.28"/>' +
        '<path d="M 508 122 Q 520 119 532 122" stroke="' + app.hair + '" stroke-width="2.4" opacity="0.3" fill="none" stroke-linecap="round"/>';
    } else if (app.beard === 2) {
      // Gür sakal
      beardSvg =
        '<path d="M 488 111 C 488 142, 504 147, 520 147 C 536 147, 552 142, 552 111 L 547 118 C 542 126, 534 122, 520 122 C 506 122, 498 126, 493 118 Z" fill="' + app.hair + '" opacity="0.92"/>' +
        '<ellipse cx="520" cy="130" rx="13" ry="6.5" fill="' + app.skin + '"/>';
    }

    var bandSvg = app.hasBand
      ? '<path d="M 487 91 Q 520 84 553 91 L 553 97 Q 520 90 487 97 Z" fill="' + esc(c2) + '" stroke="#0f172a" stroke-width="1.2"/>'
      : '';

    var maskSvg = app.hasMask
      ? '<path d="M 492 103 Q 520 96 548 103 L 545 117 Q 520 113 495 117 Z" fill="#111827" opacity="0.9"/>' +
        '<ellipse cx="507" cy="109" rx="7" ry="4.5" fill="' + app.skin + '"/>' +
        '<ellipse cx="533" cy="109" rx="7" ry="4.5" fill="' + app.skin + '"/>'
      : '';

    return {
      backHair: backHair,
      frontHair: frontHair,
      beard: beardSvg,
      band: bandSvg,
      mask: maskSvg
    };
  }

  function buildPressRoomSceneSvg(state, club, player, ev) {
    var c1 = club.color1 || '#b91c1c';
    var c2 = club.color2 || '#facc15';
    var app = getPlayerAppearance(player);
    var parts = buildPlayerHairAndFaceSvg(app, c2);
    var presShort = String(state.presidentName || 'Başkan').slice(0, 14);
    var plParts = String(player.name || 'Oyuncu').split(' ');
    var plShort = (plParts.length > 1 ? plParts[plParts.length - 1] : plParts[0]).slice(0, 12);

    return (
      '<svg class="kb-press-svg" viewBox="0 0 800 340" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Basın Toplantısı Sahnesi">' +
        '<defs>' +
          '<linearGradient id="kbStudioBg" x1="0" y1="0" x2="0" y2="1">' +
            '<stop offset="0%" stop-color="#1e293b"/><stop offset="100%" stop-color="#090d1a"/>' +
          '</linearGradient>' +
          '<linearGradient id="kbWallGrad" x1="0" y1="0" x2="0" y2="1">' +
            '<stop offset="0%" stop-color="#22375a"/><stop offset="100%" stop-color="#13223b"/>' +
          '</linearGradient>' +
          '<linearGradient id="kbTableCloth" x1="0" y1="0" x2="0" y2="1">' +
            '<stop offset="0%" stop-color="#1e3357"/><stop offset="100%" stop-color="#0f1b33"/>' +
          '</linearGradient>' +
          '<radialGradient id="kbFlashGlow" cx="50%" cy="50%" r="50%">' +
            '<stop offset="0%" stop-color="#ffffff" stop-opacity="1"/>' +
            '<stop offset="40%" stop-color="#fef08a" stop-opacity="0.8"/>' +
            '<stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>' +
          '</radialGradient>' +
        '</defs>' +

        // Stüdyo arka duvarı ve sponsor panosu
        '<rect x="0" y="0" width="800" height="340" fill="url(#kbStudioBg)"/>' +
        buildSponsorWallSvg(club, ev.isDerby) +

        // ========== SOL KARAKTER: KULÜP BAŞKANI ==========
        '<g class="kb-svg-pres" id="kb-svg-pres">' +
          '<rect x="218" y="138" width="114" height="84" rx="14" fill="#0f172a" stroke="#334155" stroke-width="2"/>' +
          '<path d="M 186 226 C 190 162, 224 146, 275 146 C 326 146, 360 162, 364 226 Z" fill="#1e293b" stroke="#0f172a" stroke-width="2.5"/>' +
          '<polygon points="256,147 294,147 275,198" fill="#f8fafc"/>' +
          '<polygon points="269,154 281,154 284,194 275,208 266,194" fill="' + esc(c1) + '"/>' +
          '<line x1="268" y1="168" x2="282" y2="174" stroke="' + esc(c2) + '" stroke-width="2.5"/>' +
          '<line x1="267" y1="181" x2="283" y2="187" stroke="' + esc(c2) + '" stroke-width="2.5"/>' +
          '<polygon points="246,148 258,148 273,198 242,175" fill="#334155"/>' +
          '<polygon points="304,148 292,148 277,198 308,175" fill="#334155"/>' +
          '<circle cx="297" cy="176" r="5" fill="' + esc(c1) + '" stroke="' + esc(c2) + '" stroke-width="1.6"/>' +
          '<rect x="263" y="128" width="24" height="24" rx="8" fill="#d9a17c"/>' +
          '<ellipse cx="239" cy="108" rx="6" ry="9" fill="#e4b08c"/>' +
          '<ellipse cx="311" cy="108" rx="6" ry="9" fill="#e4b08c"/>' +
          '<rect x="242" y="69" width="66" height="72" rx="30" fill="#f0bf9a" stroke="#7c4a2d" stroke-width="1.8"/>' +
          '<path d="M 240 102 C 239 66, 311 66, 310 102 C 304 82, 286 78, 275 80 C 260 80, 246 86, 240 102 Z" fill="#64748b"/>' +
          '<path d="M 246 82 C 262 66, 294 67, 305 84 C 292 75, 265 75, 246 82 Z" fill="#94a3b8"/>' +
          '<path d="M 252 98 Q 261 94 268 98" stroke="#334155" stroke-width="2.6" fill="none" stroke-linecap="round"/>' +
          '<path d="M 282 98 Q 289 94 298 98" stroke="#334155" stroke-width="2.6" fill="none" stroke-linecap="round"/>' +
          '<circle cx="261" cy="106" r="3.4" fill="#0f172a"/><circle cx="262" cy="105" r="1.1" fill="#fff"/>' +
          '<circle cx="289" cy="106" r="3.4" fill="#0f172a"/><circle cx="290" cy="105" r="1.1" fill="#fff"/>' +
          '<path d="M 275 106 L 273 117 L 279 118" stroke="#b97f59" stroke-width="1.8" fill="none" stroke-linecap="round"/>' +
          '<path class="kb-pres-mouth" d="M 264 126 Q 275 131 286 126" stroke="#7c2d12" stroke-width="2.4" fill="none" stroke-linecap="round"/>' +
          '<g class="kb-pres-hand">' +
            '<path d="M 332 192 C 344 176, 360 175, 367 187 C 371 195, 360 207, 344 208 Z" fill="#f0bf9a" stroke="#7c4a2d" stroke-width="1.6"/>' +
          '</g>' +
        '</g>' +

        // ========== SAĞ KARAKTER: RASTGELE OYUNCU (KULÜP FORMALI) ==========
        '<g class="kb-svg-player" id="kb-svg-player">' +
          '<rect x="464" y="142" width="112" height="80" rx="14" fill="#0f172a" stroke="#334155" stroke-width="2"/>' +
          '<path d="M 436 226 C 440 165, 474 150, 520 150 C 566 150, 600 165, 604 226 Z" fill="' + esc(c1) + '" stroke="#0f172a" stroke-width="2.5"/>' +
          '<path d="M 455 162 L 478 154 L 472 224 L 448 224 Z" fill="' + esc(c2) + '" opacity="0.22"/>' +
          '<path d="M 585 162 L 562 154 L 568 224 L 592 224 Z" fill="' + esc(c2) + '" opacity="0.22"/>' +
          '<path d="M 498 151 Q 520 174 542 151" fill="none" stroke="' + esc(c2) + '" stroke-width="4.5"/>' +
          '<circle cx="545" cy="182" r="8" fill="#0f172a" stroke="' + esc(c2) + '" stroke-width="2"/>' +
          '<text x="545" y="185" text-anchor="middle" font-size="6.5" font-weight="900" fill="' + esc(c2) + '">' + esc((club.short || 'FC').slice(0, 3)) + '</text>' +
          '<text x="520" y="206" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="900" font-size="11" fill="' + esc(c2) + '" opacity="0.92" letter-spacing="1">' + esc(club.short || 'CLUB') + '</text>' +
          parts.backHair +
          '<rect x="509" y="131" width="22" height="23" rx="8" fill="' + app.shade + '"/>' +
          '<ellipse cx="485" cy="111" rx="6" ry="8.5" fill="' + app.shade + '"/>' +
          '<ellipse cx="555" cy="111" rx="6" ry="8.5" fill="' + app.shade + '"/>' +
          '<rect x="488" y="73" width="64" height="69" rx="29" fill="' + app.skin + '" stroke="#451a03" stroke-width="1.8"/>' +
          parts.beard +
          parts.frontHair +
          parts.band +
          parts.mask +
          '<path d="M 499 101 Q 507 98 514 101" stroke="#1c1917" stroke-width="2.4" fill="none" stroke-linecap="round"/>' +
          '<path d="M 526 101 Q 533 98 541 101" stroke="#1c1917" stroke-width="2.4" fill="none" stroke-linecap="round"/>' +
          '<circle cx="507" cy="109" r="3.4" fill="#0f172a"/><circle cx="508" cy="108" r="1.1" fill="#fff"/>' +
          '<circle cx="533" cy="109" r="3.4" fill="#0f172a"/><circle cx="534" cy="108" r="1.1" fill="#fff"/>' +
          '<path d="M 520 109 L 518 119 L 524 120" stroke="' + app.shade + '" stroke-width="1.8" fill="none" stroke-linecap="round"/>' +
          '<path id="kb-player-mouth" d="M 508 127 Q 520 135 532 127" stroke="#451a03" stroke-width="2.5" fill="none" stroke-linecap="round"/>' +
        '</g>' +

        // ========== BASIN MASASI & KULÜP ÖRTÜSÜ ==========
        '<polygon points="74,218 726,218 756,238 44,238" fill="#273d66" stroke="#0f172a" stroke-width="2"/>' +
        '<rect x="44" y="238" width="712" height="102" fill="url(#kbTableCloth)" stroke="#0f172a" stroke-width="2"/>' +
        '<rect x="44" y="238" width="712" height="6" fill="' + esc(c1) + '" opacity="0.85"/>' +
        '<line x1="120" y1="244" x2="112" y2="340" stroke="#0b1326" stroke-width="3" opacity="0.5"/>' +
        '<line x1="680" y1="244" x2="688" y2="340" stroke="#0b1326" stroke-width="3" opacity="0.5"/>' +
        '<circle cx="400" cy="285" r="28" fill="#0b1326" stroke="' + esc(c2) + '" stroke-width="2.5"/>' +
        '<circle cx="400" cy="285" r="22" fill="' + esc(c1) + '" opacity="0.9"/>' +
        '<text x="400" y="291" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="900" font-size="14" fill="' + esc(c2) + '">' + esc(club.short || 'FC') + '</text>' +

        // Su şişeleri
        '<g opacity="0.92">' +
          '<rect x="136" y="191" width="14" height="32" rx="4" fill="#bae6fd" stroke="#0284c7" stroke-width="1.4"/>' +
          '<rect x="139" y="186" width="8" height="5" rx="1.5" fill="#0284c7"/>' +
          '<rect x="136" y="203" width="14" height="8" fill="#0369a1"/>' +
          '<rect x="650" y="191" width="14" height="32" rx="4" fill="#bae6fd" stroke="#0284c7" stroke-width="1.4"/>' +
          '<rect x="653" y="186" width="8" height="5" rx="1.5" fill="#0284c7"/>' +
          '<rect x="650" y="203" width="14" height="8" fill="#0369a1"/>' +
        '</g>' +

        // Masa isimlikleri
        '<g>' +
          '<polygon points="212,235 338,235 334,218 216,218" fill="#f8fafc" stroke="#334155" stroke-width="1.4"/>' +
          '<rect x="216" y="218" width="118" height="4" fill="' + esc(c1) + '"/>' +
          '<text x="275" y="231" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="900" font-size="9.5" fill="#0f172a">' + esc(presShort) + '</text>' +
          '<polygon points="456,235 586,235 582,218 460,218" fill="#f8fafc" stroke="#334155" stroke-width="1.4"/>' +
          '<rect x="460" y="218" width="122" height="4" fill="' + esc(c2) + '"/>' +
          '<text x="521" y="231" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="900" font-size="9.5" fill="#0f172a">' + esc(plShort) + ' • ' + player.ovr + '</text>' +
        '</g>' +

        // Masa mikrofonları ve kabloları
        '<g stroke="#0f172a" stroke-width="2.2" fill="none">' +
          '<path d="M 235 224 Q 230 260 220 295" opacity="0.65"/>' +
          '<path d="M 318 224 Q 326 258 335 292" opacity="0.65"/>' +
          '<path d="M 488 224 Q 482 258 472 292" opacity="0.65"/>' +
          '<path d="M 556 224 Q 564 258 574 292" opacity="0.65"/>' +
        '</g>' +
        '<g>' +
          '<line x1="235" y1="224" x2="246" y2="188" stroke="#1e293b" stroke-width="3.5"/>' +
          '<rect x="240" y="182" width="13" height="12" rx="2" fill="#ef4444"/><ellipse cx="247" cy="179" rx="5.5" ry="7" fill="#111827"/>' +
          '<line x1="316" y1="224" x2="305" y2="188" stroke="#1e293b" stroke-width="3.5"/>' +
          '<rect x="298" y="182" width="13" height="12" rx="2" fill="#38bdf8"/><ellipse cx="304" cy="179" rx="5.5" ry="7" fill="#111827"/>' +
          '<line x1="488" y1="224" x2="498" y2="188" stroke="#1e293b" stroke-width="3.5"/>' +
          '<rect x="492" y="182" width="13" height="12" rx="2" fill="#facc15"/><ellipse cx="499" cy="179" rx="5.5" ry="7" fill="#111827"/>' +
          '<line x1="556" y1="224" x2="546" y2="188" stroke="#1e293b" stroke-width="3.5"/>' +
          '<rect x="539" y="182" width="13" height="12" rx="2" fill="#22c55e"/><ellipse cx="545" cy="179" rx="5.5" ry="7" fill="#111827"/>' +
        '</g>' +

        // Boom Mikrofonlar
        '<g>' +
          '<line x1="-10" y1="224" x2="108" y2="168" stroke="#0f172a" stroke-width="5"/>' +
          '<ellipse cx="116" cy="164" rx="22" ry="10" transform="rotate(-25 116 164)" fill="#475569" stroke="#0f172a" stroke-width="2"/>' +
          '<line x1="810" y1="215" x2="692" y2="160" stroke="#0f172a" stroke-width="5"/>' +
          '<ellipse cx="684" cy="156" rx="22" ry="10" transform="rotate(24 684 156)" fill="#475569" stroke="#0f172a" stroke-width="2"/>' +
        '</g>' +

        // ========== ÖN PLAN: MUHABİRLER & FOTOĞRAFÇILAR ==========
        '<g class="kb-press-crowd">' +
          '<path d="M 10 340 C 18 294, 48 286, 86 292 C 110 296, 124 316, 128 340 Z" fill="#334155" stroke="#0f172a" stroke-width="2"/>' +
          '<circle cx="72" cy="274" r="21" fill="#1e293b" stroke="#0f172a" stroke-width="2"/>' +
          '<rect x="106" y="286" width="24" height="32" rx="3" transform="rotate(-12 118 302)" fill="#f8fafc" stroke="#334155" stroke-width="1.6"/>' +
          '<line x1="110" y1="295" x2="124" y2="292" stroke="#94a3b8" stroke-width="1.5"/>' +
          '<line x1="112" y1="302" x2="126" y2="299" stroke="#94a3b8" stroke-width="1.5"/>' +

          '<path d="M 148 340 C 156 298, 188 290, 224 295 C 246 300, 258 318, 262 340 Z" fill="#475569" stroke="#0f172a" stroke-width="2"/>' +
          '<circle cx="204" cy="280" r="20" fill="#3f2718" stroke="#0f172a" stroke-width="2"/>' +
          '<line x1="238" y1="304" x2="255" y2="262" stroke="#0f172a" stroke-width="5"/>' +
          '<rect x="249" y="254" width="13" height="12" rx="2" fill="#e11d48"/><circle cx="256" cy="251" r="6" fill="#0f172a"/>' +

          '<path d="M 294 340 C 302 306, 330 300, 358 306 C 374 310, 382 324, 386 340 Z" fill="#1e293b" stroke="#0f172a" stroke-width="2"/>' +
          '<circle cx="340" cy="291" r="18" fill="#1c1917" stroke="#0f172a" stroke-width="2"/>' +
          '<rect x="366" y="264" width="14" height="24" rx="2.5" transform="rotate(14 373 276)" fill="#0f172a" stroke="#64748b" stroke-width="1.5"/>' +
          '<rect x="369" y="268" width="8" height="15" transform="rotate(14 373 276)" fill="#38bdf8" opacity="0.8"/>' +

          '<path d="M 434 340 C 442 308, 470 302, 500 308 C 516 312, 526 325, 530 340 Z" fill="#334155" stroke="#0f172a" stroke-width="2"/>' +
          '<circle cx="482" cy="292" r="18" fill="#78350f" stroke="#0f172a" stroke-width="2"/>' +

          '<path d="M 556 340 C 566 298, 598 290, 636 296 C 656 300, 668 318, 672 340 Z" fill="#1e293b" stroke="#0f172a" stroke-width="2"/>' +
          '<circle cx="622" cy="282" r="20" fill="#27272a" stroke="#0f172a" stroke-width="2"/>' +
          '<rect x="572" y="268" width="38" height="24" rx="4" fill="#0f172a" stroke="#475569" stroke-width="1.8"/>' +
          '<circle cx="585" cy="280" r="9" fill="#1e293b" stroke="#94a3b8" stroke-width="2"/>' +
          '<rect x="582" y="256" width="16" height="12" rx="2" fill="#334155" stroke="#0f172a" stroke-width="1.5"/>' +
          '<rect x="585" y="258" width="10" height="7" rx="1" fill="#fef9c3"/>' +

          '<path d="M 684 340 C 694 294, 728 286, 768 292 C 786 296, 796 316, 800 340 Z" fill="#334155" stroke="#0f172a" stroke-width="2"/>' +
          '<circle cx="744" cy="274" r="21" fill="#3b2414" stroke="#0f172a" stroke-width="2"/>' +
          '<rect x="688" y="259" width="42" height="26" rx="4" fill="#0f172a" stroke="#64748b" stroke-width="1.8"/>' +
          '<ellipse cx="694" cy="272" rx="9" ry="11" fill="#1e293b" stroke="#94a3b8" stroke-width="2"/>' +
          '<rect x="702" y="246" width="17" height="13" rx="2" fill="#334155" stroke="#0f172a" stroke-width="1.5"/>' +
          '<rect x="705" y="248" width="11" height="8" rx="1" fill="#fef9c3"/>' +

          '<g class="kb-lens-flash" id="kb-lens-flash-1" transform="translate(590,260)">' +
            '<circle r="48" fill="url(#kbFlashGlow)"/>' +
            '<polygon points="0,-34 5,-6 34,0 5,6 0,34 -5,6 -34,0 -5,-6" fill="#ffffff"/>' +
          '</g>' +
          '<g class="kb-lens-flash" id="kb-lens-flash-2" transform="translate(710,250)">' +
            '<circle r="54" fill="url(#kbFlashGlow)"/>' +
            '<polygon points="0,-38 6,-6 38,0 6,6 0,38 -6,6 -38,0 -6,-6" fill="#ffffff"/>' +
          '</g>' +
        '</g>' +
      '</svg>'
    );
  }

  var sessionUsedPressQIds = [];

  function pOpt(label, mood, eff, rAmb, rCalm, rMed, rLead) {
    return {
      label: label,
      mood: mood,
      effects: {
        fans: eff[0],
        playerMorale: eff[1],
        chemistry: eff[2],
        board: eff[3]
      },
      reactions: {
        ambitious: rAmb,
        calm: rCalm,
        media: rMed,
        leader: rLead
      }
    };
  }

  function buildPressQuestions(club, player, personality, ctx, state) {
    var oppName = ctx.opponentName || 'sıradaki rakibiniz';
    var derbyText = ctx.isDerby ? ('"' + ctx.derbyName + '"') : (oppName + ' karşılaşması');
    var goals = player.goals || 0;
    var assists = player.assists || 0;
    var formText = goals >= 4
      ? ('Bu sezon ' + goals + ' golle harika bir form yakalayan ' + player.name)
      : ('Son haftalarda performansı yakından takip edilen ' + player.name);

    var pool = [
      // ==================== DERBİ ÖZEL (5) ====================
      {
        id: 'derby_hype',
        cat: 'derby',
        reporter: 'DERBİ ÖZEL MUHABİRİ',
        question: "Başkanım, önümüzdeki " + derbyText + " öncesinde taraftarların beklentisi zirvede. Sahada nasıl bir " + club.name + " izleyeceğiz?",
        options: [
          pOpt('"Sahaya sadece kazanmak için çıkacağız, rakibe nefes aldırmayacağız!"', 'hyped', [9, 7, 4, 2],
            'Aynen öyle Başkanım! Bu maçı sahada savaşarak alacağız!',
            'İddialı bir mesaj ama sahada disiplinli kalırsak kazanırız.',
            'Manşetler şimdiden hazır Başkanım, tribünler bayılacak!',
            'Takım arkadaşlarımla konuştum, herkes bu maça kilitlendi.'),
          pOpt('"Rakibe saygı duyuyoruz ama oyun planımıza ve kadromuza güvenimiz tam."', 'happy', [3, 5, 5, 6],
            'Saygı güzel ama ben yine de gol atıp susturmak istiyorum.',
            'En doğrusu bu. Sakin kalıp oyunumuzu oynarsak sonuç gelir.',
            'Dengeli ve şık bir açıklama oldu Başkanım.',
            'Soyunma odasında da tam bu soğukkanlılığa ihtiyacımız var.'),
          pOpt('"Tek bir maça odaklanmıyoruz, bizim hedefimiz sezon sonu şampiyonluk."', 'happy', [5, 2, 3, 7],
            'Büyük hedefler beni hep daha çok ateşler!',
            'Uzun maratonda panik yapmamak en önemli şey.',
            'Taraftar büyük sözleri sever, baskıyı yönetmeye hazırız.',
            'Büyük kulüpler her zaman kupayı hedefler, arkandayız.')
        ]
      },
      {
        id: 'derby_mindgames',
        cat: 'derby',
        reporter: 'DERBİ GÜNDEMİ',
        question: oppName + " cephesinden 'Favori biziz, sahadan net galibiyetle ayrılacağız' şeklinde iddialı açıklamalar geldi. Yanıtınız nedir?",
        options: [
          pOpt('"Konuşmak kolay, cevabı 90 dakika sonunda skorbordda vereceğiz!"', 'hyped', [10, 8, 5, 1],
            'İşte bu! O sözleri sahada yutturacağız!',
            'Bizi ekstra motive ettiler, teşekkür etmek lazım.',
            'Yarın gazetelerin ilk sayfası belli oldu Başkanım!',
            'Soyunma odasında o açıklamayı duvara astık bile.'),
          pOpt('"Biz rakibin sözleriyle değil kendi futbolumuzla ilgileniyoruz."', 'happy', [4, 3, 5, 7],
            'Ben yine de sahada ekstra hırsla oynayacağım.',
            'En profesyonel yaklaşım bu, gürültüye kapılmamak gerek.',
            'Soğukkanlı duruş bazen en sert cevaptır.',
            'Takımı sakin tutmak derbilerde hep kazandırır.'),
          pOpt('"Kağıt üzerinde kim favori olursa olsun derbinin kuralı olmaz."', 'serious', [2, 2, 3, 5],
            'Favori biz olmalıyız Başkanım, kimsenin gerisinde değiliz.',
            'Gerçekçi bir yorum, her detaya dikkat etmeliyiz.',
            'Temkinli bir açıklama, baskıyı rakibe attınız.',
            'Sahada en çok isteyen kazanır, biz hazırız.')
        ]
      },
      {
        id: 'derby_referee',
        cat: 'derby',
        reporter: 'HAKEM & VAR MASASI',
        question: "Büyük " + derbyText + " öncesi hakem ataması sosyal medyada çok tartışılıyor. Hakem yönetiminden endişeli misiniz?",
        options: [
          pOpt('"Adalet istiyoruz! Gözümüz hakemin de VAR odasının da üzerinde olacak."', 'hyped', [8, 4, 3, -2],
            'Hakem konuşulmasın, biz gollerimizi atıp işi bitirelim!',
            'Hakemle uğraşmak yerine futbola odaklanırsak daha iyi.',
            'Ortalık iyice ısındı Başkanım, sosyal medya yıkılacak!',
            'Biz sahada sakin kalacağız, kart tuzağına düşmeyeceğiz.'),
          pOpt('"Hakemlere güveniyoruz, umarım maçtan sonra sadece futbol konuşulur."', 'happy', [2, 3, 4, 8],
            'Yeter ki net pozisyonlarımız yenmesin, gerisi bizde.',
            'Doğru mesaj, saha dışına çıkarsak konsantrasyon bozulur.',
            'Çok centilmence bir çıkış, medyada alkış alır.',
            'Takım arkadaşlarıma hakeme itiraz etmemelerini söyledim.'),
          pOpt('"Hakemi de yenecek kadar iyi oynamalıyız, bahanemiz yok."', 'hyped', [7, 6, 6, 4],
            'Bu zihniyete bayılıyorum! Bahane yok, zafer var!',
            'Güçlü takımlar hakem kararlarına takılmaz.',
            'Tam taraftarın duymak istediği meydan okuma!',
            'Soyunma odasında da tam bunu konuşuyoruz.')
        ]
      },
      {
        id: 'derby_atmosphere',
        cat: 'derby',
        reporter: 'TRİBÜN SESİ',
        question: "Derbi atmosferi çok sert olacak, stadyumda tansiyon tavan yapacak. " + player.name + " bu baskıyı kaldırabilecek mi?",
        options: [
          pOpt('"' + player.name + ' tam da böyle büyük maçların oyuncusudur, sahneyi yakacak!"', 'hyped', [6, 11, 4, 3],
            'Büyük maçlar benim oyun alanım! Bekleyin ve görün!',
            'Bu güven bana ekstra güç veriyor Başkanım.',
            'Kameralar üzerimdeyken daha da iyi oynarım!',
            'Baskı varsa sorumluluk almaktan asla kaçmam.'),
          pOpt('"Sadece tek bir oyuncuya değil, 11 kişilik takım ruhuna güveniyoruz."', 'happy', [4, 4, 8, 5],
            'Takım kazansın da golü kimin attığı önemli değil.',
            'Doğru, derbiler bireysel değil kolektif kazanılır.',
            'Herkesi sahiplenen çok akıllıca bir cevap.',
            'Birlik olursak hiçbir tribün bizi yıldıramaz.'),
          pOpt('"Baskıdan korkan bu kulübün formasını giyemez."', 'serious', [6, -2, 3, 4],
            'Korkmak mı? Ben bu anı sezon başından beri bekliyorum!',
            'Biraz sert ama büyük kulübün gerçeği bu.',
            'Sert manşet çıktı Başkanım, herkes bunu konuşur!',
            'Bu ağırlığı taşımaya hazırız, kimsenin şüphesi olmasın.')
        ]
      },
      {
        id: 'derby_tactics',
        cat: 'derby',
        reporter: 'TAKTİK ANALİZ',
        question: "Derbide önde agresif baskı mı yapacaksınız, yoksa rakibin açığını bekleyen kontrollü bir oyun mu planlıyorsunuz?",
        options: [
          pOpt('"İlk düdükten itibaren saldıracağız! Rakibi kendi yarı sahasına hapsedeceğiz."', 'hyped', [8, 7, 4, 2],
            'Ofansif futbol! Tam istediğim oyun planı!',
            'Savunma arkasına dikkat edersek erken gol buluruz.',
            'Seyir zevki yüksek, bol gollü bir şov sözü verdiniz!',
            'İlk 15 dakikada tempoyu biz belirleyeceğiz.'),
          pOpt('"Taktik planımızı burada rakibe hediye etmeyeceğiz, sahada görürler."', 'happy', [5, 5, 5, 6],
            'Sürprizlerimiz var, rakip neye uğradığını şaşıracak!',
            'Çok akıllıca, rakibe koz vermemek gerekir.',
            'Gizemli bir cevap, yorumcular sabaha kadar tartışır!',
            'Hafta boyu çalıştığımız planı eksiksiz uygulayacağız.'),
          pOpt('"Önce gol yemeyip sabırlı oynayacağız, fırsat mutlaka ayağımıza gelecek."', 'happy', [1, 3, 6, 7],
            'Kontratakta yakaladığım ilk pozisyonu bitiririm.',
            'Derbilerde sabır her zaman en büyük silahtır.',
            'Risk almayan ama akılcı bir yaklaşım.',
            'Savunma disiplinini bozmazsak maç bizim olur.')
        ]
      },

      // ==================== MAÇ & TAKTİK (6) ====================
      {
        id: 'match_expectation',
        cat: 'match',
        reporter: 'SPOR SERVİSİ',
        question: "Başkanım, sıradaki " + oppName + " maçı öncesi hazırlıklar nasıl gidiyor? Taraftar nasıl bir oyun beklemeli?",
        options: [
          pOpt('"Tempolu, hücumcu ve taraftarı ayağa kaldıran bir futbol oynayacağız!"', 'hyped', [7, 6, 4, 3],
            'Hücum futbolu demek bol gol demek, hazırım!',
            'Tempoyu doğru ayarlarsak rahat kazanırız.',
            'Tribünleri dolduracak harika bir davet oldu!',
            'Takım olarak çok iştahlıyız, bunu sahaya yansıtacağız.'),
          pOpt('"Rakibi küçümsemiyoruz, disiplinli oynayıp 3 puanı alacağız."', 'happy', [3, 4, 6, 6],
            'Ciddiyeti elden bırakmadan farkı erken açmalıyız.',
            'Ligde kolay maç yok, en doğru yaklaşım bu.',
            'Tecrübeli bir başkan açıklaması.',
            'Soyunma odasında da kimse rehavete kapılmıyor.'),
          pOpt('"Rotasyon yapıp tüm kadromuza şans verebileceğimiz bir süreçteyiz."', 'happy', [2, 2, 7, 5],
            'Ben her maç ilk 11\'de oynamak isterim Başkanım!',
            'Uzun sezonda herkesin hazır tutulması şart.',
            'Bakalım kimler forma giyecek, merak uyandırdınız.',
            'Yedek kulübemizin de ne kadar güçlü olduğunu göstereceğiz.')
        ]
      },
      {
        id: 'title_race',
        cat: 'match',
        reporter: 'LİG MASASI',
        question: "Puan tablosundaki yarış kızışıyor. Her puanın altın değerinde olduğu bu haftalarda takım üzerinde stres var mı?",
        options: [
          pOpt('"Stres rakiplerimizde olsun, biz zirveye alışkın bir camiayız!"', 'hyped', [8, 7, 5, 3],
            'Özgüven budur! Zirveyi kimseye bırakmayacağız!',
            'Baskıyı keyfe dönüştürürsek önümüzde kimse duramaz.',
            'Rakiplere net bir psikolojik üstünlük mesajı!',
            'Bu özgüven soyunma odasına da direkt yansıyor.'),
          pOpt('"Maç maç bakıyoruz; önümüzdeki 90 dakikadan başka bir şey düşünmüyoruz."', 'happy', [3, 4, 6, 7],
            'Önce bu maçı kazanalım, sonra sıradakine bakarız.',
            'En sağlıklı kafa yapısı bu, hesaba kitaba gerek yok.',
            'Klasik ama risksiz bir açıklama Başkanım.',
            'Takımı adım adım hedefe odaklamak en doğrusu.'),
          pOpt('"Puan kaybına tahammülümüz yok, herkes bunun farkında olmalı."', 'serious', [4, -3, 2, 6],
            'Mesaj alındı Başkanım, hata yapma lüksümüz yok.',
            'Biraz baskı yaratabilir ama ciddiyet iyidir.',
            'Başkan net uyarısını yaptı, kameralar kayıtta!',
            'Sorumluluğumuzun farkındayız, gereğini yapacağız.')
        ]
      },
      {
        id: 'set_pieces',
        cat: 'match',
        reporter: 'TAKTİK ANALİZ',
        question: "Son maçlarda duran toplarda ve geçiş savunmasında zaman zaman zorlandığınız konuşuluyor. Bu konuda özel çalışıyor musunuz?",
        options: [
          pOpt('"Teknik ekibimiz her detayı analiz ediyor, bu hafta eksiklerimizi kapattık."', 'happy', [3, 5, 6, 6],
            'Bu maçta duran toptan gol atıp cevabı biz vereceğiz!',
            'Antrenmanlarda gerçekten çok verimli tekrarlar yaptık.',
            'Teknik ekibe sahip çıkan net bir mesaj.',
            'Savunma paylaşımında artık çok daha netiz.'),
          pOpt('"Hücum oynayan her takım zaman zaman risk alır, biz daha fazla gol atmaya bakıyoruz."', 'hyped', [6, 5, 3, 2],
            'Aynen öyle, 1 yersek 3 atarız!',
            'Riski dengeli alırsak seyir zevki de sonuç da gelir.',
            'Cesur bir futbol felsefesi, taraftar bunu sever!',
            'Hücum gücümüze güveniyoruz ama arkayı da boşlamayacağız.'),
          pOpt('"Bireysel dikkatsizlikler oldu, futbolcularımızdan daha yüksek konsantrasyon bekliyorum."', 'serious', [2, -4, 1, 5],
            'Haklısınız, kendi adıma daha dikkatli olacağım.',
            'Özeleştiri her zaman gelişimin ilk adımıdır.',
            'Oyunculara hafif bir sitem geldi Başkanım...',
            'Soyunma odasında bu hataları aramızda çözdük.')
        ]
      },
      {
        id: 'away_form',
        cat: 'match',
        reporter: 'SAHA KENARI',
        question: "Deplasman maçlarında iç sahadaki kadar dominant bir " + club.name + " göremediğimiz yorumları yapılıyor. Katılıyor musunuz?",
        options: [
          pOpt('"İçeride de dışarıda da karakterimiz aynı; kazanmak için oynuyoruz!"', 'hyped', [6, 6, 5, 4],
            'Deplasman tribünlerini susturmak ayrı bir keyif!',
            'Dış sahada da topa sahip olmaya devam edeceğiz.',
            'Güçlü ve net bir duruş sergilediniz.',
            'Nerede oynarsak oynayalım bu arma için savaşırız.'),
          pOpt('"Deplasmanlar zordur ama taraftarımızın desteği her şehirde bizimle."', 'happy', [8, 4, 4, 5],
            'Deplasman tribününde onları görünce yorgunluk kalmıyor!',
            'Taraftarın enerjisi deplasmanda ekstra fark yaratıyor.',
            'Tribünlerin gönlünü fetheden bir yanıt!',
            'Her stadyumda kendimizi evimizde hissediyoruz.'),
          pOpt('"Haklı eleştiriler var, dış saha oyun planımızı biraz daha pragmatik hale getiriyoruz."', 'happy', [2, 3, 5, 7],
            'Yeter ki 3 puanı alıp dönelim, şekli önemli değil.',
            'Gerçekçi tespit, deplasmanda akıllı oynamak şart.',
            'Eleştiriye açık olmak medyada saygı uyandırır.',
            'Önemli olan puanları toplayıp evimize dönmek.')
        ]
      },
      {
        id: 'fixture_congestion',
        cat: 'match',
        reporter: 'SPOR SERVİSİ',
        question: "Yoğun maç takvimi nedeniyle kadroda yorgunluk belirtileri konuşuluyor. Fikstür sıkışıklığını nasıl yöneteceksiniz?",
        options: [
          pOpt('"Geniş ve kaliteli bir kadromuz var; her oyuncumuz bu tempoya hazır."', 'happy', [4, 5, 8, 6],
            'Ben haftada üç maç bile oynarım, enerjim yerinde!',
            'Doğru rotasyonla sezon sonuna kadar diri kalırız.',
            'Kadro derinliğine güvenen güçlü bir açıklama.',
            'Takımda herkes birbirinin açığını kapatmaya hazır.'),
          pOpt('"Yorgunluk bahanesi olmaz, büyük hedefler büyük fedakârlık ister."', 'serious', [5, -2, 3, 5],
            'Pes etmek yok, gerekirse dişimizi sıkar oynarız!',
            'Profesyoneliz, dinlenmemize ekstra özen göstereceğiz.',
            'Sert bir disiplin mesajı verdiniz Başkanım.',
            'Büyük kulüplerin kaderi bu, altından kalkacağız.'),
          pOpt('"Sağlık ve kondisyon ekibimiz bilimsel verilerle yüklemeleri ayarlıyor."', 'happy', [2, 6, 5, 7],
            'Kendimi fiziksel olarak sezonun en iyi halinde hissediyorum.',
            'Modern futbolda sakatlıktan korunmak her şeyden önemli.',
            'Kurumsal ve modern bir kulüp imajı çizdiniz.',
            'Tesislerdeki çalışma şartları gerçekten çok üst düzey.')
        ]
      },
      {
        id: 'europe_ucl',
        cat: 'match',
        reporter: 'AVRUPA BASINI',
        question: "Taraftar sadece ligi değil, Avrupa arenasında da ses getiren bir " + club.name + " hayal ediyor. Avrupa hedefiniz ne?",
        options: [
          pOpt('"Avrupa\'da kupa kazanmak hayal değil, bu kulübün genlerinde var!"', 'hyped', [10, 8, 5, 3],
            'Avrupa gecelerinin müziğini duyunca tüylerim diken diken oluyor!',
            'Büyük vizyon ama adım adım gruptan çıkıp ilerlemeliyiz.',
            'Bu sözler Avrupa basınına da çevrilir Başkanım!',
            'Her Avrupa maçında bu kulübün adını gururla duyuracağız.'),
          pOpt('"Önce ligde istikrar, sonra Avrupa\'da her turu tek tek zorlayacağız."', 'happy', [4, 4, 5, 8],
            'İki kulvarda da sonuna kadar yarışacak gücümüz var.',
            'Ayakları yere basan, çok mantıklı bir plan.',
            'Dengeli ve yönetici gibi bir vizyon.',
            'İstikrar yakalarsak Avrupa\'da da sürpriz yaparız.'),
          pOpt('"Avrupa devleriyle aradaki bütçe farkını mücadele ve taktikle kapatacağız."', 'happy', [6, 6, 7, 5],
            'Sahada paralar değil 11 futbolcu oynuyor, kimseden korkmam!',
            'Takım savunması ve disiplinle her devi yenebiliriz.',
            'Mütevazı ama çok iddialı bir meydan okuma.',
            'Yüreğimizi ortaya koyarsak devleri de deviririz.')
        ]
      },

      // ==================== OYUNCU ODAKLI (8) ====================
      {
        id: 'player_role',
        cat: 'player',
        reporter: 'KULÜP MUHABİRİ',
        question: formText + " bugün yanınızda. Oyuncunuzun takımdaki rolü ve gelecek planlaması hakkında ne söylersiniz?",
        options: [
          pOpt('"' + player.name + ' bu takımın vazgeçilmezlerinden biri, ona güvenimiz sonsuz!"', 'hyped', [5, 12, 4, 2],
            'Bu güveni gollerim ve mücadelemle boşa çıkarmayacağım!',
            'Teşekkürler Başkanım, sahada elimden geleni yapmaya devam edeceğim.',
            'Duydunuz arkadaşlar, buranın yıldızı kalmaya devam ediyor!',
            'Bu forma için terimin son damlasına kadar savaşırım.'),
          pOpt('"Kimsenin yeri garanti değil; forma her zaman en çok çalışanındır."', 'serious', [2, -4, 6, 7],
            'Rekabetten korkmam, formayı söke söke alırım!',
            'Doğru olan bu, herkes antrenmanda kendini kanıtlamalı.',
            'Biraz sert oldu Başkanım ama mesajı aldım...',
            'Takım içi disiplin için haklısınız, tempoyu artıracağız.'),
          pOpt('"Hem saha içinde hem soyunma odasında gençlere örnek olmasını bekliyoruz."', 'happy', [4, 7, 7, 4],
            'Örnek olmak için önce sahada fark yaratacağım!',
            'Genç kardeşlerimize elimden geldiğince destek oluyorum.',
            'Hem liderlik hem şov, ikisini de yaparız Başkanım!',
            'Bu sorumluluğu taşımaktan gurur duyuyorum.')
        ]
      },
      {
        id: 'transfer_rumor',
        cat: 'player',
        reporter: 'TRANSFER & MEDYA MASASI',
        question: "Avrupa kulüplerinin " + player.name + " ile ilgilendiği ve menajerinin nabız yokladığı iddia ediliyor. Yanıtınız nedir?",
        options: [
          pOpt('"Satılık oyuncumuz yok! ' + player.name + ' ile yeni kupalar kazanacağız."', 'hyped', [8, 9, 5, -1],
            'Burada yarım kalan bir hikâyemiz var, kupayı almadan gitmem!',
            'Kafam tamamen burada, dedikodulara kulak asmıyorum.',
            'Kameralar çeksin: Bu kulüpte kalıyorum ve çok mutluyum!',
            'Taraftarımızın sevgisi her tekliften daha değerli.'),
          pOpt('"Futbolda her oyuncunun bir değeri vardır; kulübün menfaati neyi gerektirirse o olur."', 'serious', [-4, -6, -2, 8],
            'Peki Başkanım... Ben yine de sahada değerimi katlayacağım.',
            'Profesyonel bir bakış açısı, bunu anlayışla karşılıyorum.',
            'Eyvah, yarın gazeteler beni üç farklı takıma yazacak!',
            'Önemli olan kulübün geleceği ama sahaya odaklanmalıyız.'),
          pOpt('"Bu haberler asılsız. Tek gündemimiz taraftarımızı bu hafta mutlu etmek."', 'happy', [6, 4, 6, 5],
            'Konuşmayı bırakıp sahada cevap verelim!',
            'Gündemi kapatmak için en net yanıt buydu.',
            'Kısa ve net, gazeteciler başka soru bulsun!',
            'Aynen öyle, tamamen maça konsantreyiz.')
        ]
      },
      {
        id: 'form_goals',
        cat: 'player',
        reporter: 'İSTATİSTİK SERVİSİ',
        question: player.name + " bu sezon şu ana kadar " + goals + " gol ve " + assists + " asistle oynuyor. Bu performans beklentinizi karşılıyor mu?",
        options: [
          pOpt('"Harika gidiyor ama onun çok daha büyük bir potansiyeli olduğunu biliyoruz!"', 'hyped', [4, 9, 4, 4],
            'Daha yeni başlıyorum Başkanım, sayıları ikiye katlayacağım!',
            'Her hafta üstüne koyarak ilerlemek istiyorum.',
            'İstatistikler güzel ama en güzeli sezon sonu kupa fotoğrafı!',
            'Takım arkadaşlarım olmasa bu sayılar çıkmazdı.'),
          pOpt('"Sadece gol ve asiste bakmıyoruz; saha içindeki mücadelesi bizim için çok değerli."', 'happy', [5, 10, 6, 5],
            'Sahada basmadık yer bırakmam, bunu görmeniz çok mutlu etti.',
            'Görünmeyen işleri takdir etmeniz gerçekten çok kıymetli.',
            'İşte futboldan anlayan başkan yorumu!',
            'Önemli olan takımın kazanması, her görevde varım.'),
          pOpt('"Büyük oyuncular kritik anlarda daha fazla skor üretmeli, çıtayı yükseltmeliyiz."', 'serious', [2, -3, 3, 6],
            'Meydan okumayı kabul ediyorum! Önümüzdeki maçta görün!',
            'Haklısınız, son vuruşlarda daha soğukkanlı olmalıyım.',
            'Kameralar önünde gaza getirme taktiği ha Başkanım?',
            'Daha fazla sorumluluk almaya hazırım.')
        ]
      },
      {
        id: 'contract_renewal',
        cat: 'player',
        reporter: 'TRANSFER MASASI',
        question: "Kulislere göre " + player.name + " için yeni sözleşme ve maaş iyileştirmesi gündemde. Masaya oturacak mısınız?",
        options: [
          pOpt('"Hakkını veren her oyuncumuzu ödüllendiririz, zamanı gelince masaya otururuz."', 'happy', [4, 9, 6, 5],
            'Sahada konuşayım, gerisi zaten kendiliğinden gelir!',
            'Kulübün bana değer verdiğini bilmek yeterli.',
            'Menajerim şu an televizyonun başında gülümsüyordur!',
            'Benim önceliğim hep saha içi, kulübüme güveniyorum.'),
          pOpt('"Sözleşme işlerini sezon sonunda konuşuruz, şimdi sadece futbol zamanı."', 'happy', [3, 2, 4, 8],
            'Tamamdır, sezon sonunda kupayla otururuz masaya!',
            'Çok doğru, sezon ortasında kafa karışıklığına gerek yok.',
            'Pazarlığı sonraya saklayan akıllı bir hamle.',
            'Kesinlikle, şu an tek odağımız puan tablosu.'),
          pOpt('"Kulübün maaş dengesini kimse için bozmayız, her şey bütçemize göre olur."', 'serious', [1, -5, 2, 9],
            'Sahada verdiğim katkının karşılığını elbet konuşuruz.',
            'Kulübün finansal sağlığı elbette önemli.',
            'Biraz soğuk rüzgârlar esti Başkanım...',
            'Kurallara ve takım dengesine saygı duyarım.')
        ]
      },
      {
        id: 'player_captaincy',
        cat: 'player',
        reporter: 'KULÜP MUHABİRİ',
        question: "Zor anlarda sahada arkadaşlarını ayağa kaldıracak liderler aranıyor. " + player.name + " bu liderlik rolüne ne kadar yakın?",
        options: [
          pOpt('"Saha içinde duruşuyla zaten doğal bir lider, arkadaşları ona güveniyor!"', 'hyped', [5, 11, 7, 3],
            'Zor anlarda topu istemekten asla çekinmem!',
            'Sakinliğimle takımı ayakta tutmaya çalışıyorum.',
            'Liderlik yakışır Başkanım, tribünle bağımız harika!',
            'Pazuband olsun olmasın bu takım için hep önde yürürüm.'),
          pOpt('"Bizim takımımızda tek değil, sahada 11 tane lider istiyoruz."', 'happy', [4, 5, 8, 6],
            'Herkes elini taşın altına koyarsa kimse bizi durduramaz.',
            'Sorumluluğu paylaşmak her zaman daha sağlıklıdır.',
            'Takım içi dengeyi koruyan şık bir cevap.',
            'Aynen öyle, hepimiz birbirimizin lideriyiz.'),
          pOpt('"Liderlik sözle değil, en kötü günde pes etmeyerek kazanılır."', 'serious', [5, 2, 4, 5],
            'Bunu sahada göstereceğim, laf değil icraat!',
            'Çok haklı bir söz, istikrar her şeydir.',
            'Sosyal medyada paylaşılacak cinsten bir alıntı!',
            'Zor günlerde ayakta kalmak bizim görevimiz.')
        ]
      },
      {
        id: 'training_tempo',
        cat: 'player',
        reporter: 'SAHA KENARI',
        question: "Tesislerden gelen bilgilere göre antrenman temposu son günlerde ciddi şekilde artmış. Futbolcular bu yüklemeye nasıl tepki veriyor?",
        options: [
          pOpt('"Şampiyonluk isteyen takım çok çalışır! Oyuncularımızın hırsından çok memnunum."', 'hyped', [6, 6, 7, 5],
            'İdman ne kadar sert olursa maç o kadar kolay geçer!',
            'Yorucuydu ama sahada karşılığını fazlasıyla alacağız.',
            'Tesislerde ter dökülüyor, taraftar bunu bilsin!',
            'Kimse şikâyet etmiyor, herkes ekstra çalışma yapıyor.'),
          pOpt('"Çalışma kadar dinlenmeye ve takım içi neşeye de önem veriyoruz."', 'happy', [4, 8, 8, 4],
            'Soyunma odasında keyifler yerinde olunca goller de geliyor!',
            'Dengeli tempo sakatlık riskini azaltır, harika gidiyoruz.',
            'Mutlu futbolcu iyi oynar Başkanım!',
            'Takım içi atmosfer son yılların en iyisi.'),
          pOpt('"Henüz istediğimiz fiziksel seviyede değiliz, tempoyu daha da artıracağız."', 'serious', [3, -4, 2, 6],
            'Sorun değil, ekstra koşu gerekiyorsa koşarım!',
            'Biraz daha kondisyon kazanırsak 90 dakika düşmeyiz.',
            'Eyvah, yarınki idman çok uzun geçecek anlaşılan...',
            'Eksiklerimizi kapatmak için ne gerekiyorsa yaparız.')
        ]
      },
      {
        id: 'player_criticism',
        cat: 'player',
        reporter: 'MEDYA MASASI',
        question: "Bazı yorumcular " + player.name + " hakkında 'Bazen oyundan kopuyor' şeklinde eleştiriler yaptı. Oyuncunuza destek olacak mısınız?",
        options: [
          pOpt('"O yorumcular maçları başka gözle izliyor herhalde! ' + player.name + ' bizim gözbebeğimizdir."', 'hyped', [7, 13, 5, 1],
            'İşte benim Başkanım! Onlara cevabı sahada golle vereceğim!',
            'Arkamda durduğunuz için çok teşekkür ederim Başkanım.',
            'O yorumculara güzel bir kapak oldu doğrusu!',
            'Bu sahip çıkışı asla unutmayacağım, sahada ödeyeceğim.'),
          pOpt('"Eleştiriler futbolun parçası, biz sadece sahadaki emeğe ve istatistiğe bakarız."', 'happy', [3, 6, 5, 7],
            'Beni eleştirenler her zaman daha çok motive eder.',
            'Dışarıdaki gürültüye kulak asmadan işime bakıyorum.',
            'Sakin ve kaliteli bir yanıt oldu.',
            'Önemli olan teknik ekip ve yönetimin ne düşündüğü.'),
          pOpt('"Her oyuncumuzun geliştirmesi gereken yönler var, yapıcı eleştirilere açığız."', 'serious', [1, -3, 3, 6],
            'Daha iyisini yapabileceğimi ben de biliyorum, çalışıyorum.',
            'Haklılar, 90 dakika boyunca oyunun içinde kalmalıyım.',
            'Biraz daha destek beklerdim ama sorun yok Başkanım.',
            'Eksiklerimin farkındayım, daha güçlü döneceğim.')
        ]
      },
      {
        id: 'youth_academy',
        cat: 'player',
        reporter: 'ALTYAPI & GELECEK',
        question: "Taraftarlar altyapıdan yetişen genç oyuncuların da A takımda daha fazla süre almasını istiyor. Bu konuda planınız nedir?",
        options: [
          pOpt('"Gençler bizim geleceğimiz! Hak eden her gence bu formayı korkmadan veririz."', 'hyped', [8, 5, 7, 5],
            'Gençlerle rekabet etmek beni de hep diri tutuyor!',
            'Altyapıda gerçekten çok yetenekli kardeşlerimiz var.',
            'Taraftar altyapı oyuncularını sahada görmeye bayılır!',
            'Onlara ağabeylik yapıp takıma alıştırmak bizim görevimiz.'),
          pOpt('"Gençleri baskı altında ezmeden, tecrübeli yıldızların yanında yavaş yavaş pişiriyoruz."', 'happy', [4, 6, 7, 7],
            'Benden öğrenecek çok şeyleri var, kapım hep açık!',
            'En doğru gelişim modeli bu, acele etmemek lazım.',
            'Çok planlı ve bilinçli bir proje izlenimi verdiniz.',
            'Tecrübe ile gençlik enerjisini iyi harmanlıyoruz.'),
          pOpt('"Önceliğimiz anlık başarı ve kupalar; hazır olan oynar, yaşa bakmayız."', 'serious', [3, 2, 3, 6],
            'Büyük kulüpte yaşa değil performansa bakılır, doğru.',
            'Adil olan bu: kim hazırsa formayı o alır.',
            'Net ve sonuç odaklı bir başkan duruşu.',
            'Sahada kazanmak için en hazır 11 çıkmalı.')
        ]
      },

      // ==================== KULÜP & EKONOMİ & YÖNETİM (6) ====================
      {
        id: 'dressing_room',
        cat: 'club',
        reporter: 'KULÜP MUHABİRİ',
        question: "Bazı köşe yazarları soyunma odasında küçük gruplaşmalar olduğunu öne sürdü. Takım içi hava gerçekten nasıl?",
        options: [
          pOpt('"Tamamen uydurma! Soyunma odamızda son yılların en güçlü aile ortamı var."', 'hyped', [6, 7, 9, 4],
            'Herkes birbiri için savaşıyor, bu haberlere gülüp geçiyoruz!',
            'İçerideki birlikteliği bozmaya çalışıyorlar ama boşuna.',
            'Bizi bölmeye çalışanlara prim vermeyelim Başkanım!',
            'Yemeklerde bile hep beraberiz, tam bir aileyiz.'),
          pOpt('"Rekabetin olduğu her yerde ufak tartışmalar olur ama hepimiz aynı hedefe kilitliyiz."', 'happy', [3, 4, 6, 7],
            'Kazanma hırsından çıkan tartışmalar takımı büyütür.',
            'Çok samimi ve dürüst bir açıklama oldu.',
            'Şeffaf konuşunca dedikodunun önü kesilir.',
            'Saha içinde tartışırız, soyunma odasında sarılırız.'),
          pOpt('"Takım ruhunu bozan kim olursa olsun gözünün yaşına bakmayız!"', 'serious', [4, -3, 3, 6],
            'Herkes işine bakıyor zaten Başkanım, merak etmeyin.',
            'Disiplin şart ama içeride ciddi bir problem yok.',
            'Otoriter bir çıkış, herkes hizaya gelir!',
            'Soyunma odasında düzeni biz de koruyoruz.')
        ]
      },
      {
        id: 'coach_trust',
        cat: 'club',
        reporter: 'SPOR SERVİSİ',
        question: "Teknik direktörünüzün bazı oyuncu değişiklikleri ve oyun tercihleri eleştiriliyor. Hocanıza olan güveniniz tam mı?",
        options: [
          pOpt('"Hocamızın sonuna kadar arkasındayız! Proje ve istikrar bizim için her şeydir."', 'happy', [4, 6, 8, 7],
            'Hocamızla iletişimimiz harika, sisteme güveniyoruz!',
            'İstikrar olmayan yerde başarı gelmez, çok doğru.',
            'Hoca şu an rahat bir nefes almıştır Başkanım!',
            'Takım olarak hocamızın planına tamamen inanıyoruz.'),
          pOpt('"Teknik konular hocamızın işidir, biz sadece sezon sonundaki kupalara bakarız."', 'happy', [3, 3, 4, 8],
            'Herkes kendi işini yapınca kulüp rayında gider.',
            'Kurumsal yaklaşım budur, işine karışmamak önemli.',
            'Profesyonel ama ince bir mesaj içeren cevap.',
            'Sahada hocamızın istediklerini eksiksiz yapacağız.'),
          pOpt('"Her maçtan sonra oturup eksikleri açıkça konuşuyoruz, kimse eleştiriden muaf değil."', 'serious', [3, -1, 1, 5],
            'Hepimiz daha iyi olmak için çabalıyoruz.',
            'İletişimin açık olması iyi ama baskıyı artırmamak gerek.',
            'Yarın gazeteler "Başkan hocayı uyardı" diye manşet atar!',
            'Hepimiz aynı gemideyiz, birlikte toparlanacağız.')
        ]
      },
      {
        id: 'winter_transfer',
        cat: 'club',
        reporter: 'TRANSFER MASASI',
        question: "Taraftarlar sosyal medyada 'Yıldız transfer istiyoruz!' kampanyası başlattı. Kadroya yeni bir takviye görecek miyiz?",
        options: [
          pOpt('"Fırsat çıkarsa taraftarımızı ayağa kaldıracak bir yıldızı getirmekten çekinmeyiz!"', 'hyped', [10, 2, 2, 2],
            'Kaliteli rakipler gelsin, rekabet beni daha da parlatır!',
            'Doğru bölgeye nokta atışı takviye takımı rahatlatır.',
            'Taraftar şu an havalimanına gitmeye hazırlanıyor Başkanım!',
            'Takıma katkı verecek her isme kapımız açık.'),
          pOpt('"Mevcut kadromuz ligin en iyisi; önce kendi oyuncularımıza sahip çıkacağız."', 'happy', [3, 10, 9, 6],
            'İşte bu! Dışarıda aramaya gerek yok, yıldızlar burada!',
            'Kadroya duyulan bu güven hepimize moral oldu.',
            'Mevcut oyuncuların gönlünü kazanan akıllı bir cevap.',
            'Bize güvendiğiniz sürece yüzünüzü kara çıkarmayız.'),
          pOpt('"Scout ekibimiz sessizce çalışıyor, kulübü batırmadan akıllı hamleler yapacağız."', 'happy', [4, 4, 5, 9],
            'Akıllı transferler takımı her zaman bir seviye üste taşır.',
            'Plansız harcama yerine nokta atışı yapmak en iyisi.',
            'Hem heyecan verici hem de sorumlu bir açıklama.',
            'Uzun vadeli başarı için doğru strateji bu.')
        ]
      },
      {
        id: 'ffp_budget',
        cat: 'club',
        reporter: 'EKONOMİ & SPOR',
        question: "Kulübün finansal tablosu ve FFP dengesi yakından izleniyor. Hem ekonomik istikrarı hem sportif başarıyı nasıl bir arada tutacaksınız?",
        options: [
          pOpt('"Şampiyonluk ve Avrupa gelirleriyle kasamızı dolduracağız; başarı parayı getirir!"', 'hyped', [7, 6, 5, 5],
            'Sahada kazanıp kulübe ödülleri getirmek bizim işimiz!',
            'Sportif başarı finansal rahatlığın en temiz yoludur.',
            'İddialı ama matematiği tutan bir vizyon!',
            'Her galibiyetin kulüp için değerini biliyoruz.'),
          pOpt('"Ayağımızı yorganımıza göre uzatıyoruz, bu kulübün geleceğini riske atmayız."', 'happy', [2, 3, 4, 10],
            'Maaşların gününde yatması oyuncular için en büyük huzurdur.',
            'Sağlam ekonomi olmadan uzun vadeli başarı olmaz.',
            'Yönetim kurulu bu açıklamayı ayakta alkışlar.',
            'Kulübün geleceği hepimizin ortak sorumluluğu.'),
          pOpt('"Yeni sponsorluk ve stadyum projeleriyle gelirlerimizi rekor seviyeye çıkaracağız."', 'happy', [6, 5, 4, 8],
            'Kulüp büyüdükçe biz de daha büyük sahnelerde oynarız!',
            'Gelir artışı takıma her anlamda pozitif yansır.',
            'Ticari zekânızı konuşturdunuz Başkanım!',
            'Büyük kulüp sadece sahada değil masada da büyür.')
        ]
      },
      {
        id: 'win_bonus',
        cat: 'club',
        reporter: 'KULÜP MUHABİRİ',
        question: "Kritik maçlarda soyunma odasına yüksek galibiyet primleri vaat ettiğiniz konuşuluyor. Prim politikası oyuncuları gerçekten etkiliyor mu?",
        options: [
          pOpt('"Emek veren, ter döken futbolcu ödülünü alır! Kazanırsak kasayı açarız."', 'hyped', [5, 10, 8, 1],
            'Prim varsa ekstra depar da var Başkanım, şaka bir yana çok motive edici!',
            'Önemli olan arma ama böyle jestler soyunma odasını ısıtıyor.',
            'Başkan cömertliğini konuşturdu, moral tavan!',
            'Sözünü tutan bir başkanla çalışmak büyük güven veriyor.'),
          pOpt('"Bizim oyuncularımız para için değil, bu arma ve taraftar için savaşır."', 'happy', [9, 4, 6, 6],
            'Kesinlikle! Bu formanın ağırlığı her şeyden büyük!',
            'En doğru mesaj bu, motivasyon içeriden gelmeli.',
            'Tribünler bu cümleyi pankart yapar Başkanım!',
            'Aynen öyle, para değil kupa peşindeyiz.'),
          pOpt('"Bütçemiz çerçevesinde sadece gerçekten hak edilen büyük zaferlerde ödül veriyoruz."', 'happy', [4, 5, 5, 8],
            'O zaman büyük zaferler kazanıp hak edelim!',
            'Adil ve ölçülü bir ödül sistemi her zaman işe yarar.',
            'Dengeli ve kurumsal bir yaklaşım.',
            'Büyük maçların özel olması takımın ciddiyetini artırır.')
        ]
      },
      {
        id: 'rivals_spending',
        cat: 'club',
        reporter: 'TRANSFER & MEDYA MASASI',
        question: "Rakipleriniz bu sezon transferde rekor bonservisler ödedi. Bu harcama yarışı sizi tedirgin ediyor mu?",
        options: [
          pOpt('"Kupaları en çok para harcayan değil, en iyi takım olan kazanır!"', 'hyped', [8, 8, 8, 5],
            'Sahada kimin daha iyi olduğunu herkese göstereceğiz!',
            'Takım uyumu her pahalı transferden daha değerlidir.',
            'Rakiplere ince ve çok sert bir gönderme!',
            'Birlikteliğimiz hiçbir bonservisle satın alınamaz.'),
          pOpt('"Herkes kendi bütçesinden sorumludur, biz kendi planımıza odaklanıyoruz."', 'happy', [3, 4, 5, 8],
            'Başkasına bakmaya gerek yok, kendi işimizi yapalım.',
            'Çok sağlıklı bir bakış açısı, paniğe gerek yok.',
            'Sakin ve vakur bir başkan profili.',
            'Kendi oyunumuzu oynarsak rakibin kim olduğu fark etmez.'),
          pOpt('"Gerekirse biz de masaya yumruğumuzu vurup en büyük yıldızları indiririz!"', 'hyped', [9, 3, 2, -1],
            'Güçlü kadro her zaman kupa şansını artırır!',
            'Ekonomik dengeyi koruduğumuz sürece harika olur.',
            'Manşetler şimdiden patladı, transfer ateşi yandı!',
            'Rekabet iyidir, kulübümüzün gücü herkesçe bilinsin.')
        ]
      },

      // ==================== MEDYA, TARAFTAR & HAKEM (5) ====================
      {
        id: 'referee_var',
        cat: 'media',
        reporter: 'HAKEM & VAR MASASI',
        question: "Ligde son haftalarda VAR incelemeleri çok uzun sürüyor ve kararlar tepki çekiyor. Genel hakem standartları hakkında ne düşünüyorsunuz?",
        options: [
          pOpt('"Teknoloji oyunu öldürmemeli, standart ve şeffaf kararlar istiyoruz!"', 'happy', [7, 4, 4, 5],
            'Beş dakika bekleyince tempomuz tamamen düşüyor gerçekten.',
            'Herkes için aynı kural uygulansın yeter.',
            'Tüm futbolseverlerin duygularına tercüman oldunuz!',
            'Saha içinde akıcı futbol oynamak istiyoruz.'),
          pOpt('"Hakemler de insan, hata olabilir; bizim işimiz tartışmaya mahal vermeden kazanmak."', 'happy', [2, 4, 5, 8],
            'Üç gol atarsak kimse tek pozisyonu tartışamaz!',
            'Enerjimizi hakemlere harcamak bize puan kazandırmaz.',
            'Spor kamuoyunda çok olgun karşılanacak bir söz.',
            'Kontrol edebildiğimiz tek şey kendi performansımız.'),
          pOpt('"Aleyhimize yapılan hatalara artık sessiz kalmayacağız, hakkımızı söke söke alırız!"', 'hyped', [9, 5, 4, -3],
            'Kulübün hakkını savunan bir başkan arkamızda, güçlüyüz!',
            'Tepki anlaşılır ama sahada sakin kalmamız şart.',
            'Federasyon koridorlarında bu sözler çok konuşulur!',
            'Biz sahada cevabı veririz, masada siz arkamızdasınız.')
        ]
      },
      {
        id: 'fans_criticism',
        cat: 'media',
        reporter: 'TRİBÜN SESİ',
        question: "Sosyal medyada bazı taraftarlar son haftalardaki oyundan daha fazlasını beklediklerini yazıyor. Tribünlere bir mesajınız var mı?",
        options: [
          pOpt('"Taraftarımız her zaman en iyisini hak eder; biraz sabır, bu takım onları gururlandıracak!"', 'hyped', [9, 7, 6, 4],
            'Taraftarımızı mutlu etmek için sahada canımızı dişimize takacağız!',
            'Beklentinin yüksek olması büyük kulüp olduğumuzun kanıtı.',
            'Gönülleri alan, çok samimi bir çağrı!',
            'Birlikte üzülüp birlikte sevineceğiz, desteğe devam!'),
          pOpt('"Sosyal medya fırtınalarıyla kulüp yönetmeyiz, stadyumda 90 dakika destek istiyoruz."', 'serious', [2, 5, 6, 7],
            'Tribün arkamızda olunca rakibin bacakları titriyor!',
            'Haklısınız, anlık tepkilerle değil planla ilerlemeliyiz.',
            'Biraz sert ama dürüst bir mesaj verdiniz.',
            'Stadyumda omuz omuza olursak bizi kimse yıkamaz.'),
          pOpt('"Haklılar, biz de daha iyi futbol bekliyoruz ve bunun için gece gündüz çalışıyoruz."', 'happy', [7, 2, 4, 6],
            'Daha iyi oynayacağız, taraftara sözümüz olsun.',
            'Özeleştiri yapmak taraftarla bağı güçlendirir.',
            'Mütevazı ve gerçekçi bir tavır, tepkileri yumuşatır.',
            'Taraftarın sesini duyuyoruz, sahada karşılığını vereceğiz.')
        ]
      },
      {
        id: 'ticket_stadium',
        cat: 'media',
        reporter: 'TRİBÜN SESİ',
        question: "İç saha maçlarında stadyumun doluluk oranı ve atmosferi hakkında ne söylersiniz? Taraftarın etkisini sahada hissediyor musunuz?",
        options: [
          pOpt('"Stadyum dolduğunda burası rakipler için cehenneme dönüyor! 12. adamımız bambaşka."', 'hyped', [10, 7, 6, 4],
            'O uğultuyu duyunca ekstra 10 kilometre daha koşarım!',
            'İç sahada taraftarın itici gücü gerçekten inanılmaz.',
            'Bir sonraki maçın biletleri şimdiden tükenir Başkanım!',
            'Onların önünde oynamak dünyanın en güzel hissi.'),
          pOpt('"Taraftarımıza en iyi stadyum deneyimini sunmak için tesislerimizi sürekli geliştiriyoruz."', 'happy', [6, 4, 4, 8],
            'Zemin ve tesisler gerçekten Avrupa standartlarında.',
            'Modern kulüp taraftarına da oyuncusuna da değer verir.',
            'Vizyoner bir başkan açıklaması!',
            'Bu atmosferi korumak için sahada hep kazanmalıyız.'),
          pOpt('"Sadece büyük maçlarda değil, her hafta tribünlerin tıklım tıklım olmasını bekliyoruz."', 'happy', [5, 5, 5, 5],
            'Her maçta o desteği yanımızda görmek istiyoruz!',
            'Küçük maç yoktur, her hafta aynı coşku lazım.',
            'Tribünlere güzel bir sitem ve davet!',
            'Biz güzel futbol oynayalım, tribünler zaten dolar.')
        ]
      },
      {
        id: 'media_fake_news',
        cat: 'media',
        reporter: 'MEDYA MASASI',
        question: "Hafta içinde kulüple ilgili bazı asılsız 'kriz' iddiaları ortaya atıldı. Bu haberler takımın konsantrasyonunu etkiliyor mu?",
        options: [
          pOpt('"Güneş balçıkla sıvanmaz! Bizi yıpratmak isteyenlere en güzel cevabı sahada vereceğiz."', 'hyped', [8, 6, 7, 4],
            'Böyle haberler çıktıkça daha çok kenetleniyoruz!',
            'İçeride ne olduğunu biz biliyoruz, gerisi boş laf.',
            'Medyaya taş gibi bir ayar geldi Başkanım!',
            'Soyunma odasının kapısından içeri dedikodu giremez.'),
          pOpt('"Büyük kulüpler hakkında her gün haber çıkar, biz sadece işimize bakıyoruz."', 'happy', [4, 4, 5, 8],
            'Büyük takımın derdi de haberi de büyük olur, normal.',
            'En olgun tavır bu, ciddiye almaya bile değmez.',
            'Soğukkanlı ve zekice bir geçiştirme.',
            'Konsantrasyonumuz zerre bozulmadı, rahat olun.'),
          pOpt('"Yalan haber üretenlerle hukuki yoldan da mücadele edeceğiz, kulübümüzü ezdirmeyiz!"', 'serious', [7, 5, 5, 3],
            'Kulübün arkasında durmanız bize ekstra güven veriyor.',
            'Sınır aşıldığında kulübün hakkını savunmak gerekir.',
            'Salonda buz gibi bir sessizlik oldu Başkanım!',
            'Artık herkes konuşurken iki kere düşünür.')
        ]
      },
      {
        id: 'injury_prevention',
        cat: 'media',
        reporter: 'SAHA KENARI',
        question: "Avrupa genelinde yoğun tempodan dolayı sakatlıklar arttı. " + club.name + " kadrosunu bu riskten korumak için ne yapıyor?",
        options: [
          pOpt('"Oyuncularımızın sağlığı her maçtan önemlidir; riskli hiçbir futbolcuyu zorlamayız."', 'happy', [4, 10, 8, 6],
            'Bunu duymak bir futbolcu için en büyük güvence!',
            'Sağlık ekibimiz gerçekten harika iş çıkarıyor.',
            'İnsan odaklı ve modern bir yönetim anlayışı!',
            'Kendimizi güvende hissettiğimiz için sahada özgürüz.'),
          pOpt('"Antrenman ve beslenme tesislerimize ciddi yatırım yaptık, meyvesini alıyoruz."', 'happy', [4, 6, 5, 8],
            'Tesislerdeki toparlanma imkanları bizi çok diri tutuyor.',
            'İyi yatırım her zaman sahaya performans olarak döner.',
            'Kulübün profesyonel yapısını iyi vurguladınız.',
            'Fiziksel olarak sezonun sonuna kadar dayanacağız.'),
          pOpt('"Futbol sert bir oyun, sakatlıktan korkarak oynarsak sahada üstünlük kuramayız."', 'serious', [4, -2, 2, 4],
            'İkili mücadeleden kaçmam, gerekirse tekmeye kafa uzatırım!',
            'Mücadele şart ama akıllı davranmak da önemli.',
            'Eski usul sert futbol mesajı Başkanım!',
            'Sahaya çıktığımızda sakatlığı değil kazanmayı düşünürüz.')
        ]
      },
      {
        id: 'season_legacy',
        cat: 'media',
        reporter: 'SPOR SERVİSİ',
        question: "Son olarak Başkanım; bu sezon bittiğinde taraftarın 26/27 " + club.name + " kadrosunu tek bir cümleyle nasıl hatırlamasını istersiniz?",
        options: [
          pOpt('"Asla pes etmeyen, son düdüğe kadar savaşan ve kupaları toplayan bir efsane!"', 'hyped', [10, 9, 8, 5],
            'İşte tarihe geçecek cümle bu! Efsane olmaya geldik!',
            'Böyle anılmak için her hafta aynı ciddiyetle oynamalıyız.',
            'Belgesellere girecek kapanış konuşması oldu Başkanım!',
            'Sezon sonunda o kupayı taraftarımızla kaldıracağız!'),
          pOpt('"Güzel futbol oynayan, saygı duyulan ve geleceği parlak bir takım!"', 'happy', [6, 7, 7, 8],
            'Hem göze hoş gelen futbol hem kupa, tadından yenmez!',
            'Kalıcı başarı güzel oyun ve sistemle gelir.',
            'Çok zarif ve ilham verici bir vizyon.',
            'İzleyen herkese keyif veren bir takım olacağız.'),
          pOpt('"Sahada konuşan, bahane üretmeyen ve her rakibin çekindiği bir güç!"', 'hyped', [8, 7, 6, 6],
            'Rakipler fikstürde bizim adımızı görünce çekinmeli!',
            'Disiplinli ve güçlü bir kimlik oluşturuyoruz.',
            'Net, iddialı ve akılda kalıcı bir mesaj!',
            'Bunu her 90 dakikada kanıtlayacağız.')
        ]
      }
    ];

    // Daha önce sorulanları takip et (kayıtlı oyunda saklanır)
    var usedList;
    if (state) {
      if (!Array.isArray(state.usedPressQIds)) state.usedPressQIds = [];
      usedList = state.usedPressQIds;
    } else {
      usedList = sessionUsedPressQIds;
    }

    var eligible = pool.filter(function (q) {
      return ctx.isDerby ? true : q.cat !== 'derby';
    });

    var available = eligible.filter(function (q) {
      return usedList.indexOf(q.id) === -1;
    });

    if (available.length < 3) {
      usedList.length = 0;
      available = eligible.slice();
    }

    function shuffle(arr) {
      var a = arr.slice();
      for (var i = a.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var tmp = a[i];
        a[i] = a[j];
        a[j] = tmp;
      }
      return a;
    }

    var picked = [];
    var pickedCats = {};

    // Derbi haftasında en az 1 derbi sorusu garanti et
    if (ctx.isDerby) {
      var derbyAvail = shuffle(available.filter(function (q) { return q.cat === 'derby'; }));
      if (derbyAvail.length === 0) {
        derbyAvail = shuffle(eligible.filter(function (q) { return q.cat === 'derby'; }));
      }
      if (derbyAvail.length > 0) {
        picked.push(derbyAvail[0]);
        pickedCats.derby = true;
      }
    }

    var rest = shuffle(available).filter(function (q) {
      return picked.indexOf(q) === -1;
    });

    // Kalan soruları mümkünse farklı kategorilerden seç
    for (var i = 0; i < rest.length && picked.length < 3; i++) {
      if (!pickedCats[rest[i].cat]) {
        picked.push(rest[i]);
        pickedCats[rest[i].cat] = true;
      }
    }
    for (var k = 0; k < rest.length && picked.length < 3; k++) {
      if (picked.indexOf(rest[k]) === -1) {
        picked.push(rest[k]);
      }
    }

    picked.forEach(function (q) {
      if (usedList.indexOf(q.id) === -1) usedList.push(q.id);
    });

    return picked;
  }

  function schedulePressEventIfNeeded(state, derbyInfo, oppName) {
    var club = state.db.clubs[state.userClubId];
    if (!club || !club.roster || club.roster.length === 0) return null;

    var sinceLast = state.week - (state.lastPressWeek || 0);
    var shouldTrigger = (derbyInfo && derbyInfo.isDerby && sinceLast >= 2) ||
                        (state.week >= 3 && sinceLast >= 4) ||
                        (state.week >= 3 && sinceLast >= 3 && Math.random() < 0.55);

    if (!shouldTrigger) return null;

    var pool = (club.lineup && club.lineup.length > 0 ? club.lineup : club.roster)
      .map(function (pid) { return state.db.players[pid]; })
      .filter(Boolean);
    var chosen = pickRandom(pool);
    if (!chosen) return null;

    state.pendingPlayerPress = {
      week: state.week,
      playerId: chosen.id,
      isDerby: !!(derbyInfo && derbyInfo.isDerby),
      derbyName: derbyInfo ? derbyInfo.name : '',
      opponentName: oppName || '',
      completed: false
    };
    return state.pendingPlayerPress;
  }

  function openPlayerPressConference(state, helpers) {
    var ev = state.pendingPlayerPress;
    var club = state.db.clubs[state.userClubId];
    if (!ev || !club) return;
    var player = state.db.players[ev.playerId];
    if (!player) {
      ev.completed = true;
      return;
    }

    removeOverlay('kb-press-overlay');
    clearAllEventTimers();

    var personality = getPlayerPersonality(player);
    var questions = buildPressQuestions(club, player, personality, ev, state);
    var stepIdx = 0;
    var locked = false;
    var typeTimer = null;

    var overlay = document.createElement('div');
    overlay.id = 'kb-press-overlay';
    overlay.className = 'kb-event-overlay kb-press-overlay';
    overlay.innerHTML =
      '<div class="kb-press-curtain left"></div>' +
      '<div class="kb-press-curtain right"></div>' +
      '<div class="kb-flash-layer" id="kb-flash-layer"></div>' +
      '<div class="kb-float-stats-layer" id="kb-float-stats-layer"></div>' +
      '<div class="kb-press-stage">' +
        '<div class="kb-press-topbar">' +
          '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
            '<span class="badge-pill ' + (ev.isDerby ? 'danger' : 'accent') + '">' + (ev.isDerby ? ('🔥 DERBİ BASIN TOPLANTISI • ' + esc(ev.derbyName)) : '🎙️ HAFTALIK BASIN TOPLANTISI') + '</span>' +
            '<span class="muted-text" id="kb-press-step-text">Soru 1 / ' + questions.length + '</span>' +
          '</div>' +
          '<button type="button" class="btn btn-sm btn-ghost" id="kb-press-postpone">Sonra Cevapla ✕</button>' +
        '</div>' +

        '<div class="kb-press-room-viewport">' +
          buildPressRoomSceneSvg(state, club, player, ev) +
          '<div class="kb-room-flash-wash" id="kb-room-flash-wash"></div>' +
          '<div class="kb-player-bubble hidden" id="kb-player-bubble"></div>' +
          '<div class="kb-press-hud-strip">' +
            '<span>👔 <strong>' + esc(state.presidentName || 'Başkan') + '</strong> • ' + esc(club.name) + '</span>' +
            '<span style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">' +
              '⚽ <strong>' + esc(player.name) + '</strong> (' + esc(player.pos) + ' • OVR ' + player.ovr + ')' +
              '<span class="badge-pill ' + personality.badge + '" style="font-size:0.62rem;padding:2px 6px;">' + personality.icon + ' ' + esc(personality.label) + '</span>' +
              '<span class="muted-text">Gol: ' + (player.goals || 0) + ' • Moral: %<span id="kb-press-pl-morale">' + (player.morale || 75) + '</span></span>' +
            '</span>' +
          '</div>' +
        '</div>' +

        '<div class="kb-press-qa-box">' +
          '<div class="news-item-top" style="margin-bottom:6px;">' +
            '<span class="badge-pill info" id="kb-press-reporter"></span>' +
            '<span class="muted-text" style="font-size:0.72rem;">Yazıyı hızlandırmak için metne tıkla</span>' +
          '</div>' +
          '<p class="kb-press-question" id="kb-press-question"></p>' +
          '<div class="kb-press-options" id="kb-press-options"></div>' +
        '</div>' +
      '</div>';

    document.body.appendChild(overlay);

    function triggerFlashBurst(doubleFlash) {
      if (global.GAME_SFX) global.GAME_SFX.play('flash');
      var camId = Math.random() < 0.5 ? 'kb-lens-flash-1' : 'kb-lens-flash-2';
      var camEl = document.getElementById(camId);
      var wash = document.getElementById('kb-room-flash-wash');
      if (camEl) {
        camEl.classList.remove('active');
        void camEl.offsetWidth;
        camEl.classList.add('active');
      }
      if (wash) {
        wash.classList.remove('active');
        void wash.offsetWidth;
        wash.classList.add('active');
      }
      if (doubleFlash) {
        trackTimeout(function () {
          var other = document.getElementById(camId === 'kb-lens-flash-1' ? 'kb-lens-flash-2' : 'kb-lens-flash-1');
          if (other) {
            other.classList.remove('active');
            void other.offsetWidth;
            other.classList.add('active');
          }
        }, 170);
      }
    }

    function setPlayerExpression(mood) {
      var m = document.getElementById('kb-player-mouth');
      if (!m) return;
      if (mood === 'hyped') m.setAttribute('d', 'M 505 126 Q 520 140 535 126');
      else if (mood === 'serious') m.setAttribute('d', 'M 510 130 Q 520 126 530 130');
      else m.setAttribute('d', 'M 508 127 Q 520 135 532 127');
    }

    function pulsePresidentSpeak() {
      var p = document.getElementById('kb-svg-pres');
      if (!p) return;
      p.classList.add('is-speaking');
      trackTimeout(function () {
        if (p) p.classList.remove('is-speaking');
      }, 950);
    }

    trackTimeout(function () { triggerFlashBurst(true); }, 380);
    trackTimeout(function () { triggerFlashBurst(false); }, 950);
    trackInterval(function () {
      if (Math.random() < 0.72) triggerFlashBurst(Math.random() < 0.35);
    }, 1900);

    function spawnFloatingStats(eff) {
      var layer = document.getElementById('kb-float-stats-layer');
      if (!layer) return;
      var items = [];
      if (eff.fans) items.push({ txt: (eff.fans > 0 ? '+' : '') + eff.fans + ' Taraftar', pos: eff.fans > 0 });
      if (eff.playerMorale) items.push({ txt: (eff.playerMorale > 0 ? '+' : '') + eff.playerMorale + ' Oyuncu Morali', pos: eff.playerMorale > 0 });
      if (eff.chemistry) items.push({ txt: (eff.chemistry > 0 ? '+' : '') + eff.chemistry + ' Takım Kimyası', pos: eff.chemistry > 0 });
      if (eff.board) items.push({ txt: (eff.board > 0 ? '+' : '') + eff.board + ' Medya & İtibar', pos: eff.board > 0 });

      items.forEach(function (it, idx) {
        trackTimeout(function () {
          var el = document.createElement('div');
          el.className = 'kb-float-stat ' + (it.pos ? 'pos' : 'neg');
          el.style.left = (20 + idx * 18) + '%';
          el.textContent = it.txt;
          layer.appendChild(el);
          trackTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 1550);
        }, idx * 140);
      });
    }

    function typewrite(el, text, speed, onFinish) {
      if (typeTimer) clearInterval(typeTimer);
      el.textContent = '';
      var i = 0;
      var finished = false;
      function completeNow() {
        if (finished) return;
        finished = true;
        if (typeTimer) clearInterval(typeTimer);
        el.textContent = text;
        if (onFinish) onFinish();
      }
      el.onclick = completeNow;
      typeTimer = trackInterval(function () {
        i += 2;
        if (i >= text.length) {
          completeNow();
        } else {
          el.textContent = text.slice(0, i);
        }
      }, speed || 20);
    }

    function renderQuestionStep() {
      locked = false;
      setPlayerExpression('happy');

      if (stepIdx >= questions.length) {
        ev.completed = true;
        state.lastPressWeek = state.week;
        helpers.addNews('BASIN', state.presidentName + ' ve ' + player.name + ' ortak basın toplantısında önemli mesajlar verdi.');
        helpers.saveGame();
        helpers.updateTopBar();
        closePressOverlay();
        helpers.showToast('Basın toplantısı tamamlandı!', 'success');
        if (helpers.onPressFinished) helpers.onPressFinished();
        return;
      }

      var q = questions[stepIdx];
      document.getElementById('kb-press-step-text').textContent = 'Soru ' + (stepIdx + 1) + ' / ' + questions.length;
      document.getElementById('kb-press-reporter').textContent = q.reporter;
      var bubble = document.getElementById('kb-player-bubble');
      if (bubble) bubble.classList.add('hidden');

      var optsEl = document.getElementById('kb-press-options');
      optsEl.innerHTML = '';

      typewrite(document.getElementById('kb-press-question'), q.question, 18, function () {
        optsEl.innerHTML = q.options.map(function (opt, idx) {
          return '<button type="button" class="kb-press-opt-btn" data-p-opt="' + idx + '">' + esc(opt.label) + '</button>';
        }).join('');

        optsEl.querySelectorAll('[data-p-opt]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            if (locked) return;
            locked = true;
            var opt = q.options[parseInt(btn.getAttribute('data-p-opt'), 10)];
            var eff = opt.effects || {};

            if (eff.fans) state.fans = clamp(state.fans + eff.fans, 5, 100);
            if (eff.board) state.board = clamp(state.board + eff.board, 5, 100);
            if (eff.playerMorale) player.morale = clamp((player.morale || 75) + eff.playerMorale, 30, 99);
            if (eff.chemistry) {
              club.roster.forEach(function (pid) {
                var rp = state.db.players[pid];
                if (rp && rp.id !== player.id) {
                  rp.morale = clamp((rp.morale || 75) + Math.round(eff.chemistry * 0.6), 30, 99);
                }
              });
            }

            var moraleSpan = document.getElementById('kb-press-pl-morale');
            if (moraleSpan) moraleSpan.textContent = player.morale;

            pulsePresidentSpeak();
            setPlayerExpression(opt.mood || 'happy');
            triggerFlashBurst(true);
            spawnFloatingStats(eff);
            helpers.updateTopBar();

            var reactionText = (opt.reactions && opt.reactions[personality.code]) || 'Harika açıklama Başkanım!';
            var bEl = document.getElementById('kb-player-bubble');
            if (bEl) {
              bEl.classList.remove('hidden');
              typewrite(bEl, '"' + reactionText + '"', 18);
            }

            optsEl.innerHTML = '<button type="button" class="btn btn-primary" id="kb-press-next-btn" style="width:100%;">' +
              (stepIdx + 1 >= questions.length ? 'Toplantıyı Bitir ✓' : 'Sonraki Soruya Geç →') +
            '</button>';
            document.getElementById('kb-press-next-btn').addEventListener('click', function () {
              stepIdx++;
              renderQuestionStep();
            });
          });
        });
      });
    }

    function closePressOverlay() {
      clearAllEventTimers();
      overlay.classList.add('kb-fade-out');
      trackTimeout(function () { removeOverlay('kb-press-overlay'); }, 220);
    }

    document.getElementById('kb-press-postpone').addEventListener('click', function () {
      closePressOverlay();
      helpers.showToast('Basın toplantısını Ana Sayfa\'dan istediğin zaman açabilirsin.', 'info');
    });

    renderQuestionStep();
  }

  function removeOverlay(id) {
    var el = document.getElementById(id);
    if (el && el.parentNode) el.parentNode.removeChild(el);
  }

  global.GAME_EVENTS = {
    tagAllFixtures: tagAllFixtures,
    getMatchDerbyInfo: getMatchDerbyInfo,
    playDerbyIntro: playDerbyIntro,
    maybePlayDerbyIntro: maybePlayDerbyIntro,
    getWinBonusTiers: getWinBonusTiers,
    renderPreMatchExtrasHtml: renderPreMatchExtrasHtml,
    bindPreMatchExtras: bindPreMatchExtras,
    showWinBonusCelebration: showWinBonusCelebration,
    schedulePressEventIfNeeded: schedulePressEventIfNeeded,
    openPlayerPressConference: openPlayerPressConference,
    clearAllEventTimers: clearAllEventTimers
  };
})(window);