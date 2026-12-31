/* ══ 内联 shared/strict-align.js（严格对位纯函数层）— 权威版本在 shared/strict-align.js；改动先改那边跑测试再同步回此处。宿主页未单独加载它，故内联于此暴露全局 CecpStrictAlign ══ */
(function (root, factory) {
  var mod = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = mod;
  if (root) root.CecpStrictAlign = mod;
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this), function () {
  'use strict';

  /* ── 以下三个函数从 renderNStr 逐字复刻（见顶部同步警告）───────────────────── */

  function normalizeTimeSignValue(sig) {
    var m = String(sig || '').trim().replace(/\s+/g, '').replace(/／/g, '/').match(/^(\d{1,2})\/(\d{1,2})$/);
    return m ? (m[1] + '/' + m[2]) : '';
  }

  function extractInlineTimeSignToken(tok) {
    var m = String(tok || '').trim().match(/^\[(?:ts|timesign|meter):([^\]]+)\]$/i);
    return m ? normalizeTimeSignValue(m[1]) : '';
  }

  /* 小节线 / 导航记号 / 两者组合(||coda 等) —— 与三宿主 barNavOf 同一套判定，不用正则。 */
  function isBarNavTok(tk) {
    var BARS = { '|': 1, '||': 1, '||/': 1, '|]': 1, '|:': 1, ':|': 1, '|:|': 1 };
    var t = String(tk || '');
    if (BARS[t]) return true;
    var NAVS = ['fine', 'dc', 'ds', 'coda', 'segno'];
    for (var i = 0; i < NAVS.length; i++) {
      var n = NAVS[i];
      if (t.length >= n.length && t.slice(-n.length) === n) {
        var pre = t.slice(0, t.length - n.length);
        if (pre === '' || BARS[pre]) return true;
      }
    }
    return false;
  }

  function isDualAtom(tk) {
    if (!tk || tk === '/' || tk === '／' || tk === '!' || tk.charAt(0) === '~' || tk.charAt(0) === '*') return false;
    if (tk === '(' || tk === ')' || tk === '([' || tk === '])' || tk === '}' || tk === '[v1' || tk === '[v2' || tk === ']v') return false;
    if (isBarNavTok(tk)) return false;   // 小节线/导航记号/两者组合(如 ||coda) 都不是音位
    if (/^\{(3|5)$/.test(tk)) return false;
    if (extractInlineTimeSignToken(tk)) return false;
    if (/^\[v:(.+)\]$/.test(tk)) return false;
    return true;
  }

  /* dual-merge 分词：与 renderNStr 里那段 while 循环逐字一致（把 `X / Y` 合成 `X/Y`）。 */
  function tokenizeN(nStr) {
    var s = String(nStr || '').trim();
    if (!s) return [];
    var rawToks = s.split(/\s+/), toks = [], ti = 0;
    while (ti < rawToks.length) {
      if (ti + 2 < rawToks.length && (rawToks[ti + 1] === '/' || rawToks[ti + 1] === '／') && isDualAtom(rawToks[ti]) && isDualAtom(rawToks[ti + 2])) {
        toks.push(rawToks[ti] + '/' + rawToks[ti + 2]);
        ti += 3;
        continue;
      }
      toks.push(rawToks[ti]);
      ti++;
    }
    return toks;
  }

  /* ── 对位纯函数 ───────────────────────────────────────────────────────────── */

  /** 把 n 串切成音位序列。返回音位 token 数组（结构 token 已剔除，dual 已合并）。 */
  function splitSlots(nStr) {
    return tokenizeN(nStr).filter(isDualAtom);
  }

  /** 一个和弦 token 可能叠两个：逗号分隔。返回 [下, 上, ...]（第一个在下）。 */
  function splitChordStack(tok) {
    if (tok == null) return [];
    return String(tok).split(',').map(function (s) { return s.trim(); }).filter(function (s) { return s.length; });
  }

  function parseFieldTokens(str) {
    var s = String(str == null ? '' : str).trim();
    return s ? s.split(/\s+/) : [];
  }

  /* ── 歌词智能分词（仅 lyric 字段用；chord/n 不走这里）——同 shared/strict-align.js ──
     中文连写每字一位；拖腔/无词的音写 `@`；标点自动粘前一个字（不占音位）；英文/拼音按空格断音节。
     不用正则做分类（charCode + indexOf），免模板转义坑。改动先改 shared 跑测试再同步回此处。 */
  var LYRIC_PUNCT = '，。、；：？！…—―～·「」『』（）〔〕【】《》〈〉“”‘’,.;:?!(){}';
  function isLyricPunctChar(ch) { return LYRIC_PUNCT.indexOf(ch) >= 0; }
  function isLyricWordChar(ch) {
    var c = ch.charCodeAt(0);
    return (c >= 48 && c <= 57) || (c >= 65 && c <= 90) || (c >= 97 && c <= 122) || ch === "'" || ch === '-';
  }
  function isLyricSpaceChar(ch) { return ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r' || ch === '　'; }

  /* 和弦智能分词（仅 chord）：空格分隔 + `@` 自分隔，使 `C@@@G@` = `C @ @ @ G @`；真和弦整体保留、`C,G` 不拆。同 shared/strict-align.js。 */
  function tokenizeChord(str) {
    var s = String(str == null ? '' : str).trim();
    if (!s) return [];
    var raw = s.split(/\s+/), out = [];
    for (var i = 0; i < raw.length; i++) {
      var t = raw[i], buf = '';
      for (var j = 0; j < t.length; j++) {
        var ch = t.charAt(j);
        if (ch === '@') { if (buf) { out.push(buf); buf = ''; } out.push('@'); }
        else buf += ch;
      }
      if (buf) out.push(buf);
    }
    return out;
  }

  function tokenizeLyric(str) {
    var arr = Array.from(String(str == null ? '' : str)), toks = [], buf = '';
    function flush() { if (buf) { toks.push(buf); buf = ''; } }
    for (var i = 0; i < arr.length; i++) {
      var ch = arr[i];
      if (isLyricSpaceChar(ch)) { flush(); continue; }
      if (ch === '@') { flush(); toks.push('@'); continue; }
      if (isLyricPunctChar(ch)) {
        if (buf) buf += ch;
        else if (toks.length && toks[toks.length - 1] !== '@') toks[toks.length - 1] += ch;
        else buf += ch;
        continue;
      }
      if (isLyricWordChar(ch)) { buf += ch; continue; }
      flush(); toks.push(ch);
    }
    flush();
    return toks;
  }

  /* 尾随标点拆分（悬挂渲染用）：`说，`→{base:'说',punct:'，'}；同 shared/strict-align.js。 */
  function splitTrailingPunct(s) {
    s = String(s == null ? '' : s);
    var i = s.length;
    while (i > 0 && isLyricPunctChar(s.charAt(i - 1))) i--;
    if (i === 0) return { base: s, punct: '' };
    return { base: s.slice(0, i), punct: s.slice(i) };
  }

  /** 把一行 strict 歌词/字段串还原成"纯展示/搜索文本"：丢掉 `@`（空位）与音位间空白，
   *  相邻两个拉丁词之间保留一个空格。用于搜索 haystack、歌词面板、song.lyrics 拼接——
   *  strict 下 `@` 绝不能漏进展示或搜索串。老串（无空白可分/无 @）原样返回，安全。 */
  function strictLyricPlain(str) {
    var toks = tokenizeLyric(str), out = '';
    for (var i = 0; i < toks.length; i++) {
      var t = toks[i];
      if (t === '@') continue;
      if (out && /[0-9A-Za-z]$/.test(out) && /^[0-9A-Za-z]/.test(t)) out += ' ';
      out += t;
    }
    return out;
  }

  /* 把一行字段（chord 或某行 lyric）对到音位上；@ / 缺失 → null；不足/超出 → warning。 */
  function alignField(fieldName, raw, slotCount, warnings) {
    var toks = fieldName === 'chord' ? tokenizeChord(raw) : tokenizeLyric(raw);
    var vals = [];
    for (var i = 0; i < slotCount; i++) {
      var t = i < toks.length ? toks[i] : null;
      vals.push((t === '@' || t == null) ? null : t);
    }
    if (toks.length !== slotCount) {
      if (toks.length > slotCount) {
        warnings.push({
          field: fieldName, kind: 'over',
          slot: slotCount + 1, extra: toks.length - slotCount,
          message: fieldName + '：共 ' + slotCount + ' 个音位，但写了 ' + toks.length + ' 个 token —— 第 ' + (slotCount + 1) + ' 个 token 起没有对应音位（多出 ' + (toks.length - slotCount) + ' 个）'
        });
      } else {
        warnings.push({
          field: fieldName, kind: 'under',
          slot: toks.length + 1, missing: slotCount - toks.length,
          message: fieldName + '：共 ' + slotCount + ' 个音位，只写到第 ' + toks.length + ' 个 —— 第 ' + (toks.length + 1) + ' 个音位起没内容（还差 ' + (slotCount - toks.length) + ' 个）'
        });
      }
    }
    return vals;
  }

  /**
   * 把一整行（一个 line 里的一组 seg 拼出来的 n/chord/lyric*）做严格对位。
   * @param {string} nStr   简谱串
   * @param {string} chord  和弦串（空格分隔，@=空位，逗号=叠和弦）
   * @param {string|string[]} lyrics 一行或多行歌词串
   * @returns {{slotCount:number, slots:string[], chords:(string|null)[],
   *            lyrics:(string|null)[][], warnings:object[]}}
   *   chords[i] / lyrics[k][i] 为该音位的原始 token（含逗号叠和弦）或 null（空位）。
   *   `@` 永不出现在返回值里（一律转 null），杜绝漏进展示/搜索。
   */
  function alignRow(nStr, chord, lyrics) {
    var lys = lyrics == null ? [] : (Array.isArray(lyrics) ? lyrics : [lyrics]);
    var slots = splitSlots(nStr);
    var n = slots.length;
    var warnings = [];
    var chords = alignField('chord', chord, n, warnings);
    var outLyrics = [];
    for (var k = 0; k < lys.length; k++) {
      outLyrics.push(alignField(k === 0 ? 'lyric' : 'lyric' + (k + 1), lys[k], n, warnings));
    }
    return { slotCount: n, slots: slots, chords: chords, lyrics: outLyrics, warnings: warnings };
  }

  return {
    splitSlots: splitSlots,
    alignRow: alignRow,
    splitChordStack: splitChordStack,
    strictLyricPlain: strictLyricPlain,
    tokenizeN: tokenizeN,
    tokenizeLyric: tokenizeLyric,
    tokenizeChord: tokenizeChord,
    splitTrailingPunct: splitTrailingPunct,
    isDualAtom: isDualAtom,           // 导出仅供测试对拍；生产判定走 splitSlots
    _timeSign: { normalizeTimeSignValue: normalizeTimeSignValue, extractInlineTimeSignToken: extractInlineTimeSignToken }
  };
});
/* ══ /内联 strict-align（END）══ */

/**
 * youth-engine.js v3.1
 * 橄榄树团契 · 青年聚会渲染引擎
 * 托管于 GitHub Pages，所有帖子共用
 *
 * 使用方式A（新，推荐）：
 *   YouthEngine.render('2026-03', document.getElementById('ym-root'));
 *
 * 使用方式B（旧，向后兼容）：
 *   window.YouthMeeting = { ... }; // 帖子里定义
 *   <script src="youth-engine.js"></script>  // 自动读取并渲染
 */

/* ══════════ GitHub Pages / MusicLib 基础路径 ══════════ */
var YM_BASE = 'https://cye04.github.io/Cecp';
var SONGS_BASE = 'https://cye04.github.io/songs';
var YM_MUSICLIB_BASE = (function () {
  try {
    if (window.CECP_STAFF_BASE) return String(window.CECP_STAFF_BASE).replace(/\/?$/, '/');
  } catch (_) {}
  return 'https://musiclib.cecp.it/';
})();
var YM_LOGO_SRC = YM_MUSICLIB_BASE + 'olive-fellowship-logo.png';
var YM_LOGO_FALLBACK_SRCS = [
  YM_LOGO_SRC,
  'https://cdn.jsdelivr.net/gh/CYE04/musiclib@main/public/olive-fellowship-logo.png',
  'https://raw.githubusercontent.com/CYE04/musiclib/main/public/olive-fellowship-logo.png'
];

window.YouthEngine = {};

(function () {
  'use strict';

  // 模块级变量，由 _run() 赋值
  var C, ROOT;

  var _staffViewPromise = null;
  function loadStaffView() {
    if (window.CecpStaffView) return Promise.resolve(window.CecpStaffView);
    if (!_staffViewPromise) {
      _staffViewPromise = new Promise(function (resolve, reject) {
        var s = document.createElement('script');
        s.src = YM_MUSICLIB_BASE + 'staff-view.js?v=20261231-multipage';
        s.onload = function () {
          if (window.CecpStaffView) resolve(window.CecpStaffView);
          else { _staffViewPromise = null; s.remove(); reject(new Error('staff-view missing global')); }
        };
        s.onerror = function () { _staffViewPromise = null; s.remove(); reject(new Error('staff-view load failed')); };
        document.head.appendChild(s);
      });
    }
    return _staffViewPromise;
  }

  var LEGACY_NO_GAME_TEXT = '本周没有游戏活动哦👀';

  function trimStr(v) {
    return typeof v === 'string' ? v.trim() : '';
  }

  function isMeaningfulGameText(txt) {
    var t = trimStr(txt);
    return !!t && t !== LEGACY_NO_GAME_TEXT;
  }

  function isActivityMode(cfg) {
    if (!cfg) return false;
    var t = trimStr(cfg.type).toLowerCase();
    if (t === 'activity' || t === 'game') return true;
    if (t === 'bible' || t === 'message') return false;

    if (cfg.activity) {
      if (typeof cfg.activity === 'string' && trimStr(cfg.activity)) return true;
      if (typeof cfg.activity === 'object' && !Array.isArray(cfg.activity)) {
        var keys = ['title', 'name', 'desc', 'description', 'text', 'bibleRef', 'rulesUrl', 'pptUrl', 'videoUrl', 'tutorialUrl'];
        for (var i = 0; i < keys.length; i++) {
          if (trimStr(cfg.activity[keys[i]])) return true;
        }
      }
    }

    if (!trimStr(cfg.speaker) && !trimStr(cfg.topic)) {
      if (trimStr(cfg.gameTitle)) return true;
      if (Array.isArray(cfg.sectionOrder)) {
        var norm = cfg.sectionOrder.map(function (s) {
          var k = trimStr(s).toLowerCase();
          if (k === 'schedule') return 'flow';
          if (k === 'activity') return 'game';
          return k;
        });
        var gi = norm.indexOf('game');
        var mi = norm.indexOf('message');
        if (gi !== -1 && (mi === -1 || gi < mi)) return true;
      }
    }
    return false;
  }

  function getActivityInfo(cfg) {
    var actMode = isActivityMode(cfg);
    var raw = cfg && cfg.activity;
    var obj = (raw && typeof raw === 'object' && !Array.isArray(raw)) ? raw : null;
    var rawStr = typeof raw === 'string' ? trimStr(raw) : '';
    var title = trimStr(obj && (obj.title || obj.name)) || rawStr || trimStr(cfg && cfg.gameTitle) || (actMode ? trimStr(cfg && cfg.pptLabel) : '');
    var desc = trimStr(obj && (obj.desc || obj.description || obj.text)) || (isMeaningfulGameText(cfg && cfg.gameText) ? trimStr(cfg && cfg.gameText) : '');
    var bibleRef = trimStr(obj && obj.bibleRef) || (actMode ? trimStr(cfg && cfg.bibleRef) : '');
    var rulesUrl = trimStr(obj && (obj.rulesUrl || obj.pptUrl)) || (actMode ? trimStr(cfg && cfg.pptUrl) : '');
    var rulesLabel = trimStr(obj && (obj.rulesLabel || obj.pptLabel)) || (rulesUrl ? (trimStr(cfg && cfg.pptLabel) || (title ? title + ' · 活动规则' : '活动规则')) : '');
    var rulesPreviewUrl = trimStr(obj && (obj.rulesPreviewUrl || obj.pptPreviewUrl)) || (actMode ? trimStr(cfg && cfg.pptPreviewUrl) : '');
    var videoUrl = trimStr(obj && (obj.videoUrl || obj.tutorialUrl)) || (actMode ? trimStr(cfg && cfg.tutorialUrl) : '');
    var videoTitle = trimStr(obj && (obj.videoTitle || obj.tutorialTitle)) || (videoUrl ? (trimStr(cfg && cfg.tutorialTitle) || '游戏规则视频') : '');
    return {
      title: title,
      desc: desc,
      bibleRef: bibleRef,
      rulesUrl: rulesUrl,
      rulesLabel: rulesLabel,
      rulesPreviewUrl: rulesPreviewUrl,
      videoUrl: videoUrl,
      videoTitle: videoTitle
    };
  }

  function isDefaultBibleSchedule(sched) {
    if (!Array.isArray(sched) || sched.length !== 3) return false;
    var e0 = trimStr(sched[0] && sched[0].event);
    var e1 = trimStr(sched[1] && sched[1].event);
    var e2 = trimStr(sched[2] && sched[2].event);
    return /诗歌|敬拜/.test(e0) && e1 === '圣经分享' && /祷告|结束/.test(e2);
  }

  function _applyDefaults(C) {
    C.time = C.time || '每周日 12:00 – 13:30';
    C.gameText = trimStr(C.gameText);
    var actMode = isActivityMode(C);
    if (C.schedule === false) {
      C.schedule = [];
    } else if (!Array.isArray(C.schedule) || !C.schedule.length) {
      C.schedule = actMode
        ? [
            { time:'12:00 – 12:30', event:'诗歌敬拜', emoji:'🎶' },
            { time:'12:30 – 13:30', event:'游戏活动', emoji:'🎮' },
            { time:'13:30',         event:'祷告 & 结束', emoji:'🙏' },
          ]
        : [
            { time:'12:00 – 12:30', event:'诗歌敬拜', emoji:'🎶' },
            { time:'12:30 – 13:30', event:'圣经分享', emoji:'📖' },
            { time:'13:30',         event:'祷告 & 结束', emoji:'🙏' },
          ];
    } else if (actMode && !trimStr(C.speaker) && !trimStr(C.topic) && isDefaultBibleSchedule(C.schedule)) {
      C.schedule = C.schedule.map(function (row, idx) {
        if (idx !== 1) return row;
        return { time: row.time, event: '游戏活动', emoji: '🎮' };
      });
    }
    C.songs = C.songs || [];
    if (C.instagramUrl === undefined) C.instagramUrl = 'https://www.instagram.com/cecp.it_youth';
    C.apiBase = C.apiBase || 'https://script.google.com/macros/s/AKfycbxihf7j08Pkus9rWBqectkmJ7PbJNVdhPTrbNL8v3wm1vTbJ76xE6ksNKytTe4SUii3_Q/exec';
  }

  /* ══════════════ CSS 只注入一次 ══════════════ */
  var _cssInjected = false;
  function _injectCSS() {
    if (_cssInjected) return;
    _cssInjected = true;

    var fontLink = document.createElement('link');
    fontLink.rel = 'stylesheet';
    fontLink.href = 'https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@300;400;500;600&family=Noto+Serif+SC:wght@400;700&family=DM+Mono:wght@400;500&family=Space+Mono:wght@400;700&display=swap';
    document.head.appendChild(fontLink);

    var style = document.createElement('style');
    style.textContent = `
/* ── theme vars ── */
:root{
  color-scheme:light;
  /* ── SEMANTIC TOKENS — single source of truth (soft neutral surfaces + ink blue) ── */
  /* surfaces: base < elevated < elevated-2 ; sunken for insets/inputs */
  --ym-bg-base:#F5F4F1;--ym-bg-elevated:#FFFFFF;--ym-bg-elevated-2:#FAF9F6;--ym-bg-sunken:#ECEEEB;
  /* text — neutral ramp; tertiary maintains 4.5:1 across opaque light surfaces */
  --ym-text-primary:#252D35;--ym-text-secondary:#56616B;--ym-text-tertiary:#626D77;
  /* separators (cool) */
  --ym-separator:rgba(20,30,55,.10);--ym-separator-strong:rgba(20,30,55,.16);
  /* accent — ink blue; a softer companion for secondary highlights */
  --ym-accent:#315F86;--ym-accent-hover:#254D70;--ym-accent-pressed:#1D3E5B;--ym-accent-subtle:rgba(49,95,134,.09);
  --ym-accent-2:#527EA1;--ym-on-accent:#FFFFFF;
  /* team accents — muted blue / indigo / teal */
  --ym-team-a:#315F86;--ym-team-b:#6C5790;--ym-team-c:#247478;
  /* section palette */
  --ym-sec-flow:#2E6499;--ym-sec-songs:#B97B1E;--ym-sec-message:#6D52A2;--ym-sec-ppt:#B85D3B;--ym-sec-replay:#1F7A80;--ym-sec-game:#B54A6A;--ym-sec-tutorial:#1E7A56;
  /* status */
  --ym-success:#1F9D57;--ym-warning:#C2740A;--ym-danger:#D9463C;
  /* elevation — multi-layer, low-alpha, large blur, cool-tinted (no hard black edges) */
  --ym-sh:0 1px 2px rgba(20,30,55,.06),0 8px 24px rgba(20,30,55,.07);
  --ym-sh-lg:0 2px 4px rgba(20,30,55,.06),0 18px 48px rgba(20,30,55,.11);
  --ym-elev:0 2px 4px rgba(20,30,55,.06),0 24px 70px rgba(20,30,55,.12),0 1px 0 rgba(255,255,255,.8) inset;
  /* radius / motion */
  --ym-r-btn:11px;--ym-r-card:14px;--ym-r-container:20px;
  --ym-ease:cubic-bezier(.22,1,.36,1);--ym-ease-spring:cubic-bezier(.32,.72,0,1);--ym-dur:.22s;
  /* floating dock & toast glass surfaces */
  --ym-dock-bg:rgba(255,255,255,.78);--ym-dock-border:rgba(20,30,55,.10);--ym-dock-sh:0 6px 24px rgba(20,30,55,.08),0 1px 0 rgba(255,255,255,.85) inset;
  --ym-dock-pill:rgba(20,30,55,.06);--ym-dock-pill-active:#FFFFFF;--ym-dock-pill-sh:0 1px 3px rgba(20,30,55,.10),0 4px 12px rgba(20,30,55,.06);
  --ym-toast-bg:rgba(28,32,40,.90);--ym-toast-ink:#F6F8FB;
  /* editorial: serif display face (hymnal/scripture voice) + section rules */
  --ym-serif:Georgia,"Songti SC","Noto Serif SC","Source Han Serif SC","STSong",serif;
  --ym-rule:rgba(49,70,88,.32);--ym-line-soft:rgba(20,22,30,.07);
  /* z-index scale (no scattered magic numbers): raised < chord-panel < lightbox < overlay < modal; FABs (footer) live at 2147483630, below youth overlays */
  --ym-z-raised:10;--ym-z-chord:2147482000;--ym-z-lightbox:2147483640;--ym-z-overlay:2147483646;--ym-z-modal:2147483647;
  /* bottom clearance so the last card / player clears the fixed FAB cluster + system safe area */
  --ym-safe-bottom:calc(88px + env(safe-area-inset-bottom,0px));
  /* platform brand — fixed, non-themed */
  --ym-youtube:#ff0033;--ym-youtube-hover:#e6002e;

  /* ── LEGACY ALIASES → semantic tokens (keeps existing var(--ym-*) refs working) ── */
  --ym-bg:var(--ym-bg-base);--ym-card:var(--ym-bg-elevated);
  --ym-ink:var(--ym-text-primary);--ym-ink2:var(--ym-text-secondary);--ym-ink3:var(--ym-text-tertiary);
  --ym-border:var(--ym-separator);--ym-border-md:var(--ym-separator-strong);--ym-soft:rgba(20,30,55,.05);
  --ym-glow:var(--ym-accent-subtle);--ym-warm:rgba(74,163,232,.14);--ym-mint:rgba(14,154,174,.12);
  --ym-page:var(--ym-bg-base);--ym-panel:var(--ym-bg-elevated);--ym-panel-2:var(--ym-bg-elevated-2);--ym-glass:rgba(255,255,255,.72);
  --ym-chip:rgba(255,255,255,.66);--ym-chip-hover:#FFFFFF;--ym-line:var(--ym-separator);
  --ym-brand:var(--ym-accent);--ym-brand2:var(--ym-accent-2);--ym-brand3:var(--ym-accent-2);--ym-on-brand:var(--ym-on-accent);
  --ym-accent2:var(--ym-accent-hover);
  --ym-capo:#0B6FE3;--ym-capo-bg:rgba(11,111,227,.08);--ym-capo-ln:rgba(11,111,227,.2);
  --ym-chord-ink:#0B6FE3;
  /* 歌词分行配色：第 1 行纯黑，第 2/3/4 行深蓝/深绿/深紫 —— 都要够深，别用浅色/降透明度 */
  --ym-ly2:#123C8F;--ym-ly3:#0E4F33;--ym-ly4:#5C2178;--lyric-extra-lightness:29%;
  --yb:var(--ym-bg-elevated);--yt:var(--ym-text-primary);--ym:var(--ym-text-secondary);--ybr:var(--ym-separator);--ysh:rgba(20,30,55,.24);--ybk:rgba(15,20,35,.55);
}
@media(prefers-color-scheme:dark){
  :root{
    color-scheme:dark;
    /* dark surfaces: cool neutral charcoal (Apple system dark, never pure black); lightness rises to signal elevation */
    --ym-bg-base:#121418;--ym-bg-elevated:#1C1F26;--ym-bg-elevated-2:#252932;--ym-bg-sunken:#0D0E12;
    --ym-text-primary:#ECEEF3;--ym-text-secondary:#A6AEBD;--ym-text-tertiary:#9AA5B4;
    --ym-separator:rgba(255,255,255,.09);--ym-separator-strong:rgba(255,255,255,.15);
    --ym-accent:#6EA3E6;--ym-accent-hover:#84B2EC;--ym-accent-pressed:#5B93DA;--ym-accent-subtle:rgba(110,163,230,.16);
    --ym-accent-2:#5B93DA;--ym-on-accent:#0A1220;
    --ym-rule:rgba(180,199,218,.30);--ym-line-soft:rgba(255,255,255,.07);
    --ym-team-a:#4C9BFF;--ym-team-b:#8E8CFF;--ym-team-c:#3FC4D6;
    --ym-sec-flow:#60A5FA;--ym-sec-songs:#F0B44C;--ym-sec-message:#A78BFA;--ym-sec-ppt:#F08A65;--ym-sec-replay:#4FD1C5;--ym-sec-game:#F472B6;--ym-sec-tutorial:#4ADE80;
    --ym-success:#4ADE80;--ym-warning:#E3B457;--ym-danger:#F0756A;
    --ym-sh:0 1px 2px rgba(0,0,0,.4),0 8px 24px rgba(0,0,0,.34);
    --ym-sh-lg:0 2px 6px rgba(0,0,0,.44),0 20px 52px rgba(0,0,0,.44);
    --ym-elev:0 2px 6px rgba(0,0,0,.4),0 24px 70px rgba(0,0,0,.46),0 1px 0 rgba(255,255,255,.05) inset;
    --ym-dock-bg:rgba(24,27,34,.78);--ym-dock-border:rgba(255,255,255,.11);--ym-dock-sh:0 12px 32px rgba(0,0,0,.44),0 1px 0 rgba(255,255,255,.07) inset;
    --ym-dock-pill:rgba(255,255,255,.06);--ym-dock-pill-active:rgba(255,255,255,.13);--ym-dock-pill-sh:0 1px 2px rgba(0,0,0,.35),0 1px 0 rgba(255,255,255,.08) inset;
    --ym-toast-bg:rgba(30,34,43,.92);--ym-toast-ink:#F2F5FA;

    --ym-bg:var(--ym-bg-base);--ym-card:var(--ym-bg-elevated);
    /* 暗色下同样三种色相，提亮到深底上看得清 */
    --ym-ly2:#7FB0FF;--ym-ly3:#52C994;--ym-ly4:#C88FEC;--lyric-extra-lightness:73%;
    --ym-ink:var(--ym-text-primary);--ym-ink2:var(--ym-text-secondary);--ym-ink3:var(--ym-text-tertiary);
    --ym-border:var(--ym-separator);--ym-border-md:var(--ym-separator-strong);--ym-soft:rgba(255,255,255,.06);
    --ym-glow:var(--ym-accent-subtle);--ym-warm:rgba(99,179,242,.14);--ym-mint:rgba(63,196,214,.12);
    --ym-page:var(--ym-bg-base);--ym-panel:var(--ym-bg-elevated);--ym-panel-2:var(--ym-bg-elevated-2);--ym-glass:rgba(28,31,38,.78);
    --ym-chip:rgba(255,255,255,.05);--ym-chip-hover:rgba(255,255,255,.09);--ym-line:var(--ym-separator);
    --ym-brand:var(--ym-accent);--ym-brand2:var(--ym-accent-2);--ym-brand3:var(--ym-accent-2);--ym-on-brand:var(--ym-on-accent);
    --ym-accent2:var(--ym-accent-hover);
    --ym-capo:#4C9BFF;--ym-capo-bg:rgba(76,155,255,.14);--ym-capo-ln:rgba(76,155,255,.26);
    --ym-chord-ink:#4C9BFF;
    --yb:var(--ym-bg-elevated);--yt:var(--ym-text-primary);--ym:var(--ym-text-secondary);--ybr:var(--ym-separator);--ysh:rgba(0,0,0,.65);--ybk:rgba(0,0,0,.8);
  }
}
*,*::before,*::after{box-sizing:border-box}
.ym-bottom-safe{height:var(--ym-safe-bottom);flex:0 0 auto;pointer-events:none}
:where(a,button,input,textarea,select,[role="button"],[tabindex]):focus-visible{outline:2px solid var(--ym-accent);outline-offset:2px}
:where(a,button,input,textarea,select,[role="button"],[tabindex]):focus:not(:focus-visible){outline:none}
.ym-tilt{position:relative;max-width:100%}
.ym-tilt::after{display:none}
.ym-reveal{opacity:1;transform:none;transition:opacity .42s var(--ym-ease),transform .46s var(--ym-ease)}
.ym-motion .ym-reveal:not(.in){opacity:0;transform:translateY(10px)}
.ym-reveal.in{opacity:1;transform:none}
@media(hover:none),(pointer:coarse){.ym-tilt:hover{box-shadow:var(--ym-sh-lg);transform:none!important}.ym-tilt::after{display:none}}
@media(prefers-reduced-motion:reduce){.ym-tilt,.ym-tilt::after,.ym-reveal,.sw-panel,.ym-song-panel.active,.wr-group-anim,.ym-toast,.ym-nav-dock{transition:none!important;animation:none!important;transform:none!important}.ym-nav-indicator,.wr-tab-indicator,.ym-song-indicator,.sw-metro .msettings{transition:none!important}.ym-reveal{opacity:1!important}}
@media(display-mode:standalone),(hover:none) and (pointer:coarse){
  .ym-nav-dock.is-stuck,.sw-metro .msettings,.ym-toast,
  .ym-bible-modal .hbw-backdrop,
  html.ym-page-active #header-menu .nt-header-glass,
  html.ym-page-active .nt-scroll-to-top,
  html.ym-page-active .nt-action-bar{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}
  .ym-nav-dock.is-stuck,html.ym-page-active #header-menu .nt-header-glass{background:var(--ym-bg)!important}
  .ym-bible-modal .hbw-backdrop{background:rgba(15,20,35,.66)!important}
}

/* ── Hide Halo global bottom-left floating buttons & style native bar IG link ── */
html.ym-page-active cecp-intercom,html.ym-page-active cecp-intercom-layer,html.ym-page-active .rt7-fab,html.ym-page-active .rt7-mask,html.ym-page-active .rt7-hub,html.ym-page-active .rt7-hl,html.ym-page-active .rt7-ring,html.ym-page-active .rt7-tip{display:none!important}
.nt-action.ym-bar-ins{display:inline-flex;align-items:center;justify-content:center;text-decoration:none}
.nt-action.ym-bar-ins svg{width:1.1rem;height:1.1rem;display:block;flex:0 0 auto}
@media(hover:hover) and (pointer:fine){.nt-action.ym-bar-ins:hover{color:#E1306C}}
@media(prefers-color-scheme:dark) and (hover:hover) and (pointer:fine){.nt-action.ym-bar-ins:hover{color:#F77737}}

/* ── Masthead & Sticky Glass Nav Bar ── */
.ym-mast{width:100%;min-width:0;margin:0 auto;padding:28px 0 14px}
.ym-mast-top{display:flex;align-items:center;justify-content:space-between;gap:8px 12px;flex-wrap:wrap}
.ym-eyebrow{display:flex;align-items:center;gap:10px;font-size:12px;font-weight:600;letter-spacing:.2em;color:var(--ym-ink2)}
.ym-eyebrow-dot{width:4px;height:4px;border-radius:50%;background:var(--ym-accent);flex:0 0 auto}
.ym-mast-title{font-family:var(--ym-serif);font-weight:400;font-size:clamp(30px,7.4vw,42px);line-height:1.13;letter-spacing:.01em;color:var(--ym-ink);margin:14px 0 10px;overflow-wrap:anywhere}
.ym-mast-lede{font-size:15px;line-height:1.65;color:var(--ym-ink2);margin:0;max-width:36ch}
.ym-mast-meta{margin-top:14px;font-family:'DM Mono','SF Mono',ui-monospace,monospace;font-size:12.5px;letter-spacing:.02em;color:var(--ym-ink3)}
.ym-nav-slot{width:100%;max-width:100%;margin:4px 0 22px}
.ym-nav-dock{position:relative;z-index:120;margin:0;padding:4px;border-radius:10px;background:var(--ym-dock-pill);border:1px solid var(--ym-line);display:flex;align-items:center;justify-content:space-between;gap:4px;width:100%;max-width:100%;box-sizing:border-box;color:var(--ym-ink);font-family:-apple-system,BlinkMacSystemFont,"PingFang SC","Hiragino Sans GB","Microsoft YaHei",system-ui,sans-serif;line-height:1.4;transition:background-color .28s var(--ym-ease),border-color .28s var(--ym-ease),box-shadow .28s var(--ym-ease)}
.ym-nav-dock.is-stuck{position:fixed;z-index:2147480000;margin:0;max-width:calc(100vw - 20px);background:var(--ym-dock-bg);border-color:color-mix(in srgb,var(--nav-active-accent,var(--ym-accent)) 28%,var(--ym-dock-border));box-shadow:var(--ym-dock-sh);backdrop-filter:saturate(180%) blur(18px);-webkit-backdrop-filter:saturate(180%) blur(18px)}
@media(prefers-color-scheme:dark){.ym-nav-dock.is-stuck{backdrop-filter:brightness(125%) saturate(180%) blur(18px);-webkit-backdrop-filter:brightness(125%) saturate(180%) blur(18px)}}
.ym-mast-nav-scroll{position:relative;flex:1 1 auto;min-width:0;overflow-x:auto;overflow-y:hidden;scrollbar-width:none;-webkit-overflow-scrolling:touch;scroll-snap-type:x proximity;border-radius:7px}
.ym-mast-nav-scroll::-webkit-scrollbar{display:none}
.ym-mast-nav-scroll.is-overflowing{-webkit-mask-image:linear-gradient(90deg,#000 0%,#000 calc(100% - 22px),transparent 100%);mask-image:linear-gradient(90deg,#000 0%,#000 calc(100% - 22px),transparent 100%)}
.ym-mast-nav{--nav-active-accent:var(--ym-sec-flow);position:relative;display:inline-flex;align-items:center;gap:2px;min-width:max-content;margin-top:0;padding:0}
.ym-nav-indicator{position:absolute;top:0;bottom:0;left:0;border-radius:7px;background:color-mix(in srgb,var(--nav-active-accent,var(--ym-accent)) 14%,var(--ym-dock-pill-active));box-shadow:var(--ym-dock-pill-sh),inset 0 -2px 0 color-mix(in srgb,var(--nav-active-accent,var(--ym-accent)) 80%,transparent);pointer-events:none;opacity:0;transform:translate3d(0,0,0);transition:transform .34s var(--ym-ease-spring),width .34s var(--ym-ease-spring),opacity .2s var(--ym-ease),background-color .28s var(--ym-ease),box-shadow .28s var(--ym-ease);z-index:0}
.ym-nav-indicator.ready{opacity:1}
.ym-mast-link[data-section="flow"]{--nav-accent:var(--ym-sec-flow)}
.ym-mast-link[data-section="songs"]{--nav-accent:var(--ym-sec-songs)}
.ym-mast-link[data-section="message"]{--nav-accent:var(--ym-sec-message)}
.ym-mast-link[data-section="ppt"]{--nav-accent:var(--ym-sec-ppt)}
.ym-mast-link[data-section="replay"]{--nav-accent:var(--ym-sec-replay)}
.ym-mast-link[data-section="game"]{--nav-accent:var(--ym-sec-game)}
.ym-mast-link[data-section="tutorial"]{--nav-accent:var(--ym-sec-tutorial)}
.ym-mast-link{position:relative;z-index:1;display:inline-flex;align-items:center;justify-content:center;padding:6px 13px;border-radius:7px;font-size:13.5px;font-weight:500;color:var(--ym-ink2);text-decoration:none;cursor:pointer;background:none;border:0;font-family:inherit;white-space:nowrap;scroll-snap-align:center;transition:color .2s var(--ym-ease),transform .15s var(--ym-ease)}
.ym-mast-link:hover,.ym-mast-link.active{color:var(--ym-ink)}
.ym-mast-link.active{font-weight:600;color:var(--nav-accent,var(--ym-ink))}
@media(prefers-color-scheme:dark){.ym-mast-link.active{color:#FFFFFF}}
.ym-mast-link:active{transform:scale(.96)}

/* ── Schedule ── */
/* ── animated inline icons ── */
.ym-ic{width:1em;height:1em;display:inline-block;vertical-align:-.14em;flex:0 0 auto;stroke:currentColor;fill:none;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round;overflow:visible}
@keyframes ym-ic-pop{0%{opacity:0;transform:scale(.55) translateY(3px)}62%{opacity:1;transform:scale(1.1)}100%{opacity:1;transform:scale(1)}}
.ym-ic-pop{animation:ym-ic-pop .5s var(--ym-ease) both}
@keyframes ym-node-in{0%{opacity:0;transform:scale(.68) translateY(5px)}70%{opacity:1;transform:scale(1.06)}100%{opacity:1;transform:scale(1)}}
.ym-tl-node-in{animation:ym-node-in .52s var(--ym-ease) both}
/* motion keyframes — played ONLY while the icon's control is hovered, never idle */
@keyframes ym-ic-spin{to{transform:rotate(360deg)}}
@keyframes ym-ic-bob{0%,100%{transform:translateY(0)}28%{transform:translateY(-3px)}55%{transform:translateY(0)}78%{transform:translateY(-1.4px)}}
@keyframes ym-ic-pulse{0%,100%{transform:scale(1)}45%{transform:scale(1.22)}}
@keyframes ym-ic-sway{0%,100%{transform:rotate(0)}25%{transform:rotate(-10deg)}75%{transform:rotate(10deg)}}
.ym-ic-pulse,.ym-ic-sway,.ym-ic-hand{transform-box:view-box;transform-origin:12px 12px}
:where(.ym-nav-btn,.ym-tl-step,.wr-tab,.wr-section,.wr-group-hd):hover .ym-ic-bob{animation:ym-ic-bob .58s var(--ym-ease)}
:where(.ym-nav-btn,.ym-tl-step,.wr-tab,.wr-section,.wr-group-hd):hover .ym-ic-pulse{animation:ym-ic-pulse .5s var(--ym-ease)}
:where(.ym-nav-btn,.ym-tl-step,.wr-tab,.wr-section,.wr-group-hd):hover .ym-ic-sway{animation:ym-ic-sway .6s var(--ym-ease)}
:where(.ym-tl-hd,.ym-tl-ic):hover .ym-ic-hand{animation:ym-ic-spin 1.1s var(--ym-ease)}
@media(prefers-reduced-motion:reduce){.ym-ic,.ym-ic *,.ym-tl-node-in{animation:none!important}}

/* ── Editorial section header (shared by 流程 / 诗歌 / 信息 …) ── */
.ym-sec{width:100%;min-width:0;margin:34px auto 12px}
.ym-sec-h{display:flex;align-items:baseline;justify-content:space-between;gap:12px;margin-bottom:6px}
.ym-sec-h .k{font-family:var(--ym-serif);font-size:clamp(20px,4.8vw,25px);font-weight:400;letter-spacing:.01em;color:var(--ym-ink);line-height:1.2;word-break:break-word}
.ym-sec-h .n{font-size:12.5px;color:var(--ym-ink3);font-family:'DM Mono','SF Mono',ui-monospace,monospace;letter-spacing:.02em;white-space:nowrap;flex:0 0 auto}
.ym-sec.is-featured .k{font-size:clamp(23px,5.4vw,29px)}
.ym-sec{--section-color:var(--ym-accent)}
.ym-sec[data-tone="gold"]{--section-color:var(--ym-sec-songs)}
.ym-sec[data-tone="violet"]{--section-color:var(--ym-sec-message)}
.ym-sec[data-tone="teal"]{--section-color:var(--ym-sec-replay)}
.ym-sec[data-tone="rose"]{--section-color:var(--ym-sec-game)}
.ym-sec-rule{height:1.5px;background:linear-gradient(90deg,color-mix(in srgb,var(--section-color) 70%,transparent) 0%,color-mix(in srgb,var(--section-color) 18%,transparent) 55%,transparent 100%);margin-bottom:2px}

/* ── Order of service (schedule) ── */
.ym-flow{width:100%;min-width:0;margin:34px auto 0;color:var(--ym-ink)}
.ym-ord{list-style:none;margin:0;padding:0}
.ym-ord-row{display:grid;grid-template-columns:20px 78px 1fr auto;gap:14px;align-items:baseline;padding:18px 2px;border-bottom:1px solid var(--ym-line-soft)}
.ym-ord-row:last-child{border-bottom:0}
.ym-ord-num{font-family:var(--ym-serif);font-size:15px;color:var(--ym-ink3);line-height:1}
.ym-ord-time{font-family:'DM Mono','SF Mono',ui-monospace,monospace;font-size:17px;font-weight:600;letter-spacing:-.01em;color:var(--ym-ink);min-width:0}
.ym-ord-time,.ym-ord-dur,.ym-mast-meta{font-variant-numeric:tabular-nums}
.ym-ord-time small{display:block;font-size:12px;font-weight:400;color:var(--ym-ink3);margin-top:3px;letter-spacing:0}
.ym-ord-name{font-family:var(--ym-serif);font-size:clamp(18px,4.8vw,22px);line-height:1.26;color:var(--ym-ink);min-width:0;word-break:break-word}
.ym-ord-name .sub{display:block;font-family:-apple-system,system-ui,"PingFang SC",sans-serif;font-size:12.5px;color:var(--ym-ink2);margin-top:4px;letter-spacing:0}
.ym-ord-dur{font-family:'DM Mono','SF Mono',ui-monospace,monospace;font-size:12px;color:var(--ym-ink3);white-space:nowrap}
.ym-ord-live{display:none;font-family:-apple-system,system-ui,"PingFang SC",sans-serif;font-size:10.5px;font-weight:600;letter-spacing:.12em;color:var(--ym-accent);background:var(--ym-accent-subtle);padding:2px 8px;border-radius:100px;margin-right:8px;vertical-align:3px;white-space:nowrap}
.ym-ord-row.live .ym-ord-live{display:inline-block}
.ym-ord-row.live .ym-ord-time,.ym-ord-row.live .ym-ord-num{color:var(--ym-accent)}
@media(max-width:520px){.ym-ord-row{grid-template-columns:16px 66px 1fr auto;gap:10px}.ym-ord-time{font-size:16px}}

/* ── Roster ── */
/* ── Roster / team board ── */
.wr-studio-icon{display:inline-block;width:20px;height:20px;flex:0 0 auto;vertical-align:middle;fill:currentColor;stroke:none}
.wr-group-ic,.wr-section-title .ym-ic,.wr-section-title .wr-studio-icon,.wr-group-ic .wr-studio-icon{color:var(--tc)}
.wr-root{--tc:var(--ym-accent);width:100%;min-width:0;margin:1rem 0;box-sizing:border-box;font-family:-apple-system,system-ui,"SF Pro Text","PingFang SC",sans-serif;color:var(--ym-ink)}
.wr-team-a{--tc:var(--ym-team-a)}.wr-team-b{--tc:var(--ym-team-b)}.wr-team-c{--tc:var(--ym-team-c)}
.wr-tabs-wrap{display:flex;justify-content:flex-start;margin-bottom:4px;border-bottom:1px solid var(--ym-line)}
.wr-tabs{position:relative;display:inline-flex;gap:24px;padding:0;max-width:100%;overflow-x:auto;border-radius:0;background:none;border:0;scrollbar-width:none}
.wr-tabs::-webkit-scrollbar{display:none}
.wr-tab{position:relative;display:inline-flex;align-items:center;gap:6px;padding:8px 0 11px;border-radius:0;font-size:14px;font-weight:500;cursor:pointer;text-decoration:none;user-select:none;white-space:nowrap;color:var(--ym-ink2);background:transparent;border:0;transition:color var(--ym-dur) var(--ym-ease),transform .15s var(--ym-ease)}
.wr-tab .ym-ic{font-size:15px}
.wr-tab:hover{color:var(--ym-ink)}
.wr-tab:active{transform:scale(.97)}
.wr-tab.active{color:var(--ym-accent);background:none;box-shadow:none}
.wr-tab.active::after{display:none}
.wr-tab-indicator{position:absolute;bottom:0;left:0;height:2px;border-radius:2px;background:var(--ym-accent);pointer-events:none;opacity:0;transform:translate3d(0,0,0);transition:transform .32s var(--ym-ease-spring),width .32s var(--ym-ease-spring),opacity .18s var(--ym-ease)}
.wr-tab-indicator.ready{opacity:1}
.wr-group-anim{animation:ym-panel-in .28s var(--ym-ease) both}
.wr-card{width:100%;min-width:0;padding:0;border-radius:0;background:none;border:0;box-sizing:border-box;box-shadow:none}
.wr-head{display:flex;justify-content:space-between;align-items:baseline;flex-wrap:wrap;gap:8px;margin:14px 0 2px}
.wr-title{font-family:var(--ym-serif);font-weight:400;font-size:18px;letter-spacing:.01em;color:var(--ym-ink)}
.wr-actions button{display:inline-flex;align-items:center;gap:5px;border:1px solid var(--ym-line);border-radius:10px;padding:6px 12px;cursor:pointer;font-size:13px;font-weight:600;background:var(--ym-chip);color:var(--ym-ink2);margin-left:6px;transition:color var(--ym-dur) var(--ym-ease),border-color var(--ym-dur) var(--ym-ease),transform .16s var(--ym-ease)}
.wr-actions button:active{transform:scale(.97)}
@media(hover:hover) and (pointer:fine){.wr-actions button:hover{color:var(--ym-ink);border-color:var(--ym-border-md);transform:translateY(-1px)}}
.wr-group{margin-top:20px}
.wr-group-hd{display:flex;align-items:baseline;gap:9px;margin:0 0 2px;padding-bottom:9px;border-bottom:1px solid color-mix(in srgb,var(--tc) 34%,transparent)}
.wr-group-ic{display:inline-flex;align-items:center;font-size:14px}
.wr-group-nm{font-size:13.5px;font-weight:600;letter-spacing:.06em;color:var(--ym-ink)}
.wr-group-ct{font-family:'DM Mono','SF Mono',ui-monospace,monospace;font-size:11.5px;color:var(--ym-ink3);margin-left:auto}
.wr-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:12px}
@media(min-width:640px){.wr-grid{grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:12px}}
.wr-section{position:relative;background:color-mix(in srgb,var(--tc) 7%,var(--ym-bg-elevated-2));border-radius:12px;padding:12px 13px 13px;border:1px solid color-mix(in srgb,var(--tc) 20%,var(--ym-line));box-sizing:border-box;min-width:0}
.wr-section-title{display:flex;align-items:center;gap:7px;font-weight:600;font-size:12.5px;margin-bottom:10px;color:var(--ym-ink2)}
.wr-section-title .ym-ic{font-size:14px}
.wr-people{display:flex;flex-direction:column;gap:7px}
.wr-name{display:flex;align-items:center;gap:8px}
.wr-avatar{display:none}
.wr-avatar.empty{color:var(--ym-ink3);background:var(--ym-bg-sunken);box-shadow:inset 0 0 0 1px var(--ym-line)}
.wr-name input{flex:1;min-width:0;width:100%;padding:8px 11px;border-radius:7px;border:1px solid var(--ym-line-soft);background:var(--ym-soft);color:var(--ym-ink);font-family:var(--ym-serif);font-size:15.5px;font-weight:400;box-sizing:border-box;transition:background var(--ym-dur) var(--ym-ease),border-color var(--ym-dur) var(--ym-ease)}
.wr-name input:not(:disabled){background:var(--ym-bg-sunken);border-color:var(--ym-line)}
.wr-name input:focus{border-color:var(--tc)}
.wr-name input:focus-visible{outline:2px solid var(--tc);outline-offset:2px}
.wr-name input::placeholder{color:var(--ym-ink3)}
.wr-name button{display:grid;place-items:center;width:24px;height:24px;background:var(--ym-danger);border:none;border-radius:7px;color:var(--ym-on-accent);cursor:pointer;font-size:14px;line-height:1;flex-shrink:0}
.add-btn{display:inline-flex;align-items:center;gap:4px;margin-top:8px;font-size:12px;font-weight:600;cursor:pointer;color:var(--tc)}

/* ── Song card ── */
.sw-wrap{font-family:'Noto Serif SC','PingFang SC',serif;width:100%;max-width:100%;min-width:0;margin:0 auto 28px;color:var(--ym-ink)}
.sw-hd{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin-bottom:12px}
.sw-eyebrow{font-family:'DM Mono',monospace;font-size:9px;letter-spacing:2px;text-transform:uppercase;color:var(--ym-ink3);margin-bottom:4px}
.sw-title{font-family:var(--ym-serif);font-size:23px;font-weight:400;color:var(--ym-ink);margin-bottom:3px;letter-spacing:.01em}
.sw-sub{font-size:11px;color:var(--ym-ink2)}
.sw-pills{display:flex;gap:5px;flex-wrap:wrap;margin-top:8px}
.sw-pill{font-family:'DM Mono',monospace;font-size:9px;letter-spacing:.5px;padding:3px 9px;border-radius:5px;border:1px solid var(--ym-border);background:var(--ym-soft);color:var(--ym-ink2)}
.sw-tog{flex-shrink:0;display:inline-flex;align-items:center;gap:4px;padding:7px 13px;border-radius:10px;border:1px solid var(--ym-line);background:none;font-size:13px;font-weight:600;color:var(--ym-ink);cursor:pointer;box-shadow:none;transition:background-color .2s var(--ym-ease),border-color .2s var(--ym-ease),color .2s var(--ym-ease),transform .15s var(--ym-ease);white-space:nowrap;margin-top:2px}
.sw-tog:hover{background:var(--ym-soft);border-color:var(--ym-border-md)}
.sw-tog:active{transform:scale(.97)}
.sw-tog.on{background:var(--ym-accent);color:var(--ym-on-accent);border-color:transparent}
.sw-tog .sw-tog-arrow{width:16px;height:16px;stroke:currentColor;fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;transition:transform .24s var(--ym-ease-spring);margin-left:2px}
.sw-tog.on .sw-tog-arrow{transform:rotate(180deg)}
.sw-panel{display:none;overflow:visible}
.sw-panel.open{display:block;animation:ym-sw-open .18s var(--ym-ease) both}
@keyframes ym-sw-open{from{opacity:0;transform:translateY(-4px)}to{opacity:1;transform:none}}
.sw-panel-inner{border-radius:0;border:0;border-top:1px solid var(--ym-line);border-bottom:1px solid var(--ym-line);background:none;box-shadow:none;overflow:hidden;margin-bottom:14px}
.sw-ks{padding:16px 16px 14px;border-bottom:1px solid var(--ym-border)}
.sw-slabel{font-family:'DM Mono',monospace;font-size:9px;letter-spacing:2px;text-transform:uppercase;color:var(--ym-ink3);margin-bottom:12px}
.sw-kg{display:flex;flex-wrap:wrap;gap:9px 11px;align-items:center}
.sw-key-actions{margin-bottom:13px;gap:9px}
.sw-kb{font-family:'DM Mono',monospace;font-size:12px;padding:0 13px;border-radius:7px;border:1px solid var(--ym-border);background:transparent;color:var(--ym-ink2);cursor:pointer;transition:border-color .15s var(--ym-ease),background-color .15s var(--ym-ease),color .15s var(--ym-ease),transform .15s var(--ym-ease);min-width:42px;min-height:40px;text-align:center}
.sw-kb:hover{border-color:var(--ym-border-md);color:var(--ym-ink);background:var(--ym-soft)}
.sw-kb:active{transform:scale(.97)}
.sw-kb.on{background:var(--ym-ink);color:var(--ym-bg);border-color:transparent;font-weight:600;box-shadow:0 12px 24px rgba(0,0,0,.16)}
.sw-capo{display:flex;align-items:center;gap:12px;padding:13px 16px;background:var(--ym-capo-bg);border-bottom:1px solid var(--ym-capo-ln);transition:background-color .2s var(--ym-ease),border-color .2s var(--ym-ease)}
.sw-capo.plain{background:var(--ym-soft);border-bottom-color:var(--ym-border)}
.sw-capo-t{font-size:13px;font-weight:600;color:var(--ym-capo);transition:color .2s}
.sw-capo.plain .sw-capo-t{color:var(--ym-ink)}
.sw-capo-s{font-size:11px;color:var(--ym-ink2);margin-top:1px}
.sw-capo-n{font-family:'DM Mono',monospace;font-size:21px;font-weight:500;color:var(--ym-capo);margin-left:auto;flex-shrink:0}
.sw-capo.plain .sw-capo-n{color:var(--ym-ink2);font-size:11px}
.sw-lb{padding:14px 16px 18px}
.sw-lsec{margin-bottom:20px}.sw-lsec:last-child,.sw-lsec:not(:has(~ .sw-lsec)){margin-bottom:0}
.sw-lsec-name{font-family:'DM Mono',monospace;font-size:9px;letter-spacing:1.8px;text-transform:uppercase;color:var(--ym-ink3);margin-bottom:10px;display:flex;align-items:center;gap:8px}
.sw-lsec-name::after{content:'';flex:1;height:1px;background:var(--ym-border)}
.sw-lline{position:relative;margin-bottom:12px}.sw-lline:last-child{margin-bottom:0}
.sec-free-host{position:absolute;left:0;top:0;width:0;height:0;overflow:visible;pointer-events:none;z-index:6}
.sw-lrow{display:flex;flex-wrap:nowrap;align-items:flex-end;overflow:visible}
.sw-seg{display:inline-flex;flex-direction:column;align-items:flex-start;margin-right:4px;margin-bottom:5px}
.sw-chord{font-family:'DM Mono',monospace;font-size:14px;font-weight:700;color:var(--ym-chord-ink, var(--ym-capo));margin-bottom:3px;min-height:15px;white-space:pre}
.sw-chord.empty{visibility:hidden}
.sw-jianpu{font-family:'DM Mono',monospace;color:var(--ym-ink);margin-bottom:2px;display:flex;align-items:flex-end;line-height:1}
.sw-lyric{font-size:22px;color:var(--ym-ink2);white-space:pre;letter-spacing:.5px}
.sw-lyric2{display:block;font-size:22px;opacity:0.6;margin-top:1px}.sw-lyric3{display:block;font-size:22px;opacity:0.6;margin-top:1px}.sw-lyric4{display:block;font-size:22px;opacity:0.6;margin-top:1px}
.prev-row{--volta-rail:0px;--volta-top:2px;--row-note-height:0px;display:flex;flex-wrap:nowrap;align-items:flex-end;margin-bottom:10px;overflow:visible;padding-top:0;padding-bottom:2px}
.prev-row.has-volta{--volta-rail:0px}
.prev-row.has-volta .p-n{margin-top:var(--volta-rail)}
.prev-seg{display:inline-flex;flex-direction:column;align-items:flex-start;margin-right:4px;flex-shrink:0}
.p-chord{font-family:'Space Mono',monospace;font-size:12px;font-weight:700;color:var(--ym-chord-ink, var(--ym-capo));margin-bottom:2px;min-height:13px;white-space:pre}
.p-chord.empty{visibility:hidden}
.p-n{font-family:'Space Mono',monospace;color:var(--ym-ink);margin-bottom:1px;line-height:1.2;display:flex;align-items:flex-end;min-height:var(--row-note-height)}
.p-lyric{min-height:var(--row-lyric-height,0px);font-family:'Noto Serif SC',serif;font-size:18px;font-weight:600;color:var(--ym-ink);white-space:pre-wrap}
/* 加粗＝真的更重一档。字体常只有 400/700 两个字重，700→800 可能一点变化都没有，
   所以再叠一层极细的横向 text-shadow 兜底（html2canvas 也认 text-shadow）。 */
.p-lyric.bold{font-weight:800;text-shadow:.32px 0 0 currentColor,-.32px 0 0 currentColor}
.p-lyric2,.p-lyric3,.p-lyric4{margin-top:1px}
.p-lyric2{color:var(--ym-ly2)}.p-lyric3{color:var(--ym-ly3)}.p-lyric4{margin-top:1px;color:var(--ym-ly4)}.p-lyric-extra{margin-top:1px;color:hsl(var(--lyric-hue,25),65%,var(--lyric-extra-lightness,29%))}
.chord-gap,
.lyric-gap{display:inline-block;white-space:pre;visibility:hidden;pointer-events:none;font:inherit;line-height:inherit}
.prev-volta{display:inline-flex;align-items:flex-end;position:relative}
.prev-volta::before{content:'';position:absolute;top:calc(var(--volta-top,2px) - var(--volta-rail,0px));left:var(--volta-left,0px);right:var(--volta-right,0px);height:10px;border-top:1.5px solid var(--ym-ink2);border-left:1.5px solid var(--ym-ink2);pointer-events:none;box-sizing:border-box}
.prev-volta.closed::before{border-right:1.5px solid var(--ym-ink2)}
.prev-volta[data-joined="1"]::before,.jp-volta[data-joined="1"]::before{border-left:0}
.prev-volta::after{content:attr(data-v);position:absolute;top:calc(var(--volta-top,2px) + 1px - var(--volta-rail,0px));left:calc(var(--volta-left,0px) + 3px);font-size:8px;line-height:1;color:var(--ym-ink2);pointer-events:none;font-family:'DM Mono',monospace}
:is(.prev-volta,.jp-volta)[data-verse]:not([data-volta-multi="1"]) .p-lyric:not(.p-lyric2):not(.p-lyric3):not(.p-lyric4):not(.p-lyric-extra){color:var(--volta-ink) !important}
:is(.prev-volta,.jp-volta)[data-verse]::before{border-color:var(--ym-ink);opacity:.85}
:is(.prev-volta,.jp-volta)[data-verse]::after{left:calc(var(--volta-left,0px) + 3px);color:var(--ym-ink);opacity:1}
.jp-wrap{display:inline-flex;flex-direction:column;align-items:center;vertical-align:bottom;min-width:1em}
.jp-plain{display:inline-flex;flex-direction:column;align-items:center;vertical-align:bottom;min-width:1em}
.jp-plain-top{height:12px}.jp-plain-sym{font-size:15px;line-height:1;text-align:center;display:inline-flex;align-items:center;justify-content:center;width:1em;height:1em}.jp-plain-sym.is-dash{font-size:19px;position:relative;top:-0.12em}.jp-plain-bot{height:16px}
.jp-dot-top,.jp-dot-bot{width:1em;font-size:16px;line-height:.563;color:var(--ym-ink);text-align:center;display:flex;flex-direction:column;align-items:center;gap:2px;position:relative}
.jp-dot-top{height:8px;justify-content:flex-end;top:-2px}.jp-dot-bot{height:8px;justify-content:flex-start}
/* 八度点画成 CSS 实心圆：比字形的 · 更粗更清楚，尺寸与水平对中都不受字体影响 */
.jp-dot-top>span,.jp-dot-bot>span{display:block;width:4px;height:4px;border-radius:50%;background:currentColor;font-size:0;line-height:0;flex:0 0 auto}
/* 低音点贴近数字；有减时线(8分/16分)时改为贴近下划线。只用 top 位移，盒高恒定 → 不影响整体排版 */
.jp-wrap .jp-dot-bot{top:-10.5px}
.jp-wrap:has(.jp-u1-line) .jp-dot-bot{top:-1px}
.jp-wrap:has(.jp-u2-line) .jp-dot-bot{top:2px}
.jp-wrap:has(.jp-u3-line) .jp-dot-bot{top:5px}
.sw-lrow:has(.jp-u3-low1) .p-n{padding-bottom:5px}
.sw-lrow:has(.jp-u3-low2) .p-n{padding-bottom:10px}
.jp-lines-wrap{width:1em;display:inline-flex;flex-direction:column;align-items:stretch;padding-bottom:4px;position:relative}
.jp-num-row{width:1em;display:inline-flex;align-items:center;justify-content:center;position:relative;padding-bottom:3px}
.jp-num{font-size:19px;line-height:1;display:inline-flex;align-items:center;justify-content:center;text-align:center;width:1em;height:1em;position:relative;top:-0.12em}
/* 附点/延音点：同款实心圆；上下对准数字墨迹中心，左右保持原来的间距 */
.jp-aug{position:absolute;right:-4.42px;top:47%;transform:translateY(-50%);width:4px;height:4px;border-radius:50%;background:currentColor;font-size:0;line-height:0;pointer-events:none}
.jp-u1-line{display:block;position:absolute;left:0;right:0;bottom:3px;height:1.5px;background:var(--ym-ink);pointer-events:none;z-index:1}
.jp-u2-line{display:block;position:absolute;left:0;right:0;bottom:0;height:1.5px;background:var(--ym-ink);pointer-events:none;z-index:1}
.jp-u3-line{display:block;position:absolute;left:0;right:0;bottom:-3px;height:1.5px;background:var(--ym-ink);pointer-events:none;z-index:1}
.jp-fermata{display:inline-flex;flex-direction:column;align-items:center;vertical-align:bottom;position:relative;padding-top:15px}
.jp-fermata-svg{position:absolute;top:1px;left:50%;margin-left:-9px;width:18px;height:11px;display:block;pointer-events:none;overflow:visible}
.jp-fermata:not(.has-svg)::before{content:'';position:absolute;top:2px;left:50%;transform:translateX(-50%);width:14px;height:7px;border-top:2px solid currentColor;border-left:2px solid currentColor;border-right:2px solid currentColor;border-radius:7px 7px 0 0/7px 7px 0 0;pointer-events:none;box-sizing:border-box}
.jp-fermata:not(.has-svg)::after{content:'';position:absolute;top:9px;left:50%;transform:translateX(-50%);width:3.5px;height:3.5px;border-radius:50%;background:currentColor;pointer-events:none}
.jp-dual{display:inline-flex;flex-direction:column;align-items:center;justify-content:flex-end;vertical-align:bottom;line-height:1;margin:0 .04em}
.jp-dual-top,.jp-dual-bot{display:inline-flex;align-items:flex-end}
.jp-dual-top{margin-bottom:-5px}
.jp-dual-top .jp-dot-bot{height:2px}
.jp-dual-bot .jp-dot-top{height:2px}
.jp-dual .jp-dual-top .jp-dot-bot,.jp-dual .jp-dual-bot .jp-dot-top{top:0}
.jp-slur{display:inline-flex;align-items:flex-end;position:relative;padding-top:var(--slur-pad,12px)}
.jp-slur::before{content:'';position:absolute;top:var(--jp-nav-arc-top,2px);left:15%;right:15%;height:8px;border-top:1.5px solid var(--ym-ink);border-left:1.5px solid var(--ym-ink);border-right:1.5px solid var(--ym-ink);border-radius:50% 50% 0 0/100% 100% 0 0}
.jp-slur-open{display:inline-flex;align-items:flex-end;position:relative;padding-top:var(--slur-pad,12px)}
.jp-slur-open::before{content:'';position:absolute;top:var(--jp-nav-arc-top,2px);left:15%;right:-4px;height:8px;border-top:1.5px solid var(--ym-ink);border-left:1.5px solid var(--ym-ink);border-radius:50% 0 0 0/100% 0 0 0}
.jp-slur-close{display:inline-flex;align-items:flex-end;position:relative;padding-top:var(--slur-pad,12px)}
.jp-slur-close::before{content:'';position:absolute;top:var(--jp-nav-arc-top,2px);left:-4px;right:15%;height:8px;border-top:1.5px solid var(--ym-ink);border-right:1.5px solid var(--ym-ink);border-radius:0 50% 0 0/0 100% 0 0}
.jp-tie{display:inline-flex;width:0;height:0;position:relative;overflow:visible;pointer-events:none}
.jp-tie::before{content:'';position:absolute;left:var(--tie-l,-0.75em);top:var(--tie-t,-34px);width:var(--tie-w,1.5em);height:8px;border-top:1.5px solid var(--ym-ink);border-left:1.5px solid var(--ym-ink);border-right:1.5px solid var(--ym-ink);border-radius:50% 50% 0 0/100% 100% 0 0}
.jp-tuplet{display:inline-flex;align-items:flex-end;position:relative;padding-top:var(--slur-pad,12px);margin-right:1px}
.jp-tuplet-br{position:absolute;top:var(--jp-nav-arc-top,2px);left:15%;right:15%;height:8px;border-top:1.5px solid var(--ym-ink);border-left:1.5px solid var(--ym-ink);border-right:1.5px solid var(--ym-ink);border-radius:50% 50% 0 0/100% 100% 0 0;pointer-events:none}
.jp-tuplet-num{position:absolute;top:-2px;left:50%;transform:translateX(-50%);font-size:9px;font-weight:600;line-height:1;padding:0 3px;background:var(--ym-bg);color:var(--ym-ink);pointer-events:none}
.jp-timesig{display:inline-flex;flex-direction:column;align-items:center;justify-content:flex-end;vertical-align:bottom;flex-shrink:0;min-width:1.42em;margin:0 5px 0 2px;position:relative;top:-1px;line-height:1}
.jp-timesig-pad{display:block;width:100%;flex-shrink:0}
.jp-timesig-pad-top{height:2px}
.jp-timesig-pad-bot{height:3px}
.jp-timesig-stack{display:inline-flex;flex-direction:column;align-items:stretch;justify-content:center;min-width:1.42em;line-height:1}
.jp-timesig-top,.jp-timesig-bot{display:flex;align-items:center;justify-content:center;min-width:1.42em;text-align:center;font-size:18px;font-weight:700;line-height:1}
.jp-timesig-top{padding:0 1px 2px;border-bottom:1.6px solid currentColor;margin-bottom:1px}
.jp-timesig-bot{padding-top:0}
.jp-volta{display:inline-flex;align-items:flex-end;position:relative;padding-top:0}
.jp-volta::before{content:'';position:absolute;top:var(--jp-volta-top,3px);left:var(--volta-left,0px);right:var(--volta-right,0px);height:10px;border-top:1.5px solid var(--ym-ink2);border-left:1.5px solid var(--ym-ink2);pointer-events:none;box-sizing:border-box}
.jp-volta.v-close::before{border-right:1.5px solid var(--ym-ink2)}
.jp-volta::after{content:attr(data-v);position:absolute;top:calc(var(--jp-volta-top,3px) + 1px);left:calc(var(--volta-left,0px) + 3px);font-size:8px;line-height:1;color:var(--ym-ink2);pointer-events:none;font-family:'DM Mono',monospace}
.sw-tools{display:flex;justify-content:center;margin:14px 0}
.sw-tools-row{display:inline-flex;align-items:center;gap:12px;flex-wrap:wrap;justify-content:center;padding:0;border-radius:0;background:none;border:0;box-shadow:none}
.sw-export-btn{display:inline-flex;align-items:center;justify-content:center;gap:7px;min-height:36px;padding:8px 14px;border-radius:8px;border:1px solid var(--ym-line);background:none;color:var(--ym-ink);font-family:'DM Mono',monospace;font-size:11px;font-weight:500;letter-spacing:.02em;line-height:1;cursor:pointer;text-decoration:none;box-shadow:none;transition:border-color .15s var(--ym-ease),background-color .15s var(--ym-ease),opacity .15s,transform .15s var(--ym-ease)}
.sw-export-btn:hover,.sw-export-btn:focus-visible{border-color:var(--ym-border-md);background:var(--ym-accent-subtle)}
.sw-export-btn:active{transform:scale(.97)}
.sw-export-btn:disabled{cursor:default;transform:none}
.sw-export-btn svg{width:15px;height:15px;flex:0 0 auto;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.yt-btn{display:inline-flex;align-items:center;justify-content:center;width:36px;height:36px;border-radius:10px;background:var(--ym-youtube);color:#fff;text-decoration:none;transition:transform .16s var(--ym-ease),box-shadow .16s var(--ym-ease),background-color .16s var(--ym-ease);box-shadow:0 3px 10px rgba(255,0,51,.28)}
.yt-btn:active{transform:scale(.95)}
@media(hover:hover) and (pointer:fine){.yt-btn:hover{transform:translateY(-1px);box-shadow:0 7px 18px rgba(255,0,51,.36);background:var(--ym-youtube-hover)}}
.yt-btn svg{width:22px;height:22px;display:block;overflow:visible}
.yt-btn svg .yt-screen{fill:#fff!important}
.yt-btn svg .yt-play{fill:var(--ym-youtube)!important}
.sw-metro{position:relative;display:inline-flex;align-items:center;gap:7px;user-select:none;cursor:pointer;filter:drop-shadow(0 2px 4px rgba(0,0,0,.25))}
.sw-metro .mbg{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);z-index:0;font-size:40px;font-weight:600;pointer-events:none;color:rgba(130,130,130,.9);text-shadow:0 1px 2px rgba(0,0,0,.55)}
.sw-metro .mleaf{position:relative;z-index:1;font-size:13px;opacity:.45;transition:opacity .15s,transform .15s}
.sw-metro .mleaf.active{opacity:.85;transform:scale(1.1)}
.sw-metro .msettings{position:absolute;top:calc(100% + 8px);left:50%;z-index:99;background:var(--ym-dock-bg);backdrop-filter:saturate(180%) blur(18px);-webkit-backdrop-filter:saturate(180%) blur(18px);padding:12px;border-radius:16px;box-shadow:var(--ym-sh-lg);min-width:176px;max-width:calc(100vw - 32px);border:1px solid var(--ym-dock-border);display:block;opacity:0;visibility:hidden;pointer-events:none;transform-origin:top center;transform:translateX(-50%) translateY(-6px) scale(.94);transition:opacity .2s var(--ym-ease),transform .24s var(--ym-ease),visibility .2s}
.sw-metro .msettings.open{opacity:1;visibility:visible;pointer-events:auto;transform:translateX(-50%) translateY(0) scale(1)}
.sw-metro .mrow{display:flex;align-items:center;gap:8px;margin-bottom:8px}
.sw-metro input.mbpm{width:58px;font-size:15px;text-align:center;border-radius:9px;border:1px solid var(--ym-border);padding:3px 5px;background:var(--ym-soft);color:var(--ym-ink)}
.sw-metro button{font-size:14px;padding:4px 10px;border-radius:9px;border:none;background:var(--ym-soft);cursor:pointer;color:var(--ym-ink);transition:transform .15s var(--ym-ease),background-color .15s}
.sw-metro button:active{transform:scale(.95)}
.sw-metro .mstop-btn{background:var(--ym-ink);color:var(--ym-bg)}
.sw-score{border-radius:0;border:0;border-top:1px solid var(--ym-line);border-bottom:1px solid var(--ym-line);background:none;box-shadow:none;overflow:visible;margin-top:4px}
.sw-score-top{padding:10px 14px;border-bottom:1px solid var(--ym-border);display:flex;align-items:center;justify-content:space-between}
.sw-score-lbl{font-family:'DM Mono',monospace;font-size:9px;letter-spacing:2px;text-transform:uppercase;color:var(--ym-ink3)}
.sw-score-key{font-family:'DM Mono',monospace;font-size:10px;color:var(--ym-ink2);background:var(--ym-soft);border:1px solid var(--ym-border);padding:2px 7px;border-radius:5px}
.sw-score img{width:100%;display:block;cursor:zoom-in}
.sw-score-ph{padding:40px 20px;text-align:center;font-family:'DM Mono',monospace;font-size:10px;color:var(--ym-ink3);letter-spacing:1px;line-height:2.2}

/* ── Copy pill ── */
.ym-copy-pill{display:inline-flex;align-items:center;gap:8px;padding:6px 14px;border-radius:8px;background:none;border:1px solid var(--ym-line);cursor:pointer;user-select:none;transition:background-color .15s var(--ym-ease),border-color .15s var(--ym-ease),transform .15s var(--ym-ease);box-shadow:none}
.ym-copy-pill:hover{background:var(--ym-soft)}
.ym-copy-pill:active{transform:scale(.97)}
.ym-copy-pill .st{font-size:14px;color:var(--ym-ink);white-space:nowrap}
.ym-copy-pill svg{color:var(--ym-ink2)}
.ym-song-list{display:flex;justify-content:center;gap:8px;flex-wrap:wrap;margin-bottom:1rem}

/* ── Lightbox ── */
.sw-lb-overlay{position:fixed;inset:0;z-index:var(--ym-z-lightbox);display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.8);backdrop-filter:blur(10px);opacity:0;visibility:hidden;pointer-events:none;transition:opacity .25s var(--ym-ease),visibility .25s;padding:18px}
.sw-lb-overlay.open{opacity:1;visibility:visible;pointer-events:auto}
.sw-lb-box{position:relative;max-width:95vw;max-height:95vh;transform:scale(.95);transition:transform .26s var(--ym-ease)}
.sw-lb-overlay.open .sw-lb-box{transform:scale(1)}
.sw-lb-img{max-width:95vw;max-height:95vh;border-radius:12px;display:block;box-shadow:0 12px 40px rgba(0,0,0,.4)}
.sw-lb-close{position:absolute;top:-44px;right:0;border:0;background:rgba(0,0,0,.4);color:#fff;width:34px;height:34px;border-radius:999px;cursor:pointer;display:grid;place-items:center;font-size:16px}
.sw-lb-close:hover{background:rgba(0,0,0,.6)}
.sw-lb-nav{position:absolute;top:50%;transform:translateY(-50%);width:40px;height:40px;border-radius:999px;border:0;background:rgba(0,0,0,.45);color:#fff;display:grid;place-items:center;font-size:24px;cursor:pointer}
.sw-lb-nav:hover{background:rgba(0,0,0,.65)}
.sw-lb-nav.prev{left:-52px}.sw-lb-nav.next{right:-52px}
@media(max-width:520px){.sw-lb-nav.prev{left:8px}.sw-lb-nav.next{right:8px}.sw-lb-close{top:8px;right:8px}}

/* ── Section dividers & misc ── */
hr.ym-hr{border:none;margin:1.2rem 0;background:none}
.ym-section-title{position:relative;font-size:1.3rem;font-weight:800;color:var(--ym-ink);margin:1.5rem 0 .8rem;display:flex;align-items:center;gap:10px;line-height:1.25}
.ym-section-title::after{content:'';height:1px;flex:1;min-width:32px;background:linear-gradient(90deg,var(--ym-line),transparent)}
.ym-section-title.is-featured{font-size:1.52rem;font-weight:800;letter-spacing:.01em}
:root{--ym-panel-inset:20px}
.ym-block{max-width:100%;min-width:0;box-sizing:border-box;background:none;border:0;border-radius:0;padding:16px var(--ym-panel-inset);margin-bottom:1rem;box-shadow:none}
.ym-block.is-featured{border:0;box-shadow:none;background:none}
.ym-block.ym-message-soft{background:color-mix(in srgb,var(--ym-sec-message) 8%,var(--ym-bg-elevated));border:1px solid color-mix(in srgb,var(--ym-sec-message) 22%,var(--ym-line));box-shadow:inset 3px 0 0 var(--ym-sec-message);border-radius:10px}
.ym-block.ym-game-soft{background:color-mix(in srgb,var(--ym-sec-game) 8%,var(--ym-bg-elevated));border:1px solid color-mix(in srgb,var(--ym-sec-game) 22%,var(--ym-line));box-shadow:inset 3px 0 0 var(--ym-sec-game);border-radius:10px}
.ym-meta{font-size:14px;color:var(--ym-ink2);line-height:1.8}
.ym-meta.is-featured{font-size:15.5px;line-height:1.95;color:var(--ym-ink);font-weight:400}
.ym-meta strong{color:var(--ym-ink)}
.ym-feature-copy{margin:0;font-family:var(--ym-serif);font-size:16.5px;line-height:2.05;color:var(--ym-ink);font-weight:400}
.ym-meta-row{display:flex;flex-wrap:wrap;align-items:baseline;gap:12px;margin:0;padding:13px 0;border-bottom:1px solid var(--ym-line-soft)}
.ym-meta-row:first-child{padding-top:0}
.ym-meta-row:last-child{padding-bottom:0;border-bottom:0}
.ym-meta-label{font-family:'DM Mono','SF Mono',ui-monospace,monospace;font-size:12px;font-weight:500;letter-spacing:.14em;text-transform:none;color:var(--ym-ink3);flex:0 0 auto}
.ym-meta-value{font-family:var(--ym-serif);font-size:clamp(17px,4.4vw,20px);font-weight:400;color:var(--ym-ink);line-height:1.4}
.ym-meta-desc{font-size:15.5px;line-height:1.85;white-space:pre-line}
.ym-sub-h{font-family:'DM Mono','SF Mono',ui-monospace,monospace;font-size:12px;font-weight:500;letter-spacing:.12em;color:var(--ym-ink3);margin:22px 0 10px;display:flex;align-items:center;gap:10px}
.ym-sub-h::after{content:'';height:1px;flex:1;background:var(--ym-line-soft)}
.ppt-card{display:block;width:100%;box-sizing:border-box;margin:6px 0;border:1px solid var(--ym-line);border-radius:10px;overflow:hidden;background:var(--ym-bg-elevated);color:var(--ym-ink);text-decoration:none;transition:border-color var(--ym-dur) var(--ym-ease),background-color var(--ym-dur) var(--ym-ease),box-shadow var(--ym-dur) var(--ym-ease),transform .16s var(--ym-ease)}
.ppt-card:hover,.ppt-card:focus-visible{border-color:var(--ym-border-md);background:var(--ym-accent-subtle)}
.ppt-card:active{transform:scale(.985)}
.ppt-card:focus-visible{outline:2px solid var(--ym-accent);outline-offset:3px}
.ppt-card-details{display:flex;align-items:center;gap:14px;padding:16px calc(var(--ym-panel-inset) - 1px)}
.ppt-card-preview{position:relative;display:grid;place-items:center;width:100%;aspect-ratio:16/9;overflow:hidden;border-bottom:1px solid var(--ym-line);background:var(--ym-bg-elevated-2)}
.ppt-card-preview.is-ready{background:#fff}
.ppt-card-preview.is-unavailable{aspect-ratio:auto;min-height:210px}
.ppt-card-preview img,.ppt-card-preview canvas{display:block;width:100%;height:100%;object-fit:contain}
.ppt-preview-fallback{position:relative;isolation:isolate;display:flex;flex-direction:column;align-items:flex-start;justify-content:center;gap:14px;width:100%;min-height:inherit;box-sizing:border-box;padding:32px calc(var(--ym-panel-inset) - 1px);background:linear-gradient(125deg,var(--ym-bg-elevated-2),color-mix(in srgb,var(--ym-accent) 9%,var(--ym-bg-elevated)));color:var(--ym-ink3);font-size:12px;text-align:left}
.ppt-preview-fallback::after{content:'';position:absolute;z-index:-1;right:8%;top:22%;width:19%;height:57%;border:1px solid color-mix(in srgb,var(--ym-accent) 18%,transparent);border-radius:5px;background:linear-gradient(var(--ym-accent-subtle),var(--ym-accent-subtle)) 20% 25%/60% 2px no-repeat,linear-gradient(var(--ym-accent-subtle),var(--ym-accent-subtle)) 20% 40%/45% 2px no-repeat,var(--ym-bg-elevated-2);box-shadow:8px 8px 0 color-mix(in srgb,var(--ym-accent) 5%,transparent);transform:rotate(-8deg);pointer-events:none}
.ppt-preview-eyebrow{display:flex;align-items:center;gap:8px;color:var(--ym-accent);font-size:11px;font-weight:600;letter-spacing:.12em}
.ppt-preview-eyebrow .ym-ic{width:18px;height:18px}
.ppt-preview-title{max-width:74%;font-family:var(--ym-serif);font-size:clamp(23px,4.5vw,34px);line-height:1.45;color:var(--ym-ink);overflow-wrap:anywhere}
@media(max-width:480px){.ppt-preview-fallback{padding-top:26px;padding-bottom:26px}.ppt-card-preview.is-unavailable{min-height:190px}}
.ppt-preview-badge{position:absolute;right:12px;bottom:12px;padding:5px 9px;border-radius:5px;background:rgba(25,38,50,.78);color:#fff;font-size:11px;line-height:1.4;pointer-events:none}
.ppt-card:hover .ppt-card-s,.ppt-card:focus-visible .ppt-card-s{color:var(--ym-ink2)}
.ppt-card-ic{display:grid;place-items:center;width:40px;height:40px;flex:0 0 auto;border-radius:9px;color:var(--ym-accent);background:var(--ym-accent-subtle);font-size:19px}
.ppt-card-main{display:block;flex:1 1 auto;min-width:0}
.ppt-card-t{display:block;font-family:var(--ym-serif);font-size:16.5px;color:var(--ym-ink);line-height:1.3;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ppt-card-s{display:block;font-size:12px;color:var(--ym-ink3);margin-top:3px}
.ppt-card-arrow{flex:0 0 auto;color:var(--ym-ink3);font-size:15px;transition:transform var(--ym-dur) var(--ym-ease),color var(--ym-dur) var(--ym-ease)}
.ppt-card:hover .ppt-card-arrow,.ppt-card:focus-visible .ppt-card-arrow{transform:translateX(3px);color:var(--ym-accent)}
.ppt-download-link{display:inline-flex;align-items:center;gap:8px;padding:9px 18px;border-radius:8px;background:none;border:1px solid var(--ym-line);color:var(--ym-ink);text-decoration:none;font-size:14px;font-weight:500;transition:border-color .15s,background .15s}
.ppt-download-link:hover,.ppt-download-link:focus-visible{border-color:var(--ym-border-md);background:var(--ym-accent-subtle)}
.ppt-empty,.replay-tip{color:var(--ym-ink2);font-size:14px;padding:20px 0}
.ym-iframe-wrap{position:relative;padding-bottom:56.25%;height:0;overflow:hidden;border-radius:8px}
.ym-iframe-wrap iframe{position:absolute;inset:0;width:100%;height:100%;border:0;border-radius:14px}
.ym-action{box-sizing:border-box;margin:2.4rem 0;padding:16px var(--ym-panel-inset);border:1px solid color-mix(in srgb,var(--ym-accent) 20%,var(--ym-line));box-shadow:inset 3px 0 0 var(--ym-accent);background:color-mix(in srgb,var(--ym-accent) 7%,var(--ym-bg-elevated));border-radius:10px;font-family:var(--ym-serif);font-size:15.5px;line-height:2;color:var(--ym-ink)}
.ym-action strong{color:var(--ym-ink)}

/* ── Song selector tabs ── */
.ym-songs-wrap{width:100%}
.ym-song-tabs{position:relative;display:flex;flex-direction:row;flex-wrap:wrap;align-items:center;gap:8px 24px;margin-bottom:1.2rem;padding:0;border-radius:0;background:none;border:0;border-bottom:1px solid var(--ym-line-soft);box-shadow:none}
.ym-song-tab{position:relative;display:inline-flex;align-items:center;gap:8px;padding:6px 0 8px;border-radius:0;border:0;background:none;color:var(--ym-ink);font-size:15px;cursor:pointer;transition:color var(--ym-dur) var(--ym-ease),transform .15s var(--ym-ease);text-align:left;max-width:100%;box-shadow:none}
.ym-song-tab:hover .ym-song-tab-title{color:var(--ym-sec-songs)}
.ym-song-tab:active{transform:scale(.97)}
.ym-song-tab.active{background:none;color:var(--ym-ink);box-shadow:none}
.ym-song-tab.active .ym-song-tab-num,.ym-song-tab.active .ym-song-tab-title{color:var(--ym-sec-songs)}
.ym-song-tab.active::after{display:none}
.ym-song-indicator{position:absolute;top:0;left:0;height:2px;border-radius:2px;background:var(--ym-sec-songs);pointer-events:none;opacity:0;transform:translate3d(0,0,0);transition:transform .32s var(--ym-ease-spring),width .32s var(--ym-ease-spring),opacity .18s var(--ym-ease)}
.ym-song-indicator.ready{opacity:1}
.ym-song-tab-num{display:inline-flex;align-items:center;justify-content:center;width:auto;min-width:0;height:auto;border-radius:0;background:none;font-family:'DM Mono','SF Mono',ui-monospace,monospace;font-size:13px;font-weight:500;color:var(--ym-ink3);flex-shrink:0}
.ym-song-tab-title{font-family:var(--ym-serif);font-size:17.5px;font-weight:400;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:min(56vw,280px);flex:0 1 auto;min-width:0}
.ym-song-tab-copy{display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;border-radius:6px;flex-shrink:0;opacity:.5;transition:opacity .15s,background-color .15s,transform .15s var(--ym-ease)}
.ym-song-tab-copy:hover{opacity:1;background:var(--ym-soft)}
.ym-song-tab-copy:active{transform:scale(.9)}
@keyframes ym-panel-in{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
.ym-song-panel{display:none}
.ym-song-panel.active{display:block;min-width:0;animation:ym-panel-in .22s var(--ym-ease) both}

/* ── Sonner-style floating toast ── */
.ym-toast-stack{position:fixed;top:max(64px,calc(env(safe-area-inset-top,0px) + 60px));left:50%;transform:translateX(-50%);z-index:var(--ym-z-modal);display:flex;flex-direction:column;align-items:center;gap:8px;pointer-events:none;width:max-content;max-width:calc(100vw - 32px)}
.ym-toast{display:inline-flex;align-items:center;gap:8px;padding:8px 14px;border-radius:10px;background:var(--ym-toast-bg);color:var(--ym-toast-ink);border:1px solid rgba(255,255,255,.12);box-shadow:0 12px 32px rgba(0,0,0,.28);backdrop-filter:saturate(180%) blur(16px);-webkit-backdrop-filter:saturate(180%) blur(16px);font-size:13px;font-weight:500;line-height:1.2;opacity:0;transform:translateY(-10px) scale(.94);transition:opacity .22s var(--ym-ease),transform .26s var(--ym-ease-spring)}
.ym-toast svg{width:15px;height:15px;flex:0 0 auto;color:#4ADE80}
.ym-toast.in{opacity:1;transform:none}
.ym-toast.out{opacity:0;transform:translateY(-6px) scale(.96);transition-duration:.18s}

@media(max-width:640px){
  .ym-mast{padding:22px 0 12px}
  .ym-nav-slot{margin:2px 0 18px}
  .ym-nav-dock{margin:0;padding:4px}
  .ym-mast-link{padding:6px 11px;font-size:13px}
  .ym-song-tabs{display:flex;flex-wrap:nowrap;overflow-x:auto;overflow-y:hidden;-webkit-overflow-scrolling:touch;scrollbar-width:none;align-items:center;gap:18px;padding:0;border-radius:0;border-bottom:1px solid var(--ym-line-soft)}
  .ym-song-tabs::-webkit-scrollbar{display:none}
  .ym-song-tab{flex-shrink:0;max-width:none;padding:6px 0 8px}
  .sw-hd{flex-direction:column;align-items:stretch;gap:10px}
  .sw-tog{align-self:flex-start;max-width:100%}
  .sw-tools-row{max-width:100%}
  .sw-score-top{gap:10px;flex-wrap:wrap}
  :root{--ym-panel-inset:16px}
}

/* ── Bible widget (Youth editorial theme) ── */
.hb-bible,.ym-bible-modal{
  --yb-accent:var(--ym-sec-message,#6D52A2);
  --yb-surface:var(--ym-bg-elevated,#FFFFFF);
  --yb-surface-2:var(--ym-bg-elevated-2,#FAF9F6);
  --yb-ink:var(--ym-ink,#252D35);
  --yb-ink2:var(--ym-ink2,#56616B);
  --yb-ink3:var(--ym-ink3,#626D77);
  --yb-line:var(--ym-line,rgba(20,30,55,.10));
  --yb-line-soft:var(--ym-line-soft,rgba(20,22,30,.07));
  --yb-line-strong:var(--ym-separator-strong,rgba(20,30,55,.16));
  --yb-btn-bg:var(--yb-accent);
  --yb-btn-ink:#FFFFFF;
  font-family:-apple-system,system-ui,"SF Pro Text","PingFang SC","Noto Sans SC",sans-serif;
  box-sizing:border-box;
  -webkit-tap-highlight-color:transparent;
}
@media(prefers-color-scheme:dark){
  .hb-bible,.ym-bible-modal{--yb-btn-bg:#7C5CBF;--yb-btn-ink:#FFFFFF}
}
html.dark .hb-bible,html.dark .ym-bible-modal{
  --yb-accent:#A78BFA;
  --yb-btn-bg:#7C5CBF;
  --yb-btn-ink:#FFFFFF;
  --yb-surface:#1C1F26;
  --yb-surface-2:#252932;
  --yb-ink:#ECEEF3;
  --yb-ink2:#A6AEBD;
  --yb-ink3:#9AA5B4;
  --yb-line:rgba(255,255,255,.09);
  --yb-line-soft:rgba(255,255,255,.07);
  --yb-line-strong:rgba(255,255,255,.15);
}
.hb-bible *,.hb-bible *::before,.hb-bible *::after,
.ym-bible-modal *,.ym-bible-modal *::before,.ym-bible-modal *::after{box-sizing:border-box}
.hb-bible{margin:14px 0 4px}
.hb-bible .hbw-card{
  width:100%;max-width:100%;
  border-radius:10px;
  border:1px solid color-mix(in srgb,var(--yb-accent) 20%,var(--yb-line));
  background:var(--yb-surface);
  color:var(--yb-ink);
  box-shadow:0 1px 2px rgba(20,30,55,.04);
  overflow:hidden;
  cursor:pointer;
  text-shadow:none;
  transition:border-color var(--ym-dur) var(--ym-ease),box-shadow var(--ym-dur) var(--ym-ease),transform .16s var(--ym-ease);
}
@media(hover:hover) and (pointer:fine){
  .hb-bible .hbw-card:hover{
    border-color:color-mix(in srgb,var(--yb-accent) 44%,var(--yb-line));
    box-shadow:var(--ym-sh);
  }
  .hb-bible .hbw-card:hover .hbw-foot-arrow{transform:translateX(3px)}
}
.hb-bible .hbw-card:active{transform:scale(.992)}
.hb-bible .hbw-header,.ym-bible-modal .hbw-header{
  display:flex;align-items:center;justify-content:space-between;gap:10px 14px;flex-wrap:wrap;
  padding:14px var(--ym-panel-inset) 12px;
  background:color-mix(in srgb,var(--yb-accent) 4.5%,var(--yb-surface));
  border-bottom:1px solid var(--yb-line-soft);
}
.hb-bible .hbw-title,.ym-bible-modal .hbw-title{
  display:flex;align-items:center;gap:9px;min-width:0;flex:1 1 auto;
  font-family:var(--ym-serif);font-size:clamp(18px,4.4vw,21px);font-weight:400;line-height:1.25;
  color:var(--yb-ink);letter-spacing:.01em;overflow-wrap:anywhere;
}
.hb-bible .hbw-title small,.ym-bible-modal .hbw-title small{
  font-family:-apple-system,system-ui,"PingFang SC",sans-serif;font-size:12.5px;font-weight:500;color:var(--yb-ink2);
}
.hb-bible .hbw-title-ico,.ym-bible-modal .hbw-title-ico{
  display:inline-flex;align-items:center;justify-content:center;
  width:28px;height:28px;border-radius:7px;flex:0 0 auto;
  background:color-mix(in srgb,var(--yb-accent) 11%,transparent);
  color:var(--yb-accent);
}
.hb-bible .cfi,.ym-bible-modal .cfi{width:16px;height:16px;display:block;flex:0 0 auto}
.hb-bible .hbw-chips{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.hb-bible .hbw-chip{
  font-family:'DM Mono','SF Mono',ui-monospace,monospace;font-size:11px;font-weight:500;letter-spacing:.04em;
  padding:3px 8px;border-radius:6px;
  border:1px solid var(--yb-line);background:var(--yb-surface-2);color:var(--yb-ink2);
  white-space:nowrap;user-select:none;
}
.hb-bible .hbw-chip-strong{
  border-color:color-mix(in srgb,var(--yb-accent) 26%,transparent);
  background:color-mix(in srgb,var(--yb-accent) 9%,transparent);
  color:var(--yb-accent);
}
.hb-bible .hbw-body{padding:0}
.hb-bible .hbw-verses{
  padding:14px var(--ym-panel-inset) 12px;
  display:grid;gap:11px;max-height:320px;overflow-y:auto;
  -webkit-overflow-scrolling:touch;overscroll-behavior:contain;touch-action:pan-y;
}
.hb-bible .hbw-pair{display:grid;gap:3px}
.hb-bible .hbw-line,.ym-bible-modal .hbw-line{
  display:flex;align-items:baseline;gap:8px;
  font-family:var(--ym-serif);font-size:16px;line-height:1.82;color:var(--yb-ink);word-break:break-word;
}
.hb-bible .hbw-line.hbw-t2,.ym-bible-modal .hbw-line.hbw-t2{
  display:block;padding-left:26px;
  font-family:Georgia,"Times New Roman",serif;font-style:italic;font-size:14px;line-height:1.65;color:var(--yb-ink2);
}
.hb-bible .hbw-vn,.ym-bible-modal .hbw-vn{
  flex:0 0 auto;min-width:18px;text-align:right;
  font-family:'DM Mono','SF Mono',ui-monospace,monospace;font-size:11.5px;font-weight:500;
  font-variant-numeric:tabular-nums;color:var(--yb-accent);opacity:.88;user-select:none;
}
.hb-bible .hbw-help,.ym-bible-modal .hbw-help{font-size:12.5px;color:var(--yb-ink3);line-height:1.55}
.hb-bible .hbw-help code,.ym-bible-modal .hbw-help code,
.hb-bible .hbw-help kbd,.ym-bible-modal .hbw-help kbd{
  font-family:'DM Mono','SF Mono',ui-monospace,monospace;font-size:11px;
  padding:1px 5px;border-radius:5px;border:1px solid var(--yb-line);
  background:var(--yb-surface);color:var(--yb-ink2);
}
.hb-bible .hbw-error,.ym-bible-modal .hbw-error{color:var(--ym-danger,#D9463C);font-weight:600}
.hb-bible .hbw-footerhint{
  display:flex;align-items:center;justify-content:space-between;gap:10px;
  padding:10px var(--ym-panel-inset);
  border-top:1px solid var(--yb-line-soft);background:var(--yb-surface-2);
  font-size:12px;color:var(--yb-ink3);
}
.hb-bible .hbw-foot-left{display:inline-flex;align-items:center;gap:8px;min-width:0}
.hb-bible .hbw-foot-cta{display:inline-flex;align-items:center;gap:4px;flex:0 0 auto;font-size:12.5px;font-weight:500;color:var(--yb-accent)}
.hb-bible .hbw-foot-arrow{display:inline-block;transition:transform var(--ym-dur) var(--ym-ease)}
.hb-bible .hbw-shortcut-badge,.ym-bible-modal .hbw-shortcut-badge{
  display:inline-flex;align-items:center;gap:4px;
  font-size:11px;color:var(--yb-ink3);user-select:none;white-space:nowrap;
}
.hb-bible .hbw-shortcut-badge kbd,.ym-bible-modal .hbw-shortcut-badge kbd{
  font-family:'DM Mono','SF Mono',ui-monospace,monospace;font-size:11px;font-weight:500;line-height:1.4;
  padding:1px 5px;border-radius:5px;border:1px solid var(--yb-line);
  background:var(--yb-surface);color:var(--yb-ink2);
}

/* ── Bible reader modal ── */
.ym-bible-modal{
  position:fixed;inset:0;z-index:var(--ym-z-modal,2147483647);
  --hbw-vh:100vh;--hbw-safe-bottom:env(safe-area-inset-bottom,0px);--hbw-safe-top:env(safe-area-inset-top,0px);--hbw-sheet-h:84vh;--hbw-open-y:0px;
  color:var(--yb-ink);text-shadow:none;
}
.ym-bible-modal.is-hidden{display:none}
.ym-bible-modal .hbw-backdrop{
  position:absolute;inset:0;background:rgba(15,20,35,.54);opacity:0;
  transition:opacity .22s var(--ym-ease);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);
}
.ym-bible-modal.is-open .hbw-backdrop{opacity:1}
.ym-bible-modal .hbw-panel{
  position:absolute;left:16px;right:16px;bottom:16px;margin:0 auto;
  width:min(940px,calc(100vw - 32px));
  height:min(860px,calc(var(--hbw-vh) - 32px - var(--hbw-safe-top)));
  max-height:calc(var(--hbw-vh) - 32px - var(--hbw-safe-top));
  border-radius:18px;border:1px solid var(--yb-line-strong);
  background:var(--yb-surface);color:var(--yb-ink);box-shadow:var(--ym-elev);
  overflow:hidden;display:flex;flex-direction:column;
  transform:translate3d(0,106%,0);opacity:0;
  transition:transform .28s var(--ym-ease-spring),opacity .18s var(--ym-ease);
  will-change:transform,opacity;
}
.ym-bible-modal.is-open .hbw-panel{opacity:1;transform:translate3d(0,0,0)}
.ym-bible-modal.is-open.hbw-stable .hbw-panel{transform:none}
.ym-bible-modal.hbw-expanded .hbw-panel{bottom:0;height:calc(var(--hbw-vh) - var(--hbw-safe-top));max-height:calc(var(--hbw-vh) - var(--hbw-safe-top))}
.ym-bible-modal.hbw-dragging .hbw-panel{transition:none!important}
.ym-bible-modal .hbw-handle{
  width:38px;height:4px;border-radius:999px;background:var(--yb-line-strong);
  margin:10px auto 6px;cursor:grab;touch-action:none;flex:0 0 auto;
}
.ym-bible-modal .hbw-panelbar{
  padding:4px 18px 12px;border-bottom:1px solid var(--yb-line-soft);
  display:flex;justify-content:space-between;align-items:center;gap:12px;flex:0 0 auto;
}
.ym-bible-modal .hbw-actions{display:flex;gap:6px;align-items:center;flex:0 0 auto}
.ym-bible-modal .hbw-act,.ym-bible-modal .hbw-x{
  height:36px;border-radius:9px;border:1px solid var(--yb-line);
  background:var(--yb-surface-2);color:var(--yb-ink);
  display:inline-flex;align-items:center;justify-content:center;gap:6px;
  padding:0 11px;font-size:12.5px;font-weight:500;
  cursor:pointer;user-select:none;touch-action:manipulation;flex:0 0 auto;
  transition:background-color .15s,border-color .15s,transform .15s var(--ym-ease);
}
.ym-bible-modal .hbw-x{width:36px;padding:0}
.ym-bible-modal .hbw-act:hover,.ym-bible-modal .hbw-x:hover{background:var(--ym-accent-subtle,rgba(49,95,134,.09));border-color:var(--yb-line-strong)}
.ym-bible-modal .hbw-act:active,.ym-bible-modal .hbw-x:active{transform:scale(.95)}
.ym-bible-modal .hbw-act[data-fs] .cfi-min{display:none}
.ym-bible-modal .hbw-act[data-fs][aria-pressed="true"] .cfi-max{display:none}
.ym-bible-modal .hbw-act[data-fs][aria-pressed="true"] .cfi-min{display:block}
.ym-bible-modal .hbw-scroll{
  flex:1 1 auto;min-height:0;overflow-y:auto;overflow-x:hidden;
  -webkit-overflow-scrolling:touch;overscroll-behavior:contain;touch-action:pan-y;
  padding-bottom:calc(16px + var(--hbw-safe-bottom));
}
.ym-bible-modal .hbw-controls{
  padding:14px 18px;background:var(--yb-surface-2);border-bottom:1px solid var(--yb-line-soft);
  display:grid;gap:12px;
}
.ym-bible-modal .hbw-topbar{display:flex;align-items:center;justify-content:space-between;gap:12px 18px;flex-wrap:wrap}
.ym-bible-modal .hbw-top-left{display:inline-flex;align-items:center;gap:10px;font-size:13.5px;font-weight:600;color:var(--yb-ink)}
.ym-bible-modal .hbw-top-right{display:flex;align-items:center;gap:10px 14px;flex-wrap:wrap;flex:1 1 auto;justify-content:flex-end}
.ym-bible-modal .hbw-top-right .hbw-field{display:inline-flex;align-items:center;gap:8px;font-size:12.5px;color:var(--yb-ink2);font-weight:500}
.ym-bible-modal .hbw-top-right .hbw-select{max-width:300px;width:auto}
.ym-bible-modal .hbw-switch{
  position:relative;display:inline-block;width:44px;height:26px;border-radius:999px;
  background:var(--yb-line-strong);cursor:pointer;transition:background-color .18s var(--ym-ease);flex:0 0 auto;
}
.ym-bible-modal .hbw-switch.is-on,.ym-bible-modal .hbw-switch:has(input:checked){background:var(--yb-accent)}
.ym-bible-modal .hbw-switch input{opacity:0;width:0;height:0;position:absolute}
.ym-bible-modal .hbw-knob{
  position:absolute;top:3px;left:3px;width:20px;height:20px;border-radius:999px;
  background:#FFFFFF;box-shadow:0 1px 3px rgba(0,0,0,.22);transition:transform .18s var(--ym-ease);
}
.ym-bible-modal .hbw-switch input:checked + .hbw-knob{transform:translateX(18px)}
.ym-bible-modal .hbw-row{display:grid;grid-template-columns:1fr auto auto;gap:8px;align-items:center;position:relative}
.ym-bible-modal .hbw-input,.ym-bible-modal .hbw-select{
  border:1px solid var(--yb-line);border-radius:9px;outline:none;
  background:var(--yb-surface);color:var(--yb-ink);min-height:40px;padding:8px 12px;font-size:14px;
  transition:border-color .15s;
}
.ym-bible-modal .hbw-input{width:100%}
.ym-bible-modal .hbw-input:focus,.ym-bible-modal .hbw-select:focus{border-color:var(--yb-accent)}
.ym-bible-modal .hbw-select:disabled{opacity:.5;cursor:not-allowed}
.ym-bible-modal .hbw-btn{
  min-height:40px;padding:0 15px;border-radius:9px;border:1px solid transparent;
  background:var(--yb-btn-bg);color:var(--yb-btn-ink);font-size:13.5px;font-weight:600;
  cursor:pointer;white-space:nowrap;touch-action:manipulation;
  transition:opacity .15s,background-color .15s,transform .15s var(--ym-ease);
}
.ym-bible-modal .hbw-btn:hover{opacity:.92}
.ym-bible-modal .hbw-btn:active{transform:scale(.97)}
.ym-bible-modal .hbw-btn.hbw-ghost{
  background:var(--yb-surface);color:var(--yb-ink2);border-color:var(--yb-line);font-weight:500;
}
.ym-bible-modal .hbw-btn.hbw-ghost:hover{opacity:1;color:var(--yb-ink);border-color:var(--yb-line-strong)}
.ym-bible-modal .hbw-ac{
  position:absolute;left:0;right:0;top:calc(100% + 6px);
  border:1px solid var(--yb-line-strong);border-radius:12px;
  background:var(--yb-surface);box-shadow:var(--ym-sh-lg);
  overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;touch-action:pan-y;
  z-index:20;display:none;max-height:300px;
}
.ym-bible-modal .hbw-ac.is-open{display:block}
.ym-bible-modal .hbw-ac-item{
  padding:11px 14px;min-height:46px;display:flex;align-items:center;justify-content:space-between;gap:10px;
  cursor:pointer;user-select:none;font-size:14px;color:var(--yb-ink);
  border-bottom:1px solid var(--yb-line-soft);
}
.ym-bible-modal .hbw-ac-item:hover,.ym-bible-modal .hbw-ac-item.is-active{
  background:color-mix(in srgb,var(--yb-accent) 9%,var(--yb-surface));
}
.ym-bible-modal .hbw-ac-left{display:flex;gap:10px;align-items:center;min-width:0}
.ym-bible-modal .hbw-ac-code{font-family:'DM Mono','SF Mono',ui-monospace,monospace;font-weight:500;color:var(--yb-accent)}
.ym-bible-modal .hbw-ac-name{color:var(--yb-ink2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ym-bible-modal .hbw-ac-right{font-family:'DM Mono','SF Mono',ui-monospace,monospace;color:var(--yb-ink3);font-size:11px}
.ym-bible-modal .hbw-ac-hint{padding:9px 14px;font-size:11.5px;color:var(--yb-ink3);background:var(--yb-surface-2)}
.ym-bible-modal .hbw-result{padding:16px 18px 26px;display:grid;gap:14px}
.ym-bible-modal .hbw-box{border:1px solid var(--yb-line);background:var(--yb-surface);border-radius:12px;padding:16px 18px}
.ym-bible-modal .hbw-box h4{
  margin:0 0 10px;font-family:'DM Mono','SF Mono',ui-monospace,monospace;
  font-size:11px;font-weight:500;letter-spacing:.08em;text-transform:uppercase;color:var(--yb-ink3);
}
.ym-bible-modal .hbw-par-head{display:grid;grid-template-columns:1fr 1fr;gap:20px;align-items:end}
.ym-bible-modal .hbw-par-head h4{margin:0 0 10px}
.ym-bible-modal .hbw-par{border-top:1px solid var(--yb-line-soft);display:grid}
.ym-bible-modal .hbw-p-row{
  display:grid;grid-template-columns:1fr 1fr;gap:20px;align-items:start;
  padding:11px 0;border-bottom:1px solid var(--yb-line-soft);
}
.ym-bible-modal .hbw-p-row:last-child{border-bottom:0;padding-bottom:0}
.ym-bible-modal .hbw-p-cell{min-width:0}
.ym-bible-modal .hbw-p-line{
  display:flex;align-items:baseline;gap:8px;
  font-family:var(--ym-serif);font-size:16.5px;line-height:1.85;word-break:break-word;color:var(--yb-ink);
}
.ym-bible-modal .hbw-p-line.t2{
  font-family:Georgia,"Times New Roman",serif;font-size:15px;line-height:1.72;color:var(--yb-ink2);
}
.ym-bible-modal .hbw-p-miss{opacity:.6;color:var(--yb-ink3)}
.ym-bible-modal .hbw-p-span{grid-column:1 / -1}

/* ── Presentation mode (projector dark) ── */
.ym-bible-modal.hbw-pres .hbw-panel{
  position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;max-height:100vh!important;
  border-radius:0!important;border:0!important;transform:none!important;display:flex;flex-direction:column;background:#000!important;color:#fff!important;
}
.ym-bible-modal.hbw-pres .hbw-panelbar{background:#000;border-bottom-color:rgba(255,255,255,.12)}
.ym-bible-modal.hbw-pres .hbw-title,.ym-bible-modal.hbw-pres .hbw-act,.ym-bible-modal.hbw-pres .hbw-x{color:#fff}
.ym-bible-modal.hbw-pres .hbw-act,.ym-bible-modal.hbw-pres .hbw-x{background:rgba(255,255,255,.09);border-color:rgba(255,255,255,.18)}
.ym-bible-modal.hbw-pres .hbw-controls{flex-shrink:0!important;background:rgba(0,0,0,.88);border-bottom:1px solid rgba(255,255,255,.12);padding:10px 18px}
.ym-bible-modal.hbw-pres .hbw-input{background:rgba(255,255,255,.1);border-color:rgba(255,255,255,.22);color:#fff}
.ym-bible-modal.hbw-pres .hbw-topbar,.ym-bible-modal.hbw-pres .hbw-help,.ym-bible-modal.hbw-pres .hbw-footerhint,.ym-bible-modal.hbw-pres .hbw-handle{display:none!important}
.ym-bible-modal.hbw-pres .hbw-scroll{flex:1 1 auto;min-height:0;overflow:hidden;display:flex;flex-direction:column;padding-bottom:0}
.ym-bible-modal.hbw-pres .hbw-result{
  flex:1;width:100%;max-width:100%;min-height:0;overflow-y:auto;overflow-x:hidden;
  display:block;padding:24px 20px 36px;scroll-padding-top:24px;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;
}
.ym-bible-modal.hbw-pres .hbw-result::-webkit-scrollbar{display:none}
.ym-bible-modal.hbw-pres .hbw-result{scrollbar-width:none}
.ym-bible-modal.hbw-pres .hbw-line,.ym-bible-modal.hbw-pres .hbw-p-line{color:#fff!important;font-size:18px;line-height:1.7}
.ym-bible-modal.hbw-pres .hbw-box{background:transparent!important;border:none!important;padding:0!important;margin:0 0 22px 0!important}
.ym-bible-modal.hbw-pres .hbw-box h4{color:rgba(255,255,255,.5)!important;margin-bottom:14px}
.ym-bible-modal.hbw-pres .hbw-par,.ym-bible-modal.hbw-pres [data-solo-v]{display:grid;gap:18px;border-top-color:rgba(255,255,255,.12)}
.ym-bible-modal.hbw-pres .hbw-p-row{border-bottom-color:rgba(255,255,255,.12)}
.ym-bible-modal.hbw-pres .hbw-vn{color:rgba(255,255,255,.45)!important}

@media(max-width:720px){
  .hb-bible .hbw-shortcut-badge,.ym-bible-modal .hbw-shortcut-badge{display:none}
  .ym-bible-modal{--hbw-sheet-h:76vh}
  .ym-bible-modal.hbw-expanded{--hbw-sheet-h:94vh}
  .ym-bible-modal .hbw-panel{
    left:0;right:0;margin:0;width:100vw;bottom:0;border-radius:18px 18px 0 0;
    height:calc(var(--hbw-sheet-h) + var(--hbw-safe-bottom));
    max-height:calc(var(--hbw-sheet-h) + var(--hbw-safe-bottom));
    transform:translate3d(0,110%,0);
  }
  .ym-bible-modal.is-open .hbw-panel{transform:translate3d(0,var(--hbw-open-y),0)}
  .ym-bible-modal.is-open.hbw-stable .hbw-panel{transform:none}
  .ym-bible-modal .hbw-row{grid-template-columns:1fr 1fr}
  .ym-bible-modal .hbw-row .hbw-input{grid-column:1 / -1}
  .ym-bible-modal .hbw-top-right{justify-content:flex-start}
  .ym-bible-modal .hbw-top-right .hbw-field{width:100%;justify-content:space-between}
  .ym-bible-modal .hbw-top-right .hbw-select{flex:1;max-width:none}
  .ym-bible-modal .hbw-p-row{grid-template-columns:1fr;gap:6px}
  .ym-bible-modal .hbw-p-line.t2{padding-left:12px;border-left:2px solid color-mix(in srgb,var(--yb-accent) 28%,transparent)}
  .ym-bible-modal .hbw-par-head{grid-template-columns:1fr;gap:4px}
}
@media(max-width:520px){
  .hb-bible .hbw-header{padding:12px 14px 10px}
  .hb-bible .hbw-verses{padding:12px 14px 10px}
  .hb-bible .hbw-footerhint{padding:9px 14px}
  .ym-bible-modal .hbw-act .txt{display:none}
  .ym-bible-modal .hbw-act,.ym-bible-modal .hbw-x{width:38px;height:38px;padding:0}
}
@media(prefers-reduced-motion:reduce){
  .hb-bible .hbw-card,.ym-bible-modal .hbw-backdrop,.ym-bible-modal .hbw-panel,.hb-bible .hbw-foot-arrow{transition:none!important}
}
`;
    document.head.appendChild(style);
  } // end _injectCSS

  /* ══════════════ Utility ══════════════ */
  function el(tag, attrs, children) {
    var e = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function(k){
      if (k === 'class') e.className = attrs[k];
      else if (k === 'html') e.innerHTML = attrs[k];
      else if (k === 'text') e.textContent = attrs[k];
      else e.setAttribute(k, attrs[k]);
    });
    if (children) children.forEach(function(c){ if(c) e.appendChild(c); });
    return e;
  }
  function div(cls, children){ return el('div',{class:cls},children); }

  /* ══════════════ Animated inline icons (Tabler/Lucide-style, stroke=currentColor) ══════════════ */
  var YM_ICON_SVG = {
    clock:'<circle cx="12" cy="12" r="8.4"/><g class="ym-ic-hand"><path d="M12 7.4V12l3.1 1.9"/></g>',
    music:'<circle cx="7" cy="17.5" r="2.3"/><circle cx="17.5" cy="15.5" r="2.3"/><path d="M9.3 17.5V6l10.2-2.2v11.7"/><path d="M9.3 8.4 19.5 6.2"/>',
    book:'<path d="M12 6.4C10.4 5.3 8.3 5 6 5.2 4.9 5.3 4 6.2 4 7.3v9.5c0 1 .9 1.8 2 1.7 2-.2 4.3.1 6 1.3 1.7-1.2 4-1.5 6-1.3 1.1.1 2-.7 2-1.7V7.3c0-1.1-.9-2-2-2.1-2.3-.2-4.4.1-6 1.2Z"/><path d="M12 6.4V18"/>',
    pray:'<path d="M12 20.5c-1.1-1.9-1.9-3.3-1.9-6.3V6.6a1.45 1.45 0 0 1 2.9 0v5.2"/><path d="M12 20.5c1.1-1.9 1.9-3.3 1.9-6.3V6.6a1.45 1.45 0 0 0-2.9 0v5.2"/><path d="M10.1 12.4 7.6 13.6a2 2 0 0 0-1.1 2.3l.6 2.4M13.9 12.4l2.5 1.2a2 2 0 0 1 1.1 2.3l-.6 2.4"/>',
    mic:'<rect x="9" y="2.8" width="6" height="11" rx="3"/><path d="M6 11a6 6 0 0 0 12 0"/><path d="M12 17v4M9 21h6"/>',
    users:'<circle cx="9" cy="8" r="3"/><path d="M3.6 20a5.4 5.4 0 0 1 10.8 0"/><path d="M16 5.3a3 3 0 0 1 0 5.4M17.4 20a5.4 5.4 0 0 0-2.9-4.8"/>',
    piano:'<rect x="3.5" y="4.8" width="17" height="14.4" rx="2.6"/><path d="M8.3 4.8v8.8M12 4.8v8.8M15.7 4.8v8.8"/><path d="M3.5 13.6h17"/>',
    drum:'<ellipse cx="12" cy="8" rx="8" ry="3"/><path d="M4 8v6c0 1.7 3.6 3 8 3s8-1.3 8-3V8"/><path d="M12 11.2v5.7M9.2 17 6.6 20.7M14.8 17l2.6 3.7"/>',
    guitar:'<circle cx="9.2" cy="14.8" r="4.6"/><circle cx="9.2" cy="14.8" r="1.3"/><path d="M12.4 11.6 17 7a1.7 1.7 0 0 0-2.4-2.4l-4.6 4.6"/><path d="M14.4 6.2 16.4 8.2"/>',
    sliders:'<path d="M5 7h14M5 12h14M5 17h14"/><circle cx="9" cy="7" r="2.1"/><circle cx="15.5" cy="12" r="2.1"/><circle cx="7.8" cy="17" r="2.1"/>',
    screen:'<rect x="3" y="4.6" width="18" height="11.4" rx="2.2"/><path d="M8.5 20h7M12 16v4"/>',
    clipboard:'<rect x="5" y="4.5" width="14" height="16" rx="2.6"/><rect x="9" y="2.8" width="6" height="3.4" rx="1.2"/><path d="M8.5 11.5h7M8.5 15h4.6"/>',
    calendar:'<rect x="3.5" y="5" width="17" height="15.5" rx="2.6"/><path d="M3.5 9.6h17M8 3v4M16 3v4"/>',
    video:'<rect x="3" y="5.5" width="18" height="13" rx="2.6"/><path d="m10.4 9.4 4.7 2.6-4.7 2.6z"/>',
    game:'<rect x="2.5" y="7.5" width="19" height="9" rx="4.5"/><path d="M6.6 10.6v2.8M5.2 12h2.8M14.8 11.2h.02M17.2 13.2h.02"/>',
    present:'<rect x="3.5" y="4.5" width="17" height="11" rx="2.2"/><path d="M12 15.5V19M8.5 19h7M7.6 8.3h8.8M7.6 11.4h5.2"/>',
    headphones:'<path d="M5 13a7 7 0 0 1 14 0"/><path d="M5 13v4a2 2 0 0 0 2 2h1v-6.5H7A2 2 0 0 0 5 13Z"/><path d="M19 13v4a2 2 0 0 1-2 2h-1v-6.5h1A2 2 0 0 1 19 13Z"/>'
  };
  var YM_EMOJI_ICON = {
    '🕒':'clock','🕐':'clock','⏰':'clock','⏱':'clock',
    '🎶':'music','🎵':'music','🎼':'music','🎧':'music',
    '📖':'book','📕':'book','📗':'book','📘':'book','📚':'book',
    '🙏':'pray','🤲':'pray',
    '🎤':'mic','🎙':'mic',
    '👥':'users','🧑':'users','👤':'users',
    '🎹':'piano',
    '🥁':'drum',
    '🎸':'guitar',
    '🎛':'sliders','🎚':'sliders',
    '💻':'screen','🖥':'screen','📽':'screen','📺':'screen',
    '📋':'clipboard','📝':'clipboard',
    '📅':'calendar','🗓':'calendar',
    '🎬':'video','🎞':'video','▶':'video',
    '🎮':'game','🕹':'game',
    '📑':'present','📊':'present','📽':'present',
    '🎧':'headphones'
  };
  // Which hover animation each icon plays (on control :hover only; clock uses its inner <g class=ym-ic-hand>)
  var YM_ICON_HOVER = {
    music:'ym-ic-bob', book:'ym-ic-sway', pray:'ym-ic-pulse', mic:'ym-ic-bob',
    drum:'ym-ic-pulse', guitar:'ym-ic-sway', piano:'ym-ic-bob',
    sliders:'ym-ic-pulse', screen:'ym-ic-pulse', users:'ym-ic-bob', clipboard:'ym-ic-sway',
    calendar:'ym-ic-pulse', video:'ym-ic-pulse', game:'ym-ic-sway', present:'ym-ic-bob', headphones:'ym-ic-bob'
  };
  function ymIconName(key){
    if(!key) return null;
    var k = String(key).replace(/[️‍]/g,'');
    if(YM_ICON_SVG[k]) return k;
    if(YM_EMOJI_ICON[k]) return YM_EMOJI_ICON[k];
    // take the first emoji cluster if a longer string slipped in
    var first = k.match(/[\p{Extended_Pictographic}]/u);
    if(first && YM_EMOJI_ICON[first[0]]) return YM_EMOJI_ICON[first[0]];
    return null;
  }
  function ymIcon(key, extraCls){
    var name = ymIconName(key);
    if(!name) return null;
    var svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 24 24');
    var hov = YM_ICON_HOVER[name];
    svg.setAttribute('class','ym-ic'+(hov?' '+hov:'')+(extraCls?' '+extraCls:''));
    svg.setAttribute('aria-hidden','true');
    svg.innerHTML = YM_ICON_SVG[name];
    return svg;
  }
  // Split a leading emoji off a label, e.g. "🎙️ 主领" -> {emoji:'🎙️', text:'主领'}
  function ymSplitLabel(s){
    s = String(s==null?'':s);
    var m = s.match(/^\s*((?:[\p{Extended_Pictographic}️‍])+)\s*(.*)$/u);
    if(m) return {emoji:m[1], text:m[2].trim()};
    return {emoji:'', text:s.trim()};
  }
  // Duration between the two times in a range string like "12:00 – 12:30" -> "30 分钟"
  function ymParseDur(t){
    if(!t) return '';
    var m = String(t).replace(/\s/g,'').match(/(\d{1,2}):(\d{2})[^\d]+(\d{1,2}):(\d{2})/);
    if(!m) return '';
    var d = (+m[3]*60 + +m[4]) - (+m[1]*60 + +m[2]);
    if(d<=0) return '';
    var h = Math.floor(d/60), mi = d%60;
    return (h ? h+' 小时' : '') + (mi ? mi+' 分钟' : '');
  }
  // Icon element from an emoji, else a <span> fallback rendering the emoji glyph
  function ymIconOrEmoji(emoji, extraCls){
    var ic = ymIcon(emoji, extraCls);
    if(ic) return ic;
    if(emoji) return el('span',{class:'ym-emoji'+(extraCls?' '+extraCls:''),text:emoji});
    return null;
  }
  function ymInstagramSvg(){
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="2.5" width="19" height="19" rx="5.5"/><circle cx="12" cy="12" r="4.3"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg>';
  }
  function ymCopyText(text){
    var s = String(text == null ? '' : text);
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(s).catch(function(){
        return ymCopyFallback(s);
      });
    }
    return ymCopyFallback(s);
  }
  function ymCopyFallback(text){
    return new Promise(function(resolve, reject){
      try{
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.cssText = 'position:fixed;left:-9999px;top:-9999px;opacity:0';
        document.body.appendChild(ta);
        ta.select();
        var ok = document.execCommand('copy');
        ta.remove();
        if (ok) resolve();
        else reject(new Error('copy failed'));
      }catch(err){
        reject(err);
      }
    });
  }
  function ymShowToast(message){
    if (!message || !document.body) return;
    var stack = document.getElementById('ym-toast-stack');
    if (!stack) {
      stack = document.createElement('div');
      stack.id = 'ym-toast-stack';
      stack.className = 'ym-toast-stack';
      document.body.appendChild(stack);
    }
    while (stack.children.length >= 3) {
      stack.firstElementChild.remove();
    }
    var toast = document.createElement('div');
    toast.className = 'ym-toast';
    toast.setAttribute('role', 'status');
    toast.setAttribute('aria-live', 'polite');
    toast.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>';
    var txt = document.createElement('span');
    txt.textContent = String(message);
    toast.appendChild(txt);
    stack.appendChild(toast);
    var enter = function(){ toast.classList.add('in'); };
    if (window.requestAnimationFrame) requestAnimationFrame(function(){ requestAnimationFrame(enter); });
    else setTimeout(enter, 16);
    setTimeout(function(){
      toast.classList.remove('in');
      toast.classList.add('out');
      var done = false;
      var cleanup = function(){ if (done) return; done = true; toast.remove(); };
      toast.addEventListener('transitionend', cleanup, {once:true});
      setTimeout(cleanup, 260);
    }, 2000);
  }
  function attachSlidingIndicator(trackEl, itemSelector, indicatorClass, opts){
    var indicator = document.createElement('span');
    indicator.className = indicatorClass;
    indicator.setAttribute('aria-hidden', 'true');
    trackEl.insertBefore(indicator, trackEl.firstChild);
    var trackY = !!(opts && opts.trackY);
    function sync(targetEl, immediate){
      var elItem = targetEl || trackEl.querySelector(itemSelector + '.active') || trackEl.querySelector(itemSelector);
      if (!elItem) { indicator.classList.remove('ready'); return; }
      var w = elItem.offsetWidth;
      if (!w) return;
      var x = elItem.offsetLeft;
      var y = trackY ? (elItem.offsetTop + elItem.offsetHeight - 1) : 0;
      if (immediate) {
        indicator.style.transition = 'none';
        indicator.style.width = w.toFixed(1) + 'px';
        indicator.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)';
        indicator.classList.add('ready');
        void indicator.offsetWidth;
        indicator.style.transition = '';
      } else {
        indicator.style.width = w.toFixed(1) + 'px';
        indicator.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)';
        indicator.classList.add('ready');
      }
    }
    function syncCurrent(immediate){
      var active = trackEl.querySelector(itemSelector + '.active') || trackEl.querySelector(itemSelector);
      sync(active, immediate);
    }
    var onResize = function(){
      if (!trackEl.isConnected) { window.removeEventListener('resize', onResize); return; }
      syncCurrent(true);
    };
    window.addEventListener('resize', onResize, {passive:true});
    if (typeof ResizeObserver !== 'undefined') {
      var ro = new ResizeObserver(function(){
        if (!trackEl.isConnected) { ro.disconnect(); return; }
        syncCurrent(!indicator.classList.contains('ready'));
      });
      ro.observe(trackEl);
    }
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function(){
        if (trackEl.isConnected) syncCurrent(true);
      }).catch(function(){});
    }
    if (window.requestAnimationFrame) {
      requestAnimationFrame(function(){
        if (trackEl.isConnected) syncCurrent(!indicator.classList.contains('ready'));
      });
    }
    return { sync: sync, element: indicator };
  }

  function safeFileName(name){
    return String(name||'song')
      .trim()
      .replace(/[\\/:*?"<>|]+/g,'-')
      .replace(/\s+/g,'_')
      .replace(/\.+$/,'')
      .slice(0,80) || 'song';
  }

  function escapeHtml(s){
    return String(s==null?'':s)
      .replace(/&/g,'&amp;')
      .replace(/</g,'&lt;')
      .replace(/>/g,'&gt;')
      .replace(/"/g,'&quot;');
  }

  var _h2cPromise=null;
  function loadHtml2Canvas(){
    if(window.html2canvas) return Promise.resolve(window.html2canvas);
    if(_h2cPromise) return _h2cPromise;
    _h2cPromise=new Promise(function(resolve,reject){
      function inject(src,next){
        var s=document.createElement('script');
        s.src=src;
        s.async=true;
        s.onload=function(){
          if(window.html2canvas) resolve(window.html2canvas);
          else if(next) inject(next,null);
          else reject(new Error('html2canvas unavailable'));
        };
        s.onerror=function(){
          s.remove();
          if(next) inject(next,null);
          else reject(new Error('html2canvas load failed'));
        };
        document.head.appendChild(s);
      }
      inject(
        'https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js',
        'https://unpkg.com/html2canvas@1.4.1/dist/html2canvas.min.js'
      );
    });
    return _h2cPromise;
  }

  function canvasToPngBlob(canvas){
    return new Promise(function(resolve,reject){
      if(canvas.toBlob){
        canvas.toBlob(function(blob){
          if(blob) resolve(blob);
          else reject(new Error('png conversion failed'));
        },'image/png');
      }else{
        try{
          var dataUrl=canvas.toDataURL('image/png');
          var bin=atob(dataUrl.split(',')[1]||'');
          var arr=new Uint8Array(bin.length);
          for(var i=0;i<bin.length;i++) arr[i]=bin.charCodeAt(i);
          resolve(new Blob([arr],{type:'image/png'}));
        }catch(err){ reject(err); }
      }
    });
  }

  function parseRgba(str){
    var m=String(str||'').match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)/i);
    if(!m) return null;
    return {r:+m[1],g:+m[2],b:+m[3],a:(m[4]===undefined?1:+m[4])};
  }

  function resolveExportBackground(node,preferred){
    if(preferred) return preferred;
    var cur=node;
    while(cur&&cur.nodeType===1){
      var c=getComputedStyle(cur).backgroundColor;
      var p=parseRgba(c);
      if(p&&p.a>0.98) return c;
      cur=cur.parentElement;
    }
    var bodyBg=getComputedStyle(document.body||document.documentElement).backgroundColor;
    var bp=parseRgba(bodyBg);
    if(bp&&bp.a>0.2) return bodyBg;
    return '#ffffff';
  }

  var H2C_FONT_METRICS_FIX_CSS=
    'img[width="1"][height="1"][src^="data:image/gif;base64,R0lGODlhAQAB"]{display:inline!important;width:1px!important;height:1px!important;min-width:0!important;min-height:0!important;max-width:none!important;max-height:none!important;margin:0!important;padding:0!important;border:0!important;box-sizing:content-box!important;}'+
    'body>div:has(>img[width="1"][height="1"][src^="data:image/gif;base64,R0lGODlhAQAB"]){display:block!important;position:static!important;border:0!important;line-height:normal!important;letter-spacing:normal!important;}'+
    'body>div:has(>img[width="1"][height="1"][src^="data:image/gif;base64,R0lGODlhAQAB"])>span{display:inline!important;position:static!important;border:0!important;line-height:normal!important;vertical-align:baseline!important;}';
  async function withHtml2CanvasHostFix(work){
    var host=document.head||document.documentElement;
    var fixStyle=document.createElement('style');
    fixStyle.setAttribute('data-cecp-h2c-fix','1');
    fixStyle.textContent=H2C_FONT_METRICS_FIX_CSS;
    if(host) host.appendChild(fixStyle);
    try{ return await work(); }
    finally{ if(fixStyle.parentNode) fixStyle.parentNode.removeChild(fixStyle); }
  }

  function nodeToPngBlobByHtml2Canvas(node,bgColor,opts){
    return loadHtml2Canvas().then(function(html2canvas){
      var dpr=Math.max(1,window.devicePixelRatio||1);
      var scale=(opts&&isFinite(opts.scale)&&opts.scale>0)?opts.scale:Math.min(2,dpr);
      return withHtml2CanvasHostFix(function(){
        return html2canvas(node,{
          backgroundColor:bgColor||'#ffffff',
          scale:scale,
          foreignObjectRendering:false,
          useCORS:true,
          logging:false
        });
      });
    }).then(canvasToPngBlob);
  }

  function cloneWithComputedStyle(node){
    var cloned=node.cloneNode(true);
    function sync(src,dst){
      if(!src||!dst) return;
      if(src.nodeType===1&&dst.nodeType===1){
        var cs=getComputedStyle(src);
        for(var i=0;i<cs.length;i++){
          var prop=cs[i];
          dst.style.setProperty(prop,cs.getPropertyValue(prop),cs.getPropertyPriority(prop));
        }
      }
      var sKids=src.childNodes||[];
      var dKids=dst.childNodes||[];
      for(var k=0;k<sKids.length;k++){
        if(dKids[k]) sync(sKids[k],dKids[k]);
      }
    }
    sync(node,cloned);
    return cloned;
  }

  function nodeToPngBlob(node,bgColor){
    return new Promise(function(resolve,reject){
      if(!node){ reject(new Error('empty node')); return; }
      var rect=node.getBoundingClientRect();
      var width=Math.max(1,Math.ceil(rect.width));
      var height=Math.max(1,Math.ceil(rect.height));
      var snap=cloneWithComputedStyle(node);
      snap.style.width=width+'px';
      snap.style.maxWidth='none';
      var html=new XMLSerializer().serializeToString(snap);
      var bg=bgColor||'transparent';
      var foreign=[
        '<div xmlns="http://www.w3.org/1999/xhtml" style="width:'+width+'px;height:'+height+'px;background:'+bg+';">',
        html,
        '</div>'
      ].join('');
      var svg=[
        '<svg xmlns="http://www.w3.org/2000/svg" width="',width,'" height="',height,'" viewBox="0 0 ',width,' ',height,'">',
        '<foreignObject width="100%" height="100%">',foreign,'</foreignObject>',
        '</svg>'
      ].join('');

      var svgBlob=new Blob([svg],{type:'image/svg+xml;charset=utf-8'});
      var svgUrl=URL.createObjectURL(svgBlob);
      var img=new Image();

      img.onload=function(){
        URL.revokeObjectURL(svgUrl);
        var maxSide=4096;
        var scale=Math.min(2,maxSide/width,maxSide/height);
        if(!isFinite(scale)||scale<=0) scale=1;
        var canvas=document.createElement('canvas');
        canvas.width=Math.max(1,Math.round(width*scale));
        canvas.height=Math.max(1,Math.round(height*scale));
        var ctx=canvas.getContext('2d');
        if(!ctx){ reject(new Error('canvas unavailable')); return; }
        if(bg!=='transparent'){ ctx.fillStyle=bg; ctx.fillRect(0,0,canvas.width,canvas.height); }
        ctx.setTransform(scale,0,0,scale,0,0);
        ctx.drawImage(img,0,0,width,height);
        canvasToPngBlob(canvas).then(resolve).catch(reject);
      };
      img.onerror=function(){
        URL.revokeObjectURL(svgUrl);
        reject(new Error('svg render failed'));
      };
      img.src=svgUrl;
    });
  }

  function nodeToPngBlobByTextFallback(node,bgColor){
    return new Promise(function(resolve,reject){
      try{
        var entries=[];
        var secs=node.querySelectorAll('.sw-lsec');
        Array.prototype.forEach.call(secs,function(sec){
          var secName=(sec.querySelector('.sw-lsec-name')||{}).textContent||'';
          secName=secName.replace(/\s+/g,' ').trim();
          if(secName) entries.push({type:'sec',text:'['+secName+']'});
          Array.prototype.forEach.call(sec.querySelectorAll('.sw-lrow'),function(row){
            var chordLine='';
            var jianpuLine='';
            var lyricLine='';
            Array.prototype.forEach.call(row.querySelectorAll('.prev-seg'),function(seg){
              var chord=((seg.querySelector('.p-chord')||{}).textContent||'').replace(/\u00a0/g,' ');
              var jianpu=((seg.querySelector('.p-n')||{}).textContent||'').replace(/\u00a0/g,' ').replace(/\s+/g,' ').trim();
              var lyric=((seg.querySelector('.p-lyric')||{}).textContent||'').replace(/\u00a0/g,' ');
              chordLine+= (chord||' ') + '  ';
              jianpuLine+= (jianpu||' ') + '  ';
              lyricLine+= (lyric||' ') + '  ';
            });
            if(chordLine.trim()) entries.push({type:'chord',text:chordLine.trimEnd()});
            if(jianpuLine.trim()) entries.push({type:'jianpu',text:jianpuLine.trimEnd()});
            if(lyricLine.trim()) entries.push({type:'lyric',text:lyricLine.trimEnd()});
          });
          entries.push({type:'gap',text:''});
        });
        if(!entries.length) entries=[{type:'sec',text:'[Transpose]'}];

        function toLuma(color){
          var c=String(color||'').trim().toLowerCase();
          var r=255,g=255,b=255,m=null;
          m=c.match(/^#([0-9a-f]{3})$/i);
          if(m){
            r=parseInt(m[1].charAt(0)+m[1].charAt(0),16);
            g=parseInt(m[1].charAt(1)+m[1].charAt(1),16);
            b=parseInt(m[1].charAt(2)+m[1].charAt(2),16);
            return 0.2126*r+0.7152*g+0.0722*b;
          }
          m=c.match(/^#([0-9a-f]{6})$/i);
          if(m){
            r=parseInt(m[1].slice(0,2),16);
            g=parseInt(m[1].slice(2,4),16);
            b=parseInt(m[1].slice(4,6),16);
            return 0.2126*r+0.7152*g+0.0722*b;
          }
          m=c.match(/^rgba?\(([^)]+)\)$/i);
          if(m){
            var parts=m[1].split(',');
            if(parts.length>=3){
              r=parseFloat(parts[0])||0;
              g=parseFloat(parts[1])||0;
              b=parseFloat(parts[2])||0;
            }
          }
          return 0.2126*r+0.7152*g+0.0722*b;
        }
        var isDarkBg=toLuma(bgColor||'#ffffff')<140;

        function fontFor(type){
          if(type==='sec') return '700 18px "Noto Serif SC","PingFang SC",serif';
          if(type==='jianpu') return '700 18px "Space Mono","DM Mono",monospace';
          if(type==='lyric') return '500 19px "Noto Serif SC","PingFang SC",serif';
          return '700 14px "Space Mono","DM Mono",monospace';
        }
        function lhFor(type){
          if(type==='sec') return 30;
          if(type==='jianpu') return 26;
          if(type==='lyric') return 28;
          if(type==='gap') return 14;
          return 24;
        }
        function colorFor(type){
          if(type==='sec') return isDarkBg ? '#a6b3cf' : '#8a5a3b';
          if(type==='lyric'||type==='jianpu') return isDarkBg ? '#e5e7eb' : '#2d2a26';
          return isDarkBg ? '#f59e0b' : '#c2410c';
        }

        var pad=26;
        var measure=document.createElement('canvas').getContext('2d');
        var maxW=0,totalH=pad*2;
        entries.forEach(function(e){
          measure.font=fontFor(e.type);
          var w=measure.measureText(e.text||' ').width;
          if(w>maxW) maxW=w;
          totalH+=lhFor(e.type);
        });

        var canvas=document.createElement('canvas');
        canvas.width=Math.max(720,Math.ceil(maxW+pad*2));
        canvas.height=Math.max(480,Math.ceil(totalH));
        var ctx=canvas.getContext('2d');
        if(!ctx){ reject(new Error('canvas unavailable')); return; }
        ctx.fillStyle=bgColor||'#ffffff';
        ctx.fillRect(0,0,canvas.width,canvas.height);
        var y=pad;
        entries.forEach(function(e){
          ctx.font=fontFor(e.type);
          ctx.fillStyle=colorFor(e.type);
          ctx.textBaseline='top';
          ctx.fillText(e.text||'',pad,y);
          y+=lhFor(e.type);
        });
        canvasToPngBlob(canvas).then(resolve).catch(reject);
      }catch(err){ reject(err); }
    });
  }

  function nodeToPngBlobRobust(node,bgColor,opts){
    return nodeToPngBlobByHtml2Canvas(node,bgColor,opts).catch(function(primaryErr){
      try{ console.warn('[YouthEngine] html2canvas export failed, fallback to svg',primaryErr); }catch(_){}
      return nodeToPngBlob(node,bgColor).catch(function(secondErr){
        try{ console.warn('[YouthEngine] svg export failed, fallback to text canvas',secondErr); }catch(_){}
        return nodeToPngBlobByTextFallback(node,bgColor);
      });
    });
  }

  function saveBlobAs(blob,filename){
    var url=URL.createObjectURL(blob);
    var a=document.createElement('a');
    a.href=url;
    a.download=filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function(){ URL.revokeObjectURL(url); },800);
  }

  function withExportJpFix(scope,work){
    var touched=[];
    function setStyle(el,prop,val,pri){
      touched.push([el,prop,el.style.getPropertyValue(prop),el.style.getPropertyPriority(prop)]);
      el.style.setProperty(prop,val,pri||'');
    }
    function styleUnderlineLine(line,level){
      setStyle(line,'display','block');
      setStyle(line,'position','absolute');
      setStyle(line,'left','0');
      setStyle(line,'right','0');
      setStyle(line,'bottom',level===3?'-3px':(level===2?'0':'3px'));
      setStyle(line,'height','1.5px');
      setStyle(line,'background','currentColor');
      setStyle(line,'margin-top','0');
      setStyle(line,'align-self','auto');
      setStyle(line,'pointer-events','none');
      setStyle(line,'z-index','1');
    }
    function addTempLine(wrap,isU2,beforeNode){
      var ln=document.createElement('span');
      ln.className=isU2?'jp-u2-line':'jp-u1-line';
      ln.setAttribute('data-export-temp-line','1');
      wrap.insertBefore(ln,beforeNode||null);
      return ln;
    }
    function nextPaint(){
      return new Promise(function(resolve){
        requestAnimationFrame(function(){requestAnimationFrame(resolve);});
      });
    }

    // If legacy renderer left border-bottom on number row, convert it to underline element for export.
    var wraps=scope.querySelectorAll('.jp-lines-wrap');
    Array.prototype.forEach.call(wraps,function(wrap){
      var row=wrap.querySelector('.jp-num-row');
      if(!row) return;
      var cs=getComputedStyle(row);
      var hadBorder=(parseFloat(cs.borderBottomWidth||'0')>0)&&(cs.borderBottomStyle!=='none');
      var hasU1=!!wrap.querySelector('.jp-u1-line');
      if(hadBorder && !hasU1){
        var beforeU2=wrap.querySelector('.jp-u2-line,.jp-u3-line');
        addTempLine(wrap,false,beforeU2||null);
      }
    });

    var rows=scope.querySelectorAll('.jp-num-row');
    Array.prototype.forEach.call(rows,function(row){
      setStyle(row,'padding-bottom','8px');
      setStyle(row,'border-bottom','none');
      setStyle(row,'min-height','1.15em');
      setStyle(row,'display','inline-flex');
      setStyle(row,'align-items','center');
      setStyle(row,'justify-content','center');
    });

    var nums=scope.querySelectorAll('.jp-num');
    Array.prototype.forEach.call(nums,function(num){
      setStyle(num,'line-height','1');
      setStyle(num,'display','inline-block');
      setStyle(num,'vertical-align','baseline');
    });
    Array.prototype.forEach.call(scope.querySelectorAll('.jp-plain-bot,.jp-bar-bot'),function(b){
      setStyle(b,'height','22px');
    });
    var dashes=scope.querySelectorAll('.jp-plain-sym.is-dash');
    Array.prototype.forEach.call(dashes,function(d){
      setStyle(d,'top','-0.12em');
      setStyle(d,'height','1em');
      setStyle(d,'display','inline-flex');
      setStyle(d,'align-items','center');
      setStyle(d,'justify-content','center');
      setStyle(d,'line-height','1');
      setStyle(d,'font-size','19px');
      setStyle(d,'transform','none');
    });
    var augs=scope.querySelectorAll('.jp-aug');
    Array.prototype.forEach.call(augs,function(a){
      setStyle(a,'top','47%');
      setStyle(a,'transform','translateY(-50%)');
      setStyle(a,'right','-4.42px');
      setStyle(a,'display','block');
    });
    var accs=scope.querySelectorAll('.jp-acc');
    Array.prototype.forEach.call(accs,function(a){
      styleJpAccEl(a);
      setStyle(a,'display','inline-block');
    });

    var lines=scope.querySelectorAll('.jp-u1-line,.jp-u2-line,.jp-u3-line');
    Array.prototype.forEach.call(lines,function(line){
      styleUnderlineLine(line,line.classList.contains('jp-u3-line')?3:(line.classList.contains('jp-u2-line')?2:1));
    });

    return nextPaint()
      .then(work)
      .finally(function(){
        for(var i=touched.length-1;i>=0;i--){
          var t=touched[i],el=t[0],prop=t[1],old=t[2],pri=t[3];
          if(old) el.style.setProperty(prop,old,pri||'');
          else el.style.removeProperty(prop);
        }
        var temps=scope.querySelectorAll('[data-export-temp-line="1"]');
        Array.prototype.forEach.call(temps,function(n){n.remove();});
      });
  }

  function buildExportClone(panelInner,opt){
    opt=opt||{};
    var rect=panelInner.getBoundingClientRect();
    var mount=(panelInner&&panelInner.closest&&panelInner.closest('#music-library')) || document.body;
    var host=document.createElement('div');
    host.style.cssText='position:fixed;left:-20000px;top:0;z-index:-1;pointer-events:none;';
    var clone=panelInner.cloneNode(true);
    (function(){
      var srcRows=panelInner.querySelectorAll('.sw-choral-row'),dstRows=clone.querySelectorAll('.sw-choral-row');
      for(var i=0;i<srcRows.length&&i<dstRows.length;i++){
        if(srcRows[i]._choralMeta)dstRows[i]._choralMeta=srcRows[i]._choralMeta;
        var sg=srcRows[i].querySelector('.choral-grid'),dg=dstRows[i].querySelector('.choral-grid');
        if(sg&&dg){
          if(sg._choralNaturalCols)dg._choralNaturalCols=sg._choralNaturalCols;
          if(sg._choralStretchCols)dg._choralStretchCols=sg._choralStretchCols;
          if(sg._choralEvenCols)dg._choralEvenCols=sg._choralEvenCols;
        }
      }
    })();
    // CECP-A4-PAGE: 屏幕上为填满 A4 撑开的行距(paddingBottom)不进导出图——导出仍按自然行距排
    clone.querySelectorAll('.sw-lline').forEach(function(l){l.style.paddingBottom='';});
    if(opt.tight){
      clone.style.display='inline-block';
      clone.style.width='max-content';
      clone.style.minWidth='0';
    }else{
      clone.style.width=Math.max(1,Math.ceil(rect.width))+'px';
    }
    clone.style.maxWidth='none';
    clone.style.margin='0';
    clone.style.transform='none';
    host.appendChild(clone);
    mount.appendChild(host);
    /* CECP-A4-PAGE v2: 屏幕上为填满纸宽做的「压紧+拉宽」不进导出图 ——
       压紧类的 CSS 挂在 .sw-page 下,克隆搬出纸外本来就失效;真正会跟过来的是
       justify 写在 .prev-seg 上的 inline margin 和段落标记被挪过的 left/top。
       这里把两者都退回「按最宽的自然行对齐 + 作者拖的原始 dx/dy」=
       v2 之前导出拿到的样子,导出自己的排版从这里起步。 */
    clone.classList.remove('sw-a4-tight');
    secLabelsReset(clone);
    resetFreeSectionLabels(clone);
    choralResetLayout(clone);
    justifyScoreRowsClear(clone);
    layoutStrictChordsAll(clone,{skipTight:YE_JUSTIFY_ROWS});
    var chExpW=choralMeasureNaturalMaxWidth(clone);
    if(YE_JUSTIFY_ROWS)justifyScoreRows(clone.querySelectorAll('.sw-lrow'),chExpW?{targetWidth:chExpW}:undefined);
    if(opt.tight){
      var tightW=Math.max(1,Math.ceil(clone.scrollWidth||rect.width||0));
      clone.style.width=tightW+'px';
    }
    choralLayoutExtras(clone);
    layoutFreeSectionLabels(clone);
    return {
      node:clone,
      cleanup:function(){ host.remove(); }
    };
  }

  function loadImageForExport(src,opts){
    return new Promise(function(resolve){
      if(!src){ resolve(null); return; }
      var img=new Image();
      img.crossOrigin='anonymous';
      img.onload=function(){
        var ok=function(){ resolve(img); };
        if(typeof img.decode==='function') img.decode().then(ok,ok);
        else ok();
      };
      img.onerror=function(){
        var fetchCors=(/^https?:/i.test(src)&&typeof fetch==='function')
          ?fetch(src,{mode:'cors',cache:'reload'}).then(function(r){
            if(!r.ok) throw new Error('http '+r.status);
            return r.blob();
          }).then(blobToImage)
          :Promise.reject(new Error('no fetch'));
        fetchCors.then(resolve).catch(function(){
          if(opts&&opts.allowTaint){
            var fallback=new Image();
            fallback.onload=function(){ resolve(fallback); };
            fallback.onerror=function(){ resolve(null); };
            fallback.src=src;
          }else{
            resolve(null);
          }
        });
      };
      img.src=src;
    });
  }
  async function loadLogoForExport(){
    for(var i=0;i<YM_LOGO_FALLBACK_SRCS.length;i++){
      var img=await loadImageForExport(YM_LOGO_FALLBACK_SRCS[i]);
      if(img&&img.naturalWidth>0) return img;
    }
    return null;
  }

  function songCreditLines(song){
    song=song||{};
    var lyricist=String(song.lyricist||'').trim(),composer=String(song.composer||'').trim();
    if(lyricist&&lyricist===composer)return ['词曲：'+lyricist];
    return [lyricist?'作词：'+lyricist:'',composer?'作曲：'+composer:''].filter(Boolean);
  }
  function exportTextLines(ctx,text,width){
    var lines=[],line='',str=String(text||'');
    for(var i=0;i<str.length;i++){
      var ch=str.charAt(i);
      if(ch==='\n'||ctx.measureText(line+ch).width>width){if(line)lines.push(line);line=(ch==='\n')?'':ch;}
      else line+=ch;
    }
    if(line)lines.push(line);
    return lines;
  }
  function computeA4HeaderMetrics(song,titleFallback,isOriginalImage,measureCtx,opts){
    return scorePageComputeHeaderMetrics(song,titleFallback,isOriginalImage,measureCtx,opts);
  }

  function blobToImage(blob){
    return new Promise(function(resolve,reject){
      var url=URL.createObjectURL(blob);
      var img=new Image();
      img.onload=function(){
        var finish=function(){ URL.revokeObjectURL(url); resolve(img); };
        if(typeof img.decode==='function') img.decode().then(finish,finish);
        else finish();
      };
      img.onerror=function(err){ URL.revokeObjectURL(url); reject(err); };
      img.src=url;
    });
  }

  function makeExportTextBlack(scope){
    if(!scope||!scope.querySelectorAll) return;
    if(!scope.querySelector('[data-export-symbol-fix="1"]')){
      var style=document.createElement('style');
      style.setAttribute('data-export-symbol-fix','1');
      style.textContent=[
        '.jp-slur,.jp-slur-open,.jp-slur-close,.jp-tuplet{padding-top:calc(var(--slur-pad,12px) + 10px)!important;overflow:visible!important;}',
        '.jp-slur::before{top:var(--jp-nav-arc-top,3px)!important;left:12%!important;right:12%!important;height:11px!important;border-top:2.4px solid #111!important;border-left:2.4px solid #111!important;border-right:2.4px solid #111!important;background:transparent!important;z-index:2!important;}',
        '.jp-slur-open::before{top:var(--jp-nav-arc-top,3px)!important;left:12%!important;right:-4px!important;height:11px!important;border-top:2.4px solid #111!important;border-left:2.4px solid #111!important;background:transparent!important;z-index:2!important;}',
        '.jp-slur-close::before{top:var(--jp-nav-arc-top,3px)!important;left:-4px!important;right:12%!important;height:11px!important;border-top:2.4px solid #111!important;border-right:2.4px solid #111!important;background:transparent!important;z-index:2!important;}',
        '.jp-tie::before{height:11px!important;border-top:2.4px solid #111!important;border-left:2.4px solid #111!important;border-right:2.4px solid #111!important;background:transparent!important;z-index:2!important;}',
        '.jp-tuplet-br{top:var(--jp-nav-arc-top,3px)!important;left:12%!important;right:12%!important;height:11px!important;border-top:2.4px solid #111!important;border-left:2.4px solid #111!important;border-right:2.4px solid #111!important;border-radius:50% 50% 0 0/100% 100% 0 0!important;background:transparent!important;z-index:2!important;}',
        '.jp-tuplet-num{top:-3px!important;font-size:10px!important;font-weight:600!important;line-height:1!important;padding:0 5px!important;background:#fff!important;color:#111!important;-webkit-text-fill-color:#111!important;z-index:4!important;}'
      ].join('\n');
      scope.insertBefore(style,scope.firstChild);
    }
    var nodes=[scope].concat(Array.prototype.slice.call(scope.querySelectorAll('*')));
    nodes.forEach(function(n){
      if(!n.style) return;
      if(n.closest&&n.closest('.sec-label')) return;   // 段落标记保留自己的配色（否则边框被刷成黑色）
      n.style.setProperty('color','#111','important');
      n.style.setProperty('-webkit-text-fill-color','#111','important');
      n.style.setProperty('border-color','#111','important');
      n.style.setProperty('text-shadow','none','important');
    });
    Array.prototype.forEach.call(scope.querySelectorAll('.jp-u1-line,.jp-u2-line,.jp-u3-line,.jp-dash-line'),function(n){
      n.style.setProperty('background','#111','important');
    });
  }

  /* 导出专用：和弦芯片固定用「浅色主题」配色（内联 !important），不受当前明暗主题影响。
     必须在 makeExportTextBlack 之后调用——它会把所有元素刷成黑字，这里再把和弦改回来。 */
  function exportForceLightChordChips(scope){
    if(!scope||!scope.querySelectorAll)return;
    var chips=scope.querySelectorAll('.chord-chip');
    for(var i=0;i<chips.length;i++){
      var el=chips[i],cls=String(el.className||''),pc=-1;
      var parts=cls.split(/\s+/);
      for(var j=0;j<parts.length;j++){
        if(parts[j].indexOf('chord-pc')===0){pc=parseInt(parts[j].slice(8),10);break;}
      }
      if(!(pc>=0&&pc<=11))continue;
      var h=(pc*30+210)%360;
      el.style.setProperty('background','hsl('+h+',34%,94%)','important');
      el.style.setProperty('outline-color','hsl('+h+',38%,74%)','important');
      el.style.setProperty('color','hsl('+h+',90%,20%)','important');
      el.style.setProperty('-webkit-text-fill-color','hsl('+h+',90%,20%)','important');
    }
  }

  /* 导出专用：多段歌词与房子线按第 1/2/3/4 遍固定浅色纸配色（必须在 makeExportTextBlack 之后调用，并在布局重算后保持）。 */
  function exportForceLightLyricColors(scope){
    if(!scope||!scope.querySelectorAll)return;
    function setImp(el,color){
      el.style.setProperty('color',color,'important');
      el.style.setProperty('-webkit-text-fill-color',color,'important');
    }
    function verseInk(n){
      if(n===1)return '#111';
      if(n===2)return '#123577';
      if(n===3)return '#0c442d';
      if(n===4)return '#4e1d68';
      return n>=5?('hsl('+((25+(n-5)*53)%360)+',65%,29%)'):'';
    }
    Array.prototype.forEach.call(scope.querySelectorAll('.p-lyric2'),function(el){setImp(el,'#123577');});
    Array.prototype.forEach.call(scope.querySelectorAll('.p-lyric3'),function(el){setImp(el,'#0c442d');});
    Array.prototype.forEach.call(scope.querySelectorAll('.p-lyric4'),function(el){setImp(el,'#4e1d68');});
    Array.prototype.forEach.call(scope.querySelectorAll('.p-lyric-extra'),function(el){
      var raw=parseFloat(el.style.getPropertyValue('--lyric-hue'));
      var hue=isFinite(raw)?raw:25;
      setImp(el,'hsl('+hue+',65%,29%)');
    });
    Array.prototype.forEach.call(scope.querySelectorAll('.prev-volta[data-verse]:not([data-volta-multi="1"]),.jp-volta[data-verse]:not([data-volta-multi="1"])'),function(house){
      var ink=verseInk(parseInt(house.dataset.verse,10));
      if(!ink)return;
      house.style.setProperty('--volta-ink',ink);
      Array.prototype.forEach.call(house.querySelectorAll('.p-lyric:not(.p-lyric2):not(.p-lyric3):not(.p-lyric4):not(.p-lyric-extra)'),function(el){setImp(el,ink);});
    });
  }


  function composeA4SongImage(scoreBlob,opt){
    opt=opt||{};
    return Promise.all([blobToImage(scoreBlob),loadLogoForExport()]).then(function(items){
      var scoreImg=items[0], logoImg=items[1];
      var W=2000,H=2828;
      var canvas=document.createElement('canvas');
      canvas.width=W; canvas.height=H;
      var ctx=canvas.getContext('2d');
      if(!ctx) throw new Error('canvas unavailable');
      ctx.fillStyle='#fff';
      ctx.fillRect(0,0,W,H);

      var song=opt.song||{};
      var title=song.title||opt.title||'';
      var subtitle=[song.artist,song.sub].filter(Boolean).join('  ');
      var leftLines=[song.bpm?'♪ = '+song.bpm:'','1= '+(opt.key||song.origKey||'C')+'  '+(song.timeSign||'4/4')].filter(Boolean);

      ctx.fillStyle='#111';
      ctx.textBaseline='top';
      ctx.font='600 24px "DM Mono","Space Mono",monospace';
      leftLines.forEach(function(line,i){ ctx.fillText(line,260,130+i*34); });
      ctx.textAlign='center';
      ctx.font='900 38px "Noto Serif SC","Songti SC","PingFang SC",serif';
      ctx.fillText(title,W/2,128);
      if(subtitle){
        ctx.font='500 22px "Noto Serif SC","Songti SC","PingFang SC",serif';
        ctx.fillText(subtitle,W/2,182);
      }
      ctx.textAlign='left';

      var area={x:150,y:250,w:1700,h:2460};
      var scale=Math.min(area.w/scoreImg.width,area.h/scoreImg.height);
      var drawW=scoreImg.width*scale;
      var drawH=scoreImg.height*scale;
      var drawX=area.x+(area.w-drawW)/2;
      var drawY=area.y;
      ctx.drawImage(scoreImg,drawX,drawY,drawW,drawH);

      if(logoImg){
        var logoW=1180;
        var logoH=logoW*(logoImg.naturalHeight||logoImg.height)/(logoImg.naturalWidth||logoImg.width);
        ctx.save();
        ctx.globalAlpha=0.045;
        ctx.drawImage(logoImg,(W-logoW)/2,(H-logoH)/2,logoW,logoH);
        ctx.restore();
      }
      return canvasToPngBlob(canvas);
    });
  }

  function normalizeExportNotation(scope){
    if(!scope||!scope.querySelectorAll) return;
    var wraps=scope.querySelectorAll('.jp-lines-wrap');
    Array.prototype.forEach.call(wraps,function(wrap){
      wrap.style.position='relative';
      wrap.style.paddingBottom='12px';
      wrap.style.overflow='visible';

      var row=wrap.querySelector('.jp-num-row');
      if(!row) return;
      var cs=getComputedStyle(row);
      var hadBorder=(parseFloat(cs.borderBottomWidth||'0')>0)&&(cs.borderBottomStyle!=='none');
      row.style.borderBottom='none';
      row.style.paddingBottom='0';
      row.style.minHeight='1.15em';
      row.style.display='inline-flex';
      row.style.alignItems='center';
      row.style.justifyContent='center';

      if(hadBorder && !wrap.querySelector('.jp-u1-line')){
        var ul=document.createElement('span');
        ul.className='jp-u1-line';
        wrap.appendChild(ul);
      }

      var lines=wrap.querySelectorAll('.jp-u1-line,.jp-u2-line,.jp-u3-line');
      Array.prototype.forEach.call(lines,function(line){
        line.style.display='block';
        line.style.position='absolute';
        line.style.left='0';
        line.style.right='0';
        line.style.bottom=line.classList.contains('jp-u3-line')?'-4px':(line.classList.contains('jp-u2-line')?'0':'4px');
        line.style.height='1.5px';
        line.style.background='currentColor';
        line.style.margin='0';
        line.style.pointerEvents='none';
      });
    });

    var nums=scope.querySelectorAll('.jp-num');
    Array.prototype.forEach.call(nums,function(num){
      num.style.lineHeight='1';
      num.style.display='inline-block';
      num.style.verticalAlign='baseline';
      num.style.height='1em';
      num.style.position='relative';
      num.style.top='-0.12em';
    });
    Array.prototype.forEach.call(scope.querySelectorAll('.jp-plain-bot,.jp-bar-bot'),function(b){
      b.style.height='22px';
    });
    var dashes=scope.querySelectorAll('.jp-plain-sym.is-dash');
    Array.prototype.forEach.call(dashes,function(d){
      d.style.position='relative';
      d.style.top='-0.12em';
      d.style.height='1em';
      d.style.display='inline-flex';
      d.style.alignItems='center';
      d.style.justifyContent='center';
      d.style.lineHeight='1';
      d.style.fontSize='19px';
      d.style.transform='none';
      d.style.overflow='visible';
      var dashLine=d.querySelector('.jp-dash-line');
      if(!dashLine){
        dashLine=document.createElement('span');
        dashLine.className='jp-dash-line';
        d.textContent='';
        d.appendChild(dashLine);
      }
      styleJpDashLineEl(dashLine);
    });
    var augs=scope.querySelectorAll('.jp-aug');
    Array.prototype.forEach.call(augs,function(a){
      styleJpAugEl(a);
      a.style.display='block';
    });
    /* 导出时 .jp-lines-wrap 的 padding-bottom 由 4px 变 12px、下划线由 bottom:3/0 变 4/0，
       低音点要跟着重算，否则导出图里点会比屏幕上低 5px */
    var dotBots=scope.querySelectorAll('.jp-dot-bot');
    Array.prototype.forEach.call(dotBots,function(b){
      var wrap=b.parentElement;
      if(!wrap||!wrap.classList.contains('jp-wrap'))return;
      if(wrap.parentElement&&/jp-dual-(top|bot)/.test(wrap.parentElement.className||''))return;
      b.style.position='relative';
      b.style.top=wrap.querySelector('.jp-u3-line')?'6px':(wrap.querySelector('.jp-u2-line')?'2px':(wrap.querySelector('.jp-u1-line')?'-2px':'-15.5px'));
    });
    var accs=scope.querySelectorAll('.jp-acc');
    Array.prototype.forEach.call(accs,function(a){
      styleJpAccEl(a);
      a.style.display='inline-block';
    });
  }

  function waitPaint2(){
    return new Promise(function(resolve){
      requestAnimationFrame(function(){requestAnimationFrame(resolve);});
    });
  }

  function exportTransposePanel(panelInner,opt){
    opt=opt||{};
    if(!panelInner) return Promise.reject(new Error('panel missing'));
    var bg=resolveExportBackground(panelInner,opt.bgColor);
    var waitFonts=(document.fonts&&document.fonts.ready)?document.fonts.ready:Promise.resolve();
    return waitFonts
      .then(function(){
        var snap=buildExportClone(panelInner,{tight:!!opt.tight});
        if(opt.hideTransposeOptions){
          var keyZone=snap.node.querySelector('.sw-ks');
          if(keyZone) keyZone.remove();
        }
        normalizeExportNotation(snap.node);
        if(opt.a4) makeExportTextBlack(snap.node);
      exportForceLightChordChips(snap.node);
        if(opt.a4) exportForceLightLyricColors(snap.node);
        lyricHlPrepareExport(snap.node);
        layoutFreeSectionLabels(snap.node);
        if(opt.a4) snap.node.style.setProperty('background','#ffffff','important');
        return waitPaint2()
          .then(function(){ return nodeToPngBlobRobust(snap.node,bg); })
          .then(function(blob){ return opt.a4 ? composeA4SongImage(blob,opt) : blob; })
          .finally(function(){ snap.cleanup(); });
      })
      .then(function(blob){
        var base=safeFileName(opt.title||'transpose');
        var key=safeFileName(opt.key||'');
        var filename=base+(key?('_'+key):'')+'.png';
        saveBlobAs(blob,filename);
      });
  }


  /* ══════════ 单图导出：整首缩放进一张固定尺寸 PNG（纯白底） ══════════
     取代此前的「A4 分页多页 PDF」方案，核心规则：
     - 只输出一张 PNG，默认 A4 竖版基准（2000x2828，1:1.414）；
     - 不做「先截原尺寸长图再缩小贴上」（位图降采样会发虚），而是把
       目标缩放比例直接交给 html2canvas 的 scale 渲染参数，文字按
       最终尺寸矢量光栅化，缩小后依然清晰；
     - 最小可读字号下限：歌词在成图里的字高不低于 minLyricPx
       （24px，约合 A4 打印 9pt）。竖版压到下限仍放不下时，不再继续
       压小，而改用 A4 横版（2828x2000）+ 歌词区双栏排版，用宽度换
       高度；双栏断点由 CSS break-inside 控制，只落在整行之间；
       宽度上限即横版双栏，不再进一步拉宽；
     - 背景永远纯白 #ffffff，不跟随深浅主题；导出前把荧光笔标记
       内联为白底可辨的实色（lyricHlPrepareExport）。
     resolveExportBackground 不再参与本路径，仅保留给旧版
     exportTransposePanel 兜底（该路径调用方也固定传白底）。 */
  var EXPORT_FIT={
    portrait:{W:2000,H:2828},
    landscape:{W:2828,H:2000},
    headerH:250,bottomH:118,sideM:64,
    minLyricPx:24,maxScale:3.25,ss:1.5
  };
  /* 导出图纸张底色：纯白，与 musiclib 导出保持完全一致 */
  var EXPORT_PAPER_BG='#ffffff';
  function exportMeasureLyricFont(scope){
    var el=scope.querySelector('.p-lyric');
    if(!el)return 19;
    var fs=parseFloat(getComputedStyle(el).fontSize);
    return isFinite(fs)&&fs>0?fs:19;
  }
  function exportApplyTwoColumns(clone,baseW){
    var st=document.createElement('style');
    st.setAttribute('data-export-columns','1');
    st.textContent='.sw-lline{break-inside:avoid;-webkit-column-break-inside:avoid;page-break-inside:avoid;}.sw-lsec{break-inside:auto;}';
    clone.insertBefore(st,clone.firstChild);
    clone.style.columnCount='2';
    clone.style.columnGap='64px';
    clone.style.columnFill='balance';
    clone.style.width=Math.ceil(baseW*2+64)+'px';
  }
  function composeFittedSongImage(scoreBlob,opt,page){
    return Promise.all([blobToImage(scoreBlob),loadLogoForExport()]).then(function(items){
      var scoreImg=items[0],logoImg=items[1];
      var W=page.W,H=page.H;
      var canvas=document.createElement('canvas');
      canvas.width=W;canvas.height=H;
      var ctx=canvas.getContext('2d');
      if(!ctx)throw new Error('canvas unavailable');
      ctx.fillStyle=EXPORT_PAPER_BG;
      ctx.fillRect(0,0,W,H);
      var song=opt.song||{};
      var title=song.title||opt.title||'';
      var subtitle=[song.artist,song.sub].filter(Boolean).join('  ');
      var leftLines=[song.bpm?'♪ = '+song.bpm:'','1= '+(opt.key||song.origKey||'C')+'  '+(song.timeSign||'4/4')].filter(Boolean);
      var area={x:EXPORT_FIT.sideM,y:EXPORT_FIT.headerH,w:W-EXPORT_FIT.sideM*2,h:H-EXPORT_FIT.headerH-EXPORT_FIT.bottomH};
      var s=Math.min(area.w/scoreImg.width,area.h/scoreImg.height,1.001);
      var drawW=scoreImg.width*s,drawH=scoreImg.height*s;
      var drawX=area.x+(area.w-drawW)/2;
      var leftEdgeX=Math.max(EXPORT_FIT.sideM,Math.min(220,Math.round(drawX)));
      ctx.fillStyle='#111';
      ctx.textBaseline='top';
      ctx.font='600 24px "DM Mono","Space Mono",monospace';
      leftLines.forEach(function(line,i){ ctx.fillText(line,leftEdgeX,130+i*34); });
      ctx.textAlign='center';
      ctx.font='900 38px "Noto Serif SC","Songti SC","PingFang SC",serif';
      ctx.fillText(title,W/2,128);
      if(subtitle){
        ctx.font='500 22px "Noto Serif SC","Songti SC","PingFang SC",serif';
        ctx.fillText(subtitle,W/2,182);
      }
      ctx.textAlign='left';
      ctx.drawImage(scoreImg,drawX,area.y,drawW,drawH);
      if(logoImg){
        var logoW=1180;
        var logoH=logoW*(logoImg.naturalHeight||logoImg.height)/(logoImg.naturalWidth||logoImg.width);
        ctx.save();
        ctx.globalAlpha=0.045;
        ctx.drawImage(logoImg,(W-logoW)/2,(H-logoH)/2,logoW,logoH);
        ctx.restore();
      }
      return canvasToPngBlob(canvas);
    });
  }
  /* §4 导出锁 A4 · 12 调稳定：移调只给根音/斜杠低音多出一个升降号，后缀不变。
     给每个"根音/低音没有升降号"的和弦各预留一个升降号宽，使导出内容宽度在 12 个调下恒定，
     竖版/横版判断因此不随调变。只作用于导出克隆，屏幕渲染逐像素不变。复用 {sp} 的 spMeasureWidth 量宽。 */
  function reserveChordAccidentalWidth(scope){
    if(!scope)return;
    [].forEach.call(scope.querySelectorAll('.p-chord'),function(ch){
      var txt=(ch.textContent||'').replace(/ㅤ/g,'').trim();  // 去 {sp} 补位符再解析
      if(!txt)return;
      var parts=txt.split('/'),need=0,root=parts[0].trim();
      if(/^[A-G]/.test(root)&&!/^[A-G][#b♯♭]/.test(root))need++;       // 根音无升降号 → 预留 1
      if(parts.length>1){var bass=parts[1].trim();
        if(/^[A-G]/.test(bass)&&!/^[A-G][#b♯♭]/.test(bass))need++;}    // 有斜杠低音且无升降号 → 再预留 1
      if(!need)return;
      var w=spMeasureWidth(ch,'#');
      if(w>0){
        // 左右各留一半：总宽不变(12调稳定)，但和弦本体仍居中对齐音符（全加右边会把和弦挤向左）
        var half=(w*need/2).toFixed(2);
        var mkSp=function(){var x=document.createElement('span');x.setAttribute('aria-hidden','true');x.style.cssText='display:inline-block;width:'+half+'px;';return x;};
        ch.insertBefore(mkSp(),ch.firstChild);ch.appendChild(mkSp());
      }
    });
  }
  function drawExportEndingRails(canvas,page){
    var context=canvas.getContext('2d'),paper=page.getBoundingClientRect(),outputScale=canvas.width/paper.width;
    Array.prototype.forEach.call(page.querySelectorAll('.prev-volta,.jp-volta'),function(house){
      var box=house.getBoundingClientRect(),scale=scoreHeightScale(house)*outputScale;
      var rail=getComputedStyle(house,'::before'),label=getComputedStyle(house,'::after');
      var left=(box.left-paper.left)*outputScale+(parseFloat(rail.left)||0)*scale;
      var right=(box.right-paper.left)*outputScale-(parseFloat(rail.right)||0)*scale;
      var top=(box.top-paper.top)*outputScale+(parseFloat(rail.top)||0)*scale;
      var weight=(parseFloat(rail.borderTopWidth)||1.5)*scale,height=(parseFloat(rail.height)||10)*scale;
      var closed=house.classList.contains('closed')||house.classList.contains('v-close');
      context.save();context.setTransform(1,0,0,1,0,0);
      context.strokeStyle=rail.borderTopColor;context.lineWidth=weight;context.globalAlpha=Number(rail.opacity);
      context.beginPath();
      if(house.dataset.joined==='1')context.moveTo(left,top+weight/2);
      else{context.moveTo(left+weight/2,top+height);context.lineTo(left+weight/2,top+weight/2);}
      context.lineTo(right-(closed?weight/2:0),top+weight/2);
      if(closed)context.lineTo(right-weight/2,top+height);
      context.stroke();
      if(house.dataset.v){
        context.globalAlpha=Number(label.opacity);context.fillStyle=label.color;context.textBaseline='top';
        context.font=[label.fontStyle,label.fontWeight,(parseFloat(label.fontSize)||8)*scale+'px',label.fontFamily].join(' ');
        context.fillText(house.dataset.v,(box.left-paper.left)*outputScale+(parseFloat(label.left)||0)*scale,(box.top-paper.top)*outputScale+(parseFloat(label.top)||0)*scale);
      }
      context.restore();
    });
  }
  function waitFontsForExport(timeoutMs){
    timeoutMs=timeoutMs||4000;
    var fonts=document.fonts;
    if(!fonts) return Promise.resolve();
    var loads=[];
    if(typeof fonts.load==='function'){
      ['700 58px "Noto Serif SC"','500 30px "Noto Sans SC"','500 24px "Noto Sans SC"','400 24px "Noto Sans SC"','700 18px "Space Mono"','500 18px "Noto Serif SC"'].forEach(function(f){
        try{ loads.push(fonts.load(f).catch(function(){})); }catch(_){}
      });
    }
    var ready=Promise.all([Promise.resolve(fonts.ready).catch(function(){}),Promise.all(loads)]);
    return Promise.race([ready,new Promise(function(resolve){ setTimeout(resolve,timeoutMs); })]);
  }
  function ensureExportImgLoaded(img,timeoutMs){
    timeoutMs=timeoutMs||12000;
    if(!img) return Promise.reject(new Error('image missing'));
    try{ img.loading='eager'; }catch(_){}
    var done=function(){
      if(img.naturalWidth>0){
        return typeof img.decode==='function'?img.decode().catch(function(){}):Promise.resolve();
      }
      return Promise.reject(new Error('original score image unavailable'));
    };
    if(img.complete) return done();
    return new Promise(function(resolve,reject){
      var settled=false;
      var timer=0;
      function onLoad(){ finish(function(){ done().then(resolve,reject); }); }
      function onErr(){ finish(function(){ reject(new Error('original score image load failed')); }); }
      function finish(fn){
        if(settled)return;
        settled=true;
        clearTimeout(timer);
        img.removeEventListener('load',onLoad);
        img.removeEventListener('error',onErr);
        fn();
      }
      timer=setTimeout(function(){ finish(function(){
        if(img.complete&&img.naturalWidth>0) done().then(resolve,reject);
        else reject(new Error('original score image timeout'));
      }); },timeoutMs);
      img.addEventListener('load',onLoad,{once:true});
      img.addEventListener('error',onErr,{once:true});
    });
  }
  function isolateCloneForCapture(_document,clonedPage,rect,livePage){
    var resetProps=[
      ['position','static'],['inset','auto'],['top','auto'],['right','auto'],['bottom','auto'],['left','auto'],
      ['display','block'],['width','auto'],['min-width','0'],['max-width','none'],
      ['height','auto'],['min-height','0'],['max-height','none'],
      ['margin','0'],['padding','0'],['border','0'],['border-radius','0'],
      ['overflow','visible'],['overflow-x','visible'],['overflow-y','visible'],
      ['transform','none'],['translate','none'],['scale','none'],['rotate','none'],
      ['opacity','1'],['visibility','visible'],['transition','none'],['animation','none'],
      ['filter','none'],['backdrop-filter','none'],['-webkit-backdrop-filter','none'],
      ['box-shadow','none'],['contain','none'],['clip-path','none'],['mask','none']
    ];
    var child=clonedPage;
    var cur=clonedPage.parentElement;
    while(cur&&cur.nodeType===1){
      if(cur!==_document.documentElement){
        Array.prototype.forEach.call(cur.children,function(sib){
          if(sib!==child&&sib.style) sib.style.setProperty('display','none','important');
        });
      }
      if(cur.style){
        for(var pi=0;pi<resetProps.length;pi++) cur.style.setProperty(resetProps[pi][0],resetProps[pi][1],'important');
        try{ cur.scrollTop=0; cur.scrollLeft=0; }catch(_){}
      }
      child=cur;
      cur=cur.parentElement;
    }
    clonedPage.classList.remove('is-fitting');
    clonedPage.style.setProperty('position','relative','important');
    clonedPage.style.setProperty('inset','auto','important');
    clonedPage.style.setProperty('top','0','important');
    clonedPage.style.setProperty('left','0','important');
    clonedPage.style.setProperty('margin','0','important');
    clonedPage.style.setProperty('width',rect.width+'px','important');
    clonedPage.style.setProperty('height',rect.height+'px','important');
    clonedPage.style.setProperty('opacity','1','important');
    clonedPage.style.setProperty('visibility','visible','important');
    clonedPage.style.setProperty('transition','none','important');
    clonedPage.style.setProperty('animation','none','important');
    clonedPage.style.setProperty('transform','none','important');
    clonedPage.style.setProperty('border-color','transparent','important');
    clonedPage.style.setProperty('border-radius','0','important');
    clonedPage.style.setProperty('box-shadow','none','important');
    clonedPage.style.setProperty('outline','none','important');
    clonedPage.style.setProperty('background','#ffffff','important');
    Array.prototype.forEach.call(clonedPage.querySelectorAll('.sw-lb'),function(lb){
      lb.style.setProperty('opacity','1','important');
      lb.style.setProperty('visibility','visible','important');
      lb.style.setProperty('transition','none','important');
      lb.style.setProperty('animation','none','important');
    });
    if(_document&&_document.head){
      var h2cFix=_document.createElement('style');
      h2cFix.setAttribute('data-cecp-h2c-fix','1');
      h2cFix.textContent=H2C_FONT_METRICS_FIX_CSS+'.jp-fermata.has-svg::before,.jp-fermata.has-svg::after{display:none!important;content:none!important;}';
      _document.head.appendChild(h2cFix);
    }
    Array.prototype.forEach.call(clonedPage.querySelectorAll('.jp-dot-top>span,.jp-dot-bot>span'),function(el){
      el.textContent='';
    });
    var svgView=(clonedPage.ownerDocument&&clonedPage.ownerDocument.defaultView)||window;
    Array.prototype.forEach.call(clonedPage.querySelectorAll('.jp-fermata-svg'),function(svg){
      var col=(svgView&&svgView.getComputedStyle)?(svgView.getComputedStyle(svg).color||'#1c1410'):'#1c1410';
      svg.style.color=col;
      if(svg.closest&&svg.closest('.sw-choral-row')){svg.setAttribute('width','16');svg.setAttribute('height','10');}
      Array.prototype.forEach.call(svg.querySelectorAll('[stroke="currentColor"]'),function(el){el.setAttribute('stroke',col);});
      Array.prototype.forEach.call(svg.querySelectorAll('[fill="currentColor"]'),function(el){el.setAttribute('fill',col);});
    });
    Array.prototype.forEach.call(clonedPage.querySelectorAll('.p-punct'),function(pun){
      if(!pun.querySelector('[data-hl]')){
        pun.textContent=pun.textContent;
        return;
      }
      var doc=pun.ownerDocument||_document;
      var frag=doc.createDocumentFragment();
      var curVal=null,curSpan=null,curTxt=null;
      function flushAll(){
        if(curSpan){frag.appendChild(curSpan);curSpan=null;curVal=null;}
        if(curTxt!==null){frag.appendChild(doc.createTextNode(curTxt));curTxt=null;}
      }
      Array.prototype.forEach.call(pun.childNodes,function(node){
        if(node.nodeType===1&&node.matches&&node.matches('.lyric-hl-ch')){
          var hl=node.getAttribute('data-hl');
          var tx=node.textContent||'';
          if(hl!==null){
            if(curTxt!==null){frag.appendChild(doc.createTextNode(curTxt));curTxt=null;}
            if(curSpan&&hl===curVal){
              curSpan.textContent+=tx;
              if(node.classList.contains('hl-edge-r'))curSpan.classList.add('hl-edge-r');
            }else{
              if(curSpan)frag.appendChild(curSpan);
              curVal=hl;
              curSpan=node.cloneNode(false);
              curSpan.textContent=tx;
            }
          }else{
            if(curSpan){frag.appendChild(curSpan);curSpan=null;curVal=null;}
            curTxt=(curTxt||'')+tx;
          }
        }else if(node.nodeType===3){
          if(curSpan){frag.appendChild(curSpan);curSpan=null;curVal=null;}
          curTxt=(curTxt||'')+(node.nodeValue||'');
        }else{
          flushAll();
          frag.appendChild(node.cloneNode(true));
        }
      });
      flushAll();
      pun.replaceChildren(frag);
    });
    if(livePage){
      var liveInks=livePage.querySelectorAll('.cecp-ink-layer');
      var clonedInks=clonedPage.querySelectorAll('.cecp-ink-layer');
      for(var i=0;i<liveInks.length&&i<clonedInks.length;i++){
        var lc=liveInks[i],cc=clonedInks[i];
        if(!lc||!cc||!lc.width||!lc.height) continue;
        try{
          cc.width=lc.width;cc.height=lc.height;
          cc.style.display='';
          var cctx=cc.getContext('2d');
          if(cctx) cctx.drawImage(lc,0,0);
        }catch(_){}
      }
    }
  }
  function hasInkInBox(data,w,h,x0,y0,x1,y1){
    var lx=Math.max(0,Math.floor(x0)),ly=Math.max(0,Math.floor(y0));
    var rx=Math.min(w,Math.ceil(x1)),by=Math.min(h,Math.ceil(y1));
    for(var y=ly;y<by;y++){
      for(var x=lx,off=(y*w+lx)*4;x<rx;x++,off+=4){
        if(data[off+3]>0&&Math.min(data[off],data[off+1],data[off+2])<245) return true;
      }
    }
    return false;
  }
  function verifyExportCanvasCompleteness(canvas,page,rect,isOriginalImage){
    var ctx=canvas&&canvas.getContext&&canvas.getContext('2d');
    if(!ctx||canvas.width<=0||canvas.height<=0) return {ok:false,reason:'invalid-canvas'};
    if(isOriginalImage) return {ok:true};
    var data=ctx.getImageData(0,0,canvas.width,canvas.height).data;
    var scaleX=canvas.width/rect.width,scaleY=canvas.height/rect.height;
    var targets=[];
    if(page.classList.contains('ml-staff-page')){
      var staffs=Array.prototype.slice.call(page.querySelectorAll('.ml-staff-canvas svg .abcjs-staff'));
      var fallbacks=staffs.length?staffs:Array.prototype.slice.call(page.querySelectorAll('.ml-staff-canvas svg'));
      targets=fallbacks.map(function(el){return el.getBoundingClientRect();}).filter(function(b){return b.width>2&&b.height>2;});
    }else{
      targets=Array.prototype.filter.call(page.querySelectorAll('.sw-lrow'),function(row){
        var b=row.getBoundingClientRect();
        if(b.width<=2||b.height<=2) return false;
        return Array.prototype.some.call(row.querySelectorAll('.jp-num,.jp-plain-sym,.p-lyric,.p-chord:not(.empty),.ch-chord-cell,.ch-lyric-cell,.sec-label'),function(el){
          return /\S/.test(String(el.textContent||'').replace(/[\u00a0\u3164]/g,''));
        });
      }).map(function(row){return row.getBoundingClientRect();});
    }
    if(!targets.length){
      return hasInkInBox(data,canvas.width,canvas.height,0,0,canvas.width,canvas.height)
        ?{ok:true}:{ok:false,reason:'blank-page'};
    }
    var missing=0;
    for(var ti=0;ti<targets.length;ti++){
      var box=targets[ti];
      var x0=(box.left-rect.left)*scaleX-4,y0=(box.top-rect.top)*scaleY-4;
      var x1=(box.right-rect.left)*scaleX+4,y1=(box.bottom-rect.top)*scaleY+4;
      if(!hasInkInBox(data,canvas.width,canvas.height,x0,y0,x1,y1)) missing++;
    }
    if(missing>0) return {ok:false,reason:'missing-rows',missing:missing,total:targets.length};
    return {ok:true};
  }
  function exportJianpuImageLayout(canvas,page,rect,cropTop,cropHeight,area){
    var scale=canvas.width/rect.width;
    var top=Math.max(0,Math.floor(cropTop));
    var height=Math.min(canvas.height-top,Math.ceil(cropHeight));
    var pixels=canvas.getContext('2d').getImageData(0,top,canvas.width,height).data;
    var occupied=new Uint8Array(height);
    var left=canvas.width,right=-1,first=height,last=-1;
    for(var y=0;y<height;y++){
      for(var x=0,offset=y*canvas.width*4;x<canvas.width;x++,offset+=4){
        if(pixels[offset+3]>0&&Math.min(pixels[offset],pixels[offset+1],pixels[offset+2])<255){
          occupied[y]=1;left=Math.min(left,x);right=Math.max(right,x);
          first=Math.min(first,y);last=y;
        }
      }
    }
    if(right<left)return null;
    left=Math.max(0,left-6);right=Math.min(canvas.width,right+7);
    first=Math.max(0,first-6);last=Math.min(height,last+7);
    var width=right-left,naturalHeight=last-first;
    var widthFit=Math.min(area.width/width,area.maxScale||Infinity);
    var rows=Array.prototype.map.call(page.querySelectorAll('.sw-lrow'),function(row){return row.getBoundingClientRect();})
      .filter(function(box){return box.width>0&&box.height>0;}).sort(function(a,b){return a.top-b.top;});
    var gaps=[];
    for(var i=1;i<rows.length;i++){
      var start=Math.max(first,Math.ceil((rows[i-1].bottom-rect.top)*scale-1e-6)-top);
      var end=Math.min(last,Math.floor((rows[i].top-rect.top)*scale+1e-6)-top);
      var run=start,bestStart=start,bestEnd=start;
      for(var y2=start;y2<=end;y2++){
        if(y2===end||occupied[y2]){
          if(y2-run>bestEnd-bestStart){bestStart=run;bestEnd=y2;}
          run=y2+1;
        }
      }
      var capacity=Math.max(0,bestEnd-bestStart-Math.ceil(36/widthFit));
      if(capacity>0)gaps.push({start:bestStart,end:bestEnd,capacity:capacity});
    }
    var totalCap=gaps.reduce(function(sum,gap){return sum+gap.capacity;},0);
    var needed=Math.max(0,naturalHeight-area.height/widthFit);
    var fraction=totalCap?Math.min(1,needed/totalCap):0;
    var strips=[],cursor=first,removed=0;
    for(var gi=0;gi<gaps.length;gi++){
      var gap=gaps[gi],cut=Math.floor(gap.capacity*fraction+1e-6);
      if(!cut)continue;
      var cutStart=gap.start+Math.floor((gap.end-gap.start-cut)/2);
      strips.push({top:top+cursor,height:cutStart-cursor});
      cursor=cutStart+cut;removed+=cut;
    }
    strips.push({top:top+cursor,height:last-cursor});
    var compactHeight=naturalHeight-removed;
    return {left:left,width:width,height:compactHeight,strips:strips,
      scale:Math.min(widthFit,area.height/compactHeight)};
  }
  async function exportRenderedScorePng(pages,opt){
    opt=opt||{};
    await waitFontsForExport();
    var loaded=await Promise.all([loadHtml2Canvas(),loadLogoForExport()]);
    var capture=loaded[0],logo=loaded[1];
    await waitPaint2();
    var keyPart=safeFileName(opt.key||'');
    var stem=safeFileName(opt.title||'score')+(keyPart?('_'+keyPart):'');
    for(var index=0;index<pages.length;index++){
      var page=pages[index],rect=page.getBoundingClientRect();
      if(rect.width<=0||rect.height<=0)throw new Error('rendered score is not visible');
      var isOriginalImage=page.classList.contains('ml-score-image-page');
      var captured=null,canvas=null,lastErr=null;
      for(var attempt=0;attempt<3;attempt++){
        try{
          if(attempt>0){
            if(captured){try{captured.width=0;captured.height=0;}catch(_){}}
            if(typeof opt.onRetryPrepare==='function'){
              var nextPages=await opt.onRetryPrepare(index);
              if(Array.isArray(nextPages)&&nextPages[index])page=nextPages[index];
            }else{
              await waitFontsForExport(2500);
              await waitPaint2();
            }
            rect=page.getBoundingClientRect();
            if(rect.width<=0||rect.height<=0)throw new Error('rendered score is not visible');
          }
          var captureScale=attempt<2?2000/rect.width:Math.min(2000/rect.width,1400/rect.width);
          captured=await withHtml2CanvasHostFix(function(){
            return capture(page,{
            backgroundColor:'#ffffff',scale:captureScale,
            scrollX:0,scrollY:0,
            windowWidth:Math.max(window.innerWidth,Math.ceil(rect.width)+64),
            windowHeight:Math.max(window.innerHeight,Math.ceil(rect.height)+128),
            useCORS:true,logging:false,foreignObjectRendering:false,
            onclone:function(_document,clonedPage){
              var darkStage=clonedPage.closest('.we-score-stage.is-dark-score');
              if(darkStage)darkStage.classList.remove('is-dark-score');
              var clonedPanel=clonedPage.closest('.sw-panel');
              if(clonedPanel)clonedPanel.classList.remove('we-fitting');
              isolateCloneForCapture(_document,clonedPage,rect,page);
              var titleMatch=((opt.song&&opt.song.title)||opt.title||'').trim();
              Array.prototype.forEach.call(clonedPage.querySelectorAll('.sw-lsec-name'),function(label){
                if(label.textContent.trim()===titleMatch)label.style.visibility='hidden';
              });
              Array.prototype.forEach.call(clonedPage.querySelectorAll('.prev-seg'),function(column){
                column.style.setProperty('width',_document.defaultView.getComputedStyle(column).width,'important');
                column.style.setProperty('flex-shrink','0','important');
              });
              var style=_document.createElement('style');
              style.textContent='.prev-volta::before,.prev-volta::after,.jp-volta::before,.jp-volta::after{display:none!important;}'+
                '.sw-page .p-lyric{font-weight:500!important;text-shadow:none!important;-webkit-text-stroke:0!important;}'+
                '.sw-page .p-lyric.bold{font-weight:600!important;}';
              _document.head.appendChild(style);
            },
            ignoreElements:function(element){
              return (element.matches&&element.matches('.sw-page-bar,.sw-page-head,.sw-page-foot,.sw-page-wm,.ml-staff-page-head,.ml-staff-page-foot,.ml-staff-page-wm'))||
                (page.classList.contains('ml-staff-page')&&!!element.closest('.ml-staff-canvas'))||
                (element.matches&&element.matches('.ml-score-image-actions,.ml-score-image-error'))||
                (element.tagName==='FIGCAPTION'&&page.classList.contains('ml-score-image-page'));
            }
            });
          });
          canvas=captured;
          rect=page.getBoundingClientRect();
          var ctx=canvas.getContext('2d');
          if(!ctx)throw new Error('canvas unavailable');
          drawExportEndingRails(canvas,page);
          if(page.classList.contains('ml-staff-page')){
            var scale=canvas.width/rect.width;
            var svgItems=Array.prototype.map.call(page.querySelectorAll('.ml-staff-canvas svg'),function(svg){
              var box=svg.getBoundingClientRect(),copy=svg.cloneNode(true),ink=getComputedStyle(svg);
              copy.setAttribute('xmlns','http://www.w3.org/2000/svg');
              copy.setAttribute('width',String(box.width*scale));copy.setAttribute('height',String(box.height*scale));
              copy.style.cssText='width:'+box.width*scale+'px;height:'+box.height*scale+'px;color:'+ink.color+';fill:'+ink.fill+';';
              var texts=copy.querySelectorAll('text');
              svg.querySelectorAll('text').forEach(function(text,ti){
                var style=getComputedStyle(text);
                ['font-family','font-size','font-weight','font-style','fill','stroke'].forEach(function(name){
                  texts[ti].style.setProperty(name,style.getPropertyValue(name));
                });
                if(text.matches('.abcjs-lyric')||text.closest('[data-name="lyric"]')){
                  texts[ti].style.setProperty('font-weight','400');
                  texts[ti].style.setProperty('stroke','none');
                }
                if(text.matches('.abcjs-title,[data-name="title"]'))texts[ti].style.setProperty('font-size',parseFloat(style.fontSize)*1.12+'px');
              });
              copy.querySelectorAll('.abcjs-title,.abcjs-subtitle,.abcjs-composer,.abcjs-tempo,[data-name="title"],[data-name="subtitle"],[data-name="composer"],[data-name="tempo"]').forEach(function(t){t.remove();});
              return{blob:new Blob([new XMLSerializer().serializeToString(copy)],{type:'image/svg+xml;charset=utf-8'}),dx:box.left-rect.left,dy:box.top-rect.top,w:box.width,h:box.height};
            });
            for(var si=0;si<svgItems.length;si++){
              var item=svgItems[si];
              var image=await blobToImage(item.blob);
              ctx.save();ctx.setTransform(1,0,0,1,0,0);
              ctx.drawImage(image,item.dx*scale,item.dy*scale,item.w*scale,item.h*scale);
              ctx.restore();
            }
            rect=page.getBoundingClientRect();
          }
          var check=verifyExportCanvasCompleteness(canvas,page,rect,isOriginalImage);
          if(check.ok){lastErr=null;break;}
          lastErr=new Error('score export incomplete: '+check.reason+(check.missing?(' ('+check.missing+'/'+check.total+')'):''));
        }catch(attemptErr){
          lastErr=attemptErr;
        }
      }
      if(lastErr||!canvas)throw lastErr||new Error('score export failed');
      var song=opt.song||{};
      var output=document.createElement('canvas');output.width=canvas.width;output.height=canvas.height;
      var targetW=2000,targetH=Math.round(targetW*297/210);
      if(output.width!==targetW||isOriginalImage||Math.abs(output.height-targetH)<=8){
        output.width=targetW;output.height=targetH;
      }
      var outputCtx=output.getContext('2d');
      if(!outputCtx)throw new Error('canvas unavailable');
      var pageTotal=Math.max(1,opt.totalPages||pages.length);
      var pageIdx=opt.pageIndex!=null?opt.pageIndex:index;
      var metrics=computeA4HeaderMetrics(song,opt.title,isOriginalImage,outputCtx,{pageIndex:pageIdx,totalPages:pageTotal});
      var center=metrics.center,authors=metrics.authors,sideGap=metrics.sideGap,metadataY=metrics.metadataY,headerHeight=metrics.headerHeight,footerHeight=metrics.footerHeight,isCompactHead=metrics.compact,pageLabel=metrics.pageLabel;
      outputCtx.fillStyle='#ffffff';outputCtx.fillRect(0,0,output.width,output.height);
      var cropTop=0,cropHeight=canvas.height;
      rect=page.getBoundingClientRect();
      var notation=page.querySelector('.sw-lb');
      if(notation){
        var box2=notation.getBoundingClientRect(),scale2=canvas.width/rect.width;
        var freeBoxes=Array.prototype.map.call(notation.querySelectorAll('.sec-label-free'),function(n){return n.getBoundingClientRect();}).filter(function(b){return b.width>0&&b.height>0;});
        var boxTop=freeBoxes.length?Math.min.apply(Math,[box2.top].concat(freeBoxes.map(function(b){return b.top;}))):box2.top;
        var boxBot=freeBoxes.length?Math.max.apply(Math,[box2.bottom].concat(freeBoxes.map(function(b){return b.bottom;}))):box2.bottom;
        cropTop=Math.max(0,Math.floor((boxTop-rect.top)*scale2)-24);
        var cropBot=Math.min(canvas.height,Math.ceil((boxBot-rect.top)*scale2)+24);
        cropHeight=Math.max(1,cropBot-cropTop);
      }
      if(isOriginalImage){
        var origEl=page.querySelector('img');
        await ensureExportImgLoaded(origEl);
        var original=await loadImageForExport(origEl.currentSrc||origEl.src);
        if(!original||!(original.naturalWidth>0))throw new Error('original score image unavailable');
        var clean=document.createElement('canvas');clean.width=output.width;clean.height=Math.round(output.width*original.naturalHeight/original.naturalWidth);
        var cleanCtx=clean.getContext('2d');
        cleanCtx.fillStyle='#ffffff';cleanCtx.fillRect(0,0,clean.width,clean.height);
        cleanCtx.drawImage(original,0,0,clean.width,clean.height);
        if(captured&&captured!==clean){try{captured.width=0;captured.height=0;}catch(_){}}
        canvas=clean;cropHeight=clean.height;
        rect=page.getBoundingClientRect();
      }
      if(page.classList.contains('ml-staff-page')){
        var bounds=[];
        page.querySelectorAll('.ml-staff-canvas svg path,.ml-staff-canvas svg text,.ml-staff-canvas svg line').forEach(function(ink){
          if(ink.closest('defs,.abcjs-title,.abcjs-subtitle,.abcjs-composer,.abcjs-tempo,[data-name="title"],[data-name="subtitle"],[data-name="composer"],[data-name="tempo"]'))return;
          var b=ink.getBoundingClientRect(),st=getComputedStyle(ink);
          if(b.width>0&&b.height>0&&st.display!=='none'&&st.visibility!=='hidden')bounds.push(b);
        });
        if(bounds.length){
          var scale3=canvas.width/rect.width;
          cropTop=Math.max(0,Math.floor((Math.min.apply(Math,bounds.map(function(b){return b.top;}))-rect.top)*scale3)-24);
          var bottom=Math.min(canvas.height,Math.ceil((Math.max.apply(Math,bounds.map(function(b){return b.bottom;}))-rect.top)*scale3)+24);
          cropHeight=bottom-cropTop;
        }
      }
      var availH=output.height-headerHeight-footerHeight;
      var isShortSong=!!(notation&&page.dataset.scoreMode==='short');
      var sideMargin=64;
      var baseFit=Math.min(availH/cropHeight,(output.width-80)/canvas.width);
      var scoreArea={width:output.width-sideMargin*2,height:availH,maxScale:isShortSong?(1.08*(output.width/canvas.width)):baseFit*1.6};
      var candidate=notation?exportJianpuImageLayout(canvas,page,rect,cropTop,cropHeight,scoreArea):null;
      var compact=candidate&&(candidate.scale>baseFit*1.005)?candidate:null;
      var useCrop=compact||(isShortSong&&candidate);
      var fit=useCrop?useCrop.scale:baseFit;
      var sourceLeft=useCrop?useCrop.left:0,sourceWidth=useCrop?useCrop.width:canvas.width;
      var scoreX=(output.width-sourceWidth*fit)/2;
      if(useCrop){
        var maxStartY=Math.max(headerHeight,output.height-footerHeight-useCrop.height*fit);
        var drawY=isShortSong?Math.min(maxStartY,Math.max(headerHeight,useCrop.strips[0].top)):headerHeight;
        for(var sti=0;sti<useCrop.strips.length;sti++){
          var strip=useCrop.strips[sti];
          if(strip.height>0)outputCtx.drawImage(canvas,sourceLeft,strip.top,sourceWidth,strip.height,scoreX,drawY,sourceWidth*fit,strip.height*fit);
          drawY+=strip.height*fit;
        }
      }else{
        outputCtx.drawImage(canvas,0,cropTop,canvas.width,cropHeight,scoreX,headerHeight,canvas.width*fit,cropHeight*fit);
      }
      var edgeBoxes=Array.prototype.map.call(page.querySelectorAll(page.classList.contains('ml-staff-page')?'.abcjs-staff':'.sw-lrow'),function(node){return node.getBoundingClientRect();}).filter(function(b){return b.width>0;});
      var pageScale=canvas.width/rect.width;
      var leftEdge=useCrop?Math.min(220,Math.max(40,scoreX)):edgeBoxes.length?Math.min(220,Math.max(40,scoreX+(Math.min.apply(Math,edgeBoxes.map(function(b){return b.left;}))-rect.left)*pageScale*fit)):100;
      var rightEdge=useCrop?Math.max(output.width-220,Math.min(output.width-40,scoreX+sourceWidth*fit)):edgeBoxes.length?Math.max(output.width-220,Math.min(output.width-40,scoreX+(Math.max.apply(Math,edgeBoxes.map(function(b){return b.right;}))-rect.left)*pageScale*fit)):output.width-100;
      if(canvas!==output){try{canvas.width=0;canvas.height=0;}catch(_){}}
      if(captured&&captured!==canvas){try{captured.width=0;captured.height=0;}catch(_){}}
      var metadata=['1='+(opt.key||song.origKey||'C'),song.timeSign||''].filter(Boolean).join('   ');
      if(isCompactHead){
        outputCtx.fillStyle='#241C17';outputCtx.textAlign='left';outputCtx.textBaseline='middle';
        outputCtx.font='700 28px "Noto Serif SC","Songti SC",serif';
        outputCtx.fillText(metrics.title||opt.title||'',leftEdge,metadataY,1100);
        outputCtx.textAlign='right';
        outputCtx.font='500 24px "Noto Sans SC","PingFang SC",sans-serif';
        outputCtx.fillText([metadata,pageLabel].filter(Boolean).join('   ·   '),rightEdge,metadataY,650);
      }else{
        outputCtx.fillStyle='#241C17';outputCtx.textAlign='center';outputCtx.textBaseline='middle';
        center.forEach(function(line){outputCtx.font=line.font;outputCtx.fillText(line.text,output.width/2,line.y,output.width-240);});
        outputCtx.textAlign='left';
        outputCtx.font='500 24px "Noto Sans SC","PingFang SC",sans-serif';
        if(!isOriginalImage)outputCtx.fillText(metadata,leftEdge,metadataY,950);
        if(!isOriginalImage&&song.bpm)outputCtx.fillText('♩ = '+song.bpm,leftEdge,metadataY+sideGap,900);
        outputCtx.textAlign='right';outputCtx.font='500 24px "Noto Sans SC","PingFang SC",sans-serif';
        if(!isOriginalImage)authors.forEach(function(line,idx){outputCtx.fillText(line,rightEdge,metadataY+idx*sideGap,650);});
      }
      canvas=output;
      outputCtx.fillStyle='#51483f';outputCtx.textAlign='center';
      outputCtx.font='400 24px "Noto Sans SC","PingFang SC",sans-serif';
      outputCtx.fillText('YuEn 制谱｜依据原版音频及歌谱整理',canvas.width/2,canvas.height-78,canvas.width-200);
      outputCtx.font='400 22px "Noto Sans SC","PingFang SC",sans-serif';
      outputCtx.fillText('仅供非商业使用 · 请勿转载或翻印',canvas.width/2,canvas.height-44,canvas.width-200);
      if(pageLabel){
        outputCtx.textAlign='right';outputCtx.textBaseline='middle';
        outputCtx.font='500 24px "Noto Sans SC","PingFang SC",sans-serif';
        outputCtx.fillText(pageLabel,canvas.width-sideMargin,canvas.height-61,200);
      }
      if(logo){
        var ratio=logo.naturalHeight/logo.naturalWidth;
        var logoWidth=Math.min(canvas.width*.6,canvas.height*.4/ratio);
        var logoHeight=logoWidth*ratio;
        outputCtx.save();outputCtx.globalAlpha=.09;
        outputCtx.drawImage(logo,(canvas.width-logoWidth)/2,(canvas.height-logoHeight)/2,logoWidth,logoHeight);
        outputCtx.restore();
      }
      var suffix=pageTotal>1?'_'+(pageIdx+1):'';
      var pngBlob=await canvasToPngBlob(canvas);
      try{canvas.width=0;canvas.height=0;}catch(_){}
      saveBlobAs(pngBlob,stem+suffix+'.png');
      if(pages.length>1&&index<pages.length-1){
        await new Promise(function(resolve){setTimeout(resolve,180);});
      }
    }
  }
  function exportSongAsFittedPng(panelInner,opt){
    opt=opt||{};
    if(!panelInner)return Promise.reject(new Error('panel missing'));
    var waitFonts=(document.fonts&&document.fonts.ready)?document.fonts.ready:Promise.resolve();
    var keyPart=safeFileName(opt.key||'');
    var stem=safeFileName(opt.title||'transpose')+(keyPart?('_'+keyPart):'');
    return waitFonts.then(function(){
      var snap=buildExportClone(panelInner,{tight:!!opt.tight});
      if(opt.hideTransposeOptions){
        var keyZone=snap.node.querySelector('.sw-ks');
        if(keyZone) keyZone.remove();
      }
      normalizeExportNotation(snap.node);
      reserveChordAccidentalWidth(snap.node);   // §4：12 调导出宽度恒定
      makeExportTextBlack(snap.node);
      exportForceLightChordChips(snap.node);
      exportForceLightLyricColors(snap.node);
      lyricHlPrepareExport(snap.node);
      snap.node.style.setProperty('background',EXPORT_PAPER_BG,'important');
      return waitPaint2()
        .then(function(){
          // strict: 克隆里的梁/弧是屏幕坐标, 导出按 max-content 重新排版了, 得按新布局重排(非 strict 为 no-op)
          layoutStrictChordsAll(snap.node,{skipTight:YE_JUSTIFY_ROWS});
          snap.node.querySelectorAll('.sw-lrow').forEach(connectStrictBeams);
          layoutStrictArcsAll(snap.node);
          positionVoltaRails(snap.node);
          choralLayoutExtras(snap.node);
          exportForceLightLyricColors(snap.node);
          resolveStrictLabelCollisions(snap.node);
          layoutFreeSectionLabels(snap.node);
          var r1=snap.node.getBoundingClientRect();
          var cw=Math.max(1,r1.width),ch=Math.max(1,r1.height);
          var P=EXPORT_FIT.portrait;
          var targetW = P.W-EXPORT_FIT.sideM*2;
          var targetH = P.H-EXPORT_FIT.headerH-EXPORT_FIT.bottomH;
          var aspectRatio = cw / ch;
          var idealAspect = targetW / targetH;
          var stretched = false;
          console.log('[FittedExport] cw='+cw+' ch='+ch+' aspect='+aspectRatio.toFixed(3)+' ideal='+idealAspect.toFixed(3));
          if (aspectRatio < idealAspect) {
             console.log('[FittedExport] Song is too tall/narrow, stretching wide...');
             stretched = true;
             var expLabels = secLabelsSnapshot(snap.node);   // 拉宽会把音符挪走，段落标记得跟着走(同屏幕那套锚点)
             var st = document.createElement('style');
             st.textContent = '.sw-lline{margin-bottom:6px !important;} .sw-seg{margin-bottom:2px !important;}';
             snap.node.insertBefore(st, snap.node.firstChild);
             var stretchW = Math.min(ch * idealAspect * 0.98, cw * 1.6);
             console.log('[FittedExport] stretchW='+stretchW.toFixed(0)+' (natural cw='+cw+')');
             /* 关键：把 clone 容器宽度撑开，否则 flex 行会被旧宽度压缩 */
             snap.node.style.width = Math.ceil(stretchW) + 'px';
             if(YE_JUSTIFY_ROWS){
               choralResetLayout(snap.node);
               justifyScoreRowsClear(snap.node);
               layoutStrictChordsAll(snap.node,{skipTight:true});
               var chStretchW=Math.max(stretchW,choralMeasureNaturalMaxWidth(snap.node));
               justifyScoreRows(snap.node.querySelectorAll('.sw-lrow'), {targetWidth: chStretchW, ratio: 0.4});
             } else {
               layoutStrictChordsAll(snap.node);
             }
             snap.node.querySelectorAll('.sw-lrow').forEach(connectStrictBeams);
             layoutStrictArcsAll(snap.node);
             positionVoltaRails(snap.node);
             choralLayoutExtras(snap.node,{targetWidth:stretchW});
             exportForceLightLyricColors(snap.node);
             snap.node.querySelectorAll('[data-sl-pad]').forEach(function(el){el.style.paddingTop='';el.style.paddingBottom='';el.removeAttribute('data-sl-pad');});
             secLabelsRestore(expLabels);                    // 徽章放回原来那一拍
             layoutFreeSectionLabels(snap.node);
             r1=snap.node.getBoundingClientRect();
             cw=Math.max(1,r1.width);
             ch=Math.max(1,r1.height);
             console.log('[FittedExport] after stretch: cw='+cw+' ch='+ch+' newAspect='+(cw/ch).toFixed(3));
          }
          var lyricPx=exportMeasureLyricFont(snap.node);
          var sPort=Math.min(
            targetW/cw,
            targetH/ch,
            EXPORT_FIT.maxScale
          );
          /* 拉宽优化后，歌词仍然清晰可读，放宽 minLyricPx 门槛让竖版通过 */
          var effectiveMinLyric = stretched ? Math.min(EXPORT_FIT.minLyricPx, 16) : EXPORT_FIT.minLyricPx;
          console.log('[FittedExport] sPort='+sPort.toFixed(3)+' lyricPx='+lyricPx+' rendered='+(sPort*lyricPx).toFixed(1)+' min='+effectiveMinLyric);
          if(sPort*lyricPx>=effectiveMinLyric){
            return nodeToPngBlobRobust(snap.node,EXPORT_PAPER_BG,{scale:sPort*EXPORT_FIT.ss}).then(function(blob){return {blob:blob,page:P};});
          }
          exportApplyTwoColumns(snap.node,cw);
          return waitPaint2().then(function(){
            layoutStrictChordsAll(snap.node,{skipTight:YE_JUSTIFY_ROWS});                                     // 双栏重排后和弦避让也要重算
            snap.node.querySelectorAll('.sw-lrow').forEach(connectStrictBeams);   // 双栏重排后再排一次梁/弧
            layoutStrictArcsAll(snap.node);
            positionVoltaRails(snap.node);
            choralLayoutExtras(snap.node);
            exportForceLightLyricColors(snap.node);
            resolveStrictLabelCollisions(snap.node);
            layoutFreeSectionLabels(snap.node);
            var r2=snap.node.getBoundingClientRect();
            var cw2=Math.max(1,r2.width),ch2=Math.max(1,r2.height);
            var L=EXPORT_FIT.landscape;
            var sLand=Math.min(
              (L.W-EXPORT_FIT.sideM*2)/cw2,
              (L.H-EXPORT_FIT.headerH-EXPORT_FIT.bottomH)/ch2,
              EXPORT_FIT.maxScale
            );
            return nodeToPngBlobRobust(snap.node,EXPORT_PAPER_BG,{scale:sLand*EXPORT_FIT.ss}).then(function(blob){return {blob:blob,page:L};});
          });
        })
        .finally(function(){ snap.cleanup(); });
    }).then(function(res){
      return composeFittedSongImage(res.blob,opt,res.page);
    }).then(function(png){
      saveBlobAs(png,stem+'.png');
    });
  }

  /* ══════════════ Hero & Sticky Glass Nav ══════════════ */
  function buildHero() {
    var actMode = isActivityMode(C);
    var heroTitle = trimStr(C.heroTitle);
    var h1El = heroTitle
      ? el('h1', {class:'ym-mast-title', text: heroTitle})
      : el('h1', {class:'ym-mast-title', html: actMode ? '青年聚会<br>敬拜与游戏活动' : '青年聚会<br>敬拜与信息分享'});
    var heroLede = trimStr(C.heroLede) || (actMode
      ? '欢迎一起敬拜、参与活动，也欢迎敬拜团在这里预备本周的诗歌。'
      : '欢迎一起敬拜、分享，也欢迎敬拜团在这里预备本周的诗歌。');

    return el('header', {class:'ym-mast ym-reveal in'}, [
      el('div',{class:'ym-mast-top'},[
        el('div',{class:'ym-eyebrow'},[
          el('span',{text:'本周聚会'}),
          el('span',{class:'ym-eyebrow-dot'}),
          el('span',{text: C.week || '主日敬拜'}),
        ]),
      ]),
      h1El,
      el('p',  {class:'ym-mast-lede', text: heroLede}),
      el('div',{class:'ym-mast-meta', text: C.time || ''}),
    ]);
  }

  function buildStickyNav() {
    var navGroups = {
      flow: [{label:'📅 聚会流程', href:'#ym-flow'}],
      songs: [{label:'🎧 本周诗歌', href:'#ym-songs'}],
      message: [{label:'📖 信息分享', href:'#ym-message'}],
      ppt: [{label:'📑 讲员PPT', href:'#ym-ppt'}],
      replay: [{label:'📺 直播回放', href:'#ym-replay'}],
      tutorial: [{label:'🎬 视频教程', href:'#ym-tutorial'}],
      game: [{label:'🎮 游戏活动', href:'#ym-game'}],
    };
    var secColorMap = {
      flow: 'var(--ym-sec-flow)',
      songs: 'var(--ym-sec-songs)',
      message: 'var(--ym-sec-message)',
      ppt: 'var(--ym-sec-ppt)',
      replay: 'var(--ym-sec-replay)',
      game: 'var(--ym-sec-game)',
      tutorial: 'var(--ym-sec-tutorial)',
    };
    var navItems = [];
    getSectionOrder().forEach(function(section){
      (navGroups[section] || []).forEach(function(item){
        navItems.push(item);
      });
    });
    if (!navItems.length) return null;

    var slot = div('ym-nav-slot');
    var dock = div('ym-nav-dock');
    var scrollEl = div('ym-mast-nav-scroll');
    var navDiv = el('nav', {class:'ym-mast-nav', 'aria-label':'聚会板块导航'});
    scrollEl.appendChild(navDiv);
    dock.appendChild(scrollEl);

    var buttons = [];
    navItems.forEach(function(item, idx){
      var parts = ymSplitLabel(item.label);
      var secKey = item.href.replace('#ym-', '');
      var btn = el('button', {
        class: 'ym-mast-link' + (idx === 0 ? ' active' : ''),
        type: 'button',
        'data-section': secKey,
        'data-href': item.href,
        text: parts.text,
      });
      navDiv.appendChild(btn);
      buttons.push(btn);
    });

    function syncActiveAccent(btn) {
      var key = btn ? btn.getAttribute('data-section') : '';
      var col = secColorMap[key] || 'var(--ym-sec-flow)';
      dock.style.setProperty('--nav-active-accent', col);
      navDiv.style.setProperty('--nav-active-accent', col);
    }
    syncActiveAccent(buttons[0]);

    var navIndicator = attachSlidingIndicator(navDiv, '.ym-mast-link', 'ym-nav-indicator');
    slot.appendChild(dock);

    function getHostHeaderBottom() {
      var maxBottom = 0;
      var candidates = document.querySelectorAll('#header-menu, header[role="banner"], .site-header, .navbar-fixed-top');
      for (var i = 0; i < candidates.length; i++) {
        var elH = candidates[i];
        if (!elH || (ROOT && ROOT.contains(elH)) || dock.contains(elH)) continue;
        var cs = window.getComputedStyle ? window.getComputedStyle(elH) : null;
        if (!cs) continue;
        if ((cs.position === 'fixed' || cs.position === 'sticky') &&
            cs.display !== 'none' && cs.visibility !== 'hidden' && parseFloat(cs.opacity || '1') > 0.05) {
          var r = elH.getBoundingClientRect();
          if (r.height >= 24 && r.height <= 120 && r.top <= 4 && r.bottom > 16 && r.width > 120) {
            maxBottom = Math.max(maxBottom, Math.round(r.bottom));
          }
        }
      }
      return maxBottom;
    }

    function updateOverflowMask() {
      var hasOverflow = scrollEl.scrollWidth > scrollEl.clientWidth + 4;
      var atEnd = scrollEl.scrollLeft + scrollEl.clientWidth >= scrollEl.scrollWidth - 4;
      scrollEl.classList.toggle('is-overflowing', hasOverflow && !atEnd);
    }

    function reduceMotion() {
      return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    }
    function centerNavBtn(btn) {
      if (!btn || scrollEl.scrollWidth <= scrollEl.clientWidth + 2) return;
      var targetLeft = Math.max(0, btn.offsetLeft - (scrollEl.clientWidth - btn.offsetWidth) / 2);
      scrollEl.scrollTo({ left: targetLeft, behavior: reduceMotion() ? 'auto' : 'smooth' });
    }
    function activateBtn(btn) {
      if (!btn || btn.classList.contains('active')) return;
      buttons.forEach(function(b){ b.classList.remove('active'); });
      btn.classList.add('active');
      syncActiveAccent(btn);
      navIndicator.sync(btn);
      centerNavBtn(btn);
    }

    var stuck = false;
    var lastTop = '';
    var lastLeft = '';
    var lastWidth = '';
    var lastWNum = 0;
    var slotRo = null;
    var spyRaf = 0;

    function cleanupNav() {
      window.removeEventListener('scroll', onViewportChange);
      window.removeEventListener('resize', onViewportChange);
      window.removeEventListener('orientationchange', onViewportChange);
      document.removeEventListener('scroll', onDocumentScroll, true);
      if (window.visualViewport) window.visualViewport.removeEventListener('resize', onViewportChange);
      if (slotRo) { slotRo.disconnect(); slotRo = null; }
      if (dock.parentNode === document.body) dock.remove();
    }

    function syncDockPosition() {
      if (!slot.isConnected) {
        cleanupNav();
        return;
      }
      var slotRect = slot.getBoundingClientRect();
      var rootRect = (ROOT && ROOT.isConnected) ? ROOT.getBoundingClientRect() : null;
      var hostBottom = getHostHeaderBottom();
      var stickyTop = hostBottom > 0 ? (hostBottom + 8) : 10;
      var shouldStick = slotRect.top <= stickyTop && (!rootRect || rootRect.bottom > stickyTop + 64);

      if (shouldStick) {
        var wasStuck = stuck;
        if (!stuck) {
          var h = Math.ceil(dock.getBoundingClientRect().height || dock.offsetHeight || 44);
          slot.style.minHeight = h + 'px';
          if (dock.parentNode !== document.body && document.body) {
            document.body.appendChild(dock);
          }
          dock.classList.add('is-stuck');
          dock.style.right = 'auto';
          dock.style.bottom = 'auto';
          stuck = true;
        }
        var vw = document.documentElement.clientWidth || window.innerWidth || 0;
        var pad = vw <= 480 ? 10 : 12;
        var baseW = slotRect.width > 0 ? slotRect.width : (vw - pad * 2);
        var w = Math.min(Math.max(baseW, 240), Math.max(240, vw - pad * 2));
        var left = Math.max(pad, Math.min(slotRect.left, vw - pad - w));
        var topVal = hostBottom > 0 ? (stickyTop + 'px') : 'max(10px, calc(10px + env(safe-area-inset-top, 0px)))';
        var leftVal = left.toFixed(1) + 'px';
        var widthVal = w.toFixed(1) + 'px';
        if (lastTop !== topVal) { dock.style.top = topVal; lastTop = topVal; }
        if (lastLeft !== leftVal) { dock.style.left = leftVal; lastLeft = leftVal; }
        if (lastWidth !== widthVal) { dock.style.width = widthVal; lastWidth = widthVal; }
        if (!wasStuck || Math.abs(w - lastWNum) > 1) {
          lastWNum = w;
          navIndicator.sync(null, true);
          updateOverflowMask();
        }
      } else if (stuck) {
        dock.classList.remove('is-stuck');
        dock.style.top = '';
        dock.style.left = '';
        dock.style.width = '';
        dock.style.right = '';
        dock.style.bottom = '';
        if (dock.parentNode !== slot) slot.appendChild(dock);
        slot.style.minHeight = '';
        stuck = false;
        lastTop = '';
        lastLeft = '';
        lastWidth = '';
        lastWNum = 0;
        navIndicator.sync(null, true);
        updateOverflowMask();
      }
    }

    var spyLockUntil = 0;
    buttons.forEach(function(btn){
      btn.addEventListener('click', function(){
        activateBtn(btn);
        spyLockUntil = Date.now() + 750;
        var t = document.querySelector(btn.getAttribute('data-href'));
        if (!t) return;
        var hostBottom = getHostHeaderBottom();
        var clearance = (hostBottom > 0 ? hostBottom + 8 : 10) + (dock.offsetHeight || 44) + 14;
        var scroller = document.scrollingElement || document.documentElement;
        var docScrollable = scroller && scroller.scrollHeight > window.innerHeight + 4;
        if (docScrollable) {
          var targetY = Math.max(0, window.scrollY + t.getBoundingClientRect().top - clearance);
          window.scrollTo({ top: targetY, behavior: reduceMotion() ? 'auto' : 'smooth' });
        } else {
          t.scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth', block: 'start' });
        }
      });
    });

    function updateSpy() {
      spyRaf = 0;
      if (!slot.isConnected) {
        cleanupNav();
        return;
      }
      syncDockPosition();
      if (Date.now() < spyLockUntil) return;
      var scroller = document.scrollingElement || document.documentElement;
      var atBottom = (window.innerHeight + window.scrollY) >= (scroller.scrollHeight - 24);
      var hostBottom = getHostHeaderBottom();
      var stickyTop = hostBottom > 0 ? (hostBottom + 8) : 10;
      var threshold = stickyTop + (dock.offsetHeight || 44) + 48;
      var current = buttons[0];
      if (atBottom) {
        for (var j = buttons.length - 1; j >= 0; j--) {
          if (document.querySelector(buttons[j].getAttribute('data-href'))) { current = buttons[j]; break; }
        }
      } else {
        for (var i = 0; i < buttons.length; i++) {
          var target = document.querySelector(buttons[i].getAttribute('data-href'));
          if (!target) continue;
          if (target.getBoundingClientRect().top <= threshold) current = buttons[i];
        }
      }
      activateBtn(current);
    }
    function scheduleSync() {
      if (!spyRaf) spyRaf = requestAnimationFrame(updateSpy);
    }
    function onViewportChange() {
      updateOverflowMask();
      scheduleSync();
    }
    function onDocumentScroll(e) {
      if (e && (e.target === document || e.target === document.documentElement || e.target === document.body)) {
        scheduleSync();
      } else if (e && e.target && e.target.nodeType === 1 && !dock.contains(e.target) && e.target.contains(slot)) {
        scheduleSync();
      }
    }

    scrollEl.addEventListener('scroll', updateOverflowMask, {passive:true});
    window.addEventListener('scroll', scheduleSync, {passive:true});
    window.addEventListener('resize', onViewportChange, {passive:true});
    window.addEventListener('orientationchange', onViewportChange, {passive:true});
    document.addEventListener('scroll', onDocumentScroll, {passive:true, capture:true});
    if (window.visualViewport) window.visualViewport.addEventListener('resize', onViewportChange, {passive:true});
    if (typeof ResizeObserver !== 'undefined') {
      slotRo = new ResizeObserver(function(){
        if (!slot.isConnected) { cleanupNav(); return; }
        updateOverflowMask();
        scheduleSync();
      });
      slotRo.observe(slot);
      slotRo.observe(scrollEl);
    }
    if (window.requestAnimationFrame) requestAnimationFrame(function(){
      updateOverflowMask();
      syncDockPosition();
    });

    return slot;
  }

  /* ══════════════ Schedule ══════════════ */
  var YM_ROMAN = ['Ⅰ','Ⅱ','Ⅲ','Ⅳ','Ⅴ','Ⅵ','Ⅶ','Ⅷ','Ⅸ','Ⅹ'];
  function buildSchedule() {
    var sched = C.schedule || [];
    var act = getActivityInfo(C);
    var rows = sched.map(function(s, i){
      // split "12:00 – 12:30" -> big start + small end line
      var t = String(s.time || '');
      var m = t.replace(/\s/g,'').match(/^(\d{1,2}:\d{2})[^\d](\d{1,2}:\d{2})$/);
      var timeCell = el('div',{class:'ym-ord-time'});
      if(m){
        timeCell.appendChild(document.createTextNode(m[1]));
        timeCell.appendChild(el('small',{text:'– ' + m[2]}));
      } else {
        timeCell.textContent = t;
      }
      var dur = ymParseDur(s.time);
      var ev = String(s.event || '');
      var name = el('div',{class:'ym-ord-name'});
      name.appendChild(el('span',{class:'ym-ord-live', text:'正在进行'}));
      name.appendChild(document.createTextNode(ev));
      var customSub = trimStr(s.sub || s.subtitle || s.note);
      if (customSub) {
        name.appendChild(el('span',{class:'sub', text: customSub}));
      } else if (trimStr(C.speaker) && /分享|讲道|信息/.test(ev)) {
        name.appendChild(el('span',{class:'sub', text:'讲员 · ' + trimStr(C.speaker)}));
      } else if (/游戏|活动/.test(ev)) {
        if (act.title) name.appendChild(el('span',{class:'sub', text:'主题 · ' + act.title}));
      } else if (/诗歌|敬拜/.test(ev)) {
        // 主领名字在服侍分工表里（异步）；buildRoster 拿到数据后回填这个占位
        name.appendChild(el('span',{class:'sub','data-ym-lead-slot':'1',style:'display:none'}));
      }
      return el('li',{class:'ym-ord-row ym-reveal'},[
        el('span',{class:'ym-ord-num', text: YM_ROMAN[i] || String(i+1)}),
        timeCell,
        name,
        el('span',{class:'ym-ord-dur', text: dur || ''}),
      ]);
    });
    var listEl = el('ol',{class:'ym-ord'}, rows);

    // 「正在进行」：仅在本周刊对应的当天、且当前时刻落在某环节时间段内时点亮
    var weekDay = (function(){
      var m = String(C.__weekId||'').match(/^(\d{4})-(\d{2})-(\d{2})$/);
      return m ? {y:+m[1], mo:+m[2], d:+m[3]} : null;
    })();
    function toMin(hm){ var p=hm.split(':'); return (+p[0])*60 + (+p[1]); }
    var ranges = sched.map(function(s){
      var t = String(s.time||'').replace(/\s/g,'');
      var m = t.match(/^(\d{1,2}:\d{2})[^\d](\d{1,2}:\d{2})$/);
      return m ? {s:toMin(m[1]), e:toMin(m[2])} : null;
    });
    function liveTick(){
      // 构建期尚未挂载：跳过但保留定时器；挂载过又被移除（页面重渲染）才清理
      if(!listEl.isConnected){ if(liveTick._mounted){ clearInterval(liveTimer); } return; }
      liveTick._mounted = true;
      var now = window.__YM_FAKE_NOW__ ? new Date(window.__YM_FAKE_NOW__) : new Date();
      var sameDay = !!weekDay && now.getFullYear()===weekDay.y && (now.getMonth()+1)===weekDay.mo && now.getDate()===weekDay.d;
      var cur = now.getHours()*60 + now.getMinutes();
      rows.forEach(function(li,i){
        var r = ranges[i];
        li.classList.toggle('live', sameDay && !!r && cur>=r.s && cur<r.e);
      });
    }
    var liveTimer = setInterval(liveTick, 30000);
    if (window.requestAnimationFrame) requestAnimationFrame(liveTick); else liveTick();

    return el('div',{class:'ym-flow'},[
      el('div',{class:'ym-sec-h'},[
        el('span',{class:'k', text:'聚会流程'}),
        el('span',{class:'n', text: sched.length ? sched.length + ' 个环节' : ''}),
      ]),
      el('div',{class:'ym-sec-rule'}),
      listEl,
    ]);
  }

  /* ══════════════ Roster ══════════════ */
  // StudioLive32S / Universal Control glyphs; provenance: docs/youth-studiolive-icons.md.
  var YM_ROSTER_ICONS = {"mic":"<svg viewBox=\"0 0 1000 1000\" class=\"wr-studio-icon\" aria-hidden=\"true\" focusable=\"false\" xmlns=\"http://www.w3.org/2000/svg\">\n<g>\n</g>\n<g>\n\t<g>\n\t\t<path d=\"M737.7,509.7c0-14.3-11.5-25.8-25.8-25.8S686,495.4,686,509.7c0,103.1-83.9,186.9-186.9,186.9    s-186.9-83.8-186.9-186.9c0-14.3-11.5-25.8-25.8-25.8s-25.8,11.5-25.8,25.8c0,122.8,93.3,224.2,212.7,237.2v61.6h-77.5    c-14.3,0-25.8,11.5-25.8,25.8s11.5,25.8,25.8,25.8h206.6c14.3,0,25.8-11.5,25.8-25.8s-11.5-25.8-25.8-25.8H525v-61.7    C644.5,733.8,737.7,632.5,737.7,509.7L737.7,509.7L737.7,509.7z\" fill=\"currentColor\" />\n\t\t<path d=\"M563.7,309.2h73.2v-28.6c0-76.1-61.6-137.7-137.7-137.7s-137.7,61.6-137.7,137.7v28.6h73.2    c9.5,0,17.2,7.7,17.2,17.2s-7.7,17.2-17.2,17.2h-73.2v34.4h73.2c9.5,0,17.2,7.7,17.2,17.2s-7.7,17.2-17.2,17.2h-73.2V447h73.2    c9.5,0,17.2,7.7,17.2,17.2s-7.7,17.2-17.2,17.2h-73.2V510c0,76.1,61.6,137.7,137.7,137.7S636.9,586.1,636.9,510v-28.6h-73.2    c-9.5,0-17.2-7.7-17.2-17.2s7.7-17.2,17.2-17.2h73.2v-34.4h-73.2c-9.5,0-17.2-7.7-17.2-17.2s7.7-17.2,17.2-17.2h73.2v-34.4h-73.2    c-9.5,0-17.2-7.7-17.2-17.2S554.2,309.2,563.7,309.2z\" fill=\"currentColor\" />\n\t</g>\n</g>\n</svg>","choir":"<svg viewBox=\"0 0 1000 1000\" class=\"wr-studio-icon\" aria-hidden=\"true\" focusable=\"false\" xmlns=\"http://www.w3.org/2000/svg\">\n<g>\n</g>\n<g>\n\t<g>\n\t\t<path d=\"M256.2,491.2c34.3,0,62.5-27.5,62.5-62.5s-27.5-62.5-62.5-62.5s-62.5,27.5-62.5,62.5    C194.4,463.7,222,491.2,256.2,491.2z\" fill=\"currentColor\" />\n\t\t<path d=\"M308.3,606.6c-4.5,1.5-8.9,2.2-12.6,3c-11.9,1.5-20.9,12.7-19.4,24.6c1.5,11.2,11.2,19.4,21.6,19.4h3    c1.5,0,4.5-0.8,6.7-1.5v13.4c0,3-2.2,5.2-4.5,6l-45.4,13.4h-3.7l-45.4-13.4c-3-0.8-4.5-3-4.5-6V652c3,0.8,5.2,0.8,6.7,1.5    c11.9,1.5,23.1-6.7,24.6-19.4c1.5-11.9-6.7-23.1-19.4-24.6c-4.5-0.8-8.9-1.5-12.6-3v-20.8c0-4.5,4.5-7.4,8.2-6l41.7,12.7h3.7    l41.7-12.7c4.5-1.5,8.2,2.2,8.2,6l0.1,20.8H308.3L308.3,606.6z M354.5,569.4c-11.2-28.3-23.8-59.5-64-59.5h-67.8    c-40.2,0-52.9,32-64,59.5c-2.2,6-5.2,11.9-8.2,18.6c-5.2,11.9-4.5,23.8,1.5,34.3c6.7,12.7,20.9,20.1,33.5,24.6l-5.1,58    c0,8.2,6.7,15.7,14.9,15.7h122.1c8.9,0,15.6-7.4,14.9-15.7l-4.5-58.1c12.6-4.5,26.8-11.9,33.5-24.6c6-10.4,6-22.3,0.8-34.3    C359.7,581.3,356.7,574.6,354.5,569.4L354.5,569.4L354.5,569.4z\" fill=\"currentColor\" />\n\t\t<path d=\"M437.9,428.7c0,34.3,27.5,62.5,62.5,62.5s62.5-27.5,62.5-62.5s-27.5-62.5-62.5-62.5    C465.4,366.2,437.9,394.5,437.9,428.7z\" fill=\"currentColor\" />\n\t\t<path d=\"M552.5,606.6c-4.5,1.5-8.9,2.2-12.7,3c-11.9,1.5-20.8,12.7-19.4,24.6c1.5,11.2,11.2,19.4,21.6,19.4h3    c1.5,0,4.5-0.8,6.7-1.5v13.4c0,3-2.2,5.2-4.5,6l-45.4,13.4h-3.7l-45.4-13.4c-2.1-0.8-4.4-3-4.4-6V652c3,0.8,5.2,0.8,6.7,1.5    c11.9,1.5,23.1-6.7,24.6-19.4c1.5-11.9-6.7-23.1-19.4-24.6c-4.5-0.8-8.9-1.5-12.6-3v-20.8c0-4.5,4.5-7.4,8.2-6l41.7,12.7h3.7    l41.7-12.7c4.5-1.5,8.2,2.2,8.2,6l0,20.8H552.5z M598.7,569.4c-11.2-28.3-23.8-59.5-64-59.5h-67.8c-40.2,0-52.9,32-64,59.5    c-2.2,6-5.2,11.9-8.2,18.6c-5.2,11.9-4.5,23.8,1.5,34.3c6.7,12.7,20.9,20.1,33.5,24.6l-4.5,58.1c-0.8,8.9,6,15.7,14.9,15.7h122.1    c8.9,0,15.7-7.4,14.9-15.7l-4.5-58.1c12.7-4.5,26.8-11.9,33.5-24.6c6-10.4,6-22.3,0.8-34.3C603.2,581.3,600.9,574.6,598.7,569.4    L598.7,569.4z\" fill=\"currentColor\" />\n\t\t<path d=\"M682,428.7c0,34.3,27.5,62.5,62.5,62.5s62.5-27.5,62.5-62.5s-27.5-62.5-62.5-62.5    C710.3,366.9,682,394.5,682,428.7z\" fill=\"currentColor\" />\n\t\t<path d=\"M796.7,606.6c-4.5,1.5-8.9,2.2-12.7,3c-11.9,1.5-20.8,12.7-19.4,24.6c1.5,11.2,11.2,19.4,21.6,19.4h3    c1.5,0,4.5-0.8,6.7-1.5v13.4c0,3-2.2,5.2-4.5,6l-45.4,13.4h-3.7l-45.4-13.4c-3-0.8-4.5-3-4.5-6V652c3,0.8,5.2,0.8,6.7,1.5    c11.9,1.5,23.1-6.7,24.6-19.4c1.5-11.9-6.7-23.1-19.4-24.6c-4.5-0.8-8.9-1.5-12.7-3v-20.8c0-4.5,4.5-7.4,8.2-6l41.7,12.7h3.7    l41.7-12.7c4.5-1.5,8.2,2.2,8.2,6v20.9L796.7,606.6L796.7,606.6z M850.3,588c-3-6.7-5.2-12.7-7.4-18.6    c-11.2-28.3-23.8-59.5-64-59.5h-67.8c-40.2,0-52.9,32-64,59.5c-2.2,6-5.2,11.9-8.2,18.6c-5.2,11.9-4.5,23.8,1.5,34.3    c6.7,12.7,20.8,20.1,33.5,24.6l-4.5,58.1c-0.8,8.9,6,15.7,14.9,15.7l121.4,0c8.9,0,15.7-7.4,14.9-15.7l-4.5-58.1    c12.7-4.5,26.8-11.9,33.5-24.6C855.5,611.8,855.5,599.2,850.3,588L850.3,588L850.3,588z\" fill=\"currentColor\" />\n\t</g>\n</g>\n</svg>","guitar":"<svg viewBox=\"0 0 1000 1000\" class=\"wr-studio-icon\" aria-hidden=\"true\" focusable=\"false\" xmlns=\"http://www.w3.org/2000/svg\"><g><path d=\"M483.4,691.6c.3-21.3,5.5-34.7,33.3-42.3,11-3,56.3-19.4,62.9-58.1,1.6-9.1,1.7-17.4,.8-25.2-49.8,30.3-94-17-56.9-54.2l14.3-15,195.8-203.6,1.6-1.6c5.7-4.7,17.1-10.9,24-5.9,2.7-3.9,7-9.4,12.1-15.4l3.9,3.9c-1.6,2.9-1.2,6.6,1.3,9.1s6.1,3.1,10-.9,3.9-7,.9-10-6.2-2.9-9.1-1.3l-4.1-4.1c3.5-3.9,7.3-8,11.3-12.1l4.6,4.6c-1.6,2.9-1.2,6.6,1.3,9.1s6.1,3.1,10-.9,3.9-7,.9-10-6.2-2.9-9.1-1.3l-4.6-4.6c3.9-3.9,8-7.6,12.1-11.1,0,0,0,0,.1,0l4,4c-1.6,2.9-1.2,6.6,1.3,9.1,3,3,6.1,3.1,10-.9s3.9-7,.9-10-6.2-2.9-9.1-1.3l-3.7-3.7c5.5-4.4,11.1-8.3,16.4-11.1-7.1-3.4-5.7-20.3-14-23.5-1.9-.5-5-.5-7,0,.4-2,0-4.7,.2-6.7-3.3-8.8-21-7.2-23.4-14-2.8,5.3-6.7,10.9-11.1,16.4l-3.7-3.7h0c1.6-2.9,1.2-6.6-1.3-9.1s-6.1-3.1-10,.9c-3.9,3.9-3.9,7-.9,10s6.2,2.9,9.1,1.3l4,4c-3.5,4.2-7.3,8.3-11.2,12.2l-4.6-4.6s0,0,0,0c1.6-2.9,1.2-6.7-1.3-9.1-3-3-6.1-3.1-10,.9-3.9,3.9-3.9,7-.9,10s6.2,2.9,9.1,1.3l4.6,4.6c-4.1,4-8.2,7.8-12.1,11.3l-4.1-4.1h0c1.6-2.9,1.2-6.6-1.3-9.1-3-3-6.1-3.1-10,.9-3.9,3.9-3.9,7-.9,10,2.5,2.5,6.2,2.9,9.1,1.3l3.9,3.9c-6,5.2-11.4,9.4-15.4,12.1,5,6.9-1.2,18.3-5.9,24l-1.6,1.6-203.6,195.8h0c-26.6-26.8-52.4-49.1-94.3-41.8-38.7,6.6-55.1,51.9-58.1,62.9-7.6,27.8-21,33-42.3,33.3-55.6,.7-93.8,17.5-117.1,40.8-36.8,36.8-70.6,127.2,13.9,219.6,.4,.9,.9,1.8,1.6,2.7-1.8,1.9-.5,3.3-.1,4.5l-3.3,3.3c-.1,0-.2,0-.4,0l-1.7-1.7c-.4-.4-1.1-.4-1.5,0l-1.6,1.6c-.4,.4-.4,1.1,0,1.5l9.9,9.9c.4,.4,1.1,.4,1.5,0l1.6-1.6c.4-.4,.4-1.1,0-1.5l-1.7-1.7c0-.1,0-.2,0-.3l3.3-3.3c1.3,.3,2.7,1.5,4.5-.1,.9,.6,1.8,1.1,2.6,1.5,0,0,.2,.2,.3,.3,92.3,84.2,182.6,50.4,219.4,13.6,23.3-23.3,40.2-61.6,40.8-117.1Zm-71.4-100.7c-14.6-14.6-14.6-38.2,0-52.7,14.6-14.6,38.2-14.6,52.7,0,14.6,14.6,14.6,38.2,0,52.7-14.6,14.6-38.2,14.6-52.7,0Z\" fill=\"currentColor\" /></g></svg>","electric-guitar":"<svg viewBox=\"0 0 1000 1000\" class=\"wr-studio-icon\" aria-hidden=\"true\" focusable=\"false\" xmlns=\"http://www.w3.org/2000/svg\"><g /><g><g><path d=\"M845.04,176.3c-8.87-5.05-22.2,2-22.2,2l-.03,.03-1.23-2.81s5.16-2.38,2.05-8.39c-3.11-6.01-9.21-2.31-9.21-2.31,0,0-7.42,3.73-4.26,9.5,3.16,6.21,8.42,3.03,8.42,3.03l1.55,2.41-16.32,8.7-1.12-2.73s5.17-2.34,2.05-8.33c-3.04-5.95-9.24-2.35-9.24-2.35,0,0-7.38,3.74-4.2,9.56,3.12,6.17,8.42,3.03,8.42,3.03l1.39,2.25-16.29,8.69-1.03-2.61s5.18-2.34,2.08-8.36c-3.12-5.92-9.24-2.34-9.24-2.34,0,0-7.45,3.75-4.23,9.52,3.12,6.24,8.42,3.09,8.42,3.09l1.34,2.13-16.51,8.77-1.08-2.7s5.17-2.4,2.08-8.36c-3.09-5.95-9.27-2.31-9.27-2.31,0,0-7.34,3.77-4.2,9.56,3.19,6.1,8.46,2.98,8.46,2.98l1.32,2.25-16.75,8.93,.52-.29-1.07-2.67s5.09-2.45,2.05-8.33c-3.07-5.98-9.22-2.36-9.22-2.36,0,0-7.42,3.72-4.25,9.48,3.12,6.23,8.45,3.06,8.45,3.06l1.41,2.23-17.75,9.46,1.33-.74-1.03-2.66s5.18-2.36,2.07-8.31c-3.11-5.95-9.29-2.36-9.29-2.36,0,0-7.37,3.72-4.16,9.51,3.09,6.2,8.37,3.02,8.37,3.02l1.38,2.21-9.44,5.03s-6.42,3.04-6.03,7.89c.29,3.4,.28,7.6,.44,8.79,.5,4.74-5.04,9.73-5.04,9.73l-258.97,247.86-5.02,4.78s-14.05,8.51-26.76-4.85c-19.65-21.84-6.46-44.49-2.5-49.7,1.86-2.51,4.23-6.83,14.48-14.71,9.62-7.4,10.32-19.23,3.07-24.47-12.79-8.94-35.16,.42-35.16,.42,0,0-34.57,11.83-69.07,83.82-20.41,42.55-47.71,50.54-47.71,50.54l-76.66,32.34s-75.01,32.32-65.55,100.65c6.39,46.41,59.91,97.36,59.91,97.36l5.07,5.35s41.13,41.13,60.75,51.86c65.26,33.46,107.45-15.01,122.68-38.24,13.25-22.6,25.79-52.31,37.36-82.63,11.14-29.46,38.81-37.87,38.81-37.87,0,0,35.18-13.14,53.04-28.96,17.38-15.93,20.39-32.44,20.39-32.44,0,0,3.14-9.84-4.62-16.59-9.11-8.04-21.75,3.24-21.75,3.24,0,0-27.53,26.08-52.68-.6-15.09-16-9.57-28.49-9.57-28.49l35.96-36.58,255.43-259.47s14.79-14.37,35.62-8.77c6.55,.89,8.79-4.17,8.79-4.17l32.39-47.16s4.14-7.16,11.06-4.61c23.34,8.56,32.47-12.02,32.47-12.02,0,0,10.81-20.84-11.2-31.46Z\" fill=\"currentColor\" /></g></g></svg>","bass":"<svg viewBox=\"0 0 1000 1000\" class=\"wr-studio-icon\" aria-hidden=\"true\" focusable=\"false\" xmlns=\"http://www.w3.org/2000/svg\">\n<g>\n</g>\n<g>\n\t<g>\n\t\t<path d=\"M857.5,164.2c-8.2-6.9-17.6-7.9-27.5-3.6c-0.3,0.1-2.8,1.7-6.7,4.2c-0.3-0.5-0.6-0.9-0.5-1    c1-1.6,0.2-2.9-0.3-4.3c-0.1-0.6-0.2-1.2-0.3-1.9c0-0.2,0-0.4,0-0.7c0.1-1.7,0.6-3.3,1.6-4.7c2.2-3.3,2.8-6.7,0.7-10.1    c-2.2-3.6-5.8-4.4-9.9-4.1c-1.3,0.1-2.7,0.1-4-0.2c-5.7-1.4-9.8,1.2-11.1,6.9c-0.4,1.6-1,3.1-1.8,4.6c-1.8,3.1-2.4,6.3-0.4,9.3    c2,3,4.8,4.8,8.8,3.9c3-0.6,5.7,0.2,8.1,2.1c1.2,1,2.1,2.8,4.2,1.9c0.3,0.3,0.5,0.6,0.7,1c-7,4.5-16.8,10.9-27.6,17.9    c-0.3-0.4-0.5-0.7-0.4-0.8c1-1.6,0.2-2.9-0.3-4.3c-0.1-0.6-0.2-1.2-0.3-1.9c0-0.2,0-0.4,0-0.7c0.1-1.7,0.6-3.3,1.6-4.6    c2.2-3.3,2.8-6.7,0.7-10.1c-2.2-3.6-5.8-4.4-9.9-4.1c-1.3,0.1-2.7,0.1-4-0.2c-5.7-1.4-9.8,1.2-11.1,6.9c-0.4,1.6-1,3.1-1.8,4.6    c-1.8,3.1-2.4,6.3-0.4,9.3c2,3,4.8,4.8,8.8,3.9c3-0.6,5.7,0.2,8.1,2.1c1.2,1,2.1,2.8,4.2,1.9c0.1,0,0.3,0.4,0.6,0.8    c-9,5.9-18.5,12.1-27.6,18c-0.2-0.3-0.4-0.6-0.3-0.7c1-1.6,0.2-2.9-0.3-4.3c-0.1-0.6-0.2-1.2-0.2-1.9c0-0.2,0-0.4,0-0.7    c0.1-1.7,0.6-3.3,1.6-4.7c2.2-3.3,2.8-6.7,0.7-10.1c-2.2-3.6-5.9-4.4-9.9-4.1c-1.3,0.1-2.7,0.1-4-0.2c-5.7-1.4-9.8,1.2-11.1,6.9    c-0.4,1.6-1,3.1-1.8,4.6c-1.8,3.1-2.4,6.3-0.4,9.3c2,3,4.8,4.8,8.8,3.9c3-0.6,5.7,0.2,8.1,2.1c1.2,1,2.1,2.8,4.2,1.9    c0.1,0,0.3,0.3,0.5,0.7c-10.5,6.9-20.2,13.2-27.6,18c-0.2-0.3-0.4-0.6-0.3-0.7c1-1.6,0.2-2.9-0.3-4.3c-0.1-0.6-0.2-1.2-0.3-1.9    c0-0.2,0-0.4,0-0.7c0.1-1.7,0.6-3.3,1.6-4.7c2.2-3.3,2.8-6.7,0.7-10.1c-2.2-3.6-5.8-4.4-9.9-4.1c-1.3,0.1-2.7,0.1-4-0.2    c-5.7-1.4-9.8,1.2-11.1,6.9c-0.4,1.6-1,3.1-1.8,4.6c-1.8,3.1-2.4,6.3-0.4,9.3c2,3,4.8,4.8,8.8,3.9c3-0.6,5.7,0.2,8.1,2.1    c1.2,1,2.1,2.8,4.2,1.9c0.1,0,0.2,0.3,0.5,0.6c-5.4,3.6-8.9,5.9-9.4,6.2c-6.2,4.3-7.6,9.4-4.8,16.3c0.9,2.1,1.9,4.2,2.8,6.4    c2.8,7.1,2,11.2-3.5,16.5l-5.3,5.1c-15.7,15.1-36,34.6-51.6,49.7c-23.9,23-47.7,45.9-71.6,68.9c-13.2,12.7-26.4,25.4-39.6,38.1    c-21.1,20.3-42.2,40.5-63.3,60.8l-12.2,11.8l-49.4,47.6c0,0-0.8,0.2-1.1,0.3l-0.4,0.1c-5.1,1.5-10.3,0-14.1-3.8l-0.1-0.1    c-1.8-1.9-3.3-4.1-4.2-6.5c-1-2.4-1.4-5-1.4-7.7l0-0.4c0.1-3.5,0.8-6.9,2.1-10.2l0.1-0.3c3.4-9.3,8.6-16.8,15-24.5l1.1-1.3    c10.2-11.7,13.8-20.9,13.8-20.9c5.3-11.2-5.5-18.3-5.5-18.3c-4.5-2.9-9.8-4.1-15-3.6l-0.3,0.1c-7,0.6-13.8,2.8-19.9,6.2l-0.4,0.2    c-10.3,5.7-19.7,12.9-28,21.2l-0.2,0.1c-14.8,14.7-26.9,31.9-35.8,50.8l-0.2,0.4c-3.9,8.2-8,15.8-12.6,23.7l-0.2,0.4    c-9.4,16-22.4,29.4-38.1,39.3l-0.3,0.2c-7.8,4.9-16.2,8.7-25,11.3l-0.2,0.1c-12.8,3.7-32.8,10.2-57.7,24.3l-0.3,0.1    c-18.8,10.5-33.6,26.8-42.2,46.5l-0.1,0.3c-4.4,9.8-6.6,20.5-6.4,31.2s2.5,21.3,7,31l0.1,0.2c7.9,17,18.7,32.6,32,45.8l38.5,38.5    c11.8,11.8,25.4,21.7,40.2,29.2l0.1,0c12.2,6.3,25.9,9.1,39.6,8.2s26.9-5.5,38.2-13.4l0.1-0.1c14.6-10.2,26.7-23.5,35.5-38.9    l0.1-0.1c7.5-13.1,13.8-26.9,18.8-41.2l0.1-0.2l8.9-25.3l0-0.1c1.4-4,3-7.9,4.9-11.8l0-0.1c3.7-7.8,9.9-14.1,17.5-18.1l0.1-0.1    c3.6-1.9,7.3-3.5,11.2-4.7l0.2,0c15.5-4.9,29.8-12.7,42.3-23l0.2-0.1c7.8-6.4,14.5-14.2,19.7-22.9l0.1-0.1    c4.1-6.7,5.5-14.7,3.9-22.4l0-0.2c-0.4-1.9-1.1-3.7-2.2-5.3c-1.1-1.6-2.5-3-4.1-4.1c-1.6-1.1-3.4-1.8-5.3-2.2s-3.9-0.4-5.8,0    c-0.8,0.1-1.6,0.3-2.4,0.7l-0.1,0c-2.8,1.1-5.3,2.5-7.7,4.3l-0.2,0.2c-4.2,3.3-8.8,6-13.8,8.1l-0.3,0.1c-3.1,1.4-6.4,2.3-9.8,2.8    h-0.1c-4.4,0.7-8.9,0.1-12.9-1.7l-0.2-0.1c-5.2-2.3-9.9-5.7-13.7-10l-0.2-0.2c-2.5-2.8-2.9-7.1-2.4-10.2s3.5-6.2,4.5-7.3    c0,0,28-29.2,28.4-29.6l48.2-50.3l7.1-7.4c28.3-29.3,56.5-58.7,84.8-88c21-21.8,42.1-43.6,63.1-65.4    c25.9-26.8,51.7-53.6,77.5-80.5l6.9-7.2c2.2-2.2,4.5-4.3,6.9-6.3c9.1-7.5,18.9-8.4,29.1-3c3.2,1.7,3.4,1.7,5.9-0.9    c9.2-9.9,17.6-20.4,24-32.4c5.3-9.9,10.7-19.7,16.5-29.3c3.5-5.8,8.9-8.9,15.9-8.5c1.9,0.1,3.8,0.1,5.8,0    c13.5-0.6,24-11.9,26-23.2C869,179.5,865.4,170.8,857.5,164.2L857.5,164.2z\" fill=\"currentColor\" />\n\t</g>\n</g>\n</svg>","keyboard":"<svg viewBox=\"0 0 1000 1000\" class=\"wr-studio-icon\" aria-hidden=\"true\" focusable=\"false\" xmlns=\"http://www.w3.org/2000/svg\">\n<g>\n</g>\n<g>\n\t<g>\n\t\t<path d=\"M252.9,142.3h-44.8c-37.1,0-67.2,30.1-67.2,67.2v582.1c0,37.1,30.1,67.2,67.2,67.2h89.6V522.9h-22.4    c-12.4,0-22.4-11.8-22.4-26.3L252.9,142.3L252.9,142.3z\" fill=\"currentColor\" />\n\t\t<path d=\"M342.5,522.9h22.4c12.4,0,22.4-11.8,22.4-26.3V142.3H432v354.2c0,14.5,10,26.3,22.4,26.3h22.4v335.8H342.5    L342.5,522.9L342.5,522.9z\" fill=\"currentColor\" />\n\t\t<path d=\"M521.5,522.9v335.8h134.3V522.9h-22.4c-12.4,0-22.4-11.8-22.4-26.3V142.3h-44.8v354.2    c0,14.5-10,26.3-22.4,26.3L521.5,522.9L521.5,522.9z\" fill=\"currentColor\" />\n\t\t<path d=\"M745.4,142.3v354.2c0,14.5-10,26.3-22.4,26.3h-22.4v335.8h89.5c37.1,0,67.2-30,67.2-67.2V209.5    c0-37.1-30-67.2-67.2-67.2H745.4L745.4,142.3z\" fill=\"currentColor\" />\n\t</g>\n</g>\n</svg>","piano":"<svg viewBox=\"0 0 1000 1000\" class=\"wr-studio-icon\" aria-hidden=\"true\" focusable=\"false\" xmlns=\"http://www.w3.org/2000/svg\">\n<g>\n</g>\n<g>\n\t<g>\n\t\t<path d=\"M585.5,639.8l12.4,180l11.7,3.3l11.7-3.7l12.4-194.6l-24.1,7.4L585.5,639.8L585.5,639.8z M249.9,721.4    l12.1,3.5l12.5-3.6l12.4-134.4l-49.4-14L249.9,721.4L249.9,721.4z M546.5,540.6l-310.7-86.2c-6.9-1.9-7.9-11.6-1.1-13.6l12-3.6    c7.4-2.2,15.1-2.2,22.5-0.1l318.4,88.5l15-4.3c16.5-4.8,28.1-13.7,32.3-27.8l-329-95.2c-6.3-1.8-9.7-7.5-9.7-14v-22.2    c0-9.7,8.4-16.7,17.7-14l324.8,93.5c2.7-16.3,13.4-34,28.3-38.6l92.5-28.4c40.8-12.5,85.9-33.1,83.9-63.3    c0,0-190.9-97.7-530.7-14.5l-23.4,5.5c-17.1,5.2-34.1,21-34.1,38.8v32.8c0,21.7-9,40.8-29.8,46.8l-48.6,14.2    c-21.4,6.2-36,25.8-36,48v53.6L525,642v-51.9C525,571.9,531.1,551,546.5,540.6L546.5,540.6L546.5,540.6z M801.6,572.6L814,721.6    l12.4,3.6l12.4-3.8L851,539C841.8,553.1,823.7,563.7,801.6,572.6L801.6,572.6L801.6,572.6z M765.2,385.7l-87.4,26.4    c-17,5.2-30.1,21-30.1,38.8v32.8c0,21.7-14.3,40.8-35.1,46.8l-46,14.2c-21.4,6.2-33.3,25.8-33.3,48v51.9l235.2-71    c42.4-12.8,75.4-28.6,91.8-64.7V320.1C843.8,359.2,807.8,372.6,765.2,385.7L765.2,385.7L765.2,385.7z\" fill=\"currentColor\" />\n\t</g>\n</g>\n</svg>","drums":"<svg viewBox=\"0 0 1000 1000\" class=\"wr-studio-icon\" aria-hidden=\"true\" focusable=\"false\" xmlns=\"http://www.w3.org/2000/svg\">\n<g>\n</g>\n<g>\n\t<g>\n\t\t<path d=\"M735.9,509.3c-3.2,0-5.8,2.6-5.8,5.8v5.8h-5.8V463h5.8c3.2,0,5.8-2.6,5.8-5.8s-2.6-5.8-5.8-5.8H568.2    c-3.2,0-5.8,2.6-5.8,5.8s2.6,5.8,5.8,5.8h5.8v27.7c14.4,11.8,26.9,25.9,36.8,41.7h119.3c0,6.4-5.2,11.6-11.6,11.6h-101    c2,3.8,3.8,7.6,5.6,11.6h14.5v142.3l-20.2,8.4c-3.1,5.8-6.4,11.3-10.1,16.7l31.1-12.9c1.7,4.3,5.8,7.5,10.8,7.5s9.1-3.1,10.8-7.5    l44.9,18.6c-2.1,2.3-2,5.8,0.2,8l1.4,1.4c1.1,1.1,2.5,1.7,4.1,1.7l17.5,0c5.3,0,7.8-6.5,3.9-10l-10.5-9.8c-2.2-2-5.4-2-7.6-0.1    l-53-22V555.6h57.8c12.7,0,23.1-10.4,23.1-23.1v-17.3C741.7,511.9,739.1,509.3,735.9,509.3L735.9,509.3z\" fill=\"currentColor\" />\n\t\t<path d=\"M169.2,723.3v-81h122.3c-0.6-5.7-0.9-11.5-0.9-17.3c0-45.5,17.6-86.9,46.3-117.9v-49.8h5.8    c3.2,0,5.8-2.6,5.8-5.8s-2.6-5.8-5.8-5.8H146.1c-3.2,0-5.8,2.6-5.8,5.8s2.6,5.8,5.8,5.8h5.8v173.5h-5.8c-3.2,0-5.8,2.6-5.8,5.8    s2.6,5.8,5.8,5.8h11.6v81c-3.2,0-5.8,2.6-5.8,5.8v23.1c0,3.2,2.6,5.8,5.8,5.8h11.6c3.2,0,5.8-2.6,5.8-5.8v-23.1    C175,725.9,172.4,723.3,169.2,723.3L169.2,723.3z\" fill=\"currentColor\" />\n\t\t<path d=\"M880.5,317.8c0-10.2-82.1-21.9-82.1-21.9c-3-6.5-11.9-11.5-23.1-12.6v-22.7c0-3.2-2.6-5.8-5.8-5.8    s-5.8,2.6-5.8,5.8v23c-10.1,1.5-18.1,6.2-20.9,12.2c0,0-82.1,11.7-82.1,21.9H880.5z M748.6,623.6L671.2,677v11.6h6.1    c3.6,0,7.2-0.7,10.5-2l70.9-27.7h21.6l44.9,18.6c-2.1,2.3-2,5.8,0.2,8l1.4,1.4c1.1,1.1,2.5,1.7,4.1,1.7l17.5,0    c5.3,0,7.8-6.5,3.9-10l-10.5-9.8c-2.2-2-5.4-2-7.6-0.1l-53-22V363.5c8.4-2,14.9-6.3,17.3-11.6c0,0,82.1-11.7,82.1-21.9H660.8    c0,10.2,82.1,21.9,82.1,21.9c2.2,4.8,7.8,8.8,15.1,11v285.2L688.5,677l60.2-41.3L748.6,623.6L748.6,623.6z\" fill=\"currentColor\" />\n\t\t<path d=\"M423.7,353.2c3.2,0,5.8-2.6,5.8-5.8s-2.6-5.8-5.8-5.8H273.3c-3.2,0-5.8,2.6-5.8,5.8s2.6,5.8,5.8,5.8v63.6    c-3.2,0-5.8,2.6-5.8,5.8s2.6,5.8,5.8,5.8h150.4c3.2,0,5.8-2.6,5.8-5.8s-2.6-5.8-5.8-5.8V353.2z\" fill=\"currentColor\" />\n\t\t<path d=\"M504.6,416.8c-3.2,0-5.8,2.6-5.8,5.8s2.6,5.8,5.8,5.8h127.2c3.2,0,5.8-2.6,5.8-5.8s-2.6-5.8-5.8-5.8v-63.6    c3.2,0,5.8-2.6,5.8-5.8s-2.6-5.8-5.8-5.8H504.6c-3.2,0-5.8,2.6-5.8,5.8s2.6,5.8,5.8,5.8L504.6,416.8L504.6,416.8z\" fill=\"currentColor\" />\n\t\t<path d=\"M493,376.3h-17.4c0-6.4-5.2-11.6-11.6-11.6s-11.6,5.2-11.6,11.6h-17.4v11.6h17.4v64c3.8-0.2,7.7-0.4,11.6-0.4    s7.7,0.1,11.6,0.4v-64H493V376.3z\" fill=\"currentColor\" />\n\t\t<g>\n\t\t\t\n\t\t\t\t<rect x=\"586.3\" y=\"723.1\" transform=\"matrix(0.7071 -0.7071 0.7071 0.7071 -359.5967 639.475)\" width=\"11.6\" height=\"61.5\" fill=\"currentColor\" />\n\t\t\t<path d=\"M628.6,786.8l-17.5,0c-1.5,0-3-0.6-4.1-1.7l-1.4-1.4c-2.3-2.3-2.3-5.9,0-8.2l8.3-8.3c2.2-2.2,5.7-2.3,8-0.2     l10.5,9.8C636.4,780.4,633.9,786.9,628.6,786.8z\" fill=\"currentColor\" />\n\t\t\t\n\t\t\t\t<rect x=\"305.4\" y=\"748\" transform=\"matrix(0.7071 -0.7071 0.7071 0.7071 -434.5667 458.4894)\" width=\"61.5\" height=\"11.6\" fill=\"currentColor\" />\n\t\t\t<path d=\"M299.7,786.8l17.5,0c1.5,0,3-0.6,4.1-1.7l1.4-1.4c2.3-2.3,2.3-5.9,0-8.2l-8.3-8.3c-2.2-2.2-5.7-2.3-8-0.2     l-10.5,9.8C291.9,780.4,294.4,786.9,299.7,786.8z\" fill=\"currentColor\" />\n\t\t\t<path d=\"M464.1,463c-89.4,0-161.9,72.5-161.9,161.9s72.5,161.9,161.9,161.9S626.1,714.4,626.1,625     S553.6,463,464.1,463L464.1,463z M464.1,758c-24,0-43.4-19.4-43.4-43.4s19.4-43.4,43.4-43.4s43.4,19.4,43.4,43.4     S488.1,758,464.1,758z\" fill=\"currentColor\" />\n\t\t</g>\n\t</g>\n</g>\n</svg>","mixer":"<svg viewBox=\"0 0 1000 1000\" class=\"wr-studio-icon\" aria-hidden=\"true\" focusable=\"false\" xmlns=\"http://www.w3.org/2000/svg\"><g /><g><g><path d=\"M691.04,484.58c-35.37,0-64.14-28.64-64.14-64.14s28.76-64.14,64.14-64.14,64.14,28.76,64.14,64.14-28.64,64.14-64.14,64.14Zm38.99,239.74c0,21.58-17.38,39.27-39.11,39.27s-38.96-17.68-38.96-39.27v-226.74c11.69,6.15,25.02,9.44,39.11,9.44s27.27-3.29,38.96-9.28v226.59Zm-229.48-79.3c-35.37,0-64.14-28.64-64.14-64.14s28.76-64.14,64.14-64.14,64.14,28.76,64.14,64.14-28.61,64.14-64.14,64.14Zm39.02,79.3c0,21.58-17.38,39.27-39.11,39.27s-38.96-17.68-38.96-39.27v-66.24c11.69,6,25.02,9.44,39.11,9.44s27.27-3.29,38.96-9.44v66.24Zm-229.51-160.9c-35.37,0-64.14-28.64-64.14-64.14s28.76-64.14,64.14-64.14,64.14,28.76,64.14,64.14c.03,35.49-28.61,64.14-64.14,64.14Zm39.02,160.9c0,21.58-17.38,39.27-39.11,39.27s-38.96-17.68-38.96-39.27v-147.9c11.69,6.15,25.02,9.44,39.11,9.44s27.27-3.29,38.96-9.28v147.75Zm-78.08-447.6c0-21.73,17.53-39.27,38.96-39.27,10.78,0,20.52,4.35,27.73,11.54,7.03,7.03,11.38,16.77,11.38,27.73v145.34c-11.69-6.15-25.02-9.44-38.96-9.44s-27.43,3.29-39.11,9.44v-145.34Zm190.48,0c0-21.73,17.53-39.27,38.96-39.27,10.78,0,20.52,4.35,27.73,11.54,7.03,7.03,11.38,16.77,11.38,27.73v227.02c-11.69-6.15-24.87-9.44-38.96-9.44s-27.43,3.44-39.11,9.44v-227.02Zm190.45,0c0-21.73,17.53-39.27,38.96-39.27,10.78,0,20.67,4.35,27.73,11.54,7.03,7.03,11.38,16.77,11.38,27.73v66.39c-11.69-6-24.87-9.28-38.96-9.28s-27.43,3.29-39.11,9.44v-66.54Zm106.63-135.85H242.51c-56.13,0-101.6,45.48-101.6,101.6V758.5c0,56.16,45.48,101.64,101.6,101.64H758.55c56.16,0,101.64-45.48,101.64-101.6V242.47c0-56.13-45.48-101.6-101.6-101.6Z\" fill=\"currentColor\" /></g></g></svg>","computer":"<svg viewBox=\"0 0 1000 1000\" fill-rule=\"evenodd\" clip-rule=\"evenodd\" stroke-linejoin=\"round\" stroke-miterlimit=\"2\" class=\"wr-studio-icon\" aria-hidden=\"true\" focusable=\"false\" xmlns=\"http://www.w3.org/2000/svg\">\n    <g>\n        <g>\n            <path d=\"M188.3,199.9L812.2,199.9L812.2,585.1L188.3,585.1L188.3,199.9ZM527.1,636.4L527,636.2L526.9,635.9L526.8,635.5L526.7,635.4L526.3,634.4L526.2,634.3L526,634L525.9,633.7L525.6,633.1L525.4,632.6L525.4,632.5L524.8,631.3L524.7,631.2L524.4,630.8L524.4,630.7L524.1,630.3L524,630.1L523.8,629.9L522.9,628.7L522.8,628.6L522.6,628.3L522,628L521.9,627.8L519.6,625.5L519.2,625.2L518.6,624.6L517.4,623.7L517.2,623.5L516.6,623.2L516.5,623.2L516,622.9L515.2,622.5L514.9,622.3L514.8,622.2L513.8,621.8L513.7,621.7L513.4,621.6L513.1,621.4L512.9,621.3L511.9,620.9L511.8,620.8L511.4,620.7L511.2,620.6L510.4,620.4L509.9,620.2L509.8,620.2L509.3,620.1L509.1,620L508.8,619.9L508.4,619.8L508.3,619.8L507.2,619.5L507,619.5L506.6,619.4L506.3,619.3L506.1,619.3L505.6,619.2L505.5,619.2L505,619.1L504.9,619.1L504.5,619L504,619L503.5,618.9L497.6,618.9L497.1,619L496.6,619L496.2,619.1L496.1,619.1L495.6,619.2L495.5,619.2L495,619.3L494.8,619.3L494.5,619.4L494.1,619.5L493.9,619.5L492.8,619.8L492.7,619.8L492.3,619.9L492,620L491.8,620.1L491.3,620.2L491.2,620.2L490.7,620.4L489.9,620.6L489.7,620.7L489.3,620.8L489.2,620.9L488.2,621.3L488,621.4L487.7,621.6L487.4,621.7L487.3,621.8L486.3,622.2L486.2,622.3L485.9,622.5L485.1,622.9L484.6,623.2L484.5,623.2L483.9,623.5L483.7,623.7L482.5,624.6L481.9,625.2L481.5,625.5L478.8,628.2L478.6,628.5L478.5,628.6L477.6,629.8L477.4,630L477.3,630.2L477,630.6L477,630.7L476.7,631.1L476.6,631.2L476,632.4L476,632.5L475.8,633L475.5,633.6L475.4,633.9L475.2,634.2L475.1,634.3L474.7,635.3L474.6,635.4L474.5,635.8L474.4,636.1L474.3,636.3C473.1,639.5 472.4,643 472.4,646.6C472.4,662.5 485.3,675.4 501.2,675.4C517.1,675.4 530,662.5 530,646.6C530,642.9 529.3,639.5 528.1,636.3L527.1,636.3L527.1,636.4ZM172.2,151.9L828.1,151.9C845.7,151.9 860.1,166.3 860.1,183.9L860.1,676.4C860.1,694 845.7,708.4 828.1,708.4L563.9,708.4C567.2,737.3 574.2,766.2 586.1,795.2L660,795.2L660,843.2L340.4,843.2L340.4,795.2L414.3,795.2C426.2,766.3 433.3,737.4 436.5,708.4L172.3,708.4C154.7,708.4 140.3,694 140.3,676.4L140.3,183.9C140.3,166.3 154.7,151.9 172.2,151.9Z\" fill=\"currentColor\" />\n        </g>\n    </g>\n</svg>"};
  function rosterIcon(label, emoji) {
    var key = /主领|人声/.test(label) ? 'mic'
      : /伴唱|合唱/.test(label) ? 'choir'
      : /电吉他/.test(label) ? 'electric-guitar'
      : /贝斯|貝斯/.test(label) ? 'bass'
      : /民谣|木吉他|吉他/.test(label) ? 'guitar'
      : /键盘|鍵盤/.test(label) ? 'keyboard'
      : /钢琴|鋼琴|乐器/.test(label) ? 'piano'
      : /鼓/.test(label) ? 'drums'
      : /音控|调音/.test(label) ? 'mixer'
      : /投影/.test(label) ? 'computer' : null;
    if (!key) return ymIconOrEmoji(emoji);
    var holder = document.createElement('span');
    holder.innerHTML = YM_ROSTER_ICONS[key];
    return holder.firstElementChild;
  }

  function buildRoster() {
    if (!C.sheetName) return null;
    var API_URL = C.apiBase + '?sheet=' + encodeURIComponent(C.sheetName);
    var data = {}, isAdmin = false, curView = '所有';

    var root    = div('wr-root');
    var tabsWrap= div('wr-tabs-wrap');
    var tabs    = div('wr-tabs');
    var card    = div('wr-card ym-tilt ym-reveal');
    var head    = div('wr-head');
    var titleEl = el('div',{class:'wr-title',text:'所有服侍分工'});
    var acts    = div('wr-actions');
    var content = div('');
    var saveBtn = el('button',{text:'💾 保存',style:'display:none'});

    var lockBtn = el('button',{text:'🔒 管理员'});
    acts.appendChild(lockBtn);
    acts.appendChild(saveBtn);
    head.appendChild(titleEl);
    head.appendChild(acts);
    card.appendChild(head);
    card.appendChild(content);

    var tabDefs = [
      {label:'📋 所有', view:'所有'},
      {label:'🎤 人声', view:'🎤'},
      {label:'🎹 乐器', view:'🎹'},
      {label:'🎛️ 音控', view:'🎛️'},
    ];
    var rosterIndicator;
    tabDefs.forEach(function(td){
      var parts = ymSplitLabel(td.label);
      var t = el('a',{class:'wr-tab'+(td.view==='所有'?' active':'')});
      var ic = rosterIcon(parts.text, parts.emoji); if(ic) t.appendChild(ic);
      t.appendChild(el('span',{text: parts.text}));
      t.addEventListener('click', function(){
        tabs.querySelectorAll('.wr-tab').forEach(function(x){x.classList.remove('active')});
        t.classList.add('active');
        if (rosterIndicator) rosterIndicator.sync(t);
        curView = td.view;
        render();
      });
      tabs.appendChild(t);
    });
    rosterIndicator = attachSlidingIndicator(tabs, '.wr-tab', 'wr-tab-indicator');

    tabsWrap.appendChild(tabs);
    root.appendChild(tabsWrap);
    root.appendChild(card);

    function teamClass(g){
      if(g.indexOf('🎤')>=0 || g.indexOf('人声')>=0) return 'wr-team-a';
      if(g.indexOf('🎹')>=0 || g.indexOf('乐器')>=0) return 'wr-team-b';
      if(g.indexOf('🎛')>=0 || g.indexOf('音控')>=0) return 'wr-team-c';
      return 'wr-team-a';
    }

    function render(){
      content.innerHTML = '';
      titleEl.textContent = curView === '所有' ? '所有服侍分工' : '服侍分工';
      var groups = Object.keys(data).filter(function(k){ return curView==='所有'||k.includes(curView); });
      groups.forEach(function(g, gi){
        var grp = el('div',{class:'wr-group wr-group-anim '+teamClass(g)});
        grp.style.animationDelay = Math.min(gi * 35, 140) + 'ms';
        var gp = ymSplitLabel(g);
        var filled = 0;
        Object.values(data[g]).forEach(function(arr){ (arr||[]).forEach(function(n){ if(String(n).trim()) filled++; }); });
        grp.appendChild(el('div',{class:'wr-group-hd'},[
          el('span',{class:'wr-group-ic'},[ rosterIcon(gp.text, gp.emoji) ]),
          el('span',{class:'wr-group-nm', text: gp.text || g}),
          el('span',{class:'wr-group-ct', text: filled + ' 人'}),
        ]));
        var grid = div('wr-grid');
        Object.entries(data[g]).forEach(function(entry, si){
          var role = entry[0], arr = entry[1] || [];
          var rp = ymSplitLabel(role);
          var sec  = div('wr-section ym-reveal');
          var stitle = div('wr-section-title');
          var rIc = rosterIcon(rp.text, rp.emoji);
          if(rIc){ if(rIc.tagName === 'svg'){ rIc.classList.add('ym-ic-pop'); rIc.style.animationDelay = (0.035 * si + 0.05).toFixed(2) + 's'; } stitle.appendChild(rIc); }
          stitle.appendChild(el('span',{text: rp.text || role}));
          sec.appendChild(stitle);
          var people = div('wr-people');
          arr.forEach(function(name,i){
            var row = div('wr-name');
            var initial = String(name||'').trim().charAt(0);
            var av = el('span',{class:'wr-avatar'+(initial?'':' empty'), text: initial || '·'});
            row.appendChild(av);
            var inp = el('input',{placeholder:'填写名字'}); inp.value=name; inp.disabled=!isAdmin;
            inp.addEventListener('input',function(e){
              arr[i]=e.target.value;
              var v=String(e.target.value||'').trim().charAt(0);
              av.textContent = v || '·';
              av.className = 'wr-avatar'+(v?'':' empty');
            });
            row.appendChild(inp);
            if(isAdmin){ var del=el('button',{text:'×','aria-label':'删除'}); del.onclick=function(){arr.splice(i,1);render();}; row.appendChild(del); }
            people.appendChild(row);
          });
          sec.appendChild(people);
          if(isAdmin){ var add=el('div',{class:'add-btn',text:'+ 新增'}); add.onclick=function(){arr.push('');render();}; sec.appendChild(add); }
          grid.appendChild(sec);
        });
        grp.appendChild(grid);
        content.appendChild(grp);
      });

      // 回填聚会流程「主领 ·」占位（数据在本表：角色名含「主领」的第一个非空名字）
      var leadSlot = document.querySelector('[data-ym-lead-slot]');
      if (leadSlot) {
        var lead = '';
        Object.keys(data).some(function(g){
          return Object.keys(data[g]||{}).some(function(role){
            if (role.indexOf('主领') < 0) return false;
            var n = (data[g][role]||[]).map(function(x){return String(x||'').trim();}).filter(Boolean)[0];
            if (n) { lead = n; return true; }
            return false;
          });
        });
        if (lead) { leadSlot.textContent = '主领 · ' + lead; leadSlot.style.display = ''; }
      }
    }

    lockBtn.onclick = function(){
      var pwd = prompt('管理员密码'); if(!pwd) return;
      isAdmin = true; saveBtn.style.display='inline-block'; render();
    };
    saveBtn.onclick = function(){
      var pwd = prompt('再次输入管理员密码'); if(!pwd) return;
      var url = C.apiBase+'?save=1&sheet='+encodeURIComponent(C.sheetName)+'&password='+encodeURIComponent(pwd)+'&data='+encodeURIComponent(JSON.stringify(data));
      fetch(url).then(function(r){return r.text()}).then(function(t){
        if(t==='ok') alert('已保存'); else if(t==='denied') alert('密码错误'); else alert('保存失败');
      });
    };

    fetch(API_URL).then(function(r){return r.json()}).then(function(d){ data=d||{}; render(); });
    return root;
  }

  /* ══════════════ Jianpu helpers ══════════════ */
  function getVoltaStartLabel(nStr){
    if(!nStr)return '';
    var m=nStr.match(/\[v:([^\]\s]+)\]/);
    if(m&&m[1])return m[1];
    if(nStr.indexOf('[v1')>=0)return '1';
    if(nStr.indexOf('[v2')>=0)return '2';
    return '';
  }
  function hasVoltaEnd(nStr){
    return !!(nStr&&nStr.indexOf(']v')>=0);
  }
  /* 检查从 startIdx 起的房子线是否在当前格或后续格（遇到下一个房子线起点前）有显式 ]v 收口；
     若无 ]v 收口，则房子线只覆盖当前打开它的这一格，且保持未关闭状态（右侧不画下折线）。 */
  function voltaHasMatchingEnd(segs,startIdx){
    if(!segs||startIdx<0||startIdx>=segs.length)return false;
    if(hasVoltaEnd(segs[startIdx]&&segs[startIdx].n))return true;
    for(var k=startIdx+1;k<segs.length;k++){
      var sg=segs[k];
      if(!sg||!segIsRenderableBlock(sg)||segIsLabelBlock(sg))continue;
      if(getVoltaStartLabel(sg.n))return false;
      if(hasVoltaEnd(sg.n))return true;
    }
    return false;
  }
  function normalizeTimeSignValue(sig){
    var m=String(sig||'').trim().replace(/\s+/g,'').replace(/\uFF0F/g,'/').match(/^(\d{1,2})\/(\d{1,2})$/);
    return m?(m[1]+'/'+m[2]):'';
  }
  function extractInlineTimeSignToken(tok){
    var m=String(tok||'').trim().match(/^\[(?:ts|timesign|meter):([^\]]+)\]$/i);
    return m?normalizeTimeSignValue(m[1]):'';
  }
  function getSegInlineTimeSign(seg){
    if(!seg)return'';
    return normalizeTimeSignValue(seg.timeSign||seg.ts||seg.meter||'');
  }
  /* 导航记号可与任意小节线组合：写法 = 小节线token + 记号名 连写，如 ||coda、:|fine、|:|segno。
     单写 coda/dc/... 时用各自的默认小节线（向后兼容）。不用正则(musictool 模板内禁反斜杠)。 */
  function barNavOf(tok){
    var NAVS={fine:'||/',dc:'||',ds:'||',coda:'|',segno:'|'};
    var t=String(tok||'');
    for(var n in NAVS){
      if(t.length>=n.length&&t.slice(-n.length)===n){
        var pre=t.slice(0,t.length-n.length);
        if(pre==='')return {bar:NAVS[n],nav:n};
        if(pre==='|'||pre==='||'||pre==='||/'||pre==='|]'||pre==='|:'||pre===':|'||pre==='|:|')return {bar:pre,nav:n};
      }
    }
    return {bar:t,nav:''};
  }
  function isBarlineTok(tok){
    var b=barNavOf(tok).bar;
    return b==='|'||b==='||'||b==='||/'||b==='|]'||b==='|:'||b===':|'||b==='|:|';
  }
  function makeBarline(tok){
    var _bn=barNavOf(tok),bar=_bn.bar,nav=_bn.nav;
    var o=document.createElement('span');o.className='jp-bar';
    o.style.cssText='display:inline-flex;flex-direction:column;align-items:flex-start;vertical-align:bottom;';
    var top=document.createElement('span');top.className='jp-bar-top';top.style.height='12px';o.appendChild(top);
    var mid=document.createElement('span');mid.className='jp-bar-mid';mid.style.cssText='display:inline-flex;align-items:stretch;height:26px;';
    function thin(){var l=document.createElement('span');l.className='jp-bar-stroke';l.style.cssText='width:1.5px;background:currentColor;flex-shrink:0;';return l;}
    function thick(){var l=document.createElement('span');l.className='jp-bar-stroke';l.style.cssText='width:3.5px;background:currentColor;flex-shrink:0;';return l;}
    function gap(px){var g=document.createElement('span');g.style.cssText='width:'+px+'px;flex-shrink:0;';return g;}
    function dots(){var d=document.createElement('span');d.style.cssText='display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;width:6px;flex-shrink:0;';var d1=document.createElement('span');d1.style.cssText='width:3px;height:3px;border-radius:50%;background:currentColor;';var d2=document.createElement('span');d2.style.cssText='width:3px;height:3px;border-radius:50%;background:currentColor;';d.appendChild(d1);d.appendChild(d2);return d;}
    if(bar==='|'){mid.appendChild(thin());}
    else if(bar==='||'){mid.appendChild(thin());mid.appendChild(gap(2));mid.appendChild(thin());}
    else if(bar==='||/'||bar==='|]'){mid.appendChild(thin());mid.appendChild(gap(2));mid.appendChild(thick());}
    else if(bar==='|:'){mid.appendChild(thick());mid.appendChild(gap(1.5));mid.appendChild(thin());mid.appendChild(gap(3));mid.appendChild(dots());}
    else if(bar===':|'){mid.appendChild(dots());mid.appendChild(gap(3));mid.appendChild(thin());mid.appendChild(gap(1.5));mid.appendChild(thick());}
    else if(bar==='|:|'){mid.appendChild(dots());mid.appendChild(gap(3));mid.appendChild(thin());mid.appendChild(gap(1.5));mid.appendChild(thick());mid.appendChild(gap(2));mid.appendChild(thick());mid.appendChild(gap(1.5));mid.appendChild(thin());mid.appendChild(gap(3));mid.appendChild(dots());}
    else if(nav==='coda'||nav==='segno'){mid.appendChild(thin());}
    o.appendChild(mid);
    var bot=document.createElement('span');bot.className='jp-bar-bot';bot.style.height='16px';o.appendChild(bot);
    // 导航记号：Coda=椭圆十字SVG；Segno=官方 Bravura 字形(U+E047)；Fine/D.C./D.S.=双线下方斜体标签
    if(nav==='coda'||nav==='segno'){
      top.style.cssText='display:flex;align-items:flex-end;justify-content:center;height:22px;line-height:1;';
      if(nav==='coda'){
        top.innerHTML='<svg viewBox="0 0 26 30" width="18" height="18" style="display:block;overflow:visible"><ellipse cx="13" cy="15" rx="6.4" ry="9.4" fill="none" stroke="currentColor" stroke-width="1.7"/><line x1="13" y1="2.6" x2="13" y2="27.4" stroke="currentColor" stroke-width="1.7"/><line x1="2.6" y1="15" x2="23.4" y2="15" stroke="currentColor" stroke-width="1.7"/></svg>';
      }else{ top.innerHTML='<svg viewBox="4 -759 546 786" width="10" height="14" style="display:block;overflow:visible"><path transform="scale(1,-1)" d="M135 665C141 665 148 663 151 652L153 645C160 618 175 559 226 559C267 559 295 583 295 626C295 641 292 657 287 673C271 719 204 736 153 736C83 736 4 650 4 551C4 527 9 502 20 477C52 404 197 315 205 312C209 310 211 308 211 304C211 300 209 295 205 288C198 274 54 15 54 15C52 11 51 6 51 2C51 -14 63 -27 79 -27C89 -27 99 -21 104 -12C104 -12 259 268 262 274C262 273 270 279 274 279C289 276 489 217 489 122C489 83 465 57 431 52L428 51C407 51 390 65 390 96V107C390 145 365 173 337 173C333 173 329 172 325 171C288 162 254 146 254 106C254 45 316 -8 375 -8C388 -8 402 -6 417 -1C497 26 550 91 550 174C550 183 549 193 548 203C533 313 375 402 363 408C351 415 346 419 346 424C346 426 347 428 348 430C353 438 508 717 508 717C511 722 512 726 512 731C512 747 499 759 484 759C474 759 464 754 459 745C459 745 300 458 294 449C291 444 289 441 285 441C282 441 279 442 275 444C266 447 115 505 89 550C83 561 75 582 75 603C75 630 87 658 129 665ZM415 466C415 435 441 409 472 409C504 409 529 435 529 466C529 498 504 523 472 523C441 523 415 498 415 466ZM140 264C140 295 115 321 83 321C52 321 26 295 26 264C26 232 52 207 83 207C115 207 140 232 140 264Z" fill="currentColor"/></svg>'; }
      o.style.alignItems='center';
    } else if(nav==='fine'||nav==='dc'||nav==='ds'){
      bot.textContent=(nav==='fine')?'Fine':(nav==='dc'?'D.C.':'D.S.');
      bot.style.cssText='display:flex;align-items:flex-start;justify-content:center;height:16px;font-family:"Noto Serif SC",Georgia,serif;font-style:italic;font-size:9.5px;line-height:1;white-space:nowrap;padding-top:2px;';
      o.style.alignItems='center';
    }
    if(nav){o.setAttribute('data-jp-nav-base-height',top.style.height||'22px');o.setAttribute('data-jp-nav',nav);o.setAttribute('data-jp-nav-above',(nav==='coda'||nav==='segno')?'1':'0');}
    return o;
  }
/* CECP-CHORD-HEIGHT-BEGIN
   三个渲染器使用同一条和弦高度线，只按实际音符、弧线、导航记号和房子避让。
   编辑器 srcdoc 内联块，禁止反斜杠及反引号。 */
function scoreHeightRows(scope){
  if(!scope)return [];
  var rows=[].slice.call(scope.querySelectorAll('.prev-row'));
  if(scope.matches&&scope.matches('.prev-row'))rows.unshift(scope);
  return rows;
}
function scoreHeightScale(el){var r=el.getBoundingClientRect();return el.offsetWidth?r.width/el.offsetWidth:1;}
function scoreNormalizeNotes(scope){
  scoreHeightRows(scope).forEach(function(row){
    row.style.setProperty('--volta-rail','0px');
    row.style.setProperty('--row-lyric-height','0px');
    var lyricHeight=0;
    [].forEach.call(row.querySelectorAll('.p-lyric'),function(lyric){lyricHeight=Math.max(lyricHeight,lyric.offsetHeight);});
    if(lyricHeight)row.style.setProperty('--row-lyric-height',lyricHeight+'px');
    row.style.setProperty('--row-note-height','0px');
    var height=0;
    [].forEach.call(row.querySelectorAll('.p-n'),function(lane){height=Math.max(height,lane.offsetHeight);});
    if(height)row.style.setProperty('--row-note-height',height+'px');
  });
}
function scoreResetChordHeight(scope){
  scoreHeightRows(scope).forEach(function(row){
    if(row.cecpChordPaddingTop!=null){row.style.paddingTop=row.cecpChordPaddingTop;delete row.cecpChordPaddingTop;}
    [].forEach.call(row.querySelectorAll('.p-chord'),function(chord){chord.style.marginBottom='';});
  });
}
function scoreHeightObstacles(row){
  var rects=[];
  [].forEach.call(row.querySelectorAll('.jp-num,.jp-plain-sym,.jp-dot-top > span,.jp-grace-num,.jp-grace-dot-top > span,.jp-navmark svg,[data-jp-nav-above="1"] .jp-bar-top svg,.strict-arc-svg > div,.strict-arc-svg path,.strict-arc-svg text,.strict-arc-tup text'),function(el){var r=el.getBoundingClientRect();if(r.width&&r.height)rects.push(r);});
  [].forEach.call(row.querySelectorAll('.jp-slur,.jp-slur-open,.jp-slur-close,.jp-tie'),function(group){
    var r=group.getBoundingClientRect(),s=scoreHeightScale(group),ps=getComputedStyle(group,'::before');
    if(ps.content==='none')return;
    function length(value){return String(value).indexOf('%')>=0?(parseFloat(value)||0)*group.offsetWidth/100:parseFloat(value)||0;}
    var left=r.left+length(ps.left)*s,right=group.classList.contains('jp-tie')?left+length(ps.width)*s:r.right-length(ps.right)*s;
    if(right>left)rects.push({left:left,right:right,top:r.top+length(ps.top)*s});
  });
  return rects;
}
function scoreHasVisibleText(str){
  var s=String(str==null?'':str);
  for(var i=0;i<s.length;i++){
    var c=s.charCodeAt(i);
    if(c>32&&c!==160&&c!==12288&&c!==12644)return true;
  }
  return false;
}
function scoreVoltaVerse(label){
  var s=String(label||''),i,c,d='';
  for(i=0;i<s.length;i++){
    c=s.charCodeAt(i);
    if(c>=49&&c<=57){
      while(i<s.length){
        c=s.charCodeAt(i);
        if(c>=48&&c<=57){d+=s.charAt(i);i++;}
        else break;
      }
      return d;
    }
  }
  var idx=s.indexOf('第');
  if(idx>=0&&idx+1<s.length){
    var cn='一二三四五六七八九'.indexOf(s.charAt(idx+1));
    if(cn>=0)return String(cn+1);
  }
  return '';
}
function scoreApplyVoltaVerse(house){
  if(!house||!house.dataset)return;
  var verse=house.hasAttribute('data-v')?scoreVoltaVerse(house.dataset.v):(house.dataset.verse||'');
  if(!verse){
    delete house.dataset.verse;
    delete house.dataset.voltaMulti;
    house.style.removeProperty('--volta-ink');
    return;
  }
  house.dataset.verse=verse;
  var hasPrimary=false,hasExtra=false;
  [].forEach.call(house.querySelectorAll('.p-lyric'),function(el){
    if(el.hasAttribute('data-lyric-pad')||!scoreHasVisibleText(el.textContent))return;
    if(el.classList.contains('p-lyric2')||el.classList.contains('p-lyric3')||el.classList.contains('p-lyric4')||el.classList.contains('p-lyric-extra')){
      hasExtra=true;
    }else{
      hasPrimary=true;
    }
  });
  if(hasPrimary&&hasExtra)house.dataset.voltaMulti='1';
  else delete house.dataset.voltaMulti;
  var palette=getComputedStyle(house.closest('.prev-row')||house);
  var n=parseInt(verse,10),ink='';
  if(n===1){
    ink=palette.getPropertyValue('--ym-ink').trim()||palette.getPropertyValue('--text').trim()||palette.getPropertyValue('--ink').trim();
  }else if(n>=2&&n<=4){
    ink=palette.getPropertyValue('--ym-ly'+n).trim()||palette.getPropertyValue('--ly'+n).trim();
  }else if(n>=5){
    var lgt=palette.getPropertyValue('--lyric-extra-lightness').trim()||'29%';
    ink='hsl('+((25+(n-5)*53)%360)+',65%,'+lgt+')';
  }
  if(ink)house.style.setProperty('--volta-ink',ink);
  else house.style.removeProperty('--volta-ink');
}
function scoreHeightHouses(row,obstacles){
  var rails=[],items=[];
  [].forEach.call(row.querySelectorAll('.prev-volta,.jp-volta'),scoreApplyVoltaVerse);
  var houses=[].slice.call(row.querySelectorAll('.prev-volta,.jp-volta')).filter(function(h){
    return !h.parentElement||!h.parentElement.closest('.prev-volta,.jp-volta');
  });
  houses.forEach(function(house){
    delete house.dataset.joined;
    var allAtoms=house.querySelectorAll('.jp-wrap,.jp-plain,.jp-bar');
    var first=null,last=null;
    for(var fi=0;fi<allAtoms.length;fi++){if(!allAtoms[fi].classList.contains('jp-sp')){first=allAtoms[fi];break;}}
    for(var ai=allAtoms.length-1;ai>=0;ai--){if(!allAtoms[ai].classList.contains('jp-sp')){last=allAtoms[ai];break;}}
    var box=house.getBoundingClientRect(),scale=scoreHeightScale(house);
    var leftIn=0,rightIn=0;
    if(first&&first!==last&&first.classList.contains('jp-bar')&&scale){
      var fs=first.querySelectorAll('.jp-bar-stroke');
      if(fs.length){
        var fs0=fs[0].getBoundingClientRect(),fs1=fs[fs.length-1].getBoundingClientRect();
        leftIn=Math.max(0,((fs0.left+fs1.right)/2-box.left)/scale-0.75);
      }
    }
    var strokes=(last&&last.classList.contains('jp-bar'))?last.querySelectorAll('.jp-bar-stroke'):[];
    if(strokes.length&&scale){
      var s0=strokes[0].getBoundingClientRect(),s1=strokes[strokes.length-1].getBoundingClientRect();
      var barCenterX=(s0.left+s1.right)/2;
      var closed=house.classList.contains('closed')||house.classList.contains('v-close');
      rightIn=Math.max(0,(box.right-barCenterX)/scale-(closed?0.75:0));
    }
    house.style.setProperty('--volta-left',leftIn.toFixed(3)+'px');
    house.style.setProperty('--volta-right',rightIn.toFixed(3)+'px');
  });
  houses.forEach(function(house,index){
    if(!index)return;
    var previous=houses[index-1],scale=scoreHeightScale(house);
    if(previous&&previous.nextElementSibling===house&&scale){
      var before=getComputedStyle(previous,'::before'),previousScale=scoreHeightScale(previous)||1;
      var divider=parseFloat(before.borderRightWidth)||0;
      var join=previous.getBoundingClientRect().right-((parseFloat(before.right)||0)+divider/2)*previousScale;
      house.style.setProperty('--volta-left',((join-house.getBoundingClientRect().left)/scale-(divider?0:0.75)).toFixed(3)+'px');
      if(divider)house.dataset.joined='1';
    }
  });
  [].slice.call(row.querySelectorAll('.prev-volta,.jp-volta')).reverse().forEach(function(house){
    var r=house.getBoundingClientRect(),s=scoreHeightScale(house),ceiling=Infinity;
    obstacles.concat(rails).forEach(function(o){if(o.left<r.right&&o.right>r.left)ceiling=Math.min(ceiling,o.top);});
    if(!isFinite(ceiling)||!s)return;
    var top=ceiling-12*s;
    items.push({house:house,r:r,s:s,top:top});
    rails.push({left:r.left,right:r.right,top:top});
  });
  if(!items.length)return rails;
  var unifiedTop=Infinity;
  items.forEach(function(it){if(it.top<unifiedTop)unifiedTop=it.top;});
  items.forEach(function(it,idx){
    it.house.style.setProperty(it.house.classList.contains('jp-volta')?'--jp-volta-top':'--volta-top',((unifiedTop-it.r.top)/it.s).toFixed(3)+'px');
    rails[idx].top=unifiedTop;
  });
  return rails;
}
var scoreChordMeasureContext;
function scoreChordInk(chord,scale){
  var range=document.createRange();range.selectNodeContents(chord);
  var r=range.getBoundingClientRect();if(!r.height)r=chord.getBoundingClientRect();
  var stacks=chord.querySelectorAll('.p-chord-stk'),last=stacks.length?stacks[stacks.length-1]:chord;
  var text=last.querySelector('.chord-chip')||last,cs=getComputedStyle(text),descent=0,inkDescent=0;
  if(!scoreChordMeasureContext)scoreChordMeasureContext=document.createElement('canvas').getContext('2d');
  if(scoreChordMeasureContext){
    scoreChordMeasureContext.font=cs.font||cs.fontWeight+' '+cs.fontSize+' '+cs.fontFamily;
    var metrics=scoreChordMeasureContext.measureText(text.textContent||'');
    if(isFinite(metrics.fontBoundingBoxDescent)&&isFinite(metrics.actualBoundingBoxDescent)){
      descent=metrics.fontBoundingBoxDescent;inkDescent=Math.max(0,metrics.actualBoundingBoxDescent);
    }
  }
  return {baseline:r.bottom-descent*scale,descent:inkDescent};
}
function scoreLayoutChordRows(scope){
  scoreHeightRows(scope).forEach(function(row){
    if(!row.isConnected||!row.querySelector('.p-n'))return;
    var s=scoreHeightScale(row);if(!s)return;
    var obstacles=scoreHeightObstacles(row),rails=scoreHeightHouses(row,obstacles),ceiling=Infinity;
    obstacles.concat(rails).forEach(function(o){ceiling=Math.min(ceiling,o.top);});
    if(!isFinite(ceiling))return;
    var labelBand=0;
    [].forEach.call(row.querySelectorAll('.sec-label-holder .sec-label'),function(tag){labelBand=Math.max(labelBand,tag.offsetHeight+6);});
    var chords=[],inkDescent=0;
    [].forEach.call(row.querySelectorAll('.p-chord'),function(chord){var ink=scoreChordInk(chord,s);inkDescent=Math.max(inkDescent,ink.descent);chords.push({chord:chord,ink:ink});});
    var target=ceiling-(3+labelBand+inkDescent)*s;
    var anchor=row.querySelector('.jp-num,.jp-plain-sym'),oldTop=anchor?anchor.getBoundingClientRect().top-row.getBoundingClientRect().top:0;
    var changes=[];
    chords.forEach(function(item){
      var margin=parseFloat(getComputedStyle(item.chord).marginBottom)||0;
      changes.push({chord:item.chord,margin:margin+(item.ink.baseline-target)/s});
    });
    changes.forEach(function(change){change.chord.style.marginBottom=change.margin.toFixed(3)+'px';});
    if(!chords.length){
      var inset=(row.getBoundingClientRect().top-ceiling)/s+2;
      if(inset>0){
        if(row.cecpChordPaddingTop==null)row.cecpChordPaddingTop=row.style.paddingTop;
        row.style.paddingTop=((parseFloat(getComputedStyle(row).paddingTop)||0)+inset).toFixed(3)+'px';
      }
    }
    var delta=anchor?(anchor.getBoundingClientRect().top-row.getBoundingClientRect().top-oldTop)/s:0;
    if(Math.abs(delta)>.01){[].forEach.call(row.querySelectorAll('.strict-arc-svg'),function(host){host.style.top=((parseFloat(host.style.top)||0)+delta).toFixed(3)+'px';});}
    scoreHeightHouses(row,scoreHeightObstacles(row));
    [].forEach.call(row.querySelectorAll('.sec-label-holder'),function(holder){if(holder.cecpPlaceSecLabel)holder.cecpPlaceSecLabel(true);});
  });
}
/* CECP-CHORD-HEIGHT-END */
/* CECP-JP-NAVIGATION-BEGIN
   与 youth / musictool / musiclib 同步。此块在编辑器 srcdoc 中，禁止反斜杠及反引号。
   反复圆点不参与导航记号的中心计算；上方记号为经过它的连音线留出空间。 */
function jpNoteArcTop(atom){
  var box=atom.getBoundingClientRect();
  if(!atom.querySelector('.jp-navmark'))return box.top;
  var top=Infinity,scale=atom.offsetWidth?box.width/atom.offsetWidth:1;
  [].forEach.call(atom.querySelectorAll('.jp-num,.jp-plain-sym,.jp-dot-top > span'),function(note){var r=note.getBoundingClientRect();if(r.height)top=Math.min(top,r.top);});
  return top===Infinity?box.top:top-4*(scale||1);
}
function jpResetNavigation(scope){
  if(!scope)return;
  [].forEach.call(scope.querySelectorAll('[data-jp-nav],.jp-navmark'),function(el){
    var mark=el.classList.contains('jp-navmark')?el:el.querySelector('.jp-bar-top,.jp-bar-bot');
    if(!mark)return;
    mark.style.transform='';mark.style.paddingBottom='';
    if(el.hasAttribute('data-jp-nav')){
      mark=el.querySelector(el.getAttribute('data-jp-nav-above')==='1'?'.jp-bar-top':'.jp-bar-bot');
      if(mark){mark.style.transform='';mark.style.paddingBottom='';if(el.getAttribute('data-jp-nav-above')==='1')mark.style.height=el.getAttribute('data-jp-nav-base-height')||'22px';}
    }
  });
  [].forEach.call(scope.querySelectorAll('.jp-slur,.jp-slur-open,.jp-slur-close'),function(group){group.style.removeProperty('--jp-nav-arc-top');});
}
function jpPrepareLegacyNavigation(scope){
  if(!scope)return;
  [].forEach.call(scope.querySelectorAll('.jp-slur,.jp-slur-open,.jp-slur-close'),function(group){
    if(!group.querySelector('[data-jp-nav],.jp-navmark'))return;
    var gr=group.getBoundingClientRect(),scale=group.offsetWidth?gr.width/group.offsetWidth:1;
    if(!gr.width||!scale)return;
    var noteTop=Infinity;
    [].forEach.call(group.querySelectorAll('.jp-num,.jp-dot-top:not(:empty)'),function(note){var r=note.getBoundingClientRect();if(r.height)noteTop=Math.min(noteTop,r.top);});
    if(noteTop===Infinity)return;
    var ps=getComputedStyle(group,'::before');
    var height=parseFloat(ps.height)||8;
    var layer=Math.max(0,(parseFloat(getComputedStyle(group).paddingTop)||12)-12);
    group.style.setProperty('--jp-nav-arc-top',((noteTop-gr.top)/scale-height-3-layer).toFixed(3)+'px');
  });
}
function jpLayoutNavigation(scope){
  if(!scope)return false;
  [].forEach.call(scope.querySelectorAll('[data-jp-nav],.jp-navmark'),function(el){
    var attached=el.classList.contains('jp-navmark');
    var above=attached||el.getAttribute('data-jp-nav-above')==='1';
    var mark=attached?el:el.querySelector(above?'.jp-bar-top':'.jp-bar-bot');
    if(!mark)return;
    var paint=mark.querySelector('svg')||mark,mr=paint.getBoundingClientRect();
    if(!mr.width||!mr.height)return;
    var natural=parseFloat(getComputedStyle(paint).height)||paint.offsetHeight;
    var scale=natural?mr.height/natural:1;if(!scale||!isFinite(scale))scale=1;
    if(!attached){
      var strokes=[].slice.call(el.querySelectorAll('.jp-bar-stroke'));
      if(strokes.length){
        var left=Infinity,right=-Infinity;
        strokes.forEach(function(stroke){var r=stroke.getBoundingClientRect();left=Math.min(left,r.left);right=Math.max(right,r.right);});
        mark.style.transform='translateX('+(((left+right-mr.left-mr.right)/2)/scale).toFixed(3)+'px)';
        mr=paint.getBoundingClientRect();
      }
    }
    if(!above)return;
    var row=el.closest('.prev-row')||el.closest('.sw-lrow')||el.closest('.p-notes');if(!row)return;
    var ceiling=Infinity;
    [].forEach.call(row.querySelectorAll('.strict-arc-svg > div,.strict-arc-svg path,.strict-arc-tup text'),function(arc){
      var r=arc.getBoundingClientRect();
      if(r.width&&r.height&&r.left<mr.right&&r.right>mr.left)ceiling=Math.min(ceiling,r.top);
    });
    [].forEach.call(row.querySelectorAll('.jp-slur,.jp-slur-open,.jp-slur-close,.jp-tie'),function(group){
      var gr=group.getBoundingClientRect(),gs=group.offsetWidth?gr.width/group.offsetWidth:scale;
      var ps=getComputedStyle(group,'::before'),top=parseFloat(ps.top),left=parseFloat(ps.left)||0,right=parseFloat(ps.right)||0;
      if(String(ps.left).indexOf('%')>=0)left=group.offsetWidth*left/100;
      if(String(ps.right).indexOf('%')>=0)right=group.offsetWidth*right/100;
      var width=parseFloat(ps.width)||0;
      var arcRight=group.classList.contains('jp-tie')?gr.left+(left+width)*gs:gr.right-right*gs;
      if((gr.width||width)&&isFinite(top)&&gr.left+left*gs<mr.right&&arcRight>mr.left)ceiling=Math.min(ceiling,gr.top+top*gs);
    });
    var anchors=attached?el.parentElement.querySelectorAll('.jp-num,.jp-plain-sym,.jp-dot-top > span'):el.querySelectorAll('.jp-bar-stroke');
    [].forEach.call(anchors,function(anchor){var r=anchor.getBoundingClientRect();if(r.width&&r.height)ceiling=Math.min(ceiling,r.top);});
    if(ceiling===Infinity)return;
    var move=(ceiling-mr.bottom)/scale-4;
    if(Math.abs(move)<.25)return;
    mark.style.transform=(mark.style.transform||'')+' translateY('+move.toFixed(3)+'px)';
  });
  // 只移动记号墨迹，不再次增高音格或累加预留空间。
}
var jpBaseLayoutArcs=layoutStrictArcs;
layoutStrictArcs=function(row){jpResetNavigation(row);scoreResetChordHeight(row);scoreNormalizeNotes(row);jpBaseLayoutArcs(row);jpPrepareLegacyNavigation(row);jpLayoutNavigation(row);scoreLayoutChordRows(row);};
var jpBaseLayoutArcsAll=layoutStrictArcsAll;
layoutStrictArcsAll=function(scope){jpResetNavigation(scope);scoreResetChordHeight(scope);scoreNormalizeNotes(scope);jpBaseLayoutArcsAll(scope);jpPrepareLegacyNavigation(scope);jpLayoutNavigation(scope);scoreLayoutChordRows(scope);};
var jpBaseLayoutNoteArcs=layoutJpArcs;
layoutJpArcs=function(lane){jpResetNavigation(lane);jpBaseLayoutNoteArcs(lane);jpPrepareLegacyNavigation(lane);jpLayoutNavigation(lane);var row=lane&&lane.closest('.prev-row');if(row)scoreLayoutChordRows(row);};
/* CECP-JP-NAVIGATION-END */

  /* ── 导航记号挂在音符正上方：写法 = `*` + 记号名，如 `1 *coda`、`3_ *segno` ──
     与小节线写法(||coda/:|fine)并存；`*` 前缀这一档不画小节线、不占音位（isDualAtom 已判 false，
     所以 chord/lyric 不用补 @）。记号用绝对定位挂在前一个音符上，不参与布局 → 不会把行撑高。 */
  var JP_NOTE_NAVS={fine:'Fine',dc:'D.C.',ds:'D.S.',coda:1,segno:1};
  function noteNavOf(tok){
    var t=String(tok||'');
    if(t.charAt(0)!=='*')return '';
    var n=t.slice(1);
    return JP_NOTE_NAVS[n]?n:'';
  }
  function makeNoteNavMark(nav){
    var m=document.createElement('span');
    m.className='jp-navmark';
    m.style.cssText='display:flex;align-items:flex-end;justify-content:center;line-height:1;pointer-events:none;white-space:nowrap;margin-bottom:2px;flex:0 0 auto;';
    if(nav==='coda'){
      m.innerHTML='<svg viewBox="0 0 26 30" width="16" height="16" style="display:block;overflow:visible"><ellipse cx="13" cy="15" rx="6.4" ry="9.4" fill="none" stroke="currentColor" stroke-width="1.7"/><line x1="13" y1="2.6" x2="13" y2="27.4" stroke="currentColor" stroke-width="1.7"/><line x1="2.6" y1="15" x2="23.4" y2="15" stroke="currentColor" stroke-width="1.7"/></svg>';
    }else if(nav==='segno'){
      m.innerHTML='<svg viewBox="4 -759 546 786" width="9" height="13" style="display:block;overflow:visible"><path transform="scale(1,-1)" d="M135 665C141 665 148 663 151 652L153 645C160 618 175 559 226 559C267 559 295 583 295 626C295 641 292 657 287 673C271 719 204 736 153 736C83 736 4 650 4 551C4 527 9 502 20 477C52 404 197 315 205 312C209 310 211 308 211 304C211 300 209 295 205 288C198 274 54 15 54 15C52 11 51 6 51 2C51 -14 63 -27 79 -27C89 -27 99 -21 104 -12C104 -12 259 268 262 274C262 273 270 279 274 279C289 276 489 217 489 122C489 83 465 57 431 52L428 51C407 51 390 65 390 96V107C390 145 365 173 337 173C333 173 329 172 325 171C288 162 254 146 254 106C254 45 316 -8 375 -8C388 -8 402 -6 417 -1C497 26 550 91 550 174C550 183 549 193 548 203C533 313 375 402 363 408C351 415 346 419 346 424C346 426 347 428 348 430C353 438 508 717 508 717C511 722 512 726 512 731C512 747 499 759 484 759C474 759 464 754 459 745C459 745 300 458 294 449C291 444 289 441 285 441C282 441 279 442 275 444C266 447 115 505 89 550C83 561 75 582 75 603C75 630 87 658 129 665ZM415 466C415 435 441 409 472 409C504 409 529 435 529 466C529 498 504 523 472 523C441 523 415 498 415 466ZM140 264C140 295 115 321 83 321C52 321 26 295 26 264C26 232 52 207 83 207C115 207 140 232 140 264Z" fill="currentColor"/></svg>';
    }else{
      m.textContent=JP_NOTE_NAVS[nav];
      m.style.fontFamily='"Noto Serif SC",Georgia,serif';m.style.fontStyle='italic';m.style.fontSize='10px';
    }
    return m;
  }
  /* host 可以是音符本体(.jp-wrap/.jp-plain)，也可以是严格模式的音位列(内含 .jp-wrap) */
  function attachNoteNavMark(host,nav){
    if(!host||!nav)return false;
    var cn=String(host.className||'');
    var anchor=(cn.indexOf('jp-wrap')>=0||cn.indexOf('jp-plain')>=0)?host
              :(host.querySelector('.jp-wrap')||host.querySelector('.jp-plain')||host);
    /* 作为普通 flex 子元素插在音符最上面，而不是绝对定位：
       .jp-wrap 是 vertical-align:bottom、.p-n 是 align-items:flex-end，
       所以音符本身不动，只是音符泳道往上长高 → 上面的和弦行被自动顶开，不会被挡。 */
    var _m=makeNoteNavMark(nav);
    /* 尽量贴近音符：音符上方那个八度点盒子(.jp-dot-top 8px / .jp-plain-top 12px)在没有高音点时
       是空的，会白白撑出一段距离 —— 空的就用负 margin 收掉，只留 2px；有高音点则保持让位。 */
    var _dt=anchor.querySelector('.jp-dot-top'), _pt=anchor.querySelector('.jp-plain-top');
    if(_dt&&!_dt.firstElementChild)_m.style.marginBottom='-3.7px';
    else if(_pt&&!_dt)_m.style.marginBottom='-7.7px';
    anchor.insertBefore(_m, anchor.firstChild);
    return true;
  }
  function makeTimeSignature(sig){
    var norm=normalizeTimeSignValue(sig);
    if(!norm)return document.createDocumentFragment();
    var parts=norm.split('/');
    var o=document.createElement('span');o.className='jp-timesig';o.setAttribute('data-ts',norm);
    var topPad=document.createElement('span');topPad.className='jp-timesig-pad jp-timesig-pad-top';o.appendChild(topPad);
    var stack=document.createElement('span');stack.className='jp-timesig-stack';
    var top=document.createElement('span');top.className='jp-timesig-top';top.textContent=parts[0];
    var bot=document.createElement('span');bot.className='jp-timesig-bot';bot.textContent=parts[1];
    stack.appendChild(top);stack.appendChild(bot);o.appendChild(stack);
    var botPad=document.createElement('span');botPad.className='jp-timesig-pad jp-timesig-pad-bot';o.appendChild(botPad);
    return o;
  }
  function makeJpPlain(sym){
    var pl=document.createElement('span');pl.className='jp-plain';
    var t=document.createElement('span');t.className='jp-plain-top';pl.appendChild(t);
    var s=document.createElement('span');s.className='jp-plain-sym'+(sym==='-'?' is-dash':'');s.textContent=sym;pl.appendChild(s);
    s.style.display='inline-flex';
    s.style.alignItems='center';
    s.style.justifyContent='center';
    s.style.width='1em';
    s.style.height='1em';
    if(sym==='-'){
      s.style.fontSize='19px';
      s.style.position='relative';
      s.style.top='-0.12em';
      s.style.lineHeight='1';
      s.style.overflow='visible';
      s.textContent='';
      var dashLine=document.createElement('span');
      dashLine.className='jp-dash-line';
      styleJpDashLineEl(dashLine);
      s.appendChild(dashLine);
    }
    var b=document.createElement('span');b.className='jp-plain-bot';pl.appendChild(b);
    return pl;
  }
  function setDots(el,cnt){
    el.innerHTML='';
    for(var i=0;i<cnt;i++){var d=document.createElement('span');d.textContent='·';el.appendChild(d);}
  }
  function styleJpNumEl(el){
    if(!el)return;
    el.style.display='inline-flex';
    el.style.alignItems='center';
    el.style.justifyContent='center';
    el.style.textAlign='center';
    el.style.width='1em';
    el.style.height='1em';
    el.style.position='relative';
    el.style.top='-0.12em';
  }
  function styleJpAugEl(el){
    if(!el)return;
    el.style.position='absolute';
    el.style.right='-4.42px';
    el.style.top='47%';
    el.style.transform='translateY(-50%)';
    el.style.width='4px';
    el.style.height='4px';
    el.style.borderRadius='50%';
    el.style.background='currentColor';
    el.style.fontSize='0';
    el.style.lineHeight='0';
    el.style.pointerEvents='none';
  }
  function styleJpAccEl(el){
    if(!el)return;
    el.style.position='absolute';
    el.style.left='-0.32em';
    el.style.top='-0.08em';
    el.style.transform='none';
    el.style.fontSize='12px';
    el.style.fontWeight='700';
    el.style.lineHeight='1';
    el.style.pointerEvents='none';
  }
  function styleJpDashLineEl(el){
    if(!el)return;
    el.style.position='absolute';
    el.style.left='0.08em';
    el.style.right='0.08em';
    el.style.top='52.5%';
    el.style.height='2px';
    el.style.transform='translateY(-50%)';
    el.style.background='currentColor';
    el.style.borderRadius='2px';
    el.style.pointerEvents='none';
  }
  function makeJpUnderlineLine(level){
    var ln=document.createElement('span');
    ln.className=level===3?'jp-u3-line':(level===2?'jp-u2-line':'jp-u1-line');
    ln.style.display='block';
    ln.style.position='absolute';
    ln.style.left='0';
    ln.style.right='0';
    ln.style.bottom=level===3?'-3px':(level===2?'0':'3px');
    ln.style.height='1.5px';
    ln.style.background='currentColor';
    ln.style.marginTop='0';
    ln.style.alignSelf='auto';
    ln.style.pointerEvents='none';
    ln.style.zIndex='1';
    return ln;
  }
  function parseDualJpToken(tok){
    var raw=String(tok||'').replace(/\uFF0F/g,'/');
    var idx=raw.indexOf('/');
    if(idx<0||idx!==raw.lastIndexOf('/'))return null;
    var top=raw.slice(0,idx).trim();
    var bot=raw.slice(idx+1).trim();
    if(!top&&!bot)return null;
    return {top:top||'sp',bot:bot||'sp'};
  }
  function makeDualJpToken(pair){
    var w=document.createElement('span');w.className='jp-dual';
    var t=document.createElement('span');t.className='jp-dual-top';t.appendChild(parseJpToken(pair.top,{inDual:true}));w.appendChild(t);
    var b=document.createElement('span');b.className='jp-dual-bot';b.appendChild(parseJpToken(pair.bot,{inDual:true}));w.appendChild(b);
    return w;
  }
  /* ── 倚音（前倚音）：写法 = {倚音}主音，如 {1}3、{1__}3、{#4'_}5、{1__2__}3 ──
     倚音与主音合为一个 token，不单独占音位（strict 模式下 chord/lyric 无需多写 @，也不计入小节拍数）。
     括号内若未显式写下划线 _，默认按简谱规范画双减时线（16分音符 __）；写 _ 则画单减时线。 */
  function splitJpGracePrefix(tok){
    var s=String(tok||'');
    if(s.charAt(0)!=='{')return null;
    var end=s.indexOf('}');
    if(end<=1)return null;
    var list=parseJpGraceList(s.slice(1,end));
    if(!list.length)return null;
    return {list:list,rest:s.slice(end+1)};
  }
  function parseJpGraceList(raw){
    var s=String(raw||''),out=[],i=0;
    while(i<s.length){
      var ch=s.charAt(i);
      if(ch.charCodeAt(0)<=32||ch==='/'){i++;continue;}
      var acc='';
      if(ch==='#'||ch==='b'||ch==='='||ch==='♯'||ch==='♭'||ch==='♮'){
        acc=ch==='#'?'♯':ch==='b'?'♭':ch==='='?'♮':ch;
        i++;
        if(i>=s.length)break;
        ch=s.charAt(i);
      }
      if(ch<'1'||ch>'7'){i++;continue;}
      var num=ch;i++;
      var isHigh=0,isLow=0,uline=0,hasU=false;
      while(i<s.length){
        var c=s.charAt(i);
        if(c==="'"){isHigh++;i++;}
        else if(c===','){isLow++;i++;}
        else if(c==='_'){uline++;hasU=true;i++;}
        else if(c==='·'){i++;}
        else break;
      }
      if(!hasU)uline=2;
      if(uline>3)uline=3;
      out.push({acc:acc,num:num,isHigh:isHigh>2?2:isHigh,isLow:isLow>2?2:isLow,uline:uline});
    }
    return out;
  }
  function makeJpGraceDotCol(cnt,isTop){
    var d=document.createElement('span');
    d.className=isTop?'jp-grace-dot-top':'jp-grace-dot-bot';
    d.style.cssText='display:flex;flex-direction:column;align-items:center;justify-content:'+(isTop?'flex-end':'flex-start')+';gap:1px;min-height:'+(cnt>0?(cnt*3.5)+'px':'0px')+';pointer-events:none;';
    for(var i=0;i<cnt;i++){
      var dot=document.createElement('span');
      dot.style.cssText='display:block;width:2.6px;height:2.6px;border-radius:50%;background:currentColor;flex:0 0 auto;';
      d.appendChild(dot);
    }
    return d;
  }
  function makeJpGraceEl(graceList,mainHasAcc){
    var box=document.createElement('span');
    box.className='jp-grace';
    var rightOff=mainHasAcc?'calc(100% + 5px)':'100%';
    box.style.cssText='position:absolute;right:'+rightOff+';top:-5px;margin-right:-1px;display:inline-flex;flex-direction:column;align-items:center;pointer-events:none;line-height:1;z-index:2;';
    var notesRow=document.createElement('span');
    notesRow.className='jp-grace-notes';
    notesRow.style.cssText='display:inline-flex;flex-direction:row;align-items:flex-end;gap:1px;';
    var maxU=0,maxLow=0;
    for(var i=0;i<graceList.length;i++){
      var g=graceList[i];
      if(g.uline>maxU)maxU=g.uline;
      if(g.isLow>maxLow)maxLow=g.isLow;
      var col=document.createElement('span');
      col.className='jp-grace-col';
      col.style.cssText='display:inline-flex;flex-direction:column;align-items:center;';
      if(g.isHigh>0)col.appendChild(makeJpGraceDotCol(g.isHigh,true));
      var nr=document.createElement('span');
      nr.style.cssText='display:inline-flex;align-items:flex-start;justify-content:center;position:relative;';
      if(g.acc){
        var ac=document.createElement('span');
        ac.className='jp-grace-acc';
        ac.textContent=g.acc;
        ac.style.cssText='font-size:8px;font-weight:700;line-height:1;margin-right:0.5px;position:relative;top:-1px;';
        nr.appendChild(ac);
      }
      var nm=document.createElement('span');
      nm.className='jp-grace-num';
      nm.textContent=g.num;
      nm.style.cssText='font-size:11px;font-weight:700;line-height:1;display:inline-block;';
      nr.appendChild(nm);
      col.appendChild(nr);
      notesRow.appendChild(col);
    }
    box.appendChild(notesRow);
    var uWrap=document.createElement('span');
    uWrap.className='jp-grace-lines';
    uWrap.style.cssText='display:flex;flex-direction:column;width:100%;min-width:9px;gap:1.4px;margin-top:1.2px;';
    for(var u=1;u<=maxU;u++){
      var ul=document.createElement('span');
      ul.className='jp-grace-u'+u;
      ul.style.cssText='display:block;width:100%;height:1.25px;background:currentColor;';
      uWrap.appendChild(ul);
    }
    box.appendChild(uWrap);
    if(maxLow>0){
      var lowRow=document.createElement('span');
      lowRow.style.cssText='display:inline-flex;flex-direction:row;align-items:flex-start;justify-content:space-around;width:100%;margin-top:1px;';
      for(var j=0;j<graceList.length;j++){
        lowRow.appendChild(makeJpGraceDotCol(graceList[j].isLow,false));
      }
      box.appendChild(lowRow);
    }
    var arc=document.createElement('span');
    arc.className='jp-grace-arc';
    arc.style.cssText='display:block;line-height:0;margin-top:0.5px;align-self:flex-start;margin-left:2px;';
    arc.innerHTML='<svg viewBox="0 0 14 7" width="12" height="6" style="display:block;overflow:visible"><path d="M 1.4 0.8 C 2.2 5.6, 8.2 6.3, 13.2 3.5" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round"/></svg>';
    box.appendChild(arc);
    return box;
  }
  function attachJpGrace(wrapEl,graceList,mainHasAcc){
    if(!wrapEl||!graceList||!graceList.length)return wrapEl;
    var lw=wrapEl.querySelector('.jp-lines-wrap')||wrapEl;
    lw.style.position='relative';
    lw.style.overflow='visible';
    lw.appendChild(makeJpGraceEl(graceList,mainHasAcc));
    wrapEl.className+=' has-grace';
    var accExtra=0;
    for(var i=0;i<graceList.length;i++){if(graceList[i].acc)accExtra+=5;}
    var ml=(graceList.length*9+2+accExtra+(mainHasAcc?4:0));
    wrapEl.style.marginLeft=ml+'px';
    return wrapEl;
  }
  function parseJpToken(tok,opts) {
    opts=opts||{};
    tok=String(tok||'');
    if(isBarlineTok(tok))return makeBarline(tok);
    var dual=!opts.inDual?parseDualJpToken(tok):null;
    if(dual)return makeDualJpToken(dual);
    var gracePref=splitJpGracePrefix(tok),graceList=gracePref?gracePref.list:null;
    if(gracePref){
      tok=gracePref.rest;
      if(!tok){
        var gw=parseJpToken('sp');
        return attachJpGrace(gw,graceList,false);
      }
    }
    if(!tok||tok==='-'||tok===' ')return makeJpPlain(tok);
    var hasFermata=false;
    if(tok.slice(-1)==='^'){hasFermata=true;tok=tok.slice(0,-1);}
    if(tok==='sp'||tok==='sp_'||tok==='sp__'||tok==='sp___'){
      var fake=tok==='sp___'?'0___':tok==='sp__'?'0__':tok==='sp_'?'0_':'0';
      var el2=parseJpToken(fake);
      el2.className+=' jp-sp';
      var ns=el2.querySelector('.jp-num')||el2.querySelector('.jp-plain-sym');
      if(ns)ns.style.visibility='hidden';
      return el2;
    }
    var zm=tok.match(/^(0·?)(_*)$/);
    if(zm){
      var wz=document.createElement('span');wz.className='jp-wrap';
      var tdz=document.createElement('span');tdz.className='jp-dot-top';wz.appendChild(tdz);
      var lwz=document.createElement('span');lwz.className='jp-lines-wrap';
      var nrz=document.createElement('span');nrz.className='jp-num-row';
      var nsz=document.createElement('span');nsz.className='jp-num';nsz.textContent='0';styleJpNumEl(nsz);nrz.appendChild(nsz);
      if(zm[1].indexOf('\u00b7')>-1){var agz=document.createElement('span');agz.className='jp-aug';agz.textContent='·';styleJpAugEl(agz);nsz.appendChild(agz);}
      var ulz=zm[2].length;
      lwz.appendChild(nrz);
      if(ulz>=1)lwz.appendChild(makeJpUnderlineLine(1));
      if(ulz>=2)lwz.appendChild(makeJpUnderlineLine(2));
      if(ulz>=3)lwz.appendChild(makeJpUnderlineLine(3));
      wz.appendChild(lwz);
      var bdz=document.createElement('span');bdz.className='jp-dot-bot';wz.appendChild(bdz);
      return wz;
    }
    var num=tok,isHigh=0,isLow=0,isDot=false,uline=0;
    if(num.slice(-3)==='___'){uline=3;num=num.slice(0,-3);}
    else if(num.slice(-2)==='__'){uline=2;num=num.slice(0,-2);}
    else if(num.slice(-1)==='_'){uline=1;num=num.slice(0,-1);}
    if(num.indexOf('\u00b7')>-1){isDot=true;num=num.replace(/\u00b7/g,'');}
    var hm=num.match(/^(.+?)('+)$/);if(hm){isHigh=hm[2].length;num=hm[1];}
    var lm=num.match(/^(.+?)(,+)$/);if(lm){isLow=lm[2].length;num=lm[1];}
    var acc='';
    var am=num.match(/^([#b\u266f\u266d\u266e=])([0-7])$/);
    if(am){acc=am[1]==='#'?'\u266f':am[1]==='b'?'\u266d':am[1]==='='?'\u266e':am[1];num=am[2];}
    var w=document.createElement('span');w.className='jp-wrap'+(acc?' has-acc':'')+(uline===3&&isLow>0?(isLow>=2?' jp-u3-low2':' jp-u3-low1'):'');
    if(acc)w.style.minWidth='1.35em';
    var td=document.createElement('span');td.className='jp-dot-top';setDots(td,isHigh>=2?2:isHigh);w.appendChild(td);
    var lw2=document.createElement('span');lw2.className='jp-lines-wrap';
    var numRow=document.createElement('span');numRow.className='jp-num-row';
    if(acc){var ac=document.createElement('span');ac.className='jp-acc';ac.textContent=acc;styleJpAccEl(ac);numRow.appendChild(ac);}
    var ns2=document.createElement('span');ns2.className='jp-num';ns2.textContent=num;styleJpNumEl(ns2);numRow.appendChild(ns2);
    if(isDot){var dt=document.createElement('span');dt.className='jp-aug';dt.textContent='·';styleJpAugEl(dt);ns2.appendChild(dt);}
    lw2.appendChild(numRow);
    if(uline>=1)lw2.appendChild(makeJpUnderlineLine(1));
    if(uline>=2)lw2.appendChild(makeJpUnderlineLine(2));
    if(uline>=3)lw2.appendChild(makeJpUnderlineLine(3));
    w.appendChild(lw2);
    var botDot=document.createElement('span');botDot.className='jp-dot-bot';setDots(botDot,isLow>=2?2:isLow);w.appendChild(botDot);
    if(graceList)attachJpGrace(w,graceList,!!acc);
    if(hasFermata){var fw=document.createElement('span');fw.className='jp-fermata has-svg';var fs=document.createElementNS('http://www.w3.org/2000/svg','svg');fs.setAttribute('class','jp-fermata-svg');fs.setAttribute('width','18');fs.setAttribute('height','11');fs.setAttribute('viewBox','0 0 18 11');fs.setAttribute('aria-hidden','true');var fp=document.createElementNS('http://www.w3.org/2000/svg','path');fp.setAttribute('d','M2 8.5 A7 6.8 0 0 1 16 8.5');fp.setAttribute('fill','none');fp.setAttribute('stroke','currentColor');fp.setAttribute('stroke-width','1.9');fp.setAttribute('stroke-linecap','round');var fc=document.createElementNS('http://www.w3.org/2000/svg','circle');fc.setAttribute('cx','9');fc.setAttribute('cy','8.4');fc.setAttribute('r','1.75');fc.setAttribute('fill','currentColor');fs.appendChild(fp);fs.appendChild(fc);fw.appendChild(fs);fw.appendChild(w);return fw;}
    return w;
  }
  function makeTuplet(n){var w=document.createElement('span');w.className='jp-tuplet';var br=document.createElement('span');br.className='jp-tuplet-br';w.appendChild(br);var nm=document.createElement('span');nm.className='jp-tuplet-num';nm.textContent=String(n);w.appendChild(nm);return w;}
  /* ── 连音线（~ token）与弧线分层 ─────────────────
     ~N 语义（数字计数）：
       ~   = 连接左侧第 1 个可见音 → 右侧第 1 个可见音
       ~2  = 连接左侧第 2 个可见音 → 右侧第 1 个可见音（跨过 1 个音）；~3 以此类推
       计数时 sp 占位、小节线、拍号一律跳过且不可作端点；
       ( ) 组与三连音边界透明（计数穿过，可跨组、可写在组内）；
       左侧不足 N 个音或右侧无音时该弧不画。
     分层（几何嵌套 + 类型权重）：
       范围重叠（不含只共享端点）的 ~ 之间：窄的贴音符在下、宽的抬高在上；
       ( ) 组/三连音弧线永远比与其相接或重叠的 ~ 至少高一层（含共享端点）；
       每升一层抬高 JP_ARC_LAYER_STEP px；无 ~ 的行完全不处理（逐像素回归）。 */
  var JP_ARC_LAYER_STEP=6;
  function makeJpTie(span){
    var tie=document.createElement('span');
    tie.className='jp-tie';
    tie.setAttribute('data-tie-span',span>0?span:1);
    return tie;
  }
  function layoutJpArcs(lane){
    if(!lane||!lane.isConnected)return;
    var atoms=[],ties=[],groups=[];
    (function walk(node){
      for(var c=node.firstElementChild;c;c=c.nextElementSibling){
        var cn=String(c.className||'');
        if(cn.indexOf('jp-tie')>=0){ties.push({el:c,pos:atoms.length,span:parseInt(c.getAttribute('data-tie-span'),10)||1});continue;}
        if(cn.indexOf('jp-bar')>=0||cn.indexOf('jp-timesig')>=0||cn.indexOf('jp-sp')>=0)continue;
        if(cn.indexOf('jp-slur')>=0||cn.indexOf('jp-tuplet')>=0){
          var s0=atoms.length;
          walk(c);
          if(atoms.length>s0)groups.push({el:c,start:s0,end:atoms.length-1,isTuplet:cn.indexOf('jp-tuplet')>=0});
          continue;
        }
        if(cn.indexOf('jp-wrap')>=0||cn.indexOf('jp-plain')>=0||cn.indexOf('jp-dual')>=0)atoms.push(c);
      }
    })(lane);
    if(!ties.length)return;
    var arcs=[];
    ties.forEach(function(t){
      var s=t.pos-t.span,e=t.pos;
      if(s<0||e>=atoms.length){t.el.style.display='none';return;}
      t.el.style.display='';
      arcs.push({kind:'tie',el:t.el,start:s,end:e,layer:0});
    });
    groups.forEach(function(g){arcs.push({kind:'group',el:g.el,start:g.start,end:g.end,isTuplet:g.isTuplet,layer:0});});
    function overlaps(a,b){
      if(a.kind==='tie'&&b.kind==='tie')return a.start<b.end&&b.start<a.end;
      if((a.kind==='tie'&&b.isTuplet)||(b.kind==='tie'&&a.isTuplet))return a.start<b.end&&b.start<a.end;
      return a.start<=b.end&&b.start<=a.end;
    }
    var order=arcs.slice().sort(function(a,b){
      if(a.kind!==b.kind)return a.kind==='tie'?-1:1;
      var wa=a.end-a.start,wb=b.end-b.start;
      return wa!==wb?wa-wb:a.start-b.start;
    });
    var placed=[];
    order.forEach(function(a){
      var m=0;
      placed.forEach(function(p){if(overlaps(a,p)&&p.layer>m)m=p.layer;});
      a.layer=m+1;
      placed.push(a);
    });
    arcs.forEach(function(a){
      if(a.kind==='group'){
        if(a.layer>1)a.el.style.setProperty('--slur-pad',(12+(a.layer-1)*JP_ARC_LAYER_STEP)+'px');
        return;
      }
      var p=atoms[a.start],n=atoms[a.end],tr=a.el.getBoundingClientRect();
      var pr=p.getBoundingClientRect(),nr=n.getBoundingClientRect();
      var scale=p.offsetWidth?(pr.width/p.offsetWidth):1;
      if(!scale)scale=1;
      var minTop=Infinity;
      for(var k=a.start;k<=a.end;k++){
        var noteTop=jpNoteArcTop(atoms[k]);
        if(noteTop<minTop)minTop=noteTop;
      }
      var x1=(pr.left+pr.width/2-tr.left)/scale;
      var x2=(nr.left+nr.width/2-tr.left)/scale;
      var topY=(minTop-tr.top)/scale-9-(a.layer-1)*JP_ARC_LAYER_STEP;
      a.el.style.setProperty('--tie-l',x1.toFixed(1)+'px');
      a.el.style.setProperty('--tie-w',Math.max(8,x2-x1).toFixed(1)+'px');
      a.el.style.setProperty('--tie-t',topY.toFixed(1)+'px');
    });
  }
  /* ~ token 解析：~ =1；~~ / ~2 =2；~~~ / ~3 =3 … 返回 0 表示不是 tie token */
  function jpTieSpan(t){
    if(!t||t.charAt(0)!=='~')return 0;
    var rest=t.slice(1);
    if(!rest)return 1;
    if(/^~+$/.test(rest))return rest.length+1;
    if(/^[0-9]+$/.test(rest)){var n=parseInt(rest,10);return n>0?n:0;}
    return 0;
  }
  function renderNStr(nStr,opts){
    opts=opts||{};
    var d=document.createElement('div');d.className='p-n';
    var headTimeSign=normalizeTimeSignValue(opts.inlineTimeSign||'');
    if(headTimeSign)d.appendChild(makeTimeSignature(headTimeSign));
    if(!nStr||!nStr.trim())return d;
    var hasTie=false;
    function appendRenderedTok(parent,tk){
      var noteNav=noteNavOf(tk);if(noteNav){attachNoteNavMark(parent.lastElementChild,noteNav);return;}
      var ts2=jpTieSpan(tk);
      if(ts2){parent.appendChild(makeJpTie(ts2));hasTie=true;return;}
      var inlineTs=extractInlineTimeSignToken(tk);
      parent.appendChild(inlineTs?makeTimeSignature(inlineTs):parseJpToken(tk));
    }
    function isDualAtom(tk){
      if(!tk||tk==='/'||tk==='／'||tk==='!'||tk.charAt(0)==='~'||tk.charAt(0)==='*')return false;
      if(tk==='('||tk===')'||tk==='(['||tk==='])'||tk==='}'||tk==='[v1'||tk==='[v2'||tk===']v')return false;
      if(isBarlineTok(tk))return false;
      if(/^\{(3|5)$/.test(tk))return false;
      if(extractInlineTimeSignToken(tk))return false;
      if(/^\[v:(.+)\]$/.test(tk))return false;
      return true;
    }
    var rawToks=nStr.trim().split(/\s+/),toks=[],ti=0;
    while(ti<rawToks.length){
      if(ti+2<rawToks.length && (rawToks[ti+1]==='/'||rawToks[ti+1]==='／') && isDualAtom(rawToks[ti]) && isDualAtom(rawToks[ti+2])){
        toks.push(rawToks[ti]+'/'+rawToks[ti+2]);
        ti+=3;
        continue;
      }
      toks.push(rawToks[ti]);
      ti++;
    }
    function renderSlice(parent,stopTok){
      while(i<toks.length){
        var t=toks[i];
        if(stopTok&&t===stopTok){i++;return;}
        var inlineTs=extractInlineTimeSignToken(t);
        if(inlineTs){parent.appendChild(makeTimeSignature(inlineTs));i++;continue;}
        var tieSpan=jpTieSpan(t);
        if(tieSpan){parent.appendChild(makeJpTie(tieSpan));hasTie=true;i++;continue;}
        var _nnav=noteNavOf(t);if(_nnav){attachNoteNavMark(parent.lastElementChild,_nnav);i++;continue;}   // *coda/*segno/… 挂在前一个音符上方
        if(t==='('){var sl=document.createElement('span');sl.className='jp-slur';i++;renderSlice(sl,')');parent.appendChild(sl);continue;}
        if(t==='(['){var so=document.createElement('span');so.className='jp-slur-open';i++;renderSlice(so,'])');parent.appendChild(so);continue;}
        if(t==='])'){var sc=document.createElement('span');sc.className='jp-slur-close';i++;if(i<toks.length)appendRenderedTok(sc,toks[i++]);parent.appendChild(sc);continue;}
        if(t==='[v1'||t==='[v2'||t===']v'||/^\[v:(.+)\]$/.test(t)){i++;continue;} // volta handled at row level
        var tm2=t.match(/^\{(3|5)$/);if(tm2){var tn=parseInt(tm2[1],10);var tp=makeTuplet(tn);i++;renderSlice(tp,'}');parent.appendChild(tp);continue;}
        if(t==='}'||t===')'){i++;continue;}
        appendRenderedTok(parent,t);i++;
      }
    }
    var i=0;
    renderSlice(d,null);
    if(hasTie&&typeof requestAnimationFrame==='function'){
      requestAnimationFrame(function(){layoutJpArcs(d);});
    }
    return d;
  }

  /* 严格对位「连梁」：相邻下划线音位把减时线补齐贴上（_一级/__二级分别），
     小节线/空格sp/非下划线音位天然断开——与老渲染逐像素一致。幂等；须在
     justifyScoreRows 之后、缩放之前跑（此刻是自然坐标 scale≈1）。 */
  function connectStrictBeams(row){
    if(!row)return;
    var slots=[].slice.call(row.querySelectorAll('.prev-seg.p-slot'));
    slots.forEach(function(c){[].forEach.call(c.querySelectorAll('.jp-u1-line,.jp-u2-line,.jp-u3-line'),function(u){u.style.right='';u.style.left='';});});
    ['jp-u1-line','jp-u2-line','jp-u3-line'].forEach(function(cls){
      for(var i=0;i<slots.length-1;i++){
        var a=slots[i],b=slots[i+1];
        if(a.classList.contains('p-barslot')||b.classList.contains('p-barslot'))continue;
        if(a.getAttribute('data-bb'))continue;  // 断梁标记：不与后邻连梁
        var ua=a.querySelector('.'+cls),ub=b.querySelector('.'+cls);
        if(!ua||!ub)continue;
        var ra=ua.getBoundingClientRect(),rb=ub.getBoundingClientRect();
        var scale=ua.offsetWidth?(ra.width/ua.offsetWidth):1;if(!scale)scale=1;
        var gap=(rb.left-ra.right)/scale;
        if(gap>0.3)ua.style.right=(-(gap+1))+'px';
      }
    });
  }

  function computeStrictArcLifts(sgroups,tgroups){
    sgroups.forEach(function(g){g._d=0;sgroups.forEach(function(h){if(h===g)return;if(h.s<=g.s&&g.e<=h.e&&(h.e-h.s)>(g.e-g.s))g._d++;});});
    var maxD=0;sgroups.forEach(function(g){if(g._d>maxD)maxD=g._d;});
    sgroups.forEach(function(g){g._lift=maxD-g._d;});
    tgroups.forEach(function(t){
      var minL=0;
      sgroups.forEach(function(g){
        if(g.tie&&t.s<g.e&&g.s<t.e)minL=Math.max(minL,g._lift+1);
        else if(!g.tie&&t.s<=g.s&&g.e<=t.e&&(t.e-t.s)>(g.e-g.s))minL=Math.max(minL,g._lift+1);
      });
      t._lift=minL;
    });
    if(tgroups.length){
      sgroups.forEach(function(g){
        if(g.tie)return;
        tgroups.forEach(function(t){
          if(g.s<=t.s&&t.e<=g.e&&(g.e-g.s)>(t.e-t.s))g._lift=Math.max(g._lift,t._lift+1);
        });
      });
    }
    return maxD;
  }
  function appendStrictTupletArc(host,L,W,top,num,ARCH,STK){
    if(W<8)W=8;
    var gapW=W<28?Math.max(8,W*0.35):12;
    var armW=Math.max(3,(W-gapW)/2);
    var base='position:absolute;box-sizing:border-box;pointer-events:none;top:'+top.toFixed(1)+'px;height:'+ARCH+'px;border:'+STK+'px solid currentColor;border-bottom:none;';
    var ld=document.createElement('div');
    ld.style.cssText=base+'left:'+L.toFixed(1)+'px;width:'+armW.toFixed(1)+'px;border-right:none;border-radius:100% 0 0 0/100% 0 0 0;';
    var rd=document.createElement('div');
    rd.style.cssText=base+'left:'+(L+W-armW).toFixed(1)+'px;width:'+armW.toFixed(1)+'px;border-left:none;border-radius:0 100% 0 0/0 100% 0 0;';
    var nm=document.createElement('div');
    nm.className='strict-tup-num';
    nm.style.cssText='position:absolute;pointer-events:none;left:'+(L+W/2).toFixed(1)+'px;top:'+(top-5).toFixed(1)+'px;transform:translateX(-50%);font-size:10px;font-weight:600;line-height:1;color:currentColor;';
    nm.textContent=String(num);
    host.appendChild(ld);host.appendChild(rd);host.appendChild(nm);
  }

  /* 严格对位：连音线弧 + 三连音圆弧（读列上 data-slur/tuplet/tie，栈式配对）。 */
  function layoutStrictArcs(row){
    if(!row)return;
    var prev=row.querySelector('.strict-arc-svg');if(prev)prev.remove();
    [].forEach.call(row.querySelectorAll('.prev-seg.p-slot .p-chord'),function(ch){ch.style.marginBottom='';});  // 清上次抬升
    var slots=[].slice.call(row.querySelectorAll('.prev-seg.p-slot')).filter(function(c){return !c.classList.contains('p-barslot');});
    if(!slots.length)return;
    var stack=[],ystack=[],groups=[],tstack=[],tups=[];
    slots.forEach(function(col,i){
      var so=(+col.getAttribute('data-slur-open'))||0, sc=(+col.getAttribute('data-slur-close'))||0;
      var to=(+col.getAttribute('data-tuplet-open'))||0, tc=col.getAttribute('data-tuplet-close'),k;
      for(k=0;k<so;k++)stack.push(i);
      for(k=0;k<sc;k++){var st=stack.pop();if(st!=null)groups.push({s:st,e:i});}
      var yc=(+col.getAttribute('data-tie-close'))||0, yo=(+col.getAttribute('data-tie-open'))||0;
      for(k=0;k<yc;k++){var yt=ystack.pop();if(yt!=null)groups.push({s:yt,e:i,tie:1});}
      for(k=0;k<yo;k++)ystack.push(i);
      if(to)tstack.push({i:i,n:to});
      if(tc){var tt=tstack.pop();if(tt)tups.push({s:tt.i,e:i,n:tt.n});}
    });
    if(!groups.length&&!tups.length)return;
    var probe=slots[0].querySelector('.jp-num'),scale=1;
    if(probe&&probe.offsetWidth){var pr=probe.getBoundingClientRect();scale=pr.width/probe.offsetWidth;}
    if(!scale)scale=1;
    function box(col){var el=col.querySelector('.jp-num')||col.querySelector('.jp-plain-sym')||col.querySelector('.p-n')||col;var r=el.getBoundingClientRect(),rr=row.getBoundingClientRect();var _od=col.querySelector('.jp-dot-top');var _or=(_od&&_od.getBoundingClientRect().height)?_od.getBoundingClientRect():null;var _t=(_or&&_or.top<r.top)?_or.top:(r.top+Math.min(2.5,r.height*0.12));
      return {cx:(r.left+r.width/2-rr.left)/scale,top:(_t-rr.top)/scale};}
    function prevRowLyricLimit(rrTop){var prev=row.previousElementSibling;if(!prev)return -Infinity;var maxB=-Infinity;[].forEach.call(prev.querySelectorAll('.p-lyric,.ch-ly-cell'),function(el){var pr=el.getBoundingClientRect();if(pr.height>0)maxB=Math.max(maxB,(pr.bottom-rrTop)/scale);});return maxB;}
    computeStrictArcLifts(groups,tups);
    var ARCH=6.5,STK=1.4,GAP=0.8,ASTEP=5.5,reserve=0;
    groups.forEach(function(g){reserve=Math.max(reserve,9+g._lift*ASTEP);});
    tups.forEach(function(g){reserve=Math.max(reserve,14+g._lift*ASTEP);});
    [].forEach.call(row.querySelectorAll('.prev-seg.p-slot .p-chord'),function(ch){if(reserve)ch.style.marginBottom=reserve+'px';});
    var lyLim=prevRowLyricLimit(row.getBoundingClientRect().top);
    var host=document.createElement('div');host.className='strict-arc-svg';
    host.style.cssText='position:absolute;left:0;top:0;width:0;height:0;overflow:visible;pointer-events:none;z-index:4;color:currentColor;';
    groups.forEach(function(g){
      var a=box(slots[g.s]),b=box(slots[g.e]),L=a.cx,W=b.cx-a.cx,nt=Math.min(a.top,b.top);
      for(var _k=g.s+1;_k<g.e;_k++){var _mt=box(slots[_k]).top;if(_mt<nt)nt=_mt;}
      if(W<8)W=8;
      var top=nt-GAP-ARCH-g._lift*ASTEP,arcH=ARCH;
      if(isFinite(lyLim)&&top<lyLim+2){var _cl=lyLim+2;arcH=Math.max(4,(top+ARCH)-_cl);top=_cl;}
      var div=document.createElement('div');
      div.style.cssText='position:absolute;box-sizing:border-box;pointer-events:none;left:'+L.toFixed(1)+'px;top:'+top.toFixed(1)+'px;width:'+W.toFixed(1)+'px;height:'+arcH.toFixed(1)+'px;border:'+STK+'px solid currentColor;border-bottom:none;border-radius:50% 50% 0 0/100% 100% 0 0;';
      host.appendChild(div);
    });
    tups.forEach(function(g){
      var a=box(slots[g.s]),b=box(slots[g.e]),L=a.cx,W=b.cx-a.cx,nt=Math.min(a.top,b.top);
      for(var _k=g.s+1;_k<g.e;_k++){var _mt=box(slots[_k]).top;if(_mt<nt)nt=_mt;}
      var top=nt-GAP-ARCH-g._lift*ASTEP,tH=ARCH;
      if(isFinite(lyLim)&&top<lyLim+2){var _cl2=lyLim+2;tH=Math.max(4,(top+ARCH)-_cl2);top=_cl2;}
      appendStrictTupletArc(host,L,W,top,g.n,tH,STK);
    });
    row.style.position='relative';row.appendChild(host);
  }

  /* 整首级连音弧：栈跨 row 配对（支持跨行连音——上行画开口弧、下行画收口弧）+ 三连音圆弧。
     逐行算 reserve 抬升整行和弦到弧上（一行一个高度）。缩放前跑，box 每次重测 row rect。 */
  function layoutStrictArcsAll(scope){
    if(!scope)return;
    var rows=[].slice.call(scope.querySelectorAll('.prev-row'));
    if(!rows.length)return;
    rows.forEach(function(row){var s=row.querySelector('.strict-arc-svg');if(s)s.remove();[].forEach.call(row.querySelectorAll('.prev-seg.p-slot .p-chord'),function(ch){ch.style.marginBottom='';});});
    var all=[];
    rows.forEach(function(row){[].slice.call(row.querySelectorAll('.prev-seg.p-slot')).forEach(function(col){if(!col.classList.contains('p-barslot'))all.push({col:col,row:row});});});
    if(!all.length)return;
    var sstack=[],ystack=[],sgroups=[],tstack=[],tgroups=[];
    all.forEach(function(s,i){
      var so=(+s.col.getAttribute('data-slur-open'))||0,sc=(+s.col.getAttribute('data-slur-close'))||0,to=(+s.col.getAttribute('data-tuplet-open'))||0,tc=s.col.getAttribute('data-tuplet-close'),k;
      for(k=0;k<so;k++)sstack.push(i);
      for(k=0;k<sc;k++){var st=sstack.pop();if(st!=null)sgroups.push({s:st,e:i});}
      var yc=(+s.col.getAttribute('data-tie-close'))||0,yo=(+s.col.getAttribute('data-tie-open'))||0;   // ~ 连音独立栈：同列先收后开(链式 1~1~1 = 相邻小弧,同老版)
      for(k=0;k<yc;k++){var yt=ystack.pop();if(yt!=null)sgroups.push({s:yt,e:i,tie:1});}
      for(k=0;k<yo;k++)ystack.push(i);
      if(to)tstack.push({i:i,n:to});
      if(tc){var tt=tstack.pop();if(tt)tgroups.push({s:tt.i,e:i,n:tt.n});}
    });
    var dangles=[];while(sstack.length){var _ds=sstack.pop();if(_ds!=null)dangles.push(_ds);}while(ystack.length){var _dy=ystack.pop();if(_dy!=null)dangles.push(_dy);}   // 未闭合的 ( ：先画到行尾的开口半弧，边写边可见
    if(!sgroups.length&&!tgroups.length&&!dangles.length)return;
    computeStrictArcLifts(sgroups,tgroups);
    function rIx(r){return rows.indexOf(r);}
    rows.forEach(function(row){
      var here=[];
      sgroups.forEach(function(g){var sr=all[g.s].row,er=all[g.e].row,ri=rIx(row),si=rIx(sr),ei=rIx(er);
        if(sr===row&&er===row)here.push({g:g,m:'full'});
        else if(sr===row)here.push({g:g,m:'open'});
        else if(er===row)here.push({g:g,m:'close'});
        else if(ri>si&&ri<ei)here.push({g:g,m:'thru'});
      });
      dangles.forEach(function(_ds){if(all[_ds].row===row)here.push({g:{s:_ds,e:_ds,_lift:0},m:'open'});});
      var tHere=tgroups.filter(function(g){return all[g.s].row===row&&all[g.e].row===row;});
      if(!here.length&&!tHere.length)return;
      var ARCH=6.5,STK=1.4,GAP=0.8,ASTEP=5.5,reserve=0;
      here.forEach(function(it){reserve=Math.max(reserve,9+it.g._lift*ASTEP);});
      tHere.forEach(function(g){reserve=Math.max(reserve,14+g._lift*ASTEP);});
      [].forEach.call(row.querySelectorAll('.prev-seg.p-slot .p-chord'),function(ch){if(reserve)ch.style.marginBottom=reserve+'px';});
      var cols=[].slice.call(row.querySelectorAll('.prev-seg.p-slot')).filter(function(c){return !c.classList.contains('p-barslot');});
      var probe=cols[0]&&cols[0].querySelector('.jp-num'),scale=1;
      if(probe&&probe.offsetWidth){var pr=probe.getBoundingClientRect();scale=pr.width/probe.offsetWidth;}if(!scale)scale=1;
      function box(col){var el=col.querySelector('.jp-num')||col.querySelector('.jp-plain-sym')||col.querySelector('.p-n')||col;var r=el.getBoundingClientRect(),rr=row.getBoundingClientRect();var _od=col.querySelector('.jp-dot-top');var _or=(_od&&_od.getBoundingClientRect().height)?_od.getBoundingClientRect():null;var _t=(_or&&_or.top<r.top)?_or.top:(r.top+Math.min(2.5,r.height*0.12));
      return {cx:(r.left+r.width/2-rr.left)/scale,top:(_t-rr.top)/scale};}
      var lyLim=-Infinity;if(row.previousElementSibling){var rrT=row.getBoundingClientRect().top;[].forEach.call(row.previousElementSibling.querySelectorAll('.p-lyric,.ch-ly-cell'),function(el){var lr=el.getBoundingClientRect();if(lr.height>0)lyLim=Math.max(lyLim,(lr.bottom-rrT)/scale);});}
      // 旧渲染器 .jp-slur 同款：CSS 边框拱形(border-top/left/right + border-radius:50%/100% = 半椭圆拱)。全=拱、open=左半(左圆右平)、close=右半；三连音用对称双半弧+中间数字。
      var host=document.createElement('div');host.className='strict-arc-svg';host.style.cssText='position:absolute;left:0;top:0;width:0;height:0;overflow:visible;pointer-events:none;z-index:4;color:currentColor;';
      var firstCol=cols[0],lastCol=cols[cols.length-1];
      function edge(col,side){var el=col.querySelector('.jp-num')||col.querySelector('.jp-plain-sym')||col.querySelector('.p-n')||col;var r=el.getBoundingClientRect(),rr=row.getBoundingClientRect();return ((side==='r'?r.right:r.left)-rr.left)/scale;}
      here.forEach(function(it){
        var g=it.g,lift=g._lift,L,W,nt,cls;
        if(it.m==='full'){var a=box(all[g.s].col),b=box(all[g.e].col);var pad=0;   /* 端点一律精确对音位中心：相邻弧共享同一坐标才能无缝(slur 原来探出 2px 会跟 tie 重叠) */L=a.cx-pad;W=(b.cx-a.cx)+pad*2;nt=Math.min(a.top,b.top);for(var _k=g.s+1;_k<g.e;_k++){var _mt=box(all[_k].col).top;if(_mt<nt)nt=_mt;}cls='f';}
        else if(it.m==='open'){var a2=box(all[g.s].col);L=a2.cx;W=(edge(lastCol,'r')+4)-a2.cx;nt=a2.top;cls='o';}
        else if(it.m==='close'){var b2=box(all[g.e].col);L=edge(firstCol,'l')-4;W=b2.cx-L;nt=b2.top;cls='c';}
        else {L=edge(firstCol,'l')-4;W=(edge(lastCol,'r')+4)-L;nt=box(cols[0]).top;cls='t';}
        if(W<8)W=8;
        var top=nt-GAP-ARCH-lift*ASTEP,arcH=ARCH;
        if(isFinite(lyLim)&&top<lyLim+2){var _cl=lyLim+2;arcH=Math.max(4,(top+ARCH)-_cl);top=_cl;}
        var css='position:absolute;box-sizing:border-box;pointer-events:none;left:'+L.toFixed(1)+'px;top:'+top.toFixed(1)+'px;width:'+W.toFixed(1)+'px;height:'+arcH.toFixed(1)+'px;border:'+STK+'px solid currentColor;border-bottom:none;';
        if(cls==='f')css+='border-radius:50% 50% 0 0/100% 100% 0 0;';
        else if(cls==='o')css+='border-right:none;border-radius:50% 0 0 0/100% 0 0 0;';
        else if(cls==='c')css+='border-left:none;border-radius:0 50% 0 0/0 100% 0 0;';
        else css+='border-left:none;border-right:none;';
        var div=document.createElement('div');div.style.cssText=css;host.appendChild(div);
      });
      tHere.forEach(function(g){
        var a=box(all[g.s].col),b=box(all[g.e].col),L=a.cx,W=b.cx-a.cx,nt=Math.min(a.top,b.top);
        for(var _k=g.s+1;_k<g.e;_k++){var _mt=box(all[_k].col).top;if(_mt<nt)nt=_mt;}
        var top=nt-GAP-ARCH-g._lift*ASTEP,tH=ARCH;
        if(isFinite(lyLim)&&top<lyLim+2){var _cl2=lyLim+2;tH=Math.max(4,(top+ARCH)-_cl2);top=_cl2;}
        appendStrictTupletArc(host,L,W,top,g.n,tH,STK);
      });
      row.style.position='relative';row.appendChild(host);
    });
  }

  /* ══════════════ Transpose ══════════════ */
  var CHR=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
  var ENH={Db:'C#',Eb:'D#',Gb:'F#',Ab:'G#',Bb:'A#'};
  var FLT={'C#':'Db','D#':'Eb','F#':'Gb','G#':'Ab','A#':'Bb'};
  var FLAT_KEYS={F:1,Bb:1,Eb:1,Ab:1,Db:1,Gb:1,Cb:1};
  var USE_FLAT_MINOR_ROOTS={D:1,G:1,C:1,F:1,Bb:1,Eb:1};
  var KEY_SET_FLAT=['C','Db','D','Eb','E','F','Gb','G','Ab','A','Bb','B'];
  var KEY_SET_SHARP=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
  var ENHARMONIC_FLAT={'C#':'Db','D#':'Eb','F#':'Gb','G#':'Ab','A#':'Bb'};
  var ENHARMONIC_SHARP={Db:'C#',Eb:'D#',Gb:'F#',Ab:'G#',Bb:'A#'};
  function nIdx(n){return CHR.indexOf(ENH[n]||n);}
  function parseKeyName(key){
    var k=(key||'').trim();
    if(!k)return{root:'C',suf:''};
    var m=k.match(/^([A-G](?:#|b)?)(.*)$/);
    if(!m)return{root:k,suf:''};
    return{root:m[1],suf:m[2]||''};
  }
  function needFlat(root,suf){
    var minor=/m(?!aj)/i.test(suf||'');
    if(minor)return !!USE_FLAT_MINOR_ROOTS[root];
    return !!FLAT_KEYS[root];
  }
  function trKeyName(key,st,useFlat){
    var parsed=parseKeyName(key),i=nIdx(parsed.root);
    if(i<0)return key;
    var r=CHR[(i+st+12)%12];
    var flat=(useFlat!==undefined)?useFlat:needFlat(parsed.root,parsed.suf);
    return (flat?(FLT[r]||r):r)+parsed.suf;
  }
  function trBass(bass,st,useFlat){return trKeyName(bass,st,useFlat);}
  function normLyricText(text){return String(text||'');}
  var IS_APPLE_DEVICE=/Mac|iPad|iPhone|iPod/.test(navigator.platform||'')||/iPad|iPhone|iPod|Macintosh/.test(navigator.userAgent||'');
  var GAP_CANDIDATES=['\u3164','\u3000','\u2003','\u00a0'];
  var GAP_CHAR_CACHE=new Map();
  var GAP_WIDTH_CACHE=new Map();
  function pickRenderableGapChar(el){
    if(!el||!document.body)return '\u3000';
    var cs=getComputedStyle(el);
    var key=[cs.font,cs.letterSpacing,cs.wordSpacing,cs.lineHeight].join('|');
    if(GAP_CHAR_CACHE.has(key))return GAP_CHAR_CACHE.get(key);
    var probe=document.createElement('span');
    probe.style.cssText='position:absolute;left:-9999px;top:-9999px;visibility:hidden;white-space:pre;pointer-events:none;';
    probe.style.font=cs.font;
    probe.style.letterSpacing=cs.letterSpacing;
    probe.style.wordSpacing=cs.wordSpacing;
    probe.style.lineHeight=cs.lineHeight;
    document.body.appendChild(probe);
    var pick='\u3000';
    GAP_CANDIDATES.forEach(function(ch){
      if(pick!=='\u3000')return;
      probe.textContent=ch;
      if(probe.getBoundingClientRect().width>0.2)pick=ch;
    });
    probe.remove();
    GAP_CHAR_CACHE.set(key,pick);
    return pick;
  }
  function measureGapWidth(el,sample){
    if(!el||!document.body)return 0;
    var cs=getComputedStyle(el);
    var key=[sample,cs.font,cs.letterSpacing,cs.wordSpacing,cs.lineHeight].join('|');
    if(GAP_WIDTH_CACHE.has(key))return GAP_WIDTH_CACHE.get(key);
    var probe=document.createElement('span');
    probe.style.cssText='position:absolute;left:-9999px;top:-9999px;visibility:hidden;white-space:pre;pointer-events:none;';
    probe.style.font=cs.font;
    probe.style.letterSpacing=cs.letterSpacing;
    probe.style.wordSpacing=cs.wordSpacing;
    probe.style.lineHeight=cs.lineHeight;
    probe.textContent=sample;
    document.body.appendChild(probe);
    var w=probe.getBoundingClientRect().width;
    probe.remove();
    GAP_WIDTH_CACHE.set(key,w);
    return w;
  }
  function appendGapNode(el,cls,width,ch){
    var gap=document.createElement('span');
    gap.className=cls;
    gap.setAttribute('aria-hidden','true');
    if(width>0){
      gap.style.display='inline-block';
      gap.style.width=width+'px';
      gap.textContent=' ';
    }else{
      gap.textContent=ch;
    }
    el.appendChild(gap);
  }
  function normalizeRenderableGapText(el,text){
    return String(text||'').replace(/\u3164/g,pickRenderableGapChar(el));
  }
  function setChordContent(el,text){
    var raw=String(text||'');
    if(!IS_APPLE_DEVICE){el.textContent=normalizeRenderableGapText(el,raw);return;}
    var gapWidth=measureGapWidth(el,'0');
    el.textContent='';
    for(var i=0;i<raw.length;i++){
      var ch=raw[i];
      if(ch==='\u3164')appendGapNode(el,'chord-gap',gapWidth,ch);
      else el.appendChild(document.createTextNode(ch));
    }
  }
  function setLyricContent(el,text){
    var raw=String(text||'');
    var gapChar=pickRenderableGapChar(el);
    var gapWidth=IS_APPLE_DEVICE?measureGapWidth(el,'我'):0;
    el.textContent='';
    for(var i=0;i<raw.length;i++){
      var ch=raw[i];
      if(ch==='\u3164'){
        appendGapNode(el,'lyric-gap',gapWidth,gapChar);
      }else{
        el.appendChild(document.createTextNode(ch));
      }
    }
  }
/* ═══════════ CECP-SONG-EXT v1 BEGIN ═══════════
   共享模块：{sp} 专属空格渲染 + 移调占位补偿。
   本块在以下三个文件中逐字节相同（权威版本 = shared/song-ext.js）：
     musiclib/musiclib.js / youth-engine.js / musictool/musictool.js
   修改流程：先改 shared/song-ext.js，再同步三处，diff 校验一致。
   注意：本块内禁止出现反斜杠字符
   （musictool.js 经 CMS 部署会丢失一层反斜杠），
   转义字符一律用 String.fromCharCode 构造。 */
var SP_TOKEN='{sp}';
var SP_TAB=String.fromCharCode(9);
var SP_HANGUL_FILLER=String.fromCharCode(0x3164);
var SP_IDEO_SPACE=String.fromCharCode(0x3000);
var SP_WIDTH_CACHE={};
function spHasToken(text){
  return String(text||'').indexOf(SP_TOKEN)>=0;
}
function spStripTokens(text){
  return String(text||'').split(SP_TOKEN).join('');
}
function spMeasureWidth(el,sample){
  if(!el||!document.body)return 0;
  var cs=getComputedStyle(el);
  var key=sample+'|'+cs.font+'|'+cs.letterSpacing+'|'+cs.wordSpacing+'|'+cs.lineHeight;
  if(Object.prototype.hasOwnProperty.call(SP_WIDTH_CACHE,key))return SP_WIDTH_CACHE[key];
  var probe=document.createElement('span');
  probe.style.cssText='position:absolute;left:-9999px;top:-9999px;visibility:hidden;white-space:pre;pointer-events:none;';
  probe.style.font=cs.font;
  probe.style.letterSpacing=cs.letterSpacing;
  probe.style.wordSpacing=cs.wordSpacing;
  probe.style.lineHeight=cs.lineHeight;
  probe.textContent=sample;
  document.body.appendChild(probe);
  var w=probe.getBoundingClientRect().width;
  probe.remove();
  SP_WIDTH_CACHE[key]=w;
  return w;
}
function spAppendGap(el,cls,width){
  var gap=document.createElement('span');
  gap.className=cls;
  gap.setAttribute('aria-hidden','true');
  gap.style.display='inline-block';
  gap.style.width=width+'px';
  gap.textContent=' ';
  el.appendChild(gap);
}
function spSetContent(el,text,kind,fallback){
  var raw=String(text||'');
  if(raw.indexOf(SP_TOKEN)<0){fallback(el,raw);return;}
  var sample=kind==='chord'?'0':'我';
  var cls=kind==='chord'?'chord-gap sp-gap':'lyric-gap sp-gap';
  var width=spMeasureWidth(el,sample);
  el.textContent='';
  var parts=raw.split(SP_TOKEN);
  for(var i=0;i<parts.length;i++){
    if(i>0)spAppendGap(el,cls,width);
    if(parts[i]){
      var sub=document.createElement('span');
      el.appendChild(sub);
      fallback(sub,parts[i]);
    }
  }
}
function setChordContentEx(el,text,fallback){
  spSetContent(el,text,'chord',fallback);
}
function setLyricContentEx(el,text,fallback){
  spSetContent(el,text,'lyric',fallback);
}
function spIsGapChar(ch){
  return ch===' '||ch===SP_TAB||ch===SP_HANGUL_FILLER;
}
function spTokenizeChord(text){
  var raw=String(text||''),out=[],i=0,cur='';
  function flushText(){
    if(cur){out.push({gap:false,text:cur});cur='';}
  }
  while(i<raw.length){
    var isSp=raw.substr(i,SP_TOKEN.length)===SP_TOKEN;
    var ch=raw.charAt(i);
    if(isSp||spIsGapChar(ch)){
      flushText();
      var units=[];
      while(i<raw.length){
        if(raw.substr(i,SP_TOKEN.length)===SP_TOKEN){
          units.push(SP_TOKEN);i+=SP_TOKEN.length;continue;
        }
        var gc=raw.charAt(i);
        if(spIsGapChar(gc)){units.push(gc);i++;continue;}
        break;
      }
      out.push({gap:true,units:units});
      continue;
    }
    cur+=ch;i++;
  }
  flushText();
  return out;
}
function spResizeGapRun(units,len){
  var mapped=[];
  for(var i=0;i<units.length;i++){
    var u=units[i];
    mapped.push(u===SP_HANGUL_FILLER?SP_IDEO_SPACE:u);
  }
  if(!mapped.length||len<=0)return '';
  var out='';
  for(var j=0;j<len;j++)out+=mapped[j%mapped.length];
  return out;
}
function trChordEx(text,st,useFlat,trChordFn){
  var raw=String(text||'');
  if(raw.indexOf(SP_TOKEN)<0)return trChordFn(raw,st,useFlat);
  var parts=spTokenizeChord(raw),out='',i=0;
  while(i<parts.length){
    var part=parts[i];
    if(part.gap){out+=part.units.join('');i++;continue;}
    var tr=trChordFn(part.text,st,useFlat);
    out+=tr;
    if(i+1<parts.length&&parts[i+1].gap){
      var units=parts[i+1].units;
      var nextLen=units.length+(Array.from(part.text).length-Array.from(tr).length);
      if(nextLen<0)nextLen=0;
      if(nextLen===0&&i+2<parts.length&&!parts[i+2].gap)nextLen=1;
      out+=spResizeGapRun(units,nextLen);
      i+=2;continue;
    }
    i++;
  }
  return out;
}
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
/* Equal lane counts keep notes and each stanza level across adjacent cells. */
function normalizeLyricLanes(row){
  row.querySelectorAll('[data-lyric-pad]').forEach(function(el){el.remove();});
  var cells=[],count=0;
  row.querySelectorAll('.prev-seg').forEach(function(cell){
    var lyrics=Array.prototype.filter.call(cell.children,function(el){return el.classList.contains('p-lyric');});
    if(!lyrics.length)return;
    lyrics.forEach(function(el,index){
      if(index<4)return;
      var hues=[25,185,345,75,255,200];
      var hue=index<10?hues[index-4]:(25+(index-4)*137.508)%360;
      el.style.setProperty('--lyric-hue',String(hue));
    });
    cells.push({cell:cell,lyrics:lyrics});count=Math.max(count,lyrics.length);
  });
  cells.forEach(function(item){
    for(var i=item.lyrics.length;i<count;i++){
      var el=document.createElement('div');
      el.className='p-lyric p-lyric'+(i+1)+(i>=4?' p-lyric-extra':'')+(item.lyrics[0].classList.contains('bold')?' bold':'')+(item.lyrics[0].classList.contains('p-lyric-py')?' p-lyric-py':'');
      el.textContent=String.fromCharCode(160);el.setAttribute('data-lyric-pad','');el.setAttribute('aria-hidden','true');item.cell.appendChild(el);
    }
  });
}
function segIsLabelBlock(seg){
  return !!seg&&typeof seg==='object'&&typeof seg.label==='string';
}
function segIsRenderableBlock(seg){
  if(!seg||typeof seg!=='object')return false;
  if(segIsLabelBlock(seg))return true;
  return typeof seg.chord!=='undefined'||typeof seg.n!=='undefined'||songLyricKeys(seg).some(function(key){return typeof seg[key]!=='undefined';});
}
var SEC_LABEL_COLORS=[
  ['pre-chorus','prechorus','pre chorus','前副歌','导歌','#0d9488'],
  ['chorus','副歌','#e8590c'],
  ['verse','主歌','#2f6fdb'],
  ['bridge','桥段','桥','#7c3aed'],
  ['intro','前奏','#6b7280'],
  ['outro','ending','尾奏','尾声','#b45309']
];
var SEC_LABEL_FALLBACK=['#db2777','#0891b2','#4f46e5','#65a30d','#9333ea','#0284c7'];
function secLabelColor(text){
  var t=String(text||'').toLowerCase();
  for(var i=0;i<SEC_LABEL_COLORS.length;i++){
    var grp=SEC_LABEL_COLORS[i];
    for(var j=0;j<grp.length-1;j++){
      if(grp[j]&&t.indexOf(grp[j])>=0)return grp[grp.length-1];
    }
  }
  var h=0;
  for(var k=0;k<t.length;k++)h=(h*31+t.charCodeAt(k))%997;
  return SEC_LABEL_FALLBACK[h%SEC_LABEL_FALLBACK.length];
}
var SEC_LABEL_TOP_GAP_PX=3;
/* ── 段落标记(严格模式)的锚点 ──
   严格模式的段落标记单独占一行 .strict-label-row，徽章用的是 left:dx / top:dy 的
   **绝对像素** —— 作者在自然排版下一格一格拖出来的(song JSON 的 dx/dy)。
   v2 一压紧行高、一拉宽行，音符就走了、行高也变了，徽章会指错拍子、掉到音符上。
   所以每次重排前先记下「它指着哪一列、列内哪个位置、离这行音符行多高」，
   重排完按新坐标放回去：徽章还是压在原来那一拍、离音符一样高。
   left/top 都是 relative 定位，改了不影响任何布局，放回去之后不必重新测量。
   老格式的标记是 inline 挂在行里跟着音符走的(placeSecLabel 每次重排都会重新定位)，不用管。
   data-a4-l0/t0 = 第一次见到时的原始 dx/dy，resetScoreFit 每次先归位 —— 否则反复 fit 会把
   补偿量一次次叠上去(跟 justify 的 data-ml-just 幂等是同一个道理)。 */
function secLabelTags(scope){
  return (scope&&scope.querySelectorAll)?scope.querySelectorAll('.strict-label-row .sec-label'):[];
}
function secLabelsReset(scope){
  Array.prototype.forEach.call(secLabelTags(scope),function(tag){
    if(tag.parentElement&&tag.parentElement.classList.contains('strict-label-row'))tag.parentElement.style.height='';
    if(!tag.hasAttribute('data-a4-l0'))return;
    tag.style.left=tag.getAttribute('data-a4-l0')+'px';
    tag.style.top=tag.getAttribute('data-a4-t0')+'px';
  });
  if(scope&&scope.querySelectorAll){
    scope.querySelectorAll('[data-sl-pad]').forEach(function(el){
      el.style.paddingTop='';
      el.style.paddingBottom='';
      el.removeAttribute('data-sl-pad');
    });
  }
}
function secLabelInitMeta(tag,row){
  if(!tag.hasAttribute('data-a4-l0')){
    tag.setAttribute('data-a4-l0',(parseFloat(tag.style.left)||0));
    tag.setAttribute('data-a4-t0',(parseFloat(tag.style.top)||0));
  }
  if(!tag.hasAttribute('data-sl-pos')){
    var tr=tag.getBoundingClientRect(),rr=row.getBoundingClientRect();
    var firstNote=row.querySelector('.jp-num,.jp-plain-sym')||row.querySelector('.p-n');
    var nr=firstNote?firstNote.getBoundingClientRect():null;
    var noteMid=nr?(nr.top+nr.bottom)/2:(rr.top+rr.height*0.45);
    tag.setAttribute('data-sl-pos',((tr.top+tr.bottom)/2>noteMid)?'below':'above');
  }
}
function secLabelsSnapshot(scope){
  var marks=[];
  Array.prototype.forEach.call(secLabelTags(scope),function(tag){
    var line=tag.closest?tag.closest('.sw-lline'):null;
    var row=line?line.querySelector('.sw-lrow'):null;
    if(!row)return;
    secLabelInitMeta(tag,row);
    var rr=row.getBoundingClientRect(),tr=tag.getBoundingClientRect();
    var x=tr.left-rr.left,w=tr.width;
    var cols=row.querySelectorAll('.prev-seg'),col=null,frac=0,i,cr;
    for(i=0;i<cols.length;i++){
      cr=cols[i].getBoundingClientRect();
      if(cr.left-rr.left<=x||i===0)col=cols[i];else break;
    }
    if(col){cr=col.getBoundingClientRect();frac=cr.width?((x-(cr.left-rr.left))/cr.width):0;}
    var isJump=tag.classList.contains('sec-label-jump');
    var note=isJump?null:(row.querySelector('.jp-num,.jp-plain-sym')||row.querySelector('.p-n'));
    var chordFloor=Infinity;
    row.querySelectorAll('.p-chord:not(.empty)').forEach(function(ch){
      var rg=document.createRange();rg.selectNodeContents(ch);var r=rg.getBoundingClientRect();
      if(r.height>0)chordFloor=Math.min(chordFloor,r.top);
    });
    var refTop=isJump?(isFinite(chordFloor)?chordFloor:rr.top):(note?note.getBoundingClientRect().top:rr.top);
    var prevLine=line.previousElementSibling;
    marks.push({tag:tag,line:line,prevLine:prevLine,row:row,col:col,frac:frac,x:x,w:w,rowW:row.offsetWidth||1,nearEnd:(x+w>=rr.width-24),
                isJump:isJump,note:note,gap:tr.top-refTop});
  });
  return marks;
}
function secLabelHorizOverlap(a,b,pad){
  return a.left<b.right+pad&&a.right>b.left-pad;
}
function secLabelHasVisibleText(s){
  var str=String(s||'');
  for(var i=0;i<str.length;i++){
    var c=str.charCodeAt(i);
    if(c>32&&c!==160&&c!==0x3164&&c!==0x3000)return true;
  }
  return false;
}
function secLabelCollectTextRects(container,sel){
  if(!container)return [];
  var out=[];
  container.querySelectorAll(sel).forEach(function(el){
    if(!secLabelHasVisibleText(el.textContent))return;
    var rg=document.createRange();rg.selectNodeContents(el);
    var r=rg.getBoundingClientRect();
    if(r.width>0.5&&r.height>0.5)out.push(r);
  });
  return out;
}
function secLabelCollectBoxRects(container,sel){
  if(!container)return [];
  var out=[];
  container.querySelectorAll(sel).forEach(function(el){
    var r=el.getBoundingClientRect();
    if(r.width>0.5&&r.height>0.5)out.push(r);
  });
  return out;
}
function secLabelCollectVoltaRects(row,sc){
  if(!row)return [];
  var out=[];
  row.querySelectorAll('.prev-volta,.jp-volta').forEach(function(house){
    var r=house.getBoundingClientRect();
    var rail=getComputedStyle(house,'::before');
    if(rail.content!=='none'&&r.width>0){
      var top=r.top+(parseFloat(rail.top)||0)*sc;
      var left=r.left+(parseFloat(rail.left)||0)*sc;
      var right=r.right-(parseFloat(rail.right)||0)*sc;
      var height=(parseFloat(rail.height)||10)*sc;
      if(right>left)out.push({left:left,right:right,top:top,bottom:top+Math.max(height,12*sc)});
    }
  });
  return out;
}
function secLabelRowAboveObstacles(row,sc){
  if(!row)return [];
  return secLabelCollectBoxRects(row,'.jp-num,.jp-plain-sym,.jp-dot-top > span,.jp-grace-num,.jp-grace-dot-top > span,.jp-barline,.jp-navmark svg,[data-jp-nav-above="1"] .jp-bar-top svg,.strict-arc-svg > div,.strict-arc-svg path,.strict-arc-svg text,.strict-arc-tup text')
    .concat(secLabelCollectVoltaRects(row,sc))
    .concat(secLabelCollectTextRects(row,'.p-chord:not(.empty)'));
}
function secLabelRowBottomObstacles(row){
  if(!row)return [];
  return secLabelCollectTextRects(row,'.p-lyric:not([data-lyric-pad])')
    .concat(secLabelCollectBoxRects(row,'.jp-num,.jp-plain-sym,.jp-dot-bot > span,.jp-u1-line,.jp-u2-line,.jp-u3-line,.jp-under,.jp-bar-bot,.jp-barline'));
}
function secLabelAddPadTop(el,px){
  if(!el||!(px>0.2))return;
  var cur=parseFloat(getComputedStyle(el).paddingTop)||0;
  el.style.paddingTop=(cur+px).toFixed(1)+'px';
  el.setAttribute('data-sl-pad','1');
}
/* 严格模式段落/跳转标记避让：保证标记永不压到本行音符/弧/房子/和弦/歌词或相邻行元素。
   在 fitRows 最终测量之前调用，添加在行上的 paddingTop/Bottom 会计入 natural.height 并受 A4 缩放保护。 */
function resolveStrictLabelCollisions(scope){
  if(!scope||!scope.querySelectorAll)return;
  var allLines=Array.prototype.slice.call(scope.querySelectorAll('.sw-lline'));
  if(!allLines.length)return;
  var sc=scoreHeightScale(scope)||1;
  var GAP=3,X_PAD=3;
  allLines.forEach(function(line,lineIdx){
    var row=line.querySelector('.sw-lrow');
    var tags=Array.prototype.slice.call(line.querySelectorAll('.strict-label-row .sec-label'));
    if(!row||!tags.length)return;
    tags.forEach(function(tag){secLabelInitMeta(tag,row);});
    var aboveTags=tags.filter(function(t){return t.getAttribute('data-sl-pos')!=='below';});
    var belowTags=tags.filter(function(t){return t.getAttribute('data-sl-pos')==='below';});
    if(aboveTags.length){
      aboveTags.sort(function(a,b){return b.getBoundingClientRect().top-a.getBoundingClientRect().top;});
      var aboveObs=secLabelRowAboveObstacles(row,sc);
      var placedAbove=[];
      aboveTags.forEach(function(tag){
        var tr=tag.getBoundingClientRect();
        var floorY=Infinity;
        aboveObs.concat(placedAbove).forEach(function(ob){
          if(secLabelHorizOverlap(tr,ob,X_PAD*sc))floorY=Math.min(floorY,ob.top);
        });
        if(isFinite(floorY)&&tr.bottom>floorY-GAP*sc){
          var shift=(tr.bottom-(floorY-GAP*sc))/sc;
          tag.style.top=((parseFloat(tag.style.top)||0)-shift).toFixed(1)+'px';
          tr=tag.getBoundingClientRect();
        }
        placedAbove.push(tr);
      });
      var upperObs=[];
      var prevEl=line.previousElementSibling;
      if(prevEl&&prevEl.classList.contains('sw-lsec-name')&&prevEl.offsetHeight>0){
        upperObs.push(prevEl.getBoundingClientRect());
      }
      if(lineIdx>0){
        var prevLine=allLines[lineIdx-1];
        var prevRow=prevLine.querySelector('.sw-lrow');
        if(prevRow)upperObs=upperObs.concat(secLabelRowBottomObstacles(prevRow));
        prevLine.querySelectorAll('.strict-label-row .sec-label[data-sl-pos="below"]').forEach(function(bt){
          var r=bt.getBoundingClientRect();
          if(r.width>0.5&&r.height>0.5)upperObs.push(r);
        });
      }
      var scopeTop=scope.getBoundingClientRect().top+2*sc;
      var needPadTop=0;
      aboveTags.forEach(function(tag){
        var tr=tag.getBoundingClientRect();
        var ceilY=scopeTop;
        upperObs.forEach(function(ob){
          if(secLabelHorizOverlap(tr,ob,X_PAD*sc))ceilY=Math.max(ceilY,ob.bottom+GAP*sc);
        });
        if(tr.top<ceilY)needPadTop=Math.max(needPadTop,(ceilY-tr.top)/sc);
      });
      secLabelAddPadTop(line,needPadTop);
    }
    if(belowTags.length){
      belowTags.sort(function(a,b){return a.getBoundingClientRect().top-b.getBoundingClientRect().top;});
      var botObs=secLabelRowBottomObstacles(row);
      var placedBelow=[];
      belowTags.forEach(function(tag){
        var tr=tag.getBoundingClientRect();
        var ceilY=-Infinity;
        botObs.concat(placedBelow).forEach(function(ob){
          if(secLabelHorizOverlap(tr,ob,X_PAD*sc))ceilY=Math.max(ceilY,ob.bottom);
        });
        if(isFinite(ceilY)&&tr.top<ceilY+GAP*sc){
          var shift=(ceilY+GAP*sc-tr.top)/sc;
          tag.style.top=((parseFloat(tag.style.top)||0)+shift).toFixed(1)+'px';
          tr=tag.getBoundingClientRect();
        }
        placedBelow.push(tr);
      });
      if(lineIdx+1<allLines.length){
        var nextLine=allLines[lineIdx+1];
        var nextRow=nextLine.querySelector('.sw-lrow');
        var nextObs=nextRow?secLabelRowAboveObstacles(nextRow,sc):[];
        var nextPrevEl=nextLine.previousElementSibling;
        var hasSecName=nextPrevEl&&nextPrevEl.classList.contains('sw-lsec-name')&&nextPrevEl.offsetHeight>0;
        if(hasSecName)nextObs.push(nextPrevEl.getBoundingClientRect());
        var needNextPT=0;
        belowTags.forEach(function(tag){
          var tr=tag.getBoundingClientRect();
          var nextFloorY=Infinity;
          nextObs.forEach(function(ob){
            if(secLabelHorizOverlap(tr,ob,X_PAD*sc))nextFloorY=Math.min(nextFloorY,ob.top);
          });
          if(isFinite(nextFloorY)&&tr.bottom>nextFloorY-GAP*sc){
            needNextPT=Math.max(needNextPT,(tr.bottom-(nextFloorY-GAP*sc))/sc);
          }
        });
        secLabelAddPadTop(hasSecName?nextLine.parentElement:nextLine,needNextPT);
      }else{
        var needBot=0;
        var lr=line.getBoundingClientRect();
        belowTags.forEach(function(tag){
          var tr=tag.getBoundingClientRect();
          if(tr.bottom>lr.bottom-2*sc)needBot=Math.max(needBot,(tr.bottom-lr.bottom)/sc+2);
        });
        if(needBot>0.2){
          var curPB=parseFloat(getComputedStyle(row).paddingBottom)||0;
          row.style.paddingBottom=(curPB+needBot).toFixed(1)+'px';
          row.setAttribute('data-sl-pad','1');
        }
      }
    }
  });
}
function secLabelsRestore(marks){
  if(!marks||!marks.length)return;
  marks.forEach(function(m){
    var rr=m.row.getBoundingClientRect(),x=m.x;
    if(m.col){var cr=m.col.getBoundingClientRect();x=(cr.left-rr.left)+m.frac*cr.width;}
    else x=m.x*(m.row.offsetWidth||1)/m.rowW;      // 没有音位列可锚(纯记号行)：按行宽等比挪
    if(m.nearEnd && x+(m.w||0)>rr.width) x=Math.max(0,rr.width-(m.w||0));
    m.tag.style.left=x.toFixed(1)+'px';
    if(m.gap!=null){
      var refTop=rr.top;
      if(m.isJump){
        var chordFloor=Infinity;
        m.row.querySelectorAll('.p-chord:not(.empty)').forEach(function(ch){
          var rg=document.createRange();rg.selectNodeContents(ch);var r=rg.getBoundingClientRect();
          if(r.height>0)chordFloor=Math.min(chordFloor,r.top);
        });
        refTop=isFinite(chordFloor)?chordFloor:rr.top;
      }else if(m.note){
        refTop=m.note.getBoundingClientRect().top;
      }
      var now=m.tag.getBoundingClientRect().top-refTop;
      var newTop=(parseFloat(m.tag.style.top)||0)+(m.gap-now);
      m.tag.style.top=newTop.toFixed(1)+'px';
    }
  });
  var scope=marks[0].line&&(marks[0].line.closest('.sw-lb')||marks[0].line.parentElement);
  if(scope)resolveStrictLabelCollisions(scope);
}
function segRenderLabelBlock(seg,row){
  var holder=document.createElement('span');
  holder.className='sec-label-holder';
  holder.style.cssText='display:inline-block;width:0;overflow:visible;vertical-align:top;position:relative;align-self:stretch;';
  holder.setAttribute('aria-hidden','true');
  var tag=document.createElement('span');
  var jump=seg.style==='jump';
  tag.className='sec-label'+(jump?' sec-label-jump':'');
  var color=secLabelColor(seg.label);
  var dx=Number(seg.dx)||0;
  var dy=Number(seg.dy)||0;   // 上下偏移(可拖)：正=往下,可把标记拖到谱下方当 Fine 用
  var base='display:inline-block;position:absolute;left:'+dx+'px;top:'+(16+dy)+'px;white-space:nowrap;line-height:1.4;font-size:0.58em;padding:0 7px;border-radius:999px;box-sizing:border-box;letter-spacing:0.4px;z-index:2;';
  if(jump){
    tag.style.cssText=base+'font-style:italic;font-weight:600;color:'+color+';border:1px solid '+color+';background:transparent;opacity:0.92;';
  }else{
    tag.style.cssText=base+'font-weight:700;color:#ffffff;border:1px solid '+color+';background:'+color+';';
  }
  tag.textContent=String(seg.label||'');
  holder.appendChild(tag);
  /* 给段落标记让出一条带(把和弦顶上去)并把徽章定位到和弦下方。
     ⚠️ 这里必须能重试：makeSecLabel 是在内存里拼行时调用的，
     youth 这类「先拼好整首再交给宿主 append」的路径，首帧 holder.isConnected 还是 false。
     老代码是一次性 rAF + 直接 return，于是回调永远没跑成 —— 徽章停在初始 top:16px、
     和弦也没让位，两者就撞在一起（严格模式因为 layoutStrictArcsAll 每次都会重设
     .p-chord 的 marginBottom，所以看不出问题）。 */
  function placeSecLabel(keepChordHeight){
    if(!holder.isConnected)return false;
    var scope=holder.closest?holder.closest('.prev-row'):null;
    if(!scope)return false;
    var pillH=tag.offsetHeight||13;
    var band=pillH+SEC_LABEL_TOP_GAP_PX*2;
    var chords=scope.querySelectorAll('.p-chord');
    for(var i=0;!keepChordHeight&&i<chords.length;i++){
      chords[i].style.marginBottom=(2+band)+'px';
    }
    var ref=holder.nextElementSibling;
    while(ref&&!(ref.querySelector&&ref.querySelector('.p-chord')))ref=ref.nextElementSibling;
    if(!ref){
      ref=holder.previousElementSibling;
      while(ref&&!(ref.querySelector&&ref.querySelector('.p-chord')))ref=ref.previousElementSibling;
    }
    var ch=ref?ref.querySelector('.p-chord'):scope.querySelector('.p-chord');
    if(ch){
      var hr=holder.getBoundingClientRect();
      var cr=ch.getBoundingClientRect();
      var scale=(holder.offsetHeight&&hr.height)?(hr.height/holder.offsetHeight):1;
      if(!scale)scale=1;
      tag.style.top=((cr.bottom-hr.top)/scale+SEC_LABEL_TOP_GAP_PX+dy)+'px';
    }
    return true;
  }
  holder.cecpPlaceSecLabel=placeSecLabel;   // 宿主布局settle后可再调一次
  if(typeof requestAnimationFrame==='function'){
    var tries=0;
    (function retry(){
      if(placeSecLabel())return;
      if(++tries>40)return;                 // 约 40 帧兜底，避免节点永远不入档时空转
      requestAnimationFrame(retry);
    })();
  }
  return holder;
}
function normalizeSectionLabelItem(item){
  if(!item||typeof item!=='object')return null;
  var text=typeof item.label==='string'?item.label.trim():'';
  if(!text)return null;
  var sec=Math.max(0,parseInt(item.sec,10)||0);
  var line=Math.max(0,parseInt(item.line,10)||0);
  var x=Number(item.x);if(!isFinite(x))x=0;
  x=Math.round(x*10000)/10000;
  var dy=Number(item.dy);if(!isFinite(dy))dy=0;
  dy=Math.round(dy);
  var out={label:text,sec:sec,line:line,x:x,dy:dy};
  if(item.style==='jump')out.style='jump';
  return out;
}
function normalizeSectionLabels(list){
  if(!Array.isArray(list))return [];
  var out=[],i,n;
  for(i=0;i<list.length;i++){
    n=normalizeSectionLabelItem(list[i]);
    if(n)out.push(n);
  }
  return out;
}
function createFreeSectionLabelEl(item){
  var norm=normalizeSectionLabelItem(item);
  if(!norm)return null;
  var tag=document.createElement('span');
  var jump=norm.style==='jump';
  tag.className='sec-label sec-label-free'+(jump?' sec-label-jump':'');
  var color=secLabelColor(norm.label);
  var base='display:inline-block;position:absolute;left:0px;top:0px;white-space:nowrap;line-height:1.4;font-size:13px;padding:0 7px;border-radius:999px;box-sizing:border-box;letter-spacing:0.4px;z-index:6;';
  if(jump){
    tag.style.cssText=base+'font-style:italic;font-weight:600;color:'+color+';border:1px solid '+color+';background:transparent;opacity:0.92;';
  }else{
    tag.style.cssText=base+'font-weight:700;color:#ffffff;border:1px solid '+color+';background:'+color+';';
  }
  tag.textContent=norm.label;
  tag.setAttribute('data-fl-sec',String(norm.sec));
  tag.setAttribute('data-fl-line',String(norm.line));
  tag.setAttribute('data-fl-x',String(norm.x));
  tag.setAttribute('data-fl-dy',String(norm.dy));
  return tag;
}
function measureRowContentSpan(row){
  if(!row)return {originX:0,spanW:1,rect:null,scale:1};
  var rr=row.getBoundingClientRect();
  var scale=(row.offsetWidth&&rr.width)?(rr.width/row.offsetWidth):1;
  if(!scale||!isFinite(scale))scale=1;
  var segs=row.querySelectorAll('.prev-seg');
  if(segs&&segs.length){
    var firstR=segs[0].getBoundingClientRect();
    var lastR=segs[segs.length-1].getBoundingClientRect();
    return {
      originX:(firstR.left-rr.left)/scale,
      spanW:Math.max(1,(lastR.right-firstR.left)/scale),
      rect:rr,
      scale:scale
    };
  }
  return {
    originX:0,
    spanW:Math.max(1,row.offsetWidth||(rr.width/scale)||1),
    rect:rr,
    scale:scale
  };
}
function attachFreeSectionLabels(scope,list){
  if(!scope||!scope.querySelectorAll)return;
  var items=normalizeSectionLabels(list);
  if(!items.length)return;
  var lines=scope.querySelectorAll('.sw-lline');
  if(!lines.length)return;
  var byKey={},bySec={},i,lineEl,si,li,secList;
  for(i=0;i<lines.length;i++){
    lineEl=lines[i];
    si=parseInt(lineEl.getAttribute('data-sec-idx'),10);
    li=parseInt(lineEl.getAttribute('data-line-idx'),10);
    if(!isNaN(si)&&!isNaN(li)){
      byKey[si+'-'+li]=lineEl;
      if(!bySec[si])bySec[si]=[];
      bySec[si].push({li:li,el:lineEl});
    }
  }
  for(i=0;i<items.length;i++){
    var item=items[i];
    var target=byKey[item.sec+'-'+item.line];
    if(!target){
      secList=bySec[item.sec];
      if(secList&&secList.length){
        var best=secList[0],bestD=Math.abs(secList[0].li-item.line),k,d;
        for(k=1;k<secList.length;k++){
          d=Math.abs(secList[k].li-item.line);
          if(d<bestD){best=secList[k];bestD=d;}
        }
        target=best.el;
      }else{
        target=lines[Math.min(lines.length-1,Math.max(0,item.line))];
      }
    }
    if(!target)continue;
    target.style.position='relative';
    var host=target.querySelector('.sec-free-host');
    if(!host){
      host=document.createElement('div');
      host.className='sec-free-host';
      host.setAttribute('aria-hidden','true');
      host.style.cssText='position:absolute;left:0;top:0;width:0;height:0;overflow:visible;pointer-events:none;z-index:6;';
      target.appendChild(host);
    }
    var tag=createFreeSectionLabelEl(item);
    if(tag)host.appendChild(tag);
  }
}
function layoutFreeSectionLabels(scope){
  if(!scope||!scope.querySelectorAll)return;
  var tags=scope.querySelectorAll('.sec-free-host .sec-label-free');
  if(!tags.length)return;
  var i,tag,lineEl,row,lr,span,rowOffL,rowOffT,x,dy;
  for(i=0;i<tags.length;i++){
    tag=tags[i];
    lineEl=tag.closest?tag.closest('.sw-lline'):null;
    row=lineEl?lineEl.querySelector('.sw-lrow'):null;
    if(!lineEl||!row)continue;
    lr=lineEl.getBoundingClientRect();
    span=measureRowContentSpan(row);
    if(!span.rect)continue;
    rowOffL=(span.rect.left-lr.left)/span.scale;
    rowOffT=(span.rect.top-lr.top)/span.scale;
    x=Number(tag.getAttribute('data-fl-x'));if(!isFinite(x))x=0;
    dy=Number(tag.getAttribute('data-fl-dy'));if(!isFinite(dy))dy=0;
    tag.style.left=(rowOffL+span.originX+x*span.spanW).toFixed(1)+'px';
    tag.style.top=(rowOffT+dy).toFixed(1)+'px';
  }
}
function resetFreeSectionLabels(scope){
  if(!scope||!scope.querySelectorAll)return;
  var tags=scope.querySelectorAll('.sec-free-host .sec-label-free');
  for(var i=0;i<tags.length;i++){
    tags[i].style.left='0px';
    tags[i].style.top='0px';
  }
}
/* ═══════════ CECP-SONG-EXT v1 END ═══════════ */

/* ═══════════ CECP-CHORD-STYLE v1 BEGIN ═══════════
   共享模块：和弦文字视觉样式（按根音固定配色的纯文字，不加任何底色/边框）。
   本块在以下三个文件中逐字节相同（权威版本 = shared/chord-style.js）：
     musiclib/musiclib.js / youth-engine.js / musictool/musictool.js
   修改流程：先改 shared/chord-style.js，再同步三处，diff 校验一致。
   注意：本块内禁止出现反斜杠字符
   （musictool.js 经 CMS 部署会丢失一层反斜杠），
   转义字符一律用 String.fromCharCode 构造。
   硬性约束：只做视觉，不改布局——和弦按等宽字体与歌词逐字对齐，
   因此不用 padding/border/margin/outline，只改 color。
   字号、行高、margin、min-height 全部继承宿主 .p-chord 原样。
   2026-08 起去掉了底色与描边小片（用户反馈更占地方）：
   和弦回到纯文字，仅靠颜色区分根音。这条约束原本就写在这里，
   后来 padding 被加了进来，现在改回来了。
   配色规则：同根音共用一色（G/G7/Gsus4/Gm 同色），12 音名 12 色，
   色相按半音序直接展开（pc*30°）：常见进行（I-IV-V、关系小调）
   的根音相距纯四/五度或小三度，映射后色差足够大，
   同一首歌里的常用和弦颜色能明显区分；
   文字对比度优先：浅色主题深字(L20%)、深色主题浅字(L84%)，
   直接压在宿主背景上（不再有自己的底色）。这两个亮度值是去底色后实测过的：
   压在 #F4EFE7 / #101613 上最差对比度 5.71 / 9.85，均过 WCAG AA(4.5)。
   ⚠️ 别把浅色调到 28%，G/A/B 那几个黄绿色相会掉到 3.3~4.1，投影上发虚；
   深浅主题分别取色：优先 html[data-resolved-theme]，
   无该属性的宿主回退 prefers-color-scheme。 */
var CHORD_STYLE_PC={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
var CHORD_STYLE_SHARP=String.fromCharCode(0x266F);
var CHORD_STYLE_FLAT=String.fromCharCode(0x266D);
var CHORD_STYLE_GAPS=' '+String.fromCharCode(9)+String.fromCharCode(160)+String.fromCharCode(0x3164)+String.fromCharCode(0x3000);
function chordStyleIsGapChar(ch){
  return CHORD_STYLE_GAPS.indexOf(ch)>=0;
}
/* 根音 -> 半音音级（0..11）；找不到可识别根音时返回 -1（不上色）。
   规则：根音必须在 token 开头（允许若干前置左括号，兼容 "(C/G)"），
   根音（含变音记号）之后若紧跟小写字母，必须是合法和弦后缀首字母
   （m/s/a/d，如 m7、sus4、add9、dim），否则视为普通单词不上色——
   这样可排除写在 chord 字段里的 "Fine"、"Chorus"、"Coda"、
   "To Chorus" 这类段落标记文本。 */
function chordStylePitchClass(token){
  var s=String(token||'');
  var i=0;
  while(i<s.length&&s.charAt(i)==='(')i++;
  var ch=s.charAt(i);
  if(!Object.prototype.hasOwnProperty.call(CHORD_STYLE_PC,ch))return -1;
  var pc=CHORD_STYLE_PC[ch];
  var j=i+1;
  var nx=s.charAt(j);
  if(nx==='#'||nx===CHORD_STYLE_SHARP){pc=(pc+1)%12;j++;}
  else if(nx==='b'||nx===CHORD_STYLE_FLAT){pc=(pc+11)%12;j++;}
  var after=s.charAt(j);
  if(after>='a'&&after<='z'&&'msad'.indexOf(after)<0)return -1;
  return pc;
}
/* 音级 -> 色相：半音序直接展开再整体旋转，C=210°（蓝），确定性映射。 */
function chordStyleHue(pc){
  return (pc*30+210)%360;
}
function chordStyleEnsureCss(){
  if(typeof document==='undefined'||!document.head)return;
  if(document.getElementById('cecp-chord-style'))return;
  var st=document.createElement('style');
  st.id='cecp-chord-style';
  var light='',dark='',i,h;
  for(i=0;i<12;i++){
    h=chordStyleHue(i);
    light+='.chord-chip.chord-pc'+i+'{color:hsl('+h+',90%,20%);}';
    dark+='.chord-chip.chord-pc'+i+'{color:hsl('+h+',72%,84%);}';
  }
  // Theme context must not outrank the light paper's local chord palette.
  var darkAttr=dark.split('.chord-chip.').join(':where(html[data-resolved-theme="dark"]:not([data-sheet-theme="light"])) .chord-chip.');
  var darkAuto=dark.split('.chord-chip.').join(':where(html:not([data-resolved-theme="light"]):not([data-sheet-theme="light"])) .chord-chip.');
  st.textContent=
    light+darkAttr+
    '@media (prefers-color-scheme: dark){'+darkAuto+'}'+
    '.sw-score .chord-chip, .sw-page .chord-chip, .cf-jianpu .chord-chip { font-weight:700; }';
  document.head.appendChild(st);
}
/* 把一个文本节点按 gap 字符切成若干节点，返回 [{gap,node}...]；
   只有内容/gap 混排时才真正拆分 DOM。 */
function chordStyleSplitText(node){
  var s=node.nodeValue||'',pieces=[],cur='',curGap=null,out=[],i;
  for(i=0;i<s.length;i++){
    var g=chordStyleIsGapChar(s.charAt(i));
    if(curGap===null)curGap=g;
    if(g!==curGap){pieces.push({gap:curGap,text:cur});cur='';curGap=g;}
    cur+=s.charAt(i);
  }
  if(cur)pieces.push({gap:curGap,text:cur});
  if(pieces.length<=1){
    out.push({gap:pieces.length?pieces[0].gap:true,node:node});
    return out;
  }
  var parent=node.parentNode;
  for(i=0;i<pieces.length;i++){
    var tn=document.createTextNode(pieces[i].text);
    parent.insertBefore(tn,node);
    out.push({gap:pieces[i].gap,node:tn});
  }
  parent.removeChild(node);
  return out;
}
function chordChipWalk(parent){
  var nodes=[],n,i;
  for(n=parent.firstChild;n;n=n.nextSibling)nodes.push(n);
  var run=[];
  function flush(){
    if(!run.length)return;
    var text='',k;
    for(k=0;k<run.length;k++)text+=run[k].nodeValue;
    var pc=chordStylePitchClass(text);
    if(pc>=0){
      var chip=document.createElement('span');
      chip.className='chord-chip chord-pc'+pc;
      parent.insertBefore(chip,run[0]);
      for(k=0;k<run.length;k++)chip.appendChild(run[k]);
    }
    run=[];
  }
  for(i=0;i<nodes.length;i++){
    n=nodes[i];
    if(n.nodeType===3){
      var pieces=chordStyleSplitText(n);
      for(var j=0;j<pieces.length;j++){
        if(pieces[j].gap)flush();
        else run.push(pieces[j].node);
      }
    }else if(n.nodeType===1){
      flush();
      var c=' '+String(n.className||'')+' ';
      if(c.indexOf('gap')<0)chordChipWalk(n);
    }else{
      flush();
    }
  }
  flush();
}
/* 对一个 .p-chord 元素做视觉装饰：内容设置完成后调用。
   同一元素内多个和弦（以空白/占位分隔）各自成片、各自取色。 */
function chordChipDecorate(root){
  if(!root||root.nodeType!==1)return;
  var cls=' '+String(root.className||'')+' ';
  if(cls.indexOf(' empty ')>=0)return;
  if(root.querySelector&&root.querySelector('.chord-chip'))return;
  chordStyleEnsureCss();
  chordChipWalk(root);
}
/* ═══════════ CECP-CHORD-STYLE v1 END ═══════════ */

/* ═══════════ CECP-JUSTIFY-ROWS v1 BEGIN ═══════════
   共享模块：简谱行内两端对齐（justify）。
   本块在以下三个文件中逐字节相同（权威版本 = shared/justify-rows.js）：
     musiclib/musiclib.js / youth-engine.js / musictool/musictool.js
   修改流程：先改 shared/justify-rows.js，再同步三处，diff 校验一致。
   注意：本块内禁止出现反斜杠字符、反引号、以及美元号紧跟大括号
   （musictool.js 的副本位于 jianpuHTML 模板字符串内，
   经 CMS 部署还会再丢一层反斜杠）。
   硬性约束：只改 .prev-seg 的 inline marginLeft/marginRight/minWidth，
   绝不插入/删除/移动任何元素——musictool 点击定位用 data-loc，
   shared/lyric-hl.js 用 .prev-seg 的索引定位歌词高亮，
   元素数量或顺序一旦变化全部错位；也绝不碰 padding（chord-fit 专用）
   及每行首列 marginLeft / 末列 marginRight（保住整首左右边缘齐平）。
   工作方式：在未缩放坐标系（transform:scale 之前）执行；
   每次先按 data-ml-just 标记还原上次写入的样式，再重新测量分摊，
   保证 resize / 重渲染幂等，不会叠加复利。
   严格对位模式（.prev-seg.p-slot）：
   - 目标宽度锚定在固定区间 [580px, 760px]（按合格行 P75 钳位，不低于物理不重叠底线）；
   - 超宽行按「连续空歌词段 -> 普通音位空白 -> 小节线」分层压缩横向空隙，并重检和弦碰撞；
   - 短行不拉伸门槛统一为 0.45，仅真正短尾句保持左对齐。
   老格式歌（无 .prev-seg.p-slot）：保持原有单向拉伸 + 默认 0.62 门槛不变。 */
var JUSTIFY_STRICT_MIN_W=580;
var JUSTIFY_STRICT_MAX_W=760;
var JUSTIFY_STRICT_RATIO=0.45;
var JUSTIFY_STRICT_MIN_CAP=1.25;
var JUSTIFY_EMPTY_RUN=4;
var JUSTIFY_BLANKS=' '+String.fromCharCode(9)+String.fromCharCode(160)+String.fromCharCode(0x3164)+String.fromCharCode(0x3000);

function justifyScoreRowsClear(scope){
  if(!scope||!scope.querySelectorAll)return;
  scope.querySelectorAll('[data-ml-just]').forEach(function(seg){
    seg.style.marginLeft='';
    seg.style.marginRight='';
    seg.style.minWidth='';
    seg.removeAttribute('data-ml-just');
  });
}
function justifyMeasureRowW(row){
  var prev=row.style.display;
  var prevW=row.style.width;
  row.style.display='inline-flex';
  row.style.width='max-content';
  /* 必须用 offsetWidth：flex 容器的 scrollWidth 不含子项 margin，
     而最终行宽是含 margin 的，两者不是同一个量。 */
  var w=row.offsetWidth;
  row.style.display=prev;
  row.style.width=prevW;
  return w;
}
function justifyIsBlankSlot(seg){
  var ls=seg.querySelectorAll('.p-lyric'),i,j,t;
  if(!ls.length)return true;
  for(i=0;i<ls.length;i++){
    t=String(ls[i].textContent||'');
    for(j=0;j<t.length;j++){
      if(JUSTIFY_BLANKS.indexOf(t.charAt(j))<0)return false;
    }
  }
  return true;
}
function justifyMarkEmptyRuns(items){
  var run=[],i,j;
  function flush(){
    if(run.length>=JUSTIFY_EMPTY_RUN){
      for(j=0;j<run.length;j++)run[j].inEmptyRun=true;
    }
    run=[];
  }
  for(i=0;i<items.length;i++){
    if(items[i].isBar)continue;
    if(items[i].isBlank)run.push(items[i]);
    else flush();
  }
  flush();
}
function justifyCompressRowBy(info,amount){
  var rem=amount,changed=false;
  if(rem<=0.01)return false;
  var pools=[
    info.items.filter(function(it){return it.inEmptyRun;}),
    info.items.filter(function(it){return !it.isBar&&!it.inEmptyRun;}),
    info.items.filter(function(it){return it.isBar;})
  ];
  pools.forEach(function(pool){
    if(rem<=0.01||!pool.length)return;
    var avail=0;
    pool.forEach(function(it){
      avail+=Math.max(0,it.curMW-it.minMW)+Math.max(0,it.curML-it.minML)+Math.max(0,it.curMR-it.minMR);
    });
    if(avail<=0.01)return;
    var take=Math.min(rem,avail),ratioTake=take/avail;
    pool.forEach(function(it){
      var sMW=Math.max(0,it.curMW-it.minMW);
      var sML=Math.max(0,it.curML-it.minML);
      var sMR=Math.max(0,it.curMR-it.minMR);
      if(sMW>0){
        it.curMW=Math.max(it.minMW,it.curMW-sMW*ratioTake);
        it.seg.style.minWidth=it.curMW.toFixed(2)+'px';
        it.seg.setAttribute('data-ml-just','1');
        changed=true;
      }
      if(sML>0){
        it.curML=Math.max(it.minML,it.curML-sML*ratioTake);
        it.seg.style.marginLeft=it.curML.toFixed(2)+'px';
        it.seg.setAttribute('data-ml-just','1');
        changed=true;
      }
      if(sMR>0){
        it.curMR=Math.max(it.minMR,it.curMR-sMR*ratioTake);
        it.seg.style.marginRight=it.curMR.toFixed(2)+'px';
        it.seg.setAttribute('data-ml-just','1');
        changed=true;
      }
    });
    rem-=take;
  });
  return changed;
}
function justifyScoreRows(rowList,opts){
  opts=opts||{};
  var rows=Array.prototype.slice.call(rowList||[]);
  if(!rows.length)return 0;
  /* 1. 还原上次 justify 写入的样式（幂等基线） */
  rows.forEach(function(row){justifyScoreRowsClear(row);});

  var hasStrict=false,ri;
  for(ri=0;ri<rows.length;ri++){
    if(rows[ri].querySelector('.prev-seg.p-slot')){hasStrict=true;break;}
  }

  /* ── 老格式歌：保持既有单向拉伸与默认 0.62 门槛，一像素都不动 ── */
  if(!hasStrict){
    var legacyRatio=(opts.ratio==null)?0.62:opts.ratio;
    var widths=rows.map(justifyMeasureRowW);
    var maxW=0;
    widths.forEach(function(w){if(w>maxW)maxW=w;});
    if(opts.targetWidth && opts.targetWidth > maxW) maxW = opts.targetWidth;
    if(!maxW)return 0;
    var plans=[];
    rows.forEach(function(row,idx){
      var w=widths[idx];
      var extra=maxW-w;
      if(extra<=0||w<legacyRatio*maxW)return;
      var segs=Array.prototype.slice.call(row.querySelectorAll('.prev-seg'));
      if(segs.length<2)return;
      segs.pop(); /* DOM 顺序最后一个 seg 不加 margin，保住行尾对齐 */
      var total=0;
      var items=segs.map(function(seg){
        var sw=seg.offsetWidth;
        total+=sw;
        return {
          seg:seg,
          w:sw,
          base:parseFloat(getComputedStyle(seg).marginRight)||0
        };
      });
      if(total<=0)return;
      plans.push({row:row,items:items,extra:extra,total:total});
    });
    plans.forEach(function(plan){
      plan.items.forEach(function(item){
        item.seg.style.marginRight=(item.base+plan.extra*item.w/plan.total)+'px';
        item.seg.setAttribute('data-ml-just','1');
      });
    });
    /* 收尾校正：写完之后逐行实测，把残差补到最后一个参与分摊的 seg 上。 */
    plans.forEach(function(plan){
      if(!plan.items.length)return;
      var now=justifyMeasureRowW(plan.row);
      var diff=maxW-now;
      if(diff>0.5||diff<-0.5){
        var last=plan.items[plan.items.length-1];
        var v=(parseFloat(last.seg.style.marginRight)||0)+diff;
        if(v<0)v=0;
        last.seg.style.marginRight=v+'px';
      }
    });
    return plans.length;
  }

  /* ── 严格对位（.prev-seg.p-slot）：固定区间 [MIN_W, MAX_W] + 双向压/拉 + 统一 0.45 ── */
  var ratio=(opts.ratio==null)?JUSTIFY_STRICT_RATIO:opts.ratio;
  var minW=(opts.minWidth==null)?JUSTIFY_STRICT_MIN_W:opts.minWidth;
  var maxW=(opts.maxWidth==null)?JUSTIFY_STRICT_MAX_W:opts.maxWidth;

  var infos=rows.map(function(row){
    var prevDisp=row.style.display;
    var prevW=row.style.width;
    row.style.display='inline-flex';
    row.style.width='max-content';
    var natW=row.offsetWidth;
    var segs=Array.prototype.slice.call(row.querySelectorAll('.prev-seg'));
    var items=[],totalSlack=0,prevHasBB=false,k;
    for(k=0;k<segs.length;k++){
      var seg=segs[k];
      var cs=getComputedStyle(seg);
      var baseML=parseFloat(cs.marginLeft)||0;
      var baseMR=parseFloat(cs.marginRight)||0;
      var baseMW=parseFloat(cs.minWidth)||0;
      var padX=(parseFloat(cs.paddingLeft)||0)+(parseFloat(cs.paddingRight)||0);
      var isBorderBox=(cs.boxSizing==='border-box');
      var sw=seg.offsetWidth;
      var isBar=seg.classList.contains('p-barslot');
      var hasBB=!!seg.getAttribute('data-bb');
      var hasAug=!isBar&&!!seg.querySelector('.jp-aug');
      var hasPunct=!isBar&&seg.classList.contains('p-punct-gap');
      var isBlank=!isBar&&justifyIsBlankSlot(seg);
      var minML=(k===0)?baseML:(prevHasBB?baseML:(isBar?Math.min(baseML,1):0));
      var floorR=isBar?1:0;
      if(hasBB)floorR=Math.max(floorR,5);
      if(hasAug)floorR=Math.max(floorR,7);
      if(hasPunct)floorR=Math.max(floorR,5);
      var minMR=(k===segs.length-1)?baseMR:Math.min(baseMR,floorR);
      var innerW=14.4,mwSlack=0,startMW=baseMW,minMW=baseMW;
      if(isBlank&&!hasBB){
        var pn=seg.querySelector('.p-n');
        if(pn&&pn.offsetWidth>innerW)innerW=pn.offsetWidth;
        var jn=seg.querySelector('.jp-num');
        if(jn&&!seg.querySelector('.jp-sp')&&jn.offsetWidth>innerW)innerW=jn.offsetWidth;
        var lys=seg.querySelectorAll('.p-lyric'),li;
        for(li=0;li<lys.length;li++){
          if(lys[li].offsetWidth>innerW)innerW=lys[li].offsetWidth;
        }
        var realFloorBoxW=Math.max(14.4,innerW+padX);
        mwSlack=Math.max(0,sw-realFloorBoxW);
        startMW=isBorderBox?sw:Math.max(0,sw-padX);
        minMW=Math.max(0,startMW-mwSlack);
      }
      totalSlack+=mwSlack+Math.max(0,baseML-minML)+Math.max(0,baseMR-minMR);
      items.push({
        seg:seg,isBar:isBar,hasBB:hasBB,isBlank:isBlank,inEmptyRun:false,
        isBorderBox:isBorderBox,innerW:innerW,
        baseML:baseML,baseMR:baseMR,curML:baseML,curMR:baseMR,minML:minML,minMR:minMR,
        startMW:startMW,curMW:startMW,minMW:minMW
      });
      prevHasBB=hasBB;
    }
    row.style.display=prevDisp;
    row.style.width=prevW;
    justifyMarkEmptyRuns(items);
    var floorW=Math.max(0,natW-totalSlack);
    return {row:row,segs:segs,items:items,natW:natW,curW:natW,floorW:floorW,compressed:false};
  });

  var musicRows=infos.filter(function(info){return info.segs.length>=2&&info.natW>0;});
  if(!musicRows.length)return 0;

  var rawMaxW=0,maxFloorW=0;
  musicRows.forEach(function(info){
    if(info.natW>rawMaxW)rawMaxW=info.natW;
    if(info.floorW>maxFloorW)maxFloorW=info.floorW;
  });

  var targetW=0;
  if(musicRows.length<2){
    targetW=Math.min(rawMaxW,maxW);
  }else{
    var eligible=musicRows.filter(function(info){return info.natW>=rawMaxW*ratio;})
      .map(function(info){return info.natW;})
      .sort(function(a,b){return a-b;});
    if(!eligible.length){
      eligible=musicRows.map(function(info){return info.natW;}).sort(function(a,b){return a-b;});
    }
    var p75W=eligible[Math.round((eligible.length-1)*0.75)];
    var effMinW=Math.min(minW,rawMaxW*JUSTIFY_STRICT_MIN_CAP);
    targetW=Math.max(effMinW,Math.min(maxW,p75W));
  }
  if(opts.targetWidth&&opts.targetWidth>targetW)targetW=opts.targetWidth;
  if(maxFloorW>targetW)targetW=maxFloorW;
  if(!targetW)return 0;

  /* 2. 超宽行分层压缩 + 和弦碰撞重检 */
  infos.forEach(function(info){
    if(info.segs.length<2||info.natW<=targetW+0.5)return;
    if(justifyCompressRowBy(info,info.natW-targetW))info.compressed=true;
    if(typeof layoutStrictChords==='function')layoutStrictChords(info.row,false);
    var nowW=justifyMeasureRowW(info.row);
    for(var trimPass=0;trimPass<3&&nowW>targetW+0.5;trimPass++){
      info.items.forEach(function(it){
        if(!it.isBlank||it.hasBB)return;
        var cs=getComputedStyle(it.seg);
        var padX=(parseFloat(cs.paddingLeft)||0)+(parseFloat(cs.paddingRight)||0);
        var boxFloor=Math.max(14.4,it.innerW+padX);
        it.minMW=it.isBorderBox?boxFloor:Math.max(0,boxFloor-padX);
        if(it.curMW<it.minMW)it.curMW=it.minMW;
      });
      if(!justifyCompressRowBy(info,nowW-targetW))break;
      info.compressed=true;
      if(typeof layoutStrictChords==='function')layoutStrictChords(info.row,false);
      nowW=justifyMeasureRowW(info.row);
    }
    info.curW=nowW;
  });

  var finalTargetW=targetW;
  infos.forEach(function(info){
    if(info.curW>finalTargetW)finalTargetW=info.curW;
  });

  /* 3. 短于 finalTargetW 的合格行等比拉齐 + 收尾校正 */
  var modifiedCount=0;
  infos.forEach(function(info){
    if(info.compressed)modifiedCount++;
    if(info.segs.length<2)return;
    var extra=finalTargetW-info.curW;
    if(extra<=0.5)return;
    if(!info.compressed&&info.natW<ratio*finalTargetW)return;
    var stretchItems=info.items.slice(0,-1);
    var total=0;
    var prevDisp=info.row.style.display,prevW=info.row.style.width;
    info.row.style.display='inline-flex';
    info.row.style.width='max-content';
    stretchItems.forEach(function(it){
      it.swNow=it.seg.offsetWidth;
      total+=it.swNow;
    });
    info.row.style.display=prevDisp;
    info.row.style.width=prevW;
    if(total<=0)return;
    stretchItems.forEach(function(it){
      var mr=it.curMR+extra*it.swNow/total;
      it.curMR=mr;
      it.seg.style.marginRight=mr.toFixed(2)+'px';
      it.seg.setAttribute('data-ml-just','1');
    });
    var now=justifyMeasureRowW(info.row);
    var diff=finalTargetW-now;
    if(diff>0.5||diff<-0.5){
      var remD=diff,idx;
      for(idx=stretchItems.length-1;idx>=0&&(remD>0.5||remD<-0.5);idx--){
        var last=stretchItems[idx];
        var nextMR=last.curMR+remD;
        if(nextMR<last.minMR){
          remD-=(last.minMR-last.curMR);
          last.curMR=last.minMR;
        }else{
          last.curMR=nextMR;
          remD=0;
        }
        last.seg.style.marginRight=last.curMR.toFixed(2)+'px';
        last.seg.setAttribute('data-ml-just','1');
      }
    }
    if(!info.compressed)modifiedCount++;
  });
  return modifiedCount;
}
/* ═══════════ CECP-JUSTIFY-ROWS v1 END ═══════════ */

/* ═══════════ CECP-CHORAL-LAYOUT v1 BEGIN ═══════════
   共享模块：多声部 / 四声部（SATB）简谱网格排版 + 弧线 / 连梁 / 括弧渲染。
   本块在以下文件中逐字节相同（权威版本 = shared/choral-layout.js）：
     musiclib-react-migration/public/musiclib.js / youth-engine.js / musictool/musictool.js
   修改流程：先改 shared/choral-layout.js，再同步三处，跑 tools/choral-conformance.js 校验。
   硬性约束：本块位于 musictool.js jianpuHTML 模板字符串内，严禁出现反斜杠、反引号及美元大括号！
   全部转义用 String.fromCharCode 或字符遍历。 */
var CHORAL_TICK_Q = 240;

function choralIsMultiPartLine(line) {
  return !!(line && !Array.isArray(line) && Array.isArray(line.parts) && line.parts.length > 0);
}

function choralVisibleParts(line) {
  if (!choralIsMultiPartLine(line)) return [];
  var all = line.parts, voc = [], i;
  for (i = 0; i < all.length; i++) {
    if (all[i] && all[i].group !== 'piano') voc.push(all[i]);
  }
  return voc.length ? voc : all.slice();
}

function choralPartSegs(part) {
  if (!part || typeof part !== 'object') return [];
  if (Array.isArray(part.segs)) return part.segs;
  return [part];
}

function choralLineLyricSegs(line) {
  if (!line) return [];
  if (Array.isArray(line)) return line;
  if (choralIsMultiPartLine(line)) {
    var vParts = choralVisibleParts(line), out = [], i, j, ps;
    for (i = 0; i < vParts.length; i++) {
      ps = choralPartSegs(vParts[i]);
      for (j = 0; j < ps.length; j++) out.push(ps[j]);
    }
    return out;
  }
  return Array.isArray(line.line) ? line.line : [];
}

function choralPlainLen(str) {
  var s = String(str || ''), n = 0, i, ch;
  for (i = 0; i < s.length; i++) {
    ch = s.charAt(i);
    if (ch !== '@' && ch !== ' ' && ch !== String.fromCharCode(9) && ch !== String.fromCharCode(160) && ch !== String.fromCharCode(0x3164) && ch !== String.fromCharCode(0x3000)) n++;
  }
  return n;
}

function choralPrimaryLyricSegs(line) {
  if (!choralIsMultiPartLine(line)) return choralLineLyricSegs(line);
  var vParts = choralVisibleParts(line);
  var best = null, bestScore = -1, i, j, p, segs, score, keys, k;
  for (i = 0; i < vParts.length; i++) {
    p = vParts[i];
    segs = choralPartSegs(p);
    score = 0;
    for (j = 0; j < segs.length; j++) {
      keys = Object.keys(segs[j] || {});
      for (k = 0; k < keys.length; k++) {
        if (keys[k] === 'lyric' || keys[k].indexOf('lyric') === 0) score += choralPlainLen(segs[j][keys[k]]);
      }
    }
    if (p && p.group !== 'solo' && score > 0) score += 0.5;
    if (score > bestScore) { bestScore = score; best = segs; }
  }
  return best || choralPartSegs(vParts[0]);
}

function choralStripGrace(tok) {
  var s = String(tok || '').trim();
  if (s.charAt(0) === '{') {
    var end = s.indexOf('}');
    if (end > 1) s = s.slice(end + 1).trim();
  }
  return s;
}

function choralStripCueParens(tok) {
  var s = String(tok || '').trim();
  if (s.length >= 3 && s.charAt(0) === '(' && s.charAt(s.length - 1) === ')') return s.slice(1, -1);
  return s;
}

function choralSingleAtomTicks(atom) {
  var t = choralStripCueParens(choralStripGrace(atom));
  if (!t) return CHORAL_TICK_Q;
  if (t === '-') return CHORAL_TICK_Q;
  if (t === 'sp' || t === 'sp_' || t === 'sp__' || t === 'sp___') return 0;
  if (t.slice(-1) === '^') t = t.slice(0, -1);
  var u = 0;
  if (t.slice(-3) === '___') { u = 3; t = t.slice(0, -3); }
  else if (t.slice(-2) === '__') { u = 2; t = t.slice(0, -2); }
  else if (t.slice(-1) === '_') { u = 1; t = t.slice(0, -1); }
  var midDot = String.fromCharCode(0x00B7);
  var dotted = t.indexOf(midDot) >= 0;
  var ticks = CHORAL_TICK_Q >> u;
  if (dotted) ticks = Math.round(ticks * 1.5);
  return ticks;
}

function choralSlotTicks(tok) {
  var raw = String(tok || '').split(String.fromCharCode(0xFF0F)).join('/');
  var slash = raw.indexOf('/');
  if (slash >= 0 && slash === raw.lastIndexOf('/')) {
    var top = raw.slice(0, slash).trim();
    var bot = raw.slice(slash + 1).trim();
    if (bot && bot !== 'sp' && bot !== 'sp_' && bot !== 'sp__' && bot !== 'sp___') return choralSingleAtomTicks(bot);
    if (top && top !== 'sp' && top !== 'sp_' && top !== 'sp__' && top !== 'sp___') return choralSingleAtomTicks(top);
    return 0;
  }
  return choralSingleAtomTicks(raw);
}

function choralSplitBarNav(tk) {
  var BARS = { '|': 1, '||': 1, '||/': 1, '|]': 1, '|:': 1, ':|': 1, '|:|': 1 };
  var t = String(tk || '');
  if (BARS[t]) return { bar: t, nav: null };
  var NAVS = ['fine', 'dc', 'ds', 'coda', 'segno'];
  var i, n, pre;
  for (i = 0; i < NAVS.length; i++) {
    n = NAVS[i];
    if (t.length >= n.length && t.slice(-n.length).toLowerCase() === n) {
      pre = t.slice(0, t.length - n.length);
      if (pre === '' || BARS[pre]) return { bar: pre || null, nav: n };
      if (pre === '*') return { bar: null, nav: n };
    }
  }
  return { bar: null, nav: null };
}

function choralExtractInlineTs(tk) {
  var s = String(tk || '').trim();
  if (s.charAt(0) !== '[' || s.charAt(s.length - 1) !== ']') return '';
  var inner = s.slice(1, -1), colon = inner.indexOf(':');
  if (colon < 0) return '';
  var prefix = inner.slice(0, colon).toLowerCase();
  if (prefix !== 'ts' && prefix !== 'timesign' && prefix !== 'meter') return '';
  var val = inner.slice(colon + 1).split(String.fromCharCode(0xFF0F)).join('/').split(' ').join('');
  var parts = val.split('/');
  if (parts.length !== 2) return '';
  var a = parseInt(parts[0], 10), b = parseInt(parts[1], 10);
  if (!(a > 0 && b > 0)) return '';
  return a + '/' + b;
}

function choralParseTieSpan(tk) {
  var s = String(tk || '');
  if (!s || s.charAt(0) !== '~') return 0;
  if (s.length === 1) return 1;
  var allTilde = true, i;
  for (i = 0; i < s.length; i++) { if (s.charAt(i) !== '~') { allTilde = false; break; } }
  if (allTilde) return s.length;
  var n = parseInt(s.slice(1), 10);
  return (n > 0 && String(n) === s.slice(1)) ? n : 0;
}

function choralDefaultTokenizeN(nStr) {
  var s = String(nStr || ''), clean = [], buf = '', i, c;
  for (i = 0; i < s.length; i++) {
    c = s.charCodeAt(i);
    if (c === 32 || c === 9 || c === 10 || c === 13 || c === 0x3000) {
      if (buf) { clean.push(buf); buf = ''; }
    } else {
      buf += s.charAt(i);
    }
  }
  if (buf) clean.push(buf);
  var toks = [];
  i = 0;
  while (i < clean.length) {
    if (i + 2 < clean.length && (clean[i + 1] === '/' || clean[i + 1] === String.fromCharCode(0xFF0F)) && choralDefaultIsDualAtom(clean[i]) && choralDefaultIsDualAtom(clean[i + 2])) {
      toks.push(clean[i] + '/' + clean[i + 2]);
      i += 3;
      continue;
    }
    toks.push(clean[i]);
    i++;
  }
  return toks;
}

function choralDefaultIsDualAtom(tk) {
  if (!tk || tk === '/' || tk === String.fromCharCode(0xFF0F) || tk === '!' || tk.charAt(0) === '~' || tk.charAt(0) === '*') return false;
  if (tk === '(' || tk === ')' || tk === '([' || tk === '])' || tk === '}' || tk === '[v1' || tk === '[v2' || tk === ']v') return false;
  if (choralSplitBarNav(tk).bar || choralSplitBarNav(tk).nav) return false;
  if (tk === '{3' || tk === '{5') return false;
  if (choralExtractInlineTs(tk)) return false;
  if (tk.slice(0, 3) === '[v:' && tk.slice(-1) === ']') return false;
  return true;
}

function choralParsePartMeasures(partObj, ctx) {
  ctx = ctx || {};
  var tokFn = ctx.tokenizeN || (typeof CecpStrictAlign !== 'undefined' && CecpStrictAlign.tokenizeN) || choralDefaultTokenizeN;
  var atomFn = ctx.isDualAtom || (typeof CecpStrictAlign !== 'undefined' && CecpStrictAlign.isDualAtom) || choralDefaultIsDualAtom;
  var alignFn = ctx.alignRow || (typeof CecpStrictAlign !== 'undefined' && CecpStrictAlign.alignRow);
  var lyRowsFn = ctx.songLyricRows || function (seg) {
    var keys = [], i, out = [];
    if (seg && seg.lyric !== undefined) keys.push('lyric');
    for (i = 2; i <= 12; i++) { if (seg && seg['lyric' + i] !== undefined) keys.push('lyric' + i); }
    for (i = 0; i < keys.length; i++) out.push(seg[keys[i]] == null ? '' : String(seg[keys[i]]));
    return out;
  };
  var segs = choralPartSegs(partObj);
  var measures = [];
  var cur = { openBar: null, closeBar: null, items: [], totalTicks: 0 };
  var offset = 0, tupNum = 1, tupDen = 1;
  var pendingSlurOpen = 0, pendingCrossOpen = 0, pendingTupletN = 0, pendingTieClose = 0, pendingTs = null;
  var globalNoteSlots = [], slurStack = [], tieStack = [], tupletStack = [];
  var slurGroups = [], tieGroups = [], tupletGroups = [], danglingOpens = [];
  var lastItem = null, maxLyrics = 0;

  function pushMeasure(closeBarTok, nextOpenBar) {
    cur.closeBar = closeBarTok || null;
    cur.totalTicks = offset;
    measures.push(cur);
    cur = { openBar: nextOpenBar || null, closeBar: null, items: [], totalTicks: 0 };
    offset = 0;
  }

  for (var si = 0; si < segs.length; si++) {
    var seg = segs[si];
    if (!seg || typeof seg !== 'object' || typeof seg.label === 'string') continue;
    var nStr = String(seg.n || '');
    var toks = tokFn(nStr);
    var lyFields = lyRowsFn(seg);
    if (lyFields.length > maxLyrics) maxLyrics = lyFields.length;
    var aligned = alignFn ? alignFn(nStr, seg.chord || '', lyFields) : { chords: [], lyrics: [] };
    var slotIdx = 0;

    for (var ti = 0; ti < toks.length; ti++) {
      var tk = toks[ti];
      if (tk === '!') {
        if (lastItem) lastItem.bb = true;
        continue;
      }
      if (tk.charAt(0) === '*') {
        if (lastItem) lastItem.noteNav = tk.slice(1).toLowerCase();
        continue;
      }
      if (atomFn(tk)) {
        var rawTicks = choralSlotTicks(tk);
        var ticks = (tupDen === 1) ? rawTicks : Math.round(rawTicks * tupNum / tupDen);
        var isSp = (tk === 'sp' || tk === 'sp_' || tk === 'sp__' || tk === 'sp___');
        var lys = [];
        for (var lj = 0; lj < (aligned.lyrics ? aligned.lyrics.length : 0); lj++) {
          lys.push(aligned.lyrics[lj][slotIdx] == null ? null : aligned.lyrics[lj][slotIdx]);
        }
        var chVal = (aligned.chords && aligned.chords[slotIdx]) || null;
        var noteGlobalIdx = globalNoteSlots.length;
        var item = {
          kind: 'slot',
          tok: tk,
          isSp: isSp,
          offset: offset,
          ticks: ticks,
          chord: chVal,
          lyrics: lys,
          inlineTs: pendingTs,
          bb: false,
          noteNav: null,
          noteGlobalIdx: isSp ? -1 : noteGlobalIdx,
          slurOpen: pendingSlurOpen + pendingCrossOpen,
          slurClose: 0,
          tieOpen: 0,
          tieClose: 0,
          tupletOpen: pendingTupletN,
          tupletClose: false,
          segIdx: si
        };
        pendingTs = null;
        if (!isSp) {
          globalNoteSlots.push(item);
          for (var k = 0; k < pendingSlurOpen; k++) slurStack.push({ idx: noteGlobalIdx, cross: false });
          for (var k2 = 0; k2 < pendingCrossOpen; k2++) slurStack.push({ idx: noteGlobalIdx, cross: true });
          pendingSlurOpen = 0;
          pendingCrossOpen = 0;
          for (var tc = 0; tc < pendingTieClose; tc++) {
            if (tieStack.length) {
              var tsIdx = tieStack.pop();
              tieGroups.push({ s: tsIdx, e: noteGlobalIdx, tie: 1 });
              item.tieClose++;
            }
          }
          pendingTieClose = 0;
          if (pendingTupletN) {
            tupletStack.push({ idx: noteGlobalIdx, n: pendingTupletN });
            pendingTupletN = 0;
          }
        }
        cur.items.push(item);
        lastItem = item;
        offset += ticks;
        slotIdx++;
        continue;
      }
      var its = choralExtractInlineTs(tk);
      if (its) { pendingTs = its; continue; }
      if (tk === '(') { pendingSlurOpen++; continue; }
      if (tk === '([') { pendingCrossOpen++; continue; }
      if (tk === ')' || tk === '])') {
        if (lastItem && !lastItem.isSp && slurStack.length) {
          var so = slurStack.pop();
          slurGroups.push({ s: so.idx, e: lastItem.noteGlobalIdx });
          lastItem.slurClose++;
        }
        continue;
      }
      if (tk === '{3' || tk === '{5') {
        var tn = parseInt(tk.slice(1), 10);
        pendingTupletN = tn;
        tupNum = (tn === 3) ? 2 : 4;
        tupDen = tn;
        continue;
      }
      if (tk === '}') {
        if (lastItem && !lastItem.isSp && tupletStack.length) {
          var tup = tupletStack.pop();
          tupletGroups.push({ s: tup.idx, e: lastItem.noteGlobalIdx, n: tup.n });
          lastItem.tupletClose = true;
        }
        tupNum = 1; tupDen = 1;
        continue;
      }
      if (tk.charAt(0) === '~') {
        var span = choralParseTieSpan(tk) || 1;
        var tieStartIdx = globalNoteSlots.length - span;
        if (tieStartIdx >= 0 && globalNoteSlots[tieStartIdx]) {
          globalNoteSlots[tieStartIdx].tieOpen++;
          tieStack.push(tieStartIdx);
          pendingTieClose++;
        }
        continue;
      }
      var bn = choralSplitBarNav(tk);
      if (bn.bar || bn.nav) {
        if (tk === '|:' && cur.items.length === 0 && !cur.openBar) {
          cur.openBar = tk;
        } else if (cur.items.length === 0 && !cur.openBar && measures.length === 0) {
          cur.openBar = tk;
        } else if (cur.items.length > 0 || cur.openBar) {
          pushMeasure(tk, tk === '|:|' ? '|:' : null);
        }
        continue;
      }
    }
  }
  if (cur.items.length > 0 || cur.openBar) pushMeasure(null, null);
  while (slurStack.length) danglingOpens.push({ s: slurStack.pop().idx });
  while (tieStack.length) danglingOpens.push({ s: tieStack.pop(), tie: 1 });
  return {
    measures: measures,
    slots: globalNoteSlots,
    slurGroups: slurGroups,
    tieGroups: tieGroups,
    tupletGroups: tupletGroups,
    danglingOpens: danglingOpens,
    maxLyrics: maxLyrics
  };
}

function choralComputeMeasureGrid(parsedParts) {
  var nParts = parsedParts.length;
  var maxM = 0, pi, mi;
  for (pi = 0; pi < nParts; pi++) {
    if (parsedParts[pi].measures.length > maxM) maxM = parsedParts[pi].measures.length;
  }
  var columns = [];
  var mismatches = [];
  var countMismatch = false;
  for (pi = 1; pi < nParts; pi++) {
    if (parsedParts[pi].measures.length !== parsedParts[0].measures.length) { countMismatch = true; break; }
  }

  for (mi = 0; mi < maxM; mi++) {
    var openBar = null, closeBar = null, inlineTs = null;
    var barBeats = [], maxTicks = 0;
    for (pi = 0; pi < nParts; pi++) {
      var m = parsedParts[pi].measures[mi];
      if (!m) { barBeats.push(null); continue; }
      if (!openBar && m.openBar) openBar = m.openBar;
      if (!closeBar && m.closeBar) closeBar = m.closeBar;
      for (var ii = 0; ii < m.items.length; ii++) {
        if (!inlineTs && m.items[ii].inlineTs) inlineTs = m.items[ii].inlineTs;
      }
      if (m.totalTicks > maxTicks) maxTicks = m.totalTicks;
      barBeats.push(m.totalTicks);
    }
    var refT = barBeats[0];
    for (pi = 1; pi < nParts; pi++) {
      if (barBeats[pi] == null || refT == null || Math.abs(barBeats[pi] - refT) > 4) {
        mismatches.push({ measureIdx: mi, ticks: barBeats.slice() });
        break;
      }
    }
    if (openBar) {
      var prevIsSameBar = columns.length > 0 && columns[columns.length - 1].kind === 'bar' && columns[columns.length - 1].barTok === openBar;
      if (!prevIsSameBar) columns.push({ kind: 'bar', measureIdx: mi, barTok: openBar });
    }
    if (inlineTs) columns.push({ kind: 'ts', measureIdx: mi, ts: inlineTs });

    var offsetMap = {}, offsets = [];
    for (pi = 0; pi < nParts; pi++) {
      var pm = parsedParts[pi].measures[mi];
      if (!pm) continue;
      for (var j = 0; j < pm.items.length; j++) {
        var off = pm.items[j].offset;
        if (!offsetMap[off]) { offsetMap[off] = true; offsets.push(off); }
      }
    }
    offsets.sort(function (a, b) { return a - b; });
    for (var oi = 0; oi < offsets.length; oi++) {
      var oVal = offsets[oi];
      var nextOff = (oi + 1 < offsets.length) ? offsets[oi + 1] : (maxTicks > oVal ? maxTicks : (oVal + CHORAL_TICK_Q));
      var spanTicks = Math.max(30, nextOff - oVal);
      var weight = Math.max(8, Math.round(Math.sqrt(spanTicks / 30) * 6));
      columns.push({ kind: 'slot', measureIdx: mi, offset: oVal, ticks: spanTicks, weight: weight });
    }
    if (closeBar) columns.push({ kind: 'bar', measureIdx: mi, barTok: closeBar });
  }
  return {
    columns: columns,
    measureCount: maxM,
    countMismatch: countMismatch,
    mismatches: mismatches,
    ok: !countMismatch && mismatches.length === 0
  };
}

function choralFormatPartLabel(label) {
  var wrap = document.createElement('span');
  wrap.className = 'ch-part-lbl';
  var raw = String(label || '').trim();
  if (!raw) return wrap;
  var slash = raw.indexOf('/');
  if (slash > 0 && slash < raw.length - 1) {
    wrap.className += ' is-stacked';
    var top = document.createElement('span');
    top.className = 'ch-part-line';
    top.textContent = raw.slice(0, slash);
    var bot = document.createElement('span');
    bot.className = 'ch-part-line';
    bot.textContent = raw.slice(slash + 1);
    wrap.appendChild(top);
    wrap.appendChild(bot);
    return wrap;
  }
  var lastCh = raw.charAt(raw.length - 1);
  if (raw.length >= 2 && lastCh >= '0' && lastCh <= '9') {
    var main = document.createElement('span');
    main.textContent = raw.slice(0, -1);
    var sub = document.createElement('sub');
    sub.className = 'ch-part-sub';
    sub.textContent = lastCh;
    wrap.appendChild(main);
    wrap.appendChild(sub);
    return wrap;
  }
  wrap.textContent = raw;
  return wrap;
}

function choralEnsureCss() {
  if (typeof document === 'undefined' || document.getElementById('cecp-choral-css')) return;
  var s = document.createElement('style');
  s.id = 'cecp-choral-css';
  s.textContent = [
    '#music-library .sw-choral-row,.sw-choral-row{display:flex;flex-direction:column;align-items:stretch;width:100%;overflow:visible;margin-bottom:8px;position:relative;padding-top:2px;padding-bottom:0;}',
    '#music-library .choral-grid,.choral-grid{display:grid;position:relative;align-items:end;width:max-content;min-width:100%;box-sizing:border-box;overflow:visible;}',
    '#music-library .ch-gutter-cell,.ch-gutter-cell{grid-column:1;display:flex;align-items:center;justify-content:flex-end;padding-right:5px;padding-left:10px;min-height:100%;box-sizing:border-box;position:relative;z-index:2;user-select:none;}',
    '#music-library .ch-part-lbl,.ch-part-lbl{display:inline-flex;align-items:baseline;justify-content:flex-end;font-family:"Space Mono","DM Mono",monospace;font-size:12px;font-weight:700;line-height:1;letter-spacing:-0.02em;color:currentColor;opacity:0.88;}',
    '#music-library .ch-part-lbl.is-stacked,.ch-part-lbl.is-stacked{flex-direction:column;align-items:center;justify-content:center;font-size:10.5px;line-height:1.05;gap:1px;}',
    '#music-library .ch-part-sub,.ch-part-sub{font-size:9px;line-height:0;vertical-align:sub;margin-left:0.5px;}',
    '#music-library .ch-bar-no,.ch-bar-no{position:absolute;top:-14px;left:2px;font-family:"Space Mono","DM Mono",monospace;font-size:10px;font-weight:600;line-height:1;color:currentColor;opacity:0.58;pointer-events:none;white-space:nowrap;}',
    '#music-library .ch-note-cell,.ch-note-cell{display:flex;align-items:flex-end;justify-content:center;position:relative;padding:0 1px;box-sizing:border-box;}',
    '#music-library .ch-note-cell.has-aug,.ch-note-cell.has-aug{padding-right:6px;}',
    '#music-library .sw-choral-row .jp-num,.sw-choral-row .jp-num{font-size:20px;}',
    '#music-library .sw-choral-row .jp-plain-top,.sw-choral-row .jp-plain-top{height:6px;}',
    '#music-library .sw-choral-row .jp-plain-bot,.sw-choral-row .jp-plain-bot{height:9px;}',
    '#music-library .sw-choral-row .jp-dot-top,.sw-choral-row .jp-dot-top{height:6px;top:-1px;}',
    '#music-library .sw-choral-row .jp-dot-bot,.sw-choral-row .jp-dot-bot{height:6px;}',
    '#music-library .sw-choral-row .jp-lines-wrap,.sw-choral-row .jp-lines-wrap{padding-bottom:3px;}',
    '#music-library .sw-choral-row .jp-num-row,.sw-choral-row .jp-num-row{padding-bottom:2px;}',
    '#music-library .sw-choral-row .jp-wrap .jp-dot-bot,.sw-choral-row .jp-wrap .jp-dot-bot{top:-7.5px;}',
    '#music-library .sw-choral-row .jp-wrap:has(.jp-u1-line) .jp-dot-bot,.sw-choral-row .jp-wrap:has(.jp-u1-line) .jp-dot-bot{top:-0.5px;}',
    '#music-library .sw-choral-row .jp-wrap:has(.jp-u2-line) .jp-dot-bot,.sw-choral-row .jp-wrap:has(.jp-u2-line) .jp-dot-bot{top:2px;}',
    '#music-library .sw-choral-row .jp-wrap:has(.jp-u3-line) .jp-dot-bot,.sw-choral-row .jp-wrap:has(.jp-u3-line) .jp-dot-bot{top:5px;}',
    '#music-library .ch-chord-cell,.ch-chord-cell{display:flex;align-items:flex-end;justify-content:center;font-size:13.5px;min-height:13px;padding:0 1px;white-space:nowrap;overflow:visible;}',
    '#music-library .ch-chord-cell .chord-chip,.ch-chord-cell .chord-chip{font-size:0.86em;}',
    '#music-library .ch-ly-cell,.ch-ly-cell{display:flex;align-items:flex-start;justify-content:center;text-align:center;min-height:0 !important;padding:0 1px 1px;line-height:1.12;white-space:nowrap;}',
    '#music-library .ch-ly-cell.has-punct,.ch-ly-cell.has-punct{padding-right:6px;}',
    '#music-library .ch-ly-cell .p-punct,.ch-ly-cell .p-punct{display:inline-block;width:0;overflow:visible;white-space:pre;pointer-events:none;}',
    '#music-library .ch-ly-prefix,.ch-ly-prefix{grid-column:1;display:flex;align-items:flex-start;justify-content:flex-end;padding:0 5px 1px 10px;line-height:1.12;font-family:"Noto Serif SC",serif;font-size:15px;font-weight:600;white-space:nowrap;user-select:none;opacity:0.85;}',
    '#music-library .ch-part-gap,.ch-part-gap{padding-bottom:3px;}',
    '#music-library .ch-part-gap-solo,.ch-part-gap-solo{padding-bottom:5px;}',
    '#music-library .ch-bar-span,.ch-bar-span{display:flex;align-items:stretch;justify-content:center;align-self:stretch;position:relative;z-index:2;padding:0 1px;box-sizing:border-box;pointer-events:none;}',
    '#music-library .ch-bar-inner,.ch-bar-inner{display:inline-flex;align-items:stretch;height:100%;position:relative;}',
    '#music-library .ch-bar-line,.ch-bar-line{display:block;height:100%;background:currentColor;flex-shrink:0;}',
    '#music-library .ch-bar-gap,.ch-bar-gap{display:block;flex-shrink:0;}',
    '#music-library .ch-bar-dots-col,.ch-bar-dots-col{position:relative;width:5px;flex-shrink:0;height:100%;}',
    '#music-library .ch-bar-dot,.ch-bar-dot{position:absolute;left:1px;width:3px;height:3px;border-radius:50%;background:currentColor;}',
    '#music-library .ch-ts-cell,.ch-ts-cell{display:flex;align-items:center;justify-content:center;padding:0 3px;}',
    '#music-library .ch-bracket-svg,.ch-bracket-svg{position:absolute;left:0;top:0;width:14px;height:100%;overflow:visible;pointer-events:none;z-index:3;color:currentColor;}',
    '#music-library .ch-arc-layer,.ch-arc-layer{position:absolute;left:0;top:0;width:0;height:0;overflow:visible;pointer-events:none;z-index:4;color:currentColor;}',
    '#music-library .ch-prefix-col,.ch-prefix-col{display:inline-flex;flex-direction:column;align-items:flex-end;flex-shrink:0;margin-right:6px;padding-left:2px;position:relative;}',
    '#music-library .ch-prefix-chord,.ch-prefix-chord{min-height:15px;visibility:hidden;}',
    '#music-library .ch-prefix-n,.ch-prefix-n{height:var(--row-note-height,0px);min-height:42px;position:relative;width:100%;}',
    '#music-library .ch-prefix-ly,.ch-prefix-ly{white-space:nowrap;display:flex;align-items:center;justify-content:flex-end;font-family:"Noto Serif SC",serif;font-size:15px;font-weight:600;line-height:1.2;text-align:right;min-height:var(--row-lyric-height,0px);}',
    '#music-library .ch-suffix-col,.ch-suffix-col{display:inline-flex;flex-direction:column;align-items:flex-start;flex-shrink:0;margin-left:8px;}',
    '#music-library .ch-suffix-ly,.ch-suffix-ly{white-space:nowrap;display:flex;align-items:center;font-family:"Noto Serif SC",serif;font-size:14px;font-weight:500;line-height:1.2;min-height:var(--row-lyric-height,0px);opacity:0.88;}',
    '#music-library .jp-dual-bot .jp-lines-wrap,#music-library .jp-dual-bot .jp-num-row,#music-library .jp-dual-bot .jp-num,.jp-dual-bot .jp-lines-wrap,.jp-dual-bot .jp-num-row,.jp-dual-bot .jp-num{width:auto;min-width:1em;white-space:nowrap;}',
    '#music-library .sw-choral-row .jp-fermata,.sw-choral-row .jp-fermata{padding-top:13px;}',
    '#music-library .sw-choral-row .jp-fermata-svg,.sw-choral-row .jp-fermata-svg{top:1px;left:50%;margin-left:-8px;width:16px;height:10px;display:block;pointer-events:none;overflow:visible;}',
    '#music-library .sw-page .sw-lb.sw-a4-tight .sw-choral-row,.sw-page .sw-lb.sw-a4-tight .sw-choral-row{margin-bottom:4px;padding-top:0;}',
    '#music-library .sw-page .sw-lb.sw-a4-tight .ch-part-gap,.sw-page .sw-lb.sw-a4-tight .ch-part-gap{padding-bottom:2px;}',
    '#music-library .sw-page .sw-lb.sw-a4-tight .ch-part-gap-solo,.sw-page .sw-lb.sw-a4-tight .ch-part-gap-solo{padding-bottom:3px;}',
    '#music-library .sw-page .sw-lb.sw-a4-tight .ch-chord-cell,.sw-page .sw-lb.sw-a4-tight .ch-chord-cell{min-height:11px;line-height:1.02;}',
    '#music-library .sw-page .sw-lb.sw-a4-tight .ch-ly-cell,.sw-page .sw-lb.sw-a4-tight .ch-ly-cell{line-height:1.06;padding-bottom:0;}',
    '#music-library .sw-page .sw-lb.sw-a4-tight .ch-ly-prefix,.sw-page .sw-lb.sw-a4-tight .ch-ly-prefix{line-height:1.06;padding-bottom:0;}',
    '#music-library .sw-page .sw-lb.sw-a4-tight .sw-choral-row .ch-no-hdot .jp-dot-top,.sw-page .sw-lb.sw-a4-tight .sw-choral-row .ch-no-hdot .jp-dot-top{height:1px;top:0;}',
    '#music-library .sw-page .sw-lb.sw-a4-tight .sw-choral-row .ch-no-hdot .jp-plain-top,.sw-page .sw-lb.sw-a4-tight .sw-choral-row .ch-no-hdot .jp-plain-top{height:1px !important;}',
    '#music-library .sw-page .sw-lb.sw-a4-tight .sw-choral-row .ch-note-cell:not(.ch-no-hdot) .jp-dot-top,.sw-page .sw-lb.sw-a4-tight .sw-choral-row .ch-note-cell:not(.ch-no-hdot) .jp-dot-top{height:6px;top:0;}',
    '#music-library .sw-page .sw-lb.sw-a4-tight .sw-choral-row .ch-note-cell:not(.ch-no-hdot) .jp-plain-top,.sw-page .sw-lb.sw-a4-tight .sw-choral-row .ch-note-cell:not(.ch-no-hdot) .jp-plain-top{height:6px !important;}',
    '#music-library .sw-page .sw-lb.sw-a4-tight .sw-choral-row .ch-no-hdot .jp-fermata,.sw-page .sw-lb.sw-a4-tight .sw-choral-row .ch-no-hdot .jp-fermata{padding-top:12px;}',
    '#music-library .sw-page .sw-lb.sw-a4-tight .sw-choral-row .ch-no-beam.ch-no-ldot .jp-num-row,.sw-page .sw-lb.sw-a4-tight .sw-choral-row .ch-no-beam.ch-no-ldot .jp-num-row{padding-bottom:1px;}',
    '#music-library .sw-page .sw-lb.sw-a4-tight .sw-choral-row .ch-no-beam.ch-no-ldot .jp-lines-wrap,.sw-page .sw-lb.sw-a4-tight .sw-choral-row .ch-no-beam.ch-no-ldot .jp-lines-wrap{padding-bottom:1px;}',
    '#music-library .sw-page .sw-lb.sw-a4-tight .sw-choral-row .ch-no-beam.ch-no-ldot .jp-dot-bot,.sw-page .sw-lb.sw-a4-tight .sw-choral-row .ch-no-beam.ch-no-ldot .jp-dot-bot{height:1px;}',
    '#music-library .sw-page .sw-lb.sw-a4-tight .sw-choral-row .ch-no-beam.ch-no-ldot .jp-plain-bot,.sw-page .sw-lb.sw-a4-tight .sw-choral-row .ch-no-beam.ch-no-ldot .jp-plain-bot{height:2px;}',
    '#music-library .sw-page .sw-lb.sw-a4-tight .sw-choral-row .ch-no-beam.ch-ldot1 .jp-num-row,.sw-page .sw-lb.sw-a4-tight .sw-choral-row .ch-no-beam.ch-ldot1 .jp-num-row{padding-bottom:1px;}',
    '#music-library .sw-page .sw-lb.sw-a4-tight .sw-choral-row .ch-no-beam.ch-ldot1 .jp-lines-wrap,.sw-page .sw-lb.sw-a4-tight .sw-choral-row .ch-no-beam.ch-ldot1 .jp-lines-wrap{padding-bottom:2px;}',
    '#music-library .sw-page .sw-lb.sw-a4-tight .sw-choral-row .ch-no-beam.ch-ldot1 .jp-wrap .jp-dot-bot,.sw-page .sw-lb.sw-a4-tight .sw-choral-row .ch-no-beam.ch-ldot1 .jp-wrap .jp-dot-bot{height:3px;top:-4.5px;}',
    '#music-library .sw-page .sw-lb.sw-a4-tight .sw-choral-row .ch-no-beam.ch-ldot1 .jp-plain-bot,.sw-page .sw-lb.sw-a4-tight .sw-choral-row .ch-no-beam.ch-ldot1 .jp-plain-bot{height:4px;}',
    '#music-library .sw-page .sw-lb.sw-a4-tight .sw-choral-row .ch-u1-only.ch-no-ldot .jp-num-row,.sw-page .sw-lb.sw-a4-tight .sw-choral-row .ch-u1-only.ch-no-ldot .jp-num-row{padding-bottom:1px;}',
    '#music-library .sw-page .sw-lb.sw-a4-tight .sw-choral-row .ch-u1-only.ch-no-ldot .jp-lines-wrap,.sw-page .sw-lb.sw-a4-tight .sw-choral-row .ch-u1-only.ch-no-ldot .jp-lines-wrap{padding-bottom:2px;}',
    '#music-library .sw-page .sw-lb.sw-a4-tight .sw-choral-row .ch-u1-only.ch-no-ldot .jp-u1-line,.sw-page .sw-lb.sw-a4-tight .sw-choral-row .ch-u1-only.ch-no-ldot .jp-u1-line{bottom:1px;}',
    '#music-library .sw-page .sw-lb.sw-a4-tight .sw-choral-row .ch-u1-only.ch-no-ldot .jp-dot-bot,.sw-page .sw-lb.sw-a4-tight .sw-choral-row .ch-u1-only.ch-no-ldot .jp-dot-bot{height:1px;}',
    '#music-library .sw-page .sw-lb.sw-a4-tight .sw-choral-row .ch-u1-only.ch-no-ldot .jp-plain-bot,.sw-page .sw-lb.sw-a4-tight .sw-choral-row .ch-u1-only.ch-no-ldot .jp-plain-bot{height:3px;}',
    '#music-library .sw-page .sw-lb.sw-a4-tight .sw-choral-row .ch-u1-only.ch-ldot1 .jp-num-row,.sw-page .sw-lb.sw-a4-tight .sw-choral-row .ch-u1-only.ch-ldot1 .jp-num-row{padding-bottom:1px;}',
    '#music-library .sw-page .sw-lb.sw-a4-tight .sw-choral-row .ch-u1-only.ch-ldot1 .jp-lines-wrap,.sw-page .sw-lb.sw-a4-tight .sw-choral-row .ch-u1-only.ch-ldot1 .jp-lines-wrap{padding-bottom:3px;}',
    '#music-library .sw-page .sw-lb.sw-a4-tight .sw-choral-row .ch-u1-only.ch-ldot1 .jp-u1-line,.sw-page .sw-lb.sw-a4-tight .sw-choral-row .ch-u1-only.ch-ldot1 .jp-u1-line{bottom:1.5px;}',
    '#music-library .sw-page .sw-lb.sw-a4-tight .sw-choral-row .ch-u1-only.ch-ldot1 .jp-wrap:has(.jp-u1-line) .jp-dot-bot,.sw-page .sw-lb.sw-a4-tight .sw-choral-row .ch-u1-only.ch-ldot1 .jp-wrap:has(.jp-u1-line) .jp-dot-bot{height:4px;top:0.5px;}',
    '#music-library .sw-page .sw-lb.sw-a4-tight .sw-choral-row .ch-u1-only.ch-ldot1 .jp-wrap:not(:has(.jp-u1-line)) .jp-dot-bot,.sw-page .sw-lb.sw-a4-tight .sw-choral-row .ch-u1-only.ch-ldot1 .jp-wrap:not(:has(.jp-u1-line)) .jp-dot-bot{height:4px;top:-5px;}',
    '#music-library .sw-page .sw-lb.sw-a4-tight .sw-choral-row .ch-u1-only.ch-ldot1 .jp-plain-bot,.sw-page .sw-lb.sw-a4-tight .sw-choral-row .ch-u1-only.ch-ldot1 .jp-plain-bot{height:6px;}'
  ].join('');
  (document.head || document.documentElement).appendChild(s);
}

function choralBuildLyricPrefixCol(prefixes, showChord, nLy, bold) {
  choralEnsureCss();
  var NB = String.fromCharCode(160);
  var col = document.createElement('div');
  col.className = 'ch-prefix-col';
  if (showChord) {
    var ch = document.createElement('div');
    ch.className = 'ch-prefix-chord';
    ch.textContent = NB;
    col.appendChild(ch);
  }
  var nBox = document.createElement('div');
  nBox.className = 'ch-prefix-n';
  col.appendChild(nBox);
  var count = Math.max(nLy || 0, prefixes ? prefixes.length : 0);
  for (var j = 0; j < count; j++) {
    var ly = document.createElement('div');
    ly.className = 'ch-prefix-ly p-lyric' + (j ? ' p-lyric' + (j + 1) : '') + (j >= 4 ? ' p-lyric-extra' : '') + (bold ? ' bold' : '');
    ly.textContent = (prefixes && prefixes[j]) ? prefixes[j] : NB;
    col.appendChild(ly);
  }
  return col;
}

function choralBuildLyricSuffixCol(suffixes, showChord, nLy, bold) {
  choralEnsureCss();
  var NB = String.fromCharCode(160);
  var col = document.createElement('div');
  col.className = 'ch-suffix-col';
  if (showChord) {
    var ch = document.createElement('div');
    ch.className = 'ch-prefix-chord';
    ch.textContent = NB;
    col.appendChild(ch);
  }
  var nBox = document.createElement('div');
  nBox.className = 'ch-prefix-n';
  col.appendChild(nBox);
  var count = Math.max(nLy || 0, suffixes ? suffixes.length : 0);
  for (var j = 0; j < count; j++) {
    var ly = document.createElement('div');
    ly.className = 'ch-suffix-ly p-lyric' + (j ? ' p-lyric' + (j + 1) : '') + (j >= 4 ? ' p-lyric-extra' : '') + (bold ? ' bold' : '');
    ly.textContent = (suffixes && suffixes[j]) ? suffixes[j] : NB;
    col.appendChild(ly);
  }
  return col;
}

function choralAttachBarNo(row, barNo) {
  if (!row || barNo == null || barNo === '') return;
  choralEnsureCss();
  var prevTags = row.querySelectorAll('.ch-bar-no');
  for (var i = 0; i < prevTags.length; i++) prevTags[i].remove();
  var tag = document.createElement('span');
  tag.className = 'ch-bar-no';
  tag.textContent = String(barNo);
  var prefix = row.querySelector('.ch-prefix-col .ch-prefix-n');
  if (prefix) {
    tag.style.top = '0px';
    tag.style.left = '0px';
    prefix.appendChild(tag);
  } else {
    row.style.position = 'relative';
    tag.style.top = '4px';
    tag.style.left = '-4px';
    row.appendChild(tag);
  }
}

function choralMakeSpanBar(barTok) {
  var bn = choralSplitBarNav(barTok);
  var bar = bn.bar || '|';
  var wrap = document.createElement('div');
  wrap.className = 'ch-bar-span';
  wrap.setAttribute('data-bar', bar);
  var inner = document.createElement('div');
  inner.className = 'ch-bar-inner';
  function mkLine(wPx) {
    var el = document.createElement('span');
    el.className = 'ch-bar-line';
    el.style.width = wPx + 'px';
    return el;
  }
  function mkGap(wPx) {
    var g = document.createElement('span');
    g.className = 'ch-bar-gap';
    g.style.width = wPx + 'px';
    return g;
  }
  function mkDots(side) {
    var d = document.createElement('span');
    d.className = 'ch-bar-dots-col';
    d.setAttribute('data-dot-side', side);
    return d;
  }
  if (bar === '|') { inner.appendChild(mkLine(1.3)); }
  else if (bar === '||') { inner.appendChild(mkLine(1.3)); inner.appendChild(mkGap(2)); inner.appendChild(mkLine(1.3)); }
  else if (bar === '||/' || bar === '|]') { inner.appendChild(mkLine(1.3)); inner.appendChild(mkGap(2.2)); inner.appendChild(mkLine(3.2)); }
  else if (bar === '|:') { inner.appendChild(mkLine(3.2)); inner.appendChild(mkGap(1.5)); inner.appendChild(mkLine(1.3)); inner.appendChild(mkGap(2)); inner.appendChild(mkDots('r')); }
  else if (bar === ':|') { inner.appendChild(mkDots('l')); inner.appendChild(mkGap(2)); inner.appendChild(mkLine(1.3)); inner.appendChild(mkGap(1.5)); inner.appendChild(mkLine(3.2)); }
  else if (bar === '|:|') { inner.appendChild(mkDots('l')); inner.appendChild(mkGap(2)); inner.appendChild(mkLine(1.3)); inner.appendChild(mkGap(1.5)); inner.appendChild(mkLine(3.2)); inner.appendChild(mkGap(2)); inner.appendChild(mkLine(3.2)); inner.appendChild(mkGap(1.5)); inner.appendChild(mkLine(1.3)); inner.appendChild(mkGap(2)); inner.appendChild(mkDots('r')); }
  else { inner.appendChild(mkLine(1.3)); }
  wrap.appendChild(inner);
  return wrap;
}

function choralBuildLineRow(line, ctx) {
  choralEnsureCss();
  ctx = ctx || {};
  var NB = String.fromCharCode(160);
  var show = ctx.show || { chord: true, jianpu: true, lyric: true, pinyin: false };
  var bold = (ctx.bold != null) ? !!ctx.bold : !!(line && line.b);
  var st = ctx.st || 0;
  var useFlat = !!ctx.useFlat;
  var trChordFn = ctx.trChord || function (c) { return c; };
  var setChordFn = ctx.setChordContent || function (el, tx) { el.textContent = String(tx || ''); };
  var setLyricFn = ctx.setLyricContent || function (el, tx) { el.textContent = String(tx || ''); };
  var splitChordFn = ctx.splitChordStack || (typeof CecpStrictAlign !== 'undefined' && CecpStrictAlign.splitChordStack) || function (t) { return t ? String(t).split(',') : []; };
  var splitPunctFn = ctx.splitTrailingPunct || (typeof CecpStrictAlign !== 'undefined' && CecpStrictAlign.splitTrailingPunct) || function (s) { return { base: String(s || ''), punct: '' }; };
  var normLyricFn = ctx.normLyricText || function (s) { return String(s || ''); };
  var parseTokenFn = ctx.parseJpToken || function (t) { var sp = document.createElement('span'); sp.textContent = t; return sp; };
  var mkTsFn = ctx.makeTimeSignature || function (ts) { var sp = document.createElement('span'); sp.textContent = ts; return sp; };

  var parts = choralVisibleParts(line);
  var parsedParts = [];
  var pi;
  for (pi = 0; pi < parts.length; pi++) parsedParts.push(choralParsePartMeasures(parts[pi], ctx));
  var gridSpec = choralComputeMeasureGrid(parsedParts);

  var row = document.createElement('div');
  row.className = 'sw-lrow prev-row sw-choral-row' + (bold ? ' bold' : '');
  var grid = document.createElement('div');
  grid.className = 'choral-grid';

  var naturalCols = ['auto'];
  var stretchCols = ['auto'];
  var evenCols = ['auto'];
  var colToGridCol = [];
  for (var ci = 0; ci < gridSpec.columns.length; ci++) {
    var col = gridSpec.columns[ci];
    colToGridCol.push(naturalCols.length + 1);
    if (col.kind === 'bar' || col.kind === 'ts') {
      naturalCols.push('auto');
      stretchCols.push('auto');
      evenCols.push('auto');
    } else {
      naturalCols.push('auto');
      stretchCols.push('minmax(max-content,' + col.weight + 'fr)');
      evenCols.push('minmax(max-content,1fr)');
    }
  }
  grid._choralNaturalCols = naturalCols.join(' ');
  grid._choralStretchCols = stretchCols.join(' ');
  grid._choralEvenCols = evenCols.join(' ');
  grid.style.gridTemplateColumns = grid._choralNaturalCols;

  var partMeta = [];
  var curRow = 1;
  var firstNoteRow = -1, lastNoteRow = -1;

  for (pi = 0; pi < parts.length; pi++) {
    var partObj = parts[pi];
    var parsed = parsedParts[pi];
    var hasAnyChord = false;
    if (show.chord) {
      for (var s0 = 0; s0 < parsed.slots.length; s0++) {
        if (parsed.slots[s0].chord) { hasAnyChord = true; break; }
      }
    }
    var nLy = show.lyric ? parsed.maxLyrics : 0;
    var hasAnyLyric = false;
    if (nLy > 0) {
      for (var s1 = 0; s1 < parsed.slots.length && !hasAnyLyric; s1++) {
        for (var l1 = 0; l1 < nLy; l1++) {
          if (parsed.slots[s1].lyrics[l1] != null) { hasAnyLyric = true; break; }
        }
      }
      if (!hasAnyLyric) nLy = 0;
    }

    var chordRow = hasAnyChord ? curRow++ : -1;
    var noteRow = curRow++;
    if (firstNoteRow < 0) firstNoteRow = noteRow;
    lastNoteRow = noteRow;
    var lyricRows = [];
    for (var l2 = 0; l2 < nLy; l2++) lyricRows.push(curRow++);
    var gapRow = (pi < parts.length - 1) ? curRow++ : -1;

    var slotLookup = {};
    for (var mi = 0; mi < parsed.measures.length; mi++) {
      var mItems = parsed.measures[mi].items;
      for (var ii = 0; ii < mItems.length; ii++) {
        slotLookup[mi + ':' + mItems[ii].offset] = mItems[ii];
      }
    }

    partMeta.push({
      pi: pi,
      group: (partObj && partObj.group === 'solo') ? 'solo' : 'choir',
      label: (partObj && partObj.part) || '',
      chordRow: chordRow,
      noteRow: noteRow,
      lyricRows: lyricRows,
      gapRow: gapRow,
      parsed: parsed
    });

    var gutter = document.createElement('div');
    gutter.className = 'ch-gutter-cell';
    gutter.style.gridRow = String(noteRow);
    gutter.setAttribute('data-ch-gutter-part', String(pi));
    gutter.setAttribute('data-ch-group', (partObj && partObj.group === 'solo') ? 'solo' : 'choir');
    gutter.appendChild(choralFormatPartLabel(partObj && partObj.part));
    if (pi === 0 && line && line.barNo != null && line.barNo !== '') {
      var bno = document.createElement('span');
      bno.className = 'ch-bar-no';
      bno.textContent = String(line.barNo);
      gutter.appendChild(bno);
    }
    grid.appendChild(gutter);
    if (lyricRows.length && Array.isArray(partObj && partObj.lyricPrefix) && partObj.lyricPrefix.length) {
      for (var lpi = 0; lpi < lyricRows.length; lpi++) {
        var lpTxt = partObj.lyricPrefix[lpi];
        if (lpTxt == null || lpTxt === '') continue;
        var lpEl = document.createElement('div');
        lpEl.className = 'ch-ly-prefix p-lyric' + (lpi ? ' p-lyric' + (lpi + 1) : '') + (lpi >= 4 ? ' p-lyric-extra' : '') + (bold ? ' bold' : '');
        lpEl.style.gridColumn = '1';
        lpEl.style.gridRow = String(lyricRows[lpi]);
        lpEl.textContent = String(lpTxt);
        grid.appendChild(lpEl);
      }
    }

    var partNoteCells = [];
    for (var c2 = 0; c2 < gridSpec.columns.length; c2++) {
      var gCol = gridSpec.columns[c2];
      var gColNum = colToGridCol[c2];
      if (gCol.kind === 'ts') {
        var tsCell = document.createElement('div');
        tsCell.className = 'ch-ts-cell';
        tsCell.style.gridColumn = String(gColNum);
        tsCell.style.gridRow = String(noteRow);
        tsCell.appendChild(mkTsFn(gCol.ts));
        grid.appendChild(tsCell);
        continue;
      }
      if (gCol.kind !== 'slot') continue;
      var item = slotLookup[gCol.measureIdx + ':' + gCol.offset] || null;
      if (!item) continue;

      if (chordRow > 0) {
        var chCell = document.createElement('div');
        chCell.className = 'ch-chord-cell';
        chCell.style.gridColumn = String(gColNum);
        chCell.style.gridRow = String(chordRow);
        chCell.setAttribute('data-ch-part', String(pi));
        if (item.chord) {
          var stks = splitChordFn(item.chord);
          if (stks.length <= 1) {
            setChordFn(chCell, trChordFn(item.chord, st, useFlat));
            if (ctx.chordChipDecorate) ctx.chordChipDecorate(chCell);
          } else {
            for (var sk = stks.length - 1; sk >= 0; sk--) {
              var stkEl = document.createElement('div');
              stkEl.className = 'p-chord-stk';
              setChordFn(stkEl, trChordFn(stks[sk], st, useFlat));
              if (ctx.chordChipDecorate) ctx.chordChipDecorate(stkEl);
              chCell.appendChild(stkEl);
            }
          }
        } else {
          chCell.textContent = NB;
          chCell.style.visibility = 'hidden';
        }
        grid.appendChild(chCell);
      }

      var nCell = document.createElement('div');
      nCell.className = 'ch-note-cell' + (item.tok.indexOf(String.fromCharCode(0x00B7)) >= 0 ? ' has-aug' : '');
      nCell.style.gridColumn = String(gColNum);
      nCell.style.gridRow = String(noteRow);
      nCell.style.minWidth = (gCol.ticks >= 360 ? 28 : gCol.ticks >= 240 ? 24 : gCol.ticks >= 120 ? 20 : 17) + 'px';
      nCell.setAttribute('data-ch-part', String(pi));
      if (item.noteGlobalIdx >= 0) nCell.setAttribute('data-ch-nidx', String(item.noteGlobalIdx));
      if (item.isSp) nCell.setAttribute('data-sp', '1');
      if (item.bb) nCell.setAttribute('data-bb', '1');
      if (ctx.onSlotClick) {
        var clickPartIdx = (line && Array.isArray(line.parts)) ? line.parts.indexOf(partObj) : pi;
        if (clickPartIdx < 0) clickPartIdx = pi;
        (function (pIdx, segIdx) {
          nCell.addEventListener('click', function () { ctx.onSlotClick(pIdx, segIdx); });
        })(clickPartIdx, item.segIdx);
      }
      if (show.jianpu) nCell.appendChild(parseTokenFn(item.tok));
      grid.appendChild(nCell);
      partNoteCells.push(nCell);

      for (var lr = 0; lr < lyricRows.length; lr++) {
        var lv = item.lyrics[lr];
        var lCell = document.createElement('div');
        lCell.className = 'ch-ly-cell p-lyric' + (lr ? ' p-lyric' + (lr + 1) : '') + (lr >= 4 ? ' p-lyric-extra' : '') + (show.pinyin ? ' p-lyric-py' : '') + (bold ? ' bold' : '');
        lCell.style.gridColumn = String(gColNum);
        lCell.style.gridRow = String(lyricRows[lr]);
        if (lv == null) {
          setLyricFn(lCell, NB);
        } else {
          var lsp = splitPunctFn(lv);
          if (lsp.punct) {
            lCell.className += ' has-punct';
            setLyricFn(lCell, normLyricFn(lsp.base || NB));
            var pEl = document.createElement('span');
            pEl.className = 'p-punct';
            pEl.textContent = lsp.punct;
            lCell.appendChild(pEl);
          } else {
            setLyricFn(lCell, normLyricFn(lv));
          }
        }
        grid.appendChild(lCell);
      }
    }

    if (partNoteCells.length) {
      var hasHDot = false, maxLDot = 0, hasU1 = false, hasU2 = false;
      for (var pnc0 = 0; pnc0 < partNoteCells.length; pnc0++) {
        var pncEl = partNoteCells[pnc0];
        if (!hasHDot && pncEl.querySelector('.jp-dot-top > span')) hasHDot = true;
        var ldN = pncEl.querySelectorAll('.jp-dot-bot > span').length;
        if (ldN > maxLDot) maxLDot = ldN;
        if (!hasU1 && pncEl.querySelector('.jp-u1-line')) hasU1 = true;
        if (!hasU2 && pncEl.querySelector('.jp-u2-line,.jp-u3-line')) hasU2 = true;
      }
      var pncCls = '';
      if (!hasHDot) pncCls += ' ch-no-hdot';
      if (!hasU1 && !hasU2) pncCls += ' ch-no-beam';
      else if (hasU1 && !hasU2) pncCls += ' ch-u1-only';
      if (maxLDot === 0) pncCls += ' ch-no-ldot';
      else if (maxLDot === 1) pncCls += ' ch-ldot1';
      if (pncCls) {
        for (var pnc1 = 0; pnc1 < partNoteCells.length; pnc1++) partNoteCells[pnc1].className += pncCls;
      }
    }

    if (gapRow > 0) {
      var gapEl = document.createElement('div');
      gapEl.className = (partObj && partObj.group === 'solo') ? 'ch-part-gap-solo' : 'ch-part-gap';
      gapEl.style.gridColumn = '1';
      gapEl.style.gridRow = String(gapRow);
      grid.appendChild(gapEl);
    }
  }

  for (var bIdx = 0; bIdx < gridSpec.columns.length; bIdx++) {
    var bCol = gridSpec.columns[bIdx];
    if (bCol.kind !== 'bar') continue;
    var spanBar = choralMakeSpanBar(bCol.barTok);
    spanBar.style.gridColumn = String(colToGridCol[bIdx]);
    spanBar.style.gridRow = firstNoteRow + ' / ' + (lastNoteRow + 1);
    grid.appendChild(spanBar);
  }

  row._choralMeta = partMeta;
  row.appendChild(grid);
  return row;
}

function choralComputeArcLifts(groups, tups) {
  var i, j, g, h, t, maxD = 0, minL;
  for (i = 0; i < groups.length; i++) {
    g = groups[i];
    g._d = 0;
    for (j = 0; j < groups.length; j++) {
      h = groups[j];
      if (h !== g && h.s <= g.s && g.e <= h.e && (h.e - h.s) > (g.e - g.s)) g._d++;
    }
    if (g._d > maxD) maxD = g._d;
  }
  for (i = 0; i < groups.length; i++) groups[i]._lift = maxD - groups[i]._d;
  for (i = 0; i < tups.length; i++) {
    t = tups[i];
    minL = 0;
    for (j = 0; j < groups.length; j++) {
      g = groups[j];
      if (g.tie && t.s < g.e && g.s < t.e) minL = Math.max(minL, g._lift + 1);
      else if (!g.tie && t.s <= g.s && g.e <= t.e && (t.e - t.s) > (g.e - g.s)) minL = Math.max(minL, g._lift + 1);
    }
    t._lift = minL;
  }
  return maxD;
}

function choralResetLayout(scope) {
  if (!scope || !scope.querySelectorAll) return;
  choralEnsureCss();
  var choralRows = scope.querySelectorAll('.sw-choral-row');
  for (var i = 0; i < choralRows.length; i++) {
    var grid = choralRows[i].querySelector('.choral-grid');
    if (!grid) continue;
    grid.style.width = '';
    if (grid._choralNaturalCols) grid.style.gridTemplateColumns = grid._choralNaturalCols;
    var oldBr = grid.querySelector('.ch-bracket-svg');
    if (oldBr) oldBr.remove();
    var oldArc = grid.querySelector('.ch-arc-layer');
    if (oldArc) oldArc.remove();
    var uLines = grid.querySelectorAll('.jp-u1-line,.jp-u2-line,.jp-u3-line');
    for (var u0 = 0; u0 < uLines.length; u0++) { uLines[u0].style.right = ''; uLines[u0].style.left = ''; }
    var nCells = grid.querySelectorAll('.ch-note-cell');
    for (var nc0 = 0; nc0 < nCells.length; nc0++) nCells[nc0].style.paddingTop = '';
    var cCells = grid.querySelectorAll('.ch-chord-cell');
    for (var cc0 = 0; cc0 < cCells.length; cc0++) cCells[cc0].style.marginBottom = '';
    var lyReset = grid.querySelectorAll('.ch-ly-cell');
    for (var lc0 = 0; lc0 < lyReset.length; lc0++) lyReset[lc0].style.paddingTop = '';
    var bSpans = grid.querySelectorAll('.ch-bar-span');
    for (var bs0 = 0; bs0 < bSpans.length; bs0++) { bSpans[bs0].style.paddingTop = ''; bSpans[bs0].style.paddingBottom = ''; }
    var dotCols = grid.querySelectorAll('.ch-bar-dots-col');
    for (var dc0 = 0; dc0 < dotCols.length; dc0++) dotCols[dc0].innerHTML = '';
    var bNos = grid.querySelectorAll('.ch-bar-no');
    for (var bn0 = 0; bn0 < bNos.length; bn0++) { bNos[bn0].style.top = ''; bNos[bn0].style.left = ''; }
  }
}

function choralMeasureNaturalMaxWidth(scope) {
  if (!scope || !scope.querySelectorAll) return 0;
  var choralRows = scope.querySelectorAll('.sw-choral-row');
  if (!choralRows.length) return 0;
  var maxW = 0;
  for (var i = 0; i < choralRows.length; i++) {
    var row = choralRows[i];
    var grid = row.querySelector('.choral-grid');
    var prevGridW = grid ? grid.style.width : '';
    var prevGridMinW = grid ? grid.style.minWidth : '';
    var prevGridCols = grid ? grid.style.gridTemplateColumns : '';
    if (grid) {
      grid.style.width = '';
      grid.style.minWidth = '0';
      if (grid._choralNaturalCols) grid.style.gridTemplateColumns = grid._choralNaturalCols;
    }
    var pd = row.style.display, pw = row.style.width;
    row.style.display = 'inline-flex';
    row.style.width = 'max-content';
    var w = Math.max(row.scrollWidth, row.offsetWidth);
    if (w > maxW) maxW = w;
    row.style.display = pd;
    row.style.width = pw;
    if (grid) {
      grid.style.width = prevGridW;
      grid.style.minWidth = prevGridMinW;
      grid.style.gridTemplateColumns = prevGridCols;
    }
  }
  return maxW;
}

function choralLayoutExtras(scope, opts) {
  if (!scope || !scope.querySelectorAll) return;
  opts = opts || {};
  choralEnsureCss();
  var choralRows = scope.querySelectorAll('.sw-choral-row');
  var hasPrefixOrSuffix = scope.querySelector('.ch-prefix-col,.ch-suffix-col');
  if (!choralRows.length && !hasPrefixOrSuffix) return;

  choralResetLayout(scope);

  var i, row, grid;
  var targetW = opts.targetWidth || 0;
  var allRows = scope.querySelectorAll('.sw-lrow');
  for (i = 0; i < allRows.length; i++) {
    var ar = allRows[i];
    var pd = ar.style.display, pw = ar.style.width;
    ar.style.display = 'inline-flex';
    ar.style.width = 'max-content';
    var aw = Math.max(ar.scrollWidth, ar.offsetWidth);
    if (aw > targetW) targetW = aw;
    ar.style.display = pd;
    ar.style.width = pw;
  }

  for (i = 0; i < choralRows.length; i++) {
    row = choralRows[i];
    grid = row.querySelector('.choral-grid');
    if (!grid) continue;
    var rPd = row.style.display, rPw = row.style.width;
    grid.style.minWidth = '0';
    row.style.display = 'inline-flex';
    row.style.width = 'max-content';
    var natGridW = grid.scrollWidth;
    grid.style.minWidth = '';
    row.style.display = rPd;
    row.style.width = rPw;
    if (targetW > natGridW + 2) {
      if (grid._choralStretchCols) grid.style.gridTemplateColumns = grid._choralStretchCols;
      grid.style.width = targetW + 'px';
      if (grid.scrollWidth > targetW + 4 && grid._choralEvenCols) {
        grid.style.gridTemplateColumns = grid._choralEvenCols;
        grid.style.width = targetW + 'px';
        if (grid.scrollWidth > targetW + 4 && grid._choralNaturalCols) {
          grid.style.gridTemplateColumns = grid._choralNaturalCols;
          grid.style.width = Math.max(targetW, grid.scrollWidth) + 'px';
        }
      }
    } else if (targetW > 0) {
      grid.style.width = Math.max(targetW, natGridW) + 'px';
    }
    var meta = row._choralMeta || [];
    var arcHost = document.createElement('div');
    arcHost.className = 'ch-arc-layer';
    var probe = grid.querySelector('.jp-num');
    var scale = 1;
    if (probe && probe.offsetWidth) {
      var pr = probe.getBoundingClientRect();
      if (pr.width > 0) scale = pr.width / probe.offsetWidth;
    }
    if (!scale) scale = 1;

    var ARCH = 6.5, STK = 1.4, GAP = 0.5, ASTEP = 5;
    for (var pi = 0; pi < meta.length; pi++) {
      var pm = meta[pi];
      var parsed = pm.parsed;
      var partCells = grid.querySelectorAll('.ch-note-cell[data-ch-part="' + pi + '"]');
      var cellByNidx = {};
      var cellGridCols = {};
      for (var k = 0; k < partCells.length; k++) {
        var ni = partCells[k].getAttribute('data-ch-nidx');
        if (ni != null && ni !== '') {
          cellByNidx[ni] = partCells[k];
          cellGridCols[ni] = parseInt(partCells[k].style.gridColumn, 10) || 0;
        }
      }

      var barColsSet = {};
      var barEls = grid.querySelectorAll('.ch-bar-span');
      for (var bi = 0; bi < barEls.length; bi++) {
        barColsSet[parseInt(barEls[bi].style.gridColumn, 10) || 0] = true;
      }

      var groups = (parsed.slurGroups || []).concat(parsed.tieGroups || []);
      var tups = parsed.tupletGroups || [];
      var dangles = parsed.danglingOpens || [];
      var allGroups = [];
      for (var gi = 0; gi < groups.length; gi++) allGroups.push({ s: groups[gi].s, e: groups[gi].e, tie: groups[gi].tie });
      for (var di = 0; di < dangles.length; di++) allGroups.push({ s: dangles[di].s, e: dangles[di].s, tie: dangles[di].tie, dangle: true });
      choralComputeArcLifts(allGroups, tups);

      var reserve = 0;
      var u3LowPad = 0;
      for (var np0 = 0; np0 < partCells.length; np0++) {
        if (partCells[np0].querySelector('.jp-u3-low2')) u3LowPad = Math.max(u3LowPad, 14);
        else if (partCells[np0].querySelector('.jp-u3-low1')) u3LowPad = Math.max(u3LowPad, 8);
        else if (partCells[np0].querySelector('.jp-u3-line')) u3LowPad = Math.max(u3LowPad, 4);
      }
      if (u3LowPad > 0 && pm.lyricRows && pm.lyricRows.length) {
        var firstLyRowNum = pm.lyricRows[0];
        var allLyCells = grid.querySelectorAll('.ch-ly-cell');
        for (var lpi = 0; lpi < allLyCells.length; lpi++) {
          if (parseInt(allLyCells[lpi].style.gridRow, 10) === firstLyRowNum) allLyCells[lpi].style.paddingTop = u3LowPad + 'px';
        }
      }
      for (var ai = 0; ai < allGroups.length; ai++) reserve = Math.max(reserve, 9 + (allGroups[ai]._lift || 0) * ASTEP);
      for (var ti = 0; ti < tups.length; ti++) reserve = Math.max(reserve, 14 + (tups[ti]._lift || 0) * ASTEP);
      var hasPartFermata = false;
      for (var nfi = 0; nfi < partCells.length; nfi++) {
        if (partCells[nfi].querySelector('.jp-fermata')) { hasPartFermata = true; break; }
      }
      if (hasPartFermata && pi > 0 && pm.chordRow <= 0) reserve = Math.max(reserve, 4);
      var partChords = pm.chordRow > 0 ? grid.querySelectorAll('.ch-chord-cell[data-ch-part="' + pi + '"]') : [];
      if (reserve > 0) {
        if (pm.chordRow > 0) {
          for (var ci = 0; ci < partChords.length; ci++) partChords[ci].style.marginBottom = reserve + 'px';
        } else {
          for (var nci = 0; nci < partCells.length; nci++) partCells[nci].style.paddingTop = reserve + 'px';
        }
      }

      var gridRect = grid.getBoundingClientRect();
      function measureNoteBox(col) {
        var el = col.querySelector('.jp-num') || col.querySelector('.jp-plain-sym') || col.querySelector('.jp-wrap') || col;
        var r = el.getBoundingClientRect();
        var od = col.querySelector('.jp-dot-top');
        var or = (od && od.getBoundingClientRect().height) ? od.getBoundingClientRect() : null;
        var topPx = (or && or.top < r.top) ? or.top : (r.top + Math.min(2.5, r.height * 0.12));
        return { cx: (r.left + r.width / 2 - gridRect.left) / scale, top: (topPx - gridRect.top) / scale, r: (r.right - gridRect.left) / scale };
      }

      function measurePrevLyricBot() {
        var maxB = -Infinity;
        if (pi > 0) {
          var prevPm = meta[pi - 1];
          if (prevPm && prevPm.lyricRows && prevPm.lyricRows.length) {
            var rowSet = {};
            for (var pri = 0; pri < prevPm.lyricRows.length; pri++) rowSet[String(prevPm.lyricRows[pri])] = true;
            var lyCells = grid.querySelectorAll('.ch-ly-cell');
            for (var lci = 0; lci < lyCells.length; lci++) {
              if (!rowSet[String(lyCells[lci].style.gridRow)]) continue;
              var lr = lyCells[lci].getBoundingClientRect();
              if (lr.height > 0) maxB = Math.max(maxB, (lr.bottom - gridRect.top) / scale);
            }
          } else {
            var prevNotes = grid.querySelectorAll('.ch-note-cell[data-ch-part="' + (pi - 1) + '"]');
            for (var pni = 0; pni < prevNotes.length; pni++) {
              var pnr = prevNotes[pni].getBoundingClientRect();
              if (pnr.height > 0) maxB = Math.max(maxB, (pnr.bottom - gridRect.top) / scale);
            }
          }
        } else if (row.previousElementSibling) {
          var prevEls = row.previousElementSibling.querySelectorAll('.p-lyric,.ch-ly-cell');
          for (var pei = 0; pei < prevEls.length; pei++) {
            var pr2 = prevEls[pei].getBoundingClientRect();
            if (pr2.height > 0) maxB = Math.max(maxB, (pr2.bottom - gridRect.top) / scale);
          }
        }
        return maxB;
      }

      var prevLyBot = measurePrevLyricBot();
      if (isFinite(prevLyBot) && (allGroups.length || tups.length)) {
        var minArcTop = Infinity;
        for (var ag0 = 0; ag0 < allGroups.length; ag0++) {
          var g0 = allGroups[ag0];
          var a0 = cellByNidx[g0.s], b0 = cellByNidx[g0.e];
          if (!a0 || !b0) continue;
          var nt0 = Math.min(measureNoteBox(a0).top, measureNoteBox(b0).top);
          for (var m0 = g0.s + 1; m0 < g0.e; m0++) { if (cellByNidx[m0]) nt0 = Math.min(nt0, measureNoteBox(cellByNidx[m0]).top); }
          minArcTop = Math.min(minArcTop, nt0 - GAP - ARCH - (g0._lift || 0) * ASTEP);
        }
        for (var tg0 = 0; tg0 < tups.length; tg0++) {
          var t0 = tups[tg0];
          var ta0 = cellByNidx[t0.s], tb0 = cellByNidx[t0.e];
          if (!ta0 || !tb0) continue;
          var tnt0 = Math.min(measureNoteBox(ta0).top, measureNoteBox(tb0).top);
          for (var tm0 = t0.s + 1; tm0 < t0.e; tm0++) { if (cellByNidx[tm0]) tnt0 = Math.min(tnt0, measureNoteBox(cellByNidx[tm0]).top); }
          minArcTop = Math.min(minArcTop, tnt0 - GAP - ARCH - (t0._lift || 0) * ASTEP - 5);
        }
        if (isFinite(minArcTop) && minArcTop < prevLyBot + 3) {
          var extraPad = Math.ceil((prevLyBot + 3) - minArcTop);
          if (pm.chordRow > 0) {
            for (var ci2 = 0; ci2 < partChords.length; ci2++) partChords[ci2].style.marginBottom = (reserve + extraPad) + 'px';
          } else {
            for (var nci2 = 0; nci2 < partCells.length; nci2++) partCells[nci2].style.paddingTop = (reserve + extraPad) + 'px';
          }
          gridRect = grid.getBoundingClientRect();
          prevLyBot = measurePrevLyricBot();
        }
      }

      var lineCls = ['jp-u1-line', 'jp-u2-line', 'jp-u3-line'];
      for (var uli = 0; uli < lineCls.length; uli++) {
        var cls = lineCls[uli];
        for (var si = 0; si < parsed.slots.length - 1; si++) {
          var aSlot = parsed.slots[si], bSlot = parsed.slots[si + 1];
          if (aSlot.bb) continue;
          var aCol = cellGridCols[aSlot.noteGlobalIdx], bCol = cellGridCols[bSlot.noteGlobalIdx];
          var crossedBar = false;
          for (var cChk = aCol + 1; cChk < bCol; cChk++) { if (barColsSet[cChk]) { crossedBar = true; break; } }
          if (crossedBar) continue;
          var aDom = cellByNidx[aSlot.noteGlobalIdx], bDom = cellByNidx[bSlot.noteGlobalIdx];
          if (!aDom || !bDom) continue;
          var ua = aDom.querySelector('.' + cls), ub = bDom.querySelector('.' + cls);
          if (!ua || !ub) continue;
          var ra = ua.getBoundingClientRect(), rb = ub.getBoundingClientRect();
          var uScale = ua.offsetWidth ? (ra.width / ua.offsetWidth) : scale;
          if (!uScale) uScale = scale;
          var uGap = (rb.left - ra.right) / uScale;
          if (uGap > 0.3) ua.style.right = (-(uGap + 1)) + 'px';
        }
      }

      for (var agi = 0; agi < allGroups.length; agi++) {
        var g = allGroups[agi];
        var aColDom = cellByNidx[g.s], bColDom = cellByNidx[g.e];
        if (!aColDom || !bColDom) continue;
        var ba = measureNoteBox(aColDom), bb = measureNoteBox(bColDom);
        var nt = Math.min(ba.top, bb.top);
        for (var mid = g.s + 1; mid < g.e; mid++) {
          if (cellByNidx[mid]) nt = Math.min(nt, measureNoteBox(cellByNidx[mid]).top);
        }
        var L = ba.cx;
        var W = g.dangle ? Math.max(18, (gridRect.width / scale) - L - 6) : Math.max(8, bb.cx - ba.cx);
        var topArc = nt - GAP - ARCH - (g._lift || 0) * ASTEP;
        var arcH = ARCH;
        if (isFinite(prevLyBot) && topArc < prevLyBot + 2) {
          var clampedTop = prevLyBot + 2;
          arcH = Math.max(4, (topArc + ARCH) - clampedTop);
          topArc = clampedTop;
        }
        var div = document.createElement('div');
        var css = 'position:absolute;box-sizing:border-box;pointer-events:none;left:' + L.toFixed(1) + 'px;top:' + topArc.toFixed(1) + 'px;width:' + W.toFixed(1) + 'px;height:' + arcH.toFixed(1) + 'px;border:' + STK + 'px solid currentColor;border-bottom:none;';
        css += g.dangle ? 'border-right:none;border-radius:50% 0 0 0/100% 0 0 0;' : 'border-radius:50% 50% 0 0/100% 100% 0 0;';
        div.style.cssText = css;
        arcHost.appendChild(div);
      }

      for (var tgi = 0; tgi < tups.length; tgi++) {
        var tg = tups[tgi];
        var taDom = cellByNidx[tg.s], tbDom = cellByNidx[tg.e];
        if (!taDom || !tbDom) continue;
        var tba = measureNoteBox(taDom), tbb = measureNoteBox(tbDom);
        var tnt = Math.min(tba.top, tbb.top);
        for (var tmid = tg.s + 1; tmid < tg.e; tmid++) {
          if (cellByNidx[tmid]) tnt = Math.min(tnt, measureNoteBox(cellByNidx[tmid]).top);
        }
        var tL = tba.cx, tW = Math.max(10, tbb.cx - tba.cx);
        var tTop = tnt - GAP - ARCH - (tg._lift || 0) * ASTEP;
        var tArcH = ARCH;
        if (isFinite(prevLyBot) && tTop < prevLyBot + 2) {
          var tClamped = prevLyBot + 2;
          tArcH = Math.max(4, (tTop + ARCH) - tClamped);
          tTop = tClamped;
        }
        var gapW = tW < 28 ? Math.max(8, tW * 0.35) : 12;
        var armW = Math.max(3, (tW - gapW) / 2);
        var tBase = 'position:absolute;box-sizing:border-box;pointer-events:none;top:' + tTop.toFixed(1) + 'px;height:' + tArcH.toFixed(1) + 'px;border:' + STK + 'px solid currentColor;border-bottom:none;';
        var ld = document.createElement('div');
        ld.style.cssText = tBase + 'left:' + tL.toFixed(1) + 'px;width:' + armW.toFixed(1) + 'px;border-right:none;border-radius:100% 0 0 0/100% 0 0 0;';
        var rd = document.createElement('div');
        rd.style.cssText = tBase + 'left:' + (tL + tW - armW).toFixed(1) + 'px;width:' + armW.toFixed(1) + 'px;border-left:none;border-radius:0 100% 0 0/0 100% 0 0;';
        var nm = document.createElement('div');
        nm.style.cssText = 'position:absolute;pointer-events:none;left:' + (tL + tW / 2).toFixed(1) + 'px;top:' + (tTop - 5).toFixed(1) + 'px;transform:translateX(-50%);font-size:10px;font-weight:600;line-height:1;color:currentColor;';
        nm.textContent = String(tg.n);
        arcHost.appendChild(ld); arcHost.appendChild(rd); arcHost.appendChild(nm);
      }
    }
    if (arcHost.childNodes.length) grid.appendChild(arcHost);

    var gRect = grid.getBoundingClientRect();
    function partInkRange(pIdx) {
      var cells = grid.querySelectorAll('.ch-note-cell[data-ch-part="' + pIdx + '"]');
      var minY = Infinity, maxY = -Infinity, cySum = 0, cyCnt = 0;
      for (var c = 0; c < cells.length; c++) {
        var el = cells[c].querySelector('.jp-num') || cells[c].querySelector('.jp-plain-sym') || cells[c].querySelector('.jp-wrap') || cells[c];
        var r = el.getBoundingClientRect();
        if (!r.height) continue;
        var t = (r.top - gRect.top) / scale;
        var b = (r.bottom - gRect.top) / scale;
        cySum += (t + b) / 2;
        cyCnt++;
        var dt = cells[c].querySelector('.jp-dot-top');
        if (dt && dt.getBoundingClientRect().height) t = Math.min(t, (dt.getBoundingClientRect().top - gRect.top) / scale);
        var ul = cells[c].querySelector('.jp-u3-line') || cells[c].querySelector('.jp-u2-line') || cells[c].querySelector('.jp-u1-line');
        if (ul && ul.getBoundingClientRect().height) b = Math.max(b, (ul.getBoundingClientRect().bottom - gRect.top) / scale);
        minY = Math.min(minY, t);
        maxY = Math.max(maxY, b);
      }
      return isFinite(minY) ? { top: minY, bot: maxY, cy: cyCnt ? (cySum / cyCnt) : ((minY + maxY) / 2) } : null;
    }

    var partRanges = [];
    for (var prIdx = 0; prIdx < meta.length; prIdx++) partRanges.push(partInkRange(prIdx));

    if (meta.length >= 1) {
      var topR = partRanges[0], botR = partRanges[meta.length - 1];
      if (topR && botR) {
        var barSpans = grid.querySelectorAll('.ch-bar-span');
        for (var bs = 0; bs < barSpans.length; bs++) {
          var spRect = barSpans[bs].getBoundingClientRect();
          var spTop = (spRect.top - gRect.top) / scale;
          var spBot = (spRect.bottom - gRect.top) / scale;
          var pt = Math.max(0, (topR.top - 3) - spTop);
          var pb = Math.max(0, spBot - (botR.bot + 3));
          barSpans[bs].style.paddingTop = pt.toFixed(1) + 'px';
          barSpans[bs].style.paddingBottom = pb.toFixed(1) + 'px';
          var dCols = barSpans[bs].querySelectorAll('.ch-bar-dots-col');
          if (dCols.length) {
            var innerTop = spTop + pt;
            for (var dci = 0; dci < dCols.length; dci++) {
              for (var rpi = 0; rpi < partRanges.length; rpi++) {
                if (!partRanges[rpi]) continue;
                var relY = partRanges[rpi].cy - innerTop;
                var dotUp = document.createElement('span');
                dotUp.className = 'ch-bar-dot';
                dotUp.style.top = (relY - 4).toFixed(1) + 'px';
                var dotDn = document.createElement('span');
                dotDn.className = 'ch-bar-dot';
                dotDn.style.top = (relY + 1).toFixed(1) + 'px';
                dCols[dci].appendChild(dotUp);
                dCols[dci].appendChild(dotDn);
              }
            }
          }
        }
      }
    }

    if (meta.length >= 2) {
      var soloRanges = [], choirRanges = [];
      for (var mp = 0; mp < meta.length; mp++) {
        var rg = partRanges[mp];
        if (!rg) continue;
        if (meta[mp].group === 'solo') soloRanges.push(rg);
        else choirRanges.push(rg);
      }
      if (choirRanges.length >= 1) {
        var cTop = choirRanges[0].top - 4;
        var cBot = choirRanges[choirRanges.length - 1].bot + 4;
        var svgH = Math.max(20, Math.ceil(gRect.height / scale));
        var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('class', 'ch-bracket-svg');
        svg.setAttribute('viewBox', '0 0 14 ' + svgH);
        svg.setAttribute('width', '14');
        svg.setAttribute('height', String(svgH));
        svg.style.height = svgH + 'px';
        if (soloRanges.length) {
          var sTop = soloRanges[0].top - 2;
          var soloLine = document.createElementNS('http://www.w3.org/2000/svg', 'path');
          soloLine.setAttribute('d', 'M 2.5 ' + sTop.toFixed(1) + ' L 2.5 ' + cTop.toFixed(1));
          soloLine.setAttribute('fill', 'none');
          soloLine.setAttribute('stroke', 'currentColor');
          soloLine.setAttribute('stroke-width', '1.15');
          svg.appendChild(soloLine);
        }
        var brPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        var d = 'M 8 ' + (cTop - 4).toFixed(1) + ' Q 3.5 ' + (cTop - 1).toFixed(1) + ' 2.5 ' + cTop.toFixed(1) +
          ' L 2.5 ' + cBot.toFixed(1) +
          ' Q 3.5 ' + (cBot + 1).toFixed(1) + ' 8 ' + (cBot + 4).toFixed(1);
        brPath.setAttribute('d', d);
        brPath.setAttribute('fill', 'none');
        brPath.setAttribute('stroke', 'currentColor');
        brPath.setAttribute('stroke-width', '2.4');
        brPath.setAttribute('stroke-linecap', 'round');
        svg.appendChild(brPath);
        grid.appendChild(svg);
        var bno = grid.querySelector('.ch-bar-no');
        if (bno && bno.offsetParent) {
          var opRect = bno.offsetParent.getBoundingClientRect();
          var opTop = (opRect.top - gRect.top) / scale;
          bno.style.left = '1px';
          bno.style.top = Math.round((cTop - 4) - 14 - opTop) + 'px';
        }
      }
    }
  }

  var prefixCols = scope.querySelectorAll('.ch-prefix-col,.ch-suffix-col');
  for (var pfi = 0; pfi < prefixCols.length; pfi++) {
    var pCol = prefixCols[pfi];
    var pRow = pCol.closest('.sw-lrow');
    if (!pRow) continue;
    var firstSlot = pRow.querySelector('.prev-seg.p-slot');
    var firstChord = firstSlot && firstSlot.querySelector('.p-chord');
    var prefChord = pCol.querySelector('.ch-prefix-chord');
    if (firstChord && prefChord) {
      var fcs = getComputedStyle(firstChord);
      prefChord.style.height = firstChord.offsetHeight + 'px';
      prefChord.style.marginBottom = fcs.marginBottom;
    }
    if (firstSlot) {
      var slotLys = firstSlot.querySelectorAll('.p-lyric');
      var colLys = pCol.querySelectorAll('.p-lyric');
      for (var lsi = 0; lsi < colLys.length && lsi < slotLys.length; lsi++) {
        var sh = slotLys[lsi].offsetHeight;
        if (sh > 0) colLys[lsi].style.height = sh + 'px';
      }
    }
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    CHORAL_TICK_Q: CHORAL_TICK_Q,
    choralIsMultiPartLine: choralIsMultiPartLine,
    choralVisibleParts: choralVisibleParts,
    choralPartSegs: choralPartSegs,
    choralLineLyricSegs: choralLineLyricSegs,
    choralPrimaryLyricSegs: choralPrimaryLyricSegs,
    choralSingleAtomTicks: choralSingleAtomTicks,
    choralSlotTicks: choralSlotTicks,
    choralParsePartMeasures: choralParsePartMeasures,
    choralComputeMeasureGrid: choralComputeMeasureGrid,
    choralBuildLineRow: choralBuildLineRow,
    choralBuildLyricPrefixCol: choralBuildLyricPrefixCol,
    choralBuildLyricSuffixCol: choralBuildLyricSuffixCol,
    choralAttachBarNo: choralAttachBarNo,
    choralResetLayout: choralResetLayout,
    choralMeasureNaturalMaxWidth: choralMeasureNaturalMaxWidth,
    choralLayoutExtras: choralLayoutExtras
  };
}
if (typeof window !== 'undefined') {
  window.CecpChoralLayout = {
    CHORAL_TICK_Q: CHORAL_TICK_Q,
    choralIsMultiPartLine: choralIsMultiPartLine,
    choralVisibleParts: choralVisibleParts,
    choralPartSegs: choralPartSegs,
    choralLineLyricSegs: choralLineLyricSegs,
    choralPrimaryLyricSegs: choralPrimaryLyricSegs,
    choralParsePartMeasures: choralParsePartMeasures,
    choralComputeMeasureGrid: choralComputeMeasureGrid,
    choralBuildLineRow: choralBuildLineRow,
    choralBuildLyricPrefixCol: choralBuildLyricPrefixCol,
    choralBuildLyricSuffixCol: choralBuildLyricSuffixCol,
    choralAttachBarNo: choralAttachBarNo,
    choralResetLayout: choralResetLayout,
    choralMeasureNaturalMaxWidth: choralMeasureNaturalMaxWidth,
    choralLayoutExtras: choralLayoutExtras
  };
}
/* ═══════════ CECP-CHORAL-LAYOUT v1 END ═══════════ */

/* ═══════════ CECP-CHORD-FIT v1 BEGIN ═══════════
   共享模块：严格对位（align:"strict"）下的和弦排版。
   本块在以下三个文件中逐字节相同（权威版本 = shared/chord-fit.js）：
     musiclib-react-migration/public/musiclib.js / youth-engine.js / musictool/musictool.js
   修改流程：先改 shared/chord-fit.js，再同步三处，diff 校验一致。
   注意：本块内禁止出现反斜杠字符、反引号、以及美元号紧跟大括号
   （musictool.js 的副本位于 jianpuHTML 模板字符串内，
   经 CMS 部署还会再丢一层反斜杠）。转义一律用 String.fromCharCode 构造。

   只作用于严格模式（.prev-seg.p-slot 结构）；老格式的歌一个像素都不动。

   解决的问题：严格模式下每个音位是一个竖列，和弦 .p-chord 参与列宽计算，
   于是 F#sus4 这种长和弦会把整列撑宽 → 数字之间的间距被拉大 → 整行自然宽度变大
   → fitRows 按「可用宽度 / 自然宽度」缩放，行越宽整首谱缩得越小。

   规则（用户 2026-08-15 定的）：
   1. .p-chord 零宽 + overflow 可见 → 和弦完全不参与列宽，数字位置只由数字/歌词决定。
   2. 对中核心 = 前两个「字」；斜杠和括号不算字（所以 C/E 是 2 个字、整体对中）。
      一个字就那个字对中，两个字就两个字对中 —— 与老版逐像素相同。
      第 3 个字起是「尾巴」，零宽悬挂、只向右延伸，不影响任何人的位置。
   3. 紧邻的下一个音位马上也有和弦时，这个和弦退回老版「整段整体对中」
      （左右都伸），否则右延伸会把后面的音位推开，反而比老版更宽。
   4. 头和尾一样大，绝不为了省地方缩小尾巴（用户明确否过）。
      严格模式的和弦基准字号 16px（老格式仍是 12px，不受影响）——
      零宽之后放大不撑列宽，所以敢放大。
   5. 只有两个和弦真的会撞上时，才在那一处局部加最小间距（写 padding，
      不碰 margin-right —— 那是 justifyScoreRows 的地盘）。
   6. 收紧要**同时**满足两个条件，缺一不收：
      ① 这一段是连续 >=4 个「歌词空位」（前奏/间奏/拖腔）；
      ② **这一行确实长** —— 自然宽 >= 全曲最宽行 * CHORD_FIT_LONG_ROW。
      收紧的意义是「别让这行拖着整首谱缩小」，行本来就不长的话收了白收，
      只会显得局促（用户 2026-08-16：「一行太长的时候才需要缩紧，位置够就正常对齐」）。
      收紧只改列的 margin/min-width，不改字号、不改和弦、不改和弦的位置关系。

   与既有代码的分工（都不要碰）：
   - .prev-seg 的 marginRight = justifyScoreRows 的
   - .p-chord 的 marginBottom = layoutStrictArcsAll / placeSecLabel 的
   - 本块只写：列的 paddingLeft / paddingRight，以及 .p-chord 上的 p-chord-mid 类。 */

var CHORD_FIT_GAP=4;          /* 两个和弦之间的最小安全间距(px, scale=1) */
var CHORD_FIT_EMPTY_RUN=4;    /* 连续这么多个「歌词空位」才触发收紧（用户定的：4 个以上 @） */
var CHORD_FIT_LONG_ROW=0.9;   /* 还要这行确实长：自然宽 >= 最宽行 * 这个比例才收紧，位置够就正常排 */
var CHORD_FIT_MAX_W=760;      /* 只有超过固定上限的行才做纯空歌词收紧（justify 开启时由 justifyScoreRows 分层收紧） */
var CHORD_FIT_TIGHT=0.3;      /* 收紧强度参考值：列外边距归零 + 最小列宽 1.2em -> 0.9em，约省三成横向占位 */

/* 空白字符：普通空格 / TAB / NBSP / 韩文填充符 ㅤ / 全角空格 */
var CHORD_FIT_BLANKS=' '+String.fromCharCode(9)+String.fromCharCode(160)+String.fromCharCode(0x3164)+String.fromCharCode(0x3000);
function chordFitIsBlank(s){
  var t=String(s||''),i;
  for(i=0;i<t.length;i++){ if(CHORD_FIT_BLANKS.indexOf(t.charAt(i))<0)return false; }
  return true;
}
/* 对中核心的长度：数到第 2 个「字」为止；斜杠与括号不算字。
   C -> 1(整个)、F# -> 2、C/E -> 3(整个,因为 / 不算字)、Gm7 -> 2、F#sus4 -> 2 */
function chordFitHeadLen(text){
  var s=String(text||''),n=0,i,c;
  for(i=0;i<s.length;i++){
    c=s.charAt(i);
    if(c!=='/'&&c!=='('&&c!==')')n++;
    if(n>=2)return i+1;
  }
  return s.length;
}
/* 把一个和弦元素的文字拆成 头 + 尾 两个 span。幂等。
   注意：setChordContent 在 Apple 设备上是「一个字符一个文本节点」，
   所以这里要吃下任意多个连续文本节点；一旦混进元素子节点
   （{sp} 的 chord-gap 占位块）就原样放过——放过也没关系：
   零宽 + 整体对中，仍然不撑列宽，只是没有右延伸。 */
function chordFitSplitOne(host){
  if(!host||host.nodeType!==1)return;
  if(host.querySelector&&host.querySelector('.p-chord-head'))return;
  var nodes=[],txt='',n,i;
  for(n=host.firstChild;n;n=n.nextSibling){
    if(n.nodeType!==3)return;
    nodes.push(n);
    txt+=(n.nodeValue||'');
  }
  if(!nodes.length||!txt||chordFitIsBlank(txt))return;
  var k=chordFitHeadLen(txt);
  var head=document.createElement('span');
  head.className='p-chord-head';
  head.appendChild(document.createTextNode(txt.slice(0,k)));
  for(i=0;i<nodes.length;i++)host.removeChild(nodes[i]);
  host.appendChild(head);
  if(k<txt.length){
    var tail=document.createElement('span');
    tail.className='p-chord-tail';
    tail.appendChild(document.createTextNode(txt.slice(k)));
    host.appendChild(tail);
  }
}
/* 建列时调用：setChordContentEx + chordChipDecorate 之后，对一个 .p-chord 生效。
   叠和弦(逗号)每一层 .p-chord-stk 各自拆。 */
function chordFitPrepare(el){
  if(!el||el.nodeType!==1)return;
  var cls=' '+String(el.className||'')+' ';
  if(cls.indexOf(' empty ')>=0)return;
  var stks=el.querySelectorAll?el.querySelectorAll('.p-chord-stk'):null;
  var hosts=[],i;
  if(stks&&stks.length){ for(i=0;i<stks.length;i++)hosts.push(stks[i]); }
  else hosts.push(el);
  for(i=0;i<hosts.length;i++){
    var chip=hosts[i].querySelector?hosts[i].querySelector('.chord-chip'):null;
    chordFitSplitOne(chip||hosts[i]);
  }
}
/* 量一个元素里「真正画出来的墨迹」左右边界。
   .p-chord 是零宽盒子，量盒子恒为 0，必须用 Range。 */
function chordFitInk(el){
  var rg=document.createRange();
  rg.selectNodeContents(el);
  var r=rg.getBoundingClientRect();
  return { L:r.left, R:r.right, w:r.width };
}
/* 这一列的歌词是不是空的（所有歌词行都只有 @ / 空白） */
function chordFitSlotBlank(col){
  var ls=col.querySelectorAll('.p-lyric'),i;
  if(!ls.length)return true;
  for(i=0;i<ls.length;i++){ if(!chordFitIsBlank(ls[i].textContent||''))return false; }
  return true;
}
/* 给一行里「连续 >=CHORD_FIT_EMPTY_RUN 个空歌词音位」的那几段打 cf-tight。
   小节线列不算音位：既不打断连续，也不参与收紧。 */
function chordFitMarkTightRuns(cols){
  var run=[],i,j;
  function flush(){
    if(run.length>=CHORD_FIT_EMPTY_RUN){
      for(j=0;j<run.length;j++)run[j].classList.add('cf-tight');
    }
    run=[];
  }
  for(i=0;i<cols.length;i++){
    if(cols[i].classList.contains('p-barslot'))continue;
    if(chordFitSlotBlank(cols[i]))run.push(cols[i]);
    else flush();
  }
  flush();
}
/* 幂等还原：清掉上一轮写的所有东西 */
function layoutStrictChordsClear(scope){
  if(!scope||!scope.querySelectorAll)return;
  var a=scope.querySelectorAll('[data-cfgap]'),i;
  for(i=0;i<a.length;i++){
    a[i].style.paddingLeft='';
    a[i].style.paddingRight='';
    a[i].removeAttribute('data-cfgap');
  }
  var m=scope.querySelectorAll('.p-chord-mid');
  for(i=0;i<m.length;i++)m[i].classList.remove('p-chord-mid');
  var n=scope.querySelectorAll('.cf-tight');
  for(i=0;i<n.length;i++)n[i].classList.remove('cf-tight');
}
/* 一行：（可选的）空歌词收紧 + 定对中模式 + 只在真会撞时局部加距离。返回是否动过布局。
   allowTight 省略视为 false —— 收紧要不要做由整首那一层判断，单行调用不擅自收。 */
function layoutStrictChords(row,allowTight){
  if(!row||!row.querySelectorAll)return false;
  var all=row.querySelectorAll('.prev-seg.p-slot');
  if(!all.length)return false;
  var cols=[],i;
  for(i=0;i<all.length;i++)cols.push(all[i]);

  var prevDisp=row.style.display;
  var prevW=row.style.width;
  row.style.display='inline-flex';        /* 摊到自然宽再量，免得被容器挤扁量歪 */
  row.style.width='max-content';

  /* 音位序号（小节线/拍号列不算音位） */
  var slotNo=[],sn=0;
  for(i=0;i<cols.length;i++){
    slotNo.push(cols[i].classList.contains('p-barslot')?-1:sn++);
  }
  /* 先收紧「连续空歌词」的那几段：它改列宽，必须排在下面的量之前。
     allowTight 由 layoutStrictChordsAll 按「这行够不够长」给，不长就不收。 */
  if(allowTight)chordFitMarkTightRuns(cols);

  var items=[];
  for(i=0;i<cols.length;i++){
    var ch=cols[i].querySelector('.p-chord');
    if(!ch)continue;
    if((' '+String(ch.className||'')+' ').indexOf(' empty ')>=0)continue;
    if(chordFitIsBlank(ch.textContent||''))continue;
    items.push({col:cols[i],slot:slotNo[i],ch:ch});
  }
  /* 紧邻下一个音位就有和弦 -> 这个和弦退回老版整段整体对中 */
  for(i=0;i<items.length-1;i++){
    if(items[i].slot>=0&&items[i+1].slot-items[i].slot===1){
      items[i].ch.classList.add('p-chord-mid');
    }
  }
  var changed=false,prevR=null,m,need,host,base;
  for(i=0;i<items.length;i++){
    m=chordFitInk(items[i].ch);
    if(prevR!==null&&m.L<prevR+CHORD_FIT_GAP){
      need=Math.ceil((prevR+CHORD_FIT_GAP-m.L)*100)/100;
      /* 推前一列的右内边距：本列连同后面所有音位一起右移，音位之间的基础间距不变。
         没有前一列(行首/volta 首列)就推自己的左内边距，效果一样。 */
      host=items[i].col.previousElementSibling;
      if(host&&host.style){
        base=parseFloat(host.style.paddingRight)||0;
        host.style.paddingRight=(base+need).toFixed(2)+'px';
        host.setAttribute('data-cfgap','1');
      }else{
        host=items[i].col;
        base=parseFloat(host.style.paddingLeft)||0;
        host.style.paddingLeft=(base+need).toFixed(2)+'px';
        host.setAttribute('data-cfgap','1');
      }
      changed=true;
      m=chordFitInk(items[i].ch);
    }
    prevR=m.R;
  }
  /* 行首/行尾溢出兜底：让整行的盒子把和弦墨迹整个包住，
     否则 justify 量不到、导出/投影会被裁掉。 */
  if(items.length){
    var rr=row.getBoundingClientRect();
    var over=chordFitInk(items[items.length-1].ch).R-rr.right;
    if(over>0.5){
      host=cols[cols.length-1];
      base=parseFloat(host.style.paddingRight)||0;
      host.style.paddingRight=(base+over).toFixed(2)+'px';
      host.setAttribute('data-cfgap','1');
      changed=true;
    }
    var under=rr.left-chordFitInk(items[0].ch).L;
    if(under>0.5){
      host=cols[0];
      base=parseFloat(host.style.paddingLeft)||0;
      host.style.paddingLeft=(base+under).toFixed(2)+'px';
      host.setAttribute('data-cfgap','1');
      changed=true;
    }
  }
  row.style.display=prevDisp;
  row.style.width=prevW;
  return changed;
}
/* 整首：逐行做「连续空歌词收紧 + 和弦避让」。
   非严格模式(没有 .p-slot)全程 no-op。
   opts.skipTight 为真时跳过 cf-tight（由随后的 justifyScoreRows 按目标宽度统一分层收紧）。 */
function layoutStrictChordsAll(scope,opts){
  opts=opts||{};
  if(!scope||!scope.querySelectorAll)return false;
  var list=scope.querySelectorAll('.prev-row'),rows=[],i;
  for(i=0;i<list.length;i++){ if(list[i].querySelector('.prev-seg.p-slot'))rows.push(list[i]); }
  if(!rows.length)return false;
  layoutStrictChordsClear(scope);
  if(opts.skipTight){
    var changedSkip=false;
    for(i=0;i<rows.length;i++){
      if(layoutStrictChords(rows[i],false))changedSkip=true;
    }
    return changedSkip;
  }

  /* 先量各行的自然宽（此时还没加任何收紧/避让），用来判断哪些行「确实长」。
     只有拖着整首谱缩小的那些行才值得收紧；位置够的行收了白收，只会显得局促。 */
  var widths=[],maxW=0,prevDisp,prevW,w;
  for(i=0;i<rows.length;i++){
    prevDisp=rows[i].style.display;
    prevW=rows[i].style.width;
    rows[i].style.display='inline-flex';
    rows[i].style.width='max-content';
    w=rows[i].offsetWidth;
    rows[i].style.display=prevDisp;
    rows[i].style.width=prevW;
    widths.push(w);
    if(w>maxW)maxW=w;
  }
  var changed=false,longEnough;
  for(i=0;i<rows.length;i++){
    longEnough=(maxW>0&&widths[i]>=maxW*CHORD_FIT_LONG_ROW&&widths[i]>CHORD_FIT_MAX_W);
    if(layoutStrictChords(rows[i],longEnough))changed=true;
  }
  return changed;
}
/* 本块要求的 CSS（三个宿主各自带前缀注入，规则文字保持一致）：

  .prev-seg.p-slot .p-chord{min-width:0;width:0;overflow:visible;white-space:pre;
    display:flex;flex-direction:row;justify-content:center;align-items:flex-end;
    font-size:16px;min-height:17px;}
    -- 字号 16px 是严格模式专属（基础 .p-chord 仍是 12px，老格式歌不受影响）。
       和弦零宽之后放大不再撑开列宽，实测 12/14/15/16px 行自然宽恒为同一值，
       代价只是碰撞避让多一两处。用户 2026-08-15 选的 +4。
  .prev-seg.p-slot .p-chord > *{flex:0 0 auto;}
    -- 这条必须有：musiclib 有全局 reset #music-library *{min-width:0}，
       零宽 flex 容器里的 .chord-chip 会被 flex-shrink 压成 0 宽，
       和弦就贴到音符中心右边而不是对中。
  .prev-seg.p-slot .p-chord.p-chord-multi{flex-direction:column;align-items:center;justify-content:flex-end;}
  .prev-seg.p-slot .p-chord .p-chord-head{white-space:pre;}
  .prev-seg.p-slot .p-chord .p-chord-tail{display:inline-block;width:0;min-width:0;overflow:visible;white-space:pre;}
  .prev-seg.p-slot .p-chord.p-chord-mid .p-chord-tail{width:auto;}
  .prev-seg.p-slot.cf-tight{margin-left:0;margin-right:0;min-width:14.4px;}
  .prev-seg.p-slot:has(.jp-aug){margin-right:11px;}
  .prev-seg.p-slot.cf-tight[data-bb]{margin-right:8px;}
    -- 断梁的「断口」就是两列之间的空隙（connectStrictBeams 遇到 data-bb 不连梁）。
       cf-tight 把 margin 归零之后断口跟着变 0，断梁等于白写 —— 前奏/间奏这种
       没歌词的行首当其冲。实测有歌词 8px、收紧后 0px。这条把断口捞回来。
    -- 附点 .jp-aug 是零宽绝对定位(right:-5px)，会贴到下一个音符上（实测间隙
       只剩 3.6px，而正常音符之间是 16.5px），分不清点属于哪个音；给带附点的
       音位补出间距。特异度 (0,4,0) 高于 cf-tight，所以收紧段里也保得住。
    -- 连续 >=4 个空歌词音位的那一段：横向占位收紧约三成（外边距 2px->0、最小列宽 1.2em->0.9em）。
*/
/* ═══════════ CECP-CHORD-FIT v1 END ═══════════ */
/* justifyRows 开关：youth 显式开启（行右端与最宽行对齐） */
var YE_JUSTIFY_ROWS=true;

/* ═══════════ CECP-LYRIC-HL v2 BEGIN ═══════════
   共享模块：歌词荧光笔标记（本地持久化，仅歌词行可标记）。
   本块在以下两个文件中逐字节相同（权威版本 = shared/lyric-hl.js）：
     musiclib/musiclib.js / youth-engine.js
   （本期不含 musictool.js，但仍遵守共享块「禁止反斜杠」约定，
   转义一律用 String.fromCharCode，便于未来同步。）
   修改流程：先改 shared/lyric-hl.js，再同步两处，diff 校验一致。

   v2 相对 v1 的变化（2026-07-10，解决"整段文字只能整体标记，标记之间
   有断开、空拍标记不了"的反馈）：
   - 标记最小单位从「一个 .p-lyric 元素」下沉到「.p-lyric 内的一个字符/
     一个占位间隙」，逐字符可点、可标记，包括歌词内本身的排版占位空格。
   - 完全没有歌词文字的 .p-lyric（休止/空拍格子）会补一个占位标记单元，
     使其也能被点亮，保持整句高亮跨越空拍时视觉连续。
   - 同一行内相邻且同色的标记单元，只在整段的最左/最右两端保留圆角，
     中间彼此方角拼接，形成一整条扁平色带，而不是逐字各自一个小圆点。
   - 新增独立「橡皮擦」：不再依赖"用当前画笔色重新涂一遍来切换擦除"
     这种隐式规则，橡皮擦作为调色板里独立的一项，选中后笔画擦除任意
     颜色的标记。
   - 存储坐标从 4 元组 [行,段,歌词行,颜色] 升级为 5 元组
     [行,段,歌词行,字符号,颜色]，版本号从 v:1 升到 v:2；旧版 v1 数据
     不兼容新坐标体系，加载时直接忽略（相当于一次性清空旧标记，
     属已知、可接受的一次性代价，不做迁移）。

   设计要点（延续 v1）：
   - 只有 .p-lyric（含 lyric2/3/4，均带 .p-lyric 类）可被标记；
     .p-chord / .p-n 不参与。
   - 标记直接写在元素上（data-hl 属性 + 注入 CSS 背景色），是真实
     DOM 样式，html2canvas 导出自动带上；导出前另有
     lyricHlPrepareExport 把颜色内联成白底可辨的实色。
   - 存储用 localStorage，键 cecp-lyric-hl:<songId>，值为内容坐标，
     与 DOM 实例无关；每次 renderScore 重建 DOM 后由宿主调用
     lyricHlApply 重放（同时负责给新渲染出的 .p-lyric 逐字符打标记
     单元），坐标越界的标记静默忽略。
   - 手势冲突：默认关闭标记模式，歌词区滚动不受影响；开启后在根节点
     上 pointer capture + touch-action:none，滑动只画不滚。 */
var LYRIC_HL_COLORS=[
  {name:'yellow',solid:'#FFE45E',dark:'rgba(255,228,94,0.34)'},
  {name:'green',solid:'#A9E886',dark:'rgba(169,232,134,0.32)'},
  {name:'pink',solid:'#FFAFC9',dark:'rgba(255,175,201,0.34)'},
  {name:'blue',solid:'#9FD3FF',dark:'rgba(159,211,255,0.34)'},
  {name:'orange',solid:'#FFC98A',dark:'rgba(255,201,138,0.34)'}
];
var LYRIC_HL_PREFIX='cecp-lyric-hl:';
var LYRIC_HL_PEN_KEY='cecp-lyric-hl-pen';
function lyricHlLoad(songId){
  try{
    var raw=localStorage.getItem(LYRIC_HL_PREFIX+String(songId||''));
    if(!raw)return [];
    var data=JSON.parse(raw);
    if(!data||data.v!==2)return []; /* v1 坐标体系不兼容，直接忽略 */
    return Object.prototype.toString.call(data.marks)==='[object Array]'?data.marks:[];
  }catch(_){return [];}
}
function lyricHlSave(songId,marks){
  try{
    var key=LYRIC_HL_PREFIX+String(songId||'');
    if(marks&&marks.length)localStorage.setItem(key,JSON.stringify({v:2,marks:marks}));
    else localStorage.removeItem(key);
  }catch(_){}
}
function lyricHlEnsureCss(){
  if(typeof document==='undefined'||!document.head)return;
  if(document.getElementById('cecp-lyric-hl-style'))return;
  var st=document.createElement('style');
  st.id='cecp-lyric-hl-style';
  /* 圆角只挂在「整段连续同色的最左/最右单元」上（由 lyricHlRefreshRuns
     计算并打上 hl-edge-l/hl-edge-r），中间单元维持方角，拼接起来是
     一整条扁平色带，而不是逐字各自一颗药丸。 */
  var base=
    '.lyric-hl-ch[data-hl].hl-edge-l{border-top-left-radius:3px;border-bottom-left-radius:3px;}'+
    '.lyric-hl-ch[data-hl].hl-edge-r{border-top-right-radius:3px;border-bottom-right-radius:3px;}',
    i;
  var light='',dark='';
  for(i=0;i<LYRIC_HL_COLORS.length;i++){
    light+='.lyric-hl-ch[data-hl="'+i+'"]{background-color:'+LYRIC_HL_COLORS[i].solid+';}';
    dark+='.lyric-hl-ch[data-hl="'+i+'"]{background-color:'+LYRIC_HL_COLORS[i].dark+';}';
  }
  var darkAttr=dark.split('.lyric-hl-ch[').join('html[data-resolved-theme="dark"] .lyric-hl-ch[');
  var darkAuto=dark.split('.lyric-hl-ch[').join('html:not([data-resolved-theme="light"]) .lyric-hl-ch[');
  st.textContent=
    base+light+darkAttr+
    '@media (prefers-color-scheme: dark){'+darkAuto+'}'+
    '.lyric-hl-marking{touch-action:none;-webkit-user-select:none;user-select:none;}'+
    '.lyric-hl-marking .lyric-hl-ch{cursor:crosshair;}';
  document.head.appendChild(st);
}
/* 给一个 .p-lyric 元素补上逐字符可标记单元（.lyric-hl-ch），只处理一次。
   - 普通字符文本节点：拆成一个字符一个 <span class="lyric-hl-ch">。
   - 已有的占位间隙元素（.lyric-gap，来自 {sp}/半角空格排版补偿）：
     本身已是独立元素，直接加标记类即可，不拆分其内部结构（避免破坏
     既有的定宽/兜底字符逻辑）。
   - 完全没有任何字符的空歌词（休止/空拍格子）：补一个不可见占位单元，
     使其也能被点亮标记，保持整句高亮跨越空拍时的视觉连续。 */
function lyricHlDecorate(lyricEl){
  if(!lyricEl||lyricEl.getAttribute('data-hl-decorated'))return;
  lyricEl.setAttribute('data-hl-decorated','1');
  var gapEls=lyricEl.querySelectorAll('.lyric-gap');
  for(var g=0;g<gapEls.length;g++)gapEls[g].classList.add('lyric-hl-ch');
  var walker=document.createTreeWalker(lyricEl,NodeFilter.SHOW_TEXT,{
    acceptNode:function(node){
      return (node.parentElement&&node.parentElement.closest('.lyric-gap'))
        ?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT;
    }
  });
  var textNodes=[],n;
  while((n=walker.nextNode()))textNodes.push(n);
  for(var t=0;t<textNodes.length;t++){
    var tn=textNodes[t],raw=tn.nodeValue||'',frag=document.createDocumentFragment();
    for(var c=0;c<raw.length;c++){
      var sp=document.createElement('span');
      sp.className='lyric-hl-ch';
      sp.textContent=raw[c];
      frag.appendChild(sp);
    }
    tn.parentNode.replaceChild(frag,tn);
  }
  if(!lyricEl.querySelector('.lyric-hl-ch')){
    var ph=document.createElement('span');
    ph.className='lyric-hl-ch lyric-hl-empty';
    ph.textContent=' ';
    lyricEl.appendChild(ph);
  }
  var units=lyricEl.querySelectorAll('.lyric-hl-ch');
  for(var u=0;u<units.length;u++)units[u].setAttribute('data-hl-i',String(u));
}
/* 标记单元 -> 内容坐标 {row,seg,line,ci}；不属于歌词区时返回 null */
function lyricHlCoordOf(root,el){
  if(!el||!el.closest)return null;
  var unit=el.closest('.lyric-hl-ch');
  if(!unit||!root.contains(unit))return null;
  var lyric=unit.closest('.p-lyric');
  if(!lyric)return null;
  var row=lyric.closest('.sw-lrow');
  var seg=lyric.closest('.prev-seg');
  if(!row||!seg)return null;
  var r=Array.prototype.indexOf.call(root.querySelectorAll('.sw-lrow'),row);
  var sIdx=Array.prototype.indexOf.call(row.querySelectorAll('.prev-seg'),seg);
  var lIdx=Array.prototype.indexOf.call(seg.querySelectorAll('.p-lyric'),lyric);
  var ci=parseInt(unit.getAttribute('data-hl-i'),10);
  if(r<0||sIdx<0||lIdx<0||!(ci>=0))return null;
  return {row:r,seg:sIdx,line:lIdx,ci:ci,el:unit};
}
/* 内容坐标 -> 当前 DOM 节点；越界返回 null（内容被编辑过的兜底） */
function lyricHlNodeAt(root,row,seg,line,ci){
  var rows=root.querySelectorAll('.sw-lrow');
  if(row<0||row>=rows.length)return null;
  var segs=rows[row].querySelectorAll('.prev-seg');
  if(seg<0||seg>=segs.length)return null;
  var lyrics=segs[seg].querySelectorAll('.p-lyric');
  if(line<0||line>=lyrics.length)return null;
  var units=lyrics[line].querySelectorAll('.lyric-hl-ch');
  if(ci<0||ci>=units.length)return null;
  return units[ci];
}
/* 对一整行内某个「歌词行号」(line) 的所有标记单元，按 DOM 顺序（即
   跨 seg 从左到右）重新计算连续同色段的起止边界。只在段首/段尾保留
   圆角，中间方角，视觉上拼成一整条扁平色带。 */
function lyricHlRefreshRunsForRow(rowEl){
  var segs=rowEl.querySelectorAll('.prev-seg');
  var byLine={};
  for(var s=0;s<segs.length;s++){
    var lyrics=segs[s].querySelectorAll('.p-lyric');
    for(var l=0;l<lyrics.length;l++){
      var units=lyrics[l].querySelectorAll('.lyric-hl-ch');
      (byLine[l]||(byLine[l]=[])).push.apply(byLine[l],Array.prototype.slice.call(units));
    }
  }
  Object.keys(byLine).forEach(function(l){
    var units=byLine[l],prevColor=null;
    for(var i=0;i<units.length;i++){
      var u=units[i],c=u.getAttribute('data-hl');
      var nextColor=(i+1<units.length)?units[i+1].getAttribute('data-hl'):null;
      u.classList.toggle('hl-edge-l',c!=null&&c!==prevColor);
      u.classList.toggle('hl-edge-r',c!=null&&c!==nextColor);
      prevColor=c;
    }
  });
}
function lyricHlRefreshRuns(root,rowEl){
  if(rowEl){lyricHlRefreshRunsForRow(rowEl);return;}
  Array.prototype.forEach.call(root.querySelectorAll('.sw-lrow'),lyricHlRefreshRunsForRow);
}
/* 渲染完成后重放：给这次新渲染的 .p-lyric 打上逐字符标记单元，
   清掉旧标记属性，再按存储坐标重新打上，最后计算连续色块边界。 */
function lyricHlApply(root,songId){
  if(!root||!root.querySelectorAll)return;
  lyricHlEnsureCss();
  Array.prototype.forEach.call(root.querySelectorAll('.p-lyric'),lyricHlDecorate);
  Array.prototype.forEach.call(root.querySelectorAll('.lyric-hl-ch[data-hl]'),function(el){
    el.removeAttribute('data-hl');
  });
  var marks=lyricHlLoad(songId);
  for(var i=0;i<marks.length;i++){
    var m=marks[i];
    if(!m||m.length<5)continue;
    var c=m[4];
    if(!(c>=0&&c<LYRIC_HL_COLORS.length))continue;
    var el=lyricHlNodeAt(root,m[0],m[1],m[2],m[3]);
    if(el)el.setAttribute('data-hl',String(c));
  }
  lyricHlRefreshRuns(root);
}
/* 更新一处标记：colorIdx 为 null 时表示擦除 */
function lyricHlSet(root,songId,coord,colorIdx){
  var marks=lyricHlLoad(songId),out=[],found=false,i;
  for(i=0;i<marks.length;i++){
    var m=marks[i];
    if(m&&m[0]===coord.row&&m[1]===coord.seg&&m[2]===coord.line&&m[3]===coord.ci){
      found=true;
      if(colorIdx!=null)out.push([coord.row,coord.seg,coord.line,coord.ci,colorIdx]);
    }else out.push(m);
  }
  if(!found&&colorIdx!=null)out.push([coord.row,coord.seg,coord.line,coord.ci,colorIdx]);
  lyricHlSave(songId,out);
  if(coord.el){
    if(colorIdx!=null)coord.el.setAttribute('data-hl',String(colorIdx));
    else coord.el.removeAttribute('data-hl');
  }
  var row=coord.el&&coord.el.closest?coord.el.closest('.sw-lrow'):null;
  if(row)lyricHlRefreshRuns(root,row);
}
/* 导出前调用：把标记颜色内联成白底可辨的实色（live 深色模式的半透明
   变体在纯白导出底上会太淡），边缘圆角也一并内联，保证优先级高于
   导出置黑逻辑，且不依赖 html2canvas 对属性选择器 CSS 的支持程度。 */
function lyricHlPrepareExport(scope){
  if(!scope||!scope.querySelectorAll)return;
  Array.prototype.forEach.call(scope.querySelectorAll('.lyric-hl-ch[data-hl]'),function(el){
    var idx=parseInt(el.getAttribute('data-hl'),10);
    if(!(idx>=0&&idx<LYRIC_HL_COLORS.length))return;
    el.style.setProperty('background-color',LYRIC_HL_COLORS[idx].solid,'important');
    if(el.classList.contains('hl-edge-l')){
      el.style.setProperty('border-top-left-radius','3px');
      el.style.setProperty('border-bottom-left-radius','3px');
    }
    if(el.classList.contains('hl-edge-r')){
      el.style.setProperty('border-top-right-radius','3px');
      el.style.setProperty('border-bottom-right-radius','3px');
    }
  });
}
/* 荧光笔控制条：笔开关 + 5 色 + 橡皮擦 + 清空。宿主把返回的元素插进
   工具行，并在每次 renderScore 末尾调用 lyricHlApply。root = 歌词区
   根节点（innerHTML 会被重建但节点本身持久），getSongId 惰性取歌曲 id。
   colorIdx 语义：0~4 = 对应颜色画笔，-1 = 橡皮擦（擦除任意颜色的标记，
   不要求笔画起点当前颜色与被擦除的标记颜色一致）。 */
function lyricHlCreateController(root,getSongId){
  lyricHlEnsureCss();
  var active=false;
  var colorIdx=0;
  try{
    var savedPen=parseInt(localStorage.getItem(LYRIC_HL_PEN_KEY),10);
    if(savedPen===-1||(savedPen>=0&&savedPen<LYRIC_HL_COLORS.length))colorIdx=savedPen;
  }catch(_){}
  var wrap=document.createElement('span');
  wrap.className='lyric-hl-ctrl';
  wrap.style.cssText='display:inline-flex;align-items:center;gap:6px;vertical-align:middle;';
  var pen=document.createElement('button');
  pen.type='button';
  pen.setAttribute('aria-label','歌词荧光笔');
  pen.textContent=String.fromCharCode(0xD83D,0xDD8D);
  pen.style.cssText='cursor:pointer;font-size:15px;line-height:1;min-height:36px;padding:0 12px;border-radius:11px;border:1px solid rgba(128,128,128,0.35);background:transparent;display:inline-flex;align-items:center;transition:background .15s,border-color .15s;';
  var palette=document.createElement('span');
  palette.style.cssText='display:none;align-items:center;gap:5px;';
  var dots=[];
  function refreshDots(){
    for(var i=0;i<dots.length;i++){
      var on=(i===colorIdx);
      dots[i].style.boxShadow=on?'0 0 0 2px rgba(128,128,128,0.9)':'none';
      dots[i].style.transform=on?'scale(1.15)':'none';
    }
    var eraserOn=(colorIdx===-1);
    eraserDot.style.boxShadow=eraserOn?'0 0 0 2px rgba(128,128,128,0.9)':'none';
    eraserDot.style.transform=eraserOn?'scale(1.15)':'none';
  }
  LYRIC_HL_COLORS.forEach(function(c,i){
    var d=document.createElement('button');
    d.type='button';
    d.setAttribute('aria-label','荧光笔颜色 '+c.name);
    d.style.cssText='cursor:pointer;width:16px;height:16px;border-radius:50%;border:1px solid rgba(0,0,0,0.18);padding:0;background:'+c.solid+';transition:transform .12s ease;';
    d.addEventListener('click',function(ev){
      ev.stopPropagation();
      colorIdx=i;
      try{localStorage.setItem(LYRIC_HL_PEN_KEY,String(i));}catch(_){}
      refreshDots();
    });
    dots.push(d);
    palette.appendChild(d);
  });
  /* 橡皮擦：画一个真实的斜切橡皮擦形状（粉红色块 + 顶部高光棱边），
     一眼可辨认，不再和颜色圆点混淆；独立于当前画笔色。 */
  var eraserDot=document.createElement('button');
  eraserDot.type='button';
  eraserDot.setAttribute('aria-label','橡皮擦');
  eraserDot.style.cssText='cursor:pointer;width:20px;height:20px;border-radius:5px;border:none;padding:0;background:transparent;display:inline-flex;align-items:center;justify-content:center;transition:transform .12s ease;';
  eraserDot.innerHTML=
    '<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">'+
      '<g transform="rotate(-28 12 12)">'+
        '<rect x="4" y="8" width="16" height="10" rx="2.2" fill="#F0899E" stroke="#B84D63" stroke-width="1.1"/>'+
        '<path d="M4.6 12h14.8" stroke="#B84D63" stroke-width="1.1"/>'+
        '<rect x="4" y="8" width="16" height="4" rx="2" fill="#FBD3DC"/>'+
      '</g>'+
    '</svg>';
  eraserDot.addEventListener('click',function(ev){
    ev.stopPropagation();
    colorIdx=-1;
    try{localStorage.setItem(LYRIC_HL_PEN_KEY,String(colorIdx));}catch(_){}
    refreshDots();
  });
  palette.appendChild(eraserDot);
  var clearBtn=document.createElement('button');
  clearBtn.type='button';
  clearBtn.textContent='清空';
  clearBtn.setAttribute('aria-label','清空本歌全部标记');
  clearBtn.style.cssText='cursor:pointer;font-size:11px;font-weight:700;line-height:1;min-height:30px;padding:0 10px;border-radius:9px;border:1px solid rgba(128,128,128,0.35);background:transparent;color:inherit;display:inline-flex;align-items:center;';
  clearBtn.addEventListener('click',function(ev){
    ev.stopPropagation();
    lyricHlSave(getSongId(),[]);
    lyricHlApply(root,getSongId());
  });
  palette.appendChild(clearBtn);
  wrap.appendChild(pen);
  wrap.appendChild(palette);
  function setActive(on){
    active=!!on;
    pen.style.background=active?'rgba(128,128,128,0.22)':'transparent';
    pen.style.borderColor=active?'rgba(128,128,128,0.7)':'rgba(128,128,128,0.35)';
    palette.style.display=active?'inline-flex':'none';
    if(root&&root.classList){
      if(active)root.classList.add('lyric-hl-marking');
      else root.classList.remove('lyric-hl-marking');
    }
    refreshDots();
  }
  pen.addEventListener('click',function(ev){
    ev.stopPropagation();
    setActive(!active);
  });
  /* 笔迹手势：开启时 pointer capture，滑过的字符逐个上色/擦除。
     colorIdx===-1（橡皮擦）时无视被划过单元当前是什么颜色，一律擦除。 */
  var stroke=null;
  function strokeApply(target){
    var coord=lyricHlCoordOf(root,target);
    if(!coord)return;
    var k=coord.row+'_'+coord.seg+'_'+coord.line+'_'+coord.ci;
    if(stroke.seen[k])return;
    stroke.seen[k]=true;
    lyricHlSet(root,getSongId(),coord,colorIdx===-1?null:colorIdx);
  }
  root.addEventListener('pointerdown',function(e){
    if(!active)return;
    var coord=lyricHlCoordOf(root,e.target);
    if(!coord)return;
    e.preventDefault();
    try{root.setPointerCapture(e.pointerId);}catch(_){}
    stroke={seen:{}};
    strokeApply(e.target);
  });
  root.addEventListener('pointermove',function(e){
    if(!active||!stroke)return;
    e.preventDefault();
    var t=document.elementFromPoint(e.clientX,e.clientY);
    if(t)strokeApply(t);
  });
  function endStroke(e){
    if(!stroke)return;
    stroke=null;
    try{root.releasePointerCapture(e.pointerId);}catch(_){}
  }
  root.addEventListener('pointerup',endStroke);
  root.addEventListener('pointercancel',endStroke);
  refreshDots();
  return wrap;
}
/* ═══════════ CECP-LYRIC-HL v2 END ═══════════ */

/* ═══════════ CECP-CHORD-ENGINE v1 BEGIN ═══════════
   共享模块：和弦浏览器引擎（Chord Explorer）。
   点击歌词区 .p-chord 弹出底部面板：组成音 / 钢琴键盘 / 吉他把位 / 试听。

   本块在以下两个文件中逐字节相同（权威版本 = shared/chord-engine.js）：
     musiclib/musiclib.js / youth-engine.js
   修改流程：先改 shared/chord-engine.js，再同步两处，diff 校验一致。
   （本块不同步进 musictool.js，因此不受「块内禁止反斜杠」限制。）

   宿主依赖（两个宿主文件在本块之前的同一作用域内均已定义，逐字节同名）：
     parseKeyName(key)            -> {root,suf}
     needFlat(root,suf)           -> boolean（根据根音/大小调决定升降号拼写）
     trKeyName(key,st,useFlat)    -> 移调后的音名（宿主移调功能同款拼写规则）
     KEY_SET_SHARP                -> 12 个升号拼写音名表
   本引擎不自带任何升降号拼写规则，全部委托给以上宿主函数，
   保证弹出面板里的音名与移调功能显示的拼写完全一致。

   对外暴露：
     window.ChordEngine.open('G#m')     编程式打开面板
     window.ChordEngine.parseChord(sym) 解析和弦 -> ChordDefinition
     window.ChordEngine.getChord(sym)   解析 + 吉他把位（带缓存）
     <chord-explorer> / <chord-piano> / <chord-guitar-diagram> 自定义元素
   纯逻辑层（解析/乐理/把位/Store）不依赖 DOM，可在 Node 中单测。 */
var ChordEngine=(function(){
  'use strict';

  var VERSION='1.0.0';

  /* ───────────────────────── 常量 ─────────────────────────
     颜色不写死在绘图代码里：先读宿主 CSS 变量，读不到时用下面的回退色。
     语义色三档：root（根音，复用宿主 --accent）/ third（三音）/ ext（五音与延伸音）。 */
  var FALLBACK_LIGHT={
    bg:'#FFFDF9',bg2:'#F8F1E8',bg3:'#F3E8DC',
    text:'#241C17',text2:'#6F655D',text3:'#9A8F85',
    border:'#E9E0D8',borderMd:'rgba(87,63,45,.18)',
    accent:'#C76524',accentSoft:'#F8E7D8',
    third:'#3E6E9E',ext:'#5E8A55',
    keyWhite:'#FFFEFB',keyWhiteEdge:'#DCD2C6',keyBlack:'#2A2118'
  };
  var FALLBACK_DARK={
    bg:'#18201C',bg2:'#202A25',bg3:'#25312B',
    text:'#F5F1EA',text2:'#BCC4BF',text3:'#89948E',
    border:'rgba(255,255,255,.10)',borderMd:'rgba(255,255,255,.16)',
    accent:'#D77A38',accentSoft:'rgba(215,122,56,.20)',
    third:'#82AFD6',ext:'#96BE8C',
    keyWhite:'#EDE8DE',keyWhiteEdge:'#4A453C',keyBlack:'#12100C'
  };
  /* 吉他标准调弦（低音弦 -> 高音弦）的音级与 MIDI 音高 */
  var GUITAR_STRING_PC=[4,9,2,7,11,4];
  var GUITAR_STRING_MIDI=[40,45,50,55,59,64];
  /* 试听参数 */
  var STRUM_STAGGER_MS=48;      /* 吉他扫弦相邻弦触发间隔 */
  var PIANO_NOTE_SECONDS=1.9;   /* 钢琴音衰减时长 */
  var GUITAR_NOTE_SECONDS=1.5;  /* 吉他音衰减时长 */
  var FLASH_MS=420;             /* 按键/指法点按下反馈时长 */

  /* ───────────────────────── 极简 Store ─────────────────────────
     零依赖发布-订阅状态容器，供 <chord-explorer> 内部使用。 */

  /**
   * 创建一个极简 Store。
   * @param {Object} initialState 初始状态
   * @returns {{getState:function():Object, setState:function(Object):void, subscribe:function(Function):Function}}
   *   setState 做浅合并并通知订阅者；subscribe 返回取消订阅函数。
   */
  function createStore(initialState){
    var state=Object.assign({},initialState||{});
    var listeners=[];
    return {
      getState:function(){return state;},
      setState:function(partial){
        state=Object.assign({},state,partial||{});
        for(var i=0;i<listeners.length;i++){try{listeners[i](state);}catch(e){}}
      },
      subscribe:function(fn){
        listeners.push(fn);
        return function(){
          var i=listeners.indexOf(fn);
          if(i>=0)listeners.splice(i,1);
        };
      }
    };
  }

  /* ───────────────────────── 乐理层 ─────────────────────────
     宿主已有 trKeyName 等函数只处理「根音本身」的移调拼写；
     本层在其之上补充「由音程算出完整组成音列表」。 */

  /**
   * 求音名的音级（pitch class，0=C ... 11=B）。
   * 拼写委托宿主：先用 trKeyName 归一成升号拼写，再查 KEY_SET_SHARP。
   * @param {string} note 音名（如 'Ab'、'F#'）
   * @returns {number} 0~11；无法识别返回 -1
   */
  function pcOf(note){
    var parsed=parseKeyName(String(note||'').trim());
    var sharp=parseKeyName(trKeyName(parsed.root,0,false)).root;
    return KEY_SET_SHARP.indexOf(sharp);
  }

  /**
   * 根音整体的升降号偏好：
   * 写明升/降号的根音以用户看到的为准；自然音级根音沿用宿主 needFlat 规则。
   * @param {string} root 根音
   * @param {string} qualityId 性质 id（needFlat 靠它判断大小调）
   * @returns {boolean} true=偏好降号拼写
   */
  function rootPrefersFlat(root,qualityId){
    if(root.indexOf('b')>0)return true;
    if(root.indexOf('#')>0)return false;
    return needFlat(root,qualityId);
  }

  /**
   * 拼写某个组成音。
   * 降变度数（b3/b5/b7/b9…）强制降号、升变度数（#5/#9…）强制升号，
   * 自然度数跟随根音偏好——这样 C7 得到 Bb 而不是 A#，E 大三和弦得到 G#。
   * @param {string} root 根音
   * @param {number} interval 距根音的半音数
   * @param {string} degree 度数标签（'R'/'3'/'b7'/'#9'…）
   * @param {boolean} rootFlat 根音整体偏好
   * @returns {string} 音名
   */
  function spellChordTone(root,interval,degree,rootFlat){
    var flat=rootFlat;
    if(degree.indexOf('b')>=0)flat=true;
    else if(degree.indexOf('#')>=0)flat=false;
    return parseKeyName(trKeyName(root,interval,flat)).root;
  }

  /* 度数 -> 语义角色：root=根音 / third=三音（含挂留替代音）/ ext=五音与延伸音 */
  function degreeRole(degree){
    if(degree==='R')return 'root';
    if(degree==='3'||degree==='b3'||degree==='2'||degree==='4')return 'third';
    return 'ext';
  }

  /* ───────────────────────── 和弦性质表 ─────────────────────────
     [id, 英文名, 中文名, 音程(半音), 度数标签]。
     音程与度数一一对应；新增性质只需加一行，解析器无需改动。 */
  var QUALITY_ROWS=[
    ['','Major','大三和弦',[0,4,7],['R','3','5']],
    ['m','Minor','小三和弦',[0,3,7],['R','b3','5']],
    ['5','Power Chord','五度和弦',[0,7],['R','5']],
    ['6','Major 6th','大六和弦',[0,4,7,9],['R','3','5','6']],
    ['m6','Minor 6th','小六和弦',[0,3,7,9],['R','b3','5','6']],
    ['69','6/9','六九和弦',[0,4,7,9,14],['R','3','5','6','9']],
    ['7','Dominant 7th','属七和弦',[0,4,7,10],['R','3','5','b7']],
    ['maj7','Major 7th','大七和弦',[0,4,7,11],['R','3','5','7']],
    ['m7','Minor 7th','小七和弦',[0,3,7,10],['R','b3','5','b7']],
    ['mMaj7','Minor-Major 7th','小大七和弦',[0,3,7,11],['R','b3','5','7']],
    ['9','Dominant 9th','属九和弦',[0,4,7,10,14],['R','3','5','b7','9']],
    ['11','Dominant 11th','属十一和弦',[0,4,7,10,14,17],['R','3','5','b7','9','11']],
    ['13','Dominant 13th','属十三和弦',[0,4,7,10,14,21],['R','3','5','b7','9','13']],
    ['sus2','Suspended 2nd','挂二和弦',[0,2,7],['R','2','5']],
    ['sus4','Suspended 4th','挂四和弦',[0,5,7],['R','4','5']],
    ['7sus4','7th Suspended 4th','属七挂四和弦',[0,5,7,10],['R','4','5','b7']],
    ['add9','Added 9th','加九和弦',[0,4,7,14],['R','3','5','9']],
    ['madd9','Minor Added 9th','小加九和弦',[0,3,7,14],['R','b3','5','9']],
    ['dim','Diminished','减三和弦',[0,3,6],['R','b3','b5']],
    ['dim7','Diminished 7th','减七和弦',[0,3,6,9],['R','b3','b5','bb7']],
    ['aug','Augmented','增三和弦',[0,4,8],['R','3','#5']],
    ['aug7','Augmented 7th','增属七和弦',[0,4,8,10],['R','3','#5','b7']],
    ['m7b5','Half-Diminished','半减七和弦',[0,3,6,10],['R','b3','b5','b7']],
    ['7b5','Dominant 7th flat 5','属七降五和弦',[0,4,6,10],['R','3','b5','b7']],
    ['7#9','Dominant 7th sharp 9','属七升九和弦',[0,4,7,10,15],['R','3','5','b7','#9']],
    ['7b9','Dominant 7th flat 9','属七降九和弦',[0,4,7,10,13],['R','3','5','b7','b9']],
    ['maj9','Major 9th','大九和弦',[0,4,7,11,14],['R','3','5','7','9']],
    ['m9','Minor 9th','小九和弦',[0,3,7,10,14],['R','b3','5','b7','9']],
    ['maj13','Major 13th','大十三和弦',[0,4,7,11,14,21],['R','3','5','7','9','13']],
    ['m11','Minor 11th','小十一和弦',[0,3,7,10,14,17],['R','b3','5','b7','9','11']]
  ];
  var QUALITIES={};
  (function(){
    for(var i=0;i<QUALITY_ROWS.length;i++){
      var r=QUALITY_ROWS[i];
      QUALITIES[r[0]]={id:r[0],name:r[1],zh:r[2],intervals:r[3],degrees:r[4]};
    }
  })();

  /* 后缀别名 -> 性质 id。大小写敏感（'M'=大，'m'=小）。 */
  var SUFFIX_ALIASES={
    '':'','maj':'','M':'','major':'',
    'm':'m','min':'m','-':'m','minor':'m',
    '5':'5',
    '6':'6','maj6':'6','M6':'6',
    'm6':'m6','min6':'m6','-6':'m6',
    '69':'69','6/9':'69','6add9':'69',
    '7':'7','dom7':'7',
    'maj7':'maj7','M7':'maj7','Maj7':'maj7','ma7':'maj7','MA7':'maj7',
    'm7':'m7','min7':'m7','-7':'m7',
    'mMaj7':'mMaj7','mmaj7':'mMaj7','mM7':'mMaj7','minmaj7':'mMaj7','mMAJ7':'mMaj7','-maj7':'mMaj7',
    '9':'9','maj9':'maj9','M9':'maj9','m9':'m9','min9':'m9',
    '11':'11','m11':'m11','min11':'m11',
    '13':'13','maj13':'maj13','M13':'maj13',
    'sus':'sus4','sus4':'sus4','sus2':'sus2',
    '7sus4':'7sus4','7sus':'7sus4',
    '2':'add9','add2':'add9','add9':'add9',
    'madd9':'madd9','madd2':'madd9',
    'dim':'dim','o':'dim','°':'dim',
    'dim7':'dim7','o7':'dim7','°7':'dim7',
    'aug':'aug','+':'aug',
    'aug7':'aug7','7#5':'aug7','7+5':'aug7','+7':'aug7',
    'm7b5':'m7b5','ø':'m7b5','ø7':'m7b5','m7-5':'m7b5','min7b5':'m7b5',
    '7b5':'7b5','7-5':'7b5',
    '7#9':'7#9','7+9':'7#9',
    '7b9':'7b9','7-9':'7b9'
  };

  /* ───────────────────────── 解析器 ─────────────────────────
     思路：符号拆成「根音 + 性质后缀 + 斜杠低音」三段；
     后缀经别名表归一到性质 id，性质映射到一组音程；
     再由根音 + 音程 + 宿主拼写函数得到组成音。 */

  var NOTE_ONLY_RE=/^[A-G](?:#|b)?$/;
  var ROOT_SPLIT_RE=/^([A-G](?:#|b)?)(.*)$/;

  /** 清洗和弦文本：统一 ♯/♭ 全角字符、去掉排版占位空白（NBSP/全角空格/谚文填充符）。 */
  function cleanChordText(text){
    return String(text||'')
      .replace(/[♯＃]/g,'#')
      .replace(/♭/g,'b')
      .replace(/[ 　ㅤ]/g,' ')
      .trim();
  }

  /**
   * 解析和弦符号。
   * @param {string} symbol 和弦符号（如 'G#m'、'D/F#'、'Bb13'、'Cmaj7'）
   * @returns {?ChordDefinition} 解析失败返回 null（不抛异常，便于点击时静默忽略非和弦文本）
   *
   * ChordDefinition 结构：
   *   input        原始输入
   *   symbol       归一化符号（根音+性质id[+/低音]）
   *   root/bass    根音 / 斜杠低音（无低音为 null）
   *   rootPc/bassPc 音级
   *   quality      {id,name,zh,intervals,degrees}
   *   notes        [{name,degree,role,pc,midi}] 组成音（不含低音）
   *   bassNote     低音 {name,pc,midi} 或 null
   *   pianoMidis   钢琴试听/高亮用 MIDI 列表（低音在最前）
   */
  function parseChord(symbol){
    var raw=cleanChordText(symbol);
    if(!raw)return null;
    /* 取第一个空白前的记号（歌谱里可能带尾随占位空格） */
    raw=raw.split(/\s+/)[0];
    var m=raw.match(ROOT_SPLIT_RE);
    if(!m)return null;
    var root=m[1],rest=m[2]||'';
    /* 斜杠低音：只有 '/' 后是纯音名才算（避免把 6/9 当低音） */
    var bass=null;
    var slash=rest.lastIndexOf('/');
    if(slash>=0){
      var after=rest.slice(slash+1);
      if(NOTE_ONLY_RE.test(after)){bass=after;rest=rest.slice(0,slash);}
    }
    /* 后缀归一：去掉括号（如 7(#9) -> 7#9），查别名表 */
    var suffix=rest.replace(/[()]/g,'').trim();
    var qid=Object.prototype.hasOwnProperty.call(SUFFIX_ALIASES,suffix)?SUFFIX_ALIASES[suffix]:null;
    if(qid===null)return null;
    var quality=QUALITIES[qid];
    var rootPc=pcOf(root);
    if(rootPc<0)return null;
    var bassPc=bass!==null?pcOf(bass):-1;
    if(bass!==null&&bassPc<0)bass=null;
    var rootFlat=rootPrefersFlat(root,qid);
    /* 根音落在 C3~B4 之间：高根音降一个八度，避免延伸和弦爬得太高 */
    var rootMidi=(rootPc>=8?48:60)+rootPc;
    var notes=[];
    for(var i=0;i<quality.intervals.length;i++){
      var iv=quality.intervals[i],deg=quality.degrees[i];
      /* 根音永远保持用户看到的拼写，其余组成音按度数规则拼写 */
      var name=i===0?parseKeyName(root).root:spellChordTone(root,iv,deg,rootFlat);
      notes.push({name:name,degree:deg,role:degreeRole(deg),pc:(rootPc+iv)%12,midi:rootMidi+iv});
    }
    var bassNote=null;
    if(bass!==null&&bassPc!==rootPc){
      /* 低音放在根音下方一个八度以内 */
      bassNote={name:parseKeyName(bass).root,pc:bassPc,midi:rootMidi+((bassPc-rootPc+12)%12)-12};
    }
    var pianoMidis=(bassNote?[bassNote.midi]:[]).concat(notes.map(function(n){return n.midi;}));
    return {
      input:String(symbol||''),
      symbol:parseKeyName(root).root+qid+(bassNote?'/'+bassNote.name:''),
      root:parseKeyName(root).root,rootPc:rootPc,
      bass:bassNote?bassNote.name:null,bassPc:bassNote?bassPc:-1,
      quality:quality,useFlat:rootFlat,
      notes:notes,bassNote:bassNote,pianoMidis:pianoMidis
    };
  }

  /* ───────────────────────── 吉他把位数据 ─────────────────────────
     数据以 JS 字面量内嵌（而非独立 JSON 请求）：
     本块会同步进两个部署路径不同的宿主，内嵌可避免跨宿主的 fetch 路径
     问题，并随宿主 JS 一起被 Service Worker 预缓存，天然离线可用。
     指法为常见标准按法（参考通行吉他和弦手册整理，非复制任何单一数据库）。

     两类数据：
     1. OPEN_VOICINGS：开放把位（含空弦，不可平移），key = `${pc}|${qualityId}`。
     2. MOVABLE_SHAPES：可平移把位（CAGED 型/横按型），按性质分组；
        rel 为相对品位（0 = 基准品），rootString 为根音所在弦（0=低音E弦），
        rootRel 为根音在型内的相对品位；实际品位 = rel + baseFret。
     frets/fingers 均为低音弦->高音弦；fret -1=闷音(x)，0=空弦(o)；finger 0=空弦/不按。 */

  var OPEN_VOICINGS={
    '0|':[{frets:[-1,3,2,0,1,0],fingers:[0,3,2,0,1,0],caged:'C'}],
    '9|':[{frets:[-1,0,2,2,2,0],fingers:[0,0,1,2,3,0],caged:'A'}],
    '7|':[{frets:[3,2,0,0,0,3],fingers:[2,1,0,0,0,3],caged:'G'}],
    '4|':[{frets:[0,2,2,1,0,0],fingers:[0,2,3,1,0,0],caged:'E'}],
    '2|':[{frets:[-1,-1,0,2,3,2],fingers:[0,0,0,1,3,2],caged:'D'}],
    '9|m':[{frets:[-1,0,2,2,1,0],fingers:[0,0,2,3,1,0],caged:'Am'}],
    '4|m':[{frets:[0,2,2,0,0,0],fingers:[0,2,3,0,0,0],caged:'Em'}],
    '2|m':[{frets:[-1,-1,0,2,3,1],fingers:[0,0,0,2,3,1],caged:'Dm'}],
    '9|7':[{frets:[-1,0,2,0,2,0],fingers:[0,0,2,0,3,0]}],
    '11|7':[{frets:[-1,2,1,2,0,2],fingers:[0,2,1,3,0,4]}],
    '0|7':[{frets:[-1,3,2,3,1,0],fingers:[0,3,2,4,1,0]}],
    '2|7':[{frets:[-1,-1,0,2,1,2],fingers:[0,0,0,2,1,3]}],
    '4|7':[{frets:[0,2,0,1,0,0],fingers:[0,2,0,1,0,0]}],
    '7|7':[{frets:[3,2,0,0,0,1],fingers:[3,2,0,0,0,1]}],
    '9|m7':[{frets:[-1,0,2,0,1,0],fingers:[0,0,2,0,1,0]}],
    '4|m7':[{frets:[0,2,0,0,0,0],fingers:[0,2,0,0,0,0]}],
    '2|m7':[{frets:[-1,-1,0,2,1,1],fingers:[0,0,0,2,1,1],barre:{fret:1,from:4,to:5}}],
    '0|maj7':[{frets:[-1,3,2,0,0,0],fingers:[0,3,2,0,0,0]}],
    '9|maj7':[{frets:[-1,0,2,1,2,0],fingers:[0,0,2,1,3,0]}],
    '2|maj7':[{frets:[-1,-1,0,2,2,2],fingers:[0,0,0,1,2,3]}],
    '5|maj7':[{frets:[-1,-1,3,2,1,0],fingers:[0,0,3,2,1,0]}],
    '7|maj7':[{frets:[3,2,0,0,0,2],fingers:[2,1,0,0,0,3]}],
    '9|sus2':[{frets:[-1,0,2,2,0,0],fingers:[0,0,1,2,0,0]}],
    '2|sus2':[{frets:[-1,-1,0,2,3,0],fingers:[0,0,0,1,3,0]}],
    '9|sus4':[{frets:[-1,0,2,2,3,0],fingers:[0,0,1,2,3,0]}],
    '2|sus4':[{frets:[-1,-1,0,2,3,3],fingers:[0,0,0,1,3,4]}],
    '4|sus4':[{frets:[0,2,2,2,0,0],fingers:[0,2,3,4,0,0]}],
    '0|add9':[{frets:[-1,3,2,0,3,0],fingers:[0,2,1,0,3,0]}]
  };

  /* 常见斜杠和弦的专用开放把位，key = `${rootPc}|${qualityId}|${bassPc}` */
  var SLASH_OPEN_VOICINGS={
    '2||6':[{frets:[2,-1,0,2,3,2],fingers:[1,0,0,2,4,3]}],   /* D/F# */
    '7||11':[{frets:[-1,2,0,0,3,3],fingers:[0,1,0,0,3,4]}],  /* G/B  */
    '0||7':[{frets:[3,3,2,0,1,0],fingers:[3,4,2,0,1,0]}],    /* C/G  */
    '0||4':[{frets:[0,3,2,0,1,0],fingers:[0,3,2,0,1,0]}],    /* C/E  */
    '2||9':[{frets:[-1,0,0,2,3,2],fingers:[0,0,0,1,3,2]}],   /* D/A  */
    '9|m|7':[{frets:[3,0,2,2,1,0],fingers:[4,0,2,3,1,0]}]    /* Am/G */
  };

  var MOVABLE_SHAPES={
    '':[
      {caged:'E',rootString:0,rootRel:0,rel:[0,2,2,1,0,0],fingers:[1,3,4,2,1,1],barre:{rel:0,from:0,to:5}},
      {caged:'A',rootString:1,rootRel:0,rel:[-1,0,2,2,2,0],fingers:[0,1,2,3,4,1],barre:{rel:0,from:1,to:5}},
      {caged:'D',rootString:2,rootRel:0,rel:[-1,-1,0,2,3,2],fingers:[0,0,1,2,4,3]}
    ],
    'm':[
      {caged:'Em',rootString:0,rootRel:0,rel:[0,2,2,0,0,0],fingers:[1,3,4,1,1,1],barre:{rel:0,from:0,to:5}},
      {caged:'Am',rootString:1,rootRel:0,rel:[-1,0,2,2,1,0],fingers:[0,1,3,4,2,1],barre:{rel:0,from:1,to:5}},
      {caged:'Dm',rootString:2,rootRel:0,rel:[-1,-1,0,2,3,1],fingers:[0,0,1,3,4,2]}
    ],
    '7':[
      {caged:'E',rootString:0,rootRel:0,rel:[0,2,0,1,0,0],fingers:[1,3,1,2,1,1],barre:{rel:0,from:0,to:5}},
      {caged:'A',rootString:1,rootRel:0,rel:[-1,0,2,0,2,0],fingers:[0,1,3,1,4,1],barre:{rel:0,from:1,to:5}}
    ],
    'm7':[
      {caged:'Em',rootString:0,rootRel:0,rel:[0,2,0,0,0,0],fingers:[1,3,1,1,1,1],barre:{rel:0,from:0,to:5}},
      {caged:'Am',rootString:1,rootRel:0,rel:[-1,0,2,0,1,0],fingers:[0,1,3,1,2,1],barre:{rel:0,from:1,to:5}}
    ],
    'maj7':[
      {caged:'E',rootString:0,rootRel:0,rel:[0,-1,1,1,0,-1],fingers:[2,0,3,4,1,0]},
      {caged:'A',rootString:1,rootRel:0,rel:[-1,0,2,1,2,0],fingers:[0,1,3,2,4,1],barre:{rel:0,from:1,to:5}}
    ],
    'mMaj7':[
      {caged:'Am',rootString:1,rootRel:0,rel:[-1,0,2,1,1,0],fingers:[0,1,4,2,3,1],barre:{rel:0,from:1,to:5}}
    ],
    '6':[
      {caged:'A',rootString:1,rootRel:0,rel:[-1,0,2,2,2,2],fingers:[0,1,3,3,3,3],barre:{rel:2,from:2,to:5}}
    ],
    'm6':[
      {caged:'Em',rootString:0,rootRel:0,rel:[0,2,2,0,2,0],fingers:[1,3,4,1,2,1],barre:{rel:0,from:0,to:5}}
    ],
    '69':[
      {rootString:1,rootRel:1,rel:[-1,1,0,0,1,1],fingers:[0,2,1,1,3,4],barre:{rel:0,from:2,to:3}}
    ],
    '9':[
      {rootString:1,rootRel:1,rel:[-1,1,0,1,1,1],fingers:[0,2,1,3,3,3],barre:{rel:1,from:3,to:5}}
    ],
    'm9':[
      {rootString:1,rootRel:2,rel:[-1,2,0,2,2,-1],fingers:[0,2,1,3,4,0]}
    ],
    'maj9':[
      {rootString:1,rootRel:1,rel:[-1,1,0,2,1,-1],fingers:[0,2,1,4,3,0]}
    ],
    'add9':[
      {rootString:1,rootRel:1,rel:[-1,1,0,-1,1,1],fingers:[0,2,1,0,3,4]}
    ],
    'sus2':[
      {caged:'A',rootString:1,rootRel:0,rel:[-1,0,2,2,0,0],fingers:[0,1,3,4,1,1],barre:{rel:0,from:1,to:5}}
    ],
    'sus4':[
      {caged:'E',rootString:0,rootRel:0,rel:[0,2,2,2,0,0],fingers:[1,2,3,4,1,1],barre:{rel:0,from:0,to:5}},
      {caged:'A',rootString:1,rootRel:0,rel:[-1,0,2,2,3,0],fingers:[0,1,2,3,4,1],barre:{rel:0,from:1,to:5}}
    ],
    '7sus4':[
      {caged:'E',rootString:0,rootRel:0,rel:[0,2,0,2,0,0],fingers:[1,3,1,4,1,1],barre:{rel:0,from:0,to:5}},
      {caged:'A',rootString:1,rootRel:0,rel:[-1,0,2,0,3,0],fingers:[0,1,3,1,4,1],barre:{rel:0,from:1,to:5}}
    ],
    'dim':[
      {rootString:1,rootRel:0,rel:[-1,0,1,2,1,-1],fingers:[0,1,2,4,3,0]}
    ],
    'dim7':[
      {rootString:2,rootRel:0,rel:[-1,-1,0,1,0,1],fingers:[0,0,1,3,2,4]}
    ],
    'aug':[
      {rootString:1,rootRel:2,rel:[-1,2,1,0,0,-1],fingers:[0,4,3,1,1,0],barre:{rel:0,from:3,to:4}}
    ],
    'aug7':[
      {rootString:0,rootRel:0,rel:[0,-1,0,1,1,-1],fingers:[1,0,2,3,4,0]}
    ],
    'm7b5':[
      {rootString:1,rootRel:0,rel:[-1,0,1,0,1,-1],fingers:[0,1,2,1,3,0],barre:{rel:0,from:1,to:3}},
      {rootString:0,rootRel:1,rel:[1,-1,1,1,0,-1],fingers:[2,0,3,4,1,0]}
    ],
    '7b5':[
      {rootString:0,rootRel:0,rel:[0,1,0,1,-1,-1],fingers:[1,2,1,3,0,0],barre:{rel:0,from:0,to:2}}
    ],
    '7#9':[
      {rootString:1,rootRel:1,rel:[-1,1,0,1,2,-1],fingers:[0,2,1,3,4,0]}
    ],
    '7b9':[
      {rootString:1,rootRel:1,rel:[-1,1,0,1,0,-1],fingers:[0,2,1,3,1,0],barre:{rel:0,from:2,to:4}}
    ],
    '13':[
      {rootString:0,rootRel:0,rel:[0,-1,0,1,2,2],fingers:[1,0,1,2,3,4],barre:{rel:0,from:0,to:2}}
    ],
    'm11':[
      {rootString:0,rootRel:0,rel:[0,0,0,0,0,0],fingers:[1,1,1,1,1,1],barre:{rel:0,from:0,to:5}}
    ],
    '5':[
      {rootString:0,rootRel:0,rel:[0,2,2,-1,-1,-1],fingers:[1,3,4,0,0,0]},
      {rootString:1,rootRel:0,rel:[-1,0,2,2,-1,-1],fingers:[0,1,3,4,0,0]}
    ]
  };

  /** 把位的展示起始品：低把位从 1 品画起（带琴枕），高把位从最低按品画起。 */
  function displayBaseFret(frets){
    var maxF=0,minPos=99;
    for(var i=0;i<6;i++){
      if(frets[i]>0){if(frets[i]>maxF)maxF=frets[i];if(frets[i]<minPos)minPos=frets[i];}
    }
    if(maxF<=4)return 1;
    return minPos===99?1:minPos;
  }

  /** 把位对象收尾：补 baseFret/label/root 标记，供绘图与试听使用。 */
  function finishPosition(pos,rootPc){
    pos.baseFret=displayBaseFret(pos.frets);
    pos.rootPc=rootPc;
    /* 试听用 MIDI（低音弦 -> 高音弦，跳过闷音） */
    pos.midis=[];
    for(var i=0;i<6;i++){
      if(pos.frets[i]>=0)pos.midis.push(GUITAR_STRING_MIDI[i]+pos.frets[i]);
    }
    if(!pos.label){
      /* 开放把位 / CAGED 型名；两者都没有时留空，由 UI 只显示品位号 */
      pos.label=pos.open?'开放把位':(pos.caged?pos.caged+' 型':'');
    }
    return pos;
  }

  /**
   * 计算某根音+性质的吉他把位列表。
   * 开放把位优先，其余按基准品从低到高排列，最多返回 4 个。
   * @param {number} rootPc 根音音级
   * @param {string} qualityId 性质 id
   * @param {number} [bassPc] 斜杠低音音级（命中专用开放把位时优先返回）
   * @returns {Array<Object>} 把位数组（可能为空：该性质暂未收录吉他按法）
   */
  function guitarPositionsFor(rootPc,qualityId,bassPc){
    var out=[],seen={};
    function push(p){
      var sig=p.frets.join(',');
      if(seen[sig])return;
      seen[sig]=1;
      out.push(finishPosition(p,rootPc));
    }
    /* 1. 斜杠和弦专用开放把位 */
    if(bassPc!==undefined&&bassPc>=0){
      var sk=rootPc+'|'+qualityId+'|'+bassPc;
      var sv=SLASH_OPEN_VOICINGS[sk]||[];
      for(var s=0;s<sv.length;s++){
        push({frets:sv[s].frets.slice(),fingers:sv[s].fingers.slice(),barre:sv[s].barre||null,caged:sv[s].caged||'',open:true});
      }
    }
    /* 2. 开放把位 */
    var ov=OPEN_VOICINGS[rootPc+'|'+qualityId]||[];
    for(var o=0;o<ov.length;o++){
      push({frets:ov[o].frets.slice(),fingers:ov[o].fingers.slice(),barre:ov[o].barre||null,caged:ov[o].caged||'',open:true});
    }
    /* 3. 可平移把位：基准品 = 根音品位 - 型内根音相对品位（不足则升八度） */
    var shapes=MOVABLE_SHAPES[qualityId]||[];
    for(var i=0;i<shapes.length;i++){
      var sh=shapes[i];
      var f=(rootPc-GUITAR_STRING_PC[sh.rootString]+12)%12;
      var base=f-sh.rootRel;
      if(base<0)base+=12;
      var frets=[],fingers=[];
      for(var j=0;j<6;j++){
        if(sh.rel[j]<0){frets.push(-1);fingers.push(0);}
        else{
          var fr=sh.rel[j]+base;
          frets.push(fr);
          fingers.push(fr===0?0:sh.fingers[j]);
        }
      }
      var barre=null;
      if(sh.barre){
        var bf=sh.barre.rel+base;
        if(bf>0)barre={fret:bf,from:sh.barre.from,to:sh.barre.to};
      }
      push({frets:frets,fingers:fingers,barre:barre,caged:sh.caged||'',open:base===0});
    }
    out.sort(function(a,b){
      if(a.open!==b.open)return a.open?-1:1;
      return a.baseFret-b.baseFret;
    });
    return out.slice(0,4);
  }

  /* ───────────────────────── Repository ─────────────────────────
     统一入口：符号 -> {def, guitar}，Map 缓存避免重复解析/计算。 */
  var repoCache=new Map();

  /**
   * 读取和弦完整数据（解析结果 + 吉他把位），带缓存。
   * @param {string} symbol 和弦符号
   * @returns {?{def:Object, guitar:Array}} 解析失败返回 null
   */
  function getChord(symbol){
    var key=cleanChordText(symbol);
    if(!key)return null;
    if(repoCache.has(key))return repoCache.get(key);
    var def=parseChord(key);
    var entry=def?{def:def,guitar:guitarPositionsFor(def.rootPc,def.quality.id,def.bassPc)}:null;
    repoCache.set(key,entry);
    return entry;
  }

  /* ───────────────────────── 音频引擎（Web Audio 合成） ─────────────────────────
     MVP 用振荡器合成，零音频文件、天然离线、低延迟。
     接口化设计：将来可用同接口换成真实采样音色。 */
  var AudioEngine={
    _ctx:null,_master:null,
    /** 懒初始化 AudioContext（必须由用户手势触发的调用链进入）。 */
    _ensure:function(){
      if(typeof window==='undefined')return null;
      var AC=window.AudioContext||window.webkitAudioContext;
      if(!AC)return null;
      if(!this._ctx){
        this._ctx=new AC();
        /* 压限器兜底，多音齐奏不削波 */
        this._master=this._ctx.createDynamicsCompressor();
        this._master.threshold.value=-16;
        this._master.connect(this._ctx.destination);
      }
      if(this._ctx.state==='suspended'){try{this._ctx.resume();}catch(e){}}
      return this._ctx;
    },
    _midiFreq:function(m){return 440*Math.pow(2,(m-69)/12);},
    /** 单音合成：双振荡器 + 低通 + 指数衰减包络。timbre: 'piano'|'guitar' */
    _voice:function(midi,when,timbre){
      var ctx=this._ctx,freq=this._midiFreq(midi);
      var isG=timbre==='guitar';
      var dur=isG?GUITAR_NOTE_SECONDS:PIANO_NOTE_SECONDS;
      var lp=ctx.createBiquadFilter();
      lp.type='lowpass';
      lp.frequency.value=isG?2300:3800;
      lp.Q.value=0.6;
      var gain=ctx.createGain();
      gain.gain.setValueAtTime(0.0001,when);
      gain.gain.linearRampToValueAtTime(isG?0.30:0.26,when+0.006);
      gain.gain.exponentialRampToValueAtTime(0.0008,when+dur);
      var o1=ctx.createOscillator();
      o1.type=isG?'sawtooth':'triangle';
      o1.frequency.value=freq;
      var o2=ctx.createOscillator();
      o2.type=isG?'triangle':'sine';
      o2.frequency.value=freq*(isG?1:2);
      o2.detune.value=isG?4:2;
      var g2=ctx.createGain();
      g2.gain.value=isG?0.5:0.35;
      o1.connect(lp);o2.connect(g2);g2.connect(lp);
      lp.connect(gain);gain.connect(this._master);
      o1.start(when);o2.start(when);
      o1.stop(when+dur+0.05);o2.stop(when+dur+0.05);
    },
    /**
     * 钢琴式播放：组成音同时触发。
     * @param {number[]} midis MIDI 音高列表
     * @returns {boolean} 环境不支持 Web Audio 时返回 false
     */
    playChord:function(midis){
      var ctx=this._ensure();
      if(!ctx||!midis||!midis.length)return false;
      var t=ctx.currentTime+0.02;
      for(var i=0;i<midis.length;i++)this._voice(midis[i],t,'piano');
      return true;
    },
    /**
     * 吉他扫弦：各弦按 STRUM_STAGGER_MS 间隔依次触发。
     * @param {number[]} midis 低音弦->高音弦的 MIDI 列表
     * @returns {number[]} 各音相对触发延时（ms），供 UI 同步动画；不支持时返回 []
     */
    strumGuitar:function(midis){
      var ctx=this._ensure();
      if(!ctx||!midis||!midis.length)return [];
      var t=ctx.currentTime+0.02,delays=[];
      for(var i=0;i<midis.length;i++){
        this._voice(midis[i],t+i*STRUM_STAGGER_MS/1000,'guitar');
        delays.push(i*STRUM_STAGGER_MS);
      }
      return delays;
    }
  };

  /* 对外 API（DOM 相关的 open/close 在下方 DOM 段里再挂上） */
  var API={
    version:VERSION,
    parseChord:parseChord,
    getChord:getChord,
    guitarPositionsFor:guitarPositionsFor,
    cleanChordText:cleanChordText,
    createStore:createStore,
    audio:AudioEngine,
    qualities:QUALITIES,
    open:function(){},
    close:function(){}
  };

  /* ═════════════════ 以下为 DOM/UI 段，Node 单测环境自动跳过 ═════════════════ */
  if(typeof window!=='undefined'&&typeof document!=='undefined'&&typeof customElements!=='undefined'){

    /* ── 主题工具：宿主 CSS 变量 -> 引擎内部 --ce-* 变量 ──
       宿主的主题变量定义在 #music-library 上（不在 :root），
       而面板挂在 body 下，无法靠继承拿到，因此在打开时把
       计算值复制到组件宿主元素上；读不到时按明暗回退。 */
    function isDarkTheme(){
      var attr=document.documentElement.getAttribute('data-resolved-theme');
      if(attr==='dark')return true;
      if(attr==='light')return false;
      return !!(window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches);
    }
    /* [引擎变量名, 宿主候选变量, 回退键] */
    var THEME_VAR_MAP=[
      ['--ce-bg',['--surface','--bg2'],'bg'],
      ['--ce-bg2',['--surface-secondary','--bg3'],'bg2'],
      ['--ce-bg3',['--surface-hover'],'bg3'],
      ['--ce-text',['--text-primary','--text'],'text'],
      ['--ce-text2',['--text-secondary','--text2'],'text2'],
      ['--ce-text3',['--text-muted','--text3'],'text3'],
      ['--ce-border',['--divider','--border'],'border'],
      ['--ce-border-md',['--border-md'],'borderMd'],
      ['--ce-accent',['--accent'],'accent'],
      ['--ce-accent-soft',['--accent-soft','--accent-light'],'accentSoft'],
      ['--ce-third',['--chord-third'],'third'],
      ['--ce-ext',['--chord-tension'],'ext']
    ];
    /**
     * 把宿主主题变量同步到元素（内联 --ce-*），主题切换/打开面板时调用。
     * @param {HTMLElement} host 目标元素（通常是 <chord-explorer>）
     */
    function syncThemeVars(host){
      var src=document.getElementById('music-library')||document.body;
      var cs=src?getComputedStyle(src):null;
      var fb=isDarkTheme()?FALLBACK_DARK:FALLBACK_LIGHT;
      for(var i=0;i<THEME_VAR_MAP.length;i++){
        var row=THEME_VAR_MAP[i],val='';
        for(var j=0;j<row[1].length&&!val;j++){
          if(cs)val=cs.getPropertyValue(row[1][j]).trim();
        }
        host.style.setProperty(row[0],val||fb[row[2]]);
      }
    }
    /** 组件内读取绘图色：优先 --ce-* 变量（含继承），否则按明暗回退。 */
    function paintColors(el){
      var cs=getComputedStyle(el);
      var fb=isDarkTheme()?FALLBACK_DARK:FALLBACK_LIGHT;
      function v(name,fbKey){var x=cs.getPropertyValue(name).trim();return x||fb[fbKey];}
      return {
        bg:v('--ce-bg','bg'),bg2:v('--ce-bg2','bg2'),
        text:v('--ce-text','text'),text2:v('--ce-text2','text2'),text3:v('--ce-text3','text3'),
        border:v('--ce-border','border'),borderMd:v('--ce-border-md','borderMd'),
        root:v('--ce-accent','accent'),third:v('--ce-third','third'),ext:v('--ce-ext','ext'),
        keyWhite:fb.keyWhite,keyWhiteEdge:fb.keyWhiteEdge,keyBlack:fb.keyBlack
      };
    }
    function roleColor(colors,role){
      return role==='root'?colors.root:(role==='third'?colors.third:colors.ext);
    }
    /** Canvas 通用：按容器宽度与 DPR 设定物理尺寸，返回 2D 上下文。 */
    function setupCanvas(canvas,cssW,cssH){
      var dpr=window.devicePixelRatio||1;
      canvas.width=Math.max(1,Math.round(cssW*dpr));
      canvas.height=Math.max(1,Math.round(cssH*dpr));
      canvas.style.width=cssW+'px';
      canvas.style.height=cssH+'px';
      var ctx=canvas.getContext('2d');
      ctx.setTransform(dpr,0,0,dpr,0,0);
      return ctx;
    }
    function roundRect(ctx,x,y,w,h,r){
      var rr=Math.min(r,w/2,h/2);
      ctx.beginPath();
      ctx.moveTo(x+rr,y);
      ctx.arcTo(x+w,y,x+w,y+h,rr);
      ctx.arcTo(x+w,y+h,x,y+h,rr);
      ctx.arcTo(x,y+h,x,y,rr);
      ctx.arcTo(x,y,x+w,y,rr);
      ctx.closePath();
    }
    /** 宿主主题切换（html[data-resolved-theme] 变化）时重绘：组件独立使用时也能跟随主题。 */
    function observeTheme(el,redraw){
      if(typeof MutationObserver==='undefined')return null;
      var mo=new MutationObserver(redraw);
      mo.observe(document.documentElement,{attributes:true,attributeFilter:['data-resolved-theme','data-theme']});
      return mo;
    }

    var WHITE_PCS=[0,2,4,5,7,9,11];

    /* ────────────── <chord-piano>：Canvas 手绘钢琴键盘 ────────────── */
    /**
     * 钢琴键盘组件。用法：
     *   el.definition = ChordEngine.parseChord('G#m')   （或 setAttribute('chord','G#m')）
     *   el.flash(midis) 播放时按下反馈
     * 自动定位到覆盖和弦音的音区（含低音，至少两个完整八度）。
     */
    class ChordPianoEl extends HTMLElement{
      static get observedAttributes(){return ['chord'];}
      constructor(){
        super();
        this._def=null;
        this._pressed={};
        this._shadow=this.attachShadow({mode:'open'});
        this._shadow.innerHTML='<style>:host{display:block}canvas{display:block;width:100%}</style><canvas aria-hidden="true"></canvas>';
        this._canvas=this._shadow.querySelector('canvas');
        this._onResize=this._draw.bind(this);
      }
      connectedCallback(){
        if(typeof ResizeObserver!=='undefined'){
          this._ro=new ResizeObserver(this._onResize);
          this._ro.observe(this);
        }else{
          window.addEventListener('resize',this._onResize);
        }
        this._mo=observeTheme(this,this._onResize);
        this._draw();
      }
      disconnectedCallback(){
        if(this._ro){this._ro.disconnect();this._ro=null;}
        if(this._mo){this._mo.disconnect();this._mo=null;}
        window.removeEventListener('resize',this._onResize);
      }
      attributeChangedCallback(name,ov,nv){
        if(name==='chord')this.definition=parseChord(nv);
      }
      set definition(def){this._def=def;this._draw();}
      get definition(){return this._def;}
      /** 播放反馈：这批琴键短暂点亮。@param {number[]} midis */
      flash(midis){
        var self=this;
        for(var i=0;i<midis.length;i++)this._pressed[midis[i]]=1;
        this._draw();
        setTimeout(function(){self._pressed={};self._draw();},FLASH_MS);
      }
      /** 键盘音区窗口：整八度对齐，覆盖所有和弦音，至少两个八度。 */
      _window(){
        var midis=this._def?this._def.pianoMidis:[60,64,67];
        var lo=Math.min.apply(null,midis),hi=Math.max.apply(null,midis);
        var start=Math.floor(lo/12)*12;
        var end=Math.ceil((hi+1)/12)*12-1;
        while(end-start<23)end+=12;
        return {start:start,end:end};
      }
      _draw(){
        if(!this.isConnected)return;
        var w=this.clientWidth;
        if(w<40)return;
        var def=this._def,win=this._window();
        var colors=paintColors(this);
        /* 音名标注：pc -> {name,role} */
        var pcInfo={};
        if(def){
          for(var n=def.notes.length-1;n>=0;n--)pcInfo[def.notes[n].pc]={name:def.notes[n].name,role:def.notes[n].role};
          if(def.bassNote&&!pcInfo[def.bassNote.pc])pcInfo[def.bassNote.pc]={name:def.bassNote.name,role:'root'};
        }
        var inChord={};
        if(def)for(var q=0;q<def.pianoMidis.length;q++)inChord[def.pianoMidis[q]]=1;
        var whites=[];
        for(var m=win.start;m<=win.end;m++){
          if(WHITE_PCS.indexOf(m%12)>=0)whites.push(m);
        }
        var keyW=w/whites.length;
        var h=Math.max(96,Math.min(190,keyW*6.2));
        var ctx=setupCanvas(this._canvas,w,h);
        ctx.clearRect(0,0,w,h);
        /* 白键 */
        var xOf={};
        for(var i=0;i<whites.length;i++){
          var mw=whites[i],x=i*keyW;
          xOf[mw]=x;
          ctx.fillStyle=colors.keyWhite;
          roundRect(ctx,x+0.75,0,keyW-1.5,h,3);
          ctx.fill();
          ctx.strokeStyle=colors.keyWhiteEdge;
          ctx.lineWidth=1;
          ctx.stroke();
          if(inChord[mw]){
            var info=pcInfo[mw%12]||{};
            var c=roleColor(colors,this._pressed[mw]?'root':info.role||'ext');
            ctx.globalAlpha=this._pressed[mw]?0.34:0.16;
            ctx.fillStyle=roleColor(colors,info.role||'ext');
            roundRect(ctx,x+0.75,0,keyW-1.5,h,3);
            ctx.fill();
            ctx.globalAlpha=1;
            /* 键底音名药丸 */
            var r=Math.min(keyW*0.36,12);
            ctx.fillStyle=roleColor(colors,info.role||'ext');
            ctx.beginPath();
            ctx.arc(x+keyW/2,h-r-7,r,0,Math.PI*2);
            ctx.fill();
            ctx.fillStyle='#FFFFFF';
            ctx.font='600 '+Math.max(8,Math.min(11,r))+'px system-ui,sans-serif';
            ctx.textAlign='center';ctx.textBaseline='middle';
            ctx.fillText((pcInfo[mw%12]||{}).name||'',x+keyW/2,h-r-6.5);
          }
        }
        /* 黑键 */
        var bw=keyW*0.62,bh=h*0.62;
        for(var mb=win.start;mb<=win.end;mb++){
          if(WHITE_PCS.indexOf(mb%12)>=0)continue;
          var prevWhite=mb-1;
          if(xOf[prevWhite]===undefined)continue;
          var bx=xOf[prevWhite]+keyW-bw/2;
          ctx.fillStyle=colors.keyBlack;
          roundRect(ctx,bx,0,bw,bh,2.5);
          ctx.fill();
          if(inChord[mb]){
            var infoB=pcInfo[mb%12]||{};
            ctx.globalAlpha=this._pressed[mb]?0.55:0.35;
            ctx.fillStyle=roleColor(colors,infoB.role||'ext');
            roundRect(ctx,bx,0,bw,bh,2.5);
            ctx.fill();
            ctx.globalAlpha=1;
            var rb=Math.min(bw*0.44,10);
            ctx.fillStyle=roleColor(colors,infoB.role||'ext');
            ctx.beginPath();
            ctx.arc(bx+bw/2,bh-rb-5,rb,0,Math.PI*2);
            ctx.fill();
            ctx.fillStyle='#FFFFFF';
            ctx.font='600 '+Math.max(7,Math.min(10,rb))+'px system-ui,sans-serif';
            ctx.textAlign='center';ctx.textBaseline='middle';
            ctx.fillText(infoB.name||'',bx+bw/2,bh-rb-4.5);
          }
        }
      }
    }
    if(!customElements.get('chord-piano'))customElements.define('chord-piano',ChordPianoEl);

    /* ────────────── <chord-guitar-diagram>：Canvas 手绘吉他指法图 ────────────── */
    /**
     * 吉他指法图组件。用法：
     *   el.setPosition(position)  （position 来自 getChord(...).guitar[i]）
     *   el.flashStrings(delays)   扫弦时逐弦点亮
     * 支持：按弦圆点(内含指法编号)、闷音 x、空弦 o、横按整条、根音标记、起始品位号。
     */
    class ChordGuitarEl extends HTMLElement{
      constructor(){
        super();
        this._pos=null;
        this._lit={};
        this._shadow=this.attachShadow({mode:'open'});
        this._shadow.innerHTML='<style>:host{display:block}canvas{display:block;width:100%}</style><canvas aria-hidden="true"></canvas>';
        this._canvas=this._shadow.querySelector('canvas');
        this._onResize=this._draw.bind(this);
      }
      connectedCallback(){
        if(typeof ResizeObserver!=='undefined'){
          this._ro=new ResizeObserver(this._onResize);
          this._ro.observe(this);
        }else{
          window.addEventListener('resize',this._onResize);
        }
        this._mo=observeTheme(this,this._onResize);
        this._draw();
      }
      disconnectedCallback(){
        if(this._ro){this._ro.disconnect();this._ro=null;}
        if(this._mo){this._mo.disconnect();this._mo=null;}
        window.removeEventListener('resize',this._onResize);
      }
      /** @param {Object} pos guitarPositionsFor 产出的把位对象 */
      setPosition(pos){this._pos=pos;this._draw();}
      /** 扫弦反馈：delays[i] 为第 i 根发声弦的延时（ms）。 */
      flashStrings(delays){
        var self=this,order=[];
        if(!this._pos)return;
        for(var i=0;i<6;i++)if(this._pos.frets[i]>=0)order.push(i);
        for(var k=0;k<order.length;k++){
          (function(stringIdx,delay){
            setTimeout(function(){
              self._lit[stringIdx]=1;self._draw();
              setTimeout(function(){delete self._lit[stringIdx];self._draw();},FLASH_MS);
            },delay);
          })(order[k],delays[k]||0);
        }
      }
      _draw(){
        if(!this.isConnected||!this._pos)return;
        var w=this.clientWidth;
        if(w<40)return;
        var pos=this._pos,colors=paintColors(this);
        var base=pos.baseFret;
        var maxRel=0;
        for(var i=0;i<6;i++)if(pos.frets[i]>0)maxRel=Math.max(maxRel,pos.frets[i]-base+1);
        var nFrets=Math.max(4,maxRel);
        /* 起始品位号需要的左侧留白：两位数品号（10 品以上）更宽，避免被画布裁切 */
        var padL=base>1?(base>=10?36:26):14,padR=10,padT=26,padB=12;
        var gridW=w-padL-padR;
        var fretH=Math.min(34,Math.max(22,gridW/4));
        var h=padT+fretH*nFrets+padB;
        var ctx=setupCanvas(this._canvas,w,h);
        ctx.clearRect(0,0,w,h);
        var sx=function(s){return padL+gridW*s/5;};
        var fy=function(f){return padT+fretH*f;};
        /* 品丝与弦 */
        ctx.strokeStyle=colors.border;
        ctx.lineWidth=1;
        for(var f=1;f<=nFrets;f++){
          ctx.beginPath();ctx.moveTo(sx(0),fy(f));ctx.lineTo(sx(5),fy(f));ctx.stroke();
        }
        for(var s=0;s<6;s++){
          ctx.strokeStyle=this._lit[s]?colors.root:colors.borderMd;
          ctx.lineWidth=this._lit[s]?2:1;
          ctx.beginPath();ctx.moveTo(sx(s),fy(0));ctx.lineTo(sx(s),fy(nFrets));ctx.stroke();
        }
        /* 琴枕（1 把位）或起始品位号 */
        if(base<=1){
          ctx.strokeStyle=colors.text;
          ctx.lineWidth=3;
          ctx.beginPath();ctx.moveTo(sx(0)-1,fy(0));ctx.lineTo(sx(5)+1,fy(0));ctx.stroke();
        }else{
          ctx.strokeStyle=colors.text2;
          ctx.lineWidth=1.5;
          ctx.beginPath();ctx.moveTo(sx(0),fy(0));ctx.lineTo(sx(5),fy(0));ctx.stroke();
          ctx.fillStyle=colors.text2;
          ctx.font='600 11px system-ui,sans-serif';
          ctx.textAlign='right';ctx.textBaseline='middle';
          ctx.fillText(base+'品',padL-7,fy(0)+fretH/2);
        }
        /* 横按 */
        if(pos.barre){
          var bf=pos.barre.fret-base;
          if(bf>=0&&bf<nFrets){
            var by=fy(bf)+fretH/2;
            ctx.fillStyle=colors.text;
            ctx.globalAlpha=0.9;
            roundRect(ctx,sx(pos.barre.from)-7,by-6.5,sx(pos.barre.to)-sx(pos.barre.from)+14,13,6.5);
            ctx.fill();
            ctx.globalAlpha=1;
          }
        }
        /* 按弦点 / 空弦 / 闷音 */
        var dotR=Math.min(fretH*0.34,gridW/5*0.42);
        for(var st=0;st<6;st++){
          var fr=pos.frets[st];
          var topY=fy(0)-11;
          if(fr<0){
            /* 闷音 x */
            ctx.strokeStyle=colors.text3;
            ctx.lineWidth=1.6;
            ctx.beginPath();
            ctx.moveTo(sx(st)-4,topY-4);ctx.lineTo(sx(st)+4,topY+4);
            ctx.moveTo(sx(st)+4,topY-4);ctx.lineTo(sx(st)-4,topY+4);
            ctx.stroke();
            continue;
          }
          var isRoot=((GUITAR_STRING_PC[st]+fr)%12)===pos.rootPc;
          if(fr===0){
            /* 空弦 o；根音空弦用强调色 */
            ctx.strokeStyle=isRoot?colors.root:colors.text2;
            ctx.lineWidth=isRoot?2:1.6;
            ctx.beginPath();ctx.arc(sx(st),topY,4.5,0,Math.PI*2);ctx.stroke();
            continue;
          }
          var relF=fr-base;
          if(relF<0||relF>=nFrets)continue;
          var cy=fy(relF)+fretH/2;
          /* 横按覆盖到的音若与横按同品且无更高指编号，仅靠横按条表达，不再叠点 */
          var onBarre=pos.barre&&pos.barre.fret===fr&&st>=pos.barre.from&&st<=pos.barre.to&&pos.fingers[st]<=1;
          if(onBarre&&!isRoot)continue;
          ctx.fillStyle=isRoot?colors.root:colors.text;
          ctx.beginPath();ctx.arc(sx(st),cy,dotR,0,Math.PI*2);ctx.fill();
          if(this._lit[st]){
            ctx.strokeStyle=colors.root;
            ctx.lineWidth=2;
            ctx.beginPath();ctx.arc(sx(st),cy,dotR+2.5,0,Math.PI*2);ctx.stroke();
          }
          if(pos.fingers[st]>0){
            /* 指法数字与圆点填充色反色：根音点(强调色)配白字；
               普通点填充为 text 色，深色模式下是浅色，数字用 bg 色才可读 */
            ctx.fillStyle=isRoot?'#FFFFFF':colors.bg;
            ctx.font='600 '+Math.max(8,dotR)+'px system-ui,sans-serif';
            ctx.textAlign='center';ctx.textBaseline='middle';
            ctx.fillText(String(pos.fingers[st]),sx(st),cy+0.5);
          }
        }
      }
    }
    if(!customElements.get('chord-guitar-diagram'))customElements.define('chord-guitar-diagram',ChordGuitarEl);

    /* ────────────── <chord-explorer>：底部弹出主面板 ────────────── */
    var EXPLORER_CSS=
      ':host{position:fixed;inset:0;z-index:2147482000;display:block;pointer-events:none;'+
        'font-family:Inter,"Noto Sans SC",-apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",system-ui,sans-serif}'+
      '.backdrop{position:absolute;inset:0;background:rgba(18,13,9,.42);opacity:0;transition:opacity .22s ease;pointer-events:none}'+
      '.sheet{position:absolute;left:50%;bottom:0;transform:translate(-50%,103%);width:min(720px,100%);'+
        'max-height:min(86dvh,860px);box-sizing:border-box;overflow-y:auto;overscroll-behavior:contain;'+
        'background:var(--ce-bg);color:var(--ce-text);border:1px solid var(--ce-border-md);border-bottom:none;'+
        'border-radius:18px 18px 0 0;box-shadow:0 -18px 60px rgba(0,0,0,.22);'+
        'padding:10px 20px calc(22px + env(safe-area-inset-bottom,0px));'+
        'transition:transform .24s cubic-bezier(.32,.72,.28,1);pointer-events:none}'+
      ':host(.open) .backdrop{opacity:1;pointer-events:auto}'+
      ':host(.open) .sheet{transform:translate(-50%,0);pointer-events:auto}'+
      '.grab{width:38px;height:4px;border-radius:2px;background:var(--ce-border-md);margin:2px auto 12px}'+
      '.head{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;padding-right:38px}'+
      '.name{font-size:30px;font-weight:700;line-height:1.1}'+
      '.qual{font-size:13px;color:var(--ce-text2)}'+
      '.close{position:absolute;top:14px;right:14px;width:30px;height:30px;border-radius:50%;'+
        'border:1px solid var(--ce-border);background:var(--ce-bg2);color:var(--ce-text2);'+
        'font-size:15px;line-height:1;cursor:pointer;display:flex;align-items:center;justify-content:center}'+
      '.close:hover{background:var(--ce-bg3)}'+
      '.tones{display:flex;gap:8px;flex-wrap:wrap;margin:14px 0 4px}'+
      '.tone{display:flex;flex-direction:column;align-items:center;gap:2px;min-width:44px;padding:7px 10px;'+
        'border-radius:10px;border:1px solid var(--ce-border);background:var(--ce-bg2)}'+
      '.tone b{font-size:16px;font-weight:700}'+
      '.tone i{font-style:normal;font-size:10.5px;color:var(--ce-text3)}'+
      '.tone.root b{color:var(--ce-accent)}.tone.third b{color:var(--ce-third)}.tone.ext b{color:var(--ce-ext)}'+
      '.bassnote{font-size:12px;color:var(--ce-text2);margin:6px 0 0}'+
      '.sec{margin-top:20px}'+
      '.sec-h{display:flex;align-items:center;gap:10px;margin-bottom:10px}'+
      '.sec-t{font-size:12px;font-weight:600;letter-spacing:.08em;color:var(--ce-text3)}'+
      '.play{width:30px;height:30px;border-radius:50%;border:1px solid var(--ce-border-md);cursor:pointer;'+
        'background:var(--ce-accent-soft);color:var(--ce-accent);display:flex;align-items:center;justify-content:center;'+
        'transition:transform .12s ease}'+
      '.play:active{transform:scale(.9)}'+
      '.play svg{width:12px;height:12px;fill:currentColor}'+
      '.piano-card,.gcard{border:1px solid var(--ce-border);border-radius:14px;background:var(--ce-bg2);padding:12px}'+
      '.gwrap{display:flex;gap:12px;overflow-x:auto;padding-bottom:4px;-webkit-overflow-scrolling:touch}'+
      '.gcard{flex:0 0 150px;display:flex;flex-direction:column;gap:6px}'+
      '.gmeta{display:flex;align-items:center;justify-content:space-between;gap:6px}'+
      '.glabel{font-size:11.5px;color:var(--ce-text2);font-weight:600}'+
      '.gempty{font-size:12.5px;color:var(--ce-text3);padding:6px 2px}'+
      '@media (max-width:480px){.name{font-size:26px}.gcard{flex-basis:138px}}';
    var PLAY_SVG='<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 1.6c0-.5.55-.8.98-.55l7.02 4.4c.4.25.4.85 0 1.1l-7.02 4.4a.65.65 0 0 1-.98-.55z"/></svg>';

    /**
     * 和弦浏览器主组件（Bottom Sheet）。
     * 对外：el.open('G#m') / el.close() / setAttribute('chord','G#m')；
     * 打开/关闭时派发 'chord-open' / 'chord-close' CustomEvent（detail 为符号）。
     * 内部用极简 Store 管理当前 ChordDefinition，子组件订阅式刷新。
     */
    class ChordExplorerEl extends HTMLElement{
      static get observedAttributes(){return ['chord'];}
      constructor(){
        super();
        var self=this;
        this._store=createStore({entry:null,visible:false});
        this._shadow=this.attachShadow({mode:'open'});
        this._shadow.innerHTML=
          '<style>'+EXPLORER_CSS+'</style>'+
          '<div class="backdrop" part="backdrop"></div>'+
          '<div class="sheet" role="dialog" aria-modal="true" aria-label="和弦浏览器">'+
            '<div class="grab"></div>'+
            '<button class="close" aria-label="关闭">✕</button>'+
            '<div class="head"><span class="name"></span><span class="qual"></span></div>'+
            '<div class="tones"></div>'+
            '<div class="bassnote" hidden></div>'+
            '<div class="sec"><div class="sec-h"><span class="sec-t">钢琴</span>'+
              '<button class="play piano-play" aria-label="钢琴试听">'+PLAY_SVG+'</button></div>'+
              '<div class="piano-card"><chord-piano></chord-piano></div></div>'+
            '<div class="sec"><div class="sec-h"><span class="sec-t">吉他把位</span></div>'+
              '<div class="gwrap"></div><div class="gempty" hidden>该和弦性质的吉他把位暂未收录，可参考上方钢琴组成音。</div></div>'+
          '</div>';
        this._els={
          backdrop:this._shadow.querySelector('.backdrop'),
          sheet:this._shadow.querySelector('.sheet'),
          name:this._shadow.querySelector('.name'),
          qual:this._shadow.querySelector('.qual'),
          tones:this._shadow.querySelector('.tones'),
          bass:this._shadow.querySelector('.bassnote'),
          piano:this._shadow.querySelector('chord-piano'),
          pianoPlay:this._shadow.querySelector('.piano-play'),
          gwrap:this._shadow.querySelector('.gwrap'),
          gempty:this._shadow.querySelector('.gempty'),
          close:this._shadow.querySelector('.close')
        };
        this._els.backdrop.addEventListener('click',function(){self.close();});
        this._els.close.addEventListener('click',function(){self.close();});
        this._onKey=function(e){if(e.key==='Escape')self.close();};
        this._els.pianoPlay.addEventListener('click',function(){
          var st=self._store.getState();
          if(!st.entry)return;
          if(AudioEngine.playChord(st.entry.def.pianoMidis))self._els.piano.flash(st.entry.def.pianoMidis);
        });
        this._unsub=this._store.subscribe(this._render.bind(this));
        /* 宿主主题切换时同步变量并重绘 */
        if(typeof MutationObserver!=='undefined'){
          this._themeMo=new MutationObserver(function(){
            syncThemeVars(self);
            if(self._store.getState().visible)self._render(self._store.getState());
          });
          this._themeMo.observe(document.documentElement,{attributes:true,attributeFilter:['data-resolved-theme','data-theme']});
        }
      }
      attributeChangedCallback(name,ov,nv){
        if(name==='chord'&&nv)this.open(nv);
      }
      /**
       * 打开面板展示某和弦。
       * @param {string} symbol 和弦符号（可以带排版占位字符，内部会清洗）
       * @returns {boolean} 解析失败返回 false 且不打开
       */
      open(symbol){
        var entry=getChord(symbol);
        if(!entry)return false;
        syncThemeVars(this);
        this._store.setState({entry:entry,visible:true});
        document.addEventListener('keydown',this._onKey);
        this.dispatchEvent(new CustomEvent('chord-open',{detail:entry.def.symbol}));
        return true;
      }
      /** 关闭面板。 */
      close(){
        if(!this._store.getState().visible)return;
        this._store.setState({visible:false});
        document.removeEventListener('keydown',this._onKey);
        this.dispatchEvent(new CustomEvent('chord-close',{detail:null}));
      }
      _render(state){
        var els=this._els,self=this;
        this.classList.toggle('open',!!state.visible);
        if(!state.entry)return;
        var def=state.entry.def,positions=state.entry.guitar;
        els.name.textContent=def.root+def.quality.id+(def.bass?'/'+def.bass:'');
        els.qual.textContent=def.quality.zh+' · '+def.quality.name;
        /* 组成音 */
        els.tones.innerHTML='';
        for(var i=0;i<def.notes.length;i++){
          var n=def.notes[i];
          var chip=document.createElement('span');
          chip.className='tone '+n.role;
          chip.innerHTML='<b></b><i></i>';
          chip.querySelector('b').textContent=n.name;
          chip.querySelector('i').textContent=n.degree==='R'?'根音':n.degree;
          els.tones.appendChild(chip);
        }
        if(def.bassNote){
          els.bass.hidden=false;
          els.bass.textContent='斜杠和弦：低音 '+def.bassNote.name+' 由左手 / 贝斯演奏，右手按上方组成音。';
        }else{
          els.bass.hidden=true;
        }
        /* 钢琴 */
        els.piano.definition=def;
        /* 吉他把位 */
        els.gwrap.innerHTML='';
        els.gempty.hidden=positions.length>0;
        for(var p=0;p<positions.length;p++){
          (function(pos){
            var card=document.createElement('div');
            card.className='gcard';
            var diagram=document.createElement('chord-guitar-diagram');
            var meta=document.createElement('div');
            meta.className='gmeta';
            var label=document.createElement('span');
            label.className='glabel';
            var labelParts=[pos.label,pos.baseFret>1?pos.baseFret+'品':''].filter(Boolean);
            label.textContent=labelParts.join(' · ')||'开放把位';
            var btn=document.createElement('button');
            btn.className='play';
            btn.setAttribute('aria-label','吉他试听 '+pos.label);
            btn.innerHTML=PLAY_SVG;
            btn.addEventListener('click',function(){
              var delays=AudioEngine.strumGuitar(pos.midis);
              if(delays.length)diagram.flashStrings(delays);
            });
            meta.appendChild(label);
            meta.appendChild(btn);
            card.appendChild(diagram);
            card.appendChild(meta);
            els.gwrap.appendChild(card);
            diagram.setPosition(pos);
          })(positions[p]);
        }
      }
    }
    if(!customElements.get('chord-explorer'))customElements.define('chord-explorer',ChordExplorerEl);

    /* ────────────── 宿主歌词页集成 ──────────────
       约束（见阶段 7）：不改动 .p-chord 的创建/渲染逻辑；
       在稳定祖先上用事件委托（切调重渲染后监听依然有效）；
       读取节点当前 textContent（已移调文本），保证与用户所见一致。 */
    var explorerInstance=null;
    /** 懒创建全局唯一 <chord-explorer> 实例。 */
    function ensureExplorer(){
      if(explorerInstance&&explorerInstance.isConnected)return explorerInstance;
      explorerInstance=document.createElement('chord-explorer');
      (document.body||document.documentElement).appendChild(explorerInstance);
      return explorerInstance;
    }
    API.open=function(symbol){return ensureExplorer().open(symbol);};
    API.close=function(){if(explorerInstance)explorerInstance.close();};

    function setupHostIntegration(){
      if(window.__CECP_CHORD_ENGINE_WIRED__)return;
      window.__CECP_CHORD_ENGINE_WIRED__=true;
      /* 可点击视觉反馈：不改变布局尺寸 */
      var style=document.createElement('style');
      style.id='cecp-chord-engine-style';
      style.textContent=
        '.p-chord:not(.empty){cursor:pointer;-webkit-tap-highlight-color:transparent;transition:opacity .12s ease}'+
        '.p-chord:not(.empty):hover{opacity:.72}'+
        '.p-chord:not(.empty):active{opacity:.5}';
      (document.head||document.documentElement).appendChild(style);
      /* 事件委托挂在 document 上（#music-library 在两个宿主中都存在，
         但挂 document 同样稳定且不依赖挂载时序），命中后按当前文本打开。 */
      document.addEventListener('click',function(e){
        var target=e.target;
        if(!target||!target.closest)return;
        var el=target.closest('.p-chord');
        if(!el||el.classList.contains('empty'))return;
        /* 用户正在选择文本时不打断 */
        var sel=window.getSelection&&window.getSelection();
        if(sel&&String(sel).length)return;
        /* 一格内可能塞了多个和弦（CECP-CHORD-STYLE 把它们各自包成一个
           .chord-chip 彩色徽章）：点在具体某个 chip 上就只取该 chip 自己的
           文本，否则永远读到整个 .p-chord 拼接文本，只能解析出第一个和弦。 */
        var chip=target.closest('.chord-chip');
        var text=cleanChordText((chip&&el.contains(chip))?chip.textContent:el.textContent);
        if(!text)return;
        var entry=getChord(text);
        if(!entry)return; /* 非和弦文本静默忽略 */
        ensureExplorer().open(text);
      });
    }
    if(document.readyState==='loading'){
      document.addEventListener('DOMContentLoaded',setupHostIntegration);
    }else{
      setupHostIntegration();
    }
  }

  return API;
})();
if(typeof window!=='undefined'){window.ChordEngine=ChordEngine;}
/* ═══════════ CECP-CHORD-ENGINE v1 END ═══════════ */
/* ═══════════ CECP-SCORE-PAGES v1 BEGIN ═══════════
   共享模块：多页原图谱归一化 + 长歌 A4 多页分页 + 页眉/页码/翻页条助手。
   权威版本 = shared/score-pages.js；宿主：musiclib.js / youth-engine.js（两处逐字节同步）。
   向后兼容：
     - scoreImg 支持 string | string[] | Array<{url|src|href|path}>
     - 显式换页：行对象上 "pageBreak": true（从此行起换入新页；忽略全曲首行）
     - 自动分页兜底：无显式换页但单页缩放低于可读阈值时按行均衡分页，优先在段落边界断开
   注意：本块内禁止出现反斜杠逃逸错误，逻辑纯函数化，无框架依赖。 */
function scorePageNormalizeImages(song, resolveFn) {
  if (!song) return [];
  var raw = song.scoreImg;
  if (raw == null) raw = song.scoreIMG;
  if (raw == null) raw = song.scoreIMGs;
  if (raw == null) raw = song.scoreImages;
  if (raw == null) raw = song.score;
  var list = Array.isArray(raw) ? raw : (raw ? [raw] : []);
  var looksLikeImagePath = function (value) {
    var v = String(value || '').trim();
    if (!v) return false;
    if (/^(https?:|data:image\/|blob:)/i.test(v)) return true;
    if (/\.(png|jpe?g|webp|gif|avif|svg)(\?.*)?$/i.test(v)) return true;
    if (/^\.{0,2}\//.test(v) && /(score|sheet|image|img|upload|resource|resouces)/i.test(v)) return true;
    return false;
  };
  var out = [];
  for (var i = 0; i < list.length; i++) {
    var item = list[i];
    var src = '';
    if (typeof item === 'string') src = item;
    else if (item && typeof item === 'object') src = item.url || item.src || item.href || item.path || '';
    src = String(src || '').trim();
    if (!src || !looksLikeImagePath(src)) continue;
    out.push(typeof resolveFn === 'function' ? resolveFn(src) : src);
  }
  return out;
}

function scorePageCreditLines(song) {
  song = song || {};
  var lyricist = String(song.lyricist || '').trim();
  var composer = String(song.composer || '').trim();
  if (lyricist && lyricist === composer) return ['词曲：' + lyricist];
  return [lyricist ? ('作词：' + lyricist) : '', composer ? ('作曲：' + composer) : ''].filter(Boolean);
}

function scorePageWrapLines(ctx, text, width) {
  var lines = [], line = '', str = String(text || '');
  for (var i = 0; i < str.length; i++) {
    var ch = str.charAt(i);
    if (ch === '\n' || (ctx && ctx.measureText(line + ch).width > width)) {
      if (line) lines.push(line);
      line = (ch === '\n') ? '' : ch;
    } else {
      line += ch;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function scorePageComputeHeaderMetrics(song, titleFallback, isOriginalImage, measureCtx, opts) {
  song = song || {};
  opts = opts || {};
  var pageIndex = Math.max(0, opts.pageIndex | 0);
  var totalPages = Math.max(1, opts.totalPages | 0);
  var compact = !isOriginalImage && totalPages > 1 && pageIndex > 0;
  var pageLabel = totalPages > 1 ? ((pageIndex + 1) + ' / ' + totalPages) : '';
  if (compact) {
    return {
      compact: true,
      title: String(song.title || titleFallback || ''),
      center: [],
      authors: [],
      sideGap: 0,
      lastCenterY: 48,
      metadataY: 48,
      headerHeight: 96,
      footerHeight: 112,
      pageLabel: pageLabel
    };
  }
  var ctx = measureCtx;
  if (!ctx && typeof document !== 'undefined') {
    if (!scorePageComputeHeaderMetrics._ctx) {
      var c = document.createElement('canvas');
      scorePageComputeHeaderMetrics._ctx = c.getContext('2d');
    }
    ctx = scorePageComputeHeaderMetrics._ctx;
  }
  var center = [], centerY = 60;
  var headingRows = isOriginalImage ? [] : [
    [song.title || titleFallback || '', '700 58px "Noto Serif SC","Songti SC",serif', 70, 'title'],
    [song.titleEn, '500 30px "Noto Sans SC",sans-serif', 40, 'en'],
    [song.artist, '500 27px "Noto Sans SC","PingFang SC",sans-serif', 38, 'artist'],
    [song.sub, '400 24px "Noto Sans SC","PingFang SC",sans-serif', 32, 'sub']
  ];
  for (var r = 0; r < headingRows.length; r++) {
    var row = headingRows[r], text = row[0], font = row[1], height = row[2], kind = row[3];
    if (!text) continue;
    if (ctx) ctx.font = font;
    var lines = ctx ? scorePageWrapLines(ctx, text, 2000 - 240) : [String(text)];
    for (var li = 0; li < lines.length; li++) {
      center.push({ text: lines[li], font: font, y: centerY, kind: kind });
      centerY += height;
    }
  }
  if (ctx) ctx.font = '500 24px "Noto Sans SC","PingFang SC",sans-serif';
  var rawCredits = scorePageCreditLines(song), authors = [];
  for (var ci = 0; ci < rawCredits.length; ci++) {
    var clines = ctx ? scorePageWrapLines(ctx, rawCredits[ci], 650) : [rawCredits[ci]];
    for (var cj = 0; cj < clines.length; cj++) authors.push(clines[cj]);
  }
  var sideGap = 36, lastCenterY = center.length ? center[center.length - 1].y : 60;
  var leftRows = song.bpm ? 2 : 1, sideRows = Math.max(leftRows, authors.length, 1);
  var metadataY = Math.max(66, lastCenterY - (sideRows - 1) * sideGap);
  var sideBottomY = metadataY + (sideRows - 1) * sideGap;
  var headerHeight = isOriginalImage ? 40 : Math.max(lastCenterY, sideBottomY) + 48;
  return {
    compact: false,
    title: String(song.title || titleFallback || ''),
    center: center,
    authors: authors,
    sideGap: sideGap,
    lastCenterY: lastCenterY,
    metadataY: metadataY,
    headerHeight: headerHeight,
    footerHeight: 112,
    pageLabel: pageLabel
  };
}

/* 按显式 pageBreak + 自动高度兜底拆分行列表。
   items[i] = { height, secStart?, secHeadH?, secGap?, pageBreak? }
   返回数组：每页为一组原始索引 [i0, i1, ...]。 */
function scorePagePartitionLines(items, opts) {
  opts = opts || {};
  var n = Array.isArray(items) ? items.length : 0;
  if (!n) return [];
  var page1AvailH = Math.max(1, Number(opts.page1AvailH) || 2400);
  var contAvailH = Math.max(1, Number(opts.contAvailH) || page1AvailH);
  var forceAuto = !!opts.auto;
  var explicitGroups = [];
  var cur = [];
  for (var i = 0; i < n; i++) {
    if (i > 0 && items[i] && items[i].pageBreak) {
      if (cur.length) explicitGroups.push(cur);
      cur = [i];
    } else {
      cur.push(i);
    }
  }
  if (cur.length) explicitGroups.push(cur);

  function measureSliceH(indices, startIdx, endIdx) {
    var sum = 0;
    for (var k = startIdx; k < endIdx; k++) {
      var it = items[indices[k]] || {};
      var h = Math.max(0, Number(it.height) || 0);
      if (k === startIdx) {
        sum += h;
        if (it.secHeadH && !it.secHeadIncluded) sum += Number(it.secHeadH) || 0;
      } else {
        sum += h + (it.secGap ? (Number(it.secGap) || 0) : 0);
      }
    }
    return sum;
  }

  function splitGroupAuto(group, firstAvailH) {
    var totalH = measureSliceH(group, 0, group.length);
    if (totalH <= firstAvailH || group.length <= 1) return [group.slice()];
    // 计算最少需要几页
    var remH = Math.max(0, totalH - firstAvailH);
    var estPages = 1 + Math.ceil(remH / contAvailH);
    var pages = [];
    var pos = 0;
    while (pos < group.length) {
      var pIdx = pages.length;
      var avail = (pIdx === 0) ? firstAvailH : contAvailH;
      var pagesLeft = Math.max(1, estPages - pIdx);
      if (pagesLeft <= 1 && measureSliceH(group, pos, group.length) <= avail) {
        pages.push(group.slice(pos));
        break;
      }
      var restH = measureSliceH(group, pos, group.length);
      var target = Math.min(avail, restH / pagesLeft);
      var bestCut = pos + 1;
      var maxCut = pos + 1;
      var hSoFar = 0;
      for (var j = pos; j < group.length; j++) {
        hSoFar = measureSliceH(group, pos, j + 1);
        if (j === pos || hSoFar <= avail) maxCut = j + 1;
        else break;
      }
      if (maxCut >= group.length) {
        pages.push(group.slice(pos));
        break;
      }
      // 优先选接近 target 的段落开头断页，避免劈开副歌/主歌
      var secCut = -1, secDist = Infinity;
      var nearCut = maxCut, nearDist = Infinity;
      for (var c = pos + 1; c <= maxCut; c++) {
        var ch = measureSliceH(group, pos, c);
        var dist = Math.abs(ch - target);
        if (dist < nearDist) { nearDist = dist; nearCut = c; }
        if (items[group[c]] && items[group[c]].secStart && ch >= Math.min(target * 0.62, avail * 0.55)) {
          if (dist < secDist) { secDist = dist; secCut = c; }
        }
      }
      bestCut = (secCut > pos) ? secCut : nearCut;
      if (bestCut >= group.length) bestCut = maxCut;
      // 防止只留最后 1 行成为孤行（若合回当前页放得下则合并，否则前移 1 行）
      if (group.length - bestCut === 1 && bestCut - pos >= 3) {
        if (measureSliceH(group, pos, group.length) <= avail) bestCut = group.length;
        else bestCut = bestCut - 1;
      }
      pages.push(group.slice(pos, bestCut));
      pos = bestCut;
    }
    return pages;
  }

  var result = [];
  for (var g = 0; g < explicitGroups.length; g++) {
    var grp = explicitGroups[g];
    var isFirstPage = result.length === 0;
    var avail = isFirstPage ? page1AvailH : contAvailH;
    if (forceAuto || measureSliceH(grp, 0, grp.length) > avail) {
      var sub = splitGroupAuto(grp, avail);
      for (var s = 0; s < sub.length; s++) result.push(sub[s]);
    } else {
      result.push(grp);
    }
  }
  return result;
}

function scorePageRenderHeadFoot(pageEl, hdr, opts) {
  opts = opts || {};
  var prefix = opts.prefix || 'sw-page';
  var pScale = opts.pScale || 1;
  var sidePad = opts.sidePad != null ? opts.sidePad : 64;
  var scoreLeft = opts.scoreLeft != null ? opts.scoreLeft : sidePad;
  var scoreRight = opts.scoreRight != null ? opts.scoreRight : sidePad;
  var keyText = opts.keyText || '';
  var bpm = opts.bpm;
  var headEl = pageEl.querySelector('.' + prefix + '-head');
  if (headEl) {
    headEl.innerHTML = '';
    headEl.style.height = hdr.headerHeight + 'px';
    headEl.style.transform = 'scale(' + pScale + ')';
    if (hdr.compact) {
      var cTitle = document.createElement('div');
      cTitle.className = prefix + '-head-left ' + prefix + '-head-cont-title';
      cTitle.textContent = hdr.title || '';
      cTitle.style.left = scoreLeft.toFixed(1) + 'px';
      cTitle.style.top = hdr.metadataY + 'px';
      cTitle.style.fontSize = '28px';
      cTitle.style.fontWeight = '700';
      cTitle.style.fontFamily = '"Noto Serif SC","Songti SC",serif';
      headEl.appendChild(cTitle);
      var cRight = document.createElement('div');
      cRight.className = prefix + '-head-right ' + prefix + '-head-page-num';
      cRight.textContent = [keyText, hdr.pageLabel].filter(Boolean).join('   ·   ');
      cRight.style.right = scoreRight.toFixed(1) + 'px';
      cRight.style.top = hdr.metadataY + 'px';
      headEl.appendChild(cRight);
    } else {
      for (var hi = 0; hi < hdr.center.length; hi++) {
        var hline = hdr.center[hi];
        var hDiv = document.createElement('div');
        hDiv.className = prefix + '-head-line is-' + hline.kind;
        hDiv.textContent = hline.text;
        hDiv.style.top = hline.y + 'px';
        headEl.appendChild(hDiv);
      }
      var keyEl = document.createElement('div');
      keyEl.className = prefix + '-head-left ' + prefix + '-head-key';
      keyEl.textContent = keyText;
      keyEl.style.left = scoreLeft.toFixed(1) + 'px';
      keyEl.style.top = hdr.metadataY + 'px';
      headEl.appendChild(keyEl);
      if (bpm) {
        var bpmEl = document.createElement('div');
        bpmEl.className = prefix + '-head-left ' + prefix + '-head-bpm';
        bpmEl.textContent = '♩ = ' + bpm;
        bpmEl.style.left = scoreLeft.toFixed(1) + 'px';
        bpmEl.style.top = (hdr.metadataY + hdr.sideGap) + 'px';
        headEl.appendChild(bpmEl);
      }
      for (var ai = 0; ai < hdr.authors.length; ai++) {
        var rEl = document.createElement('div');
        rEl.className = prefix + '-head-right';
        rEl.textContent = hdr.authors[ai];
        rEl.style.right = scoreRight.toFixed(1) + 'px';
        rEl.style.top = (hdr.metadataY + ai * hdr.sideGap) + 'px';
        headEl.appendChild(rEl);
      }
    }
  }
  var footEl = pageEl.querySelector('.' + prefix + '-foot');
  if (footEl) {
    footEl.style.transform = 'scale(' + pScale + ')';
    var pn = footEl.querySelector('.' + prefix + '-foot-pagenum');
    if (hdr.pageLabel) {
      if (!pn) {
        pn = document.createElement('div');
        pn.className = prefix + '-foot-pagenum';
        pn.style.cssText = 'position:absolute;right:64px;top:51px;transform:translateY(-50%);font-size:24px;font-weight:500;line-height:1;color:#51483f;white-space:nowrap;';
        footEl.appendChild(pn);
      }
      pn.textContent = hdr.pageLabel;
      pn.style.right = sidePad + 'px';
    } else if (pn) {
      pn.remove();
    }
  }
}

function scorePageBuildNavBar(totalPages, callbacks) {
  callbacks = callbacks || {};
  var bar = document.createElement('div');
  bar.className = 'sw-page-bar';
  var modeBtn = document.createElement('button');
  modeBtn.type = 'button';
  modeBtn.className = 'sw-page-bar-btn sw-page-mode-btn';
  var prevBtn = document.createElement('button');
  prevBtn.type = 'button';
  prevBtn.className = 'sw-page-bar-btn sw-page-prev-btn';
  prevBtn.textContent = '‹';
  prevBtn.setAttribute('aria-label', '上一页');
  var countEl = document.createElement('span');
  countEl.className = 'sw-page-bar-count';
  var nextBtn = document.createElement('button');
  nextBtn.type = 'button';
  nextBtn.className = 'sw-page-bar-btn sw-page-next-btn';
  nextBtn.textContent = '›';
  nextBtn.setAttribute('aria-label', '下一页');
  var curIdx = 0;
  var mode = callbacks.initialMode === 'flip' ? 'flip' : 'scroll';
  function sync() {
    modeBtn.textContent = mode === 'flip' ? '翻页视图' : '连排视图';
    modeBtn.setAttribute('aria-pressed', String(mode === 'flip'));
    countEl.textContent = (curIdx + 1) + ' / ' + totalPages;
    prevBtn.disabled = curIdx <= 0;
    nextBtn.disabled = curIdx >= totalPages - 1;
  }
  modeBtn.addEventListener('click', function () {
    mode = (mode === 'flip') ? 'scroll' : 'flip';
    if (callbacks.onMode) callbacks.onMode(mode, curIdx);
    sync();
  });
  prevBtn.addEventListener('click', function () {
    if (curIdx <= 0) return;
    curIdx--;
    if (callbacks.onPage) callbacks.onPage(curIdx, mode);
    sync();
  });
  nextBtn.addEventListener('click', function () {
    if (curIdx >= totalPages - 1) return;
    curIdx++;
    if (callbacks.onPage) callbacks.onPage(curIdx, mode);
    sync();
  });
  bar.appendChild(modeBtn);
  var nav = document.createElement('div');
  nav.className = 'sw-page-bar-nav';
  nav.appendChild(prevBtn);
  nav.appendChild(countEl);
  nav.appendChild(nextBtn);
  bar.appendChild(nav);
  if (callbacks.onExportCurrent) {
    var expBtn = document.createElement('button');
    expBtn.type = 'button';
    expBtn.className = 'sw-page-bar-btn sw-page-export-btn';
    expBtn.textContent = '导出本页';
    expBtn.addEventListener('click', function () { callbacks.onExportCurrent(curIdx); });
    bar.appendChild(expBtn);
  }
  bar._setState = function (idx, nextMode) {
    curIdx = Math.max(0, Math.min(totalPages - 1, idx | 0));
    if (nextMode === 'flip' || nextMode === 'scroll') mode = nextMode;
    sync();
  };
  bar._getState = function () { return { index: curIdx, mode: mode }; };
  sync();
  return bar;
}
/* ═══════════ CECP-SCORE-PAGES v1 END ═══════════ */
/* ═══════════ CECP-SCORE-ZOOM v2 BEGIN ═══════════
   原生相册级全屏查看器: 3 槽位水平轮播 + 临界阻尼弹簧 + 惯性回弹 + 鼠标滚轮/触控板 + 原位展开收起。
   两种内容共用一套物理手势:
     ① 移调谱/五线谱(.sw-lb-zoomable): 点谱 -> 克隆谱 DOM 放大(矢量文字与 SVG 随时重栅格化保持清晰);
        谱内点和弦照弹指法图(CECP-CHORD-ENGINE 挂 document 委托)。
     ② 原图图片: 宿主调 window.CecpZoom.openImage(list, idx, origin) 打开; 支持多页横向顺滑翻页。
   本块在以下文件中逐字节相同(权威版本 = shared/score-zoom.js): musiclib/musiclib.js / youth-engine.js
   修改流程: 先改 shared/score-zoom.js, 再同步两处, diff 校验一致。
   公开 API 保持兼容: window.CecpZoom = { openImage: openImage, close: close }。 */
(function(){
  if(typeof document==='undefined'||window.__cecpScoreZoom)return;
  window.__cecpScoreZoom=true;

  var GAP=24;
  var SPRING_K=680;
  var SPRING_C=52.1;

  var overlay=null,bgEl=null,stageEl=null,trackEl=null;
  var topbarEl=null,countEl=null,zoomOutBtn=null,zoomResetBtn=null,zoomInBtn=null,closeBtn=null;
  var prevBtn=null,nextBtn=null,hintEl=null;

  var mode='node',imgList=[],nodeList=[],originList=[],curIdx=0,total=0;
  var lastClose=0,lastCloseWasTouch=false;
  var s=1,tx=0,ty=0,minS=1,maxS=4,trackX=0,bgAlpha=0;
  var vw=1,vh=1,closing=false,uiHidden=false;

  // 3 槽位轮播对象（prev / cur / next），切页仅旋转引用而不重造已解码 DOM
  var slides=[],slotMap={prev:null,cur:null,next:null};

  // 统一 rAF 动画状态：'spring' | 'coast'
  var anim=null,rafId=0,pendingShift=0;
  var vs=0,vx=0,vy=0,vt=0,vbg=0;

  // 指针手势与速度追踪状态（Touch 使用原生 TouchEvent，鼠/笔使用 PointerEvent）
  var pts={},ptOrder=[],hist=[];
  var gestureMode='',pan=null,pinch=null,downInfo=null;
  var dragged=false,hadMultiTouch=false,pendingSwipeSign=0;
  var touchActive=false,ignoreMouseUntil=0;
  var lastTapTime=0,lastTapX=0,lastTapY=0,singleTapTimer=0;
  var wheelSwipeAccum=0,wheelSwipeTimer=0,wheelLockUntil=0;

  function notifyHost(open){
    if(window.parent&&window.parent!==window){
      try{window.parent.postMessage({type:'cecp-pm-score-zoom',open:!!open},'*');}catch(_){}
    }
  }
  function reducedMotion(){
    try{return !!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches);}catch(_){return false;}
  }
  function isCoarse(){
    try{return !!(window.matchMedia&&window.matchMedia('(pointer: coarse)').matches);}catch(_){return 'ontouchstart' in window;}
  }
  function injectCss(){
    if(document.getElementById('cecp-scorezoom-css'))return;
    var st=document.createElement('style');st.id='cecp-scorezoom-css';
    st.textContent=[
      '#cecp-scorezoom{position:fixed;inset:0;z-index:2147481000;display:none;overflow:hidden;background:transparent;touch-action:none;-webkit-user-select:none;user-select:none;}',
      '#cecp-scorezoom.open{display:block;}',
      '#cecp-scorezoom .czoom-bg{position:absolute;inset:0;background:rgba(9,12,18,0.96);opacity:0;pointer-events:none;will-change:opacity;}',
      '#cecp-scorezoom .czoom-stage{position:absolute;inset:0;overflow:hidden;touch-action:none;}',
      '#cecp-scorezoom .czoom-track{position:absolute;inset:0;}',
      '#cecp-scorezoom .czoom-track.is-animating{will-change:transform;}',
      '#cecp-scorezoom .czoom-slide{position:absolute;inset:0;overflow:hidden;display:none;}',
      '#cecp-scorezoom .czoom-slide.is-animating{will-change:transform;}',
      '#cecp-scorezoom .czoom-content{position:absolute;top:0;left:0;transform-origin:0 0;width:max-content;box-sizing:border-box;padding:0;cursor:grab;}',
      '#cecp-scorezoom .czoom-content.is-dragging{cursor:grabbing;}',
      '#cecp-scorezoom .czoom-content.is-animating{will-change:transform;}',
      '#cecp-scorezoom .czoom-content.czoom-img{padding:0;}',
      '#cecp-scorezoom .czoom-content.czoom-img img{display:block;max-width:none;-webkit-user-drag:none;user-drag:none;-webkit-touch-callout:none;box-shadow:0 16px 48px rgba(0,0,0,.44);border-radius:4px;}',
      '#cecp-scorezoom .czoom-content.czoom-paper{padding:0;}',
      '#cecp-scorezoom .czoom-content.czoom-paper .sw-page,#cecp-scorezoom .czoom-content.czoom-paper .ml-staff-page{margin:0 !important;box-shadow:0 18px 54px rgba(0,0,0,.46) !important;}',
      '#cecp-scorezoom .czoom-topbar{position:absolute;top:calc(10px + var(--ml-safe-top,env(safe-area-inset-top,0px)));left:12px;right:12px;z-index:4;display:flex;align-items:center;justify-content:space-between;gap:8px;pointer-events:none;transition:opacity .2s ease,transform .2s ease;}',
      '#cecp-scorezoom.czoom-ui-hidden .czoom-topbar,#cecp-scorezoom.is-closing .czoom-topbar{opacity:0;transform:translateY(-8px);}',
      '#cecp-scorezoom .czoom-count{pointer-events:auto;min-width:52px;padding:6px 12px;border-radius:999px;background:rgba(16,20,28,.64);border:1px solid rgba(255,255,255,.12);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);color:rgba(255,255,255,.92);font-size:13px;font-weight:600;letter-spacing:.5px;text-align:center;font-family:"Noto Sans SC",ui-sans-serif,sans-serif;visibility:hidden;}',
      '#cecp-scorezoom .czoom-actions{pointer-events:auto;display:flex;align-items:center;gap:2px;padding:4px;border-radius:999px;background:rgba(16,20,28,.64);border:1px solid rgba(255,255,255,.12);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);}',
      '#cecp-scorezoom.czoom-ui-hidden .czoom-count,#cecp-scorezoom.czoom-ui-hidden .czoom-actions,#cecp-scorezoom.is-closing .czoom-count,#cecp-scorezoom.is-closing .czoom-actions{pointer-events:none;}',
      '#cecp-scorezoom .czoom-btn{height:32px;min-width:32px;padding:0 8px;border:none;border-radius:999px;background:transparent;color:#fff;font-size:16px;line-height:1;font-family:"Noto Sans SC",ui-sans-serif,sans-serif;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;transition:background .15s,opacity .15s,transform .1s;-webkit-tap-highlight-color:transparent;}',
      '#cecp-scorezoom .czoom-btn:hover:not(:disabled){background:rgba(255,255,255,.14);}',
      '#cecp-scorezoom .czoom-btn:active:not(:disabled){background:rgba(255,255,255,.24);transform:scale(.94);}',
      '#cecp-scorezoom .czoom-btn:disabled{opacity:.3;cursor:default;}',
      '#cecp-scorezoom .czoom-zoom-reset{min-width:52px;font-size:12px;font-variant-numeric:tabular-nums;color:rgba(255,255,255,.88);}',
      '#cecp-scorezoom .czoom-close{margin-left:2px;background:rgba(255,255,255,.1);font-size:14px;}',
      '#cecp-scorezoom .czoom-nav{position:absolute;top:50%;transform:translateY(-50%);width:42px;height:60px;border:1px solid rgba(255,255,255,.1);border-radius:14px;background:rgba(16,20,28,.48);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);color:#fff;font-size:28px;line-height:1;cursor:pointer;z-index:4;display:none;align-items:center;justify-content:center;transition:opacity .2s,background .15s,transform .12s;-webkit-tap-highlight-color:transparent;}',
      '#cecp-scorezoom .czoom-nav:hover:not(:disabled){background:rgba(16,20,28,.78);}',
      '#cecp-scorezoom .czoom-nav:active:not(:disabled){transform:translateY(-50%) scale(.95);}',
      '#cecp-scorezoom .czoom-nav:disabled{opacity:.22;cursor:default;}',
      '#cecp-scorezoom .czoom-prev{left:12px;}#cecp-scorezoom .czoom-next{right:12px;}',
      '#cecp-scorezoom .czoom-hint{position:absolute;left:16px;right:16px;bottom:calc(12px + var(--ml-safe-bottom,env(safe-area-inset-bottom,0px)));text-align:center;font-size:12px;letter-spacing:.6px;color:rgba(255,255,255,.54);font-family:"Noto Sans SC",ui-sans-serif,sans-serif;pointer-events:none;z-index:4;transition:opacity .2s ease;}',
      '#cecp-scorezoom.czoom-ui-hidden .czoom-nav,#cecp-scorezoom.is-closing .czoom-nav{opacity:0;pointer-events:none;}',
      '#cecp-scorezoom.czoom-ui-hidden .czoom-hint,#cecp-scorezoom.is-closing .czoom-hint{opacity:0;}',
      '@media(max-width:640px){#cecp-scorezoom .czoom-nav{width:34px;height:48px;font-size:24px;}#cecp-scorezoom .czoom-prev{left:6px;}#cecp-scorezoom .czoom-next{right:6px;}#cecp-scorezoom .czoom-zoom-out,#cecp-scorezoom .czoom-zoom-in{display:none;}}',
      '.sw-lb-zoomable{cursor:zoom-in;}'
    ].join('');
    (document.head||document.documentElement).appendChild(st);
  }
  function embedViewport(){
    var css=getComputedStyle(document.documentElement);
    var top=parseFloat(css.getPropertyValue('--cecp-embed-visible-top'));
    var height=parseFloat(css.getPropertyValue('--cecp-embed-visible-height'));
    return isFinite(top)&&isFinite(height)&&height>0?{top:Math.max(0,top),height:height}:null;
  }
  function placeOverlay(){
    if(!overlay)return;
    var box=embedViewport();
    if(box){overlay.style.inset='auto 0 auto 0';overlay.style.top=box.top+'px';overlay.style.height=box.height+'px';}
    else{overlay.style.inset='0';overlay.style.top='';overlay.style.height='';}
    vw=(overlay&&overlay.clientWidth)||window.innerWidth||1;
    vh=(overlay&&overlay.clientHeight)||window.innerHeight||1;
  }
  function isOpen(){return !!(overlay&&overlay.classList.contains('open')&&!closing);}
  function ensure(){
    if(overlay)return;
    injectCss();
    overlay=document.createElement('div');
    overlay.id='cecp-scorezoom';
    overlay.setAttribute('role','dialog');
    overlay.setAttribute('aria-modal','true');
    overlay.innerHTML=
      '<div class="czoom-bg"></div>'+
      '<div class="czoom-stage"><div class="czoom-track"></div></div>'+
      '<div class="czoom-topbar">'+
        '<div class="czoom-count"></div>'+
        '<div class="czoom-actions">'+
          '<button class="czoom-btn czoom-zoom-out" type="button" aria-label="缩小">−</button>'+
          '<button class="czoom-btn czoom-zoom-reset" type="button" aria-label="重置缩放">100%</button>'+
          '<button class="czoom-btn czoom-zoom-in" type="button" aria-label="放大">+</button>'+
          '<button class="czoom-btn czoom-close" type="button" aria-label="关闭">✕</button>'+
        '</div>'+
      '</div>'+
      '<button class="czoom-nav czoom-prev" type="button" aria-label="上一页">‹</button>'+
      '<button class="czoom-nav czoom-next" type="button" aria-label="下一页">›</button>'+
      '<div class="czoom-hint"></div>';

    bgEl=overlay.querySelector('.czoom-bg');
    stageEl=overlay.querySelector('.czoom-stage');
    trackEl=overlay.querySelector('.czoom-track');
    topbarEl=overlay.querySelector('.czoom-topbar');
    countEl=overlay.querySelector('.czoom-count');
    zoomOutBtn=overlay.querySelector('.czoom-zoom-out');
    zoomResetBtn=overlay.querySelector('.czoom-zoom-reset');
    zoomInBtn=overlay.querySelector('.czoom-zoom-in');
    closeBtn=overlay.querySelector('.czoom-close');
    prevBtn=overlay.querySelector('.czoom-prev');
    nextBtn=overlay.querySelector('.czoom-next');
    hintEl=overlay.querySelector('.czoom-hint');

    for(var i=0;i<3;i++){
      var slEl=document.createElement('div');
      slEl.className='czoom-slide';
      var ctEl=document.createElement('div');
      ctEl.className='czoom-content';
      slEl.appendChild(ctEl);
      trackEl.appendChild(slEl);
      slides.push({el:slEl,content:ctEl,index:-1,slot:i-1,natW:1,natH:1,fitS:1,fitTx:0,fitTy:0,ready:false});
    }
    slotMap={prev:slides[0],cur:slides[1],next:slides[2]};

    prevBtn.addEventListener('click',function(e){e.stopPropagation();nav(-1);});
    nextBtn.addEventListener('click',function(e){e.stopPropagation();nav(1);});
    zoomOutBtn.addEventListener('click',function(e){e.stopPropagation();stepZoom(1/1.45);});
    zoomInBtn.addEventListener('click',function(e){e.stopPropagation();stepZoom(1.45);});
    zoomResetBtn.addEventListener('click',function(e){e.stopPropagation();resetZoom();});
    closeBtn.addEventListener('click',function(e){e.stopPropagation();close();});
    bind();
  }

  function applySlideTransform(sl,scale,x,y){
    if(!sl||!sl.content)return;
    sl.content.style.transform='translate3d('+x+'px,'+y+'px,0) scale('+scale+')';
  }
  function applyActive(){
    applySlideTransform(slotMap.cur,s,tx,ty);
    trackEl.style.transform='translate3d('+trackX+'px,0,0)';
    bgEl.style.opacity=String(Math.max(0,Math.min(1,bgAlpha)));
    updateZoomUi();
  }
  function setAnimatingFlag(on){
    var method=on?'add':'remove';
    trackEl.classList[method]('is-animating');
    if(slotMap.cur){
      slotMap.cur.el.classList[method]('is-animating');
      slotMap.cur.content.classList[method]('is-animating');
    }
  }
  function positionSlots(){
    var step=vw+GAP;
    slotMap.prev.slot=-1;
    slotMap.cur.slot=0;
    slotMap.next.slot=1;
    slotMap.prev.el.style.transform='translate3d('+(-step)+'px,0,0)';
    slotMap.cur.el.style.transform='translate3d(0px,0,0)';
    slotMap.next.el.style.transform='translate3d('+step+'px,0,0)';
    slotMap.prev.el.style.display=slotMap.prev.index>=0?'block':'none';
    slotMap.cur.el.style.display=slotMap.cur.index>=0?'block':'none';
    slotMap.next.el.style.display=slotMap.next.index>=0?'block':'none';
  }
  function computeFit(sl){
    if(!sl||!sl.content||sl.index<0)return;
    var ct=sl.content;
    ct.style.transform='none';
    var img=sl.content.querySelector('img');
    if(mode==='image'&&img){
      if(img.naturalWidth>0&&img.naturalHeight>0){
        img.style.width=img.naturalWidth+'px';
        img.style.height=img.naturalHeight+'px';
        sl.natW=img.naturalWidth;
        sl.natH=img.naturalHeight;
        sl.ready=true;
      }else{
        sl.ready=false;
        var oEl=originList[sl.index];
        var ow=(oEl&&(oEl.naturalWidth||oEl.clientWidth))||600;
        var oh=(oEl&&(oEl.naturalHeight||oEl.clientHeight))||848;
        sl.natW=ow>1?ow:600;
        sl.natH=oh>1?oh:848;
        img.style.width=sl.natW+'px';
        img.style.height=sl.natH+'px';
      }
    }else{
      sl.natW=ct.offsetWidth||ct.scrollWidth||1;
      sl.natH=ct.offsetHeight||ct.scrollHeight||1;
      sl.ready=sl.natW>1&&sl.natH>1;
    }
    var padX=vw<640?12:56;
    var padY=vw<640?88:104;
    var f=Math.min((vw-padX)/sl.natW,(vh-padY)/sl.natH);
    if(!(f>0)||!isFinite(f))f=1;
    sl.fitS=f;
    sl.fitTx=(vw-sl.natW*f)/2;
    sl.fitTy=(vh-sl.natH*f)/2;
    if(sl!==slotMap.cur){
      applySlideTransform(sl,sl.fitS,sl.fitTx,sl.fitTy);
    }
  }
  function updateNavUi(){
    var multi=total>1;
    prevBtn.style.display=multi?'flex':'none';
    nextBtn.style.display=multi?'flex':'none';
    prevBtn.disabled=curIdx<=0;
    nextBtn.disabled=curIdx>=total-1;
    countEl.style.visibility=total>0?'visible':'hidden';
    if(total>0)countEl.textContent=(curIdx+1)+' / '+total;
    if(hintEl){
      if(isCoarse()){
        hintEl.textContent=(multi?'左右滑动翻页 · ':'')+'双指/双击缩放 · 下滑关闭';
      }else{
        hintEl.textContent=(multi?'左右箭头/拖动翻页 · ':'')+'滚轮/双击缩放 · 点空白或 Esc 退出';
      }
    }
  }
  function updateZoomUi(){
    if(!slotMap.cur)return;
    var base=slotMap.cur.fitS||1;
    var pct=Math.max(10,Math.round((s/base)*100));
    if(zoomResetBtn)zoomResetBtn.textContent=pct+'%';
    if(zoomOutBtn)zoomOutBtn.disabled=s<=minS*1.01;
    if(zoomInBtn)zoomInBtn.disabled=s>=maxS*0.99;
  }
  function syncActiveLimits(){
    var sl=slotMap.cur;
    minS=sl?sl.fitS:1;
    maxS=Math.max(minS*5,4);
  }
  function clampCoords(sl,scale,x,y){
    if(!sl)return {x:x,y:y};
    var w=sl.natW*scale,h=sl.natH*scale;
    var cx=(w<=vw)?(vw-w)/2:Math.min(0,Math.max(vw-w,x));
    var cy=(h<=vh)?(vh-h)/2:Math.min(0,Math.max(vh-h,y));
    return {x:cx,y:cy};
  }
  function clampPan(){
    var c=clampCoords(slotMap.cur,s,tx,ty);
    tx=c.x;ty=c.y;
  }
  function rubberBand(excess,dim){
    var c=0.55;
    return (excess*c*dim)/(dim+c*Math.abs(excess));
  }
  function populateSlide(sl,idx){
    sl.ready=false;
    sl.content.innerHTML='';
    if(idx<0||idx>=total){
      sl.index=-1;
      sl.el.style.display='none';
      return;
    }
    sl.index=idx;
    sl.el.style.display='block';
    if(mode==='image'){
      sl.content.className='czoom-content czoom-img';
      var img=document.createElement('img');
      img.alt='原图 '+(idx+1);
      img.draggable=false;
      sl.content.appendChild(img);
      var onLoaded=function(){
        if(sl.index!==idx)return;
        computeFit(sl);
        if(sl===slotMap.cur&&!closing&&!pan&&!pinch&&!touchActive&&!ptOrder.length){
          stopAnim();
          syncActiveLimits();
          s=sl.fitS;tx=sl.fitTx;ty=sl.fitTy;bgAlpha=1;
          applyActive();
        }
      };
      img.onload=onLoaded;
      img.src=imgList[idx];
      computeFit(sl);
      return;
    }
    var srcNode=nodeList[idx];
    if(!srcNode){sl.index=-1;sl.el.style.display='none';return;}
    if(srcNode.classList&&(srcNode.classList.contains('sw-page')||srcNode.classList.contains('ml-staff-page'))){
      sl.content.className='czoom-content czoom-paper';
      sl.content.innerHTML=srcNode.outerHTML;
      var innerPage=sl.content.querySelector('.sw-page,.ml-staff-page');
      if(innerPage){
        innerPage.hidden=false;
        innerPage.removeAttribute('hidden');
        innerPage.classList.remove('is-fitting');
        innerPage.style.margin='0';
      }
    }else{
      sl.content.className=('czoom-content '+srcNode.className).replace(/\bsw-lb-zoomable\b/g,'').replace(/\bsw-lb\b/g,'').replace(/\s+/g,' ').trim();
      sl.content.innerHTML=srcNode.innerHTML;
    }
    var zls=sl.content.querySelectorAll('.sw-lb-zoomable');
    for(var zi=0;zi<zls.length;zi++)zls[zi].classList.remove('sw-lb-zoomable');
    var inks=sl.content.querySelectorAll('.cecp-ink-layer');
    for(var ii=0;ii<inks.length;ii++)inks[ii].parentNode.removeChild(inks[ii]);
    computeFit(sl);
  }
  function preloadNeighbors(){
    if(mode!=='image')return;
    [curIdx-2,curIdx+2].forEach(function(idx){
      if(idx>=0&&idx<total&&imgList[idx]){var im=new Image();im.src=imgList[idx];}
    });
  }
  function rebuildSlides(){
    populateSlide(slotMap.prev,curIdx-1);
    populateSlide(slotMap.cur,curIdx);
    populateSlide(slotMap.next,curIdx+1);
    positionSlots();
    syncActiveLimits();
    if(slotMap.cur){
      s=slotMap.cur.fitS;tx=slotMap.cur.fitTx;ty=slotMap.cur.fitTy;
    }
    trackX=0;
    applyActive();
    preloadNeighbors();
  }
  function commitSlideShift(dir){
    if(!dir||(curIdx+dir<0)||(curIdx+dir>=total))return;
    curIdx+=dir;
    if(dir>0){
      var recycledPrev=slotMap.prev;
      slotMap.prev=slotMap.cur;
      slotMap.cur=slotMap.next;
      slotMap.next=recycledPrev;
      applySlideTransform(slotMap.prev,slotMap.prev.fitS,slotMap.prev.fitTx,slotMap.prev.fitTy);
      populateSlide(slotMap.next,curIdx+1);
    }else{
      var recycledNext=slotMap.next;
      slotMap.next=slotMap.cur;
      slotMap.cur=slotMap.prev;
      slotMap.prev=recycledNext;
      applySlideTransform(slotMap.next,slotMap.next.fitS,slotMap.next.fitTx,slotMap.next.fitTy);
      populateSlide(slotMap.prev,curIdx-1);
    }
    pendingShift=0;
    trackX=0;
    positionSlots();
    syncActiveLimits();
    s=slotMap.cur.fitS;tx=slotMap.cur.fitTx;ty=slotMap.cur.fitTy;
    uiHidden=false;
    overlay.classList.remove('czoom-ui-hidden');
    applyActive();
    updateNavUi();
    preloadNeighbors();
  }

  function stopAnim(){
    if(rafId){cancelAnimationFrame(rafId);rafId=0;}
    if(pendingShift){
      var ps=pendingShift;pendingShift=0;
      commitSlideShift(ps);
    }
    anim=null;
    vs=0;vx=0;vy=0;vt=0;vbg=0;
    setAnimatingFlag(false);
  }
  function tick(now){
    if(!anim){rafId=0;setAnimatingFlag(false);return;}
    var dt=Math.min(0.032,Math.max(0.004,(now-anim.last)/1000));
    anim.last=now;
    var sl=slotMap.cur;
    if(anim.kind==='coast'){
      var friction=Math.pow(0.92,dt*60);
      tx+=vx*1000*dt;
      ty+=vy*1000*dt;
      vx*=friction;
      vy*=friction;
      var cl=clampCoords(sl,s,tx,ty);
      if(Math.abs(tx-cl.x)>0.5||Math.abs(ty-cl.y)>0.5){
        tx=cl.x+(tx-cl.x)*0.45;
        ty=cl.y+(ty-cl.y)*0.45;
        springTo(s,cl.x,cl.y,0,1,null,{vx:vx*0.5,vy:vy*0.5});
        return;
      }
      applyActive();
      if(Math.hypot(vx,vy)<0.035){
        stopAnim();
        clampPan();
        applyActive();
        return;
      }
      rafId=requestAnimationFrame(tick);
      return;
    }

    // 临界阻尼弹簧 (x, y, scale, trackX, bgAlpha)
    var k=anim.k||SPRING_K,c=anim.c||SPRING_C;
    function stepAxis(val,target,vel){
      var f=-k*(val-target)-c*vel;
      var nv=vel+f*dt;
      return {val:val+nv*dt,vel:nv};
    }
    var rs=stepAxis(s,anim.ts,vs);s=rs.val;vs=rs.vel;
    var rx=stepAxis(tx,anim.tx,vx);tx=rx.val;vx=rx.vel;
    var ry=stepAxis(ty,anim.ty,vy);ty=ry.val;vy=ry.vel;
    var rt=stepAxis(trackX,anim.tt,vt);trackX=rt.val;vt=rt.vel;
    var rb=stepAxis(bgAlpha,anim.tbg,vbg);bgAlpha=rb.val;vbg=rb.vel;
    applyActive();

    var settled=
      Math.abs(s-anim.ts)<0.002&&Math.abs(vs)<0.02&&
      Math.abs(tx-anim.tx)<1.2&&Math.abs(vx)<24&&
      Math.abs(ty-anim.ty)<1.2&&Math.abs(vy)<24&&
      Math.abs(trackX-anim.tt)<1.2&&Math.abs(vt)<24&&
      Math.abs(bgAlpha-anim.tbg)<0.015&&Math.abs(vbg)<0.12;
    if(settled){
      s=anim.ts;tx=anim.tx;ty=anim.ty;trackX=anim.tt;bgAlpha=anim.tbg;
      var done=anim.onDone;
      pendingShift=0;
      anim=null;rafId=0;vs=vx=vy=vt=vbg=0;
      setAnimatingFlag(false);
      applyActive();
      if(done)done();
      return;
    }
    rafId=requestAnimationFrame(tick);
  }
  function springTo(ts,txTarget,tyTarget,ttTarget,tbgTarget,onDone,opts){
    if(rafId){cancelAnimationFrame(rafId);rafId=0;}
    opts=opts||{};
    if(reducedMotion()){
      pendingShift=0;anim=null;vs=vx=vy=vt=vbg=0;
      s=ts;tx=txTarget;ty=tyTarget;trackX=ttTarget;bgAlpha=tbgTarget;
      setAnimatingFlag(false);
      applyActive();
      if(onDone)onDone();
      return;
    }
    if(opts.vx!==undefined)vx=opts.vx;
    if(opts.vy!==undefined)vy=opts.vy;
    if(opts.vt!==undefined)vt=opts.vt;
    if(opts.vs!==undefined)vs=opts.vs;
    anim={
      kind:'spring',
      ts:ts,tx:txTarget,ty:tyTarget,tt:ttTarget,tbg:tbgTarget,
      k:opts.k||SPRING_K,c:opts.c||SPRING_C,
      isWheel:!!opts.isWheel,
      onDone:onDone||null,
      last:performance.now()
    };
    setAnimatingFlag(true);
    rafId=requestAnimationFrame(tick);
  }
  function zoomTo(targetS,cx,cy,instant){
    var sl=slotMap.cur;if(!sl)return;
    var ns=Math.max(minS,Math.min(maxS,targetS));
    var ratio=ns/(s||1);
    var ntx=cx-(cx-tx)*ratio;
    var nty=cy-(cy-ty)*ratio;
    var cl=clampCoords(sl,ns,ntx,nty);
    if(instant){
      stopAnim();
      s=ns;tx=cl.x;ty=cl.y;applyActive();
    }else{
      springTo(ns,cl.x,cl.y,0,1);
    }
  }
  function stepZoom(mult){
    zoomTo(s*mult,vw/2,vh/2,false);
  }
  function resetZoom(){
    var sl=slotMap.cur;if(!sl)return;
    springTo(sl.fitS,sl.fitTx,sl.fitTy,0,1);
  }

  function recordPt(x,y){
    var now=performance.now();
    hist.push({x:x,y:y,t:now});
    while(hist.length>8||(hist.length>1&&now-hist[0].t>90))hist.shift();
  }
  function releaseVelocity(){
    if(hist.length<2)return {vx:0,vy:0};
    var now=performance.now(),last=hist[hist.length-1];
    if(now-last.t>75)return {vx:0,vy:0};
    var first=hist[0];
    var dt=(last.t-first.t)/1000;
    if(dt<=0.004)return {vx:0,vy:0};
    return {vx:(last.x-first.x)/dt,vy:(last.y-first.y)/dt}; // px/s
  }

  function getOriginBox(idx){
    var el=originList[idx];
    if(!el||!el.getBoundingClientRect||!el.isConnected)return null;
    var r=el.getBoundingClientRect();
    if(!(r.width>20&&r.height>20))return null;
    if(r.bottom<0||r.top>window.innerHeight||r.right<0||r.left>window.innerWidth)return null;
    var ovRect=overlay.getBoundingClientRect();
    return {left:r.left-ovRect.left,top:r.top-ovRect.top,width:r.width,height:r.height};
  }
  function playOpenAnim(){
    var sl=slotMap.cur;if(!sl)return;
    var box=sl.ready?getOriginBox(curIdx):null;
    var ratioOk=false;
    if(box){
      var br=box.width/box.height,nr=sl.natW/sl.natH;
      if(Math.abs(br-nr)/(nr||1)<0.28)ratioOk=true;
    }
    if(box&&ratioOk&&!reducedMotion()){
      s=box.width/(sl.natW||1);
      tx=box.left;
      ty=box.top;
      bgAlpha=0;
      applyActive();
      springTo(sl.fitS,sl.fitTx,sl.fitTy,0,1,null,{k:680,c:52.1});
    }else if(!reducedMotion()){
      s=sl.fitS*0.92;
      tx=sl.fitTx+(sl.natW*(sl.fitS-s))/2;
      ty=sl.fitTy+(sl.natH*(sl.fitS-s))/2;
      bgAlpha=0;
      applyActive();
      springTo(sl.fitS,sl.fitTx,sl.fitTy,0,1,null,{k:680,c:52.1});
    }else{
      s=sl.fitS;tx=sl.fitTx;ty=sl.fitTy;bgAlpha=1;
      applyActive();
    }
  }
  function finishClose(){
    if(!overlay)return;
    stopAnim();
    closing=false;
    touchActive=false;
    overlay.style.pointerEvents='';
    overlay.classList.remove('open','is-closing','czoom-ui-hidden');
    document.documentElement.style.overflow='';
    pts={};ptOrder=[];hist=[];pan=pinch=downInfo=null;gestureMode='';pendingSwipeSign=0;
    clearTimeout(singleTapTimer);singleTapTimer=0;
    notifyHost(false);
  }
  function close(dismissOpts){
    if(!overlay||!overlay.classList.contains('open')||closing)return;
    lastClose=Date.now();
    closing=true;
    overlay.style.pointerEvents='none';
    overlay.classList.add('is-closing');
    clearTimeout(singleTapTimer);singleTapTimer=0;
    var sl=slotMap.cur;
    if(dismissOpts&&dismissOpts.dismiss){
      var vOff=dismissOpts.vy||0;
      springTo(s*0.94,tx,ty+48,0,0,finishClose,{vx:dismissOpts.vx||0,vy:vOff,k:680,c:52.1});
      return;
    }
    var box=(sl&&sl.ready)?getOriginBox(curIdx):null;
    var ratioOk=false;
    if(box&&sl){
      var br=box.width/box.height,nr=sl.natW/sl.natH;
      if(Math.abs(br-nr)/(nr||1)<0.28)ratioOk=true;
    }
    if(box&&ratioOk&&!reducedMotion()){
      springTo(box.width/(sl.natW||1),box.left,box.top,0,0,finishClose,{k:680,c:52.1});
    }else if(sl&&!reducedMotion()){
      var ts=sl.fitS*0.92;
      var ttx=sl.fitTx+(sl.natW*(sl.fitS-ts))/2;
      var tty=sl.fitTy+(sl.natH*(sl.fitS-ts))/2;
      springTo(ts,ttx,tty,0,0,finishClose,{k:680,c:52.1});
    }else{
      finishClose();
    }
  }

  function renderNodeInit(){
    rebuildSlides();
    updateNavUi();
    playOpenAnim();
  }
  function open(src){
    ensure();
    if(closing)finishClose();
    var root=(src.closest&&src.closest('#music-library,#ym-root'))||document.body;
    if(overlay.parentNode!==root)root.appendChild(overlay);
    mode='node';imgList=[];nodeList=[];originList=[];curIdx=0;total=0;uiHidden=false;
    var pg=src.closest&&src.closest('.sw-page,.ml-staff-page');
    if(pg){
      var pagesHost=pg.closest&&pg.closest('.sw-pages-host,.ml-staff-surface');
      if(pagesHost){
        var selector=pg.classList.contains('ml-staff-page')?'.ml-staff-page':'.sw-page';
        nodeList=Array.prototype.slice.call(pagesHost.querySelectorAll(selector));
        curIdx=Math.max(0,nodeList.indexOf(pg));
      }else{
        nodeList=[pg];curIdx=0;
      }
      originList=nodeList.slice();
    }else{
      nodeList=[src];curIdx=0;originList=[src];
    }
    total=nodeList.length;
    if(!total)return;
    overlay.classList.remove('is-closing','czoom-ui-hidden');
    placeOverlay();
    overlay.classList.add('open');
    document.documentElement.style.overflow='hidden';
    notifyHost(true);
    renderNodeInit();
  }
  function openImage(list,idx,origins){
    if(closing)finishClose();
    if(lastCloseWasTouch&&(Date.now()-lastClose<360))return;
    var imgs=(list||[]).filter(Boolean);
    if(!imgs.length)return;
    ensure();
    if(overlay.parentNode!==document.body)document.body.appendChild(overlay);
    mode='image';imgList=imgs;nodeList=[];
    curIdx=Math.max(0,Math.min(imgs.length-1,idx||0));
    total=imgs.length;
    uiHidden=false;
    if(Array.isArray(origins)){
      originList=origins.slice();
    }else if(origins&&origins.getBoundingClientRect){
      originList=[];originList[curIdx]=origins;
    }else{
      originList=[];
    }
    overlay.classList.remove('is-closing','czoom-ui-hidden');
    placeOverlay();
    overlay.classList.add('open');
    document.documentElement.style.overflow='hidden';
    notifyHost(true);
    rebuildSlides();
    updateNavUi();
    playOpenAnim();
  }

  function nav(d){
    if(!isOpen()||total<2)return;
    if(pendingShift){
      stopAnim();
    }
    var targetIdx=curIdx+d;
    if(targetIdx<0||targetIdx>=total){
      // 边界轻弹提示到头了
      var nudge=d<0?28:-28;
      trackX=nudge;
      springTo(slotMap.cur.fitS,slotMap.cur.fitTx,slotMap.cur.fitTy,0,1);
      return;
    }
    var destX=-d*(vw+GAP);
    pendingShift=d;
    springTo(slotMap.cur.fitS,slotMap.cur.fitTx,slotMap.cur.fitTy,destX,1,function(){
      commitSlideShift(d);
    });
  }

  function d2(a,b){return Math.hypot(a.x-b.x,a.y-b.y);}
  function mid(a,b){return {x:(a.x+b.x)/2,y:(a.y+b.y)/2};}

  function bind(){
    function isInteractiveControl(t){
      return !!(t&&t.closest&&(t.closest('.czoom-topbar')||t.closest('.czoom-nav')||t.closest('.p-chord:not(.empty)')));
    }
    function beginSingleDrag(x,y,tgt,pType){
      hist=[];recordPt(x,y);
      gestureMode='';dragged=false;hadMultiTouch=false;pendingSwipeSign=0;
      pan={x:x,y:y,tx:tx,ty:ty,trackX:trackX};
      downInfo={x:x,y:y,t:performance.now(),target:tgt,pointerType:pType};
      if(slotMap.cur&&slotMap.cur.content)slotMap.cur.content.classList.add('is-dragging');
    }
    function beginPinch(p1,p2){
      hadMultiTouch=true;
      gestureMode='pinch';
      var m=mid(p1,p2),r=overlay.getBoundingClientRect();
      var mx=m.x-r.left,my=m.y-r.top;
      pinch={
        d:Math.max(4,d2(p1,p2)),
        s:s,
        ax:(mx-tx)/(s||1),
        ay:(my-ty)/(s||1)
      };
    }
    function movePinch(p1,p2){
      var m=mid(p1,p2),r=overlay.getBoundingClientRect();
      var mx=m.x-r.left,my=m.y-r.top;
      var rawS=pinch.s*(d2(p1,p2)/pinch.d);
      var ns=rawS;
      if(rawS<minS)ns=minS-rubberBand(minS-rawS,minS*0.65);
      else if(rawS>maxS)ns=maxS+rubberBand(rawS-maxS,maxS*0.4);
      ns=Math.max(minS*0.45,Math.min(maxS*1.35,ns));
      s=ns;
      tx=mx-pinch.ax*ns;
      ty=my-pinch.ay*ns;
      applyActive();
    }
    function moveSingleDrag(x,y,ev){
      var dx=x-pan.x,dy=y-pan.y;
      recordPt(x,y);
      if(!dragged&&Math.hypot(dx,dy)<=6)return;
      if(!dragged){
        dragged=true;
        clearTimeout(singleTapTimer);singleTapTimer=0;
        var sl=slotMap.cur,atFit=sl?(s<=sl.fitS*1.03):true;
        if(atFit){
          if(total>1&&Math.abs(dx)>Math.abs(dy)*1.15)gestureMode='swipe';
          else if(dy>0&&Math.abs(dy)>Math.abs(dx)*1.25)gestureMode='dismiss';
          else if(total>1&&Math.abs(dx)>=Math.abs(dy))gestureMode='swipe';
          else gestureMode='pan';
        }else{
          gestureMode='pan';
        }
      }
      if(ev&&ev.cancelable)ev.preventDefault();
      var slCur=slotMap.cur;
      if(gestureMode==='swipe'){
        var rawTrack=(pan.trackX||0)+dx;
        if((curIdx===0&&rawTrack>0)||(curIdx>=total-1&&rawTrack<0)){
          trackX=(rawTrack>0?1:-1)*rubberBand(Math.abs(rawTrack),vw*0.55);
        }else{
          trackX=rawTrack;
        }
        applyActive();
      }else if(gestureMode==='dismiss'){
        var pdy=Math.max(0,dy);
        var shrink=Math.max(0.72,1-pdy/(vh*1.8));
        var ds=slCur.fitS*shrink;
        s=ds;
        tx=slCur.fitTx+dx*0.85+(slCur.natW*(slCur.fitS-ds))/2;
        ty=slCur.fitTy+pdy+(slCur.natH*(slCur.fitS-ds))/2;
        bgAlpha=Math.max(0.12,1-pdy/(vh*0.65));
        if(!uiHidden){uiHidden=true;overlay.classList.add('czoom-ui-hidden');}
        applyActive();
      }else if(gestureMode==='pan'){
        var rawTx=pan.tx+dx,rawTy=pan.ty+dy;
        var cl=clampCoords(slCur,s,rawTx,rawTy);
        var exX=rawTx-cl.x,exY=rawTy-cl.y;
        tx=exX?(cl.x+(exX>0?1:-1)*rubberBand(Math.abs(exX),vw*0.35)):rawTx;
        ty=exY?(cl.y+(exY>0?1:-1)*rubberBand(Math.abs(exY),vh*0.35)):rawTy;
        if(total>1&&Math.abs(exX)>16&&Math.abs(dx)>Math.abs(dy)*1.2){
          var overX=exX>0?(exX-16):(exX+16);
          if((curIdx===0&&overX>0)||(curIdx>=total-1&&overX<0)){
            trackX=(overX>0?1:-1)*rubberBand(Math.abs(overX),vw*0.55);
          }else{
            trackX=overX;
          }
          tx=cl.x;
        }else{
          trackX=0;
        }
        applyActive();
      }
    }
    function finishGesture(upX,upY,pType){
      if(slotMap.cur&&slotMap.cur.content)slotMap.cur.content.classList.remove('is-dragging');
      pinch=null;pan=null;
      var sl=slotMap.cur;
      var v=releaseVelocity();

      if(gestureMode==='swipe'&&sl){
        var proj=trackX+v.vx*0.14;
        var dir=0;
        if((proj<-vw*0.28||trackX<-vw*0.24||(v.vx<-350&&trackX<-18))&&curIdx<total-1)dir=1;
        else if((proj>vw*0.28||trackX>vw*0.24||(v.vx>350&&trackX>18))&&curIdx>0)dir=-1;
        if(dir!==0){
          pendingShift=dir;
          springTo(sl.fitS,sl.fitTx,sl.fitTy,-dir*(vw+GAP),1,function(){
            commitSlideShift(dir);
          },{vt:v.vx});
        }else{
          springTo(sl.fitS,sl.fitTx,sl.fitTy,0,1,null,{vt:v.vx});
        }
        gestureMode='';downInfo=null;return;
      }

      if(gestureMode==='dismiss'&&sl){
        var movedY=ty-sl.fitTy;
        if(movedY>Math.min(130,vh*0.2)||(v.vy>450&&movedY>36)){
          lastCloseWasTouch=pType!=='mouse';
          close({dismiss:true,vx:v.vx,vy:v.vy});
        }else{
          uiHidden=false;overlay.classList.remove('czoom-ui-hidden');
          springTo(sl.fitS,sl.fitTx,sl.fitTy,0,1,null,{vx:v.vx,vy:v.vy});
        }
        gestureMode='';downInfo=null;return;
      }

      if((gestureMode==='pan'||hadMultiTouch)&&sl){
        if(Math.abs(trackX)>1){
          var panProj=trackX+v.vx*0.14,pdir=0;
          if((panProj<-vw*0.26||trackX<-vw*0.22||(v.vx<-350&&trackX<-18))&&curIdx<total-1)pdir=1;
          else if((panProj>vw*0.26||trackX>vw*0.22||(v.vx>350&&trackX>18))&&curIdx>0)pdir=-1;
          if(pdir!==0){
            pendingShift=pdir;
            var clEnd=clampCoords(sl,s,tx,ty);
            springTo(s,clEnd.x,clEnd.y,-pdir*(vw+GAP),1,function(){
              commitSlideShift(pdir);
            },{vt:v.vx});
            gestureMode='';downInfo=null;return;
          }
        }
        var clampedS=Math.max(minS,Math.min(maxS,s));
        var clp=clampCoords(sl,clampedS,tx,ty);
        if(Math.abs(clampedS-s)>0.002||Math.abs(tx-clp.x)>0.5||Math.abs(ty-clp.y)>0.5||Math.abs(trackX)>0.5){
          var adjTx=tx,adjTy=ty;
          if(Math.abs(clampedS-s)>0.002){
            var mCx=vw/2,mCy=vh/2,rScale=clampedS/(s||1);
            adjTx=mCx-(mCx-tx)*rScale;adjTy=mCy-(mCy-ty)*rScale;
          }
          var fClp=clampCoords(sl,clampedS,adjTx,adjTy);
          springTo(clampedS,fClp.x,fClp.y,0,1,null,{vx:v.vx*0.45,vy:v.vy*0.45,vt:v.vx});
        }else if(Math.hypot(v.vx,v.vy)>85){
          vx=v.vx/1000;vy=v.vy/1000;
          anim={kind:'coast',last:performance.now()};
          setAnimatingFlag(true);
          rafId=requestAnimationFrame(tick);
        }else{
          clampPan();applyActive();
        }
        gestureMode='';downInfo=null;return;
      }

      if(downInfo&&!dragged&&!hadMultiTouch&&sl){
        var dtTap=performance.now()-downInfo.t;
        var moveTap=Math.hypot(upX-downInfo.x,upY-downInfo.y);
        var tgt=downInfo.target;
        var touchType=(downInfo.pointerType||pType)!=='mouse';
        if(moveTap<8&&dtTap<340){
          if(tgt&&tgt.closest&&tgt.closest('.p-chord:not(.empty)')){
            downInfo=null;gestureMode='';return;
          }
          var cRect=sl.content.getBoundingClientRect();
          var inContent=upX>=cRect.left&&upX<=cRect.right&&upY>=cRect.top&&upY<=cRect.bottom;
          if(!inContent){
            clearTimeout(singleTapTimer);singleTapTimer=0;
            lastCloseWasTouch=touchType;
            close();
            downInfo=null;gestureMode='';return;
          }
          var nowTap=performance.now();
          var rOv=overlay.getBoundingClientRect();
          var tapCx=upX-rOv.left,tapCy=upY-rOv.top;
          if(nowTap-lastTapTime<280&&Math.hypot(upX-lastTapX,upY-lastTapY)<40){
            clearTimeout(singleTapTimer);singleTapTimer=0;lastTapTime=0;
            if(s>sl.fitS*1.08){
              resetZoom();
            }else{
              var targetZoom=Math.min(maxS,Math.max(sl.fitS*2.35,(vw-16)/(sl.natW||1)));
              zoomTo(targetZoom,tapCx,tapCy,false);
            }
          }else{
            lastTapTime=nowTap;lastTapX=upX;lastTapY=upY;
            clearTimeout(singleTapTimer);
            singleTapTimer=setTimeout(function(){
              singleTapTimer=0;
              if(!isOpen()||!slotMap.cur)return;
              if(s>slotMap.cur.fitS*1.05){
                uiHidden=!uiHidden;
                overlay.classList.toggle('czoom-ui-hidden',uiHidden);
              }else{
                lastCloseWasTouch=touchType;
                close();
              }
            },280);
          }
        }
      }
      gestureMode='';downInfo=null;
    }

    overlay.addEventListener('gesturestart',function(e){e.preventDefault();},{passive:false});
    overlay.addEventListener('gesturechange',function(e){e.preventDefault();},{passive:false});

    // 原生 TouchEvent：专治 iOS Safari / 微信 / Android WebView 下双指与滑动抢手势
    overlay.addEventListener('touchstart',function(e){
      if(closing)return;
      if(e.touches.length===1&&isInteractiveControl(e.target))return;
      if(e.cancelable)e.preventDefault();
      touchActive=true;
      ignoreMouseUntil=Date.now()+700;
      stopAnim();
      if(e.touches.length===1){
        var t0=e.touches[0];
        beginSingleDrag(t0.clientX,t0.clientY,e.target,'touch');
      }else if(e.touches.length>=2){
        var a=e.touches[0],b=e.touches[1];
        beginPinch({x:a.clientX,y:a.clientY},{x:b.clientX,y:b.clientY});
      }
    },{passive:false});

    overlay.addEventListener('touchmove',function(e){
      if(!touchActive||closing)return;
      if(e.cancelable)e.preventDefault();
      ignoreMouseUntil=Date.now()+700;
      if(e.touches.length>=2){
        var p1={x:e.touches[0].clientX,y:e.touches[0].clientY};
        var p2={x:e.touches[1].clientX,y:e.touches[1].clientY};
        if(!pinch)beginPinch(p1,p2);
        else movePinch(p1,p2);
      }else if(e.touches.length===1&&pan){
        moveSingleDrag(e.touches[0].clientX,e.touches[0].clientY,e);
      }
    },{passive:false});

    function onTouchEnd(e){
      if(!touchActive)return;
      ignoreMouseUntil=Date.now()+700;
      if(e.touches.length>=2){
        beginPinch({x:e.touches[0].clientX,y:e.touches[0].clientY},{x:e.touches[1].clientX,y:e.touches[1].clientY});
        return;
      }
      if(e.touches.length===1){
        pinch=null;
        var rem=e.touches[0];
        pan={x:rem.clientX,y:rem.clientY,tx:tx,ty:ty,trackX:trackX};
        gestureMode='pan';dragged=true;hist=[];recordPt(rem.clientX,rem.clientY);
        return;
      }
      touchActive=false;
      var ct=(e.changedTouches&&e.changedTouches[0])||{clientX:downInfo?downInfo.x:0,clientY:downInfo?downInfo.y:0};
      finishGesture(ct.clientX,ct.clientY,'touch');
    }
    overlay.addEventListener('touchend',onTouchEnd,{passive:false});
    overlay.addEventListener('touchcancel',onTouchEnd,{passive:false});

    // 桌面鼠标与触控笔 PointerEvent（严格避让触摸链路）
    overlay.addEventListener('pointerdown',function(e){
      if(closing||e.pointerType==='touch'||touchActive||Date.now()<ignoreMouseUntil)return;
      if(e.pointerType==='mouse'&&e.button!==0)return;
      if(isInteractiveControl(e.target))return;
      if(overlay.setPointerCapture)try{overlay.setPointerCapture(e.pointerId);}catch(_){}
      stopAnim();
      var x=e.clientX,y=e.clientY;
      pts[e.pointerId]={x:x,y:y};
      if(ptOrder.indexOf(e.pointerId)<0)ptOrder.push(e.pointerId);
      if(ptOrder.length===1){
        beginSingleDrag(x,y,e.target,e.pointerType||'mouse');
      }else if(ptOrder.length>=2){
        beginPinch(pts[ptOrder[0]],pts[ptOrder[1]]);
      }
    });

    overlay.addEventListener('pointermove',function(e){
      if(closing||e.pointerType==='touch'||touchActive||Date.now()<ignoreMouseUntil)return;
      if(!pts[e.pointerId])return;
      pts[e.pointerId]={x:e.clientX,y:e.clientY};
      if(ptOrder.length>=2&&pinch){
        e.preventDefault();
        movePinch(pts[ptOrder[0]],pts[ptOrder[1]]);
      }else if(ptOrder.length===1&&pan){
        moveSingleDrag(e.clientX,e.clientY,e);
      }
    });

    function onPointerEnd(e){
      if(e.pointerType==='touch'||touchActive||Date.now()<ignoreMouseUntil){
        delete pts[e.pointerId];
        var pi=ptOrder.indexOf(e.pointerId);
        if(pi>=0)ptOrder.splice(pi,1);
        return;
      }
      if(!pts[e.pointerId])return;
      delete pts[e.pointerId];
      var idx=ptOrder.indexOf(e.pointerId);
      if(idx>=0)ptOrder.splice(idx,1);
      if(ptOrder.length>=2){
        beginPinch(pts[ptOrder[0]],pts[ptOrder[1]]);
        return;
      }
      if(ptOrder.length===1){
        pinch=null;
        var rem=pts[ptOrder[0]];
        pan={x:rem.x,y:rem.y,tx:tx,ty:ty,trackX:trackX};
        gestureMode='pan';dragged=true;hist=[];recordPt(rem.x,rem.y);
        return;
      }
      finishGesture(e.clientX,e.clientY,e.pointerType||'mouse');
    }
    overlay.addEventListener('pointerup',onPointerEnd);
    overlay.addEventListener('pointercancel',onPointerEnd);

    overlay.addEventListener('wheel',function(e){
      if(!isOpen()||!slotMap.cur)return;
      e.preventDefault();
      var sl=slotMap.cur;
      var rOv=overlay.getBoundingClientRect();
      var cx=e.clientX-rOv.left,cy=e.clientY-rOv.top;

      if(e.ctrlKey){
        stopAnim();
        var cf=Math.min(1.35,Math.max(0.75,Math.exp(-e.deltaY*0.01)));
        zoomTo(s*cf,cx,cy,true);
        return;
      }

      var atFit=s<=sl.fitS*1.03;
      if(atFit){
        if(total>1&&Math.abs(e.deltaX)>Math.abs(e.deltaY)*1.25&&Math.abs(e.deltaX)>4){
          stopAnim();
          if(Date.now()<wheelLockUntil)return;
          wheelSwipeAccum+=e.deltaX;
          clearTimeout(wheelSwipeTimer);
          wheelSwipeTimer=setTimeout(function(){wheelSwipeAccum=0;},220);
          if(Math.abs(wheelSwipeAccum)>45){
            var wDir=wheelSwipeAccum>0?1:-1;
            wheelSwipeAccum=0;
            wheelLockUntil=Date.now()+420;
            nav(wDir);
          }
          return;
        }
        var zf=Math.min(1.28,Math.max(0.78,Math.exp(-e.deltaY*0.0022)));
        var baseS=(anim&&anim.kind==='spring'&&anim.isWheel)?anim.ts:s;
        var targetS=Math.max(minS,Math.min(maxS,baseS*zf));
        var ratioW=targetS/(s||1);
        var clW=clampCoords(sl,targetS,cx-(cx-tx)*ratioW,cy-(cy-ty)*ratioW);
        springTo(targetS,clW.x,clW.y,0,1,null,{k:420,c:41,isWheel:true});
        return;
      }

      // 放大状态下区分离散鼠标滚轮（平滑缩放到光标）与触控板双指滑动（1:1 平移）
      var isMouseWheel=e.deltaMode!==0||(e.deltaX===0&&Math.abs(e.deltaY)>=48&&Math.abs(e.wheelDeltaY||0)%120===0);
      if(isMouseWheel){
        var mzf=Math.min(1.28,Math.max(0.78,Math.exp(-e.deltaY*0.0022)));
        var mBase=(anim&&anim.kind==='spring'&&anim.isWheel)?anim.ts:s;
        var mTarget=Math.max(minS,Math.min(maxS,mBase*mzf));
        var mRatio=mTarget/(s||1);
        var mCl=clampCoords(sl,mTarget,cx-(cx-tx)*mRatio,cy-(cy-ty)*mRatio);
        springTo(mTarget,mCl.x,mCl.y,0,1,null,{k:420,c:41,isWheel:true});
      }else{
        stopAnim();
        tx-=e.deltaX;ty-=e.deltaY;
        clampPan();
        applyActive();
      }
    },{passive:false});
  }

  document.addEventListener('click',function(e){
    if(overlay&&overlay.classList.contains('open'))return;
    if(lastCloseWasTouch&&(Date.now()-lastClose<360))return;
    var t=e.target;if(!t||!t.closest)return;
    if(t.closest('.p-chord:not(.empty)'))return;
    /* CECP-SCORE-INK: 正在用笔/荧光笔/橡皮时，点谱是「画」不是「放大」。 */
    if(t.classList&&t.classList.contains('cecp-ink-layer'))return;
    var box=t.closest('.sw-lb-zoomable');
    if(box){
      var ink=box.querySelector('.cecp-ink-layer');
      if(ink&&getComputedStyle(ink).pointerEvents!=='none')return;
    }
    if(box&&box.textContent.trim()){
      var clickedPg=t.closest('.ml-staff-page,.sw-page');
      open(clickedPg&&box.contains(clickedPg)?clickedPg:box);
    }
  },false);

  document.addEventListener('keydown',function(e){
    if(!isOpen())return;
    if(e.key==='Escape'){e.preventDefault();close();}
    else if(e.key==='ArrowLeft'){e.preventDefault();nav(-1);}
    else if(e.key==='ArrowRight'){e.preventDefault();nav(1);}
    else if(e.key==='+'||e.key==='='){e.preventDefault();stepZoom(1.45);}
    else if(e.key==='-'||e.key==='_'){e.preventDefault();stepZoom(1/1.45);}
    else if(e.key==='0'){e.preventDefault();resetZoom();}
  });

  function handleViewportResize(){
    if(!overlay||!overlay.classList.contains('open')||closing)return;
    var oldFit=(slotMap.cur&&slotMap.cur.fitS)||1;
    var ratio=(s||oldFit)/oldFit;
    placeOverlay();
    [slotMap.prev,slotMap.cur,slotMap.next].forEach(computeFit);
    positionSlots();
    syncActiveLimits();
    s=Math.max(minS,Math.min(maxS,slotMap.cur.fitS*ratio));
    if(s<=slotMap.cur.fitS*1.02){
      s=slotMap.cur.fitS;tx=slotMap.cur.fitTx;ty=slotMap.cur.fitTy;
    }else{
      clampPan();
    }
    applyActive();
  }
  window.addEventListener('cecp-pm-viewport-change',handleViewportResize);
  window.addEventListener('resize',handleViewportResize);

  window.CecpZoom={openImage:openImage,close:close};
})();
/* ═══════════ CECP-SCORE-ZOOM v2 END ═══════════ */
  /* 合法和弦 token 判定（同 CECP-CHORD-STYLE chordStylePitchClass 的思路）：
     根音 A-G 须在 token 开头（允许前置括号），可跟 #/b，
     其后若为小写字母则首字母限 m/s/a/d ——
     排除写在 chord 字段里的 "Fine"/"To Chorus" 等段落标记。 */
  function isChordLikeToken(token){
    var s=String(token||'').trim();
    var i=0;
    while(i<s.length&&s.charAt(i)==='(')i++;
    var ch=s.charAt(i);
    if(ch<'A'||ch>'G')return false;
    var j=i+1;
    var nx=s.charAt(j);
    if(nx==='#'||nx==='b')j++;
    var after=s.charAt(j);
    if(after>='a'&&after<='z'&&'msad'.indexOf(after)<0)return false;
    return true;
  }
  function trChordToken(token,st,useFlat){
    var raw=String(token||'');
    if(!isChordLikeToken(raw))return raw;
    var m=raw.match(/^([A-G](?:#|b)?)([^A-G]*)(.*)$/);
    if(m&&m[1]&&!m[3]){
      var rest=m[2]||'';
      rest=rest.replace(/\/\s*([A-G](?:#|b)?)/g,function(_,bass){return '/'+trBass(bass,st,useFlat);});
      return trKeyName(m[1],st,useFlat)+rest;
    }
    return raw.replace(/(^|[^A-Za-z#b])([A-G](?:#|b)?)(maj|min|dim|aug|sus|add|m(?!aj)|[0-9+\-#b°øº⁰¹²³⁴⁵⁶⁷⁸⁹]*)(\/\s*([A-G](?:#|b)?))?(?=$|[^A-Za-z#b])/g,function(_,lead,root,suf,bassPart,bassRoot){
      var out=trKeyName(root,st,useFlat)+(suf||'');
      if(bassPart)out+='/'+trBass(bassRoot,st,useFlat);
      return lead+out;
    });
  }
  function resizeChordGap(gap,len){
    var chars=[...String(gap||'')].map(function(ch){return ch==='\u3164'?'\u3000':ch;});
    if(!chars.length||len<=0)return '';
    var out='';
    for(var i=0;i<len;i++)out+=chars[i%chars.length];
    return out;
  }
  function trChord(c,st,useFlat){
    if(!c)return c;
    var parts=String(c).split(/([ \t\u3164]+)/),out='';
    for(var i=0;i<parts.length;i++){
      var part=parts[i];
      if(!/[^\s\u3164]/.test(part)){out+=part;continue;}
      var tr=trChordToken(part,st,useFlat);
      out+=tr;
      if(i+1<parts.length&&/[ \t\u3164]+/.test(parts[i+1])){
        var gap=parts[i+1];
        var nextLen=Math.max(0,[...gap].length + ([...part].length - [...tr].length));
        if(nextLen===0 && i+2<parts.length && /[^\s\u3164]/.test(parts[i+2]))nextLen=1;
        out+=resizeChordGap(gap,nextLen);
        i++;
      }
    }
    return out;
  }
  function calcCapo(t,o){
    var target=parseKeyName(t),orig=parseKeyName(o);
    var ti=nIdx(target.root),oi=nIdx(orig.root);
    if(ti<0||oi<0)return{st:0,capo:0,playKey:t};
    var st=(ti-oi+12)%12,best=null;
    ['C','D','E','F','G','A','B'].forEach(function(pk){
      var c=(nIdx(target.root)-nIdx(pk)+12)%12;
      if(c<=7&&(!best||c<best.capo))best={playKey:pk+target.suf,capo:c};
    });
    return{st:st,capo:best?best.capo:0,playKey:best?best.playKey:t};
  }
  function stepKeyName(key,delta,useFlat){
    var parsed=parseKeyName(key),i=nIdx(parsed.root);
    if(i<0)return key;
    var roots=useFlat?['C','Db','D','Eb','E','F','Gb','G','Ab','A','Bb','B']:CHR;
    return roots[(i+delta+120)%12]+parsed.suf;
  }
  function enharmonicKeyName(key,useFlat){
    var parsed=parseKeyName(key);
    var root=useFlat?(ENHARMONIC_FLAT[parsed.root]||parsed.root):(ENHARMONIC_SHARP[parsed.root]||parsed.root);
    return root+parsed.suf;
  }

  /* Keep the ending rail between chords and notes, in unscaled layout coordinates. */
  function positionVoltaRails(scope){
    scoreLayoutChordRows(scope);
    [].forEach.call(scope.querySelectorAll('.prev-volta,.jp-volta'),function(house){
      delete house.dataset.joined;
      house.style.setProperty('--volta-left','0px');
      scoreApplyVoltaVerse(house);
      var allAtoms=house.querySelectorAll('.jp-wrap,.jp-plain,.jp-bar');
      var first=null,last=null,fi,ai;
      for(fi=0;fi<allAtoms.length;fi++){if(!allAtoms[fi].classList.contains('jp-sp')){first=allAtoms[fi];break;}}
      for(ai=allAtoms.length-1;ai>=0;ai--){if(!allAtoms[ai].classList.contains('jp-sp')){last=allAtoms[ai];break;}}
      var strokes=(last&&last.classList.contains('jp-bar'))?last.querySelectorAll('.jp-bar-stroke'):[];
      var box=house.getBoundingClientRect(),scale=scoreHeightScale(house);
      var leftIn=0,inset=0;
      if(first&&first!==last&&first.classList.contains('jp-bar')&&scale){
        var fs=first.querySelectorAll('.jp-bar-stroke');
        if(fs.length){
          var fs0=fs[0].getBoundingClientRect(),fs1=fs[fs.length-1].getBoundingClientRect();
          leftIn=Math.max(0,((fs0.left+fs1.right)/2-box.left)/scale-0.75);
        }
      }
      if(strokes.length&&scale){
        var s0=strokes[0].getBoundingClientRect(),s1=strokes[strokes.length-1].getBoundingClientRect();
        var barCenterX=(s0.left+s1.right)/2;
        var closed=house.classList.contains('closed')||house.classList.contains('v-close');
        inset=Math.max(0,(box.right-barCenterX)/scale-(closed?0.75:0));
      }
      house.style.setProperty('--volta-left',leftIn.toFixed(3)+'px');
      house.style.setProperty('--volta-right',inset.toFixed(3)+'px');
    });
    scoreHeightRows(scope).forEach(function(row){
      var houses=[].slice.call(row.querySelectorAll('.prev-volta,.jp-volta')).filter(function(house){
        return !house.parentElement||!house.parentElement.closest('.prev-volta,.jp-volta');
      });
      if(houses.length<2)return;
      var top=Infinity;
      houses.forEach(function(house){
        var t=house.getBoundingClientRect().top+(parseFloat(getComputedStyle(house,'::before').top)||0)*scoreHeightScale(house);
        if(t<top)top=t;
      });
      houses.forEach(function(house,index){
        var scale=scoreHeightScale(house);if(!scale)return;
        var nested=house.classList.contains('jp-volta');
        var padding=nested?0:(parseFloat(getComputedStyle(house).getPropertyValue('--volta-rail'))||0);
        house.style.setProperty(nested?'--jp-volta-top':'--volta-top',((top-house.getBoundingClientRect().top)/scale+padding).toFixed(3)+'px');
        var previous=houses[index-1];
        if(previous&&previous.nextElementSibling===house){
          var before=getComputedStyle(previous,'::before'),previousScale=scoreHeightScale(previous);
          var divider=parseFloat(before.borderRightWidth)||0;
          var join=previous.getBoundingClientRect().right-((parseFloat(before.right)||0)+divider/2)*previousScale;
          house.style.setProperty('--volta-left',((join-house.getBoundingClientRect().left)/scale-(divider?0:0.75)).toFixed(3)+'px');
          if(divider)house.dataset.joined='1';
        }
      });
    });
  }

  /* ══════════════ Song card ══════════════ */
  function buildSongCard(song) {
    var wrap = el('div', {class:'sw-wrap ym-reveal', id:'song-'+song.id});
    var curKey = song.origKey||'C';
    var preferFlat = !!FLAT_KEYS[parseKeyName(curKey).root];
    var manualEnharm = false;
    function trSongChord(c,st,useFlat){
      if(!c||(st%12===0&&!manualEnharm))return c;
      return trChord(c,st,useFlat);
    }

    /* header */
    var kPill = el('span',{class:'sw-pill sw-kpill',text:'1 = '+curKey});
    wrap.innerHTML = '';
    var hd = div('sw-hd',[
      el('div',{},[
        el('div',{class:'sw-eyebrow',text:'敬拜诗歌'}),
        el('div',{class:'sw-title',text:song.title}),
        el('div',{class:'sw-sub',text:song.sub||''}),
        el('div',{class:'sw-pills'},[
          kPill,
          el('span',{class:'sw-pill',text:song.timeSign||'4/4'}),
          el('span',{class:'sw-pill',text:'♩ = '+(song.bpm||80)}),
        ]),
      ]),
      (function(){
        var togArrow = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        togArrow.setAttribute('viewBox', '0 0 24 24');
        togArrow.setAttribute('class', 'sw-tog-arrow');
        togArrow.setAttribute('aria-hidden', 'true');
        var togPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        togPath.setAttribute('d', 'M6 9l6 6l6 -6');
        togPath.setAttribute('fill', 'none');
        togPath.setAttribute('stroke', 'currentColor');
        togPath.setAttribute('stroke-width', '2');
        togPath.setAttribute('stroke-linecap', 'round');
        togPath.setAttribute('stroke-linejoin', 'round');
        togArrow.appendChild(togPath);
        return el('button',{class:'sw-tog',type:'button'},[
          document.createTextNode('移调'),
          togArrow
        ]);
      })(),
    ]);
    wrap.appendChild(hd);

    /* toggle button */
    var togBtn = hd.querySelector('.sw-tog');
    var fitRaf=0, scoreBuilt=false, scoreRevision=0, lastFitSignature='', observedWidth=-1, lastStaffSignature='', isExportingScore=false;
    /* getViewportBox 原是屏高适配(scaleY 压扁)用的,CECP-A4-PAGE 后已无消费者,保留防外部引用 */
    function getViewportBox(){
      var vv=window.visualViewport;
      return vv ? {
        width:vv.width||window.innerWidth||document.documentElement.clientWidth||0,
        height:vv.height||window.innerHeight||document.documentElement.clientHeight||0,
        offsetTop:vv.offsetTop||0
      } : {
        width:window.innerWidth||document.documentElement.clientWidth||0,
        height:window.innerHeight||document.documentElement.clientHeight||0,
        offsetTop:0
      };
    }
    /* ═══════════ CECP-A4-PAGE v1 BEGIN ═══════════
       屏幕上的移调谱按一张 A4 纸呈现，**规范 = musiclib 详情页那张「原图谱卡片」**
       （用户原话：「跟下面那个原图一样的大小的显示」）：
       ① 纸撑满所在容器的宽度(吃掉 .sw-wrap 左右 padding)，不留额外边距；
       ② 纸是 A4 比例(210:297)，整首歌完整装在这一张上；纸比屏幕高就上下滚，
          字小就点谱放大(CECP-SCORE-ZOOM 连纸一起放大)；
       ③ 内容在纸内**等比**缩放(scale 单参数)，绝不出现 scale(x,y) 压扁；
       ④ 内容不够高时把行与行的间距均匀撑开填满整页(只动行距，字号/对位一律不变)。
       ⚠️ 「纸」是 lbDiv **外面**新套的 .sw-page —— 导出(buildExportClone)只克隆
          lbDiv 本身(克隆里已清撑行距的 paddingBottom)，故导出不受影响。
       ⚠️ 与 [[strict-arc-fit-order]] 的顺序约束不冲突：撑开行距只加纵向 padding，
          在梁/弧布局**之后**做，不改任何行内水平坐标(弧线挂在各自 .sw-lrow 里随行走)。
       与 musiclib 逐条同款(仅 CSS 前缀/变量名按各自宿主)。 */
    var A4_RATIO=297/210;        // 1.41428…
    var PAGE_MX=12,PAGE_MY=12;   // 保留基线常量
    var SPREAD_MAX=0.9;          // 每个行间隙最多再撑开 0.9×平均行高(防两行歌被拉散)
    /* v2「压紧+拉宽」用的两个上限，见下面 fitRows 里的注释 */
    var STRETCH_MAX=1.6;         // 行最多拉到自然宽的 1.6 倍(再宽音符就散成一盘沙)
    var STRETCH_RATIO=0.45;      // 拉宽时的短行门槛：不到目标宽 45% 的行保持左对齐(尾句不跟着拉)
    var SHORT_MAX_SCALE=3.25;    // 短歌最大缩放倍数（相对于 2000 宽度），防止超短歌字体过大
    function ensureScorePageCss(){
      if(document.getElementById('ye-a4-page-css'))return;
      var st=document.createElement('style');
      st.id='ye-a4-page-css';
      /* 纸永远是浅色 → 纸内把取色变量钉回浅色值(youth 谱面用 --ym-ink/--ym-ink3/
         --ym-border/--ym-capo)，并把和弦强制用浅色主题的文字色(否则深色模式下共享块给的
         浅色字压在浅纸上看不见)。2026-08 和弦去掉底色/描边后，这里也只剩 color。 */
      var chip='',i,h;
      for(i=0;i<12;i++){
        h=chordStyleHue(i);
        // The paper stays light even when the host/system is dark; outrank the shared dark selector.
        chip+='.sw-page .chord-chip.chord-pc'+i+'{color:hsl('+h+',90%,20%);}';
      }
      st.textContent=[
        '.sw-pages-host{position:relative;width:100%;}',
        '.sw-pages-host[hidden]{display:none !important;}',
        '.sw-page-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 10px;margin:0 0 10px;border:1px solid #E9E0D8;border-radius:8px;background:rgba(247,244,238,0.92);color:#241C17;font-family:"Noto Sans SC","PingFang SC",sans-serif;font-size:12px;}',
        'html[data-resolved-theme="dark"] .sw-page-bar,html.dark .sw-page-bar{background:rgba(38,33,28,0.9);border-color:rgba(255,255,255,0.12);color:#F3ECE4;}',
        '.sw-page-bar-nav{display:inline-flex;align-items:center;gap:6px;}',
        '.sw-page-bar-count{min-width:44px;text-align:center;font-weight:600;font-variant-numeric:tabular-nums;}',
        '.sw-page-bar-btn{border:1px solid #D9CFC4;background:#fff;color:#241C17;border-radius:6px;padding:3px 9px;font-size:12px;line-height:1.4;cursor:pointer;}',
        'html[data-resolved-theme="dark"] .sw-page-bar-btn,html.dark .sw-page-bar-btn{background:rgba(255,255,255,0.08);border-color:rgba(255,255,255,0.18);color:#F3ECE4;}',
        '.sw-page-bar-btn[aria-pressed="true"]{background:#241C17;color:#fff;border-color:#241C17;}',
        '.sw-page-bar-btn:disabled{opacity:.4;cursor:default;}',
        '.sw-page-foot-pagenum{position:absolute;right:64px;top:51px;transform:translateY(-50%);font-size:24px;font-weight:500;line-height:1;color:#51483f;white-space:nowrap;}',
        '.ml-score-image-page{margin:12px 0;padding:12px;border:1px solid #E9E0D8;border-radius:8px;background:#f7f4ee;color:#241C17;}',
        '.ml-score-image-page figcaption{margin:0 0 8px;color:#6F655D;font-size:12px;font-weight:700;font-family:"Noto Sans SC","PingFang SC",sans-serif;}',
        '.ml-score-image-page img{width:100%;height:auto;display:block;border-radius:6px;background:#fff;cursor:zoom-in;}',
        '.ml-score-image-error{margin-top:8px;padding:8px 10px;border-radius:6px;background:#fff1ee;color:#9b2c20;font-size:13px;}',
        '.sw-page{position:relative;box-sizing:border-box;margin:0 0 14px;overflow:hidden;font-size:16px;line-height:1.4;transition:opacity .14s ease-out;',
        'background:#f7f4ee;color:#241C17;border:1px solid #E9E0D8;border-radius:8px;',
        '--ym-ink:#241C17;--ym-ink2:#6F655D;--ym-ink3:#9A8F85;--ym-border:#E1D8CE;--ym-capo:#1C5AA6;--ym-chord-ink:#1C5AA6;',
        '--ym-ly2:#123577;--ym-ly3:#0c442d;--ym-ly4:#4e1d68;--lyric-extra-lightness:29%;} ',
        '.sw-page.is-fitting{opacity:0 !important;}',
        '.sw-page[hidden]{display:none !important;}',
        '@media(prefers-reduced-motion:reduce){.sw-page,.sw-panel.open{transition:none !important;animation:none !important;}}',
        'html[data-resolved-theme="dark"] .sw-page,html.dark .sw-page{background:#f4efe7;',
        'box-shadow:0 12px 32px rgba(0,0,0,.24);}',
        '@media (prefers-color-scheme:dark){html:not([data-resolved-theme="light"]) .sw-page{',
        'background:#f4efe7;box-shadow:0 12px 32px rgba(0,0,0,.24);}}',
        '.sw-page>.sw-lb{background:transparent !important;position:relative;z-index:1;}',
        '.sw-page-wm{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:60%;max-height:40%;object-fit:contain;opacity:0.09;pointer-events:none;z-index:0;background:transparent !important;background-color:transparent !important;border-radius:0 !important;box-shadow:none !important;margin:0 !important;padding:0 !important;border:0 !important;}',
        '.sw-page img,.sw-score img{background:transparent !important;background-color:transparent !important;border-radius:0 !important;box-shadow:none !important;margin:0 !important;padding:0 !important;border:0 !important;}',
        '.sw-page-head{position:absolute;top:0;left:0;width:2000px;transform-origin:left top;pointer-events:none;z-index:1;color:#241C17;}',
        '.sw-page-head-line{position:absolute;left:50%;transform:translate(-50%,-50%);max-width:1760px;white-space:nowrap;text-align:center;line-height:1;}',
        '.sw-page-head-line.is-title{font-family:"Noto Serif SC","Songti SC",serif;font-weight:700;font-size:58px;}',
        '.sw-page-head-line.is-en{font-family:"Noto Sans SC",sans-serif;font-weight:500;font-size:30px;}',
        '.sw-page-head-line.is-artist{font-family:"Noto Sans SC","PingFang SC",sans-serif;font-weight:500;font-size:27px;}',
        '.sw-page-head-line.is-sub{font-family:"Noto Sans SC","PingFang SC",sans-serif;font-weight:400;font-size:24px;}',
        '.sw-page-head-left,.sw-page-head-right{position:absolute;transform:translateY(-50%);font-family:"Noto Sans SC","PingFang SC",sans-serif;font-weight:500;font-size:24px;line-height:1;white-space:nowrap;}',
        '.sw-page-head-left{text-align:left;}',
        '.sw-page-head-right{text-align:right;}',
        '.sw-page-foot{position:absolute;left:0;bottom:0;width:2000px;height:112px;transform-origin:left bottom;pointer-events:none;z-index:1;color:#51483f;font-family:"Noto Sans SC","PingFang SC",sans-serif;font-weight:400;}',
        '.sw-page-foot-1,.sw-page-foot-2{position:absolute;left:50%;transform:translate(-50%,-50%);white-space:nowrap;line-height:1;text-align:center;}',
        '.sw-page-foot-1{top:34px;font-size:24px;}',
        '.sw-page-foot-2{top:68px;font-size:22px;}',
        '.sw-page *,.sw-page *::before,.sw-page *::after{letter-spacing:0 !important;}',
        '.sw-page .p-lyric{font-weight:500;text-shadow:none;}',
        '.sw-page .p-lyric.bold{font-weight:600;}',
        '.sw-page .sec-label{font-family:Inter,"Noto Sans SC",-apple-system,BlinkMacSystemFont,"PingFang SC",system-ui,sans-serif;}',
        '.sw-page .sw-lb.sw-a4-tight .p-lyric{min-height:var(--row-lyric-height,0px);line-height:1.12;}',
        '.sw-page .sw-lb.sw-a4-tight .p-lyric2,.sw-page .sw-lb.sw-a4-tight .p-lyric3,.sw-page .sw-lb.sw-a4-tight .p-lyric4,.sw-page .sw-lb.sw-a4-tight .p-lyric-extra{margin-top:0;}',
        '.sw-page .sw-lb.sw-a4-tight .p-chord{line-height:1.05;}',
        '.sw-page .sw-lb.sw-a4-tight .sw-lline{margin-bottom:4px;}',
        '.sw-page .sw-lb.sw-a4-tight .sw-lsec{margin-bottom:10px;}',
        '.sw-page .sw-lb.sw-a4-tight .sw-lsec-name{margin-bottom:4px;}',
        '.sw-page .sw-lb.sw-a4-tight .prev-row.has-volta{--volta-rail:6px;}',
        '.sw-page .sw-lb.sw-a4-tight .prev-row{margin-bottom:3px;padding-bottom:0;}',
        '.sw-page .sw-lb.sw-a4-tight .strict-label-row{height:0;margin:0;overflow:visible;}',
        '.sw-page .sw-lb.sw-a4-tight .strict-label-row:has(.sec-label-jump){height:16px;margin-bottom:2px;}',
        '.sw-page .sw-lb.sw-a4-tight .jp-plain-top,.sw-page .sw-lb.sw-a4-tight .jp-bar-top{height:8px !important;}',
        '.sw-page .sw-lb.sw-a4-tight .sw-choral-row{margin-bottom:4px;padding-top:0;}',
        '.sw-page .sw-lb.sw-a4-tight .ch-part-gap{padding-bottom:2px;}',
        '.sw-page .sw-lb.sw-a4-tight .ch-part-gap-solo{padding-bottom:3px;}',
        '.sw-page .sw-lb.sw-a4-tight .ch-chord-cell{min-height:11px;line-height:1.02;}',
        '.sw-page .sw-lb.sw-a4-tight .ch-ly-cell{line-height:1.06;padding-bottom:0;}',
        /* MusicLib 同款 简谱 / 五线谱 切换与谱面纸张 */
        '.ml-staff-bar{display:flex;gap:9px;justify-content:center;align-items:center;flex-wrap:wrap;margin:14px 0 6px;}',
        '.ml-staff-button{font-family:"DM Mono",monospace;font-size:12px;padding:0 13px;min-height:36px;text-align:center;border:1px solid var(--ym-border);border-radius:7px;background:transparent;color:var(--ym-ink2);cursor:pointer;box-shadow:none;transition:border-color .15s,background .15s,color .15s;}',
        '.ml-staff-button:hover{border-color:var(--ym-border-md,var(--ym-border));color:var(--ym-ink);background:var(--ym-soft,rgba(0,0,0,.04));}',
        '.ml-staff-button[aria-pressed="true"]{background:var(--ym-ink);color:var(--ym-bg,#fff);border-color:transparent;}',
        '.ml-staff-button.ml-staff-warn-toggle,.ml-staff-button.ml-staff-layout-toggle{font-size:11px;min-height:30px;padding:0 10px;opacity:.82;}',
        '.ml-staff-button.ml-staff-warn-toggle[aria-pressed="true"],.ml-staff-button.ml-staff-layout-toggle[aria-pressed="true"]{opacity:1;background:transparent;color:var(--ym-ink);border-color:var(--ym-ink);}',
        '.ml-staff-panel{position:relative;min-width:auto;max-width:100%;margin:12px 0;padding:0;background:transparent !important;color:#241c17 !important;border:0 !important;box-shadow:none !important;overflow:visible;--text:#241c17;--text-primary:#241c17;--text-secondary:#6f655d;--chord-ink:#934a1b;}',
        '.ml-staff-panel[hidden]{display:none !important;}',
        '.ml-staff-page{box-sizing:border-box;background:#f7f4ee !important;color:#241c17 !important;border:1px solid #e9e0d8;border-radius:8px;overflow:hidden;--ly2:#123577;--ly3:#0c442d;--ly4:#4e1d68;--lyric-extra-lightness:29%;}',
        '.ml-staff-page+.ml-staff-page{margin-top:0;}',
        'html[data-resolved-theme="dark"] .ml-staff-page,html.dark .ml-staff-page{background:#f4efe7 !important;box-shadow:0 12px 32px rgba(0,0,0,.24);}',
        '@media (prefers-color-scheme:dark){html:not([data-resolved-theme="light"]) .ml-staff-page{background:#f4efe7 !important;box-shadow:0 12px 32px rgba(0,0,0,.24);}}',
        '.ml-staff-page-content{color:#241c17;}',
        '.ml-staff-surface{min-width:auto;color:inherit;background:transparent;}',
        '.ml-staff-surface svg{display:block;color:inherit;fill:currentColor;}',
        '.ml-staff-warn-layer{position:absolute;inset:0;pointer-events:none;}',
        '.ml-staff-warn{position:absolute;pointer-events:auto;cursor:help;width:14px;height:14px;line-height:14px;border-radius:50%;background:#b4541f;color:#fff;font:700 10px/14px ui-monospace,Menlo,monospace;text-align:center;box-shadow:0 1px 3px rgba(0,0,0,.28);}',
        '#cecp-scorezoom .czoom-content.ml-staff-panel{width:max-content !important;max-width:none !important;padding:0 !important;}',
        '#cecp-scorezoom .czoom-content .ml-staff-warn-layer{display:none;}',
        '.ml-staff-loading{padding:28px 16px;text-align:center;font-size:13px;color:var(--ym-ink2);font-family:"Noto Sans SC","PingFang SC",sans-serif;}'
      ].join('')+chip;
      document.head.appendChild(st);
    }
    var pagesHost=null,pageBarEl=null,extraPages=[],pageViewMode='scroll',pageViewIdx=0,sectionMetaCache=[];
    function createPageShell(contentLb,isExtra){
      var pg=document.createElement('div');
      pg.className='sw-page'+(isExtra?' sw-page-extra':'');
      var wm=document.createElement('img');
      wm.className='sw-page-wm';wm.src=YM_LOGO_SRC;wm.alt='';wm.setAttribute('aria-hidden','true');
      wm.addEventListener('error',function(){
        if(wm.dataset.fb)return;
        wm.dataset.fb='1';
        wm.src=YM_LOGO_FALLBACK_SRCS[1];
      });
      var head=document.createElement('div');
      head.className='sw-page-head';head.setAttribute('aria-hidden','true');
      var foot=document.createElement('div');
      foot.className='sw-page-foot';foot.setAttribute('aria-hidden','true');
      foot.innerHTML='<div class="sw-page-foot-1">YuEn 制谱｜依据原版音频及歌谱整理</div><div class="sw-page-foot-2">仅供非商业使用 · 请勿转载或翻印</div>';
      pg.appendChild(wm);pg.appendChild(head);pg.appendChild(contentLb);pg.appendChild(foot);
      return pg;
    }
    function ensureScorePage(){
      ensureScorePageCss();
      if(!pagesHost||!pagesHost.isConnected){
        pagesHost=document.createElement('div');
        pagesHost.className='sw-pages-host';
        if(typeof staffPanel!=='undefined'&&staffPanel&&staffPanel.parentNode===panel){
          panel.insertBefore(pagesHost,staffPanel);
        }else{
          panel.appendChild(pagesHost);
        }
      }
      if(typeof staffOn!=='undefined'&&staffOn)pagesHost.hidden=true;
      var pg=lbDiv.parentElement;
      if(pg&&pg.classList&&pg.classList.contains('sw-page')){
        if(pg.parentElement!==pagesHost)pagesHost.appendChild(pg);
        return pg;
      }
      lbDiv.dataset.pageIndex='0';
      pg=createPageShell(lbDiv,false);
      pagesHost.appendChild(pg);
      return pg;
    }
    function getScorePages(){
      var p0=lbDiv.parentElement&&lbDiv.parentElement.classList.contains('sw-page')?lbDiv.parentElement:null;
      return p0?[p0].concat(extraPages.filter(function(p){return p&&p.isConnected;})):[];
    }
    function getScoreLbs(){
      return getScorePages().map(function(p){return p.querySelector('.sw-lb');}).filter(Boolean);
    }
    function syncPageViewMode(){
      var pages=getScorePages();
      if(pages.length<=1){
        if(pageBarEl){pageBarEl.remove();pageBarEl=null;}
        pages.forEach(function(p){p.hidden=false;});
        pageViewIdx=0;
        return;
      }
      pageViewIdx=Math.max(0,Math.min(pages.length-1,pageViewIdx));
      pages.forEach(function(p,i){p.hidden=(pageViewMode==='flip'&&i!==pageViewIdx);});
      if(pageBarEl&&pageBarEl._setState)pageBarEl._setState(pageViewIdx,pageViewMode);
    }
    function reassembleScoreLines(){
      var allLbs=getScoreLbs();
      if(allLbs.indexOf(lbDiv)<0)allLbs.unshift(lbDiv);
      var allLines=[];
      allLbs.forEach(function(curLb){
        curLb.querySelectorAll('.sw-lline').forEach(function(le){
          var si=parseInt(le.getAttribute('data-sec-idx'),10)||0;
          var li=parseInt(le.getAttribute('data-line-idx'),10)||0;
          allLines.push({le:le,si:si,li:li});
        });
      });
      allLines.sort(function(a,b){return (a.si-b.si)||(a.li-b.li);});
      extraPages.forEach(function(p){try{p.remove();}catch(_){}});
      extraPages=[];
      if(pageBarEl){pageBarEl.remove();pageBarEl=null;}
      lbDiv.innerHTML='';
      var curSi=-1,curSec=null;
      allLines.forEach(function(item){
        if(item.si!==curSi){
          curSi=item.si;
          curSec=document.createElement('div');
          curSec.className='sw-lsec';
          var sn=document.createElement('div');
          sn.className='sw-lsec-name';
          var meta=sectionMetaCache[item.si];
          sn.textContent=meta?meta.name:'';
          if(meta&&meta.hidden)sn.style.display='none';
          curSec.appendChild(sn);
          lbDiv.appendChild(curSec);
        }
        curSec.appendChild(item.le);
      });
      var p0=lbDiv.parentElement;
      if(p0&&p0.classList.contains('sw-page'))p0.hidden=false;
    }
    function spreadScoreLines(slack,scopeLb){
      var tgt=scopeLb||lbDiv;
      var lines=tgt.querySelectorAll('.sw-lline');
      var n=lines.length,i;
      for(i=0;i<n;i++)lines[i].style.paddingBottom='';
      if(n<2||!(slack>1))return 0;
      var sum=0;
      for(i=0;i<n;i++)sum+=lines[i].offsetHeight||0;
      var avg=sum/n;
      if(!(avg>0))return 0;
      var gaps=n-1;
      var per=Math.min(slack/gaps,avg*SPREAD_MAX);
      if(!(per>0.5))return 0;
      for(i=0;i<gaps;i++)lines[i].style.paddingBottom=per.toFixed(2)+'px';
      return per*gaps;
    }
    function fillScoreHeight(base,target,scopeLb){
      var tgt=scopeLb||lbDiv;
      if(!(target-base>1))return base;
      spreadScoreLines(target-base,tgt);
      var got=tgt.scrollHeight||base;
      var over=got-target;
      if(over>0.5){
        spreadScoreLines(target-base-over,tgt);
        got=tgt.scrollHeight||base;
      }
      return got;
    }
    function relayoutRowExtras(choralTargetW,scopeLb){
      var tgt=scopeLb||lbDiv;
      if(song.align==='strict'){
        tgt.querySelectorAll('.sw-lrow').forEach(connectStrictBeams);
      }else{
        var _sl=tgt.querySelectorAll('.sec-label-holder');
        Array.prototype.forEach.call(_sl,function(h){ if(h.cecpPlaceSecLabel)h.cecpPlaceSecLabel(); });
      }
      layoutStrictArcsAll(tgt);
      positionVoltaRails(tgt);
      choralLayoutExtras(tgt,choralTargetW>0?{targetWidth:choralTargetW}:undefined);
      return tgt.scrollHeight||0;
    }
    /* ═══════════ CECP-A4-PAGE v1 END ═══════════ */
    function resetScoreFit(scopeLb){
      var tgt=scopeLb||lbDiv;
      choralResetLayout(tgt);
      tgt.style.transform='';
      tgt.style.transformOrigin='';
      tgt.style.width='';
      tgt.style.marginBottom='';
      tgt.style.padding='4px 12px 12px 12px';
      tgt.style.boxSizing='border-box';
      tgt.classList.remove('sw-a4-tight');
      secLabelsReset(tgt);
      resetFreeSectionLabels(tgt);
      var _ll=tgt.querySelectorAll('.sw-lline');
      for(var i=0;i<_ll.length;i++)_ll[i].style.paddingBottom='';
      var pg=tgt.parentElement;
      if(pg&&pg.classList&&pg.classList.contains('sw-page')){pg.style.width='';pg.style.height='';}
      justifyScoreRowsClear(tgt);
      if(tgt.parentElement)tgt.parentElement.style.overflow='hidden';
    }
    function normalizePreviewRowHeights(scopeLb){
      var tgt=scopeLb||lbDiv;
      tgt.querySelectorAll('.prev-row').forEach(function(row){
        normalizeLyricLanes(row);
        row.style.setProperty('--row-note-height','0px');
        var maxH=0;
        row.querySelectorAll('.p-n').forEach(function(noteLane){
          maxH=Math.max(maxH,Math.ceil(noteLane.getBoundingClientRect().height||0));
        });
        if(maxH)row.style.setProperty('--row-note-height',maxH+'px');
      });
    }
    function measureNaturalScore(scopeLb){
      var tgt=scopeLb||lbDiv;
      var maxW=0;
      tgt.querySelectorAll('.sw-lrow').forEach(function(row){
        var prevDisplay=row.style.display,prevW=row.style.width;
        row.style.display='inline-flex';row.style.width='max-content';
        var rw=Math.max(row.scrollWidth,row.offsetWidth);
        if(rw>maxW)maxW=rw;
        row.style.display=prevDisplay;row.style.width=prevW;
      });
      if(!maxW)return null;
      var naturalWidth=maxW+24;
      tgt.style.width=naturalWidth+'px';
      var naturalHeight=tgt.scrollHeight;
      if(!naturalHeight)return null;
      return { width:naturalWidth,height:naturalHeight };
    }
    function syncPanelBleed(){
      var wrapEl=panel.parentElement;
      if(!wrapEl)return;
      var wcs=getComputedStyle(wrapEl);
      var padL=parseFloat(wcs.paddingLeft)||0,padR=parseFloat(wcs.paddingRight)||0;
      panel.style.marginLeft=(-padL)+'px';panel.style.marginRight=(-padR)+'px';
      panelInner.style.marginLeft=padL+'px';panelInner.style.marginRight=padR+'px';
    }
    function primePendingScorePage(){
      syncPanelBleed();
      var wrapEl=panel.parentElement;
      var pageW=(wrapEl&&wrapEl.clientWidth)||panel.clientWidth||720;
      var pg=ensureScorePage();
      pg.style.width=pageW+'px';
      pg.style.height=(pageW*A4_RATIO)+'px';
      pg.classList.add('is-fitting');
    }
    function applyFittedScore(force){
      if(!scoreBuilt||staffOn||!panel.classList.contains('open'))return;
      var width=panelInner.clientWidth||panel.clientWidth||0;
      if(!width)return;
      var sig=width+':'+scoreRevision;
      if(!force&&sig===lastFitSignature){
        if(lbDiv.parentElement)lbDiv.parentElement.classList.remove('is-fitting');
        return;
      }
      fitRows();
      lastFitSignature=sig;
      observedWidth=width;
      if(lbDiv.parentElement)lbDiv.parentElement.classList.remove('is-fitting');
      try{lbDiv.dispatchEvent(new CustomEvent('cecp-score-fitted'));}catch(_){}
    }
    function scheduleFitRows(force){
      if(isExportingScore||!scoreBuilt||staffOn||!panel.classList.contains('open'))return;
      cancelAnimationFrame(fitRaf);
      fitRaf=requestAnimationFrame(function(){
        fitRaf=0;
        applyFittedScore(force);
      });
    }

    togBtn.addEventListener('click', function(){
      var opening = !panel.classList.contains('open');
      if (opening) {
        panel.classList.add('open');
        togBtn.classList.add('on');
        if (staffOn) {
          syncPanelBleed();
          renderStaff();
          return;
        }
        var openW = panelInner.clientWidth || panel.clientWidth || 0;
        if (!scoreBuilt || lastFitSignature !== openW + ':' + scoreRevision) {
          primePendingScorePage();
          cancelAnimationFrame(fitRaf);
          fitRaf = requestAnimationFrame(function(){
            fitRaf = 0;
            if (!panel.classList.contains('open') || staffOn) return;
            if (!scoreBuilt) renderScore({skipFit:true});
            applyFittedScore(false);
          });
        } else {
          if (lbDiv.parentElement) lbDiv.parentElement.classList.remove('is-fitting');
        }
      } else {
        cancelAnimationFrame(fitRaf);
        fitRaf = 0;
        panel.classList.remove('open');
        togBtn.classList.remove('on');
      }
    });

    /* transpose panel */
    var kg     = div('sw-kg');
    var quickKeys = div('sw-kg sw-key-actions');
    var capoEl = div('sw-capo plain',[
      el('div',{style:'font-size:15px;flex-shrink:0',text:'🎸'}),
      el('div',{style:'flex:1'},[
        el('div',{class:'sw-capo-t'}),
        el('div',{class:'sw-capo-s'}),
      ]),
      el('div',{class:'sw-capo-n'}),
    ]);
    var lbDiv  = div('sw-lb sw-lb-zoomable');
    var panelInner = div('sw-panel-inner',[div('sw-ks',[el('div',{class:'sw-slabel',text:'目标调'}),quickKeys,kg]),capoEl,lbDiv]);
    var panel  = div('sw-panel',[panelInner]);
    wrap.appendChild(panel);

    var canStaff = !(window.CECP_MUSICLIB_CONFIG && window.CECP_MUSICLIB_CONFIG.canStaff === false)
      && Array.isArray(song.sections)
      && song.sections.some(function(sec){ return Array.isArray(sec.lines) && sec.lines.length; });
    var staffOn = false, staffController = null, staffToken = 0, staffWarnOn = false, staffLayout = 'condensed', staffRenderPending = null;
    var staffBar = null, staffPanel = null, staffSimple = null, staffButton = null, staffLayoutBtn = null, staffWarnBtn = null;
    try { staffWarnOn = localStorage.getItem('cecp:musiclib:staff-warn:v1') === '1'; } catch (_) {}
    try { if (localStorage.getItem('cecp:musiclib:staff-layout:v1') === 'open') staffLayout = 'open'; } catch (_) {}

    function syncStaffLayoutBtn(){
      if (!staffLayoutBtn) return;
      var isMp = false;
      try { isMp = !!(staffController && staffController.isMultiPart && staffController.isMultiPart()); } catch (_) {}
      staffLayoutBtn.hidden = !(staffOn && isMp);
      staffLayoutBtn.textContent = staffLayout === 'condensed' ? '合谱（司琴）' : '分谱（声部）';
      staffLayoutBtn.setAttribute('aria-pressed', String(staffLayout === 'open'));
    }
    function syncStaffWarnBtn(){
      if (!staffWarnBtn) return;
      var n = 0;
      try { n = (staffController && staffController.warnCount && staffController.warnCount()) || 0; } catch (_) {}
      staffWarnBtn.hidden = !(staffOn && n > 0);
      staffWarnBtn.textContent = '校对 ' + n;
      staffWarnBtn.setAttribute('aria-pressed', String(staffWarnOn));
    }
    function syncStaffVisibility(){
      var pageHost = lbDiv.closest('.sw-pages-host') || lbDiv.closest('.sw-page');
      (pageHost || lbDiv).hidden = staffOn;
      if (staffPanel) staffPanel.hidden = !staffOn;
      if (staffSimple) staffSimple.setAttribute('aria-pressed', String(!staffOn));
      if (staffButton) staffButton.setAttribute('aria-pressed', String(staffOn));
      syncStaffLayoutBtn();
      syncStaffWarnBtn();
    }
    function staffSig(){
      return curKey + '|' + (preferFlat ? 1 : 0) + '|' + staffLayout;
    }
    function restoreSimple(){
      staffOn = false;
      staffToken++;
      if (staffController && staffController.cancel) staffController.cancel();
      syncStaffVisibility();
      if (!panel.classList.contains('open')) return;
      var w = panelInner.clientWidth || panel.clientWidth || 0;
      if (!scoreBuilt || lastFitSignature !== w + ':' + scoreRevision) {
        primePendingScorePage();
        cancelAnimationFrame(fitRaf);
        fitRaf = requestAnimationFrame(function(){
          fitRaf = 0;
          if (!panel.classList.contains('open') || staffOn) return;
          if (!scoreBuilt) renderScore({skipFit:true});
          applyFittedScore(false);
        });
      } else {
        if (lbDiv.parentElement) lbDiv.parentElement.classList.remove('is-fitting');
      }
    }
    function renderStaff(force){
      staffRenderPending = renderStaffNow(force);
      return staffRenderPending;
    }
    function renderStaffNow(force){
      if (!canStaff || !staffOn || !staffPanel) return Promise.resolve();
      var sig = staffSig();
      if (!force && staffController && lastStaffSignature === sig && staffPanel.querySelector('svg')) {
        syncStaffVisibility();
        return Promise.resolve();
      }
      ensureScorePageCss();
      syncPanelBleed();
      if (!staffPanel.querySelector('svg')) {
        staffPanel.innerHTML = '<div class="ml-staff-loading">正在排版五线谱…</div>';
      }
      syncStaffVisibility();
      var token = ++staffToken;
      return new Promise(function(resolve){ requestAnimationFrame(resolve); }).then(function(){
        if (token !== staffToken || !staffOn || !staffPanel.isConnected) return;
        return loadStaffView().then(function(view){
          if (token !== staffToken || !staffOn || !staffPanel.isConnected) return;
          if (!staffController) staffController = view.create(staffPanel, { base: YM_MUSICLIB_BASE, logoSrc: YM_LOGO_SRC, onError: restoreSimple });
          return staffController.render(song, curKey, { chordFlat: preferFlat, layout: staffLayout }).then(function(){
            if (token !== staffToken || !staffOn) return;
            lastStaffSignature = sig;
            try { staffController.setWarnings(staffWarnOn); } catch (_) {}
            syncStaffVisibility();
          });
        });
      }).catch(function(err){
        if (token === staffToken) {
          restoreSimple();
          try { console.warn('[YouthEngine] Staff view unavailable', err); } catch (_) {}
        }
      });
    }
    if (canStaff) {
      ensureScorePageCss();
      staffBar = div('ml-staff-bar');
      staffSimple = el('button', { class: 'ml-staff-button', type: 'button', text: '简谱' });
      staffButton = el('button', { class: 'ml-staff-button', type: 'button', text: '五线谱' });
      staffLayoutBtn = el('button', { class: 'ml-staff-button ml-staff-layout-toggle', type: 'button', title: '切换司琴合谱（SA+TB 大谱表）或声部分谱显示' });
      staffLayoutBtn.hidden = true;
      staffWarnBtn = el('button', { class: 'ml-staff-button ml-staff-warn-toggle', type: 'button', title: '标出拍数与拍号对不上的小节（修谱用）' });
      staffWarnBtn.hidden = true;
      staffPanel = div('ml-staff-panel sw-lb-zoomable');
      staffPanel.hidden = true;
      staffBar.appendChild(staffSimple);
      staffBar.appendChild(staffButton);
      staffBar.appendChild(staffLayoutBtn);
      staffBar.appendChild(staffWarnBtn);
      panel.appendChild(staffBar);
      panel.appendChild(staffPanel);
      staffSimple.addEventListener('click', restoreSimple);
      staffButton.addEventListener('click', function(){
        staffOn = true;
        syncStaffVisibility();
        renderStaff();
      });
      staffLayoutBtn.addEventListener('click', function(){
        staffLayout = (staffLayout === 'condensed') ? 'open' : 'condensed';
        try { localStorage.setItem('cecp:musiclib:staff-layout:v1', staffLayout); } catch (_) {}
        syncStaffLayoutBtn();
        renderStaff(true);
      });
      staffWarnBtn.addEventListener('click', function(){
        staffWarnOn = !staffWarnOn;
        try { localStorage.setItem('cecp:musiclib:staff-warn:v1', staffWarnOn ? '1' : '0'); } catch (_) {}
        try { if (staffController && staffController.setWarnings) staffController.setWarnings(staffWarnOn); } catch (_) {}
        syncStaffWarnBtn();
      });
      syncStaffVisibility();
    }

    function updateTranspositionInfo(){
      var info = calcCapo(curKey, song.origKey||'C');
      kPill.textContent = '1 = ' + curKey;
      scoreKeyBadge.textContent = '1 = ' + curKey;

      if(curKey === (song.origKey||'C')){
        capoEl.className='sw-capo plain';
        capoEl.querySelector('.sw-capo-t').textContent='原调演奏';
        capoEl.querySelector('.sw-capo-s').textContent='不需要变调夹';
        capoEl.querySelector('.sw-capo-n').textContent='—';
      } else if(info.capo===0){
        capoEl.className='sw-capo plain';
        capoEl.querySelector('.sw-capo-t').textContent='不需要变调夹';
        capoEl.querySelector('.sw-capo-s').textContent='按 '+info.playKey+' 调指法演奏';
        capoEl.querySelector('.sw-capo-n').textContent='开放';
      } else {
        capoEl.className='sw-capo';
        capoEl.querySelector('.sw-capo-t').textContent='变调夹夹第 '+info.capo+' 格';
        capoEl.querySelector('.sw-capo-s').textContent='按 '+info.playKey+' 调指法 → 实际 '+curKey;
        capoEl.querySelector('.sw-capo-n').textContent=info.capo;
      }
      return info;
    }

    function updateScoreChords(){
      var allLbs=getScoreLbs();
      if(!allLbs.length)allLbs.push(lbDiv);
      if(song.align!=='strict'||staffOn||!scoreBuilt||!panel.classList.contains('open'))return false;
      var w=panelInner.clientWidth||panel.clientWidth||0;
      if(lastFitSignature!==w+':'+scoreRevision)return false;
      var chords=[];
      allLbs.forEach(function(curLb){
        Array.prototype.forEach.call(curLb.querySelectorAll('.p-chord[data-source-chord]'),function(c){chords.push(c);});
      });
      if(!chords.length)return false;
      var st=calcCapo(curKey,song.origKey||'C').st;
      for(var ci=0;ci<chords.length;ci++){
        var chord=chords[ci];
        var stack=CecpStrictAlign.splitChordStack(chord.dataset.sourceChord);
        chord.classList.toggle('p-chord-multi',stack.length>1);
        if(stack.length<=1){
          setChordContentEx(chord,trChordEx(stack[0]||chord.dataset.sourceChord,st,preferFlat,trSongChord),setChordContent);
          chordChipDecorate(chord);
        }else{
          chord.innerHTML='';
          stack.slice().reverse().forEach(function(sym){
            var ln=div('p-chord-stk');
            setChordContentEx(ln,trChordEx(sym,st,preferFlat,trSongChord),setChordContent);
            chordChipDecorate(ln);
            chord.appendChild(ln);
          });
        }
        chordFitPrepare(chord);
      }
      for(var li=0;li<allLbs.length;li++){
        var curLb=allLbs[li];
        var pageEl=curLb.closest('.sw-page');
        if(!pageEl||pageEl.hidden)continue;
        var paper=pageEl.getBoundingClientRect();
        var rows=curLb.querySelectorAll('.prev-row');
        for(var ri=0;ri<rows.length;ri++){
          var row=rows[ri];
          var right=-Infinity;
          var gap=CHORD_FIT_GAP*scoreHeightScale(row);
          var rowChords=row.querySelectorAll('.p-chord:not(.empty)');
          for(var rci=0;rci<rowChords.length;rci++){
            var rc=rowChords[rci];
            var ink=chordFitInk(rc);
            if(ink.L<right+gap-0.5||ink.L<paper.left||ink.R>paper.right)return false;
            right=ink.R;
          }
        }
      }
      var keyTxt=['1='+curKey,song.timeSign||''].filter(Boolean).join('   ');
      panel.querySelectorAll('.sw-page-head-key').forEach(function(headKey){headKey.textContent=keyTxt;});
      var allPages=getScorePages();
      if(allPages.length>1){
        allPages.forEach(function(pg,idx){
          if(idx===0)return;
          var pn=pg.querySelector('.sw-page-head-page-num');
          if(pn)pn.textContent=[keyTxt,(idx+1)+' / '+allPages.length].filter(Boolean).join('   ·   ');
        });
      }
      updateTranspositionInfo();
      try{lbDiv.dispatchEvent(new CustomEvent('cecp-score-chords-updated'));}catch(_){}
      return true;
    }

    function setCurrentKey(nextKey,flatMode,keepEnharm){
      if(!keepEnharm)manualEnharm=false;
      if(flatMode!==undefined)preferFlat=flatMode;
      curKey=nextKey;
      renderKeyButtons();
      if(staffOn){
        scoreBuilt=false;
        updateTranspositionInfo();
        if(panel.classList.contains('open'))renderStaff();
        return;
      }
      if(!scoreBuilt){
        updateTranspositionInfo();
        return;
      }
      if(!updateScoreChords())renderScore();
    }
    function addQuickKey(label,handler){
      var b=el('button',{class:'sw-kb',type:'button',text:label});
      b.addEventListener('click',handler);
      quickKeys.appendChild(b);
      return b;
    }
    addQuickKey('-1',function(){setCurrentKey(stepKeyName(curKey,-1,preferFlat));});
    addQuickKey('原调',function(){setCurrentKey(song.origKey||'C',!!FLAT_KEYS[parseKeyName(song.origKey||'C').root]);});
    addQuickKey('+1',function(){setCurrentKey(stepKeyName(curKey,1,preferFlat));});
    var enharmBtn=addQuickKey(preferFlat?'♭':'#',function(){
      preferFlat=!preferFlat;
      manualEnharm=true;
      curKey=enharmonicKeyName(curKey,preferFlat);
      enharmBtn.textContent=preferFlat?'♭':'#';
      setCurrentKey(curKey,preferFlat,true);
    });
    function renderKeyButtons(){
      kg.innerHTML='';
      var keys=preferFlat?KEY_SET_FLAT:KEY_SET_SHARP;
      keys.forEach(function(k){
        var b = el('button',{class:'sw-kb'+(k===curKey?' on':''),type:'button',text:k});
        b.addEventListener('click',function(){setCurrentKey(k,preferFlat);});
        kg.appendChild(b);
      });
      enharmBtn.textContent=preferFlat?'♭':'#';
    }
    renderKeyButtons();

    /* tools row */
    var exportBtn = el('button',{class:'sw-export-btn',type:'button','aria-label':'下载图片'});
    function setExportButtonState(label){
      exportBtn.innerHTML =
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v11"></path><path d="m7 10 5 5 5-5"></path><path d="M5 20h14"></path></svg>' +
        '<span>' + label + '</span>';
    }
    setExportButtonState('下载图片');

    var ytBtn = el('a',{class:'yt-btn',href:song.youtube||'#',target:'_blank',title:'YouTube',
      rel:'noopener noreferrer',
      'aria-label':'打开 YouTube',
      html:'<svg viewBox="0 0 24 24" aria-hidden="true"><path class="yt-screen" d="M21.6 7.2a2.8 2.8 0 0 0-2-2C17.9 4.8 12 4.8 12 4.8s-5.9 0-7.6.4a2.8 2.8 0 0 0-2 2A22 22 0 0 0 2 12a22 22 0 0 0 .4 4.8 2.8 2.8 0 0 0 2 2c1.7.4 7.6.4 7.6.4s5.9 0 7.6-.4a2.8 2.8 0 0 0 2-2A22 22 0 0 0 22 12a22 22 0 0 0-.4-4.8z"></path><path class="yt-play" d="M10.2 8.8v6.4l5.4-3.2-5.4-3.2z"></path></svg>'
    });

    var metroDiv = buildMetro(song.bpm || 80);
    var toolsRow = div('sw-tools-row',[exportBtn, ytBtn, metroDiv]);

    /* youth 不做谱面自由笔记（用户明确不需要）：这里仍是原来的歌词荧光笔。
       墨迹那一套只在 musiclib 有；CECP-SCORE-INK 块也没有装进 youth。 */
    toolsRow.appendChild(lyricHlCreateController(lbDiv,function(){return song.id;}));
    wrap.appendChild(div('sw-tools',[toolsRow]));

    /* score image (supports string | string[]) */
    var scoreImages = scorePageNormalizeImages(song, function(u){ return u; });
    var scoreKeyBadge = el('span',{class:'sw-score-key sw-score-key-badge',text:'1 = '+curKey});
    var img = null;
    var scoreTopLbl = scoreImages.length>1 ? ('简谱原稿 · '+scoreImages.length+' 页') : '简谱原稿';
    var scoreChildren = [div('sw-score-top',[el('div',{class:'sw-score-lbl',text:scoreTopLbl}), scoreKeyBadge])];
    if(scoreImages.length<=1){
      img = el('img',{src:scoreImages[0]||'', alt:'简谱'});
      var placeholder = el('div',{class:'sw-score-ph',text:'📄 歌谱上传后自动显示',style:'display:none'});
      img.addEventListener('error', function(){ img.style.display='none'; placeholder.style.display='block'; });
      scoreChildren.push(img, placeholder);
    }else{
      ensureScorePageCss();
      scoreImages.forEach(function(src,idx){
        var fig=el('figure',{class:'ml-score-image-page'});
        var cap=el('figcaption',{text:'第 '+(idx+1)+' / '+scoreImages.length+' 页'});
        var pImg=el('img',{src:src, alt:(song.title||'简谱')+' 第 '+(idx+1)+' / '+scoreImages.length+' 页', loading:'lazy'});
        pImg.addEventListener('error', function(){
          var err=el('div',{class:'ml-score-image-error',text:'这张图片谱加载失败。'});
          fig.appendChild(err);
        }, {once:true});
        fig.appendChild(cap);fig.appendChild(pImg);
        scoreChildren.push(fig);
        if(idx===0)img=pImg;
      });
    }
    var scoreDiv = div('sw-score', scoreChildren);
    wrap.appendChild(scoreDiv);

    /* jianpu render */
    /* ── 严格对位（align:"strict"）渲染分支 ──────────────────────────────
       复用现有字形原语（parseJpToken/makeBarline/makeTimeSignature）+ CecpStrictAlign，
       不另建渲染器；每个音位渲染成独立列（和弦/简谱/歌词三层居中共轴）。
       老分支完全不动。弧线/连音（( ) {3 } ~）Phase 2 先跳过，Phase 4 再补。 */
    function ensureStrictCss(){
      if(document.getElementById('ye-strict-css'))return;
      var s=document.createElement('style');s.id='ye-strict-css';
      s.textContent=[
        /* font-size 必须钉死：严格模式里 .jp-wrap{min-width:1em}、标点间隙等都是 em，
           而各宿主的环境字号不同(youth 页面 18px / musiclib 16px)，不钉的话同一首歌
           每列宽差 2.4px，几十个音位累积下来整行差近百 px → 缩放不同 → 段落位置对不上。 */
        '.prev-seg.p-slot{align-items:center !important;font-size:16px;min-width:19.2px;margin:0 2px;}',
        /* CECP-CHORD-FIT：和弦零宽，完全不参与列宽（长和弦不再撑开数字间距）。
           前两个字对中(=老版位置)，第三个字起零宽悬挂向右延伸；字号一律不变。 */
        '.prev-seg.p-slot .p-chord{min-width:0;width:0;overflow:visible;white-space:pre;display:flex;flex-direction:row;justify-content:center;align-items:flex-end;font-size:16px;min-height:17px;}',
        '.prev-seg.p-slot .p-chord > *{flex:0 0 auto;}',   /* musiclib 有 #music-library *{min-width:0} 全局 reset，不写这条 chord-chip 会被压成 0 宽 */
        '.prev-seg.p-slot .p-chord .p-chord-head{white-space:pre;}',
        '.prev-seg.p-slot .p-chord .p-chord-tail{display:inline-block;width:0;min-width:0;overflow:visible;white-space:pre;}',
        '.prev-seg.p-slot .p-chord.p-chord-mid .p-chord-tail{width:auto;}',
        '.prev-seg.p-slot.cf-tight{margin-left:0;margin-right:0;min-width:14.4px;}',   /* 连续>=4个空歌词音位:横向占位收紧约三成 */
        '.prev-seg.p-slot:has(.jp-aug){margin-right:11px;}',   /* 附点是零宽绝对定位的,会贴到下一个音;给这一列补出间距,免得看不出点属于哪个音 */
        '.prev-seg.p-slot.cf-tight[data-bb]{margin-right:8px;}',   /* 收紧不能把断梁的断口也压没了 —— 没写歌词时梁缝会变 0，断梁等于白写 */
        '.prev-seg.p-slot .p-chord.p-chord-multi{display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:1px;line-height:1.1;}',
        '.prev-seg.p-slot .p-chord-multi .p-chord-stk{display:block;line-height:1.2;}',
        /* 叠和弦(上下两个)跟单和弦一样大：以前压到 .85em 是为了塞下两行，
           零宽之后宽度不成问题，小一号反而像写错了 */
        '.prev-seg.p-slot .p-chord-multi .chord-chip{font-size:1em;}',
        '.prev-seg.p-slot .p-lyric{min-height:var(--row-lyric-height,0px);text-align:center;padding:0 1px;}',
        '.prev-seg.p-slot .p-lyric .p-punct{display:inline-block;width:0;overflow:visible;white-space:pre;pointer-events:none;}',
        '.prev-seg.p-slot.p-punct-gap{margin-right:8px;}',
        '.prev-seg.p-barslot{min-width:0;margin:0 3px;}',
        '.strict-label-row{display:block;margin:0 0 2px;line-height:1;}'
      ].join('');
      document.head.appendChild(s);
    }
    var STRICT_BARS={'|':1,'||':1,'||/':1,'|]':1,'|:':1,':|':1,'|:|':1,'fine':1,'dc':1,'ds':1,'coda':1,'segno':1};
    function buildStrictSegColumns(seg, st, useFlat, bold, container){
      ensureStrictCss();
      var toks=CecpStrictAlign.tokenizeN(seg.n||'');
      var lyricFields=songLyricRows(seg);
      var aligned=CecpStrictAlign.alignRow(seg.n||'', seg.chord||'', lyricFields);
      var slot=0, pendingSlurOpen=0, pendingSlurClose=0, pendingTupletN=0, lastSlotCol=null;
      toks.forEach(function(tok){
        if(tok==='!'){var lc=container.lastElementChild;if(lc)lc.setAttribute('data-bb','1');return;}  // 断梁标记：让前一音位不与后邻连梁
        var _nnav=noteNavOf(tok);if(_nnav){attachNoteNavMark(container.lastElementChild,_nnav);return;}   // *coda/*segno/… 挂在前一个音位的音符上方
        if(CecpStrictAlign.isDualAtom(tok)){
          var col=div('prev-seg p-slot');
          if(pendingSlurOpen){col.setAttribute('data-slur-open',pendingSlurOpen);pendingSlurOpen=0;}
          var _isSp=(tok==='sp'||tok==='sp_'||tok==='sp__'||tok==='sp___');if(_isSp)col.setAttribute('data-sp','1');
      if(pendingSlurClose&&!_isSp){col.setAttribute('data-tie-close',((+col.getAttribute('data-tie-close'))||0)+pendingSlurClose);pendingSlurClose=0;}   // ~ 收口跳过 sp(同老版 layoutJpArcs：原子不含 sp)   // ~ 连音收口在下一音位
          if(pendingTupletN){col.setAttribute('data-tuplet-open',pendingTupletN);pendingTupletN=0;}
          var chVal=aligned.chords[slot];
          var c=div('p-chord'+(chVal?'':' empty'));
          if(chVal){
            c.dataset.sourceChord=chVal;
            var stack=CecpStrictAlign.splitChordStack(chVal);      // [下,上]
            if(stack.length<=1){
              setChordContentEx(c, trChordEx(chVal,st,useFlat,trSongChord), setChordContent);
              chordChipDecorate(c);
            } else {
              c.classList.add('p-chord-multi');
              stack.slice().reverse().forEach(function(sym){        // DOM 由上到下
                var ln=div('p-chord-stk');
                setChordContentEx(ln, trChordEx(sym,st,useFlat,trSongChord), setChordContent);
                chordChipDecorate(ln);
                c.appendChild(ln);
              });
            }
          } else {
            setChordContentEx(c,' ',setChordContent);
          }
          chordFitPrepare(c);      // CECP-CHORD-FIT：拆成「前两字(对中) + 尾巴(零宽右延伸)」
          col.appendChild(c);
          var nWrap=div('p-n');nWrap.appendChild(parseJpToken(tok));col.appendChild(nWrap);
          aligned.lyrics.forEach(function(arr,j){
            var lv=arr[slot];
            var l=div('p-lyric'+(j?' p-lyric'+(j+1):'')+(j>=4?' p-lyric-extra':'')+(bold?' bold':''));
            if(lv==null){ setLyricContentEx(l,' ',setLyricContent); }
            else {
              var lsp=CecpStrictAlign.splitTrailingPunct(lv);   // 标点永远悬挂：对中点保留在字上；列级 p-punct-gap 在标点后留空隙防撞后字
              if(lsp.punct){
                setLyricContentEx(l, normLyricText(lsp.base||' '), setLyricContent);
                var pun=document.createElement('span');pun.className='p-punct';pun.textContent=lsp.punct;l.appendChild(pun);
              } else { setLyricContentEx(l, normLyricText(lv), setLyricContent); }
            }
            col.appendChild(l);
          });
          if(col.querySelector('.p-punct'))col.classList.add('p-punct-gap');   // 悬挂标点后留一点空间
          container.appendChild(col);
          slot++;lastSlotCol=col;
        } else if(isBarlineTok(tok)){
          var b=div('prev-seg p-slot p-barslot');
          var bc=div('p-chord empty');setChordContentEx(bc,' ',setChordContent);b.appendChild(bc);
          var bn=div('p-n');bn.appendChild(makeBarline(tok));b.appendChild(bn);
          aligned.lyrics.forEach(function(_,j){var bl=div('p-lyric'+(j?' p-lyric'+(j+1):'')+(j>=4?' p-lyric-extra':'')+(bold?' bold':''));setLyricContentEx(bl,' ',setLyricContent);b.appendChild(bl);});
          container.appendChild(b);
        } else if(extractInlineTimeSignToken(tok)){
          var t=div('prev-seg p-slot p-barslot');
          var tc=div('p-chord empty');t.appendChild(tc);
          var tn=div('p-n');tn.appendChild(makeTimeSignature(extractInlineTimeSignToken(tok)));t.appendChild(tn);
          aligned.lyrics.forEach(function(_,j){var tl=div('p-lyric'+(j?' p-lyric'+(j+1):'')+(j>=4?' p-lyric-extra':'')+(bold?' bold':''));setLyricContentEx(tl,' ',setLyricContent);t.appendChild(tl);});
          container.appendChild(t);
        } else if(tok==='('||tok==='(['){ pendingSlurOpen++; }
        else if(tok===')'||tok==='])'){ if(lastSlotCol)lastSlotCol.setAttribute('data-slur-close',((+lastSlotCol.getAttribute('data-slur-close'))||0)+1); }
        else if(tok==='{3'||tok==='{5'){ pendingTupletN=parseInt(tok.slice(1),10); }
        else if(tok==='}'){ if(lastSlotCol)lastSlotCol.setAttribute('data-tuplet-close','1'); }
        else if(tok.charAt(0)==='~'){   // 连音 ~ / ~2 / ~3：从往回第 k 个音位开弧，下一音位收弧（复用 slur 弧机制）
          var tieSpan=jpTieSpan(tok)||1;
          var tieCols=[].slice.call(container.querySelectorAll('.prev-seg.p-slot')).filter(function(c){return !c.classList.contains('p-barslot')&&!c.getAttribute('data-sp');});
          var tieStart=tieCols[tieCols.length-tieSpan];
          if(tieStart){tieStart.setAttribute('data-tie-open',((+tieStart.getAttribute('data-tie-open'))||0)+1);pendingSlurClose++;}
        }
        // 跨行 [( ]) 已支持；( ){3}~ 已画弧/括号
      });
    }

    function renderScore(opts){
      var info = updateTranspositionInfo(), st = info.st, useFlat = preferFlat;

      lbDiv.innerHTML = '';
      sectionMetaCache=(song.sections||[]).map(function(sec){return {name:sec.name||'',hidden:(sec.name||'').trim()===(song.title||'').trim()};});
      extraPages.forEach(function(p){try{p.remove();}catch(_){}});
      extraPages=[];
      if(pageBarEl){pageBarEl.remove();pageBarEl=null;}
      (song.sections||[]).forEach(function(sec,secIdx){
        var se=div('sw-lsec');
        var sn=div('sw-lsec-name');sn.textContent=sec.name||'';if((sec.name||'').trim()===(song.title||'').trim())sn.style.display='none';se.appendChild(sn);
        (sec.lines||[]).forEach(function(line,lineIdx){
          var le=div('sw-lline');
          le.setAttribute('data-sec-idx',String(secIdx));
          le.setAttribute('data-line-idx',String(lineIdx));
          if(!Array.isArray(line)&&line&&(line.pageBreak===true||line.pageBreak===1||line.pageBreak==='true')){
            le.setAttribute('data-page-break','1');
          }
          if(choralIsMultiPartLine(line)){
            var chRow=choralBuildLineRow(line,{
              show:{chord:true,jianpu:true,lyric:true,pinyin:false},
              bold:!!line.b,st:st,useFlat:useFlat,
              parseJpToken:parseJpToken,makeBarline:makeBarline,makeTimeSignature:makeTimeSignature,
              trChord:function(sym,s2,uf){return trChordEx(sym,s2,uf,trSongChord);},
              setChordContent:function(el,tx){setChordContentEx(el,tx,setChordContent);},
              setLyricContent:function(el,tx){setLyricContentEx(el,tx,setLyricContent);},
              chordChipDecorate:chordChipDecorate,chordFitPrepare:chordFitPrepare,
              normLyricText:normLyricText,songLyricRows:songLyricRows,
              alignRow:CecpStrictAlign.alignRow,tokenizeN:CecpStrictAlign.tokenizeN,
              isDualAtom:CecpStrictAlign.isDualAtom,splitChordStack:CecpStrictAlign.splitChordStack,
              splitTrailingPunct:CecpStrictAlign.splitTrailingPunct
            });
            chRow.setAttribute('data-sec-idx',String(secIdx));
            chRow.setAttribute('data-line-idx',String(lineIdx));
            le.appendChild(chRow);se.appendChild(le);
            return;
          }
          var row=div('sw-lrow prev-row'+((!Array.isArray(line)&&line.b)?' bold':''));
          row.setAttribute('data-sec-idx',String(secIdx));
          row.setAttribute('data-line-idx',String(lineIdx));
          var segs=Array.isArray(line)?line:(line.line||[]);
          var voltaWrap=null,voltaWaitEnd=false;
          segs.forEach(function(seg,sgi){
            if(!segIsRenderableBlock(seg))return;
            if(segIsLabelBlock(seg)){
              if(song.align==='strict'){   // 严格模式：段落标记独立一行(不与弧线/和弦挤)
                var lw=div('strict-label-row');
                var lh=segRenderLabelBlock(seg,row);
                var ltag=lh.querySelector('.sec-label');
                if(ltag){ltag.style.position='relative';ltag.style.top=((Number(seg.dy)||0))+'px';ltag.style.fontSize='13px';lw.appendChild(ltag);}
                else lw.appendChild(lh);
                le.appendChild(lw);
                return;
              }
              (voltaWrap||row).appendChild(segRenderLabelBlock(seg,row));return;
            }
            if(song.align==='strict'){
              var _vs=getVoltaStartLabel(seg.n);
              if(_vs){
                if(voltaWrap){row.appendChild(voltaWrap);voltaWrap=null;}
                row.classList.add('has-volta');voltaWrap=document.createElement('span');voltaWrap.className='prev-volta';voltaWrap.setAttribute('data-v',_vs+'.');
                voltaWaitEnd=voltaHasMatchingEnd(segs,sgi);
              }
              buildStrictSegColumns(seg, st, useFlat, (!Array.isArray(line)&&line.b), voltaWrap||row);
              if(voltaWrap&&hasVoltaEnd(seg.n)){voltaWrap.classList.add('closed');row.appendChild(voltaWrap);voltaWrap=null;voltaWaitEnd=false;}
              else if(voltaWrap&&!voltaWaitEnd){row.appendChild(voltaWrap);voltaWrap=null;}
              return;
            }
            var s=div('prev-seg');
            var c=div('p-chord'+(seg.chord?'':' empty'));
            setChordContentEx(c,seg.chord?trChordEx(seg.chord,st,useFlat,trSongChord):'\u00a0',setChordContent);
            chordChipDecorate(c);
            s.appendChild(c);
            s.appendChild(renderNStr(seg.n||'',{inlineTimeSign:getSegInlineTimeSign(seg)}));
            songLyricKeys(seg).forEach(function(key,j){
                  var l=div('p-lyric'+(j?' p-lyric'+(j+1):'')+(j>=4?' p-lyric-extra':'')+((!Array.isArray(line)&&line.b)?' bold':''));
              setLyricContentEx(l,normLyricText(seg[key]||String.fromCharCode(160)),setLyricContent);s.appendChild(l);
            });
            var _vn=getVoltaStartLabel(seg.n);
            if(_vn){
              if(voltaWrap){row.appendChild(voltaWrap);voltaWrap=null;}
              row.classList.add('has-volta');
              voltaWrap=document.createElement('span');
              voltaWrap.className='prev-volta';
              voltaWrap.setAttribute('data-v',_vn+'.');
              voltaWaitEnd=voltaHasMatchingEnd(segs,sgi);
            }
            (voltaWrap||row).appendChild(s);
            if(voltaWrap&&hasVoltaEnd(seg.n)){voltaWrap.classList.add('closed');row.appendChild(voltaWrap);voltaWrap=null;voltaWaitEnd=false;}
            else if(voltaWrap&&!voltaWaitEnd){row.appendChild(voltaWrap);voltaWrap=null;}
          });
          if(voltaWrap)row.appendChild(voltaWrap);
          if(!Array.isArray(line)&&line){
            var firstSlot=row.querySelector('.prev-seg.p-slot,.prev-seg');
            var nLyCount=firstSlot?firstSlot.querySelectorAll('.p-lyric').length:0;
            if(Array.isArray(line.lyricPrefix)&&line.lyricPrefix.length){
              row.insertBefore(choralBuildLyricPrefixCol(line.lyricPrefix,true,nLyCount,!!line.b),row.firstChild);
            }
            if(Array.isArray(line.lyricSuffix)&&line.lyricSuffix.length){
              row.appendChild(choralBuildLyricSuffixCol(line.lyricSuffix,true,nLyCount,!!line.b));
            }
            if(line.barNo!=null&&line.barNo!==''){
              choralAttachBarNo(row,line.barNo);
            }
          }
          le.appendChild(row); se.appendChild(le);
        });
        lbDiv.appendChild(se);
      });
      if(Array.isArray(song.sectionLabels)&&song.sectionLabels.length){
        attachFreeSectionLabels(lbDiv,song.sectionLabels);
      }
      lyricHlApply(lbDiv,song.id);
      scoreBuilt=true;
      scoreRevision++;
      if(!(opts&&opts.skipFit))scheduleFitRows();
    }
    function fitRows(){
      if(!lbDiv.isConnected||!lbDiv.parentNode)return;
      if(panel&&!panel.classList.contains('open'))return;
      if(staffOn)return;
      var pageEl=ensureScorePage();       // 幂等：把 lbDiv 套进 .sw-page（A4 纸）
      /* 纸要撑满卡片全宽：把 .sw-wrap 的左右 padding 吃掉(panel 负 margin)，
         panelInner 补回同样的正 margin 保持原宽。数值实测取自 computed style，各断点自动跟。 */
      syncPanelBleed();
      var host=panel;                     // 纸的宽度基准 = 撑到 wrap 全宽的 panel
      if(extraPages.length||pageBarEl||lbDiv.querySelectorAll('.sw-lline').length===0)reassembleScoreLines();
      resetScoreFit();
      normalizePreviewRowHeights();

      if(song.align==='strict')layoutStrictChordsAll(lbDiv,{skipTight:YE_JUSTIFY_ROWS});
      var chMinW=choralMeasureNaturalMaxWidth(lbDiv);
      if(YE_JUSTIFY_ROWS)justifyScoreRows(lbDiv.querySelectorAll('.sw-lrow'),chMinW?{targetWidth:chMinW}:undefined);
      var natural=measureNaturalScore();
      if(!natural)return;
      natural.height=relayoutRowExtras()||natural.height;

      var pageW=Math.max(1,host.clientWidth||natural.width);
      var pageH=pageW*A4_RATIO;
      var pScale=pageW/2000;
      var hdr=computeA4HeaderMetrics(song,song.title,false,null,{pageIndex:0,totalPages:1});
      var headerH2000=hdr.headerHeight;
      var footerH2000=hdr.footerHeight;
      var sidePad2000=64;
      var availW2000=2000-sidePad2000*2;
      var availH2000=Math.max(1,2000*A4_RATIO-headerH2000-footerH2000);
      var targetContentW=availW2000*pScale;
      var ch=Math.max(1,availH2000*pScale);
      var rowCount=lbDiv.querySelectorAll('.sw-lrow').length;
      var looseInnerW=Math.max(1,natural.width-24);
      var unspreadFill=(natural.height*(availW2000/looseInnerW))/availH2000;
      var hasChoral=!!lbDiv.querySelector('.sw-choral-row');
      var rowStretchMax=hasChoral?3.0:STRETCH_MAX;
      var MIN_READABLE_SCALE_2000=hasChoral?1.45:1.95;

      var lineEls=Array.prototype.slice.call(lbDiv.querySelectorAll('.sw-lline'));
      var hasExplicitBreak=lineEls.some(function(le,idx){return idx>0&&le.getAttribute('data-page-break')==='1';});
      var forceMultiPage=hasExplicitBreak;
      if(!forceMultiPage&&lineEls.length>1&&unspreadFill>1.005){
        var tightEstH=natural.height*0.85;
        var stretchLimitW=looseInnerW*rowStretchMax;
        var estSingleScale=Math.min(availW2000/looseInnerW,availH2000/Math.max(1,tightEstH));
        var estStretchedScale=Math.min(availW2000/Math.min(stretchLimitW,Math.max(looseInnerW,(tightEstH*availW2000)/availH2000)),availH2000/Math.max(1,tightEstH));
        if(Math.max(estSingleScale,estStretchedScale)<MIN_READABLE_SCALE_2000){
          forceMultiPage=true;
        }
      }

      function applySingleHeaderFoot(pg,pHdr,curLb,curPScale){
        var pgRect=pg.getBoundingClientRect();
        var rowRects=Array.prototype.map.call(curLb.querySelectorAll('.sw-lrow'),function(r){return r.getBoundingClientRect();}).filter(function(b){return b.width>0;});
        var minL=Infinity,maxR=-Infinity;
        for(var ri=0;ri<rowRects.length;ri++){
          if(rowRects[ri].left<minL)minL=rowRects[ri].left;
          if(rowRects[ri].right>maxR)maxR=rowRects[ri].right;
        }
        var scoreLeft2000=rowRects.length?Math.min(220,Math.max(40,(minL-pgRect.left)/curPScale)):sidePad2000;
        var scoreRight2000=rowRects.length?Math.min(220,Math.max(40,(pgRect.right-maxR)/curPScale)):sidePad2000;
        var keyText=['1='+curKey,song.timeSign||''].filter(Boolean).join('   ');
        scorePageRenderHeadFoot(pg,pHdr,{prefix:'sw-page',pScale:curPScale,sidePad:sidePad2000,scoreLeft:scoreLeft2000,scoreRight:scoreRight2000,keyText:keyText,bpm:song.bpm});
      }

      function renderMultiPage(){
        resetScoreFit(lbDiv);
        if(!hasExplicitBreak)lbDiv.classList.add('sw-a4-tight');
        normalizePreviewRowHeights(lbDiv);
        if(song.align==='strict')layoutStrictChordsAll(lbDiv,{skipTight:YE_JUSTIFY_ROWS});
        var baseChW=choralMeasureNaturalMaxWidth(lbDiv);
        if(YE_JUSTIFY_ROWS)justifyScoreRows(lbDiv.querySelectorAll('.sw-lrow'),baseChW?{targetWidth:baseChW}:undefined);
        var baseNat=measureNaturalScore(lbDiv);
        if(!baseNat)return false;
        baseNat.height=relayoutRowExtras(0,lbDiv)||baseNat.height;
        var baseInnerW=Math.max(1,baseNat.width-24);
        var rawBaseScale2000=availW2000/baseInnerW;
        var baseScale2000=hasChoral?Math.min(rawBaseScale2000,1.75):rawBaseScale2000;
        var hdrCont=computeA4HeaderMetrics(song,song.title,false,null,{pageIndex:1,totalPages:2});
        var contAvailH2000=Math.max(1,2000*A4_RATIO-hdrCont.headerHeight-hdrCont.footerHeight);
        var page1AvailNat=availH2000/baseScale2000;
        var contAvailNat=contAvailH2000/baseScale2000;
        var expCapRatio=hasExplicitBreak?Math.max(1,baseScale2000/MIN_READABLE_SCALE_2000):1;
        var allLinesNow=Array.prototype.slice.call(lbDiv.querySelectorAll('.sw-lline'));
        var prevSec=-1,prevBot=lbDiv.getBoundingClientRect().top;
        var lineItems=allLinesNow.map(function(le,idx){
          var si=parseInt(le.getAttribute('data-sec-idx'),10)||0;
          var secStart=si!==prevSec;
          var se=le.closest('.sw-lsec');
          var sn=secStart&&se?se.querySelector('.sw-lsec-name'):null;
          var secHeadH=(sn&&sn.style.display!=='none')?(sn.getBoundingClientRect().height+6):0;
          var lr=le.getBoundingClientRect();
          var spanH=Math.max(1,lr.bottom-(secStart&&sn&&sn.style.display!=='none'?sn.getBoundingClientRect().top:lr.top));
          var gapH=idx>0?Math.max(0,lr.top-prevBot):0;
          prevBot=Math.max(prevBot,lr.bottom);
          prevSec=si;
          return {el:le,si:si,secStart:secStart,secHeadH:secHeadH,secHeadIncluded:secStart,secGap:idx>0&&secStart?Math.min(20,gapH):4,height:spanH,pageBreak:idx>0&&le.getAttribute('data-page-break')==='1'};
        });
        var pageGroups=scorePagePartitionLines(lineItems,{
          page1AvailH:page1AvailNat*expCapRatio,
          contAvailH:contAvailNat*expCapRatio,
          auto:!hasExplicitBreak
        });
        if(pageGroups.length<=1)return false;

        var totalPages=pageGroups.length;
        var builtPages=[pageEl],builtLbs=[lbDiv];
        for(var p=1;p<totalPages;p++){
          var eLb=div('sw-lb sw-lb-zoomable');
          eLb.dataset.pageIndex=String(p);
          var ePg=createPageShell(eLb,true);
          pagesHost.appendChild(ePg);
          extraPages.push(ePg);
          builtPages.push(ePg);
          builtLbs.push(eLb);
        }
        var seenSecOnRender={};
        builtLbs.forEach(function(curLb){curLb.innerHTML='';});
        pageGroups.forEach(function(idxs,pIdx){
          var targetLb=builtLbs[pIdx];
          var curSi=-1,curSec=null;
          idxs.forEach(function(iIdx){
            var it=lineItems[iIdx];
            if(it.si!==curSi){
              curSi=it.si;
              curSec=document.createElement('div');
              curSec.className='sw-lsec';
              var firstTime=!seenSecOnRender[it.si];
              seenSecOnRender[it.si]=true;
              if(firstTime){
                var sn=document.createElement('div');
                sn.className='sw-lsec-name';
                var sm=sectionMetaCache[it.si];
                sn.textContent=sm?sm.name:'';
                if(sm&&sm.hidden)sn.style.display='none';
                curSec.appendChild(sn);
              }
              targetLb.appendChild(curSec);
            }
            curSec.appendChild(it.el);
          });
        });

        function runMultiLayout(tight){
          var maxNatW=0;
          builtLbs.forEach(function(curLb){
            resetScoreFit(curLb);
            if(tight)curLb.classList.add('sw-a4-tight');
            normalizePreviewRowHeights(curLb);
            if(song.align==='strict')layoutStrictChordsAll(curLb,{skipTight:YE_JUSTIFY_ROWS});
            curLb.querySelectorAll('.sw-lrow').forEach(function(row){
              var pd=row.style.display,pw=row.style.width;
              row.style.display='inline-flex';row.style.width='max-content';
              var rw=Math.max(row.scrollWidth,row.offsetWidth);
              if(rw>maxNatW)maxNatW=rw;
              row.style.display=pd;row.style.width=pw;
            });
          });
          if(!maxNatW)return null;
          var sharedNatW=maxNatW+24;
          var allChMinW=choralMeasureNaturalMaxWidth(pagesHost);
          if(allChMinW>maxNatW){maxNatW=allChMinW;sharedNatW=maxNatW+24;}
          if(YE_JUSTIFY_ROWS){
            builtLbs.forEach(function(curLb){
              justifyScoreRows(curLb.querySelectorAll('.sw-lrow'),{targetWidth:maxNatW,ratio:STRETCH_RATIO});
            });
          }
          builtLbs.forEach(function(curLb){
            curLb.style.width=sharedNatW+'px';
            if(song.align==='strict')curLb.querySelectorAll('.sw-lrow').forEach(connectStrictBeams);
            else curLb.querySelectorAll('.sec-label-holder').forEach(function(h){if(h.cecpPlaceSecLabel)h.cecpPlaceSecLabel();});
          });
          layoutStrictArcsAll(pagesHost);
          builtLbs.forEach(function(curLb){
            positionVoltaRails(curLb);
            choralLayoutExtras(curLb,hasChoral?{targetWidth:maxNatW}:undefined);
            resolveStrictLabelCollisions(curLb);
            layoutFreeSectionLabels(curLb);
          });
          var heights=builtLbs.map(function(curLb){return curLb.scrollHeight||1;});
          return {sharedNatW:sharedNatW,heights:heights};
        }

        var mp=runMultiLayout(false);
        if(!mp)return false;
        var pageHdrs=builtPages.map(function(_,idx){return computeA4HeaderMetrics(song,song.title,false,null,{pageIndex:idx,totalPages:totalPages});});
        var pageAvails=pageHdrs.map(function(h){return Math.max(1,2000*A4_RATIO-h.headerHeight-h.footerHeight);});
        function calcScale(state){
          var iW=Math.max(1,state.sharedNatW-24);
          var sc=targetContentW/iW;
          for(var i=0;i<state.heights.length;i++){
            sc=Math.min(sc,(pageAvails[i]*pScale)/state.heights[i]);
          }
          return sc;
        }
        var sharedScale=calcScale(mp);
        if(sharedScale/pScale<availW2000/Math.max(1,mp.sharedNatW-24)*0.96){
          mp=runMultiLayout(true)||mp;
          sharedScale=calcScale(mp);
        }
        sharedScale=Math.min(sharedScale,SHORT_MAX_SCALE*pScale);
        if(!isFinite(sharedScale)||sharedScale<=0)sharedScale=1;

        builtPages.forEach(function(pg,idx){
          var curLb=builtLbs[idx];
          var pHdr=pageHdrs[idx];
          var pAvail2000=pageAvails[idx];
          var curNatH=mp.heights[idx];
          var curRowCount=curLb.querySelectorAll('.sw-lrow').length;
          var unspreadH2000=curNatH*(sharedScale/pScale);
          var isShortPage=unspreadH2000/pAvail2000<0.74;
          var offY=pHdr.headerHeight*pScale;
          if(isShortPage){
            var slack2000=Math.max(0,pAvail2000-unspreadH2000);
            var topGap2000=Math.min(54,slack2000*0.06);
            var botGap2000=Math.max(120,Math.min(240,slack2000*0.22));
            var maxExtra=Math.max(0,curRowCount-1)*185;
            var tgtH2000=unspreadH2000+Math.min(Math.max(0,slack2000-topGap2000-botGap2000),maxExtra);
            fillScoreHeight(curNatH,tgtH2000*pScale/sharedScale,curLb);
            offY=(pHdr.headerHeight+topGap2000)*pScale;
          }else{
            var tgtH2000=Math.max(0,pAvail2000-24);
            if(unspreadH2000<tgtH2000)fillScoreHeight(curNatH,tgtH2000*pScale/sharedScale,curLb);
          }
          layoutFreeSectionLabels(curLb);
          pg.style.width=pageW.toFixed(1)+'px';
          pg.style.height=pageH.toFixed(1)+'px';
          pg.dataset.scoreMode=isShortPage?'short':'full';
          var offX=(pageW-mp.sharedNatW*sharedScale)/2;
          curLb.style.transformOrigin='left top';
          curLb.style.transform='translate('+offX.toFixed(1)+'px,'+offY.toFixed(1)+'px) scale('+sharedScale+')';
          curLb.style.width=mp.sharedNatW+'px';
          applySingleHeaderFoot(pg,pHdr,curLb,pScale);
        });

        pageBarEl=scorePageBuildNavBar(totalPages,{
          initialMode:pageViewMode,
          onMode:function(nextMode){pageViewMode=nextMode;syncPageViewMode();},
          onPage:function(nextIdx,mode){
            pageViewIdx=nextIdx;
            syncPageViewMode();
            if(mode==='scroll'&&builtPages[nextIdx])builtPages[nextIdx].scrollIntoView({behavior:'smooth',block:'start'});
          },
          onExportCurrent:async function(curIdx){
            var tgtPage=builtPages[curIdx];
            if(!tgtPage||isExportingScore)return;
            isExportingScore=true;
            var wasHidden=tgtPage.hidden;
            tgtPage.hidden=false;
            try{
              await waitFontsForExport();
              await waitPaint2();
              await exportRenderedScorePng([tgtPage],{title:song.title||'transpose',song:song,key:curKey,pageIndex:curIdx,totalPages:totalPages});
            }catch(err){
              try{console.error('[YouthEngine] export single page failed',err);}catch(_){}
            }finally{
              tgtPage.hidden=wasHidden;
              isExportingScore=false;
            }
          }
        });
        pagesHost.insertBefore(pageBarEl,pageEl);
        syncPageViewMode();
        return true;
      }

      if(forceMultiPage){
        if(renderMultiPage())return;
        reassembleScoreLines();
        resetScoreFit();
        normalizePreviewRowHeights();
        if(song.align==='strict')layoutStrictChordsAll(lbDiv,{skipTight:YE_JUSTIFY_ROWS});
        var reChW=choralMeasureNaturalMaxWidth(lbDiv);
        if(YE_JUSTIFY_ROWS)justifyScoreRows(lbDiv.querySelectorAll('.sw-lrow'),reChW?{targetWidth:reChW}:undefined);
        natural=measureNaturalScore();
        if(!natural)return;
        natural.height=relayoutRowExtras()||natural.height;
      }

      var isShort=rowCount>0&&unspreadFill<0.74;
      if(isShort){
        if(targetContentW/looseInnerW>SHORT_MAX_SCALE*pScale){
          var labelMarksShort=secLabelsSnapshot(lbDiv);
          var shortTargetW=Math.min((2000-sidePad2000*2)/SHORT_MAX_SCALE,looseInnerW*1.35);
          if(YE_JUSTIFY_ROWS&&shortTargetW>looseInnerW+1){
            justifyScoreRowsClear(lbDiv);
            if(song.align==='strict')layoutStrictChordsAll(lbDiv,{skipTight:YE_JUSTIFY_ROWS});
            var chMinWShort=Math.max(shortTargetW,choralMeasureNaturalMaxWidth(lbDiv));
            justifyScoreRows(lbDiv.querySelectorAll('.sw-lrow'),{targetWidth:chMinWShort,ratio:STRETCH_RATIO});
            if(hasChoral)choralLayoutExtras(lbDiv,{targetWidth:chMinWShort});
            var shortNat=measureNaturalScore();
            if(shortNat)natural=shortNat;
            natural.height=relayoutRowExtras(hasChoral?chMinWShort:0)||natural.height;
          }
          secLabelsRestore(labelMarksShort);
          natural.height=lbDiv.scrollHeight||natural.height;
        }else{
          resolveStrictLabelCollisions(lbDiv);
          natural.height=lbDiv.scrollHeight||natural.height;
        }
      }else if(looseInnerW*ch<natural.height*targetContentW){
        var labelMarks=secLabelsSnapshot(lbDiv);  // 压紧/拉宽前记下段落标记指着哪一拍、离音符多高
        lbDiv.classList.add('sw-a4-tight');
        normalizePreviewRowHeights();
        choralResetLayout(lbDiv);
        var tightNat=measureNaturalScore();
        if(tightNat)natural=tightNat;
        natural.height=relayoutRowExtras()||natural.height;
        var tightInnerW=Math.max(1,natural.width-24);
        var targetW=Math.min((natural.height*targetContentW)/ch,tightInnerW*rowStretchMax);
        if(YE_JUSTIFY_ROWS&&targetW>tightInnerW+1){
          justifyScoreRowsClear(lbDiv);
          if(song.align==='strict')layoutStrictChordsAll(lbDiv,{skipTight:YE_JUSTIFY_ROWS});
          var chTightW=Math.max(targetW,choralMeasureNaturalMaxWidth(lbDiv));
          justifyScoreRows(lbDiv.querySelectorAll('.sw-lrow'),{targetWidth:chTightW,ratio:STRETCH_RATIO});
          if(hasChoral)choralLayoutExtras(lbDiv,{targetWidth:chTightW});
          var wideNat=measureNaturalScore();
          if(wideNat)natural=wideNat;
          natural.height=relayoutRowExtras(hasChoral?chTightW:0)||natural.height;
        }
        secLabelsRestore(labelMarks);          // 段落标记放回原来那一拍并避让(只动 relative 定位，不影响排版)
        natural.height=lbDiv.scrollHeight||natural.height;
        var curInnerW=Math.max(1,natural.width-24);
        var postTargetW=Math.min((natural.height*targetContentW)/ch,tightInnerW*rowStretchMax);
        if(YE_JUSTIFY_ROWS&&postTargetW>curInnerW+2){
          lbDiv.querySelectorAll('[data-sl-pad]').forEach(function(el){
            el.style.paddingTop='';
            el.style.paddingBottom='';
            el.removeAttribute('data-sl-pad');
          });
          justifyScoreRowsClear(lbDiv);
          if(song.align==='strict')layoutStrictChordsAll(lbDiv,{skipTight:YE_JUSTIFY_ROWS});
          var chPostW=Math.max(postTargetW,choralMeasureNaturalMaxWidth(lbDiv));
          justifyScoreRows(lbDiv.querySelectorAll('.sw-lrow'),{targetWidth:chPostW,ratio:STRETCH_RATIO});
          if(hasChoral)choralLayoutExtras(lbDiv,{targetWidth:chPostW});
          var postNat=measureNaturalScore();
          if(postNat)natural=postNat;
          natural.height=relayoutRowExtras(hasChoral?chPostW:0)||natural.height;
          secLabelsRestore(labelMarks);
          natural.height=lbDiv.scrollHeight||natural.height;
        }
      }else{
        resolveStrictLabelCollisions(lbDiv);
        natural.height=lbDiv.scrollHeight||natural.height;
      }

      /* 单参数 scale = 等比：横竖同一个比例，简谱/和弦/歌词的形状与对位一律不变。 */
      var innerW=Math.max(1,natural.width-24);
      var scale=Math.min(targetContentW/innerW,ch/natural.height,isShort?SHORT_MAX_SCALE*pScale:Infinity);
      if(!isFinite(scale)||scale<=0)scale=1;

      var offY=headerH2000*pScale;
      if(isShort){
        var unspreadH2000=natural.height*(scale/pScale);
        var slack2000=Math.max(0,availH2000-unspreadH2000);
        var topGap2000=Math.min(54,slack2000*0.06);
        var botGap2000=Math.max(120,Math.min(240,slack2000*0.22));
        var gapBudget2000=Math.max(0,slack2000-topGap2000-botGap2000);
        var maxExtraTotal2000=Math.max(0,rowCount-1)*185;
        var targetH2000=unspreadH2000+Math.min(gapBudget2000,maxExtraTotal2000);
        natural.height=fillScoreHeight(natural.height,targetH2000*pScale/scale);
        offY=(headerH2000+topGap2000)*pScale;
      }else{
        var targetH2000=Math.max(0,availH2000-24);
        if(natural.height*(scale/pScale)<targetH2000){
          natural.height=fillScoreHeight(natural.height,targetH2000*pScale/scale);
        }
      }
      layoutFreeSectionLabels(lbDiv);

      pageEl.style.width=pageW.toFixed(1)+'px';
      pageEl.style.height=pageH.toFixed(1)+'px';
      pageEl.dataset.scoreMode=isShort?'short':'full';
      var offX=(pageW-natural.width*scale)/2;
      lbDiv.style.transformOrigin='left top';
      lbDiv.style.transform='translate('+offX.toFixed(1)+'px,'+offY.toFixed(1)+'px) scale('+scale+')';
      lbDiv.style.width=natural.width+'px';

      applySingleHeaderFoot(pageEl,hdr,lbDiv,pScale);
    }

    exportBtn.addEventListener('click',async function(){
      if(exportBtn.disabled) return;
      exportBtn.disabled=true;
      exportBtn.style.opacity='.65';
      isExportingScore=true;
      setExportButtonState('生成中...');
      var exportOpts={
        title:song.title||'transpose',
        key:curKey,
        song:song,
        a4:true,
        bgColor:'#ffffff',
        tight:true,
        width:Math.max(560,Math.ceil(wrap.getBoundingClientRect().width||0)||900)
      };
      var hasStructuredScore=Array.isArray(song.sections)&&song.sections.some(function(sec){return Array.isArray(sec.lines)&&sec.lines.length;});
      var panelWasOpen=panel.classList.contains('open');
      var wasWeFitting=panel.classList.contains('we-fitting');
      var prevTransition=panel.style.transition;
      var prevAnimation=panel.style.animation;
      var prevDisplay=panel.style.display;
      var prevHeight=panel.style.height;
      var prevMaxHeight=panel.style.maxHeight;
      var prevOverflow=panel.style.overflow;
      var prevOpacity=panel.style.opacity;
      var prevLbTransition=lbDiv.style.transition;
      var prevLbOpacity=lbDiv.style.opacity;
      var curPageRef=null,prevPageTransition='';
      var tmpImgPages=[];
      var prevPageHiddenStates=[],prevPageTransList=[],allPagesRef=[];
      var restorePanel=function(){
        if(!panelWasOpen)panel.classList.remove('open');
        if(wasWeFitting)panel.classList.add('we-fitting');
        panel.style.display=prevDisplay;
        panel.style.height=prevHeight;
        panel.style.maxHeight=prevMaxHeight;
        panel.style.overflow=prevOverflow;
        panel.style.opacity=prevOpacity;
        panel.style.animation=prevAnimation;
        lbDiv.style.opacity=prevLbOpacity;
        lbDiv.style.transition=prevLbTransition;
        if(curPageRef)curPageRef.style.transition=prevPageTransition;
        allPagesRef.forEach(function(p,i){p.style.transition=prevPageTransList[i]||'';p.hidden=!!prevPageHiddenStates[i];});
        syncPageViewMode();
        void panel.offsetHeight;
        panel.style.transition=prevTransition;
        tmpImgPages.forEach(function(n){try{n.remove();}catch(_){}});
        tmpImgPages=[];
      };
      try{
        var pages=[],onRetryPrepare=null;
        try{
          if(!hasStructuredScore&&!staffOn){
            if(!scoreImages.length)throw new Error('no rendered score page');
            for(var si=0;si<scoreImages.length;si++){
              var fig=document.createElement('figure');
              fig.className='ml-score-image-page';
              fig.style.cssText='position:fixed;left:-20000px;top:0;width:794px;margin:0;padding:0;background:#fff;z-index:-1;pointer-events:none;';
              var tmpImg=document.createElement('img');
              tmpImg.src=scoreImages[si];
              tmpImg.style.cssText='display:block;width:100%;height:auto;';
              fig.appendChild(tmpImg);
              wrap.appendChild(fig);
              tmpImgPages.push(fig);
              await ensureExportImgLoaded(tmpImg);
            }
            await waitFontsForExport();
            await waitPaint2();
            pages=tmpImgPages.slice();
          }else{
            panel.style.transition='none';
            panel.style.animation='none';
            panel.style.display='block';
            panel.style.height='auto';
            panel.style.maxHeight='none';
            panel.style.overflow='visible';
            panel.style.opacity='1';
            lbDiv.style.transition='none';
            lbDiv.style.opacity='1';
            if(!panelWasOpen)panel.classList.add('open');
            if(wasWeFitting)panel.classList.remove('we-fitting');
            if(staffOn){
              if(!staffPanel.querySelector('.ml-staff-page svg'))await renderStaff(true);
              else if(staffRenderPending)await staffRenderPending;
              await waitFontsForExport();
              await waitPaint2();
              pages=Array.prototype.slice.call(staffPanel.querySelectorAll('.ml-staff-page'));
              onRetryPrepare=async function(){
                await waitFontsForExport(2500);
                await renderStaff(true);
                await waitPaint2();
                return Array.prototype.slice.call(staffPanel.querySelectorAll('.ml-staff-page'));
              };
            }else{
              cancelAnimationFrame(fitRaf);
              fitRaf=0;
              curPageRef=ensureScorePage();
              allPagesRef=getScorePages();
              prevPageHiddenStates=allPagesRef.map(function(p){return p.hidden;});
              prevPageTransList=allPagesRef.map(function(p){return p.style.transition;});
              prevPageTransition=curPageRef.style.transition;
              allPagesRef.forEach(function(p){p.style.transition='none';p.classList.remove('is-fitting');p.hidden=false;});
              if(!scoreBuilt)renderScore({skipFit:true});
              await waitFontsForExport();
              var curW=panelInner.clientWidth||panel.clientWidth||0;
              if(!panelWasOpen||!lastFitSignature||lastFitSignature!==curW+':'+scoreRevision||curPageRef.classList.contains('is-fitting')||!lbDiv.style.transform.includes('scale(')){
                applyFittedScore(true);
              }
              pages=getScorePages();
              pages.forEach(function(p){p.hidden=false;p.classList.remove('is-fitting');var plb=p.querySelector('.sw-lb');if(plb){plb.style.transition='none';plb.style.opacity='1';}});
              await waitPaint2();
              onRetryPrepare=async function(){
                await waitFontsForExport(2500);
                applyFittedScore(true);
                var nextPages=getScorePages();
                nextPages.forEach(function(p){p.hidden=false;p.classList.remove('is-fitting');var plb=p.querySelector('.sw-lb');if(plb)plb.style.opacity='1';});
                await waitPaint2();
                return nextPages;
              };
            }
          }
          if(!pages.length||pages.some(function(p){return !p;}))throw new Error('no rendered score page');
          await exportRenderedScorePng(pages,{title:song.title||'transpose',song:song,key:curKey,onRetryPrepare:onRetryPrepare});
        }finally{
          if(restorePanel){restorePanel();restorePanel=null;}
        }
        setExportButtonState('已下载');
      }catch(err){
        if(err&&String(err.message||'').indexOf('score export incomplete')===0){
          setExportButtonState('下载失败');
          try{ console.error('[YouthEngine] export verification failed',err); }catch(_){}
        }else{
          try{ console.warn('[YouthEngine] rendered export failed, fallback to fitted clone',err); }catch(_){}
          try{
            if(!hasStructuredScore)throw err;
            if(!scoreBuilt)renderScore({skipFit:true});
            await exportSongAsFittedPng(lbDiv,exportOpts).catch(function(err2){
              try{ console.warn('[YouthEngine] fitted export failed, fallback to legacy single image',err2); }catch(_){}
              return exportTransposePanel(lbDiv,exportOpts);
            });
            setExportButtonState('已下载');
          }catch(err3){
            setExportButtonState('下载失败');
            try{ console.error('[YouthEngine] export transpose image failed',err3); }catch(_){}
          }
        }
      }finally{
        isExportingScore=false;
        if(restorePanel){restorePanel();restorePanel=null;}
        setTimeout(function(){
          exportBtn.disabled=false;
          exportBtn.style.opacity='';
          setExportButtonState('下载图片');
        },1200);
      }
    });

    updateTranspositionInfo();
    var viewportResizeTimer=0;
    var onViewportChange=function(){
      if(isExportingScore||!scoreBuilt||staffOn||!panel.classList.contains('open'))return;
      clearTimeout(viewportResizeTimer);
      viewportResizeTimer=setTimeout(function(){
        if(isExportingScore||!scoreBuilt||staffOn||!panel.classList.contains('open'))return;
        var w=panelInner.clientWidth||panel.clientWidth||0;
        if(w&&Math.abs(w-observedWidth)>=1)scheduleFitRows();
      },120);
    };
    var vv=window.visualViewport;
    var fitObs=new ResizeObserver(function(){
      if(isExportingScore||!scoreBuilt||staffOn||!panel.classList.contains('open'))return;
      var w=panelInner.clientWidth||panel.clientWidth||0;
      if(w&&Math.abs(w-observedWidth)>=1)scheduleFitRows();
    });
    fitObs.observe(panelInner);
    window.addEventListener('resize',onViewportChange,{passive:true});
    window.addEventListener('orientationchange',onViewportChange,{passive:true});
    if(vv){
      vv.addEventListener('resize',onViewportChange,{passive:true});
    }
    if(document.fonts&&document.fonts.ready){
      document.fonts.ready.then(function(){
        if(!isExportingScore&&lbDiv.isConnected&&scoreBuilt&&panel.classList.contains('open')&&!staffOn){
          lastFitSignature='';
          scheduleFitRows(true);
        }
      }).catch(function(){});
    }
    return wrap;
  }

  /* ══════════════ Metronome ══════════════ */
  function buildMetro(defBpm) {
    var metro = div('sw-metro');
    metro.innerHTML = `
      <span class="mleaf">🌿</span><span class="mleaf">🌿</span>
      <div class="mbg">${defBpm}</div>
      <span class="mleaf">🌿</span><span class="mleaf">🌿</span>
      <div class="msettings">
        <div class="mrow">
          <button class="mminus">−</button>
          <input class="mbpm" type="number" min="30" max="300" value="${defBpm}">
          <button class="mplus">＋</button>
        </div>
        <div class="mrow">
          <button class="mreset">重置</button>
          <button class="mstop-btn">停止</button>
        </div>
        <div class="mrow mrow-vol">
          <span class="mvol-icon">\u{1F50A}</span>
          <input class="mvol" type="range" min="0" max="200" step="5">
          <span class="mvol-val"></span>
        </div>
      </div>`;

    var bpm=defBpm,step=0,playing=false,timer=null,audioCtx=null,settingsOpen=false,pressTimer=null;
    var leaves=metro.querySelectorAll('.mleaf');
    var mbg=metro.querySelector('.mbg');
    var msettings=metro.querySelector('.msettings');
    var minput=metro.querySelector('.mbpm');

    function metroVolPct(){try{var v=parseInt(localStorage.getItem('cecp-metro-vol'),10);if(isFinite(v)&&v>=0&&v<=200)return v;}catch(_){}return 100;}
    function playClick(){var vol=metroVolPct();if(vol<=0)return;if(!audioCtx)audioCtx=new(window.AudioContext||window.webkitAudioContext)();var o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type='triangle';o.frequency.value=step===0?900:700;g.gain.value=(step===0?.2:.14)*(vol/100);o.connect(g);g.connect(audioCtx.destination);o.start();o.stop(audioCtx.currentTime+0.035);}
    function tick(){leaves.forEach(function(l){l.classList.remove('active')});leaves[step].classList.add('active');playClick();step=(step+1)%4;}
    function mstart(){mstop();step=0;tick();timer=setInterval(tick,60000/bpm);playing=true;}
    function mstop(){if(timer)clearInterval(timer);timer=null;playing=false;leaves.forEach(function(l){l.classList.remove('active')});}
    function setBpm(v){bpm=Math.min(300,Math.max(30,v||defBpm));mbg.textContent=bpm;minput.value=bpm;if(playing)mstart();}

    metro.addEventListener('click',function(e){if(e.target.closest('.msettings')||settingsOpen)return;playing?mstop():mstart();});
    function openS(){msettings.classList.add('open');settingsOpen=true;}
    function cancelP(){clearTimeout(pressTimer);}
    metro.addEventListener('touchstart',function(){pressTimer=setTimeout(openS,500);},{passive:true});
    metro.addEventListener('touchend',cancelP,{passive:true});
    metro.addEventListener('touchmove',cancelP,{passive:true});
    metro.addEventListener('mousedown',function(){pressTimer=setTimeout(openS,500);});
    metro.addEventListener('mouseup',cancelP);
    metro.addEventListener('mouseleave',cancelP);
    var mvol=metro.querySelector('.mvol');
    var mvolVal=metro.querySelector('.mvol-val');
    var mvolIcon=metro.querySelector('.mvol-icon');
    function refreshVolUi(){var v=metroVolPct();mvol.value=v;mvolVal.textContent=v+'%';mvolIcon.textContent=v===0?'\u{1F507}':'\u{1F50A}';}
    mvol.addEventListener('input',function(e){e.stopPropagation();try{localStorage.setItem('cecp-metro-vol',String(Math.max(0,Math.min(200,parseInt(mvol.value,10)||0))));}catch(_){}refreshVolUi();});
    mvol.addEventListener('click',function(e){e.stopPropagation();});
    refreshVolUi();
    metro.querySelector('.mminus').onclick=function(e){e.stopPropagation();setBpm(bpm-1);};
    metro.querySelector('.mplus').onclick=function(e){e.stopPropagation();setBpm(bpm+1);};
    metro.querySelector('.mreset').onclick=function(e){e.stopPropagation();setBpm(defBpm);};
    metro.querySelector('.mstop-btn').onclick=function(e){e.stopPropagation();mstop();};
    minput.addEventListener('change',function(e){e.stopPropagation();setBpm(parseInt(minput.value,10));});
    minput.addEventListener('click',function(e){e.stopPropagation();});
    document.addEventListener('click',function(e){if(!metro.contains(e.target)){msettings.classList.remove('open');settingsOpen=false;}});
    return metro;
  }

  /* ══════════════ Lightbox ══════════════ */
  function initLightbox() {
    if (document.getElementById('ym-lb-overlay')) return;
    var ov = div('sw-lb-overlay');
    ov.id = 'ym-lb-overlay';
    ov.innerHTML = '<div class="sw-lb-box" role="dialog" aria-modal="true"><button class="sw-lb-close">✕</button><button class="sw-lb-nav prev">‹</button><img class="sw-lb-img" alt="score"><button class="sw-lb-nav next">›</button></div>';
    document.body.appendChild(ov);

    var lbImg=ov.querySelector('.sw-lb-img');
    var btnClose=ov.querySelector('.sw-lb-close');
    var btnPrev=ov.querySelector('.sw-lb-nav.prev');
    var btnNext=ov.querySelector('.sw-lb-nav.next');
    var list=[],idx=0,isOpen=false;

    function getImgs(clicked){
      var scope=(clicked&&clicked.closest&&clicked.closest('.sw-score'))||document;
      return Array.from(scope.querySelectorAll('.sw-score img, img')).filter(function(i){return i&&i.src&&i.style.display!=='none';});
    }
    function syncNav(){var s=list.length>1;btnPrev.style.display=s?'':'none';btnNext.style.display=s?'':'none';}
    function showImg(i){if(!list.length)return;idx=(i+list.length)%list.length;lbImg.src=list[idx].src;}
    function lbOpen(img){
      list=getImgs(img);idx=Math.max(0,list.indexOf(img));
      // 统一用 CECP-SCORE-ZOOM 图片查看器(捏合/平移/翻页/点退出), 跟移调谱放大同款体验
      if(window.CecpZoom&&window.CecpZoom.openImage){window.CecpZoom.openImage(list.map(function(i){return i.src;}),idx,list);return;}
      showImg(idx);syncNav();ov.classList.add('open');document.body.style.overflow='hidden';isOpen=true;   // 兜底: 旧 lightbox
    }
    function lbClose(){ov.classList.remove('open');document.body.style.overflow='';isOpen=false;}

    btnClose.onclick=function(e){e.stopPropagation();lbClose();};
    btnPrev.onclick=function(e){e.stopPropagation();if(list.length>1)showImg(idx-1);};
    btnNext.onclick=function(e){e.stopPropagation();if(list.length>1)showImg(idx+1);};
    ov.addEventListener('click',function(e){if(e.target===ov)lbClose();});
    document.addEventListener('keydown',function(e){if(!isOpen)return;if(e.key==='Escape')lbClose();if(e.key==='ArrowLeft'&&list.length>1)showImg(idx-1);if(e.key==='ArrowRight'&&list.length>1)showImg(idx+1);});
    document.addEventListener('click',function(e){var img=e.target.closest('.sw-score img');if(img)lbOpen(img);});
    var sx=0,sy=0,moved=false;
    ov.addEventListener('touchstart',function(e){if(!isOpen)return;sx=e.touches[0].clientX;sy=e.touches[0].clientY;moved=false;},{passive:true});
    ov.addEventListener('touchmove',function(){moved=true;},{passive:true});
    ov.addEventListener('touchend',function(e){if(!isOpen||!moved)return;var t=e.changedTouches[0];if(!t)return;var dx=t.clientX-sx;if(Math.abs(dx)<40||Math.abs(dx)<Math.abs(t.clientY-sy))return;if(dx<0&&list.length>1)showImg(idx+1);else if(list.length>1)showImg(idx-1);},{passive:true});
  }

  /* ══════════════ Built-in Player (compact architectural card) ══════════════ */
  function buildAPlayer(song) {
    if (!song.mp3) return div('');

    if (!buildAPlayer._cssInjected) {
      buildAPlayer._cssInjected = true;
      var s = document.createElement('style');
      s.textContent = [
        '.ym-pl{--ym-pl-accent:var(--ym-sec-songs,var(--ym-accent));--ym-pl-on-accent:#FFFFFF;display:flex;flex-direction:column;gap:11px;width:100%;box-sizing:border-box;padding:14px 16px;margin:10px 0 18px;border-radius:12px;border:1px solid var(--ym-line);background:radial-gradient(300px 140px at 0% 0%,color-mix(in srgb,var(--ym-pl-accent) 18%,transparent),transparent 72%),var(--ym-bg-elevated);box-shadow:var(--ym-sh);color:var(--ym-ink);overflow:hidden;transition:border-color .25s var(--ym-ease);}',
        '@media(prefers-color-scheme:dark){.ym-pl{--ym-pl-on-accent:#11141A;box-shadow:none;}}',
        '.ym-pl.playing{border-color:color-mix(in srgb,var(--ym-pl-accent) 44%,var(--ym-line));}',
        '.ym-pl-top{display:flex;align-items:center;gap:12px;min-width:0;}',
        '.ym-pl-cover-wrap{flex:0 0 48px;width:48px;height:48px;border-radius:8px;border:1px solid var(--ym-line);background:var(--ym-soft);overflow:hidden;display:flex;align-items:center;justify-content:center;}',
        '.ym-pl-cover{width:100%;height:100%;display:flex;align-items:center;justify-content:center;font-size:18px;color:var(--ym-ink3);}',
        '.ym-pl-cover img{width:100%;height:100%;object-fit:cover;display:block;}',
        '.ym-pl-info{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:3px;}',
        '.ym-pl-title-row{display:flex;align-items:center;gap:8px;min-width:0;}',
        '.ym-pl-title{font-family:var(--ym-serif);font-size:15px;font-weight:600;color:var(--ym-ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:1.25;}',
        '.ym-pl-artist{font-size:12px;color:var(--ym-ink3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:1.2;}',
        '.ym-pl-spectrum{display:inline-flex;align-items:flex-end;gap:2.5px;height:12px;flex:0 0 auto;color:var(--ym-pl-accent);opacity:0;transition:opacity .2s var(--ym-ease);}',
        '.ym-pl.playing .ym-pl-spectrum{opacity:1;}',
        '.ym-pl-spectrum i{width:2.5px;height:100%;border-radius:2px;background:currentColor;transform-origin:bottom center;transform:scaleY(.3);}',
        '.ym-pl.playing .ym-pl-spectrum i{animation:ym-spectrum .95s ease-in-out infinite;}',
        '.ym-pl-spectrum i:nth-child(2){animation-delay:.12s}.ym-pl-spectrum i:nth-child(3){animation-delay:.24s}.ym-pl-spectrum i:nth-child(4){animation-delay:.08s}',
        '@keyframes ym-spectrum{0%,100%{transform:scaleY(.3)}45%{transform:scaleY(1)}70%{transform:scaleY(.55)}}',
        '.ym-pl-controls{display:inline-flex;align-items:center;gap:4px;flex:0 0 auto;}',
        '.ym-pl-btn{display:inline-flex;align-items:center;justify-content:center;width:32px;height:32px;padding:0;border-radius:8px;border:1px solid transparent;background:transparent;color:var(--ym-ink2);cursor:pointer;font-family:inherit;font-size:12px;font-weight:600;transition:background-color .16s var(--ym-ease),color .16s var(--ym-ease),border-color .16s var(--ym-ease),transform .15s var(--ym-ease);}',
        '.ym-pl-btn:active{transform:scale(.94);}',
        '@media(hover:hover) and (pointer:fine){.ym-pl-btn:hover{color:var(--ym-ink);background:var(--ym-soft);}}',
        '.ym-pl-pp{width:36px;height:36px;border-radius:9px;background:var(--ym-pl-accent);color:var(--ym-pl-on-accent);}',
        '@media(hover:hover) and (pointer:fine){.ym-pl-pp:hover{background:var(--ym-pl-accent);color:var(--ym-pl-on-accent);opacity:.92;}}',
        '.ym-pl-lrc-tog{border-color:var(--ym-line);color:var(--ym-ink2);}',
        '.ym-pl-lrc-tog.on{background:color-mix(in srgb,var(--ym-pl-accent) 16%,transparent);border-color:color-mix(in srgb,var(--ym-pl-accent) 42%,transparent);color:var(--ym-pl-accent);}',
        '.ym-pl-bottom{display:flex;align-items:center;gap:10px;min-width:0;}',
        '.ym-pl-time{font-family:"DM Mono","SF Mono",ui-monospace,monospace;font-size:11.5px;color:var(--ym-ink3);font-variant-numeric:tabular-nums;min-width:34px;flex:0 0 auto;line-height:1;}',
        '.ym-pl-time.dur{text-align:right;}',
        '.ym-pl-prog-wrap{flex:1 1 auto;min-width:0;padding:8px 0;cursor:pointer;touch-action:none;}',
        '.ym-pl-prog-bar{position:relative;height:4px;border-radius:4px;background:var(--ym-soft);overflow:visible;}',
        '.ym-pl-prog-fill{position:relative;height:100%;width:0%;border-radius:4px;background:linear-gradient(90deg,var(--ym-pl-accent),color-mix(in srgb,var(--ym-pl-accent) 76%,#fff));transition:width .12s linear;}',
        '.ym-pl-prog-fill::after{content:"";position:absolute;right:-5px;top:50%;width:10px;height:10px;border-radius:3px;background:var(--ym-pl-accent);transform:translateY(-50%) scale(0);opacity:0;transition:transform .16s var(--ym-ease),opacity .16s var(--ym-ease);box-shadow:0 0 0 2px var(--ym-bg-elevated),0 1px 4px rgba(0,0,0,.3);}',
        '.ym-pl-prog-wrap:hover .ym-pl-prog-fill::after,.ym-pl-prog-wrap.dragging .ym-pl-prog-fill::after{transform:translateY(-50%) scale(1);opacity:1;}',
        '.ym-pl-prog-wrap.dragging .ym-pl-prog-fill{transition:none;}',
        '.ym-pl-vol-wrap{display:inline-flex;align-items:center;gap:6px;margin-left:4px;padding-left:10px;border-left:1px solid var(--ym-line-soft);width:92px;flex:0 0 auto;color:var(--ym-ink3);}',
        '.ym-pl-vol-wrap svg{flex:0 0 auto;display:block;}',
        '.ym-pl-vol{flex:1;min-width:0;-webkit-appearance:none;appearance:none;height:3px;border-radius:4px;background:var(--ym-soft);outline:none;cursor:pointer;}',
        '.ym-pl-vol::-webkit-slider-thumb{-webkit-appearance:none;width:10px;height:10px;border-radius:3px;background:var(--ym-ink2);cursor:pointer;}',
        '.ym-pl-lrc-panel{position:relative;max-height:0;opacity:0;overflow:hidden;border-top:0 solid var(--ym-line-soft);padding-top:0;margin-top:0;scrollbar-width:none;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;transition:max-height .32s var(--ym-ease-spring),opacity .22s var(--ym-ease),padding-top .28s var(--ym-ease),margin-top .28s var(--ym-ease);-webkit-mask-image:linear-gradient(to bottom,transparent 0%,#000 18%,#000 82%,transparent 100%);mask-image:linear-gradient(to bottom,transparent 0%,#000 18%,#000 82%,transparent 100%);}',
        '.ym-pl-lrc-panel::-webkit-scrollbar{display:none;}',
        '.ym-pl-lrc-panel.open{max-height:156px;opacity:1;overflow-y:auto;border-top-width:1px;padding-top:8px;margin-top:2px;}',
        '.ym-pl-lrc-inner{display:flex;flex-direction:column;gap:4px;padding:48px 0 56px;}',
        '.ym-pl-lrc-line{font-size:13.5px;line-height:1.55;padding:5px 10px;border-radius:7px;border-left:2px solid transparent;color:var(--ym-ink3);cursor:pointer;user-select:none;transition:color .24s var(--ym-ease),background-color .24s var(--ym-ease),border-color .24s var(--ym-ease),font-weight .2s;}',
        '.ym-pl-lrc-line:hover{color:var(--ym-ink2);}',
        '.ym-pl-lrc-line.active{color:var(--ym-ink);background:color-mix(in srgb,var(--ym-pl-accent) 14%,transparent);border-left-color:var(--ym-pl-accent);font-size:14.5px;font-weight:600;}',
        '@media(max-width:640px){.ym-pl{padding:12px 13px;gap:9px;border-radius:11px;}.ym-pl-top{gap:10px;}.ym-pl-cover-wrap{width:44px;height:44px;flex-basis:44px;}.ym-pl-btn{width:30px;height:30px;}.ym-pl-pp{width:34px;height:34px;}.ym-pl-vol-wrap{display:none;}}',
        '@media(prefers-reduced-motion:reduce){.ym-pl.playing .ym-pl-spectrum i{animation:none!important;}.ym-pl-lrc-panel,.ym-pl-prog-fill::after{transition:none!important;}}',
      ].join('');
      document.head.appendChild(s);
    }

    var wrap = div('ym-pl');
    function applyPlayerAccent(src) {
      if (!src) return;
      var probe = new Image();
      probe.crossOrigin = 'anonymous';
      probe.onload = function(){
        try {
          var c = document.createElement('canvas'), sz = 32;
          c.width = sz; c.height = sz;
          var ctx = c.getContext('2d', { willReadFrequently: true });
          if (!ctx) return;
          ctx.drawImage(probe, 0, 0, sz, sz);
          var data = ctx.getImageData(0, 0, sz, sz).data;
          var r = 0, g = 0, b = 0, n = 0;
          for (var i = 0; i < data.length; i += 16) {
            var a = data[i + 3], rr = data[i], gg = data[i + 1], bb = data[i + 2];
            var mx = Math.max(rr, gg, bb), mn = Math.min(rr, gg, bb);
            if (a < 80 || mx < 28 || mn > 235 || mx - mn < 16) continue;
            r += rr; g += gg; b += bb; n++;
          }
          if (!n) return;
          r = Math.round(r / n); g = Math.round(g / n); b = Math.round(b / n);
          var lum = 0.299 * r + 0.587 * g + 0.114 * b;
          var isDark = !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
          if (isDark && lum < 130) {
            var boost = Math.min(2.1, 145 / Math.max(lum, 24));
            r = Math.min(255, Math.round(r * boost));
            g = Math.min(255, Math.round(g * boost));
            b = Math.min(255, Math.round(b * boost));
          } else if (!isDark && lum > 170) {
            var scale = 140 / lum;
            r = Math.round(r * scale);
            g = Math.round(g * scale);
            b = Math.round(b * scale);
          }
          var finalLum = 0.299 * r + 0.587 * g + 0.114 * b;
          wrap.style.setProperty('--ym-pl-accent', 'rgb(' + r + ',' + g + ',' + b + ')');
          wrap.style.setProperty('--ym-pl-on-accent', finalLum > 152 ? '#11141A' : '#FFFFFF');
        } catch (_) {}
      };
      probe.src = src;
    }
    if (song.cover) applyPlayerAccent(song.cover);

    // top row: square cover + song meta + inline spectrum + compact controls
    var topRow = div('ym-pl-top');
    var coverWrap = div('ym-pl-cover-wrap');
    var coverEl = div('ym-pl-cover');
    if (song.cover) {
      var img = document.createElement('img'); img.src = song.cover; img.alt = '';
      coverEl.appendChild(img);
    } else { coverEl.textContent = '♪'; }
    coverWrap.appendChild(coverEl);

    var info = div('ym-pl-info');
    var titleRow = div('ym-pl-title-row');
    var titleEl = div('ym-pl-title'); titleEl.textContent = song.title || '';
    var spectrum = div('ym-pl-spectrum');
    spectrum.setAttribute('aria-hidden', 'true');
    spectrum.innerHTML = '<i></i><i></i><i></i><i></i>';
    titleRow.appendChild(titleEl);
    titleRow.appendChild(spectrum);
    var artistEl = div('ym-pl-artist'); artistEl.textContent = song.artist || '';
    info.appendChild(titleRow);
    info.appendChild(artistEl);

    function mkBtn(svgPath, w, h, label, extraCls) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'ym-pl-btn' + (extraCls ? ' ' + extraCls : '');
      b.setAttribute('aria-label', label);
      if (svgPath) b.innerHTML = '<svg width="'+w+'" height="'+h+'" viewBox="0 0 24 24" fill="currentColor">'+svgPath+'</svg>';
      return b;
    }
    var btnBack = mkBtn('<path d="M12 5V1L7 6l5 5V7c3.31 0 6 2.69 6 6s-2.69 6-6 6-6-2.69-6-6H4c0 4.42 3.58 8 8 8s8-3.58 8-8-3.58-8-8-8z"/><text x="12" y="15.5" text-anchor="middle" font-size="5.5" fill="currentColor" font-family="system-ui,sans-serif" font-weight="600">15</text>',15,15,'后退15秒');
    var btnPlay = mkBtn('<path d="M8 5.14v14l11-7-11-7z"/>',16,16,'播放','ym-pl-pp');
    var btnFwd = mkBtn('<path d="M12 5V1l5 5-5 5V7c-3.31 0-6 2.69-6 6s2.69 6 6 6 6-2.69 6-6h2c0 4.42-3.58 8-8 8s-8-3.58-8-8 3.58-8 8-8z"/><text x="12" y="15.5" text-anchor="middle" font-size="5.5" fill="currentColor" font-family="system-ui,sans-serif" font-weight="600">15</text>',15,15,'前进15秒');
    var btnLrc = mkBtn('',0,0,'同步歌词','ym-pl-lrc-tog');
    btnLrc.textContent = '词';
    btnLrc.setAttribute('aria-expanded', 'false');
    btnLrc.style.display = 'none';

    var controls = div('ym-pl-controls');
    controls.appendChild(btnBack);
    controls.appendChild(btnPlay);
    controls.appendChild(btnFwd);
    controls.appendChild(btnLrc);

    topRow.appendChild(coverWrap);
    topRow.appendChild(info);
    topRow.appendChild(controls);
    wrap.appendChild(topRow);

    // bottom row: time · scrub bar · duration · compact desktop volume
    var bottomRow = div('ym-pl-bottom');
    var curEl = document.createElement('span'); curEl.className = 'ym-pl-time'; curEl.textContent = '0:00';
    var progWrap = div('ym-pl-prog-wrap');
    var progBar = div('ym-pl-prog-bar');
    var progFill = div('ym-pl-prog-fill');
    progBar.appendChild(progFill);
    progWrap.appendChild(progBar);
    var durEl = document.createElement('span'); durEl.className = 'ym-pl-time dur'; durEl.textContent = '0:00';
    bottomRow.appendChild(curEl);
    bottomRow.appendChild(progWrap);
    bottomRow.appendChild(durEl);

    var isTouchDevice = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
    if (!isTouchDevice) {
      var volWrap = div('ym-pl-vol-wrap');
      var volIcon = document.createElement('span');
      volIcon.setAttribute('aria-hidden', 'true');
      volIcon.innerHTML = '<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0 0 14 7.97v8.05c1.48-.73 2.5-2.25 2.5-4.02z"/></svg>';
      var volSlider = document.createElement('input');
      volSlider.className = 'ym-pl-vol'; volSlider.type = 'range'; volSlider.min = '0'; volSlider.max = '1'; volSlider.step = '0.02'; volSlider.value = '1';
      volSlider.setAttribute('aria-label', '音量');
      volWrap.appendChild(volIcon); volWrap.appendChild(volSlider);
      volSlider.oninput = function(){ audio.volume = parseFloat(volSlider.value); };
      bottomRow.appendChild(volWrap);
    }
    wrap.appendChild(bottomRow);

    // collapsible synced lyrics drawer
    var lrcPanel = div('ym-pl-lrc-panel');
    var lrcInner = div('ym-pl-lrc-inner');
    lrcPanel.appendChild(lrcInner);
    wrap.appendChild(lrcPanel);

    // audio engine（挂进 wrap：不可见，但让宿主页面能 querySelector 到以便暂停）
    var audio = document.createElement('audio');
    audio.preload = 'none';
    audio.src = song.mp3;
    audio.style.display = 'none';   // display:none 不影响播放，避免成为可见 flex item
    wrap.appendChild(audio);
    var lrcData = [], lrcIdx = -1, lineEls = [], lrcUserHoldUntil = 0, syncRaf = 0;

    function fmt(s) { var m=Math.floor(s/60),ss=Math.floor(s%60); return m+':'+(ss<10?'0':'')+ss; }
    function parseLrc(text) {
      var lines = [];
      var tagRe = /\[(\d+):(\d{1,2})(?:[.:](\d{1,3}))?\]/g;
      String(text || '').replace(/^\uFEFF/, '').split(/\r?\n/).forEach(function(raw){
        var times = [], m;
        tagRe.lastIndex = 0;
        while ((m = tagRe.exec(raw)) !== null) {
          var frac = m[3] ? Number('0.' + m[3]) : 0;
          times.push(parseInt(m[1], 10) * 60 + parseInt(m[2], 10) + frac);
        }
        if (!times.length) return;
        var txt = raw.replace(/\[[^\]]*\]/g, '').trim();
        if (!txt) return;
        times.forEach(function(t){ lines.push({ time: t, text: txt }); });
      });
      return lines.sort(function(a,b){ return a.time - b.time; });
    }
    function scrollToActiveLrc(instant) {
      if (lrcIdx < 0 || !lrcPanel.classList.contains('open')) return;
      var targetLine = lineEls[lrcIdx];
      if (!targetLine) return;
      var panelH = lrcPanel.clientHeight || lrcPanel.offsetHeight || 0;
      if (!panelH) return;
      var panelRect = lrcPanel.getBoundingClientRect();
      var lineRect = targetLine.getBoundingClientRect();
      var targetTop = (lineRect.top - panelRect.top) + lrcPanel.scrollTop - (panelH - lineRect.height) / 2;
      targetTop = Math.max(0, Math.min(Math.max(0, lrcPanel.scrollHeight - panelH), targetTop));
      var reduceM = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      if (instant || reduceM) {
        lrcPanel.scrollTop = targetTop;
      } else if (lrcPanel.scrollTo) {
        try { lrcPanel.scrollTo({ top: targetTop, behavior: 'smooth' }); }
        catch (_) { lrcPanel.scrollTop = targetTop; }
      } else {
        lrcPanel.scrollTop = targetTop;
      }
    }
    function renderLrc() {
      lrcInner.innerHTML = '';
      lineEls = [];
      lrcPanel.scrollTop = 0;
      lrcData.forEach(function(l,i){
        var d = document.createElement('div'); d.className = 'ym-pl-lrc-line' + (i===0 ? ' active' : ''); d.textContent = l.text;
        d.onclick = function(){
          lrcUserHoldUntil = 0;
          audio.currentTime = l.time;
          updateProgress();
          highlightLrc(true);
        };
        lrcInner.appendChild(d);
        lineEls.push(d);
      });
      lrcIdx = lrcData.length ? 0 : -1;
      if (lrcData.length) {
        btnLrc.style.display = '';
        highlightLrc(true);
      }
    }
    function highlightLrc(force) {
      if (!lrcData.length) return;
      var t = audio.currentTime || 0, idx = 0;
      for (var i = 0; i < lrcData.length; i++) {
        if (lrcData[i].time <= t + 0.12) idx = i;
        else break;
      }
      if (idx === lrcIdx && !force) return;
      if (idx !== lrcIdx) {
        lrcIdx = idx;
        for (var j = 0; j < lineEls.length; j++) {
          lineEls[j].classList.toggle('active', j === idx);
        }
      }
      if (lrcPanel.classList.contains('open') && (force || Date.now() >= lrcUserHoldUntil)) {
        scrollToActiveLrc(!!force);
      }
    }
    function markUserLrcScroll() {
      lrcUserHoldUntil = Date.now() + 2500;
    }
    lrcPanel.addEventListener('wheel', markUserLrcScroll, { passive: true });
    lrcPanel.addEventListener('touchstart', markUserLrcScroll, { passive: true });

    function updateBtn() {
      btnPlay.innerHTML = audio.paused
        ? '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.14v14l11-7-11-7z"/></svg>'
        : '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M6 5h3v14H6V5zm9 0h3v14h-3V5z"/></svg>';
    }
    function updateProgress() {
      var dur = audio.duration||0, cur = audio.currentTime||0;
      if (!draggingProg) {
        curEl.textContent = fmt(cur);
        progFill.style.width = (dur ? cur/dur*100 : 0) + '%';
      }
      durEl.textContent = fmt(dur);
      highlightLrc(false);
    }
    function tickSync() {
      syncRaf = 0;
      if (!wrap.isConnected || audio.paused || audio.ended) return;
      updateProgress();
      syncRaf = requestAnimationFrame(tickSync);
    }
    function startSyncLoop() {
      if (!syncRaf && window.requestAnimationFrame) syncRaf = requestAnimationFrame(tickSync);
    }
    function stopSyncLoop() {
      if (syncRaf && window.cancelAnimationFrame) cancelAnimationFrame(syncRaf);
      syncRaf = 0;
    }

    audio.addEventListener('timeupdate', updateProgress);
    audio.addEventListener('loadedmetadata', updateProgress);
    audio.addEventListener('seeked', function(){ updateProgress(); highlightLrc(true); });
    audio.addEventListener('play', function(){ wrap.classList.add('playing'); updateBtn(); startSyncLoop(); });
    audio.addEventListener('pause', function(){ wrap.classList.remove('playing'); updateBtn(); stopSyncLoop(); });
    audio.addEventListener('ended', function(){ wrap.classList.remove('playing'); updateBtn(); stopSyncLoop(); });

    btnPlay.onclick = function(){ audio.paused ? audio.play().catch(function(){}) : audio.pause(); };
    btnBack.onclick = function(){ lrcUserHoldUntil = 0; audio.currentTime = Math.max(0, audio.currentTime-15); updateProgress(); highlightLrc(true); };
    btnFwd.onclick = function(){ lrcUserHoldUntil = 0; audio.currentTime = Math.min(audio.duration||0, audio.currentTime+15); updateProgress(); highlightLrc(true); };
    lrcPanel.addEventListener('transitionend', function(e){
      if (e && e.propertyName === 'max-height' && lrcPanel.classList.contains('open')) scrollToActiveLrc(true);
    });
    btnLrc.onclick = function(){
      var nextOpen = !lrcPanel.classList.contains('open');
      lrcPanel.classList.toggle('open', nextOpen);
      btnLrc.classList.toggle('on', nextOpen);
      btnLrc.setAttribute('aria-expanded', String(nextOpen));
      if (nextOpen) {
        lrcUserHoldUntil = 0;
        highlightLrc(true);
        if (window.requestAnimationFrame) requestAnimationFrame(function(){ scrollToActiveLrc(true); });
        setTimeout(function(){ scrollToActiveLrc(true); }, 180);
        setTimeout(function(){ scrollToActiveLrc(true); }, 360);
      }
    };
    // seek on click & drag scrub
    var draggingProg = false;
    function seekToClientX(clientX) {
      if (!audio.duration) return;
      var r = progBar.getBoundingClientRect();
      if (!r.width) return;
      var pct = Math.max(0, Math.min(1, (clientX - r.left) / r.width));
      lrcUserHoldUntil = 0;
      progFill.style.width = (pct * 100) + '%';
      curEl.textContent = fmt(pct * audio.duration);
      audio.currentTime = pct * audio.duration;
      highlightLrc(true);
    }
    progWrap.addEventListener('pointerdown', function(e){
      if (!audio.duration) return;
      draggingProg = true;
      progWrap.classList.add('dragging');
      if (progWrap.setPointerCapture) try { progWrap.setPointerCapture(e.pointerId); } catch (_) {}
      seekToClientX(e.clientX);
    });
    progWrap.addEventListener('pointermove', function(e){
      if (!draggingProg) return;
      seekToClientX(e.clientX);
    });
    function stopProgDrag(){
      if (!draggingProg) return;
      draggingProg = false;
      progWrap.classList.remove('dragging');
    }
    progWrap.addEventListener('pointerup', stopProgDrag);
    progWrap.addEventListener('pointercancel', stopProgDrag);

    // load lrc
    if (song.lrc) {
      fetch(song.lrc).then(function(r){return r.text();}).then(function(text){
        lrcData = parseLrc(text); renderLrc();
      }).catch(function(){});
    }

    return wrap;
  }

  /* ══════════════ Build all sections ══════════════ */
  function buildSongs(songsArg) {
    var songs = songsArg || (C && C.songs) || [];
    if (!songs.length) return el('p',{class:'ym-meta',text:'本周暂无诗歌安排'});

    var wrap   = div('ym-songs-wrap');
    var tabBar = div('ym-song-tabs');
    var panels = [];
    var songIndicator = null;

    songs.forEach(function(song, i){

      /* 复制图标（点击只复制，不切换 tab）*/
      var copyIcon = el('span',{class:'ym-song-tab-copy',title:'复制歌名',
        html:'<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>'
      });
      copyIcon.addEventListener('click', function(e){
        e.stopPropagation();
        ymCopyText(song.title).then(function(){
          ymShowToast('已复制「' + song.title + '」');
          var old = copyIcon.innerHTML;
          copyIcon.innerHTML = '&#10003;'; copyIcon.style.color = '#16a34a';
          setTimeout(function(){ copyIcon.innerHTML = old; copyIcon.style.color = ''; }, 1200);
        }).catch(function(){
          ymShowToast('复制失败，请手动复制');
        });
      });

      /* Tab 按钮：序号 + 歌名 + 复制 */
      var tab = el('button',{class:'ym-song-tab'+(i===0?' active':'')});
      tab.appendChild(el('span',{class:'ym-song-tab-num',text:(i+1<10?'0':'')+(i+1)}));
      tab.appendChild(el('span',{class:'ym-song-tab-title',text:song.title}));
      tab.appendChild(copyIcon);
      tabBar.appendChild(tab);

      /* 内容面板：播放器 + 移调卡 */
      var panel = div('ym-song-panel'+(i===0?' active':''));
      panel.appendChild(buildAPlayer(song));
      panel.appendChild(buildSongCard(song));
      wrap.appendChild(panel);

      panels.push({tab:tab, panel:panel});

      /* 切换逻辑 */
      tab.addEventListener('click', function(){
        panels.forEach(function(p){
          p.tab.classList.remove('active');
          p.panel.classList.remove('active');
        });
        tab.classList.add('active');
        panel.classList.add('active');
        panel.querySelectorAll('.ym-reveal').forEach(function(r){ r.classList.add('in'); });
        if (songIndicator) songIndicator.sync(tab);
        if (tabBar.scrollWidth > tabBar.clientWidth + 2) {
          var reduceM = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
          var targetLeft = Math.max(0, tab.offsetLeft - (tabBar.clientWidth - tab.offsetWidth) / 2);
          tabBar.scrollTo({ left: targetLeft, behavior: reduceM ? 'auto' : 'smooth' });
        }
      });
    });

    songIndicator = attachSlidingIndicator(tabBar, '.ym-song-tab', 'ym-song-indicator', {trackY: true});
    wrap.insertBefore(tabBar, wrap.firstChild);
    return wrap;
  }

  /* ══════════════ Bible widget (self-contained Youth editorial HBW) ══════════════ */
  var _bibleModule = (function () {
    var WORKER = 'https://bible.cecp.workers.dev';
    var API_BASE = WORKER.replace(/\/$/, '');
    var LS_PREFIX = 'HBW::';
    var PREFS_KEY = 'HBW::ym-bible-prefs';
    var PRIMARY_LOCAL = 'CUNPSS';
    var PRIMARY_YV = 'YV:';
    var DEFAULT_PRIMARY = PRIMARY_LOCAL;

    var CFI = function (p, cls) {
      return '<svg class="cfi' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + p + '</svg>';
    };
    var ICONS = {
      book: CFI('<path d="M12 6.4C10.4 5.3 8.3 5 6 5.2 4.9 5.3 4 6.2 4 7.3v9.5c0 1 .9 1.8 2 1.7 2-.2 4.3.1 6 1.3 1.7-1.2 4-1.5 6-1.3 1.1.1 2-.7 2-1.7V7.3c0-1.1-.9-2-2-2.1-2.3-.2-4.4.1-6 1.2Z"/><path d="M12 6.4V18"/>'),
      copy: CFI('<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>'),
      cast: CFI('<path d="M3 19h.01"/><path d="M7 19a4 4 0 0 0 -4 -4"/><path d="M11 19a8 8 0 0 0 -8 -8"/><path d="M15 19h3a2 2 0 0 0 2 -2v-10a2 2 0 0 0 -2 -2h-12a2 2 0 0 0 -2 2v1"/>'),
      max: CFI('<path d="M4 8v-2a2 2 0 0 1 2 -2h2"/><path d="M4 16v2a2 2 0 0 0 2 2h2"/><path d="M16 4h2a2 2 0 0 1 2 2v2"/><path d="M16 20h2a2 2 0 0 0 2 -2v-2"/>', 'cfi-max'),
      min: CFI('<path d="M15 19v-2a2 2 0 0 1 2 -2h2"/><path d="M15 5v2a2 2 0 0 0 2 2h2"/><path d="M5 15h2a2 2 0 0 1 2 2v2"/><path d="M5 9h2a2 2 0 0 0 2 -2v-2"/>', 'cfi-min'),
      x: CFI('<path d="M18 6l-12 12"/><path d="M6 6l12 12"/>'),
    };

    var DESIRED_T2 = [
      { code: '', label: '无第二译本' },
      { code: 'YV:36', label: 'CCB · 当代圣经 (简体)' },
      { code: 'YV:140', label: 'RCUVSS · 和合本修订版 (简体)' },
      { code: 'NR06', label: 'NR06 · Nuova Riveduta 2006 (Italiano)' },
      { code: 'ESV', label: 'ESV · English Standard Version' },
    ];

    var BOOKS = [
      {id:1,cn:'创世记',a:['csj']},{id:2,cn:'出埃及记',a:['caj']},{id:3,cn:'利未记',a:['lwj']},
      {id:4,cn:'民数记',a:['msj']},{id:5,cn:'申命记',a:['smj']},{id:6,cn:'约书亚记',a:['ysaj']},
      {id:7,cn:'士师记',a:['ssj']},{id:8,cn:'路得记',a:['ldj']},{id:9,cn:'撒母耳记上',a:['smesjs','smesj']},
      {id:10,cn:'撒母耳记下',a:['smesjx','smesx']},{id:11,cn:'列王纪上',a:['lwjs']},{id:12,cn:'列王纪下',a:['lwjx']},
      {id:13,cn:'历代志上',a:['ldzs']},{id:14,cn:'历代志下',a:['ldzx']},{id:15,cn:'以斯拉记',a:['yslj']},
      {id:16,cn:'尼希米记',a:['nxmj']},{id:17,cn:'以斯帖记',a:['ystj']},{id:18,cn:'约伯记',a:['ybj']},
      {id:19,cn:'诗篇',a:['sp']},{id:20,cn:'箴言',a:['zy']},{id:21,cn:'传道书',a:['cds']},
      {id:22,cn:'雅歌',a:['yg']},{id:23,cn:'以赛亚书',a:['ysys']},{id:24,cn:'耶利米书',a:['ylms']},
      {id:25,cn:'耶利米哀歌',a:['ylmag']},{id:26,cn:'以西结书',a:['yxjs']},{id:27,cn:'但以理书',a:['dyls']},
      {id:28,cn:'何西阿书',a:['hxas']},{id:29,cn:'约珥书',a:['yes']},{id:30,cn:'阿摩司书',a:['amss']},
      {id:31,cn:'俄巴底亚书',a:['ebdys']},{id:32,cn:'约拿书',a:['yns']},{id:33,cn:'弥迦书',a:['mjs']},
      {id:34,cn:'那鸿书',a:['nhs']},{id:35,cn:'哈巴谷书',a:['hbgs']},{id:36,cn:'西番雅书',a:['xfnys']},
      {id:37,cn:'哈该书',a:['hgs']},{id:38,cn:'撒迦利亚书',a:['sjlys']},{id:39,cn:'玛拉基书',a:['mljs']},
      {id:40,cn:'马太福音',a:['mtfy']},{id:41,cn:'马可福音',a:['mkfy']},{id:42,cn:'路加福音',a:['ljfy']},
      {id:43,cn:'约翰福音',a:['yhfy']},{id:44,cn:'使徒行传',a:['stxc']},{id:45,cn:'罗马书',a:['lms']},
      {id:46,cn:'哥林多前书',a:['gldqs']},{id:47,cn:'哥林多后书',a:['gldhs']},{id:48,cn:'加拉太书',a:['jlts']},
      {id:49,cn:'以弗所书',a:['yfss']},{id:50,cn:'腓立比书',a:['flbs']},{id:51,cn:'歌罗西书',a:['glxs']},
      {id:52,cn:'帖撒罗尼迦前书',a:['tslnjq']},{id:53,cn:'帖撒罗尼迦后书',a:['tslnjh']},{id:54,cn:'提摩太前书',a:['tmtqs']},
      {id:55,cn:'提摩太后书',a:['tmths']},{id:56,cn:'提多书',a:['tds']},{id:57,cn:'腓利门书',a:['flms2']},
      {id:58,cn:'希伯来书',a:['xbls']},{id:59,cn:'雅各书',a:['ygs']},{id:60,cn:'彼得前书',a:['bdqs']},
      {id:61,cn:'彼得后书',a:['bdhs']},{id:62,cn:'约翰一书',a:['yhys']},{id:63,cn:'约翰二书',a:['yhes']},
      {id:64,cn:'约翰三书',a:['yhss']},{id:65,cn:'犹大书',a:['yds']},{id:66,cn:'启示录',a:['qsl']},
    ];

    var BOOKNAME_EN = {1:'Genesis',2:'Exodus',3:'Leviticus',4:'Numbers',5:'Deuteronomy',6:'Joshua',7:'Judges',8:'Ruth',9:'1 Samuel',10:'2 Samuel',11:'1 Kings',12:'2 Kings',13:'1 Chronicles',14:'2 Chronicles',15:'Ezra',16:'Nehemiah',17:'Esther',18:'Job',19:'Psalms',20:'Proverbs',21:'Ecclesiastes',22:'Song of Songs',23:'Isaiah',24:'Jeremiah',25:'Lamentations',26:'Ezekiel',27:'Daniel',28:'Hosea',29:'Joel',30:'Amos',31:'Obadiah',32:'Jonah',33:'Micah',34:'Nahum',35:'Habakkuk',36:'Zephaniah',37:'Haggai',38:'Zechariah',39:'Malachi',40:'Matthew',41:'Mark',42:'Luke',43:'John',44:'Acts',45:'Romans',46:'1 Corinthians',47:'2 Corinthians',48:'Galatians',49:'Ephesians',50:'Philippians',51:'Colossians',52:'1 Thessalonians',53:'2 Thessalonians',54:'1 Timothy',55:'2 Timothy',56:'Titus',57:'Philemon',58:'Hebrews',59:'James',60:'1 Peter',61:'2 Peter',62:'1 John',63:'2 John',64:'3 John',65:'Jude',66:'Revelation'};
    var BOOKNAME_IT = {1:'Genesi',2:'Esodo',3:'Levitico',4:'Numeri',5:'Deuteronomio',6:'Giosuè',7:'Giudici',8:'Rut',9:'1 Samuele',10:'2 Samuele',11:'1 Re',12:'2 Re',13:'1 Cronache',14:'2 Cronache',15:'Esdra',16:'Neemia',17:'Ester',18:'Giobbe',19:'Salmi',20:'Proverbi',21:'Ecclesiaste',22:'Cantico dei Cantici',23:'Isaia',24:'Geremia',25:'Lamentazioni',26:'Ezechiele',27:'Daniele',28:'Osea',29:'Gioele',30:'Amos',31:'Abdia',32:'Giona',33:'Michea',34:'Naum',35:'Abacuc',36:'Sofonia',37:'Aggeo',38:'Zaccaria',39:'Malachia',40:'Matteo',41:'Marco',42:'Luca',43:'Giovanni',44:'Atti',45:'Romani',46:'1 Corinzi',47:'2 Corinzi',48:'Galati',49:'Efesini',50:'Filippesi',51:'Colossesi',52:'1 Tessalonicesi',53:'2 Tessalonicesi',54:'1 Timoteo',55:'2 Timoteo',56:'Tito',57:'Filemone',58:'Ebrei',59:'Giacomo',60:'1 Pietro',61:'2 Pietro',62:'1 Giovanni',63:'2 Giovanni',64:'3 Giovanni',65:'Giuda',66:'Apocalisse'};
    var USFM = {1:'GEN',2:'EXO',3:'LEV',4:'NUM',5:'DEU',6:'JOS',7:'JDG',8:'RUT',9:'1SA',10:'2SA',11:'1KI',12:'2KI',13:'1CH',14:'2CH',15:'EZR',16:'NEH',17:'EST',18:'JOB',19:'PSA',20:'PRO',21:'ECC',22:'SNG',23:'ISA',24:'JER',25:'LAM',26:'EZK',27:'DAN',28:'HOS',29:'JOL',30:'AMO',31:'OBA',32:'JON',33:'MIC',34:'NAM',35:'HAB',36:'ZEP',37:'HAG',38:'ZEC',39:'MAL',40:'MAT',41:'MRK',42:'LUK',43:'JHN',44:'ACT',45:'ROM',46:'1CO',47:'2CO',48:'GAL',49:'EPH',50:'PHP',51:'COL',52:'1TH',53:'2TH',54:'1TI',55:'2TI',56:'TIT',57:'PHM',58:'HEB',59:'JAS',60:'1PE',61:'2PE',62:'1JN',63:'2JN',64:'3JN',65:'JUD',66:'REV'};

    function escHtml(s) {
      return String(s == null ? '' : s)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }
    function t2LangKey(c) {
      c = String(c || '');
      if (!c) return '';
      if (c === 'NR06') return 'it';
      if (c === 'KJV' || c === 'ESV' || c === 'WEB') return 'en';
      return '';
    }
    function t2BookName(id, code) {
      var l = t2LangKey(code);
      if (l === 'it') return BOOKNAME_IT[id] || '';
      if (l === 'en') return BOOKNAME_EN[id] || '';
      return '';
    }
    function refText(ref, t2, dual) {
      var ex = (dual && t2) ? t2BookName(ref.book.id, t2) : '';
      var bp = ex ? (ref.book.cn + ' ' + ex) : ref.book.cn;
      if (ref.vStart == null) return bp + ' ' + ref.chapter;
      if (ref.vStart === ref.vEnd) return bp + ' ' + ref.chapter + ':' + ref.vStart;
      return bp + ' ' + ref.chapter + ':' + ref.vStart + '-' + ref.vEnd;
    }

    function stripAcc(s) {
      try { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
      catch (e) { return String(s || ''); }
    }
    function bookKey(s) {
      return stripAcc(String(s || '')).trim().toLowerCase()
        .replace(/[．.]/g, '')
        .replace(/[\u3000]/g, ' ')
        .replace(/[''"]/g, '')
        .replace(/[，,]/g, ' ')
        .replace(/[：:]/g, ' ')
        .replace(/\s+/g, ' ').trim();
    }

    var aliasMap = new Map();
    function addAlias(key, b) {
      var k = bookKey(key);
      if (!k) return;
      aliasMap.set(k, b);
      if (k.indexOf(' ') >= 0) aliasMap.set(k.replace(/\s+/g, ''), b);
    }
    BOOKS.forEach(function (b) {
      (b.a || []).forEach(function (x) { addAlias(x, b); });
      addAlias(b.cn, b);
      addAlias(BOOKNAME_EN[b.id], b);
      addAlias(BOOKNAME_IT[b.id], b);
      if (USFM[b.id]) {
        addAlias(USFM[b.id], b);
        addAlias(String(USFM[b.id]).toLowerCase(), b);
      }
    });

    function san(s) {
      return String(s || '').replace(/[\u3000]/g, ' ').replace(/[，,]/g, ' ').replace(/[：:]/g, ' ').replace(/\s+/g, ' ').trim();
    }
    function parseRef(input) {
      var raw = bookKey(san(input));
      var tk = raw.split(' ').filter(Boolean);
      if (tk.length < 2) return { ok: false, err: '格式：经卷/书名 章 起节 终节（终节可省略）例：csj 1 3 7 / Genesis 1 3 7' };
      var book = null, bi = 1;
      var maxLen = Math.min(4, tk.length - 1);
      for (var len = maxLen; len >= 1; len--) {
        var key = tk.slice(0, len).join(' ');
        var b = aliasMap.get(key);
        if (b) { book = b; bi = len; break; }
        var key2 = tk.slice(0, len).join('');
        var b2 = aliasMap.get(key2);
        if (b2) { book = b2; bi = len; break; }
      }
      if (!book) return { ok: false, err: '找不到经卷缩写/名称：' + tk[0] };
      var ch = parseInt(tk[bi], 10);
      if (!(ch > 0)) return { ok: false, err: '章号不对：' + tk[bi] };
      var vs = null, ve = null;
      var t2 = tk[bi + 1];
      if (t2) {
        if (t2.indexOf('-') >= 0) {
          var parts = t2.split('-').map(function (x) { return parseInt(x, 10); });
          if (parts[0] > 0) vs = parts[0];
          if (parts[1] > 0) ve = parts[1];
        } else {
          var a = parseInt(t2, 10);
          if (a > 0) vs = a;
        }
      }
      var t3 = tk[bi + 2];
      if (t3 && vs != null) {
        var bEnd = parseInt(t3, 10);
        if (bEnd > 0) ve = bEnd;
      }
      if (vs != null && ve == null) ve = vs;
      return { ok: true, book: book, chapter: ch, vStart: vs, vEnd: ve, whole: vs == null };
    }
    function sliceRange(arr, ref) {
      if (ref.vStart == null || ref.vEnd == null) return arr || [];
      var a = ref.vStart, b = ref.vEnd;
      return (arr || []).filter(function (x) {
        var n = Number(x.verse);
        return Number.isFinite(n) && n >= a && n <= b;
      });
    }
    function mkRange(a, b) {
      var out = [];
      for (var i = a; i <= b; i++) out.push(i);
      return out;
    }

    function readJsonLS(key) {
      try { return JSON.parse(localStorage.getItem(key) || '{}'); } catch (e) { return {}; }
    }
    function writeJsonLS(key, obj) {
      try { localStorage.setItem(key, JSON.stringify(obj || {})); } catch (e) {}
    }
    function removeLS(key) {
      try { localStorage.removeItem(key); } catch (e) {}
    }

    async function fetchJson(url, ms) {
      var timeoutMs = ms || 9000;
      var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      var t = null;
      if (ctrl) t = setTimeout(function () { try { ctrl.abort(); } catch (_) {} }, timeoutMs);
      try {
        var r = await fetch(url, { cache: 'no-store', signal: ctrl ? ctrl.signal : undefined });
        if (!r.ok) {
          var tx = await r.text().catch(function () { return ''; });
          throw new Error(r.status + ' ' + tx.slice(0, 120));
        }
        return await r.json();
      } finally {
        if (t) clearTimeout(t);
      }
    }
    async function cfGet(trans, bookId, ch, ref) {
      var u = new URL(API_BASE + '/');
      u.searchParams.set('translations', (trans || []).join(','));
      u.searchParams.set('book', String(bookId));
      u.searchParams.set('chapter', String(ch));
      if (ref && ref.vStart != null && ref.vEnd != null) {
        u.searchParams.set('verses', mkRange(ref.vStart, ref.vEnd).join(','));
      }
      var j = await fetchJson(u.toString());
      if (j && j.ok) return j;
      if (j && j.translations) return { ok: true, data: j.translations };
      throw new Error((j && j.error) || 'CF失败');
    }

    var __bmReady = false;
    async function ensureBookMap() {
      if (__bmReady) return;
      var ck = 'HBW::BOOKMAP_CACHE';
      try {
        var c = JSON.parse(localStorage.getItem(ck) || 'null');
        if (c && c.idToPy) {
          BOOKS.forEach(function (b) {
            b.py = c.idToPy[String(b.id)] || b.py;
            if (b.py) addAlias(b.py, b);
          });
          __bmReady = true;
          return;
        }
      } catch (_) {}
      try {
        var j = await fetchJson(API_BASE + '/books');
        var bySN = j && j.data && j.data.bySN;
        if (!bySN) throw new Error('missing bySN');
        var m = {};
        Object.keys(bySN).forEach(function (sn) {
          var rec = bySN[sn] || {};
          if (rec.PY) m[String(sn)] = String(rec.PY);
        });
        BOOKS.forEach(function (b) {
          b.py = m[String(b.id)] || b.py;
          if (b.py) addAlias(b.py, b);
        });
        __bmReady = true;
        writeJsonLS(ck, { idToPy: m, at: Date.now() });
      } catch (e) {
        __bmReady = true;
      }
    }

    var BOLLS = {
      async par(trans, bookId, ch, verses) {
        var r = await fetch('https://bolls.life/get-parallel-verses/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ translations: trans, book: bookId, chapter: ch, verses: verses }),
        });
        if (!r.ok) throw new Error('bolls par ' + r.status);
        return r.json();
      },
      async txt(tr, bookId, ch) {
        var r = await fetch('https://bolls.life/get-text/' + encodeURIComponent(tr) + '/' + bookId + '/' + ch + '/');
        if (!r.ok) throw new Error('bolls txt ' + r.status);
        return r.json();
      },
    };

    var YV_PFXS = ['/proxy', ''];
    var __yvPfx = null;
    async function yvFetch(path) {
      var tries = __yvPfx ? [__yvPfx] : YV_PFXS;
      var le = null;
      for (var i = 0; i < tries.length; i++) {
        var p = tries[i];
        try {
          var r = await fetch(API_BASE + p + path);
          if (r.ok) { __yvPfx = p; return r.json(); }
          var t = await r.text().catch(function () { return ''; });
          le = Object.assign(new Error('YV ' + r.status + ' ' + t.slice(0, 80)), { __status: r.status });
        } catch (e) { le = e; }
      }
      throw le || new Error('YV失败');
    }
    function yvPID(ref) {
      var u = USFM[ref.book.id];
      if (!u) throw new Error('USFM缺失');
      if (ref.vStart == null) return u + '.' + ref.chapter;
      if (ref.vStart === ref.vEnd) return u + '.' + ref.chapter + '.' + ref.vStart;
      var parts = [];
      for (var v = ref.vStart; v <= ref.vEnd; v++) parts.push(u + '.' + ref.chapter + '.' + v);
      return parts.join('+');
    }
    function yvPassage(bId, pId) {
      return yvFetch('/v1/bibles/' + encodeURIComponent(bId) + '/passages/' + encodeURIComponent(pId) + '?format=text');
    }
    function yvNorm(j, ref) {
      var p = (j && j.data) || j;
      var st = (p && (p.verses || p.verse_objects)) || null;
      if (Array.isArray(st) && st.length) {
        return sliceRange(st.map(function (v) {
          return { verse: String(v.verse || v.number || v.verse_number || ''), text: String(v.text || v.content || '').trim() };
        }).filter(function (x) { return x.text; }), ref);
      }
      var raw = (p && typeof p.content === 'string') ? p.content
        : (p && typeof p.text === 'string') ? p.text
        : (p && Array.isArray(p.passages) && p.passages[0]) ? (p.passages[0].content || p.passages[0].text || '') : '';
      raw = String(raw || '').trim();
      if (!raw) return [];
      var raw2 = raw.replace(/\r/g, '\n').replace(/\n{2,}/g, '\n').trim();
      var parsed = [];
      raw2.split(/\n+/).map(function (s) { return s.trim(); }).filter(Boolean).forEach(function (l) {
        var m = l.match(/^(\d{1,3})[\s\u00A0]+(.+)$/);
        if (m) parsed.push({ verse: String(+m[1]), text: String(m[2]).trim() });
      });
      return parsed.length >= 2 ? sliceRange(parsed, ref) : [{ verse: '', text: raw2 }];
    }
    async function yvGet(bId, ref) {
      if (ref.vStart == null) return yvNorm(await yvPassage(bId, yvPID(ref)), ref);
      if (ref.vStart !== ref.vEnd) {
        var u = USFM[ref.book.id];
        var results = [];
        for (var v = ref.vStart; v <= ref.vEnd; v++) {
          try {
            var j = await yvPassage(bId, u + '.' + ref.chapter + '.' + v);
            var text = (j && typeof j.content === 'string') ? j.content.trim() : (j && typeof j.text === 'string') ? j.text.trim() : '';
            if (text) results.push({ verse: String(v), text: text });
          } catch (_) {}
        }
        if (results.length) return results;
      }
      try {
        var single = yvNorm(await yvPassage(bId, yvPID(ref)), ref);
        if (single && single.length) return single;
        throw new Error('空');
      } catch (e) {
        if (e.__status === 404 || e.__status === 400) {
          var u2 = USFM[ref.book.id];
          var all = yvNorm(await yvPassage(bId, u2 + '.' + ref.chapter), Object.assign({}, ref, { vStart: null, vEnd: null }));
          var s = sliceRange(all, ref);
          if (s && s.length) return s;
        }
        throw e;
      }
    }

    async function p1Fetch(primary, ref) {
      if (String(primary || '').indexOf(PRIMARY_YV) === 0) return yvGet(String(primary).slice(3), ref);
      var j = await cfGet(['CUNPSS'], ref.book.id, ref.chapter, ref);
      return sliceRange((j && j.data && j.data.CUNPSS) || [], ref).map(function (x) {
        return { verse: String(x.verse), text: String(x.text || '') };
      });
    }
    async function p2Fetch(t2, ref) {
      if (!t2) return [];
      if (String(t2).toUpperCase() === 'NR06') {
        var j = await cfGet(['NR06'], ref.book.id, ref.chapter, ref);
        return sliceRange((j && j.data && j.data.NR06) || [], ref).map(function (x) {
          return { verse: String(x.verse), text: String(x.text || '') };
        });
      }
      if (String(t2).indexOf('YV:') === 0) return yvGet(String(t2).slice(3), ref);
      if (ref.vStart != null && ref.vEnd != null) {
        var r = await BOLLS.par([t2], ref.book.id, ref.chapter, mkRange(ref.vStart, ref.vEnd));
        return ((r && r[0]) || []).map(function (x) { return { verse: String(x.verse || ''), text: String(x.text || '') }; });
      }
      var rt = await BOLLS.txt(t2, ref.book.id, ref.chapter);
      return (rt || []).map(function (x) { return { verse: String(x.verse || ''), text: String(x.text || '') }; });
    }

    function clean(s) { return String(s || '').replace(/\s{2,}/g, ' ').trim(); }
    function t2Lbl(code) {
      var f = DESIRED_T2.find(function (x) { return x.code === code; });
      return f ? f.label : (code || '无');
    }
    function shortT2Code(code) {
      if (!code) return '';
      if (code === 'YV:36') return 'CCB';
      if (code === 'YV:140') return 'RCUVSS';
      return code;
    }

    function renderLines(elBox, arr, isT2, limit) {
      elBox.innerHTML = '';
      arr = arr || [];
      if (!arr.length) {
        elBox.innerHTML = '<div class="hbw-help">（该译本此段经文暂无）</div>';
        return;
      }
      var use = limit && arr.length > limit ? arr.slice(0, limit) : arr;
      for (var i = 0; i < use.length; i++) {
        var v = use[i];
        var vn = (v && v.verse != null) ? String(v.verse) : '';
        var tx = clean(v && v.text);
        var d = document.createElement('div');
        d.className = 'hbw-line' + (isT2 ? ' hbw-t2' : '');
        d.innerHTML = vn ? '<span class="hbw-vn">' + escHtml(vn) + '</span><span>' + escHtml(tx) + '</span>' : '<span>' + escHtml(tx) + '</span>';
        elBox.appendChild(d);
      }
      if (limit && arr.length > limit) {
        var m = document.createElement('div');
        m.className = 'hbw-help';
        m.textContent = '… 共 ' + arr.length + ' 节，点击展开全文';
        elBox.appendChild(m);
      }
    }

    function renderParallelAligned(elBox, v1, v2) {
      elBox.innerHTML = '';
      v1 = v1 || [];
      v2 = v2 || [];
      if (!v1.length && !v2.length) {
        elBox.innerHTML = '<div class="hbw-help">（该段经文暂无）</div>';
        return;
      }
      var m1 = new Map(), m2 = new Map();
      v1.forEach(function (x) { var k = String(x && x.verse != null ? x.verse : ''); if (k !== '') m1.set(k, clean(x.text)); });
      v2.forEach(function (x) { var k = String(x && x.verse != null ? x.verse : ''); if (k !== '') m2.set(k, clean(x.text)); });
      var p1 = v1.filter(function (x) { return String(x && x.verse != null ? x.verse : '') === ''; }).map(function (x) { return clean(x.text); }).filter(Boolean).join('\n');
      var p2 = v2.filter(function (x) { return String(x && x.verse != null ? x.verse : '') === ''; }).map(function (x) { return clean(x.text); }).filter(Boolean).join('\n');
      if (p1 || p2) {
        var spanRow = document.createElement('div');
        spanRow.className = 'hbw-p-row hbw-p-span';
        spanRow.innerHTML = '<div class="hbw-p-cell hbw-p-span"><div class="hbw-p-line">' + escHtml(p1 || p2) + '</div></div>';
        elBox.appendChild(spanRow);
      }
      var order = [];
      var seen = new Set();
      var pushKey = function (k) { if (!k || seen.has(k)) return; seen.add(k); order.push(k); };
      v1.forEach(function (x) { pushKey(String(x && x.verse != null ? x.verse : '')); });
      v2.forEach(function (x) { pushKey(String(x && x.verse != null ? x.verse : '')); });
      if (order.every(function (k) { return /^\d+$/.test(k); })) {
        order.sort(function (a, b) { return Number(a) - Number(b); });
      }
      order.forEach(function (k) {
        var t1 = m1.get(k), t2 = m2.get(k);
        var row = document.createElement('div');
        row.className = 'hbw-p-row';
        var left = document.createElement('div');
        left.className = 'hbw-p-cell';
        left.innerHTML = t1
          ? '<div class="hbw-p-line"><span class="hbw-vn">' + escHtml(k) + '</span><span>' + escHtml(t1) + '</span></div>'
          : '<div class="hbw-p-line hbw-p-miss"><span class="hbw-vn">' + escHtml(k) + '</span><span>（此译本缺少该节）</span></div>';
        var right = document.createElement('div');
        right.className = 'hbw-p-cell';
        right.innerHTML = t2
          ? '<div class="hbw-p-line t2"><span class="hbw-vn">' + escHtml(k) + '</span><span>' + escHtml(t2) + '</span></div>'
          : '<div class="hbw-p-line t2 hbw-p-miss"><span class="hbw-vn">' + escHtml(k) + '</span><span>（此译本缺少该节）</span></div>';
        row.appendChild(left);
        row.appendChild(right);
        elBox.appendChild(row);
      });
    }

    function buildCands() {
      var out = [];
      BOOKS.forEach(function (b) {
        var al = new Set();
        var pushA = function (s) {
          var k = bookKey(s);
          if (!k) return;
          al.add(k);
          if (k.indexOf(' ') >= 0) al.add(k.replace(/\s+/g, ''));
        };
        (b.a || []).forEach(pushA);
        if (b.py) pushA(b.py);
        pushA(b.cn);
        pushA(BOOKNAME_EN[b.id]);
        pushA(BOOKNAME_IT[b.id]);
        if (USFM[b.id]) pushA(USFM[b.id]);
        al.forEach(function (code) { out.push({ id: b.id, cn: b.cn, code: code }); });
      });
      var seen = new Set();
      return out.filter(function (x) {
        var k = x.id + '::' + x.code;
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      });
    }
    var __CANDS = buildCands();
    function bestCands(prefix, lim) {
      var p = bookKey(prefix);
      if (!p) return [];
      var h = [];
      for (var i = 0; i < __CANDS.length; i++) {
        if (__CANDS[i].code.indexOf(p) === 0) h.push(__CANDS[i]);
      }
      h.sort(function (a, b) { return a.code.length - b.code.length; });
      return h.slice(0, lim || 10);
    }

    function setVH(modal) {
      try { modal.style.setProperty('--hbw-vh', Math.round((window.visualViewport && window.visualViewport.height) || window.innerHeight) + 'px'); } catch (_) {}
    }

    var __LY = 0;
    function lockScroll() {
      __LY = window.scrollY || document.documentElement.scrollTop || 0;
      var st = document.getElementById('hbw-lock-st');
      if (!st) { st = document.createElement('style'); st.id = 'hbw-lock-st'; document.head.appendChild(st); }
      st.textContent = 'html,body{overflow:hidden!important}';
    }
    function unlockScroll() {
      var st = document.getElementById('hbw-lock-st');
      if (!st) { st = document.createElement('style'); st.id = 'hbw-lock-st'; document.head.appendChild(st); }
      st.textContent = 'html,body{scroll-behavior:auto!important}';
      window.scrollTo(0, __LY);
      document.documentElement.scrollTop = __LY;
      document.body.scrollTop = __LY;
      setTimeout(function () { var elSt = document.getElementById('hbw-lock-st'); if (elSt) elSt.remove(); }, 120);
    }

    function bindDrag(modal, panel, handle) {
      if (handle.__hbw_drag_bound) return;
      handle.__hbw_drag_bound = true;
      var bd = modal.querySelector('.hbw-backdrop');
      var sc = modal.querySelector('.hbw-scroll');
      var setY = function (y) { panel.style.transform = 'translate3d(0,' + y + 'px,0)'; panel.__hbw_y = y; };
      var cleanup = function () {
        modal.classList.remove('hbw-dragging');
        if (sc) sc.style.overflowY = '';
        panel.style.transform = '';
        panel.__hbw_y = 0;
        if (bd) bd.style.opacity = '';
      };
      var maxD = function () { return Math.max(140, panel.getBoundingClientRect().height - 70); };
      var maxU = function () { return Math.max(120, ((window.visualViewport && window.visualViewport.height) || window.innerHeight) - 180); };
      var drag = false, sy = 0, ly = 0, lt = 0, vy = 0;
      var begin = function (cy) {
        if (!modal.classList.contains('is-open')) return;
        drag = true;
        modal.classList.remove('hbw-stable');
        modal.classList.add('hbw-dragging');
        sy = cy; ly = cy; lt = performance.now(); vy = 0;
        if (sc) sc.style.overflowY = 'hidden';
      };
      var move = function (cy) {
        if (!drag) return;
        var now = performance.now();
        var dy = cy - sy, d = maxD(), u = maxU();
        var y = Math.max(-u, Math.min(d, dy));
        var dt = now - lt;
        if (dt > 0) vy = (cy - ly) / dt;
        ly = cy; lt = now;
        setY(y);
        if (bd) {
          var p = Math.max(0, Math.min(1, y / d));
          bd.style.opacity = String(1 - p * 0.45);
        }
      };
      var end = function () {
        if (!drag) return;
        drag = false;
        var y = panel.__hbw_y || 0, d = maxD(), u = maxU();
        var shouldClose = (y > d * 0.32) || (vy > 0.9);
        var shouldExpand = (y < -u * 0.18) || (vy < -0.9);
        cleanup();
        if (shouldClose) { if (modal.__close) modal.__close(); return; }
        if (shouldExpand) modal.classList.add('hbw-expanded');
        requestAnimationFrame(function () { if (modal.classList.contains('is-open')) modal.classList.add('hbw-stable'); });
      };
      handle.addEventListener('pointerdown', function (e) {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        begin(e.clientY);
        try { handle.setPointerCapture(e.pointerId); } catch (_) {}
        e.preventDefault(); e.stopPropagation();
      }, { passive: false });
      handle.addEventListener('pointermove', function (e) { move(e.clientY); }, { passive: true });
      handle.addEventListener('pointerup', end, { passive: true });
      handle.addEventListener('pointercancel', end, { passive: true });
      handle.addEventListener('touchstart', function (e) {
        var t = e.touches && e.touches[0];
        if (!t) return;
        begin(t.clientY);
        e.preventDefault(); e.stopPropagation();
      }, { passive: false });
      handle.addEventListener('touchmove', function (e) {
        var t = e.touches && e.touches[0];
        if (!t) return;
        move(t.clientY);
        e.preventDefault(); e.stopPropagation();
      }, { passive: false });
      handle.addEventListener('touchend', function (e) { end(); e.preventDefault(); e.stopPropagation(); }, { passive: false });
      handle.addEventListener('touchcancel', end, { passive: true });
      modal.__hbw_drag_cleanup = cleanup;
    }

    function fillT2(sel) {
      sel.innerHTML = '';
      DESIRED_T2.forEach(function (it) {
        var op = document.createElement('option');
        op.value = it.code;
        op.textContent = it.label;
        sel.appendChild(op);
      });
    }

    function ensureModal() {
      var old = document.querySelector('.ym-bible-modal');
      if (old) return old;
      var modal = document.createElement('div');
      modal.className = 'hbw hbw-modal ym-bible-modal is-hidden';
      modal.innerHTML =
        '<div class="hbw-backdrop" data-close="1"></div>' +
        '<div class="hbw-panel" role="dialog" aria-modal="true" aria-label="圣经阅读">' +
          '<div class="hbw-handle" data-handle></div>' +
          '<div class="hbw-panelbar">' +
            '<div class="hbw-title"><span class="hbw-title-ico">' + ICONS.book + '</span><span data-title>经文</span></div>' +
            '<div class="hbw-actions">' +
              '<div class="hbw-shortcut-badge" title="按等号键快速打开"><kbd>=</kbd> 快速打开</div>' +
              '<button type="button" class="hbw-act" data-copy title="复制经文"><span class="hbw-act-icon">' + ICONS.copy + '</span><span class="txt">复制</span></button>' +
              '<button type="button" class="hbw-act" data-pres title="投屏"><span class="hbw-act-icon">' + ICONS.cast + '</span><span class="txt">投屏</span></button>' +
              '<button type="button" class="hbw-act" data-fs title="全屏" aria-pressed="false"><span class="hbw-act-icon">' + ICONS.max + ICONS.min + '</span><span class="txt">全屏</span></button>' +
              '<button type="button" class="hbw-x" data-close="1" aria-label="关闭">' + ICONS.x + '</button>' +
            '</div>' +
          '</div>' +
          '<div class="hbw-scroll">' +
            '<div class="hbw-controls">' +
              '<div class="hbw-topbar">' +
                '<div class="hbw-top-left">' +
                  '<span>双译本对照</span>' +
                  '<label class="hbw-switch" title="显示/隐藏第二译本">' +
                    '<input type="checkbox" data-dual><span class="hbw-knob"></span>' +
                  '</label>' +
                '</div>' +
                '<div class="hbw-top-right">' +
                  '<label class="hbw-field"><span>主译本</span>' +
                    '<select class="hbw-select" data-primary><option value="CUNPSS">CUNPSS · 和合本（默认）</option></select>' +
                  '</label>' +
                  '<label class="hbw-field"><span>第二译本</span>' +
                    '<select class="hbw-select" data-t2></select>' +
                  '</label>' +
                '</div>' +
              '</div>' +
              '<div class="hbw-row" data-row>' +
                '<input class="hbw-input" data-input placeholder="例如：csj 2 5 7 / Genesis 2 5 7 / Genesi 2 5 7">' +
                '<button type="button" class="hbw-btn" data-open>打开</button>' +
                '<button type="button" class="hbw-btn hbw-ghost" data-reset>回到默认</button>' +
                '<div class="hbw-ac" data-ac></div>' +
              '</div>' +
              '<div class="hbw-help" data-status></div>' +
              '<div class="hbw-help">速记：<code>经卷/书名 章 起节 终节</code>（终节可省略）· 快捷键 <kbd>=</kbd> 打开 · <kbd>F5</kbd> 投屏</div>' +
            '</div>' +
            '<div class="hbw-result">' +
              '<div class="hbw-box" data-solo>' +
                '<h4 data-sh1></h4>' +
                '<div data-solo-v></div>' +
              '</div>' +
              '<div class="hbw-box" data-parbox style="display:none">' +
                '<div class="hbw-par-head"><h4 data-ph1></h4><h4 data-ph2></h4></div>' +
                '<div class="hbw-par" data-par></div>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>';
      document.body.appendChild(modal);

      var fsBtn = modal.querySelector('[data-fs]');
      var presBtn = modal.querySelector('[data-pres]');
      var copyBtn = modal.querySelector('[data-copy]');
      var panel = modal.querySelector('.hbw-panel');
      var result = modal.querySelector('.hbw-result');
      var mIn = modal.querySelector('[data-input]');
      var mAC = modal.querySelector('[data-ac]');

      var setFsLabel = function () {
        var on = !!document.fullscreenElement;
        if (fsBtn) {
          fsBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
          var t = fsBtn.querySelector('.txt');
          if (t) t.textContent = on ? '退出' : '全屏';
        }
      };
      function calcPresFontSize() {
        return Math.min(Math.round(18 * window.innerWidth / 420), 52);
      }
      function applyPresFontSize() {
        if (!modal.classList.contains('hbw-pres')) return;
        var fs = calcPresFontSize();
        modal.querySelectorAll('.hbw-line,.hbw-p-line').forEach(function (node) {
          node.style.fontSize = fs + 'px';
          node.style.lineHeight = '1.65';
        });
        modal.querySelectorAll('.hbw-vn').forEach(function (node) {
          node.style.fontSize = Math.round(fs * 0.6) + 'px';
        });
      }
      function enterPres() {
        modal.classList.add('hbw-pres');
        applyPresFontSize();
        setTimeout(function () {
          try {
            result.scrollTop = 0;
            var firstBox = result.querySelector('.hbw-box');
            if (firstBox) firstBox.scrollIntoView({ block: 'start' });
          } catch (_) {}
        }, 80);
        try { if (panel.requestFullscreen) panel.requestFullscreen(); } catch (_) {}
        if (presBtn) { var t = presBtn.querySelector('.txt'); if (t) t.textContent = '退出投屏'; }
      }
      function exitPres(fromFsEvent) {
        modal.classList.remove('hbw-pres');
        modal.querySelectorAll('.hbw-line,.hbw-p-line').forEach(function (node) {
          node.style.fontSize = '';
          node.style.lineHeight = '';
        });
        modal.querySelectorAll('.hbw-vn').forEach(function (node) { node.style.fontSize = ''; });
        result.scrollTop = 0;
        if (!fromFsEvent) {
          try { if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen(); } catch (_) {}
        }
        if (presBtn) { var t = presBtn.querySelector('.txt'); if (t) t.textContent = '投屏'; }
      }
      function togglePres() {
        if (modal.classList.contains('hbw-pres')) exitPres(false);
        else enterPres();
      }
      modal.__exitPres = exitPres;
      modal.__applyPresFontSize = applyPresFontSize;

      var fsCb = function () {
        var on = !!document.fullscreenElement;
        setFsLabel();
        if (!on && modal.classList.contains('hbw-pres')) exitPres(true);
      };
      document.addEventListener('fullscreenchange', fsCb);
      modal.__hbw_fs_cleanup = function () { document.removeEventListener('fullscreenchange', fsCb); };
      if (fsBtn) {
        fsBtn.addEventListener('click', async function (e) {
          e.preventDefault(); e.stopPropagation();
          try {
            if (!document.fullscreenElement) {
              await (panel.requestFullscreen ? panel.requestFullscreen() : modal.requestFullscreen && modal.requestFullscreen());
            } else if (document.exitFullscreen) {
              await document.exitFullscreen();
            }
          } catch (_) {}
          setFsLabel();
        });
      }
      if (presBtn) {
        presBtn.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); togglePres(); });
      }
      if (copyBtn) {
        copyBtn.addEventListener('click', function (e) {
          e.preventDefault(); e.stopPropagation();
          var text = modal.__copyPayload ? modal.__copyPayload() : '';
          if (!text) return;
          ymCopyText(text).then(function () { ymShowToast('已复制经文'); }).catch(function () {});
        });
      }
      window.addEventListener('resize', applyPresFontSize, { passive: true });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'F5' && modal.classList.contains('is-open')) {
          e.preventDefault();
          togglePres();
        }
      });

      mIn.addEventListener('focus', function () {
        modal.classList.add('hbw-stable');
        setTimeout(function () { try { mIn.scrollIntoView({ block: 'center' }); } catch (_) {} }, 50);
      });

      var acItems = [], acIdx = -1;
      var closeAC = function () { mAC.classList.remove('is-open'); mAC.innerHTML = ''; acItems = []; acIdx = -1; };
      var setAct = function (i) {
        var rows = mAC.querySelectorAll('.hbw-ac-item');
        rows.forEach(function (r) { r.classList.remove('is-active'); });
        if (i >= 0 && i < acItems.length) {
          if (rows[i]) rows[i].classList.add('is-active');
          acIdx = i;
        } else {
          acIdx = -1;
        }
      };
      var pick = function (code) {
        mIn.value = String(code || '').trim() + ' ';
        closeAC();
        if (modal.__triggerOpen) modal.__triggerOpen();
        try { mIn.setSelectionRange(mIn.value.length, mIn.value.length); } catch (_) {}
        mIn.focus();
      };
      var openAC = function (list) {
        mAC.innerHTML = '';
        acItems = list || [];
        acIdx = -1;
        if (!acItems.length) { closeAC(); return; }
        acItems.forEach(function (it) {
          var row = document.createElement('div');
          row.className = 'hbw-ac-item';
          row.innerHTML =
            '<div class="hbw-ac-left"><span class="hbw-ac-code">' + escHtml(it.code) + '</span>' +
            '<span class="hbw-ac-name">' + escHtml(it.cn) + '</span></div><div class="hbw-ac-right">书卷</div>';
          row.addEventListener('mousedown', function (e) { e.preventDefault(); });
          row.addEventListener('click', function () { pick(it.code); });
          mAC.appendChild(row);
        });
        var h = document.createElement('div');
        h.className = 'hbw-ac-hint';
        h.textContent = '↑↓ 选择 · Enter 确认 · Esc 关闭';
        mAC.appendChild(h);
        mAC.classList.add('is-open');
      };

      var dbT = null;
      mIn.addEventListener('input', function () {
        var raw = san(mIn.value);
        var tk0 = raw.split(' ')[0] || '';
        var hasCh = /\s+\d+/.test(raw);
        if (tk0 && !hasCh) openAC(bestCands(tk0, 10));
        else closeAC();
        if (hasCh) {
          if (dbT) clearTimeout(dbT);
          dbT = setTimeout(function () { if (modal.__triggerOpen) modal.__triggerOpen(); }, 350);
        }
      });
      mIn.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') { closeAC(); return; }
        var op = mAC.classList.contains('is-open');
        if (op && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
          e.preventDefault();
          var n = acItems.length;
          if (!n) return;
          setAct(e.key === 'ArrowDown' ? (acIdx + 1 + n) % n : (acIdx - 1 + n) % n);
          return;
        }
        if (e.key === 'Enter') {
          e.preventDefault();
          if (op) {
            if (acIdx < 0 && acItems.length) setAct(0);
            if (acIdx >= 0 && acItems[acIdx]) { pick(acItems[acIdx].code); return; }
          }
          closeAC();
          if (modal.__triggerOpen) modal.__triggerOpen();
          return;
        }
        if (op && e.key === 'Tab' && acItems.length) {
          e.preventDefault();
          if (acIdx < 0) setAct(0);
          if (acIdx >= 0 && acItems[acIdx]) pick(acItems[acIdx].code);
        }
      });

      modal.addEventListener('click', function (e) {
        var t = e.target;
        if (t === mIn || mAC.contains(t)) return;
        var closer = t && t.closest ? t.closest('[data-close="1"]') : (t && t.getAttribute && t.getAttribute('data-close') === '1' ? t : null);
        if (closer) { modal.__close(); return; }
        closeAC();
      });

      document.addEventListener('keydown', async function (e) {
        if (e.key !== 'Escape' || !modal.classList.contains('is-open')) return;
        if (modal.classList.contains('hbw-pres')) {
          e.preventDefault(); e.stopPropagation();
          exitPres(false);
          return;
        }
        if (document.fullscreenElement) {
          e.preventDefault(); e.stopPropagation();
          try { if (document.exitFullscreen) await document.exitFullscreen(); } catch (_) {}
          return;
        }
        modal.__close();
      });

      modal.__open = function () {
        closeAC();
        modal.classList.remove('is-hidden', 'hbw-stable');
        setVH(modal);
        modal.classList.remove('hbw-expanded');
        requestAnimationFrame(function () { modal.classList.add('is-open'); });
        var stable = function () { if (modal.classList.contains('is-open')) modal.classList.add('hbw-stable'); };
        clearTimeout(modal.__hbw_st);
        modal.__hbw_st = setTimeout(stable, 320);
        if (panel && !panel.__hbw_sb) {
          panel.__hbw_sb = true;
          panel.addEventListener('transitionend', function (ev) { if (ev.propertyName === 'transform') stable(); });
        }
        lockScroll();
        var vv = window.visualViewport;
        var onR = function () { setVH(modal); };
        modal.__hbw_onResize = onR;
        window.addEventListener('resize', onR, { passive: true });
        window.addEventListener('orientationchange', onR, { passive: true });
        if (vv) vv.addEventListener('resize', onR, { passive: true });
        var handle = modal.querySelector('[data-handle]');
        if (panel && handle) bindDrag(modal, panel, handle);
        setFsLabel();
      };

      modal.__close = function () {
        try { if (modal.__hbw_drag_cleanup) modal.__hbw_drag_cleanup(); } catch (_) {}
        try { if (modal.classList.contains('hbw-pres')) exitPres(false); } catch (_) {}
        try { if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen(); } catch (_) {}
        modal.classList.remove('hbw-expanded', 'hbw-stable');
        if (panel) void panel.offsetHeight;
        requestAnimationFrame(function () {
          modal.classList.remove('is-open');
          unlockScroll();
          var vv = window.visualViewport, onR = modal.__hbw_onResize;
          if (onR) {
            window.removeEventListener('resize', onR);
            window.removeEventListener('orientationchange', onR);
            if (vv) vv.removeEventListener('resize', onR);
          }
          setTimeout(function () { if (!modal.classList.contains('is-open')) modal.classList.add('is-hidden'); }, 260);
        });
      };

      return modal;
    }

    var _shortcutBound = false;
    function bindGlobalShortcut() {
      if (_shortcutBound) return;
      _shortcutBound = true;
      document.addEventListener('keydown', function (e) {
        var t = e.target;
        var tag = (t && t.tagName ? t.tagName : '').toLowerCase();
        if (tag === 'input' || tag === 'textarea' || tag === 'select' || (t && t.isContentEditable)) return;
        var modal = document.querySelector('.ym-bible-modal');
        if (modal && modal.classList.contains('is-open')) return;
        var isAltGraph = !!(e.getModifierState && e.getModifierState('AltGraph'));
        if (e.metaKey || (e.ctrlKey && !isAltGraph) || (e.altKey && !isAltGraph)) return;
        if (e.code === 'Equal' || e.code === 'NumpadAdd' || e.key === '=' || e.key === '+') {
          var cards = Array.prototype.slice.call(document.querySelectorAll('.hb-bible .hbw-card'));
          if (!cards.length) return;
          e.preventDefault();
          var target = cards[0];
          if (cards.length > 1) {
            cards.sort(function (a, b) {
              var ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
              var va = ra.bottom > 0 && ra.top < window.innerHeight ? 1 : 0;
              var vb = rb.bottom > 0 && rb.top < window.innerHeight ? 1 : 0;
              if (vb !== va) return vb - va;
              return Math.abs((ra.top + ra.bottom) / 2 - window.innerHeight / 2) - Math.abs((rb.top + rb.bottom) / 2 - window.innerHeight / 2);
            });
            target = cards[0];
          }
          target.click();
        }
      });
    }

    function initMount(mount) {
      if (!mount || mount.__hbw_inited_v15_4) return;
      mount.__hbw_inited_v15_4 = true;
      var wId = mount.getAttribute('data-id') || 'ym-bible-widget';
      var defRef = mount.getAttribute('data-default') || 'sp 23 1 6';
      var defT2 = mount.getAttribute('data-t2') || 'NR06';
      var defDual = mount.getAttribute('data-dual') || '1';

      var rootEl = document.createElement('div');
      rootEl.className = 'hbw hbw-card';
      rootEl.setAttribute('role', 'button');
      rootEl.tabIndex = 0;
      rootEl.setAttribute('aria-label', '打开圣经经文阅读与查经搜索');

      var hdr = document.createElement('div'); hdr.className = 'hbw-header';
      var ttl = document.createElement('div'); ttl.className = 'hbw-title';
      var tIc = document.createElement('span'); tIc.className = 'hbw-title-ico'; tIc.innerHTML = ICONS.book;
      var tM = document.createElement('span');
      var tS = document.createElement('small');
      ttl.appendChild(tIc); ttl.appendChild(tM); ttl.appendChild(tS);

      var cps = document.createElement('div'); cps.className = 'hbw-chips';
      var c1 = document.createElement('div'); c1.className = 'hbw-chip hbw-chip-strong';
      var c2 = document.createElement('div'); c2.className = 'hbw-chip';
      cps.appendChild(c1); cps.appendChild(c2);
      hdr.appendChild(ttl); hdr.appendChild(cps);

      var body = document.createElement('div'); body.className = 'hbw-body';
      var vw = document.createElement('div'); vw.className = 'hbw-verses';
      vw.innerHTML = '<div class="hbw-help">正在准备经文…</div>';
      var hint = document.createElement('div'); hint.className = 'hbw-footerhint';
      hint.innerHTML =
        '<span class="hbw-foot-left"><span class="hbw-shortcut-badge"><kbd>=</kbd> 查经</span></span>' +
        '<span class="hbw-foot-cta"><span>展开阅读</span><span class="hbw-foot-arrow" aria-hidden="true">→</span></span>';
      body.appendChild(vw); body.appendChild(hint);
      rootEl.appendChild(hdr); rootEl.appendChild(body);
      mount.innerHTML = '';
      mount.appendChild(rootEl);

      function getState() {
        var prefs = readJsonLS(PREFS_KEY);
        var saved = readJsonLS(LS_PREFIX + wId);
        // Only honor a custom searched ref for the same week's default passage;
        // switching to another week automatically shows that week's defRef.
        var useRef = (saved.ref && (!saved.forDefault || saved.forDefault === defRef))
          ? saved.ref
          : defRef;
        var primary = prefs.primary || saved.primary || DEFAULT_PRIMARY;
        var dualRaw = prefs.dual !== undefined ? prefs.dual : (saved.dual !== undefined ? saved.dual : defDual);
        var dual = String(dualRaw) === '0' ? '0' : '1';
        var t2 = prefs.t2 !== undefined ? prefs.t2 : (saved.t2 !== undefined ? saved.t2 : defT2);
        return { ref: useRef, primary: primary, dual: dual, t2: t2 };
      }

      function renderHead() {
        var s = getState();
        var ref = parseRef(s.ref);
        tM.textContent = ref.ok ? refText(ref, s.t2, s.dual === '1') : '经文格式不对';
        tS.textContent = ref.ok ? '' : ref.err;
        c1.textContent = s.primary === PRIMARY_LOCAL ? 'CUNPSS' : shortT2Code(s.primary);
        var t2Code = s.dual === '1' ? shortT2Code(s.t2) : '';
        if (t2Code) { c2.textContent = t2Code; c2.style.display = ''; }
        else { c2.style.display = 'none'; }
      }

      async function renderCard() {
        var s = getState();
        renderHead();
        var ref = parseRef(s.ref);
        if (!ref.ok) {
          vw.innerHTML = '<div class="hbw-help hbw-error">' + escHtml(ref.err) + '</div>';
          return;
        }
        vw.innerHTML = '<div class="hbw-help">加载经文中…</div>';
        try {
          var v1 = await p1Fetch(s.primary, ref);
          if (s.dual === '1' && s.t2) {
            var v2 = await p2Fetch(s.t2, ref);
            if (v2 && v2.length) {
              vw.innerHTML = '';
              var m2 = new Map();
              v2.forEach(function (v) { m2.set(String(v.verse || ''), v); });
              var shown = 0;
              for (var i = 0; i < v1.length; i++) {
                var v = v1[i];
                var vn = String(v.verse || '');
                var pair = document.createElement('div');
                pair.className = 'hbw-pair';
                var d1 = document.createElement('div');
                d1.className = 'hbw-line';
                d1.innerHTML = vn
                  ? '<span class="hbw-vn">' + escHtml(vn) + '</span><span>' + escHtml(clean(v.text)) + '</span>'
                  : '<span>' + escHtml(clean(v.text)) + '</span>';
                pair.appendChild(d1);
                var v2r = m2.get(vn);
                if (v2r && vn) {
                  var d2 = document.createElement('div');
                  d2.className = 'hbw-line hbw-t2';
                  d2.innerHTML = '<span>' + escHtml(clean(v2r.text)) + '</span>';
                  pair.appendChild(d2);
                }
                vw.appendChild(pair);
                shown++;
                if (shown >= 4 && v1.length > 4) {
                  var more = document.createElement('div');
                  more.className = 'hbw-help';
                  more.textContent = '… 共 ' + v1.length + ' 节，点击展开全文';
                  vw.appendChild(more);
                  break;
                }
              }
              return;
            }
          }
          renderLines(vw, v1, false, 6);
        } catch (e) {
          vw.innerHTML = '<div class="hbw-help hbw-error">经文加载失败：' + escHtml(e && e.message ? e.message : String(e)) + '</div>';
        }
      }

      function openModal() {
        var modal = ensureModal();
        var mTitle = modal.querySelector('[data-title]');
        var mIn = modal.querySelector('[data-input]');
        var mDual = modal.querySelector('[data-dual]');
        var mSwitch = mDual.closest('.hbw-switch');
        var mPri = modal.querySelector('[data-primary]');
        var mT2 = modal.querySelector('[data-t2]');
        var mSt = modal.querySelector('[data-status]');
        var mOpen = modal.querySelector('[data-open]');
        var mReset = modal.querySelector('[data-reset]');
        var mSoloBox = modal.querySelector('[data-solo]');
        var mSoloH = modal.querySelector('[data-sh1]');
        var mSoloV = modal.querySelector('[data-solo-v]');
        var mParBox = modal.querySelector('[data-parbox]');
        var mPH1 = modal.querySelector('[data-ph1]');
        var mPH2 = modal.querySelector('[data-ph2]');
        var mPar = modal.querySelector('[data-par]');
        var result = modal.querySelector('.hbw-result');

        fillT2(mT2);
        var s = getState();
        mIn.value = s.ref;
        mPri.value = s.primary || DEFAULT_PRIMARY;
        mDual.checked = s.dual === '1';
        if (mSwitch) mSwitch.classList.toggle('is-on', mDual.checked);
        mT2.value = Array.prototype.some.call(mT2.options, function (o) { return o.value === String(s.t2); }) ? String(s.t2) : defT2;
        mT2.disabled = !mDual.checked;

        var lastCopyText = '';
        modal.__copyPayload = function () { return lastCopyText; };
        modal.__open();

        function persist() {
          var nextRef = trimStr(mIn.value) || defRef;
          var nextPrimary = mPri.value || DEFAULT_PRIMARY;
          var nextDual = mDual.checked ? '1' : '0';
          var nextT2 = mT2.value;
          writeJsonLS(PREFS_KEY, { primary: nextPrimary, dual: nextDual, t2: nextT2 });
          if (nextRef === defRef) removeLS(LS_PREFIX + wId);
          else writeJsonLS(LS_PREFIX + wId, { ref: nextRef, forDefault: defRef });
          renderHead();
        }

        var tok = 0;
        async function renderPrev() {
          var t = ++tok;
          var ref = parseRef(mIn.value);
          if (!ref.ok) {
            mTitle.textContent = '经文';
            mSt.textContent = ref.err;
            mSt.className = 'hbw-help hbw-error';
            mSoloV.innerHTML = ''; mPar.innerHTML = '';
            mSoloBox.style.display = ''; mParBox.style.display = 'none';
            lastCopyText = '';
            return;
          }
          var dual = mDual.checked;
          var pri = mPri.value || DEFAULT_PRIMARY;
          var t2 = dual ? (mT2.value || '') : '';
          var heading = refText(ref, t2, dual);
          mTitle.textContent = heading;
          mSt.textContent = '加载中…';
          mSt.className = 'hbw-help';
          try {
            var v1 = await p1Fetch(pri, ref);
            if (t !== tok) return;
            var v2 = t2 ? await p2Fetch(t2, ref) : [];
            if (t !== tok) return;
            mSt.textContent = '';
            var copyLines = [heading];
            if (t2) {
              mSoloBox.style.display = 'none'; mParBox.style.display = '';
              mPH1.textContent = '中文 · ' + (pri === PRIMARY_LOCAL ? 'CUNPSS' : shortT2Code(pri));
              mPH2.textContent = t2Lbl(t2);
              renderParallelAligned(mPar, v1, v2);
              var m2Map = new Map();
              v2.forEach(function (v) { m2Map.set(String(v.verse || ''), clean(v.text)); });
              v1.forEach(function (v) {
                var vn = String(v.verse || '');
                copyLines.push((vn ? vn + ' ' : '') + clean(v.text));
                var t2v = m2Map.get(vn);
                if (t2v) copyLines.push((vn ? vn + ' ' : '') + t2v);
              });
            } else {
              mParBox.style.display = 'none'; mSoloBox.style.display = '';
              mSoloH.textContent = '中文 · ' + (pri === PRIMARY_LOCAL ? 'CUNPSS' : shortT2Code(pri));
              renderLines(mSoloV, v1, false, null);
              v1.forEach(function (v) {
                var vn = String(v.verse || '');
                copyLines.push((vn ? vn + ' ' : '') + clean(v.text));
              });
            }
            lastCopyText = copyLines.join('\n');
            if (modal.classList.contains('hbw-pres')) {
              if (modal.__applyPresFontSize) modal.__applyPresFontSize();
              setTimeout(function () { try { result.scrollTop = 0; } catch (_) {} }, 50);
            }
            renderCard();
          } catch (e) {
            if (t !== tok) return;
            mSt.textContent = '加载失败：' + (e && e.message ? e.message : String(e));
            mSt.className = 'hbw-help hbw-error';
          }
        }

        var go = async function () { persist(); await renderPrev(); };
        mPri.onchange = go;
        mDual.onchange = function () {
          if (mSwitch) mSwitch.classList.toggle('is-on', mDual.checked);
          mT2.disabled = !mDual.checked;
          go();
        };
        mT2.onchange = go;
        mOpen.onclick = go;
        mReset.onclick = async function () {
          removeLS(LS_PREFIX + wId);
          var s2 = getState();
          mIn.value = defRef;
          mPri.value = s2.primary;
          mDual.checked = s2.dual === '1';
          if (mSwitch) mSwitch.classList.toggle('is-on', mDual.checked);
          mT2.value = s2.t2;
          mT2.disabled = !mDual.checked;
          renderHead();
          await renderPrev();
        };
        modal.__triggerOpen = go;
        ensureBookMap().catch(function () {});
        go();
      }

      rootEl.addEventListener('click', openModal);
      rootEl.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openModal(); }
      });

      renderHead();
      var idle = window.requestIdleCallback || function (fn) { return setTimeout(fn, 60); };
      idle(function () { renderCard(); });
    }

    function mountAll(scope) {
      if (typeof window !== 'undefined') window.__HBW_V15_4_LOADED__ = true;
      bindGlobalShortcut();
      var rootNode = scope || document;
      var nodes = rootNode.querySelectorAll ? rootNode.querySelectorAll('.hb-bible') : [];
      Array.prototype.forEach.call(nodes, initMount);
    }

    return { mountAll: mountAll, parseRef: parseRef };
  })();

  function buildBible(refOverride) {
    var ref = trimStr(refOverride !== undefined ? refOverride : C.bibleRef);
    if (!ref) return null;
    var w = div('');
    var bw = el('div',{class:'hb-bible'});
    bw.setAttribute('data-id','ym-bible-widget');
    bw.setAttribute('data-default', ref);
    bw.setAttribute('data-t2','NR06');
    bw.setAttribute('data-dual','1');
    w.appendChild(bw);
    return w;
  }

  /* ══════════════ PPT ══════════════ */
  var PPT_PDFJS_BASE = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@5.4.624/';
  var _pptPdfLibrary;

  function loadPptPdfLibrary() {
    if (!_pptPdfLibrary) {
      _pptPdfLibrary = import(PPT_PDFJS_BASE + 'build/pdf.min.mjs').then(function(lib) {
        lib.GlobalWorkerOptions.workerSrc = PPT_PDFJS_BASE + 'build/pdf.worker.min.mjs';
        return lib;
      }).catch(function(error) {
        _pptPdfLibrary = null;
        throw error;
      });
    }
    return _pptPdfLibrary;
  }

  async function renderPptPdf(url, width) {
    var loadingTask, timer, cancelled = false;
    var rendering = (async function() {
      var lib = await loadPptPdfLibrary();
      if (cancelled) return null;
      loadingTask = lib.getDocument({
        url:url, isEvalSupported:false, disableAutoFetch:true, disableStream:true,
        cMapUrl:PPT_PDFJS_BASE + 'cmaps/', cMapPacked:true,
        standardFontDataUrl:PPT_PDFJS_BASE + 'standard_fonts/', wasmUrl:PPT_PDFJS_BASE + 'wasm/'
      });
      var pdf = await loadingTask.promise;
      var page = await pdf.getPage(1);
      var natural = page.getViewport({scale:1});
      var pixels = Math.min(1800, Math.max(360, width) * Math.min(window.devicePixelRatio || 1, 2));
      var viewport = page.getViewport({scale:pixels / natural.width});
      var canvas = el('canvas');
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      await page.render({canvasContext:canvas.getContext('2d'), viewport:viewport}).promise;
      return canvas;
    })();
    try {
      return await Promise.race([rendering, new Promise(function(_, reject) {
        timer = setTimeout(function() { reject(new Error('PPT preview timed out')); }, 15000);
      })]);
    } finally {
      cancelled = true;
      clearTimeout(timer);
      if (loadingTask) await loadingTask.destroy().catch(function() {});
    }
  }

  function loadPptCover(ppt) {
    return new Promise(function(resolve, reject) {
      var image = el('img',{alt:ppt.label + ' · 第一页',decoding:'async'});
      var timer = setTimeout(function() { finish(new Error('PPT cover timed out')); }, 15000);
      function finish(error) {
        clearTimeout(timer);
        image.onload = image.onerror = null;
        if (error) reject(error); else resolve(image);
      }
      image.onload = function() { finish(); };
      image.onerror = function() { finish(new Error('PPT cover unavailable')); };
      image.src = ppt.previewUrl;
    });
  }

  function buildPptPreview(ppt) {
    var isPdf = false;
    try { isPdf = /\.pdf$/i.test(new URL(ppt.url, document.baseURI).pathname); } catch (_) {}
    var available = !!ppt.previewUrl || isPdf;
    var status = el('span',{class:'ppt-preview-status',text:available ? '正在加载第一页…' : '讲义 / 演示文件'});
    var icon = ymIcon('present');
    var preview = el('span',{class:'ppt-card-preview' + (available ? '' : ' is-unavailable'),'aria-busy':String(available)},[
      el('span',{class:'ppt-preview-fallback'},[
        el('span',{class:'ppt-preview-eyebrow'},[icon,el('span',{text:ppt.eyebrow || 'YOUTH · 信息分享'})]),
        el('span',{class:'ppt-preview-title',text:ppt.label}),
        status
      ])
    ]);
    if (!available) return preview;
    function load() {
      var media = ppt.previewUrl ? loadPptCover(ppt) : renderPptPdf(ppt.url, preview.clientWidth || 900);
      media.then(function(element) {
        if (element.tagName === 'CANVAS') {
          element.setAttribute('role','img');
          element.setAttribute('aria-label',ppt.label + ' · 第一页');
        }
        preview.replaceChildren(element, el('span',{class:'ppt-preview-badge',text:'第 1 页','aria-hidden':'true'}));
        preview.classList.add('is-ready');
      }).catch(function() {
        status.textContent = '预览暂不可用';
        preview.classList.add('is-unavailable');
      }).finally(function() { preview.setAttribute('aria-busy','false'); });
    }
    if (typeof IntersectionObserver === 'undefined') load();
    else {
      var observer = new IntersectionObserver(function(entries) {
        if (!entries.some(function(entry) { return entry.isIntersecting; })) return;
        observer.disconnect();
        load();
      },{rootMargin:'300px'});
      observer.observe(preview);
    }
    return preview;
  }

  function buildPPT(opts) {
    var url = trimStr(opts ? opts.url : C.pptUrl);
    var previewUrl = trimStr(opts ? opts.previewUrl : C.pptPreviewUrl);
    var label = trimStr(opts ? opts.label : C.pptLabel) || '讲员 PPT';
    var eyebrow = (opts && opts.eyebrow) || 'YOUTH · 信息分享';
    if(url){
      var ic = el('span',{class:'ppt-card-ic'});
      var svgIc = ymIcon('present'); if(svgIc) ic.appendChild(svgIc); else ic.textContent = '📑';
      return el('a',{class:'ppt-card',href:url,target:'_blank',rel:'noopener noreferrer'},[
        buildPptPreview({url:url,previewUrl:previewUrl,label:label,eyebrow:eyebrow}),
        el('span',{class:'ppt-card-details'},[
          ic,
          el('span',{class:'ppt-card-main'},[
            el('span',{class:'ppt-card-t',text:label}),
            el('span',{class:'ppt-card-s',text:'点击打开完整文件'}),
          ]),
          el('span',{class:'ppt-card-arrow',text:'↗','aria-hidden':'true'}),
        ])
      ]);
    }
    if (opts && opts.omitEmpty) return null;
    return el('p',{class:'ppt-empty',text:'本周暂未提供讲员 PPT 🙏'});
  }

  /* ══════════════ Replay ══════════════ */
  function normalizeVideoUrl(url) {
    if(!url) return url;
    try {
      var parsed = new URL(url, window.location.href);
      parsed.searchParams.delete('autoplay');
      return parsed.href;
    } catch (_) {
      return String(url).replace(/([?&])autoplay=1(&?)/, function(_, lead, tail){
        return tail ? lead : '';
      });
    }
  }

  function buildReplay() {
    if(C.replayUrl){
      var wrap = div('ym-iframe-wrap');
      var iframe = el('iframe',{src:normalizeVideoUrl(C.replayUrl),allowfullscreen:'true',allow:'accelerometer;clipboard-write;encrypted-media;gyroscope;picture-in-picture'});
      wrap.appendChild(iframe);
      return wrap;
    }
    return el('p',{class:'replay-tip',text:'本周暂未提供直播回放 🙏🏻'});
  }

  /* ══════════════ Anchor helper ══════════════ */
  function anchor(id){ var a=el('div',{id:id,tabindex:'-1',style:'scroll-margin-top:78px'}); return a; }

  /* ══════════════ HR ══════════════ */
  function hr(){ return el('hr',{class:'ym-hr'}); }

  /* ══════════════ Section title ══════════════ */
  function secTitle(txt, cls){
    var parts = ymSplitLabel(String(txt||''));
    var tone = /诗歌|敬拜/.test(parts.text) ? 'gold' : /圣经|信息/.test(parts.text) ? 'violet' : /游戏/.test(parts.text) ? 'rose' : /PPT|教程/.test(parts.text) ? 'teal' : 'blue';
    var wrap = el('div',{class:'ym-sec'+(cls?' '+cls:''), 'data-tone':tone});
    var h = el('div',{class:'ym-sec-h'},[ el('h2',{class:'k',style:'margin:0',text: parts.text || String(txt||'')}) ]);
    wrap.appendChild(h);
    wrap.appendChild(el('div',{class:'ym-sec-rule'}));
    return wrap;
  }

  function isSectionVisible(key) {
    var actMode = isActivityMode(C);
    var act = getActivityInfo(C);
    switch (key) {
      case 'flow': return Array.isArray(C.schedule) && C.schedule.length > 0;
      case 'songs': return true;
      case 'game': return actMode || !!(act.title || act.desc);
      case 'message': return actMode ? !!(trimStr(C.speaker) || trimStr(C.topic)) : true;
      case 'ppt': return !actMode;
      case 'tutorial': return !actMode && !!trimStr(C.tutorialUrl);
      case 'replay': return true;
      case 'action': return true;
      default: return true;
    }
  }

  function getSectionOrder() {
    var actMode = isActivityMode(C);
    var defaults = actMode
      ? ['flow', 'songs', 'game', 'message', 'replay', 'action']
      : ['flow', 'songs', 'message', 'ppt', 'replay', 'game', 'action'];
    var valid = ['flow', 'songs', 'message', 'ppt', 'replay', 'game', 'tutorial', 'action'];
    var raw = Array.isArray(C.sectionOrder) ? C.sectionOrder : [];
    var seen = {};
    var order = [];

    raw.forEach(function(name){
      var key = String(name || '').toLowerCase();
      if (key === 'schedule') key = 'flow';
      if (key === 'activity') key = 'game';
      if (!valid.includes(key) || seen[key]) return;
      seen[key] = true;
      order.push(key);
    });

    if (C.tutorialUrl && !seen.tutorial) {
      seen.tutorial = true;
      order.push('tutorial');
    }

    defaults.forEach(function(key){
      if (!seen[key]) order.push(key);
    });

    return order.filter(isSectionVisible);
  }

  function buildFlowSection() {
    var frag = document.createDocumentFragment();
    frag.appendChild(anchor('ym-flow'));
    frag.appendChild(buildSchedule());
    return frag;
  }

  function buildSongsSection() {
    var frag = document.createDocumentFragment();
    frag.appendChild(anchor('ym-songs'));
    frag.appendChild(secTitle('🎵 诗歌敬拜'));
    var roster = buildRoster();
    if (roster) frag.appendChild(roster);
    frag.appendChild(buildSongs());
    frag.appendChild(anchor('ym-score'));
    return frag;
  }

  function buildMessageSection() {
    var frag = document.createDocumentFragment();
    frag.appendChild(anchor('ym-message'));
    frag.appendChild(secTitle('📖 圣经分享', 'is-featured'));
    var metaDiv = div('ym-block is-featured ym-message-soft ym-tilt ym-reveal');
    var metaInner = div('ym-meta is-featured');
    metaInner.appendChild(div('ym-meta-row', [
      el('span', {class:'ym-meta-label', text:'讲员'}),
      el('span', {class:'ym-meta-value', text: trimStr(C.speaker) || '—'})
    ]));
    metaInner.appendChild(div('ym-meta-row', [
      el('span', {class:'ym-meta-label', text:'主题'}),
      el('span', {class:'ym-meta-value', text: trimStr(C.topic) || '—'})
    ]));
    metaDiv.appendChild(metaInner);
    frag.appendChild(metaDiv);
    var bible = buildBible();
    if (bible) frag.appendChild(bible);
    return frag;
  }

  function buildPptSection() {
    var frag = document.createDocumentFragment();
    frag.appendChild(anchor('ym-ppt'));
    frag.appendChild(secTitle('📑 讲员 PPT'));
    frag.appendChild(buildPPT());
    return frag;
  }

  function buildReplaySection() {
    var frag = document.createDocumentFragment();
    frag.appendChild(anchor('ym-replay'));
    frag.appendChild(secTitle('📺 直播回放'));
    frag.appendChild(buildReplay());
    return frag;
  }

  function buildTutorialSection() {
    var frag = document.createDocumentFragment();
    frag.appendChild(anchor('ym-tutorial'));
    frag.appendChild(secTitle(C.tutorialTitle || '🎬 视频教程'));
    if(C.tutorialUrl){
      var wrap = div('ym-iframe-wrap');
      var iframe = el('iframe',{src:normalizeVideoUrl(C.tutorialUrl),allowfullscreen:'true',allow:'accelerometer;clipboard-write;encrypted-media;gyroscope;picture-in-picture'});
      wrap.appendChild(iframe);
      frag.appendChild(wrap);
    } else {
      frag.appendChild(el('p',{class:'replay-tip',text:'本周暂未提供视频教程 🙏🏻'}));
    }
    return frag;
  }

  function buildGameSection() {
    var frag = document.createDocumentFragment();
    var act = getActivityInfo(C);
    var actMode = isActivityMode(C);
    frag.appendChild(anchor('ym-game'));
    frag.appendChild(secTitle('🎮 游戏活动', 'is-featured'));
    var gameDiv = div('ym-block is-featured ym-game-soft ym-tilt ym-reveal');
    if (act.title) {
      var meta = div('ym-meta is-featured');
      meta.appendChild(div('ym-meta-row', [
        el('span', {class:'ym-meta-label', text:'活动'}),
        el('span', {class:'ym-meta-value', text: act.title})
      ]));
      if (act.desc) {
        meta.appendChild(div('ym-meta-row', [
          el('span', {class:'ym-meta-label', text:'简介'}),
          el('span', {class:'ym-meta-value ym-meta-desc', text: act.desc})
        ]));
      }
      gameDiv.appendChild(meta);
    } else if (act.desc) {
      gameDiv.appendChild(el('p',{class:'ym-feature-copy',text:act.desc}));
    } else {
      gameDiv.appendChild(el('p',{class:'ym-feature-copy',text:'本周为青年团契游戏活动，欢迎大家一起来参与！'}));
    }
    frag.appendChild(gameDiv);

    if (actMode && act.bibleRef) {
      var bibleNode = buildBible(act.bibleRef);
      if (bibleNode) {
        frag.appendChild(el('div', {class:'ym-sub-h', text:'活动经文'}));
        frag.appendChild(bibleNode);
      }
    }

    if (actMode && act.rulesUrl) {
      var pptNode = buildPPT({
        url: act.rulesUrl,
        previewUrl: act.rulesPreviewUrl,
        label: act.rulesLabel,
        eyebrow: 'YOUTH · 游戏活动',
        omitEmpty: true
      });
      if (pptNode) {
        frag.appendChild(el('div', {class:'ym-sub-h', text:'活动规则'}));
        frag.appendChild(pptNode);
      }
    }

    if (actMode && act.videoUrl) {
      var videoHeading = ymSplitLabel(act.videoTitle).text || '游戏规则视频';
      frag.appendChild(el('div', {class:'ym-sub-h', text: videoHeading}));
      var wrap = div('ym-iframe-wrap');
      var iframe = el('iframe',{src:normalizeVideoUrl(act.videoUrl),allowfullscreen:'true',allow:'accelerometer;clipboard-write;encrypted-media;gyroscope;picture-in-picture'});
      wrap.appendChild(iframe);
      frag.appendChild(wrap);
    }

    return frag;
  }

  function buildActionSection() {
    var act = div('ym-action ym-reveal');
    act.innerHTML = '<strong>🙋 行动邀请</strong><br>欢迎邀请你身边的青年朋友一起来参加聚会。<br>如果你对敬拜、乐器或其他服事有感动，我们很欢迎你加入，也可以随时联系同工。<br><strong>一起服事，一起成长，我们等你！</strong>';
    return act;
  }

  /* ══════════════ Assemble page ══════════════ */
  function buildPage() {
    var frag = document.createDocumentFragment();
    var sectionBuilders = {
      flow: buildFlowSection,
      songs: buildSongsSection,
      message: buildMessageSection,
      ppt: buildPptSection,
      replay: buildReplaySection,
      tutorial: buildTutorialSection,
      game: buildGameSection,
      action: buildActionSection,
    };
    var sectionOrder = getSectionOrder();

    frag.appendChild(buildHero());
    var stickyNav = buildStickyNav();
    if (stickyNav) frag.appendChild(stickyNav);
    else frag.appendChild(hr());

    sectionOrder.forEach(function(section, index){
      var builder = sectionBuilders[section];
      if (!builder) return;
      frag.appendChild(builder());
      if (index < sectionOrder.length - 1) frag.appendChild(hr());
    });

    // bottom clearance for mobile safe-area inset
    frag.appendChild(el('div',{class:'ym-bottom-safe','aria-hidden':'true'}));

    ROOT.appendChild(frag);
  }

  function setupYouthMotion(root) {
    if (!root || root.__ymMotionReady) return;
    root.__ymMotionReady = true;

    var reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

    function eachNode(selector, fn) {
      Array.prototype.forEach.call(root.querySelectorAll(selector), fn);
    }

    function primeReveal(node) {
      if (!node || node.__ymRevealReady) return;
      node.__ymRevealReady = true;
      if (reduceMotion) {
        node.classList.add('in');
        return;
      }
      var rect = node.getBoundingClientRect ? node.getBoundingClientRect() : null;
      if (rect && (rect.width > 0 || rect.height > 0) && rect.top < (window.innerHeight || 800) * 0.96) {
        node.classList.add('in');
        return;
      }
      if (setupYouthMotion._revealObserver) setupYouthMotion._revealObserver.observe(node);
      else node.classList.add('in');
    }

    function primeTilt() {}

    if (!setupYouthMotion._revealObserver && 'IntersectionObserver' in window && !reduceMotion) {
      setupYouthMotion._revealObserver = new IntersectionObserver(function(entries){
        entries.forEach(function(entry){
          if (!entry.isIntersecting) return;
          entry.target.classList.add('in');
          setupYouthMotion._revealObserver.unobserve(entry.target);
        });
      }, {threshold:0.06, rootMargin:'0px 0px -4% 0px'});
    }

    function scan(scope) {
      scope = scope || root;
      if (scope.nodeType !== 1 && scope.nodeType !== 9 && scope.nodeType !== 11) return;
      if (scope.closest && scope.closest('.sw-lb,.sw-page,.ml-staff-panel,.sw-kg')) return;
      if (scope.classList) {
        if (scope.classList.contains('ym-reveal')) primeReveal(scope);
      }
      Array.prototype.forEach.call(scope.querySelectorAll ? scope.querySelectorAll('.ym-reveal') : [], primeReveal);
    }

    scan(root);
    if (!reduceMotion) root.classList.add('ym-motion');

    if ('MutationObserver' in window) {
      var pendingNodes = [];
      var flushRaf = 0;
      var mo = new MutationObserver(function(muts){
        for (var i = 0; i < muts.length; i++) {
          var added = muts[i].addedNodes || [];
          for (var j = 0; j < added.length; j++) {
            var n = added[j];
            if (n && n.nodeType === 1) pendingNodes.push(n);
          }
        }
        if (!flushRaf && pendingNodes.length) {
          flushRaf = requestAnimationFrame(function(){
            flushRaf = 0;
            var batch = pendingNodes.splice(0, pendingNodes.length);
            for (var k = 0; k < batch.length; k++) scan(batch[k]);
          });
        }
      });
      mo.observe(root, {childList:true, subtree:true});
    } else {
      eachNode('.ym-reveal', function(n){ n.classList.add('in'); });
    }
  }

  function mountActionBarInstagram() {
    var igUrl = trimStr(C && C.instagramUrl);
    if (!igUrl) return;
    function attach() {
      var bar = document.querySelector('.nt-action-bar');
      if (!bar || bar.querySelector('.ym-bar-ins')) return false;
      bar.appendChild(el('a', {
        class: 'nt-action ym-bar-ins',
        href: igUrl,
        target: '_blank',
        rel: 'noopener noreferrer',
        'aria-label': '青年团契 Instagram',
        title: '青年团契 Instagram (@cecp.it_youth)',
        html: ymInstagramSvg(),
      }));
      return true;
    }
    if (!attach() && document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', attach, { once: true });
    }
  }

  var YM_FAB_SELECTORS = 'cecp-intercom,cecp-intercom-layer,.rt7-fab,.rt7-mask,.rt7-hub,.rt7-hl,.rt7-ring,.rt7-tip';
  function purgeYouthFloatingWidgets() {
    if (document.documentElement) document.documentElement.classList.add('ym-page-active');
    if (document.body) document.body.classList.add('ym-page-active');
    var nodes = document.querySelectorAll(YM_FAB_SELECTORS);
    for (var i = 0; i < nodes.length; i++) {
      if (nodes[i] && nodes[i].remove) nodes[i].remove();
      else if (nodes[i] && nodes[i].parentNode) nodes[i].parentNode.removeChild(nodes[i]);
    }
  }
  function suppressYouthFloatingWidgets() {
    purgeYouthFloatingWidgets();
    if (!document.body && document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', purgeYouthFloatingWidgets, { once: true });
    }
    if (suppressYouthFloatingWidgets._wired || !('MutationObserver' in window)) return;
    suppressYouthFloatingWidgets._wired = true;
    var rootTarget = document.documentElement || document.body;
    if (!rootTarget) return;
    var mo = new MutationObserver(function(muts){
      for (var i = 0; i < muts.length; i++) {
        var added = muts[i].addedNodes || [];
        for (var j = 0; j < added.length; j++) {
          var n = added[j];
          if (!n || n.nodeType !== 1) continue;
          if ((n.matches && n.matches(YM_FAB_SELECTORS)) || (n.querySelector && n.querySelector(YM_FAB_SELECTORS))) {
            purgeYouthFloatingWidgets();
            return;
          }
        }
      }
    });
    mo.observe(rootTarget, { childList: true, subtree: true });
    setTimeout(function(){ mo.disconnect(); }, 8000);
  }

  /* ══════════════ 核心运行函数 ══════════════ */
  function _run(cfg, root) {
    C = cfg;
    ROOT = root;
    suppressYouthFloatingWidgets();
    buildPage();
    _bibleModule.mountAll(ROOT);
    setupYouthMotion(ROOT);
    initLightbox();
    mountActionBarInstagram();
  }

  /* ══════════════ 对外 API（在 IIFE 内注册，可访问内部函数）══════════════ */
  window.YouthEngine.mountBibles = _bibleModule.mountAll;
  window.YouthEngine._parseBibleRef = _bibleModule.parseRef;

  /* 供其他引擎（如 camp-engine.js）复用诗歌渲染：
     传入 song id 数组（songs/<id>.json 的 id），内部逐个 fetch，
     复用 buildSongs/buildSongCard/buildAPlayer，
     返回 Promise<HTMLElement>（诗歌 tab + 播放器 + 和弦谱，观感与 weekly 一致）。 */
  /* 预览/测试用：直接传 song 对象数组渲染（跳过 fetch），与 buildSongSet 观感一致。 */
  window.YouthEngine.renderSongObjects = function(songs){
    _injectCSS();
    initLightbox();
    return buildSongs(Array.isArray(songs)?songs:[]);
  };
  window.YouthEngine.buildSongSet = function(songIds) {
    _injectCSS();
    initLightbox();
    var ids = Array.isArray(songIds) ? songIds : [];
    var songPromises = ids.map(function(id) {
      return fetch(SONGS_BASE + '/' + id + '.json')
        .then(function(r) {
          if (!r.ok) throw new Error('歌曲不存在: ' + id);
          return r.json();
        });
    });
    return Promise.all(songPromises).then(function(songs) {
      return buildSongs(songs);
    });
  };

  window.YouthEngine.render = function(weekId, root) {
    if (!root) root = document.getElementById('ym-root');
    if (!root) { console.error('[YM] root element not found'); return; }
    suppressYouthFloatingWidgets();

    root.innerHTML = '<div style="text-align:center;padding:60px 20px;color:var(--ym-ink2,#888);font-family:system-ui;"><div style="font-size:32px;margin-bottom:12px;">⏳</div><div>正在加载周刊...</div></div>';
    _injectCSS();

    fetch(YM_BASE + '/weekly/' + weekId + '.json')
      .then(function(r) {
        if (!r.ok) throw new Error('周刊不存在: ' + weekId);
        return r.json();
      })
      .then(function(weekly) {
        var songIds = weekly.songs || [];
        var songPromises = songIds.map(function(id) {
          return fetch(SONGS_BASE + '/' + id + '.json')
            .then(function(r) {
              if (!r.ok) throw new Error('歌曲不存在: ' + id);
              return r.json();
            });
        });
        return Promise.all(songPromises).then(function(songs) {
          weekly.songs = songs;
          return weekly;
        });
      })
      .then(function(cfg) {
        root.innerHTML = '';
        cfg.__weekId = weekId; // 「正在进行」标记的日期门槛（仅当天生效）
        _applyDefaults(cfg);
        _run(cfg, root);
      })
      .catch(function(err) {
        root.innerHTML = '<div style="text-align:center;padding:60px 20px;color:#ef4444;font-family:system-ui;"><div style="font-size:32px;margin-bottom:12px;">❌</div><div>' + err.message + '</div></div>';
        console.error('[YM]', err);
      });
  };

  /* ══════════════ 向后兼容：自动运行模式 ══════════════ */
  if (window.YouthMeeting) {
    var C0 = window.YouthMeeting;
    var ROOT0 = document.getElementById('ym-root');
    if (C0 && ROOT0) {
      _applyDefaults(C0);
      _injectCSS();
      _run(C0, ROOT0);
    }
  }

})();
