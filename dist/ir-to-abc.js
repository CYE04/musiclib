/* ✦ Designed & Built by YuEn © 2025–2026 ✦ */

/* shared/ir-to-abc.js — IR（shared/jp-ir.js）→ ABC 文本
 *
 * 规格见 musiclib-react-migration/STAFF_MODE_PLAN.md §6。
 * 纯函数、无 DOM。渲染交给 abcjs。
 *
 * 时值：IR 用 1/32 为单位，所以 ABC 头写 `L:1/32`，数字可直接照抄。
 * 选 1/32 而不是 1/16 是因为曲库有附点十六分音符（1/16 下是 1.5，非整数）。
 */
(function (root, factory) {
  var mod = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = mod;
  if (root) root.CecpIrToAbc = mod;
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this), function () {
  'use strict';

  var SHARP_ORDER = ['F', 'C', 'G', 'D', 'A', 'E', 'B'];
  var FLAT_ORDER = ['B', 'E', 'A', 'D', 'G', 'C', 'F'];
  var KEY_ACC = {
    'C': 0, 'G': 1, 'D': 2, 'A': 3, 'E': 4, 'B': 5, 'F#': 6, 'C#': 7,
    'F': -1, 'Bb': -2, 'Eb': -3, 'Ab': -4, 'Db': -5, 'Gb': -6, 'Cb': -7
  };

  /** 调号给某个字母音的固有升降（G 大调里 F 是 +1）。 */
  function keySigAlter(key, letter) {
    var n = KEY_ACC[key];
    if (n == null) n = 0;
    if (n > 0) return SHARP_ORDER.slice(0, n).indexOf(letter) >= 0 ? 1 : 0;
    if (n < 0) return FLAT_ORDER.slice(0, -n).indexOf(letter) >= 0 ? -1 : 0;
    return 0;
  }

  function accSymbol(alter) {
    if (alter === 0) return '=';
    if (alter === 1) return '^';
    if (alter === 2) return '^^';
    if (alter === -1) return '_';
    if (alter === -2) return '__';
    return '';
  }

  /** 粗略视觉宽度（中文算 2，ASCII 算 1），用于超长副标题折行。 */
  function visualLen(str) {
    var w = 0;
    for (var i = 0; i < str.length; i++) w += (str.charCodeAt(i) > 0x2e7f ? 2 : 1);
    return w;
  }

  /** 把过长的副标题 / 信息行均衡折成多行 `T:`，避免在版面上左右被裁切。 */
  function wrapTitleLines(text, maxUnits) {
    var s = String(text || '').replace(/[\r\n]+/g, ' ').trim();
    if (!s) return [];
    var limit = maxUnits || 84;
    var total = visualLen(s);
    if (total <= limit) return [s];
    var linesCount = Math.ceil(total / limit);
    var target = Math.min(limit, Math.ceil(total / linesCount) + 4);
    var res = [], cur = '', curW = 0, lastBreak = -1;
    var BREAK_RE = /[\s）)】；;、，,]/;
    for (var i = 0; i < s.length; i++) {
      var ch = s.charAt(i);
      var cw = s.charCodeAt(i) > 0x2e7f ? 2 : 1;
      if (curW + cw > target && cur.length > 0) {
        if (lastBreak > Math.floor(cur.length * 0.55)) {
          res.push(cur.slice(0, lastBreak + 1).trim());
          cur = cur.slice(lastBreak + 1).replace(/^\s+/, '');
          curW = visualLen(cur);
        } else {
          res.push(cur.trim());
          cur = '';
          curW = 0;
        }
        lastBreak = -1;
      }
      if (!cur && ch === ' ') continue;
      cur += ch;
      curW += cw;
      if (BREAK_RE.test(ch)) lastBreak = cur.length - 1;
    }
    if (cur.trim()) res.push(cur.trim());
    return res;
  }

  /** 拍号每组默认连梁时值（1/32 单位）：6/8 等复拍子按三八拍=12，其余按四分拍=8。 */
  function beamGroupUnits(ts) {
    var p = String(ts || '4/4').split('/');
    var num = +p[0], den = +p[1];
    if (den === 8 && num > 0 && num % 3 === 0) return 12;
    return 8;
  }

  /** 是否允许参与符杠连梁（纯休止符或时值 >= 四分音符不连梁）。 */
  function isBeamable(ev) {
    if (!ev || ev.kind === 'rest' || ev.units >= 8 || !ev.pieces || !ev.pieces.length) return false;
    return ev.pieces[0].units < 8 && ev.pieces[ev.pieces.length - 1].units < 8;
  }
  /** 绝对音高 → ABC 音名。C4=`C`，C5=`c`，C6=`c'`，C3=`C,` */
  function abcNoteName(step, octave) {
    if (octave >= 5) {
      var s = step.toLowerCase();
      for (var i = 5; i < octave; i++) s += "'";
      return s;
    }
    var t = step;
    for (var j = octave; j < 4; j++) t += ',';
    return t;
  }

  function countMeasuresLyrics(measures) {
    var vc = 0;
    (measures || []).forEach(function (m) {
      (m.events || []).forEach(function (e) {
        if (!e.lyrics) return;
        for (var r = 0; r < e.lyrics.length; r++) if (e.lyrics[r]) vc = Math.max(vc, r + 1);
      });
    });
    return vc;
  }

  function renderMeasuresToAbc(measures, cfg) {
    var key = cfg.key;
    var shift = cfg.shift || 0;
    var wantLyrics = !!cfg.wantLyrics && cfg.verseCount > 0;
    var verseCount = wantLyrics ? cfg.verseCount : 0;
    var lineMode = cfg.lineMode || 'jianpu';
    var perLine = cfg.perLine || Infinity;
    var voicePrefix = cfg.voicePrefix || '';
    var lyricPrefix = Array.isArray(cfg.lyricPrefix) ? cfg.lyricPrefix : null;
    var upperMeasures = Array.isArray(cfg.sharedRestUpperMeasures) ? cfg.sharedRestUpperMeasures : null;
    var lines = [];
    var body = '', measuresOnLine = 0, curTs = cfg.initialTs || '4/4';
    var words = [];
    for (var vi = 0; vi < verseCount; vi++) words.push('');
    var accState = {};
    var usedPrefix = false;

    function flushLine() {
      if (!body.trim()) { body = ''; resetWords(); measuresOnLine = 0; return; }
      lines.push((voicePrefix ? voicePrefix : '') + body.trim());
      if (wantLyrics) {
        words.forEach(function (w, idx) {
          if (/[^*_|\s]/.test(w)) {
            var lineW = w.trim();
            if (!usedPrefix && lyricPrefix && lyricPrefix[idx]) {
              var pref = String(lyricPrefix[idx]).replace(/\s+/g, '\u00a0');
              lineW = lineW.replace(/^((?:[*_|]\s+)*)([^\s*_|\u00a0]+)/, function (_, lead, tok) {
                return lead + pref + '\u00a0' + tok;
              });
            }
            lines.push('w: ' + lineW);
          }
        });
        usedPrefix = true;
      }
      body = ''; resetWords(); measuresOnLine = 0;
    }
    function resetWords() { for (var q = 0; q < words.length; q++) words[q] = ''; }

    var lastSrcLine = null;
    var carryOpen = 'none', carryVolta = null;
    (measures || []).forEach(function (m, mi) {
      if (!m.events.length) {
        if (m.openBarline && m.openBarline !== 'none') carryOpen = m.openBarline;
        if (m.volta) carryVolta = m.volta;
        return;
      }
      var openBar = (m.openBarline && m.openBarline !== 'none') ? m.openBarline : carryOpen;
      carryOpen = 'none';
      var voltaVal = m.volta || carryVolta;
      carryVolta = null;

      if (lineMode === 'jianpu' && m.srcLine && lastSrcLine && m.srcLine !== lastSrcLine) flushLine();
      if (m.srcLine) lastSrcLine = m.srcLine;

      if (m.timeSign !== curTs) { body += '[M:' + m.timeSign + ']'; curTs = m.timeSign; }
      if (openBar === 'repeat-start') {
        body = body.replace(/ \| $/, ' ');
        body += '|:';
      }
      if (voltaVal) {
        var vl = String(voltaVal);
        if (/^[0-9]+([,\-][0-9]+)*$/.test(vl)) body += '[' + vl + ' ';
        else body += '"^' + vl.replace(/"/g, '') + '"';
      }
      accState = {};

      var grp = beamGroupUnits(m.timeSign || curTs);
      var isFourFour = String(m.timeSign || curTs) === '4/4';
      var hasLyrics = wantLyrics && m.events.some(function (ev) { return ev.lyrics && ev.lyrics.some(Boolean); });
      var starts = [], pos = 0;
      for (var si = 0; si < m.events.length; si++) { starts.push(pos); pos += m.events[si].units; }
      var upperRestAt = null;
      if (upperMeasures && upperMeasures[mi] && Array.isArray(upperMeasures[mi].events)) {
        upperRestAt = {};
        var upos = 0;
        upperMeasures[mi].events.forEach(function (ue) {
          if (ue.kind === 'rest' || !ue.pitches.length) upperRestAt[upos + ':' + ue.units] = true;
          upos += ue.units;
        });
      }
      var halfFull8ths = [false, false];
      if (isFourFour && !hasLyrics) {
        for (var h = 0; h < 2; h++) {
          var hStart = h * 16, hEnd = hStart + 16, count8 = 0, ok8 = true;
          for (var ei2 = 0; ei2 < m.events.length; ei2++) {
            var ev2 = m.events[ei2], s2 = starts[ei2], e2 = s2 + ev2.units;
            if (e2 <= hStart || s2 >= hEnd) continue;
            if (s2 < hStart || e2 > hEnd || !isBeamable(ev2) || ev2.units !== 4 || (ei2 > 0 && s2 > hStart && ev2.beamBreakBefore)) {
              ok8 = false; break;
            }
            count8++;
          }
          halfFull8ths[h] = ok8 && count8 === 4;
        }
      }
      function canBeamTogether(i) {
        var a = m.events[i - 1], b = m.events[i];
        if (!isBeamable(a) || !isBeamable(b) || b.beamBreakBefore) return false;
        var sa = starts[i - 1], sb = starts[i];
        if (Math.floor(sa / grp) === Math.floor(sb / grp) &&
            Math.floor((sb + b.units - 1) / grp) === Math.floor(sb / grp)) return true;
        if (isFourFour && !hasLyrics && a.units === 4 && b.units === 4 &&
            Math.floor(sa / 16) === Math.floor(sb / 16) && halfFull8ths[Math.floor(sa / 16)]) return true;
        return false;
      }

      m.events.forEach(function (e, ei) {
        if (ei > 0 && !canBeamTogether(ei)) body += ' ';
        if (e.chordSymbol) {
          String(e.chordSymbol).split(',').map(function (chord) { return chord.trim(); }).filter(Boolean).reverse().forEach(function (chord) {
            body += '"' + chord.replace(/"/g, '') + '"';
          });
        }
        (e.slurStarts || []).forEach(function () { body += '('; });
        if (e.fermata) body += 'H';
        if (e.gracePitches && e.gracePitches.length) {
          var gNotes = e.gracePitches.map(function (gp) {
            var gOct = gp.octave + shift;
            var gWant = gp.alter;
            var gHave = (accState[gp.step + gOct] !== undefined) ? accState[gp.step + gOct] : keySigAlter(key, gp.step);
            var gAcc = '';
            if (gWant !== gHave) { gAcc = accSymbol(gWant); accState[gp.step + gOct] = gWant; }
            var gDur = (gp.underlines >= 3) ? '/4' : ((gp.underlines && gp.underlines < 2) ? '' : '/2');
            return gAcc + abcNoteName(gp.step, gOct) + gDur;
          }).join('');
          body += '{' + gNotes + '}';
        }

        e.pieces.forEach(function (piece, pi) {
          var head = '';
          if (e.kind === 'rest' || !e.pitches.length) {
            var restSym = (upperRestAt && upperRestAt[starts[ei] + ':' + e.units]) ? 'x' : 'z';
            head = restSym + (piece.units === 1 ? '' : piece.units);
          } else {
            var parts = e.pitches.map(function (p) {
              var oct = p.octave + shift;
              var want = p.alter;
              var have = (accState[p.step + oct] !== undefined) ? accState[p.step + oct] : keySigAlter(key, p.step);
              var acc = '';
              if (want !== have) { acc = accSymbol(want); accState[p.step + oct] = want; }
              return acc + abcNoteName(p.step, oct);
            });
            head = (parts.length > 1 ? '[' + parts.join('') + ']' : parts[0]) + (piece.units === 1 ? '' : piece.units);
          }
          body += head;
          if (pi < e.pieces.length - 1) body += '-';
        });

        if (e.tieStart) body += '-';
        (e.slurStops || []).forEach(function () { body += ')'; });

        if (wantLyrics && e.kind !== 'rest') {
          for (var vr = 0; vr < verseCount; vr++) {
            var syl = (e.lyrics && e.lyrics[vr]) ? String(e.lyrics[vr]) : null;
            words[vr] += (e._melisma ? '_' : (syl || '*')) + ' ';
          }
        }
      });
      if (m.events.length) body += ' ';

      var close = m.closeBarline;
      body += (close === 'double' ? '|| ' : close === 'final' ? '|] '
        : close === 'repeat-end' ? ':| ' : '| ');
      if (wantLyrics) for (var wb = 0; wb < verseCount; wb++) words[wb] += '| ';
      measuresOnLine++;
      if (measuresOnLine >= perLine) flushLine();
    });
    flushLine();
    return lines;
  }

  function isPianoRightLabel(label) {
    var s = String(label || '').trim(), u = s.toUpperCase();
    return u === 'RH' || u === 'PNO R' || u === 'PIANO R' || /^RH\d*$/.test(u) || /右手/.test(s);
  }
  function isPianoLeftLabel(label) {
    var s = String(label || '').trim(), u = s.toUpperCase();
    return u === 'LH' || u === 'PNO L' || u === 'PIANO L' || /^LH\d*$/.test(u) || /左手/.test(s);
  }

  function extractLyricsFingerprint(measures) {
    var out = [];
    (measures || []).forEach(function (m) {
      (m.events || []).forEach(function (e) {
        if (e.lyrics && e.lyrics.length) out.push(e.lyrics.join('\u0001'));
      });
    });
    return out.join('|');
  }

  function buildAbcSystemPlan(voices, layout) {
    var stemByVoice = {};
    var suppressLyricByVoice = {};
    var sharedRestUpperByVoice = {};
    var labelOverrideByVoice = {};
    var hasCustomLabel = {};
    var soloVoices = [];
    var choirVoices = [];
    var pianoVoices = [];
    voices.forEach(function (v) {
      if (v.group === 'solo') soloVoices.push(v);
      else if (v.group === 'piano') pianoVoices.push(v);
      else choirVoices.push(v);
    });

    if (pianoVoices.length === 2 && isPianoRightLabel(pianoVoices[0].label) && isPianoLeftLabel(pianoVoices[1].label)) {
      labelOverrideByVoice[pianoVoices[0].id] = 'Piano';
      hasCustomLabel[pianoVoices[0].id] = true;
      labelOverrideByVoice[pianoVoices[1].id] = '';
      hasCustomLabel[pianoVoices[1].id] = true;
    }

    var tokens = [];
    function condenseClefBand(bandVoices, canMerge) {
      if (!bandVoices.length) return [];
      var trebles = bandVoices.filter(function (v) { return v.clef !== 'bass'; });
      var basses = bandVoices.filter(function (v) { return v.clef === 'bass'; });
      function emitSub(sub) {
        if (!sub.length) return [];
        if (canMerge && sub.length >= 2) {
          var firstPrint = extractLyricsFingerprint(sub[0].measures);
          sub.forEach(function (v, idx) {
            stemByVoice[v.id] = idx === 0 ? 'up' : 'down';
            if (idx > 0) {
              sharedRestUpperByVoice[v.id] = sub[0];
              if (firstPrint) {
                var subPrint = extractLyricsFingerprint(v.measures);
                if (subPrint && subPrint === firstPrint) suppressLyricByVoice[v.id] = true;
              }
            }
          });
          return ['(' + sub.map(function (v) { return v.id; }).join(' ') + ')'];
        }
        return sub.map(function (v) { return v.id; });
      }
      return emitSub(trebles).concat(emitSub(basses));
    }

    if (layout === 'open') {
      soloVoices.forEach(function (v) { tokens.push(v.id); });
      if (choirVoices.length >= 2) tokens.push('[' + choirVoices.map(function (v) { return v.id; }).join(' ') + ']');
      else if (choirVoices.length === 1) tokens.push(choirVoices[0].id);
      if (pianoVoices.length >= 2) tokens.push('{' + pianoVoices.map(function (v) { return v.id; }).join(' ') + '}');
      else if (pianoVoices.length === 1) tokens.push(pianoVoices[0].id);
    } else {
      soloVoices.forEach(function (v) { tokens.push(v.id); });
      var choirStaffs = condenseClefBand(choirVoices, true);
      if (choirStaffs.length >= 2) {
        tokens.push((pianoVoices.length ? '[' : '{') + choirStaffs.join(' ') + (pianoVoices.length ? ']' : '}'));
      } else if (choirStaffs.length === 1) {
        tokens.push(choirStaffs[0]);
      }
      var pianoStaffs = condenseClefBand(pianoVoices, true);
      if (pianoStaffs.length >= 2) tokens.push('{' + pianoStaffs.join(' ') + '}');
      else if (pianoStaffs.length === 1) tokens.push(pianoStaffs[0]);
    }

    return {
      scoreLine: '%%score ' + tokens.join(' '),
      stemByVoice: stemByVoice,
      suppressLyricByVoice: suppressLyricByVoice,
      sharedRestUpperByVoice: sharedRestUpperByVoice,
      labelOverrideByVoice: labelOverrideByVoice,
      hasCustomLabel: hasCustomLabel
    };
  }

  function buildMultiPartScoreDirective(voices, opts) {
    var layout = (opts && opts.layout === 'open') ? 'open' : 'condensed';
    return buildAbcSystemPlan(voices, layout).scoreLine;
  }

  function irToAbcSystems(ir, opts) {
    opts = opts || {};
    if (!ir || !ir.meta || !ir.meta.multiPart || !Array.isArray(ir.systems) || !ir.systems.length) {
      return [irToAbc(ir, opts)];
    }
    var key = ir.meta.key;
    var globalShift = (opts.octaveShift == null) ? (ir.meta.octaveShift || 0) : opts.octaveShift;
    var wantLyricsBase = (opts.lyrics !== false) && ir.meta.lyricsAvailable !== 'none';
    var stretch = (opts.stretchLast === undefined) ? 0.38 : opts.stretchLast;
    var layout = (opts.layout === 'open') ? 'open' : 'condensed';

    return ir.systems.map(function (sys, sysIdx) {
      var out = [];
      if (stretch !== false) out.push('%%stretchlast ' + (stretch === true ? 'true' : stretch));
      var multi = sys.voices.length > 1;
      var plan = multi ? buildAbcSystemPlan(sys.voices, layout) : null;
      if (multi && wantLyricsBase) {
        var hasUpperLyrics = sys.voices.some(function (v, vi) {
          if (vi >= sys.voices.length - 1) return false;
          if (plan && plan.suppressLyricByVoice[v.id]) return false;
          return countMeasuresLyrics(v.measures) > 0;
        });
        if (hasUpperLyrics) out.push('%%sysstaffsep 54');
      }
      out.push('X:1');
      if (sysIdx === 0) {
        out.push('%%titlefont serif 30');
        out.push('%%subtitlefont sans-serif 13');
        out.push('%%composerfont sans-serif 11');
        out.push('T:' + (ir.meta.title || '').replace(/[\r\n]/g, ' '));
        [ir.meta.titleEn, ir.meta.artist, ir.meta.sub].forEach(function (text) {
          if (!text) return;
          wrapTitleLines(text, 84).forEach(function (line) { out.push('T:' + line); });
        });
        var lyricist = String(ir.meta.lyricist || '').replace(/[\r\n]/g, ' ');
        var composer = String(ir.meta.composer || '').replace(/[\r\n]/g, ' ');
        var credits = lyricist && lyricist === composer ? '词曲：' + lyricist : [lyricist ? '作词：' + lyricist : '', composer ? '作曲：' + composer : ''].filter(Boolean).join(' / ');
        if (credits) out.push('C:' + credits);
        out.push('Q:1/4=' + (ir.meta.bpm || 72));
      }
      var firstM = sys.voices[0] && sys.voices[0].measures && sys.voices[0].measures[0];
      var sysTs = (firstM && firstM.timeSign) || ir.meta.timeSign || '4/4';
      out.push('M:' + sysTs);
      out.push('L:1/32');
      out.push('K:' + key);

      if (multi) {
        out.push(plan.scoreLine);
        sys.voices.forEach(function (v) {
          var rawName = plan.hasCustomLabel[v.id] ? plan.labelOverrideByVoice[v.id] : v.label;
          var vName = String(rawName || '').replace(/"/g, '');
          var stemOpt = plan.stemByVoice[v.id] ? (' stem=' + plan.stemByVoice[v.id]) : '';
          out.push('V:' + v.id + (vName ? ' name="' + vName + '"' : '') + ' clef=' + (v.clef || 'treble') + stemOpt);
        });
      } else if (sys.voices[0] && sys.voices[0].clef && sys.voices[0].clef !== 'treble') {
        out.push('V:' + sys.voices[0].id + ' clef=' + sys.voices[0].clef);
      }

      var firstLyricVoiceIdx = -1;
      if (wantLyricsBase) {
        for (var lvi = 0; lvi < sys.voices.length; lvi++) {
          var lv = sys.voices[lvi];
          if (plan && plan.suppressLyricByVoice[lv.id]) continue;
          if (countMeasuresLyrics(lv.measures) > 0) { firstLyricVoiceIdx = lvi; break; }
        }
      }

      sys.voices.forEach(function (v, vi) {
        var suppressLy = !!(plan && plan.suppressLyricByVoice[v.id]);
        var vc = (wantLyricsBase && !suppressLy) ? countMeasuresLyrics(v.measures) : 0;
        var vLyricPrefix = (Array.isArray(v.lyricPrefix) && v.lyricPrefix.length)
          ? v.lyricPrefix
          : ((vi === firstLyricVoiceIdx && sys.lyricPrefix) ? sys.lyricPrefix : null);
        var vLines = renderMeasuresToAbc(v.measures, {
          key: key,
          shift: globalShift + (v.octaveShift || 0),
          wantLyrics: wantLyricsBase && !suppressLy && vc > 0,
          verseCount: vc,
          initialTs: sysTs,
          lineMode: 'auto',
          perLine: Infinity,
          voicePrefix: multi ? ('[V:' + v.id + '] ') : '',
          lyricPrefix: vLyricPrefix,
          sharedRestUpperMeasures: (plan && plan.sharedRestUpperByVoice[v.id]) ? plan.sharedRestUpperByVoice[v.id].measures : null
        });
        vLines.forEach(function (ln) { out.push(ln); });
      });
      return out.join('\n') + '\n';
    });
  }

  /**
   * @param {object} ir  jp-ir 产出的 IR
   * @param {object} [opts] { octaveShift:number|null, lyrics:boolean, wrapMeasures:number }
   */
  function irToAbc(ir, opts) {
    opts = opts || {};
    if (ir && ir.meta && ir.meta.multiPart && Array.isArray(ir.systems) && ir.systems.length) {
      return irToAbcSystems(ir, opts).join('\n');
    }
    var key = ir.meta.key;
    var shift = (opts.octaveShift == null) ? (ir.meta.octaveShift || 0) : opts.octaveShift;
    /* 歌词默认**开**。strict 歌是精确对位；非 strict 歌走「括号组=一字多音」规则，
       实测 97.1% 精确（见 jp-ir 的 assignLooseLyrics）。 */
    var wantLyrics = (opts.lyrics !== false) && ir.meta.lyricsAvailable !== 'none';
    /* 有几段词：扫一遍看哪几行有内容 */
    var verseCount = 0;
    if (wantLyrics) {
      ir.sections.forEach(function (sec) {
        verseCount = Math.max(verseCount, countMeasuresLyrics(sec.measures));
      });
    }
    if (!verseCount) wantLyrics = false;
    var lineMode = opts.lineBreaks || 'jianpu';
    var perLine = opts.wrapMeasures || Infinity;

    var out = [];
    var stretch = (opts.stretchLast === undefined) ? 0.38 : opts.stretchLast;
    if (stretch !== false) out.push('%%stretchlast ' + (stretch === true ? 'true' : stretch));
    out.push('X:1');
    out.push('%%titlefont serif 30');
    out.push('%%subtitlefont sans-serif 13');
    out.push('%%composerfont sans-serif 11');
    out.push('T:' + (ir.meta.title || '').replace(/[\r\n]/g, ' '));
    [ir.meta.titleEn, ir.meta.artist, ir.meta.sub].forEach(function (text) {
      if (!text) return;
      wrapTitleLines(text, 84).forEach(function (line) { out.push('T:' + line); });
    });
    var lyricist=String(ir.meta.lyricist||'').replace(/[\r\n]/g,' '),composer=String(ir.meta.composer||'').replace(/[\r\n]/g,' ');
    var credits=lyricist&&lyricist===composer?'词曲：'+lyricist:[lyricist?'作词：'+lyricist:'',composer?'作曲：'+composer:''].filter(Boolean).join(' / ');
    if(credits)out.push('C:'+credits);
    out.push('M:' + ir.meta.timeSign);
    out.push('L:1/32');
    out.push('Q:1/4=' + (ir.meta.bpm || 72));
    out.push('K:' + key);

    ir.sections.forEach(function (sec) {
      if (sec.name && sec.name.trim() !== String(ir.meta.title || '').trim()) out.push('%%text ' + sec.name.replace(/[\r\n]/g, ' '));
      renderMeasuresToAbc(sec.measures, {
        key: key,
        shift: shift,
        wantLyrics: wantLyrics,
        verseCount: verseCount,
        initialTs: ir.meta.timeSign,
        lineMode: lineMode,
        perLine: perLine
      }).forEach(function (ln) { out.push(ln); });
    });

    return out.join('\n') + '\n';
  }

  return { irToAbc: irToAbc, irToAbcSystems: irToAbcSystems, keySigAlter: keySigAlter, abcNoteName: abcNoteName };
});
