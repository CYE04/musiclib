/* ✦ Designed & Built by YuEn © 2025–2026 ✦ */

/* shared/jp-ir.js — 简谱 JSON → 五线谱语义模型（IR）的纯函数层
 *
 * 作用：把一首歌的 `n` / `chord` / `lyric*` 翻译成「小节 → 事件」的语义模型，
 * 供五线谱渲染（ABC / MusicXML / MIDI 适配器）消费。
 * 纯函数、无 DOM、无副作用、**绝不修改入参**。
 *
 * 规格：见 musiclib-react-migration/STAFF_MODE_PLAN.md §4（IR 结构）与 §5（六个硬点）。
 * 进度与决策：见 musiclib-react-migration/STAFF_MODE_MEMORY.md。
 *
 * ┌────────────────────────────────────────────────────────────────────────┐
 * │ ⚠️ 音位分词一律走 shared/strict-align.js 的 tokenizeN / splitSlots，       │
 * │   **本文件只读不改它**。那份与三份 renderNStr 逐字节对应，四处同步。        │
 * │ ⚠️ 本文件不属于「三宿主逐字节内联」的共享块体系 —— 它是独立 <script>，      │
 * │   没有同步义务。若将来要内联进 musictool，才需遵守「块内禁止反斜杠」的约定。  │
 * └────────────────────────────────────────────────────────────────────────┘
 *
 * 时值单位：**1 个单位 = 1/32 音符**。四分音符 = 8。
 * 选 1/32 而不是 1/16，是因为曲库里有附点十六分音符（`3·__` 等 5 处），
 * 在 1/16 基准下它 = 1.5 个单位，不是整数。见 PLAN §6.1。
 */
