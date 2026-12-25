/* ==========================================================================
   KULÜP BAŞKANI 26/27 — ANİMASYONLU OFİS TRANSFER GÖRÜŞMESİ, TAKAS & MADDELER
   ========================================================================== */
(function (global) {
  'use strict';

  var typeTimer = null;
  var talkStopTimer = null;
  var neg = null; // Aktif görüşme durumu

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

  function r1(v) {
    return Math.round((Number(v) || 0) * 10) / 10;
  }

  function fmtMoney(v) {
    return r1(v).toFixed(1) + ' M€';
  }

  function fmtBonus(v) {
    if (!v || v <= 0) return 'Yok';
    var k = Math.round(v * 1000);
    return k + ' B€ / gol';
  }

  function cleanup() {
    if (typeTimer) { clearInterval(typeTimer); typeTimer = null; }
    if (talkStopTimer) { clearTimeout(talkStopTimer); talkStopTimer = null; }
    neg = null;
    var mc = document.querySelector('#game-modal .modal-card');
    if (mc) mc.classList.remove('wide-negotiation');
  }

  // Karakter SVG oluşturucu (takım kravatı, ifade, sakal/saç varyasyonu)
  function buildActorSvg(opts) {
    var tieColor = opts.tieColor || '#38bdf8';
    var suitColor = opts.suitColor || '#1e293b';
    var hairColor = opts.hairColor || '#1e1b18';
    var skinColor = opts.skinColor || '#f1c29b';
    var mood = opts.mood || 'neutral'; // neutral | happy | angry | thinking
    var isRight = !!opts.isRight;

    var browLeft = mood === 'angry'
      ? '<path d="M40 34 L50 38" stroke="#1e1b18" stroke-width="2.6" stroke-linecap="round"/>'
      : (mood === 'happy'
        ? '<path d="M40 34 Q45 31 50 34" fill="none" stroke="#1e1b18" stroke-width="2.2" stroke-linecap="round"/>'
        : '<path d="M40 35 L50 35" stroke="#1e1b18" stroke-width="2.2" stroke-linecap="round"/>');

    var browRight = mood === 'angry'
      ? '<path d="M60 38 L70 34" stroke="#1e1b18" stroke-width="2.6" stroke-linecap="round"/>'
      : (mood === 'happy'
        ? '<path d="M60 34 Q65 31 70 34" fill="none" stroke="#1e1b18" stroke-width="2.2" stroke-linecap="round"/>'
        : '<path d="M60 35 L70 35" stroke="#1e1b18" stroke-width="2.2" stroke-linecap="round"/>');

    var mouthSvg = mood === 'happy'
      ? '<path class="actor-mouth" d="M46 53 Q55 61 64 53" fill="none" stroke="#5c2d1f" stroke-width="2.8" stroke-linecap="round"/>'
      : (mood === 'angry'
        ? '<path class="actor-mouth" d="M47 57 Q55 51 63 57" fill="none" stroke="#5c2d1f" stroke-width="2.8" stroke-linecap="round"/>'
        : '<ellipse class="actor-mouth" cx="55" cy="54" rx="6.5" ry="2.6" fill="#5c2d1f"/>');

    var glasses = opts.glasses
      ? '<g stroke="#cbd5e1" stroke-width="1.6" fill="rgba(56,189,248,0.12)"><rect x="39" y="38" width="12" height="8" rx="2"/><rect x="59" y="38" width="12" height="8" rx="2"/><line x1="51" y1="42" x2="59" y2="42"/></g>'
      : '';

    var flipWrap = isRight ? 'transform="translate(110,0) scale(-1,1)"' : '';

    return (
      '<svg viewBox="0 0 110 120" xmlns="http://www.w3.org/2000/svg">' +
        '<g ' + flipWrap + '>' +
          // Omuzlar & Takım Elbise Ceketi
          '<path d="M12 120 C12 88 26 76 55 76 C84 76 98 88 98 120 Z" fill="' + esc(suitColor) + '" stroke="rgba(255,255,255,0.12)" stroke-width="1.5"/>' +
          // Beyaz Gömlek Üçgeni
          '<polygon points="44,76 66,76 55,104" fill="#f8fafc"/>' +
          // Ceket Yakaları
          '<polygon points="44,76 34,82 47,104 55,104" fill="#0f172a"/>' +
          '<polygon points="66,76 76,82 63,104 55,104" fill="#0f172a"/>' +
          // Kulüp Renginde Kravat
          '<polygon points="52,78 58,78 60,104 55,112 50,104" fill="' + esc(tieColor) + '"/>' +
          '<polygon points="51,76 59,76 57,83 53,83" fill="' + esc(tieColor) + '" opacity="0.85"/>' +
          // Yaka Rozeti
          '<circle cx="71" cy="91" r="3.2" fill="' + esc(tieColor) + '" stroke="#ffffff" stroke-width="0.9"/>' +
          // Boyun
          '<rect x="47" y="62" width="16" height="17" rx="6" fill="' + esc(skinColor) + '"/>' +
          // Kulaklar
          '<circle cx="34" cy="45" r="4.5" fill="' + esc(skinColor) + '"/>' +
          '<circle cx="76" cy="45" r="4.5" fill="' + esc(skinColor) + '"/>' +
          // Kafa
          '<rect x="35" y="20" width="40" height="46" rx="18" fill="' + esc(skinColor) + '"/>' +
          // Saç
          '<path d="M34 36 C34 18 44 13 55 13 C68 13 76 20 76 36 C73 28 66 24 55 24 C44 24 38 28 34 36 Z" fill="' + esc(hairColor) + '"/>' +
          // Gözler
          '<circle cx="45" cy="42" r="2.4" fill="#0f172a"/>' +
          '<circle cx="65" cy="42" r="2.4" fill="#0f172a"/>' +
          browLeft + browRight +
          glasses +
          // Burun
          '<path d="M55 42 L53 49 L57 49" fill="none" stroke="rgba(120,65,35,0.45)" stroke-width="1.5" stroke-linecap="round"/>' +
          // Ağız
          mouthSvg +
        '</g>' +
      '</svg>'
    );
  }

  // Altyazı daktilo animasyonu + konuşan aktör animasyonu
  function playSubtitle(side, speakerLabel, text, moodRight, moodLeft) {
    if (typeTimer) { clearInterval(typeTimer); typeTimer = null; }
    if (talkStopTimer) { clearTimeout(talkStopTimer); talkStopTimer = null; }

    var leftEl = $('neg-actor-left');
    var rightEl = $('neg-actor-right');
    var spEl = $('neg-sub-speaker');
    var txtEl = $('neg-sub-text');
    if (!spEl || !txtEl) return;

    if (moodLeft && neg) neg.leftMood = moodLeft;
    if (moodRight && neg) neg.rightMood = moodRight;
    refreshActorVisuals();

    if (leftEl) leftEl.classList.toggle('is-talking', side === 'left');
    if (rightEl) rightEl.classList.toggle('is-talking', side === 'right');

    spEl.className = 'neg-sub-speaker ' + side;
    spEl.innerHTML = '<span class="neg-typing-dot"></span> ' + esc(speakerLabel);
    txtEl.textContent = '';

    var full = String(text || '');
    var idx = 0;
    typeTimer = setInterval(function () {
      idx += 2;
      if (idx >= full.length) {
        txtEl.textContent = full;
        clearInterval(typeTimer);
        typeTimer = null;
        talkStopTimer = setTimeout(function () {
          if ($('neg-actor-left')) $('neg-actor-left').classList.remove('is-talking');
          if ($('neg-actor-right')) $('neg-actor-right').classList.remove('is-talking');
          var dot = spEl.querySelector('.neg-typing-dot');
          if (dot) dot.style.display = 'none';
        }, 420);
      } else {
        txtEl.textContent = full.slice(0, idx);
      }
    }, 22);
  }

  function refreshActorVisuals() {
    if (!neg) return;
    var leftEl = $('neg-actor-left');
    var rightEl = $('neg-actor-right');

    if (leftEl) {
      leftEl.className = 'neg-actor left mood-' + (neg.leftMood || 'neutral');
      leftEl.innerHTML = buildActorSvg({
        tieColor: neg.userClub.color1 || '#38bdf8',
        suitColor: '#172554',
        hairColor: '#1f1916',
        skinColor: '#f1c29b',
        mood: neg.leftMood || 'neutral',
        glasses: false,
        isRight: false
      });
    }

    if (rightEl) {
      var isAgent = neg.phase === 'agent';
      var rTie = isAgent ? '#eab308' : (neg.rivalClub ? neg.rivalClub.color1 : '#94a3b8');
      rightEl.className = 'neg-actor right mood-' + (neg.rightMood || 'neutral');
      rightEl.innerHTML = buildActorSvg({
        tieColor: rTie,
        suitColor: isAgent ? '#18181b' : '#1e293b',
        hairColor: isAgent ? '#3f3f46' : '#4b3621',
        skinColor: '#eac096',
        mood: neg.rightMood || 'neutral',
        glasses: isAgent,
        isRight: true
      });
    }

    // Sabır noktaları
    var pWrap = $('neg-patience-dots');
    if (pWrap) {
      var dots = '';
      for (var i = 0; i < 3; i++) {
        var cls = 'neg-p-dot';
        if (i >= neg.patience) cls += ' lost';
        else if (neg.patience === 1) cls += ' crit';
        else if (neg.patience === 2) cls += ' warn';
        dots += '<span class="' + cls + '"></span>';
      }
      pWrap.innerHTML = dots;
    }
  }

  function showDealBanner(success, label) {
    var stage = $('neg-stage');
    if (!stage) return;
    var old = stage.querySelector('.neg-deal-banner');
    if (old) old.remove();
    var div = document.createElement('div');
    div.className = 'neg-deal-banner' + (success ? '' : ' fail');
    div.innerHTML = (success ? '🤝 ' : '✖ ') + esc(label);
    stage.appendChild(div);
  }

  // ==========================================================================
  // SATIN ALMA + TAKAS + MADDE GÖRÜŞMESİ (2 AŞAMALI: KULÜP -> MENAJER)
  // ==========================================================================
  function openBuyNegotiation(state, playerId, callbacks) {
    cleanup();
    var AI = global.GAME_AI;
    var userClub = state.db.clubs[state.userClubId];
    var player = state.db.players[playerId];
    if (!userClub || !player) return;

    var rivalClub = player.clubId ? state.db.clubs[player.clubId] : null;
    var startPhase = rivalClub ? 'club' : 'agent';
    var baseMinWage = r1(Math.max(0.4, player.wage * (rivalClub ? 1.0 : 0.92)));

    neg = {
      mode: 'buy',
      state: state,
      callbacks: callbacks || {},
      userClub: userClub,
      rivalClub: rivalClub,
      player: player,
      phase: startPhase, // 'club' | 'agent' | 'done' | 'failed'
      patience: 3,
      leftMood: 'neutral',
      rightMood: 'neutral',
      // Aşama 1 teklif değerleri
      cashOffer: rivalClub ? r1(Math.min(Math.max(0.5, userClub.budget), Math.max(0.8, player.value))) : 0,
      swapPlayerId: '',
      sellOnPct: 0,
      agreedCash: 0,
      agreedSwapId: '',
      agreedSellOnPct: 0,
      counterOffer: null,
      // Aşama 2 sözleşme değerleri
      minWage: baseMinWage,
      wageOffer: baseMinWage,
      signingBonus: 0,
      goalBonus: 0,
      contractYears: 4
    };

    var mc = document.querySelector('#game-modal .modal-card');
    if (mc) mc.classList.add('wide-negotiation');

    renderBuyModal();

    if (startPhase === 'club') {
      playSubtitle(
        'right',
        rivalClub.name + ' Sportif Direktörü',
        'Hoş geldiniz Başkan ' + state.presidentName + '. ' + player.name + ' kadromuz için önemli bir isim. Masaya nakit, takas oyuncusu veya sonraki satıştan pay koyarak teklifinizi sunabilirsiniz.',
        'neutral',
        'neutral'
      );
    } else {
      playSubtitle(
        'right',
        player.name + ' Menajeri',
        'Merhaba Başkan! Oyuncum şu an bonservissiz. Yıllık maaş, imza primi ve gol primi şartlarında anlaşırsak hemen imzayı atarız.',
        'happy',
        'neutral'
      );
    }
  }

  function buildStageHtml(rightTagText, phaseLabel) {
    return (
      '<div id="neg-stage" class="neg-stage">' +
        '<div class="neg-office-window">' +
          '<div class="neg-stadium-lights"></div>' +
          '<div class="neg-window-bars"></div>' +
        '</div>' +
        '<div class="neg-hud-top">' +
          '<div class="neg-actor-tag"><span style="color:#7dd3fc;">●</span> ' + esc(neg.userClub.short) + ' • Başkan ' + esc(neg.state.presidentName) + '</div>' +
          '<div class="neg-patience-wrap">' +
            '<span class="neg-patience-label">' + esc(phaseLabel) + '</span>' +
            '<div id="neg-patience-dots" class="neg-patience-dots"></div>' +
          '</div>' +
          '<div class="neg-actor-tag"><span style="color:#fcd34d;">●</span> ' + esc(rightTagText) + '</div>' +
        '</div>' +
        '<div id="neg-actor-left" class="neg-actor left"></div>' +
        '<div id="neg-actor-right" class="neg-actor right"></div>' +
        '<div class="neg-desk">' +
          '<div class="neg-desk-props">' +
            '<div class="neg-cup"></div>' +
            '<div class="neg-dossier"></div>' +
            '<div class="neg-cup"></div>' +
          '</div>' +
        '</div>' +
        '<div class="neg-subtitle-bar">' +
          '<div id="neg-sub-speaker" class="neg-sub-speaker right">OFİS GÖRÜŞMESİ</div>' +
          '<div id="neg-sub-text" class="neg-sub-text">Görüşme başlıyor...</div>' +
        '</div>' +
      '</div>'
    );
  }

  function renderBuyModal() {
    if (!neg) return;
    var AI = global.GAME_AI;
    var p = neg.player;
    var club = neg.userClub;
    var rival = neg.rivalClub;
    var isClubPhase = neg.phase === 'club';

    var rightLabel = isClubPhase
      ? (rival.short + ' • Sportif Direktör')
      : (p.name.split(' ').slice(-1)[0] + ' • Menajer');
    var phaseTitle = isClubPhase ? 'AŞAMA 1: KULÜP MASASI' : (neg.phase === 'agent' ? 'AŞAMA 2: MENAJER MASASI' : 'GÖRÜŞME SONUCU');

    var playerStrip =
      '<div class="squad-row-card" style="cursor:default;">' +
        '<div>' +
          '<strong>' + esc(p.name) + '</strong> ' +
          '<span class="badge-pill info">' + esc(p.pos) + '</span> ' +
          '<span class="badge-pill accent">OVR ' + p.ovr + '</span>' +
          '<div class="squad-row-meta">' + esc(rival ? rival.name : 'Bonservissiz') + ' • Yaş ' + p.age + ' • Piyasa: ' + fmtMoney(p.value) + ' • Mevcut Maaş: ' + fmtMoney(p.wage) + '</div>' +
        '</div>' +
        '<div style="text-align:right;">' +
          '<span class="muted-text" style="font-size:0.7rem;">KULÜP KASASI</span>' +
          '<div style="font-weight:900;color:#4ade80;font-size:1rem;">' + fmtMoney(club.budget) + '</div>' +
        '</div>' +
      '</div>';

    var controlsHtml = '';
    var footerHtml = '';

    if (isClubPhase) {
      // Rakip kulübün en çok ihtiyaç duyduğu mevkiyi bulup kullanıcıya takas ipucu ver
      var rivalNeed = AI.findClubWeakestNeed ? AI.findClubWeakestNeed(rival, neg.state.db.players) : { pos: 'SNT' };
      var canSwap = club.roster.length > 13;
      var gkCount = club.roster.filter(function (id) { return neg.state.db.players[id] && neg.state.db.players[id].pos === 'KL'; }).length;

      var swapOptions = '<option value="">Takas Oyuncusu Yok (Sadece Nakit)</option>';
      if (canSwap) {
        club.roster
          .map(function (id) { return neg.state.db.players[id]; })
          .filter(function (mp) {
            if (!mp) return false;
            if (mp.pos === 'KL' && gkCount <= 1) return false;
            return true;
          })
          .sort(function (a, b) { return b.value - a.value; })
          .forEach(function (mp) {
            var star = mp.pos === rivalNeed.pos ? ' ★ İHTİYAÇ MEVKİ' : '';
            var sel = neg.swapPlayerId === mp.id ? 'selected' : '';
            swapOptions += '<option value="' + esc(mp.id) + '" ' + sel + '>' + esc(mp.pos + ' • ' + mp.name + ' (OVR ' + mp.ovr + ', ' + fmtMoney(mp.value) + ')' + star) + '</option>';
          });
      }

      var sellOnChips = [0, 5, 10, 15, 20, 25].map(function (pct) {
        return '<button type="button" class="neg-chip ' + (neg.sellOnPct === pct ? 'active' : '') + '" data-sellon="' + pct + '">%' + pct + '</button>';
      }).join('');

      var swapP = neg.swapPlayerId ? neg.state.db.players[neg.swapPlayerId] : null;
      var swapEstVal = swapP ? r1(swapP.value * (swapP.pos === rivalNeed.pos ? 1.12 : 0.92)) : 0;
      var totalPackage = r1(neg.cashOffer + swapEstVal);

      controlsHtml =
        '<div class="neg-controls-grid">' +
          '<div class="neg-field-card">' +
            '<label for="neg-cash-input">Bonservis Nakit Teklifi (M€)</label>' +
            '<input type="number" id="neg-cash-input" step="0.5" min="0" max="' + Math.max(200, Math.ceil(club.budget)) + '" value="' + r1(neg.cashOffer) + '" />' +
            '<input type="range" id="neg-cash-slider" min="0" max="' + Math.max(5, Math.min(200, Math.ceil(Math.max(club.budget, p.value * 1.5)))) + '" step="0.5" value="' + r1(neg.cashOffer) + '" />' +
          '</div>' +
          '<div class="neg-field-card">' +
            '<label for="neg-swap-select">Takas Oyuncusu Ekle <span style="color:#7dd3fc;">(Rakip ihtiyacı: ' + esc(rivalNeed.pos) + ')</span></label>' +
            '<select id="neg-swap-select" ' + (!canSwap ? 'disabled' : '') + '>' + swapOptions + '</select>' +
            '<span class="muted-text" style="font-size:0.74rem;">' + (canSwap ? 'Rakibin eksik mevkisinden oyuncu önermek ekstra değer kazandırır.' : 'Kadroda en az 14 oyuncu olmadan takas yapılamaz.') + '</span>' +
          '</div>' +
        '</div>' +
        '<div class="neg-field-card">' +
          '<label>Sonraki Satıştan Pay (Satıcı Kulübe)</label>' +
          '<div class="neg-chip-row">' + sellOnChips + '</div>' +
          '<span class="muted-text" style="font-size:0.74rem;">Sonraki satıştan pay vermek, satıcı kulübün nakit bonservis beklentisini düşürür.</span>' +
        '</div>' +
        '<div class="neg-package-bar">' +
          '<span>Nakit: <strong>' + fmtMoney(neg.cashOffer) + '</strong></span>' +
          '<span>Takas Değeri: <strong style="color:#7dd3fc;">' + (swapP ? fmtMoney(swapEstVal) + ' (' + esc(swapP.name) + ')' : 'Yok') + '</strong></span>' +
          '<span>Satış Payı: <strong style="color:#fcd34d;">%' + neg.sellOnPct + '</strong></span>' +
          '<span>Toplam Paket: <strong style="color:#4ade80;">' + fmtMoney(totalPackage) + '</strong></span>' +
        '</div>';

      var acceptCounterBtn = neg.counterOffer
        ? '<button class="btn btn-success" id="neg-accept-counter">Karşı Teklifi Kabul Et (' + fmtMoney(neg.counterOffer.cash) + (neg.counterOffer.sellOnPct ? ' + %' + neg.counterOffer.sellOnPct : '') + ')</button>'
        : '';

      footerHtml =
        '<button class="btn btn-ghost" id="neg-leave-btn">Masadan Kalk</button>' +
        acceptCounterBtn +
        '<button class="btn btn-primary" id="neg-submit-club">Teklifi Masaya Koy →</button>';
    } else if (neg.phase === 'agent') {
      // Aşama 2: Menajer & Sözleşme Pazarlığı
      var goalChips = [0, 0.025, 0.05, 0.1, 0.15].map(function (gb) {
        return '<button type="button" class="neg-chip ' + (neg.goalBonus === gb ? 'active' : '') + '" data-gbonus="' + gb + '">' + fmtBonus(gb) + '</button>';
      }).join('');

      var yearChips = [2, 3, 4, 5].map(function (yr) {
        return '<button type="button" class="neg-chip ' + (neg.contractYears === yr ? 'active' : '') + '" data-years="' + yr + '">' + yr + ' Yıl</button>';
      }).join('');

      var upfrontTotal = r1(neg.agreedCash + neg.signingBonus);
      var swapObj = neg.agreedSwapId ? neg.state.db.players[neg.agreedSwapId] : null;

      controlsHtml =
        '<div class="neg-package-bar" style="border-color:rgba(34,197,94,0.4);">' +
          '<span>Kulüp Anlaşması: <strong style="color:#4ade80;">' + (neg.rivalClub ? (fmtMoney(neg.agreedCash) + (swapObj ? ' + ' + esc(swapObj.name) : '') + (neg.agreedSellOnPct ? ' + %' + neg.agreedSellOnPct + ' pay' : '')) : 'Bonservissiz') + '</strong></span>' +
          '<span>İmzada Ödenecek (Bonservis + Prim): <strong style="color:' + (upfrontTotal > club.budget ? '#f87171' : '#fcd34d') + ';">' + fmtMoney(upfrontTotal) + '</strong></span>' +
        '</div>' +
        '<div class="neg-controls-grid">' +
          '<div class="neg-field-card">' +
            '<label for="neg-wage-input">Yıllık Maaş Teklifi (M€) <span class="muted-text">(Beklenti: ~' + fmtMoney(neg.minWage) + ')</span></label>' +
            '<input type="number" id="neg-wage-input" step="0.1" min="0.3" value="' + r1(neg.wageOffer) + '" />' +
          '</div>' +
          '<div class="neg-field-card">' +
            '<label for="neg-sign-bonus">İmza Primi (M€ — Peşin)</label>' +
            '<input type="number" id="neg-sign-bonus" step="0.2" min="0" max="15" value="' + r1(neg.signingBonus) + '" />' +
            '<span class="muted-text" style="font-size:0.73rem;">Yüksek imza primi yıllık maaş talebini düşürür.</span>' +
          '</div>' +
        '</div>' +
        '<div class="neg-controls-grid">' +
          '<div class="neg-field-card">' +
            '<label>Gol Primi (Her Golde Ödenir)</label>' +
            '<div class="neg-chip-row">' + goalChips + '</div>' +
          '</div>' +
          '<div class="neg-field-card">' +
            '<label>Sözleşme Süresi</label>' +
            '<div class="neg-chip-row">' + yearChips + '</div>' +
          '</div>' +
        '</div>';

      footerHtml =
        '<button class="btn btn-ghost" id="neg-leave-btn">Görüşmeyi İptal Et</button>' +
        '<button class="btn btn-success" id="neg-submit-agent">Sözleşmeyi Sun &amp; İmzala →</button>';
    } else {
      // Bitti veya Masadan Kalkıldı
      controlsHtml = '';
      footerHtml = '<button class="btn btn-primary" id="neg-close-final">Ofisten Ayrıl</button>';
    }

    var bodyHtml =
      '<div class="stack" style="gap:12px;">' +
        buildStageHtml(rightLabel, phaseTitle) +
        playerStrip +
        controlsHtml +
      '</div>';

    if (neg.callbacks.openModal) {
      neg.callbacks.openModal('Ofis Transfer Görüşmesi — ' + p.name, bodyHtml, footerHtml);
    }

    refreshActorVisuals();
    bindBuyModalEvents();
  }

  function bindBuyModalEvents() {
    if (!neg) return;
    if ($('neg-leave-btn')) {
      $('neg-leave-btn').addEventListener('click', function () {
        cleanup();
        if (neg && neg.callbacks && neg.callbacks.closeModal) neg.callbacks.closeModal();
        else {
          var closeBtn = $('btn-close-modal');
          if (closeBtn) closeBtn.click();
        }
      });
    }
    if ($('neg-close-final')) {
      $('neg-close-final').addEventListener('click', function () {
        var cb = neg && neg.callbacks ? neg.callbacks.onFinish : null;
        cleanup();
        var closeBtn = $('btn-close-modal');
        if (closeBtn) closeBtn.click();
        if (cb) cb();
      });
    }

    if (neg.phase === 'club') {
      var cashIn = $('neg-cash-input');
      var cashSl = $('neg-cash-slider');
      if (cashIn && cashSl) {
        cashIn.addEventListener('input', function () {
          neg.cashOffer = Math.max(0, parseFloat(cashIn.value) || 0);
          cashSl.value = Math.min(parseFloat(cashSl.max), neg.cashOffer);
          updateClubPackageBar();
        });
        cashSl.addEventListener('input', function () {
          neg.cashOffer = Math.max(0, parseFloat(cashSl.value) || 0);
          cashIn.value = r1(neg.cashOffer);
          updateClubPackageBar();
        });
      }
      if ($('neg-swap-select')) {
        $('neg-swap-select').addEventListener('change', function (e) {
          neg.swapPlayerId = e.target.value;
          updateClubPackageBar();
        });
      }
      document.querySelectorAll('[data-sellon]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          neg.sellOnPct = parseInt(btn.getAttribute('data-sellon'), 10);
          document.querySelectorAll('[data-sellon]').forEach(function (b) { b.classList.remove('active'); });
          btn.classList.add('active');
          updateClubPackageBar();
        });
      });
      if ($('neg-accept-counter')) {
        $('neg-accept-counter').addEventListener('click', function () {
          if (!neg.counterOffer) return;
          neg.cashOffer = neg.counterOffer.cash;
          neg.sellOnPct = neg.counterOffer.sellOnPct;
          submitClubBid(true);
        });
      }
      if ($('neg-submit-club')) {
        $('neg-submit-club').addEventListener('click', function () { submitClubBid(false); });
      }
    } else if (neg.phase === 'agent') {
      if ($('neg-wage-input')) {
        $('neg-wage-input').addEventListener('input', function (e) {
          neg.wageOffer = Math.max(0.3, parseFloat(e.target.value) || 0.3);
        });
      }
      if ($('neg-sign-bonus')) {
        $('neg-sign-bonus').addEventListener('input', function (e) {
          neg.signingBonus = Math.max(0, parseFloat(e.target.value) || 0);
          updateAgentUpfrontDisplay();
        });
      }
      document.querySelectorAll('[data-gbonus]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          neg.goalBonus = parseFloat(btn.getAttribute('data-gbonus'));
          document.querySelectorAll('[data-gbonus]').forEach(function (b) { b.classList.remove('active'); });
          btn.classList.add('active');
        });
      });
      document.querySelectorAll('[data-years]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          neg.contractYears = parseInt(btn.getAttribute('data-years'), 10);
          document.querySelectorAll('[data-years]').forEach(function (b) { b.classList.remove('active'); });
          btn.classList.add('active');
        });
      });
      if ($('neg-submit-agent')) {
        $('neg-submit-agent').addEventListener('click', submitAgentContract);
      }
    }
  }

  function updateClubPackageBar() {
    if (!neg) return;
    var AI = global.GAME_AI;
    var rivalNeed = AI.findClubWeakestNeed ? AI.findClubWeakestNeed(neg.rivalClub, neg.state.db.players) : { pos: 'SNT' };
    var swapP = neg.swapPlayerId ? neg.state.db.players[neg.swapPlayerId] : null;
    var swapEst = swapP ? r1(swapP.value * (swapP.pos === rivalNeed.pos ? 1.12 : 0.92)) : 0;
    var bar = document.querySelector('#modal-body .neg-package-bar');
    if (bar) {
      bar.innerHTML =
        '<span>Nakit: <strong>' + fmtMoney(neg.cashOffer) + '</strong></span>' +
        '<span>Takas Değeri: <strong style="color:#7dd3fc;">' + (swapP ? fmtMoney(swapEst) + ' (' + esc(swapP.name) + ')' : 'Yok') + '</strong></span>' +
        '<span>Satış Payı: <strong style="color:#fcd34d;">%' + neg.sellOnPct + '</strong></span>' +
        '<span>Toplam Paket: <strong style="color:#4ade80;">' + fmtMoney(r1(neg.cashOffer + swapEst)) + '</strong></span>';
    }
  }

  function updateAgentUpfrontDisplay() {
    if (!neg) return;
    var upfront = r1(neg.agreedCash + neg.signingBonus);
    var swapObj = neg.agreedSwapId ? neg.state.db.players[neg.agreedSwapId] : null;
    var bar = document.querySelector('#modal-body .neg-package-bar');
    if (bar) {
      bar.innerHTML =
        '<span>Kulüp Anlaşması: <strong style="color:#4ade80;">' + (neg.rivalClub ? (fmtMoney(neg.agreedCash) + (swapObj ? ' + ' + esc(swapObj.name) : '') + (neg.agreedSellOnPct ? ' + %' + neg.agreedSellOnPct + ' pay' : '')) : 'Bonservissiz') + '</strong></span>' +
        '<span>İmzada Ödenecek (Bonservis + Prim): <strong style="color:' + (upfront > neg.userClub.budget ? '#f87171' : '#fcd34d') + ';">' + fmtMoney(upfront) + '</strong></span>';
    }
  }

  function submitClubBid(fromCounterAccept) {
    if (!neg || neg.phase !== 'club') return;
    var AI = global.GAME_AI;
    var club = neg.userClub;
    var rival = neg.rivalClub;
    var p = neg.player;

    if (neg.cashOffer > club.budget) {
      playSubtitle('left', 'Finans Uyarısı', 'Başkan, kasamızda sadece ' + fmtMoney(club.budget) + ' var! Bu nakit teklifi karşılayamayız.', 'neutral', 'angry');
      return;
    }

    var swapPlayer = neg.swapPlayerId ? neg.state.db.players[neg.swapPlayerId] : null;
    var offerLine = fmtMoney(neg.cashOffer) + ' nakit';
    if (swapPlayer) offerLine += ' + ' + swapPlayer.name + ' takası';
    if (neg.sellOnPct > 0) offerLine += ' + %' + neg.sellOnPct + ' sonraki satıştan pay';

    // Önce bizim Başkan konuşsun
    playSubtitle(
      'left',
      club.name + ' • Başkan ' + neg.state.presidentName,
      fromCounterAccept
        ? 'Karşı teklifinizi kabul ediyoruz: ' + offerLine + '. El sıkışalım!'
        : p.name + ' için masaya ' + offerLine + ' koyuyoruz. Ne diyorsunuz?',
      'thinking',
      'neutral'
    );

    // 950ms sonra Rakip Sportif Direktör yanıtlasın
    var btn = $('neg-submit-club');
    if (btn) btn.disabled = true;

    setTimeout(function () {
      if (!neg || neg.phase !== 'club') return;
      var res = AI.evaluateTransferOffer(p, neg.cashOffer, rival, club, neg.state.db.players, {
        swapPlayer: swapPlayer,
        sellOnPct: neg.sellOnPct
      });

      if (res.status === 'accepted') {
        neg.agreedCash = r1(neg.cashOffer);
        neg.agreedSwapId = swapPlayer ? swapPlayer.id : '';
        neg.agreedSellOnPct = neg.sellOnPct;
        neg.minWage = res.minWage;
        neg.wageOffer = res.minWage;
        neg.counterOffer = null;

        showDealBanner(true, 'KULÜPLER ANLAŞTI!');
        playSubtitle(
          'right',
          rival.name + ' Sportif Direktörü',
          res.dialogue || ('Teklifiniz kabul edildi Başkan! ' + p.name + ' için menajeriyle sözleşme görüşmesine geçebilirsiniz.'),
          'happy',
          'happy'
        );

        // 1.7 sn sonra Menajer masaya otursun (Aşama 2)
        setTimeout(function () {
          if (!neg) return;
          neg.phase = 'agent';
          neg.patience = 3;
          neg.leftMood = 'neutral';
          neg.rightMood = 'neutral';
          renderBuyModal();
          playSubtitle(
            'right',
            p.name + ' Menajeri',
            'İyi günler Başkan ' + neg.state.presidentName + '. Kulüpler el sıkıştı! Oyuncum için yıllık yaklaşık ' + fmtMoney(neg.minWage) + ' maaş bekliyoruz. İmza primi ve gol primi ile orta yolu bulabiliriz.',
            'neutral',
            'neutral'
          );
        }, 1650);
      } else if (res.status === 'counter') {
        neg.patience = Math.max(0, neg.patience - 1);
        if (neg.patience <= 0) {
          neg.phase = 'failed';
          neg.rightMood = 'walkout';
          renderBuyModal();
          showDealBanner(false, 'MASADAN KALKILDI');
          playSubtitle(
            'right',
            rival.name + ' Sportif Direktörü',
            'Üzgünüm Başkan, çok vakit kaybettik ve istediğimiz noktaya yaklaşamadık. Görüşmeyi burada sonlandırıyoruz.',
            'walkout',
            'angry'
          );
        } else {
          neg.counterOffer = { cash: res.counterFee, sellOnPct: res.counterSellOn || neg.sellOnPct };
          neg.cashOffer = res.counterFee;
          renderBuyModal();
          playSubtitle(
            'right',
            rival.name + ' Sportif Direktörü',
            res.dialogue || ('Bu paket bizi tam tatmin etmedi. Nakit kısmını ' + fmtMoney(res.counterFee) + ' yaparsanız el sıkışabiliriz.'),
            'thinking',
            'neutral'
          );
        }
      } else {
        neg.patience = Math.max(0, neg.patience - 1);
        if (neg.patience <= 0 || res.fatal) {
          neg.phase = 'failed';
          neg.rightMood = 'walkout';
          renderBuyModal();
          showDealBanner(false, 'TEKLİF REDDEDİLDİ');
          playSubtitle('right', rival.name + ' Sportif Direktörü', res.dialogue || res.reason, 'walkout', 'angry');
        } else {
          if (btn) btn.disabled = false;
          playSubtitle('right', rival.name + ' Sportif Direktörü', res.dialogue || res.reason, 'angry', 'neutral');
        }
      }
    }, 950);
  }

  function submitAgentContract() {
    if (!neg || neg.phase !== 'agent') return;
    var AI = global.GAME_AI;
    var club = neg.userClub;
    var p = neg.player;

    var upfront = r1(neg.agreedCash + neg.signingBonus);
    if (upfront > club.budget) {
      playSubtitle('left', 'Finans Uyarısı', 'Bonservis + imza primi toplamı (' + fmtMoney(upfront) + ') kasamızı aşıyor!', 'neutral', 'angry');
      return;
    }

    // Menajer değerlendirmesi: imza primi ve gol primi yıllık maaş beklentisini azaltır
    var isAttacker = (p.pos === 'SNT' || p.pos === 'SLK' || p.pos === 'SĞK' || p.pos === 'MOO');
    var signCredit = neg.signingBonus / Math.max(2, neg.contractYears) * 0.65;
    var goalCredit = neg.goalBonus * (isAttacker ? 11 : 4);
    var effectiveWage = neg.wageOffer + signCredit + goalCredit;

    var offerDesc = 'yıllık ' + fmtMoney(neg.wageOffer) + ' maaş' +
      (neg.signingBonus > 0 ? ', ' + fmtMoney(neg.signingBonus) + ' imza primi' : '') +
      (neg.goalBonus > 0 ? ' ve ' + fmtBonus(neg.goalBonus) : '') +
      ' (' + neg.contractYears + ' yıl)';

    playSubtitle('left', club.name + ' • Başkan ' + neg.state.presidentName, p.name + ' için ' + offerDesc + ' öneriyoruz.', 'thinking', 'neutral');

    var btn = $('neg-submit-agent');
    if (btn) btn.disabled = true;

    setTimeout(function () {
      if (!neg || neg.phase !== 'agent') return;

      if (effectiveWage >= neg.minWage * 0.94) {
        // TRANSFER GERÇEKLEŞTİ!
        var swapP = neg.agreedSwapId ? neg.state.db.players[neg.agreedSwapId] : null;
        var fromClub = neg.rivalClub;

        var ok = AI.executeTransfer(neg.state.db, p.id, club.id, neg.agreedCash, r1(neg.wageOffer), club.id, {
          swapPlayerId: swapP ? swapP.id : null,
          sellOnPct: neg.agreedSellOnPct,
          signingBonus: r1(neg.signingBonus),
          goalBonus: neg.goalBonus,
          contractYears: neg.contractYears
        });

        if (ok) {
          neg.phase = 'done';
          neg.leftMood = 'happy';
          neg.rightMood = 'happy';
          renderBuyModal();
          showDealBanner(true, 'RESMİ İMZA ATILDI!');
          playSubtitle(
            'right',
            p.name + ' Menajeri',
            'Harika bir proje Başkan! Şartlar mükemmel, ' + p.name + ' ' + club.name + ' forması giymek için sabırsızlanıyor. Hayırlı olsun!',
            'happy',
            'happy'
          );

          if (neg.callbacks.onTransferComplete) {
            neg.callbacks.onTransferComplete({
              player: p,
              fromClub: fromClub,
              cashFee: neg.agreedCash,
              swapPlayer: swapP,
              sellOnPct: neg.agreedSellOnPct,
              signingBonus: r1(neg.signingBonus),
              goalBonus: neg.goalBonus,
              wage: r1(neg.wageOffer),
              contractYears: neg.contractYears
            });
          }
        }
      } else {
        neg.patience = Math.max(0, neg.patience - 1);
        if (neg.patience <= 0) {
          neg.phase = 'failed';
          neg.rightMood = 'walkout';
          renderBuyModal();
          showDealBanner(false, 'SÖZLEŞME İPTAL');
          playSubtitle(
            'right',
            p.name + ' Menajeri',
            'Maalesef kişisel şartlarda anlaşamadık Başkan. Oyuncum diğer teklifleri değerlendirecek, iyi günler.',
            'walkout',
            'angry'
          );
        } else {
          if (btn) btn.disabled = false;
          var needed = r1(Math.max(neg.wageOffer + 0.2, neg.minWage - signCredit - goalCredit));
          playSubtitle(
            'right',
            p.name + ' Menajeri',
            'Bu rakam oyuncumun statüsünün altında kalıyor. Maaşı en az ' + fmtMoney(needed) + ' yapın ya da imza/gol primini artırın.',
            'angry',
            'neutral'
          );
        }
      }
    }, 900);
  }

  // ==========================================================================
  // GELEN TEKLİF OFİS GÖRÜŞMESİ (SATIŞ PAZARLIĞI + SONRAKİ SATIŞTAN PAY TALEBİ)
  // ==========================================================================
  function openIncomingOfferNegotiation(state, offerId, callbacks) {
    cleanup();
    var offer = (state.incomingOffers || []).find(function (o) { return o.id === offerId; });
    if (!offer || offer.status !== 'pending') return;
    var userClub = state.db.clubs[state.userClubId];
    var buyerClub = state.db.clubs[offer.fromClubId];
    var player = state.db.players[offer.playerId];
    if (!userClub || !buyerClub || !player) return;

    neg = {
      mode: 'sell',
      state: state,
      callbacks: callbacks || {},
      userClub: userClub,
      rivalClub: buyerClub,
      player: player,
      offer: offer,
      phase: 'sell_active',
      patience: 3,
      leftMood: 'neutral',
      rightMood: 'neutral',
      askCash: r1(offer.fee * 1.15),
      askSellOnPct: 10
    };

    var mc = document.querySelector('#game-modal .modal-card');
    if (mc) mc.classList.add('wide-negotiation');

    renderSellModal();
    playSubtitle(
      'right',
      buyerClub.name + ' Sportif Direktörü',
      'Merhaba Başkan ' + state.presidentName + '. ' + player.name + ' için ' + fmtMoney(offer.fee) + ' resmi bonservis teklifiyle geldik. Görüşmeye hazır mısınız?',
      'neutral',
      'neutral'
    );
  }

  function renderSellModal() {
    if (!neg) return;
    var p = neg.player;
    var off = neg.offer;
    var buyer = neg.rivalClub;
    var isActive = neg.phase === 'sell_active';

    var sellChips = [0, 5, 10, 15, 20].map(function (pct) {
      return '<button type="button" class="neg-chip ' + (neg.askSellOnPct === pct ? 'active' : '') + '" data-ask-sellon="' + pct + '">%' + pct + '</button>';
    }).join('');

    var bodyControls = isActive
      ? '<div class="neg-package-bar">' +
          '<span>Gelen Teklif: <strong style="color:#4ade80;">' + fmtMoney(off.fee) + '</strong></span>' +
          '<span>Piyasa Değeri: <strong>' + fmtMoney(p.value) + '</strong></span>' +
          '<span>Oyuncu: <strong>' + esc(p.name) + ' (' + p.pos + ' • OVR ' + p.ovr + ')</strong></span>' +
        '</div>' +
        '<div class="neg-controls-grid">' +
          '<div class="neg-field-card">' +
            '<label for="neg-ask-cash">Karşı Teklif Bonservis Talebin (M€)</label>' +
            '<input type="number" id="neg-ask-cash" step="0.5" min="' + r1(off.fee) + '" value="' + r1(neg.askCash) + '" />' +
          '</div>' +
          '<div class="neg-field-card">' +
            '<label>Sonraki Satıştan Pay Talebin (%)</label>' +
            '<div class="neg-chip-row">' + sellChips + '</div>' +
          '</div>' +
        '</div>'
      : '';

    var footerHtml = isActive
      ? '<button class="btn btn-danger-outline" id="neg-sell-reject">Reddet</button>' +
        '<button class="btn btn-warning" id="neg-sell-counter">Karşı Teklif Sun</button>' +
        '<button class="btn btn-success" id="neg-sell-accept">Mevcut Teklifi Kabul Et (' + fmtMoney(off.fee) + ')</button>'
      : '<button class="btn btn-primary" id="neg-close-final">Ofisten Ayrıl</button>';

    var bodyHtml =
      '<div class="stack" style="gap:12px;">' +
        buildStageHtml(buyer.short + ' • Sportif Direktör', 'SATIŞ PAZARLIĞI') +
        bodyControls +
      '</div>';

    if (neg.callbacks.openModal) {
      neg.callbacks.openModal('Satış Görüşmesi — ' + p.name, bodyHtml, footerHtml);
    }

    refreshActorVisuals();
    bindSellModalEvents();
  }

  function bindSellModalEvents() {
    if (!neg) return;
    if ($('neg-close-final')) {
      $('neg-close-final').addEventListener('click', function () {
        var cb = neg && neg.callbacks ? neg.callbacks.onFinish : null;
        cleanup();
        var closeBtn = $('btn-close-modal');
        if (closeBtn) closeBtn.click();
        if (cb) cb();
      });
    }
    if (neg.phase !== 'sell_active') return;

    if ($('neg-ask-cash')) {
      $('neg-ask-cash').addEventListener('input', function (e) {
        neg.askCash = Math.max(0.5, parseFloat(e.target.value) || 0.5);
      });
    }
    document.querySelectorAll('[data-ask-sellon]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        neg.askSellOnPct = parseInt(btn.getAttribute('data-ask-sellon'), 10);
        document.querySelectorAll('[data-ask-sellon]').forEach(function (b) { b.classList.remove('active'); });
        btn.classList.add('active');
      });
    });

    $('neg-sell-reject').addEventListener('click', function () {
      var res = global.GAME_AI.applyIncomingOfferDecision(neg.state, neg.offer.id, 'reject');
      neg.phase = 'done';
      neg.rightMood = 'walkout';
      renderSellModal();
      showDealBanner(false, 'TEKLİF REDDEDİLDİ');
      playSubtitle('left', neg.userClub.name + ' • Başkan ' + neg.state.presidentName, neg.player.name + ' satılık değil. Teklifinizi reddediyoruz.', 'walkout', 'neutral');
      if (neg.callbacks.onOfferHandled) neg.callbacks.onOfferHandled(res);
    });

    $('neg-sell-accept').addEventListener('click', function () {
      var res = global.GAME_AI.applyIncomingOfferDecision(neg.state, neg.offer.id, 'accept');
      if (!res.ok) {
        playSubtitle('left', 'Uyarı', res.message, 'neutral', 'angry');
        return;
      }
      neg.phase = 'done';
      neg.leftMood = 'happy';
      neg.rightMood = 'happy';
      renderSellModal();
      showDealBanner(true, 'SATIŞ TAMAMLANDI!');
      playSubtitle('right', neg.rivalClub.name + ' Sportif Direktörü', 'Teşekkürler Başkan! ' + fmtMoney(res.fee) + ' karşılığında anlaştık, kulübünüz için hayırlı olsun.', 'happy', 'happy');
      if (neg.callbacks.onOfferHandled) neg.callbacks.onOfferHandled(res);
    });

    $('neg-sell-counter').addEventListener('click', function () {
      playSubtitle(
        'left',
        neg.userClub.name + ' • Başkan ' + neg.state.presidentName,
        fmtMoney(neg.askCash) + ' bonservis' + (neg.askSellOnPct > 0 ? ' ve sonraki satıştan %' + neg.askSellOnPct + ' pay' : '') + ' verirseniz anlaşırız.',
        'thinking',
        'neutral'
      );
      setTimeout(function () {
        if (!neg || neg.phase !== 'sell_active') return;
        var res = global.GAME_AI.applyIncomingOfferDecision(neg.state, neg.offer.id, 'counter', neg.askCash, neg.askSellOnPct);
        if (!res.ok) {
          playSubtitle('right', neg.rivalClub.name + ' Sportif Direktörü', res.message, 'angry', 'neutral');
          return;
        }
        if (res.status === 'counter_accepted') {
          neg.phase = 'done';
          neg.leftMood = 'happy';
          neg.rightMood = 'happy';
          renderSellModal();
          showDealBanner(true, 'KARŞI TEKLİF KABUL EDİLDİ!');
          playSubtitle('right', neg.rivalClub.name + ' Sportif Direktörü', 'Kabul ediyoruz Başkan! ' + fmtMoney(res.fee) + (neg.askSellOnPct ? ' + %' + neg.askSellOnPct + ' satış payı' : '') + ' ile el sıkışalım.', 'happy', 'happy');
          if (neg.callbacks.onOfferHandled) neg.callbacks.onOfferHandled(res);
        } else if (res.status === 'counter_new') {
          neg.patience = Math.max(1, neg.patience - 1);
          neg.askCash = r1(res.fee);
          renderSellModal();
          playSubtitle('right', neg.rivalClub.name + ' Sportif Direktörü', 'İstediğiniz rakam bütçemizi zorluyor. Son teklifimizi ' + fmtMoney(res.fee) + ' yaptık, karar sizin.', 'thinking', 'neutral');
          if (neg.callbacks.onOfferHandled) neg.callbacks.onOfferHandled(res);
        } else {
          neg.phase = 'done';
          neg.rightMood = 'walkout';
          renderSellModal();
          showDealBanner(false, 'ALICI MASADAN KALKTI');
          playSubtitle('right', neg.rivalClub.name + ' Sportif Direktörü', 'Bu şartlar bizim için mümkün değil Başkan. Görüşmeden çekiliyoruz.', 'walkout', 'angry');
          if (neg.callbacks.onOfferHandled) neg.callbacks.onOfferHandled(res);
        }
      }, 900);
    });
  }

  global.GAME_NEGOTIATION = {
    openBuyNegotiation: openBuyNegotiation,
    openIncomingOfferNegotiation: openIncomingOfferNegotiation,
    cleanup: cleanup
  };
})(window);