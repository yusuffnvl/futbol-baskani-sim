/* ==========================================================================
   KULÜP BAŞKANI 26/27 — DEVRE ARASI & MAÇ SONU SOYUNMA ODASI KONUŞMALARI
   ========================================================================== */
(function (global) {
  'use strict';

  var STYLE_INJECTED = false;

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function pick(arr) {
    if (!arr || !arr.length) return '';
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function r1(v) {
    return Math.round((Number(v) || 0) * 10) / 10;
  }

  function injectStyles() {
    if (STYLE_INJECTED || document.getElementById('locker-room-styles')) return;
    STYLE_INJECTED = true;
    var css =
      '.lr-banner{background:linear-gradient(135deg,rgba(15,23,42,0.92),rgba(30,41,59,0.75));border:1px solid rgba(56,189,248,0.28);border-radius:12px;padding:12px 14px;display:flex;flex-direction:column;gap:6px;}' +
      '.lr-banner.danger{border-color:rgba(239,68,68,0.45);background:linear-gradient(135deg,rgba(69,10,10,0.45),rgba(15,23,42,0.9));}' +
      '.lr-banner.success{border-color:rgba(34,197,94,0.45);background:linear-gradient(135deg,rgba(6,78,59,0.42),rgba(15,23,42,0.9));}' +
      '.lr-score-row{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;}' +
      '.lr-score-pill{font-weight:900;font-size:1.02rem;padding:4px 10px;border-radius:8px;background:rgba(5,8,20,0.8);color:#f8fafc;}' +
      '.lr-quote{font-style:italic;font-size:0.84rem;color:#cbd5e1;border-left:2px solid var(--club-primary,#38bdf8);padding-left:10px;margin-top:4px;}' +
      '.lr-choices{display:flex;flex-direction:column;gap:8px;margin-top:10px;}' +
      '.lr-choice-btn{width:100%;text-align:left;background:rgba(15,23,42,0.72);border:1px solid rgba(148,163,184,0.22);border-radius:10px;padding:11px 13px;color:#f8fafc;cursor:pointer;display:flex;flex-direction:column;gap:4px;transition:all 0.16s;}' +
      '.lr-choice-btn:hover:not(:disabled){border-color:var(--club-primary,#38bdf8);background:rgba(30,41,59,0.88);transform:translateY(-1px);}' +
      '.lr-choice-btn:disabled{opacity:0.45;cursor:not-allowed;}' +
      '.lr-choice-head{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;}' +
      '.lr-choice-title{font-weight:800;font-size:0.9rem;}' +
      '.lr-choice-tag{font-size:0.68rem;font-weight:700;padding:2px 7px;border-radius:999px;background:rgba(148,163,184,0.16);color:#cbd5e1;}' +
      '.lr-choice-tag.risk{background:rgba(239,68,68,0.2);color:#fca5a5;}' +
      '.lr-choice-tag.safe{background:rgba(34,197,94,0.18);color:#86efac;}' +
      '.lr-choice-tag.money{background:rgba(250,204,21,0.18);color:#fde047;}' +
      '.lr-choice-desc{font-size:0.8rem;color:#94a3b8;line-height:1.4;}' +
      '.lr-react-list{display:flex;flex-direction:column;gap:8px;margin-top:8px;}' +
      '.lr-react-card{background:rgba(15,23,42,0.68);border:1px solid rgba(148,163,184,0.18);border-radius:10px;padding:9px 12px;display:flex;justify-content:space-between;align-items:center;gap:10px;}' +
      '.lr-react-card.pos{border-color:rgba(34,197,94,0.38);}' +
      '.lr-react-card.neg{border-color:rgba(239,68,68,0.42);}' +
      '.lr-effect-chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;}';
    var style = document.createElement('style');
    style.id = 'locker-room-styles';
    style.textContent = css;
    document.head.appendChild(style);
  }

  function getMatchContext(state) {
    var lm = state && state.liveMatch;
    if (!lm) return null;
    var club = state.db.clubs[state.userClubId];
    var isHome = lm.homeId === club.id;
    var opp = state.db.clubs[isHome ? lm.awayId : lm.homeId];
    var ug = isHome ? lm.homeGoals : lm.awayGoals;
    var og = isHome ? lm.awayGoals : lm.homeGoals;
    var pitchIds = isHome ? (lm.homePitchIds || []) : (lm.awayPitchIds || []);
    var players = pitchIds
      .map(function (pid) { return state.db.players[pid]; })
      .filter(Boolean);
    if (players.length < 3) {
      players = (club.roster || [])
        .map(function (pid) { return state.db.players[pid]; })
        .filter(Boolean);
    }
    players.sort(function (a, b) { return (b.ovr || 70) - (a.ovr || 70); });
    return {
      lm: lm,
      club: club,
      opp: opp || { name: 'Rakip' },
      isHome: isHome,
      ug: ug,
      og: og,
      diff: ug - og,
      isUcl: state.liveMatchContext === 'ucl',
      isDerby: !!lm.isDerby,
      scoreStr: lm.homeGoals + ' - ' + lm.awayGoals,
      userScoreStr: ug + ' - ' + og,
      keyPlayers: players.slice(0, 5),
      allSquadIds: club.roster || []
    };
  }

  function applySquadChanges(state, squadIds, moraleDelta, staminaDelta) {
    squadIds.forEach(function (pid) {
      var p = state.db.players[pid];
      if (!p) return;
      if (moraleDelta) p.morale = clamp((p.morale || 75) + moraleDelta, 25, 99);
      if (staminaDelta) p.stamina = clamp((p.stamina || 85) + staminaDelta, 25, 100);
    });
  }

  function buildReactionsHtml(players, positiveLines, negativeLines, isPositive) {
    var picked = players.slice(0, 3);
    if (!picked.length) return '';
    return '<div class="lr-react-list">' + picked.map(function (p, i) {
      var line = isPositive
        ? positiveLines[i % positiveLines.length]
        : negativeLines[i % negativeLines.length];
      return (
        '<div class="lr-react-card ' + (isPositive ? 'pos' : 'neg') + '">' +
          '<div>' +
            '<strong style="font-size:0.84rem;">' + esc(p.name) + '</strong> ' +
            '<span class="muted-text" style="font-size:0.72rem;">(' + esc(p.pos) + ')</span>' +
            '<div style="font-size:0.8rem;color:#cbd5e1;margin-top:2px;">"' + esc(line) + '"</div>' +
          '</div>' +
          '<span class="badge-pill ' + (isPositive ? 'success' : 'danger') + '">' + (isPositive ? 'MOTİVE' : 'GERGİN') + '</span>' +
        '</div>'
      );
    }).join('') + '</div>';
  }

  function renderChips(chips) {
    return '<div class="lr-effect-chips">' + chips.map(function (c) {
      return '<span class="badge-pill ' + esc(c.cls || 'info') + '">' + esc(c.text) + '</span>';
    }).join('') + '</div>';
  }

  // ==========================================================================
  // 1) DEVRE ARASI SOYUNMA ODASI KONUŞMASI (45')
  // ==========================================================================
  function openHalftimeTalk(state, helpers) {
    injectStyles();
    var ctx = getMatchContext(state);
    if (!ctx || ctx.lm.finished || ctx.lm.halftimeTalkDone) return;

    var club = ctx.club;
    var captain = ctx.keyPlayers[0];
    var capName = captain ? captain.name : 'Takım Kaptanı';

    var moodCls = ctx.diff > 0 ? 'success' : (ctx.diff < 0 ? 'danger' : '');
    var situationTitle = '';
    var capQuote = '';

    if (ctx.diff >= 2) {
      situationTitle = 'İlk Yarıda Rahat Üstünlük (' + ctx.scoreStr + ')';
      capQuote = capName + ': "Başkanım oyunu tamamen kontrol ediyoruz, rehavete kapılmadan işi bitirelim."';
    } else if (ctx.diff === 1) {
      situationTitle = 'İlk Yarıda Tek Farkla Öndeyiz (' + ctx.scoreStr + ')';
      capQuote = capName + ': "Öndeyiz ama ' + ctx.opp.name + ' ikinci yarıda baskıyı artıracak, dikkatli olmalıyız."';
    } else if (ctx.diff === 0) {
      situationTitle = 'İlk Yarıda Eşitlik Bozulmadı (' + ctx.scoreStr + ')';
      capQuote = capName + ': "Kilitli bir maç oluyor Başkanım, biraz ekstra kıvılcımla bu maçı koparırız!"';
    } else if (ctx.diff === -1) {
      situationTitle = 'İlk Yarıyı Geride Kapattık (' + ctx.scoreStr + ')';
      capQuote = capName + ': "Soyunma odasında moraller biraz düşük ama ikinci yarıda çevirebiliriz Başkanım."';
    } else {
      situationTitle = 'İlk Yarıda Ağır Tablo (' + ctx.scoreStr + ')';
      capQuote = capName + ': "Herkes başını öne eğmiş durumda Başkanım... Ya şimdi ayağa kalkarız ya dağılırız."';
    }

    var bonusCost = 0.4;
    var canAffordBonus = (club.budget || 0) >= bonusCost;

    var options = [
      {
        id: 'fire_up',
        title: '🔥 Ateşleyici Motivasyon Konuşması',
        tag: ctx.diff <= 0 ? 'ÖNERİLEN' : 'COŞKULU',
        tagCls: 'safe',
        desc: '"Bu forma için sahaya yüreğinizi koyun! İkinci yarıda ' + ctx.opp.name + '\'a nefes aldırmayın!" (Moral ve tempo artışı)',
        disabled: false
      },
      {
        id: 'hairdryer',
        title: '😤 Masaya Yumruk Vur / Sert Fırça',
        tag: 'YÜKSEK RİSK',
        tagCls: 'risk',
        desc: '"Bu oyun bu kulübe yakışmıyor! Kendinize gelin, 45 dakikanız var!" (Gerideyken büyük şok etkisi, öndeyken ters tepebilir)',
        disabled: false
      },
      {
        id: 'calm_tactical',
        title: '🧠 Sakinleştir & Disipline Odakla',
        tag: 'GÜVENLİ',
        tagCls: 'safe',
        desc: '"Panik yok, planımıza sadık kalın. Hata yapmadan akıllıca oynarsak istediğimizi alırız." (Dengeli moral + kondisyon toparlanması)',
        disabled: false
      },
      {
        id: 'halftime_bonus',
        title: '💰 Soyunma Odasında Acil Prim Sözü (-' + bonusCost.toFixed(1) + ' M€)',
        tag: canAffordBonus ? '-' + bonusCost.toFixed(1) + ' M€' : 'BÜTÇE YETERSİZ',
        tagCls: 'money',
        desc: '"İkinci yarıda sahayı yakın, ekstra prim benden!" (Kadroda anında yüksek moral + ekstra enerji patlaması)',
        disabled: !canAffordBonus
      },
      {
        id: 'trust_manager',
        title: '🤝 Sözü Teknik Direktöre Bırak',
        tag: 'NÖTR',
        tagCls: '',
        desc: 'Soyunma odasında taktik kontrolü tamamen ' + (club.manager ? club.manager.name : 'hocaya') + ' bırak. (+Yönetim & Hoca Güveni)',
        disabled: false
      }
    ];

    var bodyHtml =
      '<div class="stack">' +
        '<div class="lr-banner ' + moodCls + '">' +
          '<div class="lr-score-row">' +
            '<span class="badge-pill ' + (ctx.isUcl ? 'info' : (ctx.isDerby ? 'danger' : 'accent')) + '">' +
              (ctx.isUcl ? '★ UCL DEVRE ARASI' : (ctx.isDerby ? '🔥 DERBİ DEVRE ARASI' : 'DEVRE ARASI • SOYUNMA ODASI')) +
            '</span>' +
            '<span class="lr-score-pill">' + esc(ctx.scoreStr) + '</span>' +
          '</div>' +
          '<strong style="font-size:0.95rem;">' + esc(situationTitle) + '</strong>' +
          '<div class="lr-quote">' + esc(capQuote) + '</div>' +
        '</div>' +
        '<div class="lr-choices">' +
          options.map(function (o) {
            return (
              '<button type="button" class="lr-choice-btn" data-ht-choice="' + o.id + '" ' + (o.disabled ? 'disabled' : '') + '>' +
                '<div class="lr-choice-head">' +
                  '<span class="lr-choice-title">' + o.title + '</span>' +
                  '<span class="lr-choice-tag ' + o.tagCls + '">' + esc(o.tag) + '</span>' +
                '</div>' +
                '<span class="lr-choice-desc">' + esc(o.desc) + '</span>' +
              '</button>'
            );
          }).join('') +
        '</div>' +
      '</div>';

    helpers.openModal(
      'Devre Arası — Soyunma Odası',
      bodyHtml,
      '<button class="btn btn-ghost" id="lr-ht-skip">Şimdilik Kapat (Sonra Açabilirsin)</button>'
    );

    var skipBtn = document.getElementById('lr-ht-skip');
    if (skipBtn) skipBtn.addEventListener('click', helpers.closeModal);

    var modalBody = document.getElementById('modal-body');
    if (!modalBody) return;

    modalBody.querySelectorAll('[data-ht-choice]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var cid = btn.getAttribute('data-ht-choice');
        resolveHalftimeChoice(state, ctx, cid, helpers);
      });
    });
  }

  function resolveHalftimeChoice(state, ctx, choiceId, helpers) {
    var club = ctx.club;
    var lm = ctx.lm;
    lm.halftimeTalkDone = true;

    var mDelta = 0;
    var sDelta = 0;
    var isPositive = true;
    var summaryText = '';
    var commText = '';
    var chips = [];

    if (choiceId === 'fire_up') {
      var great = ctx.diff <= 0 || Math.random() < 0.8;
      mDelta = great ? 7 : 4;
      sDelta = 3;
      summaryText = 'Başkan ' + (state.presidentName || 'Başkan') + '\'ın ateşleyici sözleri soyunma odasında yankılandı; oyuncular ikinci yarı için kenetlendi!';
      commText = 'Devre arası: Başkan ' + (state.presidentName || 'Başkan') + ' soyunma odasında takımı ateşledi!';
      chips.push({ cls: 'success', text: 'Takım Morali +' + mDelta });
      chips.push({ cls: 'info', text: '2. Yarı Enerji +' + sDelta });
      if (ctx.diff <= 0 && global.GAME_SOCIAL && Math.random() < 0.45) {
        global.GAME_SOCIAL.onCustomEvent(state, 'locker_hype', { CLUB: club.name }, false);
      }
    } else if (choiceId === 'hairdryer') {
      // Gerideyken %72 büyük uyanış, öndeyken %65 ters tepki
      var successChance = ctx.diff <= -2 ? 0.78 : (ctx.diff === -1 ? 0.68 : (ctx.diff === 0 ? 0.5 : 0.3));
      if (Math.random() < successChance) {
        mDelta = 10;
        sDelta = 5;
        summaryText = 'Sert çıkışın soyunma odasında buz gibi bir sessizlik yarattı ve ardından büyük bir hırsa dönüştü! Oyuncular kendilerini kanıtlamak için sahaya fırladı.';
        commText = 'Devre arası: Başkanın sert uyarısı soyunma odasında şok etkisi yarattı, takım hırslandı!';
        chips.push({ cls: 'success', text: 'Şok Motivasyon +' + mDelta });
        chips.push({ cls: 'info', text: '2. Yarı Hırsı +' + sDelta });
      } else {
        isPositive = false;
        mDelta = -6;
        sDelta = -2;
        state.board = clamp((state.board || 70) - 1, 5, 100);
        summaryText = 'Aşırı sert tonun bazı oyuncuları gerdi. Soyunma odasındaki stres ikinci yarı öncesi özgüveni zedeledi.';
        commText = 'Devre arası: Soyunma odasında yüksek tansiyon! Başkanın sert çıkışı oyuncuları gerdi.';
        chips.push({ cls: 'danger', text: 'Takım Morali ' + mDelta });
        chips.push({ cls: 'warning', text: 'Yönetim -1' });
      }
    } else if (choiceId === 'calm_tactical') {
      mDelta = 4;
      sDelta = 4;
      state.board = clamp((state.board || 70) + 1, 5, 100);
      summaryText = 'Sakin ve ölçülü konuşman sahadaki paniği dağıttı. Oyuncular nefes alıp taktik plana yeniden odaklandı.';
      commText = 'Devre arası: Başkan takımı sakinleştirip oyun disiplinine odakladı.';
      chips.push({ cls: 'success', text: 'Takım Morali +4' });
      chips.push({ cls: 'info', text: 'Kondisyon +4' });
      chips.push({ cls: 'accent', text: 'Yönetim +1' });
    } else if (choiceId === 'halftime_bonus') {
      var cost = 0.4;
      club.budget = r1(club.budget - cost);
      if (helpers.addLedger) helpers.addLedger('Devre Arası Motivasyon Primi (' + ctx.opp.name + ')', -cost);
      mDelta = 11;
      sDelta = 6;
      summaryText = 'Kasa açıldı, gözler parladı! Oyuncular ekstra prim sözüyle ikinci yarıya bambaşka bir enerjiyle çıkıyor.';
      commText = 'Devre arası: Başkan soyunma odasında ekstra prim açıkladı, takım coştu!';
      chips.push({ cls: 'success', text: 'Takım Morali +11' });
      chips.push({ cls: 'info', text: 'Kondisyon +6' });
      chips.push({ cls: 'warning', text: 'Kasa -0.4 M€' });
      if (global.GAME_SFX) global.GAME_SFX.play('cash', 0.8);
    } else {
      mDelta = 2;
      if (club.manager) club.manager.trust = clamp((club.manager.trust || 75) + 4, 10, 100);
      summaryText = 'Başkanlık ağırlığını koruyup soyunma odasında tüm inisiyatifi ' + (club.manager ? club.manager.name : 'teknik direktöre') + ' bıraktın. Teknik heyet bu güvenden memnun.';
      commText = 'Devre arası: Başkan taktik sözü tamamen teknik direktöre bıraktı.';
      chips.push({ cls: 'info', text: 'Hoca Güveni +4' });
      chips.push({ cls: 'success', text: 'Moral +2' });
    }

    applySquadChanges(state, ctx.allSquadIds, mDelta, sDelta);
    if (Array.isArray(lm.events)) {
      lm.events.push({ label: "45'", type: isPositive ? 'info' : 'card', text: commText });
    }

    var posLines = [
      'Başkan haklı, ikinci yarıda sahayı dar edeceğiz!',
      'Tam ihtiyacımız olan konuşmaydı, şimdi çıkıp bitirelim!',
      'Bu taraftar ve başkan için son düdüğe kadar savaşacağız!'
    ];
    var negLines = [
      'Bu kadar baskı altında oynamak kolay değil...',
      'Biraz fazla sert oldu, soyunma odası buz kesti.',
      'Kafamız karıştı, ikinci yarıda hata yapmasak bari...'
    ];

    var resultHtml =
      '<div class="stack">' +
        '<div class="lr-banner ' + (isPositive ? 'success' : 'danger') + '">' +
          '<strong>Soyunma Odası Tepkisi</strong>' +
          '<p style="font-size:0.86rem;color:#e2e8f0;margin-top:4px;">' + esc(summaryText) + '</p>' +
          renderChips(chips) +
        '</div>' +
        buildReactionsHtml(ctx.keyPlayers, posLines, negLines, isPositive) +
      '</div>';

    helpers.openModal(
      'Devre Arası — Takım Reaksiyonu',
      resultHtml,
      '<button class="btn btn-secondary" id="lr-ht-only-close">Kapat (Değişiklik Yap)</button>' +
      '<button class="btn btn-primary" id="lr-ht-resume">2. Yarıyı Başlat ▶</button>'
    );

    if (helpers.updateTopBar) helpers.updateTopBar();
    if (helpers.saveGame) helpers.saveGame();
    if (helpers.onDone) helpers.onDone();

    var onlyClose = document.getElementById('lr-ht-only-close');
    if (onlyClose) onlyClose.addEventListener('click', helpers.closeModal);

    var resumeBtn = document.getElementById('lr-ht-resume');
    if (resumeBtn) {
      resumeBtn.addEventListener('click', function () {
        helpers.closeModal();
        if (helpers.onResumeMatch) helpers.onResumeMatch();
      });
    }
  }

  // ==========================================================================
  // 2) MAÇ SONU SOYUNMA ODASI KONUŞMASI (MS)
  // ==========================================================================
  function openPostMatchTalk(state, helpers) {
    injectStyles();
    var ctx = getMatchContext(state);
    if (!ctx || !ctx.lm.finished || ctx.lm.postMatchTalkDone) return;

    var club = ctx.club;
    var captain = ctx.keyPlayers[0];
    var capName = captain ? captain.name : 'Takım Kaptanı';
    var moodCls = ctx.diff > 0 ? 'success' : (ctx.diff < 0 ? 'danger' : '');

    var headerTitle = '';
    var capQuote = '';
    var options = [];
    var winBonusCost = 0.5;
    var canAffordBonus = (club.budget || 0) >= winBonusCost;

    if (ctx.diff > 0) {
      headerTitle = (ctx.diff >= 3 || ctx.isDerby || ctx.isUcl)
        ? 'Soyunma Odasında Büyük Zafer Coşkusu! (' + ctx.scoreStr + ')'
        : 'Galibiyet Sonrası Soyunma Odası (' + ctx.scoreStr + ')';
      capQuote = capName + ': "Tebrikler Başkanım! ' + ctx.opp.name + ' karşısında 3 puanı söke söke aldık, müzik açık!"';

      options = [
        {
          id: 'celebrate',
          title: '🎉 Coşkulu Tebrik & Birlik Konuşması',
          tag: 'MORAL + SOSYAL MEDYA',
          tagCls: 'safe',
          desc: '"Hepinizle gurur duyuyorum! Bu ruhu korursak önümüzde kimse duramaz!" (+Moral, +Taraftar, soyunma odası haberi)',
          disabled: false
        },
        {
          id: 'post_bonus',
          title: '💸 Sürpriz Galibiyet Primi Dağıt (-' + winBonusCost.toFixed(1) + ' M€)',
          tag: canAffordBonus ? '-' + winBonusCost.toFixed(1) + ' M€' : 'BÜTÇE YETERSİZ',
          tagCls: 'money',
          desc: '"Bu zafer ödülü hak etti, kasadan ekstra prim benden!" (Çok yüksek moral + toparlanma + taraftar coşkusu)',
          disabled: !canAffordBonus
        },
        {
          id: 'stay_humble',
          title: '🧊 Ayakları Yere Bastır ("Henüz Bitmedi")',
          tag: 'KURUMSAL',
          tagCls: 'safe',
          desc: '"Güzel galibiyet ama rehavet yok. Yarın sabahtan itibaren sıradaki maça odaklanıyoruz." (+Yönetim, +Disiplin)',
          disabled: false
        }
      ];
    } else if (ctx.diff === 0) {
      headerTitle = 'Beraberlik Sonrası Soyunma Odası (' + ctx.scoreStr + ')';
      capQuote = capName + ': "Kazanabilirdik Başkanım, soyunma odasında herkes biraz buruk..."';

      options = [
        {
          id: 'support_team',
          title: '🛡️ Takıma Sahip Çık ("Mücadeleniz Yeter")',
          tag: 'GÜVENLİ',
          tagCls: 'safe',
          desc: '"Bazen top girmez, mücadelenizden memnunum. Başınızı dik tutun, haftaya alırız." (+Moral, +Hoca Güveni)',
          disabled: false
        },
        {
          id: 'demand_more',
          title: '⚡ Daha Fazlasını İste ("2 Puan Bıraktık")',
          tag: 'ORTA RİSK',
          tagCls: 'risk',
          desc: '"Bu kulüp beraberliğe sevinmez. Haftaya çok daha keskin ve hırslı olacaksınız!" (+Yönetim, hırs veya gerginlik)',
          disabled: false
        },
        {
          id: 'ref_rant',
          title: '🎙️ Kameralara Çık & Hakemi Topa Tut',
          tag: 'CEZA RİSKİ!',
          tagCls: 'risk',
          desc: '"Bugün 2 puanımızı masa başında aldılar!" (Taraftar ve sosyal medya patlar, ama PFDK para cezası gelebilir!)',
          disabled: false
        }
      ];
    } else {
      headerTitle = (ctx.diff <= -3 || ctx.isDerby)
        ? 'Mağlubiyet Sonrası Ağır Sessizlik (' + ctx.scoreStr + ')'
        : 'Yenilgi Sonrası Soyunma Odası (' + ctx.scoreStr + ')';
      capQuote = capName + ': "Özür dileriz Başkanım... ' + ctx.opp.name + ' karşısında istediğimiz gibi oynayamadık."';

      options = [
        {
          id: 'support_team',
          title: '🛡️ Kalkan Ol ("Yenilgiyi Birlikte Aşacağız")',
          tag: 'MORAL KORUMA',
          tagCls: 'safe',
          desc: '"Eleştirileri bana bırakın, siz sadece toparlanmaya odaklanın. Size güveniyorum." (Moral toparlar, kriz büyümez)',
          disabled: false
        },
        {
          id: 'blast_squad',
          title: '😡 Soyunma Odasını İnlet & Hesap Sor',
          tag: 'YÜKSEK RİSK',
          tagCls: 'risk',
          desc: '"Bu formanın ağırlığını taşımayan herkes yerini bilsin! Yarın ekstra idman var!" (Yönetim ve taraftar sertlik görür, kadro sarsılır)',
          disabled: false
        },
        {
          id: 'ref_rant',
          title: '🎙️ Kameralara Çık & Hakemi / VAR\'ı Topa Tut',
          tag: 'PFDK CEZA RİSKİ!',
          tagCls: 'risk',
          desc: 'Gündemi değiştirip suçu hakem yönetimine yükle! (+Taraftar & Sosyal Medya alevlenir, PFDK cezası ve yönetim düşüşü riski)',
          disabled: false
        },
        {
          id: 'silent_exit',
          title: '🚪 Tek Kelime Etmeden Çık',
          tag: 'SOĞUK MESAJ',
          tagCls: '',
          desc: 'Oyuncuların gözünün içine bakıp sessizce kapıyı kapat. (Dengeli ama soğuk bir uyarı)',
          disabled: false
        }
      ];
    }

    var bodyHtml =
      '<div class="stack">' +
        '<div class="lr-banner ' + moodCls + '">' +
          '<div class="lr-score-row">' +
            '<span class="badge-pill ' + (ctx.diff > 0 ? 'success' : (ctx.diff < 0 ? 'danger' : 'info')) + '">MAÇ SONU • SOYUNMA ODASI</span>' +
            '<span class="lr-score-pill">' + esc(ctx.scoreStr) + '</span>' +
          '</div>' +
          '<strong style="font-size:0.95rem;">' + esc(headerTitle) + '</strong>' +
          '<div class="lr-quote">' + esc(capQuote) + '</div>' +
        '</div>' +
        '<div class="lr-choices">' +
          options.map(function (o) {
            return (
              '<button type="button" class="lr-choice-btn" data-pm-choice="' + o.id + '" ' + (o.disabled ? 'disabled' : '') + '>' +
                '<div class="lr-choice-head">' +
                  '<span class="lr-choice-title">' + o.title + '</span>' +
                  '<span class="lr-choice-tag ' + o.tagCls + '">' + esc(o.tag) + '</span>' +
                '</div>' +
                '<span class="lr-choice-desc">' + esc(o.desc) + '</span>' +
              '</button>'
            );
          }).join('') +
        '</div>' +
      '</div>';

    helpers.openModal(
      'Maç Sonu — Soyunma Odası Konuşması',
      bodyHtml,
      '<button class="btn btn-ghost" id="lr-pm-skip">Kapat (Sonra Yapabilirsin)</button>'
    );

    var skipBtn = document.getElementById('lr-pm-skip');
    if (skipBtn) skipBtn.addEventListener('click', helpers.closeModal);

    var modalBody = document.getElementById('modal-body');
    if (!modalBody) return;

    modalBody.querySelectorAll('[data-pm-choice]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var cid = btn.getAttribute('data-pm-choice');
        resolvePostMatchChoice(state, ctx, cid, helpers);
      });
    });
  }

  function resolvePostMatchChoice(state, ctx, choiceId, helpers) {
    var club = ctx.club;
    var lm = ctx.lm;
    lm.postMatchTalkDone = true;

    var mDelta = 0;
    var sDelta = 0;
    var isPositive = true;
    var summaryText = '';
    var chips = [];

    if (choiceId === 'celebrate') {
      mDelta = 6;
      state.fans = clamp((state.fans || 70) + 2, 5, 100);
      summaryText = 'Soyunma odasında alkışlar yükseldi! Takım içi bağ güçlendi ve bu atmosfer taraftara da yansıdı.';
      chips.push({ cls: 'success', text: 'Takım Morali +6' });
      chips.push({ cls: 'info', text: 'Taraftar +2' });
      if (global.GAME_SOCIAL) {
        global.GAME_SOCIAL.onCustomEvent(state, 'locker_hype', { CLUB: club.name, OPP: ctx.opp.name, SCORE: ctx.scoreStr }, false);
      }
    } else if (choiceId === 'post_bonus') {
      var cost = 0.5;
      club.budget = r1(club.budget - cost);
      if (helpers.addLedger) helpers.addLedger('Maç Sonu Sürpriz Galibiyet Primi', -cost);
      mDelta = 10;
      sDelta = 4;
      state.fans = clamp((state.fans || 70) + 3, 5, 100);
      summaryText = 'Sürpriz prim açıklamasıyla soyunma odası bayram yerine döndü! Oyuncular haftaya ekstra motivasyonla hazırlanacak.';
      chips.push({ cls: 'success', text: 'Takım Morali +10' });
      chips.push({ cls: 'info', text: 'Toparlanma +4' });
      chips.push({ cls: 'info', text: 'Taraftar +3' });
      chips.push({ cls: 'warning', text: 'Kasa -0.5 M€' });
      if (global.GAME_SFX) global.GAME_SFX.play('cash', 0.9);
      if (global.GAME_SOCIAL) {
        global.GAME_SOCIAL.onCustomEvent(state, 'locker_hype', { CLUB: club.name, OPP: ctx.opp.name, SCORE: ctx.scoreStr }, true);
      }
    } else if (choiceId === 'stay_humble') {
      mDelta = 3;
      state.board = clamp((state.board || 70) + 3, 5, 100);
      if (club.manager) club.manager.trust = clamp((club.manager.trust || 75) + 3, 10, 100);
      summaryText = 'Ciddi ve disiplinli duruşun yönetim kurulundan tam not aldı; takım rehavete kapılmadan hedefe kilitlendi.';
      chips.push({ cls: 'success', text: 'Moral +3' });
      chips.push({ cls: 'accent', text: 'Yönetim +3' });
      chips.push({ cls: 'info', text: 'Hoca Güveni +3' });
    } else if (choiceId === 'support_team') {
      mDelta = 6;
      if (club.manager) club.manager.trust = clamp((club.manager.trust || 75) + 4, 10, 100);
      state.fans = clamp((state.fans || 70) + 1, 5, 100);
      summaryText = 'Zor günde oyuncuların arkasında durman soyunma odasındaki dağılmayı engelledi. Futbolcular gelecek hafta sana borçlarını ödemek istiyor.';
      chips.push({ cls: 'success', text: 'Moral +6' });
      chips.push({ cls: 'info', text: 'Hoca Güveni +4' });
      chips.push({ cls: 'info', text: 'Taraftar +1' });
    } else if (choiceId === 'demand_more') {
      var ok = Math.random() < 0.65;
      if (ok) {
        mDelta = 5;
        state.board = clamp((state.board || 70) + 2, 5, 100);
        summaryText = 'Yüksek standart beklentin oyuncuları kamçıladı; herkes gelecek hafta 3 puan sözü verdi.';
        chips.push({ cls: 'success', text: 'Hırs / Moral +5' });
        chips.push({ cls: 'accent', text: 'Yönetim +2' });
      } else {
        isPositive = false;
        mDelta = -4;
        state.board = clamp((state.board || 70) + 1, 5, 100);
        summaryText = 'Bazı oyuncular zaten ellerinden geleni yaptıklarını düşünerek çıkışına kırıldı.';
        chips.push({ cls: 'danger', text: 'Moral -4' });
        chips.push({ cls: 'accent', text: 'Yönetim +1' });
      }
    } else if (choiceId === 'blast_squad') {
      var shockWin = Math.random() < 0.55;
      state.fans = clamp((state.fans || 70) + 2, 5, 100);
      state.board = clamp((state.board || 70) + 2, 5, 100);
      if (shockWin) {
        mDelta = 6;
        summaryText = 'Sert fırçan takımı kendine getirdi! Soyunma odasında "Haftaya bu lekeyi temizleyeceğiz" yeminleri edildi.';
        chips.push({ cls: 'success', text: 'Uyanış / Moral +6' });
        chips.push({ cls: 'info', text: 'Taraftar +2' });
        chips.push({ cls: 'accent', text: 'Yönetim +2' });
      } else {
        isPositive = false;
        mDelta = -7;
        if (club.manager) club.manager.trust = clamp((club.manager.trust || 75) - 5, 10, 100);
        summaryText = 'Çok sert sözlerin soyunma odasında soğuk rüzgarlar estirdi; kadro içi moral ciddi darbe aldı.';
        chips.push({ cls: 'danger', text: 'Moral -7' });
        chips.push({ cls: 'danger', text: 'Hoca Güveni -5' });
        chips.push({ cls: 'info', text: 'Taraftar +2' });
      }
    } else if (choiceId === 'ref_rant') {
      mDelta = 4;
      state.fans = clamp((state.fans || 70) + 5, 5, 100);
      var fined = Math.random() < 0.65;
      var fineAmt = fined ? r1(0.3 + Math.random() * 0.4) : 0;
      if (fined) {
        club.budget = r1(club.budget - fineAmt);
        state.board = clamp((state.board || 70) - 3, 5, 100);
        if (helpers.addLedger) helpers.addLedger('Disiplin Kurulu (PFDK) Hakem Açıklaması Cezası', -fineAmt);
        summaryText = 'Kameralar önünde hakemi ve VAR\'ı topa tuttun! Sosyal medya ve taraftar arkanda tek yumruk oldu, ancak Disiplin Kurulu ' + fineAmt.toFixed(1) + ' M€ para cezası kesti.';
        chips.push({ cls: 'success', text: 'Taraftar +5' });
        chips.push({ cls: 'success', text: 'Moral +4' });
        chips.push({ cls: 'danger', text: 'PFDK Cezası -' + fineAmt.toFixed(1) + ' M€' });
        chips.push({ cls: 'warning', text: 'Yönetim -3' });
      } else {
        state.board = clamp((state.board || 70) - 1, 5, 100);
        summaryText = 'Sert hakem çıkışın gündemi tamamen değiştirdi! Taraftar desteğin tavan yaptı ve bu kez para cezası almadan sıyrıldın.';
        chips.push({ cls: 'success', text: 'Taraftar +5' });
        chips.push({ cls: 'success', text: 'Moral +4' });
        chips.push({ cls: 'info', text: 'Ceza Çıkmadı!' });
      }
      if (helpers.addNews) {
        helpers.addNews('GÜNDEM', 'Başkan ' + (state.presidentName || 'Başkan') + ', ' + ctx.opp.name + ' maçının hakem yönetimine çok sert tepki gösterdi!');
      }
      if (global.GAME_SOCIAL) {
        global.GAME_SOCIAL.onCustomEvent(state, 'referee_rant', { CLUB: club.name, OPP: ctx.opp.name, SCORE: ctx.scoreStr }, true);
      }
    } else {
      mDelta = -2;
      state.board = clamp((state.board || 70) + 1, 5, 100);
      summaryText = 'Tek kelime etmeden kapıyı kapatıp çıkman oyunculara her şeyden daha net bir mesaj verdi.';
      chips.push({ cls: 'warning', text: 'Moral -2' });
      chips.push({ cls: 'accent', text: 'Yönetim +1' });
    }

    applySquadChanges(state, ctx.allSquadIds, mDelta, sDelta);
    if (Array.isArray(lm.events)) {
      lm.events.push({ label: 'MS', type: isPositive ? 'info' : 'card', text: 'Soyunma odası: ' + summaryText });
    }

    var posLines = [
      'Böyle bir başkanla çalışmak büyük şans, haftaya da kazanacağız!',
      'Soyunma odasında hava harika, herkes birbirine kenetlendi.',
      'Bize olan güveninizi sahada fazlasıyla ödeyeceğiz Başkanım!'
    ];
    var negLines = [
      'Ortam bayağı gerildi, gelecek hafta mutlaka kazanmamız lazım...',
      'Bu atmosferde antrenmanlar zor geçecek gibi duruyor.',
      'Başkan haklı olabilir ama üslup biraz ağırdı...'
    ];

    var resultHtml =
      '<div class="stack">' +
        '<div class="lr-banner ' + (isPositive ? 'success' : 'danger') + '">' +
          '<strong>Maç Sonu Reaksiyonu</strong>' +
          '<p style="font-size:0.86rem;color:#e2e8f0;margin-top:4px;">' + esc(summaryText) + '</p>' +
          renderChips(chips) +
        '</div>' +
        buildReactionsHtml(ctx.keyPlayers, posLines, negLines, isPositive) +
      '</div>';

    helpers.openModal(
      'Soyunma Odası — Sonuç',
      resultHtml,
      '<button class="btn btn-primary" id="lr-pm-close">Tamam</button>'
    );

    if (helpers.updateTopBar) helpers.updateTopBar();
    if (helpers.saveGame) helpers.saveGame();
    if (helpers.onDone) helpers.onDone();

    var closeBtn = document.getElementById('lr-pm-close');
    if (closeBtn) closeBtn.addEventListener('click', helpers.closeModal);
  }

  global.GAME_LOCKER = {
    openHalftimeTalk: openHalftimeTalk,
    openPostMatchTalk: openPostMatchTalk
  };
})(window);