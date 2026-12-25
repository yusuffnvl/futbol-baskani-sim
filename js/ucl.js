/* ==========================================================================
   KULÜP BAŞKANI 26/27 — UEFA ŞAMPİYONLAR LİGİ (36 TAKIMLI YENİ FORMAT)
   ========================================================================== */
(function (global) {
  'use strict';

  var PRIZES = {
    participation: 18.6,
    win: 2.1,
    draw: 0.7,
    playoff: 1.0,
    r16: 11.0,
    qf: 12.5,
    sf: 15.0,
    final: 18.5,
    champion: 6.5
  };

  function r1(v) {
    return Math.round((Number(v) || 0) * 10) / 10;
  }

  function shuffle(arr) {
    var copy = arr.slice();
    for (var i = copy.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  // Lig haftalarına göre UCL takvim haritası oluştur (34 veya 38 haftalık sezonlara tam uyumlu)
  function buildUclSchedule(totalWeeks) {
    var tw = Math.max(17, totalWeeks || 34);
    var weeks;
    if (tw >= 34) {
      weeks = [3, 6, 9, 12, 15, 18, 21, 24, 26, 27, 28, 29, 30, 31, 32, 33, 34];
    } else {
      // Daha kısa liglerde orantılı dağıtım (17 maç günü)
      weeks = [];
      for (var i = 0; i < 17; i++) {
        weeks.push(Math.max(1, Math.min(tw, Math.round(1 + (i * (tw - 1)) / 16))));
      }
      // Çakışan hafta olursa düzelt
      for (var k = 1; k < weeks.length; k++) {
        if (weeks[k] <= weeks[k - 1]) weeks[k] = Math.min(tw, weeks[k - 1] + 1);
      }
    }

    return [
      { week: weeks[0],  stage: 'league',  roundIndex: 0, leg: 1, label: 'Lig Aşaması • 1. Maç' },
      { week: weeks[1],  stage: 'league',  roundIndex: 1, leg: 1, label: 'Lig Aşaması • 2. Maç' },
      { week: weeks[2],  stage: 'league',  roundIndex: 2, leg: 1, label: 'Lig Aşaması • 3. Maç' },
      { week: weeks[3],  stage: 'league',  roundIndex: 3, leg: 1, label: 'Lig Aşaması • 4. Maç' },
      { week: weeks[4],  stage: 'league',  roundIndex: 4, leg: 1, label: 'Lig Aşaması • 5. Maç' },
      { week: weeks[5],  stage: 'league',  roundIndex: 5, leg: 1, label: 'Lig Aşaması • 6. Maç' },
      { week: weeks[6],  stage: 'league',  roundIndex: 6, leg: 1, label: 'Lig Aşaması • 7. Maç' },
      { week: weeks[7],  stage: 'league',  roundIndex: 7, leg: 1, label: 'Lig Aşaması • 8. Maç' },
      { week: weeks[8],  stage: 'playoff', roundIndex: 0, leg: 1, label: 'Son 16 Play-Off • 1. Maç' },
      { week: weeks[9],  stage: 'playoff', roundIndex: 1, leg: 2, label: 'Son 16 Play-Off • Rövanş' },
      { week: weeks[10], stage: 'r16',     roundIndex: 0, leg: 1, label: 'Son 16 Turu • 1. Maç' },
      { week: weeks[11], stage: 'r16',     roundIndex: 1, leg: 2, label: 'Son 16 Turu • Rövanş' },
      { week: weeks[12], stage: 'qf',      roundIndex: 0, leg: 1, label: 'Çeyrek Final • 1. Maç' },
      { week: weeks[13], stage: 'qf',      roundIndex: 1, leg: 2, label: 'Çeyrek Final • Rövanş' },
      { week: weeks[14], stage: 'sf',      roundIndex: 0, leg: 1, label: 'Yarı Final • 1. Maç' },
      { week: weeks[15], stage: 'sf',      roundIndex: 1, leg: 2, label: 'Yarı Final • Rövanş' },
      { week: weeks[16], stage: 'final',   roundIndex: 0, leg: 1, label: 'UEFA Şampiyonlar Ligi FİNALİ' }
    ];
  }

  // 36 katılımcı kulübü seç (1. Sezon: liglerin zirve takımları; 2.+ Sezon: önceki sezon sıralaması)
  function selectParticipants(db, userClubId, qualifiedIds) {
    var AI = global.GAME_AI;
    var allClubs = Object.keys(db.clubs).map(function (id) { return db.clubs[id]; });
    var targetSize = Math.min(36, allClubs.length - (allClubs.length % 2));
    if (targetSize < 16) return allClubs.slice(0, targetSize).map(function (c) { return c.id; });

    var chosen = [];
    var chosenSet = {};

    function addClub(cid) {
      if (!cid || chosenSet[cid] || !db.clubs[cid] || chosen.length >= targetSize) return;
      chosenSet[cid] = true;
      chosen.push(cid);
    }

    if (Array.isArray(qualifiedIds) && qualifiedIds.length >= 16) {
      qualifiedIds.forEach(addClub);
    } else {
      // 1. Sezon katılımcı dağılımı: 5 büyük ligden 6'şar (30) + Süper Lig'den 4 (GS, FB, BJK, TS) + en güçlü 2 kulüp = 36
      var quotas = {
        premier_league: 6,
        la_liga: 6,
        serie_a: 6,
        bundesliga: 6,
        ligue_1: 6,
        super_lig: 4
      };

      db.leagues.forEach(function (lg) {
        var q = quotas[lg.id] || 4;
        var list = allClubs
          .filter(function (c) { return c.leagueId === lg.id; })
          .sort(function (a, b) {
            var rA = a.targetRank || 10;
            var rB = b.targetRank || 10;
            if (rA !== rB) return rA - rB;
            return AI.getClubStrength(b, db.players).overall - AI.getClubStrength(a, db.players).overall;
          });
        list.slice(0, q).forEach(function (c) { addClub(c.id); });
      });

      // Kullanıcının özel kulübü Şampiyonluk Adayı ise (targetRank === 1) mutlaka dahil et
      var uClub = db.clubs[userClubId];
      if (uClub && uClub.isCustom && uClub.targetRank <= 2 && !chosenSet[userClubId]) {
        if (chosen.length >= targetSize) {
          var dropped = chosen.pop();
          delete chosenSet[dropped];
        }
        addClub(userClubId);
      }
    }

    // Eksik slot varsa tüm liglerdeki en güçlü kalan kulüplerle tamamla
    if (chosen.length < targetSize) {
      allClubs
        .slice()
        .sort(function (a, b) {
          return AI.getClubStrength(b, db.players).overall - AI.getClubStrength(a, db.players).overall;
        })
        .forEach(function (c) { addClub(c.id); });
    }

    return chosen;
  }

  // Sezon bitiminde yeni sezonun 36 UCL katılımcısını lig puan durumuna göre belirle
  function selectQualifiedClubsForNextSeason(db) {
    var AI = global.GAME_AI;
    var chosen = [];
    var chosenSet = {};
    var targetSize = Math.min(36, Object.keys(db.clubs).length - (Object.keys(db.clubs).length % 2));

    function addClub(cid) {
      if (!cid || chosenSet[cid] || !db.clubs[cid] || chosen.length >= targetSize) return;
      chosenSet[cid] = true;
      chosen.push(cid);
    }

    // 1. Önce her ligin ilk 4'ü doğrudan UCL bileti alır (6 x 4 = 24)
    db.leagues.forEach(function (lg) {
      var st = AI.getLeagueStandings(db.clubs, lg.id);
      st.slice(0, 4).forEach(function (c) { addClub(c.id); });
    });

    // 2. 5 büyük ligin 5. ve 6. sırasındaki takımlar (5 x 2 = 10 -> 34)
    var bigFive = ['premier_league', 'la_liga', 'serie_a', 'bundesliga', 'ligue_1'];
    bigFive.forEach(function (lid) {
      var st = AI.getLeagueStandings(db.clubs, lid);
      st.slice(4, 6).forEach(function (c) { addClub(c.id); });
    });

    // 3. Kalan kontenjanı en yüksek puanlı/güçlü kulüplerle tamamla
    var rest = Object.keys(db.clubs)
      .map(function (id) { return db.clubs[id]; })
      .filter(function (c) { return !chosenSet[c.id]; })
      .sort(function (a, b) {
        if ((b.stats.pts || 0) !== (a.stats.pts || 0)) return (b.stats.pts || 0) - (a.stats.pts || 0);
        return AI.getClubStrength(b, db.players).overall - AI.getClubStrength(a, db.players).overall;
      });
    rest.forEach(function (c) { addClub(c.id); });

    return chosen;
  }

  // 36 takımlı Lig Aşaması için 8 turluk (4 iç / 4 dış, çakışmasız) fikstür üret
  function generateLeaguePhaseRounds(participantIds, db) {
    var AI = global.GAME_AI;
    // Güce göre 4 torbaya böl ve torbaları harmanla ki her takım her seviyeden rakiple oynasın
    var sorted = participantIds.slice().sort(function (a, b) {
      return AI.getClubStrength(db.clubs[b], db.players).overall - AI.getClubStrength(db.clubs[a], db.players).overall;
    });
    var potSize = Math.ceil(sorted.length / 4);
    var pots = [
      shuffle(sorted.slice(0, potSize)),
      shuffle(sorted.slice(potSize, potSize * 2)),
      shuffle(sorted.slice(potSize * 2, potSize * 3)),
      shuffle(sorted.slice(potSize * 3))
    ];
    var interleaved = [];
    for (var p = 0; p < potSize; p++) {
      for (var k = 0; k < 4; k++) {
        if (pots[k][p]) interleaved.push(pots[k][p]);
      }
    }

    var n = interleaved.length;
    var rotating = interleaved.slice();
    var numRounds = Math.min(8, n - 1);
    var rounds = [];

    for (var r = 0; r < numRounds; r++) {
      var matches = [];
      for (var i = 0; i < n / 2; i++) {
        var t1 = rotating[i];
        var t2 = rotating[n - 1 - i];
        var flip = (r % 2 === 1) ? (i % 2 === 0) : (i % 2 === 1);
        var homeId = flip ? t2 : t1;
        var awayId = flip ? t1 : t2;
        matches.push({
          id: 'ucl_lp_r' + (r + 1) + '_' + (i + 1),
          stage: 'league',
          roundIndex: r,
          leg: 1,
          label: 'Lig Aşaması • ' + (r + 1) + '. Maç',
          tieId: null,
          homeId: homeId,
          awayId: awayId,
          played: false,
          homeGoals: 0,
          awayGoals: 0,
          penHome: null,
          penAway: null,
          winnerId: null,
          scorersHome: [],
          scorersAway: []
        });
      }
      rounds.push(matches);
      var last = rotating.pop();
      rotating.splice(1, 0, last);
    }

    return rounds;
  }

  // Yeni sezon UCL nesnesi oluştur
  function createSeasonUcl(state, qualifiedIds) {
    var db = state.db;
    var participants = selectParticipants(db, state.userClubId, qualifiedIds);
    var table = {};
    participants.forEach(function (cid) {
      table[cid] = { clubId: cid, played: 0, won: 0, drawn: 0, lost: 0, gf: 0, ga: 0, pts: 0 };
    });

    // Oyuncuların sezonluk UCL gol/asist istatistiklerini sıfırla
    Object.keys(db.players).forEach(function (pid) {
      db.players[pid].uclGoals = 0;
      db.players[pid].uclAssists = 0;
    });

    var ucl = {
      season: state.season,
      participants: participants,
      schedule: buildUclSchedule(state.totalWeeks),
      table: table,
      leagueRounds: generateLeaguePhaseRounds(participants, db),
      knockouts: {
        playoff: null, // [leg1Matches, leg2Matches]
        r16: null,
        qf: null,
        sf: null,
        final: null    // [singleMatchArr]
      },
      championId: null,
      runnerUpId: null,
      phase: 'league',
      participationPaid: true
    };

    var userQualified = participants.indexOf(state.userClubId) !== -1;
    return {
      ucl: ucl,
      userQualified: userQualified,
      participationBonus: userQualified ? PRIZES.participation : 0
    };
  }

  // 36 takımlı Lig Aşaması puan durumu
  function getStandings(ucl, clubsMap) {
    if (!ucl || !ucl.table) return [];
    return Object.keys(ucl.table).map(function (cid) {
      return {
        club: clubsMap[cid],
        stats: ucl.table[cid]
      };
    }).filter(function (row) {
      return !!row.club;
    }).sort(function (a, b) {
      if (b.stats.pts !== a.stats.pts) return b.stats.pts - a.stats.pts;
      var gdA = a.stats.gf - a.stats.ga;
      var gdB = b.stats.gf - b.stats.ga;
      if (gdB !== gdA) return gdB - gdA;
      if (b.stats.gf !== a.stats.gf) return b.stats.gf - a.stats.gf;
      return a.club.name.localeCompare(b.club.name, 'tr');
    });
  }

  function getRoundForWeek(ucl, week) {
    if (!ucl || !ucl.schedule) return null;
    return ucl.schedule.find(function (s) { return s.week === week; }) || null;
  }

  function makeTwoLegTie(stage, tieIdx, firstHomeId, secondHomeId, label1, label2) {
    var tieId = 'ucl_' + stage + '_t' + (tieIdx + 1);
    var leg1 = {
      id: tieId + '_l1',
      stage: stage,
      roundIndex: 0,
      leg: 1,
      label: label1,
      tieId: tieId,
      homeId: firstHomeId,
      awayId: secondHomeId,
      played: false,
      homeGoals: 0,
      awayGoals: 0,
      penHome: null,
      penAway: null,
      winnerId: null,
      scorersHome: [],
      scorersAway: []
    };
    var leg2 = {
      id: tieId + '_l2',
      stage: stage,
      roundIndex: 1,
      leg: 2,
      label: label2,
      tieId: tieId,
      homeId: secondHomeId,
      awayId: firstHomeId,
      played: false,
      homeGoals: 0,
      awayGoals: 0,
      penHome: null,
      penAway: null,
      winnerId: null,
      scorersHome: [],
      scorersAway: []
    };
    return [leg1, leg2];
  }

  function getStageWinners(ucl, stage) {
    var ko = ucl.knockouts[stage];
    if (!ko) return [];
    var decidingLeg = stage === 'final' ? ko[0] : ko[1];
    if (!decidingLeg) return [];
    return decidingLeg.map(function (m) { return m.winnerId || m.homeId; });
  }

  // Eleme turlarını sırası geldikçe dinamik olarak oluştur
  function ensureStageGenerated(ucl, stage, clubsMap) {
    if (!ucl || stage === 'league') return;
    if (ucl.knockouts[stage]) return;

    var standings = getStandings(ucl, clubsMap);
    var leg1List = [];
    var leg2List = [];

    if (stage === 'playoff') {
      // 9-16 seribaşı (rövanş kendi sahasında) vs 17-24
      var seeded = standings.slice(8, 16).map(function (r) { return r.club.id; });
      var unseeded = shuffle(standings.slice(16, 24).map(function (r) { return r.club.id; }));
      var count = Math.min(seeded.length, unseeded.length);
      for (var i = 0; i < count; i++) {
        var pair = makeTwoLegTie('playoff', i, unseeded[i], seeded[i], 'Son 16 Play-Off • 1. Maç', 'Son 16 Play-Off • Rövanş');
        leg1List.push(pair[0]);
        leg2List.push(pair[1]);
      }
      ucl.knockouts.playoff = [leg1List, leg2List];
      ucl.phase = 'playoff';
      return;
    }

    if (stage === 'r16') {
      ensureStageGenerated(ucl, 'playoff', clubsMap);
      var top8 = standings.slice(0, 8).map(function (r) { return r.club.id; });
      var poWinners = shuffle(getStageWinners(ucl, 'playoff'));
      var rCount = Math.min(top8.length, poWinners.length);
      for (var j = 0; j < rCount; j++) {
        var pairR = makeTwoLegTie('r16', j, poWinners[j], top8[j], 'Son 16 Turu • 1. Maç', 'Son 16 Turu • Rövanş');
        leg1List.push(pairR[0]);
        leg2List.push(pairR[1]);
      }
      ucl.knockouts.r16 = [leg1List, leg2List];
      ucl.phase = 'r16';
      return;
    }

    if (stage === 'qf') {
      ensureStageGenerated(ucl, 'r16', clubsMap);
      var r16W = shuffle(getStageWinners(ucl, 'r16'));
      for (var q = 0; q + 1 < r16W.length; q += 2) {
        var pairQ = makeTwoLegTie('qf', q / 2, r16W[q], r16W[q + 1], 'Çeyrek Final • 1. Maç', 'Çeyrek Final • Rövanş');
        leg1List.push(pairQ[0]);
        leg2List.push(pairQ[1]);
      }
      ucl.knockouts.qf = [leg1List, leg2List];
      ucl.phase = 'qf';
      return;
    }

    if (stage === 'sf') {
      ensureStageGenerated(ucl, 'qf', clubsMap);
      var qfW = getStageWinners(ucl, 'qf');
      for (var s = 0; s + 1 < qfW.length; s += 2) {
        var pairS = makeTwoLegTie('sf', s / 2, qfW[s], qfW[s + 1], 'Yarı Final • 1. Maç', 'Yarı Final • Rövanş');
        leg1List.push(pairS[0]);
        leg2List.push(pairS[1]);
      }
      ucl.knockouts.sf = [leg1List, leg2List];
      ucl.phase = 'sf';
      return;
    }

    if (stage === 'final') {
      ensureStageGenerated(ucl, 'sf', clubsMap);
      var sfW = getStageWinners(ucl, 'sf');
      if (sfW.length >= 2) {
        ucl.knockouts.final = [[{
          id: 'ucl_final_1',
          stage: 'final',
          roundIndex: 0,
          leg: 1,
          label: 'UEFA Şampiyonlar Ligi FİNALİ',
          tieId: 'ucl_final_t1',
          homeId: sfW[0],
          awayId: sfW[1],
          played: false,
          homeGoals: 0,
          awayGoals: 0,
          penHome: null,
          penAway: null,
          winnerId: null,
          scorersHome: [],
          scorersAway: []
        }]];
        ucl.phase = 'final';
      }
    }
  }

  function getMatchesForWeek(ucl, week, clubsMap) {
    var info = getRoundForWeek(ucl, week);
    if (!info) return [];
    if (info.stage === 'league') {
      return ucl.leagueRounds[info.roundIndex] || [];
    }
    ensureStageGenerated(ucl, info.stage, clubsMap);
    var stageArr = ucl.knockouts[info.stage];
    if (!stageArr) return [];
    return stageArr[info.roundIndex] || [];
  }

  function getUserUclMatchForWeek(state, week) {
    if (!state || !state.ucl) return null;
    var list = getMatchesForWeek(state.ucl, week, state.db.clubs);
    return list.find(function (m) {
      return m.homeId === state.userClubId || m.awayId === state.userClubId;
    }) || null;
  }

  function findFirstLeg(ucl, match) {
    if (!match || !match.tieId || match.leg !== 2) return null;
    var stageArr = ucl.knockouts[match.stage];
    if (!stageArr || !stageArr[0]) return null;
    return stageArr[0].find(function (m) { return m.tieId === match.tieId; }) || null;
  }

  // Rövanş maçı için toplam skor hesabı (homeId = rövanş ev sahibi)
  function getTieAggregate(ucl, match) {
    if (!match || match.stage === 'league' || match.stage === 'final') return null;
    var leg1 = match.leg === 2 ? findFirstLeg(ucl, match) : match;
    if (!leg1) return null;
    if (match.leg === 1) {
      return {
        homeAgg: match.homeGoals || 0,
        awayAgg: match.awayGoals || 0,
        leg1ScoreText: null
      };
    }
    // 1. maçta match.awayId ev sahibiydi, match.homeId deplasmandaydı
    var homeFromLeg1 = leg1.played ? (leg1.awayGoals || 0) : 0;
    var awayFromLeg1 = leg1.played ? (leg1.homeGoals || 0) : 0;
    return {
      homeAgg: homeFromLeg1 + (match.homeGoals || 0),
      awayAgg: awayFromLeg1 + (match.awayGoals || 0),
      homeFromLeg1: homeFromLeg1,
      awayFromLeg1: awayFromLeg1,
      leg1ScoreText: 'İlk Maç: ' + leg1.homeGoals + ' - ' + leg1.awayGoals
    };
  }

  // Penaltı atışları simülasyonu (eşitlik bozma)
  function runPenaltyShootout() {
    var h = 0, a = 0;
    for (var i = 0; i < 5; i++) {
      if (Math.random() < 0.76) h++;
      if (Math.random() < 0.76) a++;
      var rem = 4 - i;
      if (h - a > rem || a - h > rem) return { home: h, away: a };
    }
    while (h === a) {
      var hs = Math.random() < 0.74;
      var as = Math.random() < 0.74;
      if (hs) h++;
      if (as) a++;
    }
    return { home: h, away: a };
  }

  // UCL maçını sonuçlandır (lig puan durumunu bozmadan UCL tablosunu, eleme ağacını ve ödülleri günceller)
  function finalizeUclMatch(liveMatch, state, uclFix) {
    if (!liveMatch || liveMatch.appliedToLeague) return { prizeEarned: 0, prizeReason: null };
    liveMatch.appliedToLeague = true;

    var db = state.db;
    var ucl = state.ucl;
    var homeClub = db.clubs[liveMatch.homeId];
    var awayClub = db.clubs[liveMatch.awayId];
    var playersMap = db.players;

    uclFix.played = true;
    uclFix.homeGoals = liveMatch.homeGoals;
    uclFix.awayGoals = liveMatch.awayGoals;
    uclFix.scorersHome = liveMatch.scorersHome.slice();
    uclFix.scorersAway = liveMatch.scorersAway.slice();

    // Oyuncu UCL gol/asist istatistikleri
    Object.keys(liveMatch.playerStats || {}).forEach(function (pid) {
      var p = playersMap[pid];
      var st = liveMatch.playerStats[pid];
      if (!p || !st) return;
      p.uclGoals = (p.uclGoals || 0) + st.goals;
      p.uclAssists = (p.uclAssists || 0) + st.assists;
    });

    // Kondisyon ve moral etkisi (hafta içi Avrupa maçı yorgunluğu)
    function applyWear(club, pitchIds, won, lost) {
      var trainLvl = club.facilities ? (club.facilities.training || 1) : 1;
      var drain = Math.max(5, 11 - trainLvl);
      pitchIds.forEach(function (pid) {
        var p = playersMap[pid];
        if (!p) return;
        p.stamina = Math.max(40, (p.stamina || 90) - (drain + Math.floor(Math.random() * 4)));
        if (won) p.morale = Math.min(99, (p.morale || 75) + 4);
        else if (lost) p.morale = Math.max(35, (p.morale || 75) - 3);
      });
    }
    applyWear(homeClub, liveMatch.homePitchIds, liveMatch.homeGoals > liveMatch.awayGoals, liveMatch.homeGoals < liveMatch.awayGoals);
    applyWear(awayClub, liveMatch.awayPitchIds, liveMatch.awayGoals > liveMatch.homeGoals, liveMatch.awayGoals < liveMatch.homeGoals);

    var userInMatch = (uclFix.homeId === state.userClubId || uclFix.awayId === state.userClubId);
    var userIsHome = (uclFix.homeId === state.userClubId);
    var prizeEarned = 0;
    var prizeReason = null;
    var userAdvanced = null;

    if (uclFix.stage === 'league') {
      var th = ucl.table[uclFix.homeId];
      var ta = ucl.table[uclFix.awayId];
      if (th && ta) {
        th.played++; ta.played++;
        th.gf += uclFix.homeGoals; th.ga += uclFix.awayGoals;
        ta.gf += uclFix.awayGoals; ta.ga += uclFix.homeGoals;
        if (uclFix.homeGoals > uclFix.awayGoals) {
          th.won++; th.pts += 3; ta.lost++;
        } else if (uclFix.homeGoals < uclFix.awayGoals) {
          ta.won++; ta.pts += 3; th.lost++;
        } else {
          th.drawn++; ta.drawn++; th.pts += 1; ta.pts += 1;
        }
      }

      if (userInMatch) {
        var ug = userIsHome ? uclFix.homeGoals : uclFix.awayGoals;
        var og = userIsHome ? uclFix.awayGoals : uclFix.homeGoals;
        if (ug > og) {
          prizeEarned = PRIZES.win;
          prizeReason = 'UCL Galibiyet Primi';
        } else if (ug === og) {
          prizeEarned = PRIZES.draw;
          prizeReason = 'UCL Beraberlik Primi';
        }
      }
    } else if (uclFix.stage === 'final' || uclFix.leg === 2) {
      var winnerId = null;
      var loserId = null;

      if (uclFix.stage === 'final') {
        if (uclFix.homeGoals > uclFix.awayGoals) {
          winnerId = uclFix.homeId; loserId = uclFix.awayId;
        } else if (uclFix.awayGoals > uclFix.homeGoals) {
          winnerId = uclFix.awayId; loserId = uclFix.homeId;
        } else {
          var penF = runPenaltyShootout();
          uclFix.penHome = penF.home;
          uclFix.penAway = penF.away;
          liveMatch.penHome = penF.home;
          liveMatch.penAway = penF.away;
          winnerId = penF.home > penF.away ? uclFix.homeId : uclFix.awayId;
          loserId = winnerId === uclFix.homeId ? uclFix.awayId : uclFix.homeId;
          liveMatch.events.push({
            min: liveMatch.maxMinute,
            label: 'PEN',
            type: 'goal',
            side: 'neutral',
            text: 'PENALTILAR! ' + homeClub.name + ' ' + penF.home + ' - ' + penF.away + ' ' + awayClub.name + ' • Kupayı kazanan: ' + db.clubs[winnerId].name + '!'
          });
        }
        uclFix.winnerId = winnerId;
        ucl.championId = winnerId;
        ucl.runnerUpId = loserId;
        ucl.phase = 'finished';

        if (userInMatch) {
          userAdvanced = (winnerId === state.userClubId);
          if (userAdvanced) {
            prizeEarned = PRIZES.champion;
            prizeReason = 'UEFA Şampiyonlar Ligi ŞAMPİYONLUK Ödülü';
          }
        }
      } else {
        // 2. Maç (Rövanş) toplam skor kontrolü
        var agg = getTieAggregate(ucl, uclFix);
        if (agg.homeAgg > agg.awayAgg) {
          winnerId = uclFix.homeId;
        } else if (agg.awayAgg > agg.homeAgg) {
          winnerId = uclFix.awayId;
        } else {
          var pen = runPenaltyShootout();
          uclFix.penHome = pen.home;
          uclFix.penAway = pen.away;
          liveMatch.penHome = pen.home;
          liveMatch.penAway = pen.away;
          winnerId = pen.home > pen.away ? uclFix.homeId : uclFix.awayId;
          liveMatch.events.push({
            min: liveMatch.maxMinute,
            label: 'PEN',
            type: 'goal',
            side: 'neutral',
            text: 'TOPLAM SKOR EŞİT — PENALTILAR! ' + homeClub.name + ' ' + pen.home + ' - ' + pen.away + ' ' + awayClub.name + ' • Tur atlayan: ' + db.clubs[winnerId].name + '!'
          });
        }
        uclFix.winnerId = winnerId;

        if (userInMatch) {
          userAdvanced = (winnerId === state.userClubId);
          if (userAdvanced) {
            var nextPrizeMap = {
              playoff: { amt: PRIZES.r16,   txt: 'UCL Son 16 Turu Ödülü' },
              r16:     { amt: PRIZES.qf,    txt: 'UCL Çeyrek Final Ödülü' },
              qf:      { amt: PRIZES.sf,    txt: 'UCL Yarı Final Ödülü' },
              sf:      { amt: PRIZES.final, txt: 'UCL Finalist Ödülü' }
            };
            var np = nextPrizeMap[uclFix.stage];
            if (np) {
              prizeEarned = np.amt;
              prizeReason = np.txt;
            }
          }
        }
      }
    }

    return {
      prizeEarned: r1(prizeEarned),
      prizeReason: prizeReason,
      userAdvanced: userAdvanced,
      winnerId: uclFix.winnerId
    };
  }

  // Haftanın diğer tüm UCL maçlarını arka planda simüle et
  function simulateWeekUclBackground(state, week, excludeFixId) {
    if (!state || !state.ucl) return [];
    var AI = global.GAME_AI;
    var matches = getMatchesForWeek(state.ucl, week, state.db.clubs);
    var results = [];

    matches.forEach(function (fix) {
      if (fix.played || fix.id === excludeFixId) return;
      var h = state.db.clubs[fix.homeId];
      var a = state.db.clubs[fix.awayId];
      if (!h || !a) return;
      var lm = AI.createLiveMatch(state, fix, h, a);
      AI.fastFinishLiveMatch(lm, state);
      finalizeUclMatch(lm, state, fix);
      results.push({
        label: fix.label,
        homeName: h.name,
        awayName: a.name,
        homeGoals: fix.homeGoals,
        awayGoals: fix.awayGoals,
        penHome: fix.penHome,
        penAway: fix.penAway
      });
    });

    // Lig Aşaması 8. maç bittiyse ilk 8'e giren kullanıcıya Son 16 ödülünü, 9-24'e Play-Off ödülünü ver
    var info = getRoundForWeek(state.ucl, week);
    if (info && info.stage === 'league' && info.roundIndex === 7 && !state.ucl.leagueBonusesPaid) {
      state.ucl.leagueBonusesPaid = true;
      var st = getStandings(state.ucl, state.db.clubs);
      var uRank = st.findIndex(function (r) { return r.club.id === state.userClubId; }) + 1;
      if (uRank >= 1 && uRank <= 8) {
        state.ucl.pendingEndOfLeagueBonus = { amount: PRIZES.r16, reason: 'UCL Lig Aşaması İlk 8 (Son 16 Bileti)' };
      } else if (uRank >= 9 && uRank <= 24) {
        state.ucl.pendingEndOfLeagueBonus = { amount: PRIZES.playoff, reason: 'UCL Play-Off Turu Katılım Ödülü' };
      }
    }

    return results;
  }

  function getTopScorers(playersMap, clubsMap, limit) {
    return Object.keys(playersMap)
      .map(function (pid) { return playersMap[pid]; })
      .filter(function (p) { return p && p.clubId && clubsMap[p.clubId] && (p.uclGoals || 0) > 0; })
      .sort(function (a, b) {
        return (b.uclGoals || 0) - (a.uclGoals || 0) || (b.uclAssists || 0) - (a.uclAssists || 0) || b.ovr - a.ovr;
      })
      .slice(0, limit || 12);
  }

  function getTopAssists(playersMap, clubsMap, limit) {
    return Object.keys(playersMap)
      .map(function (pid) { return playersMap[pid]; })
      .filter(function (p) { return p && p.clubId && clubsMap[p.clubId] && (p.uclAssists || 0) > 0; })
      .sort(function (a, b) {
        return (b.uclAssists || 0) - (a.uclAssists || 0) || (b.uclGoals || 0) - (a.uclGoals || 0) || b.ovr - a.ovr;
      })
      .slice(0, limit || 12);
  }

  global.GAME_UCL = {
    PRIZES: PRIZES,
    createSeasonUcl: createSeasonUcl,
    selectQualifiedClubsForNextSeason: selectQualifiedClubsForNextSeason,
    getStandings: getStandings,
    getRoundForWeek: getRoundForWeek,
    ensureStageGenerated: ensureStageGenerated,
    getMatchesForWeek: getMatchesForWeek,
    getUserUclMatchForWeek: getUserUclMatchForWeek,
    getTieAggregate: getTieAggregate,
    finalizeUclMatch: finalizeUclMatch,
    simulateWeekUclBackground: simulateWeekUclBackground,
    getTopScorers: getTopScorers,
    getTopAssists: getTopAssists
  };
})(window);