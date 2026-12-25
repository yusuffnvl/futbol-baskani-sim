/* ==========================================================================
   KULÜP BAŞKANI 26/27 — YZ TRANSFER MOTORU, TAKAS, MADDELER & ZENGİN MAÇ MOTORU
   ========================================================================== */
(function (global) {
  'use strict';

  var uidCounter = 1;
  function makeUid(prefix) {
    return (prefix || 'id') + '_' + Date.now().toString(36) + '_' + (uidCounter++);
  }

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function round1(val) {
    return Math.round(val * 10) / 10;
  }

  function round2(val) {
    return Math.round(val * 100) / 100;
  }

  function pickRandom(arr) {
    if (!arr || arr.length === 0) return null;
    return arr[Math.floor(Math.random() * arr.length)];
  }

  // Oyuncunun mevki uyumu (1.0 tam, 0.80-0.94 yakın, daha düşük uyumsuz)
  function getPositionCompatibility(playerPos, slotPos) {
    var compatMap = global.GAME_DATA.POSITION_COMPAT;
    if (!playerPos || !slotPos) return 0.78;
    if (playerPos === slotPos) return 1.0;

    if (playerPos === 'KL' || slotPos === 'KL') {
      return 0.58;
    }

    var row = compatMap[playerPos];
    if (row && typeof row[slotPos] === 'number') {
      return row[slotPos];
    }

    var grp = global.GAME_DATA.POSITION_GROUP;
    if (grp[playerPos] && grp[playerPos] === grp[slotPos]) {
      return 0.82;
    }
    return 0.72;
  }

  // Mevki, kondisyon, moral ve sakatlık dikkate alınarak efektif OVR hesapla
  function getEffectiveOvr(player, slotPos, considerCondition) {
    if (!player) return 0;
    var ovr = player.ovr;

    if (slotPos) {
      var compat = getPositionCompatibility(player.pos, slotPos);
      if (compat < 1.0) {
        ovr = Math.round(ovr * compat);
      }
    }

    if (considerCondition !== false) {
      var stamina = typeof player.stamina === 'number' ? player.stamina : 90;
      if (stamina < 75) {
        var stamPenalty = Math.round((75 - stamina) * 0.22);
        ovr -= Math.min(12, stamPenalty);
      }
      var morale = typeof player.morale === 'number' ? player.morale : 75;
      if (morale >= 88) ovr += 1;
      else if (morale <= 45) ovr -= 2;
      else if (morale <= 60) ovr -= 1;

      if (player.injuredWeeks && player.injuredWeeks > 0) {
        ovr = Math.max(40, ovr - 18);
      }
    }

    return Math.max(35, Math.min(99, ovr));
  }

  function getSlotInfo(club, slotIndex, playersMap) {
    var formationSlots = global.GAME_DATA.FORMATIONS[club.formation] || global.GAME_DATA.FORMATIONS['4-2-3-1'];
    var slot = formationSlots[slotIndex];
    var pid = club.lineup ? club.lineup[slotIndex] : null;
    var player = pid ? playersMap[pid] : null;
    if (!slot || !player) {
      return { slot: slot || null, player: null, compat: 0, isOutOfPos: false, effectiveOvr: 0 };
    }
    var compat = getPositionCompatibility(player.pos, slot.pos);
    return {
      slot: slot,
      player: player,
      compat: compat,
      isOutOfPos: compat < 0.90,
      isMinorOutOfPos: compat >= 0.90 && compat < 1.0,
      effectiveOvr: getEffectiveOvr(player, slot.pos, true)
    };
  }

  function recalcClubWageBill(club, playersMap) {
    var playerSum = 0;
    (club.roster || []).forEach(function (pid) {
      var p = playersMap[pid];
      if (p) playerSum += (p.wage || 0);
    });
    var managerWage = club.manager ? (club.manager.wage || 0) : 0;
    club.annualWageBill = round1(playerSum + managerWage);
    return club.annualWageBill;
  }

  function autoPickLineup(club, playersMap) {
    var formationSlots = global.GAME_DATA.FORMATIONS[club.formation] || global.GAME_DATA.FORMATIONS['4-2-3-1'];
    var availableIds = (club.roster || []).filter(function (pid) { return !!playersMap[pid]; });
    var chosen = new Array(formationSlots.length);
    var used = {};

    var slotOrder = formationSlots.map(function (s, idx) {
      return { idx: idx, pos: s.pos, priority: s.pos === 'KL' ? 0 : 1 };
    }).sort(function (a, b) {
      return a.priority - b.priority || a.idx - b.idx;
    });

    slotOrder.forEach(function (entry) {
      var bestId = null;
      var bestScore = -999;

      availableIds.forEach(function (pid) {
        if (used[pid]) return;
        var p = playersMap[pid];
        var score = getEffectiveOvr(p, entry.pos, true);
        if (p.pos === entry.pos) score += 2.2;
        if (p.injuredWeeks && p.injuredWeeks > 0) score -= 25;
        if (entry.pos === 'KL' && p.pos !== 'KL') score -= 35;
        if (entry.pos !== 'KL' && p.pos === 'KL') score -= 40;
        if (score > bestScore) {
          bestScore = score;
          bestId = pid;
        }
      });

      if (bestId) {
        chosen[entry.idx] = bestId;
        used[bestId] = true;
      }
    });

    for (var i = 0; i < chosen.length; i++) {
      if (!chosen[i]) {
        for (var j = 0; j < availableIds.length; j++) {
          if (!used[availableIds[j]]) {
            chosen[i] = availableIds[j];
            used[availableIds[j]] = true;
            break;
          }
        }
      }
    }

    club.lineup = chosen.filter(Boolean);
    return club.lineup;
  }

  function ensureValidLineup(club, playersMap, forceAuto) {
    var formationSlots = global.GAME_DATA.FORMATIONS[club.formation] || global.GAME_DATA.FORMATIONS['4-2-3-1'];
    if (forceAuto || !club.lineup || club.lineup.length !== formationSlots.length) {
      return autoPickLineup(club, playersMap);
    }

    var rosterSet = {};
    (club.roster || []).forEach(function (pid) { rosterSet[pid] = true; });
    var used = {};
    var needsFill = [];

    for (var i = 0; i < formationSlots.length; i++) {
      var pid = club.lineup[i];
      if (!pid || !rosterSet[pid] || !playersMap[pid] || used[pid]) {
        club.lineup[i] = null;
        needsFill.push(i);
      } else {
        used[pid] = true;
      }
    }

    needsFill.forEach(function (slotIdx) {
      var slotPos = formationSlots[slotIdx].pos;
      var bestId = null;
      var bestScore = -999;
      (club.roster || []).forEach(function (pid) {
        if (used[pid] || !playersMap[pid]) return;
        var p = playersMap[pid];
        var sc = getEffectiveOvr(p, slotPos, true) + (p.pos === slotPos ? 2 : 0);
        if (p.injuredWeeks > 0) sc -= 20;
        if (sc > bestScore) {
          bestScore = sc;
          bestId = pid;
        }
      });
      if (bestId) {
        club.lineup[slotIdx] = bestId;
        used[bestId] = true;
      }
    });

    club.lineup = club.lineup.filter(Boolean);
    return club.lineup;
  }

  function getClubStrength(club, playersMap) {
    ensureValidLineup(club, playersMap, false);
    var slots = global.GAME_DATA.FORMATIONS[club.formation] || global.GAME_DATA.FORMATIONS['4-2-3-1'];
    var grpMap = global.GAME_DATA.POSITION_GROUP;

    var totals = { all: 0, allN: 0, atk: 0, atkN: 0, mid: 0, midN: 0, def: 0, defN: 0, gk: 0, gkN: 0, stam: 0, mor: 0 };

    for (var i = 0; i < slots.length; i++) {
      var pid = club.lineup[i];
      var p = playersMap[pid];
      if (!p) continue;
      var eff = getEffectiveOvr(p, slots[i].pos, true);
      var g = grpMap[slots[i].pos] || 'MID';

      totals.all += eff;
      totals.allN += 1;
      totals.stam += (typeof p.stamina === 'number' ? p.stamina : 90);
      totals.mor += (typeof p.morale === 'number' ? p.morale : 75);

      if (g === 'FWD') { totals.atk += eff; totals.atkN += 1; }
      else if (g === 'MID') { totals.mid += eff; totals.midN += 1; }
      else if (g === 'DEF') { totals.def += eff; totals.defN += 1; }
      else { totals.gk += eff; totals.gkN += 1; }
    }

    var n = Math.max(1, totals.allN);
    var baseOvr = totals.all / n;
    return {
      overall: round1(baseOvr),
      attack: round1(totals.atkN ? totals.atk / totals.atkN : baseOvr),
      midfield: round1(totals.midN ? totals.mid / totals.midN : baseOvr),
      defense: round1(totals.defN ? totals.def / totals.defN : baseOvr),
      gk: round1(totals.gkN ? totals.gk / totals.gkN : baseOvr),
      avgStamina: Math.round(totals.stam / n),
      avgMorale: Math.round(totals.mor / n)
    };
  }

  function initializeAllLineups(db) {
    Object.keys(db.clubs).forEach(function (cid) {
      var club = db.clubs[cid];
      autoPickLineup(club, db.players);
      recalcClubWageBill(club, db.players);
    });
  }

  // ==========================================================================
  // FİKSTÜR ÜRETİMİ (BERGER DAİRE YÖNTEMİ - ÇİFT DEVRELİ LİG)
  // ==========================================================================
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

  function generateLeagueFixtures(clubsMap, leagueId) {
    var teamIds = Object.keys(clubsMap).filter(function (cid) {
      return clubsMap[cid].leagueId === leagueId;
    });
    teamIds = shuffle(teamIds);
    if (teamIds.length % 2 === 1) {
      teamIds.push(null);
    }

    var n = teamIds.length;
    var halfRounds = n - 1;
    var firstHalf = [];
    var rotating = teamIds.slice();

    for (var r = 0; r < halfRounds; r++) {
      var roundMatches = [];
      for (var i = 0; i < n / 2; i++) {
        var t1 = rotating[i];
        var t2 = rotating[n - 1 - i];
        if (!t1 || !t2) continue;

        var flip = (r % 2 === 1) ? (i === 0) : (i % 2 === 1);
        var homeId = flip ? t2 : t1;
        var awayId = flip ? t1 : t2;

        roundMatches.push({
          id: leagueId + '_w' + (r + 1) + '_' + (i + 1),
          leagueId: leagueId,
          week: r + 1,
          homeId: homeId,
          awayId: awayId,
          played: false,
          homeGoals: 0,
          awayGoals: 0,
          scorersHome: [],
          scorersAway: []
        });
      }
      firstHalf.push(roundMatches);

      var last = rotating.pop();
      rotating.splice(1, 0, last);
    }

    var secondHalf = firstHalf.map(function (round, idx) {
      var weekNum = halfRounds + idx + 1;
      return round.map(function (m, mIdx) {
        return {
          id: leagueId + '_w' + weekNum + '_' + (mIdx + 1),
          leagueId: leagueId,
          week: weekNum,
          homeId: m.awayId,
          awayId: m.homeId,
          played: false,
          homeGoals: 0,
          awayGoals: 0,
          scorersHome: [],
          scorersAway: []
        };
      });
    });

    return firstHalf.concat(secondHalf);
  }

  function generateAllFixtures(clubsMap, leagues) {
    var all = {};
    leagues.forEach(function (lg) {
      all[lg.id] = generateLeagueFixtures(clubsMap, lg.id);
    });
    return all;
  }

  function isTransferWindowOpen(week, totalWeeks) {
    var total = totalWeeks || 34;
    var summerEnd = Math.max(4, Math.round(total * 0.20));
    var winterStart = Math.max(summerEnd + 2, Math.floor(total / 2));
    var winterEnd = Math.min(total - 2, winterStart + 3);

    if (week <= summerEnd) {
      return { open: true, code: 'summer', name: 'Yaz Transfer Dönemi', closesAt: summerEnd };
    }
    if (week >= winterStart && week <= winterEnd) {
      return { open: true, code: 'winter', name: 'Kış Transfer Dönemi', closesAt: winterEnd };
    }
    return {
      open: false,
      code: 'closed',
      name: 'Transfer Dönemi Kapalı',
      nextOpenAt: week < winterStart ? winterStart : null
    };
  }

  // ==========================================================================
  // PUAN DURUMU & KRALLIK TABLOLARI
  // ==========================================================================
  function getLeagueStandings(clubsMap, leagueId) {
    var list = Object.keys(clubsMap)
      .map(function (id) { return clubsMap[id]; })
      .filter(function (c) { return c.leagueId === leagueId; });

    list.sort(function (a, b) {
      if (b.stats.pts !== a.stats.pts) return b.stats.pts - a.stats.pts;
      var gdA = a.stats.gf - a.stats.ga;
      var gdB = b.stats.gf - b.stats.ga;
      if (gdB !== gdA) return gdB - gdA;
      if (b.stats.gf !== a.stats.gf) return b.stats.gf - a.stats.gf;
      return a.name.localeCompare(b.name, 'tr');
    });

    return list;
  }

  function getTopScorers(playersMap, clubsMap, leagueId, limit) {
    var arr = Object.keys(playersMap)
      .map(function (pid) { return playersMap[pid]; })
      .filter(function (p) {
        if (!p.clubId || !clubsMap[p.clubId]) return false;
        if (leagueId && clubsMap[p.clubId].leagueId !== leagueId) return false;
        return (p.goals || 0) > 0;
      });
    arr.sort(function (a, b) {
      return b.goals - a.goals || (b.assists || 0) - (a.assists || 0) || b.ovr - a.ovr;
    });
    return arr.slice(0, limit || 10);
  }

  function getTopAssists(playersMap, clubsMap, leagueId, limit) {
    var arr = Object.keys(playersMap)
      .map(function (pid) { return playersMap[pid]; })
      .filter(function (p) {
        if (!p.clubId || !clubsMap[p.clubId]) return false;
        if (leagueId && clubsMap[p.clubId].leagueId !== leagueId) return false;
        return (p.assists || 0) > 0;
      });
    arr.sort(function (a, b) {
      return b.assists - a.assists || (b.goals || 0) - (a.goals || 0) || b.ovr - a.ovr;
    });
    return arr.slice(0, limit || 10);
  }

  // ==========================================================================
  // TRANSFER İŞLEMLERİ, TAKAS, MADDELER & YAPAY ZEKÂ TRANSFER MOTORU
  // ==========================================================================
  function getClubReputation(club, playersMap) {
    var str = getClubStrength(club, playersMap);
    return Math.round(clamp(str.overall + (club.budget >= 80 ? 3 : 0), 62, 95));
  }

  function findClubWeakestNeed(club, playersMap) {
    ensureValidLineup(club, playersMap, false);
    var slots = global.GAME_DATA.FORMATIONS[club.formation] || global.GAME_DATA.FORMATIONS['4-2-3-1'];
    var weakest = { pos: 'SNT', eff: 99, index: 0 };

    for (var i = 0; i < slots.length; i++) {
      var info = getSlotInfo(club, i, playersMap);
      if (!info.player) {
        return { pos: slots[i].pos, eff: 50, index: i };
      }
      var score = info.effectiveOvr - (info.player.age >= 33 ? 2 : 0);
      if (score < weakest.eff) {
        weakest = { pos: slots[i].pos, eff: score, index: i };
      }
    }

    var gkCount = club.roster.filter(function (pid) { return playersMap[pid] && playersMap[pid].pos === 'KL'; }).length;
    if (gkCount < 2) {
      return { pos: 'KL', eff: 60, index: 0 };
    }
    return weakest;
  }

  // Transferi (nakit + takas + imza primi + sonraki satıştan pay + gol primi) uygula
  function executeTransfer(db, playerId, toClubId, fee, newWage, userClubId, options) {
    var opts = options || {};
    var player = db.players[playerId];
    var toClub = db.clubs[toClubId];
    if (!player || !toClub) return false;

    var fromClubId = player.clubId;
    var fromClub = fromClubId ? db.clubs[fromClubId] : null;
    if (fromClubId === toClubId) return false;

    var transferFee = Math.max(0, round1(fee || 0));
    var signingBonus = Math.max(0, round1(opts.signingBonus || 0));
    var sellOnPayout = 0;

    // Eski kulübün sonraki satıştan pay maddesi varsa otomatik öde!
    if (transferFee > 0 && player.sellOnClause && player.sellOnClause.clubId && player.sellOnClause.pct > 0) {
      var benefClub = db.clubs[player.sellOnClause.clubId];
      if (benefClub && benefClub.id !== toClubId && benefClub.id !== fromClubId) {
        sellOnPayout = round1(transferFee * (player.sellOnClause.pct / 100));
        benefClub.budget = round1(benefClub.budget + sellOnPayout);
        if (db.pendingSellOnNotices) {
          db.pendingSellOnNotices.push({
            clubId: benefClub.id,
            playerName: player.name,
            amount: sellOnPayout,
            pct: player.sellOnClause.pct
          });
        }
      }
    }

    // 1. Oyuncuyu eski kulüpten çıkar
    if (fromClub) {
      fromClub.roster = fromClub.roster.filter(function (id) { return id !== playerId; });
      fromClub.lineup = (fromClub.lineup || []).map(function (id) { return id === playerId ? null : id; });
      var sellerNet = round1(transferFee - sellOnPayout);
      fromClub.budget = round1(fromClub.budget + sellerNet);
      fromClub.seasonNetTransfer = round1((fromClub.seasonNetTransfer || 0) + sellerNet);
    } else {
      db.freeAgents = (db.freeAgents || []).filter(function (id) { return id !== playerId; });
    }

    // 2. Takas oyuncusu varsa karşı kulübe gönder
    if (opts.swapPlayerId && fromClub) {
      var swapP = db.players[opts.swapPlayerId];
      if (swapP && swapP.clubId === toClubId) {
        toClub.roster = toClub.roster.filter(function (id) { return id !== swapP.id; });
        toClub.lineup = (toClub.lineup || []).map(function (id) { return id === swapP.id ? null : id; });
        swapP.clubId = fromClub.id;
        swapP.morale = Math.min(95, Math.max(74, (swapP.morale || 75) + 4));
        swapP.goalBonus = 0;
        swapP.sellOnClause = null;
        fromClub.roster.push(swapP.id);
      }
    }

    // 3. Yeni oyuncuyu alıcı kulübe ekle
    player.clubId = toClubId;
    if (typeof newWage === 'number' && newWage > 0) {
      player.wage = round1(newWage);
    }
    player.contractYears = opts.contractYears || (3 + Math.floor(Math.random() * 2));
    player.goalBonus = opts.goalBonus ? Number(opts.goalBonus) : 0;
    player.sellOnClause = (fromClub && opts.sellOnPct && opts.sellOnPct > 0)
      ? { clubId: fromClub.id, pct: opts.sellOnPct }
      : null;
    player.morale = Math.min(96, Math.max(80, (player.morale || 75) + 12));
    player.stamina = Math.max(86, player.stamina || 90);

    toClub.roster.push(playerId);
    toClub.budget = round1(toClub.budget - transferFee - signingBonus);
    toClub.seasonNetTransfer = round1((toClub.seasonNetTransfer || 0) - transferFee - signingBonus);

    if (fromClub) {
      ensureValidLineup(fromClub, db.players, fromClubId !== userClubId);
      recalcClubWageBill(fromClub, db.players);
    }
    if (toClubId !== userClubId) {
      autoPickLineup(toClub, db.players);
    } else {
      ensureValidLineup(toClub, db.players, false);
    }
    recalcClubWageBill(toClub, db.players);

    return true;
  }

  // Kullanıcının teklifini (nakit + takas + sonraki satıştan pay) değerlendir
  function evaluateTransferOffer(player, fee, fromClub, toClub, playersMap, options) {
    var opts = options || {};
    if (!player) return { status: 'rejected', fatal: true, reason: 'Oyuncu bulunamadı.' };

    if (!fromClub) {
      return {
        status: 'accepted',
        reason: 'Bonservissiz oyuncu kulüp anlaşmasına gerek duymadan sözleşme görüşmesine hazır.',
        agreedFee: 0,
        minWage: round1(Math.max(0.4, player.wage * 0.92))
      };
    }

    var swapP = opts.swapPlayer || null;
    var sellOnPct = clamp(Number(opts.sellOnPct) || 0, 0, 25);

    if (fromClub.roster.length <= 14 && !swapP) {
      return {
        status: 'rejected',
        fatal: true,
        reason: fromClub.name + ' kadro derinliği çok dar olduğu için takassız satış yapmıyor.',
        dialogue: 'Üzgünüm Başkan, kadromuz çok dar. Ancak kadromuza doğrudan katkı verecek bir takas oyuncusu eklerseniz konuşabiliriz.'
      };
    }

    var samePosCount = fromClub.roster.filter(function (pid) {
      var rp = playersMap[pid];
      return rp && rp.pos === player.pos;
    }).length;
    if (player.pos === 'KL' && samePosCount <= 2 && (!swapP || swapP.pos !== 'KL')) {
      return {
        status: 'rejected',
        fatal: true,
        reason: fromClub.name + ' yedek kaleci sayısını düşürmemek için bu transfere izin vermiyor.',
        dialogue: 'Kaleci rotasyonumuz zaten sınırlı. Yerine bir kaleci takası olmadan ' + player.name + ' için masaya oturamayız.'
      };
    }

    var isStarter = (fromClub.lineup || []).indexOf(player.id) !== -1;
    var baseValue = Math.max(0.8, player.value || 1.0);
    var leagueBonus = fromClub.leagueId !== toClub.leagueId ? 1.0 : 1.07;
    var starterFactor = isStarter ? 1.14 : 0.92;
    var ageFactor = player.age <= 22 ? 1.12 : (player.age >= 32 ? 0.86 : 1.0);
    var targetFee = round1(baseValue * starterFactor * ageFactor * leagueBonus);

    // Takas oyuncusunun rakibe göre değeri
    var swapValue = 0;
    var swapNote = '';
    if (swapP) {
      var need = findClubWeakestNeed(fromClub, playersMap);
      var needMult = (swapP.pos === need.pos) ? 1.14 : 0.90;
      swapValue = round1(Math.max(0.4, swapP.value) * needMult);
      swapNote = swapP.pos === need.pos
        ? (' ' + swapP.name + ' tam aradığımız ' + need.pos + ' mevkisinde, bu bizi etkiledi.')
        : (' ' + swapP.name + ' rotasyonumuza uyar ama nakit kısmını biraz daha görmek isteriz.');
    }

    // Sonraki satıştan pay indirimi (satıcı için cazip)
    var sellOnCredit = round1(baseValue * (sellOnPct / 100) * 0.55);
    var totalEffective = round1((Number(fee) || 0) + swapValue + sellOnCredit);

    var toRep = getClubReputation(toClub, playersMap);
    var wageFactor = player.ovr >= toRep + 9 ? 1.24 : 0.96;
    var minWage = round1(Math.max(0.4, player.wage * wageFactor));

    if (totalEffective >= targetFee * 0.96) {
      return {
        status: 'accepted',
        reason: fromClub.name + ' paketi kabul etti!',
        dialogue: 'Harika bir paket sundunuz Başkan!' + swapNote + (sellOnPct > 0 ? ' %' + sellOnPct + ' satış payı da elimizi rahatlattı.' : '') + ' Anlaştık, menajerle görüşebilirsiniz.',
        agreedFee: round1(fee),
        minWage: minWage
      };
    }

    if (totalEffective >= targetFee * 0.66) {
      var neededCash = round1(Math.max(0.5, targetFee * 1.03 - swapValue - sellOnCredit));
      return {
        status: 'counter',
        reason: fromClub.name + ' karşı teklif sundu.',
        dialogue: 'Yaklaşıyoruz Başkan, ancak bu paket henüz beklentimizin altında.' + swapNote + ' Nakit kısmını ' + neededCash.toFixed(1) + ' M€ yaparsanız el sıkışalım.',
        counterFee: neededCash,
        counterSellOn: sellOnPct,
        minWage: minWage
      };
    }

    return {
      status: 'rejected',
      fatal: false,
      reason: fromClub.name + ' teklifi piyasa değerinin çok altında buldu.',
      dialogue: 'Bu teklif ' + player.name + ' gibi bir oyuncu için ciddiye alınamayacak kadar düşük Başkan! Daha gerçekçi bir paketle gelin.'
    };
  }

  function processWeeklyAITransfers(state, week) {
    var db = state.db;
    var userClubId = state.userClubId;
    var windowInfo = isTransferWindowOpen(week, state.totalWeeks);
    var aiTransfers = [];
    var incomingOffers = [];

    var allClubs = Object.keys(db.clubs).map(function (id) { return db.clubs[id]; });
    var aiClubs = shuffle(allClubs.filter(function (c) { return c.id !== userClubId; }));

    var maxMoves = windowInfo.open ? (2 + Math.floor(Math.random() * 3)) : (Math.random() < 0.25 ? 1 : 0);
    var movesDone = 0;

    for (var i = 0; i < aiClubs.length && movesDone < maxMoves; i++) {
      var buyer = aiClubs[i];
      if (buyer.budget < 3.0 || buyer.roster.length >= 24) continue;

      var need = findClubWeakestNeed(buyer, db.players);
      var spendLimit = round1(buyer.budget * 0.62);
      var moved = false;

      if (!windowInfo.open || Math.random() < 0.30) {
        var freeCandidates = (db.freeAgents || [])
          .map(function (pid) { return db.players[pid]; })
          .filter(function (p) {
            return p && p.pos === need.pos && p.ovr >= need.eff - 1 && p.ovr <= need.eff + 8 && p.wage * 2 <= spendLimit;
          })
          .sort(function (a, b) { return b.ovr - a.ovr; });

        if (freeCandidates.length > 0) {
          var fp = freeCandidates[0];
          if (executeTransfer(db, fp.id, buyer.id, 0, round1(fp.wage * 1.05), userClubId)) {
            aiTransfers.push({
              id: makeUid('tr'), week: week, season: state.season, type: 'free',
              playerId: fp.id, playerName: fp.name, pos: fp.pos, ovr: fp.ovr,
              fromClubId: null, fromClubName: 'Serbest', toClubId: buyer.id, toClubName: buyer.name,
              fee: 0, leagueId: buyer.leagueId
            });
            movesDone++;
            moved = true;
          }
        }
      }

      if (moved || !windowInfo.open) continue;

      var candidates = [];
      Object.keys(db.players).forEach(function (pid) {
        var p = db.players[pid];
        if (!p || !p.clubId || p.clubId === buyer.id || p.clubId === userClubId) return;
        var seller = db.clubs[p.clubId];
        if (!seller || seller.roster.length <= 15) return;
        if (p.pos !== need.pos) return;
        if (p.ovr < need.eff + 1 || p.ovr > need.eff + 9) return;
        if (p.value > spendLimit || p.value < 0.8) return;
        if (buyer.leagueId === 'super_lig' && p.value > 22) return;
        candidates.push(p);
      });

      if (candidates.length === 0) continue;
      candidates.sort(function (a, b) { return b.ovr - a.ovr; });
      var target = pickRandom(candidates.slice(0, Math.min(5, candidates.length)));
      if (!target) continue;

      var sellerClub = db.clubs[target.clubId];
      var fee = round1(clamp(target.value * (0.95 + Math.random() * 0.25), 0.8, spendLimit));
      var newWage = round1(Math.max(target.wage, target.wage * 1.08));

      if (executeTransfer(db, target.id, buyer.id, fee, newWage, userClubId)) {
        aiTransfers.push({
          id: makeUid('tr'), week: week, season: state.season, type: 'ai',
          playerId: target.id, playerName: target.name, pos: target.pos, ovr: target.ovr,
          fromClubId: sellerClub.id, fromClubName: sellerClub.name, toClubId: buyer.id, toClubName: buyer.name,
          fee: fee, leagueId: buyer.leagueId
        });
        movesDone++;
      }
    }

    var userClub = db.clubs[userClubId];
    var pendingCount = (state.incomingOffers || []).filter(function (o) { return o.status === 'pending'; }).length;
    if (windowInfo.open && userClub && userClub.roster.length > 14 && pendingCount < 3 && Math.random() < 0.62) {
      var offerable = userClub.roster
        .map(function (pid) { return db.players[pid]; })
        .filter(function (p) {
          if (!p) return false;
          var dup = (state.incomingOffers || []).some(function (o) {
            return o.status === 'pending' && o.playerId === p.id;
          });
          return !dup && p.value >= 1.5;
        });

      if (offerable.length > 0) {
        offerable.sort(function (a, b) { return (b.goals * 2 + b.ovr) - (a.goals * 2 + a.ovr); });
        var wanted = pickRandom(offerable.slice(0, Math.min(6, offerable.length)));
        var potentialBuyers = aiClubs.filter(function (c) {
          return c.budget >= wanted.value * 0.9 && c.roster.length < 24;
        });

        if (wanted && potentialBuyers.length > 0) {
          potentialBuyers.sort(function (a, b) {
            var aScore = Math.abs(getClubStrength(a, db.players).overall - wanted.ovr) - (a.leagueId !== userClub.leagueId ? 2 : 0);
            var bScore = Math.abs(getClubStrength(b, db.players).overall - wanted.ovr) - (b.leagueId !== userClub.leagueId ? 2 : 0);
            return aScore - bScore;
          });
          var buyerClub = pickRandom(potentialBuyers.slice(0, Math.min(5, potentialBuyers.length)));
          var offerMult = 0.88 + Math.random() * 0.34;
          var offerFee = round1(Math.max(1.0, Math.min(buyerClub.budget * 0.78, wanted.value * offerMult)));
          var maxWilling = round1(Math.min(buyerClub.budget * 0.92, wanted.value * (1.18 + Math.random() * 0.24)));

          incomingOffers.push({
            id: makeUid('off'), week: week, playerId: wanted.id, playerName: wanted.name,
            pos: wanted.pos, ovr: wanted.ovr, marketValue: wanted.value,
            fromClubId: buyerClub.id, fromClubName: buyerClub.name,
            fee: offerFee, maxWilling: Math.max(offerFee, maxWilling),
            status: 'pending', counterUsed: false
          });
        }
      }
    }

    return { aiTransfers: aiTransfers, incomingOffers: incomingOffers };
  }

  function applyIncomingOfferDecision(state, offerId, decision, counterFee, sellOnPct) {
    var offer = (state.incomingOffers || []).find(function (o) { return o.id === offerId; });
    if (!offer || offer.status !== 'pending') {
      return { ok: false, message: 'Bu teklif artık geçerli değil.' };
    }

    var db = state.db;
    var player = db.players[offer.playerId];
    var buyer = db.clubs[offer.fromClubId];
    var userClub = db.clubs[state.userClubId];

    if (!player || player.clubId !== state.userClubId || !buyer) {
      offer.status = 'expired';
      return { ok: false, message: 'Oyuncu artık kadroda bulunmuyor.' };
    }

    if (decision === 'reject') {
      offer.status = 'rejected';
      return { ok: true, status: 'rejected', message: buyer.name + ' kulübünün ' + player.name + ' teklifi reddedildi.' };
    }

    if (decision === 'accept') {
      if (userClub.roster.length <= 13) {
        return { ok: false, message: 'Kadroda en az 13 oyuncu kalmalı; şu an satış yapılamaz.' };
      }
      var finalFee = round1(offer.fee);
      executeTransfer(db, player.id, buyer.id, finalFee, round1(player.wage * 1.12), state.userClubId);
      offer.status = 'accepted';
      return {
        ok: true, status: 'accepted', fee: finalFee,
        message: player.name + ', ' + finalFee + ' M€ karşılığında ' + buyer.name + ' kulübüne satıldı!',
        transferRecord: {
          id: makeUid('tr'), week: state.week, season: state.season, type: 'user_out',
          playerId: player.id, playerName: player.name, pos: player.pos, ovr: player.ovr,
          fromClubId: userClub.id, fromClubName: userClub.name, toClubId: buyer.id, toClubName: buyer.name,
          fee: finalFee, leagueId: userClub.leagueId
        }
      };
    }

    if (decision === 'counter') {
      if (userClub.roster.length <= 13) {
        return { ok: false, message: 'Kadroda en az 13 oyuncu kalmalı; karşı teklif yapılamaz.' };
      }
      var sPct = clamp(Number(sellOnPct) || 0, 0, 20);
      var asked = round1(Math.max(offer.fee, Number(counterFee) || offer.fee));
      var effectiveAsk = round1(asked + (offer.marketValue * (sPct / 100) * 0.45));

      if (effectiveAsk <= offer.maxWilling) {
        offer.fee = asked;
        offer.status = 'accepted';
        executeTransfer(db, player.id, buyer.id, asked, round1(player.wage * 1.12), state.userClubId, { sellOnPct: sPct });
        return {
          ok: true, status: 'counter_accepted', fee: asked, sellOnPct: sPct,
          message: buyer.name + ' karşı teklifini kabul etti! ' + player.name + ', ' + asked + ' M€' + (sPct ? ' (+%' + sPct + ' pay)' : '') + ' bedelle transfer oldu.',
          transferRecord: {
            id: makeUid('tr'), week: state.week, season: state.season, type: 'user_out',
            playerId: player.id, playerName: player.name, pos: player.pos, ovr: player.ovr,
            fromClubId: userClub.id, fromClubName: userClub.name, toClubId: buyer.id, toClubName: buyer.name,
            fee: asked, leagueId: userClub.leagueId
          }
        };
      } else if (!offer.counterUsed && effectiveAsk <= offer.maxWilling * 1.25) {
        offer.counterUsed = true;
        offer.fee = round1(offer.maxWilling);
        return {
          ok: true, status: 'counter_new', fee: offer.fee,
          message: buyer.name + ' talebini yüksek buldu ve son teklifini ' + offer.fee + ' M€ olarak yükseltti.'
        };
      } else {
        offer.status = 'withdrawn';
        return {
          ok: true, status: 'withdrawn',
          message: buyer.name + ' talep ettiğin ' + asked + ' M€ bedeli yüksek bularak masadan çekildi.'
        };
      }
    }

    return { ok: false, message: 'Bilinmeyen teklif kararı.' };
  }

  // ==========================================================================
  // ZENGİNLEŞTİRİLMİŞ CANLI MAÇ MOTORU (12.000+ KOMBİNASYONLU SPİKER MOTORU)
  // ==========================================================================
  var recentPartMemory = {};

  function pickFreshPart(key, arr) {
    if (!arr || arr.length === 0) return '';
    if (arr.length === 1) return arr[0];
    var recent = recentPartMemory[key] || [];
    var candidates = arr.filter(function (item) { return recent.indexOf(item) === -1; });
    if (candidates.length === 0) {
      recent = [];
      candidates = arr;
    }
    var chosen = candidates[Math.floor(Math.random() * candidates.length)];
    recent.push(chosen);
    var limit = Math.min(arr.length - 1, Math.max(3, Math.floor(arr.length * 0.6)));
    if (recent.length > limit) recent.shift();
    recentPartMemory[key] = recent;
    return chosen;
  }

  var COMMENTARY_PARTS = {
    BUILDUP_OPEN: [
      'Hızlı gelişen atakta',
      'Tek paslarla ceza sahasına inen {TEAM} hücumunda',
      'Orta sahada kapılan topla başlayan kontra atakta',
      'Rakip savunmanın dengesiz yakalandığı anda',
      'Sol kanattan yapılan bindirme sonrası',
      'Sağ çizgiden süratle inen atakta',
      'Önde kurulan yoğun baskının meyvesi geldi;',
      'Kısa paslarla örülen harika organizasyonda',
      'Savunma arkasına sarkan ani hücumda',
      'Ceza yayı önündeki nefis duvar pası sonrası',
      'Kanat değişikliğiyle rakip savunmayı açan {TEAM} atağında',
      'Hızlı kullanılan taç atışının devamında',
      'Merkezden delici bir koşuyla gelişen pozisyonda',
      'Rakip savunmanın anlık dalgınlığından faydalanan {TEAM} hücumunda',
      'Bir anda vites yükselten {TEAM} atağında',
      'Üçüncü bölgede kurulan usta işi pas trafiği sonrası'
    ],
    ASSIST_MOVE: [
      'savunma arkasına müthiş bir ara pası attı',
      'sıfırdan yerden penaltı noktasına çevirdi',
      'tek dokunuşla topu boş alana bıraktı',
      'iki savunmacının arasından iğne deliğinden geçirir gibi pas verdi',
      'arka direğe nefis bir pas çıkardı',
      'topukla akıl dolu bir pas aktardı',
      'koşu yoluna milimetrik bir pas gönderdi',
      'ceza sahası içine şık bir pas kesti',
      'rakibini ekarte edip harika bir servis yaptı',
      'savunmayı oyundan düşüren nefis bir duvar pası verdi'
    ],
    FINISH_OPEN: [
      'ceza sahası içinde nefis kontrol edip köşeye bıraktı!',
      'soğukkanlı bir plaseyle uzak direğin dibinden ağları gördü!',
      'gelişine sert vurdu ve topu filelere gönderdi!',
      'kaleciyi ters köşeye yatırıp klas bir bitiriş yaptı!',
      'dar açıdan akıl dolu bir vuruşla skoru değiştirdi!',
      'iki savunmacıyı çalımlayıp üst ağları sarstı!',
      'yerden sert ve isabetli vurdu, kaleci yetişemedi!',
      'topun dibine girip şık bir aşırtmayla golü attı!',
      'ön direkte tek dokunuşla topu ağlara yolladı!',
      'ceza sahası karambolünde fırsatçılığını konuşturup golü yazdı!',
      'ters ayağıyla beklenmedik bir şut çıkardı, top filelerde!',
      'kaleciyle karşı karşıya hata yapmayıp köşeyi buldu!',
      'penaltı noktası civarından sert bir vuruşla ağları havalandırdı!',
      'ayak içi harika bir plaseyle uzak köşeye gönderdi!',
      'dönen topu iyi takip edip soğukkanlılıkla tamamladı!',
      'kalecinin bacak arasından şık bir vuruşla golünü attı!'
    ],
    GOAL_REACT: [
      'Tribünler adeta yıkılıyor!',
      'Harika bir gol!',
      'Stadyumda müthiş bir uğultu var!',
      'Yedek kulübesi sevinçten sahaya fırladı!',
      'Taraftarlar ayakta alkışlıyor!',
      'Jeneriklik bir gol izledik!',
      'İşte klas farkı, işte bitiricilik!',
      'Stat hop oturup hop kalkıyor!',
      'Skor tabelası değişti!',
      'Gol sevinci görülmeye değer!',
      'Teknik direktör yumruğunu havaya kaldırdı!',
      'Rakip savunma neye uğradığını şaşırdı!',
      'Mükemmel bir takım golü!',
      'Bu gol hafta boyu konuşulur!',
      'Gecenin en güzel anlarından biri!',
      'Taraftarların beklediği an geldi!',
      'İnanılmaz bir coşku yaşanıyor!',
      'Kaleci {KEEPER} bu vuruşta tamamen çaresiz kaldı!'
    ],
    LONG_DIST: [
      'yaklaşık 25 metreden',
      'ceza yayı gerisinden',
      '30 metreye yakın bir mesafeden',
      'sol çaprazdan',
      'sağ çaprazdan',
      'uzak mesafeden',
      'ceza sahası dışından',
      'kaleyi cepheden gördüğü noktadan'
    ],
    LONG_FINISH: [
      'füze gibi vurdu, top doksandan ağlarla buluştu!',
      'müthiş bir şut çıkardı, top çatala gitti!',
      'harika bir kavis verdi, kaleci sadece bakakaldı!',
      'topun gelişine roket gibi yapıştırdı ve gol!',
      'yerden sekerek köşeye giden sert bir şutla ağları sarstı!',
      'üst direğin içine çarpıp ağlara giden efsane bir gol attı!',
      'uzak köşeye falsolu bir mermi gönderdi!',
      'inanılmaz bir vuruşla üst ağları havalandırdı!',
      'savunmanın boşluk verdiği anda zımba gibi vurdu: GOL!',
      'top adeta havada süzülüp köşeden filelerle buluştu!'
    ],
    CROSS_TYPE: [
      'sağ kanattan adrese teslim bir orta kesti',
      'sol çizgiden arka direğe nefis bir orta yolladı',
      'ceza sahasına yüksek ve falsolu bir top gönderdi',
      'ön direğe keskin bir orta yaptı',
      'penaltı noktasına milimetrik bir top kesti',
      'savunmanın arkasına süzülen harika bir orta açtı',
      'sıfırdan içeriye şık bir orta çıkardı',
      'kanattan kavisli ve tehlikeli bir top gönderdi'
    ],
    HEADER_FINISH: [
      'iki stoperin arasından fırlayıp kafayı çaktı: GOL!',
      'müthiş bir zamanlamayla yükselip köşeye bıraktı!',
      'topu yere sektirerek şık bir kafa golü attı!',
      'arka direkte bomboş yükselip ağları sarstı!',
      'sert ve net bir kafa vuruşuyla kaleci {KEEPER} engelini aştı!',
      'uçarak kafayı vurdu, inanılmaz bir gol!',
      'havada adeta asılı kalıp topu filelere gönderdi!',
      'savunmanın üzerinden yükselip uzak köşeyi buldu!'
    ],
    SAVE_ACT: [
      'inanılmaz bir refleksle mutlak golü çıkardı!',
      'köşeye giden şutu parmaklarının ucuyla kornere çeldi!',
      'bire bir pozisyonda açıyı daraltıp ayaklarıyla gole izin vermedi!',
      'yakın mesafeden gelen sert vuruşu müthiş tokatladı!',
      'doksana giden topu havada süzülerek çıkardı!',
      'üst üste iki pozisyonda da geçit vermedi!',
      'yerden sert gelen şuta kedi gibi uzanıp sahip oldu!',
      'kafa vuruşunu çizgi üzerinden çıkardı!',
      'reflekslerini konuşturup kaleyi gole kapattı!',
      'ters ayakta yakalanmasına rağmen topu tokatlamayı başardı!',
      'ceza sahası dışından gelen füzeyi yumruklayarak uzaklaştırdı!',
      'kritik bir anda öne çıkıp tehlikeyi önledi!'
    ],
    SAVE_REACT: [
      'Tribünlerden büyük alkış var!',
      'Maçın kırılma anlarından biri olabilir!',
      'Takımını resmen oyunda tuttu!',
      'İnanılmaz bir refleks!',
      'Kalesinde devleşiyor!',
      'Hücum oyuncusu ellerini başının arasına aldı!',
      'Gole izin yok!',
      'Muhteşem bir zamanlama!',
      'Bu kurtarış maçı çevirebilir!',
      'Teknik direktör kenarda derin bir nefes aldı!'
    ],
    MISS_SETUP: [
      'çok uygun pozisyonda vurdu ama',
      'ceza yayı üzerinden şansını denedi fakat',
      'gelişine sert bir vole denedi ancak',
      'kaleciyle karşı karşıya kaldı ama',
      'iki rakibini geçip şut açısını buldu fakat',
      'arka direkte topa dokundu ancak',
      'hızlı atakta sağ çaprazdan vurdu ama',
      'sol ayağıyla köşeyi düşündü fakat',
      'ceza sahası içinde dönüp vurdu ama',
      'uzak mesafeden şansını yokladı ancak'
    ],
    MISS_END: [
      'top direği sıyırıp auta gitti!',
      'vuruş az farkla üstten dışarı çıktı!',
      'top yan ağlarda kaldı, taraftar bir an gol sandı!',
      'isabeti bulamadı, büyük fırsat kaçtı!',
      'top kale direğinin hemen yanından dışarı süzüldü!',
      'tribünlerden büyük bir "ah!" sesi yükseldi!',
      'mutlak gol pozisyonu değerlendirilemedi!',
      'top az farkla auta çıkınca rakip savunma rahatladı!',
      'çok iyi düşündü ama çerçeveyi tutturamadı!',
      'denge kaybıyla şutu istediği gibi çıkaramadı!'
    ],
    CARD_REASON: [
      'arkadan yaptığı sert müdahale sonrası',
      'tehlikeli kontra atağı faulle kesince',
      'rakibinin formasından çekip durdurunca',
      'geç kalan kayarak müdahalesi nedeniyle',
      'hakeme yoğun itirazlarını sürdürünce',
      'topsuz alanda yaptığı gereksiz faulün ardından',
      'hızlı çıkan rakibini yaka paça indirince',
      'orta sahadaki sert ikili mücadele sonrası',
      'tehlikeli bölgede taban gösterince',
      'oyunu geciktirdiği için',
      'rakibinin bileğine basınca',
      'hakemin uyarısına rağmen sert oynayınca'
    ],
    CROWD_FLAVOR: [
      'Tribünlerden müthiş bir uğultu yükseliyor!',
      'Statta atmosfer gerçekten üst düzey.',
      'Taraftarlar takımlarını tezahüratlarla itiyor.',
      'Kenar çizgide teknik direktörler bir an bile yerlerine oturmuyor.',
      'Oyunun temposu bir saniye bile düşmüyor.',
      'Sahada her top için kıyasıya bir mücadele var.',
      'İki takım da kontrolü ele almak için orta sahada savaşıyor.',
      'Stadyumdaki tansiyon ekran başından bile hissediliyor.',
      'Deplasman tribününden de yoğun destek sesleri geliyor.',
      'Hakem oyunun akmasına izin veriyor, tempo harika.',
      'Yedek kulübelerinde ısınmaya giden oyuncular var.',
      'Maç satranç gibi oynanıyor, her hamle çok kritik.',
      'Tribünler atkı şovuyla takıma destek veriyor.',
      'Stadyumda nefesler tutulmuş durumda.'
    ]
  };

  var COMMENTARY_TEMPLATES = {
    goalOpen: [
      '{BUILDUP_OPEN} {SCORER} {FINISH_OPEN} {GOAL_REACT}',
      '{BUILDUP_OPEN} {ASSIST} {ASSIST_MOVE}, {SCORER} {FINISH_OPEN} {GOAL_REACT}',
      '{SCORER} {FINISH_OPEN} {GOAL_REACT}',
      '{TEAM} harika çıktı! {ASSIST} {ASSIST_MOVE} ve {SCORER} {FINISH_OPEN}',
      'Ceza sahasında soğukkanlılık dersi! {SCORER} {FINISH_OPEN} {GOAL_REACT}',
      '{TEAM} tribünleri ayakta! {BUILDUP_OPEN} {SCORER} {FINISH_OPEN}'
    ],
    goalLongShot: [
      '{SCORER} {LONG_DIST} {LONG_FINISH} {GOAL_REACT}',
      'İnanılmaz bir şut! {SCORER} {LONG_DIST} {LONG_FINISH}',
      '{TEAM} uzaklardan avladı! {SCORER} {LONG_DIST} {LONG_FINISH} {GOAL_REACT}',
      'Kaleci {KEEPER} uzandı ama nafile! {SCORER} {LONG_DIST} {LONG_FINISH}'
    ],
    goalHeader: [
      '{ASSIST} {CROSS_TYPE}, {SCORER} {HEADER_FINISH} {GOAL_REACT}',
      'Hava hakimiyeti {TEAM} cephesinde! {ASSIST} {CROSS_TYPE} ve {SCORER} {HEADER_FINISH}',
      'Mükemmel zamanlama! {SCORER} {HEADER_FINISH} {GOAL_REACT}'
    ],
    goalFreeKick: [
      'FRİKİK GOLÜ! {SCORER} barajın üzerinden iğne deliğinden geçirircesine vurdu, top çatala gitti! {GOAL_REACT}',
      '{SCORER} serbest vuruşta topun başına geçti, müthiş bir falsoyla ağları havalandırdı! {GOAL_REACT}',
      'SANAT ESERİ! {SCORER} barajın yanından öyle bir frikik attı ki kaleci {KEEPER} kıpırdayamadı bile! {GOAL_REACT}',
      'Duran top ustası konuştu! {SCORER} yaklaşık 24 metreden nefis bir frikikle fileleri sarstı!',
      'Barajın üzerinden süzülen füze! {SCORER} mükemmel bir serbest vuruş golüne imza attı! {GOAL_REACT}'
    ],
    goalCorner: [
      'KORNERDEN GOL! {ASSIST} {CROSS_TYPE}, {SCORER} {HEADER_FINISH} {GOAL_REACT}',
      'Köşe vuruşunda iyi yükselen {SCORER} {HEADER_FINISH} {GOAL_REACT}',
      'Çalışılmış korner organizasyonu! {ASSIST} ön direğe kesti, {SCORER} dokundu ve top ağlarda! {GOAL_REACT}',
      'Korner sonrası ceza sahasında büyük karambol — {SCORER} son dokunuşu yaptı: GOL! {GOAL_REACT}'
    ],
    goalPenalty: [
      'PENALTI GOLÜ! {SCORER} topu ve kaleci {KEEPER} ikilisini ayrı köşelere gönderdi! {GOAL_REACT}',
      '{SCORER} beyaz noktada hata yapmadı! Sert ve köşeye vuruşla golü buldu! {GOAL_REACT}',
      'Soğukkanlı bir panenka! {SCORER} penaltıdan şık bir golle fileleri sarstı! {GOAL_REACT}',
      'Üst köşeye kusursuz bir penaltı! {SCORER} kaleciye hiç şans tanımadı! {GOAL_REACT}',
      'Nefesler tutuldu, {SCORER} vurdu ve GOL! Kaleci {KEEPER} köşeyi bilse de yetişemedi!'
    ],
    penSaved: [
      'PENALTI KAÇTI! {SCORER} vurdu ama kaleci {KEEPER} köşeyi harika tahmin edip topu kornere çeldi! {SAVE_REACT}',
      'İNANILMAZ KURTARIŞ! {KEEPER} beyaz noktada {SCORER} karşısında devleşti ve gole izin vermedi! {SAVE_REACT}',
      'KÖŞEYİ BİLDİ! {KEEPER} müthiş uzanıp {SCORER} vuruşunu çıkardı, stadyum yıkılıyor!',
      'PENALTI KURTARILDI! {KEEPER} ayaklarıyla çıkardı, tribünler kalecisinin adını haykırıyor!'
    ],
    penMissed: [
      'PENALTI DIŞARIDA! {SCORER} sert vurdu ancak top üst direkten auta çıktı!',
      'İNANILMAZ AN! {SCORER} beyaz noktada çerçeveyi bulamadı, top direğin yanından dışarıda!',
      'PENALTI KAÇTI! {SCORER} üst köşeyi hedefledi ama top tribünlere gitti, büyük şok!',
      'BÜYÜK HATA! {SCORER} penaltıda dengesini kaybetti ve topu dışarı yolladı!'
    ],
    varGoal: [
      'VAR İNCELEMESİ: Hakem kulaklığını dinliyor... Pozisyon temiz, gol GEÇERLİ! {GOAL_REACT}',
      'VAR KONTROLÜ TAMAMLANDI: Ofsayt yok! {TEAM} taraftarları ikinci kez gol sevinci yaşıyor!',
      'VAR ODASINDAN ONAY GELDİ: Çizgiler çekildi, {SCORER} temiz pozisyonda — gol geçerli!',
      'Kısa süren VAR kontrolünün ardından hakem santra noktasını gösterdi: GOL GEÇERLİ!'
    ],
    varDisallowed: [
      'VAR İPTALİ! {SCORER} topu ağlara gönderdi ama VAR incelemesi sonrası milimetrik OFSAYT nedeniyle gol iptal edildi!',
      'VAR KARARI: Hakem monitöre gitti ve gol öncesi faul tespit etti — {TEAM} sevinci yarım kaldı!',
      'GOL İPTAL! VAR çizgisi çekildi, {SCORER} santimetrelerle ofsaytta yakalandı! Tribünlerden büyük tepki var!',
      'VAR DEVREDE: Pozisyon başlangıcında elle oynama tespit edildi, {TEAM} golü geçersiz sayıldı!'
    ],
    woodwork: [
      'DİREKTEN DÖNDÜ! {ATTACKER} ceza sahası dışından müthiş vurdu, top üst direği sarsıp oyun alanına döndü!',
      'İNANILMAZ AN! {ATTACKER} plaseyi çıkardı ama top yan direkten sekti, {TEAM} gole santimetrelerle yaklaştı!',
      '{ATTACKER} kafayı vurdu, top direkten döndü — kaleci {KEEPER} derin bir nefes alıyor!',
      'ÇATALDAN DÖNDÜ! {ATTACKER} harika vurdu, direk gole izin vermedi! Tribünler inanamıyor!',
      'TOP DİREĞİ DÖVDÜ! {ATTACKER} yakın mesafeden vurdu, kale direği adeta zangırdadı!',
      'Şanssızlık! {ATTACKER} kaleci {KEEPER} engelini geçti ama bu kez yan direğe takıldı!'
    ],
    save: [
      'Kaleci {KEEPER} {SAVE_ACT} {SAVE_REACT}',
      '{ATTACKER} çok sert vurdu ancak kaleci {KEEPER} {SAVE_ACT} {SAVE_REACT}',
      'Mutlak gol şansı! {ATTACKER} yakın mesafeden denedi, kaleci {KEEPER} {SAVE_ACT}',
      'Müthiş düello! {ATTACKER} köşeye gönderdi ama {KEEPER} {SAVE_ACT} {SAVE_REACT}'
    ],
    block: [
      '{DEFENDER} son anda kayarak {ATTACKER} karşısında şutun önüne yattı — hayati bir müdahale!',
      'Savunmada {DEFENDER} gol çizgisi üzerinden topu çıkardı, taraftarlar ayakta alkışlıyor!',
      'Harika zamanlama! {DEFENDER} kritik bir blokla {ATTACKER} şutunun kaleye gitmesini engelledi!',
      'Et duvar ördü! {DEFENDER} vücudunu siper edip çok tehlikeli bir şutu kornere çeldi!',
      'Tam şut çekeceği anda {DEFENDER} arkadan tertemiz bir müdahaleyle topu kaptı!'
    ],
    miss: [
      '{ATTACKER} {MISS_SETUP} {MISS_END}',
      '{TEAM} çok tehlikeli geldi! {ATTACKER} {MISS_SETUP} {MISS_END}',
      'Büyük fırsat! {ATTACKER} {MISS_SETUP} {MISS_END}'
    ],
    offside: [
      'OFSAYT! {ATTACKER} savunma arkasına iyi sarktı ama yardımcı hakemin bayrağı havada.',
      '{TEAM} tehlikeli bir ara pası denedi fakat {ATTACKER} ofsayt tuzağına yakalandı.',
      'Bayrak kalktı! {ATTACKER} erken hareketlenince tehlikeli atak ofsaytla kesildi.',
      'Rakip savunma çizgiyi mükemmel çekti, {ATTACKER} ofsaytta kaldı!',
      'Usta işi bir pas geldi ama {ATTACKER} yarım adım önde — karar ofsayt!'
    ],
    yellow: [
      '{PLAYER} {CARD_REASON} sarı kart gördü.',
      'Hakem tereddüt etmeden elini cebine götürdü: {PLAYER} {CARD_REASON} sarı kartla cezalandırıldı.',
      'SARI KART! {PLAYER} {CARD_REASON} hakemin defterine yazıldı — artık daha dikkatli oynamalı.',
      'Tansiyon yükseldi! {PLAYER} {CARD_REASON} sarı kart gördü, takım arkadaşları onu sakinleştiriyor.'
    ],
    red: [
      'KIRMIZI KART! {PLAYER} {CARD_REASON} doğrudan oyun dışında kaldı! Büyük şok!',
      'İKİNCİ SARIDAN KIRMIZI! {PLAYER} takımını sahada 10 kişi bıraktı, tribünlerden yoğun tepki var!',
      'OYUN DIŞI! Hakem kırmızı kartını çıkardı, {PLAYER} başını öne eğip soyunma odasına yürüyor!',
      'KRİTİK AN — KIRMIZI KART! {PLAYER} yaptığı sert müdahale sonrası atıldı, bütün planlar değişti!'
    ],
    atmosphere: [
      '{TEAM} kısa paslarla rakip yarı alanda boşluk arıyor. {CROWD_FLAVOR}',
      '{TEAM} önde baskıyı artırdı, rakip savunma geriden çıkmakta zorlanıyor. {CROWD_FLAVOR}',
      'Orta sahada kıyasıya bir top kapma savaşı yaşanıyor. {CROWD_FLAVOR}',
      '{TEAM} kanatları kullanarak oyunun yönünü sürekli değiştiriyor. {CROWD_FLAVOR}',
      'İki takım da risk almadan sabırlı paslarla rakibin açığını kolluyor. {CROWD_FLAVOR}',
      'Tempo bir anlığına düştü, {TEAM} savunmadan oyun kurarak nefes alıyor. {CROWD_FLAVOR}',
      'Kenardan gelen taktik talimatlar sonrası {TEAM} dizilişini öne doğru kaydırdı. {CROWD_FLAVOR}',
      'Top bir o kalede bir bu kalede! İzleyenlere büyük keyif veren bir mücadele. {CROWD_FLAVOR}'
    ],
    skillMove: [
      '{ATTACKER} orta sahada şık bir bilek hareketiyle rakibini oyundan düşürdü, tribünlerden alkış koptu!',
      '{ATTACKER} nefis bir bacak arası çalımla çizgiden sıyrıldı ancak devamında savunma kademeye girdi!',
      '{DEFENDER} bire birde {ATTACKER} karşısında ayakta kaldı ve tertemiz bir müdahaleyle topu kazandı!',
      '{ATTACKER} tek başına iki oyuncuyu peşine taktı, taraftarlar yerinden doğruldu!',
      'Savunmanın bel kemiği {DEFENDER} kritik bir araya girişle çok tehlikeli bir pası kesti!',
      '{TEAM} tek paslarla baskıdan harika çıktı, {ATTACKER} oyunu genişleterek takımı rahatlattı!',
      'Kaleci {KEEPER} hızlı bir degajla takımının kontra atağını başlatmak istedi ama top taça çıktı.',
      '{DEFENDER} havadan gelen uzun topu göğsüyle yumuşatıp soğukkanlılıkla oyun kurdu!'
    ],
    lateDrama: [
      'SON DAKİKALARDA BÜYÜK HEYECAN! {TEAM} bütün hatlarıyla rakip yarı alana yerleşti! {CROWD_FLAVOR}',
      'Artık her saniye altın değerinde! {TEAM} risk alıp stoperlerini bile öne gönderiyor!',
      'Tribünler ayakta son düdüğü bekliyor — stadyumda kulakları sağır eden bir uğultu var!',
      'Yorgunluk belirtileri başladı, sahada boşluklar büyüyor — her an her şey olabilir!',
      'Teknik direktörler kenarda saatine bakıp duruyor, tansiyon en üst seviyede!',
      '{TEAM} son bir hamle için tüm gücünü sahaya yansıtıyor, nefesler tutuldu!'
    ],
    derbyAtmosphere: [
      'DERBİ ATEŞİ YANIYOR! İki takım oyuncuları arasında kısa süreli bir gerginlik yaşandı, hakem araya girdi!',
      'Tribünlerde meşale dumanı ve müthiş bir tezahürat düellosu! Derbinin ağırlığı her ikili mücadelede hissediliyor.',
      'Derbide sertlik dozu arttı! {DEFENDER} ve {ATTACKER} arasındaki omuz omuza mücadele tribünleri ateşledi!',
      'Stadyum adeta kaynıyor! {TEAM} taraftarları derbide bir an bile susmuyor!',
      'İşte derbi ruhu bu! Sahada santim santim alan savaşı veriliyor, kimse geri adım atmıyor!'
    ]
  };

  function fillTemplate(str, map) {
    var result = String(str || '');
    var guard = 0;
    while (result.indexOf('{') !== -1 && guard < 4) {
      guard++;
      result = result.replace(/\{([A-Z0-9_]+)\}/g, function (_, key) {
        if (map && map[key] !== undefined && map[key] !== null) return map[key];
        if (COMMENTARY_PARTS[key]) return pickFreshPart('part_' + key, COMMENTARY_PARTS[key]);
        return '';
      });
    }
    return result.replace(/\s{2,}/g, ' ').trim();
  }

  function formatMatchMinute(min) {
    if (min > 90) return '90+' + (min - 90) + "'";
    return min + "'";
  }

  function getActivePlayersOnPitch(match, side, playersMap) {
    var ids = side === 'home' ? match.homePitchIds : match.awayPitchIds;
    var redSet = match.redCardedIds || {};
    return ids
      .filter(function (pid) { return pid && !redSet[pid] && playersMap[pid]; })
      .map(function (pid) { return playersMap[pid]; });
  }

  function computeLiveSideStrength(match, side, club, playersMap) {
    var active = getActivePlayersOnPitch(match, side, playersMap);
    if (active.length === 0) return { atk: 60, mid: 60, def: 60, gk: 60, count: 0 };

    var grp = global.GAME_DATA.POSITION_GROUP;
    var slots = global.GAME_DATA.FORMATIONS[club.formation] || global.GAME_DATA.FORMATIONS['4-2-3-1'];
    var pitchIds = side === 'home' ? match.homePitchIds : match.awayPitchIds;
    var redSet = match.redCardedIds || {};

    var atk = 0, atkN = 0, mid = 0, midN = 0, def = 0, defN = 0, gk = 0, gkN = 0;

    for (var i = 0; i < pitchIds.length; i++) {
      var pid = pitchIds[i];
      if (!pid || redSet[pid] || !playersMap[pid]) continue;
      var p = playersMap[pid];
      var slotPos = slots[i] ? slots[i].pos : p.pos;
      var eff = getEffectiveOvr(p, slotPos, true);
      var g = grp[slotPos] || grp[p.pos] || 'MID';

      if (g === 'FWD') { atk += eff; atkN++; }
      else if (g === 'MID') { mid += eff; midN++; }
      else if (g === 'DEF') { def += eff; defN++; }
      else { gk += eff; gkN++; }
    }

    var avg = active.reduce(function (s, p) { return s + p.ovr; }, 0) / active.length;
    var managerBonus = club.manager ? ((club.manager.rating - 75) * 0.22) : 0;
    var homeBonus = side === 'home' ? 2.4 : 0;
    var playerCountPenalty = (11 - active.length) * 6.5;
    var bonusMod = side === 'home' ? (match.bonusPowerHome || 0) : (match.bonusPowerAway || 0);
    var mod = managerBonus + homeBonus - playerCountPenalty + bonusMod;

    return {
      atk: (atkN ? atk / atkN : avg) + mod,
      mid: (midN ? mid / midN : avg) + mod,
      def: (defN ? def / defN : avg) + mod,
      gk: (gkN ? gk / gkN : avg) + mod,
      count: active.length
    };
  }

  function pickWeightedPlayer(list, weightFn) {
    if (!list || list.length === 0) return null;
    var total = 0;
    var weights = [];
    for (var i = 0; i < list.length; i++) {
      var w = Math.max(0, Number(weightFn(list[i])) || 0);
      weights.push(w);
      total += w;
    }
    if (total <= 0) return pickRandom(list);
    var r = Math.random() * total;
    for (var j = 0; j < list.length; j++) {
      r -= weights[j];
      if (r <= 0) return list[j];
    }
    return list[list.length - 1];
  }

  function pickGoalScorer(activePlayers) {
    var outfield = activePlayers.filter(function (p) { return p.pos !== 'KL'; });
    var list = outfield.length > 0 ? outfield : activePlayers;
    return pickWeightedPlayer(list, function (p) {
      var weight = 1.0;
      if (p.pos === 'SNT') weight = 28;
      else if (p.pos === 'SLK' || p.pos === 'SĞK') weight = 13;
      else if (p.pos === 'MOO') weight = 11;
      else if (p.pos === 'MO') weight = 5;
      else if (p.pos === 'MDO') weight = 2.2;
      else if (p.pos === 'SLB' || p.pos === 'SĞB') weight = 1.4;
      else if (p.pos === 'STP') weight = 1.2;
      else if (p.pos === 'KL') weight = 0;
      return weight * Math.max(0.45, 0.75 + (p.ovr - 75) * 0.025);
    }) || list[0];
  }

  function pickPenaltyTaker(activePlayers) {
    var outfield = activePlayers.filter(function (p) { return p.pos !== 'KL'; });
    var list = outfield.length > 0 ? outfield : activePlayers;
    var best = list[0];
    var bestScore = -999;
    list.forEach(function (p) {
      var posBonus = 0;
      if (p.pos === 'SNT') posBonus = 10;
      else if (p.pos === 'MOO') posBonus = 7;
      else if (p.pos === 'SLK' || p.pos === 'SĞK') posBonus = 5;
      else if (p.pos === 'MO') posBonus = 3;
      else if (p.pos === 'MDO') posBonus = 0;
      else posBonus = -8;
      var sc = (p.ovr || 70) + posBonus;
      if (sc > bestScore) {
        bestScore = sc;
        best = p;
      }
    });
    return best || list[0];
  }

  function pickAssistPlayer(activePlayers, scorerId) {
    var candidates = activePlayers.filter(function (p) { return p.id !== scorerId && p.pos !== 'KL'; });
    if (candidates.length === 0) return null;
    return pickWeightedPlayer(candidates, function (p) {
      var weight = 1.0;
      if (p.pos === 'MOO' || p.pos === 'SLK' || p.pos === 'SĞK') weight = 9;
      else if (p.pos === 'MO') weight = 7;
      else if (p.pos === 'SLB' || p.pos === 'SĞB') weight = 4.5;
      else if (p.pos === 'SNT' || p.pos === 'MDO') weight = 3;
      else if (p.pos === 'STP') weight = 0.7;
      return weight * Math.max(0.5, 0.75 + (p.ovr - 75) * 0.02);
    });
  }

  function pickGoalkeeper(activePlayers) {
    var gk = activePlayers.find(function (p) { return p.pos === 'KL'; });
    return gk || activePlayers[0];
  }

  function pickDefender(activePlayers) {
    var defs = activePlayers.filter(function (p) { return p.pos === 'STP' || p.pos === 'SLB' || p.pos === 'SĞB' || p.pos === 'MDO'; });
    if (defs.length > 0) return pickRandom(defs);
    var outfield = activePlayers.filter(function (p) { return p.pos !== 'KL'; });
    return pickRandom(outfield) || activePlayers[0];
  }

  function createLiveMatch(state, fixture, homeClub, awayClub) {
    var playersMap = state.db.players;
    ensureValidLineup(homeClub, playersMap, homeClub.id !== state.userClubId);
    ensureValidLineup(awayClub, playersMap, awayClub.id !== state.userClubId);

    var homePitch = homeClub.lineup.slice(0, 11);
    var awayPitch = awayClub.lineup.slice(0, 11);
    var homeBench = homeClub.roster.filter(function (pid) { return homePitch.indexOf(pid) === -1 && playersMap[pid]; });
    var awayBench = awayClub.roster.filter(function (pid) { return awayPitch.indexOf(pid) === -1 && playersMap[pid]; });

    var stoppage = 2 + Math.floor(Math.random() * 4);
    return {
      fixtureId: fixture ? fixture.id : null,
      isDerby: !!(fixture && fixture.isDerby),
      bonusPowerHome: (state.matchWinBonus && state.matchWinBonus.week === state.week && homeClub.id === state.userClubId) ? (state.matchWinBonus.powerBonus || 0) : 0,
      bonusPowerAway: (state.matchWinBonus && state.matchWinBonus.week === state.week && awayClub.id === state.userClubId) ? (state.matchWinBonus.powerBonus || 0) : 0,
      leagueId: homeClub.leagueId,
      homeId: homeClub.id,
      awayId: awayClub.id,
      homeGoals: 0,
      awayGoals: 0,
      homePitchIds: homePitch,
      awayPitchIds: awayPitch,
      homeBenchIds: homeBench,
      awayBenchIds: awayBench,
      subbedOutIds: {},
      subsUsedHome: 0,
      subsUsedAway: 0,
      maxSubs: 5,
      redCardedIds: {},
      yellowedIds: {},
      scorersHome: [],
      scorersAway: [],
      playerStats: {},
      stats: {
        possessionHome: 50, possessionAway: 50,
        shotsHome: 0, shotsAway: 0,
        onTargetHome: 0, onTargetAway: 0,
        xgHome: 0, xgAway: 0,
        cornersHome: 0, cornersAway: 0,
        foulsHome: 0, foulsAway: 0,
        yellowsHome: 0, yellowsAway: 0,
        redsHome: 0, redsAway: 0
      },
      events: [
        { min: 0, label: "0'", type: 'info', side: 'neutral', text: 'Başlama düdüğü çaldı! ' + homeClub.name + ' - ' + awayClub.name + ' mücadelesinde ilk santra yapıldı.' }
      ],
      minute: 0,
      stoppage: stoppage,
      maxMinute: 90 + stoppage,
      halftimeDone: false,
      finished: false,
      appliedToLeague: false
    };
  }

  function ensurePlayerMatchStat(match, pid) {
    if (!match.playerStats[pid]) {
      match.playerStats[pid] = { goals: 0, assists: 0, yellows: 0, reds: 0 };
    }
    return match.playerStats[pid];
  }

  function simulateMatchMinute(match, state) {
    if (match.finished) return [];
    var db = state.db;
    var homeClub = db.clubs[match.homeId];
    var awayClub = db.clubs[match.awayId];
    var playersMap = db.players;
    var newEvents = [];

    match.minute += 1;
    var m = match.minute;
    var label = formatMatchMinute(m);

    if (m === 45 && !match.halftimeDone) {
      match.halftimeDone = true;
      var htEv = {
        min: 45, label: 'İY', type: 'info', side: 'neutral',
        text: 'İlk yarı sona erdi. Soyunma odasına ' + homeClub.name + ' ' + match.homeGoals + ' - ' + match.awayGoals + ' ' + awayClub.name + ' skoruyla gidiliyor.'
      };
      match.events.push(htEv);
      newEvents.push(htEv);
    }

    var hStr = computeLiveSideStrength(match, 'home', homeClub, playersMap);
    var aStr = computeLiveSideStrength(match, 'away', awayClub, playersMap);

    var midDiff = hStr.mid - aStr.mid;
    var targetPoss = clamp(50 + midDiff * 1.4, 30, 70);
    match.stats.possessionHome = Math.round(clamp(
      (match.stats.possessionHome * 0.90 + (targetPoss + (Math.random() - 0.5) * 14) * 0.10),
      28, 72
    ));
    match.stats.possessionAway = 100 - match.stats.possessionHome;

    var hAtkProb = clamp(0.145 + (hStr.atk - aStr.def) * 0.0045 + (match.stats.possessionHome - 50) * 0.0012, 0.06, 0.28);
    var aAtkProb = clamp(0.132 + (aStr.atk - hStr.def) * 0.0045 + (match.stats.possessionAway - 50) * 0.0012, 0.05, 0.26);

    var homeActive = getActivePlayersOnPitch(match, 'home', playersMap);
    var awayActive = getActivePlayersOnPitch(match, 'away', playersMap);

    function resolveAttack(side) {
      var isHome = side === 'home';
      var atkClub = isHome ? homeClub : awayClub;
      var atkPlayers = isHome ? homeActive : awayActive;
      var defPlayers = isHome ? awayActive : homeActive;
      var atkStr = isHome ? hStr : aStr;
      var defStr = isHome ? aStr : hStr;
      if (atkPlayers.length === 0 || defPlayers.length === 0) return;

      var shooter = pickGoalScorer(atkPlayers);
      var keeper = pickGoalkeeper(defPlayers);
      var defender = pickDefender(defPlayers);

      // %7 ihtimalle ofsayt
      if (Math.random() < 0.07) {
        var offEv = {
          min: m, label: label, type: 'info', side: side,
          text: fillTemplate(pickFreshPart('offside', COMMENTARY_TEMPLATES.offside), { ATTACKER: shooter.name, TEAM: atkClub.name })
        };
        match.events.push(offEv);
        newEvents.push(offEv);
        return;
      }

      // %3.5 ihtimalle PENALTI pozisyonu!
      if (Math.random() < 0.035) {
        var penTaker = pickPenaltyTaker(atkPlayers);
        if (isHome) { match.stats.shotsHome++; match.stats.xgHome = round2(match.stats.xgHome + 0.76); }
        else { match.stats.shotsAway++; match.stats.xgAway = round2(match.stats.xgAway + 0.76); }

        var penRoll = Math.random();
        if (penRoll < 0.78) {
          if (isHome) {
            match.homeGoals++; match.stats.onTargetHome++;
            match.scorersHome.push({ name: penTaker.name, min: m, label: label + ' (P)', pid: penTaker.id });
          } else {
            match.awayGoals++; match.stats.onTargetAway++;
            match.scorersAway.push({ name: penTaker.name, min: m, label: label + ' (P)', pid: penTaker.id });
          }
          ensurePlayerMatchStat(match, penTaker.id).goals += 1;
          var pGoalEv = {
            min: m, label: label, type: 'goal', side: side,
            text: fillTemplate(pickFreshPart('goalPenalty', COMMENTARY_TEMPLATES.goalPenalty), { SCORER: penTaker.name, KEEPER: keeper.name }) + ' [' + match.homeGoals + '-' + match.awayGoals + ']'
          };
          match.events.push(pGoalEv);
          newEvents.push(pGoalEv);
        } else if (penRoll < 0.92) {
          if (isHome) match.stats.onTargetHome++; else match.stats.onTargetAway++;
          var pSaveEv = {
            min: m, label: label, type: 'penalty', side: side,
            text: fillTemplate(pickFreshPart('penSaved', COMMENTARY_TEMPLATES.penSaved), { SCORER: penTaker.name, KEEPER: keeper.name })
          };
          match.events.push(pSaveEv);
          newEvents.push(pSaveEv);
        } else {
          var pMissEv = {
            min: m, label: label, type: 'penalty', side: side,
            text: fillTemplate(pickFreshPart('penMissed', COMMENTARY_TEMPLATES.penMissed), { SCORER: penTaker.name })
          };
          match.events.push(pMissEv);
          newEvents.push(pMissEv);
        }
        return;
      }

      var xgAdd = round2(0.05 + Math.random() * 0.24);
      if (isHome) { match.stats.shotsHome++; match.stats.xgHome = round2(match.stats.xgHome + xgAdd); }
      else { match.stats.shotsAway++; match.stats.xgAway = round2(match.stats.xgAway + xgAdd); }

      var shotQuality = clamp(0.105 + (atkStr.atk - defStr.gk) * 0.0038 + (shooter.ovr - 76) * 0.0022, 0.04, 0.22);
      var roll = Math.random();

      if (roll < shotQuality) {
        // %10 ihtimalle VAR ofsayt/faul iptali (gerçekçi drama!)
        if (Math.random() < 0.10) {
          var varNo = {
            min: m, label: label, type: 'var', side: side,
            text: fillTemplate(pickFreshPart('varDisallowed', COMMENTARY_TEMPLATES.varDisallowed), { SCORER: shooter.name, TEAM: atkClub.name })
          };
          match.events.push(varNo);
          newEvents.push(varNo);
          return;
        }

        if (isHome) {
          match.homeGoals++; match.stats.onTargetHome++;
          match.scorersHome.push({ name: shooter.name, min: m, label: label, pid: shooter.id });
        } else {
          match.awayGoals++; match.stats.onTargetAway++;
          match.scorersAway.push({ name: shooter.name, min: m, label: label, pid: shooter.id });
        }
        ensurePlayerMatchStat(match, shooter.id).goals += 1;

        var gTypeRoll = Math.random();
        var assister = null;
        var tplKey = 'goalOpen';
        var tplPool = COMMENTARY_TEMPLATES.goalOpen;
        if (gTypeRoll < 0.12) {
          tplKey = 'goalFreeKick';
          tplPool = COMMENTARY_TEMPLATES.goalFreeKick;
        } else if (gTypeRoll < 0.25) {
          tplKey = 'goalCorner';
          tplPool = COMMENTARY_TEMPLATES.goalCorner;
          assister = pickAssistPlayer(atkPlayers, shooter.id);
        } else if (gTypeRoll < 0.42) {
          tplKey = 'goalHeader';
          tplPool = COMMENTARY_TEMPLATES.goalHeader;
          assister = pickAssistPlayer(atkPlayers, shooter.id);
        } else if (gTypeRoll < 0.56) {
          tplKey = 'goalLongShot';
          tplPool = COMMENTARY_TEMPLATES.goalLongShot;
          assister = Math.random() < 0.45 ? pickAssistPlayer(atkPlayers, shooter.id) : null;
        } else {
          assister = Math.random() < 0.78 ? pickAssistPlayer(atkPlayers, shooter.id) : null;
        }

        if (assister) ensurePlayerMatchStat(match, assister.id).assists += 1;

        var gText = fillTemplate(pickFreshPart(tplKey, tplPool), {
          SCORER: shooter.name,
          ASSIST: assister ? assister.name : 'takım arkadaşı',
          KEEPER: keeper.name,
          TEAM: atkClub.name
        });
        if (assister && tplPool !== COMMENTARY_TEMPLATES.goalFreeKick) {
          gText += ' (Asist: ' + assister.name + ')';
        }
        var goalEv = { min: m, label: label, type: 'goal', side: side, text: 'GOL! ' + gText + ' [' + match.homeGoals + '-' + match.awayGoals + ']' };
        match.events.push(goalEv);
        newEvents.push(goalEv);

        if (Math.random() < 0.16) {
          var varYes = {
            min: m, label: label, type: 'var', side: side,
            text: fillTemplate(pickFreshPart('varGoal', COMMENTARY_TEMPLATES.varGoal), { SCORER: shooter.name, TEAM: atkClub.name })
          };
          match.events.push(varYes);
          newEvents.push(varYes);
        }
      } else if (roll < shotQuality + 0.05) {
        // Direkten dönen şut!
        var woodEv = {
          min: m, label: label, type: 'woodwork', side: side,
          text: fillTemplate(pickFreshPart('woodwork', COMMENTARY_TEMPLATES.woodwork), { ATTACKER: shooter.name, KEEPER: keeper.name, TEAM: atkClub.name })
        };
        match.events.push(woodEv);
        newEvents.push(woodEv);
      } else if (roll < shotQuality + 0.30) {
        if (isHome) {
          match.stats.onTargetHome++;
          if (Math.random() < 0.65) match.stats.cornersHome++;
        } else {
          match.stats.onTargetAway++;
          if (Math.random() < 0.65) match.stats.cornersAway++;
        }
        if (Math.random() < 0.38) {
          var saveEv = {
            min: m, label: label, type: 'save', side: side,
            text: fillTemplate(pickFreshPart('save', COMMENTARY_TEMPLATES.save), { ATTACKER: shooter.name, KEEPER: keeper.name })
          };
          match.events.push(saveEv);
          newEvents.push(saveEv);
        }
      } else if (roll < shotQuality + 0.38 && Math.random() < 0.45) {
        var blkEv = {
          min: m, label: label, type: 'chance', side: side,
          text: fillTemplate(pickFreshPart('block', COMMENTARY_TEMPLATES.block), { ATTACKER: shooter.name, DEFENDER: defender.name })
        };
        match.events.push(blkEv);
        newEvents.push(blkEv);
      } else if (Math.random() < 0.16) {
        var missEv = {
          min: m, label: label, type: 'chance', side: side,
          text: fillTemplate(pickFreshPart('miss', COMMENTARY_TEMPLATES.miss), { ATTACKER: shooter.name, TEAM: atkClub.name })
        };
        match.events.push(missEv);
        newEvents.push(missEv);
      }
    }

    if (Math.random() < hAtkProb) resolveAttack('home');
    else if (Math.random() < aAtkProb) resolveAttack('away');

    if (Math.random() < 0.22) {
      var foulSide = Math.random() < 0.5 ? 'home' : 'away';
      var fPlayers = foulSide === 'home' ? homeActive : awayActive;
      if (foulSide === 'home') match.stats.foulsHome++; else match.stats.foulsAway++;

      if (fPlayers.length > 0 && Math.random() < 0.17) {
        var culprit = pickRandom(fPlayers.filter(function (p) { return p.pos !== 'KL'; })) || fPlayers[0];
        var alreadyYellow = !!match.yellowedIds[culprit.id];
        if (alreadyYellow && Math.random() < 0.35) {
          match.redCardedIds[culprit.id] = true;
          ensurePlayerMatchStat(match, culprit.id).reds += 1;
          if (foulSide === 'home') match.stats.redsHome++; else match.stats.redsAway++;
          var rEv = {
            min: m, label: label, type: 'red', side: foulSide,
            text: fillTemplate(pickFreshPart('red', COMMENTARY_TEMPLATES.red), { PLAYER: culprit.name })
          };
          match.events.push(rEv);
          newEvents.push(rEv);
        } else if (!alreadyYellow) {
          match.yellowedIds[culprit.id] = true;
          ensurePlayerMatchStat(match, culprit.id).yellows += 1;
          if (foulSide === 'home') match.stats.yellowsHome++; else match.stats.yellowsAway++;
          var yEv = {
            min: m, label: label, type: 'yellow', side: foulSide,
            text: fillTemplate(pickFreshPart('yellow', COMMENTARY_TEMPLATES.yellow), { PLAYER: culprit.name })
          };
          match.events.push(yEv);
          newEvents.push(yEv);
        }
      }
    }

    if (m >= 62 && m <= 79 && m % 5 === 0) {
      ['home', 'away'].forEach(function (side) {
        var club = side === 'home' ? homeClub : awayClub;
        if (club.id === state.userClubId) return;
        var used = side === 'home' ? match.subsUsedHome : match.subsUsedAway;
        var bench = side === 'home' ? match.homeBenchIds : match.awayBenchIds;
        var pitch = side === 'home' ? match.homePitchIds : match.awayPitchIds;
        if (used >= 3 || bench.length === 0) return;
        var outIdx = 5 + Math.floor(Math.random() * 6);
        var outId = pitch[outIdx];
        if (!outId || match.redCardedIds[outId]) return;
        var outP = playersMap[outId];
        var subIn = bench.find(function (bid) {
          return playersMap[bid] && playersMap[bid].pos === outP.pos && !match.subbedOutIds[bid];
        });
        if (subIn) makeLiveSubstitution(match, side, outId, subIn, state);
      });
    }

    if (newEvents.length === 0 && m >= 5 && m < 90 && (m - (match.lastFlavorMin || 0) >= 7) && Math.random() < 0.42) {
      match.lastFlavorMin = m;
      var atmSide = Math.random() < 0.5 ? 'home' : 'away';
      var atmTeam = atmSide === 'home' ? homeClub : awayClub;
      var atmPlayers = atmSide === 'home' ? homeActive : awayActive;
      var oppPlayers = atmSide === 'home' ? awayActive : homeActive;
      var atkP = pickGoalScorer(atmPlayers);
      var defP = pickDefender(oppPlayers);
      var keepP = pickGoalkeeper(oppPlayers);

      var scoreDiff = Math.abs(match.homeGoals - match.awayGoals);
      var flavorPool = COMMENTARY_TEMPLATES.atmosphere;
      if (m >= 78 && scoreDiff <= 1 && Math.random() < 0.65) {
        flavorPool = COMMENTARY_TEMPLATES.lateDrama;
      } else if (match.isDerby && Math.random() < 0.35) {
        flavorPool = COMMENTARY_TEMPLATES.derbyAtmosphere;
      } else if (Math.random() < 0.48) {
        flavorPool = COMMENTARY_TEMPLATES.skillMove;
      }

      var aEv = {
        min: m, label: label, type: 'info', side: 'neutral',
        text: fillTemplate(pickFreshPart('flavor', flavorPool), {
          TEAM: atmTeam.name,
          ATTACKER: atkP ? atkP.name : atmTeam.name,
          DEFENDER: defP ? defP.name : 'Rakip savunma',
          KEEPER: keepP ? keepP.name : 'Kaleci'
        })
      };
      match.events.push(aEv);
      newEvents.push(aEv);
    }

    if (m === 90) {
      var spEv = {
        min: 90, label: "90'", type: 'info', side: 'neutral',
        text: 'Dördüncü hakem tabelayı kaldırdı: en az ' + match.stoppage + ' dakika uzatma oynanacak!'
      };
      match.events.push(spEv);
      newEvents.push(spEv);
    }

    if (m >= match.maxMinute) {
      match.finished = true;
      var ftEv = {
        min: m, label: 'MS', type: 'info', side: 'neutral',
        text: 'Son düdük çaldı! Karşılaşma ' + homeClub.name + ' ' + match.homeGoals + ' - ' + match.awayGoals + ' ' + awayClub.name + ' skoruyla tamamlandı.'
      };
      match.events.push(ftEv);
      newEvents.push(ftEv);
    }

    return newEvents;
  }

  function makeLiveSubstitution(match, side, outPlayerId, inPlayerId, state) {
    if (match.finished) return { ok: false, message: 'Maç sona erdi.' };
    var isHome = side === 'home';
    var used = isHome ? match.subsUsedHome : match.subsUsedAway;
    if (used >= match.maxSubs) return { ok: false, message: 'Maksimum ' + match.maxSubs + ' değişiklik hakkı doldu!' };
    if (match.redCardedIds[outPlayerId]) return { ok: false, message: 'Kırmızı kart gören oyuncu değiştirilemez.' };
    if (match.subbedOutIds[inPlayerId]) return { ok: false, message: 'Oyundan çıkmış oyuncu tekrar oyuna giremez.' };

    var pitch = isHome ? match.homePitchIds : match.awayPitchIds;
    var bench = isHome ? match.homeBenchIds : match.awayBenchIds;
    var pIdx = pitch.indexOf(outPlayerId);
    var bIdx = bench.indexOf(inPlayerId);
    if (pIdx === -1 || bIdx === -1) return { ok: false, message: 'Geçersiz oyuncu seçimi.' };

    pitch[pIdx] = inPlayerId;
    bench.splice(bIdx, 1);
    match.subbedOutIds[outPlayerId] = true;
    if (isHome) match.subsUsedHome++; else match.subsUsedAway++;

    var outP = state.db.players[outPlayerId];
    var inP = state.db.players[inPlayerId];
    var clubName = state.db.clubs[isHome ? match.homeId : match.awayId].name;
    var subEv = {
      min: match.minute, label: formatMatchMinute(match.minute), type: 'sub', side: side,
      text: clubName + ' değişiklik: ' + (outP ? outP.name : '?') + ' çıktı, ' + (inP ? inP.name : '?') + ' oyuna girdi.'
    };
    match.events.push(subEv);
    return { ok: true, event: subEv };
  }

  function fastFinishLiveMatch(match, state) {
    while (!match.finished) {
      simulateMatchMinute(match, state);
    }
    return match;
  }

  function finalizeMatch(match, state, fixture) {
    if (match.appliedToLeague) return;
    match.appliedToLeague = true;

    var db = state.db;
    var homeClub = db.clubs[match.homeId];
    var awayClub = db.clubs[match.awayId];
    var playersMap = db.players;

    homeClub.stats.played++;
    awayClub.stats.played++;
    homeClub.stats.gf += match.homeGoals;
    homeClub.stats.ga += match.awayGoals;
    awayClub.stats.gf += match.awayGoals;
    awayClub.stats.ga += match.homeGoals;

    if (match.homeGoals > match.awayGoals) {
      homeClub.stats.won++; homeClub.stats.pts += 3; awayClub.stats.lost++;
    } else if (match.homeGoals < match.awayGoals) {
      awayClub.stats.won++; awayClub.stats.pts += 3; homeClub.stats.lost++;
    } else {
      homeClub.stats.drawn++; awayClub.stats.drawn++; homeClub.stats.pts += 1; awayClub.stats.pts += 1;
    }

    if (fixture) {
      fixture.played = true;
      fixture.homeGoals = match.homeGoals;
      fixture.awayGoals = match.awayGoals;
      fixture.scorersHome = match.scorersHome.slice();
      fixture.scorersAway = match.scorersAway.slice();
    }

    Object.keys(match.playerStats).forEach(function (pid) {
      var p = playersMap[pid];
      var st = match.playerStats[pid];
      if (!p || !st) return;
      p.goals = (p.goals || 0) + st.goals;
      p.assists = (p.assists || 0) + st.assists;
      p.yellowCards = (p.yellowCards || 0) + st.yellows;
      p.redCards = (p.redCards || 0) + st.reds;
    });

    function applyPostMatchWear(club, pitchIds, didWin, didLose) {
      var trainLvl = club.facilities ? (club.facilities.training || 1) : 1;
      var medLvl = club.facilities ? (club.facilities.medical || 1) : 1;
      var drainBase = Math.max(6, 13 - trainLvl);
      var injuries = [];

      pitchIds.forEach(function (pid) {
        var p = playersMap[pid];
        if (!p) return;
        p.stamina = Math.max(38, (p.stamina || 90) - (drainBase + Math.floor(Math.random() * 5)));
        if (didWin) p.morale = Math.min(99, (p.morale || 75) + 4);
        else if (didLose) p.morale = Math.max(35, (p.morale || 75) - 3);

        var injChance = Math.max(0.008, 0.032 - medLvl * 0.005);
        if (!p.injuredWeeks && Math.random() < injChance) {
          var weeks = Math.max(1, (1 + Math.floor(Math.random() * 3)) - (medLvl >= 4 ? 1 : 0));
          p.injuredWeeks = weeks;
          injuries.push({ playerId: p.id, name: p.name, weeks: weeks });
        }
      });
      return injuries;
    }

    match.injuriesHome = applyPostMatchWear(homeClub, match.homePitchIds, match.homeGoals > match.awayGoals, match.homeGoals < match.awayGoals);
    match.injuriesAway = applyPostMatchWear(awayClub, match.awayPitchIds, match.awayGoals > match.homeGoals, match.awayGoals < match.homeGoals);
  }

  function simulateMatchInstant(homeClub, awayClub, state, fixture) {
    var match = createLiveMatch(state, fixture, homeClub, awayClub);
    fastFinishLiveMatch(match, state);
    finalizeMatch(match, state, fixture);
    return match;
  }

  function simulateWeekBackgroundMatches(state, excludeFixtureId) {
    var results = [];
    var weekIdx = state.week - 1;
    var fixturesByLeague = state.fixtures;

    Object.keys(fixturesByLeague).forEach(function (leagueId) {
      var rounds = fixturesByLeague[leagueId];
      if (!rounds || !rounds[weekIdx]) return;
      rounds[weekIdx].forEach(function (fix) {
        if (fix.played || fix.id === excludeFixtureId) return;
        var homeClub = state.db.clubs[fix.homeId];
        var awayClub = state.db.clubs[fix.awayId];
        if (!homeClub || !awayClub) return;
        var m = simulateMatchInstant(homeClub, awayClub, state, fix);
        results.push({
          leagueId: leagueId, homeName: homeClub.name, awayName: awayClub.name,
          homeGoals: m.homeGoals, awayGoals: m.awayGoals
        });
      });
    });

    return results;
  }

  function recoverAllSquadsWeekly(db) {
    Object.keys(db.clubs).forEach(function (cid) {
      var club = db.clubs[cid];
      var trainLvl = club.facilities ? (club.facilities.training || 1) : 1;
      var lineupSet = {};
      (club.lineup || []).forEach(function (pid) { lineupSet[pid] = true; });

      club.roster.forEach(function (pid) {
        var p = db.players[pid];
        if (!p) return;
        var rec = (lineupSet[pid] ? 6 : 15) + trainLvl * 1.6;
        p.stamina = Math.min(100, Math.round((p.stamina || 85) + rec));
        if (p.injuredWeeks && p.injuredWeeks > 0) {
          p.injuredWeeks = Math.max(0, p.injuredWeeks - 1);
        }
      });
    });
  }

  function processSeasonSummary(state) {
    var db = state.db;
    var userClub = db.clubs[state.userClubId];
    var league = db.leagues.find(function (l) { return l.id === userClub.leagueId; }) || db.leagues[0];
    var standings = getLeagueStandings(db.clubs, league.id);
    var userRank = standings.findIndex(function (c) { return c.id === userClub.id; }) + 1;

    var prizeBase = league.prizeBase || 20;
    var rankMultiplier = Math.max(0.25, 1.35 - (userRank - 1) * 0.14);
    var leaguePrize = round1(prizeBase * rankMultiplier);
    var euroBonus = 0;
    if (userRank === 1) euroBonus = round1(prizeBase * 0.65);
    else if (userRank <= league.euroSlots) euroBonus = round1(prizeBase * 0.35);

    var relegated = standings.slice(-league.relegSlots).map(function (c) { return c.name; });
    var champions = {};
    db.leagues.forEach(function (lg) {
      var st = getLeagueStandings(db.clubs, lg.id);
      if (st[0]) champions[lg.id] = { leagueName: lg.name, clubName: st[0].name, clubId: st[0].id, pts: st[0].stats.pts };
    });

    var topScorer = getTopScorers(db.players, db.clubs, league.id, 1)[0] || null;
    var topAssist = getTopAssists(db.players, db.clubs, league.id, 1)[0] || null;

    return {
      season: state.season, leagueName: league.name, userRank: userRank, totalTeams: standings.length,
      leaguePrize: leaguePrize, euroBonus: euroBonus, totalPrize: round1(leaguePrize + euroBonus),
      isChampion: userRank === 1, isEuroQualified: userRank <= league.euroSlots,
      isRelegated: userRank > standings.length - league.relegSlots, relegatedNames: relegated, champions: champions,
      topScorer: topScorer ? { name: topScorer.name, goals: topScorer.goals, clubName: (db.clubs[topScorer.clubId] || {}).name } : null,
      topAssist: topAssist ? { name: topAssist.name, assists: topAssist.assists, clubName: (db.clubs[topAssist.clubId] || {}).name } : null
    };
  }

  function advanceSeasonRosterEvolution(db, userClubId) {
    var retiredList = [];
    var youthPromoted = [];

    Object.keys(db.players).forEach(function (pid) {
      var p = db.players[pid];
      if (!p) return;
      var club = p.clubId ? db.clubs[p.clubId] : null;
      var trainBonus = (club && club.facilities && club.facilities.training >= 4) ? 1 : 0;

      p.age += 1;
      if (p.age <= 22) {
        p.ovr = Math.min(94, p.ovr + 1 + Math.floor(Math.random() * 2) + (Math.random() < 0.35 + trainBonus * 0.25 ? 1 : 0));
      } else if (p.age <= 25) {
        if (Math.random() < 0.55) p.ovr = Math.min(94, p.ovr + 1);
      } else if (p.age >= 34) {
        p.ovr = Math.max(60, p.ovr - (1 + Math.floor(Math.random() * 2)));
      } else if (p.age >= 31 && Math.random() < 0.45) {
        p.ovr = Math.max(62, p.ovr - 1);
      }

      var ageFactor = p.age <= 23 ? 1.35 : (p.age <= 28 ? 1.05 : (p.age <= 32 ? 0.65 : 0.35));
      p.value = round1(Math.max(0.4, Math.pow(Math.max(1, p.ovr - 62), 1.85) * 0.08 * ageFactor));

      p.goals = 0; p.assists = 0; p.yellowCards = 0; p.redCards = 0;
      p.injuredWeeks = 0; p.stamina = 96; p.morale = 78;
      p.contractYears = Math.max(1, (p.contractYears || 2) - 1);

      if ((p.age >= 39 || (p.age >= 36 && Math.random() < 0.38)) && club && club.roster.length > 15) {
        club.roster = club.roster.filter(function (id) { return id !== pid; });
        if (club.id === userClubId) retiredList.push(p.name + ' (' + p.pos + ')');
        delete db.players[pid];
      }
    });

    var posPool = ['STP', 'SLB', 'SĞB', 'MDO', 'MO', 'MOO', 'SLK', 'SĞK', 'SNT'];
    Object.keys(db.clubs).forEach(function (cid) {
      var club = db.clubs[cid];
      club.stats = { played: 0, won: 0, drawn: 0, lost: 0, gf: 0, ga: 0, pts: 0 };
      club.seasonNetTransfer = 0;

      var acadLvl = club.facilities ? (club.facilities.academy || 1) : 1;
      var isTR = club.leagueId === 'super_lig';
      var baseOvr = Math.min(78, 63 + acadLvl * 2 + Math.floor(Math.random() * 4));
      var youth = global.GAME_DATA.generatePlayer(pickRandom(posPool), 18 + Math.floor(Math.random() * 2), baseOvr, isTR || Math.random() < 0.35, cid);
      db.players[youth.id] = youth;
      club.roster.push(youth.id);
      if (cid === userClubId) youthPromoted.push(youth.name + ' (' + youth.pos + ', OVR ' + youth.ovr + ')');

      var gkCount = club.roster.filter(function (id) { return db.players[id] && db.players[id].pos === 'KL'; }).length;
      if (gkCount < 2) {
        var gk = global.GAME_DATA.generatePlayer('KL', 19, Math.max(66, baseOvr), isTR, cid);
        db.players[gk.id] = gk;
        club.roster.push(gk.id);
      }

      ensureValidLineup(club, db.players, cid !== userClubId);
      recalcClubWageBill(club, db.players);
    });

    return { retiredList: retiredList, youthPromoted: youthPromoted };
  }

  global.GAME_AI = {
    getPositionCompatibility: getPositionCompatibility,
    getEffectiveOvr: getEffectiveOvr,
    getSlotInfo: getSlotInfo,
    recalcClubWageBill: recalcClubWageBill,
    autoPickLineup: autoPickLineup,
    ensureValidLineup: ensureValidLineup,
    getClubStrength: getClubStrength,
    initializeAllLineups: initializeAllLineups,
    generateLeagueFixtures: generateLeagueFixtures,
    generateAllFixtures: generateAllFixtures,
    isTransferWindowOpen: isTransferWindowOpen,
    getLeagueStandings: getLeagueStandings,
    getTopScorers: getTopScorers,
    getTopAssists: getTopAssists,
    findClubWeakestNeed: findClubWeakestNeed,
    executeTransfer: executeTransfer,
    evaluateTransferOffer: evaluateTransferOffer,
    processWeeklyAITransfers: processWeeklyAITransfers,
    applyIncomingOfferDecision: applyIncomingOfferDecision,
    createLiveMatch: createLiveMatch,
    simulateMatchMinute: simulateMatchMinute,
    makeLiveSubstitution: makeLiveSubstitution,
    fastFinishLiveMatch: fastFinishLiveMatch,
    finalizeMatch: finalizeMatch,
    simulateMatchInstant: simulateMatchInstant,
    simulateWeekBackgroundMatches: simulateWeekBackgroundMatches,
    recoverAllSquadsWeekly: recoverAllSquadsWeekly,
    processSeasonSummary: processSeasonSummary,
    advanceSeasonRosterEvolution: advanceSeasonRosterEvolution,
    getClubReputation: getClubReputation
  };
})(window);