(function (root, factory) {
  var SA = null;
  if (typeof module !== 'undefined' && module.exports) SA = require('./strict-align.js');
  else if (root) SA = root.CecpStrictAlign;
  var mod = factory(SA);
  if (typeof module !== 'undefined' && module.exports) module.exports = mod;
  if (root) root.CecpJpIR = mod;
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this), function (SA) {
  'use strict';

  if (!SA) throw new Error('jp-ir: 需要先加载 shared/strict-align.js');

  /* ── 常量 ─────────────────────────────────────────────────────────────── */

/* Keep lyric / lyric2 / lyricN compatible, including empty intermediate lanes. */
function songLyricKeys(seg){
  var last=1;
  Object.keys(seg||{}).forEach(function(key){
    if(/^lyric([2-9]|[1-9][0-9]+)$/.test(key))last=Math.max(last,Number(key.slice(5)));
  });
  var keys=['lyric'];
  for(var i=2;i<=last;i++)keys.push('lyric'+i);
  return keys;
}
function songLyricRows(seg){
  return songLyricKeys(seg).map(function(key){return seg[key]==null?'':String(seg[key]);});
}

  var Q = 8;                                    // 四分音符 = 8 个 1/32 单位
  var LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
  var LETTER_PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  var MAJOR_STEPS = [0, 2, 4, 5, 7, 9, 11];     // 大调各音级相对主音的半音数
  var ACC_ALTER = { '#': 1, '♯': 1, 'b': -1, '♭': -1, '=': 0, '♮': 0, '': null };

  /* 可用单个音符符号表达的时值（1/32 单位）。附点由 dots 字段表示。 */
  var DURABLE = [
    { d: 64, dots: 0 }, { d: 48, dots: 1 }, { d: 32, dots: 0 }, { d: 24, dots: 1 },
    { d: 16, dots: 0 }, { d: 12, dots: 1 }, { d: 8, dots: 0 }, { d: 6, dots: 1 },
    { d: 4, dots: 0 }, { d: 3, dots: 1 }, { d: 2, dots: 0 }, { d: 1, dots: 0 }
  ];

  /* 与 strict-align.js 的 isBarNavTok 同一套表（那边没导出，这里照抄，不改那边） */
  var BARS = { '|': 1, '||': 1, '||/': 1, '|]': 1, '|:': 1, ':|': 1, '|:|': 1 };
  var NAVS = ['fine', 'dc', 'ds', 'coda', 'segno'];

  /* ── 小工具 ───────────────────────────────────────────────────────────── */

  function normKey(k) {
    var m = String(k == null ? '' : k).trim().match(/^([A-Ga-g])([#b♯♭]?)$/);
    if (!m) return null;
    var letter = m[1].toUpperCase();
    var acc = m[2].replace('♯', '#').replace('♭', 'b');
    return { letter: letter, acc: acc, pc: (LETTER_PC[letter] + (acc === '#' ? 1 : acc === 'b' ? -1 : 0) + 12) % 12 };
  }

  /* 和弦名清洗：`{sp}`（CECP-SONG-EXT 的显式占位符）与 `ㅤ`(U+3164)/全角空格
     都是**排版占位**，不是和弦的一部分。不洗掉会渲染成 `Dm7{sp}`、`{sp}{sp}{sp}G`。 */
  function cleanChord(t) {
    var v = String(t == null ? '' : t).replace(/\{sp\}/g, '').replace(/[\u3164\u3000\s]+/g, '').trim();
    return v || null;
  }

  function parseTimeSign(ts) {
    var v = SA._timeSign.normalizeTimeSignValue(ts);
    if (!v) return null;
    var p = v.split('/');
    return { text: v, num: +p[0], den: +p[1], unitsPerMeasure: (+p[0]) * (32 / (+p[1])) };
  }

  /** 拆出小节线 / 导航记号。返回 {bar, nav} —— 任一可为 null。 */
  function splitBarNav(tk) {
    var t = String(tk == null ? '' : tk);
    if (BARS[t]) return { bar: t, nav: null };
    for (var i = 0; i < NAVS.length; i++) {
      var n = NAVS[i];
      if (t.length > n.length && t.slice(-n.length).toLowerCase() === n) {
        var pre = t.slice(0, t.length - n.length);
        if (BARS[pre]) return { bar: pre, nav: n };
        if (pre === '*') return { bar: null, nav: n };
      }
      if (t.toLowerCase() === n) return { bar: null, nav: n };
    }
    return { bar: null, nav: null };
  }

  function barlineRole(bar) {
    switch (bar) {
      case '||': return { close: 'double', open: 'none' };
      case '||/': case '|]': return { close: 'final', open: 'none' };
      case '|:': return { close: 'normal', open: 'repeat-start' };
      case ':|': return { close: 'repeat-end', open: 'none' };
      case '|:|': return { close: 'repeat-end', open: 'repeat-start' };
      default: return { close: 'normal', open: 'none' };
    }
  }

  /* ── 音位 token 解析 ──────────────────────────────────────────────────── */

  /* 音符：[临时记号] 数字 [八度记号] [附点] [下划线] [附点] [延长记号]
     附点允许出现在下划线前或后（曲库两种写法都有：`5·_` 与 `5_·`）。 */
  var NOTE_RE = /^([#b=♯♭♮]?)([0-7])([',’]*)(·?)(_{0,3})(·?)(\^?)$/;

  function parseGracePrefixIR(raw) {
    var s = String(raw || ''), out = [], i = 0;
    while (i < s.length) {
      var ch = s.charAt(i);
      if (ch.charCodeAt(0) <= 32 || ch === '/') { i++; continue; }
      var acc = '';
      if (ch === '#' || ch === 'b' || ch === '=' || ch === '♯' || ch === '♭' || ch === '♮') {
        acc = ch.replace('♯', '#').replace('♭', 'b').replace('♮', '=');
        i++;
        if (i >= s.length) break;
        ch = s.charAt(i);
      }
      if (ch < '1' || ch > '7') { i++; continue; }
      var degree = +ch; i++;
      var oct = 0, uline = 0, hasU = false;
      while (i < s.length) {
        var c = s.charAt(i);
        if (c === "'" || c === '’') { oct++; i++; }
        else if (c === ',') { oct--; i++; }
        else if (c === '_') { uline++; hasU = true; i++; }
        else if (c === '·') { i++; }
        else break;
      }
      if (!hasU) uline = 2;
      out.push({ degree: degree, octaveMarks: oct, accidental: acc, underlines: uline > 3 ? 3 : uline });
    }
    return out;
  }

  /**
   * 解析一个音位 token。返回 null 表示无法识别（调用方要记 warning）。
   * @returns {{kind:'note'|'rest'|'spacer'|'dash', units:number, dots:0|1,
   *            degree?:number, octaveMarks?:number, accidental?:string, fermata?:boolean,
   *            graces?:Array<{degree:number,octaveMarks:number,accidental:string,underlines:number}>}}
   */
  function parseSlotToken(tok) {
    var t = String(tok == null ? '' : tok).trim();
    if (!t) return null;
    var graces = null;
    if (t.charAt(0) === '{') {
      var gEnd = t.indexOf('}');
      if (gEnd > 1) {
        var gList = parseGracePrefixIR(t.slice(1, gEnd));
        if (gList.length) {
          graces = gList;
          t = t.slice(gEnd + 1).trim();
          if (!t) return { kind: 'spacer', units: 0, dots: 0, underlines: 0, graces: graces };
        }
      }
    }
    if (t === '-') return { kind: 'dash', units: Q, dots: 0 };

    var cue = false;
    if (t.length >= 3 && t.charAt(0) === '(' && t.charAt(t.length - 1) === ')') {
      cue = true;
      t = t.slice(1, -1).trim();
    }

    var m = t.match(/^sp(_{0,3})$/);
    if (m) return { kind: 'spacer', units: 0, dots: 0, underlines: m[1].length };

    m = t.match(NOTE_RE);
    if (!m) return null;
    var acc = m[1], degree = +m[2], octStr = m[3];
    var dotted = !!(m[4] || m[6]);
    var underlines = m[5].length;
    var fermata = !!m[7];

    var units = Q >> underlines;                 // 8 / 4 / 2 / 1
    var dots = dotted ? 1 : 0;
    if (dotted) units = units * 1.5;             // 1/32 基准下：4/8/16分恒为整数；附点32分=1.5（由 splitDurable 报 DUR_UNREPRESENTABLE）

    var oct = 0;
    for (var i = 0; i < octStr.length; i++) oct += (octStr[i] === ',') ? -1 : 1;

    var res = {
      kind: degree === 0 ? 'rest' : 'note',
      units: units, dots: dots, degree: degree, octaveMarks: oct,
      accidental: acc.replace('♯', '#').replace('♭', 'b').replace('♮', '='),
      fermata: fermata
    };
    if (cue) res.cue = true;
    if (graces) res.graces = graces;
    return res;
  }

  /** 音级 + 八度 + 临时记号 → 绝对音高。主音落在第 4 八度。 */
  function pitchOf(parsed, keyInfo) {
    var tonicLetterIdx = LETTERS.indexOf(keyInfo.letter);
    var absLetterIdx = tonicLetterIdx + (parsed.degree - 1) + 7 * parsed.octaveMarks;
    var step = LETTERS[((absLetterIdx % 7) + 7) % 7];
    var octave = 4 + Math.floor(absLetterIdx / 7);

    var explicit = ACC_ALTER[parsed.accidental];
    var pc = (keyInfo.pc + MAJOR_STEPS[parsed.degree - 1] + (explicit || 0) + 120) % 12;
    if (explicit === 0) pc = (LETTER_PC[step] + 120) % 12;      // `=` 还原号：就是本位音

    var alter = pc - LETTER_PC[step];
    while (alter > 6) alter -= 12;
    while (alter < -6) alter += 12;

    return {
      step: step, alter: alter, octave: octave,
      midi: (octave + 1) * 12 + LETTER_PC[step] + alter,
      explicitAccidental: parsed.accidental || null
    };
  }

  /* ── 和弦移调 ─────────────────────────────────────────────────────────
     ⚠️ 以下函数**逐字照抄** musiclib.js 的同名函数（parseKeyName / needFlat /
     trKeyName / trBass L5887–5910，isChordLikeToken / trChordToken L9424–9445），
     只把 const/箭头函数改写成 ES5。目的：五线谱上的和弦与简谱**逐字一致**。
     tools/staff-ir.test.js 的「和弦移调一致性」会从 musiclib.js 抽出原函数，
     对全曲库每个和弦 × 12 个移调量 × ♭/# 两种写法逐一比对，改了这里必须过那条。 */
  var CH_NOTE_MAP = { C: 0, 'B#': 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, Fb: 4, 'E#': 5, F: 5,
    'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11, Cb: 11 };
  var CH_NOTES_SHARP = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  var CH_NOTES_FLAT = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
  var CH_FLAT_KEYS = { F: 1, Bb: 1, Eb: 1, Ab: 1, Db: 1, Gb: 1, Cb: 1 };
  var CH_USE_FLAT_MINOR_ROOTS = { D: 1, G: 1, C: 1, F: 1, Bb: 1, Eb: 1 };
  function chParseKeyName(key) {
    var k = (key || '').trim();
    if (!k) return { root: 'C', suf: '' };
    var m = k.match(/^([A-G](?:#|b)?)(.*)$/);
    if (!m) return { root: k, suf: '' };
    return { root: m[1], suf: m[2] || '' };
  }
  function chNeedFlat(root, suf) {
    var minor = /m(?!aj)/i.test(suf);
    if (minor) return !!CH_USE_FLAT_MINOR_ROOTS[root];
    return !!CH_FLAT_KEYS[root];
  }
  function chTrKeyName(key, st, useFlat) {
    var pk = chParseKeyName(key), root = pk.root, suf = pk.suf;
    if (CH_NOTE_MAP[root] === undefined) return key;
    var n = (CH_NOTE_MAP[root] + st + 120) % 12;
    var flat = (useFlat !== undefined) ? useFlat : chNeedFlat(root, suf);
    var nr = flat ? CH_NOTES_FLAT[n] : CH_NOTES_SHARP[n];
    return nr + suf;
  }
  function chTrBass(bass, st, useFlat) { return chTrKeyName(bass, st, useFlat); }
  function chIsChordLikeToken(token) {
    var s = String(token || '').trim();
    var i = 0;
    while (i < s.length && s.charAt(i) === '(') i++;
    var ch = s.charAt(i);
    if (ch < 'A' || ch > 'G') return false;
    var j = i + 1;
    var nx = s.charAt(j);
    if (nx === '#' || nx === 'b') j++;
    var after = s.charAt(j);
    if (after >= 'a' && after <= 'z' && 'msad'.indexOf(after) < 0) return false;
    return true;
  }
  function trChordToken(ch, st, useFlat) {
    var raw = String(ch || '');
    if (!chIsChordLikeToken(raw)) return raw;
    var m = raw.match(/^([A-G](?:#|b)?)([^A-G]*)(.*)$/);
    if (m && m[1] && !m[3]) {
      var rest = m[2] || '';
      rest = rest.replace(/\/\s*([A-G](?:#|b)?)/g, function (a, b) { return '/' + chTrBass(b, st, useFlat); });
      return chTrKeyName(m[1], st, useFlat) + rest;
    }
    return raw.replace(/(^|[^A-Za-z#b])([A-G](?:#|b)?)(maj|min|dim|aug|sus|add|m(?!aj)|[0-9+\-#b°øº⁰¹²³⁴⁵⁶⁷⁸⁹]*)(\/\s*([A-G](?:#|b)?))?(?=$|[^A-Za-z#b])/g,
      function (_, lead, root, suf, bassPart, bassRoot) {
        var out = chTrKeyName(root, st, useFlat) + (suf || '');
        if (bassPart) out += '/' + chTrBass(bassRoot, st, useFlat);
        return lead + out;
      });
  }

  /** 两个事件的音高是否完全相同（延音线成立的前提）。 */
  function samePitchEvents(a, b) {
    if (!a || !b) return false;
    if (!a.pitches.length || a.pitches.length !== b.pitches.length) return false;
    return a.pitches.every(function (p, k) {
      var q = b.pitches[k];
      return p.step === q.step && p.alter === q.alter && p.octave === q.octave;
    });
  }

  /** 把一个时值拆成「可用单音符表达」的片段序列（跨片段用 tie 连）。 */
  function splitDurable(units) {
    var out = [], left = units, guard = 0;
    while (left > 0 && guard++ < 16) {
      var picked = null;
      for (var i = 0; i < DURABLE.length; i++) {
        if (DURABLE[i].d <= left) { picked = DURABLE[i]; break; }
      }
      if (!picked) break;
      out.push({ units: picked.d, dots: picked.dots });
      left -= picked.d;
    }
    return { pieces: out, remainder: left };
  }

  /* ── 主转换 ───────────────────────────────────────────────────────────── */

  function inferPartStaffProps(partObj) {
    var label = String((partObj && partObj.part) || '').trim();
    var u = label.toUpperCase();
    var isBass = u === 'T' || u === 'B' || u === 'T/B' || u.indexOf('T/') === 0 ||
      u.indexOf('/B') >= 0 || /^男/.test(label) || /^T\d+$/.test(u) || /^B\d+$/.test(u) ||
      u === 'LH' || u === 'PNO L' || u === 'PIANO L' || /^LH\d*$/.test(u) || /左手/.test(label);
    return {
      clef: (partObj && partObj.clef) || (isBass ? 'bass' : 'treble'),
      octaveShift: (partObj && typeof partObj.octaveShift === 'number') ? partObj.octaveShift : (isBass ? -1 : 0)
    };
  }

  function songHasParts(song) {
    return !!(song && Array.isArray(song.sections) && song.sections.some(function (sec) {
      return Array.isArray(sec && sec.lines) && sec.lines.some(function (ln) {
        return ln && !Array.isArray(ln) && Array.isArray(ln.parts) && ln.parts.length > 0;
      });
    }));
  }

  function songToMultiPartIR(song, opts) {
    opts = opts || {};
    var srcKey = String((song && song.origKey) || 'C');
    var requestedKey = String(opts.key || srcKey);
    var THEORETICAL_KEY = { 'D#': 'Eb', 'G#': 'Ab', 'A#': 'Bb' };
    var keyName = THEORETICAL_KEY[requestedKey] || requestedKey;
    var keyInfo = normKey(keyName) || normKey('C');
    keyName = keyInfo.letter + keyInfo.acc;
    var songTs = parseTimeSign((song && song.timeSign) || '4/4') || parseTimeSign('4/4');
    var isStrict = !!(song && song.align === 'strict');
    var srcPc = CH_NOTE_MAP[chParseKeyName(srcKey).root];
    var dstPc = CH_NOTE_MAP[chParseKeyName(keyName).root];
    var chordShift = (opts.chordShift != null) ? opts.chordShift
      : ((srcPc === undefined || dstPc === undefined) ? 0 : (dstPc - srcPc + 12) % 12);
    var chordFlat = (opts.chordFlat != null) ? !!opts.chordFlat : !!CH_FLAT_KEYS[chParseKeyName(keyName).root];

    var systems = [];
    var sections = [];
    var warnings = [];
    var stats = { slots: 0, parsed: 0, dual: 0, tie: 0, tuplet: 0, crossSlur: 0, ties: 0, slurs: 0 };
    var curTsText = songTs.text;
    var runningMeasureNo = 0;
    var primaryTrebleMidis = [];
    var trebleMidis = [];
    var pianoTrebleMidis = [];
    var hasPiano = false;

    (song && song.sections || []).forEach(function (sec, si) {
      var secOut = { name: (sec && sec.name) || '', si: si, measures: [], labels: [] };
      sections.push(secOut);
      (sec && sec.lines || []).forEach(function (line, li) {
        var srcLine = si + '/' + li;
        var isMulti = line && !Array.isArray(line) && Array.isArray(line.parts) && line.parts.length > 0;
        var partDefs = isMulti ? line.parts : [{
          part: '',
          group: 'choir',
          clef: 'treble',
          octaveShift: 0,
          segs: Array.isArray(line) ? line : ((line && line.line) || [])
        }];

        var voices = [];
        var primaryIdx = 0;
        if (isMulti) {
          var firstNonPiano = -1;
          for (var pi0 = 0; pi0 < partDefs.length; pi0++) {
            var g0 = partDefs[pi0] && partDefs[pi0].group;
            if (g0 === 'piano') continue;
            if (firstNonPiano < 0) firstNonPiano = pi0;
            if (g0 !== 'solo') { primaryIdx = pi0; firstNonPiano = -1; break; }
          }
          if (firstNonPiano >= 0) primaryIdx = firstNonPiano;
        }

        partDefs.forEach(function (partObj, pi) {
          var partGroup = (partObj && (partObj.group === 'solo' || partObj.group === 'piano')) ? partObj.group : 'choir';
          if (partGroup === 'piano') hasPiano = true;
          var staffProps = isMulti ? inferPartStaffProps(partObj) : { clef: 'treble', octaveShift: 0 };
          var segs = Array.isArray(partObj.segs) ? partObj.segs : [partObj];
          var proxySong = {
            id: (song && song.id) || '',
            title: (song && song.title) || '',
            origKey: srcKey,
            timeSign: curTsText,
            bpm: (song && song.bpm) || 72,
            align: song && song.align,
            sections: [{ name: secOut.name, lines: [{ b: !!(line && line.b), line: segs }] }]
          };
          var subIr = songToIR(proxySong, {
            key: requestedKey,
            chordShift: chordShift,
            chordFlat: chordFlat,
            crossBarTies: opts.crossBarTies
          });
          var subSec = subIr.sections[0] || { measures: [], labels: [] };
          var vMeasures = subSec.measures || [];
          var startNo = (line && line.barNo != null && isFinite(Number(line.barNo))) ? Number(line.barNo) : (runningMeasureNo + 1);
          vMeasures.forEach(function (m, mi) {
            m.no = startNo + mi;
            m.srcLine = srcLine;
            if (mi === 0 && line && line.pageBreak) m.pageBreak = true;
            if (staffProps.clef !== 'bass') {
              m.events.forEach(function (e) {
                if (pi === primaryIdx && partGroup !== 'piano' && e.pitches.length) {
                  var topMidi = e.pitches[0].midi;
                  for (var pk = 1; pk < e.pitches.length; pk++) {
                    if (e.pitches[pk].midi > topMidi) topMidi = e.pitches[pk].midi;
                  }
                  primaryTrebleMidis.push(topMidi);
                }
                e.pitches.forEach(function (p) {
                  if (partGroup === 'piano') pianoTrebleMidis.push(p.midi);
                  else trebleMidis.push(p.midi);
                });
              });
            }
          });
          (subIr.warnings || []).forEach(function (w) {
            warnings.push({ code: w.code, msg: (partObj.part ? '[' + partObj.part + '] ' : '') + w.msg, where: { si: si, li: li, part: partObj.part || '' } });
          });
          if (pi === primaryIdx) {
            Object.keys(stats).forEach(function (k) { stats[k] += (subIr.stats && subIr.stats[k]) || 0; });
            (subSec.labels || []).forEach(function (lb) {
              lb.srcLine = srcLine;
              if (lb.measureNo != null) lb.measureNo = startNo + lb.measureNo - 1;
              secOut.labels.push(lb);
            });
          }
          voices.push({
            id: 'V' + (pi + 1),
            label: String((partObj && partObj.part) || ''),
            group: partGroup,
            clef: staffProps.clef,
            octaveShift: staffProps.octaveShift,
            lyricPrefix: (partObj && Array.isArray(partObj.lyricPrefix) && partObj.lyricPrefix.length) ? partObj.lyricPrefix.slice() : null,
            lyricSuffix: (partObj && Array.isArray(partObj.lyricSuffix) && partObj.lyricSuffix.length) ? partObj.lyricSuffix.slice() : null,
            measures: vMeasures
          });
        });

        // Cross-part beat parity check
        var refVoices = voices[0] ? voices[0].measures : [];
        for (var vi = 1; vi < voices.length; vi++) {
          var vm = voices[vi].measures;
          if (vm.length !== refVoices.length) {
            warnings.push({ code: 'PART_BEAT_MISMATCH', msg: '声部小节数不一致（' + voices[0].label + ':' + refVoices.length + ' vs ' + voices[vi].label + ':' + vm.length + '）', where: { si: si, li: li } });
            continue;
          }
          for (var mi2 = 0; mi2 < refVoices.length; mi2++) {
            if (Math.abs(vm[mi2].unitsActual - refVoices[mi2].unitsActual) > 1e-6) {
              warnings.push({ code: 'PART_BEAT_MISMATCH', msg: '第 ' + (mi2 + 1) + ' 小节拍数不一致', where: { si: si, li: li, measure: mi2 + 1 } });
            }
          }
        }

        var primMeasures = voices[primaryIdx] ? voices[primaryIdx].measures : [];
        primMeasures.forEach(function (m) {
          secOut.measures.push(m);
          curTsText = m.timeSign || curTsText;
        });
        if (primMeasures.length) {
          runningMeasureNo = primMeasures[primMeasures.length - 1].no;
        }
        systems.push({
          si: si,
          li: li,
          srcLine: srcLine,
          pageBreak: !!(line && line.pageBreak),
          sectionName: secOut.name,
          barNo: (line && line.barNo != null) ? Number(line.barNo) : null,
          lyricPrefix: (line && Array.isArray(line.lyricPrefix)) ? line.lyricPrefix.slice() : null,
          lyricSuffix: (line && Array.isArray(line.lyricSuffix)) ? line.lyricSuffix.slice() : null,
          voices: voices
        });
      });
    });

    var midiPool = primaryTrebleMidis.length ? primaryTrebleMidis
      : (trebleMidis.length ? trebleMidis : pianoTrebleMidis);
    var octaveShift = 0;
    if (midiPool.length) {
      midiPool.sort(function (a, b) { return a - b; });
      var median = midiPool[Math.floor(midiPool.length / 2)];
      octaveShift = Math.round((71 - median) / 12) || 0;
    }

    return {
      meta: {
        id: (song && song.id) || '', title: (song && song.title) || '', artist: (song && song.artist) || '',
        titleEn: (song && song.titleEn) || '', sub: (song && song.sub) || '',
        lyricist: (song && song.lyricist) || '', composer: (song && song.composer) || '',
        key: keyName, sourceKey: srcKey, requestedKey: requestedKey, timeSign: songTs.text, bpm: (song && song.bpm) || 72,
        lyricsAvailable: isStrict ? 'strict' : 'loose',
        octaveShift: octaveShift,
        multiPart: true,
        hasPiano: hasPiano,
        meterChanges: [],
        chordShift: chordShift, chordFlat: chordFlat,
        unitsPerQuarter: Q
      },
      stats: stats,
      warnings: warnings,
      sections: sections,
      systems: systems
    };
  }

  /**
   * @param {object} song  歌曲 JSON（**不会被修改**）
   * @param {object} [opts] { key: '目标调，默认 song.origKey' }
   */
  function songToIR(song, opts) {
    opts = opts || {};
    if (songHasParts(song)) return songToMultiPartIR(song, opts);
    var warnings = [];
    function warn(code, msg, where) {
      warnings.push({ code: code, msg: msg, where: where || null });
    }

    var srcKey = String((song && song.origKey) || 'C');
    var requestedKey = String(opts.key || srcKey);
    /* 理论调换成等音的实用调 —— **只影响五线谱的调号与音符拼写**，不影响和弦。
       移调面板在 ♯ 模式下会给出 D# / G# / A#：这三个大调要 9 / 8 / 10 个升号，
       满篇重升号（A# 调的 3 级是 C##），实测全曲出现 120 个临时记号。
       打谱惯例一律写成 Eb / Ab / Bb。和弦符号是文字，仍按宿主传来的 chordFlat
       拼写，保持与简谱逐字一致（那边写 A# 这边也写 A#）。 */
    var THEORETICAL_KEY = { 'D#': 'Eb', 'G#': 'Ab', 'A#': 'Bb' };
    var keyName = THEORETICAL_KEY[requestedKey] || requestedKey;
    var keyInfo = normKey(keyName);
    if (!keyInfo) { warn('BAD_KEY', '调名无法解析：' + keyName + '，退回 C', null); keyInfo = normKey('C'); }
    /* 规范化：曲库里有写成小写的（test.json 的 "b"），直接塞进 ABC 的 K: 会被当成参数名 */
    keyName = keyInfo.letter + keyInfo.acc;

    var songTs = parseTimeSign((song && song.timeSign) || '4/4');
    if (!songTs) { warn('BAD_TIMESIGN', '拍号无法解析，退回 4/4', null); songTs = parseTimeSign('4/4'); }

    var isStrict = !!(song && song.align === 'strict');

    /* 和弦移调参数 —— 与 musiclib renderScore 同一口径：
         st      = (目标调 − 原调 + 12) % 12       （= calcCapo(curKey, origKey).st）
         useFlat = 宿主的 preferFlat（用户在移调面板切的 ♭/#）
       宿主可以显式传 {chordShift, chordFlat}；没传时 st 自己算，
       useFlat 按目标调是否在 FLAT_KEYS 里 —— 这正是 musiclib 里 preferFlat 的**默认值**。 */
    var srcPc = CH_NOTE_MAP[chParseKeyName(srcKey).root];
    var dstPc = CH_NOTE_MAP[chParseKeyName(keyName).root];
    var chordShift = (opts.chordShift != null) ? opts.chordShift
      : ((srcPc === undefined || dstPc === undefined) ? 0 : (dstPc - srcPc + 12) % 12);
    var chordFlat = (opts.chordFlat != null) ? !!opts.chordFlat : !!CH_FLAT_KEYS[chParseKeyName(keyName).root];
    function trSym(sym) { return (sym && chordShift) ? trChordToken(sym, chordShift, chordFlat) : sym; }

    /* ── 1. 把整首歌摊平成带出处的 token 流 ───────────────────────────── */
    var flat = [];
    var cellLyrics = {};        // 'si/li/ci' -> all lyric lanes（非 strict 后处理用）
    var rawLabelsBySec = {};    // si -> [{ text, style, si, li, ci, dx, dy, isStrict, measureNo, eventIdx, atBarEnd }]
    var strictColsByLine = {};  // 'si/li' -> [{ kind, x, w, measureNo, eventIdx, atBarEnd, isDash, isRepeatStart }]
    function getVoltaOpenLabel(tk) {
      if (tk === '[v1' || tk === '[v2') return tk.slice(2);
      var m = String(tk || '').match(/^\[v:(.+)\]$/);
      return m ? m[1] : null;
    }
    function isSoundingSlot(tk) {
      return SA.isDualAtom(tk) && !/^sp(_{0,3})?$/.test(tk);
    }
    (song && song.sections || []).forEach(function (sec, si) {
      flat.push({ type: 'section', name: (sec && sec.name) || '', si: si });
      (sec && sec.lines || []).forEach(function (line, li) {
        var lineKey = si + '/' + li;
        var lineCols = isStrict ? (strictColsByLine[lineKey] = []) : null;
        var colX = 0;
        var segs = Array.isArray(line) ? line : ((line && line.line) || []);
        segs.forEach(function (seg, ci) {
          if (!seg || typeof seg !== 'object') return;
          if (typeof seg.label === 'string') {
            var ltext = String(seg.label).trim();
            if (ltext) {
              var lb = {
                text: ltext,
                style: seg.style === 'jump' ? 'jump' : 'section',
                si: si, li: li, ci: ci,
                dx: (seg.dx != null && isFinite(Number(seg.dx))) ? Number(seg.dx) : null,
                dy: (seg.dy != null && isFinite(Number(seg.dy))) ? Number(seg.dy) : null,
                isStrict: isStrict,
                measureNo: null,
                eventIdx: null,
                atBarEnd: false
              };
              (rawLabelsBySec[si] = rawLabelsBySec[si] || []).push(lb);
              if (!isStrict) {
                var hasSoundAfter = segs.slice(ci + 1).some(function (x) {
                  return x && typeof x === 'object' && typeof x.label !== 'string' && x.n;
                });
                flat.push({ type: 'label-anchor', ref: lb, hasSoundAfter: hasSoundAfter, where: { si: si, li: li, ci: ci } });
              }
            }
            return;
          }

          var where = { si: si, li: li, ci: ci };

          if (!isStrict) cellLyrics[si + '/' + li + '/' + ci] = songLyricRows(seg);
          var cellTs = SA._timeSign.normalizeTimeSignValue(seg.timeSign || seg.ts || seg.meter || '');
          if (cellTs) flat.push({ type: 'timesign', value: cellTs, where: where });

          if (!seg.n) {
            /* 无 n 的格子：lyric 是竖线时当作一条小节线（曲库里 77 处，5 首歌） */
            if (/[|｜]/.test(String(seg.lyric || ''))) flat.push({ type: 'bar', bar: '|', where: where });
            return;
          }

          var toks = SA.tokenizeN(seg.n);
          /* 简谱单元格内的跳房子标记在数据里常写在格尾（如 `2 - - 1·_ 7,__ [v1 ]v :|`、
             `( 5 - ... | [v2`、`( 4 4_ ... | [v2 ]v`），而整格在简谱里都包在同一个房子括号下；
             若前面有发声音符且 `[v` 落在所有发声音符之后：
               - 严格模式以 cell 为单位，提早到本格开头（ti=0）；
               - 非严格模式若 `[v` 前没有隔着小节线（或同格结尾配了 `]v`），提到该小节起点，
                 若 `[v` 落在小节线之后且没有同格 `]v`（意指下一格），则保留在原位。
             同理，格内若出现 `[v1 ]v` 连写且后面还有实音（如 `[v1 ]v 0 0_ ... :|`），
             把该前置 `]v` 推迟到本格末尾。 */
          var voltaOpenIdxs = [], voltaCloseIdxs = [], barIdxs = [], lastSoundIdx = -1;
          toks.forEach(function (tk, ti) {
            if (getVoltaOpenLabel(tk) !== null) voltaOpenIdxs.push(ti);
            else if (tk === ']v') voltaCloseIdxs.push(ti);
            else if (splitBarNav(tk).bar) barIdxs.push(ti);
            else if (isSoundingSlot(tk)) lastSoundIdx = ti;
          });
          var insertVoltaAt = {};
          var skipTi = {};
          var deferVoltaClose = null;
          if (voltaOpenIdxs.length === 1 && lastSoundIdx >= 0 && voltaOpenIdxs[0] > lastSoundIdx) {
            var hoistedTi = voltaOpenIdxs[0];
            var hasBarAfterSound = barIdxs.some(function (bi) { return bi > lastSoundIdx && bi < hoistedTi; });
            var hasCloseAfterOpen = voltaCloseIdxs.some(function (ci3) { return ci3 > hoistedTi; });
            if (isStrict || !hasBarAfterSound || hasCloseAfterOpen) {
              var targetTi = 0;
              if (!isStrict) {
                var prevBar = -1;
                barIdxs.forEach(function (bi) { if (bi < lastSoundIdx && bi > prevBar) prevBar = bi; });
                targetTi = prevBar + 1;
              }
              insertVoltaAt[targetTi] = {
                type: 'volta', op: 'open',
                label: getVoltaOpenLabel(toks[hoistedTi]),
                where: { si: si, li: li, ci: ci, ti: hoistedTi }
              };
              skipTi[hoistedTi] = true;
            }
          }
          voltaCloseIdxs.forEach(function (closeTi) {
            var hasSoundAfter = false;
            for (var k = closeTi + 1; k < toks.length; k++) {
              if (isSoundingSlot(toks[k])) { hasSoundAfter = true; break; }
            }
            if (!hasSoundAfter) return;
            var hasEmptyOpen = voltaOpenIdxs.some(function (oi) {
              if (oi >= closeTi) return false;
              for (var k = oi + 1; k < closeTi; k++) if (isSoundingSlot(toks[k])) return false;
              return true;
            }) || Object.keys(insertVoltaAt).some(function (k) {
              var pos = Number(k);
              if (pos > closeTi) return false;
              for (var m = pos; m < closeTi; m++) if (isSoundingSlot(toks[m])) return false;
              return true;
            });
            if (!hasEmptyOpen) return;
            skipTi[closeTi] = true;
            if (!voltaCloseIdxs.some(function (x) { return x > lastSoundIdx; })) {
              deferVoltaClose = { si: si, li: li, ci: ci, ti: closeTi };
            }
          });

          var slotIdx = 0;
          var aligned = null;
          var looseChord = null;
          if (isStrict) {
            aligned = SA.alignRow(seg.n, seg.chord || '', songLyricRows(seg));
          } else {
            /* 非 strict 歌没有下标语义（和弦靠 ㅤ 的测量宽度定位），但和弦对乐手太重要，
               不能整个丢掉。实测非 strict 的有和弦 cell 里 97.4% 只有一个和弦，
               所以按「本 cell 的发声音位上均匀铺开」处理：单和弦落在第一个音上（准确），
               多和弦均匀分布（近似）。歌词不这么做——歌词错一格就读不通，和弦错一格还能弹。 */
            var chTokens = SA.tokenizeChord(String(seg.chord || '').replace(/\{sp\}/g, ' '))
              .map(cleanChord)
              .filter(function (t) { return t && t !== '@'; });
            if (chTokens.length) {
              var sounding = SA.splitSlots(seg.n).filter(function (t) { return t !== '-' && !/^sp/.test(t); }).length;
              if (sounding > 0) {
                looseChord = {};
                for (var ci2 = 0; ci2 < chTokens.length; ci2++) {
                  looseChord[Math.floor(ci2 * sounding / chTokens.length)] = chTokens[ci2];
                }
              }
            }
          }
          var soundIdx = 0;

          toks.forEach(function (tk, ti) {
            if (insertVoltaAt[ti]) flat.push(insertVoltaAt[ti]);
            var w = { si: si, li: li, ci: ci, ti: ti };
            if (SA.isDualAtom(tk)) {
              var payload = { type: 'slot', tok: tk, where: w };
              if (aligned) {
                payload.chord = cleanChord(aligned.chords[slotIdx]);
                payload.lyrics = aligned.lyrics.map(function (row) { return row[slotIdx] || null; });
                if (lineCols) {
                  var cw = 22;
                  var chRaw = String(aligned.chords[slotIdx] || '').replace(/\{sp\}/g, '').replace(/[@\u3164\u3000\s]+/g, '');
                  if (chRaw) {
                    var maxPart = 0;
                    chRaw.split(',').forEach(function (p) { if (p.length > maxPart) maxPart = p.length; });
                    if (maxPart >= 4) cw = Math.max(cw, maxPart * 6.2);
                  }
                  var ly0 = String((aligned.lyrics[0] && aligned.lyrics[0][slotIdx]) || '');
                  if (/[，。；、,!?.]/.test(ly0)) cw += 6;
                  var col = { kind: 'slot', x: colX, w: cw, measureNo: null, eventIdx: null, atBarEnd: false, isDash: false, isRepeatStart: false };
                  lineCols.push(col);
                  colX += cw;
                  payload._col = col;
                }
              } else if (looseChord) {
                var isSounding = (tk !== '-' && !/^sp/.test(tk));
                if (isSounding) { if (looseChord[soundIdx] != null) payload.chord = looseChord[soundIdx]; soundIdx++; }
              }
              slotIdx++;
              flat.push(payload);
              return;
            }
            if (skipTi[ti]) return;
            /* 结构 token */
            var its = SA._timeSign.extractInlineTimeSignToken(tk);
            if (its) { flat.push({ type: 'timesign', value: its, where: w }); return; }
            var bn = splitBarNav(tk);
            if (bn.bar || bn.nav) {
              var barItem = { type: 'bar', bar: bn.bar, nav: bn.nav, where: w };
              if (lineCols) {
                var bw = (tk === '|:' || tk === ':|' || tk === '||' || tk === '||/' || tk === '|]') ? 14 : 11;
                var bcol = { kind: 'bar', x: colX, w: bw, measureNo: null, eventIdx: null, atBarEnd: true, isDash: false, isRepeatStart: tk === '|:' };
                lineCols.push(bcol);
                colX += bw;
                barItem._col = bcol;
              }
              flat.push(barItem);
              return;
            }
            if (tk === '(') { flat.push({ type: 'slur', op: 'open', cross: false, where: w }); return; }
            if (tk === ')') { flat.push({ type: 'slur', op: 'close', cross: false, where: w }); return; }
            if (tk === '([') { flat.push({ type: 'slur', op: 'open', cross: true, where: w }); return; }
            if (tk === '])') { flat.push({ type: 'slur', op: 'close', cross: true, where: w }); return; }
            if (/^\{[35]$/.test(tk)) { flat.push({ type: 'tuplet', op: 'open', num: +tk.slice(1), where: w }); return; }
            if (tk === '}') { flat.push({ type: 'tuplet', op: 'close', where: w }); return; }
            if (tk === '[v1' || tk === '[v2') { flat.push({ type: 'volta', op: 'open', label: tk.slice(2), where: w }); return; }
            var vm = tk.match(/^\[v:(.+)\]$/);
            if (vm) { flat.push({ type: 'volta', op: 'open', label: vm[1], where: w }); return; }
            if (tk === ']v') { flat.push({ type: 'volta', op: 'close', where: w }); return; }
            if (tk === '!') { flat.push({ type: 'beambreak', where: w }); return; }
            if (tk.charAt(0) === '~') {
              var span = /^~(\d+)$/.test(tk) ? +tk.slice(1) : tk.length;
              flat.push({ type: 'tie', span: span, where: w }); return;
            }
            warn('UNKNOWN_TOKEN', '无法识别的结构 token：' + JSON.stringify(tk), w);
          });
          if (deferVoltaClose) flat.push({ type: 'volta', op: 'close', where: deferVoltaClose });
        });
        flat.push({ type: 'line-end', si: si, li: li });
      });
    });

    /* ── 2. 走一遍 token 流，装配小节与事件 ───────────────────────────── */
    var sections = [];
    var curSection = null;
    var curMeasure = null;
    var measureNo = 0;
    var curTs = songTs;
    var pendingOpen = 'none';
    var pendingVolta = null;
    var voltaNeedsMark = false;
    var pendingBeamBreak = false;
    var pendingSlurOpen = [];
    var slurStack = [];
    var slurSeq = 0;
    var tupletOpen = null;
    var lastEventGlobal = null;      // 跨小节延音用
    var eventSeq = [];               // 全部事件的顺序表（`~` 找左端点用）
    var pendingTie = null;           // 等待右端点的 `~`
    var lastMeasureGlobal = null;
    var closedByLineEnd = false;
    var pendingLabels = [];
    var stats = { slots: 0, parsed: 0, dual: 0, tie: 0, tuplet: 0, crossSlur: 0 };
    var meterChanges = [];

    function newSection(name, si) {
      curSection = { name: name, si: si, measures: [] };
      sections.push(curSection);
    }
    function newMeasure(where) {
      if (!curSection) newSection('', 0);
      curMeasure = {
        no: ++measureNo, timeSign: curTs.text,
        openBarline: pendingOpen, closeBarline: null,
        volta: voltaNeedsMark ? pendingVolta : null, nav: null,
        unitsExpected: curTs.unitsPerMeasure, unitsActual: 0,
        ok: null, hasTuplet: false, hasDual: false, events: [], where: where || null
      };
      pendingOpen = 'none';
      if (voltaNeedsMark) voltaNeedsMark = false;
      curSection.measures.push(curMeasure);
    }
    function ensureMeasure(where) { if (!curMeasure) newMeasure(where); }

    function closeMeasure(bar, nav) {
      if (!curMeasure) return;
      var role = barlineRole(bar || '|');
      curMeasure.closeBarline = role.close;
      if (nav) curMeasure.nav = nav;
      curMeasure.unitsActual = curMeasure.events.reduce(function (a, e) { return a + e.units; }, 0);
      curMeasure.ok = Math.abs(curMeasure.unitsActual - curMeasure.unitsExpected) < 1e-9;
      pendingOpen = role.open;
      lastMeasureGlobal = curMeasure;
      curMeasure = null;
    }

    function pushEvent(ev, col) {
      ensureMeasure(ev.src);
      closedByLineEnd = false;
      if (pendingLabels.length) {
        pendingLabels.forEach(function (lb) {
          lb.measureNo = curMeasure.no;
          lb.eventIdx = curMeasure.events.length;
        });
        pendingLabels = [];
      }
      if (col) {
        col.measureNo = curMeasure.no;
        col.eventIdx = curMeasure.events.length;
      }
      if (pendingBeamBreak) { ev.beamBreakBefore = true; pendingBeamBreak = false; }
      if (pendingSlurOpen.length) { ev.slurStarts = pendingSlurOpen.slice(); pendingSlurOpen = []; }
      if (tupletOpen) { ev.tuplet = { num: tupletOpen.num, pos: tupletOpen.first ? 'start' : 'mid' }; tupletOpen.first = false; curMeasure.hasTuplet = true; }
      var split = splitDurable(ev.units);
      ev.pieces = split.pieces;
      if (split.remainder > 0) warn('DUR_UNREPRESENTABLE', '时值 ' + ev.units + '/32 无法拆成标准音符（余 ' + split.remainder + '）', ev.src);
      curMeasure.events.push(ev);
      eventSeq.push(ev);
      /* 结算等待中的 `~`：右端点必须同高 */
      if (pendingTie && ev.kind !== 'rest') {
        if (samePitchEvents(pendingTie.from, ev)) { pendingTie.from.tieStart = true; ev.tieStop = true; }
        else warn('TIE_PITCH_MISMATCH', '连音线两端音高不同，按非延音线处理', pendingTie.where);
        pendingTie = null;
      }
      lastEventGlobal = ev;
      return ev;
    }

    flat.forEach(function (item) {
      if (item.type === 'section') {
        closedByLineEnd = false;
        if (curMeasure) closeMeasure('|', null);
        newSection(item.name, item.si);
        return;
      }
      if (item.type === 'line-end') {
        /* 简谱行末若恰好满一小节且漏写 `|`，在换行边界隐式收小节，
           避免把下一行开头的整小节并成一个 8/4 大长小节（如 womendeshen-zanmei）。
           行末半小节（合法的跨行小节）保持原样不断开。 */
        if (curMeasure && curMeasure.events.length && !curMeasure.hasTuplet) {
          var u = curMeasure.events.reduce(function (a, e) { return a + e.units; }, 0);
          if (Math.abs(u - curMeasure.unitsExpected) < 1e-9) {
            closeMeasure('|', null);
            closedByLineEnd = true;
          }
        }
        return;
      }
      if (item.type === 'label-anchor') {
        if (!item.hasSoundAfter && (curMeasure || lastMeasureGlobal)) {
          item.ref.measureNo = (curMeasure ? curMeasure.no : lastMeasureGlobal.no);
          item.ref.atBarEnd = true;
        } else {
          pendingLabels.push(item.ref);
        }
        return;
      }
      if (item.type === 'timesign') {
        closedByLineEnd = false;
        if (curMeasure && curMeasure.events.length) closeMeasure('|', null);
        var ts = parseTimeSign(item.value);
        if (ts) {
          /* 变拍按标准语义**持续到下一次变拍**。曲库里 bengpaobufangqi 标了 2/4 后
             又标回 4/4（正确写法）；只标一次不回去的，后续小节会大面积对不上——
             那是真实的数据缺漏，体检要把它报出来，不是在这里猜。 */
          if (ts.text !== curTs.text) meterChanges.push({ from: curTs.text, to: ts.text, where: item.where });
          curTs = ts;
        } else warn('BAD_TIMESIGN', '行内拍号无法解析：' + item.value, item.where);
        return;
      }
      if (item.type === 'bar') {
        if (!curMeasure && closedByLineEnd && lastMeasureGlobal) {
          var role = barlineRole(item.bar || '|');
          if (role.close !== 'normal') lastMeasureGlobal.closeBarline = role.close;
          if (item.nav) lastMeasureGlobal.nav = item.nav;
          if (role.open !== 'none') pendingOpen = role.open;
          closedByLineEnd = false;
          if (item._col && lastMeasureGlobal.events.length) {
            item._col.measureNo = lastMeasureGlobal.no;
            item._col.atBarEnd = true;
          }
          return;
        }
        closedByLineEnd = false;
        ensureMeasure(item.where); closeMeasure(item.bar, item.nav);
        if (item._col && lastMeasureGlobal && lastMeasureGlobal.events.length) {
          item._col.measureNo = lastMeasureGlobal.no;
          item._col.atBarEnd = true;
        }
        return;
      }
      if (item.type === 'volta') {
        if (item.op === 'open') {
          /* 跳房子括号只画在区间的**第一个**小节上，之后的小节归属同一个括号。
             早期写法给区间内每个小节都挂了标签，渲染出来是一串连续的 [1 [1 [1。 */
          pendingVolta = item.label;
          voltaNeedsMark = true;
          if (curMeasure && !curMeasure.volta) { curMeasure.volta = item.label; voltaNeedsMark = false; }
        } else { pendingVolta = null; voltaNeedsMark = false; }
        return;
      }
      if (item.type === 'beambreak') { pendingBeamBreak = true; return; }
      if (item.type === 'slur') {
        if (item.op === 'open') {
          var sid = ++slurSeq;
          pendingSlurOpen.push(sid);
          slurStack.push({ id: sid, cross: item.cross, where: item.where });
          if (item.cross) stats.crossSlur++;
        }
        else {
          /* `])` 是「跨小节圆滑线的收尾半弧」，按 spec §4.2 可以独立出现：
             ① `([` 在本 cell 内没有 `])` 时延伸到 cell 结束，之后的 `])` 就没有栈内伙伴；
             ② 反复结构里 `[v1 ])` 与 `[v2 ])` 会成对关掉同一个 `([`。
             所以未配对的 `])` 属正常数据，只有未配对的 `)` 才是真的不平衡。 */
          if (!slurStack.length) {
            if (!item.cross) { warn('SLUR_UNBALANCED', '多出一个圆滑线收尾 `)`', item.where); return; }
            var evsX = curMeasure && curMeasure.events;
            var tgtX = (evsX && evsX.length) ? evsX[evsX.length - 1] : lastEventGlobal;
            if (tgtX) { tgtX.slurStops = tgtX.slurStops || []; tgtX.slurStops.push(-1); }  // -1 = 无配对的收尾半弧
            stats.crossSlur++;
            return;
          }
          var open = slurStack.pop();
          var evs = curMeasure && curMeasure.events;
          var tgt = (evs && evs.length) ? evs[evs.length - 1] : lastEventGlobal;
          if (tgt) { tgt.slurStops = tgt.slurStops || []; tgt.slurStops.push(open.id); }
          if (open.cross || item.cross) stats.crossSlur++;
        }
        return;
      }
      if (item.type === 'tuplet') {
        if (item.op === 'open') { tupletOpen = { num: item.num, first: true }; stats.tuplet++; }
        else {
          var e2 = curMeasure && curMeasure.events;
          if (e2 && e2.length && e2[e2.length - 1].tuplet) e2[e2.length - 1].tuplet.pos = 'stop';
          tupletOpen = null;
        }
        return;
      }
      if (item.type === 'tie') {
        /* `~` = 从左边的音连到右边的音（延音线）。`~2` / `~~` 表示左端点往回数 2 个音。
           ⚠️ 只在左边打 tieStart 是不够的：右边那个音必须**同高**，延音线才成立。
           音高不同的话 ABC 的 `-` 闭合不了，abcjs 会画出一条横跨整行的悬空弧
           （SVG 里表现为 abcjs-start-edge + abcjs-end-edge，实测 20 处）。 */
        stats.tie++;
        var span = Math.max(1, item.span || 1);
        var anchor = eventSeq[eventSeq.length - span] || null;
        if (!anchor) { warn('TIE_NO_ANCHOR', '连音线左边没有音符', item.where); return; }
        pendingTie = { from: anchor, where: item.where };
        return;
      }

      /* ── 音位 ── */
      stats.slots++;
      var tok = item.tok;
      var dualSides = null;
      if (/[\/／]/.test(tok) && tok.length > 2) {
        var parts = tok.split(/[\/／]/);
        dualSides = [parts[0] || 'sp', parts[1] || 'sp'];
      }

      var parsed, pitches = [], units, dots, fermata = false;

      if (dualSides) {
        stats.dual++;
        var top = parseSlotToken(dualSides[0]);
        var bot = parseSlotToken(dualSides[1]);
        if (!top && !bot) { warn('UNPARSED_SLOT', '双音两侧都无法解析：' + tok, item.where); return; }
        /* PLAN §5.4：时值取【下声部】。全曲库实测拍数正确率 25/25。 */
        var ruler = bot || top;
        if (top && bot && bot.units > top.units) warn('DUAL_DUR_ANOMALY', '双音下声部时值大于上声部：' + tok, item.where);
        units = ruler.units; dots = ruler.dots;
        [top, bot].forEach(function (p) {
          if (p && p.kind === 'note') { pitches.push(pitchOf(p, keyInfo)); if (p.fermata) fermata = true; }
        });
        pitches.sort(function (a, b) { return a.midi - b.midi; });   // ABC 和弦惯例：低音在前
        parsed = ruler;
        if (curMeasure) curMeasure.hasDual = true; else { ensureMeasure(item.where); curMeasure.hasDual = true; }
        stats.parsed++;
      } else {
        parsed = parseSlotToken(tok);
        if (!parsed) { warn('UNPARSED_SLOT', '无法解析的音位：' + JSON.stringify(tok), item.where); return; }
        stats.parsed++;

        if (parsed.kind === 'spacer') return;                 // PLAN §5「sp 全部丢弃」

        if (parsed.kind === 'dash') {
          /* PLAN §5.1：增时线并入前一个事件；跨小节则拆成 tie */
          if (curMeasure && curMeasure.events.length) {
            var last = curMeasure.events[curMeasure.events.length - 1];
            last.units += Q;
            var re = splitDurable(last.units);
            last.pieces = re.pieces;
            if (re.remainder > 0) warn('DUR_UNREPRESENTABLE', '延长后时值 ' + last.units + '/32 无法表达', item.where);
            if (item._col) {
              item._col.measureNo = curMeasure.no;
              item._col.eventIdx = curMeasure.events.length - 1;
              item._col.isDash = true;
            }
            return;
          }
          if (lastEventGlobal && lastEventGlobal.kind !== 'rest') {
            lastEventGlobal.tieStart = true;
            ensureMeasure(item.where);
            pushEvent({
              kind: lastEventGlobal.kind, pitches: lastEventGlobal.pitches.slice(),
              units: Q, dots: 0, tieStop: true, tieStart: false,
              chordSymbol: null, lyrics: null, fermata: false, src: item.where
            }, item._col);
            return;
          }
          if (lastEventGlobal && lastEventGlobal.kind === 'rest') {
            ensureMeasure(item.where);
            pushEvent({ kind: 'rest', pitches: [], units: Q, dots: 0, chordSymbol: null, lyrics: null, fermata: false, src: item.where }, item._col);
            return;
          }
          warn('DASH_NO_ANCHOR', '增时线前面没有可延长的音，按休止处理', item.where);
          ensureMeasure(item.where);
          pushEvent({ kind: 'rest', pitches: [], units: Q, dots: 0, chordSymbol: null, lyrics: null, fermata: false, src: item.where }, item._col);
          return;
        }

        units = parsed.units; dots = parsed.dots; fermata = parsed.fermata;
        if (parsed.kind === 'note') pitches.push(pitchOf(parsed, keyInfo));
      }

      var gracePitches = null;
      if (parsed && parsed.graces && parsed.graces.length) {
        gracePitches = parsed.graces.map(function (g) {
          var gp = pitchOf(g, keyInfo);
          gp.underlines = g.underlines || 2;
          return gp;
        });
      }
      var evObj = {
        kind: pitches.length > 1 ? 'chordstack' : (pitches.length ? 'note' : 'rest'),
        pitches: pitches, units: units, dots: dots,
        tieStart: false, tieStop: false, fermata: fermata,
        chordSymbol: trSym(item.chord) || null,
        lyrics: item.lyrics || null,
        src: item.where
      };
      if (gracePitches) evObj.gracePitches = gracePitches;
      pushEvent(evObj, item._col);
    });
    if (curMeasure) closeMeasure('|', null);

    /* 每个小节标注它来自 JSON 的哪一行 —— 供 ir-to-abc 做「跟随简谱分行」，
       并收集段落/排练/跳转标记（seg.label）供五线谱系统上方渲染徽章。
       实测全曲库只有 1.0% 的小节跨 JSON 行（24/2402），所以按第一个事件的出处归行即可。 */
    var freeLabelsBySec = {};
    if (Array.isArray(song && song.sectionLabels) && song.sectionLabels.length && sections.length) {
      song.sectionLabels.forEach(function (fl) {
        if (!fl || typeof fl !== 'object' || typeof fl.label !== 'string') return;
        var ltext = String(fl.label).trim();
        if (!ltext) return;
        var sIdx = Math.min(sections.length - 1, Math.max(0, parseInt(fl.sec, 10) || 0));
        var lIdx = Math.max(0, parseInt(fl.line, 10) || 0);
        var freeX = isFinite(Number(fl.x)) ? Number(fl.x) : 0;
        (freeLabelsBySec[sIdx] = freeLabelsBySec[sIdx] || []).push({
          text: ltext,
          style: fl.style === 'jump' ? 'jump' : 'section',
          si: sIdx, li: lIdx,
          freeX: freeX,
          isFree: true,
          isStrict: isStrict,
          measureNo: null,
          eventIdx: null,
          atBarEnd: false
        });
      });
    }

    var pageBreakLines = {};
    (song && song.sections || []).forEach(function (sec, si) {
      (sec && sec.lines || []).forEach(function (line, li) {
        if (line && !Array.isArray(line) && line.pageBreak) pageBreakLines[si + '/' + li] = true;
      });
    });
    var seenPageBreak = {};
    sections.forEach(function (sec) {
      var nonEmptyLis = [];
      var seenLi = {};
      var measureByNo = {};
      sec.measures.forEach(function (m) {
        if (m.no) measureByNo[m.no] = m;
        var first = null;
        for (var i = 0; i < m.events.length; i++) { if (m.events[i].src) { first = m.events[i].src; break; } }
        m.srcLine = first ? (first.si + '/' + first.li) : null;
        if (m.srcLine && pageBreakLines[m.srcLine] && m.events.length && !seenPageBreak[m.srcLine]) {
          m.pageBreak = true;
          seenPageBreak[m.srcLine] = true;
        }
        if (m.events.length && first && !seenLi[first.li]) {
          seenLi[first.li] = true;
          nonEmptyLis.push(first.li);
        }
      });
      nonEmptyLis.sort(function (a, b) { return a - b; });
      var END_JUMP_RE = /^(fine|d\.?c|d\.?s|to\s|coda)/i;
      var secRawLabels = (rawLabelsBySec[sec.si] || []).concat(freeLabelsBySec[sec.si] || []);
      sec.labels = secRawLabels.map(function (lb) {
        var targetLi = lb.li;
        var isSection = lb.style !== 'jump' && !/^(fine|d\.?c|d\.?s|to\s|coda|1=)/i.test(lb.text);
        if (lb.isStrict && !lb.isFree) {
          if (lb.dy != null && lb.dy <= -65) {
            targetLi = lb.li + Math.round(lb.dy / 110);
          } else if (isSection && lb.dy != null && lb.dy >= 125 && (lb.dx == null || lb.dx < 60)) {
            targetLi = lb.li + 1;
          }
        }
        if (nonEmptyLis.length && !seenLi[targetLi]) {
          var best = nonEmptyLis[0], bestDist = Infinity;
          nonEmptyLis.forEach(function (li) {
            var d = Math.abs(li - targetLi);
            if (d < bestDist || (d === bestDist && li < best)) { best = li; bestDist = d; }
          });
          targetLi = best;
        }
        var measureNo = lb.measureNo;
        var eventIdx = lb.eventIdx;
        var atBarEnd = !!lb.atBarEnd;
        var isEndJump = END_JUMP_RE.test(lb.text);
        if (lb.isStrict) {
          var cols = strictColsByLine[sec.si + '/' + targetLi] || [];
          if (cols.length) {
            var dxVal = lb.dx != null ? lb.dx : 0;
            if (lb.isFree) {
              var lastCol = cols[cols.length - 1];
              var totalW = (lastCol.x || 0) + (lastCol.w || 0);
              dxVal = totalW * lb.freeX;
            }
            var bestIdx = 0;
            for (var ci3 = 0; ci3 < cols.length; ci3++) {
              if (cols[ci3].x <= dxVal + 6) bestIdx = ci3;
              else break;
            }
            var chosen = cols[bestIdx];
            if (chosen.measureNo == null || chosen.isRepeatStart) {
              var found = null;
              for (var fj = bestIdx + 1; fj < cols.length; fj++) {
                if (cols[fj].measureNo != null && !cols[fj].atBarEnd) { found = cols[fj]; break; }
              }
              if (!found) {
                for (var bj = bestIdx - 1; bj >= 0; bj--) {
                  if (cols[bj].measureNo != null) { found = cols[bj]; break; }
                }
              }
              if (found) chosen = found;
            }
            if (chosen.isDash && isEndJump && cols[bestIdx + 1] && cols[bestIdx + 1].kind === 'bar' && cols[bestIdx + 1].measureNo != null) {
              chosen = cols[bestIdx + 1];
            }
            if (chosen.measureNo != null) {
              measureNo = chosen.measureNo;
              eventIdx = chosen.atBarEnd ? null : chosen.eventIdx;
              atBarEnd = !!chosen.atBarEnd;
            }
          }
        } else if (lb.isFree) {
          var lineKey = sec.si + '/' + targetLi;
          var lineMeasures = sec.measures.filter(function (m) { return m.srcLine === lineKey; });
          if (lineMeasures.length) {
            var mIdx = Math.min(lineMeasures.length - 1, Math.max(0, Math.floor(Math.max(0, Math.min(0.999, lb.freeX)) * lineMeasures.length)));
            var chosenM = lineMeasures[mIdx];
            if (chosenM && chosenM.no != null) {
              measureNo = chosenM.no;
              eventIdx = 0;
              atBarEnd = !!(lb.freeX >= 0.9 && isEndJump);
            }
          }
        } else if (measureNo != null && !atBarEnd && lb.dx != null && lb.dx >= 25 && isEndJump) {
          var tgtM = measureByNo[measureNo];
          var lastEvIdx = tgtM && tgtM.events ? tgtM.events.length - 1 : 0;
          if (eventIdx === 0 || eventIdx === lastEvIdx) {
            atBarEnd = true;
            eventIdx = null;
          }
        }
        var xRatio = null;
        if (lb.isFree) xRatio = Math.max(0, Math.min(0.96, lb.freeX));
        else if (lb.isStrict && lb.dx != null) xRatio = Math.max(0, Math.min(0.96, lb.dx / 746));
        else if (measureNo == null) xRatio = 0;
        return {
          text: lb.text,
          style: lb.style,
          srcLine: sec.si + '/' + targetLi,
          measureNo: measureNo,
          eventIdx: eventIdx,
          atBarEnd: atBarEnd,
          atEnd: atBarEnd,
          xRatio: xRatio
        };
      });
    });

    /* ── 3. 弱起（anacrusis）配对：与相邻不完整小节相加恰好成一整小节的，不算错 ── */
    var allMeasures = [];
    sections.forEach(function (sec) { sec.measures.forEach(function (m) { allMeasures.push(m); }); });
    allMeasures.forEach(function (m, i) {
      m.anacrusisPair = false;
      if (m.ok !== false) return;
      [allMeasures[i - 1], allMeasures[i + 1]].forEach(function (nb) {
        if (!nb || nb.ok !== false || m.anacrusisPair) return;
        if (Math.abs(nb.unitsActual + m.unitsActual - m.unitsExpected) < 1e-9) m.anacrusisPair = true;
      });
    });

    /* ── 4. 音域中位数 → 整体八度平移建议（PLAN §5.6） ─────────────────── */
    var midis = [];
    allMeasures.forEach(function (m) {
      m.events.forEach(function (e) { e.pitches.forEach(function (p) { midis.push(p.midi); }); });
    });
    var octaveShift = 0;
    if (midis.length) {
      midis.sort(function (a, b) { return a - b; });
      var median = midis[Math.floor(midis.length / 2)];
      octaveShift = Math.round((71 - median) / 12);          // 71 = B4，五线谱中央区
    }

    var ir = {
      meta: {
        id: (song && song.id) || '', title: (song && song.title) || '', artist: (song && song.artist) || '',
        titleEn: (song && song.titleEn) || '', sub: (song && song.sub) || '',
        lyricist: (song && song.lyricist) || '', composer: (song && song.composer) || '',
        key: keyName, sourceKey: srcKey, requestedKey: requestedKey, timeSign: songTs.text, bpm: (song && song.bpm) || 72,
        lyricsAvailable: isStrict ? 'strict' : 'loose',       // PLAN §5.5：strict=精确，loose=97.1% 精确
        octaveShift: octaveShift,
        meterChanges: meterChanges,
        chordShift: chordShift, chordFlat: chordFlat,
        unitsPerQuarter: Q
      },
      stats: stats,
      warnings: warnings,
      sections: sections
    };

    /* 圆滑线配平：ABC 表达不了「半条弧」，而且括号必须**按发射顺序**良构。
       两类问题都要清掉：
         ① 未配对 —— `([` 延伸到 cell 结束却没等到 `])`；反复分支里两个 `])` 关同一个 `([`。
         ② 顺序颠倒 —— 收弧挂到了比开弧更早的音符上（开弧在 pending 状态等下一个音，
            收弧却回头挂到上一小节的末音），生成的 ABC 会出现 `)` 先于 `(`。
       做法：按事件顺序走一遍栈，栈上没有的收弧丢掉，走完还没收的开弧也丢掉。
       实测这样处理后 79 首的 ABC 括号全部良构。 */
    var degenerate = 0;
    (function balanceSlurs() {
      var flat = [];
      sections.forEach(function (sec) {
        sec.measures.forEach(function (m) { m.events.forEach(function (e) { flat.push(e); }); });
      });
      var stack = [], keep = {}, startAt = {};
      flat.forEach(function (e, idx) {
        (e.slurStarts || []).forEach(function (id) { stack.push(id); startAt[id] = idx; });
        var stops = e.slurStops || [];
        var kept = [];
        stops.forEach(function (id) {
          if (id <= 0) return;                                  // 无配对的收尾半弧
          var at = stack.lastIndexOf(id);
          if (at < 0) return;                                   // 栈上没有 → 顺序颠倒或重复收
          stack.splice(at, 1);
          /* 退化圆滑线：开收落在**同一个音**上（简谱里像 `( 5 sp )`、`( 5 - )`，
             sp 丢弃、增时线并入之后组里只剩一个事件）。ABC 写成 `(G4)` 时 abcjs
             找不到第二个端点，会把弧画到行边缘 —— 就是那条横跨整行的长弧。
             实测全曲库 180 条（占圆滑线 13.1%，43 首歌）。直接丢掉。 */
          if (startAt[id] === idx) { degenerate++; return; }
          kept.push(id); keep[id] = 1;
        });
        e.slurStops = kept;
      });
      flat.forEach(function (e) {
        if (e.slurStarts) e.slurStarts = e.slurStarts.filter(function (id) { return keep[id]; });
      });
      if (degenerate) stats.degenerateSlurs = degenerate;
    })();

    /* 跨小节的「其实是延音线的弧线」默认就地认掉（用户决策 2026-09-09）。
       传 {crossBarTies:false} 可关掉——只给对照演示用，生产别关。 */
    if (opts.crossBarTies !== false) {
      var r = resolveCrossBarSlurs(ir, 'smart');
      ir.stats.ties = r.converted;
      ir.stats.slurs = r.kept;
    } else { ir.stats.ties = 0; ir.stats.slurs = 0; }

    /* 延音线兜底校验：ABC 的 `-` 只有在**下一个音同高**时才能闭合。
       闭合不了的话 abcjs 会画一条横跨整行、两端不接音符的悬空弧
       （SVG class 里同时出现 abcjs-start-edge 和 abcjs-end-edge）。
       这里把所有闭合不了的 tieStart 清掉 —— 不论它是哪一步打上的。 */
    (function validateTies() {
      var flat = [];
      sections.forEach(function (sec) {
        sec.measures.forEach(function (m) { m.events.forEach(function (e) { flat.push(e); }); });
      });
      flat.forEach(function (e, i) {
        if (!e.tieStart) return;
        if (samePitchEvents(e, flat[i + 1])) return;
        e.tieStart = false;
        if (flat[i + 1]) flat[i + 1].tieStop = false;
        warn('TIE_DANGLING', '延音线右端点不同高或不存在，已取消（否则会画出悬空长弧）', e.src || null);
      });
    })();

    /* strict 歌的 melisma：延音线后半段不吃字，ABC 里写 `_`。
       同样必须排在 resolveCrossBarSlurs 之后 —— tieStop 是那一步才打上的。 */
    if (ir.meta.lyricsAvailable === 'strict') sections.forEach(function (sec) {
      sec.measures.forEach(function (m) {
        m.events.forEach(function (e) { e._melisma = (e.kind !== 'rest') && !!e.tieStop; });
      });
    });

    /* ⚠️ 顺序要求：歌词对位**必须**排在 balanceSlurs + resolveCrossBarSlurs 之后。
       它靠圆滑线结构判断 melisma，而那两步会整理括号、把跨小节同音弧线转成延音线。
       排在前面会看到未整理的结构 —— 实测准确率从 97.1% 掉到 91.5%。 */
    /* ── 非 strict 歌的歌词对位 ────────────────────────────────────────
       2026-09-09 实测修正：早先判定「一字多音在非 strict 数据里无标记、无法还原」，
       **这个判断是错的**。标记一直都在 —— 就是 `( )` 括号组本身：
       简谱里一个字唱多个音时，那几个音会被括号括起来。

       规则：括号组内**只有第一个音吃字**，其余音是 melisma 续音（ABC 的 `_`）。
       休止不吃字；延音线后半段（tieStop）也不吃字（唱的还是同一个字）。

       全曲库实测（59 首非 strict 歌，3440 个有词 cell）：
         按「每个发声音位一个字」        74.8% 精确
         按「括号组=一字多音」           97.1% 精确  ← 采用
       按歌：45/59 首 ≥95%，54/59 ≥90%，最差的一首也有 85%。 */
    if (ir.meta.lyricsAvailable === 'loose') (function assignLooseLyrics() {
      var byCell = {};
      sections.forEach(function (sec) {
        sec.measures.forEach(function (m) {
          var depth = 0;
          m.events.forEach(function (e) {
            var starts = (e.slurStarts || []).length, stops = (e.slurStops || []).length;
            var insideAlready = depth > 0;
            depth += starts;
            e._takesSyllable = (e.kind !== 'rest') && !e.tieStop && !insideAlready;
            e._melisma = (e.kind !== 'rest') && (e.tieStop || insideAlready);
            depth -= stops; if (depth < 0) depth = 0;
            if (e.src) {
              var k = e.src.si + '/' + e.src.li + '/' + e.src.ci;
              (byCell[k] = byCell[k] || []).push(e);
            }
          });
        });
      });
      Object.keys(byCell).forEach(function (k) {
        var raw = cellLyrics[k];
        if (!raw) return;
        var rows = [];
        for (var r = 0; r < raw.length; r++) {
          var txt = String(raw[r] == null ? '' : raw[r]).replace(/\{sp\}/g, '').replace(/[\u3164\u3000]/g, '');
          rows.push(txt.trim() ? SA.tokenizeLyric(txt) : []);
        }
        if (!rows.some(function (x) { return x.length; })) return;
        var takers = byCell[k].filter(function (e) { return e._takesSyllable; });
        takers.forEach(function (e, i) {
          e.lyrics = rows.map(function (row) { return row[i] || null; });
        });
        var n = takers.length;
        rows.forEach(function (row, r) {
          /* 只对**有内容**的歌词行核对字数。某个 cell 只有 lyric2 没有 lyric
             （第二段词的替换句）是正常写法，不该报警。 */
          if (row.length > 0 && row.length !== n) {
            warn('LYRIC_COUNT', '歌词' + (r ? r + 1 : '') + ' 有 ' + row.length + ' 字，需词音位 ' + n + ' 个',
              { si: +k.split('/')[0], li: +k.split('/')[1], ci: +k.split('/')[2] });
          }
        });
      });
    })();


    return ir;
  }

  /**
   * 把「其实是延音线的圆滑线」认出来。
   *
   * 背景（2026-09-09 实测全曲库 450 个跨小节 ( ) 组）：
   *   89% 两端同音  → 是**延音线**（一个音跨过小节线继续唱）
   *    9% 括号在小节线后立即收尾，右边没音 → 只是收尾半弧，丢掉
   *    2% 两端异音  → 才是真正的圆滑线
   * 简谱没法用增时线 `-` 跨小节，所以用弧线连两个同音的音符表示「按住不放」。
   * 判定用的是延音线的定义本身：**弧线两端相邻 + 音高相同**。
   *
   * @param {'smart'|'slur'} policy  'slur' = 一律当圆滑线（只给对照演示用）
   */
  function resolveCrossBarSlurs(ir, policy) {
    var converted = 0, kept = 0;
    if (policy === 'slur') return { converted: 0, kept: 0 };

    var flat = [];
    ir.sections.forEach(function (sec, si) {
      sec.measures.forEach(function (m, mi) {
        m.events.forEach(function (e) { flat.push({ e: e, si: si, mi: mi, no: m.no }); });
      });
    });
    var startOf = {}, stopOf = {};
    flat.forEach(function (x, i) {
      (x.e.slurStarts || []).forEach(function (id) { startOf[id] = i; });
      (x.e.slurStops || []).forEach(function (id) { if (id > 0) stopOf[id] = i; });
    });

    function samePitch(a, b) {
      if (!a.pitches.length || a.pitches.length !== b.pitches.length) return false;
      return a.pitches.every(function (p, k) {
        var q = b.pitches[k];
        return p.step === q.step && p.alter === q.alter && p.octave === q.octave;
      });
    }

    Object.keys(startOf).forEach(function (id) {
      var i = startOf[id], j = stopOf[id];
      if (j == null) return;
      if (j !== i + 1) { kept++; return; }                       // 端点不相邻 → 乐句圆滑线
      var A = flat[i].e, B = flat[j].e;
      /* 只认**跨小节**的。小节内部同音相邻的弧线没有证据说明它是延音线
         —— 简谱在小节内要延长会写增时线 `-` 或附点，用弧线更可能是符尾/乐句记号。
         跨小节则不同：增时线跨不过小节线，只能用弧线，实测 89% 两端同音。 */
      if (flat[i].si === flat[j].si && flat[i].mi === flat[j].mi) { kept++; return; }
      if (A.kind === 'rest' || B.kind === 'rest') { kept++; return; }
      if (!samePitch(A, B)) { kept++; return; }                  // 音高不同 → 真圆滑线
      /* 同音相邻 → 延音线 */
      A.tieStart = true; B.tieStop = true;
      A.slurStarts = (A.slurStarts || []).filter(function (x) { return String(x) !== String(id); });
      B.slurStops = (B.slurStops || []).filter(function (x) { return String(x) !== String(id); });
      A.tieFromSlur = true;
      converted++;
    });
    return { converted: converted, kept: kept };
  }

  /** 汇总统计（体检报告用）。first/last 小节按弱起惯例不参与拍数核对。 */
  function summarize(ir) {
    var all = [];
    ir.sections.forEach(function (s) { s.measures.forEach(function (m) { all.push(m); }); });
    var out = { total: 0, exact: 0, anacrusis: 0, suspicious: 0, skipped: 0, rows: [] };
    all.forEach(function (m, i) {
      if (i === 0 || i === all.length - 1) { out.skipped++; return; }
      if (!m.events.length) { out.skipped++; return; }
      if (m.hasTuplet) { out.skipped++; return; }             // 连音符时值非整数，另行核对
      out.total++;
      if (m.ok) { out.exact++; return; }
      if (m.anacrusisPair) { out.anacrusis++; return; }
      out.suspicious++;
      var beats = m.unitsActual / Q, exp = m.unitsExpected / Q;
      var cat = (m.unitsActual === 0) ? '空小节(0拍)'
        : (Math.abs(m.unitsActual - m.unitsExpected * 2) < 1e-9) ? '恰好2倍(漏小节线)'
          : (m.unitsActual > m.unitsExpected) ? '超出' : '不足';
      out.rows.push({ no: m.no, beats: beats, expected: exp, cat: cat, where: m.where, timeSign: m.timeSign });
    });
    return out;
  }

  return {
    songToIR: songToIR,
    summarize: summarize,
    resolveCrossBarSlurs: resolveCrossBarSlurs,
    trChordToken: trChordToken,
    /* 以下导出供单测与体检脚本使用 */
    parseSlotToken: parseSlotToken,
    pitchOf: pitchOf,
    splitDurable: splitDurable,
    splitBarNav: splitBarNav,
    normKey: normKey,
    parseTimeSign: parseTimeSign,
    inferPartStaffProps: inferPartStaffProps,
    UNITS_PER_QUARTER: Q
  };
});